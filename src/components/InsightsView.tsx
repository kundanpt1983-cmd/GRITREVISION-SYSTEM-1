import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bookmark,
  CheckCircle2,
  Flame,
  LineChart,
  Lock,
  Play,
  Search,
  Trash2,
  Trophy,
} from 'lucide-react';
import { ALL_QUESTIONS, CH_MAP, CHAPTERS, SVG_GRAPHS } from '../data/questionBank';
import type {
  ChapterId,
  LeaderboardEntry,
  Question,
  SprintRecord,
  StudentDetails,
  StudentNote,
  StudentProgress,
  StudentStats,
  StudyStreak,
} from '../types/grit';
import { getDisplayRedPen, MAX_SAFE_MARKS } from '../utils/gritLogic';
import {
  KNOWN_MISTAKE_TAGS,
  computeMilestones,
  computeMistakeBreakdown,
  computeSprintTrend,
  getCurrentWeekKey,
} from '../utils/insightsLogic';
import { buildErrorHeatmap } from '../utils/errorLogLogic';
import { getEffectiveStreak } from '../utils/profileLogic';
import { ChemText } from './ChemText';
import { HolographicCard } from './HolographicCard';
import { ReviewCalendar } from './ReviewCalendar';
import { StudentAvatar } from './StudentAvatar';
import { SvgGraph } from './SvgGraph';

type InsightsSubTab = 'analytics' | 'graphs' | 'bookmarks' | 'community';

interface InsightsViewProps {
  progress: StudentProgress;
  stats: StudentStats;
  streak: StudyStreak;
  sprints: SprintRecord[];
  notes: Record<string, StudentNote>;
  studentDetails: StudentDetails;
  studentName: string;
  studentPhoto: string;
  currentUid: string | null;
  leaderboard: LeaderboardEntry[];
  loadingLeaderboard: boolean;
  joinedLeaderboard: boolean;
  busyLeaderboard: boolean;
  onStartChapter: (chId: ChapterId) => void;
  onSprintQuestions: (title: string, list: Question[]) => void;
  onDeleteNote: (questionId: string) => void;
  onUpdateNote: (questionId: string, note: string) => void;
  onToggleLeaderboard: (join: boolean) => void;
  onRefreshLeaderboard: () => void;
  onGoogleSignIn: () => void;
}

