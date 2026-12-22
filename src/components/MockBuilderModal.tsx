import { useMemo, useState } from 'react';
import { Play, Printer, X } from 'lucide-react';
import { CHAPTERS } from '../data/questionBank';
import type { ChapterId, Question, QuestionFilter } from '../types/grit';
import { selectMockQuestions } from '../utils/examLogic';
import { shuffleArray } from '../utils/gritLogic';
import { ChemText } from './ChemText';

interface MockBuilderModalProps {
  open: boolean;
  questionPool: Question[];
  onClose: () => void;
  onStartMock: (title: string, questions: Question[], timeLimitSec: number, blind: boolean) => void;
}

export function MockBuilderModal({
  open,
  questionPool,
  onClose,
  onStartMock,
}: MockBuilderModalProps) {
  const [title, setTitle] = useState('Custom Physical Chemistry Mock');
  const [selectedChs, setSelectedChs] = useState<ChapterId[]>(CHAPTERS.map((c) => c.id));
  const [styleFilter, setStyleFilter] = useState<QuestionFilter | 'numeric'>('all');
  const [count, setCount] = useState(20);
  const [timeMin, setTimeMin] = useState(15);
  const [blind, setBlind] = useState(true);
  const [printPreview, setPrintPreview] = useState<Question[] | null>(null);

  const available = useMemo(
    () => selectMockQuestions(questionPool, selectedChs, styleFilter, 999),
    [questionPool, selectedChs, styleFilter]
  );

  if (!open) return null;

  const toggleChapter = (chId: ChapterId) => {
    setSelectedChs((prev) =>
      prev.includes(chId)
        ? prev.length > 1
          ? prev.filter((id) => id !== chId)
          : prev
        : [...prev, chId]
    );
  };

  const handleStart = () => {
    const picked = selectMockQuestions(questionPool, selectedChs, styleFilter, count, shuffleArray);
    if (!picked.length) return;
    onStartMock(title.trim() || 'Custom Mock', picked, Math.max(60, timeMin * 60), blind);
    onClose();
  };

  const handlePrintPaper = () => {
    const picked = selectMockQuestions(questionPool, selectedChs, styleFilter, count, shuffleArray);
    setPrintPreview(picked);
    window.setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label="Custom Mock Test Builder"
    >
      <div className="no-print max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--line)]">
          <div>
            <h2 className="font-serif-editorial text-2xl font-medium text-[var(--ink)]">
              Custom Mock Test Builder
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Pick chapters, question type (including integer numericals), count, timer, or print a paper PDF.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close mock builder"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--sidebar)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--ink-2)]">Mock Test Title</span>
            <input
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
            />
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--ink-2)]">
                Chapters ({selectedChs.length}/{CHAPTERS.length})
              </span>
              <button
                type="button"
                onClick={() => setSelectedChs(CHAPTERS.map((c) => c.id))}
                className="text-[11px] font-medium text-[var(--sigt)] hover:underline cursor-pointer"
              >
                Select all
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {CHAPTERS.map((ch) => {
                const active = selectedChs.includes(ch.id);
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChapter(ch.id)}
                    className={`text-left px-3 py-2 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--selected)] text-[var(--ink)]'
                        : 'border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {ch.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[var(--ink-2)]">Question Type</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  ['all', 'All Mix'],
                  ['rapid', '1-Liners'],
                  ['nta', 'NTA Traps'],
                  ['numeric', 'Numerical / Int'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStyleFilter(val)}
                  className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    styleFilter === val
                      ? 'border-[var(--sigt)] bg-[var(--sigt)] text-white'
                      : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)] hover:border-[var(--ink)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--ink-2)]">
                Questions ({available.length} avail)
              </span>
              <input
                type="number"
                min={5}
                max={Math.max(5, Math.min(60, available.length))}
                value={count}
                onChange={(e) => setCount(Math.max(1, Math.min(60, Number(e.target.value) || 5)))}
                className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm font-mono text-[var(--ink)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[var(--ink-2)]">Timer (minutes)</span>
              <input
                type="number"
                min={3}
                max={180}
                value={timeMin}
                onChange={(e) => setTimeMin(Math.max(3, Math.min(180, Number(e.target.value) || 10)))}
                className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm font-mono text-[var(--ink)]"
              />
            </label>
            <div className="col-span-2 sm:col-span-1 space-y-1">
              <span className="text-xs font-medium text-[var(--ink-2)]">Mode</span>
              <div className="grid grid-cols-2 gap-1 h-10 p-0.5 rounded-lg border border-[var(--line)] bg-[var(--paper)]">
                <button
                  type="button"
                  onClick={() => setBlind(true)}
                  className={`rounded-md text-[11px] font-semibold cursor-pointer ${
                    blind ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--muted)]'
                  }`}
                >
                  Blind
                </button>
                <button
                  type="button"
                  onClick={() => setBlind(false)}
                  className={`rounded-md text-[11px] font-semibold cursor-pointer ${
                    !blind ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--muted)]'
                  }`}
                >
                  Learn
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={available.length === 0}
            onClick={handlePrintPaper}
            className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Mock Paper + Answer Key
          </button>

          <button
            type="button"
            disabled={available.length === 0}
            onClick={handleStart}
            className="btn-tactile inline-flex items-center gap-1.5 px-5 py-2 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Start Mock ({Math.min(count, available.length)} Qs)
          </button>
        </div>
      </div>

      {/* Print-only Mock Paper + Answer Key */}
      {printPreview && (
        <div className="hidden print:block fixed inset-0 bg-white text-[#17171b] p-6 z-[100] overflow-visible">
          <div className="border-b-2 border-[#17171b] pb-3 mb-4 flex justify-between items-baseline">
            <h1 className="font-serif-editorial text-2xl font-semibold">{title || 'GRIT Mock Paper'}</h1>
            <span className="font-mono text-xs">
              {printPreview.length} Questions · {timeMin} min · +4 / −1
            </span>
          </div>
          <div className="space-y-4">
            {printPreview.map((q, idx) => (
              <div key={q.id} className="print-rule-card space-y-1.5">
                <div className="font-mono text-[10px] text-[#5f5f68]">
                  Q{idx + 1}. [{q.id} · {q.qType === 'numeric' ? 'Numerical / Integer' : 'MCQ'}]
                </div>
                <div className="text-[12px] font-medium leading-snug">
                  <ChemText text={q.q} />
                </div>
                {q.qType !== 'numeric' && (
                  <div className="grid grid-cols-2 gap-1 text-[11px] pl-3">
                    {q.opts.map((opt, oi) => (
                      <div key={oi}>
                        <strong>{String.fromCharCode(65 + oi)})</strong> <ChemText text={opt} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-8 pt-4 border-t-2 border-[#17171b] break-before-page">
            <h2 className="font-serif-editorial text-lg font-semibold mb-2">Answer Key</h2>
            <div className="grid grid-cols-5 gap-2 font-mono text-[11px]">
              {printPreview.map((q, idx) => (
                <div key={q.id}>
                  Q{idx + 1}:{' '}
                  <strong>
                    {q.qType === 'numeric'
                      ? String(q.numericAns ?? q.opts[0] ?? '')
                      : String.fromCharCode(65 + q.ans)}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
