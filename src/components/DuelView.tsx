import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  LogIn,
  Play,
  RotateCcw,
  Swords,
  Timer,
  Trophy,
  Users,
} from 'lucide-react';
import { CH_MAP, CHAPTERS } from '../data/questionBank';
import {
  createDuelRoom,
  joinDuelRoom,
  submitDuelAnswer,
  subscribeDuelRoom,
} from '../services/duelService';
import type { ChapterId, DuelRoom, Question } from '../types/grit';
import { normalizeRoomCode } from '../utils/labLogic';
import { BatchRoomPanel } from './BatchRoomPanel';
import { ChemText } from './ChemText';
import { StudentAvatar } from './StudentAvatar';
import { SvgGraph } from './SvgGraph';

interface DuelViewProps {
  isSignedIn: boolean;
  uid: string;
  displayName: string;
  avatar: string;
  questions: Question[];
  initialCode?: string;
  onPromptSignIn: () => void;
  onPlayCue: (kind: 'tick' | 'correct' | 'wrong') => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function DuelView({
  isSignedIn,
  uid,
  displayName,
  avatar,
  questions,
  initialCode = '',
  onPromptSignIn,
  onPlayCue,
}: DuelViewProps) {
  const [chapterId, setChapterId] = useState<ChapterId | 'all'>('all');
  const [qCount, setQCount] = useState(5);
  const [timePerQ, setTimePerQ] = useState(25);
  const [joinCode, setJoinCode] = useState(initialCode);
  const [room, setRoom] = useState<DuelRoom | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomMode, setRoomMode] = useState<'duel' | 'batch'>('duel');
  const [copied, setCopied] = useState(false);

  const [qIdx, setQIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const qStartRef = useRef<number>(Date.now());

  const qById = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);

  // Subscribe to real-time Firestore room updates
  useEffect(() => {
    if (!roomCode || !isSignedIn) return;
    const unsub = subscribeDuelRoom(
      roomCode,
      (next) => {
        if (next) setRoom(next);
      },
      (err) => {
        setError(err.message || 'Lost sync with battle room.');
      }
    );
    return () => unsub();
  }, [roomCode, isSignedIn]);

  // Sync local question index & timer when playing
  const myPlayer = room?.players?.[uid];
  const oppEntry = room
    ? Object.values(room.players).find((p) => p.uid !== uid) ?? null
    : null;
  const activeQ =
    room && room.status === 'active' && qIdx < room.questionIds.length
      ? qById.get(room.questionIds[qIdx])
      : undefined;
  const myPick = activeQ && myPlayer ? myPlayer.picks?.[activeQ.id] : undefined;

