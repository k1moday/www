import { resolveImageSrc } from './imageStore';

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (h >= 0 && h < 60) {
    r = c;
    g = x;
  } else if (h >= 60 && h < 120) {
    r = x;
    g = c;
  } else if (h >= 120 && h < 180) {
    g = c;
    b = x;
  } else if (h >= 180 && h < 240) {
    g = x;
    b = c;
  } else if (h >= 240 && h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export async function extractEditorialAccent(
  src: string,
  fallback = '#B84A33'
): Promise<string> {
  if (!src) return fallback;
  const resolved = await resolveImageSrc(src);
  if (!resolved) return fallback;

  return new Promise((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(resolved) && !resolved.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        const size = 32;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallback);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // Weighted hue histogram (12 buckets of 30deg) favoring vivid mid-tone pixels
        const buckets = new Array<number>(12).fill(0);
        const sumH = new Array<number>(12).fill(0);
        const sumS = new Array<number>(12).fill(0);
        let fallbackR = 0;
        let fallbackG = 0;
        let fallbackB = 0;
        let fallbackCount = 0;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 180) continue;

          fallbackR += r;
          fallbackG += g;
          fallbackB += b;
          fallbackCount += 1;

          const [h, s, l] = rgbToHsl(r, g, b);
          if (l < 12 || l > 90 || s < 14) continue;
          const bucket = Math.floor(h / 30) % 12;
          const weight = (s / 100) * (1 - Math.abs(l - 50) / 50 + 0.25);
          buckets[bucket] += weight;
          sumH[bucket] += h * weight;
          sumS[bucket] += s * weight;
        }

        let bestIdx = -1;
        let bestWeight = 0;
        for (let i = 0; i < 12; i++) {
          if (buckets[i] > bestWeight) {
            bestWeight = buckets[i];
            bestIdx = i;
          }
        }

        if (bestIdx !== -1 && bestWeight > 0.5) {
          const hue = Math.round(sumH[bestIdx] / bestWeight) % 360;
          const rawSat = sumS[bestIdx] / bestWeight;
          // Editorial restraint: keep saturation refined and legible
          const sat = Math.max(38, Math.min(68, Math.round(rawSat * 0.92)));
          resolve(hslToHex(hue, sat, 47));
          return;
        }

        if (fallbackCount > 0) {
          const [h, s] = rgbToHsl(
            fallbackR / fallbackCount,
            fallbackG / fallbackCount,
            fallbackB / fallbackCount
          );
          resolve(hslToHex(h, Math.max(24, Math.min(48, s + 18)), 44));
          return;
        }

        resolve(fallback);
      } catch {
        resolve(fallback);
      }
    };
    img.onerror = () => resolve(fallback);
    img.src = resolved;
  });
}

export function adjustAccentForDarkSurface(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FF4218';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const [h, s, l] = rgbToHsl(r, g, b);
  return hslToHex(h, Math.max(44, Math.min(86, s)), Math.max(58, Math.min(68, l + 13)));
}

export function adjustAccentForLightSurface(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#0B0B0B';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const [h, s, l] = rgbToHsl(r, g, b);
  return hslToHex(h, Math.max(36, Math.min(82, s)), Math.max(34, Math.min(46, l - 4)));
}

export function resolveCustomAccent(hex: string, isDark: boolean): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return isDark ? '#FF4218' : '#0B0B0B';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const [h, s, l] = rgbToHsl(r, g, b);

  if (isDark) {
    if (l < 18) return '#F1F3F5';
    if (l < 48) return hslToHex(h, Math.min(96, s), 60);
    return hex;
  }

  if (l > 82) return hslToHex(h, Math.min(85, s), 40);
  if (h >= 50 && h <= 95 && l >= 44 && s >= 70) {
    return hslToHex(h, Math.min(92, s), 34);
  }
  return hex;
}
