import { useMemo, useState } from 'react';
import { Activity, RotateCcw } from 'lucide-react';
import { ChemText } from './ChemText';

export type SimMode = 'arrhenius' | 'firstOrder' | 'nernst' | 'pv' | 'titration' | 'phase';

interface ChemistryGraphSimProps {
  onPlayTick?: () => void;
  expanded?: boolean;
  defaultMode?: SimMode;
}

const ALL_MODES: Array<{ id: SimMode; label: string; short: string }> = [
  { id: 'arrhenius', label: 'Arrhenius', short: 'Arrhenius' },
  { id: 'firstOrder', label: '1st Order', short: '1st Order' },
  { id: 'nernst', label: 'Nernst', short: 'Nernst' },
  { id: 'pv', label: 'Ideal Gas PV', short: 'PV' },
  { id: 'titration', label: 'Titration', short: 'Titration' },
  { id: 'phase', label: 'Phase Diagram', short: 'Phase' },
];

export function ChemistryGraphSim({
  onPlayTick,
  expanded = false,
  defaultMode = 'arrhenius',
}: ChemistryGraphSimProps) {
  const [sim, setSim] = useState<SimMode>(defaultMode);

  // Arrhenius
  const [eaKj, setEaKj] = useState(52);
  const [tempK, setTempK] = useState(340);

  // 1st Order
  const [a0, setA0] = useState(1.0);
  const [kRate, setKRate] = useState(0.28);

  // Nernst
  const [e0Cell, setE0Cell] = useState(1.1);
  const [nElectrons, setNElectrons] = useState(2);
  const [logQ, setLogQ] = useState(-2);

  // Ideal Gas PV
  const [gasT, setGasT] = useState(300);
  const [gasV, setGasV] = useState(24.6);

  // Titration (Weak Acid vs Strong Base)
  const [pKa, setPKa] = useState(4.76);
  const [vBase, setVBase] = useState(25);

  // Phase Diagram (H2O / CO2 toggle)
  const [phaseSubstance, setPhaseSubstance] = useState<'H2O' | 'CO2'>('H2O');
  const [phaseT, setPhaseT] = useState(320);
  const [phaseP, setPhaseP] = useState(1.0);

  const visibleModes = expanded ? ALL_MODES : ALL_MODES.slice(0, 2);

  const W = 440;
  const H = 225;
  const PAD = { l: 48, r: 18, t: 18, b: 36 };
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;

  const mapX = (tNorm: number) => PAD.l + tNorm * plotW;
  const mapY = (yNorm: number) => PAD.t + (1 - yNorm) * plotH;

  const computed = useMemo(() => {
    const R = 8.314;

    if (sim === 'arrhenius') {
      const lnA = 24;
      const xMin = 1 / 600;
      const xMax = 1 / 250;
      const yMin = -24;
      const yMax = 24;
      const pts: string[] = [];
      for (let i = 0; i <= 40; i++) {
        const x = xMin + (i / 40) * (xMax - xMin);
        const y = lnA - ((eaKj * 1000) / R) * x;
        const clamped = Math.max(yMin, Math.min(yMax, y));
        pts.push(
          `${i === 0 ? 'M' : 'L'} ${mapX(i / 40).toFixed(1)} ${mapY((clamped - yMin) / (yMax - yMin)).toFixed(1)}`
        );
      }
      const xCur = 1 / tempK;
      const yCur = lnA - ((eaKj * 1000) / R) * xCur;
      const cx = mapX((xCur - xMin) / (xMax - xMin));
      const cy = mapY((Math.max(yMin, Math.min(yMax, yCur)) - yMin) / (yMax - yMin));
      const slope = -Math.round((eaKj * 1000) / R);
      return {
        path: pts.join(' '),
        refPath: '',
        dotX: cx,
        dotY: cy,
        xLabel: '1/T (×10⁻³ K⁻¹)',
        yLabel: 'ln k',
        xTicks: ['1.8', '2.5', '3.2', '3.9'],
        yTicks: ['20', '10', '0', '-10', '-20'],
        eqTex: `$\\text{slope} = -\\frac{E_a}{R} = ${slope.toLocaleString()}\\text{ K}$`,
        readouts: [
          { k: 'ln k at T', v: yCur.toFixed(2) },
          { k: '1 / T', v: `${(xCur * 1000).toFixed(2)} ×10⁻³ K⁻¹` },
        ],
      };
    }

    if (sim === 'firstOrder') {
      const tMax = 10;
      const yMax = 1.6;
      const pts: string[] = [];
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * tMax;
        const c = a0 * Math.exp(-kRate * t);
        pts.push(`${i === 0 ? 'M' : 'L'} ${mapX(i / 40).toFixed(1)} ${mapY(Math.min(1, c / yMax)).toFixed(1)}`);
      }
      const tHalf = Math.LN2 / kRate;
      const cx = mapX(Math.min(1, tHalf / tMax));
      const cy = mapY(Math.min(1, (a0 * 0.5) / yMax));
      return {
        path: pts.join(' '),
        refPath: '',
        dotX: cx,
        dotY: cy,
        xLabel: 'Time t (s)',
        yLabel: '[A] (mol/L)',
        xTicks: ['0', '3.3', '6.7', '10'],
        yTicks: ['1.6', '1.2', '0.8', '0.4', '0'],
        eqTex: `$t_{1/2} = \\frac{0.693}{k} = ${tHalf.toFixed(2)}\\text{ s}$`,
        readouts: [
          { k: '[A] at t½', v: `${(a0 * 0.5).toFixed(2)} M` },
          { k: 't₇₅% = 2·t½', v: `${(2 * tHalf).toFixed(2)} s` },
        ],
      };
    }

    if (sim === 'nernst') {
      const xMin = -4;
      const xMax = 4;
      const yMin = -0.5;
      const yMax = 2.0;
      const slope = -0.0591 / nElectrons;
      const pts: string[] = [];
      for (let i = 0; i <= 40; i++) {
        const lq = xMin + (i / 40) * (xMax - xMin);
        const e = e0Cell + slope * lq;
        const cl = Math.max(yMin, Math.min(yMax, e));
        pts.push(`${i === 0 ? 'M' : 'L'} ${mapX(i / 40).toFixed(1)} ${mapY((cl - yMin) / (yMax - yMin)).toFixed(1)}`);
      }
      const eCur = e0Cell + slope * logQ;
      const cx = mapX((logQ - xMin) / (xMax - xMin));
      const cy = mapY((Math.max(yMin, Math.min(yMax, eCur)) - yMin) / (yMax - yMin));
      const dg = -(nElectrons * 96.5 * eCur);
      return {
        path: pts.join(' '),
        refPath: '',
        dotX: cx,
        dotY: cy,
        xLabel: 'log₁₀ Q',
        yLabel: 'E_cell (V)',
        xTicks: ['-4', '-1.3', '1.3', '4'],
        yTicks: ['2.0', '1.4', '0.8', '0.1', '-0.5'],
        eqTex: `$E = E^\\circ - \\frac{0.0591}{${nElectrons}}\\log_{10} Q$`,
        readouts: [
          { k: 'E_cell', v: `${eCur.toFixed(3)} V` },
          { k: 'ΔG = −nFE', v: `${dg.toFixed(1)} kJ/mol` },
        ],
      };
    }

    if (sim === 'pv') {
      const vMin = 5;
      const vMax = 50;
      const pMax = 10;
      const Rl = 0.0821;
      const pts: string[] = [];
      const refPts: string[] = [];
      for (let i = 0; i <= 44; i++) {
        const v = vMin + (i / 44) * (vMax - vMin);
        const p = (Rl * gasT) / v;
        const pRef = (Rl * 300) / v;
        pts.push(`${i === 0 ? 'M' : 'L'} ${mapX(i / 44).toFixed(1)} ${mapY(Math.min(1, p / pMax)).toFixed(1)}`);
        refPts.push(`${i === 0 ? 'M' : 'L'} ${mapX(i / 44).toFixed(1)} ${mapY(Math.min(1, pRef / pMax)).toFixed(1)}`);
      }
      const pCur = (Rl * gasT) / gasV;
      const cx = mapX((gasV - vMin) / (vMax - vMin));
      const cy = mapY(Math.min(1, pCur / pMax));
      return {
        path: pts.join(' '),
        refPath: refPts.join(' '),
        dotX: cx,
        dotY: cy,
        xLabel: 'Volume V (L) · n = 1 mol',
        yLabel: 'Pressure P (atm)',
        xTicks: ['5', '20', '35', '50'],
        yTicks: ['10', '7.5', '5.0', '2.5', '0'],
        eqTex: `$PV = nRT = ${(Rl * gasT).toFixed(1)}\\text{ L}\\cdot\\text{atm}$`,
        readouts: [
          { k: 'P at V', v: `${pCur.toFixed(2)} atm` },
          { k: 'Ref isotherm', v: '300 K (dashed)' },
        ],
      };
    }

    if (sim === 'titration') {
      // Weak acid (50 mL, 0.1 M) vs Strong Base (0.1 M) -> Eq point at 50 mL, half-eq at 25 mL
      const vEq = 50;
      const vMax = 100;
      const calcPh = (vb: number) => {
        if (vb <= 0.1) return 0.5 * (pKa + 1); // approx weak acid initial pH
        if (vb < vEq - 0.5) {
          return pKa + Math.log10(vb / (vEq - vb));
        }
        if (Math.abs(vb - vEq) <= 0.5) {
          // salt hydrolysis at equivalence (C_salt = 0.05 M -> pOH = 0.5*(14-pKa - log 0.05))
          const pKw = 14;
          return 0.5 * (pKw + pKa + Math.log10(0.05));
        }
        const excessOH = (0.1 * (vb - vEq)) / (50 + vb);
        return Math.min(13.8, 14 + Math.log10(Math.max(1e-7, excessOH)));
      };
      const pts: string[] = [];
      for (let i = 0; i <= 60; i++) {
        const vb = (i / 60) * vMax;
        const ph = Math.max(0, Math.min(14, calcPh(vb)));
        pts.push(`${i === 0 ? 'M' : 'L'} ${mapX(i / 60).toFixed(1)} ${mapY(ph / 14).toFixed(1)}`);
      }
      const curPh = Math.max(0, Math.min(14, calcPh(vBase)));
      const cx = mapX(vBase / vMax);
      const cy = mapY(curPh / 14);
      const stage =
        Math.abs(vBase - 25) <= 2
          ? 'Half-Eq (pH = pKa)'
          : Math.abs(vBase - 50) <= 2
          ? 'Equivalence Pt'
          : vBase < 50
          ? 'Buffer Zone'
          : 'Excess OH⁻';
      return {
        path: pts.join(' '),
        refPath: '',
        dotX: cx,
        dotY: cy,
        xLabel: 'Volume of 0.1 M NaOH added (mL)',
        yLabel: 'pH',
        xTicks: ['0', '33', '67', '100'],
        yTicks: ['14', '10.5', '7', '3.5', '0'],
        eqTex: `$\\text{pH} = \\text{p}K_a + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}$`,
        readouts: [
          { k: 'pH at V', v: curPh.toFixed(2) },
          { k: 'Region', v: stage },
        ],
      };
    }

    // Phase Diagram (simplified illustrative curve for H2O vs CO2)
    const isH2O = phaseSubstance === 'H2O';
    const tMin = isH2O ? 200 : 180;
    const tMax = isH2O ? 700 : 340;
    const pMin = 0;
    const pMax = isH2O ? 2.5 : 80;
    const tTrip = isH2O ? 273.16 : 216.6;
    const pTrip = isH2O ? 0.006 : 5.1;
    const tCrit = isH2O ? 647 : 304;
    const pCrit = isH2O ? 2.1 : 73;

    // Liquid-gas curve from triple to critical
    const lgPts: string[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const t = tTrip + u * (tCrit - tTrip);
      const p = pTrip + Math.pow(u, 2.2) * (pCrit - pTrip);
      lgPts.push(`${i === 0 ? 'M' : 'L'} ${mapX((t - tMin) / (tMax - tMin)).toFixed(1)} ${mapY(Math.min(1, p / pMax)).toFixed(1)}`);
    }
    // Solid-liquid slope (H2O leans LEFT, CO2 leans RIGHT!)
    const slTopT = isH2O ? tTrip - 25 : tTrip + 22;
    const slPath = `M ${mapX((tTrip - tMin) / (tMax - tMin)).toFixed(1)} ${mapY(pTrip / pMax).toFixed(1)} L ${mapX((slTopT - tMin) / (tMax - tMin)).toFixed(1)} ${mapY(1).toFixed(1)}`;
    // Sublimation curve
    const subPath = `M ${mapX(0).toFixed(1)} ${mapY(0.01).toFixed(1)} L ${mapX((tTrip - tMin) / (tMax - tMin)).toFixed(1)} ${mapY(pTrip / pMax).toFixed(1)}`;

    const normT = Math.max(0, Math.min(1, (phaseT - tMin) / (tMax - tMin)));
    const normP = Math.max(0, Math.min(1, (phaseP - pMin) / (pMax - pMin)));
    const state =
      phaseT >= tCrit && phaseP >= pCrit
        ? 'Supercritical Fluid'
        : phaseP < pTrip + Math.pow(Math.max(0, (phaseT - tTrip) / (tCrit - tTrip)), 2.2) * (pCrit - pTrip)
        ? 'Gas / Vapor'
        : phaseT < (isH2O ? tTrip - (phaseP / pMax) * 25 : tTrip + (phaseP / pMax) * 22)
        ? 'Solid'
        : 'Liquid';

    return {
      path: `${subPath} ${lgPts.join(' ')}`,
      refPath: slPath,
      dotX: mapX(normT),
      dotY: mapY(normP),
      xLabel: 'Temperature T (K)',
      yLabel: isH2O ? 'Pressure (norm.)' : 'Pressure P (atm)',
      xTicks: isH2O ? ['200', '365', '535', '700'] : ['180', '233', '287', '340'],
      yTicks: isH2O ? ['2.5', '1.9', '1.2', '0.6', '0'] : ['80', '60', '40', '20', '0'],
      eqTex: isH2O
        ? '$\\ce{H2O}: \\frac{dP}{dT}_{\\text{fus}} < 0$'
        : '$\\ce{CO2}: \\frac{dP}{dT}_{\\text{fus}} > 0$',
      readouts: [
        { k: 'Phase', v: state },
        { k: 'Triple pt', v: `${tTrip.toFixed(0)} K` },
      ],
    };
  }, [sim, eaKj, tempK, a0, kRate, e0Cell, nElectrons, logQ, gasT, gasV, pKa, vBase, phaseSubstance, phaseT, phaseP]);

  const handleReset = () => {
    setEaKj(52);
    setTempK(340);
    setA0(1.0);
    setKRate(0.28);
    setE0Cell(1.1);
    setNElectrons(2);
    setLogQ(-2);
    setGasT(300);
    setGasV(24.6);
    setPKa(4.76);
    setVBase(25);
    setPhaseSubstance('H2O');
    setPhaseT(320);
    setPhaseP(1.0);
    onPlayTick?.();
  };

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
      <div className="px-4 sm:px-5 py-3 border-b border-[var(--line)] bg-[var(--sidebar)]/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-3.5 h-3.5 text-[var(--sigt)]" />
          <span className="text-xs font-semibold text-[var(--ink)]">
            Live Chemistry Curve Simulator
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex flex-wrap rounded-lg border border-[var(--line)] bg-[var(--paper)] p-0.5">
            {visibleModes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSim(m.id);
                  onPlayTick?.();
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                  sim === m.id
                    ? 'bg-[var(--sigt)] text-white'
                    : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                }`}
              >
                {expanded ? m.short : m.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleReset}
            title="Reset sliders"
            className="p-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-2 overflow-hidden">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-auto block"
            role="img"
            aria-label={`${sim} live chemistry curve plot`}
          >
            {/* Subtle scientific grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((g) => (
              <g key={g}>
                <line
                  x1={PAD.l}
                  x2={W - PAD.r}
                  y1={mapY(g)}
                  y2={mapY(g)}
                  stroke="var(--line)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                <text
                  x={PAD.l - 7}
                  y={mapY(g) + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="var(--muted)"
                  fontFamily="var(--font-mono)"
                >
                  {computed.yTicks[Math.round((1 - g) * 4)]}
                </text>
              </g>
            ))}
            {[0, 1 / 3, 2 / 3, 1].map((gx, i) => (
              <g key={gx}>
                <line
                  x1={mapX(gx)}
                  x2={mapX(gx)}
                  y1={PAD.t}
                  y2={H - PAD.b}
                  stroke="var(--line)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                <text
                  x={mapX(gx)}
                  y={H - PAD.b + 14}
                  textAnchor="middle"
                  fontSize="9"
                  fill="var(--muted)"
                  fontFamily="var(--font-mono)"
                >
                  {computed.xTicks[i]}
                </text>
              </g>
            ))}

            {/* Axes */}
            <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={H - PAD.b} stroke="var(--muted)" strokeWidth="1.2" />
            <line x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} stroke="var(--muted)" strokeWidth="1.2" />

            {/* Axis Titles */}
            <text
              x={PAD.l + plotW / 2}
              y={H - 6}
              textAnchor="middle"
              fontSize="10"
              fill="var(--ink-2)"
              fontFamily="var(--font-mono)"
            >
              {computed.xLabel}
            </text>
            <text
              x={13}
              y={PAD.t + plotH / 2}
              textAnchor="middle"
              fontSize="10"
              fill="var(--ink-2)"
              fontFamily="var(--font-mono)"
              transform={`rotate(-90 13 ${PAD.t + plotH / 2})`}
            >
              {computed.yLabel}
            </text>

            {/* Reference curve (isotherm or solid-liquid boundary) */}
            {computed.refPath && (
              <path
                d={computed.refPath}
                fill="none"
                stroke={sim === 'phase' ? 'var(--chem)' : 'var(--muted)'}
                strokeWidth={sim === 'phase' ? '2.4' : '1.4'}
                strokeDasharray={sim === 'phase' ? undefined : '5 4'}
                opacity={sim === 'phase' ? 0.9 : 0.65}
              />
            )}

            {/* Main live curve */}
            <path
              d={computed.path}
              fill="none"
              stroke="var(--sigt)"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Crosshair guides */}
            <line
              x1={computed.dotX}
              x2={computed.dotX}
              y1={computed.dotY}
              y2={H - PAD.b}
              stroke="var(--chem)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <line
              x1={PAD.l}
              x2={computed.dotX}
              y1={computed.dotY}
              y2={computed.dotY}
              stroke="var(--chem)"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <circle
              cx={computed.dotX}
              cy={computed.dotY}
              r="5.5"
              fill="var(--surface)"
              stroke="var(--chem)"
              strokeWidth="2.6"
            />
          </svg>
        </div>

        {/* Dynamic MathJax equation + readouts */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-[var(--ink)] font-medium">
            <ChemText text={computed.eqTex} />
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
            {computed.readouts.map((r) => (
              <span key={r.k} className="text-[var(--muted)]">
                {r.k}: <strong className="text-[var(--ink)]">{r.v}</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Sliders tailored to active simulator */}
        {sim === 'arrhenius' && (
          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <SliderField label="Activation Energy (Ea)" value={`${eaKj} kJ/mol`} min={20} max={90} step={2} num={eaKj} onChange={setEaKj} />
            <SliderField label="Temperature (T)" value={`${tempK} K`} min={260} max={580} step={5} num={tempK} onChange={setTempK} />
          </div>
        )}

        {sim === 'firstOrder' && (
          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <SliderField label="Initial Conc [A]₀" value={`${a0.toFixed(2)} M`} min={0.4} max={1.5} step={0.05} num={a0} onChange={setA0} />
            <SliderField label="Rate Constant (k)" value={`${kRate.toFixed(2)} s⁻¹`} min={0.1} max={0.8} step={0.02} num={kRate} onChange={setKRate} />
          </div>
        )}

        {sim === 'nernst' && (
          <div className="grid sm:grid-cols-3 gap-4 pt-1">
            <SliderField label="E°cell" value={`${e0Cell.toFixed(2)} V`} min={0.2} max={1.6} step={0.05} num={e0Cell} onChange={setE0Cell} />
            <SliderField label="Electrons (n)" value={`${nElectrons}`} min={1} max={6} step={1} num={nElectrons} onChange={setNElectrons} />
            <SliderField label="log₁₀ Q" value={`${logQ.toFixed(1)}`} min={-4} max={4} step={0.2} num={logQ} onChange={setLogQ} />
          </div>
        )}

        {sim === 'pv' && (
          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <SliderField label="Temperature (T)" value={`${gasT} K`} min={150} max={600} step={10} num={gasT} onChange={setGasT} />
            <SliderField label="Volume (V)" value={`${gasV.toFixed(1)} L`} min={6} max={48} step={0.5} num={gasV} onChange={setGasV} />
          </div>
        )}

        {sim === 'titration' && (
          <div className="grid sm:grid-cols-2 gap-4 pt-1">
            <SliderField label="Acid pKa" value={`${pKa.toFixed(2)}`} min={2.5} max={7.5} step={0.05} num={pKa} onChange={setPKa} />
            <SliderField label="NaOH Added (V)" value={`${vBase.toFixed(0)} mL`} min={0} max={100} step={1} num={vBase} onChange={setVBase} />
          </div>
        )}

        {sim === 'phase' && (
          <div className="space-y-3 pt-1">
            <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--paper)] p-0.5">
              {(['H2O', 'CO2'] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => {
                    setPhaseSubstance(sub);
                    setPhaseT(sub === 'H2O' ? 320 : 250);
                    setPhaseP(sub === 'H2O' ? 1.0 : 20);
                    onPlayTick?.();
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    phaseSubstance === sub ? 'bg-[var(--chem)] text-white' : 'text-[var(--ink-2)]'
                  }`}
                >
                  {sub === 'H2O' ? 'H₂O (anomalous)' : 'CO₂ (sublimes)'}
                </button>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <SliderField
                label="Temperature (T)"
                value={`${phaseT.toFixed(0)} K`}
                min={phaseSubstance === 'H2O' ? 200 : 180}
                max={phaseSubstance === 'H2O' ? 700 : 340}
                step={5}
                num={phaseT}
                onChange={setPhaseT}
              />
              <SliderField
                label="Pressure (P)"
                value={phaseSubstance === 'H2O' ? `${phaseP.toFixed(2)}` : `${phaseP.toFixed(0)} atm`}
                min={phaseSubstance === 'H2O' ? 0.05 : 1}
                max={phaseSubstance === 'H2O' ? 2.4 : 78}
                step={phaseSubstance === 'H2O' ? 0.05 : 1}
                num={phaseP}
                onChange={setPhaseP}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  num,
  onChange,
}: {
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  num: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="space-y-1.5 block">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-[var(--ink-2)]">{label}</span>
        <span className="font-mono text-[var(--sigt)] tabular-nums font-semibold">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={num}
        onChange={(e) => onChange(Number(e.target.value))}
        className="lab-slider w-full"
      />
    </label>
  );
}
