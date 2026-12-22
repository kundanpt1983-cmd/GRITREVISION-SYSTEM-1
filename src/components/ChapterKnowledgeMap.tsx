import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_QUESTIONS, CHAPTERS } from '../data/questionBank';
import type { ChapterId, StudentProgress } from '../types/grit';

interface ChapterKnowledgeMapProps {
  progress?: StudentProgress | null;
  darkMode: boolean;
  onSelectChapter?: (chapterId: ChapterId) => void;
  compact?: boolean;
}

interface NodePos {
  id: ChapterId;
  short: string;
  name: string;
  nx: number; // normalized 0..1
  ny: number;
  totalQ: number;
  mastered: number;
  pct: number;
}

const NODE_COORDS: Record<ChapterId, { nx: number; ny: number; short: string }> = {
  mole: { nx: 0.14, ny: 0.52, short: 'Mole' },
  atom: { nx: 0.28, ny: 0.22, short: 'Atomic' },
  thermo: { nx: 0.45, ny: 0.26, short: 'Thermo' },
  solutions: { nx: 0.37, ny: 0.74, short: 'Solutions' },
  eqm: { nx: 0.62, ny: 0.52, short: 'Equilibrium' },
  kinetics: { nx: 0.72, ny: 0.22, short: 'Kinetics' },
  electro: { nx: 0.85, ny: 0.68, short: 'Electrochem' },
};

const EDGES: Array<[ChapterId, ChapterId]> = [
  ['mole', 'solutions'],
  ['mole', 'atom'],
  ['mole', 'thermo'],
  ['atom', 'kinetics'],
  ['thermo', 'eqm'],
  ['thermo', 'kinetics'],
  ['solutions', 'eqm'],
  ['eqm', 'electro'],
  ['thermo', 'electro'],
  ['kinetics', 'electro'],
];

/**
 * Interactive animated HTML5 canvas constellation linking all 7 Physical Chemistry
 * chapters with live mastery rings and flowing concept-signal particles.
 */
