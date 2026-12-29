import type { Flyer, ZineDocument } from '../types/zine';

type Source = Pick<ZineDocument, 'liveShows' | 'flyers'>;

// Older projects matched unnamed pairs by their original list position.
// An explicit empty showIds array means the poster belongs only to the wall.
export function showArtwork({ liveShows, flyers = [] }: Source) {
  const pairs = new Map<string, Flyer>();
  const ids = new Set(liveShows.map(show => show.id));
  for (const flyer of flyers) {
    for (const id of flyer.showIds ?? []) {
      if (ids.has(id) && !pairs.has(id)) pairs.set(id, flyer);
    }
  }
  liveShows.forEach(({ id }, i) => {
    const poster = flyers[i];
    if (poster && !poster.showIds && !pairs.has(id)) pairs.set(id, poster);
  });
  return pairs;
}

// Materialise positional pairs before either list changes order. A festival
// poster can be shared by multiple dates, including in imported backups.
export function pinArtwork(doc: Source) {
  if (!doc.flyers?.some(flyer => !flyer.showIds) || !doc.liveShows.length) return;
  const pairs = showArtwork(doc);
  doc.flyers.forEach((poster, i) => {
    if (poster.showIds) return;
    const show = doc.liveShows[i];
    poster.showIds = show && pairs.get(show.id) === poster ? [show.id] : [];
  });
}

export function linkArtwork(flyers: Flyer[], showId: string, flyerId: string) {
  for (const poster of flyers) {
    const others = poster.showIds?.filter(id => id !== showId) ?? [];
    poster.showIds = poster.id === flyerId ? [...others, showId] : others;
  }
  return flyers;
}
