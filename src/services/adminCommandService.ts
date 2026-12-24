import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { CHAPTERS } from '../data/questionBank';
import type {
  AdminAnnouncement,
  AdminAuditLog,
  AdminIntervention,
  AssignedMock,
  BatchAssignment,
  BatchCatalogEntry,
  ChapterId,
  CustomSwitchboardEntry,
  ErrataReason,
  ErrataReport,
  ErrataStatus,
  FeatureFlags,
  InterventionStatus,
  MentorNote,
  MentorNoteCategory,
  MockTemplate,
  OwnerProfile,
  SubjectId,
  TargetExam,
} from '../types/grit';

const VALID_CHAPTERS = new Set<string>(CHAPTERS.map((c) => c.id));

function safeChapter(ch: string): ChapterId {
  return (VALID_CHAPTERS.has(ch) ? ch : 'kinetics') as ChapterId;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function toMs(val: unknown): number | undefined {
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
  return undefined;
}

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  labsEnabled: true,
  duelEnabled: true,
  localDemoEnabled: true,
  leaderboardEnabled: true,
  voiceReadoutEnabled: true,
  maintenanceMode: false,
  maintenanceMessage: '',
  updatedBy: '',
};

// ==================== AUDIT LOG ====================
export async function logAdminAction(
  actorEmail: string,
  action: string,
  targetType: string,
  targetId: string,
  summary: string
): Promise<void> {
  const id = makeDocId('log');
  try {
    await setDoc(doc(db, 'admin_audit_logs', id), {
      action: action.slice(0, 64),
      targetType: targetType.slice(0, 48),
      targetId: targetId.slice(0, 128),
      summary: summary.slice(0, 320),
      actorEmail: actorEmail.trim().slice(0, 254),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit log write
  }
}

export async function fetchAuditLogs(): Promise<AdminAuditLog[]> {
  try {
    const q = query(collection(db, 'admin_audit_logs'), orderBy('createdAt', 'desc'), limit(120));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        action: String(data.action || ''),
        targetType: String(data.targetType || ''),
        targetId: String(data.targetId || ''),
        summary: String(data.summary || ''),
        actorEmail: String(data.actorEmail || ''),
        createdAtMs: toMs(data.createdAt),
      };
    });
  } catch {
    return [];
  }
}

// ==================== FEATURE FLAGS ====================
export async function fetchFeatureFlags(): Promise<FeatureFlags> {
  try {
    const snap = await getDoc(doc(db, 'admin_config', 'feature_flags'));
    if (!snap.exists()) return DEFAULT_FEATURE_FLAGS;
    const data = snap.data();
    return {
      labsEnabled: typeof data.labsEnabled === 'boolean' ? data.labsEnabled : true,
      duelEnabled: typeof data.duelEnabled === 'boolean' ? data.duelEnabled : true,
      localDemoEnabled: typeof data.localDemoEnabled === 'boolean' ? data.localDemoEnabled : true,
      leaderboardEnabled: typeof data.leaderboardEnabled === 'boolean' ? data.leaderboardEnabled : true,
      voiceReadoutEnabled: typeof data.voiceReadoutEnabled === 'boolean' ? data.voiceReadoutEnabled : true,
      maintenanceMode: Boolean(data.maintenanceMode),
      maintenanceMessage: String(data.maintenanceMessage || '').slice(0, 240),
      updatedBy: String(data.updatedBy || ''),
      updatedAtMs: toMs(data.updatedAt),
    };
  } catch {
    return DEFAULT_FEATURE_FLAGS;
  }
}

