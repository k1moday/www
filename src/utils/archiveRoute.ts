import type { PosterSettings, ViewMode } from '../types/zine';

// Short links open the last layout for that page. Specific links also select a
// layout, without changing the project (which lives in the URL query string).
export function readArchiveRoute(hash: string): {
  mode: ViewMode;
  settings?: Partial<PosterSettings>;
} | undefined {
  const [, mode, layout] = /^#\/(albums|lives)(?:\/([a-z]+))?\/?$/.exec(hash) ?? [];
  if (mode === 'albums') {
    return layout === 'classic' || layout === 'grid'
      ? { mode, settings: { albumPage: layout } } : { mode };
  }
  if (mode === 'lives') {
    return layout === 'squares' || layout === 'lineup' || layout === 'flyers' || layout === 'classic'
      ? { mode, settings: { livePage: layout } } : { mode };
  }
}
