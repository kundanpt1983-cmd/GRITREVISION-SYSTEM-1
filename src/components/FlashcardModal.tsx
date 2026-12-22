import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  NotebookPen,
  RotateCw,
  Shuffle,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { ALL_QUESTIONS, CH_MAP } from '../data/questionBank';
import type { Question, StudentNote, StudentProgress, SubjectId } from '../types/grit';
import {
  buildWrongNoteCards,
  loadFlashcardSrs,
  rateSrsCard,
  saveFlashcardSrs,
  type SrsMap,
} from '../utils/activeRecallLogic';
import { getDisplayRedPen } from '../utils/gritLogic';
import { useSpeechPlayer } from '../utils/useSpeechPlayer';
import { ChemText } from './ChemText';

interface FlashcardModalProps {
  open: boolean;
  onClose: () => void;
  progress?: StudentProgress;
  notes?: Record<string, StudentNote>;
  initialDeck?: 'redpen' | 'wrong_notes';
}

type BranchFilter = 'all' | SubjectId;
type DeckMode = 'redpen' | 'wrong_notes';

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

export function FlashcardModal({
  open,
  onClose,
  progress,
  notes = {},
  initialDeck = 'redpen',
}: FlashcardModalProps) {
  const [deckMode, setDeckMode] = useState<DeckMode>(initialDeck);
  const [branch, setBranch] = useState<BranchFilter>('all');
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [deckSeed, setDeckSeed] = useState(0);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<Set<string>>(() => loadKnownIds());
  const [srsMap, setSrsMap] = useState<SrsMap>(() => loadFlashcardSrs());
  const [ratingCounts, setRatingCounts] = useState({ again: 0, hard: 0, easy: 0 });
  const speech = useSpeechPlayer();

  useEffect(() => {
    if (open) setDeckMode(initialDeck);
  }, [open, initialDeck]);

  useEffect(() => {
    try {
      window.localStorage.setItem(KNOWN_STORAGE_KEY, JSON.stringify(Array.from(knownIds)));
    } catch {
      // Ignore storage quota errors
    }
  }, [knownIds]);

  useEffect(() => {
    saveFlashcardSrs(srsMap);
  }, [srsMap]);

  const wrongNoteCards = useMemo(() => {
    if (!progress) return [];
    return buildWrongNoteCards(progress, notes, srsMap, ALL_QUESTIONS);
  }, [progress, notes, srsMap]);

  const dueWrongCount = useMemo(
    () => wrongNoteCards.filter((c) => c.isDue).length,
    [wrongNoteCards]
  );

  const deck = useMemo<Array<{ q: Question; personalNote?: string; isDue?: boolean; source?: string }>>(() => {
    if (deckMode === 'wrong_notes') {
      const filtered = wrongNoteCards
        .filter((c) => branch === 'all' || (CH_MAP[c.question.ch]?.subject ?? 'physical') === branch)
        .filter((c) => !unmasteredOnly || c.isDue)
        .map((c) => ({
          q: c.question,
          personalNote: c.personalNote,
          isDue: c.isDue,
          source: c.source,
        }));
      return deckSeed > 0 ? shuffleList(filtered) : filtered;
    }

    const pool = ALL_QUESTIONS.filter((q) => {
      if (!q.redPen || q.redPen.trim().length < 10) return false;
      if (branch !== 'all' && (CH_MAP[q.ch]?.subject ?? 'physical') !== branch) return false;
      if (unmasteredOnly && knownIds.has(q.id)) return false;
      return true;
    });
    const ordered = deckSeed > 0 ? shuffleList(pool) : pool;
    return ordered.slice(0, 60).map((q) => ({ q }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckMode, wrongNoteCards, branch, deckSeed, unmasteredOnly]);

  const entry = deck[idx] ?? null;
  const card = entry?.q ?? null;

  useEffect(() => {
    setIdx(0);
    setFlipped(false);
    speech.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckMode, branch, deckSeed, unmasteredOnly]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        speech.stop();
        onClose();
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setFlipped((f) => !f);
      }
      if (e.key === 'ArrowRight') {
        speech.stop();
        setFlipped(false);
        setIdx((i) => Math.min(deck.length - 1, i + 1));
      }
      if (e.key === 'ArrowLeft') {
        speech.stop();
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
  }, [open, onClose, deck.length, card, speech]);

  if (!open) return null;

  const progressPct = deck.length ? Math.round(((idx + 1) / deck.length) * 100) : 0;
  const knownCount = deck.filter((item) => knownIds.has(item.q.id)).length;
  const isKnown = card ? knownIds.has(card.id) : false;
  const cardSrs = card ? srsMap[card.id] : undefined;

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
    speech.stop();
    setRatingCounts((r) => ({ ...r, [rating]: r[rating] + 1 }));
    setSrsMap((prev) => ({
      ...prev,
      [card.id]: rateSrsCard(prev[card.id], rating),
    }));
    setKnownIds((prev) => {
      const next = new Set(prev);
      if (rating === 'easy') next.add(card.id);
      else next.delete(card.id);
      return next;
    });
    setFlipped(false);
    if (idx < deck.length - 1) setIdx((i) => i + 1);
  };

  const handleClose = () => {
    speech.stop();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Red-Pen and Wrong Notes Flashcard Flip Mode"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[var(--selected)] text-[var(--sigt)] flex items-center justify-center shrink-0">
              {deckMode === 'wrong_notes' ? <NotebookPen className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
            </span>
            <div className="min-w-0">
              <h2 className="font-serif-editorial text-lg font-semibold text-[var(--ink)] leading-tight">
                {deckMode === 'wrong_notes' ? 'My Wrong Notes (Spaced)' : 'Red-Pen Flashcards'}
              </h2>
              <p className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                {deckMode === 'wrong_notes'
                  ? `${dueWrongCount} due now · Card ${deck.length ? idx + 1 : 0} / ${deck.length}`
                  : `${knownCount} marked known · Card ${deck.length ? idx + 1 : 0} / ${deck.length}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {speech.supported && card && (
              <button
                type="button"
                onClick={() => {
                  const txt = flipped
                    ? `${getDisplayRedPen(card)}${entry?.personalNote ? `. Your note: ${entry.personalNote}` : ''}`
                    : card.q;
                  speech.speakOne(card.id, txt);
                }}
                aria-label={speech.isPlaying ? 'Stop reading card' : 'Read card aloud'}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[11px] font-semibold text-[var(--ink-2)] hover:border-[var(--chem)] cursor-pointer"
              >
                {speech.isPlaying ? <Square className="w-3 h-3" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{speech.isPlaying ? 'Stop' : 'Listen'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Flashcards"
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Deck Mode Switch */}
        {progress && (
          <div className="px-5 py-2 border-b border-[var(--line)] bg-[var(--paper)]/55 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5">
              <button
                type="button"
                onClick={() => setDeckMode('redpen')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition ${
                  deckMode === 'redpen'
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                All Red-Pen Traps
              </button>
              <button
                type="button"
                onClick={() => setDeckMode('wrong_notes')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition ${
                  deckMode === 'wrong_notes'
                    ? 'bg-[var(--sigt)] text-white'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                My Wrong Notes ({wrongNoteCards.length})
              </button>
            </div>
            {cardSrs && (
              <span className="font-mono text-[10px] text-[var(--muted)]">
                Next review: {cardSrs.intervalDays === 0 ? '10 min' : `${cardSrs.intervalDays}d`} · Ease {cardSrs.ease}
              </span>
            )}
          </div>
        )}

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
              {deckMode === 'wrong_notes'
                ? unmasteredOnly
                  ? 'Due only: On'
                  : 'Due only'
                : unmasteredOnly
                ? 'Unmastered only: On'
                : 'Unmastered only'}
            </button>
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="font-semibold text-[var(--sigt)] uppercase">
                  {CH_MAP[card.ch]?.short ?? card.ch} · {card.box}
                </span>
                <div className="flex items-center gap-1.5">
                  {entry?.source && (
                    <span className="px-2 py-0.5 rounded border border-[var(--chem)]/35 bg-[var(--surface)] text-[var(--chem)] uppercase text-[10px]">
                      {entry.source === 'both' ? 'Weak + Note' : entry.source === 'note' ? 'My Note' : 'Weak'}
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]">
                    {flipped ? 'RED-PEN RULE' : 'QUESTION'}
                  </span>
                </div>
              </div>

              <div className="my-5 anim-guide-stage space-y-3" key={`${card.id}-${flipped ? 'b' : 'f'}`}>
                {flipped ? (
                  <>
                    <div className="font-serif-editorial text-xl sm:text-2xl font-medium text-[var(--ink)] leading-snug">
                      <ChemText text={getDisplayRedPen(card)} />
                    </div>
                    {entry?.personalNote && (
                      <div className="rounded-lg border border-[var(--chem)]/35 bg-[var(--surface)] p-3 text-xs text-[var(--ink)] leading-relaxed">
                        <strong className="text-[var(--chem)] font-mono uppercase text-[10px] mr-1.5">
                          Your Note:
                        </strong>
                        <ChemText text={entry.personalNote} />
                      </div>
                    )}
                    <div className="text-xs text-[var(--ok-text)] font-medium">
                      Correct option: <ChemText text={card.opts[card.ans] ?? ''} />
                    </div>
                  </>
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
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--ink)]">
                {deckMode === 'wrong_notes'
                  ? 'No wrong-note flashcards yet!'
                  : 'No flashcards found for this filter.'}
              </p>
              <p className="text-xs text-[var(--muted)] max-w-sm mx-auto">
                {deckMode === 'wrong_notes'
                  ? 'Any question you miss or attach a personal doubt note to automatically turns into a spaced flashcard here.'
                  : 'Try switching branches or turning off the filter.'}
              </p>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-3.5 border-t border-[var(--line)] bg-[var(--sidebar)]/60 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                speech.stop();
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
                speech.stop();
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
                Again · 10m{ratingCounts.again > 0 ? ` (${ratingCounts.again})` : ''}
              </button>
              <button
                type="button"
                onClick={() => rateCard('hard')}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--accent-warm)]/45 bg-[var(--rev-tint)] text-[var(--accent-warm)] hover:border-[var(--accent-warm)] cursor-pointer"
              >
                Hard · 1–2d{ratingCounts.hard > 0 ? ` (${ratingCounts.hard})` : ''}
              </button>
              <button
                type="button"
                onClick={() => rateCard('easy')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--ok-border)]/50 bg-[var(--ok-tint)] text-[var(--ok-text)] hover:border-[var(--ok-border)] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Easy · 3d+{ratingCounts.easy > 0 ? ` (${ratingCounts.easy})` : ''}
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
