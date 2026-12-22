import { useRef, useState } from 'react';
import {
  Cloud,
  Download,
  History,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  BackupReason,
  BackupSnapshot,
  SprintRecord,
  StudentProfile,
  StudentProgress,
  StudentStats,
} from '../types/grit';
import { ALL_QUESTIONS } from '../data/questionBank';
import { formatRelativeDate, MAX_SAFE_MARKS } from '../utils/gritLogic';
import { StudentAvatar } from './StudentAvatar';

interface BackupsViewProps {
  isSignedIn: boolean;
  profile: StudentProfile | null;
  progress: StudentProgress;
  stats: StudentStats;
  backups: BackupSnapshot[];
  sprints: SprintRecord[];
  loadingLists: boolean;
  busyAction: string | null;
  onGoogleSignIn: () => void;
  onToggleAutoBackup: () => void;
  onCreateBackup: (label: string) => Promise<void>;
  onRestoreBackup: (snapshot: BackupSnapshot) => Promise<void>;
  onDeleteBackup: (backupId: string) => Promise<void>;
  onDeleteSprint: (sprintId: string) => Promise<void>;
  onImportProgressJson: (raw: unknown) => Promise<void>;
  onClearWeakBank: () => Promise<void>;
  onResetAllProgress: () => Promise<void>;
  onRefresh: () => Promise<void>;
}

const REASON_LABELS: Record<BackupReason, string> = {
  manual: 'Manual',
  auto_sprint: 'Auto · Sprint',
  pre_restore: 'Safety · Pre-restore',
  pre_reset: 'Safety · Pre-reset',
  import: 'Imported',
};

