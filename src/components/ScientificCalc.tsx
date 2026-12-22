import { useState } from 'react';
import { Delete } from 'lucide-react';
import {
  convertUnit,
  evaluateSciExpression,
  formatCalcResult,
  UNIT_CATEGORIES,
  type UnitCategory,
} from '../utils/labLogic';

const CHEM_CONSTANTS = [
  { label: 'R (J)', val: '8.314', hint: 'J/(mol·K)' },
  { label: 'R (L·atm)', val: '0.0821', hint: 'L·atm/(mol·K)' },
  { label: 'F', val: '96500', hint: 'C/mol e⁻' },
  { label: 'ln(10)', val: '2.303', hint: 'ln ↔ log' },
  { label: 'ln(2)', val: '0.693', hint: 't₁/₂ factor' },
  { label: '0.0591', val: '0.0591', hint: '2.303RT/F @298K' },
];

const PAD_KEYS = [
  'sin(', 'cos(', 'log(', 'ln(', '(',
  'sqrt(', 'exp(', '^', 'π', ')',
  '7', '8', '9', '/', 'Ans',
  '4', '5', '6', '*', 'C',
  '1', '2', '3', '-', '=',
  '0', '.', 'e', '+', 'DEL',
];

export function ScientificCalc() {
  const [mode, setMode] = useState<'calc' | 'units'>('calc');
  const [expr, setExpr] = useState('');
  const [ans, setAns] = useState(0);
  const [result, setResult] = useState('0');
  const [error, setError] = useState('');

  // Unit converter state
  const [cat, setCat] = useState<UnitCategory>('temp');
  const [fromUnit, setFromUnit] = useState('C');
  const [toUnit, setToUnit] = useState('K');
  const [uInput, setUInput] = useState('25');

  const handleCatChange = (next: UnitCategory) => {
    setCat(next);
    const units = UNIT_CATEGORIES[next].units;
    setFromUnit(units[0].id);
    setToUnit(units[1]?.id ?? units[0].id);
  };

  const evaluate = () => {
    if (!expr.trim()) return;
    try {
      const val = evaluateSciExpression(expr, ans, true);
      setAns(val);
      setResult(formatCalcResult(val));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Syntax error');
    }
  };

  const press = (k: string) => {
    setError('');
    if (k === 'C') {
      setExpr('');
      setResult('0');
    } else if (k === 'DEL') {
      setExpr((prev) => prev.slice(0, -1));
    } else if (k === '=') {
      evaluate();
    } else {
      setExpr((prev) => prev + k);
    }
  };

  const numIn = Number(uInput);
  const convOut = Number.isFinite(numIn)
    ? formatCalcResult(convertUnit(numIn, cat, fromUnit, toUnit))
    : '—';

  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--paper)] p-0.5">
        <button
          type="button"
          onClick={() => setMode('calc')}
          className={`px-3 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
            mode === 'calc' ? 'bg-[var(--sigt)] text-white' : 'text-[var(--ink-2)]'
          }`}
        >
          Scientific Calc
        </button>
        <button
          type="button"
          onClick={() => setMode('units')}
          className={`px-3 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
            mode === 'units' ? 'bg-[var(--sigt)] text-white' : 'text-[var(--ink-2)]'
          }`}
        >
          Unit Converter
        </button>
      </div>

      {mode === 'calc' ? (
        <div className="space-y-2.5">
          {/* Display */}
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5 space-y-1">
            <input
              type="text"
              value={expr}
              onChange={(e) => {
                setExpr(e.target.value);
                setError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') evaluate();
              }}
              placeholder="e.g. 0.0591/2 * log(100)"
              className="w-full bg-transparent font-mono text-xs text-[var(--ink)] focus:outline-none"
            />
            <div className="text-right font-mono text-lg font-bold tabular-nums text-[var(--sigt)]">
              {error ? <span className="text-xs text-[var(--err-text)]">{error}</span> : result}
            </div>
          </div>

          {/* Chemistry Constants strip */}
          <div className="flex flex-wrap gap-1">
            {CHEM_CONSTANTS.map((c) => (
              <button
                key={c.label}
                type="button"
                title={c.hint}
                onClick={() => press(c.val)}
                className="px-2 py-1 rounded-md border border-[var(--line)] bg-[var(--surface-2)] text-[10px] font-mono font-semibold text-[var(--ink-2)] hover:border-[var(--sigt)] cursor-pointer"
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-5 gap-1">
            {PAD_KEYS.map((k) => {
              const isEq = k === '=';
              const isClear = k === 'C';
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => press(k)}
                  className={`h-8 rounded-lg font-mono text-[11px] font-semibold border transition cursor-pointer flex items-center justify-center ${
                    isEq
                      ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                      : isClear
                      ? 'bg-[var(--err-tint)] text-[var(--err-text)] border-[var(--err-border)]/40'
                      : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--sigt)]'
                  }`}
                >
                  {k === 'DEL' ? <Delete className="w-3.5 h-3.5" /> : k}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1">
            {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleCatChange(c)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                  cat === c
                    ? 'border-[var(--chem)] bg-[var(--selected)] text-[var(--chem)]'
                    : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)]'
                }`}
              >
                {UNIT_CATEGORIES[c].label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[10px] font-mono text-[var(--muted)]">From</span>
              <select
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
              >
                {UNIT_CATEGORIES[cat].units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                inputMode="decimal"
                value={uInput}
                onChange={(e) => setUInput(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] font-mono text-sm text-[var(--ink)]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-mono text-[var(--muted)]">To</span>
              <select
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)]"
              >
                {UNIT_CATEGORIES[cat].units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.label}
                  </option>
                ))}
              </select>
              <div className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--chem)]/40 bg-[var(--paper)] font-mono text-sm font-bold text-[var(--chem)] tabular-nums">
                {convOut}
              </div>
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
