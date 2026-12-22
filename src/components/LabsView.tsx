import { lazy, Suspense, useEffect, useState } from 'react';
import {
  Activity,
  ArrowUpDown,
  Atom,
  Calculator,
  FlaskConical,
  Grid3X3,
  Palette,
  Route,
} from 'lucide-react';
import type { ChapterId } from '../types/grit';
import { ChemistryGraphSim } from './ChemistryGraphSim';
import { ColorMatcherLab } from './ColorMatcherLab';
import { ConversionChainLab } from './ConversionChainLab';
import { GuidedSolverLab } from './GuidedSolverLab';
import { MathJaxPlayground } from './MathJaxPlayground';
import { OrderingPuzzleLab } from './OrderingPuzzleLab';
import { PeriodicTableLab } from './PeriodicTableLab';

// Code-split Three.js 3D molecule library so initial mobile bundle stays fast
const LazyMoleculeLibrary3D = lazy(() =>
  import('./MoleculeLibrary3D').then((m) => ({ default: m.MoleculeLibrary3D }))
);

export type LabTab = 'curves' | 'chains' | 'ordering' | 'colors' | 'molecules' | 'solver' | 'periodic';

interface LabsViewProps {
  darkMode: boolean;
  initialTab?: LabTab;
  onStartChapter: (chId: ChapterId) => void;
  onPlayCue: (kind: 'tick' | 'correct' | 'wrong') => void;
}

const LAB_TABS: Array<{ id: LabTab; label: string; icon: typeof Activity }> = [
  { id: 'curves', label: 'Curves', icon: Activity },
  { id: 'chains', label: 'Chains', icon: Route },
  { id: 'ordering', label: 'Ordering', icon: ArrowUpDown },
  { id: 'colors', label: 'Colors', icon: Palette },
  { id: 'molecules', label: '3D', icon: Atom },
  { id: 'solver', label: 'Solver', icon: Calculator },
  { id: 'periodic', label: 'Periodic', icon: Grid3X3 },
];

export function LabsView({ darkMode, initialTab = 'curves', onStartChapter, onPlayCue }: LabsViewProps) {
  const [tab, setTab] = useState<LabTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-5 py-8 space-y-6 anim-view-enter">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--chem)] font-semibold">
            <FlaskConical className="w-3.5 h-3.5" />
            Interactive Chemistry Labs
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[var(--ink)]">
            Simulate, order &amp; match visually.
          </h1>
        </div>

        <div
          className="flex lg:inline-flex items-center overflow-x-auto lg:flex-nowrap shrink-0 gap-1 p-1 rounded-xl border border-[var(--line)] bg-[var(--surface)]"
          role="tablist"
          aria-label="Chemistry labs"
        >
          {LAB_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTab(t.id);
                  onPlayCue('tick');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'curves' && (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 min-w-0">
            <ChemistryGraphSim expanded onPlayTick={() => onPlayCue('tick')} />
          </div>
          <div className="lg:col-span-5 min-w-0">
            <MathJaxPlayground onPlayTick={() => onPlayCue('tick')} />
          </div>
        </div>
      )}

      {tab === 'chains' && <ConversionChainLab onPlayCue={onPlayCue} />}

      {tab === 'ordering' && <OrderingPuzzleLab onPlayCue={onPlayCue} />}

      {tab === 'colors' && <ColorMatcherLab onPlayCue={onPlayCue} />}

      {tab === 'molecules' && (
        <Suspense
          fallback={
            <div className="h-[420px] rounded-2xl border border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-xs font-mono text-[var(--muted)]">
              Loading 3D molecule engine...
            </div>
          }
        >
          <LazyMoleculeLibrary3D
            darkMode={darkMode}
            onStartChapter={onStartChapter}
            onPlayTick={() => onPlayCue('tick')}
          />
        </Suspense>
      )}

      {tab === 'solver' && <GuidedSolverLab onPlayCue={onPlayCue} />}

      {tab === 'periodic' && <PeriodicTableLab onPlayTick={() => onPlayCue('tick')} />}
    </div>
  );
}
