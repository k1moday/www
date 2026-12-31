import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { searchItunes, searchMusicBrainz } from '../src/services/musicApi.ts';
import { bookLayout, gridSizes, posterTiles } from '../src/utils/pageLayout.ts';
import { readArchiveRoute } from '../src/utils/archiveRoute.ts';
import { linkArtwork, pinArtwork, showArtwork } from '../src/utils/showArtwork.ts';
import { coverPicture, editionSettings, editions, migrateSignalTitle, signalIndexMode } from '../src/data/editions.ts';

test('iTunes can load more even if a result has no artwork', async (t) => {
  const results = Array.from({ length: 19 }, (_, index) => ({
    collectionId: index + 1,
    collectionName: `Album ${index + 1}`,
    artworkUrl100: index ? 'https://example.org/100x100bb.jpg' : undefined,
  }));
  t.mock.method(globalThis, 'fetch', async (url) => {
    const params = new URL(url).searchParams;
    assert.equal(params.get('country'), 'tw');
    return Response.json({ results: results.slice(0, Number(params.get('limit'))) });
  });
  const first = await searchItunes('Album', 'tw');
  assert.equal(first.items.length, 17);
  assert.ok(first.next > 18);
  const second = await searchItunes('Album', 'tw', 'album', first.next);
  assert.equal(second.items.at(-1).id, 'itunes-19');
  assert.equal(second.next, null);
});

test('MusicBrainz advances by offset and stops at the reported count on a full page', async (t) => {
  const groups = Array.from({ length: 24 }, (_, index) => ({ id: String(index + 1) }));
  t.mock.method(globalThis, 'fetch', async (url) => {
    const params = new URL(url).searchParams;
    const start = Number(params.get('offset'));
    return Response.json({
      count: groups.length,
      'release-groups': groups.slice(start, start + Number(params.get('limit'))),
    });
  });
  const first = await searchMusicBrainz('Album');
  assert.equal(first.next, 12);
  const last = await searchMusicBrainz('Album', first.next);
  assert.equal(last.items[0].id, 'mb-13');
  assert.equal(last.next, null);
});

test('the Signal album index puts paired covers next to their credits by default', () => {
  const settings = editionSettings(editions.find(edition => edition.theme === 'signal'));
  assert.equal(signalIndexMode(settings), 'paired');
  for (const signalIndex of ['paired', 'adjacent', 'featured']) {
    const selected = { ...settings, signalIndex };
    assert.equal(signalIndexMode(selected), signalIndex);
    assert.equal(coverPicture(selected, false), signalIndex === 'featured' ? 'center' : 'left');
    assert.equal(coverPicture(selected, true), 'disc');
    assert.equal(coverPicture({ ...selected, pictureSide: 'center' }, false), 'center');
  }
  assert.equal(signalIndexMode({ ...settings, signalIndex: 'grid' }), undefined);
  assert.equal(signalIndexMode({ ...settings, compactInlineTitle: true }), undefined);
  assert.equal(signalIndexMode({ ...settings, albumLayout: 'record-wall' }), undefined);
  assert.equal(signalIndexMode({ ...settings, theme: 'waterline', signalIndex: 'paired' }), undefined);
});

test('Signal upgrades old cover text with either explicit or inherited Mincho', () => {
  for (const title of ['年度听觉档案', '年度听觉与现场档案']) {
    for (const titleFace of [undefined, 'matataki']) {
      const page = { meta: { title }, settings: { theme: 'signal', titleFace, titleSpacing: 15 } };
      migrateSignalTitle(page);
      assert.equal(page.meta.title, '音の記憶');
      assert.equal(page.settings.titleSpacing, 15);
    }
  }
});

test('the Signal upgrade leaves custom text, explicitly edited titles and other styles alone', () => {
  for (const [title, titleEdited, theme, titleFace] of [
    ['我的唱片', false, 'signal', 'matataki'],
    ['年度听觉档案', true, 'signal', 'matataki'],
    ['年度听觉档案', false, 'signal', 'fine'],
    ['年度听觉档案', false, 'waterline', 'matataki'],
  ]) {
    const page = { meta: { title, titleEdited }, settings: { theme, titleFace } };
    migrateSignalTitle(page);
    assert.equal(page.meta.title, title);
  }
});

