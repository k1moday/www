import { useLayoutEffect, useRef } from 'react';
import { FlyerImage } from '../FlyerImage';
import { Camera } from 'lucide-react';
import type { LiveShowItem, ZineDocument } from '../../types/zine';
import { shortDate, twoDigits } from '../../utils/pageLayout';
import { showArtwork } from '../../utils/showArtwork';
import '../../styles/lineup.css';

function nameKey(name: string) {
  return name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function summarize(shows: LiveShowItem[]) {
  const artists = new Map<string, number>();
  const venues = new Set<string>();
  for (const show of shows) {
    for (const name of new Set(show.artists.map(nameKey))) {
      if (name) artists.set(name, (artists.get(name) ?? 0) + 1);
    }
    const venue = nameKey(show.venue);
    if (venue) venues.add(JSON.stringify([nameKey(show.city), venue]));
  }
  return { artists, venues };
}

// Keep the original tab and reading order. A long festival can have several
// shorter shows alongside it, so fixed odd/even columns drift out of sync.
function packColumns(container: HTMLElement, columns: number) {
  const cards = Array.from(container.querySelectorAll<HTMLElement>('.recap-entry'));
  const heights = cards.map(card => card.offsetHeight);
  const next = Array.from({ length: columns }, (_, i) => i * 5);
  cards.forEach((card, i) => {
    const column = next.indexOf(Math.min(...next));
    card.style.left = column * 375 + 'px';
    card.dataset.column = String(column);
    card.style.top = next[column] + 'px';
    next[column] += heights[i] + 5;
  });
  container.style.height = Math.max(...next) - 5 + 'px';
}

export function Lineup({ doc, shows, columns, illustrated, onChoose }: {
  columns: number;
  illustrated: boolean;
  doc: ZineDocument;
  shows: LiveShowItem[];
  onChoose?: (id: string) => void;
}) {
  const { artists, venues } = summarize(shows);
  const list = useRef<HTMLDivElement>(null);
  const flow = doc.settings.lineupFlow ?? (columns > 2 ? 'rows' : 'columns');
  const mode = shows.length > 3 || columns > 2 ? flow : shows.length === 3 ? 'trio' : 'stack';

  useLayoutEffect(() => {
    const container = list.current;
    if (!container || mode !== 'columns') return;
    const pack = () => packColumns(container, columns);
    pack();
    // Re-pack when a webfont loads or an artist wraps during editing.
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(pack);
    for (const card of container.children) observer.observe(card);
    return () => observer.disconnect();
  }, [mode, shows, columns, illustrated]);

  const artistCount = doc.settings.lineupArtistCount ?? artists.size;
  const artworkByShow = doc.settings.lineupWithArt ? showArtwork(doc) : undefined;
  const artistLabel = artistCount === 1 ? 'ARTIST' : 'ARTISTS';
  const showLabel = shows.length === 1 ? 'SHOW' : 'SHOWS';
  const venueLabel = venues.size === 1 ? 'VENUE' : 'VENUES';
  return (
    <>
      {illustrated ? (
        <div className="live-totals">
          <h3>{doc.meta.liveSectionTitle}</h3>
          <span><b>{twoDigits(shows.length)}</b> {showLabel}</span>
          <span><b>{twoDigits(artistCount)}</b> {artistLabel}</span>
          <span><b>{twoDigits(venues.size)}</b> {venueLabel}</span>
        </div>
      ) : (
        <>
          <div className="recap-intro" data-wide={columns > 2}>
            <header className="recap-title">RECAP {doc.meta.year}</header>
            <div className="recap-total">{shows.length}<span>{showLabel}<br />RECORDED</span></div>
          </div>
          <div className="recap-band"><span>THE FULL LINEUP</span><span>{artistCount} {artistLabel}</span></div>
        </>
      )}
      <div key={mode} ref={list} className="recap-list" data-mode={mode}
        style={mode === 'rows' ? { gridTemplateColumns: 'repeat(' + columns + ', 369px)' } : undefined}>
        {!shows.length && <div className="archive-empty">暂无现场记录</div>}
        {shows.map((show, i) => {
          const artwork = artworkByShow?.get(show.id);
          const names = show.artists.map(name => name.trim()).filter(Boolean);
          const festival = /音乐节|音樂節|音楽祭|フェス|festival|\bfest\b/i.test(show.title);
          const camera = (show.hasPhotoRecord || show.photos.length > 0) &&
            <Camera size={illustrated ? 18 : 19} strokeWidth={illustrated ? 1.6 : 2.3} aria-label="有现场照片" />;
          return (
            <button type="button" key={show.id} className="recap-entry" data-column={mode === 'rows' ? i % columns : undefined} onClick={() => onChoose?.(show.id)}>
              <div className="recap-date">
                {illustrated && <b>{twoDigits(i + 1)}</b>}
                <time>{shortDate(show.date)}</time>
                {festival && <span>FESTIVAL</span>}
                {illustrated && camera}
              </div>
              <div className="recap-block">
                {artwork && (
                  <div className="recap-poster"><FlyerImage flyer={artwork} fit={doc.settings.flyerFit} /></div>
                )}
                <div className="recap-names">
                  {names.length ? names.map((artist, i) => (
                    <span key={i}>{i > 0 && ' '}<span className="recap-artist">
                      <b data-emphasis={show.featuredArtists?.includes(artist) ?? (names.length === 1 || (artists.get(nameKey(artist)) ?? 0) > 1)}>{artist}</b>
                      {i < names.length - 1 && <i>&nbsp;/</i>}
                    </span></span>
                  )) : <b data-emphasis>{show.title || '—'}</b>}
                </div>
                {(show.venue || show.city) && <div className="recap-location">@ {show.venue || show.city}</div>}
                {!illustrated && camera}
              </div>
            </button>
          );
        })}
      </div>
      {!illustrated && <footer className="recap-band">
        <span>{artistCount} {artistLabel} · {shows.length} {showLabel} · {venues.size} {venueLabel}</span>
        {doc.meta.author && <span>BY {doc.meta.author}</span>}
      </footer>}
    </>
  );
}
