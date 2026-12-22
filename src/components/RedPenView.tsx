import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Layers,
  List,
  Play,
  Printer,
  RotateCcw,
  Search,
  Square,
  Volume2,
} from 'lucide-react';
import { ALL_QUESTIONS, CH_MAP, CHAPTERS } from '../data/questionBank';
import type { ChapterId, Question } from '../types/grit';
import { getDisplayRedPen } from '../utils/gritLogic';
import { isSpeechSupported, speakText, stopSpeaking } from '../utils/speechCue';
import { ChemText } from './ChemText';
import { FirstPrinciplesSolution } from './FirstPrinciplesSolution';
import { SvgGraph } from './SvgGraph';

interface RedPenViewProps {
  initialChapter?: ChapterId | 'all';
  onSprintQuestions: (title: string, list: Question[]) => void;
  onCopied: (count: number) => void;
}

export function RedPenView({
  initialChapter = 'all',
  onSprintQuestions,
  onCopied,
}: RedPenViewProps) {
  const [chapter, setChapter] = useState<ChapterId | 'all'>(initialChapter);
  const [box, setBox] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'list' | 'cards'>('list');
  const [cardIdx, setCardIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [swipeStartX, setSwipeStartX] = useState<number | null>(null);
  const [dragX, setDragX] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    stopSpeaking();
    setSpeaking(false);
    return () => stopSpeaking();
  }, [cardIdx, mode]);

  useEffect(() => {
    setChapter(initialChapter);
    setBox('all');
    setCardIdx(0);
    setRevealed(false);
  }, [initialChapter]);

  const boxes = useMemo(() => {
    const src = chapter === 'all' ? ALL_QUESTIONS : ALL_QUESTIONS.filter((q) => q.ch === chapter);
    return Array.from(new Set(src.map((q) => q.box)));
  }, [chapter]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return ALL_QUESTIONS.filter((q) => {
      if (chapter !== 'all' && q.ch !== chapter) return false;
      if (box !== 'all' && q.box !== box) return false;
      if (!needle) return true;
      return (
        q.q.toLowerCase().includes(needle) ||
        q.redPen.toLowerCase().includes(needle) ||
        q.box.toLowerCase().includes(needle) ||
        q.id.toLowerCase().includes(needle)
      );
    });
  }, [chapter, box, query]);

  useEffect(() => {
    if (cardIdx >= filtered.length) setCardIdx(0);
    setRevealed(false);
  }, [filtered.length, cardIdx]);

  // Flashcard keyboard navigation
  useEffect(() => {
    if (mode !== 'cards' || filtered.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      if (e.key === ' ') {
        e.preventDefault();
        setRevealed((r) => !r);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCardIdx((i) => (i + 1) % filtered.length);
        setRevealed(false);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCardIdx((i) => (i - 1 + filtered.length) % filtered.length);
        setRevealed(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, filtered.length]);

  const handleCopyVisible = async () => {
    const md = filtered
      .map((q, i) => {
        const ch = CH_MAP[q.ch];
        return `${i + 1}. **[${q.id} · ${ch?.short ?? q.ch} · ${q.box}]** ${getDisplayRedPen(q)}`;
      })
      .join('\n');
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      onCopied(filtered.length);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const currentCard = filtered[cardIdx];

  const handlePrintPdf = () => {
    window.print();
  };

  return (
    <main className="print-redpen-sheet max-w-6xl mx-auto px-5 py-8 space-y-6">
      {/* Print-only clean header */}
      <div className="hidden print:block pb-3 mb-4 border-b-2 border-[#17171b]">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="font-serif-editorial text-2xl font-semibold text-[#17171b]">
            GRIT · Red-Pen Revision Sheet
          </h1>
          <span className="font-mono text-xs text-[#5f5f68]">
            {filtered.length} rules · {chapter === 'all' ? `All ${CHAPTERS.length} Chapters` : CH_MAP[chapter]?.name}
          </span>
        </div>
        {(box !== 'all' || query.trim()) && (
          <p className="text-xs text-[#5f5f68] mt-1 font-mono">
            {box !== 'all' ? `Box: ${box}` : ''}
            {box !== 'all' && query.trim() ? ' · ' : ''}
            {query.trim() ? `Search: "${query.trim()}"` : ''}
          </p>
        )}
      </div>

      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[var(--muted)] tabular-nums">
            {filtered.length} rules showing · {ALL_QUESTIONS.length} total
          </div>
          <h1 className="font-serif-editorial text-3xl font-medium tracking-tight">
            Red-Pen Scan Sheet & Flashcards
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5">
            <button
              type="button"
              onClick={() => setMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                mode === 'list'
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Scan Sheet
            </button>
            <button
              type="button"
              onClick={() => setMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                mode === 'cards'
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Flashcards
            </button>
          </div>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handlePrintPdf}
            className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleCopyVisible}
            className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy Visible'}
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              onSprintQuestions(
                chapter === 'all' ? 'Red-Pen Filtered Sprint' : `${CH_MAP[chapter].short} Red-Pen`,
                filtered
              )
            }
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Sprint These
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print grid gap-3 md:grid-cols-12">
        <div className="md:col-span-3">
          <select
            value={chapter}
            onChange={(e) => {
              setChapter(e.target.value as ChapterId | 'all');
              setBox('all');
              setCardIdx(0);
            }}
            aria-label="Filter by chapter"
            className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
          >
            <option value="all">All {CHAPTERS.length} Chapters</option>
            {CHAPTERS.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <select
            value={box}
            onChange={(e) => {
              setBox(e.target.value);
              setCardIdx(0);
            }}
            aria-label="Filter by Mind Map box"
            className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
          >
            <option value="all">All Mind Map Boxes</option>
            {boxes.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCardIdx(0);
            }}
            placeholder="Search rule, formula, box, or ID (e.g. CK-10)..."
            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[var(--ink)]">No rules match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setChapter('all');
              setBox('all');
              setQuery('');
            }}
            className="text-xs font-semibold text-[var(--sigt)] hover:underline cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      ) : mode === 'list' ? (
        <>
          <div className="no-print rounded-xl border border-[var(--line)] bg-[var(--surface)] divide-y divide-[var(--line)] overflow-hidden">
            {filtered.map((q) => {
              const ch = CH_MAP[q.ch];
              return (
                <details key={q.id} className="group">
                  <summary className="px-4 py-3.5 cursor-pointer hover:bg-[var(--sidebar)]/70 transition flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="text-[11px] font-mono text-[var(--muted)] tabular-nums">
                        {q.id} · {ch?.short ?? q.ch} · {q.box} · {q.tsLabel}
                        {q.style === 'nta' && (
                          <span className="text-[var(--sigt)]"> · {q.ntaType || 'NTA Trap'}</span>
                        )}
                      </div>
                      <div className="text-sm font-medium text-[var(--ink)] leading-relaxed">
                        <ChemText text={getDisplayRedPen(q)} />
                      </div>
                    </div>
                    <span className="text-xs font-medium text-[var(--muted)] group-open:text-[var(--ink)] shrink-0 mt-1">
                      {q.svg ? 'Diagram + Expand' : 'Expand'}
                    </span>
                  </summary>
                  <div className="px-4 pb-4 pt-2 space-y-3 bg-[var(--paper)]/70 border-t border-[var(--line)]">
                    <div className="font-serif-editorial text-base text-[var(--ink)] leading-relaxed">
                      <ChemText text={q.q} />
                    </div>
                    {q.svg && (
                      <div className="max-w-sm">
                        <SvgGraph svgKey={q.svg} />
                      </div>
                    )}
                    <FirstPrinciplesSolution question={q} compact />
                  </div>
                </details>
              );
            })}
          </div>

          {/* Print-only expanded compact sheet for clean Save as PDF */}
          <div className="hidden print:block space-y-1">
            {filtered.map((q, idx) => {
              const ch = CH_MAP[q.ch];
              return (
                <div key={q.id} className="print-rule-card space-y-1">
                  <div className="font-mono text-[10px] text-[#5f5f68]">
                    {idx + 1}. {q.id} · {ch?.short ?? q.ch} · {q.box} · {q.tsLabel}
                    {q.style === 'nta' ? ` · ${q.ntaType || 'NTA Trap'}` : ''}
                  </div>
                  <div className="text-[12px] font-medium text-[#17171b] leading-snug">
                    <ChemText text={getDisplayRedPen(q)} />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        currentCard && (
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)] tabular-nums">
              <span>
                Card {cardIdx + 1} / {filtered.length} · {currentCard.id}
              </span>
              <span className="hidden sm:inline">Space to flip · Arrows to step</span>
              <span className="sm:hidden">Swipe ← / → to step</span>
            </div>

            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                setSwipeStartX(e.clientX);
                setDragX(0);
              }}
              onPointerMove={(e) => {
                if (swipeStartX === null) return;
                const dx = e.clientX - swipeStartX;
                setDragX(Math.max(-90, Math.min(90, dx)));
              }}
              onPointerUp={() => {
                if (swipeStartX !== null) {
                  if (dragX <= -55) {
                    setCardIdx((i) => (i + 1) % filtered.length);
                    setRevealed(false);
                  } else if (dragX >= 55) {
                    setCardIdx((i) => (i - 1 + filtered.length) % filtered.length);
                    setRevealed(false);
                  }
                }
                setSwipeStartX(null);
                setDragX(0);
              }}
              onPointerCancel={() => {
                setSwipeStartX(null);
                setDragX(0);
              }}
              style={{
                transform: dragX ? `translateX(${dragX}px) rotate(${dragX * 0.03}deg)` : undefined,
                transition: swipeStartX === null ? 'transform 180ms ease-out' : 'none',
                touchAction: 'pan-y',
              }}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 min-h-[280px] flex flex-col justify-between select-none"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 text-xs font-mono text-[var(--muted)]">
                  <span>
                    {CH_MAP[currentCard.ch]?.name ?? currentCard.ch} · {currentCard.box}
                  </span>
                  {isSpeechSupported() && (
                    <button
                      type="button"
                      onClick={() => {
                        if (speaking) {
                          stopSpeaking();
                          setSpeaking(false);
                        } else {
                          const txt = revealed
                            ? `${currentCard.q}. Rule: ${getDisplayRedPen(currentCard)}`
                            : currentCard.q;
                          const ok = speakText(txt, 'en', () => setSpeaking(false));
                          setSpeaking(ok);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--line)] bg-[var(--paper)] text-[11px] font-sans font-semibold text-[var(--ink-2)] hover:border-[var(--sigt)] cursor-pointer"
                    >
                      {speaking ? <Square className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                      {speaking ? 'Stop' : 'Listen'}
                    </button>
                  )}
                </div>
                {currentCard.svg && (
                  <div className="max-w-sm">
                    <SvgGraph svgKey={currentCard.svg} />
                  </div>
                )}
                <div className="font-serif-editorial text-xl sm:text-2xl leading-relaxed text-[var(--ink)]">
                  <ChemText text={currentCard.q} />
                </div>

                {revealed && (
                  <div className="pt-4 border-t border-[var(--line)]">
                    <FirstPrinciplesSolution question={currentCard} compact />
                  </div>
                )}
              </div>

              <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCardIdx((i) => (i - 1 + filtered.length) % filtered.length);
                    setRevealed(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev
                </button>

                <button
                  type="button"
                  onClick={() => setRevealed((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {revealed ? 'Hide Solution' : 'Flip / Reveal First Principles'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCardIdx((i) => (i + 1) % filtered.length);
                    setRevealed(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )
      )}
    </main>
  );
}
