import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Download, Loader2, RotateCcw, Share2, Sparkles, Timer } from 'lucide-react';
import { CH_MAP } from '../data/questionBank';
import { requestLookalikeQuestion, type LookalikeQuestion } from '../services/aiCoach';
import type { ActiveSession, Question } from '../types/grit';
import { getHeatmapBucket } from '../utils/examLogic';
import { buildRedPenMarkdown, calculateJeeScore } from '../utils/gritLogic';
import { computeConfidenceSummary } from '../utils/labLogic';
import { ChemText } from './ChemText';
import { FirstPrinciplesSolution } from './FirstPrinciplesSolution';
import { LookalikeCard } from './LookalikeCard';
import { ShareCardModal, type ShareCardPayload } from './ShareCardModal';
import { SvgGraph } from './SvgGraph';

interface ResultsViewProps {
  session: ActiveSession;
  savedToCloud: boolean;
  autoBackupSaved: boolean;
  studentName?: string;
  darkMode?: boolean;
  onRedrill: (title: string, questions: Question[]) => void;
  onBackToHub: () => void;
  onCopied: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function ResultsView({
  session,
  savedToCloud,
  autoBackupSaved,
  studentName = 'Student',
  darkMode = false,
  onRedrill,
  onBackToHub,
  onCopied,
}: ResultsViewProps) {
  const [filterMode, setFilterMode] = useState<'revise' | 'all'>('revise');
  const [copied, setCopied] = useState(false);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);
  const [lookalikes, setLookalikes] = useState<Record<string, LookalikeQuestion>>({});
  const [lookalikeLoading, setLookalikeLoading] = useState<string | null>(null);
  const [lookalikeError, setLookalikeError] = useState<Record<string, string>>({});

  const confidence = useMemo(() => computeConfidenceSummary(session), [session]);

  const handleTryLookalike = async (q: Question) => {
    if (lookalikeLoading) return;
    setLookalikeLoading(q.id);
    setLookalikeError((prev) => {
      const n = { ...prev };
      delete n[q.id];
      return n;
    });
    try {
      const gen = await requestLookalikeQuestion({
        lang: 'en',
        question: q,
        chapterName: CH_MAP[q.ch]?.name,
      });
      setLookalikes((prev) => ({ ...prev, [q.id]: gen }));
    } catch (err) {
      setLookalikeError((prev) => ({
        ...prev,
        [q.id]: err instanceof Error ? err.message : 'Could not generate lookalike right now.',
      }));
    } finally {
      setLookalikeLoading(null);
    }
  };

  const summary = useMemo(() => {
    const total = session.questions.length;
    let right = 0;
    let wrong = 0;
    let skipped = 0;
    let slowCount = 0;
    let timeSum = 0;
    let answeredCount = 0;
    const tagCounts = new Map<string, number>();
    const groupStats = new Map<string, { label: string; right: number; total: number }>();

    for (const q of session.questions) {
      const a = session.answers[q.id];
      const ch = CH_MAP[q.ch];
      const groupKey = `${q.ch}::${q.box}`;
      const cur = groupStats.get(groupKey) ?? {
        label: `${ch?.short ?? q.ch} · ${q.box}`,
        right: 0,
        total: 0,
      };
      cur.total += 1;

      if (!a) {
        skipped += 1;
      } else {
        answeredCount += 1;
        timeSum += a.timeSec;
        if (a.slow) slowCount += 1;
        if (a.correct) {
          right += 1;
          cur.right += 1;
        } else {
          wrong += 1;
          const t = a.tag || 'Concept Gap';
          tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
        }
      }
      groupStats.set(groupKey, cur);
    }

    const jeeScore = calculateJeeScore(session.answers);
    const accuracy = answeredCount ? Math.round((right / answeredCount) * 100) : 0;
    const avgPace = answeredCount ? Math.round(timeSum / answeredCount) : 0;
    return {
      total,
      right,
      wrong,
      skipped,
      slowCount,
      jeeScore,
      maxScore: total * 4,
      accuracy,
      avgPace,
      tags: Array.from(tagCounts.entries()).sort((a, b) => b[1] - a[1]),
      groups: Array.from(groupStats.values()),
    };
  }, [session]);

  const toRevise = useMemo(
    () =>
      session.questions.filter((q) => {
        const a = session.answers[q.id];
        return !a || !a.correct || a.slow || session.flagged.has(q.id);
      }),
    [session]
  );

  const slowQuestions = useMemo(
    () => session.questions.filter((q) => session.answers[q.id]?.slow),
    [session]
  );

  const wrongAndSkipped = useMemo(
    () =>
      session.questions.filter((q) => {
        const a = session.answers[q.id];
        return !a || !a.correct;
      }),
    [session]
  );

  const displayList = filterMode === 'revise' ? toRevise : session.questions;

