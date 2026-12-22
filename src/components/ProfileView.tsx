import { useEffect, useState } from 'react';
import { Check, Flame, LogOut, Target } from 'lucide-react';
import type { StudentDetails, StudyStreak } from '../types/grit';
import { MAX_SAFE_MARKS } from '../utils/gritLogic';
import {
  ATTEMPT_SESSIONS,
  ATTEMPT_YEARS,
  calculateProfileCompletion,
  clampStudentDetails,
  CUSTOM_AVATAR_IDS,
  getEffectiveStreak,
  isOnboardingReady,
  STUDENT_CLASSES,
  TARGET_EXAMS,
} from '../utils/profileLogic';
import { AVATAR_PRESETS, StudentAvatar } from './StudentAvatar';

interface ProfileViewProps {
  displayName: string;
  email: string;
  photoURL: string;
  googlePhotoURL: string;
  studentProfile: StudentDetails;
  streak: StudyStreak;
  isOnboarding?: boolean;
  saving?: boolean;
  onSave: (payload: {
    displayName: string;
    photoURL: string;
    studentProfile: StudentDetails;
  }) => Promise<void>;
  onSignOut?: () => void;
}

export function ProfileView({
  displayName,
  email,
  photoURL,
  googlePhotoURL,
  studentProfile,
  streak,
  isOnboarding = false,
  saving = false,
  onSave,
  onSignOut,
}: ProfileViewProps) {
  const [name, setName] = useState(displayName);
  const [avatar, setAvatar] = useState(photoURL || (googlePhotoURL ? googlePhotoURL : 'avatar:atom'));
  const [details, setDetails] = useState<StudentDetails>(studentProfile);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(displayName);
    setAvatar(photoURL || googlePhotoURL || 'avatar:atom');
    setDetails(studentProfile);
  }, [displayName, photoURL, googlePhotoURL, studentProfile]);

  const completion = calculateProfileCompletion(name, avatar, details);
  const ready = isOnboardingReady(name, details);
  const effStreak = getEffectiveStreak(streak);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!details.studentClass || !details.targetExam || !details.attemptYear.trim()) {
      setError('Please choose your class, target exam, and attempt year to continue.');
      return;
    }
    await onSave({
      displayName: name.trim().slice(0, 120),
      photoURL: avatar.slice(0, 500),
      studentProfile: clampStudentDetails(details),
    });
  };

  return (
    <main
      className={
        isOnboarding
          ? 'min-h-screen bg-[var(--paper)] text-[var(--ink)] flex items-center justify-center p-5 py-10'
          : 'max-w-4xl mx-auto px-5 py-8 space-y-6'
      }
    >
      <div className={isOnboarding ? 'w-full max-w-3xl space-y-6' : 'space-y-6'}>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--line)]">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[var(--sigt)] uppercase tracking-wider font-semibold">
              {isOnboarding ? 'Welcome · Step 1 of 1' : 'Student Profile'}
            </div>
            <h1 className="font-serif-editorial text-3xl font-medium tracking-tight">
              {isOnboarding ? 'Complete your study profile' : 'Profile & Study Goals'}
            </h1>
            <p className="text-sm text-[var(--muted)] max-w-xl">
              {isOnboarding
                ? 'Set up your exam target, daily question goal, and avatar before entering the practice hub.'
                : 'Update your details anytime. Goals personalize your Hub countdown, streak meter, and target score.'}
            </p>
          </div>
          {isOnboarding && onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-2)] hover:border-[var(--ink)] self-start cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          )}
        </div>

        {/* Profile Completion Bar + Streak Summary */}
        <section className="grid gap-4 sm:grid-cols-12">
          <div
            className={`${
              isOnboarding ? 'sm:col-span-12' : 'sm:col-span-7'
            } rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-2.5`}
          >
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--ink)]">Profile completion</span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ok-text)]">
                {completion.percent}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--track)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--ok-border)] transition-all duration-300"
                style={{ width: `${completion.percent}%` }}
              />
            </div>
            <div className="text-xs text-[var(--muted)]">
              {completion.missing.length === 0
                ? 'All profile details completed.'
                : `Missing: ${completion.missing.join(', ')}`}
            </div>
          </div>

          {!isOnboarding && (
            <div className="sm:col-span-5 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)]">
                  <Flame className="w-3.5 h-3.5 text-[var(--sigt)]" />
                  Study Streak
                </div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-[var(--ink)]">
                  {effStreak.current}d
                </div>
                <div className="text-xs text-[var(--muted)] font-mono tabular-nums">
                  Best: {effStreak.longest}d · Today: {effStreak.todayCount}/{details.dailyGoal}
                </div>
              </div>
              <div className="text-right space-y-0.5">
                <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--muted)]">
                  <Target className="w-3.5 h-3.5 text-[var(--ok-border)]" />
                  Goal
                </div>
                <div className="font-mono text-lg font-semibold tabular-nums text-[var(--ink)]">
                  {details.targetScore}/{MAX_SAFE_MARKS}
                </div>
                <div className="text-[11px] text-[var(--muted)]">marks target</div>
              </div>
            </div>
          )}
        </section>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Avatar Picker */}
          <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <StudentAvatar name={name || 'Student'} photoURL={avatar} size="lg" />
              <div className="space-y-1">
                <div className="text-sm font-semibold text-[var(--ink)]">Profile Avatar</div>
                <p className="text-xs text-[var(--muted)]">
                  {email || 'Local practice profile'} · Choose your Google photo or a custom chemistry emblem.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {googlePhotoURL && (
                <button
                  type="button"
                  onClick={() => setAvatar(googlePhotoURL)}
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    avatar === googlePhotoURL
                      ? 'border-[var(--ink)] bg-[var(--selected)] text-[var(--ink)]'
                      : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)] hover:border-[var(--ink)]'
                  }`}
                >
                  <StudentAvatar name={name} photoURL={googlePhotoURL} size="xs" />
                  Google Photo
                </button>
              )}

              {CUSTOM_AVATAR_IDS.map((id) => {
                const value = `avatar:${id}`;
                const preset = AVATAR_PRESETS[id];
                const selected = avatar === value;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setAvatar(value)}
                    title={preset.label}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                      selected
                        ? 'border-[var(--ink)] bg-[var(--selected)] text-[var(--ink)]'
                        : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)] hover:border-[var(--ink)]'
                    }`}
                  >
                    <StudentAvatar name={name} photoURL={value} size="xs" />
                    <span className="hidden sm:inline">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Identity & Academic Details */}
          <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-5">
            <h2 className="font-serif-editorial text-lg font-medium">Identity & Exam Details</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Full Name <span className="text-[var(--sigt)]">*</span>
                </span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">Nickname</span>
                <input
                  type="text"
                  maxLength={40}
                  value={details.nickname}
                  onChange={(e) => setDetails({ ...details, nickname: e.target.value })}
                  placeholder="How should we greet you?"
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Class / Grade <span className="text-[var(--sigt)]">*</span>
                </span>
                <select
                  required
                  value={details.studentClass}
                  onChange={(e) =>
                    setDetails({ ...details, studentClass: e.target.value as StudentDetails['studentClass'] })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
                >
                  <option value="">Select class...</option>
                  {STUDENT_CLASSES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Target Exam <span className="text-[var(--sigt)]">*</span>
                </span>
                <select
                  required
                  value={details.targetExam}
                  onChange={(e) =>
                    setDetails({ ...details, targetExam: e.target.value as StudentDetails['targetExam'] })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
                >
                  <option value="">Select target exam...</option>
                  {TARGET_EXAMS.map((ex) => (
                    <option key={ex} value={ex}>
                      {ex}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Attempt Year <span className="text-[var(--sigt)]">*</span>
                </span>
                <select
                  required
                  value={details.attemptYear}
                  onChange={(e) => setDetails({ ...details, attemptYear: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
                >
                  {ATTEMPT_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">Exam Session</span>
                <select
                  value={details.attemptSession}
                  onChange={(e) => setDetails({ ...details, attemptSession: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
                >
                  {ATTEMPT_SESSIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">Coaching or School Name</span>
                <input
                  type="text"
                  maxLength={100}
                  value={details.coaching}
                  onChange={(e) => setDetails({ ...details, coaching: e.target.value })}
                  placeholder="e.g. Allen, Resonance, DPS, or Self Study"
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)]"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Batch / Class Code <span className="text-[var(--muted)] font-normal">(optional)</span>
                </span>
                <input
                  type="text"
                  maxLength={24}
                  value={details.batchCode || ''}
                  onChange={(e) =>
                    setDetails({
                      ...details,
                      batchCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24),
                    })
                  }
                  placeholder="e.g. JEE2027-A"
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm font-mono text-[var(--ink)] uppercase"
                />
              </label>
            </div>
          </section>

          {/* Study Goals & Personalization */}
          <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-5">
            <h2 className="font-serif-editorial text-lg font-medium">Goals & Hub Personalization</h2>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">Target Exam Date</span>
                <input
                  type="date"
                  value={details.examDate}
                  onChange={(e) => setDetails({ ...details, examDate: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] font-mono"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Daily Question Goal (5–200)
                </span>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={details.dailyGoal}
                  onChange={(e) =>
                    setDetails({ ...details, dailyGoal: Math.min(200, Math.max(5, Number(e.target.value) || 30)) })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] font-mono"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Target Score (4–{MAX_SAFE_MARKS} marks)
                </span>
                <input
                  type="number"
                  min={4}
                  max={MAX_SAFE_MARKS}
                  value={details.targetScore}
                  onChange={(e) =>
                    setDetails({
                      ...details,
                      targetScore: Math.min(MAX_SAFE_MARKS, Math.max(4, Number(e.target.value) || 24)),
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] font-mono"
                />
              </label>
            </div>

            <label className="space-y-1.5 block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--ink-2)]">
                  Study Bio / Motivation Note
                </span>
                <span className="text-[11px] font-mono text-[var(--muted)] tabular-nums">
                  {details.bio.length}/240
                </span>
              </div>
              <textarea
                rows={2}
                maxLength={240}
                value={details.bio}
                onChange={(e) => setDetails({ ...details, bio: e.target.value })}
                placeholder="Write a short reminder displayed on your Chapters Hub..."
                className="w-full px-3 py-2.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] resize-none"
              />
            </label>
          </section>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--err-border)]/50 bg-[var(--err-tint)] px-4 py-2.5 text-xs text-[var(--err-text)]"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={saving || (isOnboarding && !ready)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[var(--ink)] text-[var(--paper)] hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {saving
                ? 'Saving...'
                : isOnboarding
                ? 'Save & Enter Practice Hub'
                : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
