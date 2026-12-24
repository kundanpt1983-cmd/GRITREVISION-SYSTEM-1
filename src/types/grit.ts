/**
 * Shared TypeScript types for GRIT Revision System
 */

export type SubjectId = 'physical' | 'inorganic' | 'organic';

export type ChapterId =
  | 'kinetics'
  | 'mole'
  | 'atom'
  | 'thermo'
  | 'eqm'
  | 'solutions'
  | 'electro'
  | 'redox'
  | 'periodic'
  | 'bonding'
  | 'dfblock'
  | 'coordination'
  | 'pblock'
  | 'poc'
  | 'nm'
  | 'is'
  | 'goc'
  | 'hc'
  | 'hh'
  | 'ape'
  | 'akc'
  | 'am'
  | 'bio';

export interface ChapterMeta {
  id: ChapterId;
  name: string;
  short: string;
  videoId: string;
  dur: string;
  accent: string;
  subject?: SubjectId;
  desc?: string;
}

export type QuestionStyle = 'rapid' | 'nta';

export interface Question {
  id: string;
  ch: ChapterId;
  box: string;
  style: QuestionStyle;
  ntaType: string | null;
  qType?: 'mcq' | 'numeric' | 'assertion' | 'match';
  assertionText?: string;
  reasonText?: string;
  matchLeft?: string[];
  matchRight?: string[];
  numericAns?: number;
  numericTolerance?: number;
  isCustom?: boolean;
  archived?: boolean;
  ts: number;
  tsLabel: string;
  svg: string | null;
  q: string;
  opts: string[];
  ans: number;
  exp: string;
  redPen: string;
}

export interface MasteredEntry {
  ts: number;
  lvl: number;
}

export interface WeakEntry {
  streak: number;
  tag: string;
  ts: number;
}

export interface ChapterHistoryEntry {
  acc: number;
  right: number;
  total: number;
  jee: number;
  ts: number;
}

export interface StudentProgress {
  mastered: Record<string, MasteredEntry>;
  weak: Record<string, WeakEntry>;
  history: Record<string, ChapterHistoryEntry>;
}

export type ExamMode = 'instant' | 'blind';
export type QuestionFilter = 'all' | 'rapid' | 'nta';

export type StudentClass = '' | '11th' | '12th' | 'Dropper';
export type TargetExam = '' | 'JEE Main' | 'JEE Advanced' | 'NEET';

export interface StudentDetails {
  nickname: string;
  studentClass: StudentClass;
  targetExam: TargetExam;
  attemptYear: string;
  attemptSession: string;
  examDate: string; // YYYY-MM-DD
  coaching: string;
  dailyGoal: number; // 5..200
  targetScore: number; // 4..92
  bio: string;
  batchCode?: string;
}

export interface StudyStreak {
  current: number;
  longest: number;
  lastActiveDate: string; // YYYY-MM-DD
  todayCount: number;
  todayDate: string; // YYYY-MM-DD
}

export interface StudentPreferences {
  darkMode: boolean;
  autoNext: boolean;
  hideScore: boolean;
  soundEnabled: boolean;
  examMode: ExamMode;
  qFontSize: number;
}

export interface StudentStats {
  masteredCount: number;
  weakCount: number;
  dueCount: number;
  totalSprints: number;
  safeMarks: number;
}

export interface StudentProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  autoBackup: boolean;
  profileCompleted: boolean;
  studentProfile: StudentDetails;
  streak: StudyStreak;
  preferences: StudentPreferences;
  stats: StudentStats;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface AdminConfig {
  announcement: string;
  showAnnouncement: boolean;
  defaultExamDate: string;
  defaultDailyGoal: number;
  updatedBy: string;
  updatedAtMs?: number;
}

export interface WeeklyChallenge {
  title: string;
  chapterIds: ChapterId[];
  questionCount: number;
  timeLimitMin: number;
  styleFilter: QuestionFilter | 'numeric';
  active: boolean;
  note: string;
  updatedBy: string;
  updatedAtMs?: number;
}

export interface CustomQuestionInput {
  id: string;
  ch: ChapterId;
  box: string;
  style: QuestionStyle;
  qType: 'mcq' | 'numeric';
  q: string;
  opts: string[];
  ans: number;
  numericAns: number | null;
  numericTolerance: number | null;
  exp: string;
  redPen: string;
  archived?: boolean;
}

