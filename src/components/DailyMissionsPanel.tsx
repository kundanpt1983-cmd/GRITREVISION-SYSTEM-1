import { CheckCircle2, Circle, Flame, Trophy } from 'lucide-react';
import type { WeeklyXpSummary } from '../utils/errorLogLogic';

interface DailyMissionsPanelProps {
  summary: WeeklyXpSummary;
  onStartDailyWarmup: () => void;
  hideTitle?: boolean;
}

export function DailyMissionsPanel({
  summary,
  onStartDailyWarmup,
  hideTitle = false,
}: DailyMissionsPanelProps) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        {hideTitle ? (
          <div className="text-xs font-medium text-[var(--muted)]">
            {summary.missions.filter((m) => m.done).length} of {summary.missions.length} daily missions done
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[var(--accent-warm)]" />
            <span className="text-sm font-semibold text-[var(--ink)]">
              Daily Missions &amp; Weekly XP
            </span>
          </div>
        )}
        <div className="flex items-center gap-2 font-mono text-xs text-[var(--muted)] tabular-nums">
          <Flame className="w-3.5 h-3.5 text-[var(--sigt)]" />
          <span>
            <strong className="text-[var(--ink)]">{summary.weeklyXp}</strong> / {summary.weeklyTargetXp} XP ({summary.weeklyPct}%)
          </span>
        </div>
      </div>

      {/* Weekly XP Progress Bar */}
      <div className="h-2 rounded-full bg-[var(--track)] overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[var(--chem)] to-[var(--sigt)] transition-all duration-500"
          style={{ width: `${summary.weeklyPct}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {summary.missions.map((m) => (
          <div
            key={m.id}
            className={`rounded-lg border px-3 py-2.5 flex items-start gap-2.5 transition ${
              m.done
                ? 'border-[var(--ok-border)]/70 bg-[var(--ok-bg)]/40'
                : 'border-[var(--line)] bg-[var(--paper)]'
            }`}
          >
            {m.done ? (
              <CheckCircle2 className="w-4 h-4 text-[var(--ok-border)] shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-4 h-4 text-[var(--muted)] shrink-0 mt-0.5" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-[var(--ink)] leading-snug">
                {m.label}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[var(--muted)]">
                +{m.xp} XP {m.done ? '· Done' : `· ${m.current}/${m.target}`}
              </div>
            </div>
          </div>
        ))}
      </div>

      {summary.missions.some((m) => !m.done) && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onStartDailyWarmup}
            className="text-xs font-semibold text-[var(--chem)] hover:underline cursor-pointer"
          >
            Knock out today’s 5-Q Warmup →
          </button>
        </div>
      )}
    </div>
  );
}
