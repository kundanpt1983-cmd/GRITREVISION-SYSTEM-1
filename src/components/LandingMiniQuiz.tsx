import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { ALL_QUESTIONS, CH_MAP } from '../data/questionBank';
import { getDisplayRedPen } from '../utils/gritLogic';
import { ChemText } from './ChemText';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function LandingMiniQuiz({ onStartFull }: { onStartFull: () => void }) {
  const samples = useMemo(() => {
    const pickedIds = ['CK-01', 'MO-01', 'TH-01', 'EQ-01', 'EL-01'];
    const preferred = pickedIds
      .map((id) => ALL_QUESTIONS.find((q) => q.id === id && !q.svg && q.q.length < 180))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    if (preferred.length >= 3) return preferred.slice(0, 3);
    return ALL_QUESTIONS.filter((q) => q.style === 'rapid' && !q.svg && q.q.length < 160).slice(0, 3);
  }, []);

  const [sampleIdx, setSampleIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);

  const q = samples[sampleIdx % samples.length];
  if (!q) return null;

  const ch = CH_MAP[q.ch];
  const answered = chosen !== null;
  const isCorrect = chosen === q.ans;
  const redPen = getDisplayRedPen(q);

  const handleNext = () => {
    setChosen(null);
    setSampleIdx((i) => (i + 1) % samples.length);
  };

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden shadow-[0_12px_40px_-24px_rgba(23,23,27,0.2)]">
      <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--sidebar)]/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[var(--ok-border)] shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold text-[var(--ink)] truncate">
            Try a Real MCQ · {ch?.short ?? q.ch}
          </span>
        </div>
        <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums shrink-0">
          {sampleIdx + 1}/{samples.length} · +4 / −1
        </span>
      </div>

      <div key={q.id} className="p-4 sm:p-5 space-y-4 anim-view-enter">
        <div className="font-serif-editorial text-base sm:text-[17px] leading-relaxed text-[var(--ink)]">
          <ChemText text={q.q} as="div" />
        </div>

        <div className="grid sm:grid-cols-2 gap-2">
          {q.opts.map((opt, idx) => {
            let cls = 'gr-opt';
            if (answered) {
              if (idx === q.ans) cls = 'gr-opt-correct anim-correct-glow';
              else if (idx === chosen && !isCorrect) cls = 'gr-opt-wrong anim-wrong-shake';
              else cls = 'gr-opt-muted';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => setChosen(idx)}
                className={`btn-tactile w-full text-left rounded-xl p-2.5 flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${cls}`}
              >
                <span className="gr-opt-badge font-mono !w-6 !h-6 !text-[11px] mt-0.5">
                  {OPTION_LETTERS[idx]}
                </span>
                <span className="text-xs sm:text-[13px] leading-snug pt-0.5">
                  <ChemText text={opt} />
                </span>
              </button>
            );
          })}
        </div>

        {answered && (
          <div
            className={`rounded-xl border p-3.5 space-y-1.5 anim-view-enter ${
              isCorrect
                ? 'border-[var(--ok-border)]/45 bg-[var(--ok-tint)]'
                : 'border-[var(--err-border)]/45 bg-[var(--err-tint)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span
                className={`inline-flex items-center gap-1.5 ${
                  isCorrect ? 'text-[var(--ok-text)]' : 'text-[var(--err-text)]'
                }`}
              >
                {isCorrect ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                {isCorrect
                  ? 'Sharp recall! (+4 marks)'
                  : 'Caught a trap — (−1). Now you remember it.'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-2)]">
              <strong className="text-[var(--ink)]">Red-Pen: </strong>
              <ChemText text={redPen} />
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
          <button
            type="button"
            onClick={handleNext}
            className="btn-tactile inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{answered ? 'Next Sample MCQ' : 'Skip to Another'}</span>
          </button>

          <button
            type="button"
            onClick={onStartFull}
            className="btn-tactile inline-flex items-center gap-1 text-xs font-semibold text-[var(--sigt)] hover:underline cursor-pointer"
          >
            <span>Open all {ALL_QUESTIONS.length} MCQs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
