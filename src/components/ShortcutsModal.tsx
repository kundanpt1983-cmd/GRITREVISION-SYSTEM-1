import { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: 'Global Navigation',
    items: [
      { keys: 'Ctrl + K', desc: 'Open Unified Command & Search Palette' },
      { keys: '?', desc: 'Open Keyboard Shortcut Sheet' },
      { keys: 'Esc', desc: 'Close any active modal or drawer' },
    ],
  },
  {
    title: 'Fast Quiz Hall Controls',
    items: [
      { keys: '1 – 4 / A – D', desc: 'Select option instantly' },
      { keys: 'Enter / →', desc: 'Advance to next question' },
      { keys: '←', desc: 'Go back to previous question' },
      { keys: 'S', desc: 'Skip current question' },
      { keys: 'F / M', desc: 'Flag question for Red-Pen review' },
      { keys: 'B', desc: 'Bookmark with personal doubt note' },
    ],
  },
  {
    title: 'High-Yield Study Modals',
    items: [
      { keys: 'Dashboard → Switchboards', desc: 'Physical, Inorganic & Organic quick-refs' },
      { keys: 'Labs → Reaction Chains', desc: 'Multi-step A → B → C synthesis puzzles' },
      { keys: 'Dashboard → NTA Paper', desc: 'Full 60-min Section A (20) + B (10/5) CBT' },
    ],
  },
];

export function ShortcutsModal({ open, onClose }: ShortcutsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts Cheat Sheet"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--line)] bg-[var(--sidebar)]/70">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[var(--chem)]" />
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Shortcuts"
            className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {SHORTCUT_GROUPS.map((grp) => (
            <div key={grp.title} className="space-y-2">
              <div className="font-mono text-[10.5px] uppercase tracking-wider font-semibold text-[var(--muted)]">
                {grp.title}
              </div>
              <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--paper)]">
                {grp.items.map((it) => (
                  <div
                    key={it.keys}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <span className="text-[var(--ink-2)]">{it.desc}</span>
                    <kbd className="font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] shrink-0">
                      {it.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
