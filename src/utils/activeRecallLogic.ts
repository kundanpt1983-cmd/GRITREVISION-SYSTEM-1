import { ALL_QUESTIONS, CH_MAP, CHAPTERS } from '../data/questionBank';
import { FORMULA_SHEET_LIST, type FormulaItem } from '../data/formulaSheets';
import type { ChapterId, Question, StudentNote, StudentProgress, StudentStats, StudyStreak } from '../types/grit';

export type NextBestActionId =
  | 'streak_protect'
  | 'due_today'
  | 'weak_bank'
  | 'lowest_chapter'
  | 'last_48'
  | 'warmup'
  | 'nta_paper';

export interface NextBestAction {
  id: NextBestActionId;
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  chapterId?: ChapterId;
  metric?: string;
  tone: 'amber' | 'sigt' | 'err' | 'chem' | 'ok';
}

export function pickNextBestAction(input: {
  progress: StudentProgress;
  stats: StudentStats;
  streak: StudyStreak;
  dailyGoal: number;
  warmupDoneToday: boolean;
  daysLeft: number | null;
}): NextBestAction {
  const { progress, stats, streak, dailyGoal, warmupDoneToday, daysLeft } = input;
  const remaining = Math.max(0, dailyGoal - streak.todayCount);

  if (daysLeft !== null && daysLeft >= 0 && daysLeft <= 2) {
    return {
      id: 'last_48',
      badge: daysLeft === 0 ? 'EXAM DAY' : `${daysLeft}D LEFT`,
      title: 'Open Last-48-Hours Revision Bundle',
      description: 'Focus strictly on Red-Pen traps, core formulas, and your personal weak items — skip fresh long mocks.',
      ctaLabel: 'Open 48-Hr Bundle',
      metric: `${stats.weakCount} weak`,
      tone: 'err',
    };
  }

  if (streak.current > 0 && remaining > 0) {
    return {
      id: 'streak_protect',
      badge: `${streak.current}-DAY STREAK`,
      title: `Solve ${remaining} more ${remaining === 1 ? 'question' : 'questions'} to lock today’s streak`,
      description: 'A quick warmup keeps your daily momentum alive before midnight.',
      ctaLabel: warmupDoneToday ? 'Start Due / Quick Mix' : 'Start 5-Q Warmup',
      metric: `${streak.todayCount}/${dailyGoal} Qs`,
      tone: 'amber',
    };
  }

  if (stats.weakCount >= 3) {
    return {
      id: 'weak_bank',
      badge: 'HIGHEST ROI',
      title: `Clear ${stats.weakCount} Weak Bank items`,
      description: 'Re-solving past mistakes twice in a row recovers more marks than starting a random chapter.',
      ctaLabel: 'Drill Weak Bank',
      metric: `${stats.weakCount} queued`,
      tone: 'err',
    };
  }

  if (stats.dueCount >= 1) {
    return {
      id: 'due_today',
      badge: 'SPACED REVIEW',
      title: `Review ${stats.dueCount} scheduled ${stats.dueCount === 1 ? 'item' : 'items'}`,
      description: 'Lock formulas and exceptions into long-term memory right before the forgetting curve dips.',
      ctaLabel: 'Start Due Today',
      metric: `${stats.dueCount} due`,
      tone: 'chem',
    };
  }

  // Find lowest-mastery chapter with at least 1 question
  let lowestCh: { id: ChapterId; name: string; pct: number; total: number } | null = null;
  for (const ch of CHAPTERS) {
    const qs = ALL_QUESTIONS.filter((q) => q.ch === ch.id);
    if (!qs.length) continue;
    const mastered = qs.filter((q) => progress.mastered[q.id]).length;
    const pct = Math.round((mastered / qs.length) * 100);
    if (!lowestCh || pct < lowestCh.pct) {
      lowestCh = { id: ch.id, name: ch.short, pct, total: qs.length };
    }
  }

  if (!warmupDoneToday) {
    return {
      id: 'warmup',
      badge: 'DAILY START',
      title: 'Take today’s 5-Question Warmup',
      description: lowestCh
        ? `Takes under 3 minutes across all ${CHAPTERS.length} chapters. Up next to build: ${lowestCh.name} (${lowestCh.pct}% mastered).`
        : 'Five fresh cross-chapter recall questions to warm up in under 3 minutes.',
      ctaLabel: 'Start Warmup',
      metric: '5 Qs',
      tone: 'sigt',
    };
  }

  if (lowestCh && lowestCh.pct < 85) {
    return {
      id: 'lowest_chapter',
      badge: 'NEXT CHAPTER',
      title: `Push ${lowestCh.name} past ${Math.min(100, lowestCh.pct + 20)}%`,
      description: `Currently ${lowestCh.pct}% mastered across ${lowestCh.total} MCQs — great place to pick up fast marks.`,
      ctaLabel: `Sprint ${lowestCh.name}`,
      chapterId: lowestCh.id,
      metric: `${lowestCh.pct}%`,
      tone: 'chem',
    };
  }

  return {
    id: 'nta_paper',
    badge: 'MOCK READY',
    title: 'Test exam stamina with NTA Paper (100M)',
    description: '60-minute JEE Main pattern: 20 Section A MCQs + 10 Section B numericals (attempt best 5).',
    ctaLabel: 'Start NTA Paper',
    metric: '100 marks',
    tone: 'ok',
  };
}

