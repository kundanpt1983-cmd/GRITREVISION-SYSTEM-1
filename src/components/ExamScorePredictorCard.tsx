import { useState } from 'react';
import { Clock, ShieldAlert } from 'lucide-react';

const PALETTE_DEMO: Array<{ n: number; state: 'ans' | 'not' | 'rev' | 'un' }> = [
  { n: 1, state: 'ans' },
  { n: 2, state: 'ans' },
  { n: 3, state: 'rev' },
  { n: 4, state: 'ans' },
  { n: 5, state: 'not' },
  { n: 6, state: 'ans' },
  { n: 7, state: 'ans' },
  { n: 8, state: 'rev' },
  { n: 9, state: 'ans' },
  { n: 10, state: 'un' },
  { n: 11, state: 'un' },
  { n: 12, state: 'un' },
];

const PALETTE_STYLE = {
  ans: 'bg-[var(--ok-border)] text-white border-[var(--ok-border)]',
  not: 'bg-[var(--sigt)] text-white border-[var(--sigt)]',
  rev: 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]',
  un: 'bg-[var(--paper)] text-[var(--muted)] border-[var(--line)]',
};

export function ExamScorePredictorCard() {
  const [right, setRight] = useState(19);
  const [wrong, setWrong] = useState(3);

  const maxWrong = Math.max(0, 25 - right);
  const safeWrong = Math.min(wrong, maxWrong);
  const skipped = Math.max(0, 25 - right - safeWrong);
  const score = right * 4 - safeWrong;
  const pct = (score / 100) * 100;

  const estPercentile =
    pct >= 88
      ? '99.2+'
      : pct >= 76
      ? '97.0 – 99.1'
      : pct >= 64
      ? '93.5 – 96.9'
      : pct >= 50
      ? '86.0 – 93.4'
      : pct >= 36
      ? '74.0 – 85.9'
      : '< 74.0';

  const accuracy = right + safeWrong > 0 ? Math.round((right / (right + safeWrong)) * 100) : 0;

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-5 editorial-card h-full flex flex-col justify-between">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--sigt)]">
              Exam-Day NTA Preview
            </div>
            <h3 className="font-serif-editorial text-xl font-medium text-[var(--ink)] mt-0.5">
              25-Q Score &amp; Percentile Predictor
            </h3>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--line)] bg-[var(--paper)] font-mono text-[10px] font-semibold text-[var(--ink-2)] shrink-0">
            <Clock className="w-3 h-3 text-[var(--sigt)]" />
            45:00
          </span>
        </div>

        {/* Mini NTA Palette Preview */}
        <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[var(--muted)]">
            <span>LIVE CBT QUESTION PALETTE</span>
            <span className="inline-flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-xs bg-[var(--ok-border)]" />Ans</span>
              <span className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-xs bg-[var(--sigt)]" />Skip</span>
              <span className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-xs bg-[var(--ink)]" />Review</span>
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {PALETTE_DEMO.map((cell) => (
              <div
                key={cell.n}
                className={`h-7 rounded border font-mono text-[11px] font-semibold flex items-center justify-center ${PALETTE_STYLE[cell.state]}`}
              >
                {cell.n}
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Sliders */}
        <div className="space-y-3">
          <label className="block space-y-1">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--ink-2)]">Correct (+4 each)</span>
              <strong className="text-[var(--ok-text)] tabular-nums">{right}</strong>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              value={right}
              onChange={(e) => {
                const nextR = Number(e.target.value);
                setRight(nextR);
                if (nextR + wrong > 25) setWrong(25 - nextR);
              }}
              className="w-full accent-[var(--chem)] cursor-pointer"
            />
          </label>

          <label className="block space-y-1">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--ink-2)]">Wrong (−1 each)</span>
              <strong className="text-[var(--sigt)] tabular-nums">{safeWrong}</strong>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(0, 25 - right)}
              value={safeWrong}
              onChange={(e) => setWrong(Number(e.target.value))}
              className="w-full accent-[var(--sigt)] cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Live Output */}
      <div className="space-y-2.5 pt-3 border-t border-[var(--line)]">
        <div className="grid grid-cols-3 gap-2 text-center font-mono">
          <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] py-2.5">
            <div className="text-lg font-semibold text-[var(--ink)] tabular-nums">
              {score}/100
            </div>
            <div className="text-[10px] uppercase text-[var(--muted)]">Net Score</div>
          </div>
          <div className="rounded-lg border border-[var(--sigt)]/35 bg-[var(--rev-tint)]/70 py-2.5">
            <div className="text-base font-semibold text-[var(--sigt)] tabular-nums leading-7">
              {estPercentile}
            </div>
            <div className="text-[10px] uppercase text-[var(--muted)]">Est. %ile</div>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] py-2.5">
            <div className="text-lg font-semibold text-[var(--chem)] tabular-nums">
              {accuracy}%
            </div>
            <div className="text-[10px] uppercase text-[var(--muted)]">Accuracy</div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--muted)]">
          <span className="inline-flex items-center gap-1">
            <ShieldAlert className="w-3 h-3 text-[var(--sigt)]" />
            Negative loss: −{safeWrong} marks
          </span>
          <span>Skipped: {skipped}</span>
        </div>
      </div>
    </div>
  );
}