test('the legacy live section label becomes the Signal masthead only for an unedited live cover', () => {
  for (const [livePage, titleEdited, expected] of [
    ['lineup', false, '音の記憶'], ['squares', true, '年度现场'], [undefined, false, '年度现场'],
  ]) {
    const page = {
      meta: { title: '年度现场', liveSectionTitle: '年度现场', titleEdited },
      settings: { theme: 'signal', livePage },
    };
    migrateSignalTitle(page);
    assert.equal(page.meta.title, expected);
    assert.equal(page.meta.liveSectionTitle, '年度现场');
  }
});

function fixture() {
  return {
    viewMode: 'lives',
    settings: { livePage: 'lineup' },
    albums: Array.from({ length: 26 }, (_, id) => ({ id })),
    liveShows: [{ id: 'a', date: '08/03' }, { id: 'b', date: '01/09' }, { id: 'c', date: '05/03' }],
    flyers: [{ id: 'one' }, { id: 'two' }, { id: 'three' }],
  };
}

test('the illustrated paper is shared between recap and photo sheets without altering the poster wall', () => {
  const doc = fixture();
  for (const livePage of ['lineup', 'squares', 'flyers', 'classic']) {
    doc.settings = { livePage };
    assert.equal(bookLayout(doc).illustrated, livePage === 'lineup' || livePage === 'squares');
    doc.settings.livePaper = 'original';
    assert.equal(bookLayout(doc).illustrated, false);
  }
  doc.viewMode = 'albums';
  doc.settings = { albumPage: 'grid', livePaper: 'signal' };
  assert.equal(bookLayout(doc).illustrated, false);
});

test('the disc crop defaults to live Signal covers only and respects explicit positioning', () => {
  const settings = { theme: 'signal' };
  assert.equal(coverPicture(settings, true), 'disc');
  assert.equal(coverPicture(settings, false), 'center');
  for (const pictureSide of ['left', 'center', 'right', 'hidden']) {
    assert.equal(coverPicture({ ...settings, pictureSide }, true), pictureSide);
  }
  assert.equal(coverPicture({ theme: 'playbook' }, true), 'left');
});

test('direct layout links are scoped to one page and short links keep its saved layout', () => {
  for (const mode of ['albums', 'lives']) {
    assert.deepEqual(readArchiveRoute('#/' + mode), { mode });
    for (const layout of ['classic', 'grid', 'squares', 'lineup', 'flyers']) {
      const route = readArchiveRoute('#/' + mode + '/' + layout);
      const valid = layout === 'classic' || (mode === 'albums' ? layout === 'grid' : layout !== 'grid');
      const key = mode === 'albums' ? 'albumPage' : 'livePage';
      assert.deepEqual(route.settings, valid ? { [key]: layout } : undefined);
    }
  }
  assert.equal(readArchiveRoute('#/unknown'), undefined);
});

test('all cover wall sizes and three-show sheets keep the partial last page', () => {
  const doc = fixture();
  doc.viewMode = 'albums';
  for (const size of gridSizes) {
    doc.settings = { albumPage: 'grid', albumPageSize: size };
    const layout = bookLayout(doc);
    assert.equal(layout.count, Math.ceil(26 / size));
    assert.equal(layout.items.slice((layout.count - 1) * size).at(-1).id, 25);
  }
  doc.viewMode = 'lives';
  doc.liveShows = Array.from({ length: 32 }, (_, id) => ({ id }));
  const { count, size } = bookLayout(doc);
  assert.deepEqual([count, size], [11, 3]);
});

test('moving or removing a poster never reassigns the remaining shows', () => {
  const doc = fixture();
  pinArtwork(doc);
  doc.flyers.reverse();
  doc.flyers.splice(1, 1);
  doc.liveShows.reverse();
  const pinned = showArtwork(doc);
  assert.equal(pinned.get('a').id, 'one');
  assert.equal(pinned.get('c').id, 'three');
  assert.equal(pinned.has('b'), false);
  assert.deepEqual(bookLayout(doc).shows.map(s => s.id), ['b', 'c', 'a']);
  doc.settings.lineupOrder = 'flyers';
  assert.deepEqual(bookLayout(doc).shows.map(s => s.id), ['c', 'a', 'b']);
});

test('explicit links win over positional fallbacks and one festival can span dates', () => {
  const doc = fixture();
  doc.flyers[2].showIds = ['a', 'c'];
  pinArtwork(doc);
  linkArtwork(doc.flyers, 'a', '');
  linkArtwork(doc.flyers, 'b', 'three');
  const restored = showArtwork(JSON.parse(JSON.stringify(doc)));
  assert.equal(restored.has('a'), false);
  assert.equal(restored.get('b').id, 'three');
  assert.equal(restored.get('c').id, 'three');
});

