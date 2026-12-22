import type {
  ActiveSession,
  Question,
  SerializedSession,
  SprintRecord,
  StudentNote,
  StudentProgress,
  StudentStats,
  StudyStreak,
} from '../types/grit';
import { getLocalDateKey } from './profileLogic';

export function getCurrentWeekKey(now: Date = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministically picks 5 Daily Warmup MCQs for a given YYYY-MM-DD key
 * so every student worldwide sees the exact same 5-question challenge each day.
 */
export function getDailyWarmupQuestions(
  allQuestions: Question[],
  dateKey: string = getLocalDateKey()
): Question[] {
  if (allQuestions.length <= 5) return [...allQuestions];
  const rng = createRng(hashSeed(`grit_warmup_${dateKey}`));
  const pool = [...allQuestions];

  // Deterministic Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  // Prefer 5 distinct chapters first for broad recall
  const chosen: Question[] = [];
  const usedChapters = new Set<string>();
  for (const q of pool) {
    if (chosen.length >= 5) break;
    if (!usedChapters.has(q.ch)) {
      chosen.push(q);
      usedChapters.add(q.ch);
    }
  }
  for (const q of pool) {
    if (chosen.length >= 5) break;
    if (!chosen.some((c) => c.id === q.id)) chosen.push(q);
  }
  return chosen;
}

export interface MistakeTagCount {
  tag: string;
  count: number;
  pct: number;
}

export const KNOWN_MISTAKE_TAGS = [
  'Sign Flip',
  'Formula Trap',
  'Graph Read',
  'Silly Read',
  'Concept Gap',
] as const;

export function computeMistakeBreakdown(weak: StudentProgress['weak']): MistakeTagCount[] {
  const counts: Record<string, number> = {};
  for (const t of KNOWN_MISTAKE_TAGS) counts[t] = 0;

  let total = 0;
  for (const entry of Object.values(weak)) {
    const raw = (entry.tag || 'Concept Gap').trim() || 'Concept Gap';
    counts[raw] = (counts[raw] || 0) + 1;
    total += 1;
  }

  return Object.entries(counts)
    .map(([tag, count]) => ({
      tag,
      count,
      pct: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export interface MilestoneBadge {
  id: string;
  title: string;
  desc: string;
  unlocked: boolean;
  progressText: string;
  tone: 'sigt' | 'ok' | 'chem' | 'ink';
}

export function computeMilestones(params: {
  stats: StudentStats;
  streak: StudyStreak;
  progress: StudentProgress;
  sprints: SprintRecord[];
  notes: Record<string, StudentNote>;
  dailyGoal: number;
  allQuestions: Question[];
}): MilestoneBadge[] {
  const { stats, streak, progress, sprints, notes, dailyGoal, allQuestions } = params;
  const totalQ = allQuestions.length || 1168;
  const ntaIds = new Set(allQuestions.filter((q) => q.style === 'nta').map((q) => q.id));
  const svgIds = new Set(allQuestions.filter((q) => Boolean(q.svg)).map((q) => q.id));

  let masteredNta = 0;
  let masteredSvg = 0;
  for (const id of Object.keys(progress.mastered)) {
    if (ntaIds.has(id)) masteredNta += 1;
    if (svgIds.has(id)) masteredSvg += 1;
  }

  const totalSprints = Math.max(stats.totalSprints, sprints.length);
  const noteCount = Object.keys(notes).length;
  const bestStreak = Math.max(streak.current, streak.longest);

  return [
    {
      id: 'first_sprint',
      title: 'First Sprint',
      desc: 'Finish your first revision sprint.',
      unlocked: totalSprints >= 1,
      progressText: `${Math.min(1, totalSprints)}/1`,
      tone: 'ink',
    },
    {
      id: 'daily_hit',
      title: 'Daily Target Hit',
      desc: `Reach today's ${dailyGoal}-question goal.`,
      unlocked: streak.todayCount >= dailyGoal || bestStreak >= 1,
      progressText: `${Math.min(dailyGoal, streak.todayCount)}/${dailyGoal}`,
      tone: 'sigt',
    },
    {
      id: 'streak_3',
      title: '3-Day Rhythm',
      desc: 'Keep a study streak going for 3 days.',
      unlocked: bestStreak >= 3,
      progressText: `${Math.min(3, bestStreak)}/3d`,
      tone: 'sigt',
    },
    {
      id: 'streak_7',
      title: '7-Day Discipline',
      desc: 'Hit your daily target for a full week.',
      unlocked: bestStreak >= 7,
      progressText: `${Math.min(7, bestStreak)}/7d`,
      tone: 'sigt',
    },
    {
      id: 'graph_reader',
      title: 'Graph Reader',
      desc: 'Master 10 questions with diagrams.',
      unlocked: masteredSvg >= 10,
      progressText: `${Math.min(10, masteredSvg)}/10`,
      tone: 'chem',
    },
    {
      id: 'trap_hunter',
      title: 'NTA Trap Hunter',
      desc: 'Master 15 NTA-style trap questions.',
      unlocked: masteredNta >= 15,
      progressText: `${Math.min(15, masteredNta)}/15`,
      tone: 'chem',
    },
    {
      id: 'note_keeper',
      title: 'Note Keeper',
      desc: 'Bookmark an MCQ with a personal note.',
      unlocked: noteCount >= 1,
      progressText: `${Math.min(1, noteCount)}/1`,
      tone: 'ok',
    },
    {
      id: 'century',
      title: 'Century Club',
      desc: 'Master 100 Chemistry MCQs.',
      unlocked: stats.masteredCount >= 100,
      progressText: `${Math.min(100, stats.masteredCount)}/100`,
      tone: 'ok',
    },
    {
      id: 'halfway',
      title: 'Halfway Vault',
      desc: `Master ${Math.ceil(totalQ / 2)} out of ${totalQ} MCQs.`,
      unlocked: stats.masteredCount >= Math.ceil(totalQ / 2),
      progressText: `${Math.min(Math.ceil(totalQ / 2), stats.masteredCount)}/${Math.ceil(totalQ / 2)}`,
      tone: 'ok',
    },
    {
      id: 'full_vault',
      title: 'Full Vault',
      desc: `Master all ${totalQ} MCQs across Physical, Inorganic & Organic chapters.`,
      unlocked: stats.masteredCount >= totalQ,
      progressText: `${Math.min(totalQ, stats.masteredCount)}/${totalQ}`,
      tone: 'ok',
    },
  ];
}

export interface TrendPoint {
  label: string;
  accuracy: number;
  jeeScore: number;
  avgPaceSec: number;
}

export function computeSprintTrend(sprints: SprintRecord[], maxPoints: number = 12): TrendPoint[] {
  const ordered = [...sprints]
    .sort((a, b) => (a.completedAtMs || 0) - (b.completedAtMs || 0))
    .slice(-maxPoints);

  return ordered.map((s, idx) => ({
    label: `#${idx + 1}`,
    accuracy: Math.min(100, Math.max(0, Math.round(s.accuracy || 0))),
    jeeScore: Math.round(s.jeeScore || 0),
    avgPaceSec: Math.max(0, Math.round(s.avgPaceSec || 0)),
  }));
}

export function serializeSession(session: ActiveSession): SerializedSession {
  const eliminated: Record<string, number[]> = {};
  for (const [qid, set] of Object.entries(session.eliminated)) {
    if (set && set.size > 0) eliminated[qid] = Array.from(set);
  }
  return {
    title: session.title,
    modeId: session.modeId,
    blind: session.blind,
    ...(session.adaptive ? { adaptive: true } : {}),
    ...(session.adaptiveLevel ? { adaptiveLevel: session.adaptiveLevel } : {}),
    ...(typeof session.adaptiveStreak === 'number'
      ? { adaptiveStreak: session.adaptiveStreak }
      : {}),
    questionIds: session.questions.map((q) => q.id),
    idx: session.idx,
    answers: session.answers,
    skipped: Array.from(session.skipped),
    flagged: Array.from(session.flagged),
    eliminated,
    remainingSec: session.remainingSec,
    savedAtMs: Date.now(),
  };
}

export function deserializeSession(
  raw: unknown,
  questionMap: Map<string, Question>
): ActiveSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<SerializedSession>;
  if (!Array.isArray(s.questionIds) || s.questionIds.length === 0) return null;

  // Discard stale saved sprints older than 7 days
  if (typeof s.savedAtMs === 'number' && Date.now() - s.savedAtMs > 7 * 86400_000) {
    return null;
  }

  const questions = s.questionIds
    .map((id) => questionMap.get(String(id)))
    .filter((q): q is Question => Boolean(q));
  if (questions.length === 0) return null;

  const eliminated: Record<string, Set<number>> = {};
  if (s.eliminated && typeof s.eliminated === 'object') {
    for (const [qid, arr] of Object.entries(s.eliminated)) {
      if (Array.isArray(arr)) {
        eliminated[qid] = new Set(arr.filter((n): n is number => typeof n === 'number'));
      }
    }
  }

  const safeIdx = Math.min(questions.length - 1, Math.max(0, Math.round(Number(s.idx) || 0)));
  const validLvl =
    s.adaptiveLevel === 'easy' || s.adaptiveLevel === 'medium' || s.adaptiveLevel === 'hard'
      ? s.adaptiveLevel
      : undefined;

  return {
    title: String(s.title || 'Saved Sprint').slice(0, 120),
    modeId: String(s.modeId || 'custom').slice(0, 64),
    blind: Boolean(s.blind),
    ...(s.adaptive ? { adaptive: true } : {}),
    ...(validLvl ? { adaptiveLevel: validLvl } : {}),
    ...(typeof s.adaptiveStreak === 'number' ? { adaptiveStreak: s.adaptiveStreak } : {}),
    questions,
    idx: safeIdx,
    answers: s.answers && typeof s.answers === 'object' ? s.answers : {},
    skipped: new Set(Array.isArray(s.skipped) ? s.skipped.map(String) : []),
    flagged: new Set(Array.isArray(s.flagged) ? s.flagged.map(String) : []),
    eliminated,
    remainingSec: Math.max(30, Math.round(Number(s.remainingSec) || questions.length * 30)),
    qStartMs: Date.now(),
    paceLeft: 25,
  };
}
