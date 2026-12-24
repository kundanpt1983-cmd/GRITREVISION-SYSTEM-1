import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ALL_QUESTIONS, CHAPTERS } from '../data/questionBank';
import { NUMERIC_QUESTIONS } from '../data/numericQuestions';
import type {
  ActiveSession,
  AdminConfig,
  BackupReason,
  BackupSnapshot,
  ChapterId,
  CustomQuestionInput,
  LeaderboardEntry,
  OwnerProfile,
  Question,
  SprintRecord,
  StudentDetails,
  StudentNote,
  StudentPreferences,
  StudentProfile,
  StudentProgress,
  StudentStats,
  StudyStreak,
  TargetExam,
  WeeklyChallenge,
} from '../types/grit';
import { deserializeSession, serializeSession } from '../utils/insightsLogic';
import {
  calculateStats,
  createEmptyProgress,
  hasAnyProgress,
  MAX_SAFE_MARKS,
  MAX_TOTAL_QUESTIONS,
  mergeProgress,
  normalizeProgress,
} from '../utils/gritLogic';
import {
  clampStreak,
  clampStudentDetails,
  createDefaultStudentDetails,
  createEmptyStreak,
} from '../utils/profileLogic';

const LOCAL_STORAGE_KEY = 'pc_mindmap_master_v2';
const LEGACY_STORAGE_KEY = 'pc_mindmap_master_v1';
const LOCAL_PREFS_KEY = 'grit_local_prefs_v1';
const LOCAL_PROFILE_KEY = 'grit_local_profile_v1';
const LOCAL_STREAK_KEY = 'grit_local_streak_v1';
const LOCAL_NOTES_KEY = 'grit_mcq_notes_v1';
const LOCAL_SESSION_KEY = 'grit_active_session_v1';
const LOCAL_WARMUP_KEY = 'grit_daily_warmup_done_v1';

const BASE_QUESTIONS: Question[] = [...ALL_QUESTIONS, ...NUMERIC_QUESTIONS];
const VALID_Q_IDS = new Set(BASE_QUESTIONS.map((q) => q.id));
const VALID_CH_IDS = new Set(CHAPTERS.map((c) => c.id));
const QUESTION_MAP = new Map<string, Question>(BASE_QUESTIONS.map((q) => [q.id, q]));

export function registerCustomQuestionIds(questions: Question[]): void {
  for (const q of questions) {
    VALID_Q_IDS.add(q.id);
    QUESTION_MAP.set(q.id, q);
  }
}

export const DEFAULT_PREFERENCES: StudentPreferences = {
  darkMode: true,
  autoNext: true,
  hideScore: false,
  soundEnabled: true,
  examMode: 'instant',
  qFontSize: 21,
};

export const DEFAULT_ADMIN_CONFIG: AdminConfig = {
  announcement: '',
  showAnnouncement: false,
  defaultExamDate: '',
  defaultDailyGoal: 30,
  updatedBy: '',
};

export const DEFAULT_OWNER_PROFILE: OwnerProfile = {
  name: 'Kundan',
  role: 'Creator & Educator · GRIT Chemistry',
  photo: '',
  location: 'India',
  email: 'kundanpt1983@gmail.com',
  experience: 'JEE & NEET Chemistry Mentor',
  bio: 'Built GRIT to make last-minute Physical, Inorganic & Organic Chemistry revision fast, structured, and distraction-free — turning dense mind-map lectures into crisp active recall.',
  storyOrigin:
    'During final revision weeks, most students spend hours re-reading passive notes or hunting through scattered PDFs without testing real exam recall. GRIT started with a single goal: bring every high-yield concept, formula trap, and graph into one focused workspace that grades like the real exam.',
  storyMethod:
    'Each of the 23 chapters (8 Physical + 6 Inorganic + 9 Organic) follows a strict mind-map deck mapped to lecture timestamps — combining rapid recall checks with multi-statement NTA-style traps, 51 custom diagrams, first-principles solutions, and a 2-streak Weak Bank so mistakes do not repeat on exam day.',
  storyBuild:
    'To help every student revise together while keeping their progress private, we upgraded the single-file CBT sheet into a full multi-student web app with Google sign-in, isolated cloud databases, daily streak goals, Red-Pen flashcards, and automatic backup snapshots.',
  contactNote: 'Have a correction, suggestion, or chapter request? Reach out by email anytime.',
  updatedBy: 'kundanpt1983@gmail.com',
};

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export function clampPreferences(raw: Partial<StudentPreferences> | undefined): StudentPreferences {
  const p = { ...DEFAULT_PREFERENCES, ...(raw || {}) };
  return {
    darkMode: Boolean(p.darkMode),
    autoNext: Boolean(p.autoNext),
    hideScore: Boolean(p.hideScore),
    soundEnabled: Boolean(p.soundEnabled),
    examMode: p.examMode === 'blind' ? 'blind' : 'instant',
    qFontSize: Math.min(30, Math.max(15, Math.round(Number(p.qFontSize) || 21))),
  };
}

