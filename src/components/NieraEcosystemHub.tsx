import { Atom, FlaskConical, GitMerge, ListOrdered, Palette, Zap } from 'lucide-react';
import { GritLogoMark } from './GritLogoMark';

const ORBIT_NODES = [
  {
    id: 'phy',
    label: 'Physical Board',
    sub: '18 trap cards',
    icon: Zap,
    pos: 'top-0 left-1/2 -translate-x-1/2',
  },
  {
    id: 'ino',
    label: 'Inorganic Board',
    sub: '16 exceptions',
    icon: Atom,
    pos: 'top-[22%] right-0',
  },
  {
    id: 'org',
    label: 'Organic Reagents',
    sub: '16 reagents',
    icon: FlaskConical,
    pos: 'bottom-[22%] right-0',
  },
  {
    id: 'clr',
    label: 'Color Matcher',
    sub: '22 flame & PPTs',
    icon: Palette,
    pos: 'bottom-0 left-1/2 -translate-x-1/2',
  },
  {
    id: 'ord',
    label: 'Ordering Lab',
    sub: 'Trend ranking',
    icon: ListOrdered,
    pos: 'bottom-[22%] left-0',
  },
  {
    id: 'chn',
    label: 'Conversion Chains',
    sub: 'Roadmaps',
    icon: GitMerge,
    pos: 'top-[22%] left-0',
  },
];

const PILLARS = [
  {
    title: 'Active recall, zero noise',
    body: 'Every chapter turns dense mind-map notes into timed single-question drills, Red-Pen flashcards, and 51 SVG diagrams.',
    tags: ['23 Chapters', '1,218 MCQs', '10 Numericals'],
  },
  {
    title: 'Real +4 / −1 exam discipline',
    body: 'Blind Exam mode holds hints until submit, then surfaces a 4-quadrant Time × Accuracy matrix and estimated percentile band.',
    tags: ['7 Mock Presets', 'NTA Paper PDF', '2-Streak Weak Bank'],
  },
  {
    title: 'Private cloud sync & backups',
    body: 'Each student signs in with Google to isolate their progress, Red-Pen notes, streaks, and automatic recovery snapshots.',
    tags: ['Google Sign-In', 'Cloud Vault', 'Offline Ready'],
  },
];

export function NieraEcosystemHub() {
  return (
    <section id="ecosystem" className="max-w-6xl mx-auto px-5 py-16 lg:py-22 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-[var(--ink)] leading-[1.12]">
          One connected system behind every mark
        </h2>
        <p className="text-[15px] sm:text-base text-[var(--muted)] leading-relaxed">
          All three Chemistry branches, three dedicated Switchboards, and interactive visual labs built into one calm, fast workspace.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Orbital Hub Diagram (Desktop) */}
        <div className="lg:col-span-6">
          <div className="hidden sm:block relative w-full max-w-[460px] h-[390px] mx-auto">
            {/* Dashed concentric ring */}
            <div className="absolute inset-x-10 inset-y-8 rounded-full border border-dashed border-[var(--line)] pointer-events-none" />
            <div className="absolute inset-x-24 inset-y-20 rounded-full border border-[var(--line)] pointer-events-none" />

            {/* Center Glowing Blue GRIT Card */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2 z-10">
              <div className="p-3 rounded-3xl bg-[var(--surface)] border border-[var(--line)] shadow-[0_18px_45px_-12px_rgba(37,99,235,0.32)]">
                <GritLogoMark size={64} />
              </div>
              <span className="text-xs font-bold text-[var(--ink)] tracking-tight">GRIT CBT</span>
            </div>

            {/* 6 Floating White Pill Cards */}
            {ORBIT_NODES.map((node) => {
              const Icon = node.icon;
              return (
                <div
                  key={node.id}
                  className={`absolute ${node.pos} z-20 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[0_10px_28px_-14px_rgba(13,19,33,0.18)] flex items-center gap-2.5 min-w-[146px]`}
                >
                  <span className="w-7 h-7 rounded-lg bg-[var(--selected)] text-[var(--sigt)] flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <div className="leading-tight min-w-0">
                    <div className="text-[11px] font-bold text-[var(--ink)] truncate">{node.label}</div>
                    <div className="text-[10px] font-semibold text-[var(--sigt)]">{node.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compact Mobile Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:hidden">
            {ORBIT_NODES.map((node) => {
              const Icon = node.icon;
              return (
                <div
                  key={node.id}
                  className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 flex items-center gap-2.5 editorial-card"
                >
                  <span className="w-8 h-8 rounded-lg bg-[var(--selected)] text-[var(--sigt)] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="leading-tight min-w-0">
                    <div className="text-xs font-bold text-[var(--ink)] truncate">{node.label}</div>
                    <div className="text-[10px] font-semibold text-[var(--sigt)]">{node.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: 3 Hairline-Divided Pillars (exact niera.in layout) */}
        <div className="lg:col-span-6 divide-y divide-[var(--line)]">
          {PILLARS.map((p) => (
            <div key={p.title} className="py-6 first:pt-0 last:pb-0 space-y-2.5">
              <h3 className="text-lg font-bold text-[var(--ink)] tracking-tight">{p.title}</h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">{p.body}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {p.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2.5 py-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] text-[11px] font-semibold text-[var(--ink-2)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
