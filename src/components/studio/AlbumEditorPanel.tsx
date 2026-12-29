import { useRef } from 'react';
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
import { ChevronDown, GripVertical, ImagePlus, Plus, Search, Trash2, Upload } from 'lucide-react';
import type { AlbumItem } from '../../types/zine';
import { ResolvedImage } from '../ResolvedImage';
import { saveImageFile } from '../../utils/imageStore';

interface AlbumEditorPanelProps {
  albums: AlbumItem[];
  startRank: number;
  importing: boolean;
  onImportCovers?: (files: File[]) => void;
  selectedAlbumId: string | null;
  onSelect: (id: string | null) => void;
  onAddManual: () => void;
  onOpenSearchAdd: () => void;
  onOpenSearchReplace: (albumId: string, query: string) => void;
  onUpdate: (id: string, patch: Partial<AlbumItem>) => void;
  onRemove: (id: string) => void;
  onReorder: (activeId: string, overId: string) => void;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

interface SortableAlbumCardProps {
  album: AlbumItem;
  index: number;
  expanded: boolean;
  onToggle: () => void;
  onUpdate: (patch: Partial<AlbumItem>) => void;
  onRemove: () => void;
  onSearchCover: () => void;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

function SortableAlbumCard({
  album,
  index,
  expanded,
  onToggle,
  onUpdate,
  onRemove,
  onSearchCover,
  onToast,
}: SortableAlbumCardProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: album.id,
  });

