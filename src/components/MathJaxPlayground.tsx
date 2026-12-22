import { useState } from 'react';
import { Check, Copy, Sparkles } from 'lucide-react';
import { ChemText } from './ChemText';

interface MathJaxPlaygroundProps {
  onPlayTick?: () => void;
}

const PRESETS: Array<{ label: string; expr: string; note: string }> = [
  {
    label: 'Arrhenius',
    expr: '$$k = A\\,e^{-E_a / RT} \\implies \\ln\\frac{k_2}{k_1} = \\frac{E_a}{R}\\left(\\frac{1}{T_1} - \\frac{1}{T_2}\\right)$$',
    note: 'Slope of ln k vs 1/T equals −Ea/R.',
  },
  {
    label: 'Nernst',
    expr: '$$E_{\\text{cell}} = E^\\circ_{\\text{cell}} - \\frac{0.0591}{n}\\log_{10} Q$$',
    note: 'At 298 K; at equilibrium E_cell = 0 and Q = K.',
  },
  {
    label: 'Haber Reaction',
    expr: '\\ce{N2(g) + 3H2(g) <=>[\\text{Fe, 700 K}] 2NH3(g)} $\\quad \\Delta H < 0$',
    note: 'Use \\ce{...} for instant chemistry equations & arrows.',
  },
  {
    label: 'Gibbs Free Energy',
    expr: '$$\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ = -RT\\ln K_{\\text{eq}}$$',
    note: 'Spontaneous when ΔG < 0 at constant T and P.',
  },
  {
    label: 'Henderson Buffer',
    expr: '$$\\text{pH} = \\text{p}K_a + \\log_{10}\\frac{[\\ce{A-}]}{[\\ce{HA}]}$$',
    note: 'Maximum buffer capacity occurs when pH = pKa.',
  },
];

export function MathJaxPlayground({ onPlayTick }: MathJaxPlaygroundProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [expr, setExpr] = useState(PRESETS[0].expr);
  const [note, setNote] = useState(PRESETS[0].note);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(expr);
      setCopied(true);
      onPlayTick?.();
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures in restricted sandboxes
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3 border-b border-[var(--line)] bg-[var(--sidebar)]/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[var(--chem)]" />
          <span className="text-xs font-semibold text-[var(--ink)]">
            Live MathJax &amp; mhchem Lab
          </span>
        </div>
        <span className="text-[11px] font-mono text-[var(--muted)]">
          Offline SVG Engine
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Preset segmented buttons */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Equation presets">
          {PRESETS.map((p, idx) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setActiveIdx(idx);
                setExpr(p.expr);
                setNote(p.note);
                onPlayTick?.();
              }}
              className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap ${
                activeIdx === idx
                  ? 'border-[var(--sigt)] bg-[var(--selected)] text-[var(--sigt)]'
                  : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)] hover:border-[var(--ink)]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Rendered MathJax preview stage */}
        <div className="min-h-[96px] rounded-xl border border-[var(--line)] bg-[var(--paper)] px-4 py-5 flex items-center justify-center overflow-x-auto">
          {expr.trim() ? (
            <ChemText text={expr} as="div" className="text-sm sm:text-base text-[var(--ink)]" />
          ) : (
            <span className="text-xs text-[var(--muted)]">
              Type any LaTeX ($...$, $$...$$) or \ce&#123;...&#125; reaction below.
            </span>
          )}
        </div>

        {/* Editable TeX source input */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="mjx-playground-input"
              className="text-[11px] font-semibold text-[var(--muted)]"
            >
              Edit LaTeX / mhchem source
            </label>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sigt)] hover:underline cursor-pointer"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Copy TeX'}
            </button>
          </div>
          <textarea
            id="mjx-playground-input"
            rows={2}
            value={expr}
            onChange={(e) => {
              setActiveIdx(-1);
              setExpr(e.target.value);
              setNote('Custom expression rendered locally via MathJax 3 SVG.');
            }}
            spellCheck={false}
            className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] font-mono text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--sigt)]"
          />
          <p className="text-[11px] text-[var(--muted)]">{note}</p>
        </div>
      </div>
    </div>
  );
}