export async function saveFeatureFlags(
  adminEmail: string,
  flags: Omit<FeatureFlags, 'updatedBy' | 'updatedAtMs'>
): Promise<FeatureFlags> {
  const ref = doc(db, 'admin_config', 'feature_flags');
  const payload = {
    labsEnabled: Boolean(flags.labsEnabled),
    duelEnabled: Boolean(flags.duelEnabled),
    localDemoEnabled: Boolean(flags.localDemoEnabled),
    leaderboardEnabled: Boolean(flags.leaderboardEnabled),
    voiceReadoutEnabled: Boolean(flags.voiceReadoutEnabled),
    maintenanceMode: Boolean(flags.maintenanceMode),
    maintenanceMessage: String(flags.maintenanceMessage || '').trim().slice(0, 240),
    updatedBy: adminEmail.trim().slice(0, 254),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
    await logAdminAction(adminEmail, 'UPDATE_FLAGS', 'feature_flags', 'feature_flags', 'Updated live feature toggles');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'admin_config/feature_flags');
  }
  return { ...flags, updatedBy: adminEmail, updatedAtMs: Date.now() };
}

// ==================== OWNER PROFILE ====================
export async function saveOwnerProfileDoc(
  adminEmail: string,
  owner: Omit<OwnerProfile, 'updatedBy' | 'updatedAtMs'>
): Promise<OwnerProfile> {
  const ref = doc(db, 'admin_config', 'owner');
  const payload = {
    name: String(owner.name || 'Kundan').trim().slice(0, 100) || 'Kundan',
    role: String(owner.role || '').trim().slice(0, 120),
    photo: String(owner.photo || '').slice(0, 150000),
    location: String(owner.location || '').trim().slice(0, 100),
    email: String(owner.email || adminEmail).trim().slice(0, 254),
    experience: String(owner.experience || '').trim().slice(0, 120),
    bio: String(owner.bio || '').trim().slice(0, 600),
    storyOrigin: String(owner.storyOrigin || '').trim().slice(0, 800),
    storyMethod: String(owner.storyMethod || '').trim().slice(0, 800),
    storyBuild: String(owner.storyBuild || '').trim().slice(0, 800),
    contactNote: String(owner.contactNote || '').trim().slice(0, 240),
    updatedBy: adminEmail.trim().slice(0, 254),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
    await logAdminAction(adminEmail, 'UPDATE_OWNER', 'owner', 'owner', `Updated public mentor profile (${payload.name})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'admin_config/owner');
  }
  return { ...payload, updatedAtMs: Date.now() };
}

// ==================== SCHEDULED ANNOUNCEMENTS ====================
export async function fetchAnnouncements(adminOnly = false): Promise<AdminAnnouncement[]> {
  try {
    const q = adminOnly
      ? query(collection(db, 'admin_announcements'), limit(80))
      : query(collection(db, 'admin_announcements'), where('active', '==', true), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          message: String(data.message || ''),
          severity: (['info', 'urgent', 'exam', 'maintenance'].includes(String(data.severity))
            ? data.severity
            : 'info') as AdminAnnouncement['severity'],
          targetBatch: String(data.targetBatch || ''),
          startAt: String(data.startAt || ''),
          endAt: String(data.endAt || ''),
          active: Boolean(data.active),
          createdBy: String(data.createdBy || ''),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch {
    return [];
  }
}

export async function saveAnnouncement(
  adminEmail: string,
  item: Omit<AdminAnnouncement, 'id' | 'createdBy' | 'updatedAtMs'> & { id?: string }
): Promise<AdminAnnouncement> {
  const id = item.id && /^[A-Za-z0-9_-]{3,64}$/.test(item.id) ? item.id : makeDocId('ann');
  const ref = doc(db, 'admin_announcements', id);
  const editable = {
    title: String(item.title || '').trim().slice(0, 100),
    message: String(item.message || '').trim().slice(0, 320),
    severity: item.severity,
    targetBatch: String(item.targetBatch || '').trim().toUpperCase().slice(0, 24),
    startAt: String(item.startAt || '').trim().slice(0, 16),
    endAt: String(item.endAt || '').trim().slice(0, 16),
    active: Boolean(item.active),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, editable);
    } else {
      await setDoc(ref, { ...editable, createdBy: adminEmail.trim().slice(0, 254) });
    }
    await logAdminAction(adminEmail, existing.exists() ? 'UPDATE_ANNOUNCEMENT' : 'CREATE_ANNOUNCEMENT', 'announcement', id, editable.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admin_announcements/${id}`);
  }
  return { ...editable, id, createdBy: adminEmail, updatedAtMs: Date.now() };
}

