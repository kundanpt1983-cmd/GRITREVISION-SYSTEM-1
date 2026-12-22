import type {
  ChapterId,
  ChapterMeta,
  Question,
  SprintRecord,
  StudentProgress,
  StudentStats,
  StudyStreak,
} from '../types/grit';
import { KNOWN_MISTAKE_TAGS } from './insightsLogic';

export interface HeatmapRow {
  ch: ChapterId;
  short: string;
  totalWeak: number;
  counts: Record<string, number>;
}

/**
 * Builds a chapter × mistake-tag matrix strictly from real `progress.weak` entries.
 */
export function buildErrorHeatmap(
  weak: StudentProgress['weak'],
  questionMap: Map<string, Question>,
  chapters: ChapterMeta[]
): { rows: HeatmapRow[]; maxCell: number; totalWeak: number } {
  const byCh: Record<string, Record<string, number>> = {};
  for (const ch of chapters) {
    byCh[ch.id] = {};
    for (const tag of KNOWN_MISTAKE_TAGS) byCh[ch.id][tag] = 0;
  }

  let maxCell = 0;
  let totalWeak = 0;

  for (const [qid, entry] of Object.entries(weak)) {
    const q = questionMap.get(qid);
    if (!q || !byCh[q.ch]) continue;
    const rawTag = (entry.tag || 'Concept Gap').trim();
    const matchedTag = KNOWN_MISTAKE_TAGS.find(
      (t) => t.toLowerCase() === rawTag.toLowerCase()
    ) ?? 'Concept Gap';
    byCh[q.ch][matchedTag] = (byCh[q.ch][matchedTag] || 0) + 1;
    totalWeak += 1;
    if (byCh[q.ch][matchedTag] > maxCell) maxCell = byCh[q.ch][matchedTag];
  }

  const rows: HeatmapRow[] = chapters
    .map((ch) => {
      const counts = byCh[ch.id];
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      return { ch: ch.id, short: ch.short, totalWeak: total, counts };
    })
    .filter((r) => r.totalWeak > 0)
    .sort((a, b) => b.totalWeak - a.totalWeak || a.short.localeCompare(b.short));

  return { rows, maxCell, totalWeak };
}

export interface DailyMission {
  id: string;
  label: string;
  current: number;
  target: number;
  xp: number;
  done: boolean;
}

export interface WeeklyXpSummary {
  missions: DailyMission[];
  weeklyXp: number;
  weeklyTargetXp: number;
  weeklyPct: number;
  weekQuestions: number;
  weekSprints: number;
}

/**
 * Pure daily missions + weekly XP tracker computed purely from real student stats,
 * streak counters, and recent sprints within the last 7 days (zero fake telemetry).
 */
