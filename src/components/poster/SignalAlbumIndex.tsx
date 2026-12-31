import type { CSSProperties } from 'react';
import type { AlbumFieldToggles, AlbumItem, PosterSettings } from '../../types/zine';
import disc from '../../assets/signal-disc.png';
import { ResolvedImage } from '../ResolvedImage';

interface SignalAlbumIndexProps {
  mode: Exclude<PosterSettings['signalIndex'], 'grid' | undefined>;
  albums: AlbumItem[];
  rankAt: (index: number) => string;
  fields: AlbumFieldToggles;
  extras: boolean;
  columns: PosterSettings['compactListCols'];
  onSelect?: (id: string) => void;
}

export function SignalAlbumIndex({ mode, albums, rankAt, fields, extras, columns, onSelect }: SignalAlbumIndexProps) {
  function record(album: AlbumItem, index: number) {
    const feature = mode === 'featured' && index === 0;
    const rank = rankAt(index);
    const select = () => onSelect?.(album.id);
    const details = extras && [
      fields.year && album.year,
      fields.genre && album.genre,
      fields.rating && `★ ${album.rating.toFixed(1)}`,
      fields.tags && album.tags.join(' / '),
    ].filter(Boolean).join(' · ');

    const number = <span className="signal-number">{rank}</span>;
    const credit = (
      <>
        <strong>{album.title || '未命名专辑'}</strong>
        {fields.artist && album.artist && <span className="signal-artist">{album.artist}</span>}
      </>
    );
    const notes = (
      <>
        {details && <span className="signal-details">{details}</span>}
        {(feature || extras) && fields.review && album.review && (
          <span className="signal-review">{album.review}</span>
        )}
        {(feature || extras || mode === 'adjacent') && fields.favoriteTrack && album.favoriteTrack && (
          <span className="signal-track">♫　{album.favoriteTrack}</span>
        )}
      </>
    );

    if (mode !== 'featured') {
      const sleeve = (
        <span className="signal-tile">
          <ResolvedImage src={album.coverSrc} alt="" />
          <span>{rank}</span>
        </span>
      );
      const caption = <span className="signal-credit">{credit}{notes}</span>;
      if (mode === 'adjacent') {
        return (
          <button type="button" key={album.id} className="signal-entry" onClick={select}>
            {sleeve}{caption}
          </button>
        );
      }
      return (
        <div className="signal-paired-entry" key={album.id}>
          <button type="button" className="signal-cover-link" onClick={select} tabIndex={-1}
            aria-label={`${rank} ${album.title}`}>
            {sleeve}
          </button>
          <button type="button" className="signal-caption" onClick={select}>
            {number}{caption}
          </button>
        </div>
      );
    }

    return (
      <button key={album.id} type="button" className="signal-record" onClick={select}>
        <span className="signal-sleeve">
          {feature && <img src={disc} alt="" className="signal-peek" />}
          <span className="signal-jacket">
            <ResolvedImage src={album.coverSrc} alt="" />
          </span>
        </span>
        {!feature && number}
        <span className="signal-record-info">
          {feature ? (
            <span className="signal-lead-heading">
              {number}
              <span className="signal-credit">{credit}</span>
            </span>
          ) : credit}
          {notes}
        </span>
      </button>
    );
  }

  if (mode !== 'featured') {
    const rows = Math.ceil(albums.length / 2);
    const regularRows = mode === 'paired' ? 7 : 6;
    const density = rows > 8 ? 'dense' : rows > regularRows ? 'medium' : 'regular';
    return (
      <div className="signal-index signal-catalog" data-density={density} style={{ '--rows': rows } as CSSProperties}>
        {Array.from({ length: rows }, (_, row) => {
          const i = row * 2;
          return (
            <div className="signal-catalog-row" key={albums[i].id}>
              {record(albums[i], i)}
              {albums[i + 1] && record(albums[i + 1], i + 1)}
            </div>
          );
        })}
      </div>
    );
  }

  const [lead, ...rest] = albums;
  const entries = rest.slice(2);
  const double = columns === 2 || (columns === 'auto' && albums.length > 12);
  return (
    <div className="signal-index">
      {record(lead, 0)}
      {rest.length > 0 && (
        <div className="signal-pair">
          {rest.slice(0, 2).map((album, i) => record(album, i + 1))}
        </div>
      )}
      {entries.length > 0 && (
        <div className="signal-list" data-columns={double ? 2 : 1}>
          {entries.map((album, i) => record(album, i + 3))}
        </div>
      )}
    </div>
  );
}
