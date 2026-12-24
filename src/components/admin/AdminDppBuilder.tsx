import { useMemo, useState } from 'react';
import { FileKey2, FileText, Printer } from 'lucide-react';
import { CHAPTERS } from '../../data/questionBank';
import type { ChapterId, Question } from '../../types/grit';
import { buildDppSelection } from '../../utils/adminCommandLogic';
import { getLocalDateKey } from '../../utils/profileLogic';
import { ChemText } from '../ChemText';

interface AdminDppBuilderProps {
  allQuestions: Question[];
  instituteLabel?: string;
}

export function AdminDppBuilder({
  allQuestions,
  instituteLabel = 'GRIT Chemistry CBT',
}: AdminDppBuilderProps) {
  const [title, setTitle] = useState('Daily Practice Paper — Chemistry');
  const [batchLabel, setBatchLabel] = useState('ALL BATCHES');
  const [dateStr, setDateStr] = useState(getLocalDateKey());
  const [durationMin, setDurationMin] = useState(45);
  const [questionCount, setQuestionCount] = useState(20);
  const [styleFilter, setStyleFilter] = useState<'all' | 'rapid' | 'nta' | 'numeric'>('all');
  const [selectedChapters, setSelectedChapters] = useState<ChapterId[]>(['kinetics', 'redox']);
  const [customOnly, setCustomOnly] = useState(false);
  const [twoColumn, setTwoColumn] = useState(true);
  const [mode, setMode] = useState<'paper' | 'key'>('paper');

  const selectedQuestions = useMemo(
    () =>
      buildDppSelection(allQuestions, selectedChapters, styleFilter, questionCount, customOnly),
    [allQuestions, customOnly, questionCount, selectedChapters, styleFilter]
  );

  const toggleChapter = (id: ChapterId) => {
    setSelectedChapters((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      {/* Controls (hidden when printing) */}
      <div className="print:hidden border border-slate-300 bg-white p-5 dark:border-[#1c2633] dark:bg-[#0c1118]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-[#1c2633]">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-teal-700 dark:text-[#2dd4bf]">
              Printable Handout Studio
            </p>
            <h2 className="mt-1 text-lg font-bold tracking-tight">
              A4 DPP Worksheet &amp; Answer Key Generator
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('paper')}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs uppercase tracking-wider ${
                mode === 'paper'
                  ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                  : 'border-slate-300 text-slate-700 dark:border-[#1c2633] dark:text-slate-300'
              }`}
            >
              <FileText className="h-3.5 w-3.5" /> Question Paper
            </button>
            <button
              type="button"
              onClick={() => setMode('key')}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs uppercase tracking-wider ${
                mode === 'key'
                  ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                  : 'border-slate-300 text-slate-700 dark:border-[#1c2633] dark:text-slate-300'
              }`}
            >
              <FileKey2 className="h-3.5 w-3.5" /> Answer Key &amp; Traps
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 border border-slate-900 bg-slate-900 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:opacity-90 dark:border-[#f8fafc] dark:bg-[#f8fafc] dark:text-[#070a0f]"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-4">
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Paper Title
            </span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-slate-300 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-teal-500 dark:border-[#1c2633]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Batch Label
            </span>
            <input
              value={batchLabel}
              onChange={(e) => setBatchLabel(e.target.value)}
              className="w-full border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-sm uppercase outline-none focus:border-teal-500 dark:border-[#1c2633]"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Date
            </span>
            <input
              type="date"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="w-full border border-slate-300 bg-transparent px-3 py-1.5 font-mono text-sm outline-none focus:border-teal-500 dark:border-[#1c2633]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Count
              </span>
              <input
                type="number"
                min={5}
                max={60}
                value={questionCount}
                onChange={(e) => setQuestionCount(Math.min(60, Math.max(5, Number(e.target.value) || 15)))}
                className="w-full border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-sm tabular-nums outline-none focus:border-teal-500 dark:border-[#1c2633]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
                Minutes
              </span>
              <input
                type="number"
                min={5}
                max={180}
                value={durationMin}
                onChange={(e) => setDurationMin(Math.min(180, Math.max(5, Number(e.target.value) || 30)))}
                className="w-full border border-slate-300 bg-transparent px-2.5 py-1.5 font-mono text-sm tabular-nums outline-none focus:border-teal-500 dark:border-[#1c2633]"
              />
            </label>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-4 text-xs dark:border-[#1c2633]">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Style:</span>
            {(['all', 'rapid', 'nta', 'numeric'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStyleFilter(st)}
                className={`border px-2 py-0.5 font-mono text-[11px] uppercase ${
                  styleFilter === st
                    ? 'border-teal-600 bg-teal-600/10 text-teal-700 dark:border-[#2dd4bf] dark:text-[#2dd4bf]'
                    : 'border-slate-300 text-slate-500 dark:border-[#1c2633]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={twoColumn}
              onChange={(e) => setTwoColumn(e.target.checked)}
              className="accent-teal-600"
            />
            2-Column Exam Print
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={customOnly}
              onChange={(e) => setCustomOnly(e.target.checked)}
              className="accent-teal-600"
            />
            Custom MCQs Only
          </label>
          <button
            type="button"
            onClick={() => setSelectedChapters(CHAPTERS.map((c) => c.id))}
            className="font-mono text-[11px] uppercase underline underline-offset-4 text-slate-500 hover:text-teal-500"
          >
            All 23 Chapters
          </button>
          <button
            type="button"
            onClick={() => setSelectedChapters([])}
            className="font-mono text-[11px] uppercase underline underline-offset-4 text-slate-500 hover:text-teal-500"
          >
            Clear
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {CHAPTERS.map((c) => {
            const active = selectedChapters.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleChapter(c.id)}
                className={`border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  active
                    ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                    : 'border-slate-300 text-slate-600 hover:border-teal-500 dark:border-[#1c2633] dark:text-slate-400'
                }`}
              >
                {c.short}
              </button>
            );
          })}
        </div>
      </div>

      {/* Printable A4 Sheet Preview */}
      <div className="border border-slate-300 bg-white p-8 text-slate-900 print:border-0 print:p-0">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-slate-900 pb-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-teal-700">
              {instituteLabel} · {mode === 'paper' ? 'STUDENT QUESTION PAPER' : 'TEACHER ANSWER KEY & RED-PEN SHEET'}
            </p>
            <h1 className="mt-1 text-2xl font-black tracking-tight">{title}</h1>
            <p className="mt-1 font-mono text-[11px] text-slate-600">
              Batch: {batchLabel} · Date: {dateStr} · Items: {selectedQuestions.length} · Time: {durationMin} min · Max Marks: {selectedQuestions.length * 4}
            </p>
          </div>
          <div className="border border-slate-900 px-3 py-1.5 font-mono text-[10px] uppercase">
            +4 Correct · −1 Wrong · 0 Skip
          </div>
        </header>

        {selectedQuestions.length === 0 ? (
          <p className="py-12 text-center font-mono text-xs text-slate-500">
            No matching questions found. Select at least one chapter or widen the style filter.
          </p>
        ) : mode === 'paper' ? (
          <div className={`mt-6 gap-x-8 gap-y-5 ${twoColumn ? 'columns-1 md:columns-2' : 'space-y-5'}`}>
            {selectedQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="mb-5 break-inside-avoid border-b border-slate-200 pb-4 text-[13px]"
              >
                <div className="flex items-baseline justify-between gap-2 font-mono text-[10px] uppercase text-slate-500">
                  <span>
                    Q{String(idx + 1).padStart(2, '0')} · {q.id}
                  </span>
                  <span>{q.ch}</span>
                </div>
                <div className="mt-1 font-medium leading-snug text-slate-900">
                  <ChemText text={q.q} />
                </div>
                {q.qType === 'numeric' ? (
                  <div className="mt-2 border border-dashed border-slate-400 px-3 py-1.5 font-mono text-[11px] text-slate-600">
                    Answer: ________________
                  </div>
                ) : (
                  <ol className="mt-2 grid grid-cols-1 gap-1 text-[12px] text-slate-800 sm:grid-cols-2">
                    {q.opts.map((opt, oi) => (
                      <li key={oi} className="flex gap-1.5">
                        <span className="font-mono font-bold">({['A', 'B', 'C', 'D'][oi]})</span>
                        <span className="min-w-0">
                          <ChemText text={opt} />
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        ) : (
          <table className="mt-6 w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b-2 border-slate-900 font-mono text-[10px] uppercase tracking-wider">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Ans</th>
                <th className="py-2 pr-3">Explanation</th>
                <th className="py-2">Red-Pen Trap</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {selectedQuestions.map((q, idx) => (
                <tr key={q.id} className="break-inside-avoid align-top">
                  <td className="py-2 pr-3 font-mono tabular-nums">{idx + 1}</td>
                  <td className="py-2 pr-3 font-mono text-[11px]">{q.id}</td>
                  <td className="py-2 pr-3 font-mono font-bold text-teal-800">
                    {q.qType === 'numeric' ? String(q.numericAns ?? '—') : ['A', 'B', 'C', 'D'][q.ans]}
                  </td>
                  <td className="py-2 pr-3 text-slate-700">
                    <ChemText text={q.exp || '—'} />
                  </td>
                  <td className="py-2 font-medium text-rose-700">
                    <ChemText text={q.redPen || '—'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <footer className="mt-8 border-t border-slate-300 pt-3 font-mono text-[10px] uppercase tracking-wider text-slate-500 flex justify-between">
          <span>{instituteLabel} · 23-Chapter Mastery Bank</span>
          <span>Generated {dateStr}</span>
        </footer>
      </div>
    </div>
  );
}
