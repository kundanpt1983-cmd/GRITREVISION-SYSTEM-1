import assert from 'node:assert/strict';
import test from 'node:test';
import type { ActiveSession, Question, SprintRecord } from '../types/grit';
import {
  computeMilestones,
  computeMistakeBreakdown,
  computeSprintTrend,
  deserializeSession,
  getCurrentWeekKey,
  getDailyWarmupQuestions,
  serializeSession,
} from './insightsLogic';

const MOCK_QS: Question[] = [
  { id: 'K1', ch: 'kinetics', box: 'B1', style: 'rapid', ntaType: null, ts: 0, tsLabel: '0:00', svg: 'g1', q: 'q1', opts: ['a', 'b', 'c', 'd'], ans: 0, exp: 'e', redPen: 'r' },
  { id: 'M1', ch: 'mole', box: 'B1', style: 'nta', ntaType: 'S', ts: 0, tsLabel: '0:00', svg: null, q: 'q2', opts: ['a', 'b', 'c', 'd'], ans: 1, exp: 'e', redPen: 'r' },
  { id: 'A1', ch: 'atom', box: 'B1', style: 'rapid', ntaType: null, ts: 0, tsLabel: '0:00', svg: null, q: 'q3', opts: ['a', 'b', 'c', 'd'], ans: 2, exp: 'e', redPen: 'r' },
  { id: 'T1', ch: 'thermo', box: 'B1', style: 'nta', ntaType: 'S', ts: 0, tsLabel: '0:00', svg: 'g2', q: 'q4', opts: ['a', 'b', 'c', 'd'], ans: 3, exp: 'e', redPen: 'r' },
  { id: 'E1', ch: 'eqm', box: 'B1', style: 'rapid', ntaType: null, ts: 0, tsLabel: '0:00', svg: null, q: 'q5', opts: ['a', 'b', 'c', 'd'], ans: 0, exp: 'e', redPen: 'r' },
  { id: 'S1', ch: 'solutions', box: 'B1', style: 'rapid', ntaType: null, ts: 0, tsLabel: '0:00', svg: null, q: 'q6', opts: ['a', 'b', 'c', 'd'], ans: 1, exp: 'e', redPen: 'r' },
  { id: 'EL1', ch: 'electro', box: 'B1', style: 'nta', ntaType: 'S', ts: 0, tsLabel: '0:00', svg: null, q: 'q7', opts: ['a', 'b', 'c', 'd'], ans: 2, exp: 'e', redPen: 'r' },
];

test('getDailyWarmupQuestions is deterministic per date and prefers distinct chapters', () => {
  const a = getDailyWarmupQuestions(MOCK_QS, '2026-12-22');
  const b = getDailyWarmupQuestions(MOCK_QS, '2026-12-22');
  const c = getDailyWarmupQuestions(MOCK_QS, '2026-12-23');

  assert.equal(a.length, 5);
  assert.deepEqual(a.map((q) => q.id), b.map((q) => q.id));
  assert.equal(new Set(a.map((q) => q.ch)).size, 5);
  assert.notDeepEqual(a.map((q) => q.id), c.map((q) => q.id));
});

test('computeMistakeBreakdown aggregates counts and percentages cleanly', () => {
  const rows = computeMistakeBreakdown({
    K1: { streak: 0, tag: 'Sign Flip', ts: 1 },
    M1: { streak: 0, tag: 'Sign Flip', ts: 2 },
    A1: { streak: 1, tag: 'Graph Read', ts: 3 },
  });
  assert.equal(rows[0].tag, 'Sign Flip');
  assert.equal(rows[0].count, 2);
  assert.equal(rows[0].pct, 67);
  const graph = rows.find((r) => r.tag === 'Graph Read');
  assert.equal(graph?.count, 1);
  assert.equal(graph?.pct, 33);
});

test('computeMilestones unlocks earned badges based on progress and notes', () => {
  const badges = computeMilestones({
    stats: { masteredCount: 2, weakCount: 0, dueCount: 0, totalSprints: 1, safeMarks: 4 },
    streak: { current: 3, longest: 3, lastActiveDate: '2026-12-22', todayCount: 10, todayDate: '2026-12-22' },
    progress: { mastered: { K1: { ts: 1, lvl: 1 }, M1: { ts: 1, lvl: 1 } }, weak: {}, history: {} },
    sprints: [],
    notes: { K1: { questionId: 'K1', note: 'watch sign', updatedAtMs: 1 } },
    dailyGoal: 10,
    allQuestions: MOCK_QS,
  });

  const byId = Object.fromEntries(badges.map((b) => [b.id, b.unlocked]));
  assert.equal(byId.first_sprint, true);
  assert.equal(byId.daily_hit, true);
  assert.equal(byId.streak_3, true);
  assert.equal(byId.streak_7, false);
  assert.equal(byId.note_keeper, true);
});

test('computeSprintTrend orders chronologically and caps length', () => {
  const sprints: SprintRecord[] = [
    { uid: 'u', title: 'S2', modeId: 'm', blind: false, total: 10, right: 8, wrong: 2, skipped: 0, slowCount: 0, jeeScore: 30, maxScore: 40, accuracy: 80, avgPaceSec: 18, completedAt: null, completedAtMs: 200 },
    { uid: 'u', title: 'S1', modeId: 'm', blind: false, total: 10, right: 5, wrong: 5, skipped: 0, slowCount: 0, jeeScore: 15, maxScore: 40, accuracy: 50, avgPaceSec: 25, completedAt: null, completedAtMs: 100 },
  ];
  const pts = computeSprintTrend(sprints, 10);
  assert.equal(pts.length, 2);
  assert.equal(pts[0].accuracy, 50);
  assert.equal(pts[1].accuracy, 80);
});

test('serializeSession and deserializeSession round-trip Sets cleanly', () => {
  const session: ActiveSession = {
    title: 'Kinetics Sprint',
    modeId: 'kinetics',
    blind: false,
    questions: [MOCK_QS[0], MOCK_QS[1]],
    idx: 1,
    answers: { K1: { chosen: 0, correct: true, timeSec: 12, slow: false, tag: null, streakMsg: '' } },
    skipped: new Set(['M1']),
    flagged: new Set(['K1']),
    eliminated: { M1: new Set([2, 3]) },
    remainingSec: 120,
    qStartMs: Date.now(),
    paceLeft: 25,
  };

  const map = new Map(MOCK_QS.map((q) => [q.id, q]));
  const raw = serializeSession(session);
  const restored = deserializeSession(raw, map);

  assert.ok(restored);
  assert.equal(restored.title, 'Kinetics Sprint');
  assert.equal(restored.idx, 1);
  assert.equal(restored.skipped.has('M1'), true);
  assert.equal(restored.flagged.has('K1'), true);
  assert.equal(restored.eliminated.M1?.has(3), true);
  assert.equal(restored.answers.K1?.correct, true);
});

test('getCurrentWeekKey returns valid ISO week key format', () => {
  assert.match(getCurrentWeekKey(new Date('2026-12-22T12:00:00Z')), /^\d{4}-W\d{2}$/);
});
