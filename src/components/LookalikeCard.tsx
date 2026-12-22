import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { LookalikeQuestion } from '../services/aiCoach';
import { ChemText } from './ChemText';

interface LookalikeCardProps {
  data: LookalikeQuestion;
  onDismiss: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function LookalikeCard({ data, onDismiss }: LookalikeCardProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const isAnswered = picked !== null;
  const isCorrect = picked === data.ans;

  return (
    <div className="anim-view-enter rounded-xl border border-[var(--chem)]/45 bg-[var(--surface)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[var(--chem)] uppercase tracking-wide">
          <Sparkles className="w-3.5 h-3.5" />
          Lookalike Trap Practice
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-[11px] font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          Dismiss
        </button>
      </div>

      <div className="font-serif-editorial text-base leading-relaxed text-[var(--ink)]">
        <ChemText text={data.q} />
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {data.opts.map((opt, idx) => {
          let cls = 'gr-opt';
          if (isAnswered) {
            if (idx === data.ans) cls = 'gr-opt-correct';
            else if (idx === picked && !isCorrect) cls = 'gr-opt-wrong';
            else cls = 'gr-opt-muted';
          }
          return (
            <button
              key={idx}
              type="button"
              disabled={isAnswered}
              onClick={() => setPicked(idx)}
              className={`btn-tactile w-full text-left rounded-lg p-2.5 flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${cls}`}
            >
              <span className="gr-opt-badge font-mono text-[11px] mt-0.5">
                {OPTION_LETTERS[idx]}
              </span>
              <span className="text-xs leading-relaxed pt-0.5">
                <ChemText text={opt} />
              </span>
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="pt-2 border-t border-[var(--line)] space-y-1.5 text-xs leading-relaxed">
          <div className={isCorrect ? 'font-semibold text-[var(--ok-text)]' : 'font-semibold text-[var(--err-text)]'}>
            {isCorrect
              ? 'Nailed the lookalike!'
              : `Trap caught! Correct option is ${OPTION_LETTERS[data.ans]}.`}
          </div>
          {data.exp && (
            <p className="text-[var(--ink-2)]">
              <ChemText text={data.exp} />
            </p>
          )}
          {data.redPen && (
            <p className="font-medium text-[var(--chem)]">
              Red-Pen: <ChemText text={data.redPen} />
            </p>
          )}
        </div>
      )}
    </div>
  );
}