export function ChapterKnowledgeMap({
  progress = null,
  darkMode,
  onSelectChapter,
  compact = false,
}: ChapterKnowledgeMapProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hovered, setHovered] = useState<NodePos | null>(null);
  const hoveredRef = useRef<ChapterId | null>(null);

  const nodes = useMemo<NodePos[]>(() => {
    return CHAPTERS.map((ch) => {
      const qs = ALL_QUESTIONS.filter((q) => q.ch === ch.id);
      const mastered = progress ? qs.filter((q) => Boolean(progress.mastered[q.id])).length : 0;
      const pct = qs.length ? Math.round((mastered / qs.length) * 100) : 0;
      const coords = NODE_COORDS[ch.id] ?? { nx: 0.5, ny: 0.5, short: ch.short };
      return {
        id: ch.id,
        short: coords.short,
        name: ch.name,
        nx: coords.nx,
        ny: coords.ny,
        totalQ: qs.length,
        mastered,
        pct,
      };
    });
  }, [progress]);

  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let width = 640;
    let height = compact ? 240 : 320;
    let rafId = 0;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      width = Math.max(280, Math.floor(rect.width));
      height = compact ? 230 : Math.min(340, Math.max(250, Math.floor(width * 0.36)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const draw = (timeMs: number) => {
      const t = reducedMotion ? 0.35 : timeMs * 0.00032;
      const curNodes = nodesRef.current;
      const nodeMap = new Map(curNodes.map((n) => [n.id, n]));
      const activeId = hoveredRef.current;

      ctx.clearRect(0, 0, width, height);

      // Subtle polar coordinate rings
      const cx = width * 0.5;
      const cy = height * 0.5;
      ctx.strokeStyle = darkMode ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.055)';
      ctx.lineWidth = 1;
      for (const r of [0.22, 0.38, 0.52]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, width * r, height * r * 0.9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw edges + moving signal pulses
      EDGES.forEach(([fromId, toId], idx) => {
        const a = nodeMap.get(fromId);
        const b = nodeMap.get(toId);
        if (!a || !b) return;
        const x1 = a.nx * width;
        const y1 = a.ny * height;
        const x2 = b.nx * width;
        const y2 = b.ny * height;
        const isHi = activeId === fromId || activeId === toId;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = isHi
          ? darkMode
            ? 'rgba(56,189,248,0.75)'
            : 'rgba(3,105,161,0.7)'
          : darkMode
          ? 'rgba(148,163,184,0.22)'
          : 'rgba(15,23,42,0.14)';
        ctx.lineWidth = isHi ? 1.8 : 1.1;
        ctx.stroke();

        // Signal particle gliding along edge
        const prog = (t * (0.85 + (idx % 3) * 0.18) + idx * 0.17) % 1;
        const px = x1 + (x2 - x1) * prog;
        const py = y1 + (y2 - y1) * prog;
        ctx.beginPath();
        ctx.arc(px, py, isHi ? 3.2 : 2.1, 0, Math.PI * 2);
        ctx.fillStyle = darkMode ? '#2dd4bf' : '#0f766e';
        ctx.globalAlpha = isHi ? 0.95 : 0.6;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Draw chapter nodes with mastery progress ring
      curNodes.forEach((n) => {
        const x = n.nx * width;
        const y = n.ny * height;
        const isHi = activeId === n.id;
        const r = compact ? (isHi ? 22 : 19) : isHi ? 26 : 22;

        // Soft halo on hover
        if (isHi) {
          ctx.beginPath();
          ctx.arc(x, y, r + 9, 0, Math.PI * 2);
          ctx.fillStyle = darkMode ? 'rgba(56,189,248,0.15)' : 'rgba(3,105,161,0.11)';
          ctx.fill();
        }

        // Base node fill
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = darkMode ? '#0e1624' : '#ffffff';
        ctx.fill();
        ctx.strokeStyle = isHi
          ? darkMode
            ? '#38bdf8'
            : '#0369a1'
          : darkMode
          ? '#2a3d5a'
          : '#cbd5e1';
        ctx.lineWidth = isHi ? 2 : 1.4;
        ctx.stroke();

        // Mastery progress arc
        if (n.pct > 0) {
          ctx.beginPath();
          ctx.arc(x, y, r - 3.5, -Math.PI / 2, -Math.PI / 2 + (n.pct / 100) * Math.PI * 2);
          ctx.strokeStyle = darkMode ? '#2dd4bf' : '#059669';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }

        // Center count / pct
        ctx.fillStyle = darkMode ? '#f1f5f9' : '#0d1624';
        ctx.font = `600 ${compact ? 10 : 11}px "IBM Plex Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(progress ? `${n.pct}%` : `${n.totalQ}Q`, x, y);

        // Chapter label below node
        ctx.fillStyle = isHi
          ? darkMode
            ? '#38bdf8'
            : '#0369a1'
          : darkMode
          ? '#cbd5e1'
          : '#2b3a50';
        ctx.font = `600 ${compact ? 10.5 : 11.5}px "Plus Jakarta Sans", sans-serif`;
        ctx.textBaseline = 'top';
        ctx.fillText(n.short, x, y + r + 6);
      });

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [darkMode, compact, progress]);

  const hitTest = (clientX: number, clientY: number): NodePos | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const hitR = compact ? 28 : 32;
    for (const n of nodes) {
      const nx = n.nx * rect.width;
      const ny = n.ny * rect.height;
      if (Math.hypot(mx - nx, my - ny) <= hitR) {
        return n;
      }
    }
    return null;
  };

  return (
    <div
      ref={wrapRef}
      className="relative rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        onMouseMove={(e) => {
          const hit = hitTest(e.clientX, e.clientY);
          hoveredRef.current = hit?.id ?? null;
          setHovered(hit);
        }}
        onMouseLeave={() => {
          hoveredRef.current = null;
          setHovered(null);
        }}
        onClick={(e) => {
          const hit = hitTest(e.clientX, e.clientY);
          if (hit && onSelectChapter) onSelectChapter(hit.id);
        }}
        className={`block w-full ${hovered ? 'cursor-pointer' : 'cursor-crosshair'}`}
        aria-label="Interactive Physical Chemistry chapter knowledge map"
      />
      <div className="px-4 py-2.5 border-t border-[var(--line)] bg-[var(--sidebar)]/60 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[var(--muted)]">
          {hovered ? (
            <>
              <strong className="text-[var(--ink)]">{hovered.name}</strong>
              {' · '}
              <span className="font-mono tabular-nums">
                {progress ? `${hovered.mastered}/${hovered.totalQ} mastered (${hovered.pct}%)` : `${hovered.totalQ} questions`}
              </span>
            </>
          ) : (
            'Hover any node to inspect syllabus links · Click to launch chapter'
          )}
        </span>
        <span className="font-mono text-[11px] text-[var(--chem)]">
          7 nodes · {EDGES.length} links
        </span>
      </div>
    </div>
  );
}
