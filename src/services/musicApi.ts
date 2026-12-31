import type { MusicSearchResult } from '../types/zine';

export type ItunesCountry = 'jp' | 'cn' | 'tw' | 'us' | 'gb';
export type SearchSource = 'itunes' | 'musicbrainz';
export type SearchEntity = 'album' | 'song';

export interface MusicSearchPage {
  items: MusicSearchResult[];
  next: number | null;
}

const ITUNES_MAX_RESULTS = 200;
const MUSICBRAINZ_PAGE_SIZE = 12;

interface ItunesRawItem {
  collectionId?: number;
  trackId?: number;
  collectionName?: string;
  trackName?: string;
  artistName?: string;
  releaseDate?: string;
  primaryGenreName?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
}

interface MusicBrainzReleaseGroup {
  id: string;
  title?: string;
  'primary-type'?: string;
  'first-release-date'?: string;
  'artist-credit'?: Array<{ name?: string; artist?: { name?: string } }>;
  tags?: Array<{ name?: string; count?: number }>;
}

function upgradeItunesArtwork(url: string, size: number): string {
  return url.replace(/\/\d+x\d+bb\./i, `/${size}x${size}bb.`);
}

export async function searchItunes(
  query: string,
  country: ItunesCountry = 'jp',
  entity: SearchEntity = 'album',
  limit = 18,
  signal?: AbortSignal
): Promise<MusicSearchPage> {
  const term = query.trim();
  if (!term) return { items: [], next: null };

  const params = new URLSearchParams({
    term,
    media: 'music',
    entity,
    country,
    limit: String(limit),
  });

  const response = await fetch(`https://itunes.apple.com/search?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`iTunes 搜索失败（HTTP ${response.status}）`);
  }

  const data = (await response.json()) as { results?: ItunesRawItem[] };
  const raw = data.results ?? [];

  const items = raw
    .map((item, idx): MusicSearchResult | null => {
      const title = entity === 'song' ? item.trackName || item.collectionName : item.collectionName;
      const artist = item.artistName?.trim() || '';
      const rawArt = item.artworkUrl100 || item.artworkUrl60;
      if (!title || !rawArt) return null;

      const year = item.releaseDate ? item.releaseDate.slice(0, 4) : '';
      return {
        id: `itunes-${item.trackId || item.collectionId || idx}`,
        title,
        artist,
        year,
        genre: item.primaryGenreName || '',
        previewCoverUrl: upgradeItunesArtwork(rawArt, 400),
        hdCoverUrl: upgradeItunesArtwork(rawArt, 1000),
        source: 'itunes',
        entityType: entity,
        subtitle: entity === 'song' && item.collectionName ? item.collectionName : undefined,
      };
    })
    .filter((x): x is MusicSearchResult => x !== null);

  // iTunes returns the top N matches. Grow that window and merge by ID in the list.
  const next = raw.length >= limit && limit < ITUNES_MAX_RESULTS
    ? Math.min(limit * 2, ITUNES_MAX_RESULTS)
    : null;
  return { items, next };
}

export async function searchMusicBrainz(
  query: string,
  offset = 0,
  signal?: AbortSignal
): Promise<MusicSearchPage> {
  const term = query.trim();
  if (!term) return { items: [], next: null };

  // Intentionally omit custom User-Agent header to avoid triggering CORS preflight failure in browsers.
  const params = new URLSearchParams({
    query: term,
    fmt: 'json',
    limit: String(MUSICBRAINZ_PAGE_SIZE),
    offset: String(offset),
  });

  const response = await fetch(`https://musicbrainz.org/ws/2/release-group/?${params.toString()}`, { signal });
  if (!response.ok) {
    throw new Error(`MusicBrainz 搜索失败（HTTP ${response.status}）`);
  }

  const data = (await response.json()) as { count?: number; 'release-groups'?: MusicBrainzReleaseGroup[] };
  const groups = data['release-groups'] ?? [];

  const items = groups.map((rg): MusicSearchResult => {
    const artist = (rg['artist-credit'] ?? [])
      .map((ac) => ac.name?.trim() || ac.artist?.name?.trim())
      .filter(Boolean)
      .join(' / ');
    const year = rg['first-release-date'] ? rg['first-release-date'].slice(0, 4) : '';
    const genre = rg.tags?.[0]?.name || rg['primary-type'] || '';

    return {
      id: `mb-${rg.id}`,
      title: rg.title || 'Untitled Release',
      artist,
      year,
      genre,
      previewCoverUrl: `https://coverartarchive.org/release-group/${rg.id}/front-250`,
      hdCoverUrl: `https://coverartarchive.org/release-group/${rg.id}/front-500`,
      source: 'musicbrainz',
      entityType: 'album',
      subtitle: rg['primary-type'] || undefined,
    };
  });
  const end = offset + groups.length;
  const hasMore = data.count == null ? groups.length === MUSICBRAINZ_PAGE_SIZE : end < data.count;
  return { items, next: groups.length && hasMore ? end : null };
}