export function computeDailyMissionsAndXp(params: {
  streak: StudyStreak;
  stats: StudentStats;
  sprints: SprintRecord[];
  dailyGoal: number;
  nowMs?: number;
}): WeeklyXpSummary {
  const { streak, stats, sprints, dailyGoal, nowMs = Date.now() } = params;
  const sevenDaysAgo = nowMs - 7 * 86_400_000;
  const recentSprints = sprints.filter((s) => (s.completedAtMs || 0) >= sevenDaysAgo);
  const weekQuestions = Math.max(
    streak.todayCount,
    recentSprints.reduce((sum, s) => sum + (s.right + s.wrong), 0)
  );
  const weekRight = recentSprints.reduce((sum, s) => sum + (s.right || 0), 0);

  // XP formula: 10 XP per solved question in last 7 days + 25 XP per sprint + 50 XP per streak day
  const weeklyXp =
    Math.max(weekQuestions * 10, weekRight * 12) +
    recentSprints.length * 25 +
    streak.current * 50;
  const weeklyTargetXp = Math.max(500, dailyGoal * 7 * 10);

  const qTarget = Math.max(10, Math.min(40, dailyGoal));
  const weakClearTarget = Math.min(5, Math.max(1, stats.weakCount));

  const missions: DailyMission[] = [
    {
      id: 'daily_solve',
      label: `Solve ${qTarget} questions today`,
      current: Math.min(qTarget, streak.todayCount),
      target: qTarget,
      xp: 100,
      done: streak.todayCount >= qTarget,
    },
    {
      id: 'daily_sprint',
      label: 'Complete 1 sprint session',
      current: Math.min(1, recentSprints.filter((s) => (s.completedAtMs || 0) >= nowMs - 86_400_000).length),
      target: 1,
      xp: 50,
      done: recentSprints.some((s) => (s.completedAtMs || 0) >= nowMs - 86_400_000),
    },
    {
      id: 'daily_weak',
      label: stats.weakCount > 0 ? `Keep weak bank under control (${weakClearTarget} due)` : 'Zero weak items — bank clear!',
      current: stats.weakCount === 0 ? 1 : 0,
      target: 1,
      xp: 75,
      done: stats.weakCount === 0,
    },
  ];

  return {
    missions,
    weeklyXp,
    weeklyTargetXp,
    weeklyPct: Math.min(100, Math.round((weeklyXp / weeklyTargetXp) * 100)),
    weekQuestions,
    weekSprints: recentSprints.length,
  };
}

export interface WeeklySummaryReport {
  studentName: string;
  targetExam: string;
  safeMarks: number;
  maxSafeMarks: number;
  masteredCount: number;
  totalQuestions: number;
  weakCount: number;
  streakDays: number;
  weekQuestions: number;
  weekSprints: number;
  avgAccuracy: number;
  topFocusChapter: string;
  summaryText: string;
}

export function buildParentWeeklySummary(params: {
  studentName: string;
  targetExam: string;
  stats: StudentStats;
  maxSafeMarks: number;
  totalQuestions: number;
  streak: StudyStreak;
  sprints: SprintRecord[];
  weakTopChapterName: string;
  nowMs?: number;
}): WeeklySummaryReport {
  const {
    studentName,
    targetExam,
    stats,
    maxSafeMarks,
    totalQuestions,
    streak,
    sprints,
    weakTopChapterName,
    nowMs = Date.now(),
  } = params;
  const sevenDaysAgo = nowMs - 7 * 86_400_000;
  const recent = sprints.filter((s) => (s.completedAtMs || 0) >= sevenDaysAgo);
  const weekQuestions = Math.max(
    streak.todayCount,
    recent.reduce((sum, s) => sum + s.right + s.wrong, 0)
  );
  const avgAccuracy =
    recent.length > 0
      ? Math.round(recent.reduce((sum, s) => sum + (s.accuracy || 0), 0) / recent.length)
      : 0;

  const summaryText = [
    `GRIT Chemistry — Weekly Progress Summary`,
    `Student: ${studentName} (${targetExam || 'JEE/NEET'})`,
    `Safe Marks: ${stats.safeMarks}/${maxSafeMarks} · Mastered: ${stats.masteredCount}/${totalQuestions}`,
    `Study Streak: ${streak.current} day(s) · Weak Bank: ${stats.weakCount} item(s)`,
    `This Week: ${weekQuestions} Qs solved across ${recent.length} sprint(s)${avgAccuracy ? ` · ${avgAccuracy}% avg accuracy` : ''}`,
    `Next Priority Chapter: ${weakTopChapterName}`,
  ].join('\n');

  return {
    studentName,
    targetExam: targetExam || 'JEE/NEET',
    safeMarks: stats.safeMarks,
    maxSafeMarks,
    masteredCount: stats.masteredCount,
    totalQuestions,
    weakCount: stats.weakCount,
    streakDays: streak.current,
    weekQuestions,
    weekSprints: recent.length,
    avgAccuracy,
    topFocusChapter: weakTopChapterName,
    summaryText,
  };
}
