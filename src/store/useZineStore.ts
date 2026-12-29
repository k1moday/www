import { create } from 'zustand';
import type {
  AlbumItem,
  CollagePreset,
  LivePhoto,
  LiveShowItem,
  PosterSettings,
  ProfileMeta,
  ToastMessage,
  ViewMode,
  ZineDocument,
} from '../types/zine';
import { DEMO_ZINE_DOCUMENT, createBlankZineDocument } from '../data/demoData';
import { migrateSampleSrc } from '../data/sampleAssets';
import { extractEditorialAccent } from '../utils/colorExtract';
import { deleteImageKey, exportImageAsDataUrl, saveDataUrlToIdb, warmImageCache } from '../utils/imageStore';

const STORAGE_KEY = 'echoes_zine_v1';
const MAX_HISTORY = 30;
export const MAX_LIVE_PHOTOS = 5;

function cloneDoc(doc: ZineDocument): ZineDocument {
  return JSON.parse(JSON.stringify(doc)) as ZineDocument;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function arrayMove<T>(arr: T[], from: number, to: number): T[] {
  const next = arr.slice();
  const [item] = next.splice(from, 1);
  if (item === undefined) return next;
  next.splice(to, 0, item);
  return next;
}

function computeStats(doc: ZineDocument): string {
  const photoCount = doc.liveShows.reduce((acc, s) => acc + s.photos.length, 0);
  return `${doc.albums.length} ALBUMS · ${doc.liveShows.length} SHOWS · ${photoCount} FRAMES`;
}

function migrateTheme(theme: string | undefined): ZineDocument['settings']['theme'] {
  if (theme === 'darkroom') return 'club-noir';
  if (theme === 'vinyl') return 'cd-obi';
  if (
    theme === 'acid-print' ||
    theme === 'club-noir' ||
    theme === 'cd-obi' ||
    theme === 'editorial' ||
    theme === 'ticket' ||
    theme === 'system-objects'
  ) {
    return theme;
  }
  return DEMO_ZINE_DOCUMENT.settings.theme;
}

function migrateDocMedia(
  albums: AlbumItem[],
  liveShows: LiveShowItem[]
): { albums: AlbumItem[]; liveShows: LiveShowItem[] } {
  return {
    albums: albums.map((album) => ({
      ...album,
      coverSrc: migrateSampleSrc(album.coverSrc),
    })),
    liveShows: liveShows.map((show) => ({
      ...show,
      photos: show.photos.map((photo) => ({
        ...photo,
        src: migrateSampleSrc(photo.src),
      })),
    })),
  };
}

function loadInitialDocument(): ZineDocument {
  if (typeof window === 'undefined') return cloneDoc(DEMO_ZINE_DOCUMENT);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDoc(DEMO_ZINE_DOCUMENT);
    const parsed = JSON.parse(raw) as Partial<ZineDocument>;
    if (!parsed || !parsed.settings || !parsed.meta) return cloneDoc(DEMO_ZINE_DOCUMENT);
    const media = migrateDocMedia(
      Array.isArray(parsed.albums) ? parsed.albums : DEMO_ZINE_DOCUMENT.albums,
      Array.isArray(parsed.liveShows) ? parsed.liveShows : DEMO_ZINE_DOCUMENT.liveShows
    );
    return {
      viewMode: parsed.viewMode || 'combined',
      meta: { ...DEMO_ZINE_DOCUMENT.meta, ...parsed.meta },
      albums: media.albums,
      liveShows: media.liveShows,
      settings: {
        ...DEMO_ZINE_DOCUMENT.settings,
        ...parsed.settings,
        theme: migrateTheme(parsed.settings.theme),
        albumFields: {
          ...DEMO_ZINE_DOCUMENT.settings.albumFields,
          ...(parsed.settings.albumFields || {}),
        },
        liveFields: {
          ...DEMO_ZINE_DOCUMENT.settings.liveFields,
          ...(parsed.settings.liveFields || {}),
        },
      },
    };
  } catch {
    return cloneDoc(DEMO_ZINE_DOCUMENT);
  }
}

