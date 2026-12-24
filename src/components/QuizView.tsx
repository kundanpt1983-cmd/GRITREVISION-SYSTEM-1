import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Bookmark,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flag,
  Keyboard,
  Lightbulb,
  Loader2,
  Moon,
  PenLine,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CH_MAP } from '../data/questionBank';
import {
  requestCoachMessage,
  requestLookalikeQuestion,
  type CoachLang,
  type LookalikeQuestion,
} from '../services/aiCoach';
import type {
  ActiveSession,
  ChapterId,
  ConfidenceLevel,
  StudentPreferences,
} from '../types/grit';
import { calculateJeeScore, formatTimeMMSS } from '../utils/gritLogic';
import { isSpeechSupported, speakText, stopSpeaking } from '../utils/speechCue';
import { ChemText } from './ChemText';
import { FirstPrinciplesSolution } from './FirstPrinciplesSolution';
import { LookalikeCard } from './LookalikeCard';
import { ScientificCalc } from './ScientificCalc';
import { ScratchpadCanvas } from './ScratchpadCanvas';
import { StudentAvatar } from './StudentAvatar';
import { SvgGraph } from './SvgGraph';

interface QuizViewProps {
  session: ActiveSession;
  preferences: StudentPreferences;
  studentName: string;
  studentEmail: string;
  studentPhoto: string;
  onSelectOption: (optIdx: number) => void;
  onSubmitNumeric?: (rawValue: string) => void;
  onJumpToQuestion?: (idx: number) => void;
  onToggleEliminate: (optIdx: number) => void;
  onSetMistakeTag: (tag: string) => void;
  onSaveNext: () => void;
  onFlagNext: () => void;
  onSkip: () => void;
  onFinish: () => void;
  onExitHub: () => void;
  onToggleHideScore: () => void;
  onAdjustFont: (delta: number) => void;
  onToggleSound: () => void;
  onToggleDark: () => void;
  weakClearBurstId?: number;
  isBookmarked?: boolean;
  noteText?: string;
  onSaveNote?: (questionId: string, text: string) => void;
  onDeleteNote?: (questionId: string) => void;
  onSetConfidence?: (level: ConfidenceLevel) => void;
  pendingConfidence?: ConfidenceLevel | null;
  onSelectPendingConfidence?: (level: ConfidenceLevel | null) => void;
  onReportErrata?: (
    questionId: string,
    chapterId: ChapterId,
    reason: 'typo' | 'wrong_answer' | 'formula' | 'diagram' | 'other',
    message: string
  ) => Promise<void>;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const MISTAKE_TAGS = ['Sign Flip', 'Formula Trap', 'Graph Read', 'Silly Read', 'Concept Gap'];
const BURST_PARTICLES = [
  { bx: '-52px', by: '-36px', c: 'var(--ok-border)' },
  { bx: '54px', by: '-34px', c: 'var(--sigt)' },
  { bx: '-64px', by: '4px', c: 'var(--chem)' },
  { bx: '64px', by: '6px', c: 'var(--ok-border)' },
  { bx: '-34px', by: '-56px', c: 'var(--sigt)' },
  { bx: '36px', by: '-54px', c: 'var(--chem)' },
  { bx: '-24px', by: '42px', c: 'var(--ok-border)' },
  { bx: '26px', by: '40px', c: 'var(--sigt)' },
];

export function QuizView({
  session,
  preferences,
  studentName,
  studentEmail,
  studentPhoto,
  onSelectOption,
  onSubmitNumeric,
  onJumpToQuestion,
  onToggleEliminate,
  onSetMistakeTag,
  onSaveNext,
  onFlagNext,
  onSkip,
  onFinish,
  onExitHub,
  onToggleHideScore,
  onAdjustFont,
  onToggleSound,
  onToggleDark,
  weakClearBurstId = 0,
  isBookmarked = false,
  noteText = '',
  onSaveNote,
  onDeleteNote,
  onSetConfidence,
  pendingConfidence = null,
  onSelectPendingConfidence,
  onReportErrata,
}: QuizViewProps) {
  const [confirmExit, setConfirmExit] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showBurst, setShowBurst] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [draftNote, setDraftNote] = useState(noteText);
  const [numericDraft, setNumericDraft] = useState('');
  const [examTool, setExamTool] = useState<'none' | 'calc' | 'scratch'>('none');
  const [scratchMap, setScratchMap] = useState<Record<string, string>>({});
  const [speakingCoach, setSpeakingCoach] = useState(false);
  const [errataOpen, setErrataOpen] = useState(false);
  const [errataReason, setErrataReason] = useState<'typo' | 'wrong_answer' | 'formula' | 'diagram' | 'other'>('typo');
  const [errataMessage, setErrataMessage] = useState('');
  const [errataBusy, setErrataBusy] = useState(false);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // AI Doubt Coach state (reset per question)
  const [coachLang, setCoachLang] = useState<CoachLang>('en');
  const [coachLoading, setCoachLoading] = useState<'hint' | 'explain' | 'lookalike' | null>(null);
  const [coachText, setCoachText] = useState<{ mode: 'hint' | 'explain'; text: string } | null>(null);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [lookalike, setLookalike] = useState<LookalikeQuestion | null>(null);

