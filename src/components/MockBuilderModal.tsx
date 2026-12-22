import { useMemo, useState } from 'react';
import { Play, Printer, Sparkles, X } from 'lucide-react';
import {
  CHAPTERS,
  INORGANIC_CHAPTERS,
  ORGANIC_CHAPTERS,
  PHYSICAL_CHAPTERS,
} from '../data/questionBank';
import type { ChapterId, Question, QuestionFilter, SubjectId } from '../types/grit';
import { selectMockQuestions } from '../utils/examLogic';
import { shuffleArray } from '../utils/gritLogic';
import { ChemText } from './ChemText';

interface MockBuilderModalProps {
  open: boolean;
  questionPool: Question[];
  onClose: () => void;
  onStartMock: (title: string, questions: Question[], timeLimitSec: number, blind: boolean) => void;
}

interface MockPreset {
  id: string;
  label: string;
  title: string;
  chapters: ChapterId[];
  style: QuestionFilter | 'numeric';
  count: number;
  timeMin: number;
  blind: boolean;
}

const ALL_CH_IDS = CHAPTERS.map((c) => c.id);
const PHY_CH_IDS = PHYSICAL_CHAPTERS.map((c) => c.id);
const INO_CH_IDS = INORGANIC_CHAPTERS.map((c) => c.id);
const ORG_CH_IDS = ORGANIC_CHAPTERS.map((c) => c.id);

const MOCK_PRESETS: MockPreset[] = [
  {
    id: 'jee-main',
    label: 'JEE Main · 25 Qs',
    title: 'JEE Main Chemistry Mock (25 Qs)',
    chapters: ALL_CH_IDS,
    style: 'all',
    count: 25,
    timeMin: 45,
    blind: true,
  },
  {
    id: 'rapid-30',
    label: 'Rapid 1-Liners · 30 Qs',
    title: 'Full Syllabus Rapid 1-Liners',
    chapters: ALL_CH_IDS,
    style: 'rapid',
    count: 30,
    timeMin: 30,
    blind: true,
  },
  {
    id: 'nta-traps',
    label: 'NTA Traps · 20 Qs',
    title: 'NTA Trap Boss Mock',
    chapters: ALL_CH_IDS,
    style: 'nta',
    count: 20,
    timeMin: 30,
    blind: true,
  },
  {
    id: 'physical',
    label: 'Physical · 20 Qs',
    title: 'Physical Chemistry Mock',
    chapters: PHY_CH_IDS,
    style: 'all',
    count: 20,
    timeMin: 35,
    blind: true,
  },
  {
    id: 'inorganic',
    label: 'Inorganic · 20 Qs',
    title: 'Inorganic Chemistry Mock',
    chapters: INO_CH_IDS,
    style: 'all',
    count: 20,
    timeMin: 25,
    blind: true,
  },
  {
    id: 'organic',
    label: 'Organic · 25 Qs',
    title: 'Organic Chemistry Mock',
    chapters: ORG_CH_IDS,
    style: 'all',
    count: 25,
    timeMin: 35,
    blind: true,
  },
  {
    id: 'numeric',
    label: 'Numericals · 10 Qs',
    title: 'Integer Numerical Drill',
    chapters: ALL_CH_IDS,
    style: 'numeric',
    count: 10,
    timeMin: 25,
    blind: true,
  },
];

const SUBJECT_BADGE: Record<SubjectId, string> = {
  physical: 'P',
  inorganic: 'I',
  organic: 'O',
};

export function MockBuilderModal({
  open,
  questionPool,
  onClose,
  onStartMock,
}: MockBuilderModalProps) {
  const [title, setTitle] = useState('JEE Main Chemistry Mock (25 Qs)');
  const [selectedChs, setSelectedChs] = useState<ChapterId[]>(ALL_CH_IDS);
  const [styleFilter, setStyleFilter] = useState<QuestionFilter | 'numeric'>('all');
  const [count, setCount] = useState(25);
  const [timeMin, setTimeMin] = useState(45);
  const [blind, setBlind] = useState(true);
  const [activePreset, setActivePreset] = useState<string | null>('jee-main');
  const [printPreview, setPrintPreview] = useState<Question[] | null>(null);

  const available = useMemo(
    () => selectMockQuestions(questionPool, selectedChs, styleFilter, 999),
    [questionPool, selectedChs, styleFilter]
  );

  if (!open) return null;

  const applyPreset = (p: MockPreset) => {
    setActivePreset(p.id);
    setTitle(p.title);
    setSelectedChs(p.chapters);
    setStyleFilter(p.style);
    setCount(p.count);
    setTimeMin(p.timeMin);
    setBlind(p.blind);
  };

  const toggleChapter = (chId: ChapterId) => {
    setActivePreset(null);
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
              Start a 1-click JEE preset or pick any mix across all 20 Physical, Inorganic &amp; Organic chapters.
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
          {/* 1-Click Presets */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--chem)]" />
              1-Click Presets
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MOCK_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                    activePreset === p.id
                      ? 'border-[var(--chem)] bg-[var(--chem)] text-white'
                      : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)] hover:border-[var(--ink)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[var(--ink-2)]">Mock Test Title</span>
            <input
              type="text"
              maxLength={80}
              value={title}
              onChange={(e) => {
                setActivePreset(null);
                setTitle(e.target.value);
              }}
              className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
            />
          </label>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--ink-2)]">
                Chapters ({selectedChs.length}/{CHAPTERS.length})
              </span>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset(null);
                    setSelectedChs(ALL_CH_IDS);
                  }}
                  className="text-[var(--sigt)] hover:underline cursor-pointer"
                >
                  All ({ALL_CH_IDS.length})
                </button>
                <span className="text-[var(--line)]">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset(null);
                    setSelectedChs(PHY_CH_IDS);
                  }}
                  className="text-[var(--ink-2)] hover:text-[var(--ink)] hover:underline cursor-pointer"
                >
                  Physical ({PHY_CH_IDS.length})
                </button>
                <span className="text-[var(--line)]">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset(null);
                    setSelectedChs(INO_CH_IDS);
                  }}
                  className="text-[var(--ink-2)] hover:text-[var(--ink)] hover:underline cursor-pointer"
                >
                  Inorganic ({INO_CH_IDS.length})
                </button>
                <span className="text-[var(--line)]">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setActivePreset(null);
                    setSelectedChs(ORG_CH_IDS);
                  }}
                  className="text-[var(--ink-2)] hover:text-[var(--ink)] hover:underline cursor-pointer"
                >
                  Organic ({ORG_CH_IDS.length})
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-1">
              {CHAPTERS.map((ch) => {
                const active = selectedChs.includes(ch.id);
                const subj = (ch.subject ?? 'physical') as SubjectId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChapter(ch.id)}
                    className={`flex items-center justify-between gap-2 text-left px-3 py-2 rounded-lg border text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'border-[var(--ink)] bg-[var(--selected)] text-[var(--ink)]'
                        : 'border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span className="truncate">{ch.name}</span>
                    <span className="shrink-0 w-4 h-4 rounded text-[9px] font-mono font-bold flex items-center justify-center border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]">
                      {SUBJECT_BADGE[subj]}
                    </span>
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
