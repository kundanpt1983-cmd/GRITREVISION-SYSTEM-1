import { useEffect, useMemo, useState } from 'react';
import { INORGANIC_SWITCHBOARD } from '../data/inorganicSwitchboard';
import { PHYSICAL_SWITCHBOARD } from '../data/physicalSwitchboard';
import { INORGANIC_CHAPTERS, SVG_GRAPHS } from '../data/questionBank';
import { REAGENT_SWITCHBOARD } from '../data/reagentSwitchboard';
import { buildSplashTiles } from '../utils/landingPosterLogic';

interface GritSplashLoaderProps {
  /** Full cinematic ~1.05s flip on first session visit or manual replay; instant minimal mode otherwise. */
  mode: 'full' | 'instant';
  onDone?: () => void;
}

export function GritSplashLoader({ mode, onDone }: GritSplashLoaderProps) {
  const tiles = useMemo(
    () =>
      buildSplashTiles({
        svgCount: Object.keys(SVG_GRAPHS).length,
        switchboardCount:
          REAGENT_SWITCHBOARD.length +
          INORGANIC_SWITCHBOARD.length +
          PHYSICAL_SWITCHBOARD.length,
        inorganicChapters: INORGANIC_CHAPTERS.length,
      }),
    []
  );

  const [flipped, setFlipped] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (mode !== 'full') return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setFlipped(true);
      const t = window.setTimeout(() => onDone?.(), 180);
      return () => window.clearTimeout(t);
    }

    const flipTimer = window.setTimeout(() => setFlipped(true), 90);
    const exitTimer = window.setTimeout(() => setExiting(true), 920);
    const doneTimer = window.setTimeout(() => onDone?.(), 1140);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        setExiting(true);
        window.setTimeout(() => onDone?.(), 140);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(flipTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mode, onDone]);

  const handleSkip = () => {
    if (mode !== 'full') return;
    setExiting(true);
    window.setTimeout(() => onDone?.(), 120);
  };

  if (mode === 'instant') {
    return (
      <div
        className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col items-center justify-center p-6 swiss-grid-bg"
        role="status"
        aria-label="Loading GRIT Chemistry workspace"
      >
        <div className="flex items-center gap-2">
          {tiles.map((tile) => (
            <div
              key={tile.id}
              className="w-11 h-12 border border-[var(--line)] bg-[var(--surface)] flex flex-col items-center justify-between p-1.5"
            >
              <span className="self-start font-mono text-[8px] leading-none text-[var(--muted)] tabular-nums">
                {tile.atomicNo}
              </span>
              <span className="font-display-swiss text-lg font-bold leading-none text-[var(--ink)]">
                {tile.symbol}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 w-48 h-[1px] bg-[var(--line)] overflow-hidden">
          <div className="h-full bg-[var(--sigt)] grit-splash-bar" />
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={handleSkip}
      role="status"
      aria-label="GRIT Chemistry splash screen. Press Escape or click to skip."
      className={`fixed inset-0 z-50 bg-[var(--paper)] text-[var(--ink)] flex flex-col items-center justify-center px-6 swiss-grid-bg select-none cursor-pointer transition-opacity duration-200 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Calibrated edge ticks */}
      <div className="w-full max-w-2xl flex flex-col items-center">
        <div className="grid grid-cols-4 gap-3 sm:gap-4 w-full max-w-[440px]">
          {tiles.map((tile) => (
            <div key={tile.id} className="grit-tile-scene aspect-[5/6]">
              <div
                className="grit-tile-inner"
                data-flipped={flipped ? 'true' : 'false'}
                style={{ transitionDelay: `${tile.delayMs}ms` }}
              >
                {/* Front Face: Element coordinate preview */}
                <div className="grit-tile-face border border-[var(--line)] bg-[var(--surface)] p-2.5 sm:p-3 flex flex-col justify-between">
                  <div className="flex items-center justify-between font-mono text-[9px] text-[var(--muted)] tabular-nums">
                    <span>{tile.atomicNo}</span>
                    <span>{tile.frontMeta}</span>
                  </div>
                  <div className="font-display-swiss text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--muted)]/75 text-center">
                    {tile.frontCode}
                  </div>
                  <div className="h-[2px] w-full bg-[var(--line)]" />
                </div>

                {/* Back Face: Decoded G-R-I-T letter */}
                <div className="grit-tile-face grit-tile-back border border-[var(--sigt)] bg-[var(--surface)] p-2.5 sm:p-3 flex flex-col justify-between">
                  <div className="flex items-center justify-between font-mono text-[9px] tabular-nums">
                    <span className="text-[var(--sigt)] font-semibold">{tile.atomicNo}</span>
                    <span className="text-[var(--muted)]">{tile.stat}</span>
                  </div>
                  <div className="font-display-swiss text-4xl sm:text-5xl font-bold leading-none text-[var(--ink)] text-center">
                    {tile.symbol}
                  </div>
                  <div className="font-mono text-[9px] text-[var(--ink-2)] text-center truncate">
                    {tile.label}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Calibrated hairline progress rule */}
        <div className="w-full max-w-[440px] mt-8 space-y-2.5">
          <div className="h-[2px] w-full bg-[var(--line)] overflow-hidden">
            <div className="h-full bg-[var(--sigt)] grit-splash-bar" />
          </div>
          <div className="flex items-center justify-between font-mono text-[10px] text-[var(--muted)] tabular-nums">
            <span>00</span>
            <span>25</span>
            <span>50</span>
            <span>75</span>
            <span>100%</span>
          </div>
        </div>

        <p className="mt-6 text-sm sm:text-[15px] font-medium tracking-tight text-[var(--ink-2)] text-center">
          Precision recall for JEE Chemistry.
        </p>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          className="mt-5 font-mono text-[11px] text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
        >
          Skip · Esc
        </button>
      </div>
    </div>
  );
}
