import { useEffect, useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import {
  INORGANIC_NOTEBOOKLM_PROMPT,
  NOTEBOOKLM_PROMPT,
  ORGANIC_NOTEBOOKLM_PROMPT,
} from '../data/questionBank';
import type { SubjectId } from '../types/grit';

interface NotebookLmModalProps {
  open: boolean;
  onClose: () => void;
  onCopied: () => void;
}

export function NotebookLmModal({ open, onClose, onCopied }: NotebookLmModalProps) {
  const [subject, setSubject] = useState<SubjectId>('physical');
  const [copied, setCopied] = useState(false);

  const activePrompt =
    subject === 'inorganic'
      ? INORGANIC_NOTEBOOKLM_PROMPT
      : subject === 'organic'
      ? ORGANIC_NOTEBOOKLM_PROMPT
      : NOTEBOOKLM_PROMPT;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activePrompt);
      setCopied(true);
      onCopied();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nlm-modal-title"
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--line)]">
          <div>
            <div className="text-xs font-medium text-[var(--muted)]">
              Transcript-Locked Generator · {activePrompt.length} characters
            </div>
            <h2
              id="nlm-modal-title"
              className="font-serif-editorial text-xl font-medium text-[var(--ink)] mt-0.5"
            >
              NotebookLM Mind-Map Prompt
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close NotebookLM prompt modal"
            className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Prompt subject"
              className="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--paper)] p-0.5"
            >
              {(
                [
                  { id: 'physical', label: 'Physical Prompt' },
                  { id: 'inorganic', label: 'Inorganic Prompt' },
                  { id: 'organic', label: 'Organic Prompt' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={subject === tab.id}
                  onClick={() => {
                    setSubject(tab.id);
                    setCopied(false);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                    subject === tab.id
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-[var(--muted)]">
              {subject === 'inorganic'
                ? 'Periodic · Bonding · d/f · Coord · p-Block'
                : subject === 'organic'
                ? 'IUPAC · Isom · GOC · HC · Halo · Alc · Carb · Amines'
                : '7 Physical chapters'}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Paste this prompt into NotebookLM alongside any Mind Map lecture transcript to
            generate a matching 60-question rapid-fire + NTA trap drill with Red-Pen rules.
          </p>
          <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-lg border border-[var(--line)] bg-[var(--paper)] p-4 text-xs leading-relaxed font-mono text-[var(--ink-2)]">
            {activePrompt}
          </pre>
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--line)] bg-[var(--sidebar)]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 transition cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied Prompt' : 'Copy Prompt'}
          </button>
        </div>
      </div>
    </div>
  );
}
