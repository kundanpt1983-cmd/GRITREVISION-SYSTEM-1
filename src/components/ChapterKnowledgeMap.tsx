import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  FileText,
  Layers,
  Network,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ALL_QUESTIONS,
  INORGANIC_CHAPTERS,
  ORGANIC_CHAPTERS,
  PHYSICAL_CHAPTERS,
} from '../data/questionBank';
import type { ChapterId, StudentProgress, SubjectId } from '../types/grit';

interface ChapterKnowledgeMapProps {
  progress?: StudentProgress | null;
  darkMode: boolean;
  onSelectChapter?: (chapterId: ChapterId) => void;
  onOpenFormula?: (chapterId: ChapterId) => void;
  onOpenBoxes?: (chapterId: ChapterId) => void;
  initialSubject?: SubjectId;
  compact?: boolean;
}

interface NodeData {
  id: ChapterId;
  indexLabel: string;
  short: string;
  name: string;
  x: number;
  y: number;
  tier: 'Foundation' | 'Core' | 'Applied';
  totalQ: number;
  mastered: number;
  weak: number;
  pct: number;
  dur: string;
}

interface EdgeDef {
  from: ChapterId;
  to: ChapterId;
  label: string;
  curve: number; // perpendicular offset for clean quadratic Bezier
  labelT?: number; // parametric position 0..1 along Bezier for label
  labelDy?: number; // fine vertical nudge to avoid node pills
}

const VIEW_W = 940;
const VIEW_H = 400;

const NODE_LAYOUT: Record<
  ChapterId,
  { x: number; y: number; short: string; tier: 'Foundation' | 'Core' | 'Applied' }
> = {
  // Physical Chemistry (8 nodes)
  mole: { x: 96, y: 200, short: 'Mole Concept', tier: 'Foundation' },
  redox: { x: 266, y: 200, short: 'Redox', tier: 'Foundation' },
  atom: { x: 266, y: 74, short: 'Atomic', tier: 'Foundation' },
  solutions: { x: 266, y: 326, short: 'Solutions', tier: 'Core' },
  thermo: { x: 484, y: 120, short: 'Thermo', tier: 'Core' },
  eqm: { x: 506, y: 298, short: 'Equilibrium', tier: 'Core' },
  kinetics: { x: 722, y: 84, short: 'Kinetics', tier: 'Applied' },
  electro: { x: 832, y: 260, short: 'Electrochem', tier: 'Applied' },
  // Inorganic Chemistry (6 nodes)
  periodic: { x: 112, y: 204, short: 'Periodic', tier: 'Foundation' },
  bonding: { x: 312, y: 102, short: 'Bonding', tier: 'Foundation' },
  pblock: { x: 332, y: 304, short: 'p-Block', tier: 'Core' },
  dfblock: { x: 562, y: 102, short: 'd & f Block', tier: 'Core' },
  coordination: { x: 642, y: 298, short: 'Coordination', tier: 'Applied' },
  poc: { x: 834, y: 196, short: 'Salt Analysis', tier: 'Applied' },
  // Organic Chemistry (9 nodes)
  nm: { x: 88, y: 106, short: 'IUPAC', tier: 'Foundation' },
  is: { x: 88, y: 300, short: 'Isomerism', tier: 'Foundation' },
  goc: { x: 244, y: 204, short: 'GOC', tier: 'Foundation' },
  hc: { x: 416, y: 98, short: 'Hydrocarbons', tier: 'Core' },
  hh: { x: 416, y: 304, short: 'Haloalkanes', tier: 'Core' },
  ape: { x: 590, y: 98, short: 'Alcohols', tier: 'Applied' },
  akc: { x: 590, y: 304, short: 'Carbonyls', tier: 'Applied' },
  am: { x: 752, y: 204, short: 'Amines', tier: 'Applied' },
  bio: { x: 862, y: 104, short: 'Biomolecules', tier: 'Applied' },
};

