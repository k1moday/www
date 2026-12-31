import './styles/archive.css';
import { ArchivePage } from './components/poster/ArchivePage';
import { PageControls } from './components/studio/PageControls';
import { LayoutMenu } from './components/studio/LayoutMenu';
import { readArchiveRoute } from './utils/archiveRoute';
import { showArtwork } from './utils/showArtwork';
import { FlyerPanel } from './components/studio/FlyerPanel';
import { ShowBatch } from './components/studio/ShowBatch';
import { bookLayout, emptyShow, twoDigits } from './utils/pageLayout';
import { exportBook } from './utils/exportBook';
import { LetteringPanel } from './components/studio/LetteringPanel';
import { isEdition, signalIndexMode } from './data/editions';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown, ChevronLeft, ChevronRight,
  Database,
  Download,
  Eye,
  FolderOpen,
  Layers,
  Minus,
  Palette,
  PanelLeft,
  PanelRight,
  Type,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  Undo2,
} from 'lucide-react';
import { projectName, useZineStore } from './store/useZineStore';
import type { AlbumItem, Flyer, LivePhoto, MusicSearchResult, ViewMode } from './types/zine';
import { saveImageFile } from './utils/imageStore';
import { exportPosterNode } from './utils/exporter';
import { PosterCanvas } from './components/poster/PosterCanvas';
import { AlbumEditorPanel } from './components/studio/AlbumEditorPanel';
import { LiveEditorPanel } from './components/studio/LiveEditorPanel';
import { MetaEditorPanel } from './components/studio/MetaEditorPanel';
import { StyleInspector } from './components/studio/StyleInspector';
import { MusicSearchModal } from './components/modals/MusicSearchModal';
import { PhotoFocalModal } from './components/modals/PhotoFocalModal';

type MobilePane = 'edit' | 'preview' | 'style';

const VIEW_MODES: Array<{ id: ViewMode; label: string }> = [
  { id: 'albums', label: '年度专辑' },
  { id: 'lives', label: '年度现场' },
];

