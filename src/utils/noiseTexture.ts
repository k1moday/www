let cachedNoiseUrl: string | null = null;
let inflightNoise: Promise<string> | null = null;

/**
 * Generates a tileable 128x128 monochrome analog film/paper grain texture as a
 * lightweight same-origin blob: ObjectURL via Canvas 2D so it renders identically
 * in live DOM and modern-screenshot exports without bloating DOM with base64.
 */
export function loadNoiseTextureUrl(): Promise<string> {
  if (cachedNoiseUrl) return Promise.resolve(cachedNoiseUrl);
  if (inflightNoise) return inflightNoise;
  if (typeof document === 'undefined') return Promise.resolve('');

  inflightNoise = new Promise<string>((resolve) => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      inflightNoise = null;
      resolve('');
      return;
    }

    const imgData = ctx.createImageData(size, size);
    const buf = imgData.data;

    // Deterministic pseudo-random generator for clean, repeatable print grain
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < buf.length; i += 4) {
      const val = Math.floor(rand() * 255);
      const alpha = Math.floor(rand() * 88);
      buf[i] = val;
      buf[i + 1] = val;
      buf[i + 2] = val;
      buf[i + 3] = alpha;
    }

    ctx.putImageData(imgData, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) {
        inflightNoise = null;
        resolve('');
        return;
      }
      cachedNoiseUrl = URL.createObjectURL(blob);
      inflightNoise = null;
      resolve(cachedNoiseUrl);
    }, 'image/png');
  });

  return inflightNoise;
}
