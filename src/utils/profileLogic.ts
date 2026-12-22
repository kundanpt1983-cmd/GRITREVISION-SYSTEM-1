/**
 * Pure domain logic for student profiles, completion meter, daily question
 * streaks, exam countdowns, admin CSV export sanitization, and avatar helpers.
 */

import type {
  StudentClass,
  StudentDetails,
  StudentProfile,
  StudyStreak,
  TargetExam,
} from '../types/grit';

import { normalizeBatchCode } from './examLogic';
import { MAX_SAFE_MARKS } from './gritLogic';

export const ADMIN_EMAIL = 'kundanpt1983@gmail.com';

export const STUDENT_CLASSES: Exclude<StudentClass, ''>[] = ['11th', '12th', 'Dropper'];
export const TARGET_EXAMS: Exclude<TargetExam, ''>[] = ['JEE Main', 'JEE Advanced', 'NEET'];
export const ATTEMPT_YEARS: string[] = ['2026', '2027', '2028'];
export const ATTEMPT_SESSIONS: string[] = [
  'January Session',
  'April Session',
  'May Exam',
  'Both Attempts',
];

export const CUSTOM_AVATAR_IDS = [
  'beaker',
  'atom',
  'benzene',
  'flask',
  'flame',
  'crystal',
  'wave',
  'orbit',
] as const;

export type CustomAvatarId = (typeof CUSTOM_AVATAR_IDS)[number];

export function isAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === ADMIN_EMAIL;
}

export function createDefaultStudentDetails(
  defaultExamDate: string = '',
  defaultDailyGoal: number = 30
): StudentDetails {
  return {
    nickname: '',
    studentClass: '',
    targetExam: '',
    attemptYear: '2027',
    attemptSession: 'January Session',
    examDate: defaultExamDate,
    coaching: '',
    batchCode: '',
    dailyGoal: Math.min(200, Math.max(5, Math.round(defaultDailyGoal || 30))),
    targetScore: 24,
    bio: '',
  };
}

export function createEmptyStreak(): StudyStreak {
  return {
    current: 0,
    longest: 0,
    lastActiveDate: '',
    todayCount: 0,
    todayDate: '',
  };
}

export function clampStudentDetails(raw: Partial<StudentDetails> | undefined): StudentDetails {
  const base = createDefaultStudentDetails();
  const d = { ...base, ...(raw || {}) };
  const validClass: StudentClass =
    d.studentClass === '11th' || d.studentClass === '12th' || d.studentClass === 'Dropper'
      ? d.studentClass
      : '';
  const validExam: TargetExam =
    d.targetExam === 'JEE Main' || d.targetExam === 'JEE Advanced' || d.targetExam === 'NEET'
      ? d.targetExam
      : '';
  const examDate = typeof d.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.examDate.trim())
    ? d.examDate.trim()
    : '';
  return {
    nickname: String(d.nickname || '').trim().slice(0, 40),
    studentClass: validClass,
    targetExam: validExam,
    attemptYear: String(d.attemptYear || '').trim().slice(0, 8),
    attemptSession: String(d.attemptSession || '').trim().slice(0, 40),
    examDate,
    coaching: String(d.coaching || '').trim().slice(0, 100),
    batchCode: normalizeBatchCode(d.batchCode || ''),
    dailyGoal: Math.min(200, Math.max(5, Math.round(Number(d.dailyGoal) || 30))),
    targetScore: Math.min(MAX_SAFE_MARKS, Math.max(4, Math.round(Number(d.targetScore) || 24))),
    bio: String(d.bio || '').trim().slice(0, 240),
  };
}

export function clampStreak(raw: Partial<StudyStreak> | undefined): StudyStreak {
  const base = createEmptyStreak();
  const s = { ...base, ...(raw || {}) };
  const safeDate = (v: unknown) =>
    typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : '';
  return {
    current: Math.min(3650, Math.max(0, Math.round(Number(s.current) || 0))),
    longest: Math.min(3650, Math.max(0, Math.round(Number(s.longest) || 0))),
    lastActiveDate: safeDate(s.lastActiveDate),
    todayCount: Math.min(5000, Math.max(0, Math.round(Number(s.todayCount) || 0))),
    todayDate: safeDate(s.todayDate),
  };
}

/**
 * Returns local calendar date formatted as YYYY-MM-DD.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDayDiff(fromDateKey: string, toDateKey: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fromDateKey) || !/^\d{4}-\d{2}-\d{2}$/.test(toDateKey)) {
    return 9999;
  }
  const [fy, fm, fd] = fromDateKey.split('-').map(Number);
  const [ty, tm, td] = toDateKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

/**
 * Pure transition: increments today's answered MCQ count and updates the active
 * and longest daily study streaks when the student hits their dailyGoal.
 */
