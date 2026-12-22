import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, FlipHorizontal2, Map, RotateCw, Search, X } from 'lucide-react';
import { CONVERSION_ROADMAP, type RoadmapEntry } from '../data/conversionChains';
import { CH_MAP } from '../data/questionBank';
import type { ChapterId } from '../types/grit';
import { ChemText } from './ChemText';

interface ConversionRoadmapModalProps {
  open: boolean;
  onClose: () => void;
  onPracticeChapter: (chId: ChapterId) => void;
}

const FAMILIES: Array<'All' | RoadmapEntry['family']> = [
  'All',
  'Hydrocarbons',
  'Halides & Alcohols',
  'Carbonyls & Acids',
  'Amines & BDC',
];

export function ConversionRoadmapModal({
  open,
  onClose,
  onPracticeChapter,
}: ConversionRoadmapModalProps) {
  const [mode, setMode] = useState<'map' | 'cards'>('map');
  const [query, setQuery] = useState('');
  const [family, setFamily] = useState<'All' | RoadmapEntry['family']>('All');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CONVERSION_ROADMAP.filter((r) => {
      if (family !== 'All' && r.family !== family) return false;
      if (!q) return true;
      return (
        r.from.toLowerCase().includes(q) ||
        r.to.toLowerCase().includes(q) ||
        r.reagent.toLowerCase().includes(q) ||
        (r.named || '').toLowerCase().includes(q) ||
        r.trap.toLowerCase().includes(q)
      );
    });
  }, [query, family]);

  const safeCardIdx = filtered.length ? cardIdx % filtered.length : 0;
  const activeCard = filtered[safeCardIdx];

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Organic Conversion Roadmap & Reaction Flashcards"
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[var(--line)] bg-[var(--sidebar)]/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[var(--selected)] text-[var(--chem)] flex items-center justify-center shrink-0">
              <Map className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-serif-editorial font-semibold text-[var(--ink)] truncate">
                Conversion Roadmap &amp; Reaction Flashcards
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--muted)] truncate">
                18 cross-chapter Organic bridges with instant flip-card recall
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--paper)] p-0.5">
              <button
                type="button"
                onClick={() => setMode('map')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  mode === 'map'
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                Roadmap
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('cards');
                  setFlipped(false);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  mode === 'cards'
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                Flashcards
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Conversion Roadmap"
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--line)] flex flex-col lg:flex-row lg:items-center gap-2.5">
          <label className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setCardIdx(0);
                setFlipped(false);
              }}
              placeholder='Search "Sandmeyer", "BDC", "PCC", "Cannizzaro"...'
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--chem)]"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {FAMILIES.map((fam) => (
              <button
                key={fam}
                type="button"
                onClick={() => {
                  setFamily(fam);
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  family === fam
                    ? 'bg-[var(--chem)] text-white'
                    : 'bg-[var(--paper)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {fam}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--muted)]">
              No conversions match your filter.
            </div>
          ) : mode === 'map' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3.5 space-y-2 hover:border-[var(--chem)] transition"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className="uppercase font-semibold text-[var(--chem)]">
                      {item.family}
                      {item.named ? ` · ${item.named}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onPracticeChapter(item.ch);
                      }}
                      className="text-[var(--muted)] hover:text-[var(--ink)] underline cursor-pointer"
                    >
                      {CH_MAP[item.ch]?.short}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--ink)]">
                    <ChemText text={item.from} />
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--chem)] shrink-0" />
                    <ChemText text={item.to} />
                  </div>
                  <div className="px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--line)] font-mono text-[11px] font-semibold text-[var(--sigt)]">
                    <ChemText text={item.reagent} />
                  </div>
                  <p className="text-[11px] text-[var(--muted)] leading-snug">
                    Trap: <ChemText text={item.trap} />
                  </p>
                </div>
              ))}
            </div>
          ) : (
            activeCard && (
              <div className="max-w-xl mx-auto py-4 space-y-4">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)]">
                  <span>
                    Card {safeCardIdx + 1} of {filtered.length}
                  </span>
                  <span>{activeCard.family}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="w-full min-h-[240px] rounded-2xl border-2 border-[var(--chem)]/60 bg-[var(--paper)] p-6 sm:p-8 text-center flex flex-col items-center justify-center gap-4 shadow-sm hover:border-[var(--chem)] transition cursor-pointer"
                >
                  {!flipped ? (
                    <>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--chem)] font-semibold">
                        Name the Reagent &amp; Key Trap
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3 text-lg sm:text-2xl font-serif-editorial font-semibold text-[var(--ink)]">
                        <ChemText text={activeCard.from} />
                        <ArrowRight className="w-5 h-5 text-[var(--chem)]" />
                        <ChemText text={activeCard.to} />
                      </div>
                      <div className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                        Tap card to reveal answer
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ok-text)] font-semibold">
                        {activeCard.named ? `${activeCard.named} Reaction` : 'Reagent Answer'}
                      </div>
                      <div className="font-mono text-base sm:text-xl font-bold text-[var(--sigt)]">
                        <ChemText text={activeCard.reagent} />
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--ink-2)] max-w-md leading-relaxed">
                        <strong>Trap:</strong> <ChemText text={activeCard.trap} />
                      </p>
                      <div className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                        <RotateCw className="w-3.5 h-3.5" />
                        Tap to flip back
                      </div>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setCardIdx((i) => (i - 1 + filtered.length) % filtered.length);
                      setFlipped(false);
                    }}
                    className="px-4 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onPracticeChapter(activeCard.ch);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-[var(--chem)]/50 text-xs font-semibold text-[var(--chem)] hover:bg-[var(--selected)] cursor-pointer"
                  >
                    Drill {CH_MAP[activeCard.ch]?.short}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCardIdx((i) => (i + 1) % filtered.length);
                      setFlipped(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    Next Card
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
