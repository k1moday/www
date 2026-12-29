import signal from '../../assets/signal.png';
import { SignalCover } from './SignalCover';
import { ArtTitle } from './ArtTitle';
import { PlaybookCover } from './PlaybookCover';
import sampler from '../../assets/sampler.png';
import type { Edition } from '../../data/editions';
import type { ZineDocument } from '../../types/zine';
import artwork from '../../assets/echoes-panels.png';
import { ResolvedImage } from '../ResolvedImage';

export function ArtStrip({ scene }: { scene: Edition['theme'] }) {
  return (
    <span className="art-strip" data-scene={scene} aria-hidden="true">
      <img src={scene === 'signal' ? signal : scene === 'playbook' ? sampler : artwork} alt="" draggable={false} />
    </span>
  );
}

function CoverDisplay({ doc }: { doc: ZineDocument }) {
  const { settings, albums, liveShows, viewMode } = doc;
  const live = viewMode === 'lives';
  const shows = settings.liveRankMode === 'chronological'
    ? liveShows.slice().sort((a, b) => b.date.localeCompare(a.date))
    : liveShows;
  const frames = live
    ? shows.flatMap((show) => show.photos.map((photo) => ({ src: photo.src, title: show.title })))
    : albums.map((album) => ({ src: album.coverSrc, title: album.title }));
  const covers = frames.filter((item) => item.src).slice(0, 3);
  if (!covers.length) return <ArtStrip scene="jewel-case" />;

  const number = live ? (settings.liveRankMode === 'chronological' ? 'LIVE' : shows.findIndex(
    (show) => show.photos.some((photo) => photo.src)) + 1)
    : settings.albumStartRank + albums.findIndex((album) => album.coverSrc);
  return (
    <div className="display-stage">
      <div className="display-orbits" aria-hidden="true"><i /><i /><i /></div>
      <div className="display-sleeves">
        {covers.map((item, idx) => (
          <div className="display-sleeve" key={idx}>
            <ResolvedImage src={item.src} alt={item.title} />
          </div>
        ))}
      </div>
      <div className="display-marker" aria-hidden="true">
        <span data-long={String(number).length > 2}>{number}</span>
      </div>
    </div>
  );
}

export function EditionHeader({ doc }: { doc: ZineDocument }) {
  const { meta, settings } = doc;
  const { theme } = settings;
  if (theme === 'signal') return <SignalCover doc={doc} />;
  if (theme === 'playbook') return <PlaybookCover doc={doc} />;
  const title = (
    <div className="edition-caption">
      <span className="edition-year">{meta.year}</span>
      <div className="edition-type">
        <h2><ArtTitle text={meta.title} settings={settings} /></h2>
        {meta.subtitle && <div>{meta.subtitle}</div>}
        {meta.author && <span>{meta.author}</span>}
      </div>
      <span className="edition-issue">{meta.issueNumber}</span>
    </div>
  );

  if (theme === 'jewel-case') {
    return (
      <header className="edition-header case-cover">
        <div className="case-label">
          <span>ECHOES</span>
          <span>{meta.statsText}</span>
          <i aria-hidden="true" />
        </div>
        <ArtStrip scene="jewel-case" />
        {title}
      </header>
    );
  }

  if (theme === 'blue-hour') {
    return (
      <header className="edition-header blue-cover">
        <div className="blue-spine"><span>ECHOES</span><i aria-hidden="true" /></div>
        <ArtStrip scene="blue-hour" />
        {title}
      </header>
    );
  }

  return (
    <header className="edition-header water-cover">
      <div className="water-opening">
        <ArtStrip scene="waterline" />
        <span className="water-logo">ECHOES</span>
      </div>
      <CoverDisplay doc={doc} />
      <ArtStrip scene="blue-hour" />
      {title}
    </header>
  );
}