  const markdown = useMemo(
    () =>
      buildRedPenMarkdown(
        session.title,
        session.questions,
        session.answers,
        session.flagged,
        CH_MAP
      ),
    [session]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      onCopied();
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadMd = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grit-red-pen-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="max-w-5xl mx-auto px-5 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[var(--muted)]">
            Sprint Autopsy · {session.blind ? 'Blind Exam' : 'Instant Learn'}
            {savedToCloud && ' · Saved to cloud'}
            {autoBackupSaved && ' · Auto-backup created'}
          </div>
          <h1 className="font-serif-editorial text-3xl font-medium tracking-tight">
            {session.title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() =>
              setSharePayload({
                kind: 'scorecard',
                title: session.title,
                subtitle: `${session.blind ? 'Blind Exam' : 'Instant Learn'} · ${summary.total} Qs`,
                studentName,
                primaryMetric: `${summary.jeeScore >= 0 ? `+${summary.jeeScore}` : summary.jeeScore} / ${summary.maxScore}`,
                primaryLabel: `${summary.accuracy}% ACCURACY`,
                stats: [
                  { label: 'Right', value: String(summary.right) },
                  { label: 'Wrong', value: String(summary.wrong) },
                  { label: 'Avg Pace', value: `${summary.avgPace}s` },
                  {
                    label: 'Lucky',
                    value: confidence.totalRated > 0 ? String(confidence.luckyGuesses) : '—',
                  },
                ],
                footerTag: new Date().toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }),
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share PNG
          </button>
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Chapters
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--muted)]">JEE Score (+4/−1)</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {summary.jeeScore >= 0 ? `+${summary.jeeScore}` : summary.jeeScore}
            <span className="text-xs font-normal text-[var(--muted)]"> / {summary.maxScore}</span>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--muted)]">Accuracy</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ok-text)]">
            {summary.accuracy}%
          </div>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--muted)]">Right / Wrong / Skip</div>
          <div className="font-mono text-lg font-semibold tabular-nums text-[var(--ink)]">
            {summary.right} / {summary.wrong} / {summary.skipped}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--muted)]">Avg Pace / Q</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {summary.avgPace}s
          </div>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1 col-span-2 md:col-span-1">
          <div className="text-xs text-[var(--muted)]">Slow (&gt;25s)</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--sigt)]">
            {summary.slowCount}
          </div>
        </div>
      </section>

      {confidence.totalRated > 0 && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs">
            <div className="font-semibold text-[var(--ink)]">Confidence Calibration</div>
            <div className="text-[var(--muted)]">{confidence.totalRated} questions rated before submit</div>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
            <span className="text-[var(--ok-text)]">Sure &amp; Right: <strong>{confidence.sureRight}</strong></span>
            <span className="text-[var(--sigt)]">Lucky Guesses: <strong>{confidence.luckyGuesses}</strong></span>
            <span className="text-[var(--err-text)]">Blind Spots (High &amp; Wrong): <strong>{confidence.blindSpots}</strong></span>
          </div>
        </section>
      )}

      <ShareCardModal
        payload={sharePayload}
        darkMode={darkMode}
        onClose={() => setSharePayload(null)}
      />

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {wrongAndSkipped.length > 0 && (
          <button
            type="button"
            onClick={() => onRedrill(`Re-Drill Wrong & Skipped`, wrongAndSkipped)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Re-Drill Wrong & Skipped ({wrongAndSkipped.length})
          </button>
        )}
        {slowQuestions.length > 0 && (
          <button
            type="button"
            onClick={() => onRedrill(`Re-Drill Slow (>25s)`, slowQuestions)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
          >
            <Timer className="w-3.5 h-3.5" />
            Re-Drill Slow ({slowQuestions.length})
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied Red-Pen' : 'Copy Red-Pen'}
        </button>
        <button
          type="button"
          onClick={handleDownloadMd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Download .md
        </button>
      </div>

      {/* Time-Spent & Accuracy Heatmap */}
      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-editorial text-lg font-medium">
            Time-Spent & Accuracy Heatmap
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[var(--muted)]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-[var(--ok-border)]" /> Fast ✓
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#d97706]" /> Slow ✓ (&gt;25s)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-[var(--err-border)]" /> Wrong
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-[var(--track)] border border-[var(--line)]" /> Skipped
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {session.questions.map((q, idx) => {
            const a = session.answers[q.id];
            const bucket = getHeatmapBucket(Boolean(a), Boolean(a?.correct), a?.timeSec ?? 0);
            const tileClass =
              bucket === 'fast_ok'
                ? 'bg-[var(--ok-tint)] border-[var(--ok-border)] text-[var(--ok-text)]'
                : bucket === 'slow_ok'
                ? 'bg-[#fef3c7] border-[#d97706] text-[#92400e] dark:bg-[#451a03]/60 dark:text-[#fcd34d]'
                : bucket === 'wrong'
                ? 'bg-[var(--err-tint)] border-[var(--err-border)] text-[var(--err-text)]'
                : 'bg-[var(--paper)] border-[var(--line)] text-[var(--muted)]';
            return (
              <div
                key={q.id}
                title={`Q${idx + 1} (${q.id}) · ${a ? `${a.timeSec}s · ${a.correct ? 'Right' : 'Wrong'}` : 'Skipped'}`}
                className={`min-w-[44px] px-2 py-1.5 rounded-lg border text-center font-mono leading-tight ${tileClass}`}
              >
                <div className="text-[10px] font-semibold">Q{idx + 1}</div>
                <div className="text-[10px] opacity-85 tabular-nums">
                  {a ? `${a.timeSec}s` : '—'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Breakdown Grid */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
          <h2 className="font-serif-editorial text-lg font-medium">Mistake Tag Breakdown</h2>
          {summary.tags.length === 0 ? (
            <p className="text-xs text-[var(--muted)]">
              Zero wrong answers recorded in this sprint.
            </p>
          ) : (
            <div className="divide-y divide-[var(--line)]">
              {summary.tags.map(([tag, count]) => (
                <div key={tag} className="py-2 flex items-center justify-between text-sm">
                  <span className="text-[var(--ink-2)]">{tag}</span>
                  <span className="font-mono font-semibold tabular-nums text-[var(--err-text)]">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
          <h2 className="font-serif-editorial text-lg font-medium">Box-by-Box Accuracy</h2>
          <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
            {summary.groups.map((g) => {
              const pct = g.total ? Math.round((g.right / g.total) * 100) : 0;
              return (
                <div key={g.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--ink-2)] truncate">{g.label}</span>
                    <span className="font-mono text-[var(--muted)] tabular-nums shrink-0">
                      {g.right}/{g.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--ok-border)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Expandable Full Question Review */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-editorial text-xl font-medium">Question Review</h2>
          <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5">
            <button
              type="button"
              onClick={() => setFilterMode('revise')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                filterMode === 'revise'
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)]'
              }`}
            >
              To Revise ({toRevise.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)]'
              }`}
            >
              All Questions ({session.questions.length})
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] divide-y divide-[var(--line)] overflow-hidden">
          {displayList.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--muted)]">
              Clean sweep — nothing flagged for revision. Switch to All Questions to review.
            </div>
          ) : (
            displayList.map((q) => {
              const a = session.answers[q.id];
              const status = !a
                ? 'Skipped'
                : a.correct
                ? a.slow
                  ? `Right · Slow (${a.timeSec}s)`
                  : 'Right (+4)'
                : `Wrong (−1)${a.tag ? ` · ${a.tag}` : ''}`;
              const statusCls = !a
                ? 'text-[var(--muted)]'
                : a.correct
                ? 'text-[var(--ok-text)]'
                : 'text-[var(--err-text)]';

              return (
                <details key={q.id} className="group">
                  <summary className="px-4 py-3.5 cursor-pointer hover:bg-[var(--sidebar)]/70 transition flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="text-[11px] font-mono tabular-nums flex flex-wrap items-center gap-x-2">
                        <span className="text-[var(--muted)]">{q.id}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${statusCls}`}>{status}</span>
                        {session.flagged.has(q.id) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[var(--rev-border)]">Marked for Review</span>
                          </>
                        )}
                      </div>
                      <div className="text-sm text-[var(--ink)] leading-relaxed">
                        <ChemText text={q.q} />
                      </div>
                    </div>
                    <span className="text-xs text-[var(--muted)] shrink-0 mt-1">Solution</span>
                  </summary>
                  <div className="px-4 pb-4 pt-3 bg-[var(--paper)]/70 border-t border-[var(--line)] space-y-3">
                    {q.svg && (
                      <div className="max-w-sm">
                        <SvgGraph svgKey={q.svg} />
                      </div>
                    )}
                    <div className="text-xs font-mono text-[var(--muted)]">
                      {q.qType === 'numeric' ? (
                        <>
                          Your entry: {a?.numericInput || 'Unanswered'} · Expected:{' '}
                          {q.numericAns ?? '—'}
                        </>
                      ) : (
                        <>
                          Your pick:{' '}
                          {a ? `${OPTION_LETTERS[a.chosen]} — ${q.opts[a.chosen]}` : 'Unanswered'} ·
                          Correct: {OPTION_LETTERS[q.ans]}
                        </>
                      )}
                    </div>
                    <FirstPrinciplesSolution
                      question={q}
                      chosenIdx={a?.chosen}
                      correct={a?.correct}
                      compact
                    />
                    {(!a || !a.correct) && !lookalikes[q.id] && (
                      <div className="pt-1 space-y-2">
                        <button
                          type="button"
                          disabled={lookalikeLoading !== null}
                          onClick={() => void handleTryLookalike(q)}
                          className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--sigt)]/40 bg-[var(--surface)] text-[var(--sigt)] hover:border-[var(--sigt)] disabled:opacity-50 cursor-pointer"
                        >
                          {lookalikeLoading === q.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          Generate Lookalike Trap
                        </button>
                        {lookalikeError[q.id] && (
                          <div className="text-xs text-[var(--err-text)]">{lookalikeError[q.id]}</div>
                        )}
                      </div>
                    )}
                    {lookalikes[q.id] && (
                      <LookalikeCard
                        data={lookalikes[q.id]}
                        onDismiss={() =>
                          setLookalikes((prev) => {
                            const n = { ...prev };
                            delete n[q.id];
                            return n;
                          })
                        }
                      />
                    )}
                  </div>
                </details>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
