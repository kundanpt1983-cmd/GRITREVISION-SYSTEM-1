import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditQuestionBank,
  buildDppSelection,
  checkFormulaSyntax,
  computeAtRiskStudents,
  computeCohortMatrix,
  diffAdminBackup,
  exportCustomQuestionsCsv,
  filterActiveAnnouncements,
  normalizeStemTokens,
  parseAndValidateBulkQuestions,
  parseCsvRows,
  sanitizeCsvCell,
  stemSimilarity,
} from './adminCommandLogic';
import type { AdminAnnouncement, Question, StudentProfile } from '../types/grit';

const VALID_CHS = new Set(['kinetics', 'redox', 'goc', 'bonding']);

const BASE_Q: Question[] = [
  {
    id: 'CK-01',
    ch: 'kinetics',
    box: 'Rate Law',
    style: 'rapid',
    ntaType: null,
    ts: 100,
    tsLabel: '01:40',
    svg: 'zero_rate_conc',
    q: 'For a zero order reaction what is the slope of rate versus concentration plot?',
    opts: ['0', 'k', '-k', '1/k'],
    ans: 0,
    exp: 'Rate = k[A]^0 = k so slope against concentration is strictly zero.',
    redPen: 'Zero-order rate is independent of reactant concentration.',
  },
  {
    id: 'RDX-01',
    ch: 'redox',
    box: 'Equivalent Weight',
    style: 'nta',
    ntaType: 'Statement',
    ts: 200,
    tsLabel: '03:20',
    svg: null,
    q: 'Find the n-factor of potassium permanganate in strongly acidic medium.',
    opts: ['1', '3', '5', '7'],
    ans: 2,
    exp: 'Mn(+7) drops to Mn(+2) in acidic medium so n-factor is 5.',
    redPen: 'KMnO4 n-factor: Acidic 5, Neutral 3, Strong Base 1.',
  },
];

const mkStudent = (overrides: Partial<StudentProfile> & { uid: string }): StudentProfile => ({
  displayName: overrides.uid,
  email: `${overrides.uid}@example.com`,
  photoURL: '',
  autoBackup: true,
  profileCompleted: true,
  studentProfile: {
    nickname: overrides.uid,
    studentClass: '12th',
    targetExam: 'JEE Main',
    attemptYear: '2027',
    attemptSession: 'January Session',
    examDate: '2027-01-22',
    coaching: '',
    dailyGoal: 30,
    targetScore: 60,
    bio: '',
    batchCode: 'JEE26-ALPHA',
    ...(overrides.studentProfile || {}),
  },
  streak: {
    current: 4,
    longest: 8,
    lastActiveDate: '2026-12-22',
    todayCount: 10,
    todayDate: '2026-12-22',
    ...(overrides.streak || {}),
  },
  preferences: {
    darkMode: true,
    autoNext: true,
    hideScore: false,
    soundEnabled: true,
    examMode: 'instant',
    qFontSize: 20,
  },
  stats: {
    masteredCount: 100,
    weakCount: 5,
    dueCount: 4,
    totalSprints: 6,
    safeMarks: 40,
    ...(overrides.stats || {}),
  },
  ...overrides,
});

