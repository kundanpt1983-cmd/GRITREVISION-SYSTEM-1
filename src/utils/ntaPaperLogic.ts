import type { ChapterId, Question } from '../types/grit';
import { shuffleArray } from './gritLogic';

export const NTA_SECTION_A_COUNT = 20;
export const NTA_SECTION_B_TOTAL = 10;
export const NTA_SECTION_B_MAX_ATTEMPT = 5;
export const NTA_TOTAL_MARKS = (NTA_SECTION_A_COUNT + NTA_SECTION_B_MAX_ATTEMPT) * 4; // 100
export const NTA_DURATION_SEC = 60 * 60; // 60 minutes

export interface NtaPaper {
  sectionA: Question[];
  sectionB: Question[];
}

export interface NtaPaperScore {
  sectionAScore: number;
  sectionARight: number;
  sectionAWrong: number;
  sectionASkipped: number;
  sectionBScore: number;
  sectionBRight: number;
  sectionBWrong: number;
  sectionBSkipped: number;
  sectionBAttempted: number;
  totalScore: number;
  maxScore: number;
  accuracy: number;
  percentileBand: string;
}

/**
 * Generates an authentic JEE Main Chemistry paper:
 * - Section A: 20 balanced MCQs across Physical (7), Inorganic (6), Organic (7)
 * - Section B: 10 Numerical-value questions (attempt any 5)
 */
export function buildNtaPaper(
  allMcqs: Question[],
  numericPool: Question[],
  subjectMap: Record<ChapterId, 'physical' | 'inorganic' | 'organic'>,
  seedShuffle: <T>(arr: T[]) => T[] = shuffleArray
): NtaPaper {
  const mcqOnly = allMcqs.filter((q) => !q.qType || q.qType === 'mcq');
  const phy = seedShuffle(mcqOnly.filter((q) => subjectMap[q.ch] === 'physical'));
  const inorg = seedShuffle(mcqOnly.filter((q) => subjectMap[q.ch] === 'inorganic'));
  const org = seedShuffle(mcqOnly.filter((q) => subjectMap[q.ch] === 'organic'));

  const pickUnique = (pool: Question[], count: number, used: Set<string>): Question[] => {
    const out: Question[] = [];
    for (const q of pool) {
      if (out.length >= count) break;
      if (used.has(q.id)) continue;
      used.add(q.id);
      out.push(q);
    }
    return out;
  };

  const used = new Set<string>();
  const sectionA: Question[] = [
    ...pickUnique(phy, 7, used),
    ...pickUnique(inorg, 6, used),
    ...pickUnique(org, 7, used),
  ];

  // Top up if any subject pool was smaller than target
  if (sectionA.length < NTA_SECTION_A_COUNT) {
    const rest = seedShuffle(mcqOnly.filter((q) => !used.has(q.id)));
    sectionA.push(...pickUnique(rest, NTA_SECTION_A_COUNT - sectionA.length, used));
  }

  const sectionB = seedShuffle(numericPool).slice(0, NTA_SECTION_B_TOTAL);

  return {
    sectionA: sectionA.slice(0, NTA_SECTION_A_COUNT),
    sectionB,
  };
}

export function isNumericAnswerCorrect(q: Question, rawInput: string): boolean {
  const trimmed = rawInput.trim();
  if (!trimmed) return false;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) return false;
  if (typeof q.numericAns !== 'number' || !Number.isFinite(q.numericAns)) return false;
  const tol = typeof q.numericTolerance === 'number' && q.numericTolerance >= 0 ? q.numericTolerance : 0.05;
  return Math.abs(parsed - q.numericAns) <= tol;
}

export function estimateChemistryPercentile(scoreOutOf100: number): string {
  if (scoreOutOf100 >= 88) return '99.5 – 99.9+';
  if (scoreOutOf100 >= 76) return '98.5 – 99.4';
  if (scoreOutOf100 >= 64) return '96.5 – 98.4';
  if (scoreOutOf100 >= 52) return '93.0 – 96.4';
  if (scoreOutOf100 >= 40) return '88.0 – 92.9';
  if (scoreOutOf100 >= 28) return '78.0 – 87.9';
  if (scoreOutOf100 >= 16) return '62.0 – 77.9';
  return '< 62 (Focus on Weak Bank & Switchboards)';
}

/**
 * Scores a full NTA paper (+4 correct, -1 wrong, 0 unattempted).
 * Section B counts at most the first 5 non-empty responses.
 */
export function scoreNtaPaper(
  paper: NtaPaper,
  sectionAAnswers: Record<string, number>,
  sectionBAnswers: Record<string, string>
): NtaPaperScore {
  let sectionARight = 0;
  let sectionAWrong = 0;
  let sectionASkipped = 0;

  for (const q of paper.sectionA) {
    const pick = sectionAAnswers[q.id];
    if (pick === undefined || pick === null) {
      sectionASkipped += 1;
    } else if (pick === q.ans) {
      sectionARight += 1;
    } else {
      sectionAWrong += 1;
    }
  }

  let sectionBRight = 0;
  let sectionBWrong = 0;
  let sectionBAttempted = 0;

  for (const q of paper.sectionB) {
    const raw = (sectionBAnswers[q.id] ?? '').trim();
    if (!raw) continue;
    if (sectionBAttempted >= NTA_SECTION_B_MAX_ATTEMPT) continue;
    sectionBAttempted += 1;
    if (isNumericAnswerCorrect(q, raw)) {
      sectionBRight += 1;
    } else {
      sectionBWrong += 1;
    }
  }

  const sectionBSkipped = Math.max(0, NTA_SECTION_B_MAX_ATTEMPT - sectionBAttempted);
  const sectionAScore = sectionARight * 4 - sectionAWrong;
  const sectionBScore = sectionBRight * 4 - sectionBWrong;
  const totalScore = sectionAScore + sectionBScore;
  const totalAttempted = sectionARight + sectionAWrong + sectionBAttempted;
  const totalRight = sectionARight + sectionBRight;

  return {
    sectionAScore,
    sectionARight,
    sectionAWrong,
    sectionASkipped,
    sectionBScore,
    sectionBRight,
    sectionBWrong,
    sectionBSkipped,
    sectionBAttempted,
    totalScore,
    maxScore: NTA_TOTAL_MARKS,
    accuracy: totalAttempted > 0 ? Math.round((totalRight / totalAttempted) * 100) : 0,
    percentileBand: estimateChemistryPercentile(totalScore),
  };
}