export function BackupsView({
  isSignedIn,
  profile,
  progress,
  stats,
  backups,
  sprints,
  loadingLists,
  busyAction,
  onGoogleSignIn,
  onToggleAutoBackup,
  onCreateBackup,
  onRestoreBackup,
  onDeleteBackup,
  onDeleteSprint,
  onImportProgressJson,
  onClearWeakBank,
  onResetAllProgress,
  onRefresh,
}: BackupsViewProps) {
  const [label, setLabel] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClearWeak, setConfirmClearWeak] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<BackupSnapshot | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const exportJson = (data: StudentProgress, fileName: string) => {
    const payload = {
      app: 'GRIT Physical Chemistry CBT',
      exportedAt: new Date().toISOString(),
      progress: data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { progress?: unknown } | Record<string, unknown>;
      const rawProgress =
        parsed && typeof parsed === 'object' && 'progress' in parsed
          ? (parsed as { progress: unknown }).progress
          : parsed;
      await onImportProgressJson(rawProgress);
    } catch {
      setImportError('Could not read that JSON file. Export a GRIT backup JSON and try again.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateBackup(label.trim() || `Snapshot (${stats.masteredCount} mastered)`);
    setLabel('');
  };

  return (
    <main className="max-w-5xl mx-auto px-5 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[var(--muted)] tabular-nums">
            {stats.masteredCount}/{ALL_QUESTIONS.length} mastered · {stats.weakCount} weak · {stats.safeMarks}/{MAX_SAFE_MARKS} marks
          </div>
          <h1 className="font-serif-editorial text-3xl font-medium tracking-tight">
            Cloud Backups & Data Vault
          </h1>
        </div>

        {isSignedIn && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loadingLists}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50 cursor-pointer self-start sm:self-auto"
          >
            <History className="w-3.5 h-3.5" />
            {loadingLists ? 'Refreshing...' : 'Refresh Vault'}
          </button>
        )}
      </div>

      {/* Account / Sync Card */}
      {!isSignedIn ? (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sigt)]">
              <Cloud className="w-4 h-4" />
              Local Browser Storage Only
            </div>
            <h2 className="font-serif-editorial text-xl font-medium text-[var(--ink)]">
              Sign in with Google to enable isolated cloud backups
            </h2>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Your current progress stays in this browser until you sign in. Connecting Google saves it into your private database, records sprint history, and creates point-in-time recovery snapshots.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoogleSignIn}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 shrink-0 cursor-pointer"
          >
            Sign in with Google
          </button>
        </section>
      ) : (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--line)]">
            <div className="flex items-center gap-3 min-w-0">
              <StudentAvatar
                name={profile?.displayName || 'Student'}
                photoURL={profile?.photoURL || ''}
                size="md"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--ink)] truncate">
                  {profile?.displayName || 'Student'}
                </div>
                <div className="text-xs text-[var(--muted)] truncate">
                  {profile?.email || 'Verified Google account'} · Private cloud vault active
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleAutoBackup}
              disabled={busyAction === 'prefs'}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition cursor-pointer self-start sm:self-auto ${
                profile?.autoBackup
                  ? 'border-[var(--ok-border)]/50 bg-[var(--ok-tint)] text-[var(--ok-text)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Auto-Backup after Sprints: {profile?.autoBackup ? 'On' : 'Off'}
            </button>
          </div>

          <form onSubmit={handleCreateSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={100}
              placeholder="Optional snapshot label (e.g. Before Kinetics Boss Drill)"
              className="flex-1 h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"
            />
            <button
              type="submit"
              disabled={busyAction === 'backup'}
              className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 disabled:opacity-50 shrink-0 cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" />
              {busyAction === 'backup' ? 'Saving...' : 'Backup Now'}
            </button>
          </form>
        </section>
      )}

      {/* Portable JSON & Maintenance */}
      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
        <div className="space-y-0.5">
          <h2 className="font-serif-editorial text-lg font-medium">Portable File & Reset Controls</h2>
          <p className="text-xs text-[var(--muted)]">
            Download a JSON copy for offline safekeeping or restore from an exported file. Resets create a safety snapshot first when signed in.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => exportJson(progress, `grit-backup-${Date.now()}.json`)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Progress JSON
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            disabled={busyAction === 'import'}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {busyAction === 'import' ? 'Importing...' : 'Import Progress JSON'}
          </button>

          <button
            type="button"
            disabled={stats.weakCount === 0}
            onClick={() => setConfirmClearWeak(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] disabled:opacity-50 cursor-pointer"
          >
            Clear Weak Bank ({stats.weakCount})
          </button>

          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--err-border)]/40 text-[var(--err-text)] hover:bg-[var(--err-tint)] cursor-pointer"
          >
            Reset All Progress
          </button>
        </div>

        {importError && (
          <div className="rounded-lg border border-[var(--err-border)]/40 bg-[var(--err-tint)] px-3.5 py-2 text-xs text-[var(--err-text)]">
            {importError}
          </div>
        )}
      </section>

      {/* Immutable Cloud Snapshots */}
      {isSignedIn && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-serif-editorial text-xl font-medium">Cloud Backup Snapshots</h2>
            <span className="text-xs font-mono text-[var(--muted)] tabular-nums">
              {backups.length} saved
            </span>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] divide-y divide-[var(--line)] overflow-hidden">
            {loadingLists && backups.length === 0 ? (
              <div className="p-6 text-xs text-[var(--muted)]">Loading snapshots...</div>
            ) : backups.length === 0 ? (
              <div className="p-6 text-xs text-[var(--muted)]">
                No snapshots yet. Click Backup Now above or complete a sprint to create one automatically.
              </div>
            ) : (
              backups.map((b) => (
                <div
                  key={b.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--sidebar)]/60 transition"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-medium text-[var(--ink)] truncate">{b.label}</div>
                    <div className="text-xs font-mono text-[var(--muted)] tabular-nums">
                      {REASON_LABELS[b.reason] || 'Snapshot'} · {formatRelativeDate(b.createdAtMs)} ·{' '}
                      {b.masteredCount} mastered · {b.weakCount} weak · {b.safeMarks}/{MAX_SAFE_MARKS} marks
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPendingRestore(b)}
                      disabled={busyAction === 'restore'}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restore
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportJson(b.snapshot, `grit-snapshot-${b.id || Date.now()}.json`)
                      }
                      aria-label="Download snapshot JSON"
                      className="p-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    {b.id && (
                      <button
                        type="button"
                        onClick={() => void onDeleteBackup(b.id!)}
                        aria-label="Delete snapshot"
                        className="p-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--err-text)] hover:border-[var(--err-border)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* Recent Sprint History */}
      {isSignedIn && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-serif-editorial text-xl font-medium">Recent Sprint History</h2>
            <span className="text-xs font-mono text-[var(--muted)] tabular-nums">
              {sprints.length} recorded
            </span>
          </div>

          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] overflow-x-auto">
            {sprints.length === 0 ? (
              <div className="p-6 text-xs text-[var(--muted)]">
                Complete any chapter or mixed sprint to log scores and accuracy here.
              </div>
            ) : (
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead className="border-b border-[var(--line)] text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Sprint</th>
                    <th className="px-3 py-3 font-semibold">Mode</th>
                    <th className="px-3 py-3 font-semibold text-right">JEE Score</th>
                    <th className="px-3 py-3 font-semibold text-right">Accuracy</th>
                    <th className="px-3 py-3 font-semibold text-right">Pace</th>
                    <th className="px-3 py-3 font-semibold">Date</th>
                    <th className="px-3 py-3" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)] font-mono tabular-nums">
                  {sprints.map((s) => (
                    <tr key={s.id} className="hover:bg-[var(--sidebar)]/60">
                      <td className="px-4 py-3 font-sans font-medium text-[var(--ink)]">
                        {s.title}
                      </td>
                      <td className="px-3 py-3 font-sans text-[var(--muted)]">
                        {s.blind ? 'Blind Exam' : 'Instant'}
                      </td>
                      <td className="px-3 py-3 text-right text-[var(--ink)]">
                        {s.jeeScore >= 0 ? `+${s.jeeScore}` : s.jeeScore} / {s.maxScore}
                      </td>
                      <td className="px-3 py-3 text-right text-[var(--ok-text)]">
                        {s.accuracy}%
                      </td>
                      <td className="px-3 py-3 text-right text-[var(--muted)]">
                        {s.avgPaceSec}s/Q
                      </td>
                      <td className="px-3 py-3 font-sans text-[var(--muted)]">
                        {formatRelativeDate(s.completedAtMs)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        {s.id && (
                          <button
                            type="button"
                            onClick={() => void onDeleteSprint(s.id!)}
                            aria-label="Delete sprint record"
                            className="p-1 rounded text-[var(--muted)] hover:text-[var(--err-text)] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}

      {/* Inline Confirmations */}
      {pendingRestore && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4 shadow-xl">
            <h2 className="font-serif-editorial text-lg font-medium">Restore this snapshot?</h2>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Restoring &ldquo;{pendingRestore.label}&rdquo; ({pendingRestore.masteredCount} mastered) will save a safety snapshot of your current progress first.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const snap = pendingRestore;
                  setPendingRestore(null);
                  await onRestoreBackup(snap);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--ink)] text-[var(--paper)] cursor-pointer"
              >
                Restore Now
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmClearWeak && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4 shadow-xl">
            <h2 className="font-serif-editorial text-lg font-medium">Clear Weak Bank?</h2>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              This removes all {stats.weakCount} pending Weak Bank items. Your mastered history stays intact.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearWeak(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmClearWeak(false);
                  await onClearWeakBank();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--sigt)] text-white cursor-pointer"
              >
                Clear Weak Bank
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4 shadow-xl">
            <h2 className="font-serif-editorial text-lg font-medium">Reset all progress?</h2>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              This clears mastered, weak, and chapter history counts.
              {isSignedIn
                ? ' A safety snapshot will be saved to your cloud backups automatically before resetting.'
                : ' Export a JSON copy first if you want a backup.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmReset(false);
                  await onResetAllProgress();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--err-border)] text-white cursor-pointer"
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