const PHYSICAL_EDGES: EdgeDef[] = [
  { from: 'mole', to: 'atom', label: 'n & spectra', curve: -28, labelT: 0.48, labelDy: -8 },
  { from: 'mole', to: 'redox', label: 'n-factor & Eq', curve: 0, labelT: 0.5, labelDy: -10 },
  { from: 'mole', to: 'solutions', label: 'M, m, χ units', curve: 32, labelT: 0.5, labelDy: 8 },
  { from: 'mole', to: 'thermo', label: 'Δn_g & ΔH', curve: -18, labelT: 0.62, labelDy: -8 },
  { from: 'redox', to: 'eqm', label: 'Double titration', curve: 14, labelT: 0.48, labelDy: 10 },
  { from: 'redox', to: 'electro', label: 'e⁻ transfer & E°', curve: -24, labelT: 0.48, labelDy: -10 },
  { from: 'atom', to: 'kinetics', label: 'hν & E_a', curve: -36, labelT: 0.5, labelDy: -10 },
  { from: 'solutions', to: 'eqm', label: 'van ’t Hoff i, α', curve: 26, labelT: 0.5, labelDy: 10 },
  { from: 'thermo', to: 'eqm', label: 'ΔG° = −RT ln K', curve: -26, labelT: 0.52 },
  { from: 'thermo', to: 'kinetics', label: 'ΔH vs E_a', curve: -18, labelT: 0.5, labelDy: -6 },
  { from: 'thermo', to: 'electro', label: 'ΔG° = −nFE°', curve: 22, labelT: 0.52 },
  { from: 'eqm', to: 'electro', label: 'Nernst log Q', curve: 28, labelT: 0.48, labelDy: 10 },
  { from: 'kinetics', to: 'electro', label: 'Rate & Faraday', curve: 20, labelT: 0.55 },
];

const INORGANIC_EDGES: EdgeDef[] = [
  { from: 'periodic', to: 'bonding', label: 'EN, IE & size', curve: -32, labelT: 0.48, labelDy: -10 },
  { from: 'periodic', to: 'pblock', label: 'Inert pair', curve: 34, labelT: 0.48, labelDy: 10 },
  { from: 'periodic', to: 'dfblock', label: 'Lanthanoid contr.', curve: -10, labelT: 0.52, labelDy: -8 },
  { from: 'bonding', to: 'pblock', label: 'VSEPR & Bent rule', curve: -26, labelT: 0.54, labelDy: 4 },
  { from: 'bonding', to: 'coordination', label: 'VBT & back-bond', curve: 28, labelT: 0.52, labelDy: 16 },
  { from: 'pblock', to: 'dfblock', label: 'Oxoacids & redox', curve: 18, labelT: 0.5, labelDy: 8 },
  { from: 'dfblock', to: 'coordination', label: 'dⁿ, CFT & color', curve: -24, labelT: 0.5, labelDy: -8 },
  { from: 'dfblock', to: 'poc', label: 'Flame & bead', curve: -26, labelT: 0.5, labelDy: -10 },
  { from: 'coordination', to: 'poc', label: 'DMG & brown ring', curve: 26, labelT: 0.5, labelDy: 12 },
];

const ORGANIC_EDGES: EdgeDef[] = [
  { from: 'nm', to: 'goc', label: 'Priority & FG', curve: -20, labelT: 0.56, labelDy: -18 },
  { from: 'is', to: 'goc', label: 'Stereo & conf.', curve: 20, labelT: 0.56, labelDy: 26 },
  { from: 'goc', to: 'hc', label: 'C⁺ & E1/E2', curve: -24, labelT: 0.5, labelDy: -12 },
  { from: 'goc', to: 'hh', label: 'SN1/SN2 & E2', curve: 24, labelT: 0.5, labelDy: 12 },
  { from: 'goc', to: 'am', label: 'Basicity & Ar-N₂⁺', curve: 0, labelT: 0.5, labelDy: 0 },
  { from: 'hc', to: 'hh', label: 'Free rad. & HX', curve: -14, labelT: 0.5, labelDy: 0 },
  { from: 'hc', to: 'ape', label: 'OMDM, HBO & O₃', curve: -36, labelT: 0.5, labelDy: -12 },
  { from: 'hh', to: 'ape', label: 'Williamson & OH⁻', curve: -18, labelT: 0.68, labelDy: -10 },
  { from: 'hh', to: 'akc', label: 'RMgX & CN⁻', curve: 36, labelT: 0.5, labelDy: 12 },
  { from: 'ape', to: 'akc', label: 'PCC / KMnO₄ ox.', curve: 14, labelT: 0.5, labelDy: 0 },
  { from: 'akc', to: 'am', label: 'HBD & Gabriel', curve: 24, labelT: 0.52, labelDy: 14 },
  { from: 'ape', to: 'am', label: 'Ar-OH vs Ar-NH₂', curve: -24, labelT: 0.52, labelDy: -14 },
  { from: 'ape', to: 'bio', label: 'Sugars & glycosidic', curve: -30, labelT: 0.5, labelDy: -10 },
  { from: 'am', to: 'bio', label: 'Amino acids & DNA', curve: 24, labelT: 0.52, labelDy: 14 },
];

