import { useState } from 'react';
import { BookOpen, Play, Printer, X } from 'lucide-react';
import { FORMULA_SHEET_LIST, FORMULA_SHEETS } from '../data/formulaSheets';
import type { ChapterId, UiLang } from '../types/grit';
import { ChemText } from './ChemText';

interface FormulaSheetModalProps {
  open: boolean;
  initialChapter?: ChapterId;
  uiLang: UiLang;
  onClose: () => void;
  onSprintChapter: (ch: ChapterId) => void;
}

export function FormulaSheetModal({
  open,
  initialChapter = 'kinetics',
  uiLang,
  onClose,
  onSprintChapter,
}: FormulaSheetModalProps) {
  const [ch, setCh] = useState<ChapterId>(initialChapter);
  const [lang, setLang] = useState<UiLang>(uiLang);

  if (!open) return null;
  const sheet = FORMULA_SHEETS[ch] ?? FORMULA_SHEET_LIST[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chapter formula cheat sheets"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl flex flex-col overflow-hidden anim-view-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--chem)]" />
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              Interactive Formula Cheat Sheets
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
              className="px-2.5 py-1 rounded-md border border-[var(--line)] text-[11px] font-mono font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
            >
              {lang === 'hi' ? 'Hinglish Tips' : 'English Tips'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--line)] text-[11px] font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer no-print"
            >
              <Printer className="w-3 h-3" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close formula sheets"
              className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-5 py-2.5 border-b border-[var(--line)] flex items-center gap-1.5 overflow-x-auto no-print">
          {FORMULA_SHEET_LIST.map((item) => (
            <button
              key={item.ch}
              type="button"
              onClick={() => setCh(item.ch)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                ch === item.ch
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--sidebar)]'
              }`}
            >
              {item.title.split(' ')[0]}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-serif-editorial text-2xl font-medium text-[var(--ink)]">
                {sheet.title}
              </h3>
              <p className="text-xs text-[var(--muted)]">{sheet.summary}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onSprintChapter(sheet.ch);
              }}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--sigt)] text-white text-xs font-semibold shrink-0 cursor-pointer no-print"
            >
              <Play className="w-3.5 h-3.5" />
              Drill {sheet.title.split(' ')[0]}
            </button>
          </div>

          <div className="space-y-3">
            {sheet.formulas.map((f) => (
              <div
                key={f.id}
                className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 space-y-2"
              >
                <div className="text-xs font-mono font-semibold text-[var(--chem)] uppercase tracking-wide">
                  {f.title}
                </div>
                <div className="py-1.5 overflow-x-auto text-base text-[var(--ink)]">
                  <ChemText text={f.latex} />
                </div>
                <div className="text-[11px] font-mono text-[var(--muted)]">
                  {f.variables}
                </div>
                <div className="pt-2 border-t border-[var(--line)] text-xs text-[var(--err-text)] leading-relaxed">
                  <strong>Trap Watch:</strong> {lang === 'hi' ? f.trapHi : f.trap}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
