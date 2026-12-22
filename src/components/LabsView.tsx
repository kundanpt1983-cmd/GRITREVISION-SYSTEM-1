import { lazy, Suspense, useState } from 'react';
import { Activity, Atom, Calculator, FlaskConical, Grid3X3 } from 'lucide-react';
import type { ChapterId } from '../types/grit';
import { ChemistryGraphSim } from './ChemistryGraphSim';
import { GuidedSolverLab } from './GuidedSolverLab';
import { MathJaxPlayground } from './MathJaxPlayground';
import { PeriodicTableLab } from './PeriodicTableLab';

// Code-split Three.js 3D molecule library so initial mobile bundle stays fast
const LazyMoleculeLibrary3D = lazy(() =>
  import('./MoleculeLibrary3D').then((m) => ({ default: m.MoleculeLibrary3D }))
);

type LabTab = 'curves' | 'molecules' | 'solver' | 'periodic';

interface LabsViewProps {
  darkMode: boolean;
  onStartChapter: (chId: ChapterId) => void;
  onPlayCue: (kind: 'tick' | 'correct' | 'wrong') => void;
}

const LAB_TABS: Array<{ id: LabTab; label: string; icon: typeof Activity }> = [
  { id: 'curves', label: 'Curve Simulators (6)', icon: Activity },
  { id: 'molecules', label: '3D Molecules', icon: Atom },
  { id: 'solver', label: 'Guided Solver', icon: Calculator },
  { id: 'periodic', label: 'Periodic Trends', icon: Grid3X3 },
];

export function LabsView({ darkMode, onStartChapter, onPlayCue }: LabsViewProps) {
  const [tab, setTab] = useState<LabTab>('curves');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-5 py-8 space-y-6 anim-view-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--chem)] font-semibold">
            <FlaskConical className="w-3.5 h-3.5" />
            Interactive Chemistry Labs
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[var(--ink)]">
            Simulate, inspect &amp; solve step by step.
          </h1>
        </div>

        <div
          className="inline-flex flex-wrap gap-1 p-1 rounded-xl border border-[var(--line)] bg-[var(--surface)]"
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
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
