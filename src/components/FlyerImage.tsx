import type { Flyer } from '../types/zine';
import { ResolvedImage } from './ResolvedImage';

// Apply the same non-destructive framing to the canvas, editor and recap.
export function FlyerImage({ flyer, fit = 'cover', alt = '' }: {
  flyer: Flyer;
  fit?: 'cover' | 'contain';
  alt?: string;
}) {
  const contain = fit === 'contain' || flyer.keepWhole;
  const { x = 50, y = 50, zoom = 1 } = flyer.crop ?? {};
  const percent = (n: number) => Math.max(0, Math.min(100, n)) + '%';
  const focus = contain ? '50% 50%' : percent(x) + ' ' + percent(y);
  return (
    <ResolvedImage src={flyer.src} alt={alt} draggable={false} style={{
      display: 'block', width: '100%', height: '100%',
      backgroundColor: flyer.keepWhole ? '#fff' : undefined,
      objectFit: contain ? 'contain' : 'cover', objectPosition: focus,
      transformOrigin: focus,
      transform: !contain && zoom > 1 ? 'scale(' + Math.min(zoom, 3) + ')' : undefined,
    }} />
  );
}
