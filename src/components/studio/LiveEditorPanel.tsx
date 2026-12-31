import { useRef, useState, type DragEvent } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  GripVertical,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { CollagePreset, Flyer, LivePhoto, LiveShowItem } from '../../types/zine';
import { getCollageOptionsForCount, resolveCollagePreset } from '../../utils/collage';
import { MAX_LIVE_PHOTOS } from '../../store/useZineStore';
import { ResolvedImage } from '../ResolvedImage';
import { ShowArtworkPicker } from './ShowArtworkPicker';
import { FlyerImage } from '../FlyerImage';
import type { RecapLayout } from '../../utils/recap';

type Format = 'squares' | 'lineup' | 'classic';

interface LiveEditorPanelProps {
  format: Format;
  recap?: RecapLayout;
  artwork?: Map<string, Flyer>;
  liveShows: LiveShowItem[];
  selectedLiveId: string | null;
  onSelect: (id: string | null) => void;
  onAddShow: () => void;
  onUpdateShow: (id: string, patch: Partial<LiveShowItem>) => void;
  onRemoveShow: (id: string) => void;
  onReorderShows: (activeId: string, overId: string) => void;
  onSetCollagePreset: (showId: string, preset: CollagePreset) => void;
  onUploadFilesToShow: (showId: string, files: File[]) => void;
  onRemovePhoto: (showId: string, photoId: string) => void;
  onReorderPhoto: (showId: string, fromIdx: number, toIdx: number) => void;
  onOpenFocal: (showId: string, photo: LivePhoto) => void;
}

interface SortableLiveCardProps {
  format: Format;
  artwork?: Flyer;
  show: LiveShowItem;
  index: number;
  expanded: boolean;
  onToggle: () => void;
  onUpdateShow: (patch: Partial<LiveShowItem>) => void;
  onRemoveShow: () => void;
  onSetCollagePreset: (preset: CollagePreset) => void;
  onUploadFiles: (files: File[]) => void;
  onRemovePhoto: (photoId: string) => void;
  onReorderPhoto: (fromIdx: number, toIdx: number) => void;
  onOpenFocal: (photo: LivePhoto) => void;
}

function parseArtists(value: string) {
  return value.split(/[,，、/]/).map(name => name.trim()).filter(Boolean);
}

