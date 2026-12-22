import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildStudentsCsv,
  calculateProfileCompletion,
  createDefaultStudentDetails,
  createEmptyStreak,
  escapeCsvCell,
  getEffectiveStreak,
  getExamCountdownDays,
  isAdminEmail,
  isOnboardingReady,
  recordDailyActivity,
} from './profileLogic.ts';
import type { StudentProfile } from '../types/grit.ts';

test('isAdminEmail matches kundanpt1983@gmail.com case-insensitively', () => {
  assert.equal(isAdminEmail('kundanpt1983@gmail.com'), true);
  assert.equal(isAdminEmail(' KUNDANPT1983@GMAIL.COM '), true);
  assert.equal(isAdminEmail('student@gmail.com'), false);
  assert.equal(isAdminEmail(''), false);
});

test('daily streak increments when hitting goal on consecutive days and resets after gap', () => {
  let s = createEmptyStreak();
  s = recordDailyActivity(s, 5, '2026-12-20');
  s = recordDailyActivity(s, 5, '2026-12-20');
  s = recordDailyActivity(s, 5, '2026-12-20');
  s = recordDailyActivity(s, 5, '2026-12-20');
  assert.equal(s.todayCount, 4);
  assert.equal(s.current, 0);

  s = recordDailyActivity(s, 5, '2026-12-20');
  assert.equal(s.todayCount, 5);
  assert.equal(s.current, 1);
  assert.equal(s.longest, 1);

  // Next day
  for (let i = 0; i < 5; i++) s = recordDailyActivity(s, 5, '2026-12-21');
  assert.equal(s.current, 2);
  assert.equal(s.longest, 2);

  // Skip a day -> effective streak drops to 0, longest preserved
  const eff = getEffectiveStreak(s, '2026-12-23');
  assert.equal(eff.current, 0);
  assert.equal(eff.longest, 2);
  assert.equal(eff.todayCount, 0);
});

test('calculateProfileCompletion reports accurate percentage and missing items', () => {
  const details = createDefaultStudentDetails();
  const empty = calculateProfileCompletion('', '', details);
  assert.equal(empty.percent < 20, true);
  assert.equal(empty.missing.includes('Class'), true);

  const full = calculateProfileCompletion('Aarav Sharma', 'avatar:atom', {
    nickname: 'Aarav',
    studentClass: '12th',
    targetExam: 'JEE Main',
    attemptYear: '2027',
    attemptSession: 'January Session',
    examDate: '2027-01-22',
    coaching: 'Self Study',
    dailyGoal: 40,
    targetScore: 26,
    bio: 'Consistency beats intensity.',
  });
  assert.equal(full.percent, 100);
  assert.equal(full.missing.length, 0);
});

test('isOnboardingReady requires full name, class, target exam, and attempt year', () => {
  const d = createDefaultStudentDetails();
  assert.equal(isOnboardingReady('Aarav', d), false);
  assert.equal(
    isOnboardingReady('Aarav', {
      ...d,
      studentClass: 'Dropper',
      targetExam: 'JEE Advanced',
      attemptYear: '2027',
    }),
    true
  );
});

test('getExamCountdownDays computes days cleanly', () => {
  assert.equal(getExamCountdownDays('2026-12-31', '2026-12-21'), 10);
  assert.equal(getExamCountdownDays('2026-12-20', '2026-12-21'), -1);
  assert.equal(getExamCountdownDays('', '2026-12-21'), null);
});

test('escapeCsvCell neutralizes spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('+1+1'), "'+1+1");
  assert.equal(escapeCsvCell('Hello, "World"'), '"Hello, ""World"""');
});

test('buildStudentsCsv outputs header and safe escaped rows', () => {
  const student: StudentProfile = {
    uid: 'u1',
    displayName: '=Evil',
    email: 'a@b.com',
    photoURL: 'avatar:atom',
    autoBackup: true,
    profileCompleted: true,
    studentProfile: {
      ...createDefaultStudentDetails('2027-01-22', 30),
      nickname: 'Test',
      studentClass: '12th',
      targetExam: 'JEE Main',
    },
    streak: createEmptyStreak(),
    preferences: {
      darkMode: false,
      autoNext: true,
      hideScore: false,
      soundEnabled: true,
      examMode: 'instant',
      qFontSize: 21,
    },
    stats: {
      masteredCount: 10,
      weakCount: 2,
      dueCount: 1,
      totalSprints: 3,
      safeMarks: 4,
    },
  };
  const csv = buildStudentsCsv([student]);
  assert.equal(csv.split('\n').length, 2);
  assert.equal(csv.includes("'=Evil"), true);
});
