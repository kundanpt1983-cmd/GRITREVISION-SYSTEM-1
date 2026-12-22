import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Atom,
  Clock,
  FlaskConical,
  Layers,
  ListOrdered,
  Mail,
  Moon,
  Play,
  Search,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { INORGANIC_SWITCHBOARD } from '../data/inorganicSwitchboard';
import { NUMERIC_QUESTIONS } from '../data/numericQuestions';
import {
  ALL_QUESTIONS,
  CHAPTERS,
  INORGANIC_CHAPTERS,
  ORGANIC_CHAPTERS,
  PHYSICAL_CHAPTERS,
  SVG_GRAPHS,
} from '../data/questionBank';
import { REAGENT_SWITCHBOARD } from '../data/reagentSwitchboard';
import type { OwnerProfile, SubjectId } from '../types/grit';
import { playCue } from '../utils/audioCue';
import { ExamScorePredictorCard } from './ExamScorePredictorCard';
import { GritLogoMark } from './GritLogoMark';
import { HeroDiagnosticVisual } from './HeroDiagnosticVisual';
import { LandingMiniQuiz } from './LandingMiniQuiz';
import { StudentGuideVideo } from './StudentGuideVideo';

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

const ORDERING_SAMPLES = [
  { label: 'IE₁ (Period 2)', order: 'Li < B < Be < C < O < N < F < Ne' },
  { label: 'Acidity (pKa)', order: 'CCl₃COOH > CHCl₂COOH > HCOOH > CH₃COOH' },
  { label: '|ΔegH| (Halogens)', order: 'Cl > F > Br > I' },
  { label: 'CFT Δ₀', order: 'CO > CN⁻ > en > NH₃ > H₂O > F⁻ > I⁻' },
];

