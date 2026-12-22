import { useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Atom,
  BarChart3,
  Beaker,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Flame,
  FlaskConical,
  Layers,
  ListChecks,
  Megaphone,
  Mic,
  Network,
  Pin,
  Play,
  RotateCcw,
  Share2,
  ShieldAlert,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Target,
  TestTube2,
  Trash2,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ALL_QUESTIONS,
  CHAPTERS,
  INORGANIC_CHAPTERS,
  ORGANIC_CHAPTERS,
  PHYSICAL_CHAPTERS,
} from '../data/questionBank';
import {
  getDistinguishingTestQuestions,
  getNamedReactionQuestions,
} from '../utils/organicDrills';
import type {
  ActiveSession,
  AdminConfig,
  ChapterId,
  ExamMode,
  QuestionFilter,
  StudentDetails,
  StudentPreferences,
  StudentProgress,
  StudentStats,
  StudyStreak,
  SubjectId,
  SyncState,
  UiLang,
  WeeklyChallenge,
} from '../types/grit';
import { isChallengeValid } from '../utils/examLogic';
import { formatTimeMMSS, MAX_SAFE_MARKS } from '../utils/gritLogic';
import { getEffectiveStreak, getExamCountdownDays } from '../utils/profileLogic';
import {
  loadPinnedTools,
  savePinnedTools,
  UI_COPY,
  type PinnableToolId,
} from '../utils/upgradeLogic';
import { ChapterKnowledgeMap } from './ChapterKnowledgeMap';
import { FlashcardModal } from './FlashcardModal';
import { HolographicCard } from './HolographicCard';
import { InorganicSwitchboardModal } from './InorganicSwitchboardModal';
import { StudentGuideVideo } from './StudentGuideVideo';

interface HubViewProps {
  progress: StudentProgress;
  stats: StudentStats;
  preferences: StudentPreferences;
  studentDetails: StudentDetails;
  streak: StudyStreak;
  adminConfig?: AdminConfig | null;
  weeklyChallenge?: WeeklyChallenge | null;
  onStartWeeklyChallenge?: () => void;
  onOpenMockBuilder?: () => void;
  qFilter: QuestionFilter;
  onChangeFilter: (f: QuestionFilter) => void;
  onChangeExamMode: (m: ExamMode) => void;
  onToggleAutoNext: () => void;
  onStartChapter: (chapterId: ChapterId) => void;
  onOpenBoxes: (chapterId: ChapterId) => void;
  onOpenRedPen: (chapterId?: ChapterId) => void;
  onStartDue: () => void;
  onStartWeak: () => void;
  onStartBoss: () => void;
  onStartMix60: () => void;
  onOpenBackups: () => void;
  onOpenProfile: () => void;
  syncState: SyncState;
  isSignedIn: boolean;
  studentName: string;
  savedSession?: ActiveSession | null;
  onResumeSession?: () => void;
  onDiscardSession?: () => void;
  warmupCount?: number;
  warmupDoneToday?: boolean;
  onStartWarmup?: () => void;
  extraQuestionsCount?: number;
  onShareStreak?: () => void;
  onOpenLabs?: () => void;
  onOpenDuel?: () => void;
  onOpenInsights?: () => void;
  onOpenAdmin?: () => void;
  onStartAdaptive?: () => void;
  onStartStructured?: () => void;
  onOpenVoice?: () => void;
  onOpenFormula?: (ch?: ChapterId) => void;
  onOpenPlanner?: () => void;
  onStartTestsDrill?: () => void;
  onStartNamedDrill?: () => void;
  onOpenReagents?: () => void;
  uiLang?: UiLang;
  isAdmin?: boolean;
}