export async function deleteAnnouncement(adminEmail: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admin_announcements', id));
    await logAdminAction(adminEmail, 'DELETE_ANNOUNCEMENT', 'announcement', id, `Deleted announcement ${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admin_announcements/${id}`);
  }
}

// ==================== BATCH CATALOG & STUDENT BATCH ASSIGNMENT ====================
export async function fetchBatchCatalog(adminOnly = false): Promise<BatchCatalogEntry[]> {
  try {
    const q = adminOnly
      ? query(collection(db, 'batch_catalog'), limit(80))
      : query(collection(db, 'batch_catalog'), where('active', '==', true), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          code: String(data.code || d.id),
          name: String(data.name || ''),
          targetExam: (['', 'JEE Main', 'JEE Advanced', 'NEET'].includes(String(data.targetExam))
            ? data.targetExam
            : '') as TargetExam,
          weeklyGoal: Number(data.weeklyGoal || 150),
          mentorLabel: String(data.mentorLabel || ''),
          active: Boolean(data.active),
          updatedBy: String(data.updatedBy || ''),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => a.code.localeCompare(b.code));
  } catch {
    return [];
  }
}

export async function saveBatchCatalogEntry(
  adminEmail: string,
  entry: Omit<BatchCatalogEntry, 'id' | 'updatedBy' | 'updatedAtMs'>
): Promise<BatchCatalogEntry> {
  const code = String(entry.code || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
  const id = code;
  const ref = doc(db, 'batch_catalog', id);
  const editable = {
    name: String(entry.name || code).trim().slice(0, 80),
    targetExam: entry.targetExam,
    weeklyGoal: Math.min(2000, Math.max(10, Math.round(Number(entry.weeklyGoal) || 150))),
    mentorLabel: String(entry.mentorLabel || '').trim().slice(0, 60),
    active: Boolean(entry.active),
    updatedBy: adminEmail.trim().slice(0, 254),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, editable);
    } else {
      await setDoc(ref, { code, ...editable });
    }
    await logAdminAction(adminEmail, existing.exists() ? 'UPDATE_BATCH' : 'CREATE_BATCH', 'batch', code, `${editable.name} (${code})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `batch_catalog/${id}`);
  }
  return { id, code, ...editable, updatedAtMs: Date.now() };
}

export async function deleteBatchCatalogEntry(adminEmail: string, code: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'batch_catalog', code));
    await logAdminAction(adminEmail, 'DELETE_BATCH', 'batch', code, `Removed batch ${code}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `batch_catalog/${code}`);
  }
}

