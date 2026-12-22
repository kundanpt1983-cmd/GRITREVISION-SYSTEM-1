import { useMemo, useState } from 'react';
import { CalendarDays, Check, Play, X } from 'lucide-react';
import type { ChapterId, Question, StudentProgress, UiLang } from '../types/grit';
import {
  buildCrunchPlan,
  loadCrunchDone,
  saveCrunchDone,
  type CrunchTask,
} from '../utils/upgradeLogic';

interface CrunchPlannerModalProps {
  open: boolean;
  progress: StudentProgress;
  questions: Question[];
  daysLeft: number | null;
  uiLang: UiLang;
  onClose: () => void;
  onLaunchTask: (action: CrunchTask['action'], chapterId?: ChapterId) => void;
}

export function CrunchPlannerModal({
  open,
  progress,
  questions,
  daysLeft,
  uiLang,
  onClose,
  onLaunchTask,
}: CrunchPlannerModalProps) {
  const [doneIds, setDoneIds] = useState<string[]>(() => loadCrunchDone());

  const tasks = useMemo(
    () => buildCrunchPlan(progress, questions, daysLeft),
    [progress, questions, daysLeft]
  );

  if (!open) return null;

  const grouped = new Map<number, CrunchTask[]>();
  for (const t of tasks) {
    const list = grouped.get(t.dayOffset) ?? [];
    list.push(t);
    grouped.set(t.dayOffset, list);
  }

  const toggleDone = (id: string) => {
    setDoneIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveCrunchDone(next);
      return next;
    });
  };

  const completedCount = tasks.filter((t) => doneIds.includes(t.id)).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Exam-week crunch planner"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl flex flex-col overflow-hidden anim-view-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[var(--sigt)]" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                {uiLang === 'hi' ? 'Exam-Week Crunch Plan' : 'Exam-Week Crunch Planner'}
              </h2>
              <div className="text-[11px] font-mono text-[var(--muted)]">
                {daysLeft !== null && daysLeft > 0 ? `${daysLeft} days to exam · ` : ''}
                {completedCount}/{tasks.length} tasks done
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close crunch planner"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {Array.from(grouped.entries()).map(([day, list]) => (
            <div key={day} className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-[var(--sigt)] font-semibold">
                {day === 0 ? 'Today' : day === 1 ? 'Tomorrow' : `Day ${day + 1}`}
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] divide-y divide-[var(--line)] overflow-hidden">
                {list.map((t) => {
                  const isDone = doneIds.includes(t.id);
                  return (
                    <div
                      key={t.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => toggleDone(t.id)}
                        className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border inline-flex items-center justify-center shrink-0 transition ${
                            isDone
                              ? 'bg-[var(--ok-border)] border-[var(--ok-border)] text-white'
                              : 'border-[var(--line)] bg-[var(--surface)]'
                          }`}
                        >
                          {isDone && <Check className="w-3 h-3" />}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-medium truncate ${
                              isDone ? 'line-through text-[var(--muted)]' : 'text-[var(--ink)]'
                            }`}
                          >
                            {t.label}
                          </div>
                          <div className="text-[11px] font-mono text-[var(--muted)]">
                            {t.focus} · ~{t.minutes}m
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onLaunchTask(t.action, t.chapterId);
                        }}
                        className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--sigt)] shrink-0 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        Start
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
