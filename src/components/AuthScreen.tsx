import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Mail,
  Moon,
  Play,
  RotateCcw,
  Search,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { NUMERIC_QUESTIONS } from '../data/numericQuestions';
import {
  ALL_QUESTIONS,
  CHAPTERS,
  INORGANIC_CHAPTERS,
  ORGANIC_CHAPTERS,
  PHYSICAL_CHAPTERS,
  SVG_GRAPHS,
} from '../data/questionBank';
import type { OwnerProfile, SubjectId } from '../types/grit';
import { playCue } from '../utils/audioCue';
import {
  buildLandingChapterRows,
  filterAndSortLandingChapters,
  type LandingChapterSort,
} from '../utils/landingPosterLogic';
import { ArsenalPreviewPanel } from './ArsenalPreviewPanel';
import { ChapterPolarRadar } from './ChapterPolarRadar';
import { GritLogoMark } from './GritLogoMark';
import { LandingMiniQuiz } from './LandingMiniQuiz';
import { ReactionTicker } from './ReactionTicker';
import { StudentGuideVideo } from './StudentGuideVideo';

interface AuthScreenProps {
  owner: OwnerProfile;
  onGoogleSignIn: () => void;
  onContinueLocal: () => void;
  onOpenAbout: () => void;
  onReplayIntro?: () => void;
  signingIn: boolean;
  authError: string | null;
  darkMode: boolean;
  onToggleDark: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  localDemoEnabled?: boolean;
}

function useCountUp(target: number, durationMs = 650): number {
  const [val, setVal] = useState(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVal(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(target * eased));
      if (t < 1) raf = window.requestAnimationFrame(tick);
    };
    setVal(0);
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [target, durationMs]);

  return val;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="currentColor"
        d="M21.35 11.1H12v2.9h5.35c-.23 1.4-1.6 4.1-5.35 4.1-3.22 0-5.85-2.66-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.65 14.55 2.7 12 2.7 6.86 2.7 2.7 6.86 2.7 12s4.16 9.3 9.3 9.3c5.37 0 8.93-3.77 8.93-9.08 0-.61-.07-1.08-.15-1.52z"
      />
    </svg>
  );
}

