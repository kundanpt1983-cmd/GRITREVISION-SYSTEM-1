import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  ALL_QUESTIONS,
  INORGANIC_CHAPTERS,
  ORGANIC_CHAPTERS,
  PHYSICAL_CHAPTERS,
  SVG_GRAPHS,
} from '../data/questionBank';
import type { SubjectId } from '../types/grit';

interface BranchSpec {
  id: SubjectId;
  label: string;
  tag: string;
  formula: string;
  trapLabel: string;
  trapDetail: string;
}

const BRANCH_SPECS: BranchSpec[] = [
  {
    id: 'physical',
    label: 'Physical',
    tag: 'Laws & Curves',
    formula: 'ln k = ln A − Ea / RT',
    trapLabel: 'High-frequency trap',
    trapDetail: 'Arrhenius slope vs log₁₀k drops by a factor of 2.303 — check base before reading Ea.',
  },
  {
    id: 'inorganic',
    label: 'Inorganic',
    tag: 'Exceptions & CFT',
    formula: 'IE₁: Be > B · N > O',
    trapLabel: 'High-frequency trap',
    trapDetail: 'Full 2s² penetration & half-filled 2p³ exchange invert the naive left-to-right trend.',
  },
  {
    id: 'organic',
    label: 'Organic',
    tag: 'Reagents & Stereo',
    formula: 'HBr + R₂O₂ → Anti-M',
    trapLabel: 'High-frequency trap',
    trapDetail: 'Kharasch peroxide reversal operates exclusively for HBr — never for HCl or HI.',
  },
];

