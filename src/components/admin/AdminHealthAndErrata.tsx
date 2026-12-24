import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, ShieldAlert, Wrench } from 'lucide-react';
import { CHAPTERS, SVG_GRAPHS } from '../../data/questionBank';
import type { ErrataReport, ErrataStatus, Question } from '../../types/grit';
import { auditQuestionBank, sanitizeCsvCell } from '../../utils/adminCommandLogic';
import { formatRelativeDate } from '../../utils/gritLogic';

interface AdminHealthAndErrataProps {
  allQuestions: Question[];
  customQuestionIds: Set<string>;
  errataReports: ErrataReport[];
  onUpdateErrata: (id: string, status: ErrataStatus, adminNote: string) => Promise<void>;
  onJumpEditQuestion: (questionId: string) => void;
  onNotify: (msg: string) => void;
}

export function AdminHealthAndErrata({
  allQuestions,
  customQuestionIds,
  errataReports,
  onUpdateErrata,
  onJumpEditQuestion,
  onNotify,
}: AdminHealthAndErrataProps) {
  const [subTab, setSubTab] = useState<'health' | 'errata'>('health');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [errataFilter, setErrataFilter] = useState<'all' | ErrataStatus>('open');
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const report = useMemo(
    () =>
      auditQuestionBank(
        allQuestions,
        CHAPTERS.map((c) => c.id),
        SVG_GRAPHS
      ),
    [allQuestions]
  );

  const filteredIssues = useMemo(
    () =>
      report.issues.filter((i) => severityFilter === 'all' || i.severity === severityFilter),
    [report.issues, severityFilter]
  );

  const filteredErrata = useMemo(
    () =>
      errataReports.filter((e) => errataFilter === 'all' || e.status === errataFilter),
    [errataFilter, errataReports]
  );

  const exportIssuesCsv = () => {
    const lines = ['severity,kind,chapterId,questionId,summary,detail'];
    for (const i of filteredIssues) {
      lines.push(
        [i.severity, i.kind, i.chapterId, i.questionId || '', i.summary, i.detail]
          .map(sanitizeCsvCell)
          .join(',')
      );
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'grit_bank_health_audit.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3 dark:border-[#1c2633]">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('health')}
            className={`border px-3 py-1.5 font-mono text-xs uppercase tracking-wider ${
              subTab === 'health'
                ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                : 'border-slate-300 text-slate-600 dark:border-[#1c2633] dark:text-slate-400'
            }`}
          >
            23-Ch Bank Health ({report.score}/100)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('errata')}
            className={`border px-3 py-1.5 font-mono text-xs uppercase tracking-wider ${
              subTab === 'errata'
                ? 'border-teal-600 bg-teal-600 text-white dark:border-[#2dd4bf] dark:bg-[#2dd4bf] dark:text-[#070a0f]'
                : 'border-slate-300 text-slate-600 dark:border-[#1c2633] dark:text-slate-400'
            }`}
          >
            Errata Queue ({errataReports.filter((e) => e.status === 'open').length} open)
          </button>
        </div>

        {subTab === 'health' && (
          <button
            type="button"
            onClick={exportIssuesCsv}
            className="inline-flex items-center gap-1.5 border border-slate-300 px-3 py-1.5 font-mono text-xs uppercase hover:border-teal-500 dark:border-[#1c2633]"
          >
            <Download className="h-3.5 w-3.5" /> Export Audit CSV
          </button>
        )}
      </div>

      {subTab === 'health' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {[
              ['Health Score', `${report.score}/100`, report.score >= 85 ? 'text-emerald-500' : 'text-amber-500'],
              ['Active Items', String(report.totalQuestions), 'text-slate-900 dark:text-white'],
              ['Critical', String(report.counts.critical), 'text-rose-500'],
              ['Warnings', String(report.counts.warning), 'text-amber-500'],
              ['SVGs Linked', String(report.totalSvgs), 'text-teal-600 dark:text-[#2dd4bf]'],
            ].map(([lbl, val, cls]) => (
              <div
                key={lbl}
                className="border border-slate-300 bg-white p-4 dark:border-[#1c2633] dark:bg-[#0c1118]"
              >
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{lbl}</div>
                <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${cls}`}>{val}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-[#1c2633]">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Detected Issues ({filteredIssues.length})
                </span>
                <div className="flex gap-1">
                  {(['all', 'critical', 'warning', 'info'] as const).map((sv) => (
                    <button
                      key={sv}
                      type="button"
                      onClick={() => setSeverityFilter(sv)}
                      className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                        severityFilter === sv
                          ? 'border-teal-600 text-teal-700 dark:border-[#2dd4bf] dark:text-[#2dd4bf]'
                          : 'border-slate-300 text-slate-500 dark:border-[#1c2633]'
                      }`}
                    >
                      {sv}
                    </button>
                  ))}
                </div>
              </div>
              <div className="max-h-[420px] divide-y divide-slate-200 overflow-y-auto dark:divide-[#1c2633]">
                {filteredIssues.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 p-10 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" /> Zero issues in this severity filter.
                  </div>
                ) : (
                  filteredIssues.slice(0, 120).map((issue) => (
                    <div key={issue.id} className="flex items-start justify-between gap-3 px-4 py-3 text-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-mono text-[10px] uppercase">
                          {issue.severity === 'critical' ? (
                            <ShieldAlert className="h-3.5 w-3.5 text-rose-500" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                          )}
                          <span className={issue.severity === 'critical' ? 'text-rose-500' : issue.severity === 'warning' ? 'text-amber-500' : 'text-slate-500'}>
                            {issue.severity} · {issue.kind.replace('_', ' ')}
                          </span>
                          <span className="text-slate-400">{issue.chapterId}</span>
                        </div>
                        <div className="mt-1 font-semibold">{issue.summary}</div>
                        <div className="truncate text-slate-500 dark:text-slate-400">{issue.detail}</div>
                      </div>
                      {issue.questionId && customQuestionIds.has(issue.questionId) && (
                        <button
                          type="button"
                          onClick={() => onJumpEditQuestion(issue.questionId!)}
                          className="shrink-0 border border-slate-300 px-2 py-1 font-mono text-[10px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
              <div className="border-b border-slate-200 px-4 py-3 font-mono text-xs font-semibold uppercase tracking-wider dark:border-[#1c2633]">
                23-Chapter Coverage Matrix
              </div>
              <div className="max-h-[420px] overflow-y-auto">
                <table className="w-full border-collapse text-left text-[11px]">
                  <thead className="sticky top-0 bg-slate-50 font-mono text-[10px] uppercase text-slate-500 dark:bg-[#070a0f]">
                    <tr>
                      <th className="px-3 py-2">Chapter</th>
                      <th className="px-3 py-2 text-right">Total</th>
                      <th className="px-3 py-2 text-right">NTA</th>
                      <th className="px-3 py-2 text-right">SVG</th>
                      <th className="px-3 py-2 text-right">No Trap</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono tabular-nums dark:divide-[#1c2633]">
                    {report.coverage.map((row) => (
                      <tr key={row.chapterId}>
                        <td className="px-3 py-1.5 uppercase">{row.chapterId}</td>
                        <td className="px-3 py-1.5 text-right">{row.total}</td>
                        <td className="px-3 py-1.5 text-right">{row.nta}</td>
                        <td className="px-3 py-1.5 text-right">{row.withSvg}</td>
                        <td className={`px-3 py-1.5 text-right ${row.missingTrap > 0 ? 'text-amber-500 font-bold' : 'text-slate-400'}`}>
                          {row.missingTrap}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="border border-slate-300 bg-white dark:border-[#1c2633] dark:bg-[#0c1118]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 dark:border-[#1c2633]">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
              Student Errata Reports ({filteredErrata.length})
            </span>
            <div className="flex gap-1">
              {(['open', 'resolved', 'dismissed', 'all'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setErrataFilter(st)}
                  className={`border px-2 py-0.5 font-mono text-[10px] uppercase ${
                    errataFilter === st
                      ? 'border-teal-600 text-teal-700 dark:border-[#2dd4bf] dark:text-[#2dd4bf]'
                      : 'border-slate-300 text-slate-500 dark:border-[#1c2633]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredErrata.length === 0 ? (
            <div className="p-10 text-center font-mono text-xs text-slate-500">
              No {errataFilter === 'all' ? '' : errataFilter} errata reports. Students can flag issues directly inside any quiz card.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-[#1c2633]">
              {filteredErrata.map((er) => (
                <div key={er.id} className="space-y-2.5 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
                        <span className="font-bold text-teal-700 dark:text-[#2dd4bf]">
                          {er.questionId}
                        </span>
                        <span>{er.chapterId}</span>
                        <span className="border border-slate-300 px-1.5 py-0.5 dark:border-[#1c2633]">
                          {er.reason.replace('_', ' ')}
                        </span>
                        <span
                          className={
                            er.status === 'open'
                              ? 'text-rose-500 font-bold'
                              : er.status === 'resolved'
                              ? 'text-emerald-500 font-bold'
                              : 'text-slate-400'
                          }
                        >
                          {er.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm">{er.message}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-500">
                        Reported by {er.reportedByEmail} · {er.createdAtMs ? formatRelativeDate(er.createdAtMs) : 'just now'}
                      </p>
                    </div>
                    {customQuestionIds.has(er.questionId) && (
                      <button
                        type="button"
                        onClick={() => onJumpEditQuestion(er.questionId)}
                        className="inline-flex items-center gap-1 border border-slate-300 px-2.5 py-1 font-mono text-[10px] uppercase hover:border-teal-500 dark:border-[#1c2633]"
                      >
                        <Wrench className="h-3 w-3" /> Fix Question
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={draftNotes[er.id] ?? er.adminNote}
                      onChange={(e) => setDraftNotes({ ...draftNotes, [er.id]: e.target.value })}
                      placeholder="Admin resolution note…"
                      className="min-w-[220px] flex-1 border border-slate-300 bg-transparent px-2.5 py-1 text-xs outline-none focus:border-teal-500 dark:border-[#1c2633]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdateErrata(er.id, 'resolved', draftNotes[er.id] ?? er.adminNote);
                        onNotify(`Resolved errata on ${er.questionId}`);
                      }}
                      className="bg-emerald-600 px-3 py-1 font-mono text-[10px] uppercase text-white"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await onUpdateErrata(er.id, 'dismissed', draftNotes[er.id] ?? er.adminNote);
                        onNotify(`Dismissed errata on ${er.questionId}`);
                      }}
                      className="border border-slate-300 px-3 py-1 font-mono text-[10px] uppercase dark:border-[#1c2633]"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
