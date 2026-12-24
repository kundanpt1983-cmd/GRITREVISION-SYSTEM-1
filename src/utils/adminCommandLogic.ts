/**
 * Pure domain logic for the GRIT Admin Command Center:
 * CSV/JSON bulk MCQ import & validation, Jaccard near-duplicate detection,
 * 23-chapter bank health auditing, at-risk student scoring, cohort comparison
 * analytics, scheduled announcement filtering, DPP paper selection, and safe
 * admin backup diffing.
 */

import type {
  AdminAnnouncement,
  AdminBackupPayload,
  AdminConfig,
  AssignedMock,
  BatchAssignment,
  BatchCatalogEntry,
  ChapterId,
  CustomQuestionInput,
  CustomSwitchboardEntry,
  ErrataReport,
  FeatureFlags,
  MockTemplate,
  OwnerProfile,
  Question,
  StudentProfile,
  WeeklyChallenge,
} from '../types/grit';
import { getDayDiff, getEffectiveStreak, getLocalDateKey } from './profileLogic';

export function sanitizeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  const guarded = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`;
  }
  return guarded;
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes, and CRLF.
 */
export function parseCsvRows(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

const STOP_WORDS = new Set([
  'the', 'is', 'of', 'in', 'to', 'and', 'for', 'a', 'an', 'on', 'with', 'which',
  'following', 'at', 'by', 'from', 'that', 'this', 'are', 'be', 'as', 'it',
  'what', 'when', 'does', 'will', 'not', 'only', 'correct', 'statement',
]);

export function normalizeStemTokens(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  return new Set(cleaned);
}

export function stemSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const tok of a) {
    if (b.has(tok)) inter++;
  }
  const union = a.size + b.size - inter;
  return union === 0 ? 0 : inter / union;
}

export interface BulkImportRowResult {
  rowNumber: number;
  status: 'valid' | 'duplicate' | 'near_duplicate' | 'error';
  message: string;
  similarity?: number;
  matchedId?: string;
  input?: CustomQuestionInput;
}

function makeSlugId(prefix: string, idx: number): string {
  const clean = prefix.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6) || 'CUST';
  const ts = Date.now().toString(36).toUpperCase().slice(-5);
  return `${clean}-${ts}-${String(idx + 1).padStart(2, '0')}`.slice(0, 40);
}

function parseAnswerIndex(raw: unknown): number {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s === 'A' || s === '0') return 0;
  if (s === 'B' || s === '1') return 1;
  if (s === 'C' || s === '2') return 2;
  if (s === 'D' || s === '3') return 3;
  return -1;
}

/**
 * Parses bulk MCQ input in either JSON (array of objects) or CSV format and
 * validates every row against 23-chapter bounds, exact duplicates, and Jaccard
 * near-duplicates against the live bank.
 */
export function parseAndValidateBulkQuestions(
  rawText: string,
  validChapterIds: Set<string>,
  existingQuestions: Question[]
): BulkImportRowResult[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  const existingIds = new Set(existingQuestions.map((q) => q.id.toUpperCase()));
  const existingStems = existingQuestions.map((q) => ({
    id: q.id,
    exact: q.q.trim().toLowerCase(),
    tokens: normalizeStemTokens(q.q),
  }));

  const rawRecords: Array<Record<string, unknown>> = [];
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return [
        {
          rowNumber: 1,
          status: 'error',
          message: 'Invalid JSON syntax. Expect an array of question objects.',
        },
      ];
    }
    const list = Array.isArray(parsed) ? parsed : [parsed];
    for (const item of list) {
      if (item && typeof item === 'object') {
        rawRecords.push(item as Record<string, unknown>);
      }
    }
  } else {
    const rows = parseCsvRows(trimmed);
    if (rows.length < 2) {
      return [
        {
          rowNumber: 1,
          status: 'error',
          message:
            'CSV needs a header row (id,ch,box,style,qType,q,optA,optB,optC,optD,ans,exp,redPen) and at least 1 data row.',
        },
      ];
    }
    const headers = rows[0].map((h) => h.trim().toLowerCase());
    for (let r = 1; r < rows.length; r++) {
      const rec: Record<string, unknown> = {};
      headers.forEach((h, i) => {
        rec[h] = rows[r][i] ?? '';
      });
      rawRecords.push(rec);
    }
  }

  const seenIds = new Set<string>();
  const seenStems = new Set<string>();
  const results: BulkImportRowResult[] = [];

  rawRecords.forEach((rec, idx) => {
    const rowNumber = idx + 1;
    const ch = String(rec.ch ?? rec.chapter ?? rec.chapterid ?? '')
      .trim()
      .toLowerCase();
    if (!validChapterIds.has(ch)) {
      results.push({
        rowNumber,
        status: 'error',
        message: `Invalid chapter ID "${ch || '(empty)'}".`,
      });
      return;
    }

    const idRaw = String(rec.id ?? '').trim().replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 40);
    const id = idRaw || makeSlugId(ch, idx);

    const q = String(rec.q ?? rec.question ?? rec.stem ?? '').trim().slice(0, 1000);
    if (q.length < 5) {
      results.push({
        rowNumber,
        status: 'error',
        message: 'Question stem must be at least 5 characters.',
      });
      return;
    }

    const qType: 'mcq' | 'numeric' =
      String(rec.qtype ?? rec.type ?? 'mcq').trim().toLowerCase() === 'numeric'
        ? 'numeric'
        : 'mcq';
    const style: 'rapid' | 'nta' =
      String(rec.style ?? 'rapid').trim().toLowerCase() === 'nta' ? 'nta' : 'rapid';
    const box = String(rec.box ?? rec.topic ?? 'Custom Drill').trim().slice(0, 100) || 'Custom Drill';
    const exp = String(rec.exp ?? rec.explanation ?? '').trim().slice(0, 1200);
    const redPen = String(rec.redpen ?? rec.redPen ?? rec.trap ?? '').trim().slice(0, 400);

    let opts: string[] = [];
    let ans = 0;
    let numericAns: number | null = null;
    let numericTolerance: number | null = null;

    if (qType === 'numeric') {
      const nVal = Number(rec.numericans ?? rec.numericAns ?? rec.ans);
      if (!Number.isFinite(nVal)) {
        results.push({
          rowNumber,
          status: 'error',
          message: 'Numeric item requires a valid numericAns.',
        });
        return;
      }
      numericAns = nVal;
      const tol = Number(rec.numerictolerance ?? rec.numericTolerance ?? 0.05);
      numericTolerance = Number.isFinite(tol) ? Math.min(100, Math.max(0, tol)) : 0.05;
    } else {
      if (Array.isArray(rec.opts) && rec.opts.length >= 4) {
        opts = rec.opts.slice(0, 4).map((o) => String(o ?? '').trim());
      } else {
        opts = [
          String(rec.opta ?? rec.a ?? '').trim(),
          String(rec.optb ?? rec.b ?? '').trim(),
          String(rec.optc ?? rec.c ?? '').trim(),
          String(rec.optd ?? rec.d ?? '').trim(),
        ];
      }
      if (opts.some((o) => !o)) {
        results.push({
          rowNumber,
          status: 'error',
          message: 'MCQ requires all 4 options (A–D).',
        });
        return;
      }
      const parsedAns = parseAnswerIndex(rec.ans ?? rec.answer);
      if (parsedAns < 0) {
        results.push({
          rowNumber,
          status: 'error',
          message: `Invalid answer "${String(rec.ans ?? '')}". Use 0–3 or A–D.`,
        });
        return;
      }
      ans = parsedAns;
    }

    const input: CustomQuestionInput = {
      id,
      ch: ch as ChapterId,
      box,
      style,
      qType,
      q,
      opts,
      ans,
      numericAns,
      numericTolerance,
      exp,
      redPen,
      archived: Boolean(rec.archived ?? false),
    };

    const idUpper = id.toUpperCase();
    const exactStem = q.toLowerCase();
    if (existingIds.has(idUpper) || seenIds.has(idUpper)) {
      results.push({
        rowNumber,
        status: 'duplicate',
        message: `Duplicate question ID "${id}".`,
        matchedId: id,
        input,
      });
      return;
    }
    const exactMatch = existingStems.find((s) => s.exact === exactStem);
    if (exactMatch || seenStems.has(exactStem)) {
      results.push({
        rowNumber,
        status: 'duplicate',
        message: exactMatch
          ? `Exact stem match with ${exactMatch.id}.`
          : 'Duplicate stem inside import batch.',
        matchedId: exactMatch?.id,
        input,
      });
      return;
    }

    const tokens = normalizeStemTokens(q);
    let bestSim = 0;
    let bestId: string | undefined;
    for (const s of existingStems) {
      const sim = stemSimilarity(tokens, s.tokens);
      if (sim > bestSim) {
        bestSim = sim;
        bestId = s.id;
      }
    }

    seenIds.add(idUpper);
    seenStems.add(exactStem);

    if (bestSim >= 0.78 && bestId) {
      results.push({
        rowNumber,
        status: 'near_duplicate',
        message: `${Math.round(bestSim * 100)}% similar to ${bestId}. Review before importing.`,
        similarity: bestSim,
        matchedId: bestId,
        input,
      });
      return;
    }

    results.push({
      rowNumber,
      status: 'valid',
      message: 'Ready to import.',
      input,
    });
  });

  return results;
}

export function exportCustomQuestionsCsv(questions: Question[]): string {
  const header = [
    'id',
    'ch',
    'box',
    'style',
    'qType',
    'q',
    'optA',
    'optB',
    'optC',
    'optD',
    'ans',
    'numericAns',
    'numericTolerance',
    'exp',
    'redPen',
    'archived',
  ];
  const lines = [header.join(',')];
  for (const q of questions) {
    lines.push(
      [
        q.id,
        q.ch,
        q.box,
        q.style,
        q.qType || 'mcq',
        q.q,
        q.opts[0] || '',
        q.opts[1] || '',
        q.opts[2] || '',
        q.opts[3] || '',
        ['A', 'B', 'C', 'D'][q.ans] ?? String(q.ans),
        q.numericAns ?? '',
        q.numericTolerance ?? '',
        q.exp,
        q.redPen,
        q.archived ? 'true' : 'false',
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
  }
  return lines.join('\n');
}

export type HealthIssueSeverity = 'critical' | 'warning' | 'info';
export type HealthIssueKind =
  | 'duplicate_id'
  | 'duplicate_stem'
  | 'near_duplicate'
  | 'duplicate_options'
  | 'missing_trap'
  | 'missing_exp'
  | 'broken_svg'
  | 'formula_syntax'
  | 'low_coverage';

export interface BankHealthIssue {
  id: string;
  kind: HealthIssueKind;
  severity: HealthIssueSeverity;
  chapterId: ChapterId | 'global';
  questionId?: string;
  summary: string;
  detail: string;
}

export interface ChapterCoverageRow {
  chapterId: ChapterId;
  total: number;
  rapid: number;
  nta: number;
  withSvg: number;
  missingTrap: number;
  customCount: number;
}

export interface BankHealthReport {
  totalQuestions: number;
  totalSvgs: number;
  score: number; // 0..100
  issues: BankHealthIssue[];
  coverage: ChapterCoverageRow[];
  counts: {
    critical: number;
    warning: number;
    info: number;
  };
}

export function checkFormulaSyntax(text: string): string | null {
  if (!text) return null;
  if (/\^\{[^}]*$/.test(text) || /_\{[^}]*$/.test(text)) {
    return 'Unclosed LaTeX brace in formula';
  }
  if (/\\frac\{[^}]*$/.test(text)) {
    return 'Incomplete \\frac expression';
  }
  const dollarCount = (text.match(/(?<!\\)\$/g) || []).length;
  if (dollarCount % 2 === 1) {
    return 'Unmatched $ math delimiter';
  }
  return null;
}

/**
 * Deterministic bank integrity audit across all 23 chapters, custom MCQs, and SVG registry.
 */
export function auditQuestionBank(
  questions: Question[],
  chapterIds: ChapterId[],
  svgRegistry: Record<string, string>
): BankHealthReport {
  const issues: BankHealthIssue[] = [];
  const seenIds = new Map<string, number>();
  const stemIndex = new Map<string, string>();
  const chapterTokens = new Map<ChapterId, Array<{ id: string; tokens: Set<string> }>>();
  const coverageMap = new Map<ChapterId, ChapterCoverageRow>();

  for (const ch of chapterIds) {
    coverageMap.set(ch, {
      chapterId: ch,
      total: 0,
      rapid: 0,
      nta: 0,
      withSvg: 0,
      missingTrap: 0,
      customCount: 0,
    });
    chapterTokens.set(ch, []);
  }

  for (const q of questions) {
    if (q.archived) continue;
    const cov = coverageMap.get(q.ch);
    if (cov) {
      cov.total++;
      if (q.style === 'nta') cov.nta++;
      else cov.rapid++;
      if (q.svg) cov.withSvg++;
      if (!q.redPen || q.redPen.trim().length < 6) cov.missingTrap++;
      if (q.isCustom) cov.customCount++;
    }

    const prevIdCount = seenIds.get(q.id) || 0;
    seenIds.set(q.id, prevIdCount + 1);
    if (prevIdCount === 1) {
      issues.push({
        id: `dup-id-${q.id}`,
        kind: 'duplicate_id',
        severity: 'critical',
        chapterId: q.ch,
        questionId: q.id,
        summary: `Duplicate ID: ${q.id}`,
        detail: `Question ID ${q.id} appears more than once in the active bank.`,
      });
    }

    const normStem = q.q.trim().toLowerCase();
    const existingExact = stemIndex.get(normStem);
    if (existingExact && existingExact !== q.id) {
      issues.push({
        id: `dup-stem-${q.id}`,
        kind: 'duplicate_stem',
        severity: 'warning',
        chapterId: q.ch,
        questionId: q.id,
        summary: `Exact duplicate stem (${q.id} ↔ ${existingExact})`,
        detail: q.q.slice(0, 120),
      });
    } else {
      stemIndex.set(normStem, q.id);
    }

    // Intra-chapter Jaccard near-duplicate scan (keeps scan fast & high signal)
    const tokens = normalizeStemTokens(q.q);
    if (tokens.size >= 6) {
      const peers = chapterTokens.get(q.ch) || [];
      for (const peer of peers) {
        const sim = stemSimilarity(tokens, peer.tokens);
        if (sim >= 0.85 && peer.id !== q.id) {
          issues.push({
            id: `near-${q.id}-${peer.id}`,
            kind: 'near_duplicate',
            severity: 'info',
            chapterId: q.ch,
            questionId: q.id,
            summary: `Near-duplicate ${Math.round(sim * 100)}% (${q.id} ↔ ${peer.id})`,
            detail: q.q.slice(0, 110),
          });
          break;
        }
      }
      peers.push({ id: q.id, tokens });
    }

    if (q.qType !== 'numeric' && q.opts.length >= 2) {
      const normalizedOpts = q.opts.map((o) => o.trim().toLowerCase()).filter(Boolean);
      if (new Set(normalizedOpts).size < normalizedOpts.length) {
        issues.push({
          id: `dup-opt-${q.id}`,
          kind: 'duplicate_options',
          severity: 'warning',
          chapterId: q.ch,
          questionId: q.id,
          summary: `Duplicate option text in ${q.id}`,
          detail: 'Two or more answer options share identical text.',
        });
      }
    }

    if (!q.redPen || q.redPen.trim().length < 6) {
      issues.push({
        id: `trap-${q.id}`,
        kind: 'missing_trap',
        severity: 'warning',
        chapterId: q.ch,
        questionId: q.id,
        summary: `Missing Red-Pen trap on ${q.id}`,
        detail: 'Add a short exam-day takeaway for stronger recall flashcards.',
      });
    }

    if (!q.exp || q.exp.trim().length < 10) {
      issues.push({
        id: `exp-${q.id}`,
        kind: 'missing_exp',
        severity: 'info',
        chapterId: q.ch,
        questionId: q.id,
        summary: `Short/missing explanation on ${q.id}`,
        detail: 'Provide a first-principles explanation for students who miss this item.',
      });
    }

    if (q.svg && !(q.svg in svgRegistry)) {
      issues.push({
        id: `svg-${q.id}`,
        kind: 'broken_svg',
        severity: 'critical',
        chapterId: q.ch,
        questionId: q.id,
        summary: `Broken diagram reference "${q.svg}" on ${q.id}`,
        detail: 'This SVG key does not exist in the active diagram registry.',
      });
    }

    const formulaErr =
      checkFormulaSyntax(q.q) ||
      checkFormulaSyntax(q.exp) ||
      checkFormulaSyntax(q.redPen);
    if (formulaErr) {
      issues.push({
        id: `fmt-${q.id}`,
        kind: 'formula_syntax',
        severity: 'warning',
        chapterId: q.ch,
        questionId: q.id,
        summary: `${formulaErr} (${q.id})`,
        detail: q.q.slice(0, 100),
      });
    }
  }

  const coverage = chapterIds.map((ch) => coverageMap.get(ch)!);
  for (const row of coverage) {
    if (row.total < 25) {
      issues.push({
        id: `cov-${row.chapterId}`,
        kind: 'low_coverage',
        severity: 'info',
        chapterId: row.chapterId,
        summary: `Low coverage: ${row.chapterId} has only ${row.total} active items`,
        detail: 'Consider adding rapid-fire or NTA trap MCQs to balance chapter weightage.',
      });
    }
  }

  const counts = {
    critical: issues.filter((i) => i.severity === 'critical').length,
    warning: issues.filter((i) => i.severity === 'warning').length,
    info: issues.filter((i) => i.severity === 'info').length,
  };
  const penalty = counts.critical * 12 + counts.warning * 1.5 + counts.info * 0.2;
  const score = Math.max(0, Math.min(100, Math.round(100 - penalty)));

  return {
    totalQuestions: questions.filter((q) => !q.archived).length,
    totalSvgs: Object.keys(svgRegistry).length,
    score,
    issues,
    coverage,
    counts,
  };
}

export type RiskTier = 'critical' | 'warning' | 'healthy';

export interface StudentRiskAssessment {
  student: StudentProfile;
  riskScore: number; // 0..100
  tier: RiskTier;
  daysInactive: number;
  weakRatio: number; // 0..1
  effectiveStreak: number;
  reasons: string[];
  percentile: number; // 0..100 by safeMarks
}

export function computeAtRiskStudents(
  students: StudentProfile[],
  todayKey: string = getLocalDateKey()
): StudentRiskAssessment[] {
  const safeScores = students.map((s) => s.stats.safeMarks).sort((a, b) => a - b);
  const percentileFor = (marks: number): number => {
    if (safeScores.length <= 1) return 100;
    const belowOrEq = safeScores.filter((m) => m <= marks).length;
    return Math.round((belowOrEq / safeScores.length) * 100);
  };

  return students
    .map((student) => {
      const reasons: string[] = [];
      let score = 0;
      const lastDate = student.streak.lastActiveDate || '';
      const daysInactive = lastDate ? Math.max(0, getDayDiff(lastDate, todayKey)) : 99;
      const effectiveStreak = getEffectiveStreak(student.streak, todayKey).current;
      const totalTracked = student.stats.masteredCount + student.stats.weakCount;
      const weakRatio = totalTracked > 0 ? student.stats.weakCount / totalTracked : 0;

      if (!lastDate || daysInactive >= 10) {
        score += 45;
        reasons.push(!lastDate ? 'No recorded session yet' : `Inactive ${daysInactive} days`);
      } else if (daysInactive >= 5) {
        score += 25;
        reasons.push(`Inactive ${daysInactive} days`);
      }

      if (student.stats.weakCount >= 12 && weakRatio >= 0.3) {
        score += 25;
        reasons.push(`High weak bank (${student.stats.weakCount} items)`);
      } else if (student.stats.weakCount >= 8) {
        score += 12;
        reasons.push(`${student.stats.weakCount} weak items pending`);
      }

      if (effectiveStreak === 0 && student.streak.longest >= 3) {
        score += 15;
        reasons.push(`Broken ${student.streak.longest}d streak`);
      }

      if (
        student.stats.totalSprints >= 3 &&
        student.stats.safeMarks < Math.round((student.studentProfile.targetScore || 24) * 0.4)
      ) {
        score += 15;
        reasons.push('Safe marks far below target');
      }

      const riskScore = Math.min(100, score);
      const tier: RiskTier =
        riskScore >= 45 ? 'critical' : riskScore >= 20 ? 'warning' : 'healthy';

      return {
        student,
        riskScore,
        tier,
        daysInactive,
        weakRatio,
        effectiveStreak,
        reasons,
        percentile: percentileFor(student.stats.safeMarks),
      };
    })
    .sort((a, b) => b.riskScore - a.riskScore || b.daysInactive - a.daysInactive);
}

export interface CohortMetricsRow {
  batchCode: string;
  count: number;
  activeLast7d: number;
  activePct: number;
  avgSafeMarks: number;
  avgMastered: number;
  avgWeak: number;
  avgStreak: number;
  totalSprints: number;
  atRiskCount: number;
}

export function computeCohortMatrix(
  students: StudentProfile[],
  todayKey: string = getLocalDateKey()
): CohortMetricsRow[] {
  const assessments = computeAtRiskStudents(students, todayKey);
  const groups = new Map<string, StudentRiskAssessment[]>();

  for (const a of assessments) {
    const key = (a.student.studentProfile.batchCode || 'UNASSIGNED').trim().toUpperCase() || 'UNASSIGNED';
    const arr = groups.get(key) || [];
    arr.push(a);
    groups.set(key, arr);
  }

  const rows: CohortMetricsRow[] = [];
  for (const [batchCode, items] of groups.entries()) {
    const count = items.length;
    const activeLast7d = items.filter((i) => i.daysInactive <= 7).length;
    const avg = (fn: (i: StudentRiskAssessment) => number) =>
      count === 0 ? 0 : Math.round((items.reduce((s, i) => s + fn(i), 0) / count) * 10) / 10;

    rows.push({
      batchCode,
      count,
      activeLast7d,
      activePct: count === 0 ? 0 : Math.round((activeLast7d / count) * 100),
      avgSafeMarks: avg((i) => i.student.stats.safeMarks),
      avgMastered: avg((i) => i.student.stats.masteredCount),
      avgWeak: avg((i) => i.student.stats.weakCount),
      avgStreak: avg((i) => i.effectiveStreak),
      totalSprints: items.reduce((s, i) => s + i.student.stats.totalSprints, 0),
      atRiskCount: items.filter((i) => i.tier !== 'healthy').length,
    });
  }

  return rows.sort((a, b) => b.avgSafeMarks - a.avgSafeMarks || b.count - a.count);
}

export function filterActiveAnnouncements(
  announcements: AdminAnnouncement[],
  studentBatchCode: string = '',
  todayKey: string = getLocalDateKey()
): AdminAnnouncement[] {
  const batch = studentBatchCode.trim().toUpperCase();
  return announcements.filter((a) => {
    if (!a.active) return false;
    const target = (a.targetBatch || '').trim().toUpperCase();
    if (target && target !== 'ALL' && target !== batch) return false;
    if (a.startAt && todayKey < a.startAt) return false;
    if (a.endAt && todayKey > a.endAt) return false;
    return true;
  });
}

export const EXAM_COUNTDOWN_PRESETS = [
  { id: 'jee_main_s1', label: 'JEE Main S1 (Jan 2027)', date: '2027-01-22', dailyGoal: 40 },
  { id: 'jee_main_s2', label: 'JEE Main S2 (Apr 2027)', date: '2027-04-02', dailyGoal: 45 },
  { id: 'neet_2027', label: 'NEET UG (May 2027)', date: '2027-05-02', dailyGoal: 50 },
  { id: 'jee_adv_2027', label: 'JEE Advanced (May 2027)', date: '2027-05-18', dailyGoal: 35 },
] as const;

export function buildDppSelection(
  allQuestions: Question[],
  chapterIds: ChapterId[],
  styleFilter: 'all' | 'rapid' | 'nta' | 'numeric',
  count: number,
  includeCustomOnly: boolean = false
): Question[] {
  const chSet = new Set(chapterIds);
  const pool = allQuestions.filter((q) => {
    if (q.archived) return false;
    if (chSet.size > 0 && !chSet.has(q.ch)) return false;
    if (includeCustomOnly && !q.isCustom) return false;
    if (styleFilter === 'numeric') return q.qType === 'numeric';
    if (styleFilter === 'nta') return q.style === 'nta';
    if (styleFilter === 'rapid') return q.style === 'rapid' && q.qType !== 'numeric';
    return true;
  });
  return pool.slice(0, Math.min(100, Math.max(1, count)));
}

export function buildAdminBackupPayload(params: {
  exportedBy: string;
  adminConfig: AdminConfig;
  featureFlags: FeatureFlags;
  ownerProfile: OwnerProfile;
  weeklyChallenge: WeeklyChallenge;
  announcements: AdminAnnouncement[];
  batchCatalog: BatchCatalogEntry[];
  mockTemplates: MockTemplate[];
  assignedMocks: AssignedMock[];
  batchAssignments: BatchAssignment[];
  customQuestions: Question[];
  customSwitchboard: CustomSwitchboardEntry[];
  errataReports: ErrataReport[];
  students: StudentProfile[];
}): AdminBackupPayload {
  return {
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    exportedBy: params.exportedBy,
    adminConfig: params.adminConfig,
    featureFlags: params.featureFlags,
    ownerProfile: params.ownerProfile,
    weeklyChallenge: params.weeklyChallenge,
    announcements: params.announcements,
    batchCatalog: params.batchCatalog,
    mockTemplates: params.mockTemplates,
    assignedMocks: params.assignedMocks,
    batchAssignments: params.batchAssignments,
    customQuestions: params.customQuestions.map((q) => ({
      id: q.id,
      ch: q.ch,
      box: q.box,
      style: q.style,
      qType: q.qType === 'numeric' ? 'numeric' : 'mcq',
      q: q.q,
      opts: q.opts,
      ans: q.ans,
      numericAns: q.numericAns ?? null,
      numericTolerance: q.numericTolerance ?? null,
      exp: q.exp,
      redPen: q.redPen,
      archived: Boolean(q.archived),
    })),
    customSwitchboard: params.customSwitchboard,
    errataReports: params.errataReports,
    rosterSummaries: params.students.map((s) => ({
      uid: s.uid,
      displayName: s.displayName,
      email: s.email,
      batchCode: s.studentProfile.batchCode || '',
      targetExam: s.studentProfile.targetExam || '',
      studentClass: s.studentProfile.studentClass || '',
      safeMarks: s.stats.safeMarks,
      masteredCount: s.stats.masteredCount,
      weakCount: s.stats.weakCount,
      streakCurrent: s.streak.current,
      totalSprints: s.stats.totalSprints,
      lastActiveDate: s.streak.lastActiveDate || '',
    })),
  };
}

export interface BackupSectionDiff {
  section: string;
  incomingCount: number;
  existingCount: number;
  delta: number;
}

export function diffAdminBackup(
  rawJson: string,
  current: {
    announcementsCount: number;
    batchCatalogCount: number;
    mockTemplatesCount: number;
    customQuestionsCount: number;
    customSwitchboardCount: number;
  }
): { ok: true; payload: Partial<AdminBackupPayload>; diffs: BackupSectionDiff[] } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'File is not valid JSON.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup root must be a JSON object.' };
  }
  const p = parsed as Partial<AdminBackupPayload>;
  if (typeof p.schemaVersion !== 'number' || p.schemaVersion < 1) {
    return { ok: false, error: 'Missing or unsupported schemaVersion field.' };
  }
  const diffs: BackupSectionDiff[] = [
    {
      section: 'Announcements',
      incomingCount: Array.isArray(p.announcements) ? p.announcements.length : 0,
      existingCount: current.announcementsCount,
      delta: (Array.isArray(p.announcements) ? p.announcements.length : 0) - current.announcementsCount,
    },
    {
      section: 'Batch Catalog',
      incomingCount: Array.isArray(p.batchCatalog) ? p.batchCatalog.length : 0,
      existingCount: current.batchCatalogCount,
      delta: (Array.isArray(p.batchCatalog) ? p.batchCatalog.length : 0) - current.batchCatalogCount,
    },
    {
      section: 'Mock Blueprints',
      incomingCount: Array.isArray(p.mockTemplates) ? p.mockTemplates.length : 0,
      existingCount: current.mockTemplatesCount,
      delta: (Array.isArray(p.mockTemplates) ? p.mockTemplates.length : 0) - current.mockTemplatesCount,
    },
    {
      section: 'Custom Questions',
      incomingCount: Array.isArray(p.customQuestions) ? p.customQuestions.length : 0,
      existingCount: current.customQuestionsCount,
      delta: (Array.isArray(p.customQuestions) ? p.customQuestions.length : 0) - current.customQuestionsCount,
    },
    {
      section: 'Custom Switchboard',
      incomingCount: Array.isArray(p.customSwitchboard) ? p.customSwitchboard.length : 0,
      existingCount: current.customSwitchboardCount,
      delta:
        (Array.isArray(p.customSwitchboard) ? p.customSwitchboard.length : 0) -
        current.customSwitchboardCount,
    },
  ];
  return { ok: true, payload: p, diffs };
}
