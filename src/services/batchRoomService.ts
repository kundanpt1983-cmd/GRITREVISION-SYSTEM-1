/**
 * Real-time Live Multi-Student Batch Quiz Room backed by Cloud Firestore `batch_rooms`.
 * Uses atomic transactions and `onSnapshot` so teachers/hosts can run synchronized
 * live quizzes for up to 30+ students behind preview proxies without WebSockets.
 */

import {
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { BatchPlayer, BatchRoom, ChapterId, Question } from '../types/grit';
import { shuffleArray } from '../utils/gritLogic';
import { generateRoomCode, normalizeRoomCode } from '../utils/labLogic';

const COLLECTION = 'batch_rooms';

function sanitizeName(name: string): string {
  return (name || 'Student').trim().slice(0, 32) || 'Student';
}

function makePlayer(uid: string, name: string, avatar: string): BatchPlayer {
  return {
    uid,
    name: sanitizeName(name),
    avatar: (avatar || '').slice(0, 400),
    score: 0,
    correct: 0,
    answered: 0,
    picks: {},
  };
}

export async function createBatchRoom(params: {
  hostUid: string;
  hostName: string;
  hostAvatar: string;
  title: string;
  chapterId: ChapterId | 'all';
  questionCount: number;
  timePerQSec: number;
  pool: Question[];
}): Promise<BatchRoom> {
  const code = generateRoomCode(6);
  const filtered = params.pool.filter(
    (q) =>
      q.qType !== 'numeric' &&
      q.opts.length === 4 &&
      (params.chapterId === 'all' || q.ch === params.chapterId)
  );
  const picked = shuffleArray(filtered).slice(0, Math.min(20, Math.max(3, params.questionCount)));
  if (picked.length < 3) {
    throw new Error('Not enough MCQ questions for this batch quiz.');
  }

  const data = {
    code,
    title: (params.title.trim() || 'Live Batch Quiz').slice(0, 64),
    status: 'waiting' as const,
    hostUid: params.hostUid,
    hostName: sanitizeName(params.hostName),
    chapterId: params.chapterId,
    questionIds: picked.map((q) => q.id),
    currentIdx: 0,
    timePerQSec: Math.max(15, Math.min(90, params.timePerQSec)),
    players: {
      [params.hostUid]: makePlayer(params.hostUid, params.hostName, params.hostAvatar),
    },
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, COLLECTION, code), data);
  return { ...data, updatedAtMs: Date.now() };
}

export async function joinBatchRoom(params: {
  code: string;
  uid: string;
  name: string;
  avatar: string;
}): Promise<BatchRoom> {
  const cleanCode = normalizeRoomCode(params.code);
  if (cleanCode.length !== 6) throw new Error('Enter a valid 6-character batch room code.');
  const ref = doc(db, COLLECTION, cleanCode);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error(`Batch room ${cleanCode} was not found.`);
    const data = snap.data() as Omit<BatchRoom, 'updatedAtMs'>;
    const players = { ...(data.players ?? {}) };
    if (!players[params.uid]) {
      if (Object.keys(players).length >= 50) {
        throw new Error('This batch room has reached its 50-student limit.');
      }
      players[params.uid] = makePlayer(params.uid, params.name, params.avatar);
      tx.update(ref, { players, updatedAt: serverTimestamp() });
    }
    return { ...data, players, updatedAtMs: Date.now() };
  });
}

export async function advanceBatchRoom(
  code: string,
  action: 'start' | 'next' | 'finish',
  totalQuestions: number,
  currentIdx: number
): Promise<void> {
  const ref = doc(db, COLLECTION, normalizeRoomCode(code));
  if (action === 'start') {
    await updateDoc(ref, { status: 'active', currentIdx: 0, updatedAt: serverTimestamp() });
  } else if (action === 'next') {
    const nextIdx = currentIdx + 1;
    if (nextIdx >= totalQuestions) {
      await updateDoc(ref, { status: 'finished', updatedAt: serverTimestamp() });
    } else {
      await updateDoc(ref, { currentIdx: nextIdx, updatedAt: serverTimestamp() });
    }
  } else {
    await updateDoc(ref, { status: 'finished', updatedAt: serverTimestamp() });
  }
}

export async function submitBatchAnswer(params: {
  code: string;
  uid: string;
  questionId: string;
  pickedIdx: number;
  correctIdx: number;
}): Promise<void> {
  const ref = doc(db, COLLECTION, normalizeRoomCode(params.code));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const data = snap.data() as Omit<BatchRoom, 'updatedAtMs'>;
    if (data.status !== 'active') return;
    const player = data.players?.[params.uid];
    if (!player) return;
    if (player.picks?.[params.questionId] !== undefined) return; // idempotent

    const isRight = params.pickedIdx === params.correctIdx;
    const updatedPlayer: BatchPlayer = {
      ...player,
      score: player.score + (isRight ? 4 : -1),
      correct: player.correct + (isRight ? 1 : 0),
      answered: player.answered + 1,
      picks: { ...(player.picks ?? {}), [params.questionId]: params.pickedIdx },
    };

    tx.update(ref, {
      [`players.${params.uid}`]: updatedPlayer,
      updatedAt: serverTimestamp(),
    });
  });
}

export function subscribeBatchRoom(
  code: string,
  onData: (room: BatchRoom | null) => void
): Unsubscribe {
  const ref = doc(db, COLLECTION, normalizeRoomCode(code));
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data() as Omit<BatchRoom, 'updatedAtMs'> & {
        updatedAt?: { toMillis?: () => number };
      };
      onData({ ...d, updatedAtMs: d.updatedAt?.toMillis?.() ?? Date.now() });
    },
    () => onData(null)
  );
}
