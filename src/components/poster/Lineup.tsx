import { useLayoutEffect, useRef } from 'react';
import { FlyerImage } from '../FlyerImage';
import { Camera } from 'lucide-react';
import type { LiveShowItem, ZineDocument } from '../../types/zine';
import { shortDate, twoDigits } from '../../utils/pageLayout';
import { festivalName, type RecapLayout } from '../../utils/recap';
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

function Artists({ show, artists }: { show: LiveShowItem; artists: Map<string, number> }) {
  const names = show.artists.map(name => name.trim()).filter(Boolean);
  return (
    <div className="recap-names">
      {names.length ? names.map((artist, i) => (
        <span key={i}>{i > 0 && ' '}<span className="recap-artist">
          <b data-emphasis={show.featuredArtists?.includes(artist) ?? (names.length === 1 || (artists.get(nameKey(artist)) ?? 0) > 1)}>{artist}</b>
          {i < names.length - 1 && <i>&nbsp;/</i>}
        </span></span>
      )) : <b data-emphasis>{show.title || '—'}</b>}
    </div>
  );
}

function cameraFor(show: LiveShowItem, illustrated: boolean) {
  return (show.hasPhotoRecord || show.photos.length > 0) &&
    <Camera size={illustrated ? 18 : 19} strokeWidth={illustrated ? 1.6 : 2.3} aria-label="有现场照片" />;
}

export function Lineup({ doc, recap, illustrated, onChoose }: {
  recap: RecapLayout;
  illustrated: boolean;
  doc: ZineDocument;
  onChoose?: (id: string) => void;
}) {
  const { entries, columns, mode } = recap;
  const { artists, venues } = summarize(doc.liveShows);
  const list = useRef<HTMLDivElement>(null);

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
  }, [mode, entries, columns, illustrated]);

  const artistCount = doc.settings.lineupArtistCount ?? artists.size;
  const artworkByShow = doc.settings.lineupWithArt ? showArtwork(doc) : undefined;
  const artistLabel = artistCount === 1 ? 'ARTIST' : 'ARTISTS';
  const showLabel = entries.length === 1 ? 'SHOW' : 'SHOWS';
  const venueLabel = venues.size === 1 ? 'VENUE' : 'VENUES';
  return (
    <>
      {illustrated ? (
        <div className="live-totals">
          <h3>{doc.meta.liveSectionTitle}</h3>
          <span><b>{twoDigits(entries.length)}</b> {showLabel}</span>
          <span><b>{twoDigits(artistCount)}</b> {artistLabel}</span>
          <span><b>{twoDigits(venues.size)}</b> {venueLabel}</span>
        </div>
      ) : (
        <>
          <div className="recap-intro" data-wide={columns > 2}>
            <header className="recap-title">RECAP {doc.meta.year}</header>
            <div className="recap-total">{entries.length}<span>{showLabel}<br />RECORDED</span></div>
          </div>
          <div className="recap-band"><span>THE FULL LINEUP</span><span>{artistCount} {artistLabel}</span></div>
        </>
      )}
      <div key={mode} ref={list} className="recap-list" data-mode={mode}
        style={mode === 'rows' ? { gridTemplateColumns: 'repeat(' + columns + ', 369px)' } : undefined}>
        {!entries.length && <div className="archive-empty">暂无现场记录</div>}
        {entries.map(({ days, column, span }, i) => {
          const show = days[0];
          const artwork = days.map(day => artworkByShow?.get(day.id)).find(Boolean);
          const festival = festivalName(show.title);
          const camera = cameraFor(show, illustrated);
          const poster = artwork && (
            <div className="recap-poster"><FlyerImage flyer={artwork} fit={doc.settings.flyerFit} /></div>
          );
          if (days.length > 1) {
            const wide = span === 2 || mode === 'stack' || (mode === 'trio' && i === 0);
            const location = [show.city, show.venue].filter(part => part && part !== festival).join(' · ');
            return (
              <section key={show.id} className="recap-entry recap-festival" data-wide={wide}
                data-column={mode === 'rows' ? column : undefined}
                style={span === 2 ? { gridColumn: 'span 2' } : undefined}>
                <div className="recap-date">
                  {illustrated && <b>{twoDigits(i + 1)}</b>}
                  <strong>{festival}</strong>
                  <span>{days.length} DAYS</span>
                </div>
                <div className="recap-block">
                  {poster}
                  <div className="recap-days">
                    {days.map(day => (
                      <button key={day.id} type="button" onClick={() => onChoose?.(day.id)}>
                        <time>{shortDate(day.date)} {cameraFor(day, illustrated)}</time>
                        <Artists show={day} artists={artists} />
                      </button>
                    ))}
                  </div>
                  {location && <div className="recap-location">@ {location}</div>}
                </div>
              </section>
            );
          }
          return (
            <button type="button" key={show.id} className="recap-entry" data-column={mode === 'rows' ? column : undefined} onClick={() => onChoose?.(show.id)}>
              <div className="recap-date">
                {illustrated && <b>{twoDigits(i + 1)}</b>}
                <time>{shortDate(show.date)}</time>
                {festival && <span>FESTIVAL</span>}
                {illustrated && camera}
              </div>
              <div className="recap-block">
                {poster}
                <Artists show={show} artists={artists} />
                {(show.venue || show.city) && <div className="recap-location">@ {show.venue || show.city}</div>}
                {!illustrated && camera}
              </div>
            </button>
          );
        })}
      </div>
      {!illustrated && <footer className="recap-band">
        <span>{artistCount} {artistLabel} · {entries.length} {showLabel} · {venues.size} {venueLabel}</span>
        {doc.meta.author && <span>BY {doc.meta.author}</span>}
      </footer>}
    </>
  );
}