let persistTimer: number | null = null;
function schedulePersist(doc: ZineDocument): void {
  if (typeof window === 'undefined') return;
  if (persistTimer) window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    } catch {
      // ignore quota errors; IndexedDB holds large images separately
    }
  }, 240);
}

interface ZineStoreState {
  doc: ZineDocument;
  past: ZineDocument[];
  future: ZineDocument[];
  selectedAlbumId: string | null;
  selectedLiveId: string | null;
  extractedAccent: string;
  toasts: ToastMessage[];
  zoom: number;

  // Navigation / selection
  setZoom: (zoom: number) => void;
  setViewMode: (mode: ViewMode) => void;
  selectAlbum: (id: string | null) => void;
  selectLive: (id: string | null) => void;

  // Toast feedback
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // History
  undo: () => void;
  redo: () => void;

  // Meta & Settings
  updateMeta: (patch: Partial<ProfileMeta>) => void;
  updateSettings: (patch: Partial<PosterSettings>) => void;
  updateAlbumFieldToggle: (key: keyof PosterSettings['albumFields'], value: boolean) => void;
  updateLiveFieldToggle: (key: keyof PosterSettings['liveFields'], value: boolean) => void;
  refreshAccentColor: () => Promise<void>;

  // Albums
  addAlbum: (album: Omit<AlbumItem, 'id'>) => string;
  updateAlbum: (id: string, patch: Partial<AlbumItem>) => void;
  removeAlbum: (id: string) => void;
  reorderAlbums: (activeId: string, overId: string) => void;

  // Live Shows
  addLiveShow: (show: Omit<LiveShowItem, 'id'>) => string;
  updateLiveShow: (id: string, patch: Partial<LiveShowItem>) => void;
  removeLiveShow: (id: string) => void;
  reorderLiveShows: (activeId: string, overId: string) => void;
  setLiveCollagePreset: (showId: string, preset: CollagePreset) => void;

  // Live Show Photos (1–5)
  addLivePhotos: (showId: string, srcs: string[], captions?: string[]) => number;
  removeLivePhoto: (showId: string, photoId: string) => void;
  reorderLivePhoto: (showId: string, fromIdx: number, toIdx: number) => void;
  promoteLivePhotoToFirst: (showId: string, photoId: string) => void;
  updateLivePhoto: (showId: string, photoId: string, patch: Partial<LivePhoto>) => void;

  // Import / Export / Reset
  hydrateImages: () => Promise<void>;
  exportBackupJson: () => Promise<string>;
  importBackupJson: (jsonText: string) => Promise<void>;
  restoreDemo: () => void;
  clearToBlank: () => void;
}

const initialDoc = loadInitialDocument();

