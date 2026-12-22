import { useState } from 'react';
import { Check, Lightbulb, RotateCcw, X } from 'lucide-react';
import { GUIDED_PROBLEMS } from '../data/labsData';
import { CH_MAP } from '../data/questionBank';
import { ChemText } from './ChemText';

interface GuidedSolverLabProps {
  onPlayCue?: (kind: 'tick' | 'correct' | 'wrong') => void;
}

export function GuidedSolverLab({ onPlayCue }: GuidedSolverLabProps) {
  const [idx, setIdx] = useState(0);
  const [values, setValues] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState<Record<number, 'ok' | 'bad'>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<number, boolean>>({});

  const prob = GUIDED_PROBLEMS[idx];
  const allSolved = prob.steps.every((_, i) => checked[i] === 'ok');

  const selectProblem = (i: number) => {
    setIdx(i);
    setValues({});
    setChecked({});
    setHintsOpen({});
    onPlayCue?.('tick');
  };

  const checkStep = (stepIdx: number) => {
    const step = prob.steps[stepIdx];
    const parsed = Number((values[stepIdx] ?? '').trim().replace(/,/g, ''));
    if (!Number.isFinite(parsed)) {
      setChecked((prev) => ({ ...prev, [stepIdx]: 'bad' }));
      onPlayCue?.('wrong');
      return;
    }
    const ok = Math.abs(parsed - step.expected) <= step.tolerance;
    setChecked((prev) => ({ ...prev, [stepIdx]: ok ? 'ok' : 'bad' }));
    onPlayCue?.(ok ? 'correct' : 'wrong');
  };

  const reset = () => {
    setValues({});
    setChecked({});
    setHintsOpen({});
    onPlayCue?.('tick');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      <div className="lg:col-span-4 space-y-2">
        {GUIDED_PROBLEMS.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectProblem(i)}
            className={`w-full px-4 py-3 rounded-xl border text-left transition cursor-pointer ${
              i === idx
                ? 'border-[var(--sigt)] bg-[var(--selected)]'
                : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--ink)]'
            }`}
          >
            <div className="text-[11px] font-mono text-[var(--sigt)] font-semibold">
              {CH_MAP[p.ch]?.short}
            </div>
            <div className="text-sm font-semibold text-[var(--ink)] mt-0.5">{p.title}</div>
          </button>
        ))}
      </div>

      <div className="lg:col-span-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--line)] bg-[var(--sidebar)]/70 flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-mono text-[var(--chem)] font-semibold">
              {CH_MAP[prob.ch]?.name}
            </span>
            <h3 className="font-serif-editorial text-lg font-semibold text-[var(--ink)]">
              {prob.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 text-sm leading-relaxed text-[var(--ink)]">
            <ChemText text={prob.statement} as="div" />
          </div>

          <div className="space-y-3">
            {prob.steps.map((step, sIdx) => {
              const status = checked[sIdx];
              const isHint = hintsOpen[sIdx];
              return (
                <div
                  key={sIdx}
                  className={`rounded-xl border p-4 space-y-2.5 transition ${
                    status === 'ok'
                      ? 'border-[var(--ok-border)]/70 bg-[var(--ok-tint)]/35'
                      : status === 'bad'
                      ? 'border-[var(--err-border)]/70 bg-[var(--err-tint)]/35'
                      : 'border-[var(--line)] bg-[var(--paper)]/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs sm:text-sm font-semibold text-[var(--ink)]">
                      <ChemText text={step.prompt} />
                    </div>
                    <button
                      type="button"
                      onClick={() => setHintsOpen((prev) => ({ ...prev, [sIdx]: !prev[sIdx] }))}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sigt)] hover:underline cursor-pointer"
                    >
                      <Lightbulb className="w-3 h-3" />
                      {isHint ? 'Hide Hint' : 'Hint'}
                    </button>
                  </div>

                  {isHint && (
                    <p className="text-xs text-[var(--muted)] font-mono">{step.formulaHint}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={values[sIdx] ?? ''}
                      onChange={(e) => {
                        setValues((prev) => ({ ...prev, [sIdx]: e.target.value }));
                        if (checked[sIdx]) {
                          setChecked((prev) => {
                            const n = { ...prev };
                            delete n[sIdx];
                            return n;
                          });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') checkStep(sIdx);
                      }}
                      placeholder="Enter value..."
                      className="w-36 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] font-mono text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--sigt)]"
                    />
                    {step.unit && (
                      <span className="font-mono text-xs text-[var(--muted)]">{step.unit}</span>
                    )}
                    <button
                      type="button"
                      onClick={() => checkStep(sIdx)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
                    >
                      Check
                    </button>
                    {status === 'ok' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ok-text)]">
                        <Check className="w-3.5 h-3.5" />
                        Exact ({step.expected})
                      </span>
                    )}
                    {status === 'bad' && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--err-text)]">
                        <X className="w-3.5 h-3.5" />
                        Try again (check sign/units)
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {allSolved && (
            <div className="rounded-xl border border-[var(--ok-border)]/70 bg-[var(--ok-tint)]/45 p-4 space-y-2 anim-view-enter">
              <div className="text-xs font-mono font-semibold text-[var(--ok-text)]">
                Complete Derivation Unlocked
              </div>
              <ChemText text={prob.derivation} as="div" className="text-sm text-[var(--ink)]" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