export function recordDailyActivity(
  streak: StudyStreak,
  dailyGoal: number,
  todayKey: string = getLocalDateKey()
): StudyStreak {
  const safe = clampStreak(streak);
  const goal = Math.min(200, Math.max(5, Math.round(dailyGoal || 30)));
  const todayCount = safe.todayDate === todayKey ? safe.todayCount + 1 : 1;

  let current = safe.current;
  let longest = safe.longest;
  let lastActiveDate = safe.lastActiveDate;

  // Reset broken streak display if user missed yesterday
  if (lastActiveDate && getDayDiff(lastActiveDate, todayKey) > 1) {
    current = 0;
  }

  // Mark today as active when dailyGoal is crossed (or first question if already active today)
  if (todayCount >= goal && lastActiveDate !== todayKey) {
    if (lastActiveDate && getDayDiff(lastActiveDate, todayKey) === 1) {
      current += 1;
    } else {
      current = 1;
    }
    lastActiveDate = todayKey;
    if (current > longest) longest = current;
  }

  return {
    current,
    longest,
    lastActiveDate,
    todayCount: Math.min(5000, todayCount),
    todayDate: todayKey,
  };
}

/**
 * Returns effective today count and live streak value accounting for date rollover.
 */
export function getEffectiveStreak(
  streak: StudyStreak,
  todayKey: string = getLocalDateKey()
): { todayCount: number; current: number; longest: number } {
  const safe = clampStreak(streak);
  const todayCount = safe.todayDate === todayKey ? safe.todayCount : 0;
  const gap = safe.lastActiveDate ? getDayDiff(safe.lastActiveDate, todayKey) : 9999;
  const current = gap <= 1 ? safe.current : 0;
  return { todayCount, current, longest: safe.longest };
}

/**
 * Computes profile completion percentage (0..100) across the core profile fields.
 */
export function calculateProfileCompletion(
  displayName: string,
  photoURL: string,
  details: StudentDetails
): { percent: number; missing: string[] } {
  const checks: [string, boolean][] = [
    ['Full name', Boolean(displayName.trim())],
    ['Nickname', Boolean(details.nickname.trim())],
    ['Avatar', Boolean(photoURL.trim())],
    ['Class', Boolean(details.studentClass)],
    ['Target exam', Boolean(details.targetExam)],
    ['Attempt year', Boolean(details.attemptYear.trim())],
    ['Exam date', Boolean(details.examDate.trim())],
    ['Coaching / school', Boolean(details.coaching.trim())],
    ['Study bio', Boolean(details.bio.trim())],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  const missing = checks.filter(([, ok]) => !ok).map(([label]) => label);
  return {
    percent: Math.round((done / checks.length) * 100),
    missing,
  };
}

/**
 * Checks minimum mandatory fields required to finish onboarding.
 */
export function isOnboardingReady(displayName: string, details: StudentDetails): boolean {
  return Boolean(
    displayName.trim().length >= 2 &&
      details.studentClass &&
      details.targetExam &&
      details.attemptYear.trim()
  );
}

/**
 * Returns days remaining until target exam date (null if unset/invalid).
 */
export function getExamCountdownDays(
  examDate: string,
  todayKey: string = getLocalDateKey()
): number | null {
  if (!examDate || !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) return null;
  return getDayDiff(todayKey, examDate);
}

/**
 * Escapes CSV cell values safely and neutralizes Excel formula injection
 * (`=`, `+`, `-`, `@`, tab, CR).
 */
export function escapeCsvCell(value: unknown): string {
  let str = String(value == null ? '' : value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildStudentsCsv(students: StudentProfile[]): string {
  const headers = [
    'Name',
    'Nickname',
    'Email',
    'Class',
    'Target Exam',
    'Attempt Year',
    'Session',
    'Exam Date',
    'Coaching / School',
    'Batch Code',
    'Profile Complete',
    'Mastered',
    `Safe Marks (${MAX_SAFE_MARKS})`,
    'Target Marks',
    'Weak Count',
    'Sprints',
    'Current Streak',
    'Longest Streak',
    'Daily Goal',
    'Today Count',
  ];
  const rows = students.map((s) => {
    const d = s.studentProfile;
    const eff = getEffectiveStreak(s.streak);
    const completion = calculateProfileCompletion(s.displayName, s.photoURL, d);
    return [
      s.displayName,
      d.nickname,
      s.email,
      d.studentClass,
      d.targetExam,
      d.attemptYear,
      d.attemptSession,
      d.examDate,
      d.coaching,
      d.batchCode,
      `${completion.percent}%`,
      s.stats.masteredCount,
      s.stats.safeMarks,
      d.targetScore,
      s.stats.weakCount,
      s.stats.totalSprints,
      eff.current,
      eff.longest,
      d.dailyGoal,
      eff.todayCount,
    ]
      .map(escapeCsvCell)
      .join(',');
  });
  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}
