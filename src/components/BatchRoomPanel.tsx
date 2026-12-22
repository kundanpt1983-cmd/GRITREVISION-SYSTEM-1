import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, LogIn, Play, RotateCcw, SkipForward, Trophy, Users } from 'lucide-react';
import { CHAPTERS } from '../data/questionBank';
import {
  advanceBatchRoom,
  createBatchRoom,
  joinBatchRoom,
  submitBatchAnswer,
  subscribeBatchRoom,
} from '../services/batchRoomService';
import type { BatchRoom, ChapterId, Question } from '../types/grit';
import { normalizeRoomCode } from '../utils/labLogic';
import { ChemText } from './ChemText';
import { StudentAvatar } from './StudentAvatar';
import { SvgGraph } from './SvgGraph';

interface BatchRoomPanelProps {
  isSignedIn: boolean;
  uid: string;
  displayName: string;
  avatar: string;
  questions: Question[];
  onPromptSignIn: () => void;
  onPlayCue: (kind: 'tick' | 'correct' | 'wrong') => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function BatchRoomPanel({
  isSignedIn,
  uid,
  displayName,
  avatar,
  questions,
  onPromptSignIn,
  onPlayCue,
}: BatchRoomPanelProps) {
  const [title, setTitle] = useState('Evening Batch Live Quiz');
  const [chapterId, setChapterId] = useState<ChapterId | 'all'>('all');
  const [qCount, setQCount] = useState(8);
  const [joinCode, setJoinCode] = useState('');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [room, setRoom] = useState<BatchRoom | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const qMap = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  useEffect(() => {
    if (!roomCode) return;
    return subscribeBatchRoom(roomCode, (data) => setRoom(data));
  }, [roomCode]);

  const handleCreate = async () => {
    if (!isSignedIn) return onPromptSignIn();
    setBusy(true);
    setError(null);
    try {
      const created = await createBatchRoom({
        hostUid: uid,
        hostName: displayName,
        hostAvatar: avatar,
        title,
        chapterId,
        questionCount: qCount,
        timePerQSec: 30,
        pool: questions,
      });
      setRoom(created);
      setRoomCode(created.code);
      onPlayCue('tick');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create batch room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async () => {
    if (!isSignedIn) return onPromptSignIn();
    const clean = normalizeRoomCode(joinCode);
    setBusy(true);
    setError(null);
    try {
      const joined = await joinBatchRoom({ code: clean, uid, name: displayName, avatar });
      setRoom(joined);
      setRoomCode(joined.code);
      onPlayCue('tick');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not join batch room.');
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  if (!room) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--ink)] flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--chem)]" />
              Host Live Batch Quiz
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Up to 50 students join with one code. You control when each question flips live.
            </p>
          </div>
          <div className="space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Quiz title"
              className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value as ChapterId | 'all')}
                className="h-10 px-2.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
              >
                <option value="all">All Chapters</option>
                {CHAPTERS.map((ch) => (
                  <option key={ch.id} value={ch.id}>{ch.short}</option>
                ))}
              </select>
              <select
                value={qCount}
                onChange={(e) => setQCount(Number(e.target.value))}
                className="h-10 px-2.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
              >
                {[5, 8, 10, 15].map((n) => (
                  <option key={n} value={n}>{n} Questions</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCreate()}
              className="btn-tactile w-full h-10 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
            >
              {isSignedIn ? (busy ? 'Creating…' : 'Create Batch Room') : 'Sign in to Host Batch'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-[var(--ink)] flex items-center gap-2">
              <LogIn className="w-4 h-4 text-[var(--sigt)]" />
              Join Live Batch Room
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Enter the 6-character code shared by your teacher or batch host.
            </p>
            <input
              type="text"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
              placeholder="ABC123"
              className="w-full h-12 px-4 rounded-xl border border-[var(--line)] bg-[var(--paper)] font-mono text-lg font-bold tracking-[0.22em] text-center uppercase text-[var(--ink)]"
            />
          </div>
          <button
            type="button"
            disabled={busy || joinCode.length < 6}
            onClick={() => void handleJoin()}
            className="btn-tactile w-full h-10 rounded-lg bg-[var(--sigt)] text-white text-xs font-semibold disabled:opacity-45 cursor-pointer"
          >
            Join Batch Quiz
          </button>
        </div>

        {error && (
          <div className="md:col-span-2 text-xs text-[var(--err-text)] bg-[var(--err-tint)]/50 border border-[var(--err-border)]/40 rounded-lg px-3.5 py-2.5">
            {error}
          </div>
        )}
      </div>
    );
  }

  const players = Object.values(room.players ?? {}).sort((a, b) => b.score - a.score || b.correct - a.correct);
  const isHost = room.hostUid === uid;
  const activeQ = qMap.get(room.questionIds[room.currentIdx]);
  const myPick = activeQ ? room.players?.[uid]?.picks?.[activeQ.id] : undefined;

  if (room.status === 'waiting') {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-5 text-center">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[var(--chem)] uppercase tracking-wider">
            Waiting for host to start · {players.length} joined
          </div>
          <h2 className="font-serif-editorial text-2xl font-medium text-[var(--ink)]">
            {room.title}
          </h2>
          <div className="flex items-center justify-center gap-2 pt-2">
            <span className="font-mono text-3xl font-bold tracking-[0.2em] text-[var(--ink)]">
              {room.code}
            </span>
            <button
              type="button"
              onClick={() => void copyCode()}
              className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[var(--ok-text)]" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {players.map((p) => (
            <div
              key={p.uid}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--paper)] text-xs font-medium text-[var(--ink)]"
            >
              <StudentAvatar name={p.name} photoURL={p.avatar} size="xs" />
              {p.name}
            </div>
          ))}
        </div>

        <div className="flex justify-center gap-2.5 pt-2">
          {isHost && (
            <button
              type="button"
              onClick={() => void advanceBatchRoom(room.code, 'start', room.questionIds.length, room.currentIdx)}
              className="btn-tactile inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[var(--sigt)] text-white text-xs font-semibold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Start Live Quiz ({room.questionIds.length} Qs)
            </button>
          )}
          <button
            type="button"
            onClick={() => { setRoom(null); setRoomCode(null); }}
            className="px-4 py-2.5 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--muted)] cursor-pointer"
          >
            Leave
          </button>
        </div>
      </div>
    );
  }

  if (room.status === 'finished') {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-5">
        <div className="text-center space-y-1">
          <Trophy className="w-7 h-7 text-[var(--sigt)] mx-auto" />
          <h2 className="font-serif-editorial text-2xl font-medium text-[var(--ink)]">
            {room.title} — Final Standings
          </h2>
        </div>
        <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--paper)] overflow-hidden">
          {players.map((p, i) => (
            <div key={p.uid} className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs font-bold text-[var(--muted)] w-6">#{i + 1}</span>
                <StudentAvatar name={p.name} photoURL={p.avatar} size="xs" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--ink)] truncate">
                    {p.name} {p.uid === uid && '(You)'}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--muted)]">
                    {p.correct}/{room.questionIds.length} correct
                  </div>
                </div>
              </div>
              <span className="font-mono text-base font-bold text-[var(--ink)] tabular-nums">
                {p.score >= 0 ? `+${p.score}` : p.score}
              </span>
            </div>
          ))}
        </div>
        <div className="text-center">
          <button
            type="button"
            onClick={() => { setRoom(null); setRoomCode(null); }}
            className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Batch Room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-12 items-start">
      <div className="lg:col-span-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)]">
          <span>
            Q {room.currentIdx + 1} / {room.questionIds.length} · Room {room.code}
          </span>
          {isHost && (
            <button
              type="button"
              onClick={() =>
                void advanceBatchRoom(room.code, 'next', room.questionIds.length, room.currentIdx)
              }
              className="btn-tactile inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--sigt)] text-white text-xs font-semibold cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              {room.currentIdx >= room.questionIds.length - 1 ? 'End Quiz' : 'Next Question'}
            </button>
          )}
        </div>

        {activeQ ? (
          <>
            {activeQ.svg && <div className="max-w-sm"><SvgGraph svgKey={activeQ.svg} /></div>}
            <ChemText text={activeQ.q} className="text-base font-medium text-[var(--ink)] leading-relaxed" />
            <div className="grid gap-2.5 sm:grid-cols-2">
              {activeQ.opts.map((opt, idx) => {
                const picked = myPick === idx;
                const answered = myPick !== undefined;
                const isRight = idx === activeQ.ans;
                const cls = !answered
                  ? 'border-[var(--line)] bg-[var(--paper)] hover:border-[var(--ink)]'
                  : isRight
                  ? 'border-[var(--ok-border)] bg-[var(--ok-tint)] text-[var(--ok-text)]'
                  : picked
                  ? 'border-[var(--err-border)] bg-[var(--err-tint)] text-[var(--err-text)]'
                  : 'border-[var(--line)] bg-[var(--paper)] opacity-60';
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      onPlayCue(idx === activeQ.ans ? 'correct' : 'wrong');
                      void submitBatchAnswer({
                        code: room.code,
                        uid,
                        questionId: activeQ.id,
                        pickedIdx: idx,
                        correctIdx: activeQ.ans,
                      });
                    }}
                    className={`text-left rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 cursor-pointer transition ${cls}`}
                  >
                    <span className="font-mono font-bold">{LETTERS[idx]}.</span>
                    <ChemText text={opt} />
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="py-8 text-center text-xs text-[var(--muted)]">Question not found in pool.</div>
        )}
      </div>

      <div className="lg:col-span-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
        <div className="text-xs font-mono uppercase tracking-wider text-[var(--muted)] flex items-center justify-between">
          <span>Live Leaderboard</span>
          <span>{players.length}</span>
        </div>
        <div className="space-y-1.5 max-h-80 overflow-y-auto">
          {players.map((p, i) => (
            <div
              key={p.uid}
              className="px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] flex items-center justify-between text-xs"
            >
              <span className="truncate font-medium text-[var(--ink)]">
                <span className="font-mono text-[var(--muted)] mr-1.5">#{i + 1}</span>
                {p.name}
              </span>
              <span className="font-mono font-bold text-[var(--sigt)] tabular-nums">
                {p.score >= 0 ? `+${p.score}` : p.score}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
