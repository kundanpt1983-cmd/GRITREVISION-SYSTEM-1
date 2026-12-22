import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  FlaskConical,
  Layers,
  Moon,
  Play,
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
import type { ChapterId, OwnerProfile, SubjectId } from '../types/grit';
import { playCue } from '../utils/audioCue';
import { getDisplayRedPen, MAX_SAFE_MARKS } from '../utils/gritLogic';
import { ChapterKnowledgeMap } from './ChapterKnowledgeMap';
import { ChemistryGraphSim } from './ChemistryGraphSim';
import { ChemText } from './ChemText';
import { HolographicCard } from './HolographicCard';
import { LandingMiniQuiz } from './LandingMiniQuiz';
import { MagneticButton } from './MagneticButton';
import { MathJaxPlayground } from './MathJaxPlayground';
import { StudentGuideVideo } from './StudentGuideVideo';

const LazyOrbitalHero3D = lazy(() =>
  import('./OrbitalHero3D').then((m) => ({ default: m.OrbitalHero3D }))
);

interface AuthScreenProps {
  owner: OwnerProfile;
  onGoogleSignIn: () => void;
  onContinueLocal: () => void;
  onOpenAbout: () => void;
  signingIn: boolean;
  authError: string | null;
  darkMode: boolean;
  onToggleDark: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
}

const MANTRAS = [
  'Ek galat sawaal aaj = exam hall mein +5 marks kal.',
  'Revision isn’t re-reading notes. It’s calm recall under pressure.',
  'Chhote daily sprints. Silent rank jumps.',
  'When the formula turns automatic, exam panic goes quiet.',
];

const SUBJECT_META: Record<
  SubjectId,
  {
    label: string;
    shortLabel: string;
    tagline: string;
    accentColor: string;
    highlights: string[];
  }
> = {
  physical: {
    label: 'Physical Chemistry',
    shortLabel: 'Physical',
    tagline: 'Laws, graphs, rate equations & numericals — built for speed without sign slips.',
    accentColor: 'var(--sigt)',
    highlights: ['Kinetics & Arrhenius', 'Thermo & Equilibrium', 'Solutions & Electrochem'],
  },
  inorganic: {
    label: 'Inorganic Chemistry',
    shortLabel: 'Inorganic',
    tagline: 'Exceptions, periodic trends, bonding shapes & CFT rules locked via rapid recall.',
    accentColor: 'var(--accent-warm)',
    highlights: ['Periodic & Bonding', 'd & f Block Redox', 'Coordination & p-Block'],
  },
  organic: {
    label: 'Organic Chemistry',
    shortLabel: 'Organic',
    tagline: 'Mechanisms, reagent selectivity, named reactions & stereo traps in one clean deck.',
    accentColor: 'var(--chem)',
    highlights: ['IUPAC, Isomerism & GOC', 'SN1/SN2 & Hydrocarbons', 'Carbonyls & Amines'],
  },
};

const JOURNEY_STEPS = [
  {
    day: 'Day 01',
    title: 'Map & Diagnose',
    body: 'Pick one chapter sprint and uncover the exact boxes where sign flips or reagent traps slip in.',
  },
  {
    day: 'Week 02',
    title: '2-Streak Weak Bank',
    body: 'Every mistake waits in your Weak Bank until you nail it twice in a row. No guessing, only clearance.',
  },
  {
    day: 'Mock Week',
    title: 'Blind Exam Calm',
    body: 'Switch to timed Blind Exam mode with +4/−1 grading, numericals, and a 25-second pace line.',
  },
  {
    day: 'Exam Day',
    title: 'Quiet Confidence',
    body: `Walk in with Red-Pen invariants, ${Object.keys(SVG_GRAPHS).length} diagrams, and 3 → 7 → 14 day spaced reviews locked in.`,
  },
];

