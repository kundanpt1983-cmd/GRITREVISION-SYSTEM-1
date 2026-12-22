import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  FilePlus2,
  Megaphone,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { ALL_QUESTIONS, CHAPTERS } from '../data/questionBank';
import {
  inspectStudentForAdmin,
  type InspectedStudentData,
} from '../services/studentStorage';
import type {
  AdminConfig,
  ChapterId,
  CustomQuestionInput,
  Question,
  StudentProfile,
  WeeklyChallenge,
} from '../types/grit';
import { formatRelativeDate, MAX_SAFE_MARKS } from '../utils/gritLogic';
import {
  ADMIN_EMAIL,
  buildStudentsCsv,
  calculateProfileCompletion,
  getEffectiveStreak,
  getLocalDateKey,
  STUDENT_CLASSES,
  TARGET_EXAMS,
} from '../utils/profileLogic';
import { ChemText } from './ChemText';
import { StudentAvatar } from './StudentAvatar';

interface AdminViewProps {
  students: StudentProfile[];
  loading: boolean;
  adminConfig: AdminConfig;
  weeklyChallenge: WeeklyChallenge;
  customQuestions: Question[];
  savingConfig: boolean;
  savingChallenge?: boolean;
  savingQuestion?: boolean;
  onRefresh: () => Promise<void>;
  onSaveConfig: (cfg: Omit<AdminConfig, 'updatedBy' | 'updatedAtMs'>) => Promise<void>;
  onSaveChallenge: (ch: Omit<WeeklyChallenge, 'updatedBy' | 'updatedAtMs'>) => Promise<void>;
  onSaveCustomQuestion: (input: CustomQuestionInput) => Promise<void>;
  onDeleteCustomQuestion: (id: string) => Promise<void>;
}

type SortKey = 'updated' | 'mastered' | 'safeMarks' | 'streak' | 'sprints';
type AdminTab = 'roster' | 'analytics' | 'questions' | 'challenge' | 'settings';

