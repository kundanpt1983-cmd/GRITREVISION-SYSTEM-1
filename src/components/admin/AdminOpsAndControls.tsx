import { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Download,
  History,
  Megaphone,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { CHAPTERS } from '../../data/questionBank';
import type {
  AdminAnnouncement,
  AdminAuditLog,
  AdminBackupPayload,
  AdminConfig,
  AnnouncementSeverity,
  AssignedMock,
  BatchAssignment,
  BatchCatalogEntry,
  ChapterId,
  CustomQuestionInput,
  CustomSwitchboardEntry,
  DifficultyMix,
  ErrataReport,
  FeatureFlags,
  MockTemplate,
  OwnerProfile,
  Question,
  StudentProfile,
  WeeklyChallenge,
} from '../../types/grit';
import {
  buildAdminBackupPayload,
  diffAdminBackup,
  EXAM_COUNTDOWN_PRESETS,
  type BackupSectionDiff,
} from '../../utils/adminCommandLogic';
import { formatRelativeDate } from '../../utils/gritLogic';

interface AdminOpsAndControlsProps {
  mode: 'exams' | 'controls' | 'audit';
  adminEmail: string;
  students: StudentProfile[];
  batches: BatchCatalogEntry[];
  adminConfig: AdminConfig;
  featureFlags: FeatureFlags;
  ownerProfile: OwnerProfile;
  weeklyChallenge: WeeklyChallenge;
  announcements: AdminAnnouncement[];
  mockTemplates: MockTemplate[];
  assignedMocks: AssignedMock[];
  batchAssignments: BatchAssignment[];
  customQuestions: Question[];
  customSwitchboard: CustomSwitchboardEntry[];
  errataReports: ErrataReport[];
  auditLogs: AdminAuditLog[];
  savingConfig: boolean;
  savingChallenge: boolean;
  onSaveConfig: (cfg: Omit<AdminConfig, 'updatedBy' | 'updatedAtMs'>) => Promise<void>;
  onSaveChallenge: (ch: Omit<WeeklyChallenge, 'updatedBy' | 'updatedAtMs'>) => Promise<void>;
  onSaveFeatureFlags: (flags: Omit<FeatureFlags, 'updatedBy' | 'updatedAtMs'>) => Promise<void>;
  onSaveOwnerProfile: (owner: Omit<OwnerProfile, 'updatedBy' | 'updatedAtMs'>) => Promise<void>;
  onSaveAnnouncement: (
    item: Omit<AdminAnnouncement, 'id' | 'createdBy' | 'updatedAtMs'> & { id?: string }
  ) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onSaveMockTemplate: (
    tpl: Omit<MockTemplate, 'id' | 'updatedBy' | 'updatedAtMs'> & { id?: string }
  ) => Promise<void>;
  onDeleteMockTemplate: (id: string) => Promise<void>;
  onSaveAssignedMock: (
    mock: Omit<AssignedMock, 'id' | 'createdBy' | 'updatedAtMs'> & { id?: string }
  ) => Promise<void>;
  onDeleteAssignedMock: (id: string) => Promise<void>;
  onSaveBatchAssignment: (
    hw: Omit<BatchAssignment, 'id' | 'createdBy' | 'updatedAtMs'> & { id?: string }
  ) => Promise<void>;
  onDeleteBatchAssignment: (id: string) => Promise<void>;
  onRestoreBackup: (payload: Partial<AdminBackupPayload>, sections: string[]) => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminOpsAndControls(props: AdminOpsAndControlsProps) {
  const { mode } = props;

  // Weekly challenge
  const [chTitle, setChTitle] = useState(props.weeklyChallenge.title || 'Sunday Chemistry Sprint');
  const [chNote, setChNote] = useState(props.weeklyChallenge.note || '');
  const [chActive, setChActive] = useState(props.weeklyChallenge.active);
  const [chCount, setChCount] = useState(props.weeklyChallenge.questionCount || 15);
  const [chMinutes, setChMinutes] = useState(props.weeklyChallenge.timeLimitMin || 18);
  const [chStyle, setChStyle] = useState<'all' | 'rapid' | 'nta' | 'numeric'>(
    props.weeklyChallenge.styleFilter || 'nta'
  );
  const [chChapters, setChChapters] = useState<ChapterId[]>(
    props.weeklyChallenge.chapterIds?.length
      ? props.weeklyChallenge.chapterIds
      : CHAPTERS.map((c) => c.id)
  );

  // Blueprint / Mock template
  const [tplTitle, setTplTitle] = useState('');
  const [tplCount, setTplCount] = useState(25);
  const [tplMin, setTplMin] = useState(35);
  const [tplStyle, setTplStyle] = useState<'all' | 'rapid' | 'nta' | 'numeric'>('nta');
  const [tplMix, setTplMix] = useState<DifficultyMix>('balanced');
  const [tplChapters, setTplChapters] = useState<ChapterId[]>(['kinetics', 'redox', 'electro']);
  const [tplNotes, setTplNotes] = useState('');

  // Assigned mock
  const [mockTitle, setMockTitle] = useState('');
  const [mockBatch, setMockBatch] = useState('');
  const [mockDue, setMockDue] = useState('');
  const [mockCount, setMockCount] = useState(20);
  const [mockMin, setMockMin] = useState(30);
  const [mockStyle, setMockStyle] = useState<'all' | 'rapid' | 'nta' | 'numeric'>('all');
  const [mockChapters, setMockChapters] = useState<ChapterId[]>(['kinetics', 'redox']);
  const [mockNote, setMockNote] = useState('');

  // Homework sprint
  const [hwTitle, setHwTitle] = useState('');
  const [hwBatch, setHwBatch] = useState('');
  const [hwGoal, setHwGoal] = useState(60);
  const [hwDue, setHwDue] = useState('');
  const [hwNote, setHwNote] = useState('');
  const [hwChapters, setHwChapters] = useState<ChapterId[]>(['redox']);

  // Config & Feature flags
  const [defaultExamDate, setDefaultExamDate] = useState(props.adminConfig.defaultExamDate);
  const [defaultDailyGoal, setDefaultDailyGoal] = useState(props.adminConfig.defaultDailyGoal);
  const [legacyAnnouncement, setLegacyAnnouncement] = useState(props.adminConfig.announcement);
  const [showLegacyAnnouncement, setShowLegacyAnnouncement] = useState(props.adminConfig.showAnnouncement);
  const [flags, setFlags] = useState<Omit<FeatureFlags, 'updatedBy' | 'updatedAtMs'>>({
    labsEnabled: props.featureFlags.labsEnabled,
    duelEnabled: props.featureFlags.duelEnabled,
    localDemoEnabled: props.featureFlags.localDemoEnabled,
    leaderboardEnabled: props.featureFlags.leaderboardEnabled,
    voiceReadoutEnabled: props.featureFlags.voiceReadoutEnabled,
    maintenanceMode: props.featureFlags.maintenanceMode,
    maintenanceMessage: props.featureFlags.maintenanceMessage,
  });

  // Scheduled announcements
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annSev, setAnnSev] = useState<AnnouncementSeverity>('info');
  const [annBatch, setAnnBatch] = useState('');
  const [annStart, setAnnStart] = useState('');
  const [annEnd, setAnnEnd] = useState('');

  // Public Owner Profile
  const [owner, setOwner] = useState<Omit<OwnerProfile, 'updatedBy' | 'updatedAtMs'>>({
    name: props.ownerProfile.name,
    role: props.ownerProfile.role,
    photo: props.ownerProfile.photo,
    location: props.ownerProfile.location,
    email: props.ownerProfile.email,
    experience: props.ownerProfile.experience,
    bio: props.ownerProfile.bio,
    storyOrigin: props.ownerProfile.storyOrigin,
    storyMethod: props.ownerProfile.storyMethod,
    storyBuild: props.ownerProfile.storyBuild,
    contactNote: props.ownerProfile.contactNote,
  });

  // Audit & Backup restore state
  const [auditQuery, setAuditQuery] = useState('');
  const [restoreError, setRestoreError] = useState('');
  const [restorePreview, setRestorePreview] = useState<{
    payload: Partial<AdminBackupPayload>;
    diffs: BackupSectionDiff[];
  } | null>(null);
  const [restoreSections, setRestoreSections] = useState<string[]>([
    'settings',
    'flags',
    'announcements',
    'templates',
  ]);
  const [restoring, setRestoring] = useState(false);

  const toggleCh = (list: ChapterId[], setter: (next: ChapterId[]) => void, id: ChapterId) => {
    setter(list.includes(id) ? list.filter((c) => c !== id) : [...list, id]);
  };

  const applyBlueprint = (tpl: MockTemplate) => {
    setMockTitle(tpl.title);
    setMockCount(tpl.questionCount);
    setMockMin(tpl.timeLimitMin);
    setMockStyle(tpl.styleFilter);
    setMockChapters(tpl.chapterIds);
    setMockNote(tpl.notes);
    props.onNotify(`Loaded blueprint "${tpl.title}" into Mock Assigner.`);
  };

  const handleExportFullBackup = () => {
    const payload = buildAdminBackupPayload({
      exportedBy: props.adminEmail,
      adminConfig: props.adminConfig,
      featureFlags: props.featureFlags,
      ownerProfile: props.ownerProfile,
      weeklyChallenge: props.weeklyChallenge,
      announcements: props.announcements,
      batchCatalog: props.batches,
      mockTemplates: props.mockTemplates,
      assignedMocks: props.assignedMocks,
      batchAssignments: props.batchAssignments,
      customQuestions: props.customQuestions,
      customSwitchboard: props.customSwitchboard,
      errataReports: props.errataReports,
      students: props.students,
    });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grit_admin_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    props.onNotify('Downloaded full admin JSON backup.');
  };

  // ==================== EXAMS & TASKS ====================
  if (mode === 'exams') {
    return (
      <div className="space-y-6">
        {/* Weekly Challenge */}
        <section className="border border-slate-300 bg-white p-5 space-y-4 dark:border-[#1c2633] dark:bg-[#0c1118]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-[#1c2633]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                Global Featured Sprint
              </p>
              <h3 className="text-base font-bold">Weekly Challenge</h3>
            </div>
            <label className="flex items-center gap-2 font-mono text-xs uppercase">
              <input
                type="checkbox"
                checked={chActive}
                onChange={(e) => setChActive(e.target.checked)}
                className="accent-teal-600"
              />
              Live for Students
            </label>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            <input
              value={chTitle}
              onChange={(e) => setChTitle(e.target.value)}
              placeholder="Challenge title"
              className="md:col-span-2 border border-slate-300 bg-transparent px-3 py-1.5 text-sm dark:border-[#1c2633]"
            />
            <input
              type="number"
              min={5}
              max={60}
              value={chCount}
              onChange={(e) => setChCount(Math.min(60, Math.max(5, Number(e.target.value) || 15)))}
              className="border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-sm tabular-nums dark:border-[#1c2633]"
            />
            <input
              type="number"
              min={3}
              max={180}
              value={chMinutes}
              onChange={(e) => setChMinutes(Math.min(180, Math.max(3, Number(e.target.value) || 18)))}
              className="border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-sm tabular-nums dark:border-[#1c2633]"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {CHAPTERS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCh(chChapters, setChChapters, c.id)}
                className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                  chChapters.includes(c.id)
                    ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                    : 'border-slate-300 text-slate-500 dark:border-[#1c2633]'
                }`}
              >
                {c.short}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 gap-2">
              <select
                value={chStyle}
                onChange={(e) => setChStyle(e.target.value as typeof chStyle)}
                className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
              >
                <option value="all">All</option>
                <option value="rapid">Rapid</option>
                <option value="nta">NTA Traps</option>
                <option value="numeric">Numerical</option>
              </select>
              <input
                value={chNote}
                onChange={(e) => setChNote(e.target.value)}
                placeholder="Teacher note for students…"
                className="flex-1 border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
              />
            </div>
            <button
              type="button"
              disabled={props.savingChallenge}
              onClick={async () => {
                if (chChapters.length === 0) return;
                await props.onSaveChallenge({
                  title: chTitle,
                  chapterIds: chChapters,
                  questionCount: chCount,
                  timeLimitMin: chMinutes,
                  styleFilter: chStyle,
                  active: chActive,
                  note: chNote,
                });
                props.onNotify('Saved Weekly Challenge.');
              }}
              className="inline-flex items-center gap-1.5 bg-teal-600 px-4 py-1.5 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
            >
              <Save className="h-3.5 w-3.5" /> Save Challenge
            </button>
          </div>
        </section>

        {/* Assigned Mocks + Blueprints */}
        <div className="grid gap-6 xl:grid-cols-2">
          <section className="border border-slate-300 bg-white p-5 space-y-4 dark:border-[#1c2633] dark:bg-[#0c1118]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                Schedule Timed Paper
              </p>
              <h3 className="text-base font-bold">Assign Timed Mock</h3>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={mockTitle}
                onChange={(e) => setMockTitle(e.target.value)}
                placeholder="Mock title (e.g., Redox Speed Test)"
                className="sm:col-span-2 border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
              />
              <select
                value={mockBatch}
                onChange={(e) => setMockBatch(e.target.value)}
                className="border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
              >
                <option value="">ALL BATCHES</option>
                {props.batches.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.code}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={mockDue}
                onChange={(e) => setMockDue(e.target.value)}
                className="border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs dark:border-[#1c2633]"
              />
              <input
                type="number"
                min={5}
                max={100}
                value={mockCount}
                onChange={(e) => setMockCount(Number(e.target.value) || 20)}
                placeholder="Questions"
                className="border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-[#1c2633]"
              />
              <input
                type="number"
                min={3}
                max={180}
                value={mockMin}
                onChange={(e) => setMockMin(Number(e.target.value) || 30)}
                placeholder="Minutes"
                className="border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-[#1c2633]"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {CHAPTERS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCh(mockChapters, setMockChapters, c.id)}
                  className={`border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                    mockChapters.includes(c.id)
                      ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                      : 'border-slate-300 text-slate-500 dark:border-[#1c2633]'
                  }`}
                >
                  {c.short}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <input
                value={mockNote}
                onChange={(e) => setMockNote(e.target.value)}
                placeholder="Instructions / syllabus note…"
                className="flex-1 border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!mockTitle.trim() || mockChapters.length === 0) return;
                  await props.onSaveAssignedMock({
                    title: mockTitle,
                    chapterIds: mockChapters,
                    questionCount: mockCount,
                    timeLimitMin: mockMin,
                    styleFilter: mockStyle,
                    targetBatch: mockBatch,
                    dueDate: mockDue,
                    note: mockNote,
                    active: true,
                  });
                  setMockTitle('');
                  setMockNote('');
                  props.onNotify('Assigned timed mock paper.');
                }}
                className="inline-flex items-center gap-1 bg-teal-600 px-3 py-1.5 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
              >
                <Plus className="h-3.5 w-3.5" /> Assign
              </button>
            </div>

            <div className="divide-y divide-slate-200 border-t border-slate-200 pt-2 dark:divide-[#1c2633] dark:border-[#1c2633]">
              {props.assignedMocks.length === 0 ? (
                <p className="py-4 font-mono text-xs text-slate-500">No assigned mocks yet.</p>
              ) : (
                props.assignedMocks.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <div className="font-semibold">{m.title}</div>
                      <div className="font-mono text-[10px] text-slate-500">
                        {m.targetBatch || 'ALL'} · {m.questionCount}Q / {m.timeLimitMin}m · Due {m.dueDate || 'Open'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => props.onDeleteAssignedMock(m.id)}
                      className="border border-slate-300 p-1 text-rose-500 dark:border-[#1c2633]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="border border-slate-300 bg-white p-5 space-y-4 dark:border-[#1c2633] dark:bg-[#0c1118]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                Reusable Exam Recipes
              </p>
              <h3 className="text-base font-bold">Mock Blueprint Templates</h3>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={tplTitle}
                onChange={(e) => setTplTitle(e.target.value)}
                placeholder="Blueprint name"
                className="sm:col-span-2 border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
              />
              <input
                type="number"
                min={5}
                max={100}
                value={tplCount}
                onChange={(e) => setTplCount(Number(e.target.value) || 25)}
                className="border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-[#1c2633]"
              />
              <input
                type="number"
                min={3}
                max={180}
                value={tplMin}
                onChange={(e) => setTplMin(Number(e.target.value) || 35)}
                className="border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-[#1c2633]"
              />
              <select
                value={tplStyle}
                onChange={(e) => setTplStyle(e.target.value as typeof tplStyle)}
                className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
              >
                <option value="all">All Styles</option>
                <option value="rapid">Rapid</option>
                <option value="nta">NTA Traps</option>
                <option value="numeric">Numerical</option>
              </select>
              <select
                value={tplMix}
                onChange={(e) => setTplMix(e.target.value as DifficultyMix)}
                className="border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
              >
                <option value="balanced">Balanced Mix</option>
                <option value="rapid_heavy">Rapid Heavy</option>
                <option value="trap_heavy">Trap Heavy</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-1">
              {CHAPTERS.slice(0, 12).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCh(tplChapters, setTplChapters, c.id)}
                  className={`border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                    tplChapters.includes(c.id)
                      ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                      : 'border-slate-300 text-slate-500 dark:border-[#1c2633]'
                  }`}
                >
                  {c.short}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={tplNotes}
                onChange={(e) => setTplNotes(e.target.value)}
                placeholder="Notes…"
                className="flex-1 border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!tplTitle.trim() || tplChapters.length === 0) return;
                  await props.onSaveMockTemplate({
                    title: tplTitle,
                    chapterIds: tplChapters,
                    questionCount: tplCount,
                    timeLimitMin: tplMin,
                    styleFilter: tplStyle,
                    difficultyMix: tplMix,
                    notes: tplNotes,
                  });
                  setTplTitle('');
                  setTplNotes('');
                  props.onNotify('Saved reusable mock blueprint.');
                }}
                className="border border-slate-900 bg-slate-900 px-3 py-1.5 font-mono text-xs uppercase text-white dark:border-white dark:bg-white dark:text-[#070a0f]"
              >
                Save Blueprint
              </button>
            </div>
            <div className="divide-y divide-slate-200 border-t border-slate-200 pt-2 dark:divide-[#1c2633] dark:border-[#1c2633]">
              {props.mockTemplates.length === 0 ? (
                <p className="py-4 font-mono text-xs text-slate-500">No blueprints saved yet.</p>
              ) : (
                props.mockTemplates.map((t) => (
                  <div key={t.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                    <div>
                      <div className="font-semibold">{t.title}</div>
                      <div className="font-mono text-[10px] text-slate-500">
                        {t.chapterIds.length}ch · {t.questionCount}Q · {t.timeLimitMin}m · {t.difficultyMix}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => applyBlueprint(t)}
                        className="border border-slate-300 px-2 py-1 font-mono text-[10px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                      >
                        Use
                      </button>
                      <button
                        type="button"
                        onClick={() => props.onDeleteMockTemplate(t.id)}
                        className="border border-slate-300 p-1 text-rose-500 dark:border-[#1c2633]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Batch Homework Sprints */}
        <section className="border border-slate-300 bg-white p-5 space-y-4 dark:border-[#1c2633] dark:bg-[#0c1118]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
              Weekly Targets
            </p>
            <h3 className="text-base font-bold">Batch Homework Sprints</h3>
          </div>
          <div className="grid gap-2 md:grid-cols-5">
            <input
              value={hwTitle}
              onChange={(e) => setHwTitle(e.target.value)}
              placeholder="Sprint title"
              className="md:col-span-2 border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
            />
            <select
              value={hwBatch}
              onChange={(e) => setHwBatch(e.target.value)}
              className="border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
            >
              <option value="">ALL BATCHES</option>
              {props.batches.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.code}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={5}
              max={1000}
              value={hwGoal}
              onChange={(e) => setHwGoal(Number(e.target.value) || 50)}
              placeholder="Goal Qs"
              className="border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs tabular-nums dark:border-[#1c2633]"
            />
            <input
              type="date"
              value={hwDue}
              onChange={(e) => setHwDue(e.target.value)}
              className="border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-xs dark:border-[#1c2633]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              value={hwNote}
              onChange={(e) => setHwNote(e.target.value)}
              placeholder="Focus instructions (e.g., Clear Redox double titration before Friday)…"
              className="flex-1 border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
            />
            <button
              type="button"
              onClick={async () => {
                if (!hwTitle.trim()) return;
                await props.onSaveBatchAssignment({
                  title: hwTitle,
                  targetBatch: hwBatch,
                  goalQuestions: hwGoal,
                  targetChapterIds: hwChapters,
                  dueDate: hwDue,
                  note: hwNote,
                  active: true,
                });
                setHwTitle('');
                setHwNote('');
                props.onNotify('Assigned batch homework sprint.');
              }}
              className="bg-teal-600 px-4 py-1.5 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
            >
              Assign Sprint
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {CHAPTERS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleCh(hwChapters, setHwChapters, c.id)}
                className={`border px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                  hwChapters.includes(c.id)
                    ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                    : 'border-slate-300 text-slate-500 dark:border-[#1c2633]'
                }`}
              >
                {c.short}
              </button>
            ))}
          </div>
          <div className="divide-y divide-slate-200 border-t border-slate-200 pt-2 dark:divide-[#1c2633] dark:border-[#1c2633]">
            {props.batchAssignments.length === 0 ? (
              <p className="py-3 font-mono text-xs text-slate-500">No homework sprints assigned.</p>
            ) : (
              props.batchAssignments.map((hw) => (
                <div key={hw.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <div>
                    <div className="font-semibold">{hw.title}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      {hw.targetBatch || 'ALL'} · Target {hw.goalQuestions}Q · Due {hw.dueDate || 'Open'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => props.onDeleteBatchAssignment(hw.id)}
                    className="border border-slate-300 p-1 text-rose-500 dark:border-[#1c2633]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    );
  }

  // ==================== SITE CONTROLS, ANNOUNCEMENTS & BRAND ====================
  if (mode === 'controls') {
    return (
      <div className="space-y-6">
        <div className="grid gap-6 xl:grid-cols-2">
          {/* Live Feature Toggles */}
          <section className="border border-slate-300 bg-white p-5 space-y-4 dark:border-[#1c2633] dark:bg-[#0c1118]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                Live Kill Switches
              </p>
              <h3 className="text-base font-bold">Site Feature Toggles</h3>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-[#1c2633]">
              {(
                [
                  ['labsEnabled', 'Interactive Labs Tab', 'Show Color/Flame, Ordering & Curve Labs in student nav'],
                  ['duelEnabled', '1v1 & Batch Duel Tab', 'Allow live student battles and quiz rooms'],
                  ['localDemoEnabled', 'Landing Local Demo Button', 'Allow guests to explore without signing in'],
                  ['leaderboardEnabled', 'Weekly Leaderboard', 'Display opt-in peer standings'],
                  ['voiceReadoutEnabled', 'Audio Red-Pen Readout', 'Enable speech readout for formulas & traps'],
                  ['maintenanceMode', 'Maintenance Banner Mode', 'Show high-visibility maintenance notice to all users'],
                ] as const
              ).map(([key, label, desc]) => (
                <label key={key} className="flex cursor-pointer items-center justify-between gap-4 py-3">
                  <div>
                    <div className="text-sm font-semibold">{label}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(flags[key])}
                    onChange={(e) => setFlags({ ...flags, [key]: e.target.checked })}
                    className="h-4 w-4 accent-teal-600"
                  />
                </label>
              ))}
            </div>
            {flags.maintenanceMode && (
              <input
                value={flags.maintenanceMessage}
                onChange={(e) => setFlags({ ...flags, maintenanceMessage: e.target.value })}
                placeholder="Maintenance notice text…"
                className="w-full border border-amber-500/60 bg-transparent px-3 py-1.5 text-xs dark:border-amber-400/50"
              />
            )}
            <button
              type="button"
              onClick={async () => {
                await props.onSaveFeatureFlags(flags);
                props.onNotify('Saved live feature toggles.');
              }}
              className="inline-flex items-center gap-1.5 bg-teal-600 px-4 py-2 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
            >
              <Save className="h-3.5 w-3.5" /> Apply Feature Flags
            </button>
          </section>

          {/* Exam Countdown Presets & Defaults */}
          <section className="border border-slate-300 bg-white p-5 space-y-4 dark:border-[#1c2633] dark:bg-[#0c1118]">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
                Defaults &amp; Countdowns
              </p>
              <h3 className="text-base font-bold">Exam Presets &amp; Top Banner</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {EXAM_COUNTDOWN_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setDefaultExamDate(p.date);
                    setDefaultDailyGoal(p.dailyGoal);
                  }}
                  className="inline-flex items-center gap-1 border border-slate-300 px-2.5 py-1 font-mono text-[10px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                >
                  <CalendarClock className="h-3 w-3" /> {p.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="font-mono text-[10px] uppercase text-slate-500">Default Exam Date</span>
                <input
                  type="date"
                  value={defaultExamDate}
                  onChange={(e) => setDefaultExamDate(e.target.value)}
                  className="w-full border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-xs dark:border-[#1c2633]"
                />
              </label>
              <label className="space-y-1">
                <span className="font-mono text-[10px] uppercase text-slate-500">Default Daily Goal</span>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={defaultDailyGoal}
                  onChange={(e) => setDefaultDailyGoal(Number(e.target.value) || 30)}
                  className="w-full border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-xs tabular-nums dark:border-[#1c2633]"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="font-mono text-[10px] uppercase text-slate-500">Legacy Quick Banner</span>
              <input
                value={legacyAnnouncement}
                onChange={(e) => setLegacyAnnouncement(e.target.value)}
                placeholder="Quick pinned announcement…"
                className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
              />
            </label>
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={showLegacyAnnouncement}
                  onChange={(e) => setShowLegacyAnnouncement(e.target.checked)}
                  className="accent-teal-600"
                />
                Display quick banner
              </label>
              <button
                type="button"
                disabled={props.savingConfig}
                onClick={async () => {
                  await props.onSaveConfig({
                    announcement: legacyAnnouncement,
                    showAnnouncement: showLegacyAnnouncement,
                    defaultExamDate,
                    defaultDailyGoal,
                  });
                  props.onNotify('Saved global exam defaults.');
                }}
                className="border border-slate-900 bg-slate-900 px-4 py-1.5 font-mono text-xs uppercase text-white dark:border-white dark:bg-white dark:text-[#070a0f]"
              >
                Save Defaults
              </button>
            </div>
          </section>
        </div>

        {/* Multiple Scheduled Announcements */}
        <section className="border border-slate-300 bg-white p-5 space-y-4 dark:border-[#1c2633] dark:bg-[#0c1118]">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-teal-600 dark:text-[#2dd4bf]" />
            <h3 className="text-base font-bold">Scheduled Announcements Queue</h3>
          </div>
          <div className="grid gap-2 md:grid-cols-5">
            <input
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Title"
              className="border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
            />
            <select
              value={annSev}
              onChange={(e) => setAnnSev(e.target.value as AnnouncementSeverity)}
              className="border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
            >
              <option value="info">Info</option>
              <option value="exam">Exam</option>
              <option value="urgent">Urgent</option>
              <option value="maintenance">Maintenance</option>
            </select>
            <select
              value={annBatch}
              onChange={(e) => setAnnBatch(e.target.value)}
              className="border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs dark:border-[#1c2633] dark:bg-[#070a0f]"
            >
              <option value="">ALL BATCHES</option>
              {props.batches.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.code}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={annStart}
              onChange={(e) => setAnnStart(e.target.value)}
              className="border border-slate-300 bg-transparent px-2 py-1.5 font-mono text-xs dark:border-[#1c2633]"
              title="Start date"
            />
            <input
              type="date"
              value={annEnd}
              onChange={(e) => setAnnEnd(e.target.value)}
              className="border border-slate-300 bg-transparent px-2 py-1.5 font-mono text-xs dark:border-[#1c2633]"
              title="End date"
            />
          </div>
          <div className="flex gap-2">
            <input
              value={annMsg}
              onChange={(e) => setAnnMsg(e.target.value)}
              placeholder="Announcement body shown on student dashboard…"
              className="flex-1 border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]"
            />
            <button
              type="button"
              onClick={async () => {
                if (!annTitle.trim() || !annMsg.trim()) return;
                await props.onSaveAnnouncement({
                  title: annTitle,
                  message: annMsg,
                  severity: annSev,
                  targetBatch: annBatch,
                  startAt: annStart,
                  endAt: annEnd,
                  active: true,
                });
                setAnnTitle('');
                setAnnMsg('');
                props.onNotify('Scheduled announcement published.');
              }}
              className="bg-teal-600 px-4 py-1.5 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
            >
              Schedule
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-[#1c2633]">
            {props.announcements.length === 0 ? (
              <p className="py-4 font-mono text-xs text-slate-500">No scheduled announcements yet.</p>
            ) : (
              props.announcements.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
                      <span className="font-bold text-teal-600 dark:text-[#2dd4bf]">{a.severity}</span>
                      <span>{a.targetBatch || 'ALL'}</span>
                      <span>{a.startAt || 'now'} → {a.endAt || 'open'}</span>
                    </div>
                    <div className="font-semibold">{a.title}</div>
                    <div className="text-slate-500 dark:text-slate-400">{a.message}</div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        props.onSaveAnnouncement({ ...a, active: !a.active })
                      }
                      className="border border-slate-300 px-2 py-1 font-mono text-[10px] uppercase dark:border-[#1c2633]"
                    >
                      {a.active ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => props.onDeleteAnnouncement(a.id)}
                      className="border border-slate-300 p-1 text-rose-500 dark:border-[#1c2633]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Public Owner / Mentor Profile Editor */}
        <section className="border border-slate-300 bg-white p-5 space-y-3 dark:border-[#1c2633] dark:bg-[#0c1118]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
              Landing Page &amp; About Sync
            </p>
            <h3 className="text-base font-bold">Public Mentor / Owner Profile Editor</h3>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <input value={owner.name} onChange={(e) => setOwner({ ...owner, name: e.target.value })} placeholder="Name" className="border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]" />
            <input value={owner.role} onChange={(e) => setOwner({ ...owner, role: e.target.value })} placeholder="Role" className="border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]" />
            <input value={owner.experience} onChange={(e) => setOwner({ ...owner, experience: e.target.value })} placeholder="Experience" className="border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]" />
          </div>
          <textarea rows={2} value={owner.bio} onChange={(e) => setOwner({ ...owner, bio: e.target.value })} placeholder="Public bio" className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]" />
          <textarea rows={2} value={owner.storyMethod} onChange={(e) => setOwner({ ...owner, storyMethod: e.target.value })} placeholder="Methodology summary (mention 23 chapters / 51 diagrams)" className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-[#1c2633]" />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={async () => {
                await props.onSaveOwnerProfile(owner);
                props.onNotify('Updated public mentor profile.');
              }}
              className="inline-flex items-center gap-1.5 bg-teal-600 px-4 py-1.5 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
            >
              <Save className="h-3.5 w-3.5" /> Update Brand Profile
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ==================== AUDIT LOG & BACKUP STUDIO ====================
  const filteredLogs = props.auditLogs.filter((l) => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return true;
    return `${l.action} ${l.targetType} ${l.summary} ${l.actorEmail}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        {/* Export */}
        <section className="border border-slate-300 bg-white p-5 space-y-3 dark:border-[#1c2633] dark:bg-[#0c1118]">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
            Disaster Recovery Archive
          </p>
          <h3 className="text-base font-bold">Full Admin JSON Backup Export</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Exports settings, feature flags, owner profile, announcements, batch catalog, mock blueprints, assigned mocks, homework sprints, custom questions, switchboard entries, errata queue, and roster summaries in one timestamped JSON file.
          </p>
          <button
            type="button"
            onClick={handleExportFullBackup}
            className="inline-flex items-center gap-2 bg-teal-600 px-4 py-2 font-mono text-xs font-semibold uppercase text-white dark:bg-[#2dd4bf] dark:text-[#070a0f]"
          >
            <Download className="h-4 w-4" /> Download Full Backup (.json)
          </button>
        </section>

        {/* Safe Restore Preview */}
        <section className="border border-slate-300 bg-white p-5 space-y-3 dark:border-[#1c2633] dark:bg-[#0c1118]">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
            Non-Destructive Restore
          </p>
          <h3 className="text-base font-bold">Safe Backup Restore Preview</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Inspect counts before selectively restoring admin configuration and custom content. Live student scores and accounts are never overwritten.
          </p>
          <label className="inline-flex cursor-pointer items-center gap-2 border border-slate-300 px-3 py-2 font-mono text-xs uppercase hover:border-teal-500 dark:border-[#1c2633]">
            <Upload className="h-3.5 w-3.5" /> Inspect Backup JSON
            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                const res = diffAdminBackup(text, {
                  announcementsCount: props.announcements.length,
                  batchCatalogCount: props.batches.length,
                  mockTemplatesCount: props.mockTemplates.length,
                  customQuestionsCount: props.customQuestions.length,
                  customSwitchboardCount: props.customSwitchboard.length,
                });
                if (!res.ok) {
                  setRestoreError(res.error);
                  setRestorePreview(null);
                } else {
                  setRestoreError('');
                  setRestorePreview({ payload: res.payload, diffs: res.diffs });
                }
              }}
            />
          </label>
          {restoreError && (
            <p className="font-mono text-xs text-rose-500">{restoreError}</p>
          )}
          {restorePreview && (
            <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-[#1c2633]">
              <div className="grid grid-cols-2 gap-2 text-xs">
                {restorePreview.diffs.map((d) => (
                  <div key={d.section} className="border border-slate-200 px-2.5 py-1.5 font-mono dark:border-[#1c2633]">
                    <div className="text-[10px] uppercase text-slate-500">{d.section}</div>
                    <div>
                      {d.existingCount} → <strong>{d.incomingCount}</strong> ({d.delta >= 0 ? `+${d.delta}` : d.delta})
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                {[
                  ['settings', 'Config & Defaults'],
                  ['flags', 'Feature Flags'],
                  ['announcements', 'Announcements'],
                  ['templates', 'Blueprints'],
                  ['customQuestions', 'Custom MCQs'],
                ].map(([k, lbl]) => (
                  <label key={k} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={restoreSections.includes(k)}
                      onChange={(e) =>
                        setRestoreSections((prev) =>
                          e.target.checked ? [...prev, k] : prev.filter((x) => x !== k)
                        )
                      }
                      className="accent-teal-600"
                    />
                    {lbl}
                  </label>
                ))}
              </div>
              <button
                type="button"
                disabled={restoring || restoreSections.length === 0}
                onClick={async () => {
                  setRestoring(true);
                  try {
                    await props.onRestoreBackup(restorePreview.payload, restoreSections);
                    setRestorePreview(null);
                    props.onNotify('Selected backup sections restored.');
                  } finally {
                    setRestoring(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 border border-slate-900 bg-slate-900 px-4 py-1.5 font-mono text-xs uppercase text-white dark:border-white dark:bg-white dark:text-[#070a0f]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> {restoring ? 'Restoring…' : 'Restore Selected Sections'}
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Append-Only Audit Log */}
      <section className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-[#1c2633]">
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider">
            <History className="h-4 w-4 text-teal-600 dark:text-[#2dd4bf]" />
            Admin Action Audit Log ({filteredLogs.length})
          </div>
          <input
            value={auditQuery}
            onChange={(e) => setAuditQuery(e.target.value)}
            placeholder="Filter actions…"
            className="border border-slate-300 bg-transparent px-3 py-1 text-xs outline-none focus:border-teal-500 dark:border-[#1c2633]"
          />
        </div>
        {filteredLogs.length === 0 ? (
          <div className="flex items-center justify-center gap-2 p-10 font-mono text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4" /> Audit actions will appear chronologically as changes are saved.
          </div>
        ) : (
          <div className="max-h-[420px] divide-y divide-slate-200 overflow-y-auto dark:divide-[#1c2633]">
            {filteredLogs.map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                <div className="min-w-0">
                  <span className="mr-2 font-mono text-[10px] font-bold uppercase text-teal-700 dark:text-[#2dd4bf]">
                    {l.action}
                  </span>
                  <span className="font-medium">{l.summary}</span>
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  {l.actorEmail} · {l.createdAtMs ? formatRelativeDate(l.createdAtMs) : 'just now'}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// Re-export type convenience if needed
export type { CustomQuestionInput };