test('sanitizeCsvCell guards formula injection and quotes commas', () => {
  assert.equal(sanitizeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(sanitizeCsvCell('+10'), "'+10");
  assert.equal(sanitizeCsvCell('a, b'), '"a, b"');
});

test('parseCsvRows handles quoted fields with embedded commas and escaped quotes', () => {
  const rows = parseCsvRows('id,q,exp\nRDX-99,"Calculate n-factor, ""strictly""",Done');
  assert.equal(rows.length, 2);
  assert.equal(rows[1][1], 'Calculate n-factor, "strictly"');
});

test('parseAndValidateBulkQuestions flags valid, duplicate, near-duplicate, and invalid rows', () => {
  const payload = JSON.stringify([
    {
      id: 'RDX-NEW1',
      ch: 'redox',
      box: 'Disproportionation',
      style: 'rapid',
      qType: 'mcq',
      q: 'Which halogen never undergoes disproportionation reaction in alkaline solution?',
      opts: ['F2', 'Cl2', 'Br2', 'I2'],
      ans: 'A',
      exp: 'Fluorine has only 0 and -1 oxidation states so it never disproportionates.',
      redPen: 'F2 cannot show positive oxidation state.',
    },
    {
      id: 'RDX-01',
      ch: 'redox',
      q: 'Duplicate id row test question stem',
      opts: ['1', '2', '3', '4'],
      ans: 0,
    },
    {
      id: 'RDX-SIM',
      ch: 'redox',
      q: 'Find the n-factor of potassium permanganate in strongly acidic medium today.',
      opts: ['1', '3', '5', '7'],
      ans: 2,
    },
    {
      id: 'BAD-CH',
      ch: 'nonexistent',
      q: 'Invalid chapter row test question stem',
      opts: ['1', '2', '3', '4'],
      ans: 0,
    },
  ]);

  const res = parseAndValidateBulkQuestions(payload, VALID_CHS, BASE_Q);
  assert.equal(res[0].status, 'valid');
  assert.equal(res[1].status, 'duplicate');
  assert.equal(res[2].status, 'near_duplicate');
  assert.equal(res[3].status, 'error');
});

test('stemSimilarity detects near-duplicate questions accurately', () => {
  const a = normalizeStemTokens('Find the n-factor of KMnO4 in acidic medium');
  const b = normalizeStemTokens('Find n-factor of KMnO4 in strongly acidic medium');
  assert.ok(stemSimilarity(a, b) > 0.7);
});

test('auditQuestionBank catches broken SVG, missing trap, and formula syntax issues', () => {
  const qs: Question[] = [
    ...BASE_Q,
    {
      id: 'BAD-1',
      ch: 'goc',
      box: 'Acidity',
      style: 'rapid',
      ntaType: null,
      ts: 0,
      tsLabel: '00:00',
      svg: 'missing_diagram_key',
      q: 'Compare acidity of $H_2SO_4 and HCl',
      opts: ['Same', 'Same', 'HCl', 'None'],
      ans: 0,
      exp: 'short',
      redPen: '',
    },
  ];
  const report = auditQuestionBank(qs, ['kinetics', 'redox', 'goc'], { zero_rate_conc: '<svg/>' });
  assert.ok(report.issues.some((i) => i.kind === 'broken_svg'));
  assert.ok(report.issues.some((i) => i.kind === 'missing_trap'));
  assert.ok(report.issues.some((i) => i.kind === 'duplicate_options'));
  assert.ok(report.issues.some((i) => i.kind === 'formula_syntax'));
  assert.equal(report.counts.critical, 1);
});

test('checkFormulaSyntax flags unclosed braces and unmatched dollar signs', () => {
  assert.ok(checkFormulaSyntax('Rate = k[A]^{2'));
  assert.ok(checkFormulaSyntax('Value is $x+1'));
  assert.equal(checkFormulaSyntax('Rate = k[A]^2'), null);
});

test('computeAtRiskStudents and computeCohortMatrix rank risk and aggregate cohorts', () => {
  const s1 = mkStudent({ uid: 'active1', stats: { masteredCount: 200, weakCount: 3, dueCount: 2, totalSprints: 10, safeMarks: 72 } });
  const s2 = mkStudent({
    uid: 'risky1',
    studentProfile: {
      nickname: 'risky1',
      studentClass: '12th',
      targetExam: 'JEE Main',
      attemptYear: '2027',
      attemptSession: 'January Session',
      examDate: '2027-01-22',
      coaching: '',
      dailyGoal: 30,
      targetScore: 60,
      bio: '',
      batchCode: 'NEET-B',
    },
    streak: { current: 0, longest: 6, lastActiveDate: '2026-12-05', todayCount: 0, todayDate: '2026-12-05' },
    stats: { masteredCount: 20, weakCount: 18, dueCount: 5, totalSprints: 4, safeMarks: 12 },
  });

  const risks = computeAtRiskStudents([s1, s2], '2026-12-23');
  assert.equal(risks[0].student.uid, 'risky1');
  assert.equal(risks[0].tier, 'critical');
  assert.equal(risks[1].tier, 'healthy');

  const matrix = computeCohortMatrix([s1, s2], '2026-12-23');
  assert.equal(matrix.length, 2);
  assert.equal(matrix[0].batchCode, 'JEE26-ALPHA');
  assert.equal(matrix[1].atRiskCount, 1);
});

test('filterActiveAnnouncements respects active flag, date window, and batch scope', () => {
  const items: AdminAnnouncement[] = [
    { id: '1', title: 'Global', message: 'Hi', severity: 'info', targetBatch: 'ALL', startAt: '2026-12-01', endAt: '2026-12-31', active: true, createdBy: 'a@b.c' },
    { id: '2', title: 'Batch A', message: 'Mock', severity: 'exam', targetBatch: 'ALPHA', startAt: '', endAt: '', active: true, createdBy: 'a@b.c' },
    { id: '3', title: 'Expired', message: 'Old', severity: 'info', targetBatch: '', startAt: '2026-01-01', endAt: '2026-02-01', active: true, createdBy: 'a@b.c' },
  ];
  assert.equal(filterActiveAnnouncements(items, 'ALPHA', '2026-12-23').length, 2);
  assert.equal(filterActiveAnnouncements(items, 'BETA', '2026-12-23').length, 1);
});

test('exportCustomQuestionsCsv, buildDppSelection, and diffAdminBackup work end-to-end', () => {
  const csv = exportCustomQuestionsCsv(BASE_Q);
  assert.ok(csv.includes('RDX-01'));
  const dpp = buildDppSelection(BASE_Q, ['redox'], 'all', 10);
  assert.equal(dpp.length, 1);
  assert.equal(dpp[0].id, 'RDX-01');

  const diff = diffAdminBackup(
    JSON.stringify({ schemaVersion: 2, announcements: [{}], customQuestions: [{}, {}] }),
    { announcementsCount: 0, batchCatalogCount: 1, mockTemplatesCount: 0, customQuestionsCount: 1, customSwitchboardCount: 0 }
  );
  assert.equal(diff.ok, true);
  if (diff.ok) {
    assert.equal(diff.diffs.find((d) => d.section === 'Custom Questions')?.delta, 1);
  }
});
