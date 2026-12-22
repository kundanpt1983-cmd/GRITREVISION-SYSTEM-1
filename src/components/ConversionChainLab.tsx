import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Route,
  Sparkles,
} from 'lucide-react';
import { CONVERSION_CHAINS } from '../data/conversionChains';
import { CH_MAP } from '../data/questionBank';
import { ChemText } from './ChemText';

interface ConversionChainLabProps {
  onPlayCue: (kind: 'tick' | 'correct' | 'wrong') => void;
}

export function ConversionChainLab({ onPlayCue }: ConversionChainLabProps) {
  const [chainIdx, setChainIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [completedChains, setCompletedChains] = useState<Set<string>>(new Set());

  const chain = CONVERSION_CHAINS[chainIdx];
  const step = chain.steps[stepIdx];
  const isStepDone = picked !== null && picked === step.correctIdx;
  const isChainComplete = stepIdx === chain.steps.length - 1 && isStepDone;

  const selectChain = (idx: number) => {
    setChainIdx(idx);
    setStepIdx(0);
    setPicked(null);
    setShowHint(false);
    onPlayCue('tick');
  };

  const handlePick = (optIdx: number) => {
    if (isStepDone) return;
    setPicked(optIdx);
    setAttempts((a) => a + 1);
    if (optIdx === step.correctIdx) {
      setScore((s) => s + 1);
      onPlayCue('correct');
      if (stepIdx === chain.steps.length - 1) {
        setCompletedChains((prev) => new Set(prev).add(chain.id));
      }
    } else {
      onPlayCue('wrong');
    }
  };

  const handleNextStep = () => {
    if (stepIdx < chain.steps.length - 1) {
      setStepIdx((i) => i + 1);
      setPicked(null);
      setShowHint(false);
      onPlayCue('tick');
    } else {
      const next = (chainIdx + 1) % CONVERSION_CHAINS.length;
      selectChain(next);
    }
  };

  const handleResetChain = () => {
    setStepIdx(0);
    setPicked(null);
    setShowHint(false);
    onPlayCue('tick');
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12 items-start">
      {/* Left rail: 10 Chain selector */}
      <div className="lg:col-span-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--sidebar)]/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Route className="w-4 h-4 text-[var(--chem)]" />
            <span className="text-xs font-semibold text-[var(--ink)]">
              10 Organic Synthesis Puzzles
            </span>
          </div>
          <span className="font-mono text-[10px] font-semibold text-[var(--muted)] tabular-nums">
            {completedChains.size}/{CONVERSION_CHAINS.length} solved
          </span>
        </div>
        <div className="divide-y divide-[var(--line)] max-h-[500px] overflow-y-auto">
          {CONVERSION_CHAINS.map((c, idx) => {
            const active = idx === chainIdx;
            const solved = completedChains.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => selectChain(idx)}
                className={`w-full text-left px-4 py-3 transition cursor-pointer flex items-start justify-between gap-2 ${
                  active
                    ? 'bg-[var(--selected)] border-l-2 border-l-[var(--chem)]'
                    : 'hover:bg-[var(--sidebar)]/60 border-l-2 border-l-transparent'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--ink)] truncate">
                    {idx + 1}. {c.title}
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-[var(--muted)] truncate">
                    {c.steps.length} steps · {c.difficulty}
                  </div>
                </div>
                {solved && (
                  <CheckCircle2 className="w-4 h-4 text-[var(--ok-border)] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Right pane: Interactive pathway builder */}
      <div className="lg:col-span-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] font-semibold">
              <span className="text-[var(--chem)] uppercase">{chain.difficulty}</span>
              <span className="text-[var(--muted)]">
                · {chain.chapters.map((ch) => CH_MAP[ch]?.short || ch).join(' → ')}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-serif-editorial font-semibold text-[var(--ink)]">
              {chain.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-semibold text-[var(--ink-2)] px-2.5 py-1 rounded-lg border border-[var(--line)] bg-[var(--paper)] tabular-nums">
              Hits: {score}/{attempts}
            </span>
            <button
              type="button"
              onClick={handleResetChain}
              className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              title="Restart this chain"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Visual Chain Progress Track */}
        <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3.5 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            <div className="px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)]">
              <ChemText text={chain.startCompound} />
            </div>
            {chain.steps.map((st, idx) => {
              const unlocked = idx < stepIdx || (idx === stepIdx && isStepDone);
              const isCurrent = idx === stepIdx;
              return (
                <div key={st.reagentPrompt} className="flex items-center gap-2">
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 ${
                      unlocked
                        ? 'text-[var(--ok-border)]'
                        : isCurrent
                        ? 'text-[var(--chem)]'
                        : 'text-[var(--muted)]/50'
                    }`}
                  />
                  <div
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                      unlocked
                        ? 'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]'
                        : isCurrent
                        ? 'border-[var(--chem)] bg-[var(--selected)] text-[var(--chem)]'
                        : 'border-dashed border-[var(--line)] text-[var(--muted)]'
                    }`}
                  >
                    {unlocked ? <ChemText text={st.productLabel} /> : `Step ${idx + 1}: ?`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Current Step Card */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-semibold text-[var(--ink)]">
              <ChemText text={step.reagentPrompt} />
            </div>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--chem)] hover:underline cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              {showHint ? 'Hide Hint' : 'Show Hint'}
            </button>
          </div>

          {showHint && (
            <div className="rounded-lg border border-[var(--chem)]/40 bg-[var(--selected)]/60 px-3.5 py-2 text-xs text-[var(--ink)]">
              <strong className="text-[var(--chem)]">Hint:</strong> <ChemText text={step.hint} />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {step.options.map((opt, idx) => {
              const isPicked = picked === idx;
              const isCorrect = idx === step.correctIdx;
              let cls =
                'border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]';
              if (isStepDone && isCorrect) {
                cls =
                  'border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)] font-semibold';
              } else if (isPicked && !isCorrect) {
                cls = 'border-[var(--err-border)] bg-[var(--err-bg)] text-[var(--err-text)]';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isStepDone}
                  onClick={() => handlePick(idx)}
                  className={`text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition cursor-pointer disabled:cursor-default ${cls}`}
                >
                  <span className="font-mono font-bold mr-2 opacity-70">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  <ChemText text={opt} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Explanation & Next Action */}
        {isStepDone && (
          <div className="rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)]/50 p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ok-text)]">
              <Sparkles className="w-3.5 h-3.5" />
              Unlocked: <ChemText text={step.productLabel} />
            </div>
            <p className="text-xs sm:text-sm text-[var(--ink)] leading-relaxed">
              <ChemText text={step.explanation} />
            </p>
            {isChainComplete && (
              <div className="mt-2 pt-2 border-t border-[var(--ok-border)]/40 flex items-start gap-2 text-xs text-[var(--ink)]">
                <AlertTriangle className="w-3.5 h-3.5 text-[var(--err-text)] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[var(--err-text)]">Red-Pen Trap:</strong>{' '}
                  <ChemText text={chain.trap} />
                </span>
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleNextStep}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                {isChainComplete ? 'Next Conversion Chain' : 'Continue to Next Step'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {picked !== null && !isStepDone && (
          <div className="rounded-lg border border-[var(--err-border)] bg-[var(--err-bg)]/60 px-3.5 py-2.5 text-xs text-[var(--err-text)]">
            Not that reagent — check selectivity/mechanism and try another option!
          </div>
        )}
      </div>
    </div>
  );
}