export async function assignStudentBatchCode(
  adminEmail: string,
  uid: string,
  currentDetails: Record<string, unknown>,
  batchCode: string
): Promise<void> {
  const cleanCode = batchCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
  const nextDetails = { ...currentDetails, batchCode: cleanCode };
  try {
    await updateDoc(doc(db, 'users', uid), {
      studentProfile: nextDetails,
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(adminEmail, 'ASSIGN_BATCH', 'student', uid, `Assigned batch ${cleanCode || 'UNASSIGNED'} to ${uid}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// ==================== PRIVATE ADMIN INTERVENTIONS ====================
export async function fetchAdminInterventions(): Promise<Record<string, AdminIntervention>> {
  try {
    const snap = await getDocs(query(collection(db, 'admin_interventions'), limit(200)));
    const map: Record<string, AdminIntervention> = {};
    for (const d of snap.docs) {
      const data = d.data();
      map[d.id] = {
        uid: d.id,
        status: (['needs_call', 'contacted', 'parent_informed', 'improving', 'resolved'].includes(String(data.status))
          ? data.status
          : 'needs_call') as InterventionStatus,
        followUpDate: String(data.followUpDate || ''),
        privateNote: String(data.privateNote || ''),
        updatedBy: String(data.updatedBy || ''),
        updatedAtMs: toMs(data.updatedAt),
      };
    }
    return map;
  } catch {
    return {};
  }
}

export async function saveAdminIntervention(
  adminEmail: string,
  item: Omit<AdminIntervention, 'updatedBy' | 'updatedAtMs'>
): Promise<AdminIntervention> {
  const ref = doc(db, 'admin_interventions', item.uid);
  const editable = {
    status: item.status,
    followUpDate: String(item.followUpDate || '').trim().slice(0, 16),
    privateNote: String(item.privateNote || '').trim().slice(0, 600),
    updatedBy: adminEmail.trim().slice(0, 254),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, editable);
    } else {
      await setDoc(ref, { uid: item.uid, ...editable });
    }
    await logAdminAction(adminEmail, 'UPDATE_INTERVENTION', 'student', item.uid, `Intervention status: ${editable.status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admin_interventions/${item.uid}`);
  }
  return { uid: item.uid, ...editable, updatedAtMs: Date.now() };
}

// ==================== MENTOR NOTES (1:1 & BATCH BROADCAST) ====================
export async function fetchStudentMentorNotes(uid: string): Promise<MentorNote[]> {
  try {
    const q = query(collection(db, 'users', uid, 'mentor_notes'), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid,
          authorEmail: String(data.authorEmail || ''),
          title: String(data.title || ''),
          body: String(data.body || ''),
          category: (['praise', 'action', 'reminder'].includes(String(data.category))
            ? data.category
            : 'reminder') as MentorNoteCategory,
          batchBroadcastId: String(data.batchBroadcastId || ''),
          readByStudent: Boolean(data.readByStudent),
          createdAtMs: toMs(data.createdAt),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export async function sendMentorNote(
  adminEmail: string,
  uid: string,
  note: { title: string; body: string; category: MentorNoteCategory; batchBroadcastId?: string }
): Promise<MentorNote> {
  const id = makeDocId('mn');
  const path = `users/${uid}/mentor_notes/${id}`;
  const payload = {
    uid,
    authorEmail: adminEmail.trim().slice(0, 254),
    title: String(note.title || '').trim().slice(0, 100),
    body: String(note.body || '').trim().slice(0, 600),
    category: note.category,
    batchBroadcastId: String(note.batchBroadcastId || '').slice(0, 64),
    readByStudent: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'mentor_notes', id), payload);
    if (!note.batchBroadcastId) {
      await logAdminAction(adminEmail, 'SEND_MENTOR_NOTE', 'student', uid, `Sent note: ${payload.title}`);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  return {
    id,
    uid,
    authorEmail: payload.authorEmail,
    title: payload.title,
    body: payload.body,
    category: payload.category,
    batchBroadcastId: payload.batchBroadcastId,
    readByStudent: false,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
  };
}

export async function markMentorNoteRead(uid: string, noteId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'mentor_notes', noteId), {
      readByStudent: true,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Soft fail
  }
}

export async function deleteMentorNote(adminEmail: string, uid: string, noteId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'mentor_notes', noteId));
    await logAdminAction(adminEmail, 'DELETE_MENTOR_NOTE', 'student', uid, `Deleted mentor note ${noteId}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/mentor_notes/${noteId}`);
  }
}

// ==================== CUSTOM SWITCHBOARD / DIAGRAMS ====================
export async function fetchCustomSwitchboard(adminOnly = false): Promise<CustomSwitchboardEntry[]> {
  try {
    const q = adminOnly
      ? query(collection(db, 'custom_switchboard'), limit(200))
      : query(collection(db, 'custom_switchboard'), where('active', '==', true), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          branch: (['physical', 'inorganic', 'organic'].includes(String(data.branch))
            ? data.branch
            : 'physical') as SubjectId,
          chapterId: safeChapter(String(data.chapterId || 'kinetics')),
          title: String(data.title || ''),
          formula: String(data.formula || ''),
          trap: String(data.trap || ''),
          visualKind: (['reaction', 'trend', 'curve', 'exception'].includes(String(data.visualKind))
            ? data.visualKind
            : 'exception') as CustomSwitchboardEntry['visualKind'],
          tags: Array.isArray(data.tags) ? data.tags.slice(0, 10).map(String) : [],
          active: Boolean(data.active),
          createdBy: String(data.createdBy || ''),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch {
    return [];
  }
}

export async function saveCustomSwitchboardEntry(
  adminEmail: string,
  entry: Omit<CustomSwitchboardEntry, 'id' | 'createdBy' | 'updatedAtMs'> & { id?: string }
): Promise<CustomSwitchboardEntry> {
  const id = entry.id && /^[A-Za-z0-9_-]{3,64}$/.test(entry.id) ? entry.id : makeDocId('sw');
  const ref = doc(db, 'custom_switchboard', id);
  const editable = {
    branch: entry.branch,
    chapterId: safeChapter(entry.chapterId),
    title: String(entry.title || '').trim().slice(0, 120),
    formula: String(entry.formula || '').trim().slice(0, 300),
    trap: String(entry.trap || '').trim().slice(0, 400),
    visualKind: entry.visualKind,
    tags: entry.tags.map((t) => t.trim().slice(0, 24)).filter(Boolean).slice(0, 10),
    active: Boolean(entry.active),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, editable);
    } else {
      await setDoc(ref, { ...editable, createdBy: adminEmail.trim().slice(0, 254) });
    }
    await logAdminAction(adminEmail, existing.exists() ? 'UPDATE_SWITCHBOARD' : 'CREATE_SWITCHBOARD', 'switchboard', id, editable.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `custom_switchboard/${id}`);
  }
  return { ...editable, id, createdBy: adminEmail, updatedAtMs: Date.now() };
}

export async function deleteCustomSwitchboardEntry(adminEmail: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'custom_switchboard', id));
    await logAdminAction(adminEmail, 'DELETE_SWITCHBOARD', 'switchboard', id, `Deleted switchboard ${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `custom_switchboard/${id}`);
  }
}

// ==================== ERRATA REPORTS ====================
export async function submitErrataReport(params: {
  uid: string;
  email: string;
  questionId: string;
  chapterId: ChapterId;
  reason: ErrataReason;
  message: string;
}): Promise<ErrataReport> {
  const id = makeDocId('err');
  const payload = {
    questionId: params.questionId.trim().slice(0, 40),
    chapterId: safeChapter(params.chapterId),
    reason: params.reason,
    message: params.message.trim().slice(0, 500),
    status: 'open' as ErrataStatus,
    reportedByUid: params.uid,
    reportedByEmail: params.email.trim().slice(0, 254),
    adminNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'errata_reports', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `errata_reports/${id}`);
  }
  return { ...payload, id, createdAtMs: Date.now(), updatedAtMs: Date.now() };
}

export async function fetchAllErrataReports(): Promise<ErrataReport[]> {
  try {
    const snap = await getDocs(query(collection(db, 'errata_reports'), limit(200)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          questionId: String(data.questionId || ''),
          chapterId: safeChapter(String(data.chapterId || 'kinetics')),
          reason: (['typo', 'wrong_answer', 'formula', 'diagram', 'other'].includes(String(data.reason))
            ? data.reason
            : 'typo') as ErrataReason,
          message: String(data.message || ''),
          status: (['open', 'resolved', 'dismissed'].includes(String(data.status))
            ? data.status
            : 'open') as ErrataStatus,
          reportedByUid: String(data.reportedByUid || ''),
          reportedByEmail: String(data.reportedByEmail || ''),
          adminNote: String(data.adminNote || ''),
          createdAtMs: toMs(data.createdAt),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  } catch {
    return [];
  }
}

export async function updateErrataStatus(
  adminEmail: string,
  id: string,
  status: ErrataStatus,
  adminNote: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'errata_reports', id), {
      status,
      adminNote: adminNote.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
    await logAdminAction(adminEmail, 'RESOLVE_ERRATA', 'errata', id, `Marked errata ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `errata_reports/${id}`);
  }
}

// ==================== MOCK TEMPLATES, ASSIGNED MOCKS & HW SPRINTS ====================
export async function fetchMockTemplates(): Promise<MockTemplate[]> {
  try {
    const snap = await getDocs(query(collection(db, 'mock_templates'), limit(80)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          chapterIds: Array.isArray(data.chapterIds)
            ? data.chapterIds.map((c) => safeChapter(String(c)))
            : (['kinetics'] as ChapterId[]),
          questionCount: Number(data.questionCount || 20),
          timeLimitMin: Number(data.timeLimitMin || 30),
          styleFilter: (['all', 'rapid', 'nta', 'numeric'].includes(String(data.styleFilter))
            ? data.styleFilter
            : 'all') as MockTemplate['styleFilter'],
          difficultyMix: (['balanced', 'rapid_heavy', 'trap_heavy'].includes(String(data.difficultyMix))
            ? data.difficultyMix
            : 'balanced') as MockTemplate['difficultyMix'],
          notes: String(data.notes || ''),
          updatedBy: String(data.updatedBy || ''),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch {
    return [];
  }
}

export async function saveMockTemplate(
  adminEmail: string,
  tpl: Omit<MockTemplate, 'id' | 'updatedBy' | 'updatedAtMs'> & { id?: string }
): Promise<MockTemplate> {
  const id = tpl.id && /^[A-Za-z0-9_-]{3,64}$/.test(tpl.id) ? tpl.id : makeDocId('tpl');
  const ref = doc(db, 'mock_templates', id);
  const editable = {
    title: String(tpl.title || '').trim().slice(0, 100),
    chapterIds: tpl.chapterIds.slice(0, 23).map(safeChapter),
    questionCount: Math.min(100, Math.max(5, Math.round(Number(tpl.questionCount) || 20))),
    timeLimitMin: Math.min(180, Math.max(3, Math.round(Number(tpl.timeLimitMin) || 30))),
    styleFilter: tpl.styleFilter,
    difficultyMix: tpl.difficultyMix,
    notes: String(tpl.notes || '').trim().slice(0, 240),
    updatedBy: adminEmail.trim().slice(0, 254),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, editable);
    } else {
      await setDoc(ref, editable);
    }
    await logAdminAction(adminEmail, 'SAVE_BLUEPRINT', 'mock_template', id, editable.title);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `mock_templates/${id}`);
  }
  return { ...editable, id, updatedAtMs: Date.now() };
}

export async function deleteMockTemplate(adminEmail: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mock_templates', id));
    await logAdminAction(adminEmail, 'DELETE_BLUEPRINT', 'mock_template', id, `Deleted blueprint ${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mock_templates/${id}`);
  }
}

export async function fetchAssignedMocks(adminOnly = false): Promise<AssignedMock[]> {
  try {
    const q = adminOnly
      ? query(collection(db, 'assigned_mocks'), limit(80))
      : query(collection(db, 'assigned_mocks'), where('active', '==', true), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          chapterIds: Array.isArray(data.chapterIds)
            ? data.chapterIds.map((c) => safeChapter(String(c)))
            : (['kinetics'] as ChapterId[]),
          questionCount: Number(data.questionCount || 20),
          timeLimitMin: Number(data.timeLimitMin || 30),
          styleFilter: (['all', 'rapid', 'nta', 'numeric'].includes(String(data.styleFilter))
            ? data.styleFilter
            : 'all') as AssignedMock['styleFilter'],
          targetBatch: String(data.targetBatch || ''),
          dueDate: String(data.dueDate || ''),
          note: String(data.note || ''),
          active: Boolean(data.active),
          createdBy: String(data.createdBy || ''),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch {
    return [];
  }
}

export async function saveAssignedMock(
  adminEmail: string,
  mock: Omit<AssignedMock, 'id' | 'createdBy' | 'updatedAtMs'> & { id?: string }
): Promise<AssignedMock> {
  const id = mock.id && /^[A-Za-z0-9_-]{3,64}$/.test(mock.id) ? mock.id : makeDocId('mock');
  const ref = doc(db, 'assigned_mocks', id);
  const editable = {
    title: String(mock.title || '').trim().slice(0, 100),
    chapterIds: mock.chapterIds.slice(0, 23).map(safeChapter),
    questionCount: Math.min(100, Math.max(5, Math.round(Number(mock.questionCount) || 20))),
    timeLimitMin: Math.min(180, Math.max(3, Math.round(Number(mock.timeLimitMin) || 30))),
    styleFilter: mock.styleFilter,
    targetBatch: String(mock.targetBatch || '').trim().toUpperCase().slice(0, 24),
    dueDate: String(mock.dueDate || '').trim().slice(0, 16),
    note: String(mock.note || '').trim().slice(0, 240),
    active: Boolean(mock.active),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, editable);
    } else {
      await setDoc(ref, { ...editable, createdBy: adminEmail.trim().slice(0, 254) });
    }
    await logAdminAction(adminEmail, 'ASSIGN_MOCK', 'assigned_mock', id, `${editable.title} → ${editable.targetBatch || 'ALL'}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `assigned_mocks/${id}`);
  }
  return { ...editable, id, createdBy: adminEmail, updatedAtMs: Date.now() };
}

export async function deleteAssignedMock(adminEmail: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'assigned_mocks', id));
    await logAdminAction(adminEmail, 'DELETE_MOCK', 'assigned_mock', id, `Removed assigned mock ${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `assigned_mocks/${id}`);
  }
}

export async function fetchBatchAssignments(adminOnly = false): Promise<BatchAssignment[]> {
  try {
    const q = adminOnly
      ? query(collection(db, 'batch_assignments'), limit(80))
      : query(collection(db, 'batch_assignments'), where('active', '==', true), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          targetBatch: String(data.targetBatch || ''),
          goalQuestions: Number(data.goalQuestions || 50),
          targetChapterIds: Array.isArray(data.targetChapterIds)
            ? data.targetChapterIds.slice(0, 23).map((c) => safeChapter(String(c)))
            : [],
          dueDate: String(data.dueDate || ''),
          note: String(data.note || ''),
          active: Boolean(data.active),
          createdBy: String(data.createdBy || ''),
          updatedAtMs: toMs(data.updatedAt),
        };
      })
      .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0));
  } catch {
    return [];
  }
}

export async function saveBatchAssignment(
  adminEmail: string,
  hw: Omit<BatchAssignment, 'id' | 'createdBy' | 'updatedAtMs'> & { id?: string }
): Promise<BatchAssignment> {
  const id = hw.id && /^[A-Za-z0-9_-]{3,64}$/.test(hw.id) ? hw.id : makeDocId('hw');
  const ref = doc(db, 'batch_assignments', id);
  const editable = {
    title: String(hw.title || '').trim().slice(0, 100),
    targetBatch: String(hw.targetBatch || '').trim().toUpperCase().slice(0, 24),
    goalQuestions: Math.min(1000, Math.max(5, Math.round(Number(hw.goalQuestions) || 50))),
    targetChapterIds: hw.targetChapterIds.slice(0, 23).map(safeChapter),
    dueDate: String(hw.dueDate || '').trim().slice(0, 16),
    note: String(hw.note || '').trim().slice(0, 240),
    active: Boolean(hw.active),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, editable);
    } else {
      await setDoc(ref, { ...editable, createdBy: adminEmail.trim().slice(0, 254) });
    }
    await logAdminAction(adminEmail, 'ASSIGN_HOMEWORK', 'batch_assignment', id, `${editable.title} (${editable.goalQuestions}Q)`);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `batch_assignments/${id}`);
  }
  return { ...editable, id, createdBy: adminEmail, updatedAtMs: Date.now() };
}

export async function deleteBatchAssignment(adminEmail: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'batch_assignments', id));
    await logAdminAction(adminEmail, 'DELETE_HOMEWORK', 'batch_assignment', id, `Removed homework sprint ${id}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `batch_assignments/${id}`);
  }
}