function computeEdgeGeometry(
  a: NodeData,
  b: NodeData,
  curve: number,
  labelT = 0.5,
  labelDy = 0
) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;

  // Normal vector for quadratic control point
  const nx = -uy;
  const ny = ux;
  const cx = (a.x + b.x) / 2 + nx * curve;
  const cy = (a.y + b.y) / 2 + ny * curve;

  // Trim start/end so arrowheads sit cleanly outside the node rings
  const startR = 36;
  const endR = 40;
  const sx = a.x + ux * startR;
  const sy = a.y + uy * startR;
  const ex = b.x - ux * endR;
  const ey = b.y - uy * endR;

  // Point along quadratic Bezier at t = labelT
  const u = 1 - labelT;
  const lx = u * u * sx + 2 * u * labelT * cx + labelT * labelT * ex;
  const ly = u * u * sy + 2 * u * labelT * cy + labelT * labelT * ey + labelDy;

  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    lx,
    ly,
  };
}

/**
 * Interactive vector SVG Chemistry Concept Map for Physical (7), Inorganic (5), and Organic (8) chapters.
 * Theme-locked via CSS custom properties, renders instantaneously with zero canvas/DPR
 * fragility, supports mouse/touch/keyboard navigation, highlights prerequisite &
 * downstream links, and includes a chapter inspector below the graph.
 */