export function AuthScreen({
  owner,
  onGoogleSignIn,
  onContinueLocal,
  onOpenAbout,
  onReplayIntro,
  signingIn,
  authError,
  darkMode,
  onToggleDark,
  soundEnabled = true,
  onToggleSound,
  localDemoEnabled = true,
}: AuthScreenProps) {
  const [branchFilter, setBranchFilter] = useState<'all' | SubjectId>('all');
  const [chapterQuery, setChapterQuery] = useState('');
  const [chapterSort, setChapterSort] = useState<LandingChapterSort>('curriculum');
  const [tickerPaused, setTickerPaused] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const totalChapters = CHAPTERS.length;
  const totalMcqs = ALL_QUESTIONS.length;
  const totalNumeric = NUMERIC_QUESTIONS.length;
  const totalSvgs = Object.keys(SVG_GRAPHS).length;
  const totalItems = totalMcqs + totalNumeric;

  const animCh = useCountUp(totalChapters, 550);
  const animMcq = useCountUp(totalMcqs, 700);
  const animSvg = useCountUp(totalSvgs, 600);

  const allChapterRows = useMemo(
    () => buildLandingChapterRows(CHAPTERS, ALL_QUESTIONS, SVG_GRAPHS),
    []
  );

  const visibleChapters = useMemo(
    () => filterAndSortLandingChapters(allChapterRows, branchFilter, chapterQuery, chapterSort),
    [allChapterRows, branchFilter, chapterQuery, chapterSort]
  );

  // Scroll-progress vernier scale
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        setScrollPct(Math.max(0, Math.min(1, window.scrollY / max)));
        raf = 0;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  // Dramatic staggered scroll reveals
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('.swiss-reveal'));
    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    );
    targets.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  // Power-user keyboard shortcuts (G = Google, L = Local Demo, Space = Pause ticker)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showGuideModal) {
        if (e.key === 'Escape') setShowGuideModal(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'g' && !signingIn) {
        e.preventDefault();
        onGoogleSignIn();
      } else if (k === 'l') {
        e.preventDefault();
        onContinueLocal();
      } else if (e.key === ' ' && tag !== 'button' && tag !== 'a') {
        e.preventDefault();
        setTickerPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onContinueLocal, onGoogleSignIn, showGuideModal, signingIn]);

  const jumpToSyllabus = (branch: SubjectId) => {
    setBranchFilter(branch);
    setChapterQuery('');
    document.getElementById('syllabus')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleToggleSound = () => {
    if (!onToggleSound) return;
    onToggleSound();
    if (!soundEnabled) playCue('tick', true);
  };

  const ownerName = owner.name?.trim() || 'Kundan';
  const ownerRole = owner.role?.trim() || 'Creator & Educator · GRIT Chemistry';
  const rawBio = owner.bio?.trim() || '';
  const ownerBio =
    !rawBio || /last-minute Physical Chemistry revision/i.test(rawBio)
      ? 'Built GRIT to make last-minute Physical, Inorganic & Organic Chemistry revision fast, structured, and distraction-free — turning dense mind-map lectures into crisp active recall.'
      : rawBio;
  const rawStory = owner.storyMethod?.trim() || '';
  const ownerStory =
    !rawStory || /\b7 chapters\b|\b27 custom graphs\b/i.test(rawStory)
      ? `All ${totalChapters} chapters (${PHYSICAL_CHAPTERS.length} Physical, ${INORGANIC_CHAPTERS.length} Inorganic, ${ORGANIC_CHAPTERS.length} Organic) pair rapid checks with multi-statement NTA traps, ${totalSvgs} SVG diagrams, first-principles solutions, and a 2-streak Weak Bank.`
      : rawStory;

  return (
    <div ref={rootRef} className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col overflow-x-clip">
      {/* Vernier Scroll Progress Hairline */}
      <div className="fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none" aria-hidden="true">
        <div
          className="h-full bg-[var(--sigt)] origin-left"
          style={{ transform: `scaleX(${scrollPct.toFixed(4)})` }}
        />
      </div>

      {/* Strict 3-Zone Swiss Top Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]/92 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark + geometric mark */}
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <GritLogoMark size={26} />
            <span className="font-display-swiss text-lg font-bold tracking-[-0.03em] text-[var(--ink)]">
              GRIT
            </span>
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-8 text-xs font-medium text-[var(--muted)]"
          >
            <a href="#diagnostic" className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0">
              Diagnostic
            </a>
            <a href="#arsenal" className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0">
              Arsenal
            </a>
            <a href="#syllabus" className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0">
              Syllabus
            </a>
            <a href="#mentor" className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0">
              Mentor
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={signingIn}
            className="px-4 py-2 bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            {signingIn ? 'Connecting…' : 'Sign in'}
          </button>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* ═══ BAND 1: SINGLE-VIEWPORT SWISS EDITORIAL POSTER HERO ═══ */}
        <section className="relative min-h-[calc(100svh-4rem)] flex flex-col justify-between swiss-grid-bg">
          {/* Subtle Architectural Corner Crosshairs */}
          <span
            aria-hidden="true"
            className="hidden lg:block absolute top-6 left-8 font-mono text-xs text-[var(--marker)] select-none"
          >
            +
          </span>
          <span
            aria-hidden="true"
            className="hidden lg:block absolute top-6 right-8 font-mono text-xs text-[var(--marker)] select-none"
          >
            +
          </span>

          <div className="max-w-7xl w-full mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-8 flex-1 flex flex-col justify-center gap-8 sm:gap-10">
            {/* Quiet unboxed kicker */}
            <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[var(--muted)]">
              <span>JEE Advanced &amp; Main Chemistry · Physical · Inorganic · Organic</span>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={onToggleDark}
                  aria-label={darkMode ? 'Switch to Daylight Swiss theme' : 'Switch to Midnight Obsidian theme'}
                  className="inline-flex items-center gap-1.5 hover:text-[var(--ink)] transition cursor-pointer whitespace-nowrap"
                >
                  {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  <span>{darkMode ? 'Daylight' : 'Obsidian'}</span>
                </button>
                {onToggleSound && (
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    aria-label={soundEnabled ? 'Mute sound cues' : 'Enable sound cues'}
                    className="hover:text-[var(--ink)] transition cursor-pointer"
                  >
                    {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>

            {/* Oversized Poster Headline */}
            <div className="space-y-6 max-w-5xl">
              <h1
                className="font-display-swiss font-bold tracking-[-0.042em] leading-[0.95] text-[var(--ink)] text-balance"
                style={{ fontSize: 'clamp(2.85rem, 7.2vw, 6.1rem)' }}
              >
                Chemistry, drilled to <span className="text-[var(--sigt)]">zero</span> guesswork.
              </h1>

              <p className="text-base sm:text-lg leading-relaxed text-[var(--ink-2)] max-w-2xl">
                Precision active recall across all {totalChapters} JEE chapters — every reagent inversion, periodic anomaly, and graph trap trained under calm +4/−1 exam pressure.
              </p>
            </div>

            {/* Single Primary Action + Secondary Text Action */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={signingIn}
                  className="btn-tactile min-h-[48px] px-6 py-3 bg-[var(--sigt)] text-[var(--paper)] text-sm font-semibold inline-flex items-center gap-2.5 hover:opacity-92 disabled:opacity-60 transition cursor-pointer whitespace-nowrap"
                >
                  <GoogleMark />
                  <span>{signingIn ? 'Signing in…' : 'Sign in with Google'}</span>
                </button>

                {localDemoEnabled && (
                  <button
                    type="button"
                    onClick={onContinueLocal}
                    className="group min-h-[48px] inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)] hover:text-[var(--sigt)] transition cursor-pointer whitespace-nowrap"
                  >
                    <span className="border-b border-[var(--line)] group-hover:border-[var(--sigt)] pb-0.5">
                      Launch Local Demo
                    </span>
                    <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </button>
                )}
              </div>

              {authError && (
                <div
                  role="alert"
                  className="max-w-lg border border-[var(--err-border)]/50 bg-[var(--err-tint)] px-4 py-2.5 text-xs text-[var(--err-text)]"
                >
                  {authError}
                </div>
              )}

              <div className="hidden sm:flex items-center gap-4 font-mono text-[11px] text-[var(--muted)]">
                <span>Press G for Google</span>
                {localDemoEnabled && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>L for Local Demo</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>Space to pause ticker</span>
              </div>
            </div>

            {/* Verified Live Datum Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-8 border-t border-[var(--line)] font-mono tabular-nums">
              <div>
                <div className="font-display-swiss text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)]">
                  {animCh}
                </div>
                <div className="text-xs text-[var(--muted)] mt-1">
                  Chapters · {PHYSICAL_CHAPTERS.length}P · {INORGANIC_CHAPTERS.length}I · {ORGANIC_CHAPTERS.length}O
                </div>
              </div>
              <div>
                <div className="font-display-swiss text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)]">
                  {animMcq.toLocaleString()}
                </div>
                <div className="text-xs text-[var(--muted)] mt-1">
                  MCQs + {totalNumeric} numericals
                </div>
              </div>
              <div>
                <div className="font-display-swiss text-3xl sm:text-4xl font-bold tracking-tight text-[var(--sigt)]">
                  {animSvg}
                </div>
                <div className="text-xs text-[var(--muted)] mt-1">
                  Interactive SVG diagrams
                </div>
              </div>
              <div>
                <div className="font-display-swiss text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)]">
                  +4 / −1
                </div>
                <div className="text-xs text-[var(--muted)] mt-1">
                  2-streak Weak Bank lock
                </div>
              </div>
            </div>
          </div>

          {/* Bottom-Anchored Interactive Kinetic Reaction Ticker */}
          <ReactionTicker
            paused={tickerPaused}
            onTogglePause={() => setTickerPaused((p) => !p)}
            onJumpBranch={jumpToSyllabus}
          />
        </section>

        {/* ═══ BAND 2: LIVE DIAGNOSTIC SPREAD (MINI-QUIZ + 23-CH RADAR) ═══ */}
        <section
          id="diagnostic"
          className="border-t border-[var(--line)] bg-[var(--paper)] py-16 sm:py-20 scroll-mt-16"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
            <div className="swiss-reveal flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
              <div className="space-y-2">
                <div className="font-mono text-xs text-[var(--muted)]">01. Diagnostic</div>
                <h2 className="font-display-swiss text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)] text-balance">
                  Prove recall before you sign in.
                </h2>
              </div>
              <p className="text-sm text-[var(--muted)] max-w-md leading-relaxed">
                Attempt a paced trap question on the left or inspect all {totalChapters} chapters mapped by question density on the right.
              </p>
            </div>

            <div className="swiss-reveal grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-7 flex flex-col">
                <LandingMiniQuiz onStartFull={onContinueLocal} />
              </div>
              <div className="lg:col-span-5 flex flex-col">
                <ChapterPolarRadar
                  onSelectBranch={jumpToSyllabus}
                  onStartLocal={onContinueLocal}
                />
              </div>
            </div>
          </div>
        </section>

        {/* ═══ BAND 3: ARSENAL PREVIEWS + SORTABLE 23-CHAPTER INDEX ═══ */}
        <section
          id="arsenal"
          className="border-t border-[var(--line)] bg-[var(--surface-2)]/35 py-16 sm:py-20 scroll-mt-16"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-14">
            {/* Live Inline Arsenal Preview */}
            <div className="space-y-6 swiss-reveal">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2">
                  <div className="font-mono text-xs text-[var(--muted)]">02. Instruments</div>
                  <h2 className="font-display-swiss text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
                    Switchboards, Ordering Lab &amp; Last-48-Hr Bundle.
                  </h2>
                </div>
                <p className="text-sm text-[var(--muted)] max-w-sm">
                  Switch tabs to test each tool live before entering the full workspace.
                </p>
              </div>
              <ArsenalPreviewPanel onStartLocal={onContinueLocal} />
            </div>

            {/* Sortable 23-Chapter Hairline Index */}
            <div id="syllabus" className="space-y-6 scroll-mt-20 swiss-reveal">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
                <div className="space-y-2">
                  <div className="font-mono text-xs text-[var(--muted)]">03. Syllabus Index</div>
                  <h2 className="font-display-swiss text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)]">
                    All {totalChapters} chapters. Zero gaps.
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Branch filter buttons */}
                  <div
                    role="tablist"
                    aria-label="Filter syllabus by branch"
                    className="inline-flex items-center border border-[var(--line)] bg-[var(--surface)] p-0.5"
                  >
                    {(
                      [
                        ['all', `All ${totalChapters}`],
                        ['physical', `Physical ${PHYSICAL_CHAPTERS.length}`],
                        ['inorganic', `Inorganic ${INORGANIC_CHAPTERS.length}`],
                        ['organic', `Organic ${ORGANIC_CHAPTERS.length}`],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={branchFilter === id}
                        onClick={() => setBranchFilter(id)}
                        className={`px-3 py-1.5 text-xs font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                          branchFilter === id
                            ? 'bg-[var(--ink)] text-[var(--paper)]'
                            : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Sort selector */}
                  <select
                    value={chapterSort}
                    onChange={(e) => setChapterSort(e.target.value as LandingChapterSort)}
                    aria-label="Sort chapters"
                    className="h-9 px-3 border border-[var(--line)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] focus:outline-none focus:border-[var(--sigt)] cursor-pointer"
                  >
                    <option value="curriculum">Sort: Curriculum</option>
                    <option value="traps">Sort: Most NTA Traps</option>
                    <option value="diagrams">Sort: Most Diagrams</option>
                  </select>

                  {/* Search */}
                  <label className="relative flex items-center">
                    <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 pointer-events-none" />
                    <input
                      type="search"
                      value={chapterQuery}
                      onChange={(e) => setChapterQuery(e.target.value)}
                      placeholder="Filter chapter…"
                      className="h-9 w-44 pl-8 pr-3 border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--sigt)]"
                    />
                  </label>
                </div>
              </div>

              {/* Clean Hairline Table */}
              <div className="border-t border-[var(--line)] bg-[var(--surface)]">
                <div className="hidden md:grid grid-cols-12 px-5 py-2.5 border-b border-[var(--line)] font-mono text-[11px] text-[var(--muted)]">
                  <div className="col-span-1">No.</div>
                  <div className="col-span-5">Chapter</div>
                  <div className="col-span-2">Branch</div>
                  <div className="col-span-1 text-right">MCQs</div>
                  <div className="col-span-1 text-right">Traps</div>
                  <div className="col-span-2 text-right">Diagrams</div>
                </div>
                <div className="divide-y divide-[var(--line)]">
                  {visibleChapters.map((row) => (
                    <button
                      key={row.ch.id}
                      type="button"
                      onClick={onContinueLocal}
                      className="w-full px-4 sm:px-5 py-3.5 grid grid-cols-12 items-center gap-2 text-left hover:bg-[var(--surface-2)] transition cursor-pointer group"
                    >
                      <span className="col-span-2 md:col-span-1 font-mono text-xs text-[var(--muted)] tabular-nums">
                        {String(row.index).padStart(2, '0')}
                      </span>
                      <span className="col-span-7 md:col-span-5 text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--sigt)] transition truncate">
                        {row.ch.name}
                      </span>
                      <span className="hidden md:block md:col-span-2 font-mono text-xs capitalize text-[var(--muted)]">
                        {row.subject}
                      </span>
                      <span className="col-span-3 md:col-span-1 text-right font-mono text-xs text-[var(--ink)] tabular-nums">
                        {row.mcqs}
                      </span>
                      <span className="hidden md:block md:col-span-1 text-right font-mono text-xs text-[var(--muted)] tabular-nums">
                        {row.ntaTraps}
                      </span>
                      <span className="hidden md:flex md:col-span-2 items-center justify-end gap-2 font-mono text-xs tabular-nums">
                        <span className={row.svgs > 0 ? 'text-[var(--sigt)] font-medium' : 'text-[var(--muted)]'}>
                          {row.svgs > 0 ? `${row.svgs} SVG` : '—'}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--muted)] group-hover:text-[var(--sigt)] transition" />
                      </span>
                    </button>
                  ))}
                  {visibleChapters.length === 0 && (
                    <div className="py-10 text-center text-sm text-[var(--muted)]">
                      No chapters match &ldquo;{chapterQuery}&rdquo;.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══ BAND 4: MENTOR COLOPHON ═══ */}
        <section
          id="mentor"
          className="border-t border-[var(--line)] bg-[var(--paper)] py-16 sm:py-20 scroll-mt-16"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 swiss-reveal grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="font-mono text-xs text-[var(--muted)]">04. Mentor</div>
              <h2 className="font-display-swiss text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[var(--ink)] text-balance">
                Built around the exam hall, not bloated slide decks.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--ink-2)] max-w-2xl">
                {ownerBio}
              </p>
              <p className="text-sm leading-relaxed text-[var(--muted)] max-w-2xl">
                {ownerStory}
              </p>
              <div className="flex flex-wrap items-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={onOpenAbout}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sigt)] hover:underline cursor-pointer"
                >
                  <span>Read educator profile</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(true)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current text-[var(--sigt)]" />
                  <span>Watch 60s Hinglish guide</span>
                </button>
                {owner.email && (
                  <a
                    href={`mailto:${owner.email}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{owner.email}</span>
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[var(--line)] pt-8 lg:pt-0 lg:pl-10 space-y-6">
              <div className="space-y-1">
                <div className="font-display-swiss text-2xl font-bold text-[var(--ink)]">
                  {ownerName}
                </div>
                <div className="font-mono text-xs text-[var(--muted)]">{ownerRole}</div>
              </div>
              <p className="text-sm leading-relaxed text-[var(--ink-2)]">
                {owner.contactNote || 'Open for chapter requests, errata reports, and batch mentorship.'}
              </p>
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={signingIn}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
              >
                {signingIn ? 'Connecting…' : 'Start Free with Google'}
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--muted)]">
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            <span className="font-display-swiss font-bold text-[var(--ink)] text-sm">GRIT</span>
            <span aria-hidden="true">·</span>
            <span>{totalChapters} chapters</span>
            <span aria-hidden="true">·</span>
            <span>{totalItems.toLocaleString()} items</span>
            <span aria-hidden="true">·</span>
            <span>{totalSvgs} diagrams</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium">
            {onReplayIntro && (
              <button
                type="button"
                onClick={onReplayIntro}
                className="inline-flex items-center gap-1.5 hover:text-[var(--ink)] transition cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Replay intro</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleDark}
              className="hover:text-[var(--ink)] transition cursor-pointer whitespace-nowrap"
            >
              {darkMode ? 'Daylight theme' : 'Obsidian theme'}
            </button>
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="hover:text-[var(--ink)] transition cursor-pointer whitespace-nowrap"
            >
              Hinglish guide
            </button>
            <button
              type="button"
              onClick={onContinueLocal}
              className="hover:text-[var(--sigt)] transition cursor-pointer whitespace-nowrap"
            >
              Local demo
            </button>
          </div>
        </div>
      </footer>

      {/* On-demand Hinglish Guide Video Modal */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          onClick={() => setShowGuideModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="GRIT Student Guide in Hinglish"
        >
          <div
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              aria-label="Close guide video"
              className="sr-only"
            >
              <X className="w-4 h-4" />
            </button>
            <StudentGuideVideo
              autoPlaySignal={1}
              onClose={() => setShowGuideModal(false)}
              onStartLab={() => {
                setShowGuideModal(false);
                onContinueLocal();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