export const useZineStore = create<ZineStoreState>((set, get) => {
  const commit = (
    updater: (draft: ZineDocument) => ZineDocument,
    recordHistory = true
  ) => {
    const { doc, past } = get();
    const nextDoc = updater(cloneDoc(doc));
    const nextPast = recordHistory ? [...past.slice(-(MAX_HISTORY - 1)), cloneDoc(doc)] : past;
    schedulePersist(nextDoc);
    set({
      doc: nextDoc,
      past: nextPast,
      future: recordHistory ? [] : get().future,
    });
  };

  return {
    doc: initialDoc,
    past: [],
    future: [],
    selectedAlbumId: initialDoc.albums[0]?.id ?? null,
    selectedLiveId: initialDoc.liveShows[0]?.id ?? null,
    extractedAccent: '#B84A33',
    toasts: [],
    zoom: 0.9,

    setZoom: (zoom) => set({ zoom: Math.max(0.45, Math.min(1.4, Number(zoom.toFixed(2)))) }),

    setViewMode: (viewMode) => {
      commit((draft) => ({ ...draft, viewMode }));
      void get().refreshAccentColor();
    },

    selectAlbum: (id) => set({ selectedAlbumId: id }),
    selectLive: (id) => set({ selectedLiveId: id }),

    pushToast: (text, tone = 'info') => {
      const id = makeId('toast');
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
      window.setTimeout(() => {
        get().dismissToast(id);
      }, 3200);
    },

    dismissToast: (id) => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    },

    undo: () => {
      const { past, doc, future } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1];
      schedulePersist(previous);
      set({
        doc: previous,
        past: past.slice(0, -1),
        future: [cloneDoc(doc), ...future].slice(0, MAX_HISTORY),
      });
      get().pushToast('已撤销上一步修改', 'info');
      void get().refreshAccentColor();
    },

    redo: () => {
      const { past, doc, future } = get();
      if (future.length === 0) return;
      const next = future[0];
      schedulePersist(next);
      set({
        doc: next,
        past: [...past, cloneDoc(doc)].slice(-MAX_HISTORY),
        future: future.slice(1),
      });
      get().pushToast('已重做修改', 'info');
      void get().refreshAccentColor();
    },

    updateMeta: (patch) => {
      commit((draft) => ({
        ...draft,
        meta: { ...draft.meta, ...patch },
      }));
    },

    updateSettings: (patch) => {
      commit((draft) => ({
        ...draft,
        settings: { ...draft.settings, ...patch },
      }));
      if (patch.accentMode === 'auto') {
        void get().refreshAccentColor();
      }
    },

    updateAlbumFieldToggle: (key, value) => {
      commit((draft) => ({
        ...draft,
        settings: {
          ...draft.settings,
          albumFields: { ...draft.settings.albumFields, [key]: value },
        },
      }));
    },

    updateLiveFieldToggle: (key, value) => {
      commit((draft) => ({
        ...draft,
        settings: {
          ...draft.settings,
          liveFields: { ...draft.settings.liveFields, [key]: value },
        },
      }));
    },

    refreshAccentColor: async () => {
      const { doc } = get();
      const candidateSrc =
        doc.viewMode === 'lives'
          ? doc.liveShows[0]?.photos[0]?.src || doc.albums[0]?.coverSrc || ''
          : doc.albums[0]?.coverSrc || doc.liveShows[0]?.photos[0]?.src || '';
      if (!candidateSrc) {
        set({ extractedAccent: '#B84A33' });
        return;
      }
      const hex = await extractEditorialAccent(candidateSrc, '#B84A33');
      set({ extractedAccent: hex });
    },

    addAlbum: (album) => {
      const id = makeId('alb');
      commit((draft) => {
        draft.albums.push({ ...album, id });
        draft.meta.statsText = computeStats(draft);
        return draft;
      });
      set({ selectedAlbumId: id });
      void get().refreshAccentColor();
      return id;
    },

    updateAlbum: (id, patch) => {
      commit((draft) => {
        const idx = draft.albums.findIndex((a) => a.id === id);
        if (idx !== -1) {
          draft.albums[idx] = { ...draft.albums[idx], ...patch };
        }
        return draft;
      });
      if (patch.coverSrc !== undefined) {
        void get().refreshAccentColor();
      }
    },

    removeAlbum: (id) => {
      const target = get().doc.albums.find((a) => a.id === id);
      commit((draft) => {
        draft.albums = draft.albums.filter((a) => a.id !== id);
        draft.meta.statsText = computeStats(draft);
        return draft;
      });
      if (target?.coverSrc) {
        void deleteImageKey(target.coverSrc);
      }
      if (get().selectedAlbumId === id) {
        set({ selectedAlbumId: get().doc.albums[0]?.id ?? null });
      }
      void get().refreshAccentColor();
    },

    reorderAlbums: (activeId, overId) => {
      if (activeId === overId) return;
      commit((draft) => {
        const oldIdx = draft.albums.findIndex((a) => a.id === activeId);
        const newIdx = draft.albums.findIndex((a) => a.id === overId);
        if (oldIdx === -1 || newIdx === -1) return draft;
        draft.albums = arrayMove(draft.albums, oldIdx, newIdx);
        return draft;
      });
      void get().refreshAccentColor();
    },

    addLiveShow: (show) => {
      const id = makeId('live');
      commit((draft) => {
        draft.liveShows.push({
          ...show,
          id,
          photos: show.photos.slice(0, MAX_LIVE_PHOTOS),
        });
        draft.meta.statsText = computeStats(draft);
        return draft;
      });
      set({ selectedLiveId: id });
      void get().refreshAccentColor();
      return id;
    },

    updateLiveShow: (id, patch) => {
      commit((draft) => {
        const idx = draft.liveShows.findIndex((s) => s.id === id);
        if (idx !== -1) {
          draft.liveShows[idx] = { ...draft.liveShows[idx], ...patch };
        }
        return draft;
      });
    },

    removeLiveShow: (id) => {
      const target = get().doc.liveShows.find((s) => s.id === id);
      commit((draft) => {
        draft.liveShows = draft.liveShows.filter((s) => s.id !== id);
        draft.meta.statsText = computeStats(draft);
        return draft;
      });
      target?.photos.forEach((p) => void deleteImageKey(p.src));
      if (get().selectedLiveId === id) {
        set({ selectedLiveId: get().doc.liveShows[0]?.id ?? null });
      }
      void get().refreshAccentColor();
    },

    reorderLiveShows: (activeId, overId) => {
      if (activeId === overId) return;
      commit((draft) => {
        const oldIdx = draft.liveShows.findIndex((s) => s.id === activeId);
        const newIdx = draft.liveShows.findIndex((s) => s.id === overId);
        if (oldIdx === -1 || newIdx === -1) return draft;
        draft.liveShows = arrayMove(draft.liveShows, oldIdx, newIdx);
        return draft;
      });
      void get().refreshAccentColor();
    },

    setLiveCollagePreset: (showId, preset) => {
      commit((draft) => {
        const show = draft.liveShows.find((s) => s.id === showId);
        if (show) show.collagePreset = preset;
        return draft;
      });
    },

    addLivePhotos: (showId, srcs, captions = []) => {
      const currentShow = get().doc.liveShows.find((s) => s.id === showId);
      if (!currentShow) return 0;
      const room = MAX_LIVE_PHOTOS - currentShow.photos.length;
      if (room <= 0) {
        get().pushToast('每场现场最多支持 5 张照片，请先删减后再添加', 'error');
        return 0;
      }
      const allowed = srcs.slice(0, room);
      commit((draft) => {
        const show = draft.liveShows.find((s) => s.id === showId);
        if (!show) return draft;
        allowed.forEach((src, idx) => {
          show.photos.push({
            id: makeId('ph'),
            src,
            posX: 50,
            posY: 50,
            scale: 1,
            caption: captions[idx] || '',
          });
        });
        // Reset preset to auto when photo count changes so layout immediately adapts gracefully
        show.collagePreset = 'auto';
        draft.meta.statsText = computeStats(draft);
        return draft;
      });
      if (srcs.length > room) {
        get().pushToast(`已添加前 ${allowed.length} 张（每场上限 5 张）`, 'info');
      }
      void get().refreshAccentColor();
      return allowed.length;
    },

    removeLivePhoto: (showId, photoId) => {
      const show = get().doc.liveShows.find((s) => s.id === showId);
      const target = show?.photos.find((p) => p.id === photoId);
      commit((draft) => {
        const targetShow = draft.liveShows.find((s) => s.id === showId);
        if (!targetShow) return draft;
        targetShow.photos = targetShow.photos.filter((p) => p.id !== photoId);
        targetShow.collagePreset = 'auto';
        draft.meta.statsText = computeStats(draft);
        return draft;
      });
      if (target?.src) {
        void deleteImageKey(target.src);
      }
      void get().refreshAccentColor();
    },

    reorderLivePhoto: (showId, fromIdx, toIdx) => {
      if (fromIdx === toIdx) return;
      commit((draft) => {
        const show = draft.liveShows.find((s) => s.id === showId);
        if (!show) return draft;
        if (fromIdx < 0 || toIdx < 0 || fromIdx >= show.photos.length || toIdx >= show.photos.length) {
          return draft;
        }
        show.photos = arrayMove(show.photos, fromIdx, toIdx);
        return draft;
      });
      void get().refreshAccentColor();
    },

    promoteLivePhotoToFirst: (showId, photoId) => {
      commit((draft) => {
        const show = draft.liveShows.find((s) => s.id === showId);
        if (!show) return draft;
        const idx = show.photos.findIndex((p) => p.id === photoId);
        if (idx <= 0) return draft;
        show.photos = arrayMove(show.photos, idx, 0);
        return draft;
      });
      void get().refreshAccentColor();
    },

    updateLivePhoto: (showId, photoId, patch) => {
      commit((draft) => {
        const show = draft.liveShows.find((s) => s.id === showId);
        if (!show) return draft;
        const photo = show.photos.find((p) => p.id === photoId);
        if (photo) {
          Object.assign(photo, patch);
        }
        return draft;
      });
    },

    hydrateImages: async () => {
      const { doc } = get();
      const srcs: string[] = [];
      doc.albums.forEach((a) => srcs.push(a.coverSrc));
      doc.liveShows.forEach((s) => s.photos.forEach((p) => srcs.push(p.src)));
      await warmImageCache(srcs);
      await get().refreshAccentColor();
    },

    exportBackupJson: async () => {
      const snapshot = cloneDoc(get().doc);
      for (const album of snapshot.albums) {
        album.coverSrc = await exportImageAsDataUrl(album.coverSrc);
      }
      for (const show of snapshot.liveShows) {
        for (const photo of show.photos) {
          photo.src = await exportImageAsDataUrl(photo.src);
        }
      }
      return JSON.stringify(snapshot, null, 2);
    },

    importBackupJson: async (jsonText) => {
      const parsed = JSON.parse(jsonText) as ZineDocument;
      if (!parsed || !Array.isArray(parsed.albums) || !Array.isArray(parsed.liveShows)) {
        throw new Error('无效的备份文件格式');
      }

      for (const album of parsed.albums) {
        if (album.coverSrc && album.coverSrc.startsWith('data:')) {
          album.coverSrc = await saveDataUrlToIdb(album.coverSrc);
        }
      }
      for (const show of parsed.liveShows) {
        show.photos = show.photos.slice(0, MAX_LIVE_PHOTOS);
        for (const photo of show.photos) {
          if (photo.src && photo.src.startsWith('data:')) {
            photo.src = await saveDataUrlToIdb(photo.src);
          }
        }
      }

      const media = migrateDocMedia(parsed.albums, parsed.liveShows);
      const merged: ZineDocument = {
        viewMode: parsed.viewMode || 'combined',
        meta: { ...DEMO_ZINE_DOCUMENT.meta, ...(parsed.meta || {}) },
        albums: media.albums,
        liveShows: media.liveShows,
        settings: {
          ...DEMO_ZINE_DOCUMENT.settings,
          ...(parsed.settings || {}),
          theme: migrateTheme(parsed.settings?.theme),
          albumFields: {
            ...DEMO_ZINE_DOCUMENT.settings.albumFields,
            ...(parsed.settings?.albumFields || {}),
          },
          liveFields: {
            ...DEMO_ZINE_DOCUMENT.settings.liveFields,
            ...(parsed.settings?.liveFields || {}),
          },
        },
      };

      commit(() => merged);
      set({
        selectedAlbumId: merged.albums[0]?.id ?? null,
        selectedLiveId: merged.liveShows[0]?.id ?? null,
      });
      await get().refreshAccentColor();
      get().pushToast('已成功导入备份档案', 'success');
    },

    restoreDemo: () => {
      const demo = cloneDoc(DEMO_ZINE_DOCUMENT);
      commit(() => demo);
      set({
        selectedAlbumId: demo.albums[0]?.id ?? null,
        selectedLiveId: demo.liveShows[0]?.id ?? null,
      });
      void get().refreshAccentColor();
      get().pushToast('已恢复内置示范特刊', 'success');
    },

    clearToBlank: () => {
      const blank = createBlankZineDocument();
      commit(() => blank);
      set({ selectedAlbumId: null, selectedLiveId: null });
      void get().refreshAccentColor();
      get().pushToast('已清空内容，可以开始创建你的榜单', 'info');
    },
  };
});
