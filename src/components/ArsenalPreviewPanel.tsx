import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, RotateCcw, Search, X } from 'lucide-react';
import { INORGANIC_SWITCHBOARD } from '../data/inorganicSwitchboard';
import { PHYSICAL_SWITCHBOARD } from '../data/physicalSwitchboard';
import { REAGENT_SWITCHBOARD } from '../data/reagentSwitchboard';
import {
  checkOrderingMini,
  ORDERING_MINI_INITIAL,
} from '../utils/landingPosterLogic';
import { ChemText } from './ChemText';

type ArsenalTab = 'switchboards' | 'ordering' | 'last48';

interface ArsenalPreviewPanelProps {
  onStartLocal: () => void;
}

export function ArsenalPreviewPanel({ onStartLocal }: ArsenalPreviewPanelProps) {
  const [tab, setTab] = useState<ArsenalTab>('switchboards');
  const [sbQuery, setSbQuery] = useState('');
  const [orderIds, setOrderIds] = useState<string[]>(() =>
    ORDERING_MINI_INITIAL.map((i) => i.id)
  );
  const [checkedOrder, setCheckedOrder] = useState(false);

  const combinedRows = useMemo(() => {
    const org = REAGENT_SWITCHBOARD.map((r) => ({
      id: `org-${r.id}`,
      branch: 'Organic',
      title: r.formula,
      summary: r.name,
      trap: r.trap,
    }));
    const inorg = INORGANIC_SWITCHBOARD.map((r) => ({
      id: `inorg-${r.id}`,
      branch: 'Inorganic',
      title: r.title,
      summary: r.order,
      trap: r.trap,
    }));
    const phy = PHYSICAL_SWITCHBOARD.map((r) => ({
      id: `phy-${r.id}`,
      branch: 'Physical',
      title: r.title,
      summary: r.equation,
      trap: r.trap,
    }));
    return [...phy.slice(0, 2), ...inorg.slice(0, 2), ...org.slice(0, 2), ...phy.slice(2), ...inorg.slice(2), ...org.slice(2)];
  }, []);

  const visibleSbRows = useMemo(() => {
    const q = sbQuery.trim().toLowerCase();
    const list = !q
      ? combinedRows
      : combinedRows.filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.summary.toLowerCase().includes(q) ||
            r.trap.toLowerCase().includes(q) ||
            r.branch.toLowerCase().includes(q)
        );
    return list.slice(0, 5);
  }, [combinedRows, sbQuery]);

  const itemById = useMemo(
    () => new Map(ORDERING_MINI_INITIAL.map((i) => [i.id, i])),
    []
  );

  const orderResult = checkOrderingMini(orderIds);

  const shiftOrder = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= orderIds.length) return;
    setCheckedOrder(false);
    setOrderIds((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  return (
    <div className="border border-[var(--line)] bg-[var(--surface)]">
      {/* Hairline Tab Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 sm:px-6 py-3 bg-[var(--surface-2)]/60">
        <div role="tablist" aria-label="Revision tools preview" className="flex flex-wrap items-center gap-5">
          {(
            [
              {
                id: 'switchboards',
                label: `Switchboards (${PHYSICAL_SWITCHBOARD.length + INORGANIC_SWITCHBOARD.length + REAGENT_SWITCHBOARD.length})`,
              },
              { id: 'ordering', label: 'Ordering Lab' },
              { id: 'last48', label: 'Last-48-Hr Bundle' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`py-1.5 text-xs sm:text-[13px] font-semibold border-b-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'border-[var(--sigt)] text-[var(--ink)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onStartLocal}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sigt)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Open full tool</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Tab Content */}
      <div className="p-5 sm:p-6">
        {tab === 'switchboards' && (
          <div className="space-y-4 anim-view-enter">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[var(--ink-2)]">
                Instant lookup across {PHYSICAL_SWITCHBOARD.length} Physical equations,{' '}
                {INORGANIC_SWITCHBOARD.length} Inorganic exceptions, and{' '}
                {REAGENT_SWITCHBOARD.length} Organic reagents.
              </p>
              <label className="relative flex items-center shrink-0">
                <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={sbQuery}
                  onChange={(e) => setSbQuery(e.target.value)}
                  placeholder="Search reagent or trap…"
                  className="h-9 w-full sm:w-56 pl-8 pr-3 border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--sigt)]"
                />
              </label>
            </div>

            <div className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
              {visibleSbRows.map((row) => (
                <div
                  key={row.id}
                  className="py-3 grid md:grid-cols-12 gap-2 md:gap-4 items-baseline text-xs sm:text-[13px]"
                >
                  <div className="md:col-span-3 font-mono text-[11px] text-[var(--sigt)] font-medium">
                    {row.branch}
                    <div className="font-sans text-[13px] font-semibold text-[var(--ink)] mt-0.5">
                      <ChemText text={row.title} />
                    </div>
                  </div>
                  <div className="md:col-span-4 text-[var(--ink-2)] leading-relaxed">
                    <ChemText text={row.summary} />
                  </div>
                  <div className="md:col-span-5 text-[var(--muted)] leading-relaxed">
                    <strong className="text-[var(--ink)] font-medium">Trap: </strong>
                    <ChemText text={row.trap} />
                  </div>
                </div>
              ))}
              {visibleSbRows.length === 0 && (
                <div className="py-6 text-center text-xs text-[var(--muted)]">
                  No switchboard entries match &ldquo;{sbQuery}&rdquo;.
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'ordering' && (
          <div className="space-y-5 anim-view-enter">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="space-y-1">
                <div className="font-mono text-xs text-[var(--sigt)] font-medium">
                  Playable Mini-Drill · Periodic Properties
                </div>
                <p className="text-sm sm:text-base font-medium text-[var(--ink)]">
                  Arrange in strictly increasing first ionization energy (IE₁):
                </p>
              </div>
              <span className="font-mono text-xs text-[var(--muted)]">
                Lowest → Highest
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {orderIds.map((id, idx) => {
                const item = itemById.get(id);
                if (!item) return null;
                const matched = orderResult.matches[idx];
                const stateCls = checkedOrder
                  ? matched
                    ? 'border-[var(--ok-border)] bg-[var(--ok-tint)]'
                    : 'border-[var(--err-border)] bg-[var(--err-tint)]'
                  : 'border-[var(--line)] bg-[var(--paper)]';
                return (
                  <div
                    key={id}
                    className={`border p-4 flex flex-col justify-between gap-3 transition ${stateCls}`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-[var(--muted)] tabular-nums">
                      <span>0{idx + 1}</span>
                      <span>{item.hint}</span>
                    </div>
                    <div className="font-display-swiss text-3xl font-bold text-[var(--ink)] text-center">
                      {item.symbol}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => shiftOrder(idx, -1)}
                        aria-label={`Move ${item.symbol} left`}
                        className="p-1.5 text-[var(--ink-2)] hover:text-[var(--sigt)] disabled:opacity-25 transition cursor-pointer disabled:cursor-default"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderIds.length - 1}
                        onClick={() => shiftOrder(idx, 1)}
                        aria-label={`Move ${item.symbol} right`}
                        className="p-1.5 text-[var(--ink-2)] hover:text-[var(--sigt)] disabled:opacity-25 transition cursor-pointer disabled:cursor-default"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCheckedOrder(true)}
                  className="px-4 py-2 bg-[var(--sigt)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                >
                  Check Sequence
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOrderIds(ORDERING_MINI_INITIAL.map((i) => i.id));
                    setCheckedOrder(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>

              {checkedOrder && (
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                    orderResult.exact ? 'text-[var(--ok-text)]' : 'text-[var(--err-text)]'
                  }`}
                >
                  {orderResult.exact ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                  <span>
                    {orderResult.exact
                      ? 'Exact: Li < B < Be < N (2s² beats 2p¹).'
                      : `${orderResult.correctCount}/4 in position — remember Be > B.`}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'last48' && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 anim-view-enter">
            {[
              {
                num: '01',
                title: 'Top 28 Red-Pen Traps',
                detail: 'Highest-yield sign flips, peroxide exceptions, and oxidation anomalies pulled from all 23 chapters.',
              },
              {
                num: '02',
                title: '46 Core Formula Strips',
                detail: 'Two essential equations per chapter sheet with audio readout for rapid final-night review.',
              },
              {
                num: '03',
                title: 'Personal Weak Queue',
                detail: 'Every unresolved mistake stays queued until cleared twice consecutively under calm recall.',
              },
              {
                num: '04',
                title: 'NTA 25-Q Simulation',
                detail: 'Section A + Section B numericals with +4/−1 grading and printable PDF export.',
              },
            ].map((item) => (
              <div key={item.num} className="space-y-2 border-t border-[var(--line)] pt-4">
                <div className="font-mono text-xs text-[var(--sigt)] font-semibold">
                  {item.num}
                </div>
                <h4 className="font-display-swiss text-base font-semibold text-[var(--ink)]">
                  {item.title}
                </h4>
                <p className="text-xs leading-relaxed text-[var(--muted)]">{item.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
