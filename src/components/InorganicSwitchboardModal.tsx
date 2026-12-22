import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Atom, Play, Search, X } from 'lucide-react';
import {
  INORGANIC_SWITCHBOARD,
  type InorganicCategory,
} from '../data/inorganicSwitchboard';
import { CH_MAP } from '../data/questionBank';
import type { ChapterId, UiLang } from '../types/grit';
import { ChemText } from './ChemText';

interface InorganicSwitchboardModalProps {
  open: boolean;
  onClose: () => void;
  uiLang?: UiLang;
  onPracticeChapter: (chId: ChapterId) => void;
}

const CATEGORIES: { id: InorganicCategory; label: string }[] = [
  { id: 'all', label: `All (${INORGANIC_SWITCHBOARD.length})` },
  { id: 'periodic', label: 'Periodic' },
  { id: 'bonding', label: 'Bonding' },
  { id: 'dfblock', label: 'd & f Block' },
  { id: 'coordination', label: 'Coordination' },
  { id: 'pblock', label: 'p-Block' },
];

export function InorganicSwitchboardModal({
  open,
  onClose,
  uiLang = 'en',
  onPracticeChapter,
}: InorganicSwitchboardModalProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<InorganicCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(INORGANIC_SWITCHBOARD[0].id);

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
    return INORGANIC_SWITCHBOARD.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.order.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q) ||
        item.trap.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [query, category]);

  const active = useMemo(() => {
    return filtered.find((r) => r.id === selectedId) || filtered[0] || INORGANIC_SWITCHBOARD[0];
  }, [filtered, selectedId]);

  if (!open) return null;

  const chMeta = CH_MAP[active.ch];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Inorganic Exception Switchboard"
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[var(--line)] bg-[var(--surface-2)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[var(--amber-bg)] text-[var(--accent-warm)] flex items-center justify-center shrink-0">
              <Atom className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-serif-editorial font-semibold text-[var(--ink)] leading-tight truncate">
                Inorganic Exception Switchboard
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--muted)] truncate">
                16 high-yield JEE trends, anomalies &amp; NTA traps across all 5 Inorganic chapters
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Inorganic Switchboard"
            className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Category Pills */}
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center gap-2.5 bg-[var(--surface)]">
          <label className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Search "Cl > F", "Drago", "KMnO4", "CFT"...'
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent-warm)]"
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
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Split Content */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[var(--line)] overflow-y-auto divide-y divide-[var(--line)]/70 max-h-[36vh] md:max-h-none">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--muted)]">
                No exceptions match “{query}”.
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
                      isActive ? 'bg-[var(--selected)]' : 'hover:bg-[var(--sidebar)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--ink)] truncate">
                        {item.title}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--muted)] shrink-0">
                        {CH_MAP[item.ch]?.short ?? item.ch}
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[var(--accent-warm)] truncate">
                      <ChemText text={item.order} />
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="md:col-span-7 overflow-y-auto p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] text-[var(--muted)]">
                <span className="font-semibold text-[var(--accent-warm)] uppercase">
                  {chMeta?.name ?? active.ch}
                </span>
              </div>
              <h3 className="font-serif-editorial text-2xl font-medium text-[var(--ink)]">
                {active.title}
              </h3>
            </div>

            <div className="rounded-xl border border-[var(--accent-warm)]/35 bg-[var(--amber-bg)]/45 p-4 space-y-1">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--amber-text)]">
                Exact Exam Order / Rule
              </div>
              <div className="font-mono text-sm sm:text-base font-semibold text-[var(--ink)]">
                <ChemText text={active.order} />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[var(--ink)]">First-Principles Reason</div>
              <p className="text-sm leading-relaxed text-[var(--ink-2)]">
                <ChemText text={active.reason} />
              </p>
            </div>

            <div className="rounded-xl border border-[var(--err-border)]/35 bg-[var(--err-tint)] p-4 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[var(--err-border)] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-[11px] font-mono font-semibold text-[var(--err-text)] uppercase">
                  NTA Trap Warning
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--err-text)]">
                  <ChemText text={uiLang === 'hi' ? active.trapHi : active.trap} />
                </p>
                {uiLang !== 'hi' && (
                  <p className="text-xs text-[var(--ink-2)] italic pt-0.5">
                    Hinglish: <ChemText text={active.trapHi} />
                  </p>
                )}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 border-t border-[var(--line)]">
              <span className="text-xs text-[var(--muted)]">
                Lock this rule by sprinting {chMeta?.short ?? 'this chapter'}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPracticeChapter(active.ch);
                }}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Sprint {chMeta?.short ?? 'Chapter'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
