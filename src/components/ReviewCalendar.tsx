import { useMemo, useState } from 'react';
import { CalendarDays, Play } from 'lucide-react';
import { CH_MAP } from '../data/questionBank';
import type { MasteredEntry, Question } from '../types/grit';
import { buildReviewCalendar } from '../utils/labLogic';

interface ReviewCalendarProps {
  mastered: Record<string, MasteredEntry>;
  questions: Question[];
  onStartSprint: (title: string, qs: Question[]) => void;
}

export function ReviewCalendar({ mastered, questions, onStartSprint }: ReviewCalendarProps) {
  const buckets = useMemo(() => buildReviewCalendar(mastered, questions, 28), [mastered, questions]);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const qById = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const maxCount = Math.max(1, ...buckets.map((b) => b.count));
  const selected = buckets[selectedIdx] ?? buckets[0];
  const selectedQs = selected.questionIds
    .map((id) => qById.get(id))
    .filter((q): q is Question => Boolean(q));

  const chBreakdown = useMemo(() => {
    const m = new Map<string, number>();
    for (const q of selectedQs) {
      const label = CH_MAP[q.ch]?.short ?? q.ch;
      m.set(label, (m.get(label) ?? 0) + 1);
    }
    return Array.from(m.entries());
  }, [selectedQs]);

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[var(--sigt)]" />
          <h3 className="font-serif-editorial text-lg font-semibold text-[var(--ink)]">
            28-Day Spaced-Repetition Calendar
          </h3>
        </div>
        <span className="text-[11px] font-mono text-[var(--muted)]">
          3 → 7 → 14 day intervals
        </span>
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {buckets.map((b, i) => {
          const intensity = b.count / maxCount;
          const active = i === selectedIdx;
          const bg =
            b.count === 0
              ? 'var(--paper)'
              : `color-mix(in srgb, var(--sigt) ${Math.round(14 + intensity * 48)}%, var(--surface))`;
          return (
            <button
              key={b.dateKey}
              type="button"
              onClick={() => setSelectedIdx(i)}
              style={{ backgroundColor: bg }}
              className={`p-2 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between min-h-[54px] ${
                active
                  ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]'
                  : 'border-[var(--line)] hover:border-[var(--sigt)]'
              }`}
            >
              <span className="text-[9px] font-mono text-[var(--muted)]">
                {i === 0 ? 'Today' : `${b.monthShort} ${b.dayLabel}`}
              </span>
              <span className={`font-mono text-xs font-bold tabular-nums ${b.count > 0 ? 'text-[var(--ink)]' : 'text-[var(--muted)]'}`}>
                {b.count > 0 ? `${b.count} Q` : '·'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-[var(--ink)]">
            {selected.offsetDays === 0 ? 'Due Today' : `${selected.weekdayShort}, ${selected.monthShort} ${selected.dayLabel}`} · {selectedQs.length} question{selectedQs.length === 1 ? '' : 's'}
          </div>
          <div className="text-[11px] font-mono text-[var(--muted)]">
            {chBreakdown.length
              ? chBreakdown.map(([ch, c]) => `${ch} (${c})`).join(' · ')
              : 'No reviews scheduled for this day.'}
          </div>
        </div>
        {selectedQs.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onStartSprint(
                selected.offsetDays === 0
                  ? 'Due Today Review'
                  : `Review · ${selected.monthShort} ${selected.dayLabel}`,
                selectedQs
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
          >
            <Play className="w-3 h-3" />
            Drill {selectedQs.length}
          </button>
        )}
      </div>
    </div>
  );
}
