import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react';
import { ALL_QUESTIONS, CH_MAP } from '../data/questionBank';
import type { SubjectId } from '../types/grit';
import { getDisplayRedPen } from '../utils/gritLogic';
import { ChemText } from './ChemText';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const PACE_SECONDS = 25;

export function LandingMiniQuiz({ onStartFull }: { onStartFull: () => void }) {
  const [branch, setBranch] = useState<'all' | SubjectId>('all');
  const [sampleIdx, setSampleIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<'sure' | 'guess'>('sure');
  const [elapsed, setElapsed] = useState(0);

  const pool = useMemo(() => {
    const preferred = [
      'CK-01',
      'MO-01',
      'RDX-01',
      'PR-01',
      'CB-01',
      'CD-01',
      'GOC-01',
      'HC-01',
      'AK-01',
    ]
      .map((id) => ALL_QUESTIONS.find((q) => q.id === id && !q.svg && q.q.length < 190))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));

    const source =
      branch === 'all'
        ? preferred.length >= 3
          ? preferred
          : ALL_QUESTIONS.filter((q) => !q.svg && q.q.length < 170).slice(0, 9)
        : ALL_QUESTIONS.filter((q) => {
            const ch = CH_MAP[q.ch];
            return (ch?.subject ?? 'physical') === branch && !q.svg && q.q.length < 190;
          }).slice(0, 6);

    return source.length > 0 ? source : ALL_QUESTIONS.slice(0, 3);
  }, [branch]);

  const q = pool[sampleIdx % pool.length];
  const answered = chosen !== null;

  useEffect(() => {
    setChosen(null);
    setElapsed(0);
  }, [branch, sampleIdx]);

  useEffect(() => {
    if (answered) return;
    const id = window.setInterval(() => {
      setElapsed((s) => (s < PACE_SECONDS ? s + 0.25 : PACE_SECONDS));
    }, 250);
    return () => window.clearInterval(id);
  }, [answered, q?.id]);

  if (!q) return null;

  const ch = CH_MAP[q.ch];
  const isCorrect = chosen === q.ans;
  const redPen = getDisplayRedPen(q);
  const paceRatio = Math.min(1, elapsed / PACE_SECONDS);

  const verdictLabel = !answered
    ? ''
    : isCorrect && confidence === 'guess'
    ? '+4 Lucky Guess — flagged for repeat'
    : isCorrect
    ? '+4 Sharp Recall'
    : confidence === 'sure'
    ? '−1 Blind Spot — locked in Weak Bank'
    : '−1 Caught Trap — review Red-Pen rule';

  const handleNext = () => {
    setChosen(null);
    setElapsed(0);
    setSampleIdx((i) => (i + 1) % pool.length);
  };

  return (
    <div className="flex flex-col h-full justify-between space-y-5">
      <div className="space-y-3">
        <div>
          <div className="font-mono text-xs text-[var(--sigt)] font-medium">
            Live Diagnostic · +4 / −1
          </div>
          <h3 className="font-display-swiss text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink)] mt-0.5">
            Test your recall against a real trap
          </h3>
        </div>

        <div className="inline-flex items-center gap-1 border border-[var(--line)] bg-[var(--surface)] p-0.5">
          {(['all', 'physical', 'inorganic', 'organic'] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setBranch(b);
                setSampleIdx(0);
              }}
              className={`px-2.5 py-1.5 text-[11px] font-medium capitalize transition cursor-pointer whitespace-nowrap shrink-0 ${
                branch === b
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {b === 'all' ? 'All' : b}
            </button>
          ))}
        </div>
      </div>

      {/* Main Hairline Question Frame */}
      <div className="border border-[var(--line)] bg-[var(--surface)] flex-1 flex flex-col justify-between">
        {/* 25-second calm pace hairline */}
        <div className="h-[2px] w-full bg-[var(--line)] overflow-hidden">
          <div
            className="h-full bg-[var(--sigt)] transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${paceRatio.toFixed(3)})` }}
          />
        </div>

        <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--muted)] tabular-nums">
              <span>
                {q.id} · {ch?.short ?? q.ch} · {sampleIdx + 1}/{pool.length}
              </span>
              <span>{Math.floor(elapsed)}s / {PACE_SECONDS}s pace</span>
            </div>

            <div key={q.id} className="font-serif-editorial text-lg sm:text-[19px] leading-relaxed text-[var(--ink)] anim-view-enter">
              <ChemText text={q.q} as="div" />
            </div>

            {/* Confidence Toggle */}
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-[var(--muted)]">Confidence:</span>
              {(['sure', 'guess'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  disabled={answered}
                  onClick={() => setConfidence(level)}
                  className={`pb-0.5 border-b transition cursor-pointer disabled:cursor-default ${
                    confidence === level
                      ? 'border-[var(--sigt)] text-[var(--ink)] font-semibold'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {level === 'sure' ? 'Sure' : 'Guess'}
                </button>
              ))}
            </div>

            {/* Options */}
            <div className="grid sm:grid-cols-2 gap-2.5">
              {q.opts.map((opt, idx) => {
                let stateCls =
                  'border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]';
                if (answered) {
                  if (idx === q.ans) {
                    stateCls = 'border-[var(--ok-border)] bg-[var(--ok-tint)] text-[var(--ink)]';
                  } else if (idx === chosen && !isCorrect) {
                    stateCls = 'border-[var(--err-border)] bg-[var(--err-tint)] text-[var(--ink)]';
                  } else {
                    stateCls = 'border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] opacity-60';
                  }
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => setChosen(idx)}
                    className={`w-full min-h-[44px] text-left border px-3.5 py-2.5 flex items-start gap-2.5 transition cursor-pointer disabled:cursor-default ${stateCls}`}
                  >
                    <span className="font-mono text-xs font-semibold text-[var(--muted)] mt-0.5 shrink-0">
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-xs sm:text-[13px] leading-snug">
                      <ChemText text={opt} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {answered && (
            <div
              className={`border p-3.5 space-y-1.5 anim-view-enter ${
                isCorrect
                  ? 'border-[var(--ok-border)]/60 bg-[var(--ok-tint)]'
                  : 'border-[var(--err-border)]/60 bg-[var(--err-tint)]'
              }`}
            >
              <div
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  isCorrect ? 'text-[var(--ok-text)]' : 'text-[var(--err-text)]'
                }`}
              >
                {isCorrect ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                <span>{verdictLabel}</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--ink-2)]">
                <strong className="text-[var(--ink)]">Red-Pen: </strong>
                <ChemText text={redPen} />
              </p>
            </div>
          )}

          {/* Footer controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--line)]">
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] transition cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{answered ? 'Next question' : 'Skip question'}</span>
            </button>

            <button
              type="button"
              onClick={onStartFull}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sigt)] hover:underline transition cursor-pointer whitespace-nowrap"
            >
              <span>Solve all {ALL_QUESTIONS.length.toLocaleString()} MCQs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
