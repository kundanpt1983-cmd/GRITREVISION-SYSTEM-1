import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAY_MS,
  applyQuestionOutcome,
  buildRedPenMarkdown,
  calculateJeeScore,
  calculateStats,
  createEmptyProgress,
  formatTimeMMSS,
  getDueIds,
  getDueIntervalDays,
  mergeProgress,
  normalizeProgress,
} from './gritLogic';
import { formatChemHTML } from './chemFormat';
import type { ChapterMeta, Question } from '../types/grit';

const SAMPLE_CHAPTERS: ChapterMeta[] = [
  { id: 'kinetics', name: 'Chemical Kinetics', short: 'Kinetics', videoId: 'vid1', dur: '68m', accent: '#38bdf8' },
  { id: 'mole', name: 'Mole Concept', short: 'Mole Concept', videoId: 'vid2', dur: '97m', accent: '#a78bfa' },
];

const SAMPLE_QS: Question[] = [
  {
    id: 'CK-01',
    ch: 'kinetics',
    box: 'Box 1',
    style: 'rapid',
    ntaType: null,
    ts: 280,
    tsLabel: '04:40',
    svg: null,
    q: 'Rate?',
    opts: ['A', 'B', 'C', 'D'],
    ans: 0,
    exp: 'Exp',
    redPen: 'Rule 1',
  },
  {
    id: 'MC-01',
    ch: 'mole',
    box: 'Box 1',
    style: 'nta',
    ntaType: 'Statement I & II',
    ts: 120,
    tsLabel: '02:00',
    svg: null,
    q: 'Mole?',
    opts: ['A', 'B', 'C', 'D'],
    ans: 1,
    exp: 'Exp 2',
    redPen: 'Rule 2',
  },
];

test('spaced repetition intervals scale cleanly (3 -> 7 -> 14 days)', () => {
  assert.equal(getDueIntervalDays(1), 3);
  assert.equal(getDueIntervalDays(2), 7);
  assert.equal(getDueIntervalDays(3), 14);
  assert.equal(getDueIntervalDays(9), 14);
});

test('getDueIds returns only mastered items past their review window', () => {
  const now = 1_700_000_000_000;
  const progress = {
    mastered: {
      'CK-01': { ts: now - 4 * DAY_MS, lvl: 1 },
      'MC-01': { ts: now - 2 * DAY_MS, lvl: 1 },
    },
    weak: {},
    history: {},
  };
  const due = getDueIds(progress, new Set(['CK-01', 'MC-01']), now);
  assert.deepEqual(due, ['CK-01']);
});

test('2-streak weak bank clearance and mastery level increment work correctly', () => {
  const base = createEmptyProgress();
  const r1 = applyQuestionOutcome(base, 'CK-01', false, 1000, 'Sign / 2.303 Trap');
  assert.equal(r1.next.weak['CK-01'].streak, 0);
  assert.equal(r1.next.weak['CK-01'].tag, 'Sign / 2.303 Trap');

  const r2 = applyQuestionOutcome(r1.next, 'CK-01', true, 2000);
  assert.equal(r2.next.weak['CK-01'].streak, 1);
  assert.equal(r2.clearedWeak, false);
  assert.equal(r2.next.mastered['CK-01'].lvl, 1);

  const r3 = applyQuestionOutcome(r2.next, 'CK-01', true, 3000);
  assert.equal(r3.next.weak['CK-01'], undefined);
  assert.equal(r3.clearedWeak, true);
  assert.equal(r3.next.mastered['CK-01'].lvl, 2);
});

test('calculateJeeScore applies +4 / -1 strictly', () => {
  const score = calculateJeeScore({
    a: { chosen: 0, correct: true, timeSec: 10, slow: false, tag: null, streakMsg: '' },
    b: { chosen: 1, correct: true, timeSec: 30, slow: true, tag: null, streakMsg: '' },
    c: { chosen: 2, correct: false, timeSec: 12, slow: false, tag: 'Misread', streakMsg: '' },
  });
  assert.equal(score, 7);
});