  useEffect(() => {
    if (!weakClearBurstId) return;
    setShowBurst(true);
    const id = window.setTimeout(() => setShowBurst(false), 850);
    return () => window.clearTimeout(id);
  }, [weakClearBurstId]);

  const q = session.questions[session.idx];
  const answer = q ? session.answers[q.id] : undefined;

  useEffect(() => {
    setDraftNote(noteText);
    setNoteOpen(false);
    setNumericDraft(answer?.numericInput ?? '');
    setCoachText(null);
    setCoachError(null);
    setLookalike(null);
    setCoachLoading(null);
    stopSpeaking();
    setSpeakingCoach(false);
  }, [q?.id, noteText]);

  const isAnswered = Boolean(answer);
  const isBlind = session.blind;
  const isNumeric = q?.qType === 'numeric';
  const eliminated = q ? session.eliminated[q.id] ?? new Set<number>() : new Set<number>();
  const ch = q ? CH_MAP[q.ch] : undefined;
  const liveScore = calculateJeeScore(session.answers);
  const isLast = session.idx >= session.questions.length - 1;

  // Decide 2x2 vs 1-column options based on option text length
  const maxOptLen = q && !isNumeric && q.opts.length ? Math.max(...q.opts.map((o) => o.length)) : 0;
  const useTwoCol = maxOptLen <= 44;

  const handleAskCoach = async (mode: 'hint' | 'explain') => {
    if (!q || coachLoading) return;
    setCoachLoading(mode);
    setCoachError(null);
    try {
      const studentPick = isNumeric
        ? answer?.numericInput || ''
        : answer && typeof answer.chosen === 'number'
        ? q.opts[answer.chosen] || ''
        : '';
      const text = await requestCoachMessage({
        mode,
        lang: coachLang,
        question: q,
        chapterName: ch?.name,
        studentPick,
      });
      setCoachText({ mode, text });
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Doubt Coach is unavailable right now.');
    } finally {
      setCoachLoading(null);
    }
  };

  const handleGenerateLookalike = async () => {
    if (!q || coachLoading) return;
    setCoachLoading('lookalike');
    setCoachError(null);
    try {
      const gen = await requestLookalikeQuestion({
        lang: coachLang,
        question: q,
        chapterName: ch?.name,
      });
      setLookalike(gen);
    } catch (err) {
      setCoachError(
        err instanceof Error ? err.message : 'Could not generate a lookalike question right now.'
      );
    } finally {
      setCoachLoading(null);
    }
  };

  // Palette summary counters
  let answeredCount = 0;
  let flaggedCount = 0;
  let skippedCount = 0;
  let unvisitedCount = 0;
  for (let i = 0; i < session.questions.length; i++) {
    const item = session.questions[i];
    if (session.flagged.has(item.id)) flaggedCount++;
    else if (session.answers[item.id]) answeredCount++;
    else if (session.skipped.has(item.id)) skippedCount++;
    else unvisitedCount++;
  }

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (confirmExit || confirmSubmit || showShortcuts) {
        if (e.key === 'Escape') {
          setConfirmExit(false);
          setConfirmSubmit(false);
          setShowShortcuts(false);
        }
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((s) => !s);
        return;
      }

