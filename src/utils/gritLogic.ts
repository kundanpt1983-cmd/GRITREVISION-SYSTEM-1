/**
 * Pure domain logic for GRIT Revision System (scoring, spaced repetition,
 * weak-bank 2-streak mastery, progress normalization, backup sanitization,
 * and Red-Pen markdown generation).
 */

import type {
  AnswerRecord,
  ChapterMeta,
  Question,
  QuestionFilter,
  StudentProgress,
  StudentStats,
} from '../types/grit';

export const DAY_MS = 86_400_000;
export const MAX_TOTAL_QUESTIONS = 1500;
export const MAX_SAFE_MARKS = 48;
export const MAX_CHAPTER_HISTORY = 20;

export function createEmptyProgress(): StudentProgress {
  return {
    mastered: {},
    weak: {},
    history: {},
  };
}

/**
 * Spaced repetition interval by mastery level:
 * lvl 1 -> 3 days, lvl 2 -> 7 days, lvl 3+ -> 14 days
 */
export function getDueIntervalDays(lvl: number): number {
  if (lvl <= 1) return 3;
  if (lvl === 2) return 7;
  return 14;
}

export function getDueIds(
  progress: StudentProgress,
  validIds: Set<string>,
  nowMs: number = Date.now()
): string[] {
  return Object.entries(progress.mastered)
    .filter(([id, meta]) => {
      if (!validIds.has(id) || !meta || typeof meta !== 'object') return false;
      const days = getDueIntervalDays(meta.lvl || 1);
      return nowMs - (meta.ts || 0) >= days * DAY_MS;
    })
    .map(([id]) => id);
}

/**
 * Strictly normalize and bound an untrusted progress object (from localStorage,
 * JSON import, or older backup format) so it adheres to Firestore blueprint bounds.
 */
export function normalizeProgress(
  raw: unknown,
  validQuestionIds: Set<string>,
  validChapterIds: Set<string>,
  nowMs: number = Date.now()
): StudentProgress {
  const out = createEmptyProgress();
  if (!raw || typeof raw !== 'object') return out;
  const src = raw as Record<string, unknown>;

  if (src.mastered && typeof src.mastered === 'object') {
    let count = 0;
    for (const [id, val] of Object.entries(src.mastered as Record<string, unknown>)) {
      if (count >= MAX_TOTAL_QUESTIONS || !validQuestionIds.has(id)) continue;
      if (val === true) {
        out.mastered[id] = { ts: nowMs, lvl: 1 };
        count++;
      } else if (val && typeof val === 'object') {
        const entry = val as Record<string, unknown>;
        const ts = typeof entry.ts === 'number' && Number.isFinite(entry.ts) ? Math.max(0, Math.round(entry.ts)) : nowMs;
        const lvl = typeof entry.lvl === 'number' && Number.isFinite(entry.lvl) ? Math.min(20, Math.max(1, Math.round(entry.lvl))) : 1;
        out.mastered[id] = { ts, lvl };
        count++;
      }
    }
  }

  if (src.weak && typeof src.weak === 'object') {
    let count = 0;
    for (const [id, val] of Object.entries(src.weak as Record<string, unknown>)) {
      if (count >= MAX_TOTAL_QUESTIONS || !validQuestionIds.has(id)) continue;
      if (val && typeof val === 'object') {
        const entry = val as Record<string, unknown>;
        const streak = typeof entry.streak === 'number' && Number.isFinite(entry.streak) ? Math.min(2, Math.max(0, Math.round(entry.streak))) : 0;
        const tag = typeof entry.tag === 'string' && entry.tag.trim() ? entry.tag.trim().slice(0, 48) : 'Concept Gap';
        const ts = typeof entry.ts === 'number' && Number.isFinite(entry.ts) ? Math.max(0, Math.round(entry.ts)) : nowMs;
        out.weak[id] = { streak, tag, ts };
        count++;
      }
    }
  }

  if (src.history && typeof src.history === 'object') {
    let count = 0;
    for (const [chId, val] of Object.entries(src.history as Record<string, unknown>)) {
      if (count >= MAX_CHAPTER_HISTORY || !validChapterIds.has(chId)) continue;
      if (val && typeof val === 'object') {
        const entry = val as Record<string, unknown>;
        const total = typeof entry.total === 'number' && Number.isFinite(entry.total) ? Math.min(800, Math.max(1, Math.round(entry.total))) : 1;
        const right = typeof entry.right === 'number' && Number.isFinite(entry.right) ? Math.min(total, Math.max(0, Math.round(entry.right))) : 0;
        const acc = typeof entry.acc === 'number' && Number.isFinite(entry.acc) ? Math.min(100, Math.max(0, Math.round(entry.acc))) : Math.round((right / total) * 100);
        const jee = typeof entry.jee === 'number' && Number.isFinite(entry.jee) ? Math.min(3200, Math.max(-800, Math.round(entry.jee))) : right * 4 - (total - right);
        const ts = typeof entry.ts === 'number' && Number.isFinite(entry.ts) ? Math.max(0, Math.round(entry.ts)) : nowMs;
        out.history[chId] = { acc, right, total, jee, ts };
        count++;
      }
    }
  }

  return out;
}

