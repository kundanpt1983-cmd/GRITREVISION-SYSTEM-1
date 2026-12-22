import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  GripVertical,
  Lightbulb,
  RotateCcw,
  Shuffle,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ORDERING_PUZZLES } from '../data/orderingPuzzles';
import { CH_MAP } from '../data/questionBank';
import type { SubjectId } from '../types/grit';
import {
  evaluateOrderAttempt,
  moveOrderItem,
  scrambleOrderIds,
} from '../utils/activeRecallLogic';
import { useSpeechPlayer } from '../utils/useSpeechPlayer';
import { ChemText } from './ChemText';

interface OrderingPuzzleLabProps {
  onPlayCue: (kind: 'tick' | 'correct' | 'wrong') => void;
}

type BranchFilter = 'all' | SubjectId;

export function OrderingPuzzleLab({ onPlayCue }: OrderingPuzzleLabProps) {
  const [branch, setBranch] = useState<BranchFilter>('all');
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [seed, setSeed] = useState(1);
  const [checked, setChecked] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => new Set());
  const speech = useSpeechPlayer();

  const pool = useMemo(
    () => (branch === 'all' ? ORDERING_PUZZLES : ORDERING_PUZZLES.filter((p) => p.subject === branch)),
    [branch]
  );

  const puzzle = pool[puzzleIdx] ?? pool[0] ?? ORDERING_PUZZLES[0];
  const correctIds = useMemo(() => puzzle.items.map((x) => x.id), [puzzle]);
  const [orderIds, setOrderIds] = useState<string[]>(() => scrambleOrderIds(ORDERING_PUZZLES[0].items.map((x) => x.id), 1));

  // Reset scrambled order safely whenever puzzle or seed changes
  const activeOrder = useMemo(() => {
    const valid = orderIds.length === correctIds.length && orderIds.every((id) => correctIds.includes(id));
    return valid ? orderIds : scrambleOrderIds(correctIds, seed);
  }, [orderIds, correctIds, seed]);

  const itemById = useMemo(() => {
    const m = new Map<string, (typeof puzzle.items)[number]>();
    for (const item of puzzle.items) m.set(item.id, item);
    return m;
  }, [puzzle]);

  const evaluation = useMemo(
    () => (checked ? evaluateOrderAttempt(activeOrder, correctIds) : null),
    [checked, activeOrder, correctIds]
  );

  const loadPuzzle = (nextIdx: number, nextSeed = seed + 1) => {
    const next = pool[nextIdx] ?? pool[0];
    if (!next) return;
    speech.stop();
    setPuzzleIdx(nextIdx);
    setSeed(nextSeed);
    setOrderIds(scrambleOrderIds(next.items.map((x) => x.id), nextSeed));
    setChecked(false);
    setShowHint(false);
    setSelectedSlot(null);
    onPlayCue('tick');
  };

  const handleBranch = (next: BranchFilter) => {
    speech.stop();
    setBranch(next);
    const nextPool = next === 'all' ? ORDERING_PUZZLES : ORDERING_PUZZLES.filter((p) => p.subject === next);
    const nextPuzzle = nextPool[0] ?? ORDERING_PUZZLES[0];
    const nextSeed = seed + 1;
    setPuzzleIdx(0);
    setSeed(nextSeed);
    setOrderIds(scrambleOrderIds(nextPuzzle.items.map((x) => x.id), nextSeed));
    setChecked(false);
    setShowHint(false);
    setSelectedSlot(null);
    onPlayCue('tick');
  };

  const reorder = (from: number, to: number) => {
    if (from === to) return;
    setOrderIds(moveOrderItem(activeOrder, from, to));
    setChecked(false);
    setSelectedSlot(null);
    onPlayCue('tick');
  };

  const handleTapTile = (idx: number) => {
    if (selectedSlot === null) {
      setSelectedSlot(idx);
      onPlayCue('tick');
      return;
    }
    if (selectedSlot === idx) {
      setSelectedSlot(null);
      return;
    }
    const swapped = [...activeOrder];
    [swapped[selectedSlot], swapped[idx]] = [swapped[idx], swapped[selectedSlot]];
    setOrderIds(swapped);
    setChecked(false);
    setSelectedSlot(null);
    onPlayCue('tick');
  };

  const handleCheck = () => {
    const ev = evaluateOrderAttempt(activeOrder, correctIds);
    setChecked(true);
    if (ev.exactMatch) {
      setSolvedIds((prev) => new Set(prev).add(puzzle.id));
      onPlayCue('correct');
    } else {
      onPlayCue('wrong');
    }
  };

  const handleReveal = () => {
    setOrderIds([...correctIds]);
    setChecked(true);
    setShowHint(true);
    onPlayCue('tick');
  };

  const handleShuffle = () => {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    setOrderIds(scrambleOrderIds(correctIds, nextSeed));
    setChecked(false);
    setSelectedSlot(null);
    onPlayCue('tick');
  };

  const chMeta = CH_MAP[puzzle.chapterId];

  return (
    <div className="space-y-5">
      {/* Top Filter & Score Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter ordering puzzles by branch"
          className="inline-flex items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 gap-0.5"
        >
          {(
            [
              { id: 'all', label: `All (${ORDERING_PUZZLES.length})` },
              { id: 'organic', label: 'Organic' },
              { id: 'inorganic', label: 'Inorganic' },
              { id: 'physical', label: 'Physical' },
            ] as const
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              role="tab"
              aria-selected={branch === b.id}
              onClick={() => handleBranch(b.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                branch === b.id
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="font-mono text-xs text-[var(--muted)] tabular-nums">
          Solved <strong className="text-[var(--ok-text)]">{solvedIds.size}</strong> / {ORDERING_PUZZLES.length} trends
        </div>
      </div>

      {/* Horizontal Puzzle Picker */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {pool.map((p, idx) => {
          const active = p.id === puzzle.id;
          const solved = solvedIds.has(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => loadPuzzle(idx)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                active
                  ? 'border-[var(--sigt)] bg-[var(--selected)] text-[var(--ink)] font-semibold'
                  : solved
                  ? 'border-[var(--ok-border)]/50 bg-[var(--ok-tint)]/60 text-[var(--ok-text)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)]'
              }`}
            >
              {solved && <Check className="w-3 h-3" />}
              {p.title}
            </button>
          );
        })}
      </div>

      {/* Main Puzzle Card */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--muted)]">
              <span className="uppercase font-semibold text-[var(--chem)]">
                {chMeta?.short ?? puzzle.chapterId}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--sigt)] font-semibold">{puzzle.directionLabel}</span>
            </div>
            <h2 className="font-serif-editorial text-xl sm:text-2xl font-medium text-[var(--ink)]">
              {puzzle.title}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--ink-2)] leading-relaxed">
              <ChemText text={puzzle.prompt} />
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--chem)] cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[var(--chem)]" />
              {showHint ? 'Hide Hints' : 'Hints'}
            </button>
            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Shuffle
            </button>
          </div>
        </div>

        <p className="text-[11px] font-mono text-[var(--muted)]">
          Tap two rows to swap, drag to reorder, or use ↑ / ↓ arrows. Top = lowest / first · Bottom = highest / last.
        </p>

        {/* Sortable Slots */}
        <ol className="space-y-2.5" aria-label="Reorder items from lowest to highest">
          {activeOrder.map((id, idx) => {
            const item = itemById.get(id);
            if (!item) return null;
            const isSelected = selectedSlot === idx;
            const isRight = evaluation?.correctPositions[idx];
            const showState = Boolean(evaluation);

            return (
              <li
                key={id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null) reorder(dragIdx, idx);
                  setDragIdx(null);
                }}
                onDragEnd={() => setDragIdx(null)}
                className={`rounded-xl border px-3.5 py-3 flex items-center gap-3 transition select-none ${
                  showState
                    ? isRight
                      ? 'border-[var(--ok-border)] bg-[var(--ok-tint)]/65'
                      : 'border-[var(--err-border)] bg-[var(--err-tint)]/65'
                    : isSelected
                    ? 'border-[var(--sigt)] bg-[var(--selected)] ring-1 ring-[var(--sigt)]/40'
                    : 'border-[var(--line)] bg-[var(--paper)] hover:border-[var(--ink)]/45'
                }`}
              >
                <span className="text-[var(--muted)] cursor-grab active:cursor-grabbing shrink-0" aria-hidden="true">
                  <GripVertical className="w-4 h-4" />
                </span>
                <span className="w-6 h-6 rounded-md bg-[var(--surface)] border border-[var(--line)] font-mono text-xs font-semibold text-[var(--ink)] flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>

                <button
                  type="button"
                  onClick={() => handleTapTile(idx)}
                  className="flex-1 text-left min-w-0 cursor-pointer"
                >
                  <div className="text-sm sm:text-base font-semibold text-[var(--ink)]">
                    <ChemText text={item.label} />
                  </div>
                  {(showHint || checked) && item.hint && (
                    <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5">
                      {item.hint}
                    </div>
                  )}
                </button>

                {showState && (
                  <span className="shrink-0" aria-label={isRight ? 'Correct position' : 'Wrong position'}>
                    {isRight ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--ok-text)]" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[var(--err-text)]" />
                    )}
                  </span>
                )}

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => reorder(idx, idx - 1)}
                    aria-label={`Move ${item.label} up`}
                    className="p-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === activeOrder.length - 1}
                    onClick={() => reorder(idx, idx + 1)}
                    aria-label={`Move ${item.label} down`}
                    className="p-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCheck}
              data-testid="btn-check-order"
              className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--sigt)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Check Order
            </button>
            <button
              type="button"
              onClick={handleReveal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reveal Correct
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadPuzzle((puzzleIdx + 1) % pool.length)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            Next Puzzle →
          </button>
        </div>

        {/* Feedback Banner */}
        {evaluation && (
          <div
            className={`rounded-xl border p-4 space-y-2 anim-view-enter ${
              evaluation.exactMatch
                ? 'border-[var(--ok-border)]/60 bg-[var(--ok-tint)]/55'
                : 'border-[var(--err-border)]/50 bg-[var(--err-tint)]/45'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`text-sm font-semibold ${
                  evaluation.exactMatch ? 'text-[var(--ok-text)]' : 'text-[var(--err-text)]'
                }`}
              >
                {evaluation.exactMatch
                  ? 'Exact Order! Locked in.'
                  : `${evaluation.correctCount} / ${evaluation.total} positions right — swap the red rows and check again.`}
              </div>
              {speech.supported && (
                <button
                  type="button"
                  onClick={() =>
                    speech.speakOne(puzzle.id, `${puzzle.title}. ${puzzle.explanation} Trap: ${puzzle.trap}`)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--line)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--ink-2)] hover:border-[var(--chem)] cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" />
                  {speech.isPlaying && speech.activeId === puzzle.id ? 'Stop' : 'Listen'}
                </button>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed">
              <ChemText text={puzzle.explanation} />
            </p>
            <p className="text-xs text-[var(--err-text)] font-medium leading-relaxed">
              <strong>Trap:</strong> <ChemText text={puzzle.trap} />
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
