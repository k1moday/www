import { useState, type DragEvent } from 'react';
import type {
  LiveFieldToggles,
  LiveLayout,
  LivePhoto,
  LiveRankMode,
  LiveShowItem,
  PhotoFilterVariant,
  PhotoFrameVariant,
} from '../../types/zine';
import { LivePhotoCollage } from './LivePhotoCollage';
import { StarRating } from './AlbumSection';
import { ResolvedImage } from '../ResolvedImage';

interface LiveSectionProps {
  liveShows: LiveShowItem[];
  sectionIndex: string;
  sectionTitle: string;
  layout: LiveLayout;
  rankMode: LiveRankMode;
  frame: PhotoFrameVariant;
  filter: PhotoFilterVariant;
  fields: LiveFieldToggles;
  minimalChrome?: boolean;
  onSelectLive?: (id: string) => void;
  onPhotoClick?: (showId: string, photo: LivePhoto) => void;
  onDropFilesOnShow?: (showId: string, files: File[]) => void;
}

function padRank(idx: number): string {
  return String(idx + 1).padStart(2, '0');
}

function sortShows(shows: LiveShowItem[], rankMode: LiveRankMode): LiveShowItem[] {
  if (rankMode === 'chronological') {
    return shows.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }
  return shows;
}

export function LiveSection({
  liveShows,
  sectionIndex,
  sectionTitle,
  layout,
  rankMode,
  frame,
  filter,
  fields,
  minimalChrome,
  onSelectLive,
  onPhotoClick,
  onDropFilesOnShow,
}: LiveSectionProps) {
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const ordered = sortShows(liveShows, rankMode);
  const totalFrames = ordered.reduce((sum, s) => sum + s.photos.length, 0);

  const makeDropHandlers = (showId: string) => ({
    onDragOver: (e: DragEvent) => {
      if (!onDropFilesOnShow) return;
      if (e.dataTransfer.types.includes('Files')) {
        e.preventDefault();
        setDragOverId(showId);
      }
    },
    onDragLeave: () => {
      if (dragOverId === showId) setDragOverId(null);
    },
    onDrop: (e: DragEvent) => {
      if (!onDropFilesOnShow) return;
      e.preventDefault();
      setDragOverId(null);
      const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
      if (files.length > 0) {
        onDropFilesOnShow(showId, files);
      }
    },
  });

  const renderMetaDetails = (show: LiveShowItem) => (
    <>
      {fields.artists && show.artists.length > 0 && (
        <div className="live-artists-row">
          {show.artists.map((artist, i) => (
            <span key={`${artist}-${i}`}>
              {i > 0 && <span className="live-artist-sep"> / </span>}
              {artist}
            </span>
          ))}
        </div>
      )}
      {(fields.date || fields.cityVenue || fields.seatOrSpot) && (
        <div className="live-meta-line">
          {fields.date && show.date && <span className="live-meta-date">{show.date}</span>}
          {fields.cityVenue && (show.city || show.venue) && (
            <span className="live-coord-badge">
              {[show.city, show.venue].filter(Boolean).join(' // ')}
            </span>
          )}
          {fields.seatOrSpot && show.seatOrSpot && (
            <span className="live-meta-seat">@ {show.seatOrSpot}</span>
          )}
        </div>
      )}
      {fields.highlightTrack && show.highlightTrack && (
        <div className="live-highlight">Highlight · {show.highlightTrack}</div>
      )}
      {fields.review && show.review && <p className="live-review">{show.review}</p>}
      {fields.moodTags && show.moodTags.length > 0 && (
        <div className="p-tag-list">
          {show.moodTags.map((tag) => (
            <span key={tag} className="p-tag">
              {tag}
            </span>
          ))}
        </div>
      )}
    </>
  );

  const hideHead = layout === 'cinema-strips' && Boolean(minimalChrome) && sectionIndex === '01';

  return (
    <section>
      {!hideHead &&
        (layout === 'cinema-strips' ? (
          <div className="obj-section-strip">
            <div className="obj-section-strip-left">
              <span className="obj-cmyk-dots" aria-hidden="true">
                <i className="is-y" />
                <i className="is-m" />
                <i className="is-c" />
              </span>
              <span>
                {sectionIndex} // {sectionTitle}
              </span>
            </div>
            <span className="obj-section-strip-meta">
              {ordered.length} SHOWS · {totalFrames} FRAMES
            </span>
          </div>
        ) : (
          <div className="poster-section-head">
            <div className="poster-section-title-group">
              <span className="poster-section-index">{sectionIndex}</span>
              <h3 className="poster-section-title">{sectionTitle}</h3>
            </div>
            <span className="poster-section-meta">
              {ordered.length} SHOWS · {totalFrames} FRAMES
            </span>
          </div>
        ))}

      {ordered.length === 0 ? (
        <div className="poster-empty-notice">尚未添加现场记录，点击左侧「新增现场」即可上传 1–5 张照片</div>
      ) : layout === 'cinema-strips' ? (
        <div className="live-strips-stack">
          {ordered.map((show, idx) => {
            const showCmykBar = (ordered.length === 1 && idx === 0) || idx % 2 === 1;
            const stripPhotos = show.photos.slice(0, 5);
            const markerLabel =
              rankMode === 'ranked'
                ? String(idx + 1)
                : (show.date || '').slice(5, 10) || String(idx + 1);
            const tagSubline = [
              fields.cityVenue ? show.venue : '',
              fields.artists ? show.artists.join(' / ') : '',
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <article
                key={show.id}
                className={`live-strip-band${dragOverId === show.id ? ' live-drop-active' : ''}`}
                onClick={() => onSelectLive?.(show.id)}
                style={{ cursor: onSelectLive ? 'pointer' : 'default' }}
                {...makeDropHandlers(show.id)}
              >
                {showCmykBar && (
                  <div className="obj-cmyk-bar" aria-hidden="true">
                    <span className="is-w" />
                    <span className="is-y" />
                    <span className="is-m" />
                    <span className="is-c" />
                  </div>
                )}

                <div className="live-strip-media">
                  {stripPhotos.length === 0 ? (
                    <div className="live-strip-empty">
                      拖拽或 Ctrl+V 粘贴 1–5 张现场照片至此横幅
                    </div>
                  ) : (
                    <div
                      className="live-strip-photos"
                      data-count={Math.min(5, Math.max(1, stripPhotos.length))}
                    >
                      {stripPhotos.map((photo) => (
                        <div
                          key={photo.id}
                          className={`live-strip-frame pf-img-box filter-${filter}`}
                          onClick={(e) => {
                            if (!onPhotoClick) return;
                            e.stopPropagation();
                            onPhotoClick(show.id, photo);
                          }}
                          title={onPhotoClick ? '点击调整裁切焦点、缩放与图注' : undefined}
                        >
                          <ResolvedImage
                            src={photo.src}
                            alt={photo.caption || show.title}
                            style={{
                              objectPosition: `${photo.posX}% ${photo.posY}%`,
                              transform:
                                photo.scale > 1.001 ? `scale(${photo.scale})` : undefined,
                              transformOrigin: `${photo.posX}% ${photo.posY}%`,
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <span
                    className={`obj-evidence-marker${rankMode === 'chronological' ? ' is-date' : ''}`}
                  >
                    {markerLabel}
                  </span>

                  <div className="obj-retail-tag">
                    <div className="obj-retail-tag-head">
                      <span>LIVE // {(show.city || 'ARCHIVE').toUpperCase()}</span>
                      {fields.date && show.date && <span>{show.date}</span>}
                    </div>
                    <div className="obj-retail-tag-body">
                      <div className="obj-retail-tag-title">{show.title}</div>
                      {tagSubline && <div className="obj-retail-tag-sub">{tagSubline}</div>}
                      {(fields.highlightTrack && show.highlightTrack) || fields.rating ? (
                        <div className="obj-retail-tag-foot">
                          <span className="obj-retail-tag-track">
                            {fields.highlightTrack && show.highlightTrack && (
                              <>
                                <span className="obj-play-dot" aria-hidden="true">
                                  ▶
                                </span>
                                <span className="obj-retail-tag-track-text">
                                  {show.highlightTrack}
                                </span>
                              </>
                            )}
                          </span>
                          <span className="obj-retail-tag-spec">
                            <span className="obj-mini-barcode" aria-hidden="true" />
                            {fields.rating && <span>{show.rating.toFixed(1)}</span>}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : layout === 'ticket-wall' ? (
        <div className="live-section-list">
          {ordered.map((show, idx) => (
            <article
              key={show.id}
              className={`live-ticket-card${dragOverId === show.id ? ' live-drop-active' : ''}`}
              onClick={() => onSelectLive?.(show.id)}
              style={{ cursor: onSelectLive ? 'pointer' : 'default' }}
              {...makeDropHandlers(show.id)}
            >
              <div className="live-ticket-stub">
                <div className="live-ticket-date">{rankMode === 'ranked' ? 'LIVE RANK' : 'ARCHIVE'}</div>
                <div>
                  <div className="live-ticket-num">
                    {rankMode === 'ranked' ? padRank(idx) : (show.date || '').slice(5, 10) || padRank(idx)}
                  </div>
                  {fields.date && show.date && <div className="live-ticket-date" style={{ marginTop: 6 }}>{show.date}</div>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                  {fields.cityVenue && show.city && (
                    <div className="live-ticket-date" style={{ color: 'var(--p-ink)' }}>
                      {show.city}
                    </div>
                  )}
                  <div className="css-barcode" aria-hidden="true" />
                </div>
              </div>
              <div className="live-ticket-main">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                  <h4 className="live-title" style={{ fontSize: '20px', flex: 1, minWidth: 0 }}>
                    {show.title}
                  </h4>
                  {fields.rating && <StarRating value={show.rating} />}
                </div>
                <LivePhotoCollage
                  photos={show.photos}
                  preset={show.collagePreset}
                  frame={frame}
                  filter={filter}
                  showCaptions={fields.photoCaptions}
                  onPhotoClick={onPhotoClick ? (ph) => onPhotoClick(show.id, ph) : undefined}
                />
                {renderMetaDetails(show)}
              </div>
            </article>
          ))}
        </div>
      ) : layout === 'bento-collage' ? (
        <div className="live-bento-grid">
          {ordered.map((show, idx) => (
            <article
              key={show.id}
              className={`live-bento-card${idx === 0 ? ' is-hero' : ''}${
                dragOverId === show.id ? ' live-drop-active' : ''
              }`}
              onClick={() => onSelectLive?.(show.id)}
              style={{ cursor: onSelectLive ? 'pointer' : 'default' }}
              {...makeDropHandlers(show.id)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span className="live-rank-pill">
                  {rankMode === 'ranked' ? `NO. ${padRank(idx)}` : show.date || `LOG ${padRank(idx)}`}
                </span>
                {fields.rating && <StarRating value={show.rating} />}
              </div>
              <h4 className="live-title" style={{ fontSize: idx === 0 ? '25px' : '18px' }}>
                {show.title}
              </h4>
              <LivePhotoCollage
                photos={show.photos}
                preset={show.collagePreset}
                frame={frame}
                filter={filter}
                showCaptions={fields.photoCaptions}
                onPhotoClick={onPhotoClick ? (ph) => onPhotoClick(show.id, ph) : undefined}
              />
              {renderMetaDetails(show)}
            </article>
          ))}
        </div>
      ) : layout === 'contact-sheet' ? (
        <div className="live-section-list">
          {ordered.map((show, idx) => (
            <article
              key={show.id}
              className={`live-contact-card${dragOverId === show.id ? ' live-drop-active' : ''}`}
              onClick={() => onSelectLive?.(show.id)}
              style={{ cursor: onSelectLive ? 'pointer' : 'default' }}
              {...makeDropHandlers(show.id)}
            >
              <div className="live-contact-strip">
                <span>
                  ROLL #{padRank(idx)} · 35MM · {show.photos.length} EXP
                </span>
                <span>{fields.date ? show.date : show.city}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                <h4 className="live-title" style={{ fontSize: '21px', flex: 1, minWidth: 0 }}>
                  {show.title}
                </h4>
                {fields.rating && <StarRating value={show.rating} />}
              </div>
              <LivePhotoCollage
                photos={show.photos}
                preset={show.collagePreset}
                frame={frame}
                filter={filter}
                showCaptions={fields.photoCaptions}
                onPhotoClick={onPhotoClick ? (ph) => onPhotoClick(show.id, ph) : undefined}
              />
              {renderMetaDetails(show)}
            </article>
          ))}
        </div>
      ) : (
        <div className="live-section-list">
          {ordered.map((show, idx) => (
            <article
              key={show.id}
              className={`live-photobook-card${dragOverId === show.id ? ' live-drop-active' : ''}`}
              onClick={() => onSelectLive?.(show.id)}
              style={{ cursor: onSelectLive ? 'pointer' : 'default' }}
              {...makeDropHandlers(show.id)}
            >
              <div className="live-photobook-head">
                <div className="live-photobook-info">
                  <span className="live-rank-pill">
                    {rankMode === 'ranked'
                      ? `LIVE NO. ${padRank(idx)} · ${show.photos.length} FRAMES`
                      : `${show.date || 'LOG'} · ${show.photos.length} FRAMES`}
                  </span>
                  <h4 className="live-title">{show.title}</h4>
                </div>
                {fields.rating && <StarRating value={show.rating} />}
              </div>
              <LivePhotoCollage
                photos={show.photos}
                preset={show.collagePreset}
                frame={frame}
                filter={filter}
                showCaptions={fields.photoCaptions}
                onPhotoClick={onPhotoClick ? (ph) => onPhotoClick(show.id, ph) : undefined}
              />
              <div className="live-photobook-foot">{renderMetaDetails(show)}</div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
