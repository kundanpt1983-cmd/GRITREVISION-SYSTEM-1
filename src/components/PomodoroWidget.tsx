import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer, X } from 'lucide-react';
import { playCue } from '../utils/audioCue';
import { formatPomodoro } from '../utils/examLogic';

interface PomodoroWidgetProps {
  soundEnabled: boolean;
  externalOpen?: boolean;
  onExternalClose?: () => void;
}

const FOCUS_SEC = 25 * 60;
const BREAK_SEC = 5 * 60;

export function PomodoroWidget({
  soundEnabled,
  externalOpen,
  onExternalClose,
}: PomodoroWidgetProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SEC);
  const [running, setRunning] = useState(false);

  const isOpen = externalOpen !== undefined ? externalOpen : open;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playCue('clear', soundEnabled);
          const nextMode = mode === 'focus' ? 'break' : 'focus';
          setMode(nextMode);
          return nextMode === 'focus' ? FOCUS_SEC : BREAK_SEC;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, soundEnabled]);

  const switchMode = (next: 'focus' | 'break') => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(next === 'focus' ? FOCUS_SEC : BREAK_SEC);
  };

  const reset = () => {
    setRunning(false);
    setSecondsLeft(mode === 'focus' ? FOCUS_SEC : BREAK_SEC);
  };

  const close = () => {
    setOpen(false);
    onExternalClose?.();
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Pomodoro focus timer"
        title="Pomodoro Focus Timer"
        className="no-print btn-tactile hidden sm:inline-flex fixed bottom-5 right-5 z-40 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs font-mono font-semibold text-[var(--ink)] shadow-md hover:border-[var(--ink)] cursor-pointer"
      >
        <Timer className={`w-3.5 h-3.5 ${running ? 'text-[var(--sigt)]' : 'text-[var(--muted)]'}`} />
        <span className="tabular-nums">{formatPomodoro(secondsLeft)}</span>
      </button>
    );
  }

  return (
    <div
      className="no-print anim-view-enter fixed bottom-20 sm:bottom-5 right-4 z-40 w-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-xl space-y-3"
      role="region"
      aria-label="Pomodoro focus timer"
    >
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
          <Timer className="w-3.5 h-3.5 text-[var(--sigt)]" />
          Focus Timer
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close focus timer"
          className="p-1 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--line)] bg-[var(--paper)] p-0.5">
        <button
          type="button"
          onClick={() => switchMode('focus')}
          className={`py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
            mode === 'focus'
              ? 'bg-[var(--ink)] text-[var(--paper)]'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          Focus 25m
        </button>
        <button
          type="button"
          onClick={() => switchMode('break')}
          className={`py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
            mode === 'break'
              ? 'bg-[var(--ok-border)] text-white'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          Break 5m
        </button>
      </div>

      <div className="text-center font-mono text-3xl font-semibold tabular-nums text-[var(--ink)] py-1">
        {formatPomodoro(secondsLeft)}
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white hover:opacity-90 cursor-pointer"
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {running ? 'Pause' : 'Start'}
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label="Reset timer"
          className="btn-tactile p-2 rounded-lg border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