/* ── Ordering Puzzle evaluation ───────────────────────── */
export interface OrderEvaluation {
  correctPositions: boolean[];
  exactMatch: boolean;
  correctCount: number;
  total: number;
}

export function evaluateOrderAttempt(
  attemptIds: string[],
  correctIds: string[]
): OrderEvaluation {
  const total = correctIds.length;
  const correctPositions = correctIds.map((id, i) => attemptIds[i] === id);
  const correctCount = correctPositions.filter(Boolean).length;
  return {
    correctPositions,
    exactMatch: total > 0 && correctCount === total && attemptIds.length === total,
    correctCount,
    total,
  };
}

export function moveOrderItem<T>(list: T[], fromIdx: number, toIdx: number): T[] {
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= list.length || toIdx >= list.length) {
    return list;
  }
  const next = [...list];
  const [item] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, item);
  return next;
}

export function scrambleOrderIds(ids: string[], seed: number): string[] {
  if (ids.length <= 1) return [...ids];
  const copy = [...ids];
  let s = (seed + 1) * 2654435761;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  // Guarantee not already solved on first load
  if (copy.every((id, i) => id === ids[i])) {
    [copy[0], copy[copy.length - 1]] = [copy[copy.length - 1], copy[0]];
  }
  return copy;
}

/* ── Wrong Notes → Spaced Flashcards (SM-2-lite) ──────── */
export interface SrsCardState {
  intervalDays: number;
  ease: number;
  reps: number;
  nextDueMs: number;
  lastRating: 'again' | 'hard' | 'easy';
}

export type SrsMap = Record<string, SrsCardState>;

const SRS_STORAGE_KEY = 'grit_flashcard_srs_v1';
const DAY_MS = 86_400_000;

export function loadFlashcardSrs(): SrsMap {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(SRS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SrsMap) : {};
  } catch {
    return {};
  }
}

