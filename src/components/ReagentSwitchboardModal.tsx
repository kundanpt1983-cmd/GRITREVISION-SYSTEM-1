import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  FlaskConical,
  Play,
  Search,
  X,
} from 'lucide-react';
import type { ChapterId, Question, UiLang } from '../types/grit';
import {
  REAGENT_SWITCHBOARD,
  type ReagentCategory,
  type ReagentEntry,
} from '../data/reagentSwitchboard';
import { CH_MAP } from '../data/questionBank';
import { filterReagents, getReagentMatchingQuestions } from '../utils/organicDrills';
import { ChemText } from './ChemText';

interface ReagentSwitchboardModalProps {
  open: boolean;
  onClose: () => void;
  allQuestions: Question[];
  uiLang: UiLang;
  onPracticeReagent: (reagent: ReagentEntry, matchingQuestions: Question[]) => void;
  onOpenChapter?: (chId: ChapterId) => void;
}

const CATEGORIES: { id: ReagentCategory; label: string }[] = [
  { id: 'all', label: 'All (16)' },
  { id: 'reduction', label: 'Reduction' },
  { id: 'oxidation', label: 'Oxidation' },
  { id: 'substitution', label: 'Subst / Add' },
  { id: 'test', label: 'Tests' },
  { id: 'named', label: 'Named' },
];

export function ReagentSwitchboardModal({
  open,
  onClose,
  allQuestions,
  uiLang,
  onPracticeReagent,
}: ReagentSwitchboardModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ReagentCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(REAGENT_SWITCHBOARD[0].id);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filtered = useMemo(
    () => filterReagents(REAGENT_SWITCHBOARD, query, category),
    [query, category]
  );

  const activeReagent = useMemo(() => {
    const found = filtered.find((r) => r.id === selectedId);
    return found || filtered[0] || REAGENT_SWITCHBOARD[0];
  }, [filtered, selectedId]);

  const matchedMap = useMemo(() => {
    const map: Record<string, Question[]> = {};
    for (const r of REAGENT_SWITCHBOARD) {
      map[r.id] = getReagentMatchingQuestions(r, allQuestions);
    }
    return map;
  }, [allQuestions]);

  if (!open) return null;

  const activeMatches = matchedMap[activeReagent.id] || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Organic Reagent Switchboard"
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[var(--line)] bg-[var(--surface-2)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <FlaskConical className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-serif-editorial font-semibold text-[var(--ink)] leading-tight truncate">
                Reagent Switchboard
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--muted)] truncate">
                {uiLang === 'hi'
                  ? 'Reagent chuno → har chapter ka exact product + exam trap dekho'
                  : 'Pick any Organic reagent to compare substrate outcomes and exam traps across chapters.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Reagent Switchboard"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface)] transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search + Category Filter Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--line)] bg-[var(--surface)] flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reagent, substrate, or trap (e.g. DIBAL, PCC, Hinsberg, ester)..."
              className="w-full pl-9 pr-8 py-2 rounded-lg border border-[var(--line)] bg-[var(--bg)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--ink)] text-[var(--surface)] border-[var(--ink)]'
                      : 'border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body: Left Rail + Right Detail */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Reagent selector list */}
          <div className="md:w-64 lg:w-72 border-b md:border-b-0 md:border-r border-[var(--line)] overflow-x-auto md:overflow-y-auto shrink-0 bg-[var(--bg)]">
            {filtered.length === 0 ? (
              <div className="p-4 text-xs text-[var(--muted)]">
                No reagents match “{query}”.
              </div>
            ) : (
              <div className="flex md:flex-col p-2 gap-1.5">
                {filtered.map((r) => {
                  const isSel = r.id === activeReagent.id;
                  const matchCount = matchedMap[r.id]?.length || 0;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedId(r.id)}
                      className={`text-left px-3 py-2 rounded-lg border transition cursor-pointer shrink-0 md:shrink ${
                        isSel
                          ? 'bg-[var(--surface)] border-emerald-500/60 shadow-sm'
                          : 'border-transparent hover:bg-[var(--surface)]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs sm:text-[13px] font-bold text-[var(--ink)] whitespace-nowrap">
                          <ChemText text={r.formula} />
                        </span>
                        <span className="font-mono text-[10px] text-[var(--muted)]">
                          {matchCount}Q
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--muted)] truncate mt-0.5 max-w-[180px] md:max-w-none">
                        {r.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail panel */}
          <div className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-lg sm:text-xl font-bold text-[var(--ink)]">
                    <ChemText text={activeReagent.formula} />
                  </span>
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border border-[var(--line)] text-[var(--ink-2)] bg-[var(--surface-2)]">
                    {activeReagent.category}
                  </span>
                </div>
                <p className="text-sm text-[var(--ink-2)] mt-0.5">{activeReagent.name}</p>
                <div className="text-[11px] text-[var(--muted)] mt-1">
                  Chapters:{' '}
                  <span className="text-[var(--ink-2)] font-medium">
                    {activeReagent.chapters.map((id) => CH_MAP[id]?.short || id).join(' · ')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={activeMatches.length === 0}
                onClick={() => {
                  onClose();
                  onPracticeReagent(activeReagent, activeMatches);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Practice {activeMatches.length} Matching MCQs
              </button>
            </div>

            {/* Red-Pen Trap Callout */}
            <div className="rounded-lg border border-rose-500/35 bg-rose-500/8 p-3.5 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-wider font-bold text-rose-700 dark:text-rose-300">
                  Red-Pen Exam Trap
                </div>
                <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed mt-0.5">
                  <ChemText text={uiLang === 'hi' ? activeReagent.trapHi : activeReagent.trap} />
                </p>
              </div>
            </div>

            {/* Substrate -> Product Table */}
            <div className="rounded-lg border border-[var(--line)] overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[var(--surface-2)] border-b border-[var(--line)] text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                    <th className="py-2.5 px-3">Substrate</th>
                    <th className="py-2.5 px-3">Outcome / Product</th>
                    <th className="py-2.5 px-3">Key Note</th>
                    <th className="py-2.5 px-3 hidden sm:table-cell">Chapter</th>
                  </tr>
                </thead>
                <tbody>
                  {activeReagent.rows.map((row, idx) => (
                    <tr
                      key={`${activeReagent.id}-${idx}`}
                      className="border-b last:border-b-0 border-[var(--line)] hover:bg-[var(--surface-2)]/50 transition"
                    >
                      <td className="py-2.5 px-3 font-medium text-[var(--ink)] whitespace-nowrap">
                        <ChemText text={row.substrate} />
                      </td>
                      <td className="py-2.5 px-3 font-mono text-emerald-700 dark:text-emerald-300 font-semibold">
                        <ChemText text={row.product} />
                      </td>
                      <td className="py-2.5 px-3 text-[var(--ink-2)]">
                        <ChemText text={row.note} />
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-[var(--muted)] hidden sm:table-cell whitespace-nowrap">
                        {CH_MAP[row.ch]?.short || row.ch}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