      const key = e.key.toLowerCase();
      if (!isNumeric && (!isAnswered || isBlind)) {
        if (key === '1' || key === 'a') {
          e.preventDefault();
          onSelectOption(0);
          return;
        }
        if (key === '2' || key === 'b') {
          e.preventDefault();
          onSelectOption(1);
          return;
        }
        if (key === '3' || key === 'c') {
          e.preventDefault();
          onSelectOption(2);
          return;
        }
        if (key === '4' || key === 'd') {
          e.preventDefault();
          onSelectOption(3);
          return;
        }
      }

      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        if (isAnswered) {
          e.preventDefault();
          onSaveNext();
        }
      } else if (key === 's') {
        e.preventDefault();
        onSkip();
      } else if (key === 'f') {
        e.preventDefault();
        onFlagNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    confirmExit,
    confirmSubmit,
    showShortcuts,
    isAnswered,
    isBlind,
    isNumeric,
    onFlagNext,
    onSaveNext,
    onSelectOption,
    onSkip,
  ]);

  if (!q) return null;

  const pacePct = Math.max(0, Math.min(100, (session.paceLeft / 25) * 100));
  const paceColor =
    session.paceLeft > 10
      ? 'var(--ok-border)'
      : session.paceLeft > 4
      ? '#d97706'
      : 'var(--err-border)';

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col">
      {/* Compact CBT Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--paper)]/95 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="min-w-0 flex items-center gap-2.5">
            <span className="font-serif-editorial font-semibold text-base shrink-0">GRIT</span>
            <span className="text-[var(--marker)]" aria-hidden="true">/</span>
            <span className="text-xs sm:text-sm font-medium text-[var(--ink-2)] truncate">
              {session.title}
            </span>
            {isBlind && (
              <span className="hidden sm:inline font-mono text-[11px] font-semibold uppercase tracking-wide text-[var(--sigt)] shrink-0">
                Blind Exam
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!preferences.hideScore && !isBlind && (
              <span
                className="font-mono text-xs font-semibold tabular-nums px-2.5 py-1 rounded-md border border-[var(--line)] bg-[var(--surface)]"
                title="Live JEE Score (+4 / -1)"
              >
                {liveScore >= 0 ? `+${liveScore}` : liveScore}
              </span>
            )}
            <span
              className={`font-mono text-xs font-semibold tabular-nums px-2.5 py-1 rounded-md border border-[var(--line)] bg-[var(--surface)] ${
                session.remainingSec <= 60 ? 'text-[var(--err-text)]' : 'text-[var(--ink)]'
              }`}
              aria-label="Time remaining"
            >
              {formatTimeMMSS(session.remainingSec)}
            </span>

            {!isBlind && (
              <button
                type="button"
                onClick={onToggleHideScore}
                title={preferences.hideScore ? 'Show live score' : 'Hide live score'}
                aria-label={preferences.hideScore ? 'Show live score' : 'Hide live score'}
                className="hidden sm:inline-flex p-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
              >
                {preferences.hideScore ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            <div className="hidden md:inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
              <button
                type="button"
                onClick={() => onAdjustFont(-2)}
                aria-label="Decrease question text size"
                className="px-2 py-1 text-xs font-mono text-[var(--ink-2)] hover:bg-[var(--sidebar)] cursor-pointer"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => onAdjustFont(2)}
                aria-label="Increase question text size"
                className="px-2 py-1 text-xs font-mono text-[var(--ink-2)] border-l border-[var(--line)] hover:bg-[var(--sidebar)] cursor-pointer"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={preferences.soundEnabled ? 'Mute audio cues' : 'Enable audio cues'}
              className="hidden sm:inline-flex p-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
            >
              {preferences.soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleDark}
              aria-label={preferences.darkMode ? 'Switch to Paper theme' : 'Switch to Dark theme'}
              className="p-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
            >
              {preferences.darkMode ? (
                <Sun className="w-3.5 h-3.5" />
              ) : (
                <Moon className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setConfirmExit(true)}
              className="px-2.5 py-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] cursor-pointer"
            >
              Hub
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 py-5 grid gap-6 lg:grid-cols-12">
        {/* Left Question Column (supports horizontal touch swipe on mobile) */}
        <section
          className="lg:col-span-8 xl:col-span-9 flex flex-col space-y-5 pb-24 lg:pb-6"
          onTouchStart={(e) => {
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'CANVAS')) {
              swipeStartRef.current = null;
              return;
            }
            const t = e.touches[0];
            if (t) swipeStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            const start = swipeStartRef.current;
            swipeStartRef.current = null;
            if (!start) return;
            const t = e.changedTouches[0];
            if (!t) return;
            const dx = t.clientX - start.x;
            const dy = t.clientY - start.y;
            if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
            if (dx < 0) {
              // Swipe left → next / skip
              if (isAnswered) onSaveNext();
              else onSkip();
            } else if (dx > 0 && isBlind && onJumpToQuestion && session.idx > 0) {
              // Swipe right → previous (in Blind Exam revisit mode)
              onJumpToQuestion(session.idx - 1);
            }
          }}
        >
          {/* Question Metadata & Pace Bar */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--muted)] tabular-nums">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-[var(--ink)]">
                  Q{session.idx + 1} / {session.questions.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{q.id}</span>
                {ch && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{ch.short}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[200px] sm:max-w-none">{q.box}</span>
                {q.style === 'nta' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--sigt)] font-semibold">
                      {q.ntaType || 'NTA Trap'}
                    </span>
                  </>
                )}
                {session.adaptive && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      data-testid="quiz-adaptive-badge"
                      className={`inline-flex items-center gap-1 font-semibold ${
                        (session.adaptiveLevel ?? 'medium') === 'hard'
                          ? 'text-[var(--sigt)]'
                          : (session.adaptiveLevel ?? 'medium') === 'easy'
                          ? 'text-[var(--ok-text)]'
                          : 'text-[var(--chem)]'
                      }`}
                      title="Live adaptive difficulty adjusts after each answer"
                    >
                      <Activity className="w-3 h-3" />
                      Adaptive ·{' '}
                      {(session.adaptiveLevel ?? 'medium').charAt(0).toUpperCase() +
                        (session.adaptiveLevel ?? 'medium').slice(1)}
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onSaveNote && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isBookmarked && !noteOpen) {
                        onSaveNote(q.id, draftNote);
                      }
                      setNoteOpen((prev) => !prev);
                    }}
                    aria-label={isBookmarked ? 'Edit bookmark note' : 'Bookmark and add doubt note'}
                    className={`btn-tactile inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      isBookmarked || noteOpen
                        ? 'border-[var(--chem)]/50 bg-[var(--rev-tint)] text-[var(--chem)]'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)]'
                    }`}
                  >
                    <Bookmark className="w-3 h-3" fill={isBookmarked ? 'currentColor' : 'none'} />
                    <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Note'}</span>
                  </button>
                )}
                {onReportErrata && (
                  <button
                    type="button"
                    onClick={() => {
                      setErrataReason('typo');
                      setErrataMessage('');
                      setErrataOpen(true);
                    }}
                    aria-label="Report question issue"
                    title="Report typo or wrong answer"
                    className="btn-tactile inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--line)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--muted)] hover:text-rose-500 hover:border-rose-500/60 cursor-pointer"
                  >
                    <Flag className="w-3 h-3" />
                    <span className="hidden md:inline">Report</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowShortcuts(true)}
                  aria-label="Keyboard shortcuts"
                  title="Keyboard shortcuts (?)"
                  className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--line)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                >
                  <Keyboard className="w-3 h-3" />
                  <span>?</span>
                </button>
                <span>
                  {isAnswered
                    ? `${answer?.timeSec ?? 0}s${answer?.slow ? ' · Slow' : ''}`
                    : `Pace ${Math.max(0, Math.ceil(session.paceLeft))}s`}
                </span>
              </div>
            </div>

            <div className="h-1 w-full rounded-full bg-[var(--track)] overflow-hidden">
              <div
                className="pace-bar h-full rounded-full"
                style={{
                  width: isAnswered ? '100%' : `${pacePct}%`,
                  backgroundColor: isAnswered
                    ? isBlind
                      ? 'var(--ink)'
                      : answer?.correct
                      ? 'var(--ok-border)'
                      : 'var(--err-border)'
                    : paceColor,
                }}
              />
            </div>

            {noteOpen && onSaveNote && (
              <div className="anim-view-enter rounded-xl border border-[var(--chem)]/35 bg-[var(--surface)] p-3 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)]">
                  <span>Personal Doubt Note · {q.id}</span>
                  <span>{draftNote.length}/600</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Jot a quick memory hook, sign trick, or doubt to revisit later..."
                  className="w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] font-serif-editorial leading-relaxed focus:outline-none focus:border-[var(--chem)]"
                />
                <div className="flex items-center justify-between gap-2">
                  <div>
                    {isBookmarked && onDeleteNote && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteNote(q.id);
                          setDraftNote('');
                          setNoteOpen(false);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[var(--err-text)] hover:bg-[var(--err-tint)] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Remove bookmark
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNoteOpen(false)}
                      className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSaveNote(q.id, draftNote);
                        setNoteOpen(false);
                      }}
                      className="btn-tactile px-3 py-1 rounded-md text-[11px] font-semibold bg-[var(--chem)] text-white hover:opacity-90 cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Question & Diagram */}
          <div key={q.id} className="space-y-5 anim-view-enter relative">
            {q.svg && (
              <div className="max-w-md">
                <SvgGraph svgKey={q.svg} />
              </div>
            )}

            <div className="q-text text-[var(--ink)]">
              <ChemText text={q.q} as="div" />
            </div>

            {q.qType === 'assertion' && q.assertionText && q.reasonText && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] divide-y divide-[var(--line)] overflow-hidden">
                <div className="p-4 flex gap-3 items-start">
                  <span className="font-mono text-xs font-bold text-[var(--sigt)] shrink-0 mt-0.5">
                    Assertion (A)
                  </span>
                  <ChemText text={q.assertionText} className="text-sm text-[var(--ink)] leading-relaxed" />
                </div>
                <div className="p-4 flex gap-3 items-start">
                  <span className="font-mono text-xs font-bold text-[var(--chem)] shrink-0 mt-0.5">
                    Reason (R)
                  </span>
                  <ChemText text={q.reasonText} className="text-sm text-[var(--ink)] leading-relaxed" />
                </div>
              </div>
            )}

            {q.qType === 'match' && q.matchLeft && q.matchRight && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
                <div className="grid grid-cols-2 border-b border-[var(--line)] bg-[var(--sidebar)]/70 px-4 py-2 text-[11px] font-mono uppercase tracking-wider text-[var(--muted)]">
                  <span>List I</span>
                  <span>List II</span>
                </div>
                <div className="divide-y divide-[var(--line)]">
                  {q.matchLeft.map((left, idx) => (
                    <div key={idx} className="grid grid-cols-2 gap-3 px-4 py-2.5 text-sm text-[var(--ink)]">
                      <ChemText text={left} />
                      <ChemText text={q.matchRight?.[idx] ?? ''} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showBurst && (
              <div
                key={weakClearBurstId}
                className="pointer-events-none fixed left-1/2 top-1/3 z-50 -translate-x-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                <span className="anim-burst-ring block w-20 h-20 rounded-full border-2 border-[var(--ok-border)]" />
                {BURST_PARTICLES.map((p, i) => (
                  <span
                    key={i}
                    className="anim-burst-dot absolute left-1/2 top-1/2 w-2.5 h-2.5 rounded-full"
                    style={{
                      backgroundColor: p.c,
                      ['--bx' as string]: p.bx,
                      ['--by' as string]: p.by,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Numerical Input OR MCQ Options Grid */}
            {isNumeric ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!numericDraft.trim() || !onSubmitNumeric) return;
                  if (isAnswered && !isBlind) return;
                  onSubmitNumeric(numericDraft.trim());
                }}
                className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-[var(--chem)] uppercase tracking-wide">
                    Numerical / Integer Value
                  </span>
                  {typeof q.numericTolerance === 'number' && q.numericTolerance > 0 && (
                    <span className="text-[var(--muted)] font-mono">
                      Tolerance ±{q.numericTolerance}
                    </span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    inputMode="decimal"
                    disabled={isAnswered && !isBlind}
                    value={numericDraft}
                    onChange={(e) => setNumericDraft(e.target.value)}
                    placeholder="Enter numerical value (e.g. 4 or 0.59)"
                    aria-label="Numerical answer input"
                    className="flex-1 h-11 px-3.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] font-mono text-base text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--chem)] disabled:opacity-70"
                  />
                  <button
                    type="submit"
                    disabled={!numericDraft.trim() || (isAnswered && !isBlind)}
                    className="btn-tactile h-11 px-5 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 disabled:opacity-45 cursor-pointer shrink-0"
                  >
                    {isAnswered && isBlind ? 'Update Answer' : 'Submit Value'}
                  </button>
                </div>
                {isAnswered && !isBlind && (
                  <div className="text-xs font-mono text-[var(--ink-2)]">
                    Expected answer:{' '}
                    <strong className="text-[var(--ok-text)]">
                      {q.numericAns ?? '—'}
                    </strong>
                    {answer?.numericInput ? ` · Your entry: ${answer.numericInput}` : ''}
                  </div>
                )}
              </form>
            ) : (
              <div className={`grid gap-3 ${useTwoCol ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                {q.opts.map((opt, i) => {
                  const isElim = eliminated.has(i);
                  const isChosen = answer?.chosen === i;
                  const isCorrectOpt = q.ans === i;

                  let optClass = 'gr-opt';
                  if (isAnswered) {
                    if (isBlind) {
                      optClass = isChosen ? 'gr-opt-selected' : 'gr-opt';
                    } else if (isCorrectOpt) {
                      optClass = `gr-opt-correct ${isChosen ? 'anim-correct-glow' : ''}`;
                    } else if (isChosen && !answer?.correct) {
                      optClass = 'gr-opt-wrong anim-wrong-shake';
                    } else {
                      optClass = 'gr-opt-muted';
                    }
                  } else if (isElim) {
                    optClass += ' gr-opt-eliminated';
                  }

                  return (
                    <div
                      key={i}
                      className="relative group"
                      onContextMenu={(e) => {
                        e.preventDefault();
                        if (!isAnswered || isBlind) onToggleEliminate(i);
                      }}
                    >
                      <button
                        type="button"
                        disabled={isAnswered && !isBlind}
                        onClick={() => onSelectOption(i)}
                        className={`btn-tactile w-full text-left rounded-xl p-3.5 pr-9 flex items-start gap-3 cursor-pointer disabled:cursor-default ${optClass}`}
                      >
                        <span className="gr-opt-badge font-mono mt-0.5">{OPTION_LETTERS[i]}</span>
                        <span className="opt-label-txt text-sm leading-relaxed pt-0.5">
                          <ChemText text={opt} />
                        </span>
                      </button>
                      {(!isAnswered || isBlind) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleEliminate(i);
                          }}
                          title={isElim ? 'Restore option' : 'Eliminate option'}
                          aria-label={isElim ? `Restore option ${OPTION_LETTERS[i]}` : `Eliminate option ${OPTION_LETTERS[i]}`}
                          className="absolute right-2 top-2 p-1 rounded text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--track)] transition cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Compact Confidence Rating + Exam Tools Bar */}
            {q && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-mono text-[var(--muted)]">Confidence:</span>
                  {(['low', 'med', 'high'] as const).map((lvl) => {
                    const active = isAnswered ? answer?.confidence === lvl : pendingConfidence === lvl;
                    const label = lvl === 'low' ? 'Low' : lvl === 'med' ? 'Med' : 'High';
                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => {
                          if (isAnswered) onSetConfidence?.(lvl);
                          else onSelectPendingConfidence?.(active ? null : lvl);
                        }}
                        className={`px-2 py-1 rounded-md border text-[11px] font-semibold transition cursor-pointer ${
                          active
                            ? lvl === 'high'
                              ? 'border-[var(--ok-border)] bg-[var(--ok-tint)] text-[var(--ok-text)]'
                              : lvl === 'low'
                              ? 'border-[var(--err-border)] bg-[var(--err-tint)] text-[var(--err-text)]'
                              : 'border-[var(--sigt)] bg-[var(--selected)] text-[var(--sigt)]'
                            : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setExamTool((t) => (t === 'calc' ? 'none' : 'calc'))}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      examTool === 'calc'
                        ? 'border-[var(--sigt)] bg-[var(--selected)] text-[var(--sigt)]'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)]'
                    }`}
                  >
                    <Calculator className="w-3 h-3" />
                    Calc &amp; Units
                  </button>
                  <button
                    type="button"
                    onClick={() => setExamTool((t) => (t === 'scratch' ? 'none' : 'scratch'))}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                      examTool === 'scratch'
                        ? 'border-[var(--chem)] bg-[var(--selected)] text-[var(--chem)]'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)]'
                    }`}
                  >
                    <PenLine className="w-3 h-3" />
                    Rough Work
                  </button>
                </div>
              </div>
            )}

            {q && examTool !== 'none' && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 anim-view-enter">
                {examTool === 'calc' ? (
                  <ScientificCalc />
                ) : (
                  <ScratchpadCanvas
                    questionId={q.id}
                    initialDataUrl={scratchMap[q.id]}
                    onSaveDataUrl={(qId, dataUrl) =>
                      setScratchMap((prev) => ({ ...prev, [qId]: dataUrl }))
                    }
                    darkMode={preferences.darkMode}
                  />
                )}
              </div>
            )}

            {/* AI Doubt Coach Controls (Instant Learn only, no hints inside Blind Exam) */}
            {!isBlind && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isAnswered ? (
                      <button
                        type="button"
                        disabled={coachLoading !== null}
                        onClick={() => void handleAskCoach('hint')}
                        className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--chem)]/40 bg-[var(--surface)] text-[var(--chem)] hover:border-[var(--chem)] disabled:opacity-50 cursor-pointer"
                      >
                        {coachLoading === 'hint' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Lightbulb className="w-3.5 h-3.5" />
                        )}
                        Need a Hint?
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={coachLoading !== null}
                          onClick={() => void handleAskCoach('explain')}
                          className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--chem)]/40 bg-[var(--surface)] text-[var(--chem)] hover:border-[var(--chem)] disabled:opacity-50 cursor-pointer"
                        >
                          {coachLoading === 'explain' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Lightbulb className="w-3.5 h-3.5" />
                          )}
                          Explain ({coachLang === 'hi' ? 'Hinglish' : 'English'})
                        </button>
                        <button
                          type="button"
                          disabled={coachLoading !== null}
                          onClick={() => void handleGenerateLookalike()}
                          className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--sigt)]/40 bg-[var(--surface)] text-[var(--sigt)] hover:border-[var(--sigt)] disabled:opacity-50 cursor-pointer"
                        >
                          {coachLoading === 'lookalike' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          Lookalike Trap
                        </button>
                      </>
                    )}
                  </div>

                  <div className="inline-flex rounded-md border border-[var(--line)] bg-[var(--surface)] p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setCoachLang('en')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        coachLang === 'en' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoachLang('hi')}
                      className={`px-2 py-0.5 rounded cursor-pointer ${
                        coachLang === 'hi' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      Hinglish
                    </button>
                  </div>
                </div>

                {coachError && (
                  <div className="rounded-lg border border-[var(--err-border)]/40 bg-[var(--err-tint)] px-3 py-2 text-xs text-[var(--err-text)]">
                    {coachError}
                  </div>
                )}

                {coachText && (
                  <div className="anim-view-enter rounded-xl border border-[var(--chem)]/35 bg-[var(--surface)] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] font-mono uppercase tracking-wide text-[var(--chem)] font-semibold">
                        {coachText.mode === 'hint' ? 'Coach Hint' : `Step-by-Step (${coachLang === 'hi' ? 'Hinglish' : 'English'})`}
                      </div>
                      {isSpeechSupported() && (
                        <button
                          type="button"
                          onClick={() => {
                            if (speakingCoach) {
                              stopSpeaking();
                              setSpeakingCoach(false);
                            } else {
                              const ok = speakText(coachText.text, coachLang, () => setSpeakingCoach(false));
                              setSpeakingCoach(ok);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--line)] bg-[var(--paper)] text-[10px] font-semibold text-[var(--ink-2)] hover:border-[var(--chem)] cursor-pointer"
                        >
                          {speakingCoach ? <Square className="w-2.5 h-2.5" /> : <Volume2 className="w-2.5 h-2.5" />}
                          {speakingCoach ? 'Stop' : 'Listen'}
                        </button>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-2)] whitespace-pre-line">
                      <ChemText text={coachText.text} />
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Instant Learn Feedback & Mistake Tagging */}
          {isAnswered && !isBlind && answer && (
            <div className="space-y-3 pt-1 anim-view-enter">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={
                      answer.correct
                        ? 'font-semibold text-[var(--ok-text)]'
                        : 'font-semibold text-[var(--err-text)]'
                    }
                  >
                    {answer.correct ? 'Correct (+4)' : 'Incorrect (−1)'}
                  </span>
                  {answer.streakMsg && (
                    <>
                      <span className="text-[var(--muted)]" aria-hidden="true">·</span>
                      <span className="text-[var(--ink-2)]">{answer.streakMsg}</span>
                    </>
                  )}
                </div>
                <span className="font-mono text-[var(--muted)] tabular-nums">
                  {answer.timeSec}s {answer.slow ? '(over 25s pace)' : '(on pace)'}
                </span>
              </div>

              {!answer.correct && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-[var(--muted)] mr-1">Tag mistake:</span>
                  {MISTAKE_TAGS.map((tag) => {
                    const active = (answer.tag || 'Concept Gap') === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onSetMistakeTag(tag)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition cursor-pointer ${
                          active
                            ? 'border-[var(--err-border)] bg-[var(--err-tint)] text-[var(--err-text)]'
                            : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)]'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              )}

              <FirstPrinciplesSolution
                question={q}
                chosenIdx={answer.chosen}
                correct={answer.correct}
              />

              {lookalike && (
                <LookalikeCard data={lookalike} onDismiss={() => setLookalike(null)} />
              )}
            </div>
          )}
        </section>

        {/* Right Read-Only NTA Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
          {/* Student Card */}
          <div className="rounded-xl border border-[var(--line)] bg-[var(--sidebar)] p-4 flex items-center gap-3">
            <StudentAvatar name={studentName} photoURL={studentPhoto} size="md" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--ink)] truncate">{studentName}</div>
              <div className="text-xs text-[var(--muted)] truncate">
                {studentEmail || 'Local Practice Session'}
              </div>
            </div>
          </div>

          {/* 4-State Counters */}
          <div className="rounded-xl border border-[var(--line)] bg-[var(--sidebar)] p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--line)]">
                <span className="text-[var(--muted)]">Answered</span>
                <span className="font-mono font-semibold tabular-nums">{answeredCount}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--line)]">
                <span className="text-[var(--muted)]">Review</span>
                <span className="font-mono font-semibold tabular-nums">{flaggedCount}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--line)]">
                <span className="text-[var(--muted)]">Skipped</span>
                <span className="font-mono font-semibold tabular-nums">{skippedCount}</span>
              </div>
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--line)]">
                <span className="text-[var(--muted)]">Left</span>
                <span className="font-mono font-semibold tabular-nums">{unvisitedCount}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--line)]">
              <div className="text-[11px] font-medium text-[var(--muted)] mb-2">
                {isBlind && onJumpToQuestion
                  ? 'Question Palette (click any tile to revisit)'
                  : 'Question Palette (forward-only)'}
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto pr-1">
                {session.questions.map((item, i) => {
                  const ans = session.answers[item.id];
                  let cls = 'pal-tile';
                  if (i === session.idx) cls += ' pal-current';
                  else if (session.flagged.has(item.id)) cls += ' pal-rev';
                  else if (ans) {
                    cls += isBlind ? ' pal-blind' : ans.correct ? ' pal-ans' : ' pal-wrong';
                  } else if (session.skipped.has(item.id)) cls += ' pal-skip';
                  if (isBlind && onJumpToQuestion) {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onJumpToQuestion(i)}
                        className={`${cls} cursor-pointer hover:opacity-85 transition`}
                        aria-label={`Jump to question ${i + 1}`}
                      >
                        {i + 1}
                      </button>
                    );
                  }
                  return (
                    <span key={item.id} className={cls} aria-label={`Question ${i + 1}`}>
                      {i + 1}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--line)] text-[11px] text-[var(--muted)] leading-relaxed font-mono">
              Keys: 1–4 / A–D select · Enter next · S skip · F review · Right-click option to cross out
            </div>
          </div>
        </aside>
      </div>

      {/* Desktop Sticky Action Bar */}
      <div className="hidden sm:block sticky bottom-0 z-30 border-t border-[var(--line)] bg-[var(--paper)]/95 backdrop-blur-sm">
        <div className="max-w-[1440px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSaveNext}
              className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 cursor-pointer"
            >
              {isLast ? 'Save & Finish' : 'Save & Next'}
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onFlagNext}
              className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--rev-border)]/50 bg-[var(--rev-tint)] text-[var(--rev-border)] hover:border-[var(--rev-border)] cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              Mark for Review & Next
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="btn-tactile px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
            >
              Skip
            </button>
          </div>

          <button
            type="button"
            onClick={() => setConfirmSubmit(true)}
            className="btn-tactile px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white hover:opacity-90 cursor-pointer"
          >
            Submit Test
          </button>
        </div>
      </div>

      {/* One-Handed Mobile Bottom Thumb Bar */}
      <div
        data-testid="mobile-quiz-bar"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--line)] bg-[var(--paper)]/96 backdrop-blur-md px-2.5 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-4 gap-1.5 items-stretch">
          <button
            type="button"
            onClick={() => {
              if (isBlind && onJumpToQuestion && session.idx > 0) {
                onJumpToQuestion(session.idx - 1);
              } else {
                onFlagNext();
              }
            }}
            className="h-11 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold active:scale-95 transition cursor-pointer"
          >
            {isBlind && onJumpToQuestion && session.idx > 0 ? (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Prev</span>
              </>
            ) : (
              <>
                <Flag className="w-4 h-4 text-[var(--rev-border)]" />
                <span>Flag</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="h-11 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold active:scale-95 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>Skip</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmSubmit(true)}
            className="h-11 rounded-xl border border-[var(--sigt)]/40 bg-[var(--selected)] text-[var(--sigt)] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold active:scale-95 transition cursor-pointer"
          >
            <span className="font-mono text-[11px] font-bold">END</span>
            <span>Submit</span>
          </button>
          <button
            type="button"
            onClick={onSaveNext}
            className="h-11 rounded-xl bg-[var(--ink)] text-[var(--paper)] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold active:scale-95 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>{isLast ? 'Finish' : 'Next'}</span>
          </button>
        </div>
      </div>

      {/* Inline Exit Confirmation */}
      {confirmExit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4 shadow-xl">
            <h2 className="font-serif-editorial text-lg font-medium text-[var(--ink)]">
              Return to Chapters?
            </h2>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Answers recorded so far are already saved to your mastery bank. Returning discards only the remaining unattempted questions in this sprint.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] text-[var(--ink-2)] cursor-pointer"
              >
                Keep Solving
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmExit(false);
                  onExitHub();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] cursor-pointer"
              >
                Exit to Hub
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inline Submit Confirmation */}
      {confirmSubmit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4 shadow-xl">
            <h2 className="font-serif-editorial text-lg font-medium text-[var(--ink)]">
              Submit this sprint?
            </h2>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Answered {Object.keys(session.answers).length} of {session.questions.length} questions. Your full autopsy, Red-Pen sheet, and sprint backup will be generated immediately.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] text-[var(--ink-2)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmit(false);
                  onFinish();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white cursor-pointer"
              >
                Submit & View Autopsy
              </button>
            </div>
          </div>
        </div>
      )}
      {showShortcuts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setShowShortcuts(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard Shortcuts"
        >
          <div
            className="max-w-sm w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif-editorial text-lg font-medium text-[var(--ink)]">
                Keyboard Shortcuts
              </h2>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                aria-label="Close shortcuts"
                className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <dl className="space-y-2 text-xs">
              {[
                ['1–4 / A–D', 'Select option A–D'],
                ['Enter / Space / →', 'Save & next question'],
                ['F', 'Flag for review & next'],
                ['S', 'Skip question'],
                ['?', 'Toggle this shortcuts guide'],
                ['Esc', 'Close modal'],
              ].map(([key, desc]) => (
                <div key={key} className="flex items-center justify-between gap-3 py-1 border-b border-[var(--line)] last:border-b-0">
                  <dt className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)]">
                    {key}
                  </dt>
                  <dd className="text-[var(--muted)] text-right">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
      {errataOpen && onReportErrata && q && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setErrataOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Report question issue"
        >
          <div
            className="w-full max-w-md rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3 text-[var(--ink)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  Errata Queue · {q.id}
                </p>
                <h3 className="text-sm font-bold">Report Issue to Teacher</h3>
              </div>
              <button
                type="button"
                onClick={() => setErrataOpen(false)}
                className="p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <select
              value={errataReason}
              onChange={(e) => setErrataReason(e.target.value as typeof errataReason)}
              className="w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-xs"
            >
              <option value="typo">Typo / Wording</option>
              <option value="wrong_answer">Wrong Answer Key</option>
              <option value="formula">Formula / Notation Glitch</option>
              <option value="diagram">Diagram Missing / Unclear</option>
              <option value="other">Other</option>
            </select>
            <textarea
              rows={3}
              value={errataMessage}
              onChange={(e) => setErrataMessage(e.target.value)}
              placeholder="Briefly explain what looks incorrect (min 3 characters)…"
              className="w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2 text-xs outline-none focus:border-[var(--sigt)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setErrataOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-[var(--line)] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={errataBusy || errataMessage.trim().length < 3}
                onClick={async () => {
                  setErrataBusy(true);
                  try {
                    await onReportErrata(q.id, q.ch, errataReason, errataMessage.trim());
                    setErrataOpen(false);
                  } finally {
                    setErrataBusy(false);
                  }
                }}
                className="px-4 py-1.5 rounded-lg bg-[var(--sigt)] text-[#070a0f] text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {errataBusy ? 'Sending…' : 'Submit Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
