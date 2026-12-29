import { useRef, useState, type PointerEvent } from 'react';
import { Star, Trash2, X } from 'lucide-react';
import type { LivePhoto } from '../../types/zine';
import { ResolvedImage } from '../ResolvedImage';

interface PhotoFocalModalProps {
  showTitle: string;
  square?: boolean;
  photo: LivePhoto | null;
  isPrimary: boolean;
  onClose: () => void;
  onChange: (patch: Partial<LivePhoto>) => void;
  onPromote: () => void;
  onRemove: () => void;
}

export function PhotoFocalModal({
  showTitle,
  square,
  photo,
  isPrimary,
  onClose,
  onChange,
  onPromote,
  onRemove,
}: PhotoFocalModalProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  if (!photo) return null;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    onChange({ posX: Math.round(x), posY: Math.round(y) });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="调整现场照片焦点与图注"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card is-narrow">
        <div className="modal-header">
          <h3 className="modal-title" style={{ fontSize: 14 }}>
            焦点与图注 · {showTitle}
          </h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭窗口">
            <X size={15} />
          </button>
        </div>

        <div className="modal-body">
          <div
            ref={stageRef}
            className="focal-stage"
            data-square={square}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <ResolvedImage
              src={photo.src}
              alt={photo.caption || '现场照片'}
              style={{
                objectPosition: `${photo.posX}% ${photo.posY}%`,
                transform: photo.scale > 1.001 ? `scale(${photo.scale})` : undefined,
                transformOrigin: `${photo.posX}% ${photo.posY}%`,
              }}
            />
            <span
              className="focal-crosshair"
              style={{ left: `${photo.posX}%`, top: `${photo.posY}%` }}
            />
          </div>

          <p className="paste-hint" style={{ marginTop: -6 }}>
            在图片上点击或拖动以定位主体焦点（X {photo.posX}% · Y {photo.posY}%）。
          </p>

          <div className="field-group" style={{ marginBottom: 12 }}>
            <label className="field-label">
              <span>缩放倍率</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{photo.scale.toFixed(2)}×</span>
            </label>
            <div className="range-row">
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.02}
                value={photo.scale}
                onChange={(e) => onChange({ scale: Number(e.target.value) })}
              />
              <button
                type="button"
                className="mini-pill"
                onClick={() => onChange({ posX: 50, posY: 50, scale: 1 })}
              >
                重置
              </button>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="focal-caption-input">
              照片图注（如：安可主舞台 / 票根特写 / 手环）
            </label>
            <input
              id="focal-caption-input"
              type="text"
              className="field-input"
              value={photo.caption}
              placeholder="留空则不显示图注"
              onChange={(e) => onChange({ caption: e.target.value })}
            />
          </div>

          <div className="focal-actions">
            <div style={{ display: 'flex', gap: 6 }}>
              {!isPrimary && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    onPromote();
                    onClose();
                  }}
                >
                  <Star size={13} /> 设为主图 #1
                </button>
              )}
              <button
                type="button"
                className="btn-ghost-danger"
                onClick={() => {
                  onRemove();
                  onClose();
                }}
              >
                <Trash2 size={13} /> 删除照片
              </button>
            </div>
            <button type="button" className="btn-primary" onClick={onClose}>
              完成
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