test('calculateStats computes safeMarks and bounds accurately', () => {
  const stats = calculateStats(
    { mastered: { 'CK-01': { ts: 1, lvl: 1 } }, weak: { 'MC-01': { streak: 0, tag: 'Misread', ts: 1 } }, history: {} },
    SAMPLE_QS,
    SAMPLE_CHAPTERS,
    5,
    100
  );
  assert.equal(stats.masteredCount, 1);
  assert.equal(stats.weakCount, 1);
  assert.equal(stats.safeMarks, 4);
  assert.equal(stats.totalSprints, 5);
});

test('normalizeProgress strips unknown IDs and upgrades legacy boolean mastered entries', () => {
  const norm = normalizeProgress(
    {
      mastered: { 'CK-01': true, 'UNKNOWN-99': { ts: 1, lvl: 1 } },
      weak: { 'MC-01': { streak: 9, tag: 'x'.repeat(100), ts: 500 } },
      history: { kinetics: { acc: 150, right: 99, total: 10, jee: 9999, ts: 10 }, fake: { acc: 50, right: 1, total: 2, jee: 3, ts: 1 } },
    },
    new Set(['CK-01', 'MC-01']),
    new Set(['kinetics', 'mole']),
    1234
  );
  assert.deepEqual(norm.mastered['CK-01'], { ts: 1234, lvl: 1 });
  assert.equal(norm.mastered['UNKNOWN-99'], undefined);
  assert.equal(norm.weak['MC-01'].streak, 2);
  assert.equal(norm.weak['MC-01'].tag.length, 48);
  assert.equal(norm.history.kinetics.acc, 100);
  assert.equal(norm.history.kinetics.right, 10);
  assert.equal(norm.history.fake, undefined);
});

test('mergeProgress keeps higher mastery level and newest timestamps', () => {
  const cloud = {
    mastered: { 'CK-01': { ts: 100, lvl: 2 } },
    weak: { 'MC-01': { streak: 1, tag: 'Misread', ts: 200 } },
    history: { kinetics: { acc: 80, right: 8, total: 10, jee: 30, ts: 500 } },
  };
  const local = {
    mastered: { 'CK-01': { ts: 50, lvl: 1 }, 'MC-01': { ts: 300, lvl: 1 } },
    weak: { 'MC-01': { streak: 0, tag: 'Forgot Formula', ts: 100 } },
    history: { kinetics: { acc: 90, right: 9, total: 10, jee: 35, ts: 600 } },
  };
  const merged = mergeProgress(cloud, local);
  assert.equal(merged.mastered['CK-01'].lvl, 2);
  assert.equal(merged.mastered['MC-01'].lvl, 1);
  assert.equal(merged.weak['MC-01'].tag, 'Misread');
  assert.equal(merged.history.kinetics.acc, 90);
});

test('formatChemHTML escapes raw HTML and formats chemical formulas safely', () => {
  const xss = formatChemHTML('<script>alert(1)</script> H2O Ksp');
  assert.ok(!xss.includes('<script>'));
  assert.ok(xss.includes('&lt;script&gt;'));
  assert.ok(xss.includes('H<sub>2</sub>O'));
  assert.ok(xss.includes('K<sub>sp</sub>'));
});

test('formatTimeMMSS and buildRedPenMarkdown format cleanly', () => {
  assert.equal(formatTimeMMSS(125), '02:05');
  assert.equal(formatTimeMMSS(-5), '00:00');
  const md = buildRedPenMarkdown(
    'Kinetics',
    SAMPLE_QS,
    { 'CK-01': { chosen: 0, correct: true, timeSec: 12, slow: false, tag: null, streakMsg: '' } },
    new Set(),
    { kinetics: SAMPLE_CHAPTERS[0], mole: SAMPLE_CHAPTERS[1] }
  );
  assert.ok(md.includes('SKIPPED'));
  assert.ok(md.includes('MC-01'));
  assert.ok(!md.includes('CK-01'));
});
