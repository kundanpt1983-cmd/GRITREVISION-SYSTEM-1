import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Mail,
  Moon,
  Play,
  Search,
  Sun,
  Volume2,
  VolumeX,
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
import { GritLogoMark } from './GritLogoMark';
import { LandingMiniQuiz } from './LandingMiniQuiz';
import { NieraEcosystemHub } from './NieraEcosystemHub';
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

const ECOSYSTEM_STRIP = [
  '8 Physical Chapters',
  '6 Inorganic Chapters',
  '9 Organic Chapters',
  '51 SVG Diagrams',
  '3 Switchboards',
  'Color Matcher Lab',
];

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
  const [showGuideModal, setShowGuideModal] = useState(false);

  const totalChapters = CHAPTERS.length;
  const totalMcqs = ALL_QUESTIONS.length;
  const totalNumeric = NUMERIC_QUESTIONS.length;
  const totalItems = totalMcqs + totalNumeric;
  const totalSvgs = Object.keys(SVG_GRAPHS).length;

  const chapterCounts = useMemo(() => {
    const map = new Map<string, { mcqs: number; svgs: number }>();
    for (const ch of CHAPTERS) {
      const qs = ALL_QUESTIONS.filter((q) => q.ch === ch.id);
      const svgs = qs.filter((q) => q.svg && SVG_GRAPHS[q.svg]).length;
      map.set(ch.id, { mcqs: qs.length, svgs });
    }
    return map;
  }, []);

  const filteredChapters = useMemo(() => {
    const q = chapterQuery.trim().toLowerCase();
    return CHAPTERS.filter((ch) => {
      const subj = (ch.subject ?? 'physical') as SubjectId;
      if (branchFilter !== 'all' && subj !== branchFilter) return false;
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.short.toLowerCase().includes(q) ||
        ch.id.toLowerCase().includes(q)
      );
    });
  }, [branchFilter, chapterQuery]);

  const handleToggleSound = () => {
    if (!onToggleSound) return;
    onToggleSound();
    if (!soundEnabled) playCue('tick', true);
  };

  const ownerName = owner.name?.trim() || 'Kundan';
  const ownerRole = owner.role?.trim() || 'Creator & Educator · GRIT Chemistry';
  const ownerBio =
    owner.bio?.trim() ||
    'Built GRIT to turn dense JEE Chemistry mind maps into calm, distraction-free active recall.';

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col overflow-x-clip">
      {/* ─── Clean Centered Nav Bar (exact niera.in style) ────────────────── */}
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="inline-flex items-center gap-2.5 shrink-0">
            <GritLogoMark size={30} />
            <span className="text-lg font-extrabold tracking-tight text-[var(--ink)]">
              grit
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--ink-2)]">
            <a href="#ecosystem" className="hover:text-[var(--sigt)] transition">
              Ecosystem
            </a>
            <a href="#diagnostic" className="hover:text-[var(--sigt)] transition">
              Try Quiz
            </a>
            <a href="#syllabus" className="hover:text-[var(--sigt)] transition">
              Syllabus
            </a>
            <a href="#mentor" className="hover:text-[var(--sigt)] transition">
              Founder
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleSound && (
              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
                className="p-2 rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            {localDemoEnabled && (
              <button
                type="button"
                onClick={onContinueLocal}
                className="hidden sm:inline-flex items-center px-4 py-2 rounded-full border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
              >
                Open Demo
              </button>
            )}
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={signingIn}
              className="inline-flex items-center px-4 py-2 rounded-full bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
            >
              {signingIn ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* ─── Centered Airy Hero (exact niera.in aesthetic) ────────────────── */}
        <section className="relative bg-gradient-to-b from-[var(--bg)] via-[var(--paper)] to-[var(--paper)] pt-14 pb-16 lg:pt-20 lg:pb-20 overflow-hidden">
          {/* Decorative soft concentric rings on left & right edges */}
          <div
            className="hidden lg:block absolute -left-36 top-16 w-[380px] h-[380px] rounded-full border-[32px] border-[var(--sigt)]/[0.06] pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="hidden lg:block absolute -right-40 top-6 w-[440px] h-[440px] rounded-full border-[38px] border-[var(--sigt)]/[0.06] pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-4xl mx-auto px-5 text-center space-y-7">
            {/* Floating Pill Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] shadow-[0_6px_20px_-10px_rgba(13,19,33,0.12)] text-xs font-medium text-[var(--ink-2)]">
              <span className="w-2 h-2 rounded-full bg-[var(--sigt)]" />
              <span>{totalChapters} Chapters · {totalItems.toLocaleString()} Questions · JEE Chemistry</span>
            </div>

            {/* Huge Bold Navy Headline with Signature Sky Highlight Pill */}
            <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[var(--ink)]">
              Precision recall for the{' '}
              <span className="niera-highlight mt-1 sm:mt-0">whole syllabus</span>
            </h1>

            <p className="text-base sm:text-lg text-[var(--muted)] leading-relaxed max-w-2xl mx-auto">
              Active-recall sprints across Physical, Inorganic &amp; Organic Chemistry — with 3 Switchboards, Color Matcher Lab, 2-Streak Weak Bank, and real +4/−1 exam grading in one calm workspace.
            </p>

            {/* Centered Pill CTAs */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onGoogleSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--ink)] text-[var(--paper)] text-sm font-semibold shadow-[0_12px_26px_-10px_rgba(13,19,33,0.35)] hover:opacity-92 disabled:opacity-60 transition cursor-pointer"
              >
                {signingIn ? 'Connecting…' : 'Open GRIT CBT'}
                <ArrowUpRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowGuideModal(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-sm font-semibold shadow-[0_4px_14px_-6px_rgba(13,19,33,0.08)] hover:border-[var(--sigt)] transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-[var(--sigt)] fill-current" />
                Watch Hinglish Guide
              </button>
            </div>

            {authError && (
              <div className="max-w-md mx-auto rounded-2xl border border-[var(--err-border)]/40 bg-[var(--err-tint)] px-4 py-2.5 text-xs text-[var(--err-text)]">
                {authError}
              </div>
            )}

            {/* Clean Horizontal Ecosystem Strip */}
            <div className="pt-8 space-y-3">
              <div className="text-xs font-medium text-[var(--muted)]">
                Built around the complete JEE Chemistry stack
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2.5 text-sm font-semibold text-[var(--ink-2)]">
                {ECOSYSTEM_STRIP.map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--sigt)]/70" />
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ─── Signature Orbital Ecosystem Section (niera.in Screenshot 1) ───── */}
        <div className="border-t border-[var(--line)] bg-[var(--surface)]">
          <NieraEcosystemHub />
        </div>

        {/* ─── Live Mini-Quiz Section ───────────────────────────────────────── */}
        <section id="diagnostic" className="border-y border-[var(--line)] bg-[var(--bg)] py-16">
          <div className="max-w-4xl mx-auto px-5 space-y-7">
            <div className="text-center space-y-2">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)]">
                Try a live trap question right now
              </h2>
              <p className="text-sm sm:text-base text-[var(--muted)]">
                Solve a real high-yield question straight from the {totalItems.toLocaleString()}-question bank before signing in.
              </p>
            </div>
            <LandingMiniQuiz onStartFull={onContinueLocal} />
          </div>
        </section>

        {/* ─── 23-Chapter Syllabus Index ────────────────────────────────────── */}
        <section id="syllabus" className="max-w-6xl mx-auto px-5 py-16 space-y-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)]">
                All {totalChapters} chapters, organized cleanly
              </h2>
              <p className="text-sm text-[var(--muted)]">
                {PHYSICAL_CHAPTERS.length} Physical · {INORGANIC_CHAPTERS.length} Inorganic · {ORGANIC_CHAPTERS.length} Organic · {totalSvgs} SVG diagrams
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-full border border-[var(--line)] bg-[var(--surface)] p-1">
                {(
                  [
                    ['all', `All (${totalChapters})`],
                    ['physical', `Physical (${PHYSICAL_CHAPTERS.length})`],
                    ['inorganic', `Inorganic (${INORGANIC_CHAPTERS.length})`],
                    ['organic', `Organic (${ORGANIC_CHAPTERS.length})`],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setBranchFilter(id)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                      branchFilter === id
                        ? 'bg-[var(--ink)] text-[var(--paper)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={chapterQuery}
                  onChange={(e) => setChapterQuery(e.target.value)}
                  placeholder="Search chapter…"
                  className="h-9 pl-9 pr-3 w-48 rounded-full border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--sigt)]"
                />
              </label>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {filteredChapters.map((ch) => {
              const c = chapterCounts.get(ch.id) ?? { mcqs: 0, svgs: 0 };
              const subj = (ch.subject ?? 'physical') as SubjectId;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={onContinueLocal}
                  className="text-left rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-2.5 editorial-card hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="capitalize px-2 py-0.5 rounded-full bg-[var(--selected)] text-[var(--sigt)]">
                      {subj}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--muted)] font-mono">
                      <Clock className="w-3 h-3" />
                      {ch.dur}
                    </span>
                  </div>
                  <div className="text-sm font-bold leading-snug text-[var(--ink)]">
                    {ch.name}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)] pt-2 border-t border-[var(--line)]">
                    <span>{c.mcqs} MCQs</span>
                    <span className="text-[var(--sigt)] font-semibold">
                      {c.svgs > 0 ? `${c.svgs} SVG` : 'Red-Pen'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ─── Clean Founder-Led Section (niera.in style) ───────────────────── */}
        <section id="mentor" className="border-t border-[var(--line)] bg-[var(--bg)] py-16">
          <div className="max-w-5xl mx-auto px-5">
            <div className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-7 sm:p-10 editorial-card grid md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-4 flex flex-col items-center md:items-start gap-3">
                <div className="w-20 h-20 rounded-2xl bg-[var(--selected)] border border-[var(--sigt)]/20 flex items-center justify-center text-3xl font-extrabold text-[var(--sigt)]">
                  {ownerName.slice(0, 1).toUpperCase()}
                </div>
                <div className="text-center md:text-left">
                  <div className="text-lg font-bold text-[var(--ink)]">{ownerName}</div>
                  <div className="text-xs font-medium text-[var(--muted)]">{ownerRole}</div>
                </div>
              </div>

              <div className="md:col-span-8 space-y-4 text-center md:text-left">
                <div className="inline-flex px-3 py-1 rounded-full bg-[var(--selected)] text-[var(--sigt)] text-xs font-semibold">
                  Founder-led · Built for toppers
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--ink)]">
                  One connected Chemistry lab, built by a mentor who teaches the exam.
                </h2>
                <p className="text-sm text-[var(--muted)] leading-relaxed">{ownerBio}</p>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onOpenAbout}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                  >
                    Read founder story
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  {owner.email && (
                    <a
                      href={`mailto:${owner.email}`}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--sigt)] transition"
                    >
                      <Mail className="w-3.5 h-3.5 text-[var(--sigt)]" />
                      {owner.email}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Clean Footer (niera.in style) ─────────────────────────────────── */}
      <footer className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-6xl mx-auto px-5 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2.5">
              <GritLogoMark size={26} />
              <span className="text-base font-extrabold tracking-tight text-[var(--ink)]">
                grit
              </span>
            </div>
            <p className="text-xs text-[var(--muted)]">
              {totalChapters} chapters · {totalItems.toLocaleString()} questions · {totalSvgs} SVG diagrams
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--ink-2)]">
            <button type="button" onClick={() => setShowGuideModal(true)} className="hover:text-[var(--sigt)] cursor-pointer">
              Hinglish Guide
            </button>
            <button type="button" onClick={onOpenAbout} className="hover:text-[var(--sigt)] cursor-pointer">
              Founder
            </button>
            {onReplayIntro && (
              <button type="button" onClick={onReplayIntro} className="hover:text-[var(--sigt)] cursor-pointer">
                Replay Intro
              </button>
            )}
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={signingIn}
              className="px-4 py-2 rounded-full bg-[var(--ink)] text-[var(--paper)] font-semibold hover:opacity-90 cursor-pointer"
            >
              Open GRIT CBT
            </button>
          </div>
        </div>
      </footer>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          onClick={() => setShowGuideModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="GRIT Student Guide in Hinglish"
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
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
