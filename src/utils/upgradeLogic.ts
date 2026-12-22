/**
 * Pure, unit-tested logic for:
 * 1. Adaptive difficulty engine (CAT-style mid-test level adjustments)
 * 2. Exam-week crunch planner schedule generator
 * 3. Unified search across MCQs, Formula Sheets, and 27 Graphs
 * 4. Quick-pin Dashboard tool persistence
 * 5. Hinglish / English UI labels helper
 */

import { FORMULA_SHEET_LIST } from '../data/formulaSheets';
import { CHAPTERS } from '../data/questionBank';
import type { ChapterId, Question, StudentProgress, UiLang } from '../types/grit';

export type AdaptiveLevel = 'easy' | 'medium' | 'hard';

/**
 * Classifies a question into adaptive difficulty tiers.
 */
export function getQuestionDifficulty(q: Question): AdaptiveLevel {
  if (q.qType === 'assertion' || q.qType === 'match' || q.qType === 'numeric') return 'hard';
  if (q.style === 'nta') return 'hard';
  if (q.svg) return 'medium';
  return 'easy';
}

/**
 * Computes the next adaptive difficulty tier from the current tier and rolling streak.
 * - 2 consecutive correct answers step UP (easy -> medium -> hard)
 * - 1 wrong answer steps DOWN (hard -> medium -> easy)
 */
export function computeNextAdaptiveLevel(
  current: AdaptiveLevel,
  lastCorrect: boolean,
  consecutiveRight: number
): AdaptiveLevel {
  if (!lastCorrect) {
    if (current === 'hard') return 'medium';
    return 'easy';
  }
  if (consecutiveRight >= 2) {
    if (current === 'easy') return 'medium';
    return 'hard';
  }
  return current;
}

/**
 * Picks the next unseen question matching the target adaptive level (falling back to nearest).
 */
export function pickAdaptiveNextQuestion(
  pool: Question[],
  seenIds: Set<string>,
  targetLevel: AdaptiveLevel
): Question | null {
  const unseen = pool.filter((q) => !seenIds.has(q.id));
  if (unseen.length === 0) return null;

  const exact = unseen.filter((q) => getQuestionDifficulty(q) === targetLevel);
  if (exact.length > 0) return exact[0];

  const fallbackOrder: AdaptiveLevel[] =
    targetLevel === 'hard'
      ? ['medium', 'easy']
      : targetLevel === 'easy'
      ? ['medium', 'hard']
      : ['easy', 'hard'];

  for (const lvl of fallbackOrder) {
    const match = unseen.filter((q) => getQuestionDifficulty(q) === lvl);
    if (match.length > 0) return match[0];
  }
  return unseen[0];
}

/**
 * Permutation-safe adaptive selector: picks the best remaining question at targetLevel
 * strictly within `questions.slice(targetIdx)` and swaps it into `targetIdx`.
 * Guarantees zero duplicate questions and zero dropped questions across the entire sprint.
 */
export function placeAdaptiveQuestionAt(
  questions: Question[],
  targetIdx: number,
  targetLevel: AdaptiveLevel
): Question[] {
  if (targetIdx < 0 || targetIdx >= questions.length - 1) return questions;
  const remaining = questions.slice(targetIdx);
  const candidate = pickAdaptiveNextQuestion(remaining, new Set(), targetLevel);
  if (!candidate) return questions;
  const relIdx = remaining.findIndex((q) => q.id === candidate.id);
  if (relIdx <= 0) return questions;
  const absIdx = targetIdx + relIdx;
  const copy = [...questions];
  const temp = copy[targetIdx];
  copy[targetIdx] = copy[absIdx];
  copy[absIdx] = temp;
  return copy;
}

export interface CrunchTask {
  id: string;
  dayOffset: number; // 0 = Today
  label: string;
  focus: string;
  minutes: number;
  action: 'weak' | 'due' | 'boss' | 'structured' | 'mix60' | 'formula' | 'chapter';
  chapterId?: ChapterId;
}

/**
 * Builds a realistic, prioritized exam-week crunch schedule (up to 7 days)
 * tailored to the student's current weak bank, due count, and chapter coverage.
 */
