import { Lineup } from './Lineup';
import { Plus } from 'lucide-react';
import type { RefObject } from 'react';
import type { LivePhoto, LiveShowItem, ZineDocument } from '../../types/zine';
import { bookLayout, shortDate, twoDigits } from '../../utils/pageLayout';
import { ResolvedImage } from '../ResolvedImage';
import { FlyerWall } from './FlyerWall';
import { SignalCover } from './SignalCover';
import { LiveCoda } from './LiveCoda';

interface PageProps {
  doc: ZineDocument;
  page: number;
  posterRef?: RefObject<HTMLDivElement | null>;
  onChoose?: (id: string) => void;
  onFocus?: (id: string, photo: LivePhoto) => void;
  onUpload?: (id: string, files: File[]) => void;
  onFlyers?: (files: File[]) => void;
  onPickFiles?: () => void;
}

function LiveRow({ show, number, doc, onChoose, onFocus, onUpload }: PageProps & {
  show: LiveShowItem; number: number;
}) {
  const { settings } = doc;
  const photos = settings.mainPhotoOnly ? show.photos.slice(0, 1) : show.photos;
  const names = show.artists.join(' / ');
  const headline = (settings.squareCaption === 'title' ? show.title : names) || show.title || names || '—';
  const venue = [show.city, show.venue].filter(Boolean).join('   ·   ');
  const stack = photos.length >= 4;
  const photoButton = (photo: LivePhoto) => (
    <button className="log-photo" key={photo.id} type="button" title="调整照片焦点或选为主图"
      onClick={() => onFocus?.(show.id, photo)}>
      <ResolvedImage src={photo.src} alt={photo.caption || headline}
        style={{ objectPosition: photo.posX + '% ' + photo.posY + '%',
          transformOrigin: photo.posX + '% ' + photo.posY + '%', transform: 'scale(' + photo.scale + ')' }} />
    </button>
  );

  return (
    <article className="log-row" data-count={photos.length}
      onDragOver={event => event.preventDefault()}
      onDrop={event => {
        event.preventDefault();
        const files = Array.from(event.dataTransfer.files).filter(file => file.type.startsWith('image/'));
        if (files.length) onUpload?.(show.id, files);
      }}>
      <button className="log-info" type="button" onClick={() => onChoose?.(show.id)}>
        <b>{twoDigits(number)}</b>
        <div>
          <strong data-long={headline.length > 28}>{headline}</strong>
          {venue && <span>{venue}</span>}
        </div>
        <time>{shortDate(show.date)}</time>
      </button>
      <div className="log-frames">
        {!photos.length && <button className="log-photo log-missing" type="button"
          onClick={() => onChoose?.(show.id)} aria-label="编辑现场照片"><Plus size={50} strokeWidth={1} /></button>}
        {photos.slice(0, stack ? 2 : 3).map(photoButton)}
        {stack && <div className="log-stack">{photos.slice(2).map(photoButton)}</div>}
      </div>
    </article>
  );
}

function AlbumGrid({ doc, page, onChoose }: PageProps) {
  const { settings, albums } = doc;
  const size = settings.albumPageSize ?? 12;
  const cols = size <= 12 ? 3 : size <= 20 ? 4 : 5;
  const start = page * size;
  return (
    <div className="record-matrix" data-cols={cols} style={{ gridTemplateColumns: 'repeat(' + cols + ', minmax(0, 1fr))' }}>
      {albums.slice(start, start + size).map((album, i) => (
        <button key={album.id} type="button" title={album.title + ' · ' + album.artist} onClick={() => onChoose?.(album.id)}>
          <div className="matrix-cover">
            {album.coverSrc ? <ResolvedImage src={album.coverSrc} alt="" /> : <Plus size={38} strokeWidth={1} />}
          </div>
          <div className="matrix-detail">
            <b>{twoDigits(settings.albumStartRank + start + i)}</b>
            <div><strong>{album.title || '—'}</strong>{settings.albumFields.artist && <span>{album.artist}</span>}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

export function ArchivePage(props: PageProps) {
  const { doc, page, posterRef } = props;
  const { layout, count, shows, items, size, illustrated } = bookLayout(doc);
  const live = layout === 'squares';
  const columns = Math.max(2, Math.min(doc.settings.lineupColumns ?? 2, shows.length, 5));
  const { meta } = doc;
  const start = page * size;
  return (
    <div id="echoes-poster-canvas" ref={posterRef} className={'archive-print print-' + layout}
      data-signal-live={illustrated || undefined}
      style={layout === 'lineup' ? { width: 30 + columns * 375 } : undefined}>
      {illustrated && <SignalCover doc={doc} format={live ? 'squares' : 'lineup'} />}
      {layout === 'flyers' ? (
        <FlyerWall doc={doc} onUpload={props.onFlyers} onPickFiles={props.onPickFiles} />
      ) : layout === 'lineup' ? (
        <Lineup doc={doc} shows={shows} columns={columns} illustrated={illustrated} onChoose={props.onChoose} />
      ) : (
        <>
          {!illustrated && <header className="archive-head">
            <Plus size={52} strokeWidth={1.7} />
            <h2>{live ? meta.liveSectionTitle || '年度现场' : meta.albumSectionTitle || '年度专辑'}</h2>
            <div>{live ? 'LIVE' : 'ALBUM'}<br />INDEX</div>
            <b>{meta.year}</b>
          </header>}
          {live ? shows.slice(start, start + size).map((show, index) => (
            <LiveRow key={show.id} {...props} show={show} number={start + index + 1} />
          )) : <AlbumGrid {...props} />}
          {!items.length && <div className="archive-empty">暂无{live ? '现场' : '专辑'}记录</div>}
          {!illustrated && <footer className="archive-foot">
            <span>{meta.author}</span>
            <span>{twoDigits(items.length)} {live ? 'SHOWS' : 'RECORDS'}</span>
            <span>PAGE &nbsp;{twoDigits(page + 1)} / {twoDigits(count)}</span>
          </footer>}
        </>
      )}
      {illustrated && <LiveCoda meta={meta} portrait={doc.settings.livePaper === 'portrait'}
        sheet={live ? { page, count, total: items.length } : undefined} />}
    </div>
  );
}
