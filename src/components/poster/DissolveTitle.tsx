import { useLayoutEffect, useRef, type ReactNode } from 'react';

import type { DissolvePattern } from '../../types/zine';
import { paintFragments } from './titleFragments';

type DissolveOptions = { strength: number; pattern: DissolvePattern; seed: number };

// Read the actual CSS line breaks, including balanced wraps. Only whole lines
// are drawn. Neither the threshold nor the texture restarts at a character.
function visualLines(source: HTMLElement) {
  const text = source.textContent ?? '';
  const node = source.firstChild;
  if (!node || node.nodeType !== Node.TEXT_NODE) return text.split('\n');
  const range = document.createRange();
  range.selectNodeContents(node);
  if (range.getClientRects().length < 2) return [text];
  const lines: string[] = [];
  let start = 0;
  for (const { index, segment } of new Intl.Segmenter().segment(text)) {
    if (segment === '\n') {
      lines.push(text.slice(start, index));
      start = index + 1;
    } else {
      range.setStart(node, start);
      range.setEnd(node, index + segment.length);
      if (range.getClientRects().length > 1) {
        lines.push(text.slice(start, index));
        start = index;
      }
    }
  }
  return [...lines, text.slice(start)];
}

function paint(source: HTMLElement, canvas: HTMLCanvasElement, options: DissolveOptions) {
  const style = getComputedStyle(source);
  const size = parseFloat(style.fontSize);
  const leading = parseFloat(style.lineHeight) || size * 1.2;
  const w = source.offsetWidth;
  const h = source.offsetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx || !w || !h) return;
  const scale = Math.min(3, 8192 / Math.max(w, h), Math.sqrt(12_000_000 / (w * h)));
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  ctx.font = `${style.fontStyle} ${style.fontWeight} ${size * scale}px ${style.fontFamily}`;
  ctx.letterSpacing = `${(parseFloat(style.letterSpacing) || 0) * scale}px`;
  ctx.fillStyle = style.color;

  // Paper cutouts keep their CSS backgrounds and rotations underneath the
  // common texture. All other faces use the native line breaks directly.
  const cutouts = Array.from(source.querySelectorAll('i'));
  let x0 = canvas.width, y0 = canvas.height, x1 = 0, y1 = 0;
  const runs = cutouts.length
    ? cutouts.map(el => ({ text: el.textContent ?? '', x: el.offsetLeft * scale, y: el.offsetTop * scale }))
    : visualLines(source).map((text, row) => ({ text, x: null, y: row * leading * scale }));
  for (const { text: raw, x, y } of runs) {
    const line = raw.trim().replace(/\s+/g, ' ');
    if (!line) continue;
    const m = ctx.measureText(line);
    const room = canvas.width - m.width;
    const left = x ?? (style.textAlign === 'center' ? room / 2 : /right|end/.test(style.textAlign) ? room : 0);
    const baseline = y + .5 * leading * scale + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
    ctx.fillText(line, left, baseline);
    x0 = Math.min(x0, Math.floor(left - m.actualBoundingBoxLeft));
    y0 = Math.min(y0, Math.floor(baseline - m.actualBoundingBoxAscent));
    x1 = Math.max(x1, Math.ceil(left + m.actualBoundingBoxRight));
    y1 = Math.max(y1, Math.ceil(baseline + m.actualBoundingBoxDescent));
  }
  x0 = Math.max(0, x0);
  y0 = Math.max(0, y0);
  const width = Math.min(canvas.width, x1) - x0;
  const height = Math.min(canvas.height, y1) - y0;
  if (width <= 0 || height <= 0) {
    source.style.opacity = '1';
    return;
  }

  const overlay = cutouts.length > 0;
  paintFragments(ctx, { x0, y0, width, height, em: size * scale, overlay, ...options });
  source.style.opacity = overlay ? '1' : '0';
}

export function DissolveTitle({ children, strength, pattern, seed }: DissolveOptions & { children: ReactNode }) {
  const text = useRef<HTMLSpanElement>(null);
  const layer = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const source = text.current;
    const canvas = layer.current;
    if (!source || !canvas) return;
    const draw = () => paint(source, canvas, { strength, pattern, seed });
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(source);
    document.fonts.addEventListener('loadingdone', draw);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', draw);
    };
  }, [strength, pattern, seed, children]);
  return (
    <span className="dissolve-title">
      <span className="dissolve-source" ref={text}>{children}</span>
      <canvas aria-hidden="true" ref={layer} />
    </span>
  );
}