export function InsightsView({
  progress,
  stats,
  streak,
  sprints,
  notes,
  studentDetails,
  studentName,
  studentPhoto,
  currentUid,
  leaderboard,
  loadingLeaderboard,
  joinedLeaderboard,
  busyLeaderboard,
  onStartChapter,
  onSprintQuestions,
  onDeleteNote,
  onUpdateNote,
  onToggleLeaderboard,
  onRefreshLeaderboard,
  onGoogleSignIn,
}: InsightsViewProps) {
  const [subTab, setSubTab] = useState<InsightsSubTab>('analytics');
  const [graphQuery, setGraphQuery] = useState('');
  const [graphCh, setGraphCh] = useState<ChapterId | 'all'>('all');
  const [noteQuery, setNoteQuery] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  const effStreak = getEffectiveStreak(streak);
  const mistakes = useMemo(() => computeMistakeBreakdown(progress.weak), [progress.weak]);
  const trend = useMemo(() => computeSprintTrend(sprints, 12), [sprints]);
  const avgAccuracy = useMemo(() => {
    if (!sprints.length) return 0;
    return Math.round(sprints.reduce((acc, s) => acc + (s.accuracy || 0), 0) / sprints.length);
  }, [sprints]);
  const avgPace = useMemo(() => {
    if (!sprints.length) return 0;
    return Math.round(sprints.reduce((acc, s) => acc + (s.avgPaceSec || 0), 0) / sprints.length);
  }, [sprints]);

  const badges = useMemo(
    () =>
      computeMilestones({
        stats,
        streak: {
          ...streak,
          current: effStreak.current,
          longest: effStreak.longest,
          todayCount: effStreak.todayCount,
        },
        progress,
        sprints,
        notes,
        dailyGoal: studentDetails.dailyGoal,
        allQuestions: ALL_QUESTIONS,
      }),
    [stats, streak, effStreak, progress, sprints, notes, studentDetails.dailyGoal]
  );
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  // All 27 SVG graphs paired with their matching question metadata
  const graphCatalog = useMemo(() => {
    const seen = new Set<string>();
    const items: { key: string; question: Question }[] = [];
    for (const q of ALL_QUESTIONS) {
      if (q.svg && SVG_GRAPHS[q.svg] && !seen.has(q.svg)) {
        seen.add(q.svg);
        items.push({ key: q.svg, question: q });
      }
    }
    for (const key of Object.keys(SVG_GRAPHS)) {
      if (!seen.has(key)) {
        const fallback = ALL_QUESTIONS.find((q) => q.svg === key) ?? ALL_QUESTIONS[0];
        items.push({ key, question: fallback });
      }
    }
    return items;
  }, []);

  const filteredGraphs = useMemo(() => {
    const needle = graphQuery.trim().toLowerCase();
    return graphCatalog.filter(({ key, question }) => {
      if (graphCh !== 'all' && question.ch !== graphCh) return false;
      if (!needle) return true;
      return (
        key.toLowerCase().includes(needle) ||
        question.box.toLowerCase().includes(needle) ||
        question.q.toLowerCase().includes(needle) ||
        question.redPen.toLowerCase().includes(needle) ||
        (CH_MAP[question.ch]?.name.toLowerCase().includes(needle) ?? false)
      );
    });
  }, [graphCatalog, graphCh, graphQuery]);

  const bookmarkedList = useMemo(() => {
    const needle = noteQuery.trim().toLowerCase();
    return Object.values(notes)
      .map((entry) => {
        const q = ALL_QUESTIONS.find((item) => item.id === entry.questionId);
        return q ? { entry, q } : null;
      })
      .filter((x): x is { entry: StudentNote; q: Question } => Boolean(x))
      .filter(({ entry, q }) => {
        if (!needle) return true;
        return (
          q.id.toLowerCase().includes(needle) ||
          q.q.toLowerCase().includes(needle) ||
          entry.note.toLowerCase().includes(needle) ||
          q.box.toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => b.entry.updatedAtMs - a.entry.updatedAtMs);
  }, [notes, noteQuery]);

  const maxMistake = Math.max(1, ...mistakes.map((m) => m.count));

  // Build inline SVG trend polyline
  const trendChart = useMemo(() => {
    if (trend.length < 2) return null;
    const w = 520;
    const h = 150;
    const padX = 32;
    const padY = 18;
    const stepX = (w - padX * 2) / Math.max(1, trend.length - 1);
    const pts = trend.map((p, i) => ({
      x: padX + i * stepX,
      y: padY + ((100 - p.accuracy) / 100) * (h - padY * 2),
      ...p,
    }));
    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${h - padY} L ${pts[0].x.toFixed(1)} ${h - padY} Z`;
    return { w, h, padX, padY, pts, line, area };
  }, [trend]);

  const publicDisplay = (studentDetails.nickname.trim() || studentName || 'Student').slice(0, 40);
  const weekKey = getCurrentWeekKey();

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-5 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[var(--muted)] tabular-nums">
            {stats.masteredCount}/{ALL_QUESTIONS.length} mastered · {unlockedCount}/{badges.length} badges · {Object.keys(notes).length} {Object.keys(notes).length === 1 ? 'bookmark' : 'bookmarks'}
          </div>
          <h1 className="font-serif-editorial text-3xl font-medium tracking-tight text-[var(--ink)]">
            Progress & Insights
          </h1>
        </div>

        <div
          className="inline-flex flex-wrap rounded-xl border border-[var(--line)] bg-[var(--surface)] p-0.5 gap-0.5"
          role="tablist"
          aria-label="Insights sections"
        >
          {(
            [
              ['analytics', 'Analytics', BarChart3],
              ['graphs', `Graph Vault (${graphCatalog.length})`, LineChart],
              ['bookmarks', `Bookmarks (${Object.keys(notes).length})`, Bookmark],
              ['community', 'Badges & Board', Trophy],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={subTab === id}
              onClick={() => setSubTab(id)}
              className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                subTab === id
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ANALYTICS TAB */}
      {subTab === 'analytics' && (
        <div className="space-y-6 anim-view-enter">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <HolographicCard className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
              <div className="text-xs text-[var(--muted)] font-medium">Avg Accuracy</div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
                {sprints.length ? `${avgAccuracy}%` : '—'}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Across {sprints.length} recent sprints</div>
            </HolographicCard>
            <HolographicCard className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
              <div className="text-xs text-[var(--muted)] font-medium">Avg Pace</div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
                {sprints.length ? `${avgPace}s` : '—'}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Target under 25s / MCQ</div>
            </HolographicCard>
            <HolographicCard className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
              <div className="text-xs text-[var(--muted)] font-medium">Weak Bank</div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--err-text)]">
                {stats.weakCount}
              </div>
              <div className="text-[11px] text-[var(--muted)]">2-streak clears each item</div>
            </HolographicCard>
            <HolographicCard className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
              <div className="text-xs text-[var(--muted)] font-medium">Projected Score</div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ok-text)]">
                {stats.safeMarks} / {MAX_SAFE_MARKS}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Goal {studentDetails.targetScore}/{MAX_SAFE_MARKS} marks</div>
            </HolographicCard>
          </div>

          <ReviewCalendar
            mastered={progress.mastered}
            questions={ALL_QUESTIONS}
            onStartSprint={onSprintQuestions}
          />

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Sprint Accuracy Trend */}
            <section className="lg:col-span-7 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif-editorial text-lg font-semibold text-[var(--ink)]">
                  Recent Sprint Accuracy Trend
                </h2>
                <span className="text-[11px] font-mono text-[var(--muted)] tabular-nums shrink-0 whitespace-nowrap">
                  Last {trend.length} sprints
                </span>
              </div>

              {trendChart ? (
                <svg
                  viewBox={`0 0 ${trendChart.w} ${trendChart.h}`}
                  className="w-full h-auto block"
                  role="img"
                  aria-label="Recent sprint accuracy line chart"
                >
                  {[0, 50, 100].map((val) => {
                    const y =
                      trendChart.padY +
                      ((100 - val) / 100) * (trendChart.h - trendChart.padY * 2);
                    return (
                      <g key={val}>
                        <line
                          x1={trendChart.padX}
                          y1={y}
                          x2={trendChart.w - trendChart.padX}
                          y2={y}
                          stroke="var(--line)"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={trendChart.padX - 6}
                          y={y + 3}
                          textAnchor="end"
                          fontSize="9.5"
                          fontFamily="IBM Plex Mono, monospace"
                          fill="var(--muted)"
                        >
                          {val}%
                        </text>
                      </g>
                    );
                  })}
                  <path d={trendChart.area} fill="var(--ok-border)" opacity="0.12" />
                  <path
                    d={trendChart.line}
                    fill="none"
                    stroke="var(--ok-border)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {trendChart.pts.map((p, i) => (
                    <g key={i}>
                      <circle cx={p.x} cy={p.y} r="4" fill="var(--surface)" stroke="var(--ok-border)" strokeWidth="2" />
                      <text
                        x={p.x}
                        y={trendChart.h - 4}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontFamily="IBM Plex Mono, monospace"
                        fill="var(--muted)"
                      >
                        {p.label}
                      </text>
                    </g>
                  ))}
                </svg>
              ) : (
                <div className="py-12 text-center text-xs text-[var(--muted)] border border-dashed border-[var(--line)] rounded-xl">
                  Finish at least 2 sprints to unlock your accuracy trend chart.
                </div>
              )}
            </section>

            {/* Mistake Tag Breakdown */}
            <section className="lg:col-span-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif-editorial text-lg font-semibold text-[var(--ink)]">
                  Mistake-Tag Breakdown
                </h2>
                <span className="text-[11px] font-mono text-[var(--muted)] tabular-nums">
                  {stats.weakCount} active
                </span>
              </div>

              <div className="space-y-3">
                {mistakes.map((m) => (
                  <div key={m.tag} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--ink-2)]">{m.tag}</span>
                      <span className="font-mono text-[var(--muted)] tabular-nums">
                        {m.count} ({m.pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--track)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--err-border)] transition-all duration-500"
                        style={{
                          width: m.count > 0 ? `${Math.max(6, (m.count / maxMistake) * 100)}%` : '0%',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {stats.weakCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const list = ALL_QUESTIONS.filter((q) => Boolean(progress.weak[q.id]));
                    if (list.length) onSprintQuestions('Weak Bank Drill', list);
                  }}
                  className="btn-tactile w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white hover:opacity-90 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Clear Weak Bank ({stats.weakCount} Qs)
                </button>
              )}
            </section>
          </div>

          {/* Error-Log Heatmap (Chapter × Mistake Tag) */}
          {(() => {
            const qMap = new Map(ALL_QUESTIONS.map((q) => [q.id, q]));
            const heatmap = buildErrorHeatmap(progress.weak, qMap, CHAPTERS);
            return (
              <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif-editorial text-lg font-semibold text-[var(--ink)]">
                      Error-Log Heatmap
                    </h2>
                    <p className="text-[11px] text-[var(--muted)]">
                      Where marks leak most — Chapter × Mistake tag from your live Weak Bank
                    </p>
                  </div>
                  {heatmap.totalWeak > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const list = ALL_QUESTIONS.filter((q) => Boolean(progress.weak[q.id]));
                        if (list.length) onSprintQuestions('Mistake Replay Sprint', list);
                      }}
                      className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--err-border)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Replay My Mistakes ({heatmap.totalWeak})
                    </button>
                  )}
                </div>
                {heatmap.rows.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[var(--muted)]">
                    Zero weak questions right now! Take any chapter sprint and missed items will map automatically here.
                  </div>
                ) : (
                  <div className="overflow-x-auto p-4">
                    <table className="w-full min-w-[520px] text-xs border-collapse">
                      <thead>
                        <tr className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                          <th className="text-left pb-2 pr-3 font-semibold">Chapter</th>
                          {KNOWN_MISTAKE_TAGS.map((tag) => (
                            <th key={tag} className="text-center pb-2 px-1.5 font-semibold">
                              {tag}
                            </th>
                          ))}
                          <th className="text-right pb-2 pl-2 font-semibold">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--line)]">
                        {heatmap.rows.map((row) => (
                          <tr key={row.ch}>
                            <td className="py-2 pr-3 font-semibold text-[var(--ink)]">
                              {row.short}
                            </td>
                            {KNOWN_MISTAKE_TAGS.map((tag) => {
                              const val = row.counts[tag] || 0;
                              const ratio = heatmap.maxCell > 0 ? val / heatmap.maxCell : 0;
                              const cellClass =
                                val === 0
                                  ? 'bg-[var(--paper)] text-[var(--muted)]/50'
                                  : ratio >= 0.75
                                  ? 'bg-rose-600 text-white font-bold'
                                  : ratio >= 0.4
                                  ? 'bg-rose-500/40 text-[var(--ink)] font-semibold'
                                  : 'bg-rose-500/15 text-[var(--ink)] font-medium';
                              return (
                                <td key={tag} className="py-1.5 px-1 text-center">
                                  <button
                                    type="button"
                                    disabled={val === 0}
                                    onClick={() => {
                                      const list = ALL_QUESTIONS.filter(
                                        (q) =>
                                          q.ch === row.ch &&
                                          Boolean(progress.weak[q.id]) &&
                                          (progress.weak[q.id].tag || 'Concept Gap') === tag
                                      );
                                      if (list.length) {
                                        onSprintQuestions(`${row.short} · ${tag}`, list);
                                      }
                                    }}
                                    className={`w-full py-1 rounded font-mono text-[11px] transition ${cellClass} ${
                                      val > 0 ? 'cursor-pointer hover:ring-1 hover:ring-[var(--ink)]' : 'cursor-default'
                                    }`}
                                  >
                                    {val || '·'}
                                  </button>
                                </td>
                              );
                            })}
                            <td className="py-2 pl-2 text-right font-mono font-bold text-[var(--err-text)]">
                              {row.totalWeak}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })()}

          {/* Chapter Readiness Matrix */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between">
              <h2 className="font-serif-editorial text-lg font-semibold text-[var(--ink)]">
                Chapter Readiness
              </h2>
              <span className="text-[11px] font-mono text-[var(--muted)]">
                {CHAPTERS.length} modules · safe marks / 4
              </span>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {CHAPTERS.map((ch) => {
                const qs = ALL_QUESTIONS.filter((q) => q.ch === ch.id);
                const mastered = qs.filter((q) => progress.mastered[q.id]).length;
                const weak = qs.filter((q) => progress.weak[q.id]).length;
                const pct = qs.length ? Math.round((mastered / qs.length) * 100) : 0;
                const hist = progress.history[ch.id];
                return (
                  <div
                    key={ch.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--ink)]">{ch.name}</span>
                        <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                          {mastered}/{qs.length} ({pct}%)
                          {weak > 0 ? ` · ${weak} weak` : ''}
                          {hist ? ` · Last ${hist.acc}%` : ''}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--ok-border)] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartChapter(ch.id)}
                      className="btn-tactile px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] shrink-0 cursor-pointer"
                    >
                      Sprint
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* GRAPH & FORMULA VAULT */}
      {subTab === 'graphs' && (
        <div className="space-y-5 anim-view-enter">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-4">
              <select
                value={graphCh}
                onChange={(e) => setGraphCh(e.target.value as ChapterId | 'all')}
                aria-label="Filter graphs by chapter"
                className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)]"
              >
                <option value="all">All Chapters ({graphCatalog.length} Graphs)</option>
                {CHAPTERS.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-8 relative">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={graphQuery}
                onChange={(e) => setGraphQuery(e.target.value)}
                placeholder="Search graph by slope, concept, Arrhenius, kinetics, box..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
              />
            </div>
          </div>

          {filteredGraphs.length === 0 ? (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
              No diagrams match your search.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredGraphs.map(({ key, question }) => {
                const ch = CH_MAP[question.ch];
                return (
                  <article
                    key={key}
                    className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--muted)]">
                        <span className="truncate">
                          {ch?.short ?? question.ch} · {question.box}
                        </span>
                        <span className="shrink-0">{question.id}</span>
                      </div>
                      <div className="rounded-xl overflow-hidden">
                        <SvgGraph svgKey={key} />
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--ink-2)]">
                        <strong className="text-[var(--sigt)] font-mono uppercase text-[10px] tracking-wide mr-1.5">
                          Rule
                        </strong>
                        <ChemText text={getDisplayRedPen(question)} />
                      </p>
                    </div>
                    <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between">
                      <span className="text-[11px] font-mono text-[var(--muted)]">{key}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const related = ALL_QUESTIONS.filter((q) => q.svg === key);
                          onSprintQuestions(`Graph Drill · ${ch?.short ?? key}`, related.length ? related : [question]);
                        }}
                        className="btn-tactile inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink)] hover:text-[var(--sigt)] cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        Practice MCQ
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BOOKMARKS & DOUBT NOTES */}
      {subTab === 'bookmarks' && (
        <div className="space-y-4 anim-view-enter">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={noteQuery}
              onChange={(e) => setNoteQuery(e.target.value)}
              placeholder="Search bookmarked MCQs or your notes..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
            />
          </div>

          {bookmarkedList.length === 0 ? (
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-10 text-center space-y-2">
              <Bookmark className="w-6 h-6 text-[var(--muted)] mx-auto" />
              <p className="text-sm font-medium text-[var(--ink)]">No bookmarked MCQs yet.</p>
              <p className="text-xs text-[var(--muted)] max-w-sm mx-auto">
                Click the Bookmark icon during any quiz sprint to save tricky questions with your own doubt notes.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {bookmarkedList.map(({ entry, q }) => {
                const isEditing = editingNoteId === q.id;
                const ch = CH_MAP[q.ch];
                return (
                  <article
                    key={q.id}
                    className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-[11px] font-mono text-[var(--muted)]">
                        {q.id} · {ch?.short ?? q.ch} · {q.box}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSprintQuestions(`Bookmark · ${q.id}`, [q])}
                          className="btn-tactile text-xs font-semibold text-[var(--sigt)] hover:underline cursor-pointer"
                        >
                          Practice
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(q.id)}
                          aria-label={`Remove bookmark ${q.id}`}
                          className="p-1 text-[var(--muted)] hover:text-[var(--err-text)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="font-serif-editorial text-base text-[var(--ink)] leading-relaxed">
                      <ChemText text={q.q} />
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={3}
                          maxLength={600}
                          value={editingNoteText}
                          onChange={(e) => setEditingNoteText(e.target.value)}
                          placeholder="Write your mnemonic, doubt, or mistake trigger..."
                          className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="px-3 py-1 rounded-md border border-[var(--line)] text-xs font-medium text-[var(--ink-2)] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateNote(q.id, editingNoteText);
                              setEditingNoteId(null);
                            }}
                            className="px-3 py-1 rounded-md bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border-l-2 border-[var(--chem)] bg-[var(--surface-2)]/70 px-3.5 py-2.5 flex items-start justify-between gap-3">
                        <p className="text-xs leading-relaxed text-[var(--ink-2)] whitespace-pre-wrap">
                          {entry.note || 'Bookmarked without a note — click Edit to add your mnemonic.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(q.id);
                            setEditingNoteText(entry.note);
                          }}
                          className="text-[11px] font-semibold text-[var(--ink)] hover:underline shrink-0 cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* BADGES & OPT-IN WEEKLY LEADERBOARD */}
      {subTab === 'community' && (
        <div className="space-y-8 anim-view-enter">
          {/* Milestone Badges */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="font-serif-editorial text-xl font-semibold text-[var(--ink)]">
                Milestone Badges
              </h2>
              <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                {unlockedCount} / {badges.length} unlocked
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {badges.map((b) => {
                const accentClass =
                  b.tone === 'sigt'
                    ? 'text-[var(--sigt)]'
                    : b.tone === 'ok'
                    ? 'text-[var(--ok-border)]'
                    : b.tone === 'chem'
                    ? 'text-[var(--chem)]'
                    : 'text-[var(--ink)]';
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-4 space-y-2 transition ${
                      b.unlocked
                        ? 'border-[var(--line)] bg-[var(--surface)]'
                        : 'border-[var(--line)] bg-[var(--surface-2)]/50 opacity-65'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      {b.unlocked ? (
                        <Award className={`w-4 h-4 ${accentClass}`} />
                      ) : (
                        <Lock className="w-4 h-4 text-[var(--muted)]" />
                      )}
                      <span className="font-mono text-[10px] text-[var(--muted)] tabular-nums">
                        {b.progressText}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[var(--ink)] leading-snug">
                      {b.title}
                    </div>
                    <p className="text-[11px] leading-snug text-[var(--muted)]">{b.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Opt-in Weekly Leaderboard */}
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden">
            <div className="p-5 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--sigt)] font-semibold">
                  Opt-In · Week {weekKey}
                </div>
                <h2 className="font-serif-editorial text-xl font-semibold text-[var(--ink)]">
                  Weekly Student Leaderboard
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Only your nickname ({publicDisplay}), avatar, exam, streak, and mastery count are shared — never your email or coaching.
                </p>
              </div>

              {currentUid ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onRefreshLeaderboard}
                    className="btn-tactile px-3 py-2 rounded-lg border border-[var(--line)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
                  >
                    Refresh
                  </button>
                  <button
                    type="button"
                    disabled={busyLeaderboard}
                    onClick={() => onToggleLeaderboard(!joinedLeaderboard)}
                    className={`btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      joinedLeaderboard
                        ? 'border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--err-border)] hover:text-[var(--err-text)]'
                        : 'bg-[var(--ink)] text-[var(--paper)] hover:opacity-90'
                    }`}
                  >
                    {joinedLeaderboard ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--ok-border)]" />
                        <span>Joined (Leave)</span>
                      </>
                    ) : (
                      <span>Join Leaderboard</span>
                    )}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="btn-tactile px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Sign in to Join
                </button>
              )}
            </div>

            {!currentUid ? (
              <div className="p-8 text-center text-xs text-[var(--muted)]">
                Sign in with Google to view peers and optionally share your weekly progress.
              </div>
            ) : loadingLeaderboard ? (
              <div className="p-8 text-center text-xs font-mono text-[var(--muted)]">
                Loading leaderboard...
              </div>
            ) : leaderboard.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[var(--ink)]">Be the first on the board!</p>
                <p className="text-xs text-[var(--muted)]">
                  Click Join Leaderboard above to post your nickname, streak, and mastered count.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--line)]">
                {leaderboard.map((entry, idx) => {
                  const isMe = entry.uid === currentUid;
                  return (
                    <div
                      key={entry.uid}
                      className={`px-5 py-3 flex items-center justify-between gap-3 ${
                        isMe ? 'bg-[var(--surface-2)]/75' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs font-semibold text-[var(--muted)] w-6 tabular-nums shrink-0">
                          #{idx + 1}
                        </span>
                        <StudentAvatar name={entry.nickname} photoURL={entry.avatar} size="xs" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[var(--ink)] truncate">
                            {entry.nickname} {isMe && <span className="text-[11px] font-mono text-[var(--sigt)]">(You)</span>}
                          </div>
                          <div className="text-[11px] text-[var(--muted)] truncate">
                            {entry.targetExam || 'Chemistry'} · {entry.safeMarks}/{MAX_SAFE_MARKS} marks
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0 font-mono text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1 text-[var(--sigt)]">
                          <Flame className="w-3.5 h-3.5" />
                          {entry.streak}d
                        </span>
                        <span className="font-semibold text-[var(--ink)]">
                          {entry.masteredCount} Qs
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
