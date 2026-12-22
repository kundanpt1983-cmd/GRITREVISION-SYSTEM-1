import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calculator, Play, Search, X } from 'lucide-react';
import {
  PHYSICAL_SWITCHBOARD,
  filterPhysicalSwitchboard,
  getPhysicalMatchingQuestions,
  type PhysicalCategory,
} from '../data/physicalSwitchboard';
import { ALL_QUESTIONS, CH_MAP } from '../data/questionBank';
import type { ChapterId, Question, UiLang } from '../types/grit';
import { ChemText } from './ChemText';

interface PhysicalSwitchboardModalProps {
  open: boolean;
  onClose: () => void;
  uiLang?: UiLang;
  onPracticeQuestions: (title: string, questions: Question[]) => void;
  onPracticeChapter: (chId: ChapterId) => void;
}

const CATEGORIES: { id: PhysicalCategory; label: string }[] = [
  { id: 'all', label: `All (${PHYSICAL_SWITCHBOARD.length})` },
  { id: 'kinetics', label: 'Kinetics' },
  { id: 'thermo', label: 'Thermo' },
  { id: 'electro', label: 'Electrochem' },
  { id: 'solutions', label: 'Solutions' },
  { id: 'eqm', label: 'Equilibrium' },
  { id: 'atom', label: 'Atomic' },
  { id: 'mole', label: 'Mole' },
  { id: 'redox', label: 'Redox' },
];

export function PhysicalSwitchboardModal({
  open,
  onClose,
  uiLang = 'en',
  onPracticeQuestions,
  onPracticeChapter,
}: PhysicalSwitchboardModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<PhysicalCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(PHYSICAL_SWITCHBOARD[0].id);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(
    () => filterPhysicalSwitchboard(PHYSICAL_SWITCHBOARD, query, category),
    [query, category]
  );

  const active = useMemo(() => {
    return filtered.find((r) => r.id === selectedId) || filtered[0] || PHYSICAL_SWITCHBOARD[0];
  }, [filtered, selectedId]);

  const matchingQs = useMemo(
    () => getPhysicalMatchingQuestions(active, ALL_QUESTIONS),
    [active]
  );

  if (!open) return null;
  const chMeta = CH_MAP[active.ch];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Physical Chemistry Switchboard"
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[var(--line)] bg-[var(--sidebar)]/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[var(--selected)] text-[var(--chem)] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-serif-editorial font-semibold text-[var(--ink)] leading-tight truncate">
                Physical Chemistry Switchboard
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--muted)] truncate">
                {PHYSICAL_SWITCHBOARD.length} core equations, graph cues &amp; Red-Pen sign traps across all 8 Physical chapters
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Physical Switchboard"
            className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Category Pills */}
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--line)] flex flex-col lg:flex-row lg:items-center gap-2.5 bg-[var(--surface)]">
          <label className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Search "Nernst", "Arrhenius", "Raoult", "2.303"...'
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--chem)]"
            />
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  category === cat.id
                    ? 'bg-[var(--chem)] text-white'
                    : 'bg-[var(--paper)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[var(--line)] overflow-y-auto max-h-56 md:max-h-none divide-y divide-[var(--line)]">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--muted)]">
                No matching Physical law found. Try clearing search.
              </div>
            ) : (
              filtered.map((item) => {
                const isActive = item.id === active.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left px-4 py-3 transition cursor-pointer ${
                      isActive
                        ? 'bg-[var(--selected)] border-l-2 border-l-[var(--chem)]'
                        : 'hover:bg-[var(--sidebar)]/60 border-l-2 border-l-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--ink)]">{item.title}</span>
                      <span className="font-mono text-[10px] uppercase text-[var(--muted)] shrink-0">
                        {CH_MAP[item.ch]?.short || item.ch}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[10.5px] text-[var(--chem)] truncate">
                      <ChemText text={item.equation} />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="md:col-span-7 overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="space-y-1">
              <span className="font-mono text-[10.5px] uppercase tracking-wider font-semibold text-[var(--chem)]">
                {chMeta?.name || active.ch}
              </span>
              <h3 className="text-lg sm:text-xl font-serif-editorial font-semibold text-[var(--ink)]">
                {active.title}
              </h3>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] mb-1">
                Core Relation
              </div>
              <div className="font-mono text-sm sm:text-base font-bold text-[var(--ink)] break-words">
                <ChemText text={active.equation} />
              </div>
              <p className="mt-2 text-xs text-[var(--ink-2)]">
                <ChemText text={active.variables} />
              </p>
            </div>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--sidebar)]/60 p-4 space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--chem)] font-semibold">
                Graph &amp; Sign Cue
              </div>
              <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed">
                <ChemText text={active.graphCue} />
              </p>
            </div>

            <div className="rounded-xl border border-[var(--err-border)] bg-[var(--err-bg)]/50 p-4 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-semibold text-[var(--err-text)]">
                <AlertTriangle className="w-3.5 h-3.5" />
                Red-Pen Exam Trap
              </div>
              <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed">
                <ChemText text={uiLang === 'hi' ? active.trapHi : active.trap} />
              </p>
              {uiLang === 'en' && (
                <p className="text-[11px] text-[var(--muted)] italic pt-1">
                  Hinglish cue: <ChemText text={active.trapHi} />
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPracticeQuestions(`${active.title} Drill`, matchingQs.slice(0, 20));
                }}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Practice {matchingQs.length} Matching MCQs
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPracticeChapter(active.ch);
                }}
                className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] text-xs font-semibold cursor-pointer"
              >
                Open Full {chMeta?.short} Sprint
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