/**
 * Pure transition: applies a single question outcome to StudentProgress and returns
 * the next immutable StudentProgress snapshot plus a user-facing streak message.
 */
export function applyQuestionOutcome(
  progress: StudentProgress,
  qid: string,
  correct: boolean,
  nowMs: number = Date.now(),
  tag: string = 'Concept Gap'
): { next: StudentProgress; streakMsg: string; clearedWeak: boolean } {
  const next: StudentProgress = {
    mastered: { ...progress.mastered },
    weak: { ...progress.weak },
    history: { ...progress.history },
  };
  let streakMsg = '';
  let clearedWeak = false;

  if (correct) {
    const prev = next.mastered[qid];
    const nextLvl = prev ? Math.min(20, (prev.lvl || 1) + 1) : 1;
    next.mastered[qid] = { ts: nowMs, lvl: nextLvl };

    if (next.weak[qid]) {
      const nextStreak = (next.weak[qid].streak || 0) + 1;
      if (nextStreak >= 2) {
        delete next.weak[qid];
        streakMsg = '2/2 Streak — Cleared from Weak Bank';
        clearedWeak = true;
      } else {
        next.weak[qid] = { ...next.weak[qid], streak: nextStreak };
        streakMsg = 'Weak Streak 1/2 (1 more hit to clear)';
      }
    }
  } else {
    next.weak[qid] = {
      streak: 0,
      tag: tag.trim().slice(0, 48) || 'Concept Gap',
      ts: nowMs,
    };
  }

  return { next, streakMsg, clearedWeak };
}

/**
 * Calculates JEE Main (+4 / -1) score from an answer map.
 */
export function calculateJeeScore(answers: Record<string, AnswerRecord>): number {
  let score = 0;
  for (const a of Object.values(answers)) {
    score += a.correct ? 4 : -1;
  }
  return score;
}

/**
 * Calculates aggregate safe marks (4 marks per chapter across 12 chapters = 48 baseline)
 * and summary counters constrained to Firestore schema bounds.
 */
export function calculateStats(
  progress: StudentProgress,
  questions: Question[],
  chapters: ChapterMeta[],
  totalSprints: number = 0,
  nowMs: number = Date.now()
): StudentStats {
  const validIds = new Set(questions.map((q) => q.id));
  const masteredCount = Math.min(
    MAX_TOTAL_QUESTIONS,
    Object.keys(progress.mastered).filter((id) => validIds.has(id)).length
  );
  const weakCount = Math.min(
    MAX_TOTAL_QUESTIONS,
    Object.keys(progress.weak).filter((id) => validIds.has(id)).length
  );
  const dueCount = Math.min(
    MAX_TOTAL_QUESTIONS,
    getDueIds(progress, validIds, nowMs).length
  );

  let rawSafeMarks = 0;
  for (const ch of chapters) {
    const qs = questions.filter((q) => q.ch === ch.id);
    if (!qs.length) continue;
    const chM = qs.filter((q) => progress.mastered[q.id]).length;
    rawSafeMarks += (chM / qs.length) * 4;
  }

  return {
    masteredCount,
    weakCount,
    dueCount,
    totalSprints: Math.min(100_000, Math.max(0, Math.round(totalSprints))),
    safeMarks: Math.min(MAX_SAFE_MARKS, Math.max(0, Math.round(rawSafeMarks))),
  };
}