const COMPARISON_ROWS = [
  {
    before: 'Re-reading 120-page PDFs and feeling “I know this” — then blanking on numericals & reagents',
    after: `Active recall across ${ALL_QUESTIONS.length + NUMERIC_QUESTIONS.length} MCQs & numericals with live MathJax rendering`,
  },
  {
    before: 'Repeating the exact same sign error, exception, or stereochemistry trap in every mock',
    after: '2-streak Weak Bank + Red-Pen sheet that catches each mistake once and locks in the fix',
  },
  {
    before: 'Lost progress whenever you switch phones, laptops, or browser tabs',
    after: 'Private Google cloud vault with automatic backups and offline PWA practice',
  },
  {
    before: 'Overwhelming countdown anxiety across 20 chapters with no daily finish line',
    after: `Calm daily question target, streak tracker, and visible marks map out of ${MAX_SAFE_MARKS}`,
  },
];

function isSafePhotoSrc(src: string): boolean {
  const trimmed = src.trim();
  return (
    /^https?:\/\//i.test(trimmed) ||
    /^data:image\/(jpeg|png|webp);base64,/i.test(trimmed)
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AuthScreen({
  owner,
  onGoogleSignIn,
  onContinueLocal,
  onOpenAbout,
  signingIn,
  authError,
  darkMode,
  onToggleDark,
  soundEnabled = true,
  onToggleSound,
}: AuthScreenProps) {
  const [mantraIdx, setMantraIdx] = useState(0);
  const [chapterSubject, setChapterSubject] = useState<'all' | SubjectId>('all');
  const [chapterSearch, setChapterSearch] = useState('');
  const [guideAutoPlaySignal, setGuideAutoPlaySignal] = useState(0);
  const [expandedCh, setExpandedCh] = useState<ChapterId | null>('kinetics');
  const [scrollPct, setScrollPct] = useState(0);
  const [ownerImgFailed, setOwnerImgFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const tick = () => playCue('tick', soundEnabled);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMantraIdx((i) => (i + 1) % MANTRAS.length);
    }, 4400);
    return () => window.clearInterval(id);
  }, []);

  // Smooth scroll progress bar (0..1)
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

  // Scroll-reveal observer for sections below the fold
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('.grit-reveal'));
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
      { threshold: 0.02, rootMargin: '0px 0px -12px 0px' }
    );
    targets.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    setOwnerImgFailed(false);
  }, [owner.photo]);

  const subjectCards = useMemo(() => {
    const groups: Array<{ id: SubjectId; chapters: typeof PHYSICAL_CHAPTERS }> = [
      { id: 'physical', chapters: PHYSICAL_CHAPTERS },
      { id: 'inorganic', chapters: INORGANIC_CHAPTERS },
      { id: 'organic', chapters: ORGANIC_CHAPTERS },
    ];
    return groups.map(({ id, chapters }) => {
      const chIds = new Set(chapters.map((c) => c.id));
      const qs = ALL_QUESTIONS.filter((q) => chIds.has(q.ch));
      const ntaCount = qs.filter((q) => q.style === 'nta').length;
      return {
        id,
        meta: SUBJECT_META[id],
        chapterCount: chapters.length,
        questionCount: qs.length,
        ntaCount,
        firstChapterId: chapters[0]?.id ?? 'kinetics',
      };
    });
  }, []);

  const chapterMeta = useMemo(() => {
    return CHAPTERS.map((ch) => {
      const qs = ALL_QUESTIONS.filter((q) => q.ch === ch.id);
      const ntaCount = qs.filter((q) => q.style === 'nta').length;
      const rapidCount = qs.length - ntaCount;
      const boxes = Array.from(new Set(qs.map((q) => q.box))).slice(0, 4);
      const sampleQ = qs.find((q) => q.redPen && q.redPen.length > 24) ?? qs[0];
      const sampleRule = sampleQ ? getDisplayRedPen(sampleQ) : '';
      const subj: SubjectId = ch.subject ?? 'physical';
      return { ch, subj, total: qs.length, ntaCount, rapidCount, boxes, sampleRule };
    });
  }, []);

  const visibleChapters = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    return chapterMeta.filter((item) => {
      if (chapterSubject !== 'all' && item.subj !== chapterSubject) return false;
      if (!q) return true;
      return (
        item.ch.name.toLowerCase().includes(q) ||
        item.ch.short.toLowerCase().includes(q) ||
        (item.ch.desc ?? '').toLowerCase().includes(q) ||
        item.boxes.some((b) => b.toLowerCase().includes(q)) ||
        item.sampleRule.toLowerCase().includes(q)
      );
    });
  }, [chapterMeta, chapterSubject, chapterSearch]);

  const totalCount = ALL_QUESTIONS.length + NUMERIC_QUESTIONS.length;
  const diagramCount = Object.keys(SVG_GRAPHS).length;
  const showOwnerImg = Boolean(owner.photo) && isSafePhotoSrc(owner.photo) && !ownerImgFailed;

  const watchGuide = () => {
    tick();
    document.getElementById('guide')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setGuideAutoPlaySignal((s) => s + 1);
  };

  const jumpToSubject = (subj: SubjectId) => {
    tick();
    setChapterSubject(subj);
    setChapterSearch('');
    const first = CHAPTERS.find((c) => (c.subject ?? 'physical') === subj);
    if (first) setExpandedCh(first.id);
    document.getElementById('chapters')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const jumpToChapter = (chId: ChapterId) => {
    tick();
    const ch = CHAPTERS.find((c) => c.id === chId);
    if (ch) setChapterSubject(ch.subject ?? 'physical');
    setExpandedCh(chId);
    document.getElementById('chapters')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderGoogleIcon = () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );

  return (
    <div
      ref={rootRef}
      className="min-h-screen text-[var(--ink)] flex flex-col relative overflow-x-clip"
    >
      {/* Precision Scroll Progress Hairline */}
      <div
        className="fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none bg-transparent"
        aria-hidden="true"
      >
        <div
          className="h-full bg-[var(--sigt)] scroll-progress-bar"
          style={{ transform: `scaleX(${scrollPct.toFixed(4)})` }}
        />
      </div>

      {/* Clean 3-Zone Sticky Header */}
      <header className="sticky top-0 z-30 w-full border-b border-[var(--line)]/85 bg-[var(--paper)]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="inline-flex items-baseline gap-2 whitespace-nowrap shrink-0 group"
          >
            <span className="font-serif-editorial text-xl font-semibold tracking-tight text-[var(--ink)]">
              GRIT
            </span>
            <span className="hidden sm:inline font-mono text-[11px] font-medium text-[var(--muted)] group-hover:text-[var(--ink-2)] transition">
              Chemistry CBT
            </span>
          </a>

          <nav
            aria-label="Landing sections"
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-[var(--muted)]"
          >
            <a href="#subjects" className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0">
              Subjects
            </a>
            <a href="#guide" className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0">
              Hinglish Guide
            </a>
            <a href="#labs" className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0">
              Labs
            </a>
            <a href="#knowledge-map" className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0">
              Concept Map
            </a>
            <a href="#chapters" className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0">
              Chapters
            </a>
            <button
              type="button"
              onClick={onOpenAbout}
              className="hover:text-[var(--ink)] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              About
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onToggleSound && (
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute tactile UI sounds' : 'Enable tactile UI sounds'}
                className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                tick();
                onToggleDark();
              }}
              aria-label={darkMode ? 'Switch to Light Lab theme' : 'Switch to Dark Precision theme'}
              className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onContinueLocal}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch Lab
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="relative z-10 flex-1">
        {/* 1. SPLIT 3D ORBITAL HERO */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-22 grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-12 items-center">
          <div className="min-w-0 lg:col-span-6 space-y-6">
            <div
              className="anim-fade-up inline-flex items-center gap-2 text-xs font-mono text-[var(--muted)] font-medium tracking-wide uppercase"
              style={{ animationDelay: '0.04s' }}
            >
              <FlaskConical className="w-3.5 h-3.5 text-[var(--sigt)] shrink-0" />
              <span>JEE Main &amp; Advanced · Full Chemistry Mind-Map CBT</span>
            </div>

            <h1
              className="anim-fade-up font-serif-editorial text-4xl sm:text-5xl lg:text-[52px] font-medium tracking-[-0.025em] leading-[1.06] text-[var(--ink)] text-balance"
              style={{ animationDelay: '0.12s' }}
            >
              Physical, Inorganic &amp; Organic Chemistry — rebuilt as a calm precision lab.
            </h1>

            <div
              className="anim-fade-up min-h-[2.6rem] sm:min-h-[2rem] flex items-center"
              style={{ animationDelay: '0.2s' }}
              aria-live="polite"
            >
              <p
                key={mantraIdx}
                className="anim-mantra font-serif-editorial italic text-base sm:text-[17px] text-[var(--ink-2)] leading-snug border-l-2 border-[var(--sigt)]/50 pl-3.5"
              >
                “{MANTRAS[mantraIdx]}”
              </p>
            </div>

            <p
              className="anim-fade-up text-sm sm:text-[15px] leading-relaxed text-[var(--muted)] max-w-xl"
              style={{ animationDelay: '0.26s' }}
            >
              Master all three branches with live 3D orbitals, draggable kinetics curves, offline MathJax equations, a 2-streak Weak Bank, and an AI Doubt Coach — synced privately to your Google account.
            </p>

            <div
              className="anim-fade-up flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 pt-1"
              style={{ animationDelay: '0.32s' }}
            >
              <MagneticButton
                type="button"
                onClick={onGoogleSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg text-sm font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 disabled:opacity-60 cursor-pointer shadow-sm"
              >
                {renderGoogleIcon()}
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </MagneticButton>

              <MagneticButton
                type="button"
                strength={0.12}
                onClick={onContinueLocal}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-lg text-sm font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--sigt)] cursor-pointer editorial-card"
              >
                <span>Practice Locally</span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--sigt)]" />
              </MagneticButton>

              <button
                type="button"
                onClick={watchGuide}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--sigt)] hover:underline cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Watch Hinglish Guide (1 min)</span>
              </button>
            </div>

            {authError && (
              <div
                role="alert"
                className="anim-view-enter rounded-lg border border-[var(--err-border)]/50 bg-[var(--err-tint)] px-4 py-2.5 text-xs text-[var(--err-text)]"
              >
                {authError}
              </div>
            )}

            <div
              className="anim-fade-up grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 border-t border-[var(--line)]"
              style={{ animationDelay: '0.4s' }}
            >
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-[var(--ink)]">
                  {totalCount}
                </div>
                <div className="text-[11px] text-[var(--muted)]">MCQs &amp; numericals</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-[var(--ink)]">
                  {CHAPTERS.length}
                </div>
                <div className="text-[11px] text-[var(--muted)]">Chapters (3 branches)</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-[var(--sigt)]">
                  {diagramCount}
                </div>
                <div className="text-[11px] text-[var(--muted)]">Diagrams &amp; graphs</div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-[var(--chem)]">
                  3→7→14
                </div>
                <div className="text-[11px] text-[var(--muted)]">Day spacing cycle</div>
              </div>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6 anim-fade-up" style={{ animationDelay: '0.22s' }}>
            <Suspense
              fallback={
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] w-full h-[340px] sm:h-[390px] lg:h-[440px] flex items-center justify-center editorial-card">
                  <div className="text-xs font-mono text-[var(--muted)]">Initializing 3D lab...</div>
                </div>
              }
            >
              <LazyOrbitalHero3D darkMode={darkMode} onPlayTick={tick} />
            </Suspense>
          </div>
        </section>

        {/* 2. THREE-BRANCH ARCHITECTURE OVERVIEW */}
        <section id="subjects" className="border-y border-[var(--line)] bg-[var(--surface-2)]/55 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 grit-reveal">
              <div className="max-w-2xl space-y-2">
                <div className="text-xs font-mono text-[var(--sigt)] font-semibold uppercase tracking-wide">
                  Complete Syllabus
                </div>
                <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)] text-balance">
                  Three branches of Chemistry. One calm revision system.
                </h2>
              </div>
              <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                {MAX_SAFE_MARKS} max safe marks mapped
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {subjectCards.map(({ id, meta, chapterCount, questionCount, ntaCount }, idx) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => jumpToSubject(id)}
                  style={{ transitionDelay: `${idx * 0.06}s` }}
                  className="grit-reveal editorial-card group text-left rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 flex flex-col justify-between gap-5 cursor-pointer hover:-translate-y-0.5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono text-[11px] font-semibold uppercase tracking-wide"
                        style={{ color: meta.accentColor }}
                      >
                        0{idx + 1} · {meta.shortLabel}
                      </span>
                      <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                        {chapterCount} ch
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="font-serif-editorial text-2xl font-medium text-[var(--ink)] tracking-tight">
                        {meta.label}
                      </h3>
                      <p className="text-xs sm:text-sm leading-relaxed text-[var(--muted)]">
                        {meta.tagline}
                      </p>
                    </div>

                    <ul className="space-y-1.5 pt-1">
                      {meta.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-2 text-xs text-[var(--ink-2)]"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.accentColor }}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-[var(--line)] flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[var(--muted)] tabular-nums">
                      {questionCount} MCQs · {ntaCount} NTA traps
                    </span>
                    <span
                      className="inline-flex items-center gap-1 font-semibold group-hover:translate-x-0.5 transition-transform"
                      style={{ color: meta.accentColor }}
                    >
                      Explore
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 2.5. HINGLISH STUDENT GUIDE VIDEO WALKTHROUGH */}
        <section id="guide" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-6 scroll-mt-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 grit-reveal">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-mono text-[var(--accent-warm)] font-semibold uppercase tracking-wide">
                Student Walkthrough · Hinglish
              </div>
              <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)] text-balance">
                Ek minute mein samjho GRIT kaise use karein — Hinglish mein.
              </h2>
            </div>
            <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
              Interactive tour · Voice + Captions (CC)
            </span>
          </div>

          <div className="grit-reveal">
            <StudentGuideVideo
              autoPlaySignal={guideAutoPlaySignal}
              onStartLab={onContinueLocal}
            />
          </div>
        </section>

        {/* 3. INTERACTIVE CHEMISTRY GRAPH SIMULATOR + LIVE MATHJAX PLAYGROUND */}
        <section id="labs" className="border-y border-[var(--line)] bg-[var(--surface-2)]/50 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-8">
            <div className="max-w-2xl space-y-2 grit-reveal">
              <div className="text-xs font-mono text-[var(--sigt)] font-semibold uppercase tracking-wide">
                Try the Instruments
              </div>
              <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)] text-balance">
                Drag live kinetics curves and typeset equations offline.
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
              <div className="min-w-0 grit-reveal">
                <ChemistryGraphSim onPlayTick={tick} />
              </div>
              <div className="min-w-0 grit-reveal" style={{ transitionDelay: '0.08s' }}>
                <MathJaxPlayground onPlayTick={tick} />
              </div>
            </div>
          </div>
        </section>

        {/* 4. INTERACTIVE CHAPTER KNOWLEDGE CONSTELLATION */}
        <section id="knowledge-map" className="border-y border-[var(--line)] bg-[var(--surface-2)]/50 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 grit-reveal">
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-[var(--chem)] font-semibold uppercase tracking-wide">
                  Connected Syllabus
                </div>
                <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)]">
                  How all {CHAPTERS.length} chapters feed into each other.
                </h2>
              </div>
              <span className="text-xs text-[var(--muted)]">
                Switch between Physical, Inorganic &amp; Organic · click any node to preview
              </span>
            </div>

            <div>
              <ChapterKnowledgeMap darkMode={darkMode} onSelectChapter={jumpToChapter} />
            </div>
          </div>
        </section>

        {/* 5. EXAM-NIGHT STORY + LIVE MINI-MCQ */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-5 grit-reveal">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--sigt)] font-semibold uppercase tracking-wide">
              <Clock className="w-3.5 h-3.5" />
              2:14 AM · Before the Mock
            </div>
            <h2 className="font-serif-editorial text-3xl sm:text-[34px] font-medium tracking-tight leading-[1.14] text-[var(--ink)] text-balance">
              Every student knows that quiet panic of flipping through notes you can’t recall.
            </h2>
            <div className="space-y-3 text-sm leading-relaxed text-[var(--ink-2)]">
              <p>
                You already watched the lectures. You underlined the formulas and named reactions. Yet when a graph twists or a sign flips inside an NTA statement, the mind freezes.
              </p>
              <p>
                GRIT turns every mind-map box into short, honest sprints where mistakes clear only after two right answers in a row.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 grit-reveal" style={{ transitionDelay: '0.08s' }}>
            <LandingMiniQuiz onStartFull={onContinueLocal} />
          </div>
        </section>

        {/* 6. BEFORE vs AFTER STUDY COMPARISON */}
        <section className="border-y border-[var(--line)] bg-[var(--surface-2)]/50">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-8">
            <div className="max-w-2xl space-y-2 grit-reveal">
              <div className="text-xs font-mono text-[var(--muted)] font-semibold uppercase tracking-wide">
                A Calmer Way to Revise
              </div>
              <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)] text-balance">
                Why passive notes feel busy, and active sprints feel light.
              </h2>
            </div>

            <div className="grit-reveal editorial-card rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
              <div className="hidden sm:grid grid-cols-2 border-b border-[var(--line)] bg-[var(--sidebar)]/70">
                <div className="px-5 py-3 text-xs font-semibold text-[var(--err-text)]">
                  Before · Scattered Revision
                </div>
                <div className="px-5 py-3 text-xs font-semibold text-[var(--ok-text)] border-l border-[var(--line)]">
                  With GRIT · Structured Recall
                </div>
              </div>
              <div className="divide-y divide-[var(--line)]">
                {COMPARISON_ROWS.map((row, idx) => (
                  <div key={idx} className="grid sm:grid-cols-2">
                    <div className="px-5 py-4 flex items-start gap-3 text-sm text-[var(--muted)]">
                      <X className="w-4 h-4 text-[var(--err-border)] shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{row.before}</span>
                    </div>
                    <div className="px-5 py-4 flex items-start gap-3 text-sm text-[var(--ink)] bg-[var(--ok-tint)]/40 sm:border-l border-t sm:border-t-0 border-[var(--line)]">
                      <Check className="w-4 h-4 text-[var(--ok-border)] shrink-0 mt-0.5" />
                      <span className="leading-relaxed font-medium">{row.after}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. HOLOGRAPHIC JOURNEY TIMELINE */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-10">
          <div className="max-w-2xl space-y-2 grit-reveal">
            <div className="text-xs font-mono text-[var(--sigt)] font-semibold uppercase tracking-wide">
              The Rhythm
            </div>
            <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)] text-balance">
              From Day 1 confusion to Exam Day quiet confidence.
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((step, idx) => (
              <HolographicCard
                key={step.day}
                className="grit-reveal editorial-card rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-semibold text-[var(--sigt)]">{step.day}</span>
                  <span className="text-[var(--muted)]">0{idx + 1}</span>
                </div>
                <h3 className="font-serif-editorial text-lg font-semibold text-[var(--ink)]">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-[var(--ink-2)]">
                  {step.body}
                </p>
              </HolographicCard>
            ))}
          </div>
        </section>

        {/* 8. FILTERABLE 20-CHAPTER EXPANDABLE DECK */}
        <section id="chapters" className="border-t border-[var(--line)] bg-[var(--surface-2)]/45 scroll-mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 space-y-6">
            <div className="flex flex-col gap-4 grit-reveal">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-[var(--muted)] font-semibold uppercase tracking-wide">
                    Peek Inside the Deck
                  </div>
                  <h2 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)]">
                    Explore all {CHAPTERS.length} Chemistry chapters.
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="tablist"
                    aria-label="Filter chapters by branch"
                    className="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5"
                  >
                    {(
                      [
                        { id: 'all', label: `All (${CHAPTERS.length})` },
                        { id: 'physical', label: `Physical (${PHYSICAL_CHAPTERS.length})` },
                        { id: 'inorganic', label: `Inorganic (${INORGANIC_CHAPTERS.length})` },
                        { id: 'organic', label: `Organic (${ORGANIC_CHAPTERS.length})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={chapterSubject === tab.id}
                        onClick={() => {
                          tick();
                          setChapterSubject(tab.id);
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                          chapterSubject === tab.id
                            ? 'bg-[var(--ink)] text-[var(--paper)]'
                            : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label className="relative flex-1 max-w-md">
                  <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={chapterSearch}
                    onChange={(e) => setChapterSearch(e.target.value)}
                    placeholder='Search chapter or topic (e.g. GOC, Nernst, p-Block, Aldol)...'
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs sm:text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--sigt)] transition"
                  />
                </label>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--muted)] tabular-nums">
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Showing {visibleChapters.length} of {CHAPTERS.length} · click any row to preview
                  </span>
                </span>
              </div>
            </div>

            <div className="grit-reveal editorial-card rounded-2xl border border-[var(--line)] bg-[var(--surface)] divide-y divide-[var(--line)] overflow-hidden">
              {visibleChapters.length === 0 && (
                <div className="px-6 py-10 text-center space-y-2">
                  <p className="text-sm font-medium text-[var(--ink)]">
                    No chapters match “{chapterSearch}”.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setChapterSearch('');
                      setChapterSubject('all');
                    }}
                    className="text-xs font-semibold text-[var(--sigt)] hover:underline cursor-pointer"
                  >
                    Reset search &amp; filters
                  </button>
                </div>
              )}
              {visibleChapters.map(({ ch, subj, total, ntaCount, rapidCount, boxes, sampleRule }, idx) => {
                const isOpen = expandedCh === ch.id;
                const subjMeta = SUBJECT_META[subj];
                return (
                  <div key={ch.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        tick();
                        setExpandedCh(isOpen ? null : ch.id);
                      }}
                      className="w-full px-4 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--sidebar)]/65 transition cursor-pointer"
                    >
                      <div className="min-w-0 flex items-center gap-3.5">
                        <span className="font-mono text-xs text-[var(--muted)] tabular-nums w-6 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: subjMeta.accentColor }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <span className="text-sm sm:text-base font-semibold text-[var(--ink)]">
                            {ch.name}
                          </span>
                          <span className="hidden sm:inline ml-2.5 text-[11px] font-mono text-[var(--muted)]">
                            {subjMeta.shortLabel}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="hidden sm:inline font-mono text-xs text-[var(--muted)] tabular-nums">
                          {total} Qs · {ch.dur}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--muted)] transition-transform duration-300 ${
                            isOpen ? 'rotate-180 text-[var(--ink)]' : ''
                          }`}
                        />
                      </div>
                    </button>

                    <div className="accordion-panel" data-open={isOpen ? 'true' : 'false'}>
                      <div className="accordion-inner">
                        <div className="px-4 sm:px-6 pb-5 pt-1 pl-12 sm:pl-16 space-y-3 bg-[var(--sidebar)]/40 border-t border-[var(--line)]/60">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[var(--muted)] tabular-nums pt-2">
                            <span style={{ color: subjMeta.accentColor }} className="font-semibold">
                              {subjMeta.label}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{rapidCount} Rapid 1-Liners</span>
                            <span aria-hidden="true">·</span>
                            <span>{ntaCount} NTA Traps</span>
                            <span aria-hidden="true">·</span>
                            <span>{ch.dur} lecture map</span>
                          </div>

                          {ch.desc && (
                            <p className="text-xs text-[var(--ink-2)] leading-relaxed">{ch.desc}</p>
                          )}

                          {boxes.length > 0 && (
                            <div className="text-xs text-[var(--ink-2)] leading-relaxed">
                              <span className="font-semibold text-[var(--ink)]">Sample boxes: </span>
                              {boxes.join(' · ')}
                            </div>
                          )}

                          {sampleRule && (
                            <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--ink-2)] leading-relaxed">
                              <span className="font-mono text-[10px] font-semibold text-[var(--sigt)] mr-2">
                                Red-Pen Trap ·
                              </span>
                              <ChemText text={sampleRule} />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 9. CREATOR TRUST STRIP + FINAL CALL TO ACTION */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 lg:py-22 space-y-8">
          <HolographicCard className="grit-reveal editorial-card rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                {showOwnerImg ? (
                  <img
                    src={owner.photo}
                    alt={owner.name}
                    referrerPolicy="no-referrer"
                    onError={() => setOwnerImgFailed(true)}
                    className="w-14 h-14 rounded-xl object-cover border border-[var(--line)] shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-center font-serif-editorial text-xl font-semibold text-[var(--ink)] shrink-0">
                    {getInitials(owner.name)}
                  </div>
                )}
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[11px] font-mono text-[var(--sigt)] font-semibold uppercase tracking-wide">
                    Built for Real Revision
                  </div>
                  <div className="font-serif-editorial text-lg font-semibold text-[var(--ink)] truncate">
                    {owner.name}
                  </div>
                  <p className="text-xs text-[var(--muted)] truncate">
                    {owner.role || 'Creator · GRIT Chemistry CBT'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenAbout}
                className="btn-tactile inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--sigt)] shrink-0 cursor-pointer"
              >
                <span>Read the Story</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </HolographicCard>

          <div className="grit-reveal editorial-card text-center rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-6 py-14 space-y-5">
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[var(--ink)] text-balance">
              Ready to turn panic into quiet recall?
            </h2>
            <p className="text-sm text-[var(--muted)] max-w-lg mx-auto leading-relaxed">
              Start a 10-minute sprint right now across Physical, Inorganic, or Organic Chemistry. Press{' '}
              <kbd className="font-mono text-[11px] px-1.5 py-0.5 rounded border border-[var(--line)] bg-[var(--paper)]">
                Ctrl+K
              </kbd>{' '}
              inside the lab to jump anywhere in milliseconds.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <MagneticButton
                type="button"
                onClick={onGoogleSignIn}
                disabled={signingIn}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg text-sm font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {renderGoogleIcon()}
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </MagneticButton>
              <MagneticButton
                type="button"
                strength={0.12}
                onClick={onContinueLocal}
                className="inline-flex items-center justify-center px-5 py-3 rounded-lg text-sm font-semibold border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--sigt)] cursor-pointer"
              >
                Try Locally First
              </MagneticButton>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-[var(--line)] bg-[var(--sidebar)]/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--muted)]">
          <div className="flex items-center gap-2.5">
            <span className="font-serif-editorial text-base font-semibold text-[var(--ink)]">
              GRIT
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {CHAPTERS.length} Chapters · {totalCount} Questions · Offline-Ready PWA
            </span>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5 font-medium">
            <a href="#subjects" className="hover:text-[var(--ink)] transition">
              Subjects
            </a>
            <a href="#guide" className="hover:text-[var(--ink)] transition">
              Hinglish Guide
            </a>
            <a href="#labs" className="hover:text-[var(--ink)] transition">
              Labs
            </a>
            <a href="#knowledge-map" className="hover:text-[var(--ink)] transition">
              Concept Map
            </a>
            <a href="#chapters" className="hover:text-[var(--ink)] transition">
              Chapters
            </a>
            <button
              type="button"
              onClick={onOpenAbout}
              className="hover:text-[var(--ink)] transition cursor-pointer"
            >
              About
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
