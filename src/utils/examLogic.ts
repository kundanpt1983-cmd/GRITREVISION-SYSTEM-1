import type { ChapterId, Question, QuestionFilter, WeeklyChallenge } from '../types/grit';

/**
 * Evaluates a student's numerical/integer input against the expected answer and tolerance.
 */
export function isNumericAnswerCorrect(
  rawInput: string,
  expected: number | undefined,
  tolerance: number = 0
): boolean {
  if (expected === undefined || !Number.isFinite(expected)) return false;
  const cleaned = rawInput.trim().replace(/,/g, '');
  if (!cleaned) return false;
  const val = Number(cleaned);
  if (!Number.isFinite(val)) return false;
  const tol = Math.max(0, Number(tolerance) || 0);
  // Allow tiny floating point representation drift when tol === 0
  return Math.abs(val - expected) <= Math.max(tol, 1e-6);
}

/**
 * Normalizes a batch / class code to uppercase alphanumeric + dash (max 24 chars).
 */
export function normalizeBatchCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export interface CustomMockConfig {
  title: string;
  chapterIds: ChapterId[];
  styleFilter: QuestionFilter | 'numeric';
  count: number;
  timeLimitMin: number;
  blind: boolean;
}

/**
 * Filters a combined question pool according to Custom Mock / Weekly Challenge rules.
 */
export function selectMockQuestions(
  pool: Question[],
  chapterIds: ChapterId[],
  styleFilter: QuestionFilter | 'numeric',
  count: number,
  seedFn?: (arr: Question[]) => Question[]
): Question[] {
  const chSet = new Set(chapterIds);
  const byChapter = chSet.size > 0 ? pool.filter((q) => chSet.has(q.ch)) : [...pool];
  let filtered = byChapter;
  if (styleFilter === 'rapid') {
    filtered = byChapter.filter((q) => q.style === 'rapid' && q.qType !== 'numeric');
  } else if (styleFilter === 'nta') {
    filtered = byChapter.filter((q) => q.style === 'nta' && q.qType !== 'numeric');
  } else if (styleFilter === 'numeric') {
    filtered = byChapter.filter((q) => q.qType === 'numeric');
  }
  const source = filtered.length > 0 ? filtered : byChapter;
  const ordered = seedFn ? seedFn(source) : [...source];
  const limit = Math.max(1, Math.min(source.length, Math.round(count)));
  return ordered.slice(0, limit);
}

export function isChallengeValid(c: WeeklyChallenge | null | undefined): boolean {
  return Boolean(c && c.active && c.title.trim() && c.chapterIds.length > 0 && c.questionCount >= 1);
}

/**
 * Classifies each question result for the post-test time & accuracy heatmap.
 */
export function getHeatmapBucket(
  answered: boolean,
  correct: boolean,
  timeSec: number
): 'fast_ok' | 'slow_ok' | 'wrong' | 'skipped' {
  if (!answered) return 'skipped';
  if (!correct) return 'wrong';
  return timeSec > 25 ? 'slow_ok' : 'fast_ok';
}

/**
 * Formats seconds as MM:SS for the Pomodoro timer widget.
 */
export function formatPomodoro(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
