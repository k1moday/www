import type { ImgHTMLAttributes } from 'react';
import { useResolvedSrc } from '../hooks/useResolvedSrc';

interface ResolvedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
}

function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) && !url.startsWith(window.location.origin);
}

export function ResolvedImage({ src, alt = '', ...rest }: ResolvedImageProps) {
  const resolved = useResolvedSrc(src);
  if (!resolved) {
    return null;
  }
  const crossOrigin = isExternalUrl(resolved) ? 'anonymous' : undefined;
  return <img src={resolved} alt={alt} crossOrigin={crossOrigin} {...rest} />;
}