  const handleUpload = async (file: File) => {
    try {
      const key = await saveImageFile(file);
      onUpdate({ coverSrc: key, source: 'local' });
      onToast('已更新本地专辑封面', 'success');
    } catch {
      onToast('读取图片失败', 'error');
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={`editor-card${expanded ? ' is-selected' : ''}${isDragging ? ' is-dragging' : ''}`}
    >
      <div className="editor-card-head" onClick={onToggle}>
        <button
          type="button"
          className="drag-handle"
          aria-label="拖拽调整专辑排名"
          onClick={(e) => e.stopPropagation()}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={14} />
        </button>
        <span className="card-rank-badge">{String(index + 1).padStart(2, '0')}</span>
        {album.coverSrc ? (
          <ResolvedImage src={album.coverSrc} alt={album.title} className="card-thumb" />
        ) : (
          <div className="card-thumb-empty">
            <ImagePlus size={14} />
          </div>
        )}
        <div className="card-summary">
          <div className="card-summary-title">{album.title || '未命名专辑'}</div>
          <div className="card-summary-sub">
            {[album.artist, album.year].filter(Boolean).join(' · ') || '点击编辑详情'}
          </div>
        </div>
        <ChevronDown size={14} className={`card-chevron${expanded ? ' is-open' : ''}`} />
      </div>

      {expanded && (
        <div className="editor-card-body">
          <div className="cover-edit-row">
            {album.coverSrc ? (
              <ResolvedImage src={album.coverSrc} alt={album.title} className="cover-preview-lg" />
            ) : (
              <div className="card-thumb-empty" style={{ width: 58, height: 58 }}>
                <ImagePlus size={18} />
              </div>
            )}
            <div className="cover-edit-actions">
              <button type="button" className="btn-secondary" onClick={onSearchCover}>
                <Search size={12} /> 搜封面
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={12} /> 上传
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUpload(f);
                  e.currentTarget.value = '';
                }}
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">专辑 / 单曲名</label>
            <input
              type="text"
              className="field-input"
              value={album.title}
              onChange={(e) => onUpdate({ title: e.target.value })}
            />
          </div>

          <div className="field-row">
            <div className="field-group">
              <label className="field-label">艺人</label>
              <input
                type="text"
                className="field-input"
                placeholder="艺人名"
                value={album.artist}
                onChange={(e) => onUpdate({ artist: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">年份</label>
              <input
                type="text"
                className="field-input"
                value={album.year}
                onChange={(e) => onUpdate({ year: e.target.value })}
              />
            </div>
          </div>

          <div className="field-row">
            <div className="field-group">
              <label className="field-label">流派</label>
              <input
                type="text"
                className="field-input"
                value={album.genre}
                onChange={(e) => onUpdate({ genre: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">评分</label>
              <div className="rating-row" style={{ height: 30 }}>
                <input
                  type="range"
                  className="rating-slider"
                  min={0}
                  max={5}
                  step={0.5}
                  value={album.rating}
                  onChange={(e) => onUpdate({ rating: Number(e.target.value) })}
                />
                <span className="rating-val">{album.rating.toFixed(1)}</span>
              </div>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">高光推荐曲</label>
            <input
              type="text"
              className="field-input"
              value={album.favoriteTrack}
              onChange={(e) => onUpdate({ favoriteTrack: e.target.value })}
            />
          </div>

          <div className="field-group">
            <label className="field-label">标签（逗号分隔）</label>
            <input
              type="text"
              className="field-input"
              value={album.tags.join(', ')}
              onChange={(e) =>
                onUpdate({
                  tags: e.target.value
                    .split(/[,，]/)
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>

          <div className="field-group">
            <label className="field-label">个人短评</label>
            <textarea
              className="field-textarea"
              value={album.review}
              onChange={(e) => onUpdate({ review: e.target.value })}
            />
          </div>

          <div className="card-footer-row">
            <span style={{ fontSize: 10.5, color: 'var(--studio-ink-faint)' }}>
              来源：{album.source === 'itunes' ? 'Apple iTunes' : album.source === 'musicbrainz' ? 'MusicBrainz' : '本地 / 预设'}
            </span>
            <button type="button" className="btn-ghost-danger" onClick={onRemove}>
              <Trash2 size={12} /> 删除此项
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AlbumEditorPanel({
  albums,
  startRank,
  importing,
  onImportCovers,
  selectedAlbumId,
  onSelect,
  onAddManual,
  onOpenSearchAdd,
  onOpenSearchReplace,
  onUpdate,
  onRemove,
  onReorder,
  onToast,
}: AlbumEditorPanelProps) {
  const batchInput = useRef<HTMLInputElement>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorder(String(active.id), String(over.id));
    }
  };

  return (
    <div>
      <div className="panel-toolbar">
        <button id="btn-search-album" type="button" className="btn-primary" onClick={onOpenSearchAdd}>
          <Search size={13} /> 搜索封面添加
        </button>
        <button type="button" className="btn-secondary" onClick={onAddManual}>
          <Plus size={13} /> 手动新增
        </button>
      </div>

      {onImportCovers && <>
        <input type="file" hidden multiple accept="image/*" ref={batchInput} onChange={e => {
          onImportCovers(Array.from(e.currentTarget.files ?? []));
          e.currentTarget.value = '';
        }} />
        <button className="btn-secondary album-batch" type="button" disabled={importing}
          onClick={() => batchInput.current?.click()}>
          <ImagePlus size={14} /> {importing ? '导入中…' : '批量添加封面'}
        </button>
      </>}
      <p className="paste-hint">
        {onImportCovers && '多选图片会依次追加专辑，文件名用作标题。'}
        拖拽左侧手柄可调整名次；选中专辑后也可直接按 <kbd>Ctrl+V</kbd> 粘贴封面图片。
      </p>

      {albums.length === 0 ? (
        <div className="editor-empty">
          还没有专辑记录，点击上方「搜索封面添加」即可直连 Apple iTunes / MusicBrainz 拉取高清封面。
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={albums.map((a) => a.id)} strategy={verticalListSortingStrategy}>
            <div className="editor-list">
              {albums.map((album, idx) => (
                <SortableAlbumCard
                  key={album.id}
                  album={album}
                  index={startRank + idx - 1}
                  expanded={selectedAlbumId === album.id}
                  onToggle={() => onSelect(selectedAlbumId === album.id ? null : album.id)}
                  onUpdate={(patch) => onUpdate(album.id, patch)}
                  onRemove={() => onRemove(album.id)}
                  onSearchCover={() =>
                    onOpenSearchReplace(album.id, [
                      album.artist === '艺人名' ? '' : album.artist.trim(),
                      album.title === '新专辑 / 单曲' ? '' : album.title.trim(),
                    ].filter(Boolean).join(' '))
                  }
                  onToast={onToast}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}
