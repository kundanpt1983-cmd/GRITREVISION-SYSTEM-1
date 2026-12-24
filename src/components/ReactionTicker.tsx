import { useEffect, useState } from 'react';
import { ArrowRight, Pause, Play, X } from 'lucide-react';
import type { SubjectId } from '../types/grit';
import { REACTION_TICKER_ITEMS, type TickerItem } from '../utils/landingPosterLogic';
import { ChemText } from './ChemText';

interface ReactionTickerProps {
  paused: boolean;
  onTogglePause: () => void;
  onJumpBranch: (branch: SubjectId) => void;
}

export function ReactionTicker({ paused, onTogglePause, onJumpBranch }: ReactionTickerProps) {
  const [selected, setSelected] = useState<TickerItem | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const doubled = [...REACTION_TICKER_ITEMS, ...REACTION_TICKER_ITEMS];

  return (
    <div className="border-t border-[var(--line)] bg-[var(--surface)]/80">
      {/* Inline Red-Pen Micro-Inspector when a reaction is clicked */}
      {selected && (
        <div className="border-b border-[var(--line)] bg-[var(--surface-2)] anim-view-enter">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="text-[var(--sigt)] font-semibold capitalize">
                  {selected.branch}
                </span>
                <span className="text-[var(--muted)]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[var(--muted)]">{selected.tag}</span>
                <span className="text-[var(--muted)]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[var(--ink)] font-medium">
                  <ChemText text={selected.formula} />
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-[var(--ink-2)] leading-relaxed">
                <strong className="text-[var(--ink)]">Red-Pen Rule: </strong>
                <ChemText text={selected.trap} />
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onJumpBranch(selected.branch)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sigt)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open {selected.branch}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close trap note"
                className="p-1.5 text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Marquee Rail */}
      <div className="flex items-center">
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={paused ? 'Resume reaction ticker' : 'Pause reaction ticker'}
          className="h-12 px-4 sm:px-5 border-r border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:text-[var(--sigt)] transition flex items-center gap-2 shrink-0 cursor-pointer"
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline font-mono text-[11px] font-medium whitespace-nowrap">
            {paused ? 'Paused' : 'Live'}
          </span>
        </button>

        <div className="grit-ticker-viewport flex-1 min-w-0 h-12 flex items-center">
          <div className="grit-ticker-track" data-paused={paused || selected ? 'true' : 'false'}>
            {doubled.map((item, idx) => {
              const isSelected = selected?.id === item.id;
              return (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  onClick={() => setSelected(isSelected ? null : item)}
                  className={`h-12 px-5 sm:px-7 border-r border-[var(--line)] flex items-center gap-3 whitespace-nowrap shrink-0 transition cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--selected)] text-[var(--ink)]'
                      : 'text-[var(--ink-2)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]'
                  }`}
                >
                  <span className="font-mono text-[11px] text-[var(--sigt)] font-medium">
                    {item.tag}
                  </span>
                  <span className="font-mono text-xs sm:text-[13px] text-[var(--ink)]">
                    <ChemText text={item.formula} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
