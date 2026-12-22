import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { FORMULA_SHEETS } from '../data/formulaSheets';
import { CH_INVARIANTS, CH_MAP, SVG_GRAPHS } from '../data/questionBank';
import type { ChapterId, UiLang } from '../types/grit';
import { ChemText } from './ChemText';

interface PrintRevisionSheetProps {
  chapterId: ChapterId | null;
  onClose: () => void;
  uiLang?: UiLang;
}

export function PrintRevisionSheet({
  chapterId,
  onClose,
  uiLang = 'en',
}: PrintRevisionSheetProps) {
  useEffect(() => {
    if (!chapterId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chapterId, onClose]);

  if (!chapterId) return null;
  const chMeta = CH_MAP[chapterId];
  const sheet = FORMULA_SHEETS[chapterId];
  const invariant = CH_INVARIANTS[chapterId];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5 print:static print:bg-white print:p-0"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Printable Revision Sheet for ${chMeta?.name || chapterId}`}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden print:max-h-none print:border-0 print:shadow-none print:rounded-none print:bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="print:hidden flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--line)] bg-[var(--sidebar)]/70">
          <div>
            <h2 className="text-base font-semibold text-[var(--ink)]">
              Printable Revision Sheet
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Clean 1–2 page chapter PDF via browser Print → Save as PDF
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Print Preview"
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-5 print:overflow-visible print:text-slate-900">
          <div className="border-b-2 border-[var(--ink)] pb-3 flex items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--chem)] font-bold">
                GRIT Chemistry · {chMeta?.subject || 'chemistry'} Revision Sheet
              </div>
              <h1 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[var(--ink)] mt-0.5">
                {sheet?.title || chMeta?.name}
              </h1>
              {sheet?.summary && (
                <p className="text-xs text-[var(--muted)] mt-1">{sheet.summary}</p>
              )}
            </div>
            <div className="font-mono text-[10px] text-[var(--muted)] text-right shrink-0">
              High-Yield Sheet
              <br />
              {chMeta?.dur} Mind Map
            </div>
          </div>

          {invariant && (
            <div className="rounded-xl border border-[var(--chem)]/50 bg-[var(--selected)]/60 p-3.5 print:border-slate-400 print:bg-slate-50">
              <div className="font-mono text-[10px] uppercase font-bold text-[var(--chem)]">
                Master Chapter Invariant
              </div>
              <p className="text-xs sm:text-sm font-medium text-[var(--ink)] mt-1 leading-relaxed">
                {invariant}
              </p>
            </div>
          )}

          <div className="space-y-3">
            <h3 className="font-mono text-[11px] uppercase tracking-wider font-bold text-[var(--muted)]">
              Core Formulas &amp; Red-Pen Traps
            </h3>
            {sheet?.formulas.map((f, idx) => (
              <div
                key={f.id}
                className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 space-y-1.5 break-inside-avoid print:border-slate-300 print:bg-white"
              >
                <div className="font-semibold text-sm text-[var(--ink)]">
                  {idx + 1}. {f.title}
                </div>
                <div className="text-sm text-[var(--ink)] py-1">
                  <ChemText text={f.latex} />
                </div>
                <div className="text-xs text-[var(--muted)]">
                  <ChemText text={f.variables} />
                </div>
                <div className="text-xs font-medium text-[var(--err-text)] pt-1 border-t border-[var(--line)]">
                  Trap: <ChemText text={uiLang === 'hi' ? f.trapHi : f.trap} />
                </div>
              </div>
            ))}
          </div>

          {sheet?.svgKeys && sheet.svgKeys.length > 0 && (
            <div className="space-y-2 break-inside-avoid">
              <h3 className="font-mono text-[11px] uppercase tracking-wider font-bold text-[var(--muted)]">
                Key Diagrams
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sheet.svgKeys
                  .filter((k) => Boolean(SVG_GRAPHS[k]))
                  .slice(0, 2)
                  .map((k) => (
                    <div
                      key={k}
                      className="rounded-xl border border-[var(--line)] bg-[#0f172a] p-2.5 overflow-hidden"
                      dangerouslySetInnerHTML={{ __html: SVG_GRAPHS[k] }}
                    />
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
