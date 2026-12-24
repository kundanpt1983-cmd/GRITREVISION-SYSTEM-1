import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  Database,
  FileText,
  FlaskConical,
  Info,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  PanelLeft,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Swords,
  Timer,
  User as UserIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AboutOwnerView } from './components/AboutOwnerView';
import { AdminView } from './components/AdminView';
import { AuthScreen } from './components/AuthScreen';
import { BackupsView } from './components/BackupsView';
import { BoxModal } from './components/BoxModal';
import { CommandPalette } from './components/CommandPalette';
import { ConversionRoadmapModal } from './components/ConversionRoadmapModal';
import { CrunchPlannerModal } from './components/CrunchPlannerModal';
import { FlashcardModal } from './components/FlashcardModal';
import { FormulaSheetModal } from './components/FormulaSheetModal';
import { GritSplashLoader } from './components/GritSplashLoader';
import { HubView } from './components/HubView';
import { InorganicSwitchboardModal } from './components/InorganicSwitchboardModal';
import { InsightsView } from './components/InsightsView';
import type { LabTab } from './components/LabsView';
import { Last48HoursModal } from './components/Last48HoursModal';
import { MockBuilderModal } from './components/MockBuilderModal';
import { NotebookLmModal } from './components/NotebookLmModal';
import { NtaPaperModal } from './components/NtaPaperModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PhysicalSwitchboardModal } from './components/PhysicalSwitchboardModal';
import { PomodoroWidget } from './components/PomodoroWidget';
import { PrintRevisionSheet } from './components/PrintRevisionSheet';
import { ProfileView } from './components/ProfileView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuizView } from './components/QuizView';
import { ReagentSwitchboardModal } from './components/ReagentSwitchboardModal';
import { RedPenView } from './components/RedPenView';
import { ResultsView } from './components/ResultsView';
import { ShareCardModal, type ShareCardPayload } from './components/ShareCardModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { StudentAvatar } from './components/StudentAvatar';
import { VoiceQuizModal } from './components/VoiceQuizModal';
import {
  getDistinguishingTestQuestions,
  getNamedReactionQuestions,
} from './utils/organicDrills';
import {
  clearSplashSeen,
  markSplashSeen,
  shouldShowFullSplash,
} from './utils/landingPosterLogic';

// Code-split heavy labs (Three.js, periodic trends, guided solver) and live duel room
const LazyLabsView = lazy(() =>
  import('./components/LabsView').then((m) => ({ default: m.LabsView }))
);
const LazyDuelView = lazy(() =>
  import('./components/DuelView').then((m) => ({ default: m.DuelView }))
);
import { NUMERIC_QUESTIONS } from './data/numericQuestions';
import { ALL_QUESTIONS, CH_MAP, CHAPTERS } from './data/questionBank';
import { STRUCTURED_QUESTIONS } from './data/structuredQuestions';
import { auth, googleProvider } from './lib/firebase';
import {
  bootstrapStudentAccount,
  clampPreferences,
  clearActiveSessionLocal,
  createBackupSnapshot,
  DEFAULT_ADMIN_CONFIG,
  DEFAULT_OWNER_PROFILE,
  DEFAULT_WEEKLY_CHALLENGE,
  deleteBackupSnapshot,
  deleteCustomQuestion,
  deleteSprintRecord,
  deleteStudentNote,
  fetchAdminConfig,
  fetchCustomQuestions,
  fetchLeaderboard,
  fetchOwnerProfile,
  fetchWeeklyChallenge,
  listAllStudentsForAdmin,
  listBackupSnapshots,
  listSprintHistory,
  listStudentNotes,
  loadActiveSessionLocal,
  loadLocalNotes,
  loadLocalPreferences,
  loadLocalProfileState,
  loadLocalProgress,
  loadLocalStreak,
  loadWarmupDoneDate,
  recordSprintHistory,
  registerCustomQuestionIds,
  removeLeaderboardEntry,
  saveActiveSessionLocal,
  saveAdminConfig,
  saveCloudPreferences,
  saveCloudProgress,
  saveCloudStudentProfile,
  saveCustomQuestion,
  saveLocalNotes,
  saveLocalPreferences,
  saveLocalProfileState,
  saveLocalProgress,
  saveLocalStreak,
  saveOwnerProfile,
  saveStudentNote,
  saveWarmupDoneDate,
  saveWeeklyChallenge,
  upsertLeaderboardEntry,
  type LocalProfileState,
} from './services/studentStorage';
import {
  DEFAULT_FEATURE_FLAGS,
  fetchAnnouncements,
  fetchAssignedMocks,
  fetchBatchAssignments,
  fetchFeatureFlags,
  fetchStudentMentorNotes,
  markMentorNoteRead,
  submitErrataReport,
} from './services/adminCommandService';
import type {
  ActiveSession,
  AdminAnnouncement,
  AdminConfig,
  AppView,
  AssignedMock,
  BackupSnapshot,
  BatchAssignment,
  ChapterId,
  ConfidenceLevel,
  CustomQuestionInput,
  ExamMode,
  FeatureFlags,
  LeaderboardEntry,
  MentorNote,
  OwnerProfile,
  Question,
  QuestionFilter,
  SprintRecord,
  StudentDetails,
  StudentNote,
  StudentPreferences,
  StudentProfile,
  StudentProgress,
  StudyStreak,
  SyncState,
  UiLang,
  WeeklyChallenge,
} from './types/grit';
import { filterActiveAnnouncements } from './utils/adminCommandLogic';
import { playCue } from './utils/audioCue';
import { isNumericAnswerCorrect, selectMockQuestions } from './utils/examLogic';
import {
  MAX_SAFE_MARKS,
  applyQuestionOutcome,
  calculateJeeScore,
  calculateStats,
  createEmptyProgress,
  filterQuestionsByStyle,
  getDueIds,
  normalizeProgress,
  shuffleArray,
} from './utils/gritLogic';
import { getCurrentWeekKey, getDailyWarmupQuestions } from './utils/insightsLogic';
import { normalizeRoomCode } from './utils/labLogic';
import {
  getExamCountdownDays,
  getLocalDateKey,
  isAdminEmail,
  recordDailyActivity,
} from './utils/profileLogic';
import {
  computeNextAdaptiveLevel,
  loadAdaptivePref,
  loadSidebarPref,
  loadUiLang,
  placeAdaptiveQuestionAt,
  saveAdaptivePref,
  saveSidebarPref,
  saveUiLang,
  type AdaptiveLevel,
} from './utils/upgradeLogic';

const VALID_CH_IDS = new Set(CHAPTERS.map((c) => c.id));

function formatAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('popup-closed-by-user')) {
    return 'Sign-in window was closed before completing Google login.';
  }
  if (msg.includes('popup-blocked')) {
    return 'Your browser blocked the sign-in popup. Allow popups for this site and try again.';
  }
  if (msg.includes('unauthorized-domain')) {
    return 'This preview domain needs to be authorized in Firebase Authentication settings.';
  }
  return 'Could not sign in with Google right now. You can retry or practice locally.';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return shouldShowFullSplash(window.sessionStorage);
    } catch {
      return false;
    }
  });
  const [user, setUser] = useState<User | null>(null);
  const [localMode, setLocalMode] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('autostart') === '1';
    } catch {
      return false;
    }
  });
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [localProfile, setLocalProfile] = useState<LocalProfileState>(() =>
    loadLocalProfileState()
  );
  const [streak, setStreak] = useState<StudyStreak>(() => loadLocalStreak());
  const [progress, setProgress] = useState<StudentProgress>(() => loadLocalProgress());
  const [preferences, setPreferences] = useState<StudentPreferences>(() =>
    loadLocalPreferences()
  );
  const [qFilter, setQFilter] = useState<QuestionFilter>('all');
  const [syncState, setSyncState] = useState<SyncState>('local');

  const [adminConfig, setAdminConfig] = useState<AdminConfig>(DEFAULT_ADMIN_CONFIG);
  const [weeklyChallenge, setWeeklyChallenge] = useState<WeeklyChallenge>(
    DEFAULT_WEEKLY_CHALLENGE
  );
  const [customQuestions, setCustomQuestions] = useState<Question[]>([]);
  const [savingChallenge, setSavingChallenge] = useState(false);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [ownerProfile, setOwnerProfile] = useState<OwnerProfile>(DEFAULT_OWNER_PROFILE);
  const [savingOwner, setSavingOwner] = useState(false);
  const [showPublicAbout, setShowPublicAbout] = useState(false);
  const [adminStudents, setAdminStudents] = useState<StudentProfile[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [savingAdminConfig, setSavingAdminConfig] = useState(false);
  const [featureFlags, setFeatureFlags] = useState<FeatureFlags>(DEFAULT_FEATURE_FLAGS);
  const [studentAnnouncements, setStudentAnnouncements] = useState<AdminAnnouncement[]>([]);
  const [studentAssignedMocks, setStudentAssignedMocks] = useState<AssignedMock[]>([]);
  const [studentBatchAssignments, setStudentBatchAssignments] = useState<BatchAssignment[]>([]);
  const [studentMentorNotes, setStudentMentorNotes] = useState<MentorNote[]>([]);

  const [backups, setBackups] = useState<BackupSnapshot[]>([]);
  const [sprints, setSprints] = useState<SprintRecord[]>([]);
  const [notes, setNotes] = useState<Record<string, StudentNote>>(() => loadLocalNotes());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [busyLeaderboard, setBusyLeaderboard] = useState(false);
  const [savedSession, setSavedSession] = useState<ActiveSession | null>(() =>
    loadActiveSessionLocal()
  );
  const [warmupDoneDate, setWarmupDoneDate] = useState<string>(() => loadWarmupDoneDate());
  const [loadingLists, setLoadingLists] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [duelInitialCode] = useState<string>(() => {
    try {
      const raw = new URLSearchParams(window.location.search).get('duel') || '';
      return raw ? normalizeRoomCode(raw) : '';
    } catch {
      return '';
    }
  });
  const [view, setView] = useState<AppView>(() => {
    try {
      return new URLSearchParams(window.location.search).get('duel') ? 'duel' : 'hub';
    } catch {
      return 'hub';
    }
  });
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [pendingConfidence, setPendingConfidence] = useState<ConfidenceLevel | null>(null);
  const [streakSharePayload, setStreakSharePayload] = useState<ShareCardPayload | null>(null);
  const [lastResultSaved, setLastResultSaved] = useState(false);
  const [lastAutoBackup, setLastAutoBackup] = useState(false);
  const [redPenChapter, setRedPenChapter] = useState<ChapterId | 'all'>('all');
  const [boxModalCh, setBoxModalCh] = useState<ChapterId | null>(null);
  const [nlmOpen, setNlmOpen] = useState(false);
  const [mockBuilderOpen, setMockBuilderOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [formulaModalCh, setFormulaModalCh] = useState<ChapterId | null>(null);
  const [reagentsOpen, setReagentsOpen] = useState(false);
  const [inorganicBoardOpen, setInorganicBoardOpen] = useState(false);
  const [physicalBoardOpen, setPhysicalBoardOpen] = useState(false);
  const [conversionRoadmapOpen, setConversionRoadmapOpen] = useState(false);
  const [ntaPaperOpen, setNtaPaperOpen] = useState(false);
  const [last48Open, setLast48Open] = useState(false);
  const [labInitialTab, setLabInitialTab] = useState<LabTab>('curves');
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [printChapterId, setPrintChapterId] = useState<ChapterId | null>(null);
  const [flashcardsOpen, setFlashcardsOpen] = useState(false);
  const [flashcardDeck, setFlashcardDeck] = useState<'redpen' | 'wrong_notes'>('redpen');
  const [voiceQuizOpen, setVoiceQuizOpen] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [uiLang, setUiLang] = useState<UiLang>(() => loadUiLang());
  const [adaptiveSprints, setAdaptiveSprints] = useState<boolean>(() => loadAdaptivePref());
  const [sidebarLayout, setSidebarLayout] = useState<boolean>(() => loadSidebarPref());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const adaptiveLevelRef = useRef<AdaptiveLevel>('medium');
  const adaptiveStreakRef = useRef(0);
  const [pomodoroOpen, setPomodoroOpen] = useState<boolean | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);
  const [weakClearBurstId, setWeakClearBurstId] = useState(0);
  const navRef = useRef<HTMLElement | null>(null);
  const navBtnRefs = useRef<Partial<Record<AppView, HTMLButtonElement | null>>>({});
  const [navPill, setNavPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const versionRef = useRef<number>(1);
  const pendingProgressRef = useRef<StudentProgress | null>(null);
  const pendingStreakRef = useRef<StudyStreak | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const autoNextTimerRef = useRef<number | null>(null);
  const warnPlayedRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const userRef = useRef<User | null>(null);
  const profileRef = useRef<StudentProfile | null>(null);
  const preferencesRef = useRef<StudentPreferences>(preferences);
  const streakRef = useRef<StudyStreak>(streak);
  const sessionRef = useRef<ActiveSession | null>(session);
  const viewRef = useRef<AppView>(view);
  const joinedLeaderboardRef = useRef<boolean>(false);

  userRef.current = user;
  profileRef.current = profile;
  preferencesRef.current = preferences;
  streakRef.current = streak;
  sessionRef.current = session;
  viewRef.current = view;

  const isAdmin = isAdminEmail(user?.email);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', preferences.darkMode);
    document.documentElement.style.setProperty('--q-font-size', `${preferences.qFontSize}px`);
    saveLocalPreferences(preferences);
  }, [preferences]);

  // Global Cmd+K / Ctrl+K shortcut for instant Command Palette
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (viewRef.current === 'admin') return;
        e.preventDefault();
        setCmdOpen((prev) => {
          const next = !prev;
          if (next) playCue('palette', preferencesRef.current.soundEnabled);
          return next;
        });
      } else if (
        e.key === '?' &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target instanceof HTMLSelectElement)
      ) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Close account/workspace dropdown on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    let active = true;
    void fetchOwnerProfile().then((data) => {
      if (active) setOwnerProfile(data);
    });
    void fetchFeatureFlags()
      .then((flags) => {
        if (active) setFeatureFlags(flags);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const updateNavPill = useCallback(() => {
    const container = navRef.current;
    const activeBtn = navBtnRefs.current[view];
    if (!container || !activeBtn) {
      setNavPill((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    setNavPill({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [view]);

  useLayoutEffect(() => {
    updateNavPill();
  }, [updateNavPill, isAdmin, user, localMode, authReady, profile?.profileCompleted]);

  useEffect(() => {
    const onResize = () => updateNavPill();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [updateNavPill]);

  const activeDetails: StudentDetails = profile
    ? profile.studentProfile
    : localProfile.studentProfile;

  const joinedLeaderboard = useMemo(
    () => Boolean(user && leaderboard.some((e) => e.uid === user.uid)),
    [user, leaderboard]
  );
  joinedLeaderboardRef.current = joinedLeaderboard;

  const todayKey = getLocalDateKey();
  const dailyWarmupQuestions = useMemo(
    () => getDailyWarmupQuestions(ALL_QUESTIONS, todayKey),
    [todayKey]
  );
  const warmupDoneToday = warmupDoneDate === todayKey;

  const questionPool = useMemo(() => {
    const merged = [
      ...ALL_QUESTIONS,
      ...NUMERIC_QUESTIONS,
      ...STRUCTURED_QUESTIONS,
      ...customQuestions.filter((q) => !q.archived),
    ];
    return merged;
  }, [customQuestions]);

  const validQIds = useMemo(
    () => new Set(questionPool.map((q) => q.id)),
    [questionPool]
  );

  const stats = useMemo(
    () =>
      calculateStats(
        progress,
        ALL_QUESTIONS,
        CHAPTERS,
        profile?.stats.totalSprints ?? sprints.length
      ),
    [progress, profile?.stats.totalSprints, sprints.length]
  );

  // Persist active quiz session for automatic quick-resume after refresh
  useEffect(() => {
    if (view === 'quiz' && session) {
      saveActiveSessionLocal(session);
      setSavedSession(session);
    }
  }, [
    view,
    session?.title,
    session?.idx,
    session?.answers,
    session?.skipped,
    session?.flagged,
    session?.eliminated,
  ]);

  useEffect(() => {
    const onBeforeUnload = () => {
      if (viewRef.current === 'quiz' && sessionRef.current) {
        saveActiveSessionLocal(sessionRef.current);
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const loadLeaderboardData = useCallback(async () => {
    if (!userRef.current) return;
    setLoadingLeaderboard(true);
    try {
      const list = await fetchLeaderboard(50);
      setLeaderboard(list);
    } catch {
      // Keep existing list on transient error
    } finally {
      setLoadingLeaderboard(false);
    }
  }, []);

  const loadVaultLists = useCallback(async (uid: string) => {
    setLoadingLists(true);
    try {
      const [bkpList, sprList] = await Promise.all([
        listBackupSnapshots(uid, 30),
        listSprintHistory(uid, 30),
      ]);
      setBackups(bkpList);
      setSprints(sprList);
    } catch {
      setSyncState('error');
    } finally {
      setLoadingLists(false);
    }
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!isAdminEmail(userRef.current?.email)) return;
    setLoadingAdmin(true);
    try {
      const [list, cfg, chal, customQs] = await Promise.all([
        listAllStudentsForAdmin(200),
        fetchAdminConfig(),
        fetchWeeklyChallenge(),
        fetchCustomQuestions(),
      ]);
      setAdminStudents(list);
      setAdminConfig(cfg);
      setWeeklyChallenge(chal);
      setCustomQuestions(customQs);
    } catch {
      showToast('Could not load student cohort data.');
    } finally {
      setLoadingAdmin(false);
    }
  }, [showToast]);

  const flushCloudProgress = useCallback(
    async (explicitProgress?: StudentProgress, explicitSprintsCount?: number, explicitStreak?: StudyStreak) => {
      const currentUser = userRef.current;
      const toSave = explicitProgress ?? pendingProgressRef.current;
      if (!currentUser || !toSave) return;
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      const nextStreak = explicitStreak ?? pendingStreakRef.current ?? streakRef.current;
      pendingProgressRef.current = null;
      pendingStreakRef.current = null;
      setSyncState('syncing');
      const nextVer = versionRef.current + 1;
      const totalSpr =
        explicitSprintsCount ?? profileRef.current?.stats.totalSprints ?? sprints.length;
      const nextStats = calculateStats(toSave, ALL_QUESTIONS, CHAPTERS, totalSpr);
      try {
        await saveCloudProgress(currentUser.uid, toSave, nextVer, nextStats, nextStreak);
        versionRef.current = nextVer;
        setProfile((prev) =>
          prev ? { ...prev, stats: nextStats, streak: nextStreak } : prev
        );
        setSyncState('synced');
      } catch {
        setSyncState('error');
        showToast('Could not save to cloud. Check connection and retry from Backups.');
      }
    },
    [showToast, sprints.length]
  );

  const queueProgressSave = useCallback(
    (nextProgress: StudentProgress, nextStreak?: StudyStreak) => {
      saveLocalProgress(nextProgress);
      if (nextStreak) saveLocalStreak(nextStreak);
      if (!userRef.current) {
        setSyncState('local');
        return;
      }
      pendingProgressRef.current = nextProgress;
      if (nextStreak) pendingStreakRef.current = nextStreak;
      setSyncState('syncing');
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        void flushCloudProgress();
      }, 1200);
    },
    [flushCloudProgress]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null);
        setProfile(null);
        setBackups([]);
        setSprints([]);
        setLeaderboard([]);
        setNotes(loadLocalNotes());
        setAdminStudents([]);
        setAdminConfig(DEFAULT_ADMIN_CONFIG);
        setStudentAnnouncements([]);
        setStudentAssignedMocks([]);
        setStudentBatchAssignments([]);
        setStudentMentorNotes([]);
        setSyncState('local');
        setProgress(loadLocalProgress());
        setLocalProfile(loadLocalProfileState());
        setStreak(loadLocalStreak());
        setAuthReady(true);
        return;
      }

      setUser(nextUser);
      setLocalMode(false);
      setSyncState('syncing');
      try {
        const cfg = await fetchAdminConfig();
        setAdminConfig(cfg);
        const localProg = loadLocalProgress();
        const localPrefs = loadLocalPreferences();
        const locProf = loadLocalProfileState();
        const locStreak = loadLocalStreak();
        const boot = await bootstrapStudentAccount(
          nextUser,
          localProg,
          localPrefs,
          locProf,
          locStreak,
          cfg
        );
        setProfile(boot.profile);
        setProgress(boot.progress);
        setPreferences(boot.profile.preferences);
        setStreak(boot.profile.streak);
        versionRef.current = boot.progressVersion;
        saveLocalProgress(boot.progress);
        saveLocalStreak(boot.profile.streak);
        setSyncState('synced');
        if (boot.mergedLocal) {
          showToast('Your local practice was imported and backed up to your Google account.');
        }
        void loadVaultLists(nextUser.uid);
        void loadLeaderboardData();
        void fetchWeeklyChallenge().then(setWeeklyChallenge).catch(() => {});
        void fetchCustomQuestions()
          .then((qs) => {
            registerCustomQuestionIds(qs);
            setCustomQuestions(qs);
          })
          .catch(() => {});
        void fetchAnnouncements(true)
          .then(setStudentAnnouncements)
          .catch(() => {});
        void fetchAssignedMocks(true)
          .then(setStudentAssignedMocks)
          .catch(() => {});
        void fetchBatchAssignments(true)
          .then(setStudentBatchAssignments)
          .catch(() => {});
        void fetchStudentMentorNotes(nextUser.uid)
          .then(setStudentMentorNotes)
          .catch(() => {});
        void listStudentNotes(nextUser.uid, 200)
          .then((cloudNotes) => {
            const localN = loadLocalNotes();
            const merged = { ...localN, ...cloudNotes };
            setNotes(merged);
            saveLocalNotes(merged);
          })
          .catch(() => {});
        if (isAdminEmail(nextUser.email)) {
          void listAllStudentsForAdmin(200)
            .then(setAdminStudents)
            .catch(() => {});
        }
      } catch {
        setSyncState('error');
        showToast('Cloud account load failed. Showing local progress for now.');
      } finally {
        setAuthReady(true);
      }
    });

    return () => {
      unsubscribe();
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      if (autoNextTimerRef.current) window.clearTimeout(autoNextTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [loadLeaderboardData, loadVaultLists, showToast]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in with Google.');
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    if (pendingProgressRef.current) {
      await flushCloudProgress();
    }
    if (autoNextTimerRef.current) window.clearTimeout(autoNextTimerRef.current);
    await signOut(auth);
    setSession(null);
    setLocalMode(false);
    setView('hub');
    showToast('Signed out.');
  };

  const persistPreferences = useCallback(
    (updater: (prev: StudentPreferences) => StudentPreferences) => {
      setPreferences((prev) => {
        const next = clampPreferences(updater(prev));
        const u = userRef.current;
        const p = profileRef.current;
        if (u && p) {
          void saveCloudPreferences(u.uid, p, p.autoBackup, next).catch(() => {});
          setProfile((cur) => (cur ? { ...cur, preferences: next } : cur));
        }
        return next;
      });
    },
    []
  );

  const handleSaveProfile = async (payload: {
    displayName: string;
    photoURL: string;
    studentProfile: StudentDetails;
  }) => {
    setSavingProfile(true);
    try {
      if (user && profile) {
        await saveCloudStudentProfile(user.uid, {
          displayName: payload.displayName,
          photoURL: payload.photoURL,
          autoBackup: profile.autoBackup,
          profileCompleted: true,
          studentProfile: payload.studentProfile,
          preferences,
        });
        const updated: StudentProfile = {
          ...profile,
          displayName: payload.displayName,
          photoURL: payload.photoURL,
          profileCompleted: true,
          studentProfile: payload.studentProfile,
        };
        setProfile(updated);
        showToast(profile.profileCompleted ? 'Profile updated.' : 'Welcome! Profile saved.');
        if (!profile.profileCompleted) setView('hub');
      } else {
        const nextLocal: LocalProfileState = {
          displayName: payload.displayName,
          photoURL: payload.photoURL,
          profileCompleted: true,
          studentProfile: payload.studentProfile,
        };
        setLocalProfile(nextLocal);
        saveLocalProfileState(nextLocal);
        showToast('Local profile saved.');
      }
    } catch {
      showToast('Could not save profile right now. Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAdminConfig = async (
    cfg: Omit<AdminConfig, 'updatedBy' | 'updatedAtMs'>
  ) => {
    if (!user?.email || !isAdmin) return;
    setSavingAdminConfig(true);
    try {
      const saved = await saveAdminConfig(user.email, cfg);
      setAdminConfig(saved);
      showToast('Platform settings published.');
    } catch {
      showToast('Could not save platform settings.');
    } finally {
      setSavingAdminConfig(false);
    }
  };

  const handleSaveOwnerProfile = async (
    payload: Omit<OwnerProfile, 'updatedBy' | 'updatedAtMs'>
  ) => {
    if (!user?.email || !isAdmin) return;
    setSavingOwner(true);
    try {
      const saved = await saveOwnerProfile(user.email, payload);
      setOwnerProfile(saved);
      showToast('About Owner page updated.');
    } catch {
      showToast('Could not update About Owner page.');
      throw new Error('save_failed');
    } finally {
      setSavingOwner(false);
    }
  };

  const handleSaveWeeklyChallenge = async (
    payload: Omit<WeeklyChallenge, 'updatedBy' | 'updatedAtMs'>
  ) => {
    if (!user?.email || !isAdmin) return;
    setSavingChallenge(true);
    try {
      const saved = await saveWeeklyChallenge(user.email, payload);
      setWeeklyChallenge(saved);
      showToast(saved.active ? 'Weekly Challenge published to Hub.' : 'Weekly Challenge saved (hidden).');
    } catch {
      showToast('Could not save Weekly Challenge.');
    } finally {
      setSavingChallenge(false);
    }
  };

  const handleSaveCustomQuestion = async (input: CustomQuestionInput) => {
    if (!user?.email || !isAdmin) return;
    setSavingQuestion(true);
    try {
      const saved = await saveCustomQuestion(user.email, input);
      setCustomQuestions((prev) =>
        [saved, ...prev.filter((q) => q.id !== saved.id)].sort(
          (a, b) => a.ch.localeCompare(b.ch) || a.id.localeCompare(b.id)
        )
      );
      showToast(`Question ${saved.id} published live.`);
    } catch {
      showToast('Could not save custom question.');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteCustomQuestion = async (id: string) => {
    if (!user?.email || !isAdmin) return;
    try {
      await deleteCustomQuestion(id);
      setCustomQuestions((prev) => prev.filter((q) => q.id !== id));
      showToast(`Question ${id} removed.`);
    } catch {
      showToast('Could not delete custom question.');
    }
  };

  // Quiz session timer (1s interval)
  useEffect(() => {
    if (view !== 'quiz' || !session) return;
    const id = window.setInterval(() => {
      setSession((prev) => {
        if (!prev) return prev;
        const curQ = prev.questions[prev.idx];
        const answered = curQ ? Boolean(prev.answers[curQ.id]) : false;
        const nextRemaining = Math.max(0, prev.remainingSec - 1);
        const nextPace = answered ? prev.paceLeft : Math.max(0, prev.paceLeft - 1);

        if (curQ && !answered && nextPace === 5 && warnPlayedRef.current !== curQ.id) {
          warnPlayedRef.current = curQ.id;
          playCue('warn', preferencesRef.current.soundEnabled);
        }

        return {
          ...prev,
          remainingSec: nextRemaining,
          paceLeft: nextPace,
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [view, session?.questions, session?.idx]);

  const startSession = useCallback(
    (
      title: string,
      modeId: string,
      rawQuestions: Question[],
      forceBlind?: boolean,
      forceAdaptive?: boolean
    ) => {
      const cleaned = rawQuestions.filter(Boolean);
      if (cleaned.length === 0) {
        showToast('No questions available for that selection.');
        return;
      }
      if (autoNextTimerRef.current) window.clearTimeout(autoNextTimerRef.current);
      warnPlayedRef.current = null;
      setPendingConfidence(null);
      const blind = forceBlind ?? preferences.examMode === 'blind';
      const adaptive = forceAdaptive ?? adaptiveSprints;
      const startLevel: AdaptiveLevel = 'medium';
      const questions = adaptive
        ? placeAdaptiveQuestionAt(cleaned, 0, startLevel)
        : cleaned;
      if (adaptive) {
        adaptiveLevelRef.current = startLevel;
        adaptiveStreakRef.current = 0;
      }
      setSession({
        title,
        modeId,
        blind,
        ...(adaptive
          ? { adaptive: true, adaptiveLevel: startLevel, adaptiveStreak: 0 }
          : {}),
        questions,
        idx: 0,
        answers: {},
        skipped: new Set<string>(),
        flagged: new Set<string>(),
        eliminated: {},
        remainingSec: Math.max(60, questions.length * 30),
        qStartMs: Date.now(),
        paceLeft: 25,
      });
      setLastResultSaved(false);
      setLastAutoBackup(false);
      setBoxModalCh(null);
      setView('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [adaptiveSprints, preferences.examMode, showToast]
  );

  const startChapter = (chapterId: ChapterId) => {
    const ch = CH_MAP[chapterId];
    const base = ALL_QUESTIONS.filter((q) => q.ch === chapterId);
    const list = filterQuestionsByStyle(base, qFilter);
    const source = list.length ? list : base;
    const ordered = adaptiveSprints ? shuffleArray(source) : source;
    startSession(
      adaptiveSprints ? `${ch.name} · Adaptive` : `${ch.name} Sprint`,
      chapterId,
      ordered
    );
  };

  const startChapterAdaptive = (chapterId: ChapterId) => {
    const ch = CH_MAP[chapterId];
    const base = ALL_QUESTIONS.filter((q) => q.ch === chapterId);
    const list = filterQuestionsByStyle(base, qFilter);
    const source = shuffleArray(list.length ? list : base);
    startSession(`${ch.name} · Adaptive`, chapterId, source, undefined, true);
    showToast(`Adaptive active for ${ch.short} — all ${source.length} Qs adapt live.`);
  };

  const startBox = (chapterId: ChapterId, boxName: string) => {
    const ch = CH_MAP[chapterId];
    const list = ALL_QUESTIONS.filter((q) => q.ch === chapterId && q.box === boxName);
    startSession(`${ch.short} · ${boxName}`, `${chapterId}_box`, adaptiveSprints ? shuffleArray(list) : list);
  };

  const startSessionWithTime = useCallback(
    (
      title: string,
      modeId: string,
      rawQuestions: Question[],
      forceBlind?: boolean,
      timeLimitSec?: number,
      forceAdaptive?: boolean
    ) => {
      const cleaned = rawQuestions.filter(Boolean);
      if (cleaned.length === 0) {
        showToast('No questions available for that selection.');
        return;
      }
      if (autoNextTimerRef.current) window.clearTimeout(autoNextTimerRef.current);
      warnPlayedRef.current = null;
      const blind = forceBlind ?? preferences.examMode === 'blind';
      const adaptive = forceAdaptive ?? adaptiveSprints;
      const startLevel: AdaptiveLevel = 'medium';
      const questions = adaptive
        ? placeAdaptiveQuestionAt(cleaned, 0, startLevel)
        : cleaned;
      if (adaptive) {
        adaptiveLevelRef.current = startLevel;
        adaptiveStreakRef.current = 0;
      }
      setSession({
        title,
        modeId,
        blind,
        ...(adaptive
          ? { adaptive: true, adaptiveLevel: startLevel, adaptiveStreak: 0 }
          : {}),
        questions,
        idx: 0,
        answers: {},
        skipped: new Set<string>(),
        flagged: new Set<string>(),
        eliminated: {},
        remainingSec: timeLimitSec && timeLimitSec >= 60 ? timeLimitSec : Math.max(60, questions.length * 30),
        qStartMs: Date.now(),
        paceLeft: 25,
      });
      setLastResultSaved(false);
      setLastAutoBackup(false);
      setBoxModalCh(null);
      setView('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [adaptiveSprints, preferences.examMode, showToast]
  );

  const startDue = () => {
    const dueIds = new Set(getDueIds(progress, validQIds));
    const list = questionPool.filter((q) => dueIds.has(q.id));
    if (!list.length) {
      showToast('No spaced-repetition items due right now. Practice any chapter to schedule.');
      return;
    }
    startSession('Due Today Review', 'due', shuffleArray(list));
  };

  const startWeak = () => {
    const list = questionPool.filter((q) => Boolean(progress.weak[q.id]));
    if (!list.length) {
      showToast('Weak Bank is clear. Wrong answers automatically queue here.');
      return;
    }
    startSession('Weak Bank Drill', 'weak', shuffleArray(list));
  };

  const startAdaptiveSprint = () => {
    const pool = shuffleArray(questionPool.filter((q) => q.qType !== 'numeric')).slice(0, 20);
    if (!pool.length) return;
    startSession('Adaptive Difficulty Drill (20Q)', 'adaptive', pool, false, true);
    showToast('Adaptive mode active — difficulty adjusts after each answer.');
  };

  const startStructuredDrill = () => {
    startSession('Assertion–Reason & Match Mode', 'structured', shuffleArray(STRUCTURED_QUESTIONS), false);
  };

  const startBoss = () => {
    const list = questionPool.filter((q) => q.style === 'nta' && q.qType !== 'numeric');
    startSession('Boss Drill: NTA Traps', 'boss_nta', shuffleArray(list), true);
  };

  const startTestsDrill = () => {
    const list = getDistinguishingTestQuestions(questionPool);
    if (!list.length) {
      showToast('No distinguishing test questions found.');
      return;
    }
    startSession('All Distinguishing Tests Sprint', 'organic_tests', shuffleArray(list), true);
  };

  const startNamedDrill = () => {
    const list = getNamedReactionQuestions(questionPool);
    if (!list.length) {
      showToast('No named reaction questions found.');
      return;
    }
    startSession('Named Reactions Sprint', 'organic_named', shuffleArray(list), true);
  };

  const startMix60 = () => {
    const base = filterQuestionsByStyle(ALL_QUESTIONS, qFilter);
    const list = shuffleArray(base.length >= 60 ? base : ALL_QUESTIONS).slice(0, 60);
    startSession('60-Q Mixed Revision', 'mix60', list);
  };

  const startDailyWarmup = () => {
    startSession('Daily 5-Q Warmup', 'daily_warmup', dailyWarmupQuestions, false);
  };

  const startWeeklyChallenge = () => {
    const picked = selectMockQuestions(
      questionPool,
      weeklyChallenge.chapterIds,
      weeklyChallenge.styleFilter,
      weeklyChallenge.questionCount,
      shuffleArray
    );
    startSessionWithTime(
      weeklyChallenge.title || 'Weekly Challenge',
      'weekly_challenge',
      picked,
      true,
      Math.max(60, weeklyChallenge.timeLimitMin * 60)
    );
  };

  const handleStartCustomMock = (
    title: string,
    questions: Question[],
    timeLimitSec: number,
    blind: boolean
  ) => {
    startSessionWithTime(title, 'custom_mock', questions, blind, timeLimitSec);
  };

  const handleResumeSession = () => {
    const toResume = savedSession ?? loadActiveSessionLocal();
    if (!toResume) {
      showToast('No saved sprint found.');
      return;
    }
    warnPlayedRef.current = null;
    if (toResume.adaptive) {
      adaptiveLevelRef.current = toResume.adaptiveLevel ?? 'medium';
      adaptiveStreakRef.current = toResume.adaptiveStreak ?? 0;
    }
    setSession({ ...toResume, qStartMs: Date.now(), paceLeft: 25 });
    setLastResultSaved(false);
    setLastAutoBackup(false);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDiscardSession = () => {
    clearActiveSessionLocal();
    setSavedSession(null);
    showToast('Saved sprint discarded.');
  };

  const handleSaveNote = async (questionId: string, text: string) => {
    const cleanText = text.trim().slice(0, 600);
    const localEntry: StudentNote = {
      questionId,
      note: cleanText,
      updatedAtMs: Date.now(),
    };
    setNotes((prev) => {
      const next = { ...prev, [questionId]: localEntry };
      saveLocalNotes(next);
      return next;
    });
    if (userRef.current) {
      try {
        const saved = await saveStudentNote(userRef.current.uid, questionId, cleanText);
        setNotes((prev) => {
          const next = { ...prev, [questionId]: saved };
          saveLocalNotes(next);
          return next;
        });
      } catch {
        showToast('Note saved locally; cloud sync will retry later.');
        return;
      }
    }
    showToast(cleanText ? 'Doubt note saved.' : 'Question bookmarked.');
  };

  const handleDeleteNote = async (questionId: string) => {
    setNotes((prev) => {
      const next = { ...prev };
      delete next[questionId];
      saveLocalNotes(next);
      return next;
    });
    if (userRef.current) {
      try {
        await deleteStudentNote(userRef.current.uid, questionId);
      } catch {
        showToast('Bookmark removed locally.');
        return;
      }
    }
    showToast('Bookmark removed.');
  };

  const computeWeekSolvedCount = useCallback(
    (sprintsList: SprintRecord[], extraSolved: number = 0): number => {
      const nowKey = getCurrentWeekKey();
      const fromSprints = sprintsList.reduce((sum, s) => {
        if (!s.completedAtMs) return sum;
        const wk = getCurrentWeekKey(new Date(s.completedAtMs));
        return wk === nowKey ? sum + Math.max(0, s.right + s.wrong) : sum;
      }, 0);
      return Math.min(5000, fromSprints + extraSolved);
    },
    []
  );

  const handleToggleLeaderboard = async (join: boolean) => {
    const currentUser = userRef.current;
    const currentProfile = profileRef.current;
    if (!currentUser || !currentProfile) {
      showToast('Sign in with Google to join the weekly leaderboard.');
      return;
    }
    setBusyLeaderboard(true);
    try {
      if (join) {
        const nickname = (
          currentProfile.studentProfile.nickname.trim() ||
          currentProfile.displayName.trim() ||
          'Student'
        ).slice(0, 40);
        const weekKey = getCurrentWeekKey();
        const weekSolved = Math.max(
          computeWeekSolvedCount(sprints),
          streakRef.current.todayCount
        );
        const entry = await upsertLeaderboardEntry(currentUser.uid, {
          nickname,
          avatar: currentProfile.photoURL || currentUser.photoURL || '',
          targetExam: currentProfile.studentProfile.targetExam,
          safeMarks: stats.safeMarks,
          masteredCount: stats.masteredCount,
          streak: Math.max(0, streakRef.current.current),
          weekKey,
          weekSolved,
        });
        setLeaderboard((prev) =>
          [entry, ...prev.filter((e) => e.uid !== entry.uid)].sort(
            (a, b) =>
              b.weekSolved - a.weekSolved ||
              b.safeMarks - a.safeMarks ||
              b.masteredCount - a.masteredCount
          )
        );
        showToast('Joined the opt-in Weekly Leaderboard.');
      } else {
        await removeLeaderboardEntry(currentUser.uid);
        setLeaderboard((prev) => prev.filter((e) => e.uid !== currentUser.uid));
        showToast('Left the Weekly Leaderboard.');
      }
    } catch {
      showToast('Could not update leaderboard right now.');
    } finally {
      setBusyLeaderboard(false);
    }
  };

  const finishSession = useCallback(
    async (snapSession?: ActiveSession) => {
      if (autoNextTimerRef.current) {
        window.clearTimeout(autoNextTimerRef.current);
        autoNextTimerRef.current = null;
      }
      const s = snapSession ?? session;
      if (!s) return;

      const total = s.questions.length;
      let right = 0;
      let wrong = 0;
      let skipped = 0;
      let slowCount = 0;
      let timeSum = 0;
      let answeredCount = 0;

      for (const q of s.questions) {
        const a = s.answers[q.id];
        if (!a) skipped += 1;
        else {
          answeredCount += 1;
          timeSum += a.timeSec;
          if (a.slow) slowCount += 1;
          if (a.correct) right += 1;
          else wrong += 1;
        }
      }

      const jeeScore = calculateJeeScore(s.answers);
      const accuracy = answeredCount ? Math.round((right / answeredCount) * 100) : 0;
      const avgPaceSec = answeredCount ? Math.round(timeSum / answeredCount) : 0;

      let nextProgress = progress;
      if (VALID_CH_IDS.has(s.modeId as ChapterId)) {
        nextProgress = {
          ...progress,
          history: {
            ...progress.history,
            [s.modeId]: {
              acc: accuracy,
              right,
              total,
              jee: jeeScore,
              ts: Date.now(),
            },
          },
        };
        setProgress(nextProgress);
        saveLocalProgress(nextProgress);
      }

      clearActiveSessionLocal();
      setSavedSession(null);

      if (s.modeId === 'daily_warmup') {
        const key = getLocalDateKey();
        setWarmupDoneDate(key);
        saveWarmupDoneDate(key);
      }

      setSession(s);
      setView('results');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      const currentUser = userRef.current;
      if (currentUser) {
        const nextTotalSprints = (profileRef.current?.stats.totalSprints ?? sprints.length) + 1;
        await flushCloudProgress(nextProgress, nextTotalSprints, streakRef.current);
        try {
          const rec = await recordSprintHistory(currentUser.uid, {
            title: s.title,
            modeId: s.modeId,
            blind: s.blind,
            total,
            right,
            wrong,
            skipped,
            slowCount,
            jeeScore,
            maxScore: total * 4,
            accuracy,
            avgPaceSec,
          });
          setSprints((prev) => [rec, ...prev].slice(0, 30));
          setLastResultSaved(true);

          if (profileRef.current?.autoBackup) {
            const nextStats = calculateStats(
              nextProgress,
              ALL_QUESTIONS,
              CHAPTERS,
              nextTotalSprints
            );
            const bkp = await createBackupSnapshot(
              currentUser.uid,
              `After ${s.title} (${accuracy}%)`,
              'auto_sprint',
              nextProgress,
              nextStats
            );
            setBackups((prev) => [bkp, ...prev].slice(0, 30));
            setLastAutoBackup(true);
          }

          if (joinedLeaderboardRef.current && profileRef.current) {
            const p = profileRef.current;
            const wk = getCurrentWeekKey();
            const solvedThisWeek = Math.max(
              computeWeekSolvedCount([rec, ...sprints]),
              streakRef.current.todayCount
            );
            const updatedStats = calculateStats(
              nextProgress,
              ALL_QUESTIONS,
              CHAPTERS,
              nextTotalSprints
            );
            void upsertLeaderboardEntry(currentUser.uid, {
              nickname: (p.studentProfile.nickname.trim() || p.displayName.trim() || 'Student').slice(0, 40),
              avatar: p.photoURL || currentUser.photoURL || '',
              targetExam: p.studentProfile.targetExam,
              safeMarks: updatedStats.safeMarks,
              masteredCount: updatedStats.masteredCount,
              streak: Math.max(0, streakRef.current.current),
              weekKey: wk,
              weekSolved: solvedThisWeek,
            })
              .then((entry) => {
                setLeaderboard((prev) =>
                  [entry, ...prev.filter((e) => e.uid !== entry.uid)].sort(
                    (a, b) =>
                      b.weekSolved - a.weekSolved ||
                      b.safeMarks - a.safeMarks ||
                      b.masteredCount - a.masteredCount
                  )
                );
              })
              .catch(() => {});
          }
        } catch {
          showToast('Sprint finished, though backup logging failed.');
        }
      }
    },
    [computeWeekSolvedCount, flushCloudProgress, progress, session, showToast, sprints]
  );

  const advanceQuestion = useCallback(
    (kind: 'next' | 'skip' | 'flag') => {
      if (autoNextTimerRef.current) {
        window.clearTimeout(autoNextTimerRef.current);
        autoNextTimerRef.current = null;
      }
      if (!session) return;
      const q = session.questions[session.idx];
      if (!q) return;

      const nextSkipped = new Set(session.skipped);
      const nextFlagged = new Set(session.flagged);
      if (kind === 'skip' && !session.answers[q.id]) nextSkipped.add(q.id);
      if (kind === 'flag') nextFlagged.add(q.id);

      const updated: ActiveSession = {
        ...session,
        skipped: nextSkipped,
        flagged: nextFlagged,
      };

      if (session.idx >= session.questions.length - 1) {
        void finishSession(updated);
      } else {
        warnPlayedRef.current = null;
        setPendingConfidence(null);
        setSession({
          ...updated,
          idx: session.idx + 1,
          qStartMs: Date.now(),
          paceLeft: 25,
        });
      }
    },
    [finishSession, session]
  );

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (!session) return;
      const q = session.questions[session.idx];
      if (!q) return;
      const alreadyAnswered = Boolean(session.answers[q.id]);
      if (alreadyAnswered && !session.blind) return;

      const timeSec = Math.max(1, Math.round((Date.now() - session.qStartMs) / 1000));
      const correct = optIdx === q.ans;
      const slow = timeSec > 25;

      const outcome = applyQuestionOutcome(
        progress,
        q.id,
        correct,
        Date.now(),
        correct ? '' : 'Concept Gap'
      );

      let nextStreak = streakRef.current;
      if (!alreadyAnswered) {
        const goal = profileRef.current?.studentProfile.dailyGoal ?? localProfile.studentProfile.dailyGoal;
        const prevCurr = nextStreak.current;
        nextStreak = recordDailyActivity(nextStreak, goal);
        setStreak(nextStreak);
        if (nextStreak.current > prevCurr && nextStreak.todayCount === goal) {
          showToast(`Daily target hit! ${nextStreak.current}-day streak active.`);
        }
      }

      if (outcome.clearedWeak) {
        playCue('clear', preferences.soundEnabled);
        setWeakClearBurstId((n) => n + 1);
        showToast('2/2 Streak — cleared from Weak Bank!');
      } else {
        playCue(correct ? 'correct' : 'wrong', preferences.soundEnabled);
      }

      setProgress(outcome.next);
      queueProgressSave(outcome.next, nextStreak);

      const nextSkipped = new Set(session.skipped);
      nextSkipped.delete(q.id);

      const updatedSession: ActiveSession = {
        ...session,
        skipped: nextSkipped,
        answers: {
          ...session.answers,
          [q.id]: {
            chosen: optIdx,
            correct,
            timeSec,
            slow,
            tag: correct ? null : 'Concept Gap',
            streakMsg: outcome.streakMsg,
            confidence: pendingConfidence ?? undefined,
          },
        },
      };
      setPendingConfidence(null);
      if ((session.adaptive || session.modeId === 'adaptive') && !alreadyAnswered) {
        const curLevel: AdaptiveLevel = session.adaptiveLevel ?? adaptiveLevelRef.current;
        const curStreak = session.adaptiveStreak ?? adaptiveStreakRef.current;
        const nextStreakCount = correct ? curStreak + 1 : 0;
        const nextLevel = computeNextAdaptiveLevel(curLevel, correct, nextStreakCount);
        adaptiveLevelRef.current = nextLevel;
        adaptiveStreakRef.current = nextStreakCount;
        updatedSession.adaptive = true;
        updatedSession.adaptiveLevel = nextLevel;
        updatedSession.adaptiveStreak = nextStreakCount;
        if (nextLevel !== curLevel) {
          showToast(`Adaptive level shifted → ${nextLevel.toUpperCase()}`);
        }
        const nextIdx = updatedSession.idx + 1;
        if (nextIdx < updatedSession.questions.length - 1) {
          // Permutation-safe in-place swap strictly inside this sprint's remaining pool
          updatedSession.questions = placeAdaptiveQuestionAt(
            updatedSession.questions,
            nextIdx,
            nextLevel
          );
        }
      }
      setSession(updatedSession);

      if (session.blind || (preferences.autoNext && correct)) {
        if (autoNextTimerRef.current) window.clearTimeout(autoNextTimerRef.current);
        autoNextTimerRef.current = window.setTimeout(() => {
          if (updatedSession.idx >= updatedSession.questions.length - 1) {
            void finishSession(updatedSession);
          } else {
            warnPlayedRef.current = null;
            setPendingConfidence(null);
            setSession((cur) =>
              cur && cur.idx === updatedSession.idx
                ? { ...cur, idx: cur.idx + 1, qStartMs: Date.now(), paceLeft: 25 }
                : cur
            );
          }
        }, session.blind ? 260 : 950);
      }
    },
    [
      finishSession,
      localProfile.studentProfile.dailyGoal,
      pendingConfidence,
      preferences.autoNext,
      preferences.soundEnabled,
      progress,
      queueProgressSave,
      session,
      showToast,
    ]
  );

  const handleSubmitNumeric = useCallback(
    (rawValue: string) => {
      if (!session) return;
      const q = session.questions[session.idx];
      if (!q || q.qType !== 'numeric') return;
      const alreadyAnswered = Boolean(session.answers[q.id]);
      if (alreadyAnswered && !session.blind) return;

      const timeSec = Math.max(1, Math.round((Date.now() - session.qStartMs) / 1000));
      const correct = isNumericAnswerCorrect(rawValue, q.numericAns, q.numericTolerance ?? 0);
      const slow = timeSec > 25;

      const outcome = applyQuestionOutcome(
        progress,
        q.id,
        correct,
        Date.now(),
        correct ? '' : 'Calculation'
      );

      let nextStreak = streakRef.current;
      if (!alreadyAnswered) {
        const goal = profileRef.current?.studentProfile.dailyGoal ?? localProfile.studentProfile.dailyGoal;
        const prevCurr = nextStreak.current;
        nextStreak = recordDailyActivity(nextStreak, goal);
        setStreak(nextStreak);
        if (nextStreak.current > prevCurr && nextStreak.todayCount === goal) {
          showToast(`Daily target hit! ${nextStreak.current}-day streak active.`);
        }
      }

      if (outcome.clearedWeak) {
        playCue('clear', preferences.soundEnabled);
        setWeakClearBurstId((n) => n + 1);
        showToast('2/2 Streak — cleared from Weak Bank!');
      } else {
        playCue(correct ? 'correct' : 'wrong', preferences.soundEnabled);
      }

      setProgress(outcome.next);
      queueProgressSave(outcome.next, nextStreak);

      const nextSkipped = new Set(session.skipped);
      nextSkipped.delete(q.id);

      const updatedNumericSession: ActiveSession = {
        ...session,
        skipped: nextSkipped,
        answers: {
          ...session.answers,
          [q.id]: {
            chosen: -1,
            numericInput: rawValue.trim(),
            correct,
            timeSec,
            slow,
            tag: correct ? null : 'Calculation',
            streakMsg: outcome.streakMsg,
            confidence: pendingConfidence ?? undefined,
          },
        },
      };
      if ((session.adaptive || session.modeId === 'adaptive') && !alreadyAnswered) {
        const curLevel: AdaptiveLevel = session.adaptiveLevel ?? adaptiveLevelRef.current;
        const curStreak = session.adaptiveStreak ?? adaptiveStreakRef.current;
        const nextStreakCount = correct ? curStreak + 1 : 0;
        const nextLevel = computeNextAdaptiveLevel(curLevel, correct, nextStreakCount);
        adaptiveLevelRef.current = nextLevel;
        adaptiveStreakRef.current = nextStreakCount;
        updatedNumericSession.adaptive = true;
        updatedNumericSession.adaptiveLevel = nextLevel;
        updatedNumericSession.adaptiveStreak = nextStreakCount;
        if (nextLevel !== curLevel) {
          showToast(`Adaptive level shifted → ${nextLevel.toUpperCase()}`);
        }
        const nextIdx = updatedNumericSession.idx + 1;
        if (nextIdx < updatedNumericSession.questions.length - 1) {
          updatedNumericSession.questions = placeAdaptiveQuestionAt(
            updatedNumericSession.questions,
            nextIdx,
            nextLevel
          );
        }
      }
      setSession(updatedNumericSession);
      setPendingConfidence(null);
    },
    [localProfile.studentProfile.dailyGoal, pendingConfidence, preferences.soundEnabled, progress, queueProgressSave, session, showToast]
  );

  const handleSetConfidence = useCallback(
    (level: ConfidenceLevel) => {
      if (!session) return;
      const q = session.questions[session.idx];
      if (!q) return;
      const ans = session.answers[q.id];
      if (!ans) return;
      setSession({
        ...session,
        answers: {
          ...session.answers,
          [q.id]: { ...ans, confidence: level },
        },
      });
    },
    [session]
  );

  const handleJumpToQuestion = useCallback(
    (targetIdx: number) => {
      if (autoNextTimerRef.current) {
        window.clearTimeout(autoNextTimerRef.current);
        autoNextTimerRef.current = null;
      }
      setPendingConfidence(null);
      setSession((prev) => {
        if (!prev || !prev.blind) return prev;
        if (targetIdx < 0 || targetIdx >= prev.questions.length) return prev;
        warnPlayedRef.current = null;
        return { ...prev, idx: targetIdx, qStartMs: Date.now(), paceLeft: 25 };
      });
    },
    []
  );

  const handleToggleEliminate = (optIdx: number) => {
    if (!session) return;
    const q = session.questions[session.idx];
    if (!q) return;
    const curSet = new Set(session.eliminated[q.id] ?? []);
    if (curSet.has(optIdx)) curSet.delete(optIdx);
    else curSet.add(optIdx);
    setSession({
      ...session,
      eliminated: { ...session.eliminated, [q.id]: curSet },
    });
  };

  const handleSetMistakeTag = (tag: string) => {
    if (!session) return;
    const q = session.questions[session.idx];
    if (!q) return;
    const ans = session.answers[q.id];
    if (!ans || ans.correct) return;

    setSession({
      ...session,
      answers: {
        ...session.answers,
        [q.id]: { ...ans, tag },
      },
    });

    if (progress.weak[q.id]) {
      const nextProgress: StudentProgress = {
        ...progress,
        weak: {
          ...progress.weak,
          [q.id]: { ...progress.weak[q.id], tag },
        },
      };
      setProgress(nextProgress);
      queueProgressSave(nextProgress);
    }
  };

  // Backup actions
  const handleCreateBackup = async (label: string) => {
    if (!user) return;
    setBusyAction('backup');
    try {
      await flushCloudProgress(progress);
      const bkp = await createBackupSnapshot(user.uid, label, 'manual', progress, stats);
      setBackups((prev) => [bkp, ...prev].slice(0, 30));
      showToast('Cloud backup snapshot saved.');
    } catch {
      showToast('Could not create backup snapshot.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRestoreBackup = async (snap: BackupSnapshot) => {
    if (!user) return;
    setBusyAction('restore');
    try {
      const safety = await createBackupSnapshot(
        user.uid,
        `Before restoring "${snap.label}"`,
        'pre_restore',
        progress,
        stats
      );
      const restored = normalizeProgress(snap.snapshot, validQIds, VALID_CH_IDS);
      setProgress(restored);
      saveLocalProgress(restored);
      await flushCloudProgress(restored);
      setBackups((prev) => [safety, ...prev].slice(0, 30));
      showToast('Snapshot restored (safety copy saved).');
    } catch {
      showToast('Could not restore snapshot.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteBackup = async (backupId: string) => {
    if (!user) return;
    try {
      await deleteBackupSnapshot(user.uid, backupId);
      setBackups((prev) => prev.filter((b) => b.id !== backupId));
      showToast('Snapshot removed.');
    } catch {
      showToast('Could not delete snapshot.');
    }
  };

  const handleDeleteSprint = async (sprintId: string) => {
    if (!user) return;
    try {
      await deleteSprintRecord(user.uid, sprintId);
      setSprints((prev) => prev.filter((s) => s.id !== sprintId));
      showToast('Sprint entry removed.');
    } catch {
      showToast('Could not delete sprint entry.');
    }
  };

  const handleImportProgressJson = async (raw: unknown) => {
    setBusyAction('import');
    try {
      const imported = normalizeProgress(raw, validQIds, VALID_CH_IDS);
      setProgress(imported);
      saveLocalProgress(imported);
      if (user) {
        const nextStats = calculateStats(
          imported,
          ALL_QUESTIONS,
          CHAPTERS,
          profile?.stats.totalSprints ?? sprints.length
        );
        await flushCloudProgress(imported);
        const bkp = await createBackupSnapshot(
          user.uid,
          `Imported JSON (${nextStats.masteredCount} mastered)`,
          'import',
          imported,
          nextStats
        );
        setBackups((prev) => [bkp, ...prev].slice(0, 30));
      }
      showToast('Progress JSON imported successfully.');
    } catch {
      showToast('Import failed. Please check the JSON file.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearWeakBank = async () => {
    const nextProgress: StudentProgress = { ...progress, weak: {} };
    setProgress(nextProgress);
    saveLocalProgress(nextProgress);
    if (user) await flushCloudProgress(nextProgress);
    showToast('Weak Bank cleared.');
  };

  const handleResetAllProgress = async () => {
    const empty = createEmptyProgress();
    if (user) {
      try {
        const safety = await createBackupSnapshot(
          user.uid,
          'Safety backup before reset',
          'pre_reset',
          progress,
          stats
        );
        setBackups((prev) => [safety, ...prev].slice(0, 30));
      } catch {
        // Proceed with reset only after user confirmed
      }
    }
    setProgress(empty);
    saveLocalProgress(empty);
    if (user) await flushCloudProgress(empty);
    showToast('All progress reset.');
  };

  const handleToggleAutoBackup = () => {
    if (!user || !profile) return;
    const nextVal = !profile.autoBackup;
    setBusyAction('prefs');
    setProfile({ ...profile, autoBackup: nextVal });
    void saveCloudPreferences(user.uid, profile, nextVal, preferences)
      .then(() => showToast(`Auto-backup ${nextVal ? 'enabled' : 'disabled'}.`))
      .catch(() => showToast('Could not update auto-backup setting.'))
      .finally(() => setBusyAction(null));
  };

  if (!authReady) {
    return (
      <GritSplashLoader
        mode={showSplash ? 'full' : 'instant'}
        onDone={() => {
          try {
            markSplashSeen(window.sessionStorage);
          } catch {
            // ignore
          }
          setShowSplash(false);
        }}
      />
    );
  }

  // Keep cinematic first-visit splash visible for its ~1.05s cycle even if auth resolves fast
  if (showSplash && !user && !localMode) {
    return (
      <GritSplashLoader
        mode="full"
        onDone={() => {
          try {
            markSplashSeen(window.sessionStorage);
          } catch {
            // ignore
          }
          setShowSplash(false);
        }}
      />
    );
  }

  // Unauthenticated Landing Screen (or public About Owner view)
  if (!user && !localMode) {
    if (showPublicAbout) {
      return (
        <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col">
          <header className="w-full border-b border-[var(--line)] bg-[var(--paper)]">
            <div className="max-w-6xl mx-auto px-4 sm:px-5 h-14 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowPublicAbout(false)}
                className="font-serif-editorial text-xl font-semibold tracking-tight cursor-pointer"
              >
                GRIT
              </button>
              <button
                type="button"
                onClick={() => persistPreferences((p) => ({ ...p, darkMode: !p.darkMode }))}
                aria-label={preferences.darkMode ? 'Switch to Paper theme' : 'Switch to Dark theme'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer"
              >
                {preferences.darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{preferences.darkMode ? 'Paper' : 'Dark'}</span>
              </button>
            </div>
          </header>
          <div className="flex-1">
            <AboutOwnerView
              owner={ownerProfile}
              isAdmin={false}
              onBack={() => setShowPublicAbout(false)}
            />
          </div>
        </div>
      );
    }

    return (
      <AuthScreen
        owner={ownerProfile}
        localDemoEnabled={featureFlags.localDemoEnabled}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onContinueLocal={() => {
          if (!featureFlags.localDemoEnabled) {
            showToast('Local Demo is disabled by your teacher. Sign in with Google to practice.');
            return;
          }
          setShowPublicAbout(false);
          setLocalMode(true);
          setView('hub');
          window.scrollTo({ top: 0 });
        }}
        onOpenAbout={() => {
          setShowPublicAbout(true);
          window.scrollTo({ top: 0 });
        }}
        onReplayIntro={() => {
          try {
            clearSplashSeen(window.sessionStorage);
          } catch {
            // ignore
          }
          setShowSplash(true);
        }}
        signingIn={signingIn}
        authError={authError}
        darkMode={preferences.darkMode}
        onToggleDark={() => persistPreferences((p) => ({ ...p, darkMode: !p.darkMode }))}
        soundEnabled={preferences.soundEnabled}
        onToggleSound={() => {
          const next = !preferences.soundEnabled;
          persistPreferences((p) => ({ ...p, soundEnabled: next }));
          if (next) playCue('tick', true);
        }}
      />
    );
  }

  // Mandatory Profile Onboarding right after first Google sign-in
  if (user && profile && !profile.profileCompleted) {
    return (
      <>
        <ProfileView
          displayName={profile.displayName}
          email={profile.email}
          photoURL={profile.photoURL}
          googlePhotoURL={user.photoURL || ''}
          studentProfile={profile.studentProfile}
          streak={profile.streak}
          isOnboarding
          saving={savingProfile}
          onSave={handleSaveProfile}
          onSignOut={() => void handleSignOut()}
        />
        {toast && (
          <div
            role="status"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-medium shadow-lg"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  const studentName = user
    ? profile?.displayName || user.displayName || 'Student'
    : localProfile.displayName || 'Local Student';
  const studentEmail = user ? profile?.email || user.email || '' : '';
  const studentPhoto = user
    ? profile?.photoURL || user.photoURL || ''
    : localProfile.photoURL;

  // Dedicated 2-column CBT Workspace
  if (view === 'quiz' && session) {
    return (
      <>
        <QuizView
          session={session}
          preferences={preferences}
          studentName={studentName}
          studentEmail={studentEmail}
          studentPhoto={studentPhoto}
          onSelectOption={handleSelectOption}
          onSubmitNumeric={handleSubmitNumeric}
          onJumpToQuestion={handleJumpToQuestion}
          onToggleEliminate={handleToggleEliminate}
          onSetMistakeTag={handleSetMistakeTag}
          onSaveNext={() => advanceQuestion('next')}
          onFlagNext={() => advanceQuestion('flag')}
          onSkip={() => advanceQuestion('skip')}
          onFinish={() => void finishSession()}
          onExitHub={() => {
            if (autoNextTimerRef.current) window.clearTimeout(autoNextTimerRef.current);
            void flushCloudProgress();
            setView('hub');
          }}
          onToggleHideScore={() => persistPreferences((p) => ({ ...p, hideScore: !p.hideScore }))}
          onAdjustFont={(d) =>
            persistPreferences((p) => ({
              ...p,
              qFontSize: Math.min(30, Math.max(15, p.qFontSize + d)),
            }))
          }
          onToggleSound={() =>
            persistPreferences((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
          }
          onToggleDark={() => persistPreferences((p) => ({ ...p, darkMode: !p.darkMode }))}
          weakClearBurstId={weakClearBurstId}
          isBookmarked={Boolean(session.questions[session.idx] && notes[session.questions[session.idx].id])}
          noteText={
            session.questions[session.idx]
              ? notes[session.questions[session.idx].id]?.note || ''
              : ''
          }
          onSaveNote={(qid, text) => void handleSaveNote(qid, text)}
          onDeleteNote={(qid) => void handleDeleteNote(qid)}
          onSetConfidence={handleSetConfidence}
          pendingConfidence={pendingConfidence}
          onSelectPendingConfidence={setPendingConfidence}
          onReportErrata={
            user
              ? async (questionId, chapterId, reason, message) => {
                  try {
                    await submitErrataReport({
                      uid: user.uid,
                      email: studentEmail || user.email || '',
                      questionId,
                      chapterId,
                      reason,
                      message,
                    });
                    showToast('Issue reported to teacher errata queue.');
                  } catch {
                    showToast('Could not submit report right now.');
                  }
                }
              : undefined
          }
        />
        {toast && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-medium shadow-lg">
            {toast}
          </div>
        )}
      </>
    );
  }

  const navItems: [AppView, string][] = [
    ['hub', 'Dashboard'],
    ...(featureFlags.labsEnabled ? ([['labs', 'Labs']] as [AppView, string][]) : []),
    ...(featureFlags.duelEnabled ? ([['duel', 'Duel']] as [AppView, string][]) : []),
    ['insights', 'Insights'],
  ];

  const handleNavSelect = (v: AppView) => {
    setMenuOpen(false);
    if (v === 'backups' && user) void loadVaultLists(user.uid);
    if (v === 'insights' && user) {
      void loadVaultLists(user.uid);
      void loadLeaderboardData();
    }
    if (v === 'admin' && isAdmin) void loadAdminData();
    if (v === 'about') {
      void fetchOwnerProfile().then(setOwnerProfile);
    }
    setView(v);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col">
      {/* Serene 3-Zone Header: Wordmark · 4 Core Tabs · Clean Controls & Workspace Menu */}
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--paper)]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleNavSelect('hub')}
            className="btn-tactile font-serif-editorial text-xl font-semibold tracking-tight text-[var(--ink)] shrink-0 cursor-pointer"
          >
            GRIT
          </button>

          <nav
            ref={navRef}
            aria-label="Primary"
            className={`relative items-center gap-6 h-full ${sidebarLayout ? 'hidden' : 'hidden sm:flex'}`}
          >
            {navPill.ready && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 h-[2px] rounded-full bg-[var(--sigt)] pointer-events-none transition-all duration-300 ease-out"
                style={{
                  transform: `translateX(${navPill.left}px)`,
                  width: `${navPill.width}px`,
                }}
              />
            )}
            {navItems.map(([v, label]) => (
              <button
                key={v}
                ref={(el) => {
                  navBtnRefs.current[v] = el;
                }}
                type="button"
                onClick={() => handleNavSelect(v)}
                className={`relative h-full inline-flex items-center px-1 text-[13px] whitespace-nowrap transition-colors duration-200 cursor-pointer ${
                  view === v
                    ? 'font-semibold text-[var(--ink)]'
                    : 'font-medium text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playCue('palette', preferences.soundEnabled);
                setCmdOpen(true);
              }}
              aria-label="Open command palette (Ctrl+K)"
              title="Quick jump (Ctrl+K)"
              className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 mr-1 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[11px] font-mono text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)]/35 transition cursor-pointer"
            >
              <Search className="w-3 h-3" />
              <span>Ctrl+K</span>
            </button>
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => {
                const next = !preferences.soundEnabled;
                persistPreferences((p) => ({ ...p, soundEnabled: next }));
                if (next) playCue('tick', true);
              }}
              aria-label={preferences.soundEnabled ? 'Mute UI sounds' : 'Enable UI sounds'}
              title={preferences.soundEnabled ? 'Mute tactile sounds' : 'Enable tactile sounds'}
              className="p-2 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)] transition cursor-pointer"
            >
              {preferences.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                playCue('tick', preferences.soundEnabled);
                persistPreferences((p) => ({ ...p, darkMode: !p.darkMode }));
              }}
              aria-label={preferences.darkMode ? 'Switch to Light Lab theme' : 'Switch to Dark Precision theme'}
              className="p-2 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)] transition cursor-pointer"
            >
              {preferences.darkMode ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <div className="relative ml-1" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Open workspace and account menu"
                className="inline-flex items-center gap-1.5 h-8 pl-1 pr-2 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)]/35 transition cursor-pointer"
              >
                {user ? (
                  <StudentAvatar name={studentName} photoURL={studentPhoto} size="xs" />
                ) : (
                  <span className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[var(--ink-2)]">
                    <Menu className="w-3.5 h-3.5" />
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[var(--muted)] transition-transform duration-200 ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Workspace menu"
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-xl overflow-hidden z-50 anim-view-enter"
                >
                  <div className="px-3.5 py-3 border-b border-[var(--line)] bg-[var(--sidebar)]/60">
                    <div className="text-xs font-semibold text-[var(--ink)] truncate">
                      {studentName}
                    </div>
                    <div className="text-[11px] text-[var(--muted)] truncate">
                      {user ? studentEmail : 'Local practice mode'}
                    </div>
                  </div>

                  <div className="p-1.5 space-y-0.5">
                    <div className="px-2.5 pt-1 pb-0.5 text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                      Tools &amp; Revision
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavSelect('redpen')}
                      className={`w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 cursor-pointer transition ${
                        view === 'redpen'
                          ? 'bg-[var(--selected)] text-[var(--ink)] font-semibold'
                          : 'text-[var(--ink-2)] hover:bg-[var(--sidebar)]'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[var(--err-text)]" />
                      Red-Pen Flashcards
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setMockBuilderOpen(true);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[var(--ink-2)] hover:bg-[var(--sidebar)] flex items-center gap-2.5 cursor-pointer transition"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--chem)]" />
                      Custom Mock Builder
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setReagentsOpen(true);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[var(--ink-2)] hover:bg-[var(--sidebar)] flex items-center gap-2.5 cursor-pointer transition"
                    >
                      <FlaskConical className="w-3.5 h-3.5 text-[var(--ok-border)]" />
                      Reagent Switchboard
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setNlmOpen(true);
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[var(--ink-2)] hover:bg-[var(--sidebar)] flex items-center gap-2.5 cursor-pointer transition"
                    >
                      <FileText className="w-3.5 h-3.5 text-[var(--muted)]" />
                      NotebookLM Export
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        playCue('palette', preferences.soundEnabled);
                        setCmdOpen(true);
                      }}
                      className="w-full md:hidden px-2.5 py-2 rounded-lg text-xs font-medium text-[var(--ink-2)] hover:bg-[var(--sidebar)] flex items-center gap-2.5 cursor-pointer transition"
                    >
                      <Search className="w-3.5 h-3.5 text-[var(--muted)]" />
                      Quick Jump
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        const next = uiLang === 'en' ? 'hi' : 'en';
                        setUiLang(next);
                        saveUiLang(next);
                        showToast(next === 'hi' ? 'Hinglish tips enabled.' : 'English mode enabled.');
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[var(--ink-2)] hover:bg-[var(--sidebar)] flex items-center justify-between gap-2 cursor-pointer transition"
                    >
                      <span>Language / Tips</span>
                      <span className="font-mono text-[10px] font-bold text-[var(--sigt)]">
                        {uiLang === 'hi' ? 'Hinglish' : 'English'}
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSidebarLayout((prev) => {
                          const next = !prev;
                          saveSidebarPref(next);
                          return next;
                        });
                        setMenuOpen(false);
                      }}
                      className="hidden lg:flex w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[var(--ink-2)] hover:bg-[var(--sidebar)] items-center gap-2.5 cursor-pointer transition"
                    >
                      <PanelLeft className="w-3.5 h-3.5 text-[var(--muted)]" />
                      {sidebarLayout ? 'Switch to Top Nav' : 'Use Collapsible Sidebar'}
                    </button>
                  </div>

                  <div className="border-t border-[var(--line)] p-1.5 space-y-0.5">
                    <div className="px-2.5 pt-1 pb-0.5 text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                      Account
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavSelect('backups')}
                      className={`w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 cursor-pointer transition ${
                        view === 'backups'
                          ? 'bg-[var(--selected)] text-[var(--ink)] font-semibold'
                          : 'text-[var(--ink-2)] hover:bg-[var(--sidebar)]'
                      }`}
                    >
                      <Database className="w-3.5 h-3.5 text-[var(--muted)]" />
                      Backups &amp; Vault
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavSelect('profile')}
                      className={`w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 cursor-pointer transition ${
                        view === 'profile'
                          ? 'bg-[var(--selected)] text-[var(--ink)] font-semibold'
                          : 'text-[var(--ink-2)] hover:bg-[var(--sidebar)]'
                      }`}
                    >
                      <UserIcon className="w-3.5 h-3.5 text-[var(--muted)]" />
                      Profile &amp; Goals
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleNavSelect('about')}
                      className={`w-full px-2.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2.5 cursor-pointer transition ${
                        view === 'about'
                          ? 'bg-[var(--selected)] text-[var(--ink)] font-semibold'
                          : 'text-[var(--ink-2)] hover:bg-[var(--sidebar)]'
                      }`}
                    >
                      <Info className="w-3.5 h-3.5 text-[var(--muted)]" />
                      About Creator
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleNavSelect('admin')}
                        className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition ${
                          view === 'admin'
                            ? 'bg-[var(--sigt)] text-white'
                            : 'text-[var(--sigt)] hover:bg-[var(--sidebar)]'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Admin Console
                      </button>
                    )}
                  </div>

                  <div className="border-t border-[var(--line)] p-1.5">
                    {user ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          void handleSignOut();
                        }}
                        className="w-full px-2.5 py-2 rounded-lg text-xs font-medium text-[var(--err-text)] hover:bg-[var(--err-tint)]/60 flex items-center gap-2.5 cursor-pointer transition"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign out
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          void handleGoogleSignIn();
                        }}
                        disabled={signingIn}
                        className="w-full px-2.5 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer transition"
                      >
                        {signingIn ? 'Signing in...' : 'Sign in with Google'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className={`flex-1 flex ${sidebarLayout ? 'lg:flex-row flex-col' : 'flex-col'}`}>
        {sidebarLayout && (
          <aside
            aria-label="Sidebar navigation"
            className={`hidden lg:flex flex-col border-r border-[var(--line)] bg-[var(--surface)]/70 shrink-0 transition-all duration-200 ${
              sidebarCollapsed ? 'w-16' : 'w-52'
            }`}
          >
            <div className="p-2 flex justify-end border-b border-[var(--line)]">
              <button
                type="button"
                onClick={() => setSidebarCollapsed((c) => !c)}
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--sidebar)] cursor-pointer"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 space-y-1">
              {(
                [
                  ['hub', 'Dashboard', LayoutGrid],
                  ...(featureFlags.labsEnabled ? ([['labs', 'Labs', FlaskConical]] as const) : []),
                  ...(featureFlags.duelEnabled ? ([['duel', 'Duel & Batch', Swords]] as const) : []),
                  ['insights', 'Insights', BarChart3],
                  ['redpen', 'Red-Pen', BookOpen],
                ] as const
              ).map(([target, label, Icon]) => {
                const active = view === target;
                return (
                  <button
                    key={target}
                    type="button"
                    onClick={() => handleNavSelect(target)}
                    title={label}
                    className={`w-full px-3 py-2 rounded-lg flex items-center gap-2.5 text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[var(--selected)] text-[var(--ink)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--sidebar)]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[var(--sigt)]' : ''}`} />
                    {!sidebarCollapsed && <span className="truncate">{label}</span>}
                  </button>
                );
              })}
            </div>
          </aside>
        )}

      <div key={view} className="flex-1 min-w-0 anim-view-enter">
        {view === 'hub' && (
          <HubView
            progress={progress}
            stats={stats}
            preferences={preferences}
            studentDetails={activeDetails}
            streak={streak}
            adminConfig={user ? adminConfig : null}
            weeklyChallenge={weeklyChallenge}
            onStartWeeklyChallenge={startWeeklyChallenge}
            scheduledAnnouncements={
              user
                ? filterActiveAnnouncements(
                    studentAnnouncements,
                    activeDetails.batchCode || '',
                    todayKey
                  )
                : []
            }
            maintenanceMessage={
              featureFlags.maintenanceMode
                ? featureFlags.maintenanceMessage || 'Scheduled maintenance in progress.'
                : ''
            }
            mentorNotes={user ? studentMentorNotes : []}
            assignedMocks={
              user
                ? studentAssignedMocks.filter((m) => {
                    const b = (activeDetails.batchCode || '').trim().toUpperCase();
                    return m.active && (m.targetBatch === 'ALL' || (b && m.targetBatch.toUpperCase() === b));
                  })
                : []
            }
            batchAssignments={
              user
                ? studentBatchAssignments.filter((t) => {
                    const b = (activeDetails.batchCode || '').trim().toUpperCase();
                    return t.active && (t.targetBatch === 'ALL' || (b && t.targetBatch.toUpperCase() === b));
                  })
                : []
            }
            onStartAssignedMock={(mock) => {
              const picked = selectMockQuestions(
                questionPool,
                mock.chapterIds,
                mock.styleFilter,
                mock.questionCount,
                shuffleArray
              );
              startSessionWithTime(
                mock.title || 'Assigned Mock',
                'custom_mock',
                picked,
                true,
                Math.max(60, mock.timeLimitMin * 60)
              );
            }}
            onMarkMentorNoteRead={
              user
                ? (noteId) => {
                    setStudentMentorNotes((prev) =>
                      prev.map((n) => (n.id === noteId ? { ...n, read: true } : n))
                    );
                    void markMentorNoteRead(user.uid, noteId).catch(() => {});
                  }
                : undefined
            }
            onOpenMockBuilder={() => setMockBuilderOpen(true)}
            extraQuestionsCount={NUMERIC_QUESTIONS.length + customQuestions.length}
            qFilter={qFilter}
            onChangeFilter={setQFilter}
            onChangeExamMode={(m: ExamMode) =>
              persistPreferences((p) => ({ ...p, examMode: m }))
            }
            onToggleAutoNext={() =>
              persistPreferences((p) => ({ ...p, autoNext: !p.autoNext }))
            }
            adaptiveSprints={adaptiveSprints}
            onToggleAdaptiveSprints={() =>
              setAdaptiveSprints((prev) => {
                const next = !prev;
                saveAdaptivePref(next);
                showToast(
                  next
                    ? 'Adaptive mode ON for all chapter & quick sprints.'
                    : 'Adaptive mode turned off (use per-chapter Adaptive anytime).'
                );
                return next;
              })
            }
            onStartChapter={startChapter}
            onStartChapterAdaptive={startChapterAdaptive}
            onOpenBoxes={(chId) => setBoxModalCh(chId)}
            onOpenRedPen={(chId) => {
              setRedPenChapter(chId ?? 'all');
              setView('redpen');
            }}
            onStartDue={startDue}
            onStartWeak={startWeak}
            onStartBoss={startBoss}
            onStartMix60={startMix60}
            onOpenBackups={() => {
              if (user) void loadVaultLists(user.uid);
              setView('backups');
            }}
            onOpenProfile={() => setView('profile')}
            syncState={syncState}
            isSignedIn={Boolean(user)}
            studentName={studentName}
            savedSession={savedSession}
            onResumeSession={handleResumeSession}
            onDiscardSession={handleDiscardSession}
            warmupCount={dailyWarmupQuestions.length}
            warmupDoneToday={warmupDoneToday}
            onStartWarmup={startDailyWarmup}
            onOpenLabs={() => handleNavSelect('labs')}
            onOpenDuel={() => handleNavSelect('duel')}
            onOpenInsights={() => handleNavSelect('insights')}
            onOpenAdmin={() => handleNavSelect('admin')}
            onStartAdaptive={startAdaptiveSprint}
            onStartStructured={startStructuredDrill}
            onOpenVoice={() => setVoiceQuizOpen(true)}
            onOpenFormula={(ch) => setFormulaModalCh(ch ?? 'kinetics')}
            onOpenPlanner={() => setPlannerOpen(true)}
            onStartTestsDrill={startTestsDrill}
            onStartNamedDrill={startNamedDrill}
            onOpenReagents={() => setReagentsOpen(true)}
            onOpenPhysicalBoard={() => setPhysicalBoardOpen(true)}
            onOpenConversionRoadmap={() => setConversionRoadmapOpen(true)}
            onOpenNtaPaper={() => setNtaPaperOpen(true)}
            onOpenLast48={() => setLast48Open(true)}
            onOpenOrderingLab={() => {
              setLabInitialTab('ordering');
              handleNavSelect('labs');
            }}
            onOpenColorLab={() => {
              setLabInitialTab('colors');
              handleNavSelect('labs');
            }}
            onOpenWrongNotesCards={() => {
              setFlashcardDeck('wrong_notes');
              setFlashcardsOpen(true);
            }}
            onOpenShortcuts={() => setShortcutsOpen(true)}
            onPrintChapter={(chId) => setPrintChapterId(chId)}
            notes={notes}
            sprints={sprints}
            onShareWeeklyReport={() => {
              const recent = sprints.filter(
                (s) => (s.completedAtMs || 0) >= Date.now() - 7 * 86_400_000
              );
              const weekSolved = Math.max(
                streak.todayCount,
                recent.reduce((sum, s) => sum + (s.right + s.wrong), 0)
              );
              const avgAcc = recent.length
                ? Math.round(recent.reduce((sum, s) => sum + (s.accuracy || 0), 0) / recent.length)
                : 0;
              setStreakSharePayload({
                kind: 'scorecard',
                title: 'Weekly Progress Report',
                subtitle: `${studentName} · ${activeDetails.targetExam || 'JEE/NEET Chemistry'} (Parent / Teacher Card)`,
                studentName,
                primaryMetric: `${stats.safeMarks}/${MAX_SAFE_MARKS}`,
                primaryLabel: 'SAFE MARKS MAP',
                stats: [
                  { label: 'This Week', value: `${weekSolved} Qs` },
                  { label: 'Sprints (7d)', value: `${recent.length}` },
                  { label: 'Avg Accuracy', value: avgAcc ? `${avgAcc}%` : '—' },
                  { label: 'Streak / Weak', value: `${streak.current}d · ${stats.weakCount}W` },
                ],
                footerTag: 'GRIT Chemistry CBT · Weekly Report',
              });
            }}
            uiLang={uiLang}
            isAdmin={isAdmin}
            onShareStreak={() =>
              setStreakSharePayload({
                kind: 'streak',
                title: 'Study Streak Milestone',
                subtitle: `${activeDetails.targetExam || 'JEE Chemistry'} · ${studentName}`,
                studentName,
                primaryMetric: `${streak.current}d`,
                primaryLabel: 'ACTIVE STREAK',
                stats: [
                  { label: 'Best Streak', value: `${streak.longest}d` },
                  { label: 'Today', value: `${streak.todayCount}/${activeDetails.dailyGoal} Qs` },
                  { label: 'Mastered', value: `${stats.masteredCount}` },
                  { label: 'Safe Marks', value: `${stats.safeMarks}` },
                ],
                footerTag: 'GRIT Chemistry CBT',
              })
            }
          />
        )}

        {view === 'labs' && (
          <Suspense
            fallback={
              <div className="max-w-6xl mx-auto px-4 py-16 text-center text-xs font-mono text-[var(--muted)]">
                Loading interactive chemistry labs...
              </div>
            }
          >
            <LazyLabsView
              darkMode={preferences.darkMode}
              initialTab={labInitialTab}
              onStartChapter={startChapter}
              onPlayCue={(kind) => playCue(kind, preferences.soundEnabled)}
            />
          </Suspense>
        )}

        {view === 'duel' && (
          <Suspense
            fallback={
              <div className="max-w-4xl mx-auto px-4 py-16 text-center text-xs font-mono text-[var(--muted)]">
                Loading 1v1 duel arena...
              </div>
            }
          >
            <LazyDuelView
              isSignedIn={Boolean(user)}
              uid={user?.uid ?? ''}
              displayName={studentName}
              avatar={studentPhoto}
              questions={questionPool}
              initialCode={duelInitialCode}
              onPromptSignIn={() => void handleGoogleSignIn()}
              onPlayCue={(kind) => playCue(kind, preferences.soundEnabled)}
            />
          </Suspense>
        )}

        {view === 'insights' && (
          <InsightsView
            progress={progress}
            stats={stats}
            streak={streak}
            sprints={sprints}
            notes={notes}
            studentDetails={activeDetails}
            studentName={studentName}
            studentPhoto={studentPhoto}
            currentUid={user?.uid ?? null}
            leaderboard={leaderboard}
            loadingLeaderboard={loadingLeaderboard}
            joinedLeaderboard={joinedLeaderboard}
            busyLeaderboard={busyLeaderboard}
            onStartChapter={startChapter}
            onSprintQuestions={(title, list) => startSession(title, 'insights_drill', list)}
            onDeleteNote={(qid) => void handleDeleteNote(qid)}
            onUpdateNote={(qid, text) => void handleSaveNote(qid, text)}
            onToggleLeaderboard={(join) => void handleToggleLeaderboard(join)}
            onRefreshLeaderboard={() => void loadLeaderboardData()}
            onGoogleSignIn={() => void handleGoogleSignIn()}
          />
        )}

        {view === 'redpen' && (
          <RedPenView
            initialChapter={redPenChapter}
            onSprintQuestions={(title, list) => startSession(title, 'redpen', list)}
            onCopied={(n) => showToast(`Copied ${n} Red-Pen rules to clipboard.`)}
          />
        )}

        {view === 'results' && session && (
          <ResultsView
            session={session}
            savedToCloud={lastResultSaved}
            autoBackupSaved={lastAutoBackup}
            studentName={studentName}
            darkMode={preferences.darkMode}
            onRedrill={(title, list) => startSession(title, 'redrill', list)}
            onBackToHub={() => setView('hub')}
            onCopied={() => showToast('Red-Pen sheet copied as Markdown.')}
          />
        )}

        {view === 'backups' && (
          <BackupsView
            isSignedIn={Boolean(user)}
            profile={profile}
            progress={progress}
            stats={stats}
            backups={backups}
            sprints={sprints}
            loadingLists={loadingLists}
            busyAction={busyAction}
            onGoogleSignIn={() => void handleGoogleSignIn()}
            onToggleAutoBackup={handleToggleAutoBackup}
            onCreateBackup={handleCreateBackup}
            onRestoreBackup={handleRestoreBackup}
            onDeleteBackup={handleDeleteBackup}
            onDeleteSprint={handleDeleteSprint}
            onImportProgressJson={handleImportProgressJson}
            onClearWeakBank={handleClearWeakBank}
            onResetAllProgress={handleResetAllProgress}
            onRefresh={async () => {
              if (user) await loadVaultLists(user.uid);
            }}
          />
        )}

        {view === 'profile' && (
          <ProfileView
            displayName={studentName}
            email={studentEmail}
            photoURL={studentPhoto}
            googlePhotoURL={user?.photoURL || ''}
            studentProfile={activeDetails}
            streak={streak}
            saving={savingProfile}
            onSave={handleSaveProfile}
          />
        )}

        {view === 'about' && (
          <AboutOwnerView
            owner={ownerProfile}
            isAdmin={isAdmin}
            googlePhotoURL={user?.photoURL || ''}
            saving={savingOwner}
            onSave={handleSaveOwnerProfile}
          />
        )}

        {view === 'admin' && isAdmin && (
          <AdminView
            students={adminStudents}
            loading={loadingAdmin}
            adminConfig={adminConfig}
            weeklyChallenge={weeklyChallenge}
            customQuestions={customQuestions}
            ownerProfile={ownerProfile}
            featureFlags={featureFlags}
            savingConfig={savingAdminConfig}
            savingChallenge={savingChallenge}
            savingQuestion={savingQuestion}
            onRefresh={loadAdminData}
            onSaveConfig={handleSaveAdminConfig}
            onSaveChallenge={handleSaveWeeklyChallenge}
            onSaveCustomQuestion={handleSaveCustomQuestion}
            onDeleteCustomQuestion={handleDeleteCustomQuestion}
            onFeatureFlagsUpdated={setFeatureFlags}
            onOwnerProfileUpdated={setOwnerProfile}
          />
        )}
      </div>
      </div>

      {/* Bottom spacing on mobile for thumb-friendly bottom bar */}
      <div className="h-14 sm:hidden no-print" aria-hidden="true" />

      {/* Compact Mobile Bottom Action Bar */}
      <nav
        aria-label="Mobile quick actions"
        className={`no-print sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--line)] bg-[var(--paper)]/95 backdrop-blur-sm h-14 px-1 grid ${
          (featureFlags.labsEnabled ? 1 : 0) + (featureFlags.duelEnabled ? 1 : 0) === 2
            ? 'grid-cols-5'
            : (featureFlags.labsEnabled ? 1 : 0) + (featureFlags.duelEnabled ? 1 : 0) === 1
              ? 'grid-cols-4'
              : 'grid-cols-3'
        }`}
      >
        {(
          [
            ['hub', 'Dashboard', LayoutGrid],
            ...(featureFlags.labsEnabled ? ([['labs', 'Labs', FlaskConical]] as const) : []),
            ...(featureFlags.duelEnabled ? ([['duel', 'Duel', Swords]] as const) : []),
            ['insights', 'Insights', BarChart3],
          ] as const
        ).map(([target, label, Icon]) => {
          const active = view === target;
          return (
            <button
              key={target}
              type="button"
              onClick={() => handleNavSelect(target)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-[var(--sigt)]' : 'text-[var(--muted)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setPomodoroOpen((prev) => !prev)}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
            pomodoroOpen ? 'text-[var(--chem)]' : 'text-[var(--muted)]'
          }`}
        >
          <Timer className="w-4 h-4" />
          <span>Timer</span>
        </button>
      </nav>

      <MockBuilderModal
        open={mockBuilderOpen}
        questionPool={questionPool}
        onClose={() => setMockBuilderOpen(false)}
        onStartMock={handleStartCustomMock}
      />

      <BoxModal
        chapterId={boxModalCh}
        progress={progress}
        onClose={() => setBoxModalCh(null)}
        onStartBox={startBox}
        onStartChapter={startChapter}
      />

      <NotebookLmModal
        open={nlmOpen}
        onClose={() => setNlmOpen(false)}
        onCopied={() => showToast('NotebookLM prompt copied.')}
      />

      <PomodoroWidget
        soundEnabled={preferences.soundEnabled}
        externalOpen={pomodoroOpen}
        onExternalClose={() => setPomodoroOpen(false)}
      />

      <OfflineIndicator />

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        darkMode={preferences.darkMode}
        soundEnabled={preferences.soundEnabled}
        isAdmin={isAdmin}
        questionPool={questionPool}
        onNavigate={handleNavSelect}
        onStartChapter={startChapter}
        onStartWarmup={startDailyWarmup}
        onOpenMockBuilder={() => setMockBuilderOpen(true)}
        onStartBoss={startBoss}
        onStartAdaptive={startAdaptiveSprint}
        onStartStructured={startStructuredDrill}
        onOpenReagents={() => setReagentsOpen(true)}
        onOpenPhysicalBoard={() => setPhysicalBoardOpen(true)}
        onOpenInorganicBoard={() => setInorganicBoardOpen(true)}
        onOpenConversionRoadmap={() => setConversionRoadmapOpen(true)}
        onOpenNtaPaper={() => setNtaPaperOpen(true)}
        onOpenLast48={() => setLast48Open(true)}
        onOpenOrderingLab={() => {
          setLabInitialTab('ordering');
          handleNavSelect('labs');
        }}
        onOpenColorLab={() => {
          setLabInitialTab('colors');
          handleNavSelect('labs');
        }}
        onOpenWrongNotesCards={() => {
          setFlashcardDeck('wrong_notes');
          setFlashcardsOpen(true);
        }}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onOpenFlashcards={() => {
          setFlashcardDeck('redpen');
          setFlashcardsOpen(true);
        }}
        onStartTestsDrill={startTestsDrill}
        onStartNamedDrill={startNamedDrill}
        onOpenVoice={() => setVoiceQuizOpen(true)}
        onOpenFormula={(ch) => setFormulaModalCh(ch ?? 'kinetics')}
        onOpenPlanner={() => setPlannerOpen(true)}
        onDrillQuestion={(q) => startSession(`Quick Drill: ${q.id}`, 'search_drill', [q], false)}
        onToggleDark={() => persistPreferences((p) => ({ ...p, darkMode: !p.darkMode }))}
        onToggleSound={() => {
          const next = !preferences.soundEnabled;
          persistPreferences((p) => ({ ...p, soundEnabled: next }));
          if (next) playCue('tick', true);
        }}
        onOpenTimer={() => setPomodoroOpen(true)}
      />

      <FormulaSheetModal
        open={formulaModalCh !== null}
        initialChapter={formulaModalCh ?? 'kinetics'}
        uiLang={uiLang}
        onClose={() => setFormulaModalCh(null)}
        onSprintChapter={startChapter}
      />

      <ReagentSwitchboardModal
        open={reagentsOpen}
        onClose={() => setReagentsOpen(false)}
        allQuestions={questionPool}
        uiLang={uiLang}
        onPracticeReagent={(reagent, matching) => {
          setReagentsOpen(false);
          if (!matching.length) {
            showToast(`No matching MCQs found for ${reagent.formula}.`);
            return;
          }
          startSession(`${reagent.formula} Reagent Drill`, 'reagent_drill', shuffleArray(matching), false);
        }}
      />

      <InorganicSwitchboardModal
        open={inorganicBoardOpen}
        onClose={() => setInorganicBoardOpen(false)}
        uiLang={uiLang}
        onPracticeChapter={(chId) => {
          setInorganicBoardOpen(false);
          startChapter(chId);
        }}
      />

      <PhysicalSwitchboardModal
        open={physicalBoardOpen}
        onClose={() => setPhysicalBoardOpen(false)}
        uiLang={uiLang}
        onPracticeQuestions={(title, qs) => {
          setPhysicalBoardOpen(false);
          if (qs.length) startSession(title, 'physical_switchboard', shuffleArray(qs), false);
        }}
        onPracticeChapter={(chId) => {
          setPhysicalBoardOpen(false);
          startChapter(chId);
        }}
      />

      <ConversionRoadmapModal
        open={conversionRoadmapOpen}
        onClose={() => setConversionRoadmapOpen(false)}
        onPracticeChapter={(chId) => {
          setConversionRoadmapOpen(false);
          startChapter(chId);
        }}
      />

      <NtaPaperModal
        open={ntaPaperOpen}
        onClose={() => setNtaPaperOpen(false)}
        onFinishPaper={(score, right, attempted) => {
          showToast(`NTA Paper scored: ${score}/100 (${right}/${attempted} right)`);
        }}
      />

      <PrintRevisionSheet
        chapterId={printChapterId}
        onClose={() => setPrintChapterId(null)}
        uiLang={uiLang}
      />

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />

      <FlashcardModal
        open={flashcardsOpen}
        progress={progress}
        notes={notes}
        initialDeck={flashcardDeck}
        onClose={() => setFlashcardsOpen(false)}
      />

      <Last48HoursModal
        open={last48Open}
        progress={progress}
        uiLang={uiLang}
        daysLeft={getExamCountdownDays(activeDetails.examDate)}
        onClose={() => setLast48Open(false)}
        onStartWeak={startWeak}
        onStartBoss={startBoss}
        onOpenNtaPaper={() => setNtaPaperOpen(true)}
        onOpenOrdering={() => {
          setLabInitialTab('ordering');
          handleNavSelect('labs');
        }}
        onOpenColors={() => {
          setLabInitialTab('colors');
          handleNavSelect('labs');
        }}
        onOpenFlashcards={() => {
          setFlashcardDeck('wrong_notes');
          setFlashcardsOpen(true);
        }}
        onSprintQuestions={(title, qs) => startSession(title, 'last48_traps', shuffleArray(qs), false)}
        onOpenChapter={startChapter}
      />

      <VoiceQuizModal
        open={voiceQuizOpen}
        questions={questionPool}
        uiLang={uiLang}
        onClose={() => setVoiceQuizOpen(false)}
        onPlayCue={(kind) => playCue(kind, preferences.soundEnabled)}
      />

      <CrunchPlannerModal
        open={plannerOpen}
        progress={progress}
        questions={ALL_QUESTIONS}
        daysLeft={getExamCountdownDays(activeDetails.examDate)}
        uiLang={uiLang}
        onClose={() => setPlannerOpen(false)}
        onLaunchTask={(action, chId) => {
          if (action === 'weak') startWeak();
          else if (action === 'due') startDue();
          else if (action === 'boss') startBoss();
          else if (action === 'mix60') startMix60();
          else if (action === 'structured') startStructuredDrill();
          else if (action === 'formula') setFormulaModalCh(chId ?? 'kinetics');
          else if (action === 'chapter' && chId) startChapter(chId);
        }}
      />

      <ShareCardModal
        payload={streakSharePayload}
        darkMode={preferences.darkMode}
        onClose={() => setStreakSharePayload(null)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-16 sm:bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-medium shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
