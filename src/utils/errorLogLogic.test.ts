import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_QUESTIONS, CHAPTERS } from '../data/questionBank';
import type { Question, StudentStats, StudyStreak } from '../types/grit';
import {
  buildErrorHeatmap,
  buildParentWeeklySummary,
  computeDailyMissionsAndXp,
} from './errorLogLogic';

const qMap = new Map<string, Question>(ALL_QUESTIONS.map((q) => [q.id, q]));

test('buildErrorHeatmap groups weak entries by chapter and mistake tag', () => {
  const sample = ALL_QUESTIONS.slice(0, 3);
  const weak = {
    [sample[0].id]: { streak: 0, tag: 'Sign Flip', ts: 1 },
    [sample[1].id]: { streak: 0, tag: 'Sign Flip', ts: 2 },
    [sample[2].id]: { streak: 0, tag: 'Unknown Tag', ts: 3 },
  };
  const hm = buildErrorHeatmap(weak, qMap, CHAPTERS);
  assert.equal(hm.totalWeak, 3);
  assert.ok(hm.rows.length >= 1);
  assert.ok(hm.maxCell >= 2);
});

test('computeDailyMissionsAndXp derives missions and weekly XP from real progress', () => {
  const streak: StudyStreak = {
    current: 3,
    longest: 5,
    lastActiveDate: '2026-12-22',
    todayCount: 25,
    todayDate: '2026-12-22',
  };
  const stats: StudentStats = {
    masteredCount: 120,
    weakCount: 4,
    dueCount: 2,
    totalSprints: 3,
    safeMarks: 12,
  };
  const res = computeDailyMissionsAndXp({
    streak,
    stats,
    sprints: [],
    dailyGoal: 20,
  });
  assert.equal(res.missions.length, 3);
  assert.equal(res.missions[0].done, true);
  assert.ok(res.weeklyXp >= 400);
  assert.ok(res.weeklyPct >= 0 && res.weeklyPct <= 100);
});

test('buildParentWeeklySummary formats concise shareable report text', () => {
  const report = buildParentWeeklySummary({
    studentName: 'Aarav',
    targetExam: 'JEE Main',
    stats: { masteredCount: 50, weakCount: 5, dueCount: 1, totalSprints: 2, safeMarks: 6 },
    maxSafeMarks: 88,
    totalQuestions: 1168,
    streak: { current: 2, longest: 2, lastActiveDate: '2026-12-22', todayCount: 15, todayDate: '2026-12-22' },
    sprints: [],
    weakTopChapterName: 'Thermodynamics',
  });
  assert.match(report.summaryText, /Aarav/);
  assert.match(report.summaryText, /6\/88/);
  assert.match(report.summaryText, /Thermodynamics/);
});
