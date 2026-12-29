import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import type { ZineDocument } from '../types/zine';
import { ArchivePage } from '../components/poster/ArchivePage';
import { downloadBlob, renderPoster, type ExportOptions } from './exporter';
import { bookLayout, twoDigits } from './pageLayout';
import { warmImageCache } from './imageStore';

// Render only one extra page at a time, outside the editable preview. Editing
// or changing the active sheet cannot change the document snapshot being saved.
export async function exportBook(doc: ZineDocument, options: ExportOptions, progress: (page: number) => void) {
  const { zipSync } = await import('fflate');
  const { count } = bookLayout(doc);
  const sources = doc.viewMode === 'albums' ? doc.albums.map(a => a.coverSrc) :
    doc.liveShows.flatMap(s => s.photos.map(p => p.src));
  await warmImageCache(sources);
  const files: Record<string, Uint8Array> = {};
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none';
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    for (let page = 0; page < count; page++) {
      progress(page + 1);
      flushSync(() => root.render(<ArchivePage doc={doc} page={page} />));
      const node = host.firstElementChild;
      if (!(node instanceof HTMLElement)) throw new Error('页面生成失败');
      const blob = await renderPoster(node, options);
      files['page-' + twoDigits(page + 1) + '.' + options.format] = new Uint8Array(await blob.arrayBuffer());
    }
    const zip = zipSync(files, { level: 0 });
    downloadBlob(new Blob([zip], { type: 'application/zip' }), options.filename + '.zip');
  } finally {
    root.unmount();
    host.remove();
  }
}