export default function App() {
  const {
    doc,
    past,
    future,
    selectedAlbumId,
    selectedLiveId,
    extractedAccent,
    toasts,
    zoom,
    setZoom,
    setViewMode,
    selectAlbum,
    selectLive,
    pushToast,
    dismissToast,
    undo,
    redo,
    updateMeta,
    updateSettings,
    updateFlyers,
    updateAlbumFieldToggle,
    updateLiveFieldToggle,
    addAlbum,
    addAlbums,
    updateAlbum,
    removeAlbum,
    reorderAlbums,
    addLiveShow,
    updateLiveShow,
    removeLiveShow,
    reorderLiveShows,
    setLiveCollagePreset,
    addLivePhotos,
    removeLivePhoto,
    reorderLivePhoto,
    promoteLivePhotoToFirst,
    updateLivePhoto,
    hydrateImages,
    exportBackupJson,
    importBackupJson,
    restoreDemo,
    clearToBlank,
  } = useZineStore();

  const [fitToWidth, setFitToWidth] = useState(true);
  const [showLetters, setShowLetters] = useState(false);
  const [hideEditor, setHideEditor] = useState(false);
  const [hideInspector, setHideInspector] = useState(false);
  const [mobilePane, setMobilePane] = useState<MobilePane>('preview');
  const [menu, setMenu] = useState<'layout' | 'export' | 'data' | null>(null);
  const [exportFormat, setExportFormat] = useState<'png' | 'webp'>('png');
  const [exportScale, setExportScale] = useState<2 | 3>(2);
  const [exporting, setExporting] = useState(false);
  const [loadingImages, setLoadingImages] = useState(true);

  const [searchModal, setSearchModal] = useState<{
    open: boolean;
    mode: 'add' | 'replace-cover';
    albumId?: string;
    initialQuery?: string;
  }>({ open: false, mode: 'add' });

  const [focalTarget, setFocalTarget] = useState<{ showId: string; photoId: string } | null>(null);

  const posterRef = useRef<HTMLDivElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const [posterNaturalSize, setPosterNaturalSize] = useState({ width: 780, height: 1400 });

  const { layout, count, size, items, shows, illustrated, recap } = bookLayout(doc);
  const live = doc.viewMode === 'lives';
  const classic = layout === 'classic';
  const flyers = layout === 'flyers';
  const sheet = Boolean(size || flyers || (classic && !live && signalIndexMode(doc.settings)));
  const [metaOpen, setMetaOpen] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const currentId = live ? selectedLiveId : selectedAlbumId;
  const [collapsedId, setCollapsedId] = useState<string | null>(null);
  const activeIndex = items.findIndex(item => item.id === (currentId ?? collapsedId));
  const page = size ? Math.floor(Math.max(0, activeIndex) / size) : 0;
  const selectItem = live ? selectLive : selectAlbum;
  const choose = (id: string | null) => {
    if (!id) setCollapsedId(currentId);
    selectItem(id);
  };
  const jump = (to: number) => {
    const item = items[to * size];
    if (item) choose(item.id);
  };
  const [exportPage, setExportPage] = useState(0);
  const [importing, setImporting] = useState(false);
  const importCovers = async (files: File[]) => {
    if (importing || !files.length) return;
    setImporting(true);
    try {
      const albums: Omit<AlbumItem, 'id'>[] = [];
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const title = file.name.replace(/\.[^.]+$/, '').trim();
        albums.push({
          title: title || '未命名专辑', artist: '', year: doc.meta.year, genre: '',
          coverSrc: await saveImageFile(file), favoriteTrack: '', rating: 4,
          tags: [], review: '', source: 'local',
        });
      }
      if (!albums.length) return pushToast('请选择封面图片', 'error');
      addAlbums(albums);
      setMobilePane('preview');
      pushToast('已追加 ' + albums.length + ' 张专辑，标题取自文件名', 'success');
    } catch {
      pushToast('封面导入失败，请检查图片和本地存储空间', 'error');
    } finally {
      setImporting(false);
    }
  };
  const flyerInputRef = useRef<HTMLInputElement | null>(null);
  const pickFiles = () => flyerInputRef.current?.click();
  const importFlyers = useCallback(async (files: File[]) => {
    const images = files.filter(file => file.type.startsWith('image/'));
    if (importing || !images.length) return;
    const source = useZineStore.getState().doc;
    const sourceLayout = bookLayout(source);
    const attach = sourceLayout.layout === 'lineup' && source.settings.lineupWithArt;
    const linked = showArtwork(source);
    const ordered = sourceLayout.recap?.records.map(record => record.show) ?? sourceLayout.shows;
    const missing = ordered.filter(show => !linked.has(show.id));
    setImporting(true);
    try {
      const batch: Flyer[] = [];
      for (const file of images) {
        const src = await saveImageFile(file);
        const target = missing[batch.length];
        batch.push({ id: src, name: file.name, src,
          showIds: attach ? (target ? [target.id] : []) : undefined });
      }
      updateFlyers(items => [...items, ...batch]);
      const extra = attach && batch.length > missing.length ? '，多出的海报已放入海报拼接' : '';
      pushToast('已添加 ' + batch.length + ' 张海报' + extra, 'success');
    } catch {
      pushToast('海报导入失败，请检查文件和本地存储空间', 'error');
    } finally {
      setImporting(false);
    }
  }, [importing, updateFlyers, pushToast]);

  useEffect(() => {
    const navigate = () => {
      const route = readArchiveRoute(location.hash);
      if (route) {
        setMetaOpen(false);
        setShowLetters(false);
        setFitToWidth(true);
        setMobilePane('preview');
        setMenu(null);
        setViewMode(route.mode, route.settings);
      }
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, [setViewMode]);

  useEffect(() => {
    const hash = '#/' + doc.viewMode + '/' + layout;
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
  }, [doc.viewMode, layout]);

  useEffect(() => {
    stageScrollRef.current?.scrollTo(0, 0);
  }, [layout, page, doc.viewMode]);

  useEffect(() => {
    if (metaOpen || flyers || !currentId) return;
    const panel = editorRef.current;
    const card = panel?.querySelector<HTMLElement>('.editor-card.is-selected');
    if (!panel || !card) return;
    const { top, bottom } = panel.getBoundingClientRect();
    const offset = card.getBoundingClientRect().top;
    if (offset < top || offset + 62 > bottom) panel.scrollTop += offset - top - 8;
  }, [metaOpen, currentId, flyers, mobilePane, hideEditor]);

  // Hydrate IndexedDB images & compute initial accent color
  useEffect(() => {
    let active = true;
    void hydrateImages().finally(() => {
      if (active) setLoadingImages(false);
    });
    return () => { active = false; };
  }, [hydrateImages]);

  // Keep stage scroll wrapper aligned to scaled poster dimensions
  useEffect(() => {
    const el = posterRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      setPosterNaturalSize({
        width: el.offsetWidth || 780,
        height: el.offsetHeight || 1200,
      });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout, doc.viewMode]);

  // Measure the visible stage, including when returning from the mobile inspector.
  useEffect(() => {
    const stage = stageScrollRef.current;
    if (!stage || !fitToWidth) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      const scale = Math.min(1.05, width / posterNaturalSize.width, sheet ? height / posterNaturalSize.height : 1.05);
      setZoom(Math.floor(scale * 100) / 100);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [fitToWidth, posterNaturalSize.width, posterNaturalSize.height, sheet, setZoom]);

  // Global keyboard shortcuts (Undo / Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (inEditable) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);

  // Global Ctrl+V / Cmd+V image paste into active live show or album cover
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length === 0) return;

      e.preventDefault();
      try {
        if (flyers) {
          await importFlyers(imageFiles);
        } else if (live && selectedLiveId) {
          const keys = await Promise.all(imageFiles.map((f) => saveImageFile(f)));
          const added = addLivePhotos(selectedLiveId, keys);
          if (added > 0) {
            pushToast(`已从剪贴板贴入 ${added} 张现场照片`, 'success');
          }
        } else if (!live && selectedAlbumId) {
          const key = await saveImageFile(imageFiles[0]);
          updateAlbum(selectedAlbumId, { coverSrc: key, source: 'local' });
          pushToast('已从剪贴板替换专辑封面', 'success');
        } else {
          pushToast('请先选中一个专辑或现场条目再粘贴图片', 'info');
        }
      } catch {
        pushToast('粘贴图片失败，请尝试本地文件上传', 'error');
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [live, flyers, importFlyers, selectedAlbumId, selectedLiveId, addLivePhotos, updateAlbum, pushToast]);

  // Close header dropdowns on outside click
  useEffect(() => {
    if (!menu) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.dropdown-anchor')) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null); };
    window.addEventListener('mousedown', onClick);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const handleUploadFilesToShow = async (showId: string, files: File[]) => {
    try {
      const keys = await Promise.all(files.map((f) => saveImageFile(f)));
      const added = addLivePhotos(showId, keys);
      if (added > 0) {
        selectLive(showId);
        setMetaOpen(false);
        pushToast(`已添加 ${added} 张现场照片`, 'success');
      }
    } catch {
      pushToast('图片导入失败，请检查文件格式', 'error');
    }
  };

  const handleSearchSelect = (result: MusicSearchResult, cachedCoverSrc: string) => {
    if (searchModal.mode === 'replace-cover' && searchModal.albumId) {
      updateAlbum(searchModal.albumId, {
        coverSrc: cachedCoverSrc,
        source: result.source,
        ...(result.artist ? { artist: result.artist } : {}),
      });
      pushToast(result.artist ? `已更新封面和艺人 · ${result.artist}` : '已更新封面，未找到艺人信息', 'success');
    } else {
      addAlbum({
        title: result.title,
        artist: result.artist,
        year: result.year || doc.meta.year,
        genre: result.genre,
        coverSrc: cachedCoverSrc,
        favoriteTrack: result.entityType === 'song' ? result.title : '',
        rating: 4.5,
        tags: [],
        review: '',
        source: result.source,
      });
      setMetaOpen(false);
      pushToast(`已添加《${result.title}》`, 'success');
    }
  };

  const handleExport = async (all = false) => {
    if (!posterRef.current || exporting || importing || loadingImages) return;
    setMenu(null);
    if (flyers && !doc.flyers?.length) {
      pickFiles();
      return;
    }
    setExporting(true);
    const base = ['ECHOES', doc.meta.year, doc.viewMode, classic ? doc.settings.theme : layout].join('-');
    const filename = !all && count > 1 ? base + '-' + twoDigits(page + 1) : base;
    const options = { format: exportFormat, scale: exportScale, filename };
    try {
      if (all) {
        await exportBook(doc, options, setExportPage);
        pushToast('已打包 ' + count + ' 页图片', 'success');
      } else {
        if (!posterRef.current.offsetWidth) {
          setMobilePane('preview');
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        }
        await exportPosterNode(posterRef.current, options);
        pushToast('已导出高清 ' + exportFormat.toUpperCase() + '（' + exportScale + '×）', 'success');
      }
    } catch (err) {
      console.error(err);
      pushToast('导出失败，请检查图片或尝试较低倍率', 'error');
    } finally {
      setExportPage(0);
      setExporting(false);
    }
  };

  const handleExportBackup = async () => {
    setMenu(null);
    try {
      const json = await exportBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ECHOES-${doc.meta.year}-backup.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      pushToast('已导出完整 JSON 备份（含内嵌图片）', 'success');
    } catch {
      pushToast('备份导出失败', 'error');
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      await importBackupJson(text);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : '备份文件解析失败', 'error');
    }
  };

  const manualZoom = (value: number) => {
    setFitToWidth(false);
    setZoom(value);
  };

  const activeFocalShow = focalTarget
    ? doc.liveShows.find((s) => s.id === focalTarget.showId) || null
    : null;
  const activeFocalPhoto =
    activeFocalShow && focalTarget
      ? activeFocalShow.photos.find((p) => p.id === focalTarget.photoId) || null
      : null;

  const openPhotoFocal = (showId: string, photo: LivePhoto) => {
    selectLive(showId);
    setFocalTarget({ showId, photoId: photo.id });
  };

  return (
    <div className="studio-shell" data-signal={doc.settings.theme === 'signal' || undefined} data-playbook={doc.settings.theme === 'playbook' || undefined} data-illustrated={isEdition(doc.settings.theme) || undefined}>
      {/* Top Bar */}
      <header className="studio-topbar">
        <div className="topbar-brand">
          <h1 className="brand-wordmark">ECHOES</h1>
          <span className="brand-sub">{projectName || '年度音乐与现场特刊工坊'}</span>
        </div>

        <div className="archive-navigation">
          <nav className="mode-switch" aria-label="榜单视图切换">
            {VIEW_MODES.map((m) => (
              <button
                key={m.id}
                id={`mode-btn-${m.id}`}
                type="button"
                className={`mode-btn${doc.viewMode === m.id ? ' is-active' : ''}`}
                aria-current={doc.viewMode === m.id ? 'page' : undefined}
                onClick={() => {
                  if (doc.viewMode !== m.id) location.hash = '/' + m.id;
                }}
              >
                {m.label}
              </button>
            ))}
          </nav>
          <LayoutMenu mode={doc.viewMode} layout={layout} open={menu === 'layout'}
            onToggle={() => setMenu(menu === 'layout' ? null : 'layout')}
            onClose={() => { setMenu(null); setMobilePane('preview'); }} />
        </div>

        <div className="topbar-actions">
          <button type="button" className="icon-btn panel-switch" aria-label="内容侧栏" title="显示或收起内容侧栏"
            aria-pressed={!hideEditor} onClick={() => setHideEditor(!hideEditor)}><PanelLeft size={15} /></button>
          <button type="button" className="icon-btn panel-switch" aria-label="排版侧栏" title="显示或收起排版侧栏"
            aria-pressed={!hideInspector} onClick={() => setHideInspector(!hideInspector)}><PanelRight size={15} /></button>
          <div className="topbar-divider panel-switch" />
          <button
            type="button"
            className="icon-btn"
            disabled={past.length === 0}
            onClick={undo}
            title="撤销（Ctrl+Z）"
            aria-label="撤销"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            disabled={future.length === 0}
            onClick={redo}
            title="重做（Ctrl+Shift+Z）"
            aria-label="重做"
          >
            <Redo2 size={14} />
          </button>

          <div className="topbar-divider" />

          {/* Data Backup Dropdown */}
          <div className="dropdown-anchor">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setMenu(menu === 'data' ? null : 'data')}
              title="数据备份与示例管理"
              aria-label="数据备份"
            >
              <Database size={14} />
            </button>
            {menu === 'data' && (
              <div className="dropdown-panel">
                <div className="dropdown-section-label">纯本地存档管理</div>
                <button type="button" className="dropdown-item" onClick={() => void handleExportBackup()}>
                  <Save size={13} /> 导出 JSON 备份（含图片）
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setMenu(null);
                    backupInputRef.current?.click();
                  }}
                >
                  <FolderOpen size={13} /> 导入 JSON 备份
                </button>
                <div className="dropdown-sep" />
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setMenu(null);
                    restoreDemo();
                  }}
                >
                  <RotateCcw size={13} /> 恢复内置示范特刊
                </button>
                <button
                  type="button"
                  className="dropdown-item is-danger"
                  onClick={() => {
                    setMenu(null);
                    clearToBlank();
                  }}
                >
                  <Trash2 size={13} /> 清空为空白模板
                </button>
              </div>
            )}
            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImportBackup(f);
                e.currentTarget.value = '';
              }}
            />
          </div>

          {/* Export Primary Action */}
          <div className="dropdown-anchor export-split">
            <button
              id="btn-export-png"
              type="button"
              className="btn-primary"
              disabled={exporting || importing || loadingImages}
              onClick={() => void handleExport()}
              style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0, paddingRight: 11 }}
            >
              <Download size={13} />
              {loadingImages ? '加载图片…' : importing ? '导入中…' : flyers && !doc.flyers?.length ? '导入海报' : exportPage ? '打包 ' + exportPage + '/' + count : exporting ? '导出中…' : `导出 ${exportFormat.toUpperCase()}`}
            </button>
            <button
              id="btn-export-options"
              type="button"
              className="btn-primary"
              disabled={exporting || importing || loadingImages}
              aria-label="导出设置"
              onClick={() => setMenu(menu === 'export' ? null : 'export')}
              style={{
                borderTopLeftRadius: 0,
                borderBottomLeftRadius: 0,
                padding: '0 7px',
                borderLeft: '1px solid rgba(255,255,255,0.22)',
              }}
            >
              <ChevronDown size={13} />
            </button>

            {menu === 'export' && (
              <div className="dropdown-panel">
                <div className="dropdown-section-label">导出格式</div>
                <div className="dropdown-row">
                  <button
                    type="button"
                    className={`dropdown-chip${exportFormat === 'png' ? ' is-active' : ''}`}
                    onClick={() => setExportFormat('png')}
                  >
                    PNG 无损
                  </button>
                  <button
                    type="button"
                    className={`dropdown-chip${exportFormat === 'webp' ? ' is-active' : ''}`}
                    onClick={() => setExportFormat('webp')}
                  >
                    WebP 轻量
                  </button>
                </div>

                <div className="dropdown-section-label">清晰度倍率</div>
                <div className="dropdown-row">
                  <button
                    type="button"
                    className={`dropdown-chip${exportScale === 2 ? ' is-active' : ''}`}
                    onClick={() => setExportScale(2)}
                  >
                    2× 高清
                  </button>
                  <button
                    type="button"
                    className={`dropdown-chip${exportScale === 3 ? ' is-active' : ''}`}
                    onClick={() => setExportScale(3)}
                  >
                    3× 印刷级
                  </button>
                </div>

                <div className="dropdown-sep" />
                <button type="button" className="dropdown-item" onClick={() => void handleExport()}>
                  <Download size={13} /> {flyers && !doc.flyers?.length ? '导入海报' : '导出当前整页海报'}
                </button>
                {count > 1 && (
                  <button type="button" className="dropdown-item" onClick={() => void handleExport(true)}>
                    <Layers size={13} /> 打包全部 {count} 页（ZIP）
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main 3-Column Workbench */}
      <div className="studio-body" data-mobile-pane={mobilePane} data-hide-editor={hideEditor} data-hide-inspector={hideInspector}>
        {/* Left Sidebar: Content & Assets */}
        <aside className="studio-sidebar studio-sidebar-left">
          <div className="sidebar-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={!metaOpen || flyers}
              className={'sidebar-tab' + (!metaOpen || flyers ? ' is-active' : '')}
              onClick={() => setMetaOpen(false)}>
              {flyers ? '宣传海报' : live ? '现场列表' : '专辑榜'}
              <span className="tab-count">{flyers ? doc.flyers?.length ?? 0 : items.length}</span>
            </button>
            {!flyers && (
              <button type="button" role="tab" aria-selected={metaOpen} id="tab-meta"
                className={'sidebar-tab' + (metaOpen ? ' is-active' : '')}
                onClick={() => setMetaOpen(true)}>{classic ? '刊头信息' : '页面信息'}</button>
            )}
          </div>
          <div className="sidebar-scroll" ref={editorRef} key={doc.viewMode + (flyers ? '-flyers' : '')}>
            {flyers ? (
              <FlyerPanel flyers={doc.flyers ?? []} onPick={pickFiles} onFiles={importFlyers} onChange={updateFlyers} />
            ) : metaOpen ? (
              <MetaEditorPanel meta={doc.meta} onChange={updateMeta} mode={live ? 'lives' : 'albums'}
                compact={!classic} lineup={layout === 'lineup'} illustrated={illustrated} />
            ) : !live ? (
              <AlbumEditorPanel
                albums={doc.albums}
                onImportCovers={layout === 'grid' ? importCovers : undefined}
                importing={importing}
                startRank={doc.settings.albumStartRank}
                selectedAlbumId={selectedAlbumId}
                onSelect={choose}
                onAddManual={() => {
                  addAlbum({
                    title: '新专辑 / 单曲',
                    artist: '',
                    year: doc.meta.year,
                    genre: '',
                    coverSrc: '',
                    favoriteTrack: '',
                    rating: 4,
                    tags: [],
                    review: '',
                    source: 'local',
                  });
                }}
                onOpenSearchAdd={() => setSearchModal({ open: true, mode: 'add' })}
                onOpenSearchReplace={(albumId, q) =>
                  setSearchModal({
                    open: true,
                    mode: 'replace-cover',
                    albumId,
                    initialQuery: q,
                  })
                }
                onUpdate={updateAlbum}
                onRemove={removeAlbum}
                onReorder={reorderAlbums}
                onToast={pushToast}
              />
            ) : (
              <>
                <ShowBatch />
              <LiveEditorPanel
                format={layout === 'squares' || layout === 'lineup' ? layout : 'classic'}
                artwork={layout === 'lineup' && doc.settings.lineupWithArt ? showArtwork(doc) : undefined}
                liveShows={shows}
                recap={recap}
                selectedLiveId={selectedLiveId}
                onSelect={choose}
                onAddShow={() => addLiveShow(emptyShow(doc.meta.year))}
                onUpdateShow={updateLiveShow}
                onRemoveShow={removeLiveShow}
                onReorderShows={reorderLiveShows}
                onSetCollagePreset={setLiveCollagePreset}
                onUploadFilesToShow={(showId, files) => void handleUploadFilesToShow(showId, files)}
                onRemovePhoto={removeLivePhoto}
                onReorderPhoto={reorderLivePhoto}
                onOpenFocal={openPhotoFocal}
              />
              </>
            )}
          </div>
        </aside>

        {/* Center Stage: Live Poster Preview */}
        <input type="file" hidden multiple accept="image/*" ref={flyerInputRef}
          onChange={e => {
            void importFlyers(Array.from(e.target.files ?? []));
            e.currentTarget.value = '';
          }} />
        <main className="studio-stage" data-fit-sheet={sheet && fitToWidth}>
          <div className="stage-scroll" ref={stageScrollRef}>
            <div
              className="stage-zoom-wrapper"
              style={{
                width: Math.round(posterNaturalSize.width * zoom),
                height: Math.round(posterNaturalSize.height * zoom),
              }}
            >
              <div
                className="stage-zoom-inner"
                style={{
                  transform: `scale(${zoom})`,
                }}
              >
                {!classic ? (
                  <ArchivePage doc={doc} page={page} posterRef={posterRef}
                    onChoose={id => {
                      choose(id);
                      setHideEditor(false);
                      setMetaOpen(false);
                      setMobilePane('edit');
                    }}
                    onFocus={openPhotoFocal} onUpload={handleUploadFilesToShow}
                    onFlyers={importFlyers} onPickFiles={pickFiles} />
                ) : (
                <PosterCanvas
                  doc={doc}
                  extractedAccent={extractedAccent}
                  posterRef={posterRef}
                  onSelectAlbum={(id) => {
                    setHideEditor(false);
                    selectAlbum(id);
                    setMetaOpen(false);
                    setMobilePane('edit');
                  }}
                  onSelectLive={(id) => {
                    setHideEditor(false);
                    selectLive(id);
                    setMetaOpen(false);
                    setMobilePane('edit');
                  }}
                  onPhotoClick={openPhotoFocal}
                  onDropFilesOnShow={(showId, files) => void handleUploadFilesToShow(showId, files)}
                />
                )}
              </div>
            </div>
          </div>

          <div className="stage-zoom-bar" aria-label="画布缩放控制">
            {count > 1 && <>
              <div className="page-jump">
                <button className="zoom-btn" type="button" disabled={!page} aria-label="上一页" onClick={() => jump(page - 1)}><ChevronLeft size={17} /></button>
                <label className="sheet-number">
                  <span aria-live="polite">{page + 1} / {count}</span><ChevronDown size={12} />
                  <select aria-label="跳转页码" value={page} onChange={e => jump(Number(e.target.value))}>
                    {Array.from({ length: count }, (_, i) =>
                      <option key={i} value={i}>第 {i + 1} 页</option>)}
                  </select>
                </label>
                <button className="zoom-btn" type="button" disabled={page === count - 1} aria-label="下一页" onClick={() => jump(page + 1)}><ChevronRight size={17} /></button>
              </div>
              <span className="zoom-sep" />
            </>}
            <button
              type="button"
              className="zoom-btn"
              onClick={() => manualZoom(zoom - 0.1)}
              aria-label="缩小"
            >
              <Minus size={13} />
            </button>
            <span className="zoom-readout">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="zoom-btn"
              onClick={() => manualZoom(zoom + 0.1)}
              aria-label="放大"
            >
              <Plus size={13} />
            </button>
            <span className="zoom-sep" />
            <button type="button" className="mini-pill" style={{ border: 0 }} onClick={() => setFitToWidth(true)}>
              适配
            </button>
            <button type="button" className="mini-pill" style={{ border: 0 }} onClick={() => manualZoom(1)}>
              1:1
            </button>
          </div>
        </main>

        {/* Right Sidebar: Visual Themes & Component Variants */}
        <aside className="studio-sidebar studio-sidebar-right">
          {classic && <div className="sidebar-tabs">
            <button type="button" className={`sidebar-tab${showLetters ? '' : ' is-active'}`}
              aria-pressed={!showLetters} onClick={() => setShowLetters(false)}>
              <Palette size={13} /> 风格与排版
            </button>
            <button type="button" className={`sidebar-tab${showLetters ? ' is-active' : ''}`}
              aria-pressed={showLetters} onClick={() => setShowLetters(true)}>
              <Type size={13} /> 艺术字与插画
            </button>
          </div>}
          {classic && showLetters ? (
            <LetteringPanel
              live={live}
              settings={doc.settings}
              title={doc.meta.title}
              onTitle={title => updateMeta({ title })}
              onUpdate={updateSettings}
              inlineTitle={doc.viewMode === 'albums' && doc.settings.albumLayout === 'compact-index' && doc.settings.compactInlineTitle}
            />
          ) : (
            <div className="sidebar-scroll" key={doc.viewMode + layout}>
            <PageControls doc={doc} onUpdate={updateSettings} onPickPosters={pickFiles} onSwitch={patch => {
              setMetaOpen(false);
              setFitToWidth(true);
              setShowLetters(false);
              updateSettings(patch);
              setMobilePane('preview');
            }} />
            {classic && <StyleInspector
              live={live}
              settings={doc.settings}
              extractedAccent={extractedAccent}
              onEdition={(patch) => {
                updateSettings(patch);
                setFitToWidth(true);
                setMobilePane('preview');
                stageScrollRef.current?.scrollTo(0, 0);
              }}
              onUpdate={updateSettings}
              onToggleAlbumField={updateAlbumFieldToggle}
              onToggleLiveField={updateLiveFieldToggle}
            />}
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Bottom Tab Navigation */}
      <nav className="mobile-nav" aria-label="移动端视图切换">
        <button
          type="button"
          className={`mobile-nav-btn${mobilePane === 'edit' ? ' is-active' : ''}`}
          onClick={() => setMobilePane('edit')}
        >
          <SlidersHorizontal size={14} /> 编辑内容
        </button>
        <button
          type="button"
          className={`mobile-nav-btn${mobilePane === 'preview' ? ' is-active' : ''}`}
          onClick={() => setMobilePane('preview')}
        >
          <Eye size={14} /> 海报预览
        </button>
        <button
          type="button"
          className={`mobile-nav-btn${mobilePane === 'style' ? ' is-active' : ''}`}
          onClick={() => setMobilePane('style')}
        >
          <Palette size={14} /> 版式与风格
        </button>
      </nav>

      {/* External Music Search Modal */}
      <MusicSearchModal
        key={`${searchModal.open}-${searchModal.mode}-${searchModal.albumId || 'new'}-${searchModal.initialQuery || ''}`}
        open={searchModal.open}
        mode={searchModal.mode}
        initialQuery={searchModal.initialQuery}
        onClose={() => setSearchModal({ open: false, mode: 'add' })}
        onSelect={handleSearchSelect}
      />

      {/* Interactive Photo Focal & Caption Modal */}
      <PhotoFocalModal
        square={layout === 'squares'}
        showTitle={activeFocalShow?.title || ''}
        photo={activeFocalPhoto}
        isPrimary={Boolean(activeFocalShow && activeFocalPhoto && activeFocalShow.photos[0]?.id === activeFocalPhoto.id)}
        onClose={() => setFocalTarget(null)}
        onChange={(patch) => {
          if (focalTarget) {
            updateLivePhoto(focalTarget.showId, focalTarget.photoId, patch);
          }
        }}
        onPromote={() => {
          if (focalTarget) {
            promoteLivePhotoToFirst(focalTarget.showId, focalTarget.photoId);
          }
        }}
        onRemove={() => {
          if (focalTarget) {
            removeLivePhoto(focalTarget.showId, focalTarget.photoId);
          }
        }}
      />

      {/* Toasts */}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`toast-item${t.tone ? ` is-${t.tone}` : ''}`}
            onClick={() => dismissToast(t.id)}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