export function saveFlashcardSrs(map: SrsMap): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(SRS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function rateSrsCard(
  prev: SrsCardState | undefined,
  rating: 'again' | 'hard' | 'easy',
  nowMs: number = Date.now()
): SrsCardState {
  const ease = prev?.ease ?? 2.3;
  const reps = prev?.reps ?? 0;
  const prevInterval = prev?.intervalDays ?? 1;

  if (rating === 'again') {
    return {
      intervalDays: 0,
      ease: Math.max(1.3, Number((ease - 0.2).toFixed(2))),
      reps: 0,
      nextDueMs: nowMs + 10 * 60_000, // 10 min retry
      lastRating: 'again',
    };
  }
  if (rating === 'hard') {
    const intervalDays = reps === 0 ? 1 : Math.max(2, Math.round(prevInterval * 1.4));
    return {
      intervalDays,
      ease: Math.max(1.3, Number((ease - 0.05).toFixed(2))),
      reps: reps + 1,
      nextDueMs: nowMs + intervalDays * DAY_MS,
      lastRating: 'hard',
    };
  }
  // easy
  const intervalDays = reps === 0 ? 3 : Math.max(4, Math.round(prevInterval * ease));
  return {
    intervalDays,
    ease: Math.min(3.0, Number((ease + 0.12).toFixed(2))),
    reps: reps + 1,
    nextDueMs: nowMs + intervalDays * DAY_MS,
    lastRating: 'easy',
  };
}

export interface WrongNoteCard {
  id: string;
  question: Question;
  source: 'note' | 'weak' | 'both';
  personalNote: string;
  isDue: boolean;
  srs?: SrsCardState;
}

export function buildWrongNoteCards(
  progress: StudentProgress,
  notes: Record<string, StudentNote>,
  srsMap: SrsMap,
  allQuestions: Question[] = ALL_QUESTIONS,
  nowMs: number = Date.now()
): WrongNoteCard[] {
  const qById = new Map<string, Question>();
  for (const q of allQuestions) qById.set(q.id, q);

  const ids = new Set<string>([
    ...Object.keys(progress.weak || {}),
    ...Object.keys(notes || {}),
  ]);

  const cards: WrongNoteCard[] = [];
  for (const id of ids) {
    const q = qById.get(id);
    if (!q) continue;
    const isWeak = Boolean(progress.weak[id]);
    const noteObj = notes[id];
    const hasNote = Boolean(noteObj && noteObj.note.trim().length > 0);
    if (!isWeak && !hasNote) continue;
    const srs = srsMap[id];
    const isDue = !srs || srs.nextDueMs <= nowMs;
    cards.push({
      id,
      question: q,
      source: isWeak && hasNote ? 'both' : hasNote ? 'note' : 'weak',
      personalNote: noteObj?.note?.trim() || '',
      isDue,
      srs,
    });
  }

  return cards.sort((a, b) => {
    if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
    const rank = { both: 0, weak: 1, note: 2 };
    return rank[a.source] - rank[b.source];
  });
}

/* ── Last-48-Hours Revision Bundle ────────────────────── */
export interface Last48FormulaItem {
  id: string;
  chapterId: ChapterId;
  chapterShort: string;
  item: FormulaItem;
}

export interface Last48HoursBundle {
  traps: Question[];
  formulas: Last48FormulaItem[];
  weakQuestions: Question[];
  stats: {
    trapCount: number;
    formulaCount: number;
    weakCount: number;
    chapterCount: number;
  };
}

export function buildLast48HoursBundle(
  progress: StudentProgress,
  allQuestions: Question[] = ALL_QUESTIONS
): Last48HoursBundle {
  // Prioritize weak traps first, then NTA traps evenly across chapters
  const weakQuestions = allQuestions.filter((q) => Boolean(progress.weak[q.id]));
  const weakIds = new Set(weakQuestions.map((q) => q.id));

  const ntaPool = allQuestions.filter(
    (q) => q.redPen && q.redPen.trim().length >= 12 && (q.style === 'nta' || weakIds.has(q.id))
  );

  const perChapter = new Map<ChapterId, number>();
  const traps: Question[] = [];
  for (const q of [...weakQuestions.filter((x) => x.redPen), ...ntaPool]) {
    if (traps.some((t) => t.id === q.id)) continue;
    const count = perChapter.get(q.ch) ?? 0;
    if (count >= 2 && !weakIds.has(q.id)) continue;
    traps.push(q);
    perChapter.set(q.ch, count + 1);
    if (traps.length >= 28) break;
  }

  // Pick top 2 highest-yield formulas per chapter sheet
  const formulas: Last48FormulaItem[] = [];
  for (const sheet of FORMULA_SHEET_LIST) {
    const chShort = CH_MAP[sheet.ch]?.short ?? sheet.title;
    for (const f of sheet.formulas.slice(0, 2)) {
      formulas.push({
        id: `${sheet.ch}-${f.id}`,
        chapterId: sheet.ch,
        chapterShort: chShort,
        item: f,
      });
    }
  }

  return {
    traps,
    formulas,
    weakQuestions,
    stats: {
      trapCount: traps.length,
      formulaCount: formulas.length,
      weakCount: weakQuestions.length,
      chapterCount: FORMULA_SHEET_LIST.length,
    },
  };
}