/**
 * Merges two StudentProgress objects non-destructively (useful when a student
 * practices locally before signing in with Google).
 */
export function mergeProgress(
  cloud: StudentProgress,
  local: StudentProgress
): StudentProgress {
  const merged: StudentProgress = {
    mastered: { ...cloud.mastered },
    weak: { ...cloud.weak },
    history: { ...cloud.history },
  };

  for (const [id, entry] of Object.entries(local.mastered)) {
    const cur = merged.mastered[id];
    if (!cur || entry.lvl > cur.lvl || (entry.lvl === cur.lvl && entry.ts > cur.ts)) {
      merged.mastered[id] = { ...entry };
    }
  }

  for (const [id, entry] of Object.entries(local.weak)) {
    const cur = merged.weak[id];
    if (!cur || entry.ts > cur.ts) {
      merged.weak[id] = { ...entry };
    }
  }

  for (const [chId, entry] of Object.entries(local.history)) {
    const cur = merged.history[chId];
    if (!cur || entry.ts > cur.ts) {
      merged.history[chId] = { ...entry };
    }
  }

  return merged;
}

export function filterQuestionsByStyle(
  list: Question[],
  style: QuestionFilter
): Question[] {
  if (style === 'rapid') return list.filter((q) => q.style === 'rapid');
  if (style === 'nta') return list.filter((q) => q.style === 'nta');
  return list;
}

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function formatTimeMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function buildRedPenMarkdown(
  title: string,
  questions: Question[],
  answers: Record<string, AnswerRecord>,
  flagged: Set<string>,
  chMap: Record<string, ChapterMeta>
): string {
  const items = questions.filter((q) => {
    const a = answers[q.id];
    return !a || !a.correct || a.slow || flagged.has(q.id);
  });
  const lines = [
    `# GRIT Red-Pen Revision Sheet — ${title}`,
    `JEE Score: ${calculateJeeScore(answers)} / ${questions.length * 4} | Items to revise: ${items.length}`,
    '',
  ];
  items.forEach((q, i) => {
    const ch = chMap[q.ch];
    const a = answers[q.id];
    const status = !a
      ? 'SKIPPED'
      : !a.correct
      ? `WRONG${a.tag ? ' [' + a.tag + ']' : ''}`
      : a.slow
      ? `SLOW-SOLVE (${a.timeSec}s)`
      : 'MARKED';
    lines.push(`${i + 1}. **[${q.id} · ${ch ? ch.short : q.ch} · ${q.box}]** (${status})`);
    lines.push(`   - **Red-Pen:** ${getDisplayRedPen(q)}`);
    if (ch) {
      lines.push(`   - **Watch:** https://www.youtube.com/watch?v=${ch.videoId}&t=${q.ts}s`);
    }
  });
  return lines.join('\n');
}

export function sanitizeCsvOrId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function formatRelativeDate(ms?: number): string {
  if (!ms || !Number.isFinite(ms)) return 'Just now';
  const d = new Date(ms);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function hasAnyProgress(progress: StudentProgress): boolean {
  return (
    Object.keys(progress.mastered).length > 0 ||
    Object.keys(progress.weak).length > 0 ||
    Object.keys(progress.history).length > 0
  );
}

/**
 * Returns a complete, untruncated Red-Pen rule. Older extracted HTML entries
 * clipped `redPen` at ~120 chars mid-word; when `exp` starts with `redPen`
 * and is longer, display the full `exp` sentence instead.
 */
export function getDisplayRedPen(q: Pick<Question, 'redPen' | 'exp'>): string {
  const rp = (q.redPen || '').trim();
  const exp = (q.exp || '').trim();
  if (!rp) return exp;
  if (exp.length > rp.length && exp.startsWith(rp)) return exp;
  return rp;
}

