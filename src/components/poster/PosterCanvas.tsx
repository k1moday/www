import { ArtTitle } from './ArtTitle';
import { isEdition, signalIndexMode } from '../../data/editions';
import { EditionHeader } from './EditionHeader';
import { useEffect, useState, type CSSProperties, type RefObject } from 'react';
import type { LivePhoto, ZineDocument } from '../../types/zine';
import { loadNoiseTextureUrl } from '../../utils/noiseTexture';
import {
  adjustAccentForDarkSurface,
  adjustAccentForLightSurface,
  resolveCustomAccent,
} from '../../utils/colorExtract';
import { PosterHeader } from './PosterHeader';
import { AlbumSection } from './AlbumSection';
import { LiveSection } from './LiveSection';
import { SignalCable } from './LiveCoda';
import { PosterFooter } from './PosterFooter';

interface PosterCanvasProps {
  doc: ZineDocument;
  extractedAccent: string;
  posterRef?: RefObject<HTMLDivElement | null>;
  onSelectAlbum?: (id: string) => void;
  onSelectLive?: (id: string) => void;
  onPhotoClick?: (showId: string, photo: LivePhoto) => void;
  onDropFilesOnShow?: (showId: string, files: File[]) => void;
}

export function PosterCanvas({
  doc,
  extractedAccent,
  posterRef,
  onSelectAlbum,
  onSelectLive,
  onPhotoClick,
  onDropFilesOnShow,
}: PosterCanvasProps) {
  const { settings, meta, albums, liveShows, viewMode } = doc;
  const [noiseUrl, setNoiseUrl] = useState('');

  useEffect(() => {
    let active = true;
    void loadNoiseTextureUrl().then((url) => {
      if (active && url) setNoiseUrl(url);
    });
    return () => {
      active = false;
    };
  }, []);

  const isDarkTheme = settings.theme === 'club-noir' || settings.theme === 'blue-hour';
  const isObjectsTheme = settings.theme === 'system-objects';
  const effectiveAccent =
    settings.accentMode === 'custom'
      ? resolveCustomAccent(settings.customAccent, isDarkTheme)
      : isDarkTheme
        ? adjustAccentForDarkSurface(extractedAccent)
        : adjustAccentForLightSurface(extractedAccent);

  const canvasStyle = {
    '--p-accent': effectiveAccent,
  } as CSSProperties;

  const grainOpacity = (settings.grainIntensity / 100) * (isDarkTheme ? 0.22 : 0.3);

  const showAlbums = viewMode === 'albums';
  const showLives = viewMode === 'lives';
  const signalIndex = showAlbums ? signalIndexMode(settings) : undefined;
  const useInlineCompactHeader =
    viewMode === 'albums' &&
    settings.albumLayout === 'compact-index' &&
    settings.compactInlineTitle;
  const title = <ArtTitle text={meta.title} settings={settings} />;
  const isFullBleed =
    settings.headerVariant === 'none' &&
    (isObjectsTheme || (showLives && settings.liveLayout === 'cinema-strips'));

  const isObiTheme = settings.theme === 'cd-obi';
  const edgeRailLabel = isObiTheme
    ? `ECHOES ${meta.year} // ${meta.issueNumber.replace(/\s+/g, '')} // STEREO SOUND ARCHIVE // ${meta.author.toUpperCase()}`
    : `REC. ARCHIVE // VOL.${meta.year} // ${meta.issueNumber.replace(/\s+/g, '')} // PURE CLIENT EDITION`;

  return (
    <div
      ref={posterRef}
      id="echoes-poster-canvas"
      className="poster-canvas"
      data-theme={settings.theme}
      data-signal-index={signalIndex}
      data-bits={settings.theme === 'playbook' && (settings.paperBits ?? true) || undefined}
      data-edition={isEdition(settings.theme) || undefined}
      data-ratio={settings.canvasRatio}
      data-mode={viewMode}
      data-header={settings.headerVariant}
      data-footer={settings.footerVariant}
      data-full-bleed={isFullBleed ? 'true' : 'false'}
      data-inline-compact={useInlineCompactHeader ? 'true' : 'false'}
      data-graphic-marks={settings.showGraphicMarks ? 'true' : 'false'}
      style={canvasStyle}
    >
      {settings.showAmbientGlow && <div className="poster-ambient" aria-hidden="true" />}

      {settings.showGraphicMarks &&
        (isObjectsTheme ? (
          <div className="obj-canvas-marks" aria-hidden="true">
            <span className="obj-micro-glyph is-pos-a">u</span>
            <span className="obj-micro-glyph is-pos-b">i</span>
          </div>
        ) : (
          <>
            <span className="poster-crop-mark is-tl" aria-hidden="true" />
            <span className="poster-crop-mark is-tr" aria-hidden="true" />
            <span className="poster-crop-mark is-bl" aria-hidden="true" />
            <span className="poster-crop-mark is-br" aria-hidden="true" />
            <div
              className={`poster-edge-rail${isObiTheme ? ' is-obi' : ''}`}
              aria-hidden="true"
            >
              <span className="poster-edge-rail-text">{edgeRailLabel}</span>
            </div>
          </>
        ))}

      <div className="poster-inner">
        {!useInlineCompactHeader && (
          isEdition(settings.theme) && settings.headerVariant === 'masthead'
            ? <EditionHeader doc={doc} />
            : <PosterHeader variant={settings.headerVariant} meta={meta} title={title} />
        )}

        <div className="poster-main-sections">
          {showAlbums && (
            <div className="poster-albums-slot">
              <AlbumSection
                albums={albums}
                inlineTitle={title}
                sectionIndex="01"
                sectionTitle={meta.albumSectionTitle}
                layout={settings.albumLayout}
                cols={settings.recordWallCols}
                startRank={settings.albumStartRank}
                compactListCols={settings.compactListCols}
                compactShowExtras={settings.compactShowExtras}
                signalIndex={signalIndex}
                showTracklistSide={settings.showTracklistSide}
                fields={settings.albumFields}
                inlineHeaderMeta={useInlineCompactHeader ? meta : undefined}
                headerVariant={settings.headerVariant}
                minimalChrome={settings.headerVariant === 'none'}
                onSelectAlbum={onSelectAlbum}
              />
            </div>
          )}

          {showLives && (
            <div className="poster-lives-slot">
              <LiveSection
                liveShows={liveShows}
                sectionIndex="01"
                sectionTitle={meta.liveSectionTitle}
                layout={settings.liveLayout}
                rankMode={settings.liveRankMode}
                frame={settings.photoFrame}
                filter={settings.photoFilter}
                fields={settings.liveFields}
                minimalChrome={settings.headerVariant === 'none'}
                onSelectLive={onSelectLive}
                onPhotoClick={onPhotoClick}
                onDropFilesOnShow={onDropFilesOnShow}
              />
            </div>
          )}
        </div>

        {showLives && settings.theme === 'signal' && settings.pictureSide !== 'hidden' &&
          settings.headerVariant === 'masthead' && settings.footerVariant === 'minimal-sign' &&
          <SignalCable />}
        {signalIndex && settings.footerVariant === 'minimal-sign' ? (
          <div className="poster-footer" aria-hidden="true" />
        ) : (
          <PosterFooter variant={settings.footerVariant} meta={meta} hideTitle={useInlineCompactHeader} />
        )}
      </div>

      {settings.grainIntensity > 0 && noiseUrl && (
        <div
          className="poster-grain"
          aria-hidden="true"
          style={{
            backgroundImage: `url(${noiseUrl})`,
            opacity: grainOpacity,
          }}
        />
      )}
    </div>
  );
}
