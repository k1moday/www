import { get, set, del } from 'idb-keyval';

const IDB_PREFIX = 'idb:';
const memoryCache = new Map<string, string>();
const inflightResolves = new Map<string, Promise<string>>();
const listeners = new Set<() => void>();

export function subscribeImageCache(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notifyCache() {
  listeners.forEach((fn) => fn());
}

export function isIdbSrc(src: string): boolean {
  return src.startsWith(IDB_PREFIX);
}

export function getCachedResolvedSrc(src: string): string {
  if (!src) return '';
  if (!isIdbSrc(src)) return src;
  return memoryCache.get(src) || '';
}

function createImageKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${IDB_PREFIX}${crypto.randomUUID()}`;
  }
  return `${IDB_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return await res.blob();
}

function registerObjectUrl(key: string, blob: Blob): string {
  const prev = memoryCache.get(key);
  if (prev && prev.startsWith('blob:')) {
    URL.revokeObjectURL(prev);
  }
  const objectUrl = URL.createObjectURL(blob);
  memoryCache.set(key, objectUrl);
  notifyCache();
  return objectUrl;
}

async function compressImageBlob(blob: Blob, maxEdge = 1800, quality = 0.88): Promise<Blob> {
  if (blob.type === 'image/svg+xml' || blob.type === 'image/gif') {
    return blob;
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    return blob;
  }

  const { width, height } = bitmap;
  const longest = Math.max(width, height);
  if (longest <= maxEdge && blob.size <= 1.2 * 1024 * 1024) {
    bitmap.close();
    return blob;
  }

  const ratio = longest > maxEdge ? maxEdge / longest : 1;
  const targetW = Math.max(1, Math.round(width * ratio));
  const targetH = Math.max(1, Math.round(height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return blob;
  }

  const keepPng = blob.type === 'image/png';
  if (!keepPng) {
    ctx.fillStyle = '#141413';
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const outType = keepPng && blob.size < 2.5 * 1024 * 1024 ? 'image/png' : 'image/jpeg';
  const compressed = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), outType, quality)
  );
  return compressed || blob;
}

export async function saveImageFile(file: Blob): Promise<string> {
  const optimized = await compressImageBlob(file);
  const key = createImageKey();
  await set(key, optimized);
  registerObjectUrl(key, optimized);
  return key;
}

export async function saveDataUrlToIdb(dataUrl: string): Promise<string> {
  const blob = await dataUrlToBlob(dataUrl);
  const key = createImageKey();
  await set(key, blob);
  registerObjectUrl(key, blob);
  return key;
}

export async function fetchCorsImageToIdb(
  primaryUrl: string,
  fallbackUrl?: string
): Promise<string> {
  const urls = fallbackUrl && fallbackUrl !== primaryUrl ? [primaryUrl, fallbackUrl] : [primaryUrl];
  let lastError: unknown = null;

  for (const url of urls) {
    try {
      const response = await fetch(url, { mode: 'cors' });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      if (!blob.type.startsWith('image/') && blob.size === 0) {
        throw new Error('Empty image payload');
      }
      return await saveImageFile(blob);
    } catch (err) {
      lastError = err;
    }
  }

  // Return direct URL only if CORS fetch fails; caller can show notice if needed.
  console.warn('CORS fetch failed, falling back to direct URL:', lastError);
  return primaryUrl;
}

export async function resolveImageSrc(src: string): Promise<string> {
  if (!src) return '';
  if (!isIdbSrc(src)) return src;
  const cached = memoryCache.get(src);
  if (cached) return cached;

  const inflight = inflightResolves.get(src);
  if (inflight) return inflight;

  const task = (async () => {
    try {
      const stored = await get<Blob | string>(src);
      if (!stored) return '';
      const blob = stored instanceof Blob ? stored : await dataUrlToBlob(stored);
      return registerObjectUrl(src, blob);
    } catch (err) {
      console.warn('Failed to resolve IndexedDB image:', src, err);
      return '';
    } finally {
      inflightResolves.delete(src);
    }
  })();

  inflightResolves.set(src, task);
  return task;
}

export async function warmImageCache(srcs: string[]): Promise<void> {
  const unique = Array.from(new Set(srcs.filter((s) => isIdbSrc(s) && !memoryCache.has(s))));
  if (unique.length === 0) return;
  await Promise.all(unique.map((s) => resolveImageSrc(s)));
}

export async function deleteImageKey(src: string): Promise<void> {
  if (!isIdbSrc(src)) return;
  const cached = memoryCache.get(src);
  if (cached && cached.startsWith('blob:')) {
    URL.revokeObjectURL(cached);
  }
  memoryCache.delete(src);
  try {
    await del(src);
  } catch {
    // ignore cleanup failures
  }
}

export async function exportImageAsDataUrl(src: string): Promise<string> {
  if (!src) return '';
  if (src.startsWith('data:')) return src;
  if (isIdbSrc(src)) {
    const stored = await get<Blob | string>(src);
    if (!stored) return '';
    return stored instanceof Blob ? await blobToDataUrl(stored) : stored;
  }
  try {
    const response = await fetch(src, { mode: 'cors' });
    if (!response.ok) return src;
    const blob = await response.blob();
    return await blobToDataUrl(blob);
  } catch {
    return src;
  }
}
