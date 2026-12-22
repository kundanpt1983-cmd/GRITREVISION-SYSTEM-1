import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  RotateCw,
  Shuffle,
  X,
} from 'lucide-react';
import { ALL_QUESTIONS, CH_MAP } from '../data/questionBank';
import type { Question, SubjectId } from '../types/grit';
import { getDisplayRedPen } from '../utils/gritLogic';
import { ChemText } from './ChemText';

interface FlashcardModalProps {
  open: boolean;
  onClose: () => void;
}

type BranchFilter = 'all' | SubjectId;

function shuffleList<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const KNOWN_STORAGE_KEY = 'grit_flashcards_known_v1';

function loadKnownIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(KNOWN_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function FlashcardModal({ open, onClose }: FlashcardModalProps) {
  const [branch, setBranch] = useState<BranchFilter>('all');
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [deckSeed, setDeckSeed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<Set<string>>(() => loadKnownIds());
  const [ratingCounts, setRatingCounts] = useState({ again: 0, hard: 0, easy: 0 });

  useEffect(() => {
    try {
      window.localStorage.setItem(KNOWN_STORAGE_KEY, JSON.stringify(Array.from(knownIds)));
    } catch {
      // Ignore storage quota errors
    }
  }, [knownIds]);

  const deck = useMemo<Question[]>(() => {
    const pool = ALL_QUESTIONS.filter((q) => {
      if (!q.redPen || q.redPen.trim().length < 10) return false;
      if (branch !== 'all' && (CH_MAP[q.ch]?.subject ?? 'physical') !== branch) return false;
      if (unmasteredOnly && knownIds.has(q.id)) return false;
      return true;
    });
    const ordered = deckSeed > 0 ? shuffleList(pool) : pool;
    return ordered.slice(0, 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branch, deckSeed, unmasteredOnly]);

  const card = deck[idx] ?? null;

  useEffect(() => {
    setIdx(0);
    setFlipped(false);
  }, [branch, deckSeed, unmasteredOnly]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
      if (e.key === 'ArrowRight') {
        setFlipped(false);
        setIdx((i) => Math.min(deck.length - 1, i + 1));
      }
      if (e.key === 'ArrowLeft') {
        setFlipped(false);
        setIdx((i) => Math.max(0, i - 1));
      }
      if (e.key.toLowerCase() === 'k' && card) {
        setKnownIds((prev) => {
          const next = new Set(prev);
          if (next.has(card.id)) next.delete(card.id);
          else next.add(card.id);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, deck.length, card]);

  if (!open) return null;

  const progressPct = deck.length ? Math.round(((idx + 1) / deck.length) * 100) : 0;
  const knownCount = deck.filter((q) => knownIds.has(q.id)).length;
  const isKnown = card ? knownIds.has(card.id) : false;

  const toggleKnown = () => {
    if (!card) return;
    setKnownIds((prev) => {
      const next = new Set(prev);
      if (next.has(card.id)) next.delete(card.id);
      else next.add(card.id);
      return next;
    });
  };

  const rateCard = (rating: 'again' | 'hard' | 'easy') => {
    if (!card) return;
    setRatingCounts((r) => ({ ...r, [rating]: r[rating] + 1 }));
    setKnownIds((prev) => {
      const next = new Set(prev);
      if (rating === 'easy') next.add(card.id);
      else next.delete(card.id);
      return next;
    });
    setFlipped(false);
    if (idx < deck.length - 1) setIdx((i) => i + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Red-Pen Flashcard Flip Mode"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[var(--selected)] text-[var(--sigt)] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-serif-editorial text-lg font-semibold text-[var(--ink)] leading-tight">
                Red-Pen Flashcards
              </h2>
              <p className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                {knownCount} marked known · Card {deck.length ? idx + 1 : 0} / {deck.length}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Flashcards"
            className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Branch Filter + Shuffle */}
        <div className="px-5 py-3 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--paper)] p-0.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'physical', label: 'Physical' },
                { id: 'inorganic', label: 'Inorganic' },
                { id: 'organic', label: 'Organic' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBranch(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                  branch === tab.id
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setUnmasteredOnly((u) => !u)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                unmasteredOnly
                  ? 'border-[var(--sigt)] bg-[var(--selected)] text-[var(--sigt)]'
                  : 'border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)]'
              }`}
            >
              {unmasteredOnly ? 'Unmastered only: On' : 'Unmastered only'}
            </button>
            {knownIds.size > 0 && (
              <button
                type="button"
                onClick={() => setKnownIds(new Set())}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
              >
                Reset known ({knownIds.size})
              </button>
            )}
            <button
              type="button"
              onClick={() => setDeckSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Shuffle
            </button>
          </div>
        </div>

        {/* Progress hairline */}
        <div className="h-1 bg-[var(--track)]">
          <div
            className="h-full bg-[var(--sigt)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Interactive Flip Card */}
        <div className="p-5 sm:p-6">
          {card ? (
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className={`w-full min-h-[240px] rounded-2xl border p-6 sm:p-8 text-left flex flex-col justify-between transition-all duration-300 cursor-pointer ${
                flipped
                  ? 'border-[var(--ok-border)]/50 bg-[var(--ok-tint)]/45'
                  : 'border-[var(--line)] bg-[var(--paper)] hover:border-[var(--sigt)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="font-semibold text-[var(--sigt)] uppercase">
                  {CH_MAP[card.ch]?.short ?? card.ch} · {card.box}
                </span>
                <span className="px-2 py-0.5 rounded border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]">
                  {flipped ? 'RED-PEN RULE' : 'QUESTION'}
                </span>
              </div>

              <div className="my-5 anim-guide-stage" key={`${card.id}-${flipped ? 'b' : 'f'}`}>
                {flipped ? (
                  <div className="space-y-3">
                    <div className="font-serif-editorial text-xl sm:text-2xl font-medium text-[var(--ink)] leading-snug">
                      <ChemText text={getDisplayRedPen(card)} />
                    </div>
                    <div className="text-xs text-[var(--ok-text)] font-medium">
                      Correct option: <ChemText text={card.opts[card.ans] ?? ''} />
                    </div>
                  </div>
                ) : (
                  <div className="font-serif-editorial text-lg sm:text-xl text-[var(--ink)] leading-relaxed">
                    <ChemText text={card.q} />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)]">
                <span className="inline-flex items-center gap-1">
                  <RotateCw className="w-3 h-3" />
                  Tap card or press Space to flip
                </span>
                {card.style === 'nta' && (
                  <span className="text-[var(--accent-warm)] font-semibold">NTA Trap</span>
                )}
              </div>
            </button>
          ) : (
            <div className="py-12 text-center text-sm text-[var(--muted)]">
              No flashcards found for this branch.
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-3.5 border-t border-[var(--line)] bg-[var(--sidebar)]/60 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIdx((i) => Math.max(0, i - 1));
              }}
              disabled={idx === 0}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIdx((i) => Math.min(deck.length - 1, i + 1));
              }}
              disabled={idx >= deck.length - 1}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] disabled:opacity-35 cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {flipped && card ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => rateCard('again')}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--err-border)]/45 bg-[var(--err-tint)]/60 text-[var(--err-text)] hover:border-[var(--err-border)] cursor-pointer"
              >
                Again{ratingCounts.again > 0 ? ` (${ratingCounts.again})` : ''}
              </button>
              <button
                type="button"
                onClick={() => rateCard('hard')}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--accent-warm)]/45 bg-[var(--rev-tint)] text-[var(--accent-warm)] hover:border-[var(--accent-warm)] cursor-pointer"
              >
                Hard{ratingCounts.hard > 0 ? ` (${ratingCounts.hard})` : ''}
              </button>
              <button
                type="button"
                onClick={() => rateCard('easy')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--ok-border)]/50 bg-[var(--ok-tint)] text-[var(--ok-text)] hover:border-[var(--ok-border)] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Easy{ratingCounts.easy > 0 ? ` (${ratingCounts.easy})` : ''}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={toggleKnown}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                isKnown
                  ? 'border-[var(--ok-border)] bg-[var(--ok-tint)] text-[var(--ok-text)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)]'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              {isKnown ? 'Marked Known' : 'Got It (K)'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
