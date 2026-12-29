import type {
  CollagePreset,
  LivePhoto,
  PhotoFilterVariant,
  PhotoFrameVariant,
} from '../../types/zine';
import { resolveCollagePreset } from '../../utils/collage';
import { ResolvedImage } from '../ResolvedImage';

interface LivePhotoCollageProps {
  photos: LivePhoto[];
  preset: CollagePreset;
  frame: PhotoFrameVariant;
  filter: PhotoFilterVariant;
  showCaptions: boolean;
  onPhotoClick?: (photo: LivePhoto) => void;
}

export function LivePhotoCollage({
  photos,
  preset,
  frame,
  filter,
  showCaptions,
  onPhotoClick,
}: LivePhotoCollageProps) {
  const safePhotos = photos.slice(0, 5);
  if (safePhotos.length === 0) {
    return (
      <div className="poster-empty-notice" style={{ padding: '26px 14px' }}>
        拖拽或 Ctrl+V 粘贴 1–5 张现场照片至此卡片
      </div>
    );
  }

  const effectivePreset = resolveCollagePreset(safePhotos.length, preset);

  return (
    <div
      className={`collage-grid frame-${frame}`}
      data-count={safePhotos.length}
      data-preset={effectivePreset}
    >
      {safePhotos.map((photo) => {
        const hasCaption = Boolean(showCaptions && photo.caption.trim());
        return (
          <figure
            key={photo.id}
            className={`pf-item${hasCaption ? ' has-caption' : ''}`}
            style={{
              margin: 0,
              cursor: onPhotoClick ? 'pointer' : 'default',
            }}
            onClick={(e) => {
              if (!onPhotoClick) return;
              e.stopPropagation();
              onPhotoClick(photo);
            }}
            title={onPhotoClick ? '点击调整裁切焦点、缩放与图注' : undefined}
          >
            <div className={`pf-img-box filter-${filter}`}>
              <ResolvedImage
                src={photo.src}
                alt={photo.caption || '现场照片'}
                style={{
                  objectPosition: `${photo.posX}% ${photo.posY}%`,
                  transform: photo.scale > 1.001 ? `scale(${photo.scale})` : undefined,
                  transformOrigin: `${photo.posX}% ${photo.posY}%`,
                }}
              />
            </div>
            {hasCaption && <figcaption className="pf-caption">{photo.caption}</figcaption>}
          </figure>
        );
      })}
    </div>
  );
}