export function HubView({
  progress,
  stats,
  preferences,
  studentDetails,
  streak,
  adminConfig,
  weeklyChallenge = null,
  onStartWeeklyChallenge,
  onOpenMockBuilder,
  qFilter,
  onChangeFilter,
  onChangeExamMode,
  onToggleAutoNext,
  onStartChapter,
  onOpenBoxes,
  onOpenRedPen,
  onStartDue,
  onStartWeak,
  onStartBoss,
  onStartMix60,
  onOpenBackups,
  onOpenProfile,
  syncState,
  isSignedIn,
  studentName,
  savedSession = null,
  onResumeSession,
  onDiscardSession,
  warmupCount = 5,
  warmupDoneToday = false,
  onStartWarmup,
  extraQuestionsCount = 0,
  onShareStreak,
  onOpenLabs,
  onOpenDuel,
  onOpenInsights,
  onOpenAdmin,
  onStartAdaptive,
  onStartStructured,
  onOpenVoice,
  onOpenFormula,
  onOpenPlanner,
  onStartTestsDrill,
  onStartNamedDrill,
  onOpenReagents,
  uiLang = 'en',
  isAdmin = false,
}: HubViewProps) {
  const [showMap, setShowMap] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showInorganicBoard, setShowInorganicBoard] = useState(false);
  const [showFlashcards, setShowFlashcards] = useState(false);
  const [editingPins, setEditingPins] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [pinned, setPinned] = useState<PinnableToolId[]>(() => loadPinnedTools());
  const copy = UI_COPY[uiLang];
  const totalQ = ALL_QUESTIONS.length + extraQuestionsCount;
  const masterPct = Math.round((stats.masteredCount / Math.max(1, totalQ)) * 100);
  const marksPct = Math.round((stats.safeMarks / MAX_SAFE_MARKS) * 100);
  const targetPct = Math.min(100, Math.round((stats.safeMarks / Math.max(4, studentDetails.targetScore)) * 100));
  const ntaTotal = ALL_QUESTIONS.filter((q) => q.style === 'nta').length;

  const subjectMarks = (subj: SubjectId) => {
    const chList =
      subj === 'inorganic'
        ? INORGANIC_CHAPTERS
        : subj === 'organic'
        ? ORGANIC_CHAPTERS
        : PHYSICAL_CHAPTERS;
    let total = 0;
    for (const ch of chList) {
      const qs = ALL_QUESTIONS.filter((q) => q.ch === ch.id);
      if (!qs.length) continue;
      const m = qs.filter((q) => progress.mastered[q.id]).length;
      total += (m / qs.length) * 4;
    }
    return Math.round(total);
  };
  const physicalMarks = subjectMarks('physical');
  const inorganicMarks = subjectMarks('inorganic');
  const organicMarks = subjectMarks('organic');
  const testsDrillCount = getDistinguishingTestQuestions(ALL_QUESTIONS).length;
  const namedDrillCount = getNamedReactionQuestions(ALL_QUESTIONS).length;
  const visibleChapters =
    subjectFilter === 'all'
      ? CHAPTERS
      : CHAPTERS.filter((ch) => (ch.subject ?? 'physical') === subjectFilter);

  const effStreak = getEffectiveStreak(streak);
  const dailyPct = Math.min(100, Math.round((effStreak.todayCount / Math.max(5, studentDetails.dailyGoal)) * 100));
  const countdown = getExamCountdownDays(studentDetails.examDate);
  const greetingName = studentDetails.nickname.trim() || studentName;
  const streakAtRisk = effStreak.current > 0 && effStreak.todayCount < studentDetails.dailyGoal;
  const remainingForStreak = Math.max(0, studentDetails.dailyGoal - effStreak.todayCount);
  const showChallenge = Boolean(weeklyChallenge && isChallengeValid(weeklyChallenge) && onStartWeeklyChallenge);

  const syncLabel = !isSignedIn
    ? 'Local browser only'
    : syncState === 'syncing'
    ? 'Saving to cloud...'
    : syncState === 'error'
    ? 'Sync paused — retry in Backups'
    : 'Synced to cloud vault';

  return (
    <main className="max-w-6xl mx-auto px-5 py-8 space-y-8">
      {/* Admin Global Announcement Banner */}
      {adminConfig?.showAnnouncement && adminConfig.announcement.trim() && (
        <div className="rounded-xl border border-[var(--sigt)]/35 bg-[var(--surface)] px-4 py-3 flex items-start gap-3">
          <Megaphone className="w-4 h-4 text-[var(--sigt)] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-2)]">
            {adminConfig.announcement}
          </p>
        </div>
      )}

      {/* Streak Protection Reminder Banner */}
      {streakAtRisk && (
        <div className="anim-view-enter rounded-xl border border-[#d97706]/45 bg-[#fffbeb] dark:bg-[#451a03]/35 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <Flame className="w-4 h-4 text-[#d97706] shrink-0 mt-0.5 anim-flame-pulse" />
            <p className="text-xs sm:text-sm text-[#92400e] dark:text-[#fde68a] leading-snug">
              <strong>Protect your {effStreak.current}-day streak:</strong> solve{' '}
              <span className="font-mono font-semibold">{remainingForStreak}</span> more{' '}
              {remainingForStreak === 1 ? 'question' : 'questions'} today to lock it in before midnight.
            </p>
          </div>
          {onStartWarmup && (
            <button
              type="button"
              onClick={onStartWarmup}
              className="btn-tactile self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#d97706] text-white hover:opacity-90 shrink-0 cursor-pointer"
            >
              Quick 5-Q Warmup
            </button>
          )}
        </div>
      )}

      {/* Compact Header & Mastery Strip */}
      <section className="grid gap-6 lg:grid-cols-12 items-end pb-6 border-b border-[var(--line)]">
        <div className="lg:col-span-7 space-y-2">
          <div className="text-xs font-mono text-[var(--muted)] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span>{greetingName}</span>
            <span aria-hidden="true">·</span>
            <span>{syncLabel}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenBackups}
              className="text-[var(--sigt)] hover:underline cursor-pointer"
            >
              Backups
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenProfile}
              className="text-[var(--ink-2)] hover:underline cursor-pointer"
            >
              Goals
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              className="inline-flex items-center gap-1 text-[var(--accent-warm)] hover:underline cursor-pointer font-semibold"
            >
              <Play className="w-3 h-3 fill-current" />
              Guide (Hinglish)
            </button>
            {isAdmin && onOpenAdmin && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="text-[var(--chem)] hover:underline cursor-pointer"
                >
                  Admin
                </button>
              </>
            )}
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[var(--ink)]">
            {copy.dashboardTitle}
          </h1>
          <p className="text-sm text-[var(--muted)] max-w-2xl leading-relaxed">
            {studentDetails.bio.trim() ? `“${studentDetails.bio.trim()}”` : copy.dashboardSub}
          </p>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-4">
          <HolographicCard className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-2 hover:border-[var(--sigt)]/45">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-[var(--muted)]">Mastery</span>
              <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                {masterPct}%
              </span>
            </div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
              {stats.masteredCount}
              <span className="text-sm font-normal text-[var(--muted)]"> / {totalQ}</span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
              <div
                className={`h-full rounded-full bg-[var(--ok-border)] transition-all duration-500 ${
                  masterPct > 0 ? 'anim-progress-sheen' : ''
                }`}
                style={{ width: `${masterPct}%` }}
              />
            </div>
          </HolographicCard>

          <HolographicCard className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-2 hover:border-[var(--sigt)]/45">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-[var(--muted)]">Marks Map</span>
              <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                {marksPct}%
              </span>
            </div>
            <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
              {stats.safeMarks}
              <span className="text-sm font-normal text-[var(--muted)]"> / {MAX_SAFE_MARKS}</span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
              <div
                className={`h-full rounded-full bg-[var(--sigt)] transition-all duration-500 ${
                  marksPct > 0 ? 'anim-progress-sheen' : ''
                }`}
                style={{ width: `${marksPct}%` }}
              />
            </div>
            <div className="font-mono text-[10px] text-[var(--muted)] tabular-nums">
              Phy {physicalMarks}/28 · Inorg {inorganicMarks}/20 · Org {organicMarks}/32
            </div>
          </HolographicCard>
        </div>
      </section>

      {/* Personalized Daily Streak, Countdown & Target Score Strip */}
      <section className="grid gap-3 md:grid-cols-3">
        <HolographicCard className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-2 hover:border-[var(--sigt)]/45">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--muted)]">
              <Flame
                className={`w-3.5 h-3.5 text-[var(--sigt)] ${
                  effStreak.current > 0 || effStreak.todayCount > 0 ? 'anim-flame-pulse' : ''
                }`}
              />
              Daily Target &amp; Streak
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-semibold tabular-nums text-[var(--ink)]">
                {effStreak.current}d streak
              </span>
              {onShareStreak && (
                <button
                  type="button"
                  onClick={onShareStreak}
                  aria-label="Share streak PNG card"
                  title="Share streak card (PNG)"
                  className="p-1 rounded-md text-[var(--muted)] hover:text-[var(--sigt)] hover:bg-[var(--selected)] transition cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-lg font-semibold tabular-nums text-[var(--ink)]">
              {effStreak.todayCount} / {studentDetails.dailyGoal} Qs
            </span>
            <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
              Best {effStreak.longest}d
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
            <div
              className={`h-full rounded-full bg-[var(--sigt)] transition-all duration-500 ${
                dailyPct > 0 ? 'anim-progress-sheen' : ''
              }`}
              style={{ width: `${dailyPct}%` }}
            />
          </div>
        </HolographicCard>

        <HolographicCard
          as="button"
          onClick={onOpenProfile}
          className="text-left rounded-xl border border-[var(--chem)]/40 bg-[var(--surface)] p-4 hover:border-[var(--chem)] cursor-pointer space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CalendarClock className="w-3.5 h-3.5 text-[var(--chem)]" />
              {studentDetails.targetExam || 'Target Exam'} Countdown
            </span>
            <span className="font-mono tabular-nums">{studentDetails.attemptYear || '—'}</span>
          </div>
          <div className="font-mono text-lg font-semibold tabular-nums text-[var(--ink)]">
            {countdown === null
              ? 'Set exam date'
              : countdown > 0
              ? `${countdown} days left`
              : countdown === 0
              ? 'Exam day!'
              : `${Math.abs(countdown)}d past`}
          </div>
          <div className="text-[11px] text-[var(--muted)] truncate">
            {studentDetails.examDate
              ? `${studentDetails.attemptSession || 'Target'} · ${studentDetails.examDate}`
              : 'Click to set your exam date in Profile'}
          </div>
        </HolographicCard>

        <HolographicCard className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-2 hover:border-[var(--ok-border)]/45">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--muted)]">
              <Target className="w-3.5 h-3.5 text-[var(--ok-border)]" />
              Personal Target Score
            </span>
            <span className="font-mono text-[var(--muted)] tabular-nums">{targetPct}%</span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-mono text-lg font-semibold tabular-nums text-[var(--ink)]">
              {stats.safeMarks} / {studentDetails.targetScore} marks
            </span>
            <span className="text-[11px] text-[var(--muted)]">
              {studentDetails.studentClass || 'Set class'}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
            <div
              className={`h-full rounded-full bg-[var(--ok-border)] transition-all duration-500 ${
                targetPct > 0 ? 'anim-progress-sheen' : ''
              }`}
              style={{ width: `${targetPct}%` }}
            />
          </div>
        </HolographicCard>
      </section>

      {/* Customizable Quick-Pin Favorites Workspace Grid */}
      {(onOpenLabs || onOpenDuel || onOpenInsights) && (() => {
        const allTools: Array<{
          id: PinnableToolId;
          label: string;
          sub: string;
          icon: typeof FlaskConical;
          tone: string;
          run: () => void;
        }> = [
          ...(onOpenLabs ? [{ id: 'labs' as const, label: 'Chemistry Labs', sub: 'Curves, 3D & Periodic', icon: FlaskConical, tone: 'text-[var(--chem)]', run: onOpenLabs }] : []),
          ...(onOpenDuel ? [{ id: 'duel' as const, label: 'Duel & Batch Room', sub: '1v1 & live class quiz', icon: Swords, tone: 'text-[var(--sigt)]', run: onOpenDuel }] : []),
          ...(onStartAdaptive ? [{ id: 'adaptive' as const, label: copy.adaptiveCat, sub: copy.adaptiveSub, icon: Activity, tone: 'text-[var(--chem)]', run: onStartAdaptive }] : []),
          ...(onOpenFormula ? [{ id: 'formulas' as const, label: copy.formulaVault, sub: copy.formulaSub, icon: FileText, tone: 'text-[var(--sigt)]', run: () => onOpenFormula('kinetics') }] : []),
          ...(onStartStructured ? [{ id: 'structured' as const, label: copy.structuredDrill, sub: copy.structuredSub, icon: ListChecks, tone: 'text-[var(--ok-border)]', run: onStartStructured }] : []),
          ...(onOpenVoice ? [{ id: 'voice' as const, label: copy.voiceQuiz, sub: copy.voiceSub, icon: Mic, tone: 'text-[var(--chem)]', run: onOpenVoice }] : []),
          ...(onOpenPlanner ? [{ id: 'planner' as const, label: copy.crunchPlanner, sub: copy.crunchSub, icon: CalendarDays, tone: 'text-[var(--sigt)]', run: onOpenPlanner }] : []),
          { id: 'redpen' as const, label: 'Red-Pen Cards', sub: 'Traps & audio review', icon: BookOpen, tone: 'text-[var(--err-text)]', run: () => onOpenRedPen() },
          ...(onOpenInsights ? [{ id: 'insights' as const, label: 'Insights', sub: 'Calendar, vault & rank', icon: BarChart3, tone: 'text-[var(--ok-border)]', run: onOpenInsights }] : []),
        ];
        const togglePin = (id: PinnableToolId) => {
          setPinned((prev) => {
            const exists = prev.includes(id);
            const next = exists ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 6);
            savePinnedTools(next.length ? next : ['labs', 'duel']);
            return next.length ? next : ['labs', 'duel'];
          });
        };
        const visibleTools = allTools.filter((t) => pinned.includes(t.id));
        const shown = visibleTools.length > 0 ? visibleTools : allTools.slice(0, 4);
        return (
          <section aria-label="Pinned workspace tools" className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono uppercase tracking-wider text-[var(--muted)] inline-flex items-center gap-1.5">
                <Pin className="w-3 h-3" />
                Pinned Tools
              </span>
              <button
                type="button"
                onClick={() => setEditingPins((e) => !e)}
                className="font-medium text-[var(--sigt)] hover:underline cursor-pointer"
              >
                {editingPins ? 'Done' : 'Customize Pins'}
              </button>
            </div>
            {editingPins && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 flex flex-wrap gap-2 anim-view-enter">
                {allTools.map((t) => {
                  const active = pinned.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => togglePin(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        active
                          ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                          : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)] hover:border-[var(--ink)]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {t.label}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {shown.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={t.run}
                    className="group text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3.5 hover:border-[var(--ink)]/45 transition cursor-pointer flex items-start justify-between gap-2"
                  >
                    <div className="space-y-1 min-w-0">
                      <Icon className={`w-4 h-4 ${t.tone}`} />
                      <div className="text-sm font-semibold text-[var(--ink)] pt-0.5 truncate">
                        {t.label}
                      </div>
                      <div className="text-xs text-[var(--muted)] truncate">{t.sub}</div>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--muted)] group-hover:text-[var(--ink)] transition shrink-0 mt-0.5" />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* Quick-Resume Interrupted Sprint Banner */}
      {savedSession && onResumeSession && onDiscardSession && (
        <section className="anim-view-enter rounded-xl border border-[var(--sigt)]/45 bg-[var(--surface)] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <RotateCcw className="w-4 h-4 text-[var(--sigt)] shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-mono uppercase tracking-wide text-[var(--sigt)]">
                Interrupted Sprint Ready
              </div>
              <div className="text-sm font-semibold text-[var(--ink)] truncate">
                {savedSession.title} · Q{savedSession.idx + 1}/{savedSession.questions.length} ·{' '}
                <span className="font-mono font-medium text-[var(--muted)]">
                  {formatTimeMMSS(savedSession.remainingSec)} left
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDiscardSession}
              className="btn-tactile inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--line)] text-[var(--muted)] hover:text-[var(--err-text)] hover:border-[var(--err-border)] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Discard
            </button>
            <button
              type="button"
              onClick={onResumeSession}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white hover:opacity-90 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Resume Sprint
            </button>
          </div>
        </section>
      )}

      {/* Daily 5-Question Warmup Challenge */}
      {onStartWarmup && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className={`w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 ${
                warmupDoneToday
                  ? 'bg-[var(--ok-tint)] text-[var(--ok-text)]'
                  : 'bg-[var(--rev-tint)] text-[var(--chem)]'
              }`}
            >
              {warmupDoneToday ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  Daily {warmupCount}-Question Warmup
                </h2>
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    warmupDoneToday ? 'text-[var(--ok-text)]' : 'text-[var(--chem)]'
                  }`}
                >
                  {warmupDoneToday ? 'Completed today' : 'Same 5 Qs for everyone'}
                </span>
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                Five fresh cross-chapter recall checks seeded by today’s date — takes under 3 minutes to lock in momentum.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onStartWarmup}
            className={`btn-tactile inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
              warmupDoneToday
                ? 'border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]'
                : 'bg-[var(--ink)] text-[var(--paper)] hover:opacity-90'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            {warmupDoneToday ? 'Replay Warmup' : `Start ${warmupCount}-Q Warmup`}
          </button>
        </section>
      )}

      {/* Featured Weekly Challenge (Assigned by Admin) */}
      {showChallenge && weeklyChallenge && onStartWeeklyChallenge && (
        <section className="rounded-xl border border-[var(--sigt)]/45 bg-[var(--surface)] px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-9 h-9 rounded-lg inline-flex items-center justify-center shrink-0 bg-[var(--sigt)]/15 text-[var(--sigt)]">
              <Trophy className="w-4 h-4" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  {weeklyChallenge.title}
                </h2>
                <span className="font-mono text-[11px] font-semibold text-[var(--sigt)]">
                  Weekly Challenge · {weeklyChallenge.questionCount}Q · {weeklyChallenge.timeLimitMin}m
                </span>
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                {weeklyChallenge.note ||
                  `${weeklyChallenge.chapterIds.length} chapters · ${
                    weeklyChallenge.styleFilter === 'numeric'
                      ? 'Numerical / Integer'
                      : weeklyChallenge.styleFilter === 'nta'
                      ? 'NTA Traps'
                      : weeklyChallenge.styleFilter === 'rapid'
                      ? '1-Liners'
                      : 'All Mix'
                  }`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onStartWeeklyChallenge}
            className="btn-tactile inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white hover:opacity-90 shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Start Challenge
          </button>
        </section>
      )}

      {/* Control Strip & Quick Sprints */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5"
              role="group"
              aria-label="Question style filter"
            >
              {(
                [
                  ['all', 'All Mix'],
                  ['rapid', '1-Liners'],
                  ['nta', 'NTA Traps'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChangeFilter(val)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    qFilter === val
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div
              className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5"
              role="group"
              aria-label="Exam mode"
            >
              {(
                [
                  ['instant', 'Instant Learn'],
                  ['blind', 'Blind Exam'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onChangeExamMode(val)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    preferences.examMode === val
                      ? 'bg-[var(--sigt)] text-white'
                      : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowInorganicBoard(true)}
              className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--chem)] transition cursor-pointer"
            >
              <Atom className="w-3.5 h-3.5 text-[var(--chem)]" />
              Inorganic Switchboard
            </button>
            <button
              type="button"
              onClick={() => setShowFlashcards(true)}
              className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[var(--ink-2)]" />
              Red-Pen Flashcards
            </button>
            {onOpenMockBuilder && (
              <button
                type="button"
                onClick={onOpenMockBuilder}
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--chem)]/45 bg-[var(--surface)] text-[var(--chem)] hover:border-[var(--chem)] transition cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Build Custom Mock
              </button>
            )}
            <button
              type="button"
              onClick={onToggleAutoNext}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                preferences.autoNext
                  ? 'border-[var(--ink)] bg-[var(--selected)] text-[var(--ink)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              Auto-Next: {preferences.autoNext ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={onStartDue}
            className="btn-tactile text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--ink)] hover:-translate-y-0.5 hover:shadow-sm cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between">
              <Clock className="w-4 h-4 text-[var(--chem)]" />
              <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink)]">
                {stats.dueCount}
              </span>
            </div>
            <div className="text-sm font-semibold text-[var(--ink)]">Due Today</div>
            <div className="text-xs text-[var(--muted)]">3 / 7 / 14 day spacing</div>
          </button>

          <button
            type="button"
            onClick={onStartWeak}
            className="btn-tactile text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--ink)] hover:-translate-y-0.5 hover:shadow-sm cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between">
              <ShieldAlert className="w-4 h-4 text-[var(--err-border)]" />
              <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink)]">
                {stats.weakCount}
              </span>
            </div>
            <div className="text-sm font-semibold text-[var(--ink)]">Weak Bank</div>
            <div className="text-xs text-[var(--muted)]">2-streak clears each item</div>
          </button>

          <button
            type="button"
            onClick={onStartBoss}
            className="btn-tactile text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--ink)] hover:-translate-y-0.5 hover:shadow-sm cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between">
              <Target className="w-4 h-4 text-[var(--sigt)]" />
              <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink)]">
                {ntaTotal}
              </span>
            </div>
            <div className="text-sm font-semibold text-[var(--ink)]">Boss: NTA Traps</div>
            <div className="text-xs text-[var(--muted)]">All traps across {CHAPTERS.length} chapters</div>
          </button>

          <button
            type="button"
            onClick={onStartMix60}
            className="btn-tactile text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--ink)] hover:-translate-y-0.5 hover:shadow-sm cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between">
              <Shuffle className="w-4 h-4 text-[var(--ok-border)]" />
              <span className="font-mono text-sm font-semibold tabular-nums text-[var(--ink)]">
                60
              </span>
            </div>
            <div className="text-sm font-semibold text-[var(--ink)]">60-Q Mixed Drill</div>
            <div className="text-xs text-[var(--muted)]">Full-syllabus timed sprint</div>
          </button>
        </div>

        {(onStartTestsDrill || onStartNamedDrill || onOpenReagents) && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] mr-1">
              Organic Drills:
            </span>
            {onStartTestsDrill && (
              <button
                type="button"
                onClick={onStartTestsDrill}
                data-testid="btn-tests-sprint"
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--chem)]/45 bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--chem)] hover:text-[var(--chem)] cursor-pointer"
              >
                <TestTube2 className="w-3.5 h-3.5 text-[var(--chem)]" />
                All Tests Sprint
                <span className="font-mono text-[10px] text-[var(--muted)] tabular-nums">
                  {testsDrillCount}
                </span>
              </button>
            )}
            {onStartNamedDrill && (
              <button
                type="button"
                onClick={onStartNamedDrill}
                data-testid="btn-named-sprint"
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--sigt)]/45 bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--sigt)] hover:text-[var(--sigt)] cursor-pointer"
              >
                <Beaker className="w-3.5 h-3.5 text-[var(--sigt)]" />
                Named Reactions Sprint
                <span className="font-mono text-[10px] text-[var(--muted)] tabular-nums">
                  {namedDrillCount}
                </span>
              </button>
            )}
            {onOpenReagents && (
              <button
                type="button"
                onClick={onOpenReagents}
                data-testid="btn-reagent-switchboard"
                className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5 text-[var(--ok-border)]" />
                Reagent Switchboard
                <span className="font-mono text-[10px] text-[var(--muted)] tabular-nums">
                  16
                </span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Flat Hairline-Divided Chapter List */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="font-serif-editorial text-xl font-medium text-[var(--ink)]">
              Chapters
            </h2>
            <span className="text-xs font-mono text-[var(--muted)] tabular-nums">
              {visibleChapters.length} of {CHAPTERS.length} modules · {stats.totalSprints} sprints completed
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Filter chapters by subject"
              className="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5"
            >
              {(
                [
                  { id: 'all', label: `All (${CHAPTERS.length})` },
                  { id: 'physical', label: `Physical (${PHYSICAL_CHAPTERS.length})` },
                  { id: 'inorganic', label: `Inorganic (${INORGANIC_CHAPTERS.length})` },
                  { id: 'organic', label: `Organic (${ORGANIC_CHAPTERS.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={subjectFilter === tab.id}
                  onClick={() => setSubjectFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                    subjectFilter === tab.id
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setShowMap((s) => {
                  const next = !s;
                  if (next) {
                    window.setTimeout(() => {
                      document
                        .getElementById('hub-concept-map-panel')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }, 60);
                  }
                  return next;
                });
              }}
              className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                showMap
                  ? 'border-[var(--chem)] bg-[var(--selected)] text-[var(--chem)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)]'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              {showMap ? 'Hide Concept Map' : 'Concept Map'}
            </button>
          </div>
        </div>

        {showMap && (
          <div id="hub-concept-map-panel" className="anim-view-enter scroll-mt-20">
            <ChapterKnowledgeMap
              progress={progress}
              darkMode={preferences.darkMode}
              onSelectChapter={onStartChapter}
              onOpenFormula={onOpenFormula}
              onOpenBoxes={onOpenBoxes}
              initialSubject={subjectFilter === 'all' ? 'physical' : subjectFilter}
              compact
            />
          </div>
        )}

        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] divide-y divide-[var(--line)] overflow-hidden">
          {visibleChapters.map((ch) => {
            const idx = CHAPTERS.findIndex((c) => c.id === ch.id);
            const qs = ALL_QUESTIONS.filter((q) => q.ch === ch.id);
            const mastered = qs.filter((q) => progress.mastered[q.id]).length;
            const weak = qs.filter((q) => progress.weak[q.id]).length;
            const pct = qs.length ? Math.round((mastered / qs.length) * 100) : 0;
            const hist = progress.history[ch.id];
            const safeMarks = qs.length ? ((mastered / qs.length) * 4).toFixed(1) : '0.0';

            return (
              <div
                key={ch.id}
                className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[var(--sidebar)]/70 transition"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-[var(--muted)] tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[var(--ink)] truncate">
                        {ch.name}
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--muted)] font-mono tabular-nums">
                        <span>{qs.length} Qs</span>
                        <span aria-hidden="true">·</span>
                        <span>{ch.dur} video</span>
                        <span aria-hidden="true">·</span>
                        <span>{safeMarks}/4 marks</span>
                        {weak > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[var(--err-text)]">{weak} weak</span>
                          </>
                        )}
                        {hist && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              Last {hist.acc}% ({hist.jee >= 0 ? `+${hist.jee}` : hist.jee})
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pl-7 flex items-center gap-3 max-w-md">
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--ok-border)] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums w-20 text-right shrink-0">
                      {mastered}/{qs.length} ({pct}%)
                    </span>
                  </div>
                </div>

                <div className="pl-7 md:pl-0 flex flex-wrap items-center gap-2 shrink-0">
                  {onOpenFormula && (
                    <button
                      type="button"
                      onClick={() => onOpenFormula(ch.id)}
                      className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:border-[var(--chem)] cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Formula
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenBoxes(ch.id)}
                    className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Boxes
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenRedPen(ch.id)}
                    className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Red-Pen
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartChapter(ch.id)}
                    className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Sprint
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={() => setShowGuide(false)}
          role="dialog"
          aria-modal="true"
          aria-label="GRIT Student Guide in Hinglish"
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <StudentGuideVideo
              autoPlaySignal={1}
              onClose={() => setShowGuide(false)}
              onStartLab={() => {
                setShowGuide(false);
                onStartWarmup?.();
              }}
            />
          </div>
        </div>
      )}
      <InorganicSwitchboardModal
        open={showInorganicBoard}
        onClose={() => setShowInorganicBoard(false)}
        uiLang={uiLang}
        onPracticeChapter={onStartChapter}
      />

      <FlashcardModal
        open={showFlashcards}
        onClose={() => setShowFlashcards(false)}
      />
    </main>
  );
}