export function buildCrunchPlan(
  progress: StudentProgress,
  allQuestions: Question[],
  daysLeft: number | null
): CrunchTask[] {
  const planDays = Math.max(3, Math.min(7, daysLeft ?? 7));
  const weakCount = Object.keys(progress.weak).length;

  // Rank chapters by lowest mastery ratio first
  const chPriority = CHAPTERS.map((ch) => {
    const qs = allQuestions.filter((q) => q.ch === ch.id);
    const done = qs.filter((q) => progress.mastered[q.id]).length;
    const ratio = qs.length ? done / qs.length : 1;
    return { ch, ratio, remaining: qs.length - done };
  }).sort((a, b) => a.ratio - b.ratio);

  const tasks: CrunchTask[] = [];
  for (let d = 0; d < planDays; d += 1) {
    if (d === 0) {
      tasks.push({
        id: `day-${d}-due`,
        dayOffset: d,
        label: weakCount > 0 ? `Clear Weak Bank (${Math.min(weakCount, 20)} Qs)` : 'Due Spaced-Repetition Review',
        focus: weakCount > 0 ? '2-streak clearance' : 'Lock 3→7→14 day memory',
        minutes: 25,
        action: weakCount > 0 ? 'weak' : 'due',
      });
      if (chPriority[0]) {
        tasks.push({
          id: `day-${d}-ch`,
          dayOffset: d,
          label: `Formula Sheet + Sprint: ${chPriority[0].ch.short}`,
          focus: `${chPriority[0].remaining} unmastered left`,
          minutes: 30,
          action: 'chapter',
          chapterId: chPriority[0].ch.id,
        });
      }
      continue;
    }

    if (d === planDays - 1) {
      tasks.push({
        id: `day-${d}-final`,
        dayOffset: d,
        label: 'Final Formula Sweep & Light Recall',
        focus: 'Zero heavy cramming — trust your Red-Pen rules',
        minutes: 30,
        action: 'formula',
      });
      tasks.push({
        id: `day-${d}-boss`,
        dayOffset: d,
        label: 'Calm NTA Trap Spot-Check',
        focus: '10 statement traps in Instant Learn mode',
        minutes: 15,
        action: 'boss',
      });
      continue;
    }

    if (d % 2 === 1) {
      const target = chPriority[Math.min(d, chPriority.length - 1)];
      tasks.push({
        id: `day-${d}-ar`,
        dayOffset: d,
        label: 'Assertion–Reason & Match Drill',
        focus: 'High-yield JEE / NEET structured formats',
        minutes: 25,
        action: 'structured',
      });
      if (target) {
        tasks.push({
          id: `day-${d}-ch`,
          dayOffset: d,
          label: `Targeted Sprint: ${target.ch.name}`,
          focus: `${Math.round(target.ratio * 100)}% mastered`,
          minutes: 35,
          action: 'chapter',
          chapterId: target.ch.id,
        });
      }
    } else {
      tasks.push({
        id: `day-${d}-mix`,
        dayOffset: d,
        label: 'Full-Syllabus 60-Q Timed Mock',
        focus: 'Simulate real exam pressure + pace check',
        minutes: 45,
        action: 'mix60',
      });
      tasks.push({
        id: `day-${d}-weak`,
        dayOffset: d,
        label: 'Post-Mock Weak Bank Cleanup',
        focus: 'Fix calculation & sign-flip mistakes immediately',
        minutes: 20,
        action: 'weak',
      });
    }
  }
  return tasks;
}

export interface UnifiedSearchHit {
  id: string;
  kind: 'mcq' | 'formula' | 'graph';
  title: string;
  subtitle: string;
  chapterId: ChapterId;
  questionId?: string;
  svgKey?: string;
}

/**
 * Searches simultaneously across MCQs, Formula Cheat Sheets, and Graphs.
 */
export function unifiedSearch(
  query: string,
  questions: Question[],
  limitPerKind = 5
): UnifiedSearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q || q.length < 2) return [];

  const hits: UnifiedSearchHit[] = [];

  // 1. Formulas
  let fCount = 0;
  for (const sheet of FORMULA_SHEET_LIST) {
    if (fCount >= limitPerKind) break;
    for (const f of sheet.formulas) {
      if (fCount >= limitPerKind) break;
      const hay = `${sheet.title} ${f.title} ${f.variables} ${f.trap} ${f.latex}`.toLowerCase();
      if (hay.includes(q)) {
        hits.push({
          id: `f-${f.id}`,
          kind: 'formula',
          title: f.title,
          subtitle: `${sheet.title} · ${f.variables}`,
          chapterId: sheet.ch,
        });
        fCount += 1;
      }
    }
  }

  // 2. Graphs (deduped by svg key)
  const seenSvg = new Set<string>();
  let gCount = 0;
  for (const item of questions) {
    if (!item.svg || seenSvg.has(item.svg)) continue;
    if (gCount >= limitPerKind) break;
    const hay = `${item.svg.replace(/_/g, ' ')} ${item.ch} ${item.box} ${item.q}`.toLowerCase();
    if (hay.includes(q)) {
      seenSvg.add(item.svg);
      hits.push({
        id: `g-${item.svg}`,
        kind: 'graph',
        title: item.svg.replace(/_/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
        subtitle: `${item.ch.toUpperCase()} graph · ${item.box}`,
        chapterId: item.ch,
        svgKey: item.svg,
        questionId: item.id,
      });
      gCount += 1;
    }
  }

  // 3. MCQs / AR / Match / Numeric
  let qCount = 0;
  for (const item of questions) {
    if (qCount >= limitPerKind) break;
    const hay = `${item.id} ${item.q} ${item.box} ${item.redPen} ${item.ch}`.toLowerCase();
    if (hay.includes(q)) {
      hits.push({
        id: `q-${item.id}`,
        kind: 'mcq',
        title: item.q.replace(/\$/g, '').slice(0, 74) + (item.q.length > 74 ? '…' : ''),
        subtitle: `${item.id} · ${item.ch.toUpperCase()} · ${item.box}`,
        chapterId: item.ch,
        questionId: item.id,
      });
      qCount += 1;
    }
  }

  return hits;
}

