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
    const maxScore = total * 4;
    const scorePct = maxScore > 0 ? (jeeScore / maxScore) * 100 : 0;
    const estPercentile =
      scorePct >= 88
        ? '99+'
        : scorePct >= 75
        ? '97–99'
        : scorePct >= 62
        ? '93–97'
        : scorePct >= 48
        ? '85–93'
        : scorePct >= 34
        ? '72–85'
        : '<72';

    const branchMap: Record<
      'physical' | 'inorganic' | 'organic',
      { id: 'physical' | 'inorganic' | 'organic'; label: string; right: number; wrong: number; skipped: number; total: number; score: number }
    > = {
      physical: { id: 'physical', label: 'Physical', right: 0, wrong: 0, skipped: 0, total: 0, score: 0 },
      inorganic: { id: 'inorganic', label: 'Inorganic', right: 0, wrong: 0, skipped: 0, total: 0, score: 0 },
      organic: { id: 'organic', label: 'Organic', right: 0, wrong: 0, skipped: 0, total: 0, score: 0 },
    };
    for (const q of session.questions) {
      const subj = (CH_MAP[q.ch]?.subject ?? 'physical') as 'physical' | 'inorganic' | 'organic';
      const b = branchMap[subj];
      b.total += 1;
      const a = session.answers[q.id];
      if (!a) b.skipped += 1;
      else if (a.correct) {
        b.right += 1;
        b.score += 4;
      } else {
        b.wrong += 1;
        b.score -= 1;
      }
    }
    const branches = Object.values(branchMap).filter((b) => b.total > 0);

    let fastRight = 0;
    let slowRight = 0;
    let fastWrong = 0;
    let slowWrong = 0;
    for (const q of session.questions) {
      const a = session.answers[q.id];
      if (!a) continue;
      if (a.correct && !a.slow) fastRight += 1;
      else if (a.correct && a.slow) slowRight += 1;
      else if (!a.correct && !a.slow) fastWrong += 1;
      else slowWrong += 1;
    }

    const accuracy = answeredCount ? Math.round((right / answeredCount) * 100) : 0;
    const avgPace = answeredCount ? Math.round(timeSum / answeredCount) : 0;
    return {
      total,
      right,
      wrong,
      skipped,
      slowCount,
      jeeScore,
      maxScore,
      negLost: wrong,
      fastRight,
      slowRight,
      fastWrong,
      slowWrong,
      estPercentile,
      branches,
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
      <section className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--muted)]">JEE Score (+4/−1)</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
            {summary.jeeScore >= 0 ? `+${summary.jeeScore}` : summary.jeeScore}
            <span className="text-xs font-normal text-[var(--muted)]"> / {summary.maxScore}</span>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--chem)]/40 bg-[var(--surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--muted)]">Est. %ile Band</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--chem)]">
            {summary.estPercentile}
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
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-1">
          <div className="text-xs text-[var(--muted)]">Slow (&gt;25s)</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--sigt)]">
            {summary.slowCount}
          </div>
        </div>
      </section>

      {summary.branches.length > 1 && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Branch-Wise Breakdown
            </h2>
            <span className="text-[11px] font-mono text-[var(--muted)]">
              Est. %ile is indicative from score ratio
            </span>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            {summary.branches.map((b) => {
              const attempted = b.right + b.wrong;
              const acc = attempted > 0 ? Math.round((b.right / attempted) * 100) : 0;
              return (
                <div key={b.id} className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--ink)]">{b.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-[var(--ink)]">
                      {b.score >= 0 ? `+${b.score}` : b.score} / {b.total * 4}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--track)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--sigt)] transition-all duration-300"
                      style={{ width: `${acc}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)] tabular-nums">
                    <span>{b.right}R · {b.wrong}W · {b.skipped}S</span>
                    <span>{acc}% acc</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {summary.right + summary.wrong > 0 && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Time × Accuracy Matrix
            </h2>
            {summary.negLost > 0 && (
              <span className="text-xs font-mono text-[var(--err-text)]">
                Negative penalty: <strong>−{summary.negLost}</strong> · Potential if skipped:{' '}
                <strong>{summary.jeeScore + summary.negLost}/{summary.maxScore}</strong>
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-lg border border-[var(--ok-border)]/45 bg-[var(--ok-tint)]/45 p-3 space-y-0.5">
              <div className="text-[11px] font-semibold text-[var(--ok-text)]">Sharp &amp; Right</div>
              <div className="font-mono text-xl font-semibold tabular-nums text-[var(--ink)]">{summary.fastRight}</div>
              <div className="text-[10px] text-[var(--muted)]">≤25s · Correct</div>
            </div>
            <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 space-y-0.5">
              <div className="text-[11px] font-semibold text-[var(--ink-2)]">Slow &amp; Right</div>
              <div className="font-mono text-xl font-semibold tabular-nums text-[var(--ink)]">{summary.slowRight}</div>
              <div className="text-[10px] text-[var(--muted)]">&gt;25s · Speed up</div>
            </div>
            <div className="rounded-lg border border-[var(--accent-warm)]/45 bg-[var(--rev-tint)]/55 p-3 space-y-0.5">
              <div className="text-[11px] font-semibold text-[var(--accent-warm)]">Rushed Wrong</div>
              <div className="font-mono text-xl font-semibold tabular-nums text-[var(--ink)]">{summary.fastWrong}</div>
              <div className="text-[10px] text-[var(--muted)]">≤25s · Silly trap</div>
            </div>
            <div className="rounded-lg border border-[var(--err-border)]/45 bg-[var(--err-tint)]/50 p-3 space-y-0.5">
              <div className="text-[11px] font-semibold text-[var(--err-text)]">Time-Sink Wrong</div>
              <div className="font-mono text-xl font-semibold tabular-nums text-[var(--ink)]">{summary.slowWrong}</div>
              <div className="text-[10px] text-[var(--muted)]">&gt;25s · Skip earlier</div>
            </div>
          </div>
        </section>
      )}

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