export function ChapterKnowledgeMap({
  progress = null,
  onSelectChapter,
  onOpenFormula,
  onOpenBoxes,
  initialSubject = 'physical',
  compact = false,
}: ChapterKnowledgeMapProps) {
  const defaultFocusFor = (subj: SubjectId): ChapterId =>
    subj === 'inorganic' ? 'bonding' : subj === 'organic' ? 'goc' : 'thermo';

  const [subject, setSubject] = useState<SubjectId>(initialSubject);
  const [selectedId, setSelectedId] = useState<ChapterId>(defaultFocusFor(initialSubject));
  const [hoveredId, setHoveredId] = useState<ChapterId | null>(null);
  const [tierFilter, setTierFilter] = useState<'all' | 'Foundation' | 'Core' | 'Applied'>('all');

  const activeChapters =
    subject === 'inorganic'
      ? INORGANIC_CHAPTERS
      : subject === 'organic'
      ? ORGANIC_CHAPTERS
      : PHYSICAL_CHAPTERS;
  const activeEdges =
    subject === 'inorganic'
      ? INORGANIC_EDGES
      : subject === 'organic'
      ? ORGANIC_EDGES
      : PHYSICAL_EDGES;
  const defaultFocusId: ChapterId = defaultFocusFor(subject);
  const subjectLabel =
    subject === 'inorganic' ? 'Inorganic' : subject === 'organic' ? 'Organic' : 'Physical';

  const switchSubject = (next: SubjectId) => {
    setSubject(next);
    setSelectedId(defaultFocusFor(next));
    setHoveredId(null);
    setTierFilter('all');
  };

  const nodes = useMemo<NodeData[]>(() => {
    return activeChapters.map((ch, idx) => {
      const qs = ALL_QUESTIONS.filter((q) => q.ch === ch.id);
      const mastered = progress ? qs.filter((q) => Boolean(progress.mastered[q.id])).length : 0;
      const weak = progress ? qs.filter((q) => Boolean(progress.weak[q.id])).length : 0;
      const pct = qs.length ? Math.round((mastered / qs.length) * 100) : 0;
      const layout = NODE_LAYOUT[ch.id] ?? {
        x: 120 + idx * 140,
        y: VIEW_H / 2,
        short: ch.short,
        tier: 'Core' as const,
      };
      return {
        id: ch.id,
        indexLabel: String(idx + 1).padStart(2, '0'),
        short: layout.short,
        name: ch.name,
        x: layout.x,
        y: layout.y,
        tier: layout.tier,
        totalQ: qs.length,
        mastered,
        weak,
        pct,
        dur: ch.dur,
      };
    });
  }, [activeChapters, progress]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const focusId = hoveredId ?? selectedId;
  const activeNode = nodeMap.get(focusId) ?? nodes[0];

  const incomingEdges = useMemo(
    () => activeEdges.filter((e) => e.to === activeNode.id),
    [activeEdges, activeNode.id]
  );
  const outgoingEdges = useMemo(
    () => activeEdges.filter((e) => e.from === activeNode.id),
    [activeEdges, activeNode.id]
  );

  const connectedNodeIds = useMemo(() => {
    const s = new Set<ChapterId>([activeNode.id]);
    incomingEdges.forEach((e) => s.add(e.from));
    outgoingEdges.forEach((e) => s.add(e.to));
    return s;
  }, [activeNode.id, incomingEdges, outgoingEdges]);

  const avgMastery = useMemo(() => {
    if (!nodes.length) return 0;
    return Math.round(nodes.reduce((sum, n) => sum + n.pct, 0) / nodes.length);
  }, [nodes]);

  const isNodeDimmed = (n: NodeData) => {
    if (tierFilter !== 'all' && n.tier !== tierFilter && n.id !== activeNode.id) return true;
    return !connectedNodeIds.has(n.id);
  };

  const ringR = 29;
  const ringCirc = 2 * Math.PI * ringR;

  const computedEdges = useMemo(() => {
    return activeEdges.map((edge) => {
      const a = nodeMap.get(edge.from);
      const b = nodeMap.get(edge.to);
      if (!a || !b) return null;
      const geom = computeEdgeGeometry(a, b, edge.curve, edge.labelT, edge.labelDy);
      const isIncoming = edge.to === activeNode.id;
      const isOutgoing = edge.from === activeNode.id;
      return { edge, geom, isIncoming, isOutgoing, isActive: isIncoming || isOutgoing };
    }).filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [activeEdges, nodeMap, activeNode.id]);

  return (
    <div
      data-testid="concept-map"
      className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden"
    >
      {/* Top toolbar */}
      <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--sidebar)]/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-2 min-w-0">
          <Network className="w-4 h-4 text-[var(--chem)] shrink-0 mt-0.5 sm:mt-0" />
          <div className="min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-2">
            <span className="text-xs font-semibold text-[var(--ink)] leading-snug">
              {subjectLabel} Chemistry Concept Map
            </span>
            <span className="font-mono text-[10px] font-medium text-[var(--muted)] tabular-nums leading-snug">
              {activeChapters.length} chapters · {activeEdges.length} links
              {progress ? ` · ${avgMastery}% avg` : ''}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="tablist"
            aria-label="Concept map subject"
            className="inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--surface)] p-0.5 mr-1"
          >
            {(
              [
                { id: 'physical', label: `Physical (${PHYSICAL_CHAPTERS.length})` },
                { id: 'inorganic', label: `Inorganic (${INORGANIC_CHAPTERS.length})` },
                { id: 'organic', label: `Organic (${ORGANIC_CHAPTERS.length})` },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={subject === s.id}
                onClick={() => switchSubject(s.id)}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition cursor-pointer ${
                  subject === s.id
                    ? 'bg-[var(--chem)] text-white'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {(['all', 'Foundation', 'Core', 'Applied'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => setTierFilter(tier)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                tierFilter === tier
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--line)] hover:text-[var(--ink)]'
              }`}
            >
              {tier === 'all' ? 'All' : tier}
            </button>
          ))}
          {(selectedId !== defaultFocusId || tierFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedId(defaultFocusId);
                setHoveredId(null);
                setTierFilter('all');
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              title="Reset view"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Crisp Vector SVG Constellation — always synced with CSS theme variables */}
      <div
        className={`relative w-full overflow-x-auto bg-[var(--paper)] ${
          compact ? 'px-1 py-1' : 'px-2 py-2'
        }`}
      >
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block w-full h-auto min-w-[540px] sm:min-w-0 select-none"
          role="img"
          aria-label={`Interactive syllabus concept map linking all ${activeChapters.length} ${subjectLabel} Chemistry chapters`}
        >
          <defs>
            <pattern id="grit-map-dots" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="1.1" fill="var(--marker)" opacity="0.38" />
            </pattern>
            <marker
              id="map-arrow-idle"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--marker)" opacity="0.8" />
            </marker>
            <marker
              id="map-arrow-in"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--sigt)" />
            </marker>
            <marker
              id="map-arrow-out"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--chem)" />
            </marker>
          </defs>

          {/* Lab grid backdrop */}
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="url(#grit-map-dots)" />

          {/* Tier guide columns */}
          {[
            { x: 180, label: 'FOUNDATION' },
            { x: 486, label: 'CORE THEORY' },
            { x: 778, label: 'APPLIED' },
          ].map((col) => (
            <text
              key={col.label}
              x={col.x}
              y={24}
              textAnchor="middle"
              fill="var(--muted)"
              opacity="0.65"
              fontSize="10"
              fontWeight="600"
              letterSpacing="1.6"
              fontFamily="'IBM Plex Mono', monospace"
            >
              {col.label}
            </text>
          ))}

          {/* Subtle orbital reference ellipses */}
          <ellipse
            cx={VIEW_W / 2}
            cy={VIEW_H / 2 + 6}
            rx="385"
            ry="160"
            fill="none"
            stroke="var(--line)"
            strokeWidth="1"
            opacity="0.7"
          />
          <ellipse
            cx={VIEW_W / 2}
            cy={VIEW_H / 2 + 6}
            rx="225"
            ry="108"
            fill="none"
            stroke="var(--line)"
            strokeWidth="1"
            opacity="0.7"
          />

          {/* Layer 1: Idle edges underneath active edges */}
          {computedEdges
            .filter((item) => !item.isActive)
            .map(({ edge, geom }) => (
              <path
                key={`idle-${edge.from}-${edge.to}`}
                d={geom.d}
                fill="none"
                stroke="var(--marker)"
                strokeWidth={1.3}
                strokeOpacity={0.55}
                markerEnd="url(#map-arrow-idle)"
              />
            ))}

          {/* Layer 2: Active highlighted edges with animated flow */}
          {computedEdges
            .filter((item) => item.isActive)
            .map(({ edge, geom, isIncoming }) => {
              const color = isIncoming ? 'var(--sigt)' : 'var(--chem)';
              const marker = isIncoming ? 'url(#map-arrow-in)' : 'url(#map-arrow-out)';
              return (
                <g key={`active-${edge.from}-${edge.to}`}>
                  <path
                    d={geom.d}
                    fill="none"
                    stroke={color}
                    strokeWidth={2.5}
                    strokeOpacity={0.95}
                    markerEnd={marker}
                  />
                  <path
                    d={geom.d}
                    fill="none"
                    stroke={color}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    className="map-edge-flow"
                    opacity="0.95"
                  />
                </g>
              );
            })}

          {/* Layer 3: Interactive Chapter Nodes */}
          {nodes.map((n) => {
            const isSelected = n.id === selectedId;
            const isHovered = n.id === hoveredId;
            const isFocused = n.id === activeNode.id;
            const dimmed = isNodeDimmed(n);
            const dashOffset = ringCirc * (1 - n.pct / 100);
            const ringColor =
              n.pct >= 70
                ? 'var(--ok-border)'
                : n.pct > 0
                ? 'var(--chem)'
                : 'var(--marker)';
            const strokeColor = isFocused
              ? 'var(--sigt)'
              : connectedNodeIds.has(n.id)
              ? 'var(--chem)'
              : 'var(--marker)';

            return (
              <g
                key={n.id}
                transform={`translate(${n.x}, ${n.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${n.name}: ${
                  progress
                    ? `${n.mastered} of ${n.totalQ} mastered (${n.pct}%)`
                    : `${n.totalQ} questions`
                }`}
                aria-pressed={isSelected}
                onMouseEnter={() => setHoveredId(n.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => setSelectedId(n.id)}
                onDoubleClick={() => onSelectChapter?.(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (selectedId === n.id && onSelectChapter) {
                      onSelectChapter(n.id);
                    } else {
                      setSelectedId(n.id);
                    }
                  }
                }}
                style={{
                  cursor: 'pointer',
                  opacity: dimmed ? 0.36 : 1,
                  transition: 'opacity 180ms ease',
                  outline: 'none',
                }}
              >
                {/* Halo on active/hover */}
                {(isFocused || isHovered) && (
                  <circle r="43" fill="var(--sigt)" opacity="0.14" />
                )}

                {/* Base node circle */}
                <circle
                  r="33"
                  fill="var(--surface)"
                  stroke={strokeColor}
                  strokeWidth={isFocused ? 2.4 : 1.5}
                />

                {/* Track ring */}
                <circle
                  r={ringR}
                  fill="none"
                  stroke="var(--track)"
                  strokeWidth="3.2"
                />

                {/* Live mastery arc */}
                {n.pct > 0 && (
                  <circle
                    r={ringR}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={dashOffset}
                    transform="rotate(-90)"
                  />
                )}

                {/* Chapter index */}
                <text
                  x="0"
                  y="-7"
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill="var(--muted)"
                  fontFamily="'IBM Plex Mono', monospace"
                >
                  CH {n.indexLabel}
                </text>

                {/* Primary metric inside ring */}
                <text
                  x="0"
                  y="9"
                  textAnchor="middle"
                  fontSize="13.5"
                  fontWeight="700"
                  fill="var(--ink)"
                  fontFamily="'IBM Plex Mono', monospace"
                >
                  {progress ? `${n.pct}%` : `${n.totalQ}Q`}
                </text>

                {/* Weak indicator dot */}
                {n.weak > 0 && (
                  <g transform="translate(24, -22)">
                    <circle
                      r="7.5"
                      fill="var(--err-border)"
                      stroke="var(--surface)"
                      strokeWidth="2"
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight="700"
                      fill="#ffffff"
                      fontFamily="'IBM Plex Mono', monospace"
                    >
                      {n.weak}
                    </text>
                  </g>
                )}

                {/* Crisp chapter label below node */}
                <g transform="translate(0, 45)">
                  <rect
                    x={-50}
                    y={-10}
                    width={100}
                    height={19}
                    rx={6}
                    fill={isFocused ? 'var(--sigt)' : 'var(--surface)'}
                    stroke={isFocused ? 'var(--sigt)' : 'var(--line)'}
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fontSize="10.8"
                    fontWeight="600"
                    fill={isFocused ? '#ffffff' : 'var(--ink)'}
                    fontFamily="'Plus Jakarta Sans', sans-serif"
                  >
                    {n.short}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Layer 4: Active edge formula badges rendered last so never covered by dimmed nodes */}
          {computedEdges
            .filter((item) => item.isActive)
            .map(({ edge, geom, isIncoming }) => {
              const color = isIncoming ? 'var(--sigt)' : 'var(--chem)';
              const halfW = edge.label.length * 3.15 + 10;
              return (
                <g
                  key={`label-${edge.from}-${edge.to}`}
                  transform={`translate(${geom.lx.toFixed(1)}, ${geom.ly.toFixed(1)})`}
                  style={{ pointerEvents: 'none' }}
                >
                  <rect
                    x={-halfW}
                    y={-10}
                    width={halfW * 2}
                    height={19}
                    rx={5}
                    fill="var(--surface)"
                    stroke={color}
                    strokeWidth="1.2"
                  />
                  <text
                    x="0"
                    y="3"
                    textAnchor="middle"
                    fontSize="9.6"
                    fontWeight="600"
                    fill={color}
                    fontFamily="'IBM Plex Mono', monospace"
                  >
                    {edge.label}
                  </text>
                </g>
              );
            })}
        </svg>

        {/* Scroll hint on narrow mobile viewports */}
        <div className="sm:hidden px-3 pb-1 text-[10px] font-mono text-[var(--muted)] text-center">
          Swipe diagram or tap a chapter chip below
        </div>
      </div>

      {/* Quick-tap chapter selector strip */}
      <div className="px-4 py-2.5 border-t border-[var(--line)] bg-[var(--surface)] flex flex-wrap items-center gap-1.5">
        {nodes.map((n) => {
          const isSel = n.id === selectedId;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelectedId(n.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border transition cursor-pointer ${
                isSel
                  ? 'border-[var(--sigt)] bg-[var(--selected)] text-[var(--sigt)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)]'
              }`}
            >
              <span className="font-mono text-[10px] opacity-70">{n.indexLabel}</span>
              <span>{n.short}</span>
              {progress && (
                <span className="font-mono text-[10px] tabular-nums opacity-75">{n.pct}%</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Chapter Inspector */}
      <div className="px-4 py-4 border-t border-[var(--line)] bg-[var(--sidebar)]/55 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-mono text-[11px] font-semibold text-[var(--chem)]">
              CH {activeNode.indexLabel} · {activeNode.tier}
            </span>
            <h3 className="text-sm sm:text-base font-semibold text-[var(--ink)]">
              {activeNode.name}
            </h3>
            <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
              {progress
                ? `${activeNode.mastered}/${activeNode.totalQ} mastered (${activeNode.pct}%)`
                : `${activeNode.totalQ} Qs · ${activeNode.dur}`}
            </span>
            {activeNode.weak > 0 && (
              <span className="font-mono text-[11px] font-semibold text-[var(--err-text)] tabular-nums">
                · {activeNode.weak} weak
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--sigt)] font-semibold">
                Builds on:
              </span>
              {incomingEdges.length === 0 ? (
                <span className="text-[var(--muted)]">Foundation entry point</span>
              ) : (
                incomingEdges.map((e) => {
                  const src = nodeMap.get(e.from);
                  if (!src) return null;
                  return (
                    <button
                      key={e.from}
                      type="button"
                      onClick={() => setSelectedId(e.from)}
                      className="px-2 py-0.5 rounded bg-[var(--surface)] border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--sigt)] hover:text-[var(--sigt)] transition cursor-pointer font-medium"
                    >
                      {src.short}
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--chem)] font-semibold">
                Unlocks:
              </span>
              {outgoingEdges.length === 0 ? (
                <span className="text-[var(--muted)]">Capstone application chapter</span>
              ) : (
                outgoingEdges.map((e) => {
                  const dst = nodeMap.get(e.to);
                  if (!dst) return null;
                  return (
                    <button
                      key={e.to}
                      type="button"
                      onClick={() => setSelectedId(e.to)}
                      className="px-2 py-0.5 rounded bg-[var(--surface)] border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--chem)] hover:text-[var(--chem)] transition cursor-pointer font-medium"
                    >
                      {dst.short}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenFormula && (
            <button
              type="button"
              onClick={() => onOpenFormula(activeNode.id)}
              className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--chem)] hover:text-[var(--ink)] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              Formulas
            </button>
          )}
          {onOpenBoxes && (
            <button
              type="button"
              onClick={() => onOpenBoxes(activeNode.id)}
              className="btn-tactile inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)] cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              Boxes
            </button>
          )}
          {onSelectChapter && (
            <button
              type="button"
              onClick={() => onSelectChapter(activeNode.id)}
              className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 cursor-pointer"
            >
              {progress ? (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Open Sprint
                </>
              ) : (
                <>
                  <BookOpen className="w-3.5 h-3.5" />
                  Preview Chapter
                </>
              )}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Subtle legend footer */}
      <div className="px-4 py-2 border-t border-[var(--line)] bg-[var(--surface)] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 rounded-full bg-[var(--sigt)]" />
          Prerequisite link
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 rounded-full bg-[var(--chem)]" />
          Feeds into chapter
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--ok-border)]" />
          70%+ mastered
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--err-border)]" />
          Weak count badge
        </span>
        <span className="ml-auto hidden sm:inline font-mono text-[10px]">
          Click node to inspect · Double-click to open
        </span>
      </div>
    </div>
  );
}
