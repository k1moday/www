import type { LiveShowItem, ZineDocument } from '../types/zine';
import { recapLayout } from './recap.ts';

export const gridSizes = [9, 12, 16, 20, 25] as const;
export const twoDigits = (n: number) => String(n).padStart(2, '0');

function dateParts(value: string) {
  const parts = value.match(/\d+/g);
  if (!parts || parts.length < 2) return null;
  const [month, day] = parts.slice(parts[0].length === 4 ? 1 : 0);
  return month && day ? [twoDigits(Number(month)), twoDigits(Number(day))] : null;
}

export function shortDate(value: string) {
  return dateParts(value)?.join('/') ?? value;
}

export function bookLayout(doc: ZineDocument) {
  const { settings, albums, liveShows, viewMode } = doc;
  const live = viewMode === 'lives';
  const layout = live ? settings.livePage ?? 'squares' : settings.albumPage ?? 'classic';
  const illustrated = (layout === 'lineup' || layout === 'squares') && settings.livePaper !== 'original';
  const size = layout === 'squares' ? 3 : layout === 'grid' ? settings.albumPageSize ?? 12 : 0;
  const lineupOrder = settings.lineupOrder === 'flyers' && !doc.flyers?.some(f => f.showIds?.length)
    ? 'manual' : settings.lineupOrder ?? 'date';
  const order = layout === 'lineup' ? lineupOrder
    : layout === 'squares' ? settings.squareOrder ?? 'manual' : 'manual';
  let shows = liveShows;
  if (live && order === 'date') {
    shows = liveShows.slice().sort((a, b) =>
      (dateParts(a.date)?.join('') ?? '9999').localeCompare(dateParts(b.date)?.join('') ?? '9999'));
  } else if (live && order === 'flyers') {
    // Multiple dates can share a festival poster. Keep ties and unlinked shows stable.
    const rank = new Map<string, number>();
    doc.flyers?.forEach((flyer, i) => {
      for (const id of flyer.showIds ?? []) if (!rank.has(id)) rank.set(id, i);
    });
    const position = (show: LiveShowItem) => rank.get(show.id) ?? Number.MAX_SAFE_INTEGER;
    shows = liveShows.slice().sort((a, b) => position(a) - position(b));
  }
  const items = live ? shows : albums;
  const count = size ? Math.max(1, Math.ceil(items.length / size)) : 1;
  const recap = layout === 'lineup' ? recapLayout(shows, { ...settings, lineupOrder }, doc.meta?.year) : undefined;
  return { layout, size, count, items, shows, order, illustrated, recap };
}

// Normalized coordinates on the 3:4 print. Each nested quadrant is also 3:4.
interface Tile { x: number; y: number; w: number; h: number }
const readingOrder = (a: Tile, b: Tile) => a.y - b.y || a.x - b.x;

function rows(n: number): Tile[] {
  const height = Math.round(Math.sqrt(n));
  const cells: Tile[] = [];
  for (let row = 0; row < height; row++) {
    const cols = Math.floor(n / height) + Number(row < n % height);
    for (let col = 0; col < cols; col++) {
      cells.push({ x: col / cols, y: row / height, w: 1 / cols, h: 1 / height });
    }
  }
  return cells;
}

function cascade(n: number): Tile[] {
  if (n === 3) return [
    { x: 0, y: 0, w: .5, h: 1 }, { x: .5, y: 0, w: .5, h: .5 }, { x: .5, y: .5, w: .5, h: .5 },
  ];
  if (n <= 4) return rows(n);
  // Keep a lead poster and two 2×2 side grids. Grow into the bottom-right
  // corner, then spread overflow across the sides before tiles get too small.
  const corner = n <= 13 ? Math.min(4, n - 3)
    : Math.max(Math.ceil((n - 1) / 3), Math.min(n - 9, 31));
  const sides = n - 1 - corner;
  const top = n <= 13 ? Math.max(1, sides - 4) : Math.floor(sides / 2);
  // A 32-show sheet leaves 23 posters in the bottom right. Four square grids
  // preserve 3:4 all the way down and avoid a last row of skinny slivers.
  const quadrants = n === 23 ? [1, 4, 9, 9].map(rows)
    : [rows(1), rows(top), rows(sides - top), cascade(corner)];
  return quadrants.flatMap((tiles, i) => tiles.map(({ x, y, w, h }) => ({
    x: (i % 2 + x) / 2, y: (Math.floor(i / 2) + y) / 2, w: w / 2, h: h / 2,
  })));
}

export function posterTiles(n: number, even = false): Tile[] {
  if (n < 1) return [];
  if (even) return rows(n);
  return cascade(n).sort((a, b) => b.w * b.h - a.w * a.h || readingOrder(a, b));
}

export function emptyShow(year: string): Omit<LiveShowItem, 'id'> {
  return {
    title: '新现场演出', artists: [], date: year + '.', city: '', venue: '', seatOrSpot: '',
    highlightTrack: '', moodTags: [], rating: 4.5, review: '', photos: [], collagePreset: 'auto',
  };
}

export function parseShows(text: string, year: string) {
  return text.trim().split(/\r?\n/).filter(row => row.trim()).map((row, index) => {
    const [date, lineup, venue, city, title] = row.split(/[|｜\t]/).map(part => part.trim());
    const artists = lineup?.split(/[,，、/]/).map(name => name.trim()).filter(Boolean);
    if (!date || !artists?.length) throw new Error('第 ' + (index + 1) + ' 行缺少日期或艺人');
    const fullDate = /^\d{1,2}[-./]\d{1,2}$/.test(date) ? year + '.' + shortDate(date).replace('/', '.') : date;
    return { ...emptyShow(year), title: title || artists.join(' / '), artists, date: fullDate,
      venue: venue || '', city: city || '' };
  });
}