function SortableLiveCard({
  format,
  artwork,
  show,
  index,
  expanded,
  onToggle,
  onUpdateShow,
  onRemoveShow,
  onSetCollagePreset,
  onUploadFiles,
  onRemovePhoto,
  onReorderPhoto,
  onOpenFocal,
}: SortableLiveCardProps) {
  const [artistInput, setArtistInput] = useState('');
  const artistText = parseArtists(artistInput).join(', ') === show.artists.join(', ')
    ? artistInput : show.artists.join(', ');
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [dropActive, setDropActive] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: show.id,
  });

  const collageOptions = getCollageOptionsForCount(show.photos.length);
  const activePreset = resolveCollagePreset(show.photos.length, show.collagePreset);
  const canAddMore = show.photos.length < MAX_LIVE_PHOTOS;

  const handleDrop = (e: DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    setDropActive(false);
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'));
    if (files.length > 0) onUploadFiles(files);
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`editor-card${expanded ? ' is-selected' : ''}${isDragging ? ' is-dragging' : ''}${
        dropActive ? ' is-drop-target' : ''
      }`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDropActive(true);
        }
      }}
      onDragLeave={() => setDropActive(false)}
      onDrop={handleDrop}
    >
      <div className="editor-card-head" onClick={onToggle}>
        <button
          type="button"
          className="drag-handle"
          aria-label="拖拽调整现场排名"
          onClick={(e) => e.stopPropagation()}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={14} />
        </button>
        <span className="card-rank-badge">{String(index + 1).padStart(2, '0')}</span>
        {artwork ? (
          <div className="card-thumb show-thumb"><FlyerImage flyer={artwork} alt={artwork.name} /></div>
        ) : show.photos[0] ? (
          <ResolvedImage src={show.photos[0].src} alt={show.title} className="card-thumb" />
        ) : (
          <div className="card-thumb-empty">
            <ImagePlus size={14} />
          </div>
        )}
        <div className="card-summary">
          <div className="card-summary-title">{show.title || '未命名现场'}</div>
          <div className="card-summary-sub">
            {format === 'lineup'
              ? [show.date, show.venue || '未填场地'].filter(Boolean).join(' · ')
              : [show.photos.length + '/' + MAX_LIVE_PHOTOS + ' 张照片', show.date].filter(Boolean).join(' · ')}
          </div>
        </div>
        <ChevronDown size={14} className={`card-chevron${expanded ? ' is-open' : ''}`} />
      </div>

      {expanded && (
        <div className="editor-card-body">
          {format === 'lineup' && <ShowArtworkPicker showId={show.id} />}
          {/* 1–5 photo strip */}
          <div className="field-group">
            <label className="field-label">
              <span>现场照片（支持拖入 / Ctrl+V 贴图）</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>
                {show.photos.length}/{MAX_LIVE_PHOTOS}
              </span>
            </label>
            <div className="photo-strip-grid">
              {show.photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="photo-slot"
                  title="点击调整裁切焦点与图注"
                  onClick={() => onOpenFocal(photo)}
                >
                  <ResolvedImage src={photo.src} alt={photo.caption || `照片 ${idx + 1}`} />
                  <span className={`photo-slot-index${idx === 0 ? ' is-primary' : ''}`}>
                    {idx + 1}
                  </span>
                  <button
                    type="button"
                    className="photo-slot-remove"
                    aria-label="删除照片"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemovePhoto(photo.id);
                    }}
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
              {canAddMore && (
                <button
                  type="button"
                  className="photo-slot-add"
                  onClick={() => fileRef.current?.click()}
                  title="添加现场照片（可多选）"
                >
                  <Plus size={14} />
                  <span>添图</span>
                </button>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (files.length > 0) onUploadFiles(files);
                e.currentTarget.value = '';
              }}
            />

            {show.photos.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 4,
                  fontSize: 10.5,
                  color: 'var(--studio-ink-faint)',
                }}
              >
                <span>点缩略图调焦点 / 主图顺序：</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className="mini-pill"
                    title="把最后一张移到最前"
                    onClick={() => onReorderPhoto(show.photos.length - 1, 0)}
                  >
                    <ArrowLeft size={10} /> 轮换
                  </button>
                  <button
                    type="button"
                    className="mini-pill"
                    title="把主图移到末尾"
                    onClick={() => onReorderPhoto(0, show.photos.length - 1)}
                  >
                    主图后移 <ArrowRight size={10} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Count-aware Collage Preset Picker */}
          {format === 'classic' && show.photos.length >= 2 && (
            <div className="field-group">
              <label className="field-label">本场拼贴版式（{show.photos.length} 图专属）</label>
              <div className="photo-order-bar">
                {collageOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`mini-pill${activePreset === opt.id ? ' is-active' : ''}`}
                    title={opt.desc}
                    onClick={() => onSetCollagePreset(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="field-group">
            <label className="field-label">演出 / 音乐节名称</label>
            <input
              type="text"
              className="field-input"
              value={show.title}
              onChange={(e) => onUpdateShow({ title: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label">参演艺人（逗号分隔，适配拼盘）</label>
            <input
              type="text"
              className="field-input"
              value={artistText}
              onChange={e => {
                setArtistInput(e.target.value);
                onUpdateShow({ artists: parseArtists(e.target.value) });
              }}
            />
          </div>

          <div className="field-row">
            <div className="field-group">
              <label className="field-label">日期</label>
              <input
                type="text"
                className="field-input"
                placeholder="2026.10.18"
                value={show.date}
                onChange={(e) => onUpdateShow({ date: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">城市</label>
              <input
                type="text"
                className="field-input"
                value={show.city}
                onChange={(e) => onUpdateShow({ city: e.target.value })}
              />
            </div>
          </div>

          {format === 'classic' && <div className="field-group">
            <label className="field-label">
              <span>现场评分</span>
              <span className="rating-val">{show.rating.toFixed(1)}</span>
            </label>
            <div className="rating-row">
              <input
                type="range"
                className="rating-slider"
                min={0}
                max={5}
                step={0.5}
                value={show.rating}
                onChange={(e) => onUpdateShow({ rating: Number(e.target.value) })}
              />
            </div>
          </div>}

          <div className="field-row">
            <div className="field-group">
              <label className="field-label">场地</label>
              <input
                type="text"
                className="field-input"
                value={show.venue}
                onChange={(e) => onUpdateShow({ venue: e.target.value })}
              />
            </div>
            {format === 'classic' && <div className="field-group">
              <label className="field-label">位置 / 视角</label>
              <input
                type="text"
                className="field-input"
                placeholder="前排趴栏杆 / 山顶看台"
                value={show.seatOrSpot}
                onChange={(e) => onUpdateShow({ seatOrSpot: e.target.value })}
              />
            </div>}
          </div>

          {format === 'classic' && <>
          <div className="field-group">
            <label className="field-label">高光瞬间 / Best Track</label>
            <input
              type="text"
              className="field-input"
              value={show.highlightTrack}
              onChange={(e) => onUpdateShow({ highlightTrack: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label">氛围印章标签（逗号分隔）</label>
            <input
              type="text"
              className="field-input"
              value={show.moodTags.join(', ')}
              onChange={(e) =>
                onUpdateShow({
                  moodTags: e.target.value
                    .split(/[,，]/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>

          <div className="field-group">
            <label className="field-label">现场回忆短评</label>
            <textarea
              className="field-textarea"
              value={show.review}
              onChange={(e) => onUpdateShow({ review: e.target.value })}
            />
          </div>

          </>}
          <div className="card-footer-row">
            <span style={{ fontSize: 10.5, color: 'var(--studio-ink-faint)' }}>
              直接拖入图片到此卡片亦可添图
            </span>
            <button type="button" className="btn-ghost-danger" onClick={onRemoveShow}>
              <Trash2 size={12} /> 删除此场
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function LiveEditorPanel({
  format,
  recap,
  artwork,
  liveShows,
  selectedLiveId,
  onSelect,
  onAddShow,
  onUpdateShow,
  onRemoveShow,
  onReorderShows,
  onSetCollagePreset,
  onUploadFilesToShow,
  onRemovePhoto,
  onReorderPhoto,
  onOpenFocal,
}: LiveEditorPanelProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const records = recap?.records ?? liveShows.map((show, index) => ({ show, index }));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorderShows(String(active.id), String(over.id));
    }
  };

  return (
    <div>
      <div className="panel-toolbar">
        <button id="btn-add-live" type="button" className="btn-primary" onClick={onAddShow}>
          <Plus size={13} /> 新增现场记录
        </button>
      </div>

      {format !== 'classic' ? (
        <p className="archive-hint">{format === 'squares'
          ? '每页三场，每场最多 5 张方图。拖入或粘贴照片，点缩略图调焦点。'
          : recap && recap.entries.length < liveShows.length
            ? '相同编号是同一音乐节的不同日期。可逐日编辑，拖动任意一天会整组移动。'
            : '填日期、艺人和场地即可。拖动场次会切到手动排序，已关联的海报会随场次移动。'}</p>
      ) : <p className="paste-hint">
        每场支持放入 <strong>1–5 张照片</strong>，可根据张数切换专属拼贴；选中现场后可直接按{' '}
        <kbd>Ctrl+V</kbd> 贴图。
      </p>}

      {liveShows.length === 0 ? (
        <div className="editor-empty">还没有现场记录，点击「新增现场记录」开始贴入你的演出照片与票根。</div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={records.map(({ show }) => show.id)} strategy={verticalListSortingStrategy}>
            <div className="editor-list">
              {records.map(({ show, index }) => (
                <SortableLiveCard
                  format={format}
                  artwork={artwork?.get(show.id)}
                  key={show.id}
                  show={show}
                  index={index}
                  expanded={selectedLiveId === show.id}
                  onToggle={() => onSelect(selectedLiveId === show.id ? null : show.id)}
                  onUpdateShow={(patch) => onUpdateShow(show.id, patch)}
                  onRemoveShow={() => onRemoveShow(show.id)}
                  onSetCollagePreset={(preset) => onSetCollagePreset(show.id, preset)}
                  onUploadFiles={(files) => onUploadFilesToShow(show.id, files)}
                  onRemovePhoto={(photoId) => onRemovePhoto(show.id, photoId)}
                  onReorderPhoto={(from, to) => onReorderPhoto(show.id, from, to)}
                  onOpenFocal={(photo) => onOpenFocal(show.id, photo)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