  useEffect(() => {
    if (!room || room.status !== 'active' || !activeQ || myPick !== undefined) return;
    qStartRef.current = Date.now();
    setTimeLeft(room.timePerQSec);
    const id = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - qStartRef.current) / 1000);
      const left = Math.max(0, room.timePerQSec - elapsed);
      setTimeLeft(left);
      if (left === 0) {
        window.clearInterval(id);
        void submitAnswer(-1);
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.status, activeQ?.id, myPick]);

  const handleCreate = async () => {
    if (!isSignedIn) {
      onPromptSignIn();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await createDuelRoom({
        hostUid: uid,
        hostName: displayName,
        hostAvatar: avatar,
        chapterId,
        questionCount: qCount,
        timePerQSec: timePerQ,
        pool: questions,
      });
      setRoom(created);
      setRoomCode(created.code);
      setQIdx(0);
      onPlayCue('tick');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create battle room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async () => {
    if (!isSignedIn) {
      onPromptSignIn();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const joined = await joinDuelRoom({
        code: joinCode,
        uid,
        name: displayName,
        avatar,
      });
      setRoom(joined);
      setRoomCode(joined.code);
      setQIdx(0);
      onPlayCue('tick');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not join battle room.');
    } finally {
      setBusy(false);
    }
  };

  const submitAnswer = async (optIdx: number) => {
    if (!room || !activeQ || myPick !== undefined) return;
    const elapsed = Math.max(1, (Date.now() - qStartRef.current) / 1000);
    const correct = optIdx >= 0 && optIdx === activeQ.ans;
    onPlayCue(correct ? 'correct' : 'wrong');
    try {
      await submitDuelAnswer({
        code: room.code,
        uid,
        questionId: activeQ.id,
        optIdx,
        correct,
        timeSec: elapsed,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to submit answer.');
    }
  };

  const handleCopyInvite = async () => {
    if (!room) return;
    try {
      const url = `${window.location.origin}/?duel=${room.code}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      onPlayCue('tick');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleLeave = () => {
    setRoom(null);
    setRoomCode(null);
    setQIdx(0);
    setError(null);
  };

  // LOBBY
  if (!room) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-5 py-8 space-y-6 anim-view-enter">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--sigt)] font-semibold">
              {roomMode === 'duel' ? <Swords className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
              {roomMode === 'duel' ? 'Live 1v1 Friend Duel' : 'Live Batch Quiz Room'}
            </div>
            <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[var(--ink)]">
              {roomMode === 'duel' ? 'Challenge a friend in real time.' : 'Host a live quiz for your whole batch.'}
            </h1>
            <p className="text-sm text-[var(--muted)]">
              {roomMode === 'duel'
                ? 'Share a 6-character code, race the same MCQs with +4/−1 scoring, and sync live.'
                : 'Up to 50 students join with one code while you flip questions live with a real-time leaderboard.'}
            </p>
          </div>
          <div className="inline-flex p-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] shrink-0">
            <button
              type="button"
              onClick={() => setRoomMode('duel')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                roomMode === 'duel' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              1v1 Duel
            </button>
            <button
              type="button"
              onClick={() => setRoomMode('batch')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                roomMode === 'batch' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Batch Room
            </button>
          </div>
        </div>

        {roomMode === 'batch' ? (
          <BatchRoomPanel
            isSignedIn={isSignedIn}
            uid={uid}
            displayName={displayName}
            avatar={avatar}
            questions={questions}
            onPromptSignIn={onPromptSignIn}
            onPlayCue={onPlayCue}
          />
        ) : (
        <>
        {!isSignedIn && (
          <div className="rounded-xl border border-[var(--sigt)]/40 bg-[var(--selected)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs sm:text-sm text-[var(--ink)]">
              Sign in with Google to create or join live 1v1 duel rooms across devices.
            </span>
            <button
              type="button"
              onClick={onPromptSignIn}
              className="px-3.5 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
            >
              Sign In
            </button>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-[var(--err-border)]/50 bg-[var(--err-tint)] px-4 py-2.5 text-xs text-[var(--err-text)]">
            {error}
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {/* Create Room */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
            <h2 className="font-serif-editorial text-xl font-semibold text-[var(--ink)]">
              Create Battle Room
            </h2>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-[var(--ink-2)]">Chapter</span>
                <select
                  value={chapterId}
                  onChange={(e) => setChapterId(e.target.value as ChapterId | 'all')}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)]"
                >
                  <option value="all">Mixed All {CHAPTERS.length} Chapters</option>
                  {CHAPTERS.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--ink-2)]">Questions</span>
                  <select
                    value={qCount}
                    onChange={(e) => setQCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)]"
                  >
                    <option value={5}>5 MCQs</option>
                    <option value={10}>10 MCQs</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-[var(--ink-2)]">Timer / Q</span>
                  <select
                    value={timePerQ}
                    onChange={(e) => setTimePerQ(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)]"
                  >
                    <option value={20}>20 sec</option>
                    <option value={25}>25 sec</option>
                    <option value={35}>35 sec</option>
                    <option value={45}>45 sec</option>
                  </select>
                </label>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCreate()}
              disabled={busy}
              className="w-full btn-tactile inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              {busy ? 'Creating...' : 'Create & Get Invite Code'}
            </button>
          </div>

          {/* Join Room */}
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <h2 className="font-serif-editorial text-xl font-semibold text-[var(--ink)]">
                Join with Invite Code
              </h2>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                Paste the 6-character battle code shared by your friend. The duel launches automatically as soon as you join.
              </p>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                placeholder="e.g. K4M9QP"
                maxLength={6}
                className="w-full px-4 py-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] font-mono text-xl font-bold tracking-[0.28em] text-center uppercase text-[var(--ink)] focus:outline-none focus:border-[var(--sigt)]"
              />
            </div>

            <button
              type="button"
              onClick={() => void handleJoin()}
              disabled={busy || joinCode.length !== 6}
              className="w-full btn-tactile inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--sigt)] bg-[var(--selected)] text-[var(--sigt)] text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              {busy ? 'Joining...' : 'Join Duel Room'}
            </button>
          </div>
        </div>
        </>
        )}
      </div>
    );
  }

  // WAITING ROOM
  if (room.status === 'waiting') {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-5 py-12 text-center space-y-6 anim-view-enter">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-[var(--sigt)] font-semibold">
          <Users className="w-4 h-4" />
          Waiting for opponent to join...
        </div>
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-8 space-y-4">
          <div className="text-xs font-mono uppercase tracking-wider text-[var(--muted)]">
            Room Invite Code
          </div>
          <div className="font-mono text-4xl sm:text-5xl font-bold tracking-[0.24em] text-[var(--ink)]">
            {room.code}
          </div>
          <p className="text-xs text-[var(--muted)]">
            {room.questionIds.length} MCQs · {room.timePerQSec}s/Q ·{' '}
            {room.chapterId === 'all' ? 'All Chapters' : CH_MAP[room.chapterId]?.name}
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Invite Link Copied' : 'Copy Invite Link'}
            </button>
            <button
              type="button"
              onClick={handleLeave}
              className="px-4 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink-2)] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  // FINISHED SUMMARY
  if (room.status === 'finished' || (myPlayer?.finished && oppEntry?.finished)) {
    const players = Object.values(room.players).sort((a, b) =>
      b.score !== a.score ? b.score - a.score : a.totalTimeSec - b.totalTimeSec
    );
    const winner = players[0];
    const isTie = players.length >= 2 && players[0].score === players[1].score && players[0].totalTimeSec === players[1].totalTimeSec;

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-5 py-10 space-y-6 anim-view-enter">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 text-center space-y-4">
          <Trophy className="w-9 h-9 text-[var(--chem)] mx-auto" />
          <h2 className="font-serif-editorial text-3xl font-semibold text-[var(--ink)]">
            {isTie ? 'Dead Heat Tie!' : winner?.uid === uid ? 'You Won the Duel!' : `${winner?.name} Wins!`}
          </h2>
          <p className="text-xs font-mono text-[var(--muted)]">
            Room {room.code} · {room.questionIds.length} Questions
          </p>

          <div className="space-y-2.5 pt-2 text-left">
            {players.map((p, idx) => (
              <div
                key={p.uid}
                className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 ${
                  idx === 0 ? 'border-[var(--chem)] bg-[var(--ok-tint)]/35' : 'border-[var(--line)] bg-[var(--paper)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs font-bold text-[var(--muted)]">#{idx + 1}</span>
                  <StudentAvatar name={p.name} photoURL={p.avatar} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--ink)] truncate">
                      {p.name} {p.uid === uid && '(You)'}
                    </div>
                    <div className="text-[11px] font-mono text-[var(--muted)]">
                      {p.correct}/{room.questionIds.length} right · {p.totalTimeSec}s
                    </div>
                  </div>
                </div>
                <div className="font-mono text-xl font-bold text-[var(--ink)] tabular-nums">
                  {p.score >= 0 ? `+${p.score}` : p.score}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleLeave}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer mt-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Duel Room
          </button>
        </div>
      </div>
    );
  }

  // ACTIVE BATTLE
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-5 py-6 space-y-5 anim-view-enter">
      {/* Live Scoreboard Header */}
      <div className="grid grid-cols-2 gap-3">
        {[myPlayer, oppEntry].map((p, idx) => (
          <div
            key={p?.uid ?? `slot-${idx}`}
            className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <StudentAvatar name={p?.name ?? 'Opponent'} photoURL={p?.avatar ?? ''} size="sm" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--ink)] truncate">
                  {idx === 0 ? `${p?.name ?? 'You'} (You)` : p?.name ?? 'Waiting...'}
                </div>
                <div className="text-[10px] font-mono text-[var(--muted)]">
                  {p?.answered ?? 0}/{room.questionIds.length} done
                </div>
              </div>
            </div>
            <div className="font-mono text-lg font-bold tabular-nums text-[var(--sigt)]">
              {(p?.score ?? 0) >= 0 ? `+${p?.score ?? 0}` : p?.score ?? 0}
            </div>
          </div>
        ))}
      </div>

      {/* Waiting for opponent after I finish */}
      {myPlayer?.finished ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-10 text-center space-y-3">
          <div className="font-serif-editorial text-2xl font-semibold text-[var(--ink)]">
            You finished! Waiting for {oppEntry?.name ?? 'opponent'}...
          </div>
          <p className="text-xs font-mono text-[var(--muted)]">
            Opponent progress: {oppEntry?.answered ?? 0}/{room.questionIds.length} answered
          </p>
        </div>
      ) : activeQ ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
          <div className="px-5 py-3 border-b border-[var(--line)] bg-[var(--sidebar)]/70 flex items-center justify-between gap-2 text-xs font-mono">
            <span className="font-semibold text-[var(--ink)]">
              Q {qIdx + 1} / {room.questionIds.length} · {CH_MAP[activeQ.ch]?.short}
            </span>
            <span className={`inline-flex items-center gap-1 font-bold tabular-nums ${timeLeft <= 6 ? 'text-[var(--err-text)]' : 'text-[var(--chem)]'}`}>
              <Timer className="w-3.5 h-3.5" />
              {timeLeft}s
            </span>
          </div>

          <div className="p-5 space-y-5">
            {activeQ.svg && (
              <div className="max-w-md mx-auto">
                <SvgGraph svgKey={activeQ.svg} />
              </div>
            )}
            <ChemText text={activeQ.q} as="div" className="text-base sm:text-lg leading-relaxed text-[var(--ink)]" />

            <div className="grid sm:grid-cols-2 gap-2.5">
              {activeQ.opts.map((opt, idx) => {
                const chosen = myPick === idx;
                const showAns = myPick !== undefined;
                const isRight = idx === activeQ.ans;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={showAns}
                    onClick={() => void submitAnswer(idx)}
                    className={`px-4 py-3 rounded-xl border text-left text-sm transition flex items-start gap-2.5 ${
                      showAns && isRight
                        ? 'border-[var(--ok-border)] bg-[var(--ok-tint)]/55 text-[var(--ink)]'
                        : showAns && chosen && !isRight
                        ? 'border-[var(--err-border)] bg-[var(--err-tint)]/55 text-[var(--ink)]'
                        : 'border-[var(--line)] bg-[var(--paper)] hover:border-[var(--sigt)] text-[var(--ink)] cursor-pointer'
                    }`}
                  >
                    <span className="font-mono text-xs font-bold text-[var(--muted)] mt-0.5">{LETTERS[idx]}</span>
                    <ChemText text={opt} className="min-w-0 flex-1" />
                  </button>
                );
              })}
            </div>

            {myPick !== undefined && (
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--line)]">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  {myPick === activeQ.ans ? 'Correct! +4 marks' : myPick < 0 ? 'Time up (0 marks)' : 'Wrong (−1 mark)'}
                </span>
                <button
                  type="button"
                  onClick={() => setQIdx((i) => Math.min(room.questionIds.length - 1, i + 1))}
                  className="px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
                >
                  {qIdx + 1 >= room.questionIds.length ? 'Finish' : 'Next Question →'}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
