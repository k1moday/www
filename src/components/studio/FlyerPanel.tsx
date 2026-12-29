import { Fragment, useState } from 'react';
import { ArrowDown, ArrowUp, Crop, ImagePlus, Trash2 } from 'lucide-react';
import type { Flyer } from '../../types/zine';
import { FlyerImage } from '../FlyerImage';

interface FlyerPanelProps {
  flyers: Flyer[];
  onPick: () => void;
  onFiles: (files: File[]) => void;
  onChange: (action: (items: Flyer[]) => Flyer[]) => void;
}

function CropEditor({ item, close, save }: {
  item: Flyer;
  close: () => void;
  save: (patch: Pick<Flyer, 'crop' | 'keepWhole'>) => void;
}) {
  const initial = { x: 50, y: 50, zoom: 1 };
  const [crop, setCrop] = useState(item.crop ?? initial);
  const [whole, setWhole] = useState(Boolean(item.keepWhole));
  return (
    <section className="flyer-framing" aria-label={'调整 ' + item.name + ' 取景'}>
      <div className="flyer-frame"><FlyerImage flyer={{ ...item, keepWhole: whole, crop }} /></div>
      <div className="flyer-sliders">
        {([['x', '左右'], ['y', '上下'], ['zoom', '放大']] as const).map(([key, label]) => (
          <label key={key}>{label}
            <input type="range" min={key === 'zoom' ? 1 : 0} max={key === 'zoom' ? 3 : 100}
              disabled={whole} step={key === 'zoom' ? 0.01 : 0.1} value={crop[key]}
              onChange={event => setCrop({ ...crop, [key]: event.target.valueAsNumber })} />
          </label>
        ))}
      </div>
      <label className="flyer-whole"><input type="checkbox" checked={whole}
        onChange={e => setWhole(e.target.checked)} />单张完整保留 · 白底</label>
      <footer>
        <button type="button" onClick={() => { setCrop(initial); setWhole(false); }}>重置</button>
        <button type="button" onClick={close}>取消</button>
        <button type="button" onClick={() => save({ crop, keepWhole: whole })}>应用取景</button>
      </footer>
    </section>
  );
}

export function FlyerPanel({ flyers, onPick, onFiles, onChange }: FlyerPanelProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const move = (from: number, to: number) => onChange(items => {
    const [flyer] = items.splice(from, 1);
    items.splice(to, 0, flyer);
    return items;
  });
  return (
    <div onDragOver={e => e.preventDefault()} onDrop={e => {
      e.preventDefault();
      const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
      if (files.length) onFiles(files);
    }}>
      <button type="button" className="flyer-upload" onClick={onPick}>
        <ImagePlus size={22} /> 批量导入宣传海报
        <small>支持多选、拖入或粘贴图片</small>
      </button>
      <p className="paste-hint">{!flyers.length && '当前是示例拼贴，导入后会自动替换。'}拖动或输入名次排序，点缩略图置顶。取景只在「裁切铺满」时生效。</p>
      <div className="flyer-order">
        {flyers.map((item, index) => (
          <Fragment key={item.id}>
            <div draggable onDragStart={e => e.dataTransfer.setData('text/x-flyer', item.id)}
              onDragOver={e => e.preventDefault()} onDrop={e => {
                const from = flyers.findIndex(f => f.id === e.dataTransfer.getData('text/x-flyer'));
                if (from >= 0 && from !== index) move(from, index);
              }}>
              <button type="button" className="flyer-promote" aria-label={'将 ' + item.name + ' 移到首位'}
                title={index ? '移到首位' : '首张海报'} disabled={!index} onClick={() => move(index, 0)}>
                <FlyerImage flyer={item} />
              </button>
              <input type="text" className="flyer-rank" key={index} inputMode="numeric" aria-label={item.name + ' 的名次'}
                defaultValue={index + 1} onFocus={e => e.target.select()}
                onKeyDown={e => {
                  if (e.key === 'Escape') e.currentTarget.value = String(index + 1);
                  if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
                }}
                onBlur={e => {
                  const rank = Number(e.target.value);
                  e.target.value = String(index + 1);
                  if (Number.isInteger(rank) && rank >= 1 && rank <= flyers.length && rank !== index + 1) move(index, rank - 1);
                }} />
              <span title={item.name}>{item.name}</span>
              <button type="button" className="icon-btn" title="调整取景" aria-label={'裁切 ' + item.name}
                aria-expanded={editing === item.id} onClick={() => setEditing(editing === item.id ? null : item.id)}><Crop size={14} /></button>
              <button type="button" className="icon-btn" aria-label="海报上移" disabled={!index} onClick={() => move(index, index - 1)}><ArrowUp size={14} /></button>
              <button type="button" className="icon-btn" aria-label="海报下移" disabled={index === flyers.length - 1} onClick={() => move(index, index + 1)}><ArrowDown size={14} /></button>
              <button type="button" className="icon-btn" aria-label="移除海报"
                onClick={() => onChange(items => items.filter(f => f.id !== item.id))}><Trash2 size={14} /></button>
            </div>
            {editing === item.id && <CropEditor item={item} close={() => setEditing(null)} save={patch => {
              onChange(items => items.map(f => f.id === item.id ? { ...f, ...patch } : f));
              setEditing(null);
            }} />}
          </Fragment>
        ))}
      </div>
    </div>
  );
}