export interface OwnerProfile {
  name: string;
  role: string;
  photo: string;
  location: string;
  email: string;
  experience: string;
  bio: string;
  storyOrigin: string;
  storyMethod: string;
  storyBuild: string;
  contactNote: string;
  updatedBy: string;
  updatedAtMs?: number;
}

export type ConfidenceLevel = 'low' | 'med' | 'high';

export interface AnswerRecord {
  chosen: number;
  numericInput?: string;
  correct: boolean;
  timeSec: number;
  slow: boolean;
  tag: string | null;
  streakMsg: string;
  confidence?: ConfidenceLevel;
}

export interface SprintRecord {
  id?: string;
  uid: string;
  title: string;
  modeId: string;
  blind: boolean;
  total: number;
  right: number;
  wrong: number;
  skipped: number;
  slowCount: number;
  jeeScore: number;
  maxScore: number;
  accuracy: number;
  avgPaceSec: number;
  completedAt: unknown;
  completedAtMs?: number;
}

export type BackupReason =
  | 'manual'
  | 'auto_sprint'
  | 'pre_restore'
  | 'pre_reset'
  | 'import';

export interface BackupSnapshot {
  id?: string;
  uid: string;
  label: string;
  reason: BackupReason;
  masteredCount: number;
  weakCount: number;
  safeMarks: number;
  snapshot: StudentProgress;
  createdAt: unknown;
  createdAtMs?: number;
}

export interface ActiveSession {
  title: string;
  modeId: string;
  blind: boolean;
  adaptive?: boolean;
  adaptiveLevel?: 'easy' | 'medium' | 'hard';
  adaptiveStreak?: number;
  questions: Question[];
  idx: number;
  answers: Record<string, AnswerRecord>;
  skipped: Set<string>;
  flagged: Set<string>;
  eliminated: Record<string, Set<number>>;
  remainingSec: number;
  qStartMs: number;
  paceLeft: number;
}

export interface StudentNote {
  questionId: string;
  note: string;
  updatedAtMs: number;
}

export interface LeaderboardEntry {
  uid: string;
  nickname: string;
  avatar: string;
  targetExam: TargetExam;
  safeMarks: number;
  masteredCount: number;
  streak: number;
  weekKey: string;
  weekSolved: number;
  updatedAtMs?: number;
}

export interface SerializedSession {
  title: string;
  modeId: string;
  blind: boolean;
  adaptive?: boolean;
  adaptiveLevel?: 'easy' | 'medium' | 'hard';
  adaptiveStreak?: number;
  questionIds: string[];
  idx: number;
  answers: Record<string, AnswerRecord>;
  skipped: string[];
  flagged: string[];
  eliminated: Record<string, number[]>;
  remainingSec: number;
  savedAtMs: number;
}

export type DuelStatus = 'waiting' | 'active' | 'finished';

export interface DuelPlayer {
  uid: string;
  name: string;
  avatar: string;
  score: number;
  correct: number;
  answered: number;
  totalTimeSec: number;
  finished: boolean;
  picks: Record<string, number>;
}

export interface DuelRoom {
  code: string;
  status: DuelStatus;
  hostUid: string;
  guestUid: string | null;
  chapterId: ChapterId | 'all';
  questionIds: string[];
  timePerQSec: number;
  startedAtMs: number | null;
  players: Record<string, DuelPlayer>;
  updatedAtMs?: number;
}

export type BatchRoomStatus = 'waiting' | 'active' | 'finished';

export interface BatchPlayer {
  uid: string;
  name: string;
  avatar: string;
  score: number;
  correct: number;
  answered: number;
  picks: Record<string, number>;
}

export interface BatchRoom {
  code: string;
  title: string;
  status: BatchRoomStatus;
  hostUid: string;
  hostName: string;
  chapterId: ChapterId | 'all';
  questionIds: string[];
  currentIdx: number;
  timePerQSec: number;
  players: Record<string, BatchPlayer>;
  updatedAtMs?: number;
}

export type UiLang = 'en' | 'hi';

export type AppView =
  | 'hub'
  | 'quiz'
  | 'redpen'
  | 'results'
  | 'backups'
  | 'profile'
  | 'admin'
  | 'about'
  | 'insights'
  | 'labs'
  | 'duel';
