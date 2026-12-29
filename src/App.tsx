import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Database,
  Download,
  Eye,
  FolderOpen,
  Layers,
  Minus,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useZineStore } from './store/useZineStore';
import type { LivePhoto, MusicSearchResult, ViewMode } from './types/zine';
import { saveImageFile } from './utils/imageStore';
import { exportPosterNode } from './utils/exporter';
import { PosterCanvas } from './components/poster/PosterCanvas';
import { AlbumEditorPanel } from './components/studio/AlbumEditorPanel';
import { LiveEditorPanel } from './components/studio/LiveEditorPanel';
import { MetaEditorPanel } from './components/studio/MetaEditorPanel';
import { StyleInspector } from './components/studio/StyleInspector';
import { MusicSearchModal } from './components/modals/MusicSearchModal';
import { PhotoFocalModal } from './components/modals/PhotoFocalModal';

type LeftTab = 'albums' | 'lives' | 'meta';
type MobilePane = 'edit' | 'preview' | 'style';

const VIEW_MODES: Array<{ id: ViewMode; label: string }> = [
  { id: 'combined', label: '合刊总览' },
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
    updateAlbumFieldToggle,
    updateLiveFieldToggle,
    addAlbum,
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

  const [leftTab, setLeftTab] = useState<LeftTab>('albums');
  const [mobilePane, setMobilePane] = useState<MobilePane>('preview');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<'png' | 'webp'>('png');
  const [exportScale, setExportScale] = useState<2 | 3>(2);
  const [exporting, setExporting] = useState(false);

  const [searchModal, setSearchModal] = useState<{
    open: boolean;
    mode: 'add' | 'replace-cover';
    albumId?: string;
    initialQuery?: string;
  }>({ open: false, mode: 'add' });

  const [focalTarget, setFocalTarget] = useState<{ showId: string; photoId: string } | null>(null);

  const posterRef = useRef<HTMLDivElement | null>(null);
  const albumExportRef = useRef<HTMLDivElement | null>(null);
  const liveExportRef = useRef<HTMLDivElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const [posterNaturalSize, setPosterNaturalSize] = useState({ width: 780, height: 1400 });

  // Hydrate IndexedDB images & compute initial accent color
  useEffect(() => {
    void hydrateImages();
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
  }, []);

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
        if (leftTab === 'lives' && selectedLiveId) {
          const keys = await Promise.all(imageFiles.map((f) => saveImageFile(f)));
          const added = addLivePhotos(selectedLiveId, keys);
          if (added > 0) {
            pushToast(`已从剪贴板贴入 ${added} 张现场照片`, 'success');
          }
        } else if (leftTab === 'albums' && selectedAlbumId) {
          const key = await saveImageFile(imageFiles[0]);
          updateAlbum(selectedAlbumId, { coverSrc: key, source: 'local' });
          pushToast('已从剪贴板替换专辑封面', 'success');
        } else if (selectedLiveId) {
          const keys = await Promise.all(imageFiles.map((f) => saveImageFile(f)));
          const added = addLivePhotos(selectedLiveId, keys);
          if (added > 0) {
            setLeftTab('lives');
            pushToast(`已从剪贴板贴入 ${added} 张现场照片`, 'success');
          }
        } else {
          pushToast('请先选中一个专辑或现场条目再粘贴图片', 'info');
        }
      } catch {
        pushToast('粘贴图片失败，请尝试本地文件上传', 'error');
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [leftTab, selectedAlbumId, selectedLiveId, addLivePhotos, updateAlbum, pushToast]);

  // Close header dropdowns on outside click
  useEffect(() => {
    if (!exportMenuOpen && !dataMenuOpen) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('.dropdown-anchor')) {
        setExportMenuOpen(false);
        setDataMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, [exportMenuOpen, dataMenuOpen]);

  const handleUploadFilesToShow = async (showId: string, files: File[]) => {
    try {
      const keys = await Promise.all(files.map((f) => saveImageFile(f)));
      const added = addLivePhotos(showId, keys);
      if (added > 0) {
        selectLive(showId);
        setLeftTab('lives');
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
      });
      pushToast(`已替换《${result.title}》高清封面`, 'success');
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
      setLeftTab('albums');
      pushToast(`已添加《${result.title}》`, 'success');
    }
  };

  const handleExportFull = async () => {
    if (!posterRef.current || exporting) return;
    setExporting(true);
    setExportMenuOpen(false);
    try {
      const baseName = `ECHOES-${doc.meta.year}-${doc.viewMode}-${doc.settings.theme}`;
      await exportPosterNode(posterRef.current, {
        format: exportFormat,
        scale: exportScale,
        filename: baseName,
      });
      pushToast(`已导出高清 ${exportFormat.toUpperCase()}（${exportScale}×）`, 'success');
    } catch (err) {
      console.error(err);
      pushToast('导出失败：请检查是否存在受限外链图片', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleExportSplit = async (which: 'albums' | 'lives') => {
    const targetRef = which === 'albums' ? albumExportRef.current : liveExportRef.current;
    if (!targetRef || exporting) return;
    setExporting(true);
    setExportMenuOpen(false);
    try {
      await exportPosterNode(targetRef, {
        format: exportFormat,
        scale: exportScale,
        filename: `ECHOES-${doc.meta.year}-${which}`,
      });
      pushToast(
        `已导出${which === 'albums' ? '专辑榜' : '现场榜'}图片（${exportScale}×）`,
        'success'
      );
    } catch (err) {
      console.error(err);
      pushToast('分栏导出失败', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleExportBackup = async () => {
    setDataMenuOpen(false);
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

  const handleFitZoom = () => {
    const scrollEl = stageScrollRef.current;
    if (!scrollEl) return;
    const availW = scrollEl.clientWidth - 64;
    const targetW = posterNaturalSize.width || 780;
    setZoom(Math.min(1.05, Math.max(0.45, availW / targetW)));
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
    <div className="studio-shell">
      {/* Top Bar */}
      <header className="studio-topbar">
        <div className="topbar-brand">
          <h1 className="brand-wordmark">ECHOES</h1>
          <span className="brand-sub">年度音乐与现场特刊工坊</span>
        </div>

        <nav className="mode-switch" aria-label="榜单视图切换">
          {VIEW_MODES.map((m) => (
            <button
              key={m.id}
              id={`mode-btn-${m.id}`}
              type="button"
              className={`mode-btn${doc.viewMode === m.id ? ' is-active' : ''}`}
              onClick={() => setViewMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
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
              onClick={() => {
                setDataMenuOpen((v) => !v);
                setExportMenuOpen(false);
              }}
              title="数据备份与示例管理"
              aria-label="数据备份"
            >
              <Database size={14} />
            </button>
            {dataMenuOpen && (
              <div className="dropdown-panel">
                <div className="dropdown-section-label">纯本地存档管理</div>
                <button type="button" className="dropdown-item" onClick={() => void handleExportBackup()}>
                  <Save size={13} /> 导出 JSON 备份（含图片）
                </button>
                <button
                  type="button"
                  className="dropdown-item"
                  onClick={() => {
                    setDataMenuOpen(false);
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
                    setDataMenuOpen(false);
                    restoreDemo();
                  }}
                >
                  <RotateCcw size={13} /> 恢复内置示范特刊
                </button>
                <button
                  type="button"
                  className="dropdown-item is-danger"
                  onClick={() => {
                    setDataMenuOpen(false);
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
              disabled={exporting}
              onClick={() => void handleExportFull()}
              style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0, paddingRight: 11 }}
            >
              <Download size={13} />
              {exporting ? '导出中…' : `导出 ${exportFormat.toUpperCase()}`}
            </button>
            <button
              id="btn-export-options"
              type="button"
              className="btn-primary"
              disabled={exporting}
              aria-label="导出设置"
              onClick={() => {
                setExportMenuOpen((v) => !v);
                setDataMenuOpen(false);
              }}
              style={{
                borderTopLeftRadius: 0,
                borderBottomLeftRadius: 0,
                padding: '0 7px',
                borderLeft: '1px solid rgba(255,255,255,0.22)',
              }}
            >
              <ChevronDown size={13} />
            </button>

            {exportMenuOpen && (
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
                <button type="button" className="dropdown-item" onClick={() => void handleExportFull()}>
                  <Download size={13} /> 导出当前整页海报
                </button>
                {doc.viewMode === 'combined' && (
                  <>
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => void handleExportSplit('albums')}
                    >
                      <Layers size={13} /> 仅导出「年度专辑」区域
                    </button>
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => void handleExportSplit('lives')}
                    >
                      <Layers size={13} /> 仅导出「年度现场」区域
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main 3-Column Workbench */}
      <div className="studio-body" data-mobile-pane={mobilePane}>
        {/* Left Sidebar: Content & Assets */}
        <aside className="studio-sidebar studio-sidebar-left">
          <div className="sidebar-tabs" role="tablist">
            <button
              id="tab-albums"
              type="button"
              role="tab"
              aria-selected={leftTab === 'albums'}
              className={`sidebar-tab${leftTab === 'albums' ? ' is-active' : ''}`}
              onClick={() => setLeftTab('albums')}
            >
              专辑榜 <span className="tab-count">{doc.albums.length}</span>
            </button>
            <button
              id="tab-lives"
              type="button"
              role="tab"
              aria-selected={leftTab === 'lives'}
              className={`sidebar-tab${leftTab === 'lives' ? ' is-active' : ''}`}
              onClick={() => setLeftTab('lives')}
            >
              现场排行 <span className="tab-count">{doc.liveShows.length}</span>
            </button>
            <button
              id="tab-meta"
              type="button"
              role="tab"
              aria-selected={leftTab === 'meta'}
              className={`sidebar-tab${leftTab === 'meta' ? ' is-active' : ''}`}
              onClick={() => setLeftTab('meta')}
            >
              刊头信息
            </button>
          </div>

          <div className="sidebar-scroll">
            {leftTab === 'albums' ? (
              <AlbumEditorPanel
                albums={doc.albums}
                selectedAlbumId={selectedAlbumId}
                onSelect={selectAlbum}
                onAddManual={() => {
                  addAlbum({
                    title: '新专辑 / 单曲',
                    artist: '艺人名',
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
            ) : leftTab === 'lives' ? (
              <LiveEditorPanel
                liveShows={doc.liveShows}
                selectedLiveId={selectedLiveId}
                onSelect={selectLive}
                onAddShow={() => {
                  addLiveShow({
                    title: '新现场演出',
                    artists: [],
                    date: `${doc.meta.year}.`,
                    city: '',
                    venue: '',
                    seatOrSpot: '',
                    highlightTrack: '',
                    moodTags: [],
                    rating: 4.5,
                    review: '',
                    photos: [],
                    collagePreset: 'auto',
                  });
                }}
                onUpdateShow={updateLiveShow}
                onRemoveShow={removeLiveShow}
                onReorderShows={reorderLiveShows}
                onSetCollagePreset={setLiveCollagePreset}
                onUploadFilesToShow={(showId, files) => void handleUploadFilesToShow(showId, files)}
                onRemovePhoto={removeLivePhoto}
                onReorderPhoto={reorderLivePhoto}
                onOpenFocal={openPhotoFocal}
              />
            ) : (
              <MetaEditorPanel meta={doc.meta} onChange={updateMeta} />
            )}
          </div>
        </aside>

        {/* Center Stage: Live Poster Preview */}
        <main className="studio-stage">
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
                <PosterCanvas
                  doc={doc}
                  extractedAccent={extractedAccent}
                  posterRef={posterRef}
                  albumExportRef={albumExportRef}
                  liveExportRef={liveExportRef}
                  onSelectAlbum={(id) => {
                    selectAlbum(id);
                    setLeftTab('albums');
                  }}
                  onSelectLive={(id) => {
                    selectLive(id);
                    setLeftTab('lives');
                  }}
                  onPhotoClick={openPhotoFocal}
                  onDropFilesOnShow={(showId, files) => void handleUploadFilesToShow(showId, files)}
                />
              </div>
            </div>
          </div>

          <div className="stage-zoom-bar" aria-label="画布缩放控制">
            <button
              type="button"
              className="zoom-btn"
              onClick={() => setZoom(zoom - 0.1)}
              aria-label="缩小"
            >
              <Minus size={13} />
            </button>
            <span className="zoom-readout">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="zoom-btn"
              onClick={() => setZoom(zoom + 0.1)}
              aria-label="放大"
            >
              <Plus size={13} />
            </button>
            <span className="zoom-sep" />
            <button type="button" className="mini-pill" style={{ border: 0 }} onClick={handleFitZoom}>
              适配
            </button>
            <button type="button" className="mini-pill" style={{ border: 0 }} onClick={() => setZoom(1)}>
              1:1
            </button>
          </div>
        </main>

        {/* Right Sidebar: Visual Themes & Component Variants */}
        <aside className="studio-sidebar studio-sidebar-right">
          <div className="sidebar-tabs">
            <span className="sidebar-tab is-active" style={{ cursor: 'default' }}>
              <Palette size={13} /> 视觉皮肤与组件切换
            </span>
          </div>
          <StyleInspector
            settings={doc.settings}
            extractedAccent={extractedAccent}
            onUpdate={updateSettings}
            onToggleAlbumField={updateAlbumFieldToggle}
            onToggleLiveField={updateLiveFieldToggle}
          />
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
          <Palette size={14} /> 风格组件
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
