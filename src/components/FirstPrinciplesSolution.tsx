import { ExternalLink } from 'lucide-react';
import { CH_INVARIANTS, CH_MAP } from '../data/questionBank';
import type { Question } from '../types/grit';
import { getDisplayRedPen } from '../utils/gritLogic';
import { ChemText } from './ChemText';

interface FirstPrinciplesSolutionProps {
  question: Question;
  chosenIdx?: number;
  correct?: boolean;
  compact?: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function FirstPrinciplesSolution({
  question,
  chosenIdx,
  correct,
  compact = false,
}: FirstPrinciplesSolutionProps) {
  const ch = CH_MAP[question.ch];
  const answerLetter = OPTION_LETTERS[question.ans] ?? 'A';
  const answerText = question.opts[question.ans] ?? '';
  const invariant = CH_INVARIANTS[question.ch] ?? '';

  const isNumeric = question.qType === 'numeric';

  let adversarialNote = '';
  if (isNumeric) {
    adversarialNote = correct
      ? `Exact match — verify you can compute this numerically without a calculator in under 45 seconds.`
      : `For numerical drills, re-check unit conversions, n-factor/stoichiometry, sign conventions, and decimal rounding before locking in.`;
  } else if (chosenIdx !== undefined && chosenIdx !== question.ans) {
    const pickedLetter = OPTION_LETTERS[chosenIdx] ?? '?';
    const pickedText = question.opts[chosenIdx] ?? '';
    adversarialNote = `Option ${pickedLetter} ("${pickedText}") misses the core condition enforced above. Re-check signs, units, and variable dependencies before locking in.`;
  } else if (question.style === 'nta' && question.ntaType) {
    adversarialNote = `NTA Trap (${question.ntaType}): verify every clause independently — sign flips, intensive vs. extensive labels, and boundary cases (ln vs. 2.303·log₁₀) flip the verdict.`;
  } else if (question.svg) {
    adversarialNote = `Graph check: inspect axis labels, slope sign, and y-intercept directly from the diagram before matching algebraic expressions.`;
  } else {
    adversarialNote = correct
      ? `Clean solve — verify you can derive this without looking at the options in under 25 seconds.`
      : `Anchor the boundary condition first so distractor formulas with inverted ratios cannot pull you off track.`;
  }

  return (
    <div
      className={`rounded-xl border border-[var(--line)] bg-[var(--surface)] ${
        compact ? 'p-4 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--line)]">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide uppercase text-[var(--muted)]">
          <span>First-Principles Breakdown</span>
          {ch && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono normal-case text-[var(--ink-2)]">
                {ch.short} · {question.tsLabel}
              </span>
            </>
          )}
        </div>
        {ch && (
          <a
            href={`https://www.youtube.com/watch?v=${ch.videoId}&t=${question.ts}s`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--sigt)] hover:underline"
          >
            Watch at {question.tsLabel}
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
        <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            I. Governing Principle
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-2)]">
            <ChemText text={invariant} />
          </p>
        </div>

        <div className="rounded-lg border border-[var(--ok-border)]/40 bg-[var(--ok-tint)] p-3 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ok-text)]">
            {isNumeric ? 'II. Locked Answer · Numerical Value' : `II. Locked Answer · Option ${answerLetter}`}
          </div>
          <p className="text-xs font-semibold leading-relaxed text-[var(--ink)]">
            {isNumeric ? String(question.numericAns ?? answerText) : <ChemText text={answerText} />}
          </p>
          <p className="text-xs leading-relaxed text-[var(--ink-2)]">
            <ChemText text={question.exp} />
          </p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            III. Adversarial Check
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-2)]">
            <ChemText text={adversarialNote} />
          </p>
        </div>

        <div className="rounded-lg border border-[var(--sigt)]/30 bg-[var(--surface-2)] p-3 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--sigt)]">
            IV. Red-Pen Invariant
          </div>
          <p className="text-xs font-medium leading-relaxed text-[var(--ink)]">
            <ChemText text={getDisplayRedPen(question)} />
          </p>
        </div>
      </div>
    </div>
  );
}
