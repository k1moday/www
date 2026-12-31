import type { PosterSettings, ProfileMeta } from '../types/zine';

export const signalTitle = '音の記憶';

export const editions = [
  {
    theme: 'signal', name: '信号切片', label: 'GLITCH',
    customAccent: '#4558D9', albumLayout: 'compact-index', liveLayout: 'photobook',
    footerVariant: 'minimal-sign',
  },
  {
    theme: 'waterline', name: '水面三联', label: 'WATERLINE',
    customAccent: '#2444CE', albumLayout: 'compact-index', liveLayout: 'cinema-strips',
    footerVariant: 'minimal-sign',
  },
  {
    theme: 'jewel-case', name: '透明音轨', label: 'JEWEL CASE',
    customAccent: '#1742B9', albumLayout: 'record-wall', liveLayout: 'photobook',
    footerVariant: 'barcode-archive',
  },
  {
    theme: 'blue-hour', name: '蓝色视线', label: 'BLUE HOUR',
    customAccent: '#FFDF48', albumLayout: 'hero-grid', liveLayout: 'contact-sheet',
    footerVariant: 'minimal-sign',
  },
  {
    theme: 'playbook', name: '拾音绘本', label: 'PLAYBOOK',
    customAccent: '#6658AE', albumLayout: 'record-wall', liveLayout: 'photobook',
    footerVariant: 'minimal-sign',
  },
] as const;

export type Edition = typeof editions[number];

export function isEdition(theme?: string): theme is Edition['theme'] {
  return editions.some((item) => item.theme === theme);
}

// Defaults live here so the cover, editor and reset action always agree.
export function letteringDefaults(theme: PosterSettings['theme']) {
  const signal = theme === 'signal';
  return {
    titleFace: signal ? 'matataki' : theme === 'playbook' ? 'cutout' : 'original',
    titleEffect: 'plain',
    sliceDepth: signal ? 86 : 48,
    dissolvePattern: 'notch', dissolveSeed: 0,
    titleScale: 100, titleSpacing: undefined, titleAngle: 0,
  } satisfies Partial<PosterSettings>;
}

export function defaultTitleSpacing(face: PosterSettings['titleFace']) {
  return face === 'matataki' ? 15 : 0;
}

// Both pages can carry an older built-in title, even after their lettering
// has been reset to the new Mincho style. Preserve explicitly edited text.
export function migrateSignalTitle({ meta, settings }: { meta: ProfileMeta; settings: PosterSettings }) {
  if (settings.theme !== 'signal' || meta.titleEdited) return;
  // Earlier live exports used the section label as the entire cover title.
  const liveDefault = meta.title === '年度现场' && meta.liveSectionTitle === meta.title && settings.livePage;
  if (!liveDefault && meta.title !== '年度听觉档案' && meta.title !== '年度听觉与现场档案') return;
  if ((settings.titleFace ?? letteringDefaults('signal').titleFace) !== 'matataki') return;

  meta.title = signalTitle;
  if (!settings.titleFace && !settings.titleEffect && settings.titleSpacing === 0 &&
      settings.titleScale === 100 && !settings.titleAngle) {
    settings.titleSpacing = undefined;
  }
}

export function defaultPictureSide(theme: PosterSettings['theme']) {
  return theme === 'signal' ? 'center' : 'left';
}

// An inline title needs the original grid's separate text column.
export function signalIndexMode(settings: PosterSettings) {
  if (settings.theme !== 'signal' || settings.albumLayout !== 'compact-index' ||
      settings.compactInlineTitle || settings.signalIndex === 'grid') return undefined;
  return settings.signalIndex ?? 'paired';
}

export function coverPicture(settings: PosterSettings, live: boolean) {
  if (settings.pictureSide) return settings.pictureSide;
  if (live && settings.theme === 'signal') return 'disc';
  const mode = signalIndexMode(settings);
  return mode === 'paired' || mode === 'adjacent' ? 'left' : defaultPictureSide(settings.theme);
}

// Keep the user's content, ranking, field visibility and canvas size intact.
export function editionSettings(edition: Edition) {
  const { theme, customAccent, albumLayout, liveLayout, footerVariant } = edition;
  return {
    theme, customAccent, albumLayout, liveLayout, footerVariant,
    // A fresh title treatment for each edition. Undo restores the previous composition.
    titleFace: undefined, titleEffect: undefined, titleSpacing: undefined, titleScale: 100, titleAngle: 0,
    pictureSide: undefined, pictureSize: 100, paperBits: true, sliceDepth: undefined,
    dissolvePattern: undefined, dissolveSeed: undefined,
    accentMode: 'custom', headerVariant: 'masthead', recordWallCols: 4,
    showTracklistSide: false, compactInlineTitle: false, compactListCols: 'auto',
    photoFrame: theme === 'playbook' ? 'tape' : 'clean', photoFilter: 'none', grainIntensity: 0,
    showAmbientGlow: false, showGraphicMarks: false,
  } satisfies Partial<PosterSettings>;
}
