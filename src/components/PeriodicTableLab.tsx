import { useMemo, useState } from 'react';
import { PERIODIC_ELEMENTS, type ElementCategory, type ElementData } from '../data/labsData';

type TrendKey = 'cat' | 'en' | 'ieKj' | 'radiusPm' | 'eaKj';

const TREND_OPTIONS: Array<{ id: TrendKey; label: string; unit: string; hint: string }> = [
  { id: 'cat', label: 'Family', unit: '', hint: 'Element block & chemical group' },
  { id: 'en', label: 'Electronegativity', unit: 'Pauling', hint: 'Increases left→right, decreases down group' },
  { id: 'ieKj', label: 'Ionization IE₁', unit: 'kJ/mol', hint: 'Peaks at half-filled (N, P) & full (Be, Mg, noble gases)' },
  { id: 'radiusPm', label: 'Atomic Radius', unit: 'pm', hint: 'Decreases left→right; note Ga < Al (d-contraction)' },
  { id: 'eaKj', label: 'Electron Gain', unit: 'kJ/mol', hint: 'Cl is more exothermic than F due to 2p crowding' },
];

const CAT_COLORS: Record<ElementCategory, string> = {
  alkali: '#ef4444',
  alkaline: '#f97316',
  transition: '#0284c7',
  'post-transition': '#6366f1',
  metalloid: '#0f766e',
  nonmetal: '#10b981',
  halogen: '#d97706',
  noble: '#8b5cf6',
};

function getTrendIntensity(el: ElementData, trend: TrendKey): number | null {
  if (trend === 'en') {
    if (el.en == null) return null;
    return (el.en - 0.8) / (4.0 - 0.8);
  }
  if (trend === 'ieKj') {
    return (el.ieKj - 400) / (2380 - 400);
  }
  if (trend === 'radiusPm') {
    if (el.radiusPm == null) return null;
    return (el.radiusPm - 30) / (270 - 30);
  }
  if (trend === 'eaKj') {
    if (el.eaKj == null || el.eaKj === 0) return 0;
    return Math.min(1, Math.abs(el.eaKj) / 350);
  }
  return null;
}

interface PeriodicTableLabProps {
  onPlayTick?: () => void;
}

export function PeriodicTableLab({ onPlayTick }: PeriodicTableLabProps) {
  const [trend, setTrend] = useState<TrendKey>('en');
  const [selected, setSelected] = useState<ElementData>(
    () => PERIODIC_ELEMENTS.find((e) => e.sym === 'Cl') ?? PERIODIC_ELEMENTS[0]
  );

  const byPos = useMemo(() => {
    const m = new Map<string, ElementData>();
    PERIODIC_ELEMENTS.forEach((el) => m.set(`${el.row}-${el.col}`, el));
    return m;
  }, []);

  const trendMeta = TREND_OPTIONS.find((t) => t.id === trend) ?? TREND_OPTIONS[0];

  const getCellStyle = (el: ElementData): React.CSSProperties => {
    if (trend === 'cat') {
      const hex = CAT_COLORS[el.cat];
      return {
        borderColor: `${hex}55`,
        backgroundColor: `${hex}1a`,
      };
    }
    const norm = getTrendIntensity(el, trend);
    if (norm === null) return {};
    const clamped = Math.max(0.05, Math.min(1, norm));
    const hue = trend === 'radiusPm' ? 172 : trend === 'ieKj' ? 205 : trend === 'eaKj' ? 32 : 215;
    return {
      backgroundColor: `hsla(${hue}, 82%, 52%, ${(0.08 + clamped * 0.42).toFixed(2)})`,
      borderColor: `hsla(${hue}, 78%, 46%, ${(0.25 + clamped * 0.55).toFixed(2)})`,
    };
  };

  return (
    <div className="space-y-5">
      {/* Trend selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl border border-[var(--line)] bg-[var(--surface)]">
          {TREND_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTrend(t.id);
                onPlayTick?.();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                trend === t.id
                  ? 'bg-[var(--sigt)] text-white'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-[var(--muted)]">{trendMeta.hint}</span>
      </div>

      {/* Scrollable 18-column grid (Periods 1..5 Physical Chem essentials) */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 sm:p-4 overflow-x-auto">
        <div
          className="grid gap-1 min-w-[740px]"
          style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
        >
          {[1, 2, 3, 4, 5].flatMap((row) =>
            Array.from({ length: 18 }, (_, i) => i + 1).map((col) => {
              const el = byPos.get(`${row}-${col}`);
              if (!el) {
                return <div key={`${row}-${col}`} className="h-12" />;
              }
              const active = selected.z === el.z;
              const valLabel =
                trend === 'en'
                  ? el.en ?? '—'
                  : trend === 'ieKj'
                  ? el.ieKj
                  : trend === 'radiusPm'
                  ? el.radiusPm ?? '—'
                  : trend === 'eaKj'
                  ? el.eaKj ?? '—'
                  : '';
              return (
                <button
                  key={el.sym}
                  type="button"
                  onClick={() => {
                    setSelected(el);
                    onPlayTick?.();
                  }}
                  style={getCellStyle(el)}
                  className={`h-12 rounded-md border flex flex-col items-center justify-center leading-none transition cursor-pointer ${
                    active
                      ? 'ring-2 ring-[var(--ink)] scale-[1.06] z-10'
                      : 'hover:border-[var(--ink)]'
                  }`}
                >
                  <span className="text-[8px] font-mono text-[var(--muted)]">{el.z}</span>
                  <span className="text-xs font-bold text-[var(--ink)] mt-0.5">{el.sym}</span>
                  {valLabel !== '' && (
                    <span className="text-[8px] font-mono text-[var(--ink-2)] mt-0.5 tabular-nums">
                      {valLabel}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Selected Element Inspector */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 grid gap-5 sm:grid-cols-12 items-center">
        <div className="sm:col-span-3 flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-xl border-2 flex flex-col items-center justify-center shrink-0"
            style={{
              borderColor: CAT_COLORS[selected.cat],
              backgroundColor: `${CAT_COLORS[selected.cat]}18`,
            }}
          >
            <span className="text-[10px] font-mono text-[var(--muted)]">{selected.z}</span>
            <span className="font-serif-editorial text-2xl font-bold text-[var(--ink)] leading-none">
              {selected.sym}
            </span>
          </div>
          <div>
            <h3 className="font-serif-editorial text-xl font-semibold text-[var(--ink)]">
              {selected.name}
            </h3>
            <p className="text-xs font-mono text-[var(--muted)]">
              {selected.mass} u · {selected.cat}
            </p>
          </div>
        </div>

        <div className="sm:col-span-9 space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <Metric label="Config" val={selected.config} />
            <Metric label="IE₁" val={`${selected.ieKj} kJ/mol`} />
            <Metric label="EN / Radius" val={`${selected.en ?? '—'} · ${selected.radiusPm ?? '—'} pm`} />
            <Metric label="Electron Gain" val={`${selected.eaKj ?? '—'} kJ/mol`} />
          </div>
          <p className="text-sm text-[var(--ink-2)] leading-relaxed">
            <strong className="text-[var(--ink)]">Physical Chem link:</strong> {selected.chemNote}
          </p>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, val }: { label: string; val: string }) {
  return (
    <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2">
      <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">{label}</div>
      <div className="font-mono text-xs font-semibold text-[var(--ink)] mt-0.5 tabular-nums">{val}</div>
    </div>
  );
}
