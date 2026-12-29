import '../../styles/flyers.css';
import type { ZineDocument } from '../../types/zine';
import { DEMO_ZINE_DOCUMENT } from '../../data/demoData';
import { posterTiles, twoDigits } from '../../utils/pageLayout';
import { FlyerImage } from '../FlyerImage';

interface WallProps {
  doc: ZineDocument;
  onPickFiles?: () => void;
  onUpload?: (files: File[]) => void;
}

// Empty-state artwork stays out of the user's files and JSON backup.
function FestivalSample() {
  const { albums, liveShows, meta } = DEMO_ZINE_DOCUMENT;
  return (
    <div className="flyer-festival">
      <div className="festival-name">FOREST ECHO<span> ’{meta.year.slice(-2)}</span></div>
      <div className="festival-days">
        {liveShows.map((show, i) => (
          <div key={show.id}>
            <b>{show.date.slice(5)}</b>
            <small>{show.city}</small>
            {albums.slice(i * 4, i * 4 + 4).map(album => <span key={album.id}>{album.artist}</span>)}
          </div>
        ))}
      </div>
      <div className="festival-stage">
        <img src={liveShows[1].photos[0].src} alt="" />
        <strong>OPEN AIR</strong>
        <span>SUMMER FESTIVAL / {meta.year}</span>
      </div>
      <div className="festival-caption">NAGANO &nbsp; + &nbsp; TOKYO &nbsp; + &nbsp; SHANGHAI</div>
    </div>
  );
}

function SampleFlyer({ index }: { index: number }) {
  const { albums, liveShows } = DEMO_ZINE_DOCUMENT;
  if (!index) return <FestivalSample />;
  const album = albums[index % albums.length];
  const show = liveShows[index % liveShows.length];
  const headliner = index % 2 ? album.artist : album.title;
  const bg = index % 5 === 0 ? show.photos[index % show.photos.length].src : album.coverSrc;
  return (
    <div className="flyer-example" data-ink={index % 7}>
      <img src={bg} alt="" />
      <span>{show.city} / {twoDigits(index + 1)} — {show.date.slice(0, 4)}</span>
      <strong data-long={headliner.length > 12}>{headliner}</strong>
      <small>{show.venue}<br />{show.date}</small>
    </div>
  );
}

export function FlyerWall({ doc, onUpload, onPickFiles }: WallProps) {
  const { flyers = [], settings } = doc;
  const even = settings.flyerLayout === 'even';
  const tiles = posterTiles(flyers.length || (even ? 36 : 40), even);
  return (
    <button type="button" className="flyer-wall" title={flyers.length ? '添加海报' : '示例拼贴 · 点击导入自己的海报'}
      onClick={onPickFiles} onDragOver={e => e.preventDefault()}
      onDrop={e => {
        e.preventDefault();
        const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
        if (files.length) onUpload?.(files);
      }}>
      {tiles.map(({ x, y, w, h }, i) => (
        <div key={flyers[i]?.id ?? i} className="flyer-tile" style={{
          fontSize: w * 768 * 0.1,
          left: Math.round(x * 768), top: Math.round(y * 1024),
          width: Math.round((x + w) * 768) - Math.round(x * 768),
          height: Math.round((y + h) * 1024) - Math.round(y * 1024),
        }}>
          {flyers[i] ? (
            <FlyerImage flyer={flyers[i]} fit={settings.flyerFit} alt={flyers[i].name} />
          ) : <SampleFlyer index={i} />}
        </div>
      ))}
    </button>
  );
}
