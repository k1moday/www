import type { ReactNode } from 'react';
import type {
  AlbumFieldToggles,
  AlbumItem,
  AlbumLayout,
  HeaderVariant,
  PosterSettings,
  ProfileMeta,
} from '../../types/zine';
import { ResolvedImage } from '../ResolvedImage';
import { SignalAlbumIndex } from './SignalAlbumIndex';
import { extractEvidenceCode, formatCatalogVersion, formatShortDateCode } from '../../utils/posterFormat';

interface AlbumSectionProps {
  albums: AlbumItem[];
  sectionIndex: string;
  sectionTitle: string;
  layout: AlbumLayout;
  cols: 3 | 4 | 5;
  startRank: number;
  compactListCols: 'auto' | 1 | 2;
  compactShowExtras: boolean;
  signalIndex?: Exclude<PosterSettings['signalIndex'], 'grid'>;
  showTracklistSide: boolean;
  fields: AlbumFieldToggles;
  inlineTitle: ReactNode;
  inlineHeaderMeta?: ProfileMeta;
  headerVariant?: HeaderVariant;
  minimalChrome?: boolean;
  onSelectAlbum?: (id: string) => void;
}

export function StarRating({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    <span className="p-stars" aria-label={`评分 ${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= full ? '' : 'p-stars-empty'}>
          ★
        </span>
      ))}
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9.5px', marginLeft: 4 }}>
        {value.toFixed(1)}
      </span>
    </span>
  );
}

function padRank(idx: number, startRank = 1): string {
  const safeStart = Number.isFinite(startRank) && startRank >= 1 ? Math.floor(startRank) : 1;
  return String(safeStart + idx).padStart(2, '0');
}

export function AlbumSection({
  albums,
  sectionIndex,
  sectionTitle,
  layout,
  cols,
  startRank,
  compactListCols,
  compactShowExtras,
  signalIndex,
  showTracklistSide,
  fields,
  inlineHeaderMeta,
  inlineTitle,
  headerVariant,
  minimalChrome,
  onSelectAlbum,
}: AlbumSectionProps) {
  const renderObjectCatalog = () => {
    const safeStart = Number.isFinite(startRank) && startRank >= 1 ? Math.floor(startRank) : 1;
    const rangeLabel =
      albums.length > 0
        ? `${padRank(0, safeStart)}–${padRank(albums.length - 1, safeStart)}`
        : 'EMPTY';

    return (
      <div className="alb-obj-wrap">
        <div className="alb-obj-header">
          <div className="alb-obj-header-left">
            <span className="obj-cmyk-dots" aria-hidden="true">
              <i className="is-y" />
              <i className="is-m" />
              <i className="is-c" />
            </span>
            <span>OBJECT INDEX // {rangeLabel}</span>
          </div>
          <div className="alb-obj-header-right">
            <span>{albums.length} ITEMS</span>
            <span className="obj-mini-barcode" aria-hidden="true" />
          </div>
        </div>

        <div className="alb-obj-grid" data-cols={cols}>
          {albums.map((album, idx) => {
            const rankStr = padRank(idx, safeStart);
            const metaRight = [
              fields.year && album.year ? album.year : '',
              fields.rating ? `★ ${album.rating.toFixed(1)}` : '',
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <article
                key={album.id}
                className="alb-obj-card"
                onClick={() => onSelectAlbum?.(album.id)}
                style={{ cursor: onSelectAlbum ? 'pointer' : 'default' }}
              >
                <div className={`alb-obj-cover${idx === 0 ? ' is-first' : ''}`}>
                  <div className="alb-obj-cover-img">
                    <ResolvedImage src={album.coverSrc} alt={album.title} />
                  </div>
                  {idx === 0 ? (
                    <span className="obj-evidence-marker is-sm">{safeStart}</span>
                  ) : (
                    <span className="alb-obj-badge">{rankStr}</span>
                  )}
                </div>
                <div className="alb-obj-info">
                  <div className="alb-obj-title">{album.title}</div>
                  {fields.artist && album.artist && (
                    <div className="alb-obj-artist">{album.artist}</div>
                  )}
                  <div className="alb-obj-meta">
                    <span className="alb-obj-code">
                      {idx === 0 && <span className="alb-obj-dot" aria-hidden="true" />}
                      OBJ.{rankStr}
                    </span>
                    {metaRight && <span>{metaRight}</span>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  };

  const renderCompactIndex = () => {
    const effectiveListCols = compactListCols === 'auto' ? (albums.length >= 6 ? 2 : 1) : compactListCols;

    const mid = effectiveListCols === 2 ? Math.ceil(albums.length / 2) : albums.length;
    const columns =
      effectiveListCols === 2
        ? [
            { startOffset: 0, items: albums.slice(0, mid) },
            { startOffset: mid, items: albums.slice(mid) },
          ]
        : [{ startOffset: 0, items: albums }];

    const rangeLabel =
      albums.length > 0
        ? `TOP ${padRank(0, startRank)}–${padRank(albums.length - 1, startRank)}`
        : 'EMPTY';

    return (
      <div
        className="alb-compact-wrap"
        data-has-inline-header={inlineHeaderMeta ? 'true' : 'false'}
        data-combined-wide="false"
      >
        <div className="alb-compact-grid" data-cols={cols}>
          {albums.map((album, idx) => (
            <button
              key={album.id}
              type="button"
              className="alb-compact-tile"
              onClick={() => onSelectAlbum?.(album.id)}
              title={`${padRank(idx, startRank)} ${album.title} — ${album.artist}`}
            >
              <ResolvedImage src={album.coverSrc} alt={album.title} />
              <span className="alb-compact-badge">{padRank(idx, startRank)}</span>
            </button>
          ))}
        </div>

        <div className="alb-compact-right">
          {inlineHeaderMeta &&
            (headerVariant === 'objects-clinical' ? (
              <header className="alb-compact-inline-head is-obj-clinical" data-title-style="objects-clinical">
                <div className="alb-compact-obj-row">
                  <div className="alb-compact-obj-stack">
                    <h2 className="alb-compact-inline-title">{inlineTitle}</h2>
                    <div className="phead-obj-clinical-date">
                      {rangeLabel} · {formatShortDateCode(inlineHeaderMeta)}
                    </div>
                  </div>
                  <span className="phead-obj-clinical-ver">
                    {formatCatalogVersion(inlineHeaderMeta.issueNumber)}
                  </span>
                </div>
              </header>
            ) : headerVariant === 'objects-cmyk' ? (
              <header className="alb-compact-inline-head is-obj-cmyk" data-title-style="objects-cmyk">
                <div className="phead-obj-cmyk-bar" aria-hidden="true">
                  <span className="is-y" />
                  <span className="is-m" />
                  <span className="is-c" />
                </div>
                <div className="phead-obj-cmyk-body">
                  <div className="phead-obj-cmyk-top">
                    <h2 className="alb-compact-inline-title">{inlineTitle}</h2>
                    <span className="phead-obj-cmyk-ver">
                      {formatCatalogVersion(inlineHeaderMeta.issueNumber)}
                    </span>
                  </div>
                  <div className="phead-obj-cmyk-meta">
                    <div className="phead-obj-cmyk-meta-left">
                      <span className="obj-play-dot" aria-hidden="true">
                        ▶
                      </span>
                      <span>{rangeLabel}</span>
                      <span>{formatShortDateCode(inlineHeaderMeta)}</span>
                    </div>
                  </div>
                </div>
              </header>
            ) : headerVariant === 'objects-evidence' ? (
              <header className="alb-compact-inline-head is-obj-evidence" data-title-style="objects-evidence">
                <span className="phead-obj-ev-badge is-compact" aria-hidden="true">
                  {extractEvidenceCode(inlineHeaderMeta)}
                </span>
                <div className="phead-obj-ev-main">
                  <span className="phead-obj-ev-pill">
                    {rangeLabel} · {inlineHeaderMeta.year}
                  </span>
                  <h2 className="alb-compact-inline-title">{inlineTitle}</h2>
                </div>
                <div className="phead-obj-ev-tag">
                  <span>v{formatCatalogVersion(inlineHeaderMeta.issueNumber)}</span>
                  <span className="obj-mini-barcode" aria-hidden="true" />
                </div>
              </header>
            ) : (
              <header className="alb-compact-inline-head" data-title-style={headerVariant || 'masthead'}>
                <div className="alb-compact-inline-top">
                  <span className="alb-compact-range-pill">{rangeLabel}</span>
                  <span className="alb-compact-inline-meta">
                    {inlineHeaderMeta.year}
                    {inlineHeaderMeta.author ? ` // ${inlineHeaderMeta.author.toUpperCase()}` : ''}
                  </span>
                </div>
                <h2 className="alb-compact-inline-title">{inlineTitle}</h2>
              </header>
            ))}

          <div className="alb-compact-cols" data-list-cols={effectiveListCols}>
            {columns.map((col, colIdx) => (
              <ol key={colIdx} className="alb-compact-col">
                {col.items.map((album, localIdx) => {
                  const globalIdx = col.startOffset + localIdx;

                  return (
                    <li
                      key={album.id}
                      className="alb-compact-row"
                      onClick={() => onSelectAlbum?.(album.id)}
                      style={{ cursor: onSelectAlbum ? 'pointer' : 'default' }}
                    >
                      <span className="alb-compact-rank">{padRank(globalIdx, startRank)}</span>
                      <div className="alb-compact-entry">
                        <div className="alb-compact-title">{album.title}</div>
                        {(fields.artist || (compactShowExtras && ((fields.year && album.year) || fields.rating))) && (
                          <div className="alb-compact-artist">
                            {fields.artist && album.artist && <span>{album.artist}</span>}
                            {compactShowExtras && fields.year && album.year && (
                              <span style={{ whiteSpace: 'nowrap' }}>
                                {fields.artist && album.artist ? ' · ' : ''}
                                {album.year}
                              </span>
                            )}
                            {compactShowExtras && fields.rating && (
                              <span style={{ whiteSpace: 'nowrap' }}>
                                {(fields.artist && album.artist) || (fields.year && album.year) ? ' · ' : ''}
                                ★ {album.rating.toFixed(1)}
                              </span>
                            )}
                          </div>
                        )}
                        {compactShowExtras && (
                          <>
                            {fields.favoriteTrack && album.favoriteTrack && (
                              <div className="alb-compact-extra-track">♪ {album.favoriteTrack}</div>
                            )}
                            {fields.review && album.review && (
                              <div className="alb-compact-extra-review">{album.review}</div>
                            )}
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const hideHead =
    Boolean(inlineHeaderMeta) ||
    (layout === 'object-catalog' && Boolean(minimalChrome) && sectionIndex === '01');

  return (
    <section>
      {!hideHead && (
        <div className="poster-section-head">
          <div className="poster-section-title-group">
            <span className="poster-section-index">{sectionIndex}</span>
            <h3 className="poster-section-title">{sectionTitle}</h3>
          </div>
          <span className="poster-section-meta">
            {albums.length} RECORDS
            {startRank > 1 && albums.length > 0
              ? ` · ${padRank(0, startRank)}–${padRank(albums.length - 1, startRank)}`
              : ''}
          </span>
        </div>
      )}

      {albums.length === 0 ? (
        <div className="poster-empty-notice">尚未添加专辑条目，可在左侧点击「搜索封面」或手动新增</div>
      ) : layout === 'object-catalog' ? (
        renderObjectCatalog()
      ) : signalIndex ? (
        <SignalAlbumIndex
          mode={signalIndex}
          albums={albums}
          rankAt={(i) => padRank(i, startRank)}
          fields={fields}
          extras={compactShowExtras}
          columns={compactListCols}
          onSelect={onSelectAlbum}
        />
      ) : layout === 'compact-index' ? (
        renderCompactIndex()
      ) : layout === 'hero-grid' ? (
        <div className="alb-hero-layout">
          {albums[0] && (
            <article
              className="alb-hero-card"
              onClick={() => onSelectAlbum?.(albums[0].id)}
              style={{ cursor: onSelectAlbum ? 'pointer' : 'default' }}
            >
              <div className="alb-hero-vinyl-box">
                <div className="vinyl-peek-wrap">
                  <div className="vinyl-sleeve">
                    <ResolvedImage src={albums[0].coverSrc} alt={albums[0].title} />
                  </div>
                  <div className="vinyl-disc" aria-hidden="true" />
                </div>
              </div>
              <div className="alb-hero-info">
                <div className="alb-hero-rank">
                  NO. {padRank(0, startRank)} · RECORD OF THE YEAR
                </div>
                <h4 className="alb-hero-title">{albums[0].title}</h4>
                {fields.artist && <div className="alb-hero-artist">{albums[0].artist}</div>}
                {(fields.year || fields.genre || fields.rating) && (
                  <div className="alb-hero-meta">
                    {fields.year && albums[0].year && <span>{albums[0].year}</span>}
                    {fields.genre && albums[0].genre && <span>{albums[0].genre}</span>}
                    {fields.rating && <StarRating value={albums[0].rating} />}
                  </div>
                )}
                {fields.favoriteTrack && albums[0].favoriteTrack && (
                  <div className="alb-fav-track">♪ Key Track: {albums[0].favoriteTrack}</div>
                )}
                {fields.review && albums[0].review && (
                  <p className="alb-review">{albums[0].review}</p>
                )}
                {fields.tags && albums[0].tags.length > 0 && (
                  <div className="p-tag-list">
                    {albums[0].tags.map((tag) => (
                      <span key={tag} className="p-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          )}

          {albums.length > 1 && (
            <div className="alb-sub-grid">
              {albums.slice(1).map((album, idx) => (
                <article
                  key={album.id}
                  className="alb-grid-card"
                  onClick={() => onSelectAlbum?.(album.id)}
                  style={{ cursor: onSelectAlbum ? 'pointer' : 'default' }}
                >
                  <div className="alb-grid-cover">
                    <ResolvedImage src={album.coverSrc} alt={album.title} />
                    <span className="alb-cover-num">{padRank(idx + 1, startRank)}</span>
                  </div>
                  <div className="alb-card-body">
                    <h4 className="alb-card-title">{album.title}</h4>
                    {fields.artist && <div className="alb-card-artist">{album.artist}</div>}
                    {(fields.year || fields.genre) && (
                      <div className="alb-card-meta">
                        {fields.year && album.year && <span>{album.year}</span>}
                        {fields.genre && album.genre && <span>· {album.genre}</span>}
                      </div>
                    )}
                    {fields.rating && <StarRating value={album.rating} />}
                    {fields.favoriteTrack && album.favoriteTrack && (
                      <div className="alb-fav-track">♪ {album.favoriteTrack}</div>
                    )}
                    {fields.review && album.review && (
                      <p className="alb-review" style={{ fontSize: '11px' }}>
                        {album.review}
                      </p>
                    )}
                    {fields.tags && album.tags.length > 0 && (
                      <div className="p-tag-list" style={{ marginTop: 2 }}>
                        {album.tags.map((tag) => (
                          <span key={tag} className="p-tag">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : layout === 'editorial-list' ? (
        <div className="alb-list-layout">
          {albums.map((album, idx) => (
            <article
              key={album.id}
              className="alb-list-row"
              onClick={() => onSelectAlbum?.(album.id)}
              style={{ cursor: onSelectAlbum ? 'pointer' : 'default' }}
            >
              <div className="alb-list-cover">
                <ResolvedImage src={album.coverSrc} alt={album.title} />
              </div>
              <div className="alb-card-body" style={{ gap: 5 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                  <h4 className="alb-card-title" style={{ fontSize: '20px' }}>
                    {album.title}
                  </h4>
                  {fields.artist && (
                    <span className="alb-card-artist" style={{ fontSize: '12px' }}>
                      — {album.artist}
                    </span>
                  )}
                </div>
                {(fields.year || fields.genre || fields.rating) && (
                  <div className="alb-card-meta">
                    {fields.year && album.year && <span>{album.year}</span>}
                    {fields.genre && album.genre && <span>· {album.genre}</span>}
                    {fields.rating && <StarRating value={album.rating} />}
                  </div>
                )}
                {fields.favoriteTrack && album.favoriteTrack && (
                  <div className="alb-fav-track">♪ Key Track: {album.favoriteTrack}</div>
                )}
                {fields.review && album.review && <p className="alb-review">{album.review}</p>}
                {fields.tags && album.tags.length > 0 && (
                  <div className="p-tag-list">
                    {album.tags.map((tag) => (
                      <span key={tag} className="p-tag">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="alb-list-rank">{padRank(idx, startRank)}</div>
            </article>
          ))}
        </div>
      ) : layout === 'record-wall' ? (
        <div className="alb-wall-wrap">
          <div className="alb-wall-grid" data-cols={cols}>
            {albums.map((album, idx) => (
              <article
                key={album.id}
                className="alb-wall-tile"
                onClick={() => onSelectAlbum?.(album.id)}
                style={{ cursor: onSelectAlbum ? 'pointer' : 'default' }}
              >
                <div className="alb-wall-art">
                  <ResolvedImage src={album.coverSrc} alt={album.title} />
                  <span className="alb-cover-num">{padRank(idx, startRank)}</span>
                </div>
                {!showTracklistSide && (
                  <div className="alb-wall-caption">
                    <div className="alb-wall-title">{album.title}</div>
                    {fields.artist && <div className="alb-wall-artist">{album.artist}</div>}
                    {fields.rating && <StarRating value={album.rating} />}
                  </div>
                )}
              </article>
            ))}
          </div>
          {showTracklistSide && (
            <aside className="alb-wall-sidebar">
              {albums.map((album, idx) => (
                <div key={album.id} className="alb-wall-index-row">
                  <span className="alb-wall-index-num">{padRank(idx, startRank)}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{album.title}</div>
                    {fields.artist && (
                      <div style={{ fontSize: '10px', color: 'var(--p-muted)' }}>
                        {album.artist}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </aside>
          )}
        </div>
      ) : (
        <div className="alb-shelf-grid">
          {albums.map((album, idx) => (
            <article
              key={album.id}
              className="alb-shelf-item"
              onClick={() => onSelectAlbum?.(album.id)}
              style={{ cursor: onSelectAlbum ? 'pointer' : 'default' }}
            >
              <div className="alb-shelf-record-wrap">
                <div className="vinyl-peek-wrap">
                  <div className="vinyl-sleeve">
                    <ResolvedImage src={album.coverSrc} alt={album.title} />
                  </div>
                  <div className="vinyl-disc" aria-hidden="true" />
                </div>
              </div>
              <div className="alb-shelf-text">
                <div className="alb-shelf-head">
                  <h4 className="alb-card-title" style={{ fontSize: '19px' }}>
                    {album.title}
                  </h4>
                  <span className="alb-shelf-num">{padRank(idx, startRank)}</span>
                </div>
                {fields.artist && <div className="alb-card-artist">{album.artist}</div>}
                {(fields.year || fields.genre || fields.rating) && (
                  <div className="alb-card-meta">
                    {fields.year && album.year && <span>{album.year}</span>}
                    {fields.genre && album.genre && <span>· {album.genre}</span>}
                    {fields.rating && <StarRating value={album.rating} />}
                  </div>
                )}
                {fields.favoriteTrack && album.favoriteTrack && (
                  <div className="alb-fav-track">♪ {album.favoriteTrack}</div>
                )}
                {fields.review && album.review && (
                  <p className="alb-review" style={{ fontSize: '11.5px', marginTop: 2 }}>
                    {album.review}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
