import { useState } from 'react';

type CurveId = 'kinetics' | 'maxwell';

const CURVES: Record<
  CurveId,
  {
    label: string;
    title: string;
    equation: string;
    note: string;
    xLabel: string;
    yLabel: string;
    primaryPath: string;
    secondaryPath: string;
    areaPath: string;
    primaryLegend: string;
    secondaryLegend: string;
    peak: { cx: number; cy: number; label: string; lx: number; ly: number };
    dashLen: number;
  }
> = {
  kinetics: {
    label: 'First-Order Decay',
    title: 'Concentration vs Time',
    equation: 'ln[A]₀/[A] = k · t   |   t₁/₂ = 0.693 / k',
    note: 'Independent of initial concentration — a constant half-life rhythm every exam tests.',
    xLabel: 'Time (t)',
    yLabel: '[A]',
    // Exact exponential decay: y(t) = 196 - 152 * exp(-k * t) for x in [48..366]
    // k1 = 1.6 (slow decay, stays strictly above)
    primaryPath:
      'M 48 44 L 80 73 L 112 97 L 144 116 L 176 132 L 208 145 L 240 155 L 272 164 L 304 170 L 336 176 L 366 180',
    // k2 = 3.2 (2x faster decay, strictly below at every t > 0)
    secondaryPath:
      'M 48 44 L 80 97 L 112 132 L 144 155 L 176 170 L 208 180 L 240 186 L 272 190 L 304 192 L 336 194 L 366 195',
    areaPath:
      'M 48 44 L 80 73 L 112 97 L 144 116 L 176 132 L 208 145 L 240 155 L 272 164 L 304 170 L 336 176 L 366 180 L 366 196 L 48 196 Z',
    primaryLegend: 'Low k (slow decay)',
    secondaryLegend: 'High k (faster)',
    // Half-life marker for k1 curve where [A] = 0.5 * [A]0 -> y = 120
    peak: { cx: 152, cy: 120, label: 't₁/₂ = const', lx: 164, ly: 112 },
    dashLen: 460,
  },
  maxwell: {
    label: 'Maxwell-Boltzmann',
    title: 'Fraction of Molecules vs Speed',
    equation: 'v_mp < v_avg < v_rms   |   Ea threshold shifts right',
    note: 'Raising temperature flattens the peak and multiplies molecules crossing activation energy.',
    xLabel: 'Molecular Speed (u)',
    yLabel: 'ΔN / N',
    primaryPath: 'M 48 194 C 86 192, 108 42, 148 48 C 194 56, 232 162, 366 192',
    secondaryPath: 'M 48 194 C 98 190, 146 96, 206 102 C 254 108, 294 166, 366 184',
    areaPath: 'M 48 194 C 86 192, 108 42, 148 48 C 194 56, 232 162, 366 192 L 366 196 L 48 196 Z',
    primaryLegend: 'T₁ (cooler peak)',
    secondaryLegend: 'T₂ > T₁ (flatter)',
    peak: { cx: 146, cy: 48, label: 'v_mp', lx: 156, ly: 42 },
    dashLen: 520,
  },
};