export type PinnableToolId =
  | 'labs'
  | 'duel'
  | 'redpen'
  | 'insights'
  | 'adaptive'
  | 'structured'
  | 'voice'
  | 'formulas'
  | 'planner';

const PINS_KEY = 'grit_pinned_tools_v1';
const SIDEBAR_KEY = 'grit_sidebar_layout_v1';
const LANG_KEY = 'grit_ui_lang_v1';
const CRUNCH_DONE_KEY = 'grit_crunch_done_v1';
const ADAPTIVE_KEY = 'grit_adaptive_sprints_v1';

export const DEFAULT_PINNED_TOOLS: PinnableToolId[] = [
  'labs',
  'duel',
  'adaptive',
  'formulas',
];

export function loadPinnedTools(): PinnableToolId[] {
  try {
    const raw = localStorage.getItem(PINS_KEY);
    if (!raw) return DEFAULT_PINNED_TOOLS;
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return DEFAULT_PINNED_TOOLS;
    return arr.slice(0, 6) as PinnableToolId[];
  } catch {
    return DEFAULT_PINNED_TOOLS;
  }
}

export function savePinnedTools(pins: PinnableToolId[]): void {
  try {
    localStorage.setItem(PINS_KEY, JSON.stringify(pins.slice(0, 6)));
  } catch {
    // ignore storage errors
  }
}

export function loadSidebarPref(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSidebarPref(enabled: boolean): void {
  try {
    localStorage.setItem(SIDEBAR_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export function loadUiLang(): UiLang {
  try {
    return localStorage.getItem(LANG_KEY) === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function saveUiLang(lang: UiLang): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export function loadCrunchDone(): string[] {
  try {
    const raw = localStorage.getItem(CRUNCH_DONE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveCrunchDone(ids: string[]): void {
  try {
    localStorage.setItem(CRUNCH_DONE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadAdaptivePref(): boolean {
  try {
    return localStorage.getItem(ADAPTIVE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveAdaptivePref(enabled: boolean): void {
  try {
    localStorage.setItem(ADAPTIVE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore
  }
}

export const UI_COPY: Record<UiLang, Record<string, string>> = {
  en: {
    dashboardTitle: 'Chemistry Revision Dashboard',
    dashboardSub: 'Everything you need — adaptive drills, labs, battles, and formula sheets in one calm workspace.',
    dueToday: 'Due Today',
    weakBank: 'Weak Bank',
    bossTraps: 'Boss: NTA Traps',
    mix60: '60-Q Mixed Drill',
    adaptiveCat: 'Adaptive Drill',
    adaptiveSub: 'Difficulty shifts mid-test',
    structuredDrill: 'A–R & Match Mode',
    structuredSub: 'JEE/NEET structured traps',
    voiceQuiz: 'Voice Rapid-Fire',
    voiceSub: 'Hands-free oral quiz',
    formulaVault: 'Formula Sheets',
    formulaSub: 'Units, signs & traps',
    crunchPlanner: 'Crunch Planner',
    crunchSub: 'Daily exam countdown plan',
    skip: 'Skip',
    next: 'Save & Next',
    flagNext: 'Flag & Next',
    confidencePrompt: 'How sure are you?',
    submitAnswer: 'Submit',
    tipHeading: 'Exam Tip',
  },
  hi: {
    dashboardTitle: 'Chemistry Revision Dashboard',
    dashboardSub: 'Adaptive drills, labs, live battles aur formula sheets — sab ek hi calm workspace mein.',
    dueToday: 'Aaj Revise Karo',
    weakBank: 'Weak Bank (Kamzor)',
    bossTraps: 'Boss: NTA Traps',
    mix60: '60-Q Mixed Test',
    adaptiveCat: 'Adaptive Drill',
    adaptiveSub: 'Level live badalta hai',
    structuredDrill: 'A–R aur Match Mode',
    structuredSub: 'JEE/NEET trap formats',
    voiceQuiz: 'Voice Rapid-Fire',
    voiceSub: 'Sunke jawab do (hands-free)',
    formulaVault: 'Formula Sheets',
    formulaSub: 'Units, signs & traps',
    crunchPlanner: 'Exam Crunch Plan',
    crunchSub: 'Roz ka smart schedule',
    skip: 'Chhodo (Skip)',
    next: 'Save aur Agla',
    flagNext: 'Flag karke Agla',
    confidencePrompt: 'Kitna confident ho?',
    submitAnswer: 'Check Karo',
    tipHeading: 'Yaad Rakhne Ki Trick',
  },
};
