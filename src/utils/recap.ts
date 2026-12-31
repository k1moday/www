import type { LiveShowItem, PosterSettings } from '../types/zine';

export function festivalName(title: string) {
  if (!/音乐节|音樂節|音楽祭|フェス|festival|\bfest\b|\bfes\b/i.test(title)) return '';
  return title.trim().replace(/^festival\s*[·:：-]\s*/i, '')
    .replace(/\s*[-·|/\s]\s*(?:day\s*\d+|第[一二三四五六七八九十\d]+天)$/i, '').trim();
}

// Only an unambiguous calendar day can be joined to its neighbour.
function calendarDay(date: string, year: string) {
  const match = /^(?:(\d{4})[./-])?(\d{1,2})[./-](\d{1,2})$/.exec(date.trim());
  if (!match) return;
  const y = Number(match[1] || year), m = Number(match[2]) - 1, d = Number(match[3]);
  const stamp = new Date(Date.UTC(y, m, d));
  if (stamp.getUTCFullYear() === y && stamp.getUTCMonth() === m && stamp.getUTCDate() === d) {
    return stamp.getTime() / 86400000;
  }
}

function normalize(text: string) {
  return text.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
}

// Festival dates may be far apart in the poster ranking. Collect consecutive
// dates first, then anchor each run at its first appearance in the chosen order.
function festivalGroups(shows: LiveShowItem[], year: string) {
  const events = new Map<string, { day: number; show: LiveShowItem }[]>();
  for (const show of shows) {
    const name = festivalName(show.title || '');
    if (!name) continue;
    const day = calendarDay(show.date, year);
    if (day == null) continue;
    const key = JSON.stringify([normalize(name), normalize(show.city || ''), normalize(show.venue || '')]);
    const dates = events.get(key) ?? [];
    dates.push({ day, show });
    events.set(key, dates);
  }
  const runs = new Map<LiveShowItem, LiveShowItem[]>();
  for (const dates of events.values()) {
    dates.sort((a, b) => a.day - b.day);
    let group: LiveShowItem[] = [];
    dates.forEach(({ day, show }, i) => {
      if (dates[i - 1]?.day !== day - 1) group = [];
      group.push(show);
      runs.set(show, group);
    });
  }
  return [...new Set(shows.map(show => runs.get(show) ?? [show]))];
}

export function recapLayout(shows: LiveShowItem[], settings: PosterSettings, year: string) {
  const groups = settings.lineupGroupFestivals === false
    ? shows.map(show => [show]) : festivalGroups(shows, year);
  const columns = Math.max(2, Math.min(settings.lineupColumns ?? 2, shows.length, 5));
  const flow = settings.lineupFlow ?? (columns > 2 ? 'rows' : 'columns');
  const mode = groups.length > 3 || columns > 2 ? flow : groups.length === 3 ? 'trio' : 'stack';
  const entries: { days: LiveShowItem[]; column: number; span: number }[] = [];
  let column = 0;
  for (let i = 0; i < groups.length; i++) {
    const remaining = columns - column;
    // In poster order, fill a lone slot with the next single before a wide
    // festival. Date and manual order stay strict, with stacked days if needed.
    if (mode === 'rows' && remaining === 1 && settings.lineupOrder === 'flyers'
      && groups[i].length > 1 && groups[i + 1]?.length === 1) {
      [groups[i], groups[i + 1]] = [groups[i + 1], groups[i]];
    }
    const days = groups[i];
    const span = mode === 'rows' && days.length > 1 && remaining > 1 ? 2 : 1;
    entries.push({ days, column, span });
    column = (column + span) % columns;
  }
  const records = entries.flatMap(({ days }, index) => days.map(show => ({ show, index })));
  return { entries, mode, columns, records };
}

export type RecapLayout = ReturnType<typeof recapLayout>;
