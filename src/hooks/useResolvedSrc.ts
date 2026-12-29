import { useEffect, useState } from 'react';
import {
  getCachedResolvedSrc,
  isIdbSrc,
  resolveImageSrc,
  subscribeImageCache,
} from '../utils/imageStore';

export function useResolvedSrc(src: string): string {
  const needsAsync = Boolean(src && isIdbSrc(src));
  const [, setVersion] = useState(0);

  useEffect(() => {
    if (!needsAsync) return;
    let active = true;
    const cached = getCachedResolvedSrc(src);
    if (!cached) {
      void resolveImageSrc(src).then(() => {
        if (active) setVersion((v) => v + 1);
      });
    }
    const unsub = subscribeImageCache(() => {
      if (active) setVersion((v) => v + 1);
    });
    return () => {
      active = false;
      unsub();
    };
  }, [src, needsAsync]);

  if (!src) return '';
  if (!needsAsync) return src;
  return getCachedResolvedSrc(src);
}
