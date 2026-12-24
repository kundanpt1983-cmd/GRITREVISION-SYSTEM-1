import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  ClipboardList,
  Download,
  FilePlus2,
  FileText,
  History,
  LayoutDashboard,
  MessageSquarePlus,
  Printer,
  RefreshCw,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ALL_QUESTIONS } from '../data/questionBank';
import { NUMERIC_QUESTIONS } from '../data/numericQuestions';
import {
  deleteAnnouncement,
  deleteAssignedMock,
  deleteBatchAssignment,
  deleteBatchCatalogEntry,
  deleteCustomSwitchboardEntry,
  deleteMentorNote,
  deleteMockTemplate,
  fetchAdminInterventions,
  fetchAllErrataReports,
  fetchAnnouncements,
  fetchAssignedMocks,
  fetchAuditLogs,
  fetchBatchAssignments,
  fetchBatchCatalog,
  fetchCustomSwitchboard,
  fetchFeatureFlags,
  fetchMockTemplates,
  fetchStudentMentorNotes,
  logAdminAction,
  saveAdminIntervention,
  saveAnnouncement,
  saveAssignedMock,
  saveBatchAssignment,
  saveBatchCatalogEntry,
  saveCustomSwitchboardEntry,
  saveFeatureFlags,
  saveMockTemplate,
  saveOwnerProfileDoc,
  sendMentorNote,
  updateErrataStatus,
  assignStudentBatchCode,
  DEFAULT_FEATURE_FLAGS,
} from '../services/adminCommandService';
import {
  inspectStudentForAdmin,
  DEFAULT_OWNER_PROFILE,
  type InspectedStudentData,
} from '../services/studentStorage';
import type {
  AdminAnnouncement,
  AdminAuditLog,
  AdminBackupPayload,
  AdminConfig,
  AdminIntervention,
  AssignedMock,
  BatchAssignment,
  BatchCatalogEntry,
  CustomQuestionInput,
  CustomSwitchboardEntry,
  ErrataReport,
  ErrataStatus,
  FeatureFlags,
  InterventionStatus,
  MentorNote,
  MentorNoteCategory,
  MockTemplate,
  OwnerProfile,
  Question,
  StudentProfile,
  TargetExam,
  WeeklyChallenge,
} from '../types/grit';
import {
  computeAtRiskStudents,
  computeCohortMatrix,
  type StudentRiskAssessment,
} from '../utils/adminCommandLogic';
import { formatRelativeDate, MAX_SAFE_MARKS } from '../utils/gritLogic';
import {
  ADMIN_EMAIL,
  buildStudentsCsv,
  calculateProfileCompletion,
  getLocalDateKey,
  STUDENT_CLASSES,
  TARGET_EXAMS,
} from '../utils/profileLogic';
import { StudentAvatar } from './StudentAvatar';
import { AdminCommandPalette } from './admin/AdminCommandPalette';
import { AdminContentStudio } from './admin/AdminContentStudio';
import { AdminDppBuilder } from './admin/AdminDppBuilder';
import { AdminHealthAndErrata } from './admin/AdminHealthAndErrata';
import { AdminOpsAndControls } from './admin/AdminOpsAndControls';
import { AdminReportCardModal } from './admin/AdminReportCardModal';

interface AdminViewProps {
  students: StudentProfile[];
  loading: boolean;
  adminConfig: AdminConfig;
  weeklyChallenge: WeeklyChallenge;
  customQuestions: Question[];
  ownerProfile?: OwnerProfile;
  featureFlags?: FeatureFlags;
  savingConfig: boolean;
  savingChallenge?: boolean;
  savingQuestion?: boolean;
  onRefresh: () => Promise<void>;
  onSaveConfig: (cfg: Omit<AdminConfig, 'updatedBy' | 'updatedAtMs'>) => Promise<void>;
  onSaveChallenge: (ch: Omit<WeeklyChallenge, 'updatedBy' | 'updatedAtMs'>) => Promise<void>;
  onSaveCustomQuestion: (input: CustomQuestionInput) => Promise<void>;
  onDeleteCustomQuestion: (id: string) => Promise<void>;
  onFeatureFlagsUpdated?: (flags: FeatureFlags) => void;
  onOwnerProfileUpdated?: (owner: OwnerProfile) => void;
}

type AdminSection =
  | 'overview'
  | 'roster'
  | 'radar'
  | 'studio'
  | 'health'
  | 'dpp'
  | 'exams'
  | 'controls'
  | 'audit';

const RAIL_GROUPS: Array<{
  group: string;
  items: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard }>;
}> = [
  {
    group: 'Command',
    items: [{ id: 'overview', label: 'Overview', icon: LayoutDashboard }],
  },
  {
    group: 'Coaching',
    items: [
      { id: 'roster', label: 'Roster & Batches', icon: Users },
      { id: 'radar', label: 'Intervention Radar', icon: AlertTriangle },
    ],
  },
  {
    group: 'Content',
    items: [
      { id: 'studio', label: 'Question Studio', icon: FilePlus2 },
      { id: 'health', label: 'Health & Errata', icon: ShieldAlert },
      { id: 'dpp', label: 'DPP Paper Builder', icon: FileText },
    ],
  },
  {
    group: 'Operations',
    items: [
      { id: 'exams', label: 'Exams & Tasks', icon: ClipboardList },
      { id: 'controls', label: 'Controls & Brand', icon: Settings2 },
      { id: 'audit', label: 'Audit & Backups', icon: History },
    ],
  },
];

