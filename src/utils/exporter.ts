import { domToBlob } from 'modern-screenshot';

export interface ExportOptions {
  format: 'png' | 'webp';
  scale: 2 | 3;
  filename: string;
}

async function waitForImages(node: HTMLElement): Promise<HTMLImageElement[]> {
  const imgs = Array.from(node.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
        });
      }
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // ignore decode error on broken/empty image
        }
      }
    })
  );
  return imgs;
}

function bakeLoadedImagesToDataUrls(imgs: HTMLImageElement[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const img of imgs) {
    if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) continue;
    const rawSrc = img.getAttribute('src') || '';
    const absSrc = img.currentSrc || img.src || '';
    if (!absSrc || absSrc.startsWith('data:')) continue;
    if (map.has(absSrc) && (!rawSrc || map.has(rawSrc))) continue;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.drawImage(img, 0, 0);
      const isPng = /\.png($|\?)/i.test(absSrc);
      const dataUrl = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', isPng ? undefined : 0.92);
      map.set(absSrc, dataUrl);
      if (rawSrc) map.set(rawSrc, dataUrl);
    } catch {
      // ignore tainted cross-origin images; fallback fetch will handle if allowed
    }
  }
  return map;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function renderPoster(node: HTMLElement, options: ExportOptions): Promise<Blob> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed even if font readiness rejects
    }
  }
  const imgs = await waitForImages(node);
  const baked = bakeLoadedImagesToDataUrls(imgs);

  // Brief paint settle
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

  const rect = node.getBoundingClientRect();
  const width = node.offsetWidth || Math.round(rect.width);
  const height = node.offsetHeight || Math.round(rect.height);

  const isWebp = options.format === 'webp';
  const blob = await domToBlob(node, {
    scale: options.scale,
    width,
    height,
    type: isWebp ? 'image/webp' : 'image/png',
    quality: isWebp ? 0.94 : undefined,
    fetchFn: async (url: string) => {
      const hit = baked.get(url);
      if (hit) return hit;
      try {
        const abs = new URL(url, window.location.href).href;
        const absHit = baked.get(abs);
        if (absHit) return absHit;
      } catch {
        // ignore invalid URL
      }
      return false;
    },
    onCloneNode: (cloned) => {
      if (!(cloned instanceof HTMLElement)) return;
      // The snapshotter freezes fractional widths on flex items. Reflow name
      // runs at their natural width so artist/venue lines keep their baselines.
      for (const run of cloned.querySelectorAll<HTMLElement>('.recap-artist, .recap-names b, .recap-names i')) {
        run.style.width = run.style.inlineSize = 'auto';
        run.style.height = run.style.blockSize = 'auto';
      }
      const heightSelectors = [
        '.recap-names', '.recap-location', '.recap-date', '.recap-block',
        '.poster-footer div:not(.pfoot-barcode-bars):not(.css-barcode)',
        '.poster-footer span:not(.obj-mini-barcode):not(.obj-play-dot):not(.phead-obj-ev-badge)',
        '.poster-section-meta',
        '.live-title',
        '.live-photobook-head',
        '.live-photobook-info',
        '.live-photobook-head > div',
        '.live-meta-line',
        '.live-meta-line span',
        '.live-meta-date',
        '.live-meta-seat',
        '.live-coord-badge',
        '.live-highlight',
        '.alb-compact-inline-meta',
        '.alb-compact-title',
        '.alb-compact-artist',
        '.alb-review',
        '.live-review',
        '.alb-compact-range-pill',
        '.live-rank-pill',
        '.pfoot-objects div:not(.pfoot-barcode-bars):not(.css-barcode)',
        '.pfoot-objects span:not(.obj-mini-barcode):not(.obj-play-dot)',
        '.obj-retail-tag div',
        '.obj-retail-tag span:not(.obj-mini-barcode):not(.obj-play-dot)',
        '.alb-obj-title',
        '.alb-obj-artist',
        '.alb-obj-meta',
        '.phead-obj-clinical div',
        '.phead-obj-clinical span:not(.obj-mini-barcode):not(.obj-play-dot)',
        '.phead-obj-clinical h2',
        '.phead-obj-cmyk div:not(.phead-obj-cmyk-bar)',
        '.phead-obj-cmyk span:not(.obj-mini-barcode):not(.obj-play-dot):not(.is-y):not(.is-m):not(.is-c)',
        '.phead-obj-cmyk h2',
        '.phead-obj-evidence div:not(.phead-obj-ev-badge)',
        '.phead-obj-evidence span:not(.obj-mini-barcode):not(.obj-play-dot):not(.phead-obj-ev-badge)',
        '.phead-obj-evidence h2',
        '.alb-compact-inline-head h2',
        '.alb-compact-inline-head span:not(.obj-mini-barcode):not(.obj-play-dot):not(.phead-obj-ev-badge):not(.is-y):not(.is-m):not(.is-c)',
      ].join(', ');
      const widthSelectors = [
        '.pfoot-wax > div',
        '.pfoot-barcode > div:not(.pfoot-barcode-bars)',
        '.pfoot-minimal span',
        '.poster-section-meta',
        '.live-title',
        '.live-photobook-info',
        '.live-photobook-head > div',
        '.live-meta-line span',
        '.live-meta-date',
        '.live-meta-seat',
        '.live-coord-badge',
        '.live-highlight',
        '.pfoot-objects-center',
        '.pfoot-objects-title',
        '.pfoot-objects-date',
        '.pfoot-objects-stats',
        '.pfoot-objects-ver',
        '.alb-obj-header-left',
        '.alb-obj-header-right',
        '.alb-obj-header span:not(.obj-mini-barcode):not(.obj-cmyk-dots)',
        '.alb-obj-meta span:not(.alb-obj-dot)',
        '.obj-retail-tag-head',
        '.obj-retail-tag-head span',
        '.obj-retail-tag-title',
        '.obj-retail-tag-sub',
        '.obj-retail-tag-track-text',
        '.obj-retail-tag-spec span:not(.obj-mini-barcode)',
        '.phead-obj-clinical-center',
        '.phead-obj-clinical-title',
        '.phead-obj-clinical-date',
        '.phead-obj-clinical-ver',
        '.phead-obj-cmyk-body',
        '.phead-obj-cmyk-top',
        '.phead-obj-cmyk-title',
        '.phead-obj-cmyk-ver',
        '.phead-obj-cmyk-meta',
        '.phead-obj-cmyk-meta-left',
        '.phead-obj-cmyk-meta span:not(.obj-play-dot)',
        '.phead-obj-ev-main',
        '.phead-obj-ev-pill',
        '.phead-obj-ev-title',
        '.phead-obj-ev-tag',
        '.phead-obj-ev-tag span:not(.obj-mini-barcode)',
        '.alb-compact-inline-head h2',
        '.alb-compact-inline-head span:not(.obj-mini-barcode):not(.obj-play-dot):not(.phead-obj-ev-badge):not(.is-y):not(.is-m):not(.is-c)',
      ].join(', ');

      for (const el of cloned.querySelectorAll(heightSelectors)) {
        if (el instanceof HTMLElement) {
          el.style.removeProperty('height');
          el.style.removeProperty('block-size');
        }
      }
      for (const el of cloned.querySelectorAll(widthSelectors)) {
        if (el instanceof HTMLElement) {
          el.style.removeProperty('width');
          el.style.removeProperty('inline-size');
        }
      }
    },
    style: {
      transform: 'none',
      margin: '0',
    },
  });

  if (!blob) {
    throw new Error(`${options.format.toUpperCase()} 导出失败`);
  }
  return blob;
}

export async function exportPosterNode(node: HTMLElement, options: ExportOptions): Promise<void> {
  const blob = await renderPoster(node, options);
  downloadBlob(blob, `${options.filename}.${options.format}`);
}
