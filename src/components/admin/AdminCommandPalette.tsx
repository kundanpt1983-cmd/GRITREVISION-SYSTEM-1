import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, Terminal, X } from 'lucide-react';
import type { BatchCatalogEntry, StudentProfile } from '../../types/grit';

export interface PaletteItem {
  id: string;
  group: 'Tabs' | 'Actions' | 'Students' | 'Batches';
  label: string;
  hint?: string;
  run: () => void;
}

interface AdminCommandPaletteProps {
  open: boolean;
  onClose: () => void;
  tabs: Array<{ id: string; label: string; group: string }>;
  students: StudentProfile[];
  batches: BatchCatalogEntry[];
  onNavigateTab: (id: string) => void;
  onSelectStudent: (s: StudentProfile) => void;
  onFilterBatch: (code: string) => void;
  actions: Array<{ id: string; label: string; hint?: string; run: () => void }>;
}

export function AdminCommandPalette({
  open,
  onClose,
  tabs,
  students,
  batches,
  onNavigateTab,
  onSelectStudent,
  onFilterBatch,
  actions,
}: AdminCommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const list: PaletteItem[] = [
      ...actions.map((a) => ({
        id: `act-${a.id}`,
        group: 'Actions' as const,
        label: a.label,
        hint: a.hint,
        run: a.run,
      })),
      ...tabs.map((t) => ({
        id: `tab-${t.id}`,
        group: 'Tabs' as const,
        label: t.label,
        hint: t.group,
        run: () => onNavigateTab(t.id),
      })),
      ...batches.map((b) => ({
        id: `batch-${b.code}`,
        group: 'Batches' as const,
        label: `${b.code} — ${b.name}`,
        hint: b.targetExam || 'All Exams',
        run: () => onFilterBatch(b.code),
      })),
      ...students.slice(0, 60).map((s) => ({
        id: `stu-${s.uid}`,
        group: 'Students' as const,
        label: s.displayName || s.email,
        hint: `${s.studentProfile.batchCode || 'UNASSIGNED'} · ${s.stats.safeMarks}m`,
        run: () => onSelectStudent(s),
      })),
    ];
    const q = query.trim().toLowerCase();
    if (!q) return list.slice(0, 24);
    return list
      .filter((i) => `${i.label} ${i.hint || ''} ${i.group}`.toLowerCase().includes(q))
      .slice(0, 24);
  }, [actions, batches, onFilterBatch, onNavigateTab, onSelectStudent, query, students, tabs]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        items[activeIdx].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIdx, items, onClose, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Admin command palette"
    >
      <div
        className="w-full max-w-xl border border-slate-300 bg-white text-slate-900 dark:border-[#1c2633] dark:bg-[#0c1118] dark:text-[#f8fafc]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-[#1c2633]">
          <Search className="h-4 w-4 text-teal-600 dark:text-[#2dd4bf]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Jump to tab, student, batch, or action..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={onClose}
            className="border border-slate-200 p-1 text-slate-500 hover:text-slate-900 dark:border-[#1c2633] dark:text-slate-400 dark:hover:text-white"
            aria-label="Close palette"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1c2633]">
          {items.length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-8 text-xs text-slate-500">
              <Terminal className="h-4 w-4" />
              No matching command, student, or batch.
            </div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  item.run();
                  onClose();
                }}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-xs transition-colors ${
                  idx === activeIdx
                    ? 'bg-teal-50 text-slate-900 dark:bg-[#2dd4bf]/12 dark:text-white'
                    : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-[#111926]'
                }`}
              >
                <div className="min-w-0">
                  <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-teal-700 dark:text-[#2dd4bf]">
                    {item.group}
                  </span>
                  <span className="font-medium">{item.label}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {item.hint && <span>{item.hint}</span>}
                  <ArrowRight className="h-3 w-3" />
                </div>
              </button>
            ))
          )}
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:border-[#1c2633]">
          <span>↑↓ navigate · enter run · esc close</span>
          <span>{items.length} results</span>
        </div>
      </div>
    </div>
  );
}