test('32 posters fill the 3:4 canvas without stretched or overlapping tiles', () => {
  const tiles = posterTiles(32);
  assert.equal(tiles.length, 32);
  assert.ok(Math.abs(tiles.reduce((sum, t) => sum + t.w * t.h, 0) - 1) < 1e-8);
  for (const [i, t] of tiles.entries()) {
    assert.ok(t.w === t.h && t.x >= 0 && t.y >= 0 && t.x + t.w <= 1 && t.y + t.h <= 1);
    for (const u of tiles.slice(0, i)) {
      const dx = Math.min(u.x + u.w, t.x + t.w) - Math.max(u.x, t.x);
      const dy = Math.min(u.y + u.h, t.y + t.h) - Math.max(u.y, t.y);
      assert.ok(dx < 1e-8 || dy < 1e-8);
    }
  }
});

test('the published live template has no byline and resolves every poster in print order', () => {
  const source = new URL('../design/live-2026/template.json', import.meta.url);
  const doc = JSON.parse(readFileSync(source, 'utf8'));
  assert.equal(doc.meta.author, '');
  assert.equal(doc.meta.signatureLine, '');
  const { shows, order } = bookLayout(doc);
  const artwork = showArtwork(doc);
  assert.equal(order, 'flyers');
  assert.equal(shows.length, 32);
  assert.equal(artwork.size, shows.length);
  assert.deepEqual(shows.map(show => artwork.get(show.id)), doc.flyers);
  for (const poster of doc.flyers) {
    assert.match(poster.src, /^posters\/[a-z0-9-]+\.(jpg|png|webp)$/);
    assert.ok(readFileSync(new URL(poster.src, source)).length > 0);
  }
});

test('the 32 dates in the published recap make 29 entries without changing the wall or its order', () => {
  const doc = JSON.parse(readFileSync(new URL('../design/live-2026/template.json', import.meta.url), 'utf8'));
  const before = JSON.stringify(doc);
  const { recap, shows } = bookLayout(doc);
  assert.equal(recap.entries.length, 29);
  const pairs = recap.entries.filter(entry => entry.days.length > 1);
  assert.deepEqual(pairs.map(entry => entry.days.map(show => show.date)), [
    ['2026.04.11', '2026.04.12'], ['2026.04.18', '2026.04.19'], ['2026.10.03', '2026.10.04'],
  ]);
  assert.deepEqual(pairs.map(entry => entry.span), [2, 2, 2]);
  assert.equal(recap.entries.reduce((total, entry) => total + entry.span, 0), 32);
  assert.deepEqual(recap.entries.flatMap(entry => entry.days.map(show => show.id)).sort(),
    shows.map(show => show.id).sort());
  assert.equal(JSON.stringify(doc), before);
  doc.settings.lineupGroupFestivals = false;
  assert.deepEqual(bookLayout(doc).recap.entries.map(entry => entry.days), shows.map(show => [show]));
  doc.settings.livePage = 'flyers';
  assert.equal(bookLayout(doc).recap, undefined);
  assert.equal(doc.flyers.length, 32);
});

test('only consecutive dates of the same festival and location share one entry', () => {
  const doc = fixture();
  doc.settings.lineupOrder = 'manual';
  doc.meta = { year: '2026' };
  const show = (id, date, title = 'A Festival', city = '杭州') => ({ id, title, city, venue: 'Hall', date });
  doc.liveShows = [
    show('b', '05/01', 'A Festival Day 2'), show('other', '05/02', 'A Festival', '上海'),
    show('later', '2026.05.04'), show('a', '2026-04-30', 'A Festival Day 1'),
    show('c', '2026.05.02', 'A Festival Day 3'), show('part', '05/03', 'A Festival PT.2'),
    show('solo1', '05/01', 'A Band'), show('solo2', '05/02', 'A Band'),
    show('invalid', '04/31'), show('year', '2027-05-03'),
  ];
  assert.deepEqual(bookLayout(doc).recap.entries.map(({ days }) => days.map(s => s.id)), [
    ['a', 'b', 'c'], ['other'], ['later'], ['part'], ['solo1'], ['solo2'], ['invalid'], ['year'],
  ]);
});