export function AdminView({
  students,
  loading,
  adminConfig,
  weeklyChallenge,
  customQuestions,
  ownerProfile: initialOwner,
  featureFlags: initialFlags,
  savingConfig,
  savingChallenge = false,
  savingQuestion = false,
  onRefresh,
  onSaveConfig,
  onSaveChallenge,
  onSaveCustomQuestion,
  onDeleteCustomQuestion,
  onFeatureFlagsUpdated,
  onOwnerProfileUpdated,
}: AdminViewProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loadingExt, setLoadingExt] = useState(false);

  // Extended command center state
  const [batches, setBatches] = useState<BatchCatalogEntry[]>([]);
  const [interventions, setInterventions] = useState<Record<string, AdminIntervention>>({});
  const [customSwitchboard, setCustomSwitchboard] = useState<CustomSwitchboardEntry[]>([]);
  const [errataReports, setErrataReports] = useState<ErrataReport[]>([]);
  const [announcements, setAnnouncements] = useState<AdminAnnouncement[]>([]);
  const [mockTemplates, setMockTemplates] = useState<MockTemplate[]>([]);
  const [assignedMocks, setAssignedMocks] = useState<AssignedMock[]>([]);
  const [batchAssignments, setBatchAssignments] = useState<BatchAssignment[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags>(initialFlags || DEFAULT_FEATURE_FLAGS);
  const [ownerProfile, setOwnerProfile] = useState<OwnerProfile>(initialOwner || DEFAULT_OWNER_PROFILE);

  // Roster filters
  const [search, setSearch] = useState('');
  const [batchFilter, setBatchFilter] = useState('all');
  const [examFilter, setExamFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');

  // Batch Catalog create form
  const [newBatchCode, setNewBatchCode] = useState('');
  const [newBatchName, setNewBatchName] = useState('');
  const [newBatchExam, setNewBatchExam] = useState<TargetExam>('JEE Main');
  const [newBatchGoal, setNewBatchGoal] = useState(180);

  // Bulk broadcast modal
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastBatch, setBroadcastBatch] = useState('');
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [broadcastCat, setBroadcastCat] = useState<MentorNoteCategory>('reminder');
  const [broadcasting, setBroadcasting] = useState(false);

  // Jump edit question from Errata/Health
  const [editQuestionId, setEditQuestionId] = useState<string | null>(null);

  // Student drawer + mentor notes + private intervention + report card
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [inspected, setInspected] = useState<InspectedStudentData | null>(null);
  const [loadingInspect, setLoadingInspect] = useState(false);
  const [studentNotes, setStudentNotes] = useState<MentorNote[]>([]);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteCat, setNoteCat] = useState<MentorNoteCategory>('action');
  const [intStatus, setIntStatus] = useState<InterventionStatus>('needs_call');
  const [intFollowUp, setIntFollowUp] = useState('');
  const [intPrivateNote, setIntPrivateNote] = useState('');
  const [reportAssessments, setReportAssessments] = useState<StudentRiskAssessment[] | null>(null);
  const [reportTitle, setReportTitle] = useState('Parent & Teacher Progress Report Card');
  const [mentorNotesCache, setMentorNotesCache] = useState<Record<string, MentorNote[]>>({});

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  const loadExtended = useCallback(async () => {
    setLoadingExt(true);
    try {
      const [b, iv, sw, er, an, tpl, mk, hw, lg, ff] = await Promise.all([
        fetchBatchCatalog(true),
        fetchAdminInterventions(),
        fetchCustomSwitchboard(true),
        fetchAllErrataReports(),
        fetchAnnouncements(true),
        fetchMockTemplates(),
        fetchAssignedMocks(true),
        fetchBatchAssignments(true),
        fetchAuditLogs(),
        fetchFeatureFlags(),
      ]);
      setBatches(b);
      setInterventions(iv);
      setCustomSwitchboard(sw);
      setErrataReports(er);
      setAnnouncements(an);
      setMockTemplates(tpl);
      setAssignedMocks(mk);
      setBatchAssignments(hw);
      setAuditLogs(lg);
      setFeatureFlags(ff);
    } finally {
      setLoadingExt(false);
    }
  }, []);

  useEffect(() => {
    loadExtended();
  }, [loadExtended]);

  // Global Cmd/Ctrl + K shortcut inside Admin Console
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const allQuestions = useMemo(
    () => [...ALL_QUESTIONS, ...NUMERIC_QUESTIONS, ...customQuestions],
    [customQuestions]
  );
  const customQuestionIds = useMemo(
    () => new Set(customQuestions.map((q) => q.id)),
    [customQuestions]
  );

  const todayKey = getLocalDateKey();
  const riskAssessments = useMemo(
    () => computeAtRiskStudents(students, todayKey),
    [students, todayKey]
  );
  const riskMap = useMemo(
    () => new Map(riskAssessments.map((r) => [r.student.uid, r])),
    [riskAssessments]
  );
  const cohortMatrix = useMemo(
    () => computeCohortMatrix(students, todayKey),
    [students, todayKey]
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const b = (s.studentProfile.batchCode || 'UNASSIGNED').toUpperCase();
      if (batchFilter !== 'all' && b !== batchFilter) return false;
      if (examFilter !== 'all' && (s.studentProfile.targetExam || '') !== examFilter) return false;
      if (classFilter !== 'all' && (s.studentProfile.studentClass || '') !== classFilter) return false;
      if (!q) return true;
      return `${s.displayName} ${s.email} ${b} ${s.studentProfile.nickname}`.toLowerCase().includes(q);
    });
  }, [batchFilter, classFilter, examFilter, search, students]);

  const openStudentDrawer = async (s: StudentProfile) => {
    setSelectedStudent(s);
    setLoadingInspect(true);
    const existingInt = interventions[s.uid];
    setIntStatus(existingInt?.status || 'needs_call');
    setIntFollowUp(existingInt?.followUpDate || '');
    setIntPrivateNote(existingInt?.privateNote || '');
    try {
      const [detail, notes] = await Promise.all([
        inspectStudentForAdmin(s.uid),
        fetchStudentMentorNotes(s.uid),
      ]);
      setInspected(detail);
      setStudentNotes(notes);
      setMentorNotesCache((prev) => ({ ...prev, [s.uid]: notes }));
    } finally {
      setLoadingInspect(false);
    }
  };

  const handleBroadcast = async () => {
    if (!broadcastTitle.trim() || !broadcastBody.trim()) {
      notify('Enter both title and message for broadcast.');
      return;
    }
    const targets = students.filter((s) => {
      if (!broadcastBatch) return true;
      return (s.studentProfile.batchCode || '').toUpperCase() === broadcastBatch;
    });
    if (targets.length === 0) {
      notify('No students found in selected batch.');
      return;
    }
    setBroadcasting(true);
    const bid = `bc_${Date.now()}`;
    try {
      for (const st of targets) {
        await sendMentorNote(ADMIN_EMAIL, st.uid, {
          title: broadcastTitle,
          body: broadcastBody,
          category: broadcastCat,
          batchBroadcastId: bid,
        });
      }
      await logAdminAction(
        ADMIN_EMAIL,
        'BATCH_BROADCAST',
        'batch',
        broadcastBatch || 'ALL',
        `Broadcast "${broadcastTitle}" to ${targets.length} students`
      );
      setBroadcastOpen(false);
      setBroadcastTitle('');
      setBroadcastBody('');
      notify(`Sent mentor note to ${targets.length} students.`);
      loadExtended();
    } finally {
      setBroadcasting(false);
    }
  };

  const handleExportRosterCsv = () => {
    const csv = buildStudentsCsv(filteredStudents);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grit_roster_${batchFilter.toLowerCase()}_${todayKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredStudents.length} students to CSV.`);
  };

  const openReportForFiltered = () => {
    const list = filteredStudents
      .map((s) => riskMap.get(s.uid))
      .filter((x): x is StudentRiskAssessment => Boolean(x));
    if (list.length === 0) return;
    setReportTitle(
      batchFilter === 'all'
        ? `All Students Report Packet (${list.length})`
        : `Batch ${batchFilter} Report Packet (${list.length})`
    );
    setReportAssessments(list);
  };

  const flatTabs = RAIL_GROUPS.flatMap((g) =>
    g.items.map((i) => ({ id: i.id, label: i.label, group: g.group }))
  );
  const currentTabLabel = flatTabs.find((t) => t.id === section)?.label || 'Overview';

  const openErrataCount = errataReports.filter((e) => e.status === 'open').length;
  const atRiskCount = riskAssessments.filter((r) => r.tier !== 'healthy').length;
  const activeStudents7d = riskAssessments.filter((r) => r.daysInactive <= 7).length;
  const avgSafeMarks =
    students.length === 0
      ? 0
      : Math.round((students.reduce((s, x) => s + x.stats.safeMarks, 0) / students.length) * 10) / 10;

  const topPerformers = [...riskAssessments]
    .sort((a, b) => b.student.stats.safeMarks - a.student.stats.safeMarks)
    .slice(0, 5);
  const slippingStudents = riskAssessments.filter((r) => r.tier !== 'healthy').slice(0, 5);

  const uniqueBatchOptions = Array.from(
    new Set([
      ...batches.map((b) => b.code.toUpperCase()),
      ...students.map((s) => (s.studentProfile.batchCode || 'UNASSIGNED').toUpperCase()),
    ])
  ).sort();

  const handleRestoreBackup = async (
    payload: Partial<AdminBackupPayload>,
    sections: string[]
  ) => {
    if (sections.includes('settings') && payload.adminConfig) {
      await onSaveConfig({
        announcement: payload.adminConfig.announcement,
        showAnnouncement: payload.adminConfig.showAnnouncement,
        defaultExamDate: payload.adminConfig.defaultExamDate,
        defaultDailyGoal: payload.adminConfig.defaultDailyGoal,
      });
    }
    if (sections.includes('flags') && payload.featureFlags) {
      const saved = await saveFeatureFlags(ADMIN_EMAIL, payload.featureFlags);
      setFeatureFlags(saved);
      onFeatureFlagsUpdated?.(saved);
    }
    if (sections.includes('announcements') && Array.isArray(payload.announcements)) {
      for (const a of payload.announcements.slice(0, 30)) {
        await saveAnnouncement(ADMIN_EMAIL, a);
      }
    }
    if (sections.includes('templates') && Array.isArray(payload.mockTemplates)) {
      for (const t of payload.mockTemplates.slice(0, 30)) {
        await saveMockTemplate(ADMIN_EMAIL, t);
      }
    }
    if (sections.includes('customQuestions') && Array.isArray(payload.customQuestions)) {
      for (const q of payload.customQuestions.slice(0, 60)) {
        await onSaveCustomQuestion(q);
      }
    }
    await logAdminAction(
      ADMIN_EMAIL,
      'RESTORE_BACKUP',
      'backup',
      'admin_backup',
      `Restored sections: ${sections.join(', ')}`
    );
    await loadExtended();
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#f8fafc] text-[#070a0f] dark:bg-[#070a0f] dark:text-[#f8fafc]">
      {/* Non-blocking Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 border border-teal-600 bg-[#070a0f] px-4 py-2.5 font-mono text-xs text-white print:hidden dark:border-[#2dd4bf] dark:text-[#2dd4bf]">
          {toast}
        </div>
      )}

      <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[232px_1fr]">
        {/* LEFT RAIL */}
        <aside className="border-b border-slate-300 bg-white px-3 py-4 print:hidden lg:min-h-[calc(100vh-4rem)] lg:border-b-0 lg:border-r dark:border-[#1c2633] dark:bg-[#0c1118]">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-200 px-2 pb-3 dark:border-[#1c2633]">
            <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-[#2dd4bf]" />
            <div>
              <div className="font-display text-xs font-black uppercase tracking-[0.16em]">
                Admin Console
              </div>
              <div className="font-mono text-[10px] text-slate-500">Teacher Command Desk</div>
            </div>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:block lg:space-y-5 lg:overflow-visible">
            {RAIL_GROUPS.map((grp) => (
              <div key={grp.group} className="shrink-0">
                <p className="hidden px-2 pb-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500 lg:block">
                  {grp.group}
                </p>
                <div className="flex gap-1 lg:flex-col lg:gap-0.5">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSection(item.id)}
                        className={`flex items-center gap-2 whitespace-nowrap border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                          active
                            ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                            : 'border-transparent text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:text-slate-300 dark:hover:border-[#1c2633] dark:hover:bg-[#111926]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                        {item.id === 'health' && openErrataCount > 0 && (
                          <span className="ml-auto font-mono text-[10px] font-bold text-rose-500">
                            {openErrataCount}
                          </span>
                        )}
                        {item.id === 'radar' && atRiskCount > 0 && (
                          <span className="ml-auto font-mono text-[10px] font-bold text-amber-500">
                            {atRiskCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* MAIN VIEWPORT */}
        <div className="min-w-0">
          {/* Top Breadcrumb Bar */}
          <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 bg-[#f8fafc]/95 px-5 py-3 backdrop-blur print:hidden dark:border-[#1c2633] dark:bg-[#070a0f]/95">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider">
              <span className="text-slate-500">Admin</span>
              <span className="text-slate-400">/</span>
              <span className="font-bold text-slate-900 dark:text-white">{currentTabLabel}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 border border-slate-300 bg-white px-3 py-1.5 font-mono text-[11px] uppercase text-slate-600 hover:border-teal-500 dark:border-[#1c2633] dark:bg-[#0c1118] dark:text-slate-300"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Command</span>
                <span className="opacity-60">⌘K</span>
              </button>
              <button
                type="button"
                disabled={loading || loadingExt}
                onClick={async () => {
                  await Promise.all([onRefresh(), loadExtended()]);
                  notify('Synced latest roster and admin data.');
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border border-slate-900 bg-slate-900 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-white disabled:opacity-50 dark:border-[#f8fafc] dark:bg-[#f8fafc] dark:text-[#070a0f]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading || loadingExt ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </header>

          <main className="p-5 sm:p-6 space-y-6">
            {/* ===== OVERVIEW ===== */}
            {section === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
                  {[
                    ['Total Students', String(students.length), `${activeStudents7d} active 7d`],
                    ['At-Risk Alerts', String(atRiskCount), 'Needs check-in'],
                    ['Open Errata', String(openErrataCount), 'Student reports'],
                    ['Custom MCQs', String(customQuestions.length), `${allQuestions.length} total bank`],
                    ['Assigned Mocks', String(assignedMocks.length), `${batchAssignments.length} HW sprints`],
                    ['Avg Safe Marks', `${avgSafeMarks}`, `/${MAX_SAFE_MARKS} baseline`],
                  ].map(([k, v, sub]) => (
                    <div key={k} className="border border-slate-300 bg-white p-4 dark:border-[#1c2633] dark:bg-[#0c1118]">
                      <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{k}</div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums">{v}</div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-500">{sub}</div>
                    </div>
                  ))}
                </div>

                {/* Cohort Comparison Matrix */}
                <section className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-[#1c2633]">
                    <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider">
                      <BarChart3 className="h-4 w-4 text-teal-600 dark:text-[#2dd4bf]" />
                      Cohort Comparison Matrix
                    </div>
                    <button
                      type="button"
                      onClick={() => setBroadcastOpen(true)}
                      className="inline-flex items-center gap-1.5 border border-slate-300 px-2.5 py-1 font-mono text-[10px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                    >
                      <Send className="h-3 w-3" /> Broadcast Note
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="border-b border-slate-200 font-mono text-[10px] uppercase text-slate-500 dark:border-[#1c2633]">
                        <tr>
                          <th className="px-4 py-2.5">Batch</th>
                          <th className="px-4 py-2.5 text-right">Students</th>
                          <th className="px-4 py-2.5 text-right">Active 7d</th>
                          <th className="px-4 py-2.5 text-right">Avg Safe Marks</th>
                          <th className="px-4 py-2.5 text-right">Avg Mastered</th>
                          <th className="px-4 py-2.5 text-right">Avg Streak</th>
                          <th className="px-4 py-2.5 text-right">At-Risk</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono tabular-nums dark:divide-[#1c2633]">
                        {cohortMatrix.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                              No student profiles loaded yet.
                            </td>
                          </tr>
                        ) : (
                          cohortMatrix.map((c) => (
                            <tr key={c.batchCode} className="hover:bg-slate-50 dark:hover:bg-[#111926]">
                              <td className="px-4 py-2.5 font-bold text-teal-700 dark:text-[#2dd4bf]">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBatchFilter(c.batchCode);
                                    setSection('roster');
                                  }}
                                  className="hover:underline"
                                >
                                  {c.batchCode}
                                </button>
                              </td>
                              <td className="px-4 py-2.5 text-right">{c.count}</td>
                              <td className="px-4 py-2.5 text-right">{c.activePct}%</td>
                              <td className="px-4 py-2.5 text-right">{c.avgSafeMarks}</td>
                              <td className="px-4 py-2.5 text-right">{c.avgMastered}</td>
                              <td className="px-4 py-2.5 text-right">{c.avgStreak}d</td>
                              <td className={`px-4 py-2.5 text-right font-bold ${c.atRiskCount > 0 ? 'text-amber-500' : 'text-emerald-500'}`}>
                                {c.atRiskCount}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Top Movers vs Slipping */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <section className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
                    <div className="border-b border-slate-200 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider dark:border-[#1c2633]">
                      Top Performers (Safe Marks)
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-[#1c2633]">
                      {topPerformers.map((r) => (
                        <button
                          key={r.student.uid}
                          type="button"
                          onClick={() => openStudentDrawer(r.student)}
                          className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-slate-50 dark:hover:bg-[#111926]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <StudentAvatar name={r.student.displayName} photoURL={r.student.photoURL} size="sm" />
                            <div className="min-w-0">
                              <div className="truncate font-semibold">{r.student.displayName}</div>
                              <div className="font-mono text-[10px] text-slate-500">
                                {r.student.studentProfile.batchCode || 'UNASSIGNED'} · {r.effectiveStreak}d streak
                              </div>
                            </div>
                          </div>
                          <span className="font-mono text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {r.student.stats.safeMarks}m
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
                    <div className="border-b border-slate-200 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider dark:border-[#1c2633]">
                      Students Needing Follow-Up
                    </div>
                    <div className="divide-y divide-slate-200 dark:divide-[#1c2633]">
                      {slippingStudents.length === 0 ? (
                        <p className="p-6 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                          All students are currently healthy and active.
                        </p>
                      ) : (
                        slippingStudents.map((r) => (
                          <button
                            key={r.student.uid}
                            type="button"
                            onClick={() => openStudentDrawer(r.student)}
                            className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-slate-50 dark:hover:bg-[#111926]"
                          >
                            <div className="min-w-0">
                              <div className="truncate font-semibold">{r.student.displayName}</div>
                              <div className="truncate font-mono text-[10px] text-amber-600 dark:text-amber-400">
                                {r.reasons.join(' · ')}
                              </div>
                            </div>
                            <span className="font-mono text-xs font-bold uppercase text-rose-500">
                              {r.tier}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </section>
                </div>

                {/* Recent Audit */}
                <section className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
                  <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-[#1c2633]">
                    <span className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider">
                      <Activity className="h-4 w-4 text-teal-600 dark:text-[#2dd4bf]" />
                      Recent Admin Activity
                    </span>
                    <button
                      type="button"
                      onClick={() => setSection('audit')}
                      className="font-mono text-[10px] uppercase underline underline-offset-4 text-slate-500 hover:text-teal-500"
                    >
                      View All
                    </button>
                  </div>
                  <div className="divide-y divide-slate-200 dark:divide-[#1c2633]">
                    {auditLogs.slice(0, 5).map((l) => (
                      <div key={l.id} className="flex items-center justify-between px-4 py-2 text-xs">
                        <span className="truncate">
                          <strong className="mr-2 font-mono text-[10px] text-teal-600 dark:text-[#2dd4bf]">
                            {l.action}
                          </strong>
                          {l.summary}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-slate-500">
                          {l.createdAtMs ? formatRelativeDate(l.createdAtMs) : 'now'}
                        </span>
                      </div>
                    ))}
                    {auditLogs.length === 0 && (
                      <p className="px-4 py-5 font-mono text-xs text-slate-500">
                        Actions you perform in the command center appear here automatically.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* ===== ROSTER & BATCH CATALOG ===== */}
            {section === 'roster' && (
              <div className="space-y-6">
                {/* Batch Join-Code Catalog */}
                <section className="border border-slate-300 bg-white p-5 space-y-3 dark:border-[#1c2633] dark:bg-[#0c1118]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                    Cohort Join-Code Catalog
                  </p>
                  <div className="grid gap-2 md:grid-cols-5">
                    <input
                      value={newBatchCode}
                      onChange={(e) => setNewBatchCode(e.target.value.toUpperCase())}
                      placeholder="CODE (e.g. JEE27-A)"
                      className="border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-xs uppercase dark:border-[#1c2633]"
                    />
                    <input
                      value={newBatchName}
                      onChange={(e) => setNewBatchName(e.target.value)}
                      placeholder="Batch name"
                      className="border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
                    />
                    <select
                      value={newBatchExam}
                      onChange={(e) => setNewBatchExam(e.target.value as TargetExam)}
                      className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
                    >
                      {TARGET_EXAMS.map((ex) => (
                        <option key={ex} value={ex}>
                          {ex}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={10}
                      max={2000}
                      value={newBatchGoal}
                      onChange={(e) => setNewBatchGoal(Number(e.target.value) || 180)}
                      placeholder="Weekly goal"
                      className="border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-xs tabular-nums dark:border-[#1c2633]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!newBatchCode.trim()) return;
                        const saved = await saveBatchCatalogEntry(ADMIN_EMAIL, {
                          code: newBatchCode,
                          name: newBatchName || newBatchCode,
                          targetExam: newBatchExam,
                          weeklyGoal: newBatchGoal,
                          mentorLabel: 'Kundan',
                          active: true,
                        });
                        setBatches((prev) =>
                          [...prev.filter((x) => x.code !== saved.code), saved].sort((a, b) =>
                            a.code.localeCompare(b.code)
                          )
                        );
                        setNewBatchCode('');
                        setNewBatchName('');
                        notify(`Saved batch ${saved.code}`);
                      }}
                      className="bg-teal-600 px-3 py-1.5 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
                    >
                      Add Batch
                    </button>
                  </div>
                  {batches.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {batches.map((b) => (
                        <div
                          key={b.code}
                          className="inline-flex items-center gap-2 border border-slate-300 px-2.5 py-1 font-mono text-[11px] dark:border-[#1c2633]"
                        >
                          <span className="font-bold text-teal-700 dark:text-[#2dd4bf]">{b.code}</span>
                          <span className="text-slate-500">{b.name}</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteBatchCatalogEntry(ADMIN_EMAIL, b.code);
                              setBatches((prev) => prev.filter((x) => x.code !== b.code));
                              notify(`Removed batch ${b.code}`);
                            }}
                            className="text-rose-500"
                            title="Delete batch"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Filter Toolbar + Table */}
                <section className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-4 dark:border-[#1c2633]">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Search name, email, batch…"
                          className="border border-slate-300 bg-transparent py-1.5 pl-8 pr-3 text-xs outline-none focus:border-teal-500 dark:border-[#1c2633]"
                        />
                      </div>
                      <select
                        value={batchFilter}
                        onChange={(e) => setBatchFilter(e.target.value)}
                        className="border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
                      >
                        <option value="all">All Batches</option>
                        {uniqueBatchOptions.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                      <select
                        value={examFilter}
                        onChange={(e) => setExamFilter(e.target.value)}
                        className="border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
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
                        className="border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
                      >
                        <option value="all">All Classes</option>
                        {STUDENT_CLASSES.map((cl) => (
                          <option key={cl} value={cl}>
                            {cl}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setBroadcastOpen(true)}
                        className="inline-flex items-center gap-1.5 border border-slate-300 px-2.5 py-1.5 font-mono text-[11px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5" /> Broadcast
                      </button>
                      <button
                        type="button"
                        onClick={openReportForFiltered}
                        className="inline-flex items-center gap-1.5 border border-slate-300 px-2.5 py-1.5 font-mono text-[11px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                      >
                        <Printer className="h-3.5 w-3.5" /> Batch Packet
                      </button>
                      <button
                        type="button"
                        onClick={handleExportRosterCsv}
                        className="inline-flex items-center gap-1.5 bg-teal-600 px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
                      >
                        <Download className="h-3.5 w-3.5" /> CSV
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="border-b border-slate-200 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:border-[#1c2633]">
                        <tr>
                          <th className="px-4 py-2.5">Student</th>
                          <th className="px-4 py-2.5">Batch</th>
                          <th className="px-4 py-2.5 text-right">Safe Marks</th>
                          <th className="px-4 py-2.5 text-right">Mastered</th>
                          <th className="px-4 py-2.5 text-right">Weak</th>
                          <th className="px-4 py-2.5 text-right">Streak</th>
                          <th className="px-4 py-2.5 text-right">Profile</th>
                          <th className="px-4 py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-[#1c2633]">
                        {filteredStudents.map((s) => {
                          const risk = riskMap.get(s.uid);
                          const pct = calculateProfileCompletion(
                            s.displayName,
                            s.photoURL,
                            s.studentProfile
                          ).percent;
                          return (
                            <tr key={s.uid} className="hover:bg-slate-50 dark:hover:bg-[#111926]">
                              <td className="px-4 py-2.5">
                                <div className="flex items-center gap-2.5">
                                  <StudentAvatar name={s.displayName} photoURL={s.photoURL} size="sm" />
                                  <div>
                                    <div className="font-semibold">{s.displayName}</div>
                                    <div className="font-mono text-[10px] text-slate-500">{s.email}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-2.5">
                                <select
                                  value={(s.studentProfile.batchCode || '').toUpperCase()}
                                  onChange={async (e) => {
                                    const code = e.target.value;
                                    await assignStudentBatchCode(
                                      ADMIN_EMAIL,
                                      s.uid,
                                      s.studentProfile as unknown as Record<string, unknown>,
                                      code
                                    );
                                    await onRefresh();
                                    notify(`Updated batch for ${s.displayName} → ${code || 'UNASSIGNED'}`);
                                  }}
                                  className="border border-slate-300 bg-white px-1.5 py-1 font-mono text-[10px] uppercase dark:border-[#1c2633] dark:bg-[#070a0f]"
                                >
                                  <option value="">UNASSIGNED</option>
                                  {batches.map((b) => (
                                    <option key={b.code} value={b.code}>
                                      {b.code}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">
                                {s.stats.safeMarks}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                                {s.stats.masteredCount}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">
                                {s.stats.weakCount}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                                {risk?.effectiveStreak ?? 0}d
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-500">
                                {pct}%
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => openStudentDrawer(s)}
                                  className="border border-slate-300 px-2.5 py-1 font-mono text-[10px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                                >
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredStudents.length === 0 && (
                          <tr>
                            <td colSpan={8} className="px-4 py-10 text-center font-mono text-xs text-slate-500">
                              No students match the selected filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {/* ===== AT-RISK RADAR & PRIVATE INTERVENTIONS ===== */}
            {section === 'radar' && (
              <section className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
                <div className="border-b border-slate-200 px-5 py-4 dark:border-[#1c2633]">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400">
                    Admin-Only Private Triage
                  </p>
                  <h2 className="mt-1 text-lg font-bold">At-Risk Student Radar &amp; Follow-Up Tracker</h2>
                  <p className="text-xs text-slate-500">
                    Scores inactivity, weak-bank surges, broken streaks, and target-score gaps. Intervention statuses and private notes are strictly hidden from students.
                  </p>
                </div>
                <div className="divide-y divide-slate-200 dark:divide-[#1c2633]">
                  {riskAssessments.map((r) => {
                    const iv = interventions[r.student.uid];
                    return (
                      <div key={r.student.uid} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-xs">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`font-mono text-[10px] font-bold uppercase ${
                                r.tier === 'critical'
                                  ? 'text-rose-500'
                                  : r.tier === 'warning'
                                  ? 'text-amber-500'
                                  : 'text-emerald-500'
                              }`}
                            >
                              [{r.tier} · {r.riskScore}]
                            </span>
                            <span className="font-semibold">{r.student.displayName}</span>
                            <span className="font-mono text-[10px] text-slate-500">
                              {r.student.studentProfile.batchCode || 'UNASSIGNED'}
                            </span>
                          </div>
                          <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                            {r.reasons.length ? r.reasons.join(' · ') : 'Healthy cadence · keep encouraging!'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {iv && (
                            <span className="border border-slate-300 px-2 py-0.5 font-mono text-[10px] uppercase text-teal-700 dark:border-[#1c2633] dark:text-[#2dd4bf]">
                              {iv.status.replace('_', ' ')}
                              {iv.followUpDate ? ` · ${iv.followUpDate}` : ''}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => openStudentDrawer(r.student)}
                            className="border border-slate-300 px-2.5 py-1 font-mono text-[10px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                          >
                            Log Follow-Up
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setReportTitle(`${r.student.displayName} — Progress Report Card`);
                              setReportAssessments([r]);
                            }}
                            className="border border-slate-300 px-2.5 py-1 font-mono text-[10px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                          >
                            Report Card
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ===== QUESTION & SWITCHBOARD STUDIO ===== */}
            {section === 'studio' && (
              <AdminContentStudio
                allQuestions={allQuestions}
                customQuestions={customQuestions}
                customSwitchboard={customSwitchboard}
                savingQuestion={savingQuestion}
                initialEditQuestionId={editQuestionId}
                onClearInitialEdit={() => setEditQuestionId(null)}
                onSaveCustomQuestion={onSaveCustomQuestion}
                onDeleteCustomQuestion={onDeleteCustomQuestion}
                onSaveSwitchboard={async (entry) => {
                  const saved = await saveCustomSwitchboardEntry(ADMIN_EMAIL, entry);
                  setCustomSwitchboard((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
                }}
                onDeleteSwitchboard={async (id) => {
                  await deleteCustomSwitchboardEntry(ADMIN_EMAIL, id);
                  setCustomSwitchboard((prev) => prev.filter((x) => x.id !== id));
                  notify('Deleted switchboard entry.');
                }}
                onNotify={notify}
              />
            )}

            {/* ===== BANK HEALTH & ERRATA QUEUE ===== */}
            {section === 'health' && (
              <AdminHealthAndErrata
                allQuestions={allQuestions}
                customQuestionIds={customQuestionIds}
                errataReports={errataReports}
                onUpdateErrata={async (id, status: ErrataStatus, adminNote) => {
                  await updateErrataStatus(ADMIN_EMAIL, id, status, adminNote);
                  setErrataReports((prev) =>
                    prev.map((e) => (e.id === id ? { ...e, status, adminNote } : e))
                  );
                }}
                onJumpEditQuestion={(qId) => {
                  setEditQuestionId(qId);
                  setSection('studio');
                }}
                onNotify={notify}
              />
            )}

            {/* ===== DPP WORKSHEET BUILDER ===== */}
            {section === 'dpp' && <AdminDppBuilder allQuestions={allQuestions} />}

            {/* ===== EXAMS, CONTROLS, AUDIT ===== */}
            {(section === 'exams' || section === 'controls' || section === 'audit') && (
              <AdminOpsAndControls
                mode={section}
                adminEmail={ADMIN_EMAIL}
                students={students}
                batches={batches}
                adminConfig={adminConfig}
                featureFlags={featureFlags}
                ownerProfile={ownerProfile}
                weeklyChallenge={weeklyChallenge}
                announcements={announcements}
                mockTemplates={mockTemplates}
                assignedMocks={assignedMocks}
                batchAssignments={batchAssignments}
                customQuestions={customQuestions}
                customSwitchboard={customSwitchboard}
                errataReports={errataReports}
                auditLogs={auditLogs}
                savingConfig={savingConfig}
                savingChallenge={savingChallenge}
                onSaveConfig={onSaveConfig}
                onSaveChallenge={onSaveChallenge}
                onSaveFeatureFlags={async (fl) => {
                  const saved = await saveFeatureFlags(ADMIN_EMAIL, fl);
                  setFeatureFlags(saved);
                  onFeatureFlagsUpdated?.(saved);
                }}
                onSaveOwnerProfile={async (ow) => {
                  const saved = await saveOwnerProfileDoc(ADMIN_EMAIL, ow);
                  setOwnerProfile(saved);
                  onOwnerProfileUpdated?.(saved);
                }}
                onSaveAnnouncement={async (a) => {
                  const saved = await saveAnnouncement(ADMIN_EMAIL, a);
                  setAnnouncements((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
                }}
                onDeleteAnnouncement={async (id) => {
                  await deleteAnnouncement(ADMIN_EMAIL, id);
                  setAnnouncements((prev) => prev.filter((x) => x.id !== id));
                  notify('Deleted announcement.');
                }}
                onSaveMockTemplate={async (t) => {
                  const saved = await saveMockTemplate(ADMIN_EMAIL, t);
                  setMockTemplates((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
                }}
                onDeleteMockTemplate={async (id) => {
                  await deleteMockTemplate(ADMIN_EMAIL, id);
                  setMockTemplates((prev) => prev.filter((x) => x.id !== id));
                }}
                onSaveAssignedMock={async (m) => {
                  const saved = await saveAssignedMock(ADMIN_EMAIL, m);
                  setAssignedMocks((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
                }}
                onDeleteAssignedMock={async (id) => {
                  await deleteAssignedMock(ADMIN_EMAIL, id);
                  setAssignedMocks((prev) => prev.filter((x) => x.id !== id));
                }}
                onSaveBatchAssignment={async (hw) => {
                  const saved = await saveBatchAssignment(ADMIN_EMAIL, hw);
                  setBatchAssignments((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)]);
                }}
                onDeleteBatchAssignment={async (id) => {
                  await deleteBatchAssignment(ADMIN_EMAIL, id);
                  setBatchAssignments((prev) => prev.filter((x) => x.id !== id));
                }}
                onRestoreBackup={handleRestoreBackup}
                onNotify={notify}
              />
            )}
          </main>
        </div>
      </div>

      {/* ===== STUDENT INSPECT DRAWER (MENTOR NOTES + PRIVATE INTERVENTION + REPORT CARD) ===== */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/70 print:hidden"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="h-full w-full max-w-lg overflow-y-auto border-l border-slate-300 bg-white p-6 text-slate-900 dark:border-[#1c2633] dark:bg-[#0c1118] dark:text-[#f8fafc]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-[#1c2633]">
              <div className="flex items-center gap-3">
                <StudentAvatar name={selectedStudent.displayName} photoURL={selectedStudent.photoURL} size="md" />
                <div>
                  <h2 className="text-lg font-bold">{selectedStudent.displayName}</h2>
                  <p className="font-mono text-[11px] text-slate-500">
                    {selectedStudent.email} · {selectedStudent.studentProfile.batchCode || 'UNASSIGNED'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="border border-slate-300 p-1.5 dark:border-[#1c2633]"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  const r = riskMap.get(selectedStudent.uid);
                  if (r) {
                    setReportTitle(`${selectedStudent.displayName} — Report Card`);
                    setReportAssessments([r]);
                  }
                }}
                className="inline-flex items-center gap-1.5 bg-teal-600 px-3 py-1.5 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
              >
                <Printer className="h-3.5 w-3.5" /> Report Card (A4)
              </button>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([JSON.stringify({ profile: selectedStudent, inspected }, null, 2)], {
                    type: 'application/json',
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `student_${selectedStudent.uid}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 border border-slate-300 px-3 py-1.5 font-mono text-xs uppercase dark:border-[#1c2633]"
              >
                <Download className="h-3.5 w-3.5" /> Export JSON
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 font-mono text-center">
              <div className="border border-slate-200 p-2.5 dark:border-[#1c2633]">
                <div className="text-[10px] uppercase text-slate-500">Safe</div>
                <div className="text-lg font-bold tabular-nums">{selectedStudent.stats.safeMarks}</div>
              </div>
              <div className="border border-slate-200 p-2.5 dark:border-[#1c2633]">
                <div className="text-[10px] uppercase text-slate-500">Mastered</div>
                <div className="text-lg font-bold tabular-nums">{selectedStudent.stats.masteredCount}</div>
              </div>
              <div className="border border-slate-200 p-2.5 dark:border-[#1c2633]">
                <div className="text-[10px] uppercase text-slate-500">Weak</div>
                <div className="text-lg font-bold tabular-nums text-amber-500">{selectedStudent.stats.weakCount}</div>
              </div>
            </div>

            {/* Private Intervention Tracker */}
            <section className="mt-6 space-y-2.5 border-t border-slate-200 pt-5 dark:border-[#1c2633]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400">
                Private Intervention Log (Hidden from Student)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={intStatus}
                  onChange={(e) => setIntStatus(e.target.value as InterventionStatus)}
                  className="border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
                >
                  <option value="needs_call">Needs Call</option>
                  <option value="contacted">Contacted</option>
                  <option value="parent_informed">Parent Informed</option>
                  <option value="improving">Improving</option>
                  <option value="resolved">Resolved</option>
                </select>
                <input
                  type="date"
                  value={intFollowUp}
                  onChange={(e) => setIntFollowUp(e.target.value)}
                  className="border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs dark:border-[#1c2633]"
                />
              </div>
              <textarea
                rows={2}
                value={intPrivateNote}
                onChange={(e) => setIntPrivateNote(e.target.value)}
                placeholder="Private teacher remark / parent call summary…"
                className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
              />
              <button
                type="button"
                onClick={async () => {
                  const saved = await saveAdminIntervention(ADMIN_EMAIL, {
                    uid: selectedStudent.uid,
                    status: intStatus,
                    followUpDate: intFollowUp,
                    privateNote: intPrivateNote,
                  });
                  setInterventions((prev) => ({ ...prev, [saved.uid]: saved }));
                  notify('Saved private intervention log.');
                }}
                className="border border-slate-900 bg-slate-900 px-3 py-1.5 font-mono text-[11px] uppercase text-white dark:border-white dark:bg-white dark:text-[#070a0f]"
              >
                Save Private Log
              </button>
            </section>

            {/* Student-Visible 1:1 Mentor Notes */}
            <section className="mt-6 space-y-2.5 border-t border-slate-200 pt-5 dark:border-[#1c2633]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                1:1 Mentor Feedback Note (Visible to Student)
              </p>
              <div className="grid grid-cols-3 gap-2">
                <input
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Title"
                  className="col-span-2 border border-slate-300 bg-transparent px-2.5 py-1.5 text-xs dark:border-[#1c2633]"
                />
                <select
                  value={noteCat}
                  onChange={(e) => setNoteCat(e.target.value as MentorNoteCategory)}
                  className="border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
                >
                  <option value="action">Action</option>
                  <option value="praise">Praise</option>
                  <option value="reminder">Reminder</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Write constructive feedback sent directly to the student's dashboard…"
                className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!noteTitle.trim() || !noteBody.trim()) return;
                  const sent = await sendMentorNote(ADMIN_EMAIL, selectedStudent.uid, {
                    title: noteTitle,
                    body: noteBody,
                    category: noteCat,
                  });
                  const next = [sent, ...studentNotes];
                  setStudentNotes(next);
                  setMentorNotesCache((prev) => ({ ...prev, [selectedStudent.uid]: next }));
                  setNoteTitle('');
                  setNoteBody('');
                  notify('Sent mentor note to student.');
                }}
                className="inline-flex items-center gap-1.5 bg-teal-600 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
              >
                <Send className="h-3 w-3" /> Send Note
              </button>

              {loadingInspect ? (
                <p className="py-3 font-mono text-xs text-slate-500">Loading student history…</p>
              ) : (
                <div className="space-y-2 pt-2">
                  {studentNotes.map((n) => (
                    <div key={n.id} className="flex items-start justify-between gap-2 border border-slate-200 p-3 text-xs dark:border-[#1c2633]">
                      <div>
                        <div className="font-mono text-[10px] uppercase text-teal-600 dark:text-[#2dd4bf]">
                          {n.category} · {n.readByStudent ? 'Read' : 'Unread'}
                        </div>
                        <div className="font-semibold">{n.title}</div>
                        <div className="text-slate-600 dark:text-slate-300">{n.body}</div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteMentorNote(ADMIN_EMAIL, selectedStudent.uid, n.id);
                          setStudentNotes((prev) => prev.filter((x) => x.id !== n.id));
                        }}
                        className="text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ===== BULK BATCH BROADCAST MODAL ===== */}
      {broadcastOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 print:hidden"
          onClick={() => setBroadcastOpen(false)}
        >
          <div
            className="w-full max-w-md border border-slate-300 bg-white p-5 space-y-3 dark:border-[#1c2633] dark:bg-[#0c1118]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Bulk Batch Mentor Broadcast</h3>
              <button type="button" onClick={() => setBroadcastOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={broadcastBatch}
                onChange={(e) => setBroadcastBatch(e.target.value)}
                className="border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
              >
                <option value="">ALL STUDENTS ({students.length})</option>
                {uniqueBatchOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <select
                value={broadcastCat}
                onChange={(e) => setBroadcastCat(e.target.value as MentorNoteCategory)}
                className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
              >
                <option value="reminder">Reminder</option>
                <option value="action">Action</option>
                <option value="praise">Praise</option>
              </select>
            </div>
            <input
              value={broadcastTitle}
              onChange={(e) => setBroadcastTitle(e.target.value)}
              placeholder="Note title…"
              className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
            />
            <textarea
              rows={3}
              value={broadcastBody}
              onChange={(e) => setBroadcastBody(e.target.value)}
              placeholder="Message sent to every student in this batch…"
              className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
            />
            <button
              type="button"
              disabled={broadcasting}
              onClick={handleBroadcast}
              className="w-full bg-teal-600 py-2 font-mono text-xs font-semibold uppercase text-white disabled:opacity-50 dark:bg-[#2dd4bf] dark:text-[#070a0f]"
            >
              {broadcasting ? 'Sending Broadcast…' : 'Send Mentor Broadcast'}
            </button>
          </div>
        </div>
      )}

      {/* ===== PRINTABLE REPORT CARD / BATCH PACKET ===== */}
      {reportAssessments && (
        <AdminReportCardModal
          assessments={reportAssessments}
          title={reportTitle}
          mentorNotesByUid={mentorNotesCache}
          onClose={() => setReportAssessments(null)}
        />
      )}

      {/* ===== CTRL/CMD+K COMMAND PALETTE ===== */}
      <AdminCommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        tabs={flatTabs}
        students={students}
        batches={batches}
        onNavigateTab={(id) => setSection(id as AdminSection)}
        onSelectStudent={(s) => openStudentDrawer(s)}
        onFilterBatch={(code) => {
          setBatchFilter(code);
          setSection('roster');
        }}
        actions={[
          { id: 'new-mcq', label: 'Create New Custom MCQ', hint: 'Studio', run: () => setSection('studio') },
          { id: 'dpp', label: 'Generate Printable DPP Paper', hint: 'A4 PDF', run: () => setSection('dpp') },
          { id: 'health', label: 'Run 23-Chapter Health Audit', hint: 'Scan', run: () => setSection('health') },
          { id: 'broadcast', label: 'Send Batch Mentor Broadcast', hint: 'Note', run: () => setBroadcastOpen(true) },
          { id: 'backup', label: 'Export Full JSON Backup', hint: 'Archive', run: () => setSection('audit') },
        ]}
      />
    </div>
  );
}