const PROTOCOL_PILLARS = [
  {
    index: '01',
    title: '2-Streak Weak Bank',
    detail:
      'Every wrong or guessed question stays quarantined until answered correctly twice consecutively. Guessing never clears a concept.',
  },
  {
    index: '02',
    title: 'Blind +4/−1 Discipline',
    detail:
      'Timed exam mode withholds feedback until submission, surfacing negative-mark leakage across a 4-quadrant Time × Accuracy matrix.',
  },
  {
    index: '03',
    title: 'Private Cloud Vault',
    detail:
      'Google sign-in isolates each student’s mastered deck, Red-Pen annotations, streak history, and automatic recovery snapshots.',
  },
];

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
  const [branchFilter, setBranchFilter] = useState<'all' | SubjectId>('all');
  const [chapterQuery, setChapterQuery] = useState('');
  const [showGuideModal, setShowGuideModal] = useState(false);

  const totalMcqs = ALL_QUESTIONS.length;
  const totalNumeric = NUMERIC_QUESTIONS.length;
  const totalItems = totalMcqs + totalNumeric;
  const totalSvgs = Object.keys(SVG_GRAPHS).length;
  const totalChapters = CHAPTERS.length;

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

  const jumpToSyllabus = (branch: SubjectId) => {
    setBranchFilter(branch);
    setChapterQuery('');
    document.getElementById('syllabus')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleToggleSound = () => {
    if (!onToggleSound) return;
    onToggleSound();
    if (!soundEnabled) playCue('tick', true);
  };

  const ownerName = owner.name?.trim() || 'Kundan';
  const ownerRole = owner.role?.trim() || 'Creator & Educator · GRIT Chemistry';
  const ownerBio =
    owner.bio?.trim() ||
    'Built GRIT to turn dense JEE Chemistry mind maps into disciplined, distraction-free active recall.';
  const ownerStory =
    owner.storyMethod?.trim() ||
    `Each of the ${totalChapters} chapters follows a strict active-recall deck pairing rapid checks with multi-statement NTA traps, ${totalSvgs} diagrams, first-principles solutions, and a 2-streak Weak Bank.`;

  return (
    <div className="min-h-screen bg-[var(--paper)] text-[var(--ink)] flex flex-col">
      {/* ─── Editorial Top Bar ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="inline-flex items-center gap-2.5 shrink-0">
            <GritLogoMark size={30} />
            <div className="leading-none">
              <span className="font-serif-editorial text-lg font-semibold tracking-tight text-[var(--ink)]">
                GRIT
              </span>
              <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-widest text-[var(--muted)] ml-2">
                Chemistry CBT
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--ink-2)]">
            <a href="#diagnostic" className="hover:text-[var(--sigt)] transition">
              Try Quiz
            </a>
            <a href="#arsenal" className="hover:text-[var(--sigt)] transition">
              Arsenal
            </a>
            <a href="#syllabus" className="hover:text-[var(--sigt)] transition">
              Syllabus ({totalChapters})
            </a>
            <a href="#mentor" className="hover:text-[var(--sigt)] transition">
              Mentor
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleSound && (
              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundEnabled ? 'Mute sound cues' : 'Enable sound cues'}
                className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={darkMode ? 'Switch to warm ivory theme' : 'Switch to dark ink theme'}
              className="p-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={signingIn}
              className="px-3.5 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
            >
              {signingIn ? 'Signing in…' : 'Enter Lab'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* ─── SECTION 1: Hero + Interactive Diagnostic Visual ────────────── */}
        <section className="max-w-6xl mx-auto px-5 pt-12 pb-14 lg:pt-16 lg:pb-18">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sigt)]">
                JEE Advanced &amp; Main · Physical · Inorganic · Organic
              </div>

              <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-[54px] font-medium leading-[1.06] tracking-tight text-[var(--ink)]">
                Precision recall for JEE Chemistry. Built to eliminate negative marks.
              </h1>

              <p className="text-[15px] sm:text-base leading-relaxed text-[var(--ink-2)] max-w-xl">
                Replace passive note re-reading with timed, exam-grade active recall across{' '}
                <strong className="text-[var(--ink)] font-semibold">
                  {totalChapters} chapters
                </strong>
                . Every exception, reagent inversion, and graph trap is drilled under real{' '}
                <span className="font-mono text-[14px] text-[var(--sigt)] font-semibold">+4/−1</span>{' '}
                pressure.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={signingIn}
                  className="btn-tactile inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[var(--sigt)] text-white text-sm font-semibold hover:opacity-92 disabled:opacity-60 shadow-sm cursor-pointer"
                >
                  {signingIn ? 'Connecting Google…' : 'Sign in with Google'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onContinueLocal}
                  className="btn-tactile inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[var(--ink)]/25 bg-[var(--surface)] text-[var(--ink)] text-sm font-semibold hover:border-[var(--ink)] cursor-pointer"
                >
                  Launch Local Demo
                </button>
              </div>

              {authError && (
                <div className="rounded-lg border border-[var(--err-border)]/40 bg-[var(--err-tint)] px-3.5 py-2.5 text-xs text-[var(--err-text)]">
                  {authError}
                </div>
              )}

              <div className="pt-4 border-t border-[var(--line)] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-[var(--muted)] tabular-nums">
                <span>
                  <strong className="text-[var(--ink)]">{totalChapters}</strong> chapters
                </span>
                <span>
                  <strong className="text-[var(--ink)]">{totalItems.toLocaleString()}</strong> MCQs &amp; numericals
                </span>
                <span>
                  <strong className="text-[var(--ink)]">{totalSvgs}</strong> SVG diagrams
                </span>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(true)}
                  className="inline-flex items-center gap-1.5 text-[var(--sigt)] font-semibold hover:underline cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Watch 60s Hinglish Guide
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroDiagnosticVisual onJumpSyllabus={jumpToSyllabus} />
            </div>
          </div>
        </section>

        {/* ─── SECTION 2: Live Mini-Quiz + NTA Preview & Score Predictor ───── */}
        <section
          id="diagnostic"
          className="border-y border-[var(--line)] bg-[var(--surface-2)]/55 py-14 lg:py-16"
        >
          <div className="max-w-6xl mx-auto px-5 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sigt)]">
                  01 · Live Diagnostic &amp; Exam Simulation
                </div>
                <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[var(--ink)]">
                  Test your recall before signing in.
                </h2>
              </div>
              <p className="text-sm text-[var(--muted)] max-w-md">
                Solve a real trap question from the question bank on the left, or model your 25-Q JEE Main Chemistry score and negative-mark exposure on the right.
              </p>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7">
                <LandingMiniQuiz onStartFull={onContinueLocal} />
              </div>
              <div className="lg:col-span-5">
                <ExamScorePredictorCard />
              </div>
            </div>
          </div>
        </section>

        {/* ─── SECTION 3: Topper Arsenal — Switchboards, Ordering Lab, 48-Hr ─ */}
        <section id="arsenal" className="max-w-6xl mx-auto px-5 py-14 lg:py-18 space-y-8">
          <div className="space-y-1.5 max-w-2xl">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sigt)]">
              02 · High-Yield Revision Arsenal
            </div>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[var(--ink)]">
              Built around the exact tools rankers open in the final stretch.
            </h2>
          </div>

          <div className="grid md:grid-cols-12 gap-5">
            {/* Organic Reagent Switchboard */}
            <div className="md:col-span-6 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-4 editorial-card">
              <div className="flex items-start justify-between gap-3">
                <span className="w-9 h-9 rounded-lg bg-[var(--ok-tint)] text-[var(--chem)] flex items-center justify-center shrink-0">
                  <FlaskConical className="w-4.5 h-4.5" />
                </span>
                <span className="font-mono text-[11px] font-semibold text-[var(--chem)]">
                  {REAGENT_SWITCHBOARD.length} Reagents
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-serif-editorial text-2xl font-medium text-[var(--ink)]">
                  Organic Reagent Switchboard
                </h3>
                <p className="text-sm leading-relaxed text-[var(--ink-2)]">
                  Search any reagent (`NaBH₄`, `LiAlH₄`, `PCC`, `KMnO₄`, `R₂O₂`) to isolate selectivity rules, inversions, and launch targeted MCQs from the {ORGANIC_CHAPTERS.length} Organic chapters.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-[11px]">
                {['LiAlH₄ vs NaBH₄', 'Lucas Test', 'Aldol / Cannizzaro', 'Gabriel Phthalimide'].map(
                  (chip) => (
                    <span
                      key={chip}
                      className="px-2.5 py-1 rounded-md border border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)]"
                    >
                      {chip}
                    </span>
                  )
                )}
              </div>
            </div>

            {/* Inorganic Exception Switchboard */}
            <div className="md:col-span-6 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-4 editorial-card">
              <div className="flex items-start justify-between gap-3">
                <span className="w-9 h-9 rounded-lg bg-[var(--rev-tint)] text-[var(--sigt)] flex items-center justify-center shrink-0">
                  <Atom className="w-4.5 h-4.5" />
                </span>
                <span className="font-mono text-[11px] font-semibold text-[var(--sigt)]">
                  {INORGANIC_SWITCHBOARD.length} Exception Cards
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-serif-editorial text-2xl font-medium text-[var(--ink)]">
                  Inorganic Exception Switchboard
                </h3>
                <p className="text-sm leading-relaxed text-[var(--ink-2)]">
                  Every trend reversal across Periodic Properties, Chemical Bonding, d &amp; f Block, Coordination CFT, and p-Block — paired with the exact exam-hall distraction to avoid.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1 font-mono text-[11px]">
                {['IE₁: Be > B, N > O', 'Cl > F Gain Enthalpy', 'KMnO₄ / K₂Cr₂O₇', 'Spectrochemical Series'].map(
                  (chip) => (
                    <span
                      key={chip}
                      className="px-2.5 py-1 rounded-md border border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)]"
                    >
                      {chip}
                    </span>
                  )
                )}
              </div>
            </div>

            {/* Ordering Lab */}
            <div className="md:col-span-7 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-4 editorial-card">
              <div className="flex items-start justify-between gap-3">
                <span className="w-9 h-9 rounded-lg bg-[var(--surface-2)] text-[var(--ink)] flex items-center justify-center shrink-0">
                  <ListOrdered className="w-4.5 h-4.5" />
                </span>
                <span className="font-mono text-[11px] font-semibold text-[var(--muted)]">
                  Trend &amp; Ranking Drill
                </span>
              </div>
              <div className="space-y-1">
                <h3 className="font-serif-editorial text-2xl font-medium text-[var(--ink)]">
                  Ordering Lab
                </h3>
                <p className="text-sm leading-relaxed text-[var(--ink-2)]">
                  Rank ionization energies, acidic strengths, ligand field splittings, and bond angles at sight — eliminating hesitation on multi-statement comparison items.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2 pt-1">
                {ORDERING_SAMPLES.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2 space-y-0.5"
                  >
                    <div className="font-mono text-[10px] uppercase tracking-wide text-[var(--sigt)] font-semibold">
                      {row.label}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--ink)] truncate">
                      {row.order}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Last-48-Hr Bundle */}
            <div className="md:col-span-5 rounded-2xl border border-[var(--ink)]/20 bg-[var(--surface)] p-6 space-y-4 editorial-card flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[var(--ink)] text-[var(--paper)] flex items-center justify-center shrink-0">
                    <Layers className="w-4.5 h-4.5" />
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-[var(--sigt)] uppercase">
                    Final Stretch
                  </span>
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-serif-editorial text-2xl font-medium text-[var(--ink)]">
                    Last-48-Hr Bundle
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--ink-2)]">
                    Everything condensed for the two days before exam shift:
                  </p>
                </div>
                <ul className="space-y-2 text-xs text-[var(--ink-2)]">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--sigt)]" />
                    20-chapter Formula &amp; Trap Cheat Sheets
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--sigt)]" />
                    Anki-style Red-Pen Flashcards (`Again · Hard · Easy`)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--sigt)]" />
                    1-click JEE Main 25-Q Timed Mock (45 min)
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--sigt)]" />
                    Printable paper + Answer Key &amp; 60s Hinglish walkthrough
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={onContinueLocal}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
              >
                Open Last-48-Hr Workspace
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* ─── SECTION 4: Compact 20-Chapter Syllabus Deck ─────────────────── */}
        <section
          id="syllabus"
          className="border-t border-[var(--line)] bg-[var(--surface-2)]/45 py-14 lg:py-16"
        >
          <div className="max-w-6xl mx-auto px-5 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--sigt)]">
                  03 · Complete Syllabus Index
                </div>
                <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[var(--ink)]">
                  All {totalChapters} chapters. Zero gaps.
                </h2>
                <p className="text-sm text-[var(--muted)] font-mono tabular-nums">
                  {PHYSICAL_CHAPTERS.length} Physical · {INORGANIC_CHAPTERS.length} Inorganic ·{' '}
                  {ORGANIC_CHAPTERS.length} Organic · {totalMcqs.toLocaleString()} MCQs + {totalNumeric}{' '}
                  numericals
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5">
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
                      className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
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
                  <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-2.5 pointer-events-none" />
                  <input
                    type="search"
                    value={chapterQuery}
                    onChange={(e) => setChapterQuery(e.target.value)}
                    placeholder="Filter chapter…"
                    className="h-9 pl-8 pr-3 w-44 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--ink)]"
                  />
                </label>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {filteredChapters.map((ch) => {
                const counts = chapterCounts.get(ch.id) ?? { mcqs: 0, svgs: 0 };
                const subj = (ch.subject ?? 'physical') as SubjectId;
                const badgeColor =
                  subj === 'organic'
                    ? 'text-[var(--chem)]'
                    : subj === 'inorganic'
                    ? 'text-[var(--sigt)]'
                    : 'text-[var(--ink-2)]';
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={onContinueLocal}
                    className="text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-2.5 hover:border-[var(--ink)] hover:-translate-y-0.5 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                      <span className={`font-semibold ${badgeColor}`}>{subj}</span>
                      <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                        <Clock className="w-2.5 h-2.5" />
                        {ch.dur}
                      </span>
                    </div>
                    <div className="text-sm font-semibold leading-snug text-[var(--ink)]">
                      {ch.name}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)] pt-1 border-t border-[var(--line)]">
                      <span>{counts.mcqs} MCQs</span>
                      {counts.svgs > 0 ? (
                        <span className="text-[var(--chem)] font-semibold">{counts.svgs} SVG</span>
                      ) : (
                        <span>Red-Pen</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
            {filteredChapters.length === 0 && (
              <div className="py-10 text-center text-sm text-[var(--muted)]">
                No chapters match &ldquo;{chapterQuery}&rdquo;.
              </div>
            )}
          </div>
        </section>

        {/* ─── SECTION 5: Full-Bleed Creator, Mentorship & Protocol Strip ─── */}
        <section id="mentor" className="bg-[#161412] text-[#f7f3eb] py-16 lg:py-20">
          <div className="max-w-6xl mx-auto px-5 space-y-12">
            <div className="grid lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e6563c]">
                  04 · Creator &amp; Mentorship
                </div>
                <h2 className="font-serif-editorial text-3xl sm:text-4xl lg:text-[42px] font-medium leading-[1.1] tracking-tight text-[#f7f3eb]">
                  Engineered by an educator who teaches the exam, not just the textbook.
                </h2>
                <p className="text-sm sm:text-[15px] leading-relaxed text-[#d8d0c3] max-w-2xl">
                  {ownerBio}
                </p>
                <p className="text-sm leading-relaxed text-[#b5aa9a] max-w-2xl">
                  {ownerStory}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onOpenAbout}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#e6563c] text-white text-xs font-semibold hover:opacity-92 transition cursor-pointer"
                  >
                    Read Full Educator Profile
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  {owner.email && (
                    <a
                      href={`mailto:${owner.email}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#f7f3eb]/25 text-[#f7f3eb] text-xs font-semibold hover:border-[#f7f3eb]/60 transition"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      {owner.email}
                    </a>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-[#f7f3eb]/15 bg-[#1f1c19] p-6 space-y-5">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#e6563c]/20 border border-[#e6563c]/50 flex items-center justify-center font-serif-editorial text-xl font-semibold text-[#f7f3eb] shrink-0">
                      {ownerName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-serif-editorial text-xl font-medium text-[#f7f3eb]">
                        {ownerName}
                      </div>
                      <div className="font-mono text-[11px] text-[#b5aa9a] truncate">
                        {ownerRole}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#f7f3eb]/12 font-mono">
                    <div>
                      <div className="text-lg font-semibold text-[#f7f3eb]">{totalChapters}</div>
                      <div className="text-[10px] uppercase text-[#9e9588]">Chapters Mapped</div>
                    </div>
                    <div>
                      <div className="text-lg font-semibold text-[#e6563c]">
                        {totalItems.toLocaleString()}
                      </div>
                      <div className="text-[10px] uppercase text-[#9e9588]">Active Recall Items</div>
                    </div>
                  </div>
                  <div className="text-xs leading-relaxed text-[#b5aa9a] pt-2 border-t border-[#f7f3eb]/12">
                    {owner.contactNote || 'Reach out for chapter requests, errata reports, or batch mentorship access.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Methodology & Results Protocol Strip (Zero Fabricated Claims) */}
            <div className="grid md:grid-cols-3 gap-6 pt-10 border-t border-[#f7f3eb]/15">
              {PROTOCOL_PILLARS.map((p) => (
                <div key={p.index} className="space-y-2">
                  <div className="font-mono text-xs font-semibold text-[#e6563c]">{p.index}</div>
                  <h3 className="font-serif-editorial text-xl font-medium text-[#f7f3eb]">
                    {p.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#b5aa9a]">{p.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ─── SECTION 6: Grounded Editorial Footer ─────────────────────────── */}
      <footer className="border-t border-[var(--line)] bg-[var(--paper)]">
        <div className="max-w-6xl mx-auto px-5 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2.5">
              <GritLogoMark size={24} />
              <span className="font-serif-editorial text-base font-semibold text-[var(--ink)]">
                GRIT Chemistry CBT
              </span>
            </div>
            <p className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
              {totalChapters} chapters · {totalItems.toLocaleString()} questions · {totalSvgs} SVG diagrams
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--ink-2)]">
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              className="hover:text-[var(--sigt)] transition cursor-pointer"
            >
              Hinglish Guide
            </button>
            <button
              type="button"
              onClick={onOpenAbout}
              className="hover:text-[var(--sigt)] transition cursor-pointer"
            >
              Mentor Profile
            </button>
            <button
              type="button"
              onClick={onContinueLocal}
              className="hover:text-[var(--sigt)] transition cursor-pointer"
            >
              Local Demo
            </button>
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={signingIn}
              className="px-3.5 py-2 rounded-lg bg-[var(--sigt)] text-white font-semibold hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
            >
              Sign in with Google
            </button>
          </div>
        </div>
      </footer>

      {/* Hinglish Student Guide Video Modal */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setShowGuideModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label="GRIT Student Guide in Hinglish"
        >
          <div
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-2xl"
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
