import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_QUESTIONS, CHAPTERS, SVG_GRAPHS } from '../data/questionBank';
import {
  buildLandingChapterRows,
  buildPolarRadarGeometry,
  buildSplashTiles,
  checkOrderingMini,
  clearSplashSeen,
  filterAndSortLandingChapters,
  markSplashSeen,
  ORDERING_MINI_ANSWER,
  ORDERING_MINI_INITIAL,
  REACTION_TICKER_ITEMS,
  shouldShowFullSplash,
} from './landingPosterLogic';

test('buildSplashTiles spells G-R-I-T with staggered flip delays and live stats', () => {
  const tiles = buildSplashTiles({ svgCount: 51, switchboardCount: 50, inorganicChapters: 6 });
  assert.equal(tiles.map((t) => t.symbol).join(''), 'GRIT');
  assert.deepEqual(
    tiles.map((t) => t.delayMs),
    [0, 110, 220, 330]
  );
  assert.equal(tiles[0].stat, '51 SVG');
  assert.equal(tiles[1].stat, '50 Cards');
  assert.equal(tiles[2].stat, '6 Ch');
});

test('splash session gating plays once per session and supports replay reset', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };

  assert.equal(shouldShowFullSplash(mockStorage), true);
  markSplashSeen(mockStorage);
  assert.equal(shouldShowFullSplash(mockStorage), false);
  clearSplashSeen(mockStorage);
  assert.equal(shouldShowFullSplash(mockStorage), true);
});

test('buildPolarRadarGeometry places all 23 chapters across 3 branch arcs with finite coordinates', () => {
  const { nodes, arcs, maxMcqs } = buildPolarRadarGeometry(CHAPTERS, ALL_QUESTIONS, SVG_GRAPHS);
  assert.equal(nodes.length, 23);
  assert.equal(arcs.length, 3);
  assert.ok(maxMcqs >= 40);
  assert.equal(
    arcs.reduce((sum, a) => sum + a.count, 0),
    23
  );
  for (const n of nodes) {
    assert.ok(Number.isFinite(n.x1) && Number.isFinite(n.y1));
    assert.ok(Number.isFinite(n.x2) && Number.isFinite(n.y2));
    assert.ok(n.mcqs > 0);
  }
});

test('REACTION_TICKER_ITEMS map to valid chapters and carry non-empty traps', () => {
  const chIds = new Set(CHAPTERS.map((c) => c.id));
  assert.ok(REACTION_TICKER_ITEMS.length >= 8);
  for (const item of REACTION_TICKER_ITEMS) {
    assert.ok(chIds.has(item.targetChapter), `Invalid targetChapter ${item.targetChapter}`);
    assert.ok(item.trap.length >= 20);
  }
});

test('checkOrderingMini validates Period 2 IE1 order correctly', () => {
  assert.equal(checkOrderingMini(ORDERING_MINI_INITIAL.map((i) => i.id)).exact, false);
  const solved = checkOrderingMini([...ORDERING_MINI_ANSWER]);
  assert.equal(solved.exact, true);
  assert.equal(solved.correctCount, 4);
});

test('filterAndSortLandingChapters filters by branch/search and sorts by traps and diagrams', () => {
  const rows = buildLandingChapterRows(CHAPTERS, ALL_QUESTIONS, SVG_GRAPHS);
  assert.equal(rows.length, 23);

  const organic = filterAndSortLandingChapters(rows, 'organic', '', 'curriculum');
  assert.equal(organic.length, 9);

  const redoxSearch = filterAndSortLandingChapters(rows, 'all', 'redox', 'curriculum');
  assert.equal(redoxSearch.length, 1);
  assert.equal(redoxSearch[0].ch.id, 'redox');

  const byTraps = filterAndSortLandingChapters(rows, 'all', '', 'traps');
  assert.ok(byTraps[0].ntaTraps >= byTraps[1].ntaTraps);

  const byDiagrams = filterAndSortLandingChapters(rows, 'all', '', 'diagrams');
  assert.ok(byDiagrams[0].svgs >= byDiagrams[1].svgs);
});