export function AdminView({
  students,
  loading,
  adminConfig,
  weeklyChallenge,
  customQuestions,
  savingConfig,
  savingChallenge = false,
  savingQuestion = false,
  onRefresh,
  onSaveConfig,
  onSaveChallenge,
  onSaveCustomQuestion,
  onDeleteCustomQuestion,
}: AdminViewProps) {
  const [tab, setTab] = useState<AdminTab>('roster');
  const [search, setSearch] = useState('');
  const [examFilter, setExamFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'complete' | 'pending'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated');

  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [inspected, setInspected] = useState<InspectedStudentData | null>(null);
  const [loadingInspect, setLoadingInspect] = useState(false);

  // Settings form state
  const [announcement, setAnnouncement] = useState(adminConfig.announcement);
  const [showAnnouncement, setShowAnnouncement] = useState(adminConfig.showAnnouncement);
  const [defaultExamDate, setDefaultExamDate] = useState(adminConfig.defaultExamDate);
  const [defaultDailyGoal, setDefaultDailyGoal] = useState(adminConfig.defaultDailyGoal);

  // Weekly Challenge form state
  const [chTitle, setChTitle] = useState(weeklyChallenge.title || 'Sunday Physical Chemistry Sprint');
  const [chNote, setChNote] = useState(weeklyChallenge.note || '');
  const [chActive, setChActive] = useState(weeklyChallenge.active);
  const [chChapters, setChChapters] = useState<ChapterId[]>(
    weeklyChallenge.chapterIds?.length ? weeklyChallenge.chapterIds : CHAPTERS.map((c) => c.id)
  );
  const [chCount, setChCount] = useState(weeklyChallenge.questionCount || 15);
  const [chMinutes, setChMinutes] = useState(weeklyChallenge.timeLimitMin || 18);
  const [chStyle, setChStyle] = useState<WeeklyChallenge['styleFilter']>(
    weeklyChallenge.styleFilter || 'nta'
  );

  // Live Custom Question authoring state
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [qCh, setQCh] = useState<ChapterId>('kinetics');
  const [qBox, setQBox] = useState('Faculty Custom');
  const [qStyle, setQStyle] = useState<'rapid' | 'nta'>('nta');
  const [qType, setQType] = useState<'mcq' | 'numeric'>('mcq');
  const [qStem, setQStem] = useState('');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qAns, setQAns] = useState(0);
  const [qNumAns, setQNumAns] = useState('0');
  const [qNumTol, setQNumTol] = useState('0');
  const [qExp, setQExp] = useState('');
  const [qRedPen, setQRedPen] = useState('');

  useEffect(() => {
    setAnnouncement(adminConfig.announcement);
    setShowAnnouncement(adminConfig.showAnnouncement);
    setDefaultExamDate(adminConfig.defaultExamDate);
    setDefaultDailyGoal(adminConfig.defaultDailyGoal);
  }, [adminConfig]);

  useEffect(() => {
    setChTitle(weeklyChallenge.title || 'Sunday Physical Chemistry Sprint');
    setChNote(weeklyChallenge.note || '');
    setChActive(weeklyChallenge.active);
    setChChapters(
      weeklyChallenge.chapterIds?.length ? weeklyChallenge.chapterIds : CHAPTERS.map((c) => c.id)
    );
    setChCount(weeklyChallenge.questionCount || 15);
    setChMinutes(weeklyChallenge.timeLimitMin || 18);
    setChStyle(weeklyChallenge.styleFilter || 'nta');
  }, [weeklyChallenge]);

  const todayKey = getLocalDateKey();

  const kpis = useMemo(() => {
    const total = students.length;
    if (!total) {
      return {
        total: 0,
        completed: 0,
        activeToday: 0,
        avgMasteryPct: 0,
        avgSafeMarks: '0.0',
        totalSprints: 0,
      };
    }
    const completed = students.filter((s) => s.profileCompleted).length;
    const activeToday = students.filter(
      (s) => s.streak.todayDate === todayKey && s.streak.todayCount > 0
    ).length;
    const avgMastered =
      students.reduce((sum, s) => sum + s.stats.masteredCount, 0) / total;
    const avgSafeMarks =
      students.reduce((sum, s) => sum + s.stats.safeMarks, 0) / total;
    const totalSprints = students.reduce((sum, s) => sum + s.stats.totalSprints, 0);
    return {
      total,
      completed,
      activeToday,
      avgMasteryPct: Math.round((avgMastered / ALL_QUESTIONS.length) * 100),
      avgSafeMarks: avgSafeMarks.toFixed(1),
      totalSprints,
    };
  }, [students, todayKey]);

  const batchCodes = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      if (s.studentProfile.batchCode) set.add(s.studentProfile.batchCode);
    }
    return Array.from(set).sort();
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => {
        if (examFilter !== 'all' && s.studentProfile.targetExam !== examFilter) return false;
        if (classFilter !== 'all' && s.studentProfile.studentClass !== classFilter) return false;
        if (batchFilter !== 'all' && s.studentProfile.batchCode !== batchFilter) return false;
        if (statusFilter === 'complete' && !s.profileCompleted) return false;
        if (statusFilter === 'pending' && s.profileCompleted) return false;
        if (!q) return true;
        return (
          s.displayName.toLowerCase().includes(q) ||
          s.studentProfile.nickname.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.studentProfile.coaching.toLowerCase().includes(q) ||
          (s.studentProfile.batchCode || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'mastered') return b.stats.masteredCount - a.stats.masteredCount;
        if (sortBy === 'safeMarks') return b.stats.safeMarks - a.stats.safeMarks;
        if (sortBy === 'sprints') return b.stats.totalSprints - a.stats.totalSprints;
        if (sortBy === 'streak') {
          return getEffectiveStreak(b.streak, todayKey).current - getEffectiveStreak(a.streak, todayKey).current;
        }
        return (b.updatedAtMs || 0) - (a.updatedAtMs || 0);
      });
  }, [students, search, examFilter, classFilter, batchFilter, statusFilter, sortBy, todayKey]);

  const cohortBreakdown = useMemo(() => {
    const byExam = new Map<string, number>();
    const byClass = new Map<string, number>();
    const byCoaching = new Map<string, number>();
    const byBatch = new Map<
      string,
      { count: number; totalMastered: number; totalWeak: number; totalMarks: number; activeToday: number }
    >();
    for (const s of students) {
      const ex = s.studentProfile.targetExam || 'Unset';
      const cl = s.studentProfile.studentClass || 'Unset';
      const co = s.studentProfile.coaching.trim() || 'Unspecified';
      const ba = s.studentProfile.batchCode || 'No Batch';
      byExam.set(ex, (byExam.get(ex) ?? 0) + 1);
      byClass.set(cl, (byClass.get(cl) ?? 0) + 1);
      byCoaching.set(co, (byCoaching.get(co) ?? 0) + 1);
      const cur = byBatch.get(ba) ?? {
        count: 0,
        totalMastered: 0,
        totalWeak: 0,
        totalMarks: 0,
        activeToday: 0,
      };
      cur.count += 1;
      cur.totalMastered += s.stats.masteredCount;
      cur.totalWeak += s.stats.weakCount;
      cur.totalMarks += s.stats.safeMarks;
      if (s.streak.todayDate === todayKey && s.streak.todayCount > 0) cur.activeToday += 1;
      byBatch.set(ba, cur);
    }
    const sortEntries = (m: Map<string, number>) =>
      Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
    const leaderboard = students
      .slice()
      .sort(
        (a, b) =>
          b.stats.safeMarks - a.stats.safeMarks ||
          b.stats.masteredCount - a.stats.masteredCount ||
          getEffectiveStreak(b.streak, todayKey).current - getEffectiveStreak(a.streak, todayKey).current
      )
      .slice(0, 12);
    const batchSummary = Array.from(byBatch.entries())
      .map(([batch, v]) => ({
        batch,
        count: v.count,
        activeToday: v.activeToday,
        avgMastered: Math.round(v.totalMastered / v.count),
        avgWeak: (v.totalWeak / v.count).toFixed(1),
        avgMarks: (v.totalMarks / v.count).toFixed(1),
      }))
      .sort((a, b) => b.count - a.count);
    return {
      exams: sortEntries(byExam),
      classes: sortEntries(byClass),
      coaching: sortEntries(byCoaching).slice(0, 8),
      leaderboard,
      batchSummary,
    };
  }, [students, todayKey]);

  const openInspector = async (student: StudentProfile) => {
    setSelectedStudent(student);
    setInspected(null);
    setLoadingInspect(true);
    try {
      const data = await inspectStudentForAdmin(student.uid);
      setInspected(data);
    } catch {
      setInspected(null);
    } finally {
      setLoadingInspect(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildStudentsCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grit-students-${todayKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportStudentJson = () => {
    if (!selectedStudent || !inspected) return;
    const payload = {
      app: 'GRIT Physical Chemistry CBT',
      exportedByAdmin: ADMIN_EMAIL,
      student: {
        uid: selectedStudent.uid,
        name: selectedStudent.displayName,
        email: selectedStudent.email,
        profile: selectedStudent.studentProfile,
      },
      progress: inspected.progress,
      sprintsCount: inspected.sprints.length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grit-student-${selectedStudent.uid.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveConfig({
      announcement,
      showAnnouncement,
      defaultExamDate,
      defaultDailyGoal,
    });
  };

  return (
    <main className="max-w-6xl mx-auto px-5 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--sigt)] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin Console · {ADMIN_EMAIL}
          </div>
          <h1 className="font-serif-editorial text-3xl font-medium tracking-tight">
            Student Cohort & Platform Control
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Batch PDF
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV ({filtered.length})
          </button>
          <button
            type="button"
            onClick={() => void onRefresh()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Students', value: kpis.total },
          { label: 'Profiles Complete', value: `${kpis.completed}/${kpis.total}` },
          { label: 'Active Today', value: kpis.activeToday },
          { label: 'Avg Mastery', value: `${kpis.avgMasteryPct}%` },
          { label: 'Avg Safe Marks', value: `${kpis.avgSafeMarks}/${MAX_SAFE_MARKS}` },
          { label: 'Total Sprints', value: kpis.totalSprints },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1"
          >
            <div className="text-[11px] text-[var(--muted)]">{k.label}</div>
            <div className="font-mono text-xl font-semibold tabular-nums text-[var(--ink)]">
              {k.value}
            </div>
          </div>
        ))}
      </section>

      {/* Tabs */}
      <div className="inline-flex flex-wrap rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5 gap-0.5">
        {(
          [
            ['roster', 'Students', Users],
            ['analytics', 'Cohort & Report', BarChart3],
            ['questions', `Questions (${customQuestions.length})`, FilePlus2],
            ['challenge', 'Weekly Challenge', Trophy],
            ['settings', 'Settings', Settings],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
              tab === id
                ? 'bg-[var(--ink)] text-[var(--paper)]'
                : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Student Roster */}
      {tab === 'roster' && (
        <section className="space-y-4">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, coaching..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
              />
            </div>

            <select
              value={examFilter}
              onChange={(e) => setExamFilter(e.target.value)}
              aria-label="Filter by target exam"
              className="md:col-span-2 h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
            >
              <option value="all">All Exams</option>
              {TARGET_EXAMS.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              aria-label="Filter by class"
              className="md:col-span-2 h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
            >
              <option value="all">All Classes</option>
              {STUDENT_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              aria-label="Filter by batch code"
              className="md:col-span-2 h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm font-mono text-[var(--ink)]"
            >
              <option value="all">All Batches</option>
              {batchCodes.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'complete' | 'pending')}
              aria-label="Filter by profile status"
              className="md:col-span-2 h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
            >
              <option value="all">All Profiles</option>
              <option value="complete">Completed</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort students"
              className="md:col-span-2 h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
            >
              <option value="updated">Recent Active</option>
              <option value="mastered">Most Mastered</option>
              <option value="safeMarks">Highest Marks</option>
              <option value="streak">Longest Streak</option>
              <option value="sprints">Most Sprints</option>
            </select>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-x-auto">
            {loading && students.length === 0 ? (
              <div className="p-8 text-xs text-[var(--muted)]">Loading student roster...</div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-xs text-[var(--muted)]">
                No students match your filters.
              </div>
            ) : (
              <table className="w-full text-left text-xs min-w-[820px]">
                <thead className="border-b border-[var(--line)] text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-3 py-3 font-semibold">Exam / Class</th>
                    <th className="px-3 py-3 font-semibold">Coaching</th>
                    <th className="px-3 py-3 font-semibold text-right">Mastery</th>
                    <th className="px-3 py-3 font-semibold text-right">Marks</th>
                    <th className="px-3 py-3 font-semibold text-right">Weak</th>
                    <th className="px-3 py-3 font-semibold text-right">Streak</th>
                    <th className="px-3 py-3 font-semibold text-right">Profile</th>
                    <th className="px-3 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {filtered.map((s) => {
                    const eff = getEffectiveStreak(s.streak, todayKey);
                    const comp = calculateProfileCompletion(
                      s.displayName,
                      s.photoURL,
                      s.studentProfile
                    );
                    return (
                      <tr key={s.uid} className="hover:bg-[var(--sidebar)]/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5 min-w-[180px]">
                            <StudentAvatar name={s.displayName} photoURL={s.photoURL} size="xs" />
                            <div className="min-w-0">
                              <div className="font-semibold text-[var(--ink)] truncate">
                                {s.displayName}
                                {s.studentProfile.nickname && (
                                  <span className="font-normal text-[var(--muted)]">
                                    {' '}({s.studentProfile.nickname})
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--muted)] truncate">
                                {s.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-[var(--ink-2)] whitespace-nowrap">
                          {s.studentProfile.targetExam || '—'} ·{' '}
                          {s.studentProfile.studentClass || '—'}
                        </td>
                        <td className="px-3 py-3 text-[var(--muted)] truncate max-w-[140px]">
                          {s.studentProfile.coaching || '—'}
                          {s.studentProfile.batchCode && (
                            <span className="ml-1.5 font-mono text-[10px] font-semibold text-[var(--sigt)]">
                              [{s.studentProfile.batchCode}]
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[var(--ink)]">
                          {s.stats.masteredCount}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[var(--ok-text)]">
                          {s.stats.safeMarks}/{s.studentProfile.targetScore}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[var(--err-text)]">
                          {s.stats.weakCount}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[var(--ink)]">
                          {eff.current}d ({eff.todayCount}/{s.studentProfile.dailyGoal})
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-[var(--muted)]">
                          {comp.percent}%
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void openInspector(s)}
                            className="px-2.5 py-1 rounded-md border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* Tab 2: Cohort Analytics, Leaderboard & Weakness Summary */}
      {tab === 'analytics' && (
        <section className="space-y-6">
          <div className="grid gap-5 md:grid-cols-3">
            {[
              { title: 'By Target Exam', items: cohortBreakdown.exams },
              { title: 'By Class / Grade', items: cohortBreakdown.classes },
              { title: 'Top Coaching / Schools', items: cohortBreakdown.coaching },
            ].map((group) => (
              <div
                key={group.title}
                className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3"
              >
                <h2 className="font-serif-editorial text-lg font-medium">{group.title}</h2>
                {group.items.length === 0 ? (
                  <p className="text-xs text-[var(--muted)]">No student data yet.</p>
                ) : (
                  <div className="space-y-3">
                    {group.items.map(([label, count]) => {
                      const pct = students.length ? Math.round((count / students.length) * 100) : 0;
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="text-[var(--ink-2)] truncate">{label}</span>
                            <span className="font-mono tabular-nums text-[var(--muted)] shrink-0">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--sigt)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Cohort Leaderboard */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-editorial text-lg font-medium">Cohort Leaderboard</h2>
                <span className="text-[11px] font-mono text-[var(--muted)]">Top {cohortBreakdown.leaderboard.length}</span>
              </div>
              {cohortBreakdown.leaderboard.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">No students yet.</p>
              ) : (
                <div className="divide-y divide-[var(--line)] text-xs">
                  {cohortBreakdown.leaderboard.map((s, idx) => (
                    <div key={s.uid} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono w-5 text-[var(--muted)] tabular-nums">#{idx + 1}</span>
                        <StudentAvatar name={s.displayName} photoURL={s.photoURL} size="xs" />
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--ink)] truncate">{s.displayName}</div>
                          <div className="text-[11px] text-[var(--muted)] font-mono">
                            {s.studentProfile.batchCode || s.studentProfile.studentClass || 'General'}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono tabular-nums text-right shrink-0">
                        <span className="font-semibold text-[var(--ok-text)]">{s.stats.safeMarks}/{MAX_SAFE_MARKS}</span>
                        <span className="text-[var(--muted)]"> · {s.stats.masteredCount}Q</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Batch Weakness Summary Report */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-serif-editorial text-lg font-medium">Batch Weakness Summary</h2>
                <span className="text-[11px] font-mono text-[var(--muted)]">Avg per student</span>
              </div>
              {cohortBreakdown.batchSummary.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">No batch records yet.</p>
              ) : (
                <div className="divide-y divide-[var(--line)] text-xs">
                  {cohortBreakdown.batchSummary.map((row) => (
                    <div key={row.batch} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-[var(--ink)]">{row.batch}</div>
                        <div className="text-[11px] text-[var(--muted)]">
                          {row.count} students · {row.activeToday} active today
                        </div>
                      </div>
                      <div className="font-mono tabular-nums text-right shrink-0 space-y-0.5">
                        <div className="text-[var(--ink)]">
                          {row.avgMarks}/{MAX_SAFE_MARKS} marks · {row.avgMastered} mastered
                        </div>
                        <div className="text-[var(--err-text)] text-[11px]">
                          Avg weak bank: {row.avgWeak} Qs
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Tab 3: Live Custom Questions CRUD */}
      {tab === 'questions' && (
        <section className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!qStem.trim() || qStem.trim().length < 5) return;
              if (qType === 'mcq' && qOpts.some((o) => !o.trim())) return;
              await onSaveCustomQuestion({
                id: editingQId || '',
                ch: qCh,
                box: qBox,
                style: qStyle,
                qType,
                q: qStem,
                opts: qType === 'mcq' ? qOpts : [],
                ans: qType === 'mcq' ? qAns : 0,
                numericAns: qType === 'numeric' ? Number(qNumAns) || 0 : null,
                numericTolerance: qType === 'numeric' ? Number(qNumTol) || 0 : null,
                exp: qExp,
                redPen: qRedPen || qExp.slice(0, 180),
              });
              setEditingQId(null);
              setQStem('');
              setQOpts(['', '', '', '']);
              setQAns(0);
              setQNumAns('0');
              setQNumTol('0');
              setQExp('');
              setQRedPen('');
            }}
            className="lg:col-span-6 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-editorial text-xl font-medium">
                {editingQId ? `Edit ${editingQId}` : 'Add Live Custom Question'}
              </h2>
              {editingQId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingQId(null);
                    setQStem('');
                    setQOpts(['', '', '', '']);
                    setQExp('');
                    setQRedPen('');
                  }}
                  className="text-xs text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--ink-2)]">Chapter</span>
                <select
                  value={qCh}
                  onChange={(e) => setQCh(e.target.value as ChapterId)}
                  className="w-full h-9 px-2.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
                >
                  {CHAPTERS.map((c) => (
                    <option key={c.id} value={c.id}>{c.short}</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--ink-2)]">Type</span>
                <select
                  value={qType}
                  onChange={(e) => setQType(e.target.value as 'mcq' | 'numeric')}
                  className="w-full h-9 px-2.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
                >
                  <option value="mcq">MCQ (4 options)</option>
                  <option value="numeric">Numerical / Int</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[var(--ink-2)]">Tag</span>
                <select
                  value={qStyle}
                  onChange={(e) => setQStyle(e.target.value as 'rapid' | 'nta')}
                  className="w-full h-9 px-2.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
                >
                  <option value="nta">NTA Trap</option>
                  <option value="rapid">1-Liner Drill</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ink-2)]">Topic / Box label</span>
              <input
                type="text"
                maxLength={100}
                value={qBox}
                onChange={(e) => setQBox(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[var(--ink-2)]">Question Stem</span>
                <span className="font-mono text-[10px] text-[var(--muted)]">
                  LaTeX: $...$ · $$...$$ · \ce&#123;...&#125;
                </span>
              </div>
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={1000}
                value={qStem}
                onChange={(e) => setQStem(e.target.value)}
                placeholder="e.g. For \ce{N2 + 3H2 <=> 2NH3}, write $K_p$ using $\Delta n_g$."
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
              />
            </label>

            {qType === 'mcq' ? (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-[var(--ink-2)]">
                  Options (pick the correct letter)
                </span>
                {([0, 1, 2, 3] as const).map((idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="custom_correct"
                      checked={qAns === idx}
                      onChange={() => setQAns(idx)}
                      aria-label={`Mark option ${String.fromCharCode(65 + idx)} correct`}
                      className="accent-[var(--ok-border)]"
                    />
                    <span className="font-mono text-xs font-semibold w-4">{String.fromCharCode(65 + idx)}</span>
                    <input
                      type="text"
                      required
                      maxLength={300}
                      value={qOpts[idx]}
                      onChange={(e) => {
                        const next = [...qOpts] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setQOpts(next);
                      }}
                      placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--ink-2)]">Exact Answer</span>
                  <input
                    type="number"
                    step="any"
                    required
                    value={qNumAns}
                    onChange={(e) => setQNumAns(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-mono text-[var(--ink)]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--ink-2)]">Tolerance (±)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="any"
                    value={qNumTol}
                    onChange={(e) => setQNumTol(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-mono text-[var(--ink)]"
                  />
                </label>
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ink-2)]">Explanation</span>
              <textarea
                rows={2}
                maxLength={1200}
                value={qExp}
                onChange={(e) => setQExp(e.target.value)}
                placeholder="Step-by-step reasoning..."
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[var(--ink-2)]">Red-Pen One-Liner</span>
              <input
                type="text"
                maxLength={400}
                value={qRedPen}
                onChange={(e) => setQRedPen(e.target.value)}
                placeholder="Short memory hook shown in Red-Pen sheets"
                className="w-full h-9 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
              />
            </label>

            {(qStem.trim() || qExp.trim() || qOpts.some((o) => o.trim())) && (
              <div className="rounded-lg border border-[var(--chem)]/30 bg-[var(--paper)] p-3 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wide text-[var(--chem)] font-semibold">
                  Live MathJax Preview
                </div>
                {qStem.trim() && (
                  <div className="text-xs text-[var(--ink)] leading-relaxed">
                    <ChemText text={qStem} as="div" />
                  </div>
                )}
                {qType === 'mcq' && qOpts.some((o) => o.trim()) && (
                  <ul className="grid sm:grid-cols-2 gap-1 pt-1 text-[11px] text-[var(--ink-2)]">
                    {qOpts.map((opt, idx) =>
                      opt.trim() ? (
                        <li
                          key={idx}
                          className={`rounded border px-2 py-1 ${
                            idx === qAns
                              ? 'border-[var(--ok-border)] bg-[var(--ok-tint)]/50'
                              : 'border-[var(--line)]'
                          }`}
                        >
                          <strong className="font-mono mr-1">{String.fromCharCode(65 + idx)})</strong>
                          <ChemText text={opt} />
                        </li>
                      ) : null
                    )}
                  </ul>
                )}
                {qExp.trim() && (
                  <div className="text-[11px] text-[var(--muted)] pt-1 border-t border-[var(--line)]">
                    <ChemText text={qExp} as="div" />
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={savingQuestion}
              className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {savingQuestion ? 'Saving...' : editingQId ? 'Update Question' : 'Publish Question Live'}
            </button>
          </form>

          <div className="lg:col-span-6 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
            <h2 className="font-serif-editorial text-xl font-medium">
              Published Custom Questions ({customQuestions.length})
            </h2>
            {customQuestions.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">
                No custom questions published yet. Added questions merge immediately into every student&apos;s practice pool.
              </p>
            ) : (
              <div className="divide-y divide-[var(--line)] max-h-[520px] overflow-y-auto pr-1">
                {customQuestions.map((cq) => (
                  <div key={cq.id} className="py-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] text-[var(--muted)]">
                          {cq.id} · {cq.ch} · {cq.qType === 'numeric' ? `Numeric (${cq.numericAns})` : `MCQ (${String.fromCharCode(65 + cq.ans)})`}
                        </div>
                        <div className="text-xs font-medium text-[var(--ink)] line-clamp-2 mt-0.5">
                          <ChemText text={cq.q} />
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingQId(cq.id);
                            setQCh(cq.ch);
                            setQBox(cq.box);
                            setQStyle(cq.style);
                            setQType(cq.qType === 'numeric' ? 'numeric' : 'mcq');
                            setQStem(cq.q);
                            setQOpts(
                              cq.qType === 'numeric'
                                ? ['', '', '', '']
                                : [cq.opts[0] || '', cq.opts[1] || '', cq.opts[2] || '', cq.opts[3] || '']
                            );
                            setQAns(cq.ans || 0);
                            setQNumAns(String(cq.numericAns ?? 0));
                            setQNumTol(String(cq.numericTolerance ?? 0));
                            setQExp(cq.exp || '');
                            setQRedPen(cq.redPen || '');
                          }}
                          aria-label={`Edit ${cq.id}`}
                          className="p-1.5 rounded-md border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteCustomQuestion(cq.id)}
                          aria-label={`Delete ${cq.id}`}
                          className="p-1.5 rounded-md border border-[var(--line)] text-[var(--err-text)] hover:border-[var(--err-border)] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tab 4: Featured Weekly Challenge */}
      {tab === 'challenge' && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 max-w-2xl space-y-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sigt)]">
              <Trophy className="w-3.5 h-3.5" />
              Featured Student Sprint
            </div>
            <h2 className="font-serif-editorial text-xl font-medium">Assign Weekly Challenge</h2>
            <p className="text-xs text-[var(--muted)]">
              Active challenges appear as a highlighted card on every student&apos;s Hub with one-click launch.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await onSaveChallenge({
                title: chTitle,
                chapterIds: chChapters,
                questionCount: chCount,
                timeLimitMin: chMinutes,
                styleFilter: chStyle,
                active: chActive,
                note: chNote,
              });
            }}
            className="space-y-4"
          >
            <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={chActive}
                onChange={(e) => setChActive(e.target.checked)}
                className="w-4 h-4 accent-[var(--sigt)]"
              />
              Activate Weekly Challenge on student Hub
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--ink-2)]">Challenge Title</span>
              <input
                type="text"
                maxLength={100}
                value={chTitle}
                onChange={(e) => setChTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--ink-2)]">Note / Target</span>
              <input
                type="text"
                maxLength={240}
                value={chNote}
                onChange={(e) => setChNote(e.target.value)}
                placeholder="e.g. Beat 80% accuracy on Electrochemistry + Kinetics traps"
                className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[var(--ink-2)]">Chapters Included</span>
              <div className="flex flex-wrap gap-1.5">
                {CHAPTERS.map((c) => {
                  const active = chChapters.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setChChapters((prev) =>
                          prev.includes(c.id)
                            ? prev.length > 1
                              ? prev.filter((id) => id !== c.id)
                              : prev
                            : [...prev, c.id]
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        active
                          ? 'border-[var(--ink)] bg-[var(--selected)] text-[var(--ink)]'
                          : 'border-[var(--line)] bg-[var(--paper)] text-[var(--muted)]'
                      }`}
                    >
                      {c.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--ink-2)]">Questions</span>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={chCount}
                  onChange={(e) => setChCount(Math.max(5, Math.min(60, Number(e.target.value) || 15)))}
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm font-mono text-[var(--ink)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--ink-2)]">Timer (min)</span>
                <input
                  type="number"
                  min={3}
                  max={180}
                  value={chMinutes}
                  onChange={(e) => setChMinutes(Math.max(3, Math.min(180, Number(e.target.value) || 18)))}
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm font-mono text-[var(--ink)]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--ink-2)]">Question Style</span>
                <select
                  value={chStyle}
                  onChange={(e) => setChStyle(e.target.value as WeeklyChallenge['styleFilter'])}
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
                >
                  <option value="all">All Mix</option>
                  <option value="nta">NTA Traps</option>
                  <option value="rapid">1-Liners</option>
                  <option value="numeric">Numerical / Int</option>
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-mono text-[var(--muted)]">
                {weeklyChallenge.updatedAtMs
                  ? `Updated ${formatRelativeDate(weeklyChallenge.updatedAtMs)}`
                  : 'Not published yet'}
              </span>
              <button
                type="submit"
                disabled={savingChallenge}
                className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {savingChallenge ? 'Publishing...' : 'Save Weekly Challenge'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Tab 3: Platform Settings */}
      {tab === 'settings' && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 max-w-2xl space-y-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sigt)]">
              <Megaphone className="w-3.5 h-3.5" />
              Global Hub Configuration
            </div>
            <h2 className="font-serif-editorial text-xl font-medium">
              Announcement & Default Student Targets
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Published announcements appear at the top of every signed-in student&apos;s Chapters Hub. Default date and goal pre-fill onboarding for new sign-ups.
            </p>
          </div>

          <form onSubmit={handleSettingsSubmit} className="space-y-4">
            <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={showAnnouncement}
                onChange={(e) => setShowAnnouncement(e.target.checked)}
                className="w-4 h-4 accent-[var(--ink)]"
              />
              Display announcement banner on student Hub
            </label>

            <label className="space-y-1.5 block">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink-2)]">
                <span>Announcement Text</span>
                <span className="font-mono text-[var(--muted)] tabular-nums">
                  {announcement.length}/280
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={280}
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                placeholder="e.g. Complete Chemical Kinetics + Equilibrium NTA Trap drill before Sunday!"
                className="w-full px-3 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] resize-none"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Default Exam Date (for new students)
                </span>
                <input
                  type="date"
                  value={defaultExamDate}
                  onChange={(e) => setDefaultExamDate(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm font-mono text-[var(--ink)]"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Default Daily Question Goal (5–200)
                </span>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={defaultDailyGoal}
                  onChange={(e) =>
                    setDefaultDailyGoal(Math.min(200, Math.max(5, Number(e.target.value) || 30)))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm font-mono text-[var(--ink)]"
                />
              </label>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-mono text-[var(--muted)]">
                {adminConfig.updatedAtMs
                  ? `Last saved ${formatRelativeDate(adminConfig.updatedAtMs)}`
                  : 'Not yet published'}
              </span>
              <button
                type="submit"
                disabled={savingConfig}
                className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {savingConfig ? 'Publishing...' : 'Save Platform Settings'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Student Inspector Modal */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
          onClick={() => setSelectedStudent(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--line)]">
              <div className="flex items-center gap-3 min-w-0">
                <StudentAvatar
                  name={selectedStudent.displayName}
                  photoURL={selectedStudent.photoURL}
                  size="md"
                />
                <div className="min-w-0">
                  <h2 className="font-serif-editorial text-xl font-medium truncate">
                    {selectedStudent.displayName}
                  </h2>
                  <div className="text-xs text-[var(--muted)] truncate font-mono">
                    {selectedStudent.email} · {selectedStudent.studentProfile.targetExam || 'No exam'} ·{' '}
                    {selectedStudent.studentProfile.studentClass || 'No class'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {inspected && (
                  <button
                    type="button"
                    onClick={handleExportStudentJson}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    JSON
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedStudent(null)}
                  aria-label="Close inspector"
                  className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-5 space-y-5">
              {/* Profile Details Summary */}
              <div className="grid gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 space-y-0.5">
                  <div className="text-[var(--muted)]">Coaching / School</div>
                  <div className="font-medium text-[var(--ink)]">
                    {selectedStudent.studentProfile.coaching || 'Not provided'}
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 space-y-0.5">
                  <div className="text-[var(--muted)]">Exam Attempt</div>
                  <div className="font-medium text-[var(--ink)]">
                    {selectedStudent.studentProfile.attemptYear || '—'}{' '}
                    {selectedStudent.studentProfile.attemptSession || ''}
                    {selectedStudent.studentProfile.examDate
                      ? ` (${selectedStudent.studentProfile.examDate})`
                      : ''}
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 space-y-0.5">
                  <div className="text-[var(--muted)]">Daily Goal / Target Score</div>
                  <div className="font-mono font-semibold text-[var(--ink)]">
                    {selectedStudent.studentProfile.dailyGoal} Q/day ·{' '}
                    {selectedStudent.studentProfile.targetScore}/{MAX_SAFE_MARKS} marks
                  </div>
                </div>
              </div>

              {selectedStudent.studentProfile.bio && (
                <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 text-xs italic text-[var(--ink-2)]">
                  &ldquo;{selectedStudent.studentProfile.bio}&rdquo;
                </div>
              )}

              {loadingInspect ? (
                <div className="text-xs text-[var(--muted)] py-6 text-center">
                  Loading student progress, sprints, and backups...
                </div>
              ) : inspected ? (
                <>
                  {/* Chapter Mastery Bars */}
                  <div className="space-y-2.5">
                    <h3 className="font-serif-editorial text-base font-medium">
                      Chapter Mastery Breakdown
                    </h3>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {CHAPTERS.map((ch) => {
                        const qs = ALL_QUESTIONS.filter((q) => q.ch === ch.id);
                        const m = qs.filter((q) => inspected.progress.mastered[q.id]).length;
                        const w = qs.filter((q) => inspected.progress.weak[q.id]).length;
                        const pct = qs.length ? Math.round((m / qs.length) * 100) : 0;
                        return (
                          <div
                            key={ch.id}
                            className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 space-y-1.5"
                          >
                            <div className="flex items-center justify-between text-xs gap-2">
                              <span className="font-medium text-[var(--ink)] truncate">
                                {ch.short}
                              </span>
                              <span className="font-mono text-[var(--muted)] tabular-nums shrink-0">
                                {m}/{qs.length} ({pct}%){w > 0 ? ` · ${w}w` : ''}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--ok-border)]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sprint History */}
                  <div className="space-y-2">
                    <h3 className="font-serif-editorial text-base font-medium">
                      Recent Sprints ({inspected.sprints.length})
                    </h3>
                    {inspected.sprints.length === 0 ? (
                      <p className="text-xs text-[var(--muted)]">No sprints logged yet.</p>
                    ) : (
                      <div className="rounded-lg border border-[var(--line)] divide-y divide-[var(--line)] overflow-hidden">
                        {inspected.sprints.slice(0, 8).map((sp) => (
                          <div
                            key={sp.id}
                            className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-medium text-[var(--ink)] truncate">
                                {sp.title}
                              </div>
                              <div className="text-[11px] text-[var(--muted)] font-mono">
                                {formatRelativeDate(sp.completedAtMs)} · {sp.avgPaceSec}s/Q
                              </div>
                            </div>
                            <div className="font-mono tabular-nums shrink-0 text-right">
                              <span className="font-semibold text-[var(--ink)]">
                                {sp.jeeScore >= 0 ? `+${sp.jeeScore}` : sp.jeeScore}/{sp.maxScore}
                              </span>{' '}
                              <span className="text-[var(--ok-text)]">({sp.accuracy}%)</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Backups Count */}
                  <div className="text-xs font-mono text-[var(--muted)]">
                    Cloud backup snapshots saved: {inspected.backups.length}
                  </div>
                </>
              ) : (
                <div className="text-xs text-[var(--err-text)]">
                  Could not load detailed records for this student.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
