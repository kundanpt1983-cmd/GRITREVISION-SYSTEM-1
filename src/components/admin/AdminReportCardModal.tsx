import { Printer, X } from 'lucide-react';
import type { MentorNote, StudentProfile } from '../../types/grit';
import type { StudentRiskAssessment } from '../../utils/adminCommandLogic';
import { MAX_SAFE_MARKS } from '../../utils/gritLogic';
import { getLocalDateKey } from '../../utils/profileLogic';

interface AdminReportCardModalProps {
  assessments: StudentRiskAssessment[];
  title?: string;
  mentorNotesByUid?: Record<string, MentorNote[]>;
  onClose: () => void;
}

export function AdminReportCardModal({
  assessments,
  title = 'Parent & Teacher Progress Report Card',
  mentorNotesByUid = {},
  onClose,
}: AdminReportCardModalProps) {
  if (assessments.length === 0) return null;
  const dateKey = getLocalDateKey();

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 px-4 py-8 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Printable progress report card"
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-4 flex items-center justify-between border border-[#1c2633] bg-[#0c1118] px-4 py-3 text-white print:hidden">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#2dd4bf]">
              Print Preview · {assessments.length} {assessments.length === 1 ? 'Student' : 'Students Packet'}
            </p>
            <h2 className="text-sm font-bold">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#2dd4bf] px-3 py-1.5 font-mono text-xs font-semibold uppercase text-[#070a0f]"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="border border-[#1c2633] p-1.5 text-slate-300 hover:text-white"
              aria-label="Close report card"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-8 print:space-y-0">
          {assessments.map((a, idx) => {
            const s: StudentProfile = a.student;
            const notes = mentorNotesByUid[s.uid] || [];
            const pctTarget = Math.min(
              100,
              Math.round((s.stats.safeMarks / Math.max(1, s.studentProfile.targetScore || MAX_SAFE_MARKS)) * 100)
            );
            return (
              <section
                key={s.uid}
                className={`border border-slate-300 bg-white p-8 text-slate-900 print:border-0 print:p-6 ${
                  idx < assessments.length - 1 ? 'print:break-after-page' : ''
                }`}
              >
                <header className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-teal-700">
                      GRIT CHEMISTRY CBT · PROGRESS REPORT CARD
                    </p>
                    <h1 className="mt-1 text-2xl font-black tracking-tight">
                      {s.displayName || 'Student'}
                    </h1>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                      {s.email} · Batch: {s.studentProfile.batchCode || 'UNASSIGNED'} · Class: {s.studentProfile.studentClass || '—'} · Target: {s.studentProfile.targetExam || '—'}
                    </p>
                  </div>
                  <div className="text-right font-mono text-[11px]">
                    <div className="font-bold">Issued {dateKey}</div>
                    <div
                      className={`mt-1 inline-block border px-2 py-0.5 text-[10px] uppercase font-bold ${
                        a.tier === 'critical'
                          ? 'border-red-600 text-red-700'
                          : a.tier === 'warning'
                          ? 'border-amber-600 text-amber-700'
                          : 'border-emerald-600 text-emerald-700'
                      }`}
                    >
                      Status: {a.tier}
                    </div>
                  </div>
                </header>

                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['Safe Marks', `${s.stats.safeMarks} / ${MAX_SAFE_MARKS}`, `${pctTarget}% of goal`],
                    ['Batch Percentile', `${a.percentile}th`, 'Relative rank'],
                    ['Mastered Items', String(s.stats.masteredCount), `${s.stats.weakCount} in Weak Bank`],
                    ['Active Streak', `${a.effectiveStreak}d`, `Best ${s.streak.longest}d · ${s.stats.totalSprints} sprints`],
                  ].map(([k, v, sub]) => (
                    <div key={k} className="border border-slate-300 p-3">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{k}</p>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">{v}</p>
                      <p className="font-mono text-[10px] text-slate-500">{sub}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 border border-slate-300 p-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    Readiness &amp; Attention Notes
                  </p>
                  {a.reasons.length === 0 ? (
                    <p className="mt-1.5 text-sm text-emerald-800">
                      Consistent study cadence across the 23-chapter bank. Keep maintaining daily sprint streaks and clearing due reviews on schedule.
                    </p>
                  ) : (
                    <ul className="mt-1.5 list-disc pl-5 text-sm text-slate-800 space-y-1">
                      {a.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-6 border border-slate-300 p-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    Recent Mentor Feedback
                  </p>
                  {notes.length === 0 ? (
                    <p className="mt-1.5 text-xs text-slate-500">
                      No direct mentor notes logged yet.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {notes.slice(0, 3).map((n) => (
                        <div key={n.id} className="border-l-2 border-teal-600 pl-3 text-xs">
                          <div className="font-semibold text-slate-900">{n.title}</div>
                          <div className="text-slate-700">{n.body}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-10 grid grid-cols-2 gap-12 pt-6 font-mono text-[10px] uppercase tracking-wider text-slate-600">
                  <div className="border-t border-slate-500 pt-2">Mentor Signature (Kundan)</div>
                  <div className="border-t border-slate-500 pt-2">Parent / Guardian Signature</div>
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
