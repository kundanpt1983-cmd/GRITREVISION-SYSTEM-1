/**
 * Real-time 1v1 Friend Quiz Battle Room backed by Cloud Firestore `duel_rooms`.
 * Uses atomic transactions and real-time `onSnapshot` listeners so players
 * compete across tabs/phones with zero WebSocket failures behind preview proxies.
 */

import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { ChapterId, DuelPlayer, DuelRoom, Question } from '../types/grit';
import { shuffleArray } from '../utils/gritLogic';
import { generateRoomCode, normalizeRoomCode } from '../utils/labLogic';

const COLLECTION = 'duel_rooms';

function sanitizeName(name: string): string {
  return (name || 'Student').trim().slice(0, 32) || 'Student';
}

function makePlayer(uid: string, name: string, avatar: string): DuelPlayer {
  return {
    uid,
    name: sanitizeName(name),
    avatar: (avatar || '').slice(0, 400),
    score: 0,
    correct: 0,
    answered: 0,
    totalTimeSec: 0,
    finished: false,
    picks: {},
  };
}

export async function createDuelRoom(params: {
  hostUid: string;
  hostName: string;
  hostAvatar: string;
  chapterId: ChapterId | 'all';
  questionCount: number;
  timePerQSec: number;
  pool: Question[];
}): Promise<DuelRoom> {
  const code = generateRoomCode(6);
  const filtered = params.pool.filter(
    (q) =>
      q.qType !== 'numeric' &&
      q.opts.length === 4 &&
      (params.chapterId === 'all' || q.ch === params.chapterId)
  );
  const picked = shuffleArray(filtered).slice(0, params.questionCount);
  if (picked.length < 3) {
    throw new Error('Not enough MCQ questions available for this chapter.');
  }

  const hostPlayer = makePlayer(params.hostUid, params.hostName, params.hostAvatar);
  const roomData = {
    code,
    status: 'waiting' as const,
    hostUid: params.hostUid,
    guestUid: null,
    chapterId: params.chapterId,
    questionIds: picked.map((q) => q.id),
    timePerQSec: Math.max(10, Math.min(90, params.timePerQSec)),
    startedAtMs: null,
    players: {
      [params.hostUid]: hostPlayer,
    },
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, COLLECTION, code), roomData);
  return {
    ...roomData,
    updatedAtMs: Date.now(),
  };
}

export async function joinDuelRoom(params: {
  code: string;
  uid: string;
  name: string;
  avatar: string;
}): Promise<DuelRoom> {
  const cleanCode = normalizeRoomCode(params.code);
  if (cleanCode.length !== 6) {
    throw new Error('Enter a valid 6-character invite code.');
  }
  const ref = doc(db, COLLECTION, cleanCode);

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) {
      throw new Error(`Room ${cleanCode} was not found.`);
    }
    const data = snap.data() as Omit<DuelRoom, 'updatedAtMs'> & {
      updatedAt?: { toMillis?: () => number };
    };
    const alreadyIn = Boolean(data.players?.[params.uid]);
    if (!alreadyIn && data.guestUid && data.guestUid !== params.uid) {
      throw new Error('This battle room is already full (2 players max).');
    }
    if (!alreadyIn && data.status === 'finished') {
      throw new Error('This battle room has already ended.');
    }

    const updatedPlayers: Record<string, DuelPlayer> = {
      ...(data.players ?? {}),
      [params.uid]:
        data.players?.[params.uid] ?? makePlayer(params.uid, params.name, params.avatar),
    };

    const nextGuestUid =
      data.hostUid === params.uid ? data.guestUid : params.uid;
    const nextStatus =
      data.status === 'waiting' && nextGuestUid ? 'active' : data.status;
    const startedAtMs = data.startedAtMs ?? (nextStatus === 'active' ? Date.now() : null);

    tx.update(ref, {
      guestUid: nextGuestUid,
      status: nextStatus,
      startedAtMs,
      players: updatedPlayers,
      updatedAt: serverTimestamp(),
    });

    return {
      code: data.code,
      status: nextStatus,
      hostUid: data.hostUid,
      guestUid: nextGuestUid,
      chapterId: data.chapterId,
      questionIds: data.questionIds,
      timePerQSec: data.timePerQSec,
      startedAtMs,
      players: updatedPlayers,
      updatedAtMs: Date.now(),
    };
  });
}

export async function submitDuelAnswer(params: {
  code: string;
  uid: string;
  questionId: string;
  optIdx: number;
  correct: boolean;
  timeSec: number;
}): Promise<void> {
  const ref = doc(db, COLLECTION, normalizeRoomCode(params.code));
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const data = snap.data() as DuelRoom;
    const player = data.players?.[params.uid];
    if (!player) return;
    // Idempotent guard: ignore duplicate submission for the same question
    if (params.questionId in (player.picks ?? {})) return;

    const picks = { ...(player.picks ?? {}), [params.questionId]: params.optIdx };
    const answered = Object.keys(picks).length;
    const correct = player.correct + (params.correct ? 1 : 0);
    const delta = params.optIdx < 0 ? 0 : params.correct ? 4 : -1;
    const score = player.score + delta;
    const totalTimeSec = player.totalTimeSec + Math.max(0, Math.round(params.timeSec));
    const finished = answered >= data.questionIds.length;

    const nextPlayers: Record<string, DuelPlayer> = {
      ...data.players,
      [params.uid]: {
        ...player,
        picks,
        answered,
        correct,
        score,
        totalTimeSec,
        finished,
      },
    };

    const allPlayers = Object.values(nextPlayers);
    const allDone = allPlayers.length >= 2 && allPlayers.every((p) => p.finished);

    tx.update(ref, {
      players: nextPlayers,
      status: allDone ? 'finished' : data.status,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function forceStartDuel(code: string): Promise<void> {
  const ref = doc(db, COLLECTION, normalizeRoomCode(code));
  await updateDoc(ref, {
    status: 'active',
    startedAtMs: Date.now(),
    updatedAt: serverTimestamp(),
  });
}

export function subscribeDuelRoom(
  code: string,
  onRoom: (room: DuelRoom | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, COLLECTION, normalizeRoomCode(code));
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      const d = snap.data() as Omit<DuelRoom, 'updatedAtMs'> & {
        updatedAt?: { toMillis?: () => number };
      };
      onRoom({
        code: d.code,
        status: d.status,
        hostUid: d.hostUid,
        guestUid: d.guestUid,
        chapterId: d.chapterId,
        questionIds: d.questionIds,
        timePerQSec: d.timePerQSec,
        startedAtMs: d.startedAtMs ?? null,
        players: d.players ?? {},
        updatedAtMs: d.updatedAt?.toMillis?.() ?? Date.now(),
      });
    },
    (err) => onError(err)
  );
}

export async function checkDuelRoomExists(code: string): Promise<boolean> {
  const snap = await getDoc(doc(db, COLLECTION, normalizeRoomCode(code)));
  return snap.exists();
}
