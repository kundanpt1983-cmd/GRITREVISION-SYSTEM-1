import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ALL_QUESTIONS, CHAPTERS, SVG_GRAPHS } from '../data/questionBank';
import type { SubjectId } from '../types/grit';
import { buildPolarRadarGeometry, type RadarNode } from '../utils/landingPosterLogic';

interface ChapterPolarRadarProps {
  onSelectBranch: (branch: SubjectId) => void;
  onStartLocal: () => void;
}

const BRANCH_STROKE: Record<SubjectId, string> = {
  physical: 'var(--sigt)',
  inorganic: 'var(--ink-2)',
  organic: 'var(--chem)',
};

export function ChapterPolarRadar({ onSelectBranch, onStartLocal }: ChapterPolarRadarProps) {
  const { nodes, arcs } = useMemo(
    () => buildPolarRadarGeometry(CHAPTERS, ALL_QUESTIONS, SVG_GRAPHS),
    []
  );

  const [hovered, setHovered] = useState<RadarNode | null>(null);
  const [activeBranch, setActiveBranch] = useState<'all' | SubjectId>('all');

  const focusNode = hovered;
  const totalMcqs = ALL_QUESTIONS.length;
  const totalSvgs = Object.keys(SVG_GRAPHS).length;

  return (
    <div className="flex flex-col h-full justify-between space-y-5">
      <div className="space-y-3">
        <div>
          <div className="font-mono text-xs text-[var(--sigt)] font-medium">
            Coverage Radar · 23 Chapters
          </div>
          <h3 className="font-display-swiss text-xl sm:text-2xl font-semibold tracking-tight text-[var(--ink)] mt-0.5">
            Every chapter mapped by density
          </h3>
        </div>

        <div className="inline-flex items-center gap-1 border border-[var(--line)] bg-[var(--surface)] p-0.5">
          {(['all', 'physical', 'inorganic', 'organic'] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setActiveBranch(b);
                if (b !== 'all') onSelectBranch(b);
              }}
              className={`px-2.5 py-1.5 text-[11px] font-medium capitalize transition cursor-pointer whitespace-nowrap shrink-0 ${
                activeBranch === b
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {b === 'all' ? 'All' : b}
            </button>
          ))}
        </div>
      </div>

      {/* Precision SVG Polar Fingerprint */}
      <div className="relative flex-1 flex items-center justify-center border border-[var(--line)] bg-[var(--surface)] py-4 px-2">
        <svg
          viewBox="0 0 420 420"
          className="w-full max-w-[390px] h-auto select-none"
          role="img"
          aria-label="Polar coverage radar plotting all 23 JEE Chemistry chapters across Physical, Inorganic, and Organic Chemistry."
        >
          {/* Calibrated concentric hairlines */}
          {[76, 108, 136, 162].map((r) => (
            <circle
              key={r}
              cx="210"
              cy="210"
              r={r}
              fill="none"
              stroke="var(--line)"
              strokeWidth="1"
              strokeDasharray={r === 162 ? undefined : '2 4'}
            />
          ))}

          {/* Outer branch arcs */}
          {arcs.map((arc) => {
            const dimmed = activeBranch !== 'all' && activeBranch !== arc.subject;
            return (
              <path
                key={arc.subject}
                d={arc.pathD}
                fill="none"
                stroke={BRANCH_STROKE[arc.subject]}
                strokeWidth={dimmed ? 1.5 : 3}
                opacity={dimmed ? 0.2 : 0.85}
                className="transition-opacity duration-200"
              />
            );
          })}

          {/* 23 Chapter Spokes */}
          {nodes.map((node) => {
            const isActive = focusNode?.id === node.id;
            const dimmed = activeBranch !== 'all' && activeBranch !== node.subject;
            const stroke = isActive
              ? 'var(--sigt)'
              : node.subject === 'physical'
              ? 'var(--sigt)'
              : node.subject === 'organic'
              ? 'var(--chem)'
              : 'var(--ink)';
            return (
              <g
                key={node.id}
                onMouseEnter={() => setHovered(node)}
                onFocus={() => setHovered(node)}
                onClick={() => {
                  setHovered(node);
                  onSelectBranch(node.subject);
                }}
                tabIndex={0}
                role="button"
                aria-label={`${node.name}: ${node.mcqs} MCQs, ${node.ntaTraps} NTA traps, ${node.svgs} SVG diagrams`}
                className="cursor-pointer outline-none"
              >
                <line
                  x1={node.x1}
                  y1={node.y1}
                  x2={node.x2}
                  y2={node.y2}
                  stroke={stroke}
                  strokeWidth={isActive ? 7 : 4.5}
                  strokeLinecap="butt"
                  opacity={dimmed && !isActive ? 0.14 : isActive ? 1 : 0.72}
                  className="transition-opacity duration-150"
                />
                {node.hasSvg && (
                  <circle
                    cx={node.labelX}
                    cy={node.labelY}
                    r={isActive ? 3.5 : 2.2}
                    fill="var(--sigt)"
                    opacity={dimmed && !isActive ? 0.15 : 0.9}
                  />
                )}
              </g>
            );
          })}

          {/* Center Readout */}
          <circle cx="210" cy="210" r="70" fill="var(--paper)" stroke="var(--line)" strokeWidth="1" />
        </svg>

        {/* Crisp HTML overlay inside center ring for razor-sharp typography */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center"
          aria-live="polite"
        >
          {focusNode ? (
            <div className="max-w-[126px] space-y-1">
              <div className="font-mono text-[10px] font-semibold text-[var(--sigt)] capitalize">
                {focusNode.subject}
              </div>
              <div className="font-display-swiss text-sm font-semibold leading-tight text-[var(--ink)] truncate">
                {focusNode.short}
              </div>
              <div className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                {focusNode.mcqs} Qs · {focusNode.ntaTraps} Traps
              </div>
              <div className="font-mono text-[10px] text-[var(--ink-2)] tabular-nums">
                {focusNode.svgs > 0 ? `${focusNode.svgs} SVG diagrams` : 'Red-Pen rules'}
              </div>
            </div>
          ) : (
            <div className="space-y-0.5">
              <div className="font-display-swiss text-3xl font-bold tracking-tight text-[var(--ink)] tabular-nums leading-none">
                23
              </div>
              <div className="font-mono text-[10px] text-[var(--muted)] tabular-nums">
                {totalMcqs.toLocaleString()} MCQs
              </div>
              <div className="font-mono text-[10px] text-[var(--sigt)] tabular-nums">
                {totalSvgs} SVGs
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Single-line unboxed branch summary row */}
      <div className="flex items-center justify-between gap-3 pt-1 text-[11px] font-mono text-[var(--muted)] tabular-nums">
        <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap">
          {arcs.map((a) => (
            <button
              key={a.subject}
              type="button"
              onClick={() => {
                setActiveBranch(a.subject);
                onSelectBranch(a.subject);
              }}
              className="hover:text-[var(--ink)] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="text-[var(--ink)] font-semibold">
                {a.subject === 'physical' ? 'Phy' : a.subject === 'inorganic' ? 'Inorg' : 'Org'}
              </span>{' '}
              {a.count}·{a.mcqs}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onStartLocal}
          className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-[var(--sigt)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          Open deck
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
