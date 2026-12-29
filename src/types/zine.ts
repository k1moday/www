export type ViewMode = 'combined' | 'albums' | 'lives';

export type PosterTheme =
  | 'acid-print'
  | 'club-noir'
  | 'cd-obi'
  | 'editorial'
  | 'ticket'
  | 'system-objects';

export type HeaderVariant =
  | 'masthead'
  | 'minimal'
  | 'ticket-banner'
  | 'bold-index'
  | 'objects-clinical'
  | 'objects-cmyk'
  | 'objects-evidence'
  | 'none';

export type AlbumLayout =
  | 'compact-index'
  | 'object-catalog'
  | 'hero-grid'
  | 'editorial-list'
  | 'record-wall'
  | 'vinyl-shelf';

export type LiveLayout =
  | 'photobook'
  | 'cinema-strips'
  | 'ticket-wall'
  | 'bento-collage'
  | 'contact-sheet';

export type PhotoFrameVariant = 'clean' | 'polaroid' | 'film' | 'tape';

export type PhotoFilterVariant =
  | 'none'
  | 'film-warm'
  | 'mono-stage'
  | 'cool-night'
  | 'vignette-stage';

export type FooterVariant =
  | 'minimal-sign'
  | 'barcode-archive'
  | 'wax-stamp'
  | 'object-colophon'
  | 'hidden';

export type CanvasRatio = 'auto' | 'xhs' | 'story' | 'wide';

export type LiveRankMode = 'ranked' | 'chronological';

export type CollagePreset =
  | 'auto'
  | 'split-even'
  | 'hero-inset'
  | 'stack'
  | 'hero-left'
  | 'hero-top'
  | 'triptych'
  | 'grid-2x2'
  | 'hero-strip'
  | 'editorial-1-3'
  | 'hero-quad'
  | 'mosaic-2-3'
  | 'filmstrip-1-4'
  | 'scrapbook-5';

export interface AlbumItem {
  id: string;
  title: string;
  artist: string;
  year: string;
  genre: string;
  coverSrc: string;
  favoriteTrack: string;
  rating: number; // 0 to 5, step 0.5
  tags: string[];
  review: string;
  source?: 'itunes' | 'musicbrainz' | 'local';
}

export interface LivePhoto {
  id: string;
  src: string;
  posX: number; // 0 to 100
  posY: number; // 0 to 100
  scale: number; // 1 to 2.4
  caption: string;
}

export interface LiveShowItem {
  id: string;
  title: string;
  artists: string[];
  date: string;
  city: string;
  venue: string;
  seatOrSpot: string;
  highlightTrack: string;
  moodTags: string[];
  rating: number; // 0 to 5, step 0.5
  review: string;
  photos: LivePhoto[]; // 1 to 5 photos
  collagePreset: CollagePreset;
}

export interface ProfileMeta {
  year: string;
  issueNumber: string;
  title: string;
  subtitle: string;
  author: string;
  signatureLine: string;
  albumSectionTitle: string;
  liveSectionTitle: string;
  statsText: string;
}

export interface AlbumFieldToggles {
  artist: boolean;
  year: boolean;
  genre: boolean;
  rating: boolean;
  favoriteTrack: boolean;
  tags: boolean;
  review: boolean;
}

export interface LiveFieldToggles {
  artists: boolean;
  date: boolean;
  cityVenue: boolean;
  seatOrSpot: boolean;
  highlightTrack: boolean;
  moodTags: boolean;
  rating: boolean;
  review: boolean;
  photoCaptions: boolean;
}

export interface PosterSettings {
  theme: PosterTheme;
  headerVariant: HeaderVariant;
  albumLayout: AlbumLayout;
  recordWallCols: 3 | 4 | 5;
  albumStartRank: number;
  compactListCols: 'auto' | 1 | 2;
  compactInlineTitle: boolean;
  compactShowExtras: boolean;
  showTracklistSide: boolean;
  liveLayout: LiveLayout;
  liveRankMode: LiveRankMode;
  photoFrame: PhotoFrameVariant;
  photoFilter: PhotoFilterVariant;
  footerVariant: FooterVariant;
  canvasRatio: CanvasRatio;
  accentMode: 'auto' | 'custom';
  customAccent: string;
  grainIntensity: number; // 0 to 100
  showAmbientGlow: boolean;
  showGraphicMarks: boolean;
  albumFields: AlbumFieldToggles;
  liveFields: LiveFieldToggles;
}

export interface ZineDocument {
  viewMode: ViewMode;
  meta: ProfileMeta;
  albums: AlbumItem[];
  liveShows: LiveShowItem[];
  settings: PosterSettings;
}

export interface MusicSearchResult {
  id: string;
  title: string;
  artist: string;
  year: string;
  genre: string;
  previewCoverUrl: string;
  hdCoverUrl: string;
  source: 'itunes' | 'musicbrainz';
  entityType?: 'album' | 'song';
  subtitle?: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'error';
}
