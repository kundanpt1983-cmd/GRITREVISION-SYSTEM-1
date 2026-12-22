import { useEffect } from 'react';
import { Play, X } from 'lucide-react';
import { ALL_QUESTIONS, CH_MAP } from '../data/questionBank';
import type { ChapterId, StudentProgress } from '../types/grit';

interface BoxModalProps {
  chapterId: ChapterId | null;
  progress: StudentProgress;
  onClose: () => void;
  onStartBox: (chapterId: ChapterId, boxName: string) => void;
  onStartChapter: (chapterId: ChapterId) => void;
}

export function BoxModal({
  chapterId,
  progress,
  onClose,
  onStartBox,
  onStartChapter,
}: BoxModalProps) {
  useEffect(() => {
    if (!chapterId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chapterId, onClose]);

  if (!chapterId) return null;
  const ch = CH_MAP[chapterId];
  if (!ch) return null;

  const chQuestions = ALL_QUESTIONS.filter((q) => q.ch === chapterId);
  const boxMap = new Map<string, { total: number; mastered: number; weak: number; tsLabel: string }>();

  for (const q of chQuestions) {
    const cur = boxMap.get(q.box) ?? { total: 0, mastered: 0, weak: 0, tsLabel: q.tsLabel };
    cur.total += 1;
    if (progress.mastered[q.id]) cur.mastered += 1;
    if (progress.weak[q.id]) cur.weak += 1;
    boxMap.set(q.box, cur);
  }

  const boxes = Array.from(boxMap.entries());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="box-modal-title"
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--line)]">
          <div>
            <div className="text-xs font-medium text-[var(--muted)]">
              Mind Map Micro-Sprints · {ch.dur} video · {chQuestions.length} MCQs
            </div>
            <h2
              id="box-modal-title"
              className="font-serif-editorial text-xl font-medium text-[var(--ink)] mt-0.5"
            >
              {ch.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close boxes modal"
            className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto divide-y divide-[var(--line)]">
          {boxes.map(([boxName, stat]) => {
            const pct = stat.total ? Math.round((stat.mastered / stat.total) * 100) : 0;
            return (
              <div
                key={boxName}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-[var(--sidebar)] transition"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-[var(--ink)] truncate">{boxName}</div>
                  <div className="mt-0.5 text-xs text-[var(--muted)] font-mono tabular-nums">
                    {stat.mastered}/{stat.total} mastered ({pct}%)
                    {stat.weak > 0 && ` · ${stat.weak} weak`} · starts {stat.tsLabel}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onStartBox(chapterId, boxName)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--selected)] transition cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  Drill Box
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-[var(--line)] bg-[var(--sidebar)]">
          <span className="text-xs text-[var(--muted)]">
            {boxes.length} boxes available
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onStartChapter(chapterId)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Full Chapter Sprint
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