export function LandingChemistryHero({ parallaxY = 0 }: { parallaxY?: number }) {
  const [curveId, setCurveId] = useState<CurveId>('maxwell');
  const curve = CURVES[curveId];

  return (
    <div
      className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden shadow-[0_12px_40px_-24px_rgba(23,23,27,0.22)] transition-transform duration-150 will-change-transform"
      style={{ transform: `translate3d(0, ${parallaxY.toFixed(1)}px, 0)` }}
    >
      <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between gap-2 bg-[var(--sidebar)]/60">
        <div className="min-w-0">
          <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--sigt)] font-semibold">
            Live Diagram · Self-Drawing
          </div>
          <div className="text-xs font-semibold text-[var(--ink)] truncate">
            {curve.title}
          </div>
        </div>
        <div
          className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5 shrink-0"
          role="tablist"
          aria-label="Choose chemistry curve"
        >
          {(
            [
              ['maxwell', 'Boltzmann'],
              ['kinetics', 'Kinetics'],
            ] as const
          ).map(([id, text]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={curveId === id}
              onClick={() => setCurveId(id)}
              className={`btn-tactile px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                curveId === id
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-3">
        <svg
          key={curveId}
          viewBox="0 0 400 226"
          className="w-full h-auto block"
          role="img"
          aria-label={`${curve.title} animated graph`}
        >
          <defs>
            <linearGradient id={`gritCurveFill-${curveId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--sigt)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--sigt)" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Subtle horizontal guide lines */}
          {[74, 114, 154].map((y) => (
            <line
              key={y}
              x1="48"
              y1={y}
              x2="372"
              y2={y}
              stroke="var(--line)"
              strokeDasharray="3 4"
              strokeWidth="1"
            />
          ))}

          {/* Shaded area under curve */}
          <path
            d={curve.areaPath}
            fill={`url(#gritCurveFill-${curveId})`}
            className="anim-fade-up"
            style={{ animationDelay: '0.45s', animationDuration: '0.9s' }}
          />

          {/* Axes */}
          <line x1="48" y1="24" x2="48" y2="196" stroke="var(--ink-2)" strokeWidth="1.4" />
          <line x1="48" y1="196" x2="374" y2="196" stroke="var(--ink-2)" strokeWidth="1.4" />

          {/* Secondary dashed comparison curve */}
          <path
            d={curve.secondaryPath}
            fill="none"
            stroke="var(--chem)"
            strokeWidth="2"
            strokeLinecap="round"
            className="anim-draw-curve"
            style={{
              ['--dash-len' as string]: curve.dashLen,
              animationDelay: '0.42s',
              opacity: 0.85,
            }}
          />

          {/* Primary curve */}
          <path
            d={curve.primaryPath}
            fill="none"
            stroke="var(--sigt)"
            strokeWidth="2.8"
            strokeLinecap="round"
            className="anim-draw-curve"
            style={{ ['--dash-len' as string]: curve.dashLen }}
          />

          {/* Peak / Half-life marker */}
          <g
            className="anim-fade-up"
            style={{ animationDelay: '0.95s', animationDuration: '0.5s' }}
          >
            <line
              x1={curve.peak.cx}
              y1={curve.peak.cy}
              x2={curve.peak.cx}
              y2="196"
              stroke="var(--muted)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle cx={curve.peak.cx} cy={curve.peak.cy} r="7" fill="var(--sigt)" opacity="0.2">
              <animate
                attributeName="r"
                values="5;10;5"
                dur="2.4s"
                repeatCount="indefinite"
              />
              <animate
                attributeName="opacity"
                values="0.32;0.05;0.32"
                dur="2.4s"
                repeatCount="indefinite"
              />
            </circle>
            <circle cx={curve.peak.cx} cy={curve.peak.cy} r="4" fill="var(--sigt)" />
            <text
              x={curve.peak.lx}
              y={curve.peak.ly}
              fill="var(--ink)"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
            >
              {curve.peak.label}
            </text>
          </g>

          {/* Axis labels */}
          <text
            x="212"
            y="216"
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="10.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            {curve.xLabel}
          </text>
          <text
            x="16"
            y="112"
            textAnchor="middle"
            transform="rotate(-90 16 112)"
            fill="var(--muted)"
            fontSize="10.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            {curve.yLabel}
          </text>
        </svg>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
          <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 rounded bg-[var(--sigt)] inline-block" />
              {curve.primaryLegend}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 rounded bg-[var(--chem)] inline-block" />
              {curve.secondaryLegend}
            </span>
          </div>
          <span className="text-[11px] font-mono text-[var(--ink-2)] font-medium">
            {curve.equation}
          </span>
        </div>

        <p className="text-xs leading-relaxed text-[var(--muted)]">{curve.note}</p>
      </div>
    </div>
  );
}