export type SyncState = 'idle' | 'syncing' | 'synced' | 'error' | 'local';

// ==================== ADMIN COMMAND CENTER TYPES ====================

export interface FeatureFlags {
  labsEnabled: boolean;
  duelEnabled: boolean;
  localDemoEnabled: boolean;
  leaderboardEnabled: boolean;
  voiceReadoutEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  updatedBy: string;
  updatedAtMs?: number;
}

export type AnnouncementSeverity = 'info' | 'urgent' | 'exam' | 'maintenance';

export interface AdminAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: AnnouncementSeverity;
  targetBatch: string; // '' or 'ALL' for global
  startAt: string; // YYYY-MM-DD or ''
  endAt: string; // YYYY-MM-DD or ''
  active: boolean;
  createdBy: string;
  updatedAtMs?: number;
}

export interface BatchCatalogEntry {
  id: string;
  code: string;
  name: string;
  targetExam: TargetExam;
  weeklyGoal: number;
  mentorLabel: string;
  active: boolean;
  updatedBy: string;
  updatedAtMs?: number;
}

export type InterventionStatus =
  | 'needs_call'
  | 'contacted'
  | 'parent_informed'
  | 'improving'
  | 'resolved';

export interface AdminIntervention {
  uid: string;
  status: InterventionStatus;
  followUpDate: string;
  privateNote: string;
  updatedBy: string;
  updatedAtMs?: number;
}

export type MentorNoteCategory = 'praise' | 'action' | 'reminder';

export interface MentorNote {
  id: string;
  uid: string;
  authorEmail: string;
  title: string;
  body: string;
  category: MentorNoteCategory;
  batchBroadcastId: string;
  readByStudent: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type SwitchboardVisualKind = 'reaction' | 'trend' | 'curve' | 'exception';

export interface CustomSwitchboardEntry {
  id: string;
  branch: SubjectId;
  chapterId: ChapterId;
  title: string;
  formula: string;
  trap: string;
  visualKind: SwitchboardVisualKind;
  tags: string[];
  active: boolean;
  createdBy: string;
  updatedAtMs?: number;
}

export type ErrataReason = 'typo' | 'wrong_answer' | 'formula' | 'diagram' | 'other';
export type ErrataStatus = 'open' | 'resolved' | 'dismissed';

export interface ErrataReport {
  id: string;
  questionId: string;
  chapterId: ChapterId;
  reason: ErrataReason;
  message: string;
  status: ErrataStatus;
  reportedByUid: string;
  reportedByEmail: string;
  adminNote: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export type DifficultyMix = 'balanced' | 'rapid_heavy' | 'trap_heavy';

export interface MockTemplate {
  id: string;
  title: string;
  chapterIds: ChapterId[];
  questionCount: number;
  timeLimitMin: number;
  styleFilter: QuestionFilter | 'numeric';
  difficultyMix: DifficultyMix;
  notes: string;
  updatedBy: string;
  updatedAtMs?: number;
}

export interface AssignedMock {
  id: string;
  title: string;
  chapterIds: ChapterId[];
  questionCount: number;
  timeLimitMin: number;
  styleFilter: QuestionFilter | 'numeric';
  targetBatch: string;
  dueDate: string;
  note: string;
  active: boolean;
  createdBy: string;
  updatedAtMs?: number;
}

export interface BatchAssignment {
  id: string;
  title: string;
  targetBatch: string;
  goalQuestions: number;
  targetChapterIds: ChapterId[];
  dueDate: string;
  note: string;
  active: boolean;
  createdBy: string;
  updatedAtMs?: number;
}

export interface AdminAuditLog {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  actorEmail: string;
  createdAtMs?: number;
}

export interface AdminBackupPayload {
  schemaVersion: number;
  exportedAt: string;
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
  customQuestions: CustomQuestionInput[];
  customSwitchboard: CustomSwitchboardEntry[];
  errataReports: ErrataReport[];
  rosterSummaries: Array<{
    uid: string;
    displayName: string;
    email: string;
    batchCode: string;
    targetExam: string;
    studentClass: string;
    safeMarks: number;
    masteredCount: number;
    weakCount: number;
    streakCurrent: number;
    totalSprints: number;
    lastActiveDate: string;
  }>;
}
