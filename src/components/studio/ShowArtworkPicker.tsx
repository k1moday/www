import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { useZineStore } from '../../store/useZineStore';
import { saveImageFile } from '../../utils/imageStore';
import { linkArtwork, showArtwork } from '../../utils/showArtwork';
import { FlyerImage } from '../FlyerImage';

export function ShowArtworkPicker({ showId }: { showId: string }) {
  const { doc, updateFlyers, pushToast } = useZineStore();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  if (!doc.settings.lineupWithArt) return null;
  const selected = showArtwork(doc).get(showId);
  const upload = async (file: File) => {
    setBusy(true);
    try {
      const src = await saveImageFile(file);
      if (!useZineStore.getState().doc.liveShows.some(show => show.id === showId)) return;
      updateFlyers(items => linkArtwork([...items, { id: src, src, name: file.name }], showId, src));
    } catch {
      pushToast('海报读取失败，请重新选择图片', 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="show-artwork">
      <button type="button" className="show-artwork-pick" aria-label="为本场上传海报"
        onClick={() => input.current?.click()} disabled={busy}>
        {selected ? <FlyerImage flyer={selected} alt={selected.name} fit={doc.settings.flyerFit} /> : <ImagePlus size={20} />}
      </button>
      <div>
        <div className="field-label">
          回顾海报
          <button type="button" className="mini-pill" disabled={busy}
            onClick={() => input.current?.click()}>{busy ? '导入中…' : '上传新图'}</button>
        </div>
        <input type="file" hidden accept="image/*" ref={input} onChange={e => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (file) void upload(file);
        }} />
        <select className="field-input" aria-label="关联本场宣传海报" value={selected?.id ?? ''}
          disabled={busy || !doc.flyers?.length}
          onChange={e => updateFlyers(items => linkArtwork(items, showId, e.target.value))}>
          <option value="">本场只显示文字</option>
          {doc.flyers?.map((flyer, i) => (
            <option key={flyer.id} value={flyer.id}>{i + 1}. {flyer.name}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