export function loadLocalProgress(): StudentProgress {
  try {
    const raw =
      localStorage.getItem(LOCAL_STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    return normalizeProgress(JSON.parse(raw), VALID_Q_IDS, VALID_CH_IDS);
  } catch {
    return createEmptyProgress();
  }
}

export function saveLocalProgress(progress: StudentProgress): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalPreferences(): StudentPreferences {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return clampPreferences(JSON.parse(raw) as Partial<StudentPreferences>);
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveLocalPreferences(prefs: StudentPreferences): void {
  try {
    localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(clampPreferences(prefs)));
  } catch {
    // Ignore storage quota errors
  }
}

export interface LocalProfileState {
  displayName: string;
  photoURL: string;
  profileCompleted: boolean;
  studentProfile: StudentDetails;
}

export function loadLocalProfileState(): LocalProfileState {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) {
      return {
        displayName: 'Local Student',
        photoURL: '',
        profileCompleted: false,
        studentProfile: createDefaultStudentDetails(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<LocalProfileState>;
    return {
      displayName: String(parsed.displayName || 'Local Student').slice(0, 120),
      photoURL: String(parsed.photoURL || '').slice(0, 500),
      profileCompleted: Boolean(parsed.profileCompleted),
      studentProfile: clampStudentDetails(parsed.studentProfile),
    };
  } catch {
    return {
      displayName: 'Local Student',
      photoURL: '',
      profileCompleted: false,
      studentProfile: createDefaultStudentDetails(),
    };
  }
}

export function saveLocalProfileState(state: LocalProfileState): void {
  try {
    localStorage.setItem(
      LOCAL_PROFILE_KEY,
      JSON.stringify({
        displayName: state.displayName.trim().slice(0, 120) || 'Local Student',
        photoURL: state.photoURL.slice(0, 500),
        profileCompleted: Boolean(state.profileCompleted),
        studentProfile: clampStudentDetails(state.studentProfile),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalStreak(): StudyStreak {
  try {
    const raw = localStorage.getItem(LOCAL_STREAK_KEY);
    if (!raw) return createEmptyStreak();
    return clampStreak(JSON.parse(raw) as Partial<StudyStreak>);
  } catch {
    return createEmptyStreak();
  }
}

export function saveLocalStreak(streak: StudyStreak): void {
  try {
    localStorage.setItem(LOCAL_STREAK_KEY, JSON.stringify(clampStreak(streak)));
  } catch {
    // Ignore storage quota errors
  }
}

function hydrateProfileDoc(uid: string, fallback: Partial<StudentProfile>, data: Record<string, unknown>): StudentProfile {
  const rawStats = (data.stats || {}) as Partial<StudentStats>;
  return {
    uid,
    displayName: typeof data.displayName === 'string' && data.displayName.trim()
      ? data.displayName.slice(0, 120)
      : (fallback.displayName || 'Student').slice(0, 120),
    email: typeof data.email === 'string' ? data.email.slice(0, 254) : (fallback.email || '').slice(0, 254),
    photoURL: typeof data.photoURL === 'string' ? data.photoURL.slice(0, 500) : (fallback.photoURL || '').slice(0, 500),
    autoBackup: typeof data.autoBackup === 'boolean' ? data.autoBackup : true,
    profileCompleted: typeof data.profileCompleted === 'boolean' ? data.profileCompleted : false,
    studentProfile: clampStudentDetails(data.studentProfile as Partial<StudentDetails>),
    streak: clampStreak(data.streak as Partial<StudyStreak>),
    preferences: clampPreferences(data.preferences as Partial<StudentPreferences>),
    stats: {
      masteredCount: Math.min(MAX_TOTAL_QUESTIONS, Math.max(0, Number(rawStats.masteredCount) || 0)),
      weakCount: Math.min(MAX_TOTAL_QUESTIONS, Math.max(0, Number(rawStats.weakCount) || 0)),
      dueCount: Math.min(MAX_TOTAL_QUESTIONS, Math.max(0, Number(rawStats.dueCount) || 0)),
      totalSprints: Math.min(100_000, Math.max(0, Number(rawStats.totalSprints) || 0)),
      safeMarks: Math.min(MAX_SAFE_MARKS, Math.max(0, Number(rawStats.safeMarks) || 0)),
    },
    createdAtMs: data.createdAt ? toMs(data.createdAt) : undefined,
    updatedAtMs: data.updatedAt ? toMs(data.updatedAt) : undefined,
  };
}

export interface BootstrapResult {
  profile: StudentProfile;
  progress: StudentProgress;
  progressVersion: number;
  mergedLocal: boolean;
  needsSchemaBackfill: boolean;
}

/**
 * Ensures the signed-in student's profile and active progress docs exist in Firestore.
 * Commits /users/{uid} first so subcollection security rules checking exists(/users/{uid}) succeed.
 */
export async function bootstrapStudentAccount(
  user: User,
  localProgress: StudentProgress,
  localPrefs: StudentPreferences,
  localProfile: LocalProfileState,
  localStreak: StudyStreak,
  adminConfig?: AdminConfig | null
): Promise<BootstrapResult> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const progressPath = `users/${uid}/progress/current`;
  const userRef = doc(db, 'users', uid);
  const progressRef = doc(db, 'users', uid, 'progress', 'current');

  let profileSnap;
  try {
    profileSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const displayName = (user.displayName || user.email?.split('@')[0] || 'Student').slice(0, 120);
  const email = (user.email || '').slice(0, 254);
  const photoURL = (user.photoURL || localProfile.photoURL || '').slice(0, 500);

  let profile: StudentProfile;
  let needsSchemaBackfill = false;

  if (!profileSnap.exists()) {
    const safeLocal = normalizeProgress(localProgress, VALID_Q_IDS, VALID_CH_IDS);
    const initialStats = calculateStats(safeLocal, ALL_QUESTIONS, CHAPTERS, 0);
    const initialPrefs = clampPreferences(localPrefs);
    const initialDetails = clampStudentDetails({
      ...createDefaultStudentDetails(
        adminConfig?.defaultExamDate || '',
        adminConfig?.defaultDailyGoal || 30
      ),
      ...(localProfile.profileCompleted ? localProfile.studentProfile : {}),
    });
    const initialStreak = clampStreak(localStreak);

    profile = {
      uid,
      displayName: localProfile.profileCompleted ? localProfile.displayName : displayName,
      email,
      photoURL,
      autoBackup: true,
      profileCompleted: false,
      studentProfile: initialDetails,
      streak: initialStreak,
      preferences: initialPrefs,
      stats: initialStats,
    };
    try {
      await setDoc(userRef, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
  } else {
    const data = profileSnap.data() as Record<string, unknown>;
    needsSchemaBackfill = !('studentProfile' in data) || !('streak' in data) || !('profileCompleted' in data);
    profile = hydrateProfileDoc(uid, { displayName, email, photoURL }, data);

    // Backfill legacy user docs immediately so subsequent updates pass strict rules
    if (needsSchemaBackfill) {
      try {
        await updateDoc(userRef, {
          profileCompleted: profile.profileCompleted,
          studentProfile: profile.studentProfile,
          streak: profile.streak,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }
  }

  let progressSnap;
  try {
    progressSnap = await getDoc(progressRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, progressPath);
  }

  let progress: StudentProgress;
  let version = 1;
  let mergedLocal = false;

  if (!progressSnap.exists()) {
    const safeLocal = normalizeProgress(localProgress, VALID_Q_IDS, VALID_CH_IDS);
    progress = safeLocal;
    mergedLocal = hasAnyProgress(safeLocal);
    try {
      await setDoc(progressRef, {
        uid,
        mastered: safeLocal.mastered,
        weak: safeLocal.weak,
        history: safeLocal.history,
        version: 1,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, progressPath);
    }
    if (mergedLocal) {
      const stats = calculateStats(safeLocal, ALL_QUESTIONS, CHAPTERS, profile.stats.totalSprints);
      await createBackupSnapshot(uid, 'Initial browser import on sign-in', 'import', safeLocal, stats);
    }
  } else {
    const pData = progressSnap.data();
    const cloudProgress = normalizeProgress(pData, VALID_Q_IDS, VALID_CH_IDS);
    const localNorm = normalizeProgress(localProgress, VALID_Q_IDS, VALID_CH_IDS);
    version = Math.max(1, Number(pData.version) || 1);

    if (!hasAnyProgress(cloudProgress) && hasAnyProgress(localNorm)) {
      progress = mergeProgress(cloudProgress, localNorm);
      mergedLocal = true;
      version += 1;
      const stats = calculateStats(progress, ALL_QUESTIONS, CHAPTERS, profile.stats.totalSprints);
      await saveCloudProgress(uid, progress, version, stats, profile.streak);
      await createBackupSnapshot(uid, 'Merged local practice on sign-in', 'import', progress, stats);
    } else {
      progress = cloudProgress;
    }
  }

  const syncedStats = calculateStats(progress, ALL_QUESTIONS, CHAPTERS, profile.stats.totalSprints);
  profile = { ...profile, stats: syncedStats };

  return { profile, progress, progressVersion: version, mergedLocal, needsSchemaBackfill };
}

export async function saveCloudProgress(
  uid: string,
  progress: StudentProgress,
  nextVersion: number,
  stats: StudentStats,
  streak?: StudyStreak
): Promise<void> {
  const safe = normalizeProgress(progress, VALID_Q_IDS, VALID_CH_IDS);
  const progressPath = `users/${uid}/progress/current`;
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'progress', 'current'), {
      uid,
      mastered: safe.mastered,
      weak: safe.weak,
      history: safe.history,
      version: Math.min(10_000_000, Math.max(1, Math.round(nextVersion))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, progressPath);
  }

  const userUpdate: Record<string, unknown> = {
    stats,
    updatedAt: serverTimestamp(),
  };
  if (streak) {
    userUpdate.streak = clampStreak(streak);
  }

  try {
    await updateDoc(doc(db, 'users', uid), userUpdate);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveCloudStudentProfile(
  uid: string,
  payload: {
    displayName: string;
    photoURL: string;
    autoBackup: boolean;
    profileCompleted: boolean;
    studentProfile: StudentDetails;
    preferences: StudentPreferences;
  }
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: (payload.displayName || 'Student').trim().slice(0, 120) || 'Student',
      photoURL: (payload.photoURL || '').slice(0, 500),
      autoBackup: Boolean(payload.autoBackup),
      profileCompleted: Boolean(payload.profileCompleted),
      studentProfile: clampStudentDetails(payload.studentProfile),
      preferences: clampPreferences(payload.preferences),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveCloudPreferences(
  uid: string,
  profile: StudentProfile,
  autoBackup: boolean,
  preferences: StudentPreferences
): Promise<void> {
  return saveCloudStudentProfile(uid, {
    displayName: profile.displayName,
    photoURL: profile.photoURL,
    autoBackup,
    profileCompleted: profile.profileCompleted,
    studentProfile: profile.studentProfile,
    preferences,
  });
}

export async function recordSprintHistory(
  uid: string,
  payload: Omit<SprintRecord, 'id' | 'uid' | 'completedAt' | 'completedAtMs'>
): Promise<SprintRecord> {
  const sprintId = makeSafeId('spr');
  const colPath = `users/${uid}/sprints/${sprintId}`;
  const docData = {
    uid,
    title: payload.title.trim().slice(0, 120) || 'Practice Sprint',
    modeId: payload.modeId.trim().slice(0, 64) || 'custom',
    blind: Boolean(payload.blind),
    total: Math.min(800, Math.max(1, Math.round(payload.total))),
    right: Math.min(800, Math.max(0, Math.round(payload.right))),
    wrong: Math.min(800, Math.max(0, Math.round(payload.wrong))),
    skipped: Math.min(800, Math.max(0, Math.round(payload.skipped))),
    slowCount: Math.min(800, Math.max(0, Math.round(payload.slowCount))),
    jeeScore: Math.min(3200, Math.max(-800, Math.round(payload.jeeScore))),
    maxScore: Math.min(3200, Math.max(4, Math.round(payload.maxScore))),
    accuracy: Math.min(100, Math.max(0, Math.round(payload.accuracy))),
    avgPaceSec: Math.min(3600, Math.max(0, Math.round(payload.avgPaceSec))),
    completedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'sprints', sprintId), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colPath);
  }

  return {
    ...docData,
    id: sprintId,
    completedAtMs: Date.now(),
  };
}

export async function listSprintHistory(uid: string, maxItems: number = 30, asAdmin: boolean = false): Promise<SprintRecord[]> {
  const colPath = `users/${uid}/sprints`;
  try {
    const baseRef = collection(db, 'users', uid, 'sprints');
    const q = asAdmin
      ? query(baseRef, limit(maxItems))
      : query(baseRef, where('uid', '==', uid), limit(maxItems));
    const snap = await getDocs(q);
    const items: SprintRecord[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid || uid),
        title: String(data.title || 'Sprint'),
        modeId: String(data.modeId || 'custom'),
        blind: Boolean(data.blind),
        total: Number(data.total) || 1,
        right: Number(data.right) || 0,
        wrong: Number(data.wrong) || 0,
        skipped: Number(data.skipped) || 0,
        slowCount: Number(data.slowCount) || 0,
        jeeScore: Number(data.jeeScore) || 0,
        maxScore: Number(data.maxScore) || 4,
        accuracy: Number(data.accuracy) || 0,
        avgPaceSec: Number(data.avgPaceSec) || 0,
        completedAt: data.completedAt,
        completedAtMs: toMs(data.completedAt),
      };
    });
    return items.sort((a, b) => (b.completedAtMs || 0) - (a.completedAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function createBackupSnapshot(
  uid: string,
  label: string,
  reason: BackupReason,
  progress: StudentProgress,
  stats: StudentStats
): Promise<BackupSnapshot> {
  const backupId = makeSafeId('bkp');
  const colPath = `users/${uid}/backups/${backupId}`;
  const safeProgress = normalizeProgress(progress, VALID_Q_IDS, VALID_CH_IDS);
  const safeLabel = label.trim().slice(0, 100) || 'Backup Snapshot';

  const docData = {
    uid,
    label: safeLabel,
    reason,
    masteredCount: Math.min(MAX_TOTAL_QUESTIONS, Math.max(0, Math.round(stats.masteredCount))),
    weakCount: Math.min(MAX_TOTAL_QUESTIONS, Math.max(0, Math.round(stats.weakCount))),
    safeMarks: Math.min(MAX_SAFE_MARKS, Math.max(0, Math.round(stats.safeMarks))),
    snapshot: {
      mastered: safeProgress.mastered,
      weak: safeProgress.weak,
      history: safeProgress.history,
    },
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'backups', backupId), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colPath);
  }

  return {
    ...docData,
    id: backupId,
    createdAtMs: Date.now(),
  };
}

export async function listBackupSnapshots(
  uid: string,
  maxItems: number = 30,
  asAdmin: boolean = false
): Promise<BackupSnapshot[]> {
  const colPath = `users/${uid}/backups`;
  try {
    const baseRef = collection(db, 'users', uid, 'backups');
    const q = asAdmin
      ? query(baseRef, limit(maxItems))
      : query(baseRef, where('uid', '==', uid), limit(maxItems));
    const snap = await getDocs(q);
    const items: BackupSnapshot[] = snap.docs.map((d) => {
      const data = d.data();
      const snapshot = normalizeProgress(data.snapshot, VALID_Q_IDS, VALID_CH_IDS);
      return {
        id: d.id,
        uid: String(data.uid || uid),
        label: String(data.label || 'Backup Snapshot'),
        reason: (data.reason as BackupReason) || 'manual',
        masteredCount: Number(data.masteredCount) || 0,
        weakCount: Number(data.weakCount) || 0,
        safeMarks: Number(data.safeMarks) || 0,
        snapshot,
        createdAt: data.createdAt,
        createdAtMs: toMs(data.createdAt),
      };
    });
    return items.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function deleteBackupSnapshot(uid: string, backupId: string): Promise<void> {
  const docPath = `users/${uid}/backups/${backupId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'backups', backupId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function deleteSprintRecord(uid: string, sprintId: string): Promise<void> {
  const docPath = `users/${uid}/sprints/${sprintId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'sprints', sprintId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ==================== ADMIN & PLATFORM SETTINGS ====================

export async function fetchAdminConfig(): Promise<AdminConfig> {
  const path = 'admin_config/settings';
  try {
    const snap = await getDoc(doc(db, 'admin_config', 'settings'));
    if (!snap.exists()) return DEFAULT_ADMIN_CONFIG;
    const data = snap.data();
    return {
      announcement: String(data.announcement || '').slice(0, 280),
      showAnnouncement: Boolean(data.showAnnouncement),
      defaultExamDate:
        typeof data.defaultExamDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.defaultExamDate)
          ? data.defaultExamDate
          : '',
      defaultDailyGoal: Math.min(200, Math.max(5, Math.round(Number(data.defaultDailyGoal) || 30))),
      updatedBy: String(data.updatedBy || '').slice(0, 254),
      updatedAtMs: data.updatedAt ? toMs(data.updatedAt) : undefined,
    };
  } catch {
    return DEFAULT_ADMIN_CONFIG;
  }
}

export async function saveAdminConfig(adminEmail: string, cfg: Omit<AdminConfig, 'updatedBy' | 'updatedAtMs'>): Promise<AdminConfig> {
  const path = 'admin_config/settings';
  const docRef = doc(db, 'admin_config', 'settings');
  const clean = {
    announcement: cfg.announcement.trim().slice(0, 280),
    showAnnouncement: Boolean(cfg.showAnnouncement),
    defaultExamDate: /^\d{4}-\d{2}-\d{2}$/.test(cfg.defaultExamDate.trim())
      ? cfg.defaultExamDate.trim()
      : '',
    defaultDailyGoal: Math.min(200, Math.max(5, Math.round(Number(cfg.defaultDailyGoal) || 30))),
    updatedBy: adminEmail.trim().slice(0, 254),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, clean);
    } else {
      await setDoc(docRef, clean);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    announcement: clean.announcement,
    showAnnouncement: clean.showAnnouncement,
    defaultExamDate: clean.defaultExamDate,
    defaultDailyGoal: clean.defaultDailyGoal,
    updatedBy: clean.updatedBy,
    updatedAtMs: Date.now(),
  };
}

export async function listAllStudentsForAdmin(maxItems: number = 200): Promise<StudentProfile[]> {
  const colPath = 'users';
  try {
    const q = query(collection(db, 'users'), limit(maxItems));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) =>
      hydrateProfileDoc(d.id, {}, d.data() as Record<string, unknown>)
    );
    return items.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export interface InspectedStudentData {
  progress: StudentProgress;
  sprints: SprintRecord[];
  backups: BackupSnapshot[];
}

export async function inspectStudentForAdmin(targetUid: string): Promise<InspectedStudentData> {
  const progressPath = `users/${targetUid}/progress/current`;
  let progress = createEmptyProgress();
  try {
    const snap = await getDoc(doc(db, 'users', targetUid, 'progress', 'current'));
    if (snap.exists()) {
      progress = normalizeProgress(snap.data(), VALID_Q_IDS, VALID_CH_IDS);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, progressPath);
  }

  const [sprints, backups] = await Promise.all([
    listSprintHistory(targetUid, 25, true),
    listBackupSnapshots(targetUid, 25, true),
  ]);

  return { progress, sprints, backups };
}

export async function fetchOwnerProfile(): Promise<OwnerProfile> {
  try {
    const snap = await getDoc(doc(db, 'admin_config', 'owner'));
    if (!snap.exists()) return DEFAULT_OWNER_PROFILE;
    const data = snap.data();
    const rawPhoto = typeof data.photo === 'string' ? data.photo.slice(0, 150_000) : '';
    const safePhoto =
      /^https?:\/\//i.test(rawPhoto) || /^data:image\/(jpeg|png|webp);base64,/i.test(rawPhoto)
        ? rawPhoto
        : '';
    return {
      name: String(data.name || DEFAULT_OWNER_PROFILE.name).trim().slice(0, 100) || DEFAULT_OWNER_PROFILE.name,
      role: String(data.role ?? DEFAULT_OWNER_PROFILE.role).slice(0, 120),
      photo: safePhoto,
      location: String(data.location ?? DEFAULT_OWNER_PROFILE.location).slice(0, 100),
      email: String(data.email ?? DEFAULT_OWNER_PROFILE.email).slice(0, 254),
      experience: String(data.experience ?? DEFAULT_OWNER_PROFILE.experience).slice(0, 120),
      bio: String(data.bio ?? DEFAULT_OWNER_PROFILE.bio).slice(0, 600),
      storyOrigin: String(data.storyOrigin ?? DEFAULT_OWNER_PROFILE.storyOrigin).slice(0, 800),
      storyMethod: String(data.storyMethod ?? DEFAULT_OWNER_PROFILE.storyMethod).slice(0, 800),
      storyBuild: String(data.storyBuild ?? DEFAULT_OWNER_PROFILE.storyBuild).slice(0, 800),
      contactNote: String(data.contactNote ?? DEFAULT_OWNER_PROFILE.contactNote).slice(0, 240),
      updatedBy: String(data.updatedBy || DEFAULT_OWNER_PROFILE.updatedBy).slice(0, 254),
      updatedAtMs: data.updatedAt ? toMs(data.updatedAt) : undefined,
    };
  } catch {
    return DEFAULT_OWNER_PROFILE;
  }
}

export async function saveOwnerProfile(
  adminEmail: string,
  payload: Omit<OwnerProfile, 'updatedBy' | 'updatedAtMs'>
): Promise<OwnerProfile> {
  const path = 'admin_config/owner';
  const docRef = doc(db, 'admin_config', 'owner');
  const rawPhoto = (payload.photo || '').trim().slice(0, 150_000);
  const safePhoto =
    /^https?:\/\//i.test(rawPhoto) || /^data:image\/(jpeg|png|webp);base64,/i.test(rawPhoto)
      ? rawPhoto
      : '';

  const clean = {
    name: payload.name.trim().slice(0, 100) || DEFAULT_OWNER_PROFILE.name,
    role: payload.role.trim().slice(0, 120),
    photo: safePhoto,
    location: payload.location.trim().slice(0, 100),
    email: payload.email.trim().slice(0, 254),
    experience: payload.experience.trim().slice(0, 120),
    bio: payload.bio.trim().slice(0, 600),
    storyOrigin: payload.storyOrigin.trim().slice(0, 800),
    storyMethod: payload.storyMethod.trim().slice(0, 800),
    storyBuild: payload.storyBuild.trim().slice(0, 800),
    contactNote: payload.contactNote.trim().slice(0, 240),
    updatedBy: adminEmail.trim().slice(0, 254),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, clean);
    } else {
      await setDoc(docRef, clean);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    name: clean.name,
    role: clean.role,
    photo: clean.photo,
    location: clean.location,
    email: clean.email,
    experience: clean.experience,
    bio: clean.bio,
    storyOrigin: clean.storyOrigin,
    storyMethod: clean.storyMethod,
    storyBuild: clean.storyBuild,
    contactNote: clean.contactNote,
    updatedBy: clean.updatedBy,
    updatedAtMs: Date.now(),
  };
}

// ==================== MCQ BOOKMARKS & DOUBT NOTES ====================

export function loadLocalNotes(): Record<string, StudentNote> {
  try {
    const raw = localStorage.getItem(LOCAL_NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<StudentNote>>;
    const out: Record<string, StudentNote> = {};
    for (const [qid, entry] of Object.entries(parsed || {})) {
      if (!VALID_Q_IDS.has(qid) || !entry || typeof entry !== 'object') continue;
      out[qid] = {
        questionId: qid,
        note: String(entry.note || '').slice(0, 600),
        updatedAtMs: Number(entry.updatedAtMs) || Date.now(),
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveLocalNotes(notes: Record<string, StudentNote>): void {
  try {
    localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota errors
  }
}

export async function listStudentNotes(
  uid: string,
  maxItems: number = 200,
  asAdmin: boolean = false
): Promise<Record<string, StudentNote>> {
  const colPath = `users/${uid}/notes`;
  try {
    const baseRef = collection(db, 'users', uid, 'notes');
    const q = asAdmin
      ? query(baseRef, limit(maxItems))
      : query(baseRef, where('uid', '==', uid), limit(maxItems));
    const snap = await getDocs(q);
    const out: Record<string, StudentNote> = {};
    for (const d of snap.docs) {
      const data = d.data();
      const qid = String(data.questionId || d.id);
      if (!VALID_Q_IDS.has(qid)) continue;
      out[qid] = {
        questionId: qid,
        note: String(data.note || '').slice(0, 600),
        updatedAtMs: data.updatedAt ? toMs(data.updatedAt) : Date.now(),
      };
    }
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveStudentNote(
  uid: string,
  questionId: string,
  noteText: string
): Promise<StudentNote> {
  const safeQid = questionId.trim().slice(0, 32);
  const safeNote = noteText.trim().slice(0, 600);
  const docPath = `users/${uid}/notes/${safeQid}`;
  const docRef = doc(db, 'users', uid, 'notes', safeQid);
  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(docRef, {
        note: safeNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        uid,
        questionId: safeQid,
        note: safeNote,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
  return {
    questionId: safeQid,
    note: safeNote,
    updatedAtMs: Date.now(),
  };
}

export async function deleteStudentNote(uid: string, questionId: string): Promise<void> {
  const safeQid = questionId.trim().slice(0, 32);
  const docPath = `users/${uid}/notes/${safeQid}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'notes', safeQid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ==================== OPT-IN WEEKLY LEADERBOARD (PII-FREE) ====================

export async function fetchLeaderboard(maxItems: number = 50): Promise<LeaderboardEntry[]> {
  const colPath = 'leaderboard';
  try {
    const q = query(collection(db, 'leaderboard'), limit(maxItems));
    const snap = await getDocs(q);
    const items: LeaderboardEntry[] = snap.docs.map((d) => {
      const data = d.data();
      const rawExam = String(data.targetExam || '');
      const targetExam: TargetExam =
        rawExam === 'JEE Main' || rawExam === 'JEE Advanced' || rawExam === 'NEET'
          ? rawExam
          : '';
      return {
        uid: String(data.uid || d.id),
        nickname: String(data.nickname || 'Student').slice(0, 40),
        avatar: String(data.avatar || '').slice(0, 500),
        targetExam,
        safeMarks: Math.min(MAX_SAFE_MARKS, Math.max(0, Math.round(Number(data.safeMarks) || 0))),
        masteredCount: Math.min(MAX_TOTAL_QUESTIONS, Math.max(0, Math.round(Number(data.masteredCount) || 0))),
        streak: Math.min(3650, Math.max(0, Math.round(Number(data.streak) || 0))),
        weekKey: String(data.weekKey || '').slice(0, 16),
        weekSolved: Math.min(5000, Math.max(0, Math.round(Number(data.weekSolved) || 0))),
        updatedAtMs: data.updatedAt ? toMs(data.updatedAt) : undefined,
      };
    });
    return items.sort(
      (a, b) =>
        b.weekSolved - a.weekSolved ||
        b.safeMarks - a.safeMarks ||
        b.masteredCount - a.masteredCount
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function upsertLeaderboardEntry(
  uid: string,
  entry: Omit<LeaderboardEntry, 'uid' | 'updatedAtMs'>
): Promise<LeaderboardEntry> {
  const docPath = `leaderboard/${uid}`;
  const docRef = doc(db, 'leaderboard', uid);
  const safeExam: TargetExam =
    entry.targetExam === 'JEE Main' ||
    entry.targetExam === 'JEE Advanced' ||
    entry.targetExam === 'NEET'
      ? entry.targetExam
      : '';
  const cleanPayload = {
    nickname: (entry.nickname.trim() || 'Student').slice(0, 40),
    avatar: (entry.avatar || '').slice(0, 500),
    targetExam: safeExam,
    safeMarks: Math.min(MAX_SAFE_MARKS, Math.max(0, Math.round(entry.safeMarks))),
    masteredCount: Math.min(MAX_TOTAL_QUESTIONS, Math.max(0, Math.round(entry.masteredCount))),
    streak: Math.min(3650, Math.max(0, Math.round(entry.streak))),
    weekKey: (entry.weekKey.trim() || '2026-W01').slice(0, 16),
    weekSolved: Math.min(5000, Math.max(0, Math.round(entry.weekSolved))),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(docRef, cleanPayload);
    } else {
      await setDoc(docRef, {
        uid,
        ...cleanPayload,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }

  return {
    uid,
    nickname: cleanPayload.nickname,
    avatar: cleanPayload.avatar,
    targetExam: cleanPayload.targetExam,
    safeMarks: cleanPayload.safeMarks,
    masteredCount: cleanPayload.masteredCount,
    streak: cleanPayload.streak,
    weekKey: cleanPayload.weekKey,
    weekSolved: cleanPayload.weekSolved,
    updatedAtMs: Date.now(),
  };
}

export async function removeLeaderboardEntry(uid: string): Promise<void> {
  const docPath = `leaderboard/${uid}`;
  try {
    await deleteDoc(doc(db, 'leaderboard', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ==================== QUICK-RESUME INTERRUPTED SPRINT ====================

export function saveActiveSessionLocal(session: ActiveSession): void {
  try {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(serializeSession(session)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveSessionLocal(): ActiveSession | null {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    return deserializeSession(JSON.parse(raw), QUESTION_MAP);
  } catch {
    return null;
  }
}

export function clearActiveSessionLocal(): void {
  try {
    localStorage.removeItem(LOCAL_SESSION_KEY);
  } catch {
    // Ignore
  }
}

// ==================== DAILY 5-QUESTION WARMUP ====================

export function loadWarmupDoneDate(): string {
  try {
    return localStorage.getItem(LOCAL_WARMUP_KEY) || '';
  } catch {
    return '';
  }
}

export function saveWarmupDoneDate(dateKey: string): void {
  try {
    localStorage.setItem(LOCAL_WARMUP_KEY, dateKey);
  } catch {
    // Ignore
  }
}

// ==================== WEEKLY CHALLENGE & LIVE CUSTOM QUESTIONS ====================

const VALID_CH_ARRAY: ChapterId[] = [
  'kinetics',
  'mole',
  'atom',
  'thermo',
  'eqm',
  'solutions',
  'electro',
  'redox',
];

export const DEFAULT_WEEKLY_CHALLENGE: WeeklyChallenge = {
  title: 'Sunday Physical Chemistry Sprint',
  chapterIds: [...VALID_CH_ARRAY],
  questionCount: 15,
  timeLimitMin: 18,
  styleFilter: 'nta',
  active: false,
  note: '',
  updatedBy: '',
};

function isChapterId(val: unknown): val is ChapterId {
  return typeof val === 'string' && VALID_CH_IDS.has(val as ChapterId);
}

export async function fetchWeeklyChallenge(): Promise<WeeklyChallenge> {
  try {
    const snap = await getDoc(doc(db, 'admin_config', 'weekly_challenge'));
    if (!snap.exists()) return DEFAULT_WEEKLY_CHALLENGE;
    const data = snap.data();
    const rawChapters = Array.isArray(data.chapterIds) ? data.chapterIds : [];
    const chapterIds = rawChapters.filter(isChapterId);
    const rawStyle = String(data.styleFilter || 'all');
    const styleFilter: WeeklyChallenge['styleFilter'] =
      rawStyle === 'rapid' || rawStyle === 'nta' || rawStyle === 'numeric' ? rawStyle : 'all';
    return {
      title: String(data.title || DEFAULT_WEEKLY_CHALLENGE.title).slice(0, 100),
      chapterIds: chapterIds.length ? chapterIds : [...VALID_CH_ARRAY],
      questionCount: Math.min(60, Math.max(5, Math.round(Number(data.questionCount) || 15))),
      timeLimitMin: Math.min(180, Math.max(3, Math.round(Number(data.timeLimitMin) || 18))),
      styleFilter,
      active: Boolean(data.active),
      note: String(data.note || '').slice(0, 240),
      updatedBy: String(data.updatedBy || '').slice(0, 254),
      updatedAtMs: data.updatedAt ? toMs(data.updatedAt) : undefined,
    };
  } catch {
    return DEFAULT_WEEKLY_CHALLENGE;
  }
}

export async function saveWeeklyChallenge(
  adminEmail: string,
  payload: Omit<WeeklyChallenge, 'updatedBy' | 'updatedAtMs'>
): Promise<WeeklyChallenge> {
  const path = 'admin_config/weekly_challenge';
  const docRef = doc(db, 'admin_config', 'weekly_challenge');
  const cleanChapters = (payload.chapterIds || []).filter(isChapterId).slice(0, 7);
  const styleFilter: WeeklyChallenge['styleFilter'] =
    payload.styleFilter === 'rapid' ||
    payload.styleFilter === 'nta' ||
    payload.styleFilter === 'numeric'
      ? payload.styleFilter
      : 'all';
  const clean = {
    title: payload.title.trim().slice(0, 100) || 'Weekly Sprint Challenge',
    chapterIds: cleanChapters.length ? cleanChapters : [...VALID_CH_ARRAY],
    questionCount: Math.min(60, Math.max(5, Math.round(Number(payload.questionCount) || 15))),
    timeLimitMin: Math.min(180, Math.max(3, Math.round(Number(payload.timeLimitMin) || 18))),
    styleFilter,
    active: Boolean(payload.active),
    note: payload.note.trim().slice(0, 240),
    updatedBy: adminEmail.trim().slice(0, 254),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(docRef, clean);
    } else {
      await setDoc(docRef, clean);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    title: clean.title,
    chapterIds: clean.chapterIds,
    questionCount: clean.questionCount,
    timeLimitMin: clean.timeLimitMin,
    styleFilter: clean.styleFilter,
    active: clean.active,
    note: clean.note,
    updatedBy: clean.updatedBy,
    updatedAtMs: Date.now(),
  };
}

export function customDocToQuestion(id: string, data: Record<string, unknown>): Question {
  const safeCh: ChapterId = isChapterId(data.ch) ? data.ch : 'kinetics';
  const qType = data.qType === 'numeric' ? 'numeric' : 'mcq';
  const style = data.style === 'nta' ? 'nta' : 'rapid';
  const rawOpts = Array.isArray(data.opts)
    ? data.opts.map((o) => String(o || '').slice(0, 300))
    : [];
  const opts =
    qType === 'numeric'
      ? []
      : [rawOpts[0] || '', rawOpts[1] || '', rawOpts[2] || '', rawOpts[3] || ''];
  const ans = qType === 'numeric' ? 0 : Math.min(3, Math.max(0, Math.round(Number(data.ans) || 0)));
  const numericAns =
    qType === 'numeric' && data.numericAns !== null && Number.isFinite(Number(data.numericAns))
      ? Number(data.numericAns)
      : undefined;
  const numericTolerance =
    qType === 'numeric' &&
    data.numericTolerance !== null &&
    Number.isFinite(Number(data.numericTolerance))
      ? Math.max(0, Math.min(100, Number(data.numericTolerance)))
      : 0;
  return {
    id,
    ch: safeCh,
    box: String(data.box || 'Faculty Custom').slice(0, 100),
    style,
    ntaType: qType === 'numeric' ? 'Numerical' : style === 'nta' ? 'NTA Trap' : null,
    qType,
    numericAns,
    numericTolerance,
    isCustom: true,
    archived: Boolean(data.archived),
    ts: 0,
    tsLabel: 'Live',
    svg: null,
    q: String(data.q || '').slice(0, 1000),
    opts,
    ans,
    exp: String(data.exp || '').slice(0, 1200),
    redPen: String(data.redPen || '').slice(0, 400),
  };
}

export async function fetchCustomQuestions(): Promise<Question[]> {
  try {
    const q = query(collection(db, 'custom_questions'), limit(300));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) =>
      customDocToQuestion(d.id, d.data() as Record<string, unknown>)
    );
    registerCustomQuestionIds(items);
    return items.sort((a, b) => a.ch.localeCompare(b.ch) || a.id.localeCompare(b.id));
  } catch {
    return [];
  }
}

export async function saveCustomQuestion(
  adminEmail: string,
  input: CustomQuestionInput
): Promise<Question> {
  const safeId =
    input.id && /^[A-Za-z0-9_-]{3,40}$/.test(input.id)
      ? input.id
      : `CST-${Date.now().toString(36).toUpperCase().slice(-5)}${Math.random().toString(36).toUpperCase().slice(2, 5)}`;
  const path = `custom_questions/${safeId}`;
  const docRef = doc(db, 'custom_questions', safeId);
  const qType = input.qType === 'numeric' ? 'numeric' : 'mcq';
  const style = input.style === 'nta' ? 'nta' : 'rapid';
  const cleanOpts =
    qType === 'numeric'
      ? []
      : input.opts.slice(0, 4).map((o) => String(o || '').trim().slice(0, 300));
  const editableFields = {
    ch: isChapterId(input.ch) ? input.ch : 'kinetics',
    box: String(input.box || 'Faculty Custom').trim().slice(0, 100) || 'Faculty Custom',
    style,
    qType,
    q: String(input.q || '').trim().slice(0, 1000),
    opts: cleanOpts,
    ans: qType === 'numeric' ? 0 : Math.min(3, Math.max(0, Math.round(Number(input.ans) || 0))),
    numericAns: qType === 'numeric' ? Number(input.numericAns ?? 0) : null,
    numericTolerance:
      qType === 'numeric'
        ? Math.max(0, Math.min(100, Number(input.numericTolerance ?? 0)))
        : null,
    exp: String(input.exp || '').trim().slice(0, 1200),
    redPen: String(input.redPen || '').trim().slice(0, 400),
    archived: Boolean(input.archived),
    updatedAt: serverTimestamp(),
  };

  const fullPayload = {
    id: safeId,
    ...editableFields,
    createdBy: adminEmail.trim().slice(0, 254),
  };

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      await updateDoc(docRef, editableFields);
    } else {
      await setDoc(docRef, fullPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  const question = customDocToQuestion(safeId, fullPayload);
  registerCustomQuestionIds([question]);
  return question;
}

export async function deleteCustomQuestion(questionId: string): Promise<void> {
  const safeId = questionId.trim().slice(0, 40);
  const path = `custom_questions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'custom_questions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


