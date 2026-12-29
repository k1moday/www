import album1 from '../assets/samples/album-1.jpg';
import album2 from '../assets/samples/album-2.jpg';
import album3 from '../assets/samples/album-3.jpg';
import album4 from '../assets/samples/album-4.jpg';
import album5 from '../assets/samples/album-5.jpg';
import album6 from '../assets/samples/album-6.jpg';
import album7 from '../assets/samples/album-7.jpg';
import album8 from '../assets/samples/album-8.jpg';
import album9 from '../assets/samples/album-9.jpg';
import album10 from '../assets/samples/album-10.jpg';
import album11 from '../assets/samples/album-11.jpg';
import album12 from '../assets/samples/album-12.jpg';

import stage1 from '../assets/samples/stage-1.jpg';
import stage2 from '../assets/samples/stage-2.jpg';
import stage3 from '../assets/samples/stage-3.jpg';
import stage4 from '../assets/samples/stage-4.jpg';
import stage5 from '../assets/samples/stage-5.jpg';

export const SAMPLE_ALBUM_COVERS: Record<number, string> = {
  1: album1,
  2: album2,
  3: album3,
  4: album4,
  5: album5,
  6: album6,
  7: album7,
  8: album8,
  9: album9,
  10: album10,
  11: album11,
  12: album12,
};

export const SAMPLE_STAGE_PHOTOS: Record<number, string> = {
  1: stage1,
  2: stage2,
  3: stage3,
  4: stage4,
  5: stage5,
};

const LEGACY_SAMPLE_MAP: Record<string, string> = {
  '/samples/album-1.jpg': album1,
  '/samples/album-2.jpg': album2,
  '/samples/album-3.jpg': album3,
  '/samples/album-4.jpg': album4,
  '/samples/album-5.jpg': album5,
  '/samples/album-6.jpg': album6,
  '/samples/album-7.jpg': album7,
  '/samples/album-8.jpg': album8,
  '/samples/album-9.jpg': album9,
  '/samples/album-10.jpg': album10,
  '/samples/album-11.jpg': album11,
  '/samples/album-12.jpg': album12,
  '/samples/live-1.jpg': stage1,
  '/samples/live-2.jpg': stage2,
  '/samples/live-3.jpg': stage3,
  '/samples/live-4.jpg': stage4,
  '/samples/live-5.jpg': stage5,
};

export function migrateSampleSrc(src: string): string {
  if (!src) return src;
  return LEGACY_SAMPLE_MAP[src] ?? src;
}