function BranchSchematic({ branch }: { branch: SubjectId }) {
  if (branch === 'physical') {
    return (
      <svg viewBox="0 0 320 120" className="w-full h-28" aria-hidden="true">
        <line x1="28" y1="100" x2="300" y2="100" stroke="var(--line)" strokeWidth="1.5" />
        <line x1="28" y1="14" x2="28" y2="100" stroke="var(--line)" strokeWidth="1.5" />
        <path
          d="M 38 24 L 288 90"
          stroke="var(--sigt)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M 38 40 L 288 78"
          stroke="var(--chem)"
          strokeWidth="1.6"
          strokeDasharray="5 4"
        />
        <circle cx="96" cy="39.5" r="4.5" fill="var(--surface)" stroke="var(--sigt)" strokeWidth="2.2" />
        <circle cx="218" cy="71.5" r="4.5" fill="var(--sigt)" />
        <text x="38" y="18" fontSize="9.5" fill="var(--muted)" fontFamily="IBM Plex Mono, monospace">
          ln k
        </text>
        <text x="268" y="114" fontSize="9.5" fill="var(--muted)" fontFamily="IBM Plex Mono, monospace">
          1 / T
        </text>
        <text x="150" y="34" fontSize="9.5" fill="var(--sigt)" fontFamily="IBM Plex Mono, monospace">
          slope = −Ea / R
        </text>
        <text x="166" y="88" fontSize="9" fill="var(--chem)" fontFamily="IBM Plex Mono, monospace">
          catalysed (lower Ea)
        </text>
      </svg>
    );
  }

  if (branch === 'inorganic') {
    const heights = [26, 46, 38, 62, 78, 68, 86, 98];
    const labels = ['Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne'];
    const anomaly = new Set([1, 4]);
    return (
      <svg viewBox="0 0 320 120" className="w-full h-28" aria-hidden="true">
        <line x1="20" y1="100" x2="300" y2="100" stroke="var(--line)" strokeWidth="1.5" />
        {heights.map((h, i) => {
          const x = 32 + i * 33;
          const isAnom = anomaly.has(i);
          return (
            <g key={labels[i]}>
              <rect
                x={x}
                y={100 - h}
                width="18"
                height={h}
                rx="3"
                fill={isAnom ? 'var(--sigt)' : 'var(--ink)'}
                opacity={isAnom ? 0.92 : 0.22}
              />
              <text
                x={x + 9}
                y="114"
                textAnchor="middle"
                fontSize="9.5"
                fill={isAnom ? 'var(--sigt)' : 'var(--muted)'}
                fontWeight={isAnom ? '600' : '400'}
                fontFamily="IBM Plex Mono, monospace"
              >
                {labels[i]}
              </text>
            </g>
          );
        })}
        <text x="24" y="16" fontSize="9" fill="var(--sigt)" fontFamily="IBM Plex Mono, monospace">
          IE₁ Period 2 anomalies (Be &gt; B, N &gt; O)
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 120" className="w-full h-28" aria-hidden="true">
      {/* Aromatic ring + conjugated substituent */}
      <polygon
        points="92,24 126,44 126,82 92,102 58,82 58,44"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="92" cy="63" r="21" fill="none" stroke="var(--chem)" strokeWidth="1.8" strokeDasharray="5 3" />
      <line x1="126" y1="44" x2="162" y2="30" stroke="var(--sigt)" strokeWidth="2.2" />
      <circle cx="164" cy="29" r="5" fill="var(--sigt)" />
      <text x="176" y="33" fontSize="10.5" fill="var(--sigt)" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
        −OH / −NH₂ (o, p)
      </text>
      <path d="M 152 63 H 206" stroke="var(--muted)" strokeWidth="1.4" markerEnd="none" />
      <polygon points="204,59 212,63 204,67" fill="var(--muted)" />
      <text x="220" y="58" fontSize="9.5" fill="var(--ink)" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
        E⁺ attack
      </text>
      <text x="220" y="72" fontSize="9" fill="var(--chem)" fontFamily="IBM Plex Mono, monospace">
        +M dominates −I
      </text>
      <text x="220" y="96" fontSize="8.5" fill="var(--muted)" fontFamily="IBM Plex Mono, monospace">
        (except halogens: −I &gt; +M)
      </text>
    </svg>
  );
}

interface HeroDiagnosticVisualProps {
  onJumpSyllabus: (branch: SubjectId) => void;
}

export function HeroDiagnosticVisual({ onJumpSyllabus }: HeroDiagnosticVisualProps) {
  const [active, setActive] = useState<SubjectId>('physical');

  const counts = useMemo(() => {
    const chFor = (s: SubjectId) =>
      s === 'inorganic'
        ? INORGANIC_CHAPTERS
        : s === 'organic'
        ? ORGANIC_CHAPTERS
        : PHYSICAL_CHAPTERS;

    return (['physical', 'inorganic', 'organic'] as SubjectId[]).reduce(
      (acc, subj) => {
        const chs = chFor(subj);
        const ids = new Set(chs.map((c) => c.id));
        const qs = ALL_QUESTIONS.filter((q) => ids.has(q.ch));
        const nta = qs.filter((q) => q.style === 'nta').length;
        const svgs = qs.filter((q) => q.svg && SVG_GRAPHS[q.svg]).length;
        acc[subj] = { chapters: chs.length, mcqs: qs.length, nta, svgs };
        return acc;
      },
      {} as Record<SubjectId, { chapters: number; mcqs: number; nta: number; svgs: number }>
    );
  }, []);

  const spec = BRANCH_SPECS.find((b) => b.id === active) ?? BRANCH_SPECS[0];
  const stat = counts[active];

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden editorial-card">
      {/* Branch Switcher Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[var(--line)] bg-[var(--surface-2)]/75">
        <div className="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--paper)] p-0.5">
          {BRANCH_SPECS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setActive(b.id)}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition cursor-pointer ${
                active === b.id
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--muted)] hidden sm:inline">
          {spec.tag}
        </span>
      </div>

      {/* Live Schematic Stage */}
      <div className="p-5 space-y-4 anim-guide-stage" key={active}>
        <div className="flex items-baseline justify-between gap-3">
          <div className="font-mono text-sm font-semibold text-[var(--ink)]">
            {spec.formula}
          </div>
          <span className="font-mono text-[11px] font-semibold text-[var(--sigt)] tabular-nums">
            {stat.chapters} ch · {stat.mcqs} MCQs
          </span>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5">
          <BranchSchematic branch={active} />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center font-mono">
          <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] py-2">
            <div className="text-base font-semibold text-[var(--ink)] tabular-nums">{stat.chapters}</div>
            <div className="text-[10px] uppercase text-[var(--muted)]">Chapters</div>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] py-2">
            <div className="text-base font-semibold text-[var(--sigt)] tabular-nums">{stat.nta}</div>
            <div className="text-[10px] uppercase text-[var(--muted)]">NTA Traps</div>
          </div>
          <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] py-2">
            <div className="text-base font-semibold text-[var(--chem)] tabular-nums">{stat.svgs}</div>
            <div className="text-[10px] uppercase text-[var(--muted)]">SVG Links</div>
          </div>
        </div>

        <div className="rounded-xl border-l-2 border-l-[var(--sigt)] bg-[var(--rev-tint)]/65 px-3.5 py-2.5 space-y-0.5">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--sigt)]">
            {spec.trapLabel}
          </div>
          <p className="text-xs leading-relaxed text-[var(--ink-2)]">
            {spec.trapDetail}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onJumpSyllabus(active)}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
        >
          Inspect {spec.label} chapters
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
