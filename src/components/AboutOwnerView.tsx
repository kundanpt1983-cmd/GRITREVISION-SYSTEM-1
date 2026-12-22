import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Award,
  Camera,
  Check,
  Mail,
  MapPin,
  Pencil,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { ALL_QUESTIONS, CHAPTERS, SVG_GRAPHS } from '../data/questionBank';
import type { OwnerProfile } from '../types/grit';

interface AboutOwnerViewProps {
  owner: OwnerProfile;
  isAdmin: boolean;
  googlePhotoURL?: string;
  saving?: boolean;
  onSave?: (payload: Omit<OwnerProfile, 'updatedBy' | 'updatedAtMs'>) => Promise<void>;
  onBack?: () => void;
}

const MAX_PHOTO_DATA_URL_LEN = 140_000;

function isSafePhotoSrc(src: string): boolean {
  const trimmed = src.trim();
  return (
    /^https?:\/\//i.test(trimmed) ||
    /^data:image\/(jpeg|png|webp);base64,/i.test(trimmed)
  );
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function resizeImageToDataUrl(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) {
    throw new Error('Please choose a JPG, PNG, or WebP image.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const maxEdge = 320;
    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is unavailable in this browser.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of [0.82, 0.72, 0.6, 0.48]) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_PHOTO_DATA_URL_LEN) return dataUrl;
    }

    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = 220;
    smallCanvas.height = Math.max(1, Math.round((height / width) * 220));
    const smallCtx = smallCanvas.getContext('2d');
    if (!smallCtx) throw new Error('Could not compress the selected image.');
    smallCtx.fillStyle = '#FFFFFF';
    smallCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
    smallCtx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
    const compressed = smallCanvas.toDataURL('image/jpeg', 0.68);
    if (compressed.length <= MAX_PHOTO_DATA_URL_LEN) return compressed;

    throw new Error('Image is still too large after compression. Try a smaller photo.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function OwnerPortrait({
  name,
  photo,
  size = 'lg',
}: {
  name: string;
  photo: string;
  size?: 'lg' | 'sm';
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photo]);

  const showImage = Boolean(photo) && isSafePhotoSrc(photo) && !imgFailed;
  const dims =
    size === 'lg'
      ? 'w-32 h-32 sm:w-44 sm:h-44 rounded-2xl'
      : 'w-20 h-20 rounded-xl';

  if (showImage) {
    return (
      <div
        className={`${dims} shrink-0 overflow-hidden border border-[var(--line)] bg-[var(--surface-2)]`}
      >
        <img
          src={photo}
          alt={name || 'Website owner'}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims} shrink-0 border border-[var(--line)] bg-[var(--surface-2)] flex flex-col items-center justify-center relative overflow-hidden`}
      aria-label={`${name || 'Owner'} portrait placeholder`}
    >
      <svg
        viewBox="0 0 120 120"
        className="absolute inset-0 w-full h-full opacity-[0.12] text-[var(--ink)]"
        aria-hidden="true"
      >
        <polygon
          points="60,10 103,35 103,85 60,110 17,85 17,35"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <polygon
          points="60,19 95,39.5 95,80.5 60,101 25,80.5 25,39.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeDasharray="4 3"
        />
      </svg>
      <span
        className={`relative font-serif-editorial font-semibold text-[var(--ink)] tracking-tight ${
          size === 'lg' ? 'text-4xl sm:text-5xl' : 'text-2xl'
        }`}
      >
        {getInitials(name)}
      </span>
      {size === 'lg' && (
        <span className="relative mt-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-[var(--muted)]">
          Creator
        </span>
      )}
    </div>
  );
}

export function AboutOwnerView({
  owner,
  isAdmin,
  googlePhotoURL = '',
  saving = false,
  onSave,
  onBack,
}: AboutOwnerViewProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Omit<OwnerProfile, 'updatedBy' | 'updatedAtMs'>>({
    name: owner.name,
    role: owner.role,
    photo: owner.photo,
    location: owner.location,
    email: owner.email,
    experience: owner.experience,
    bio: owner.bio,
    storyOrigin: owner.storyOrigin,
    storyMethod: owner.storyMethod,
    storyBuild: owner.storyBuild,
    contactNote: owner.contactNote,
  });
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!editing) {
      setForm({
        name: owner.name,
        role: owner.role,
        photo: owner.photo,
        location: owner.location,
        email: owner.email,
        experience: owner.experience,
        bio: owner.bio,
        storyOrigin: owner.storyOrigin,
        storyMethod: owner.storyMethod,
        storyBuild: owner.storyBuild,
        contactNote: owner.contactNote,
      });
    }
  }, [owner, editing]);

  const handlePhotoFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setForm((prev) => ({ ...prev, photo: dataUrl }));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not load that image.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!onSave) return;
    setFormError(null);
    setPhotoError(null);

    if (!form.name.trim()) {
      setFormError('Please enter a display name.');
      return;
    }

    const trimmedPhoto = form.photo.trim();
    if (trimmedPhoto && !isSafePhotoSrc(trimmedPhoto)) {
      setFormError('Photo URL must start with https:// or be an uploaded image.');
      return;
    }
    if (trimmedPhoto.length > 150_000) {
      setFormError('Photo is too large to save. Please upload a smaller image.');
      return;
    }

    try {
      await onSave({
        name: form.name.trim(),
        role: form.role.trim(),
        photo: trimmedPhoto,
        location: form.location.trim(),
        email: form.email.trim(),
        experience: form.experience.trim(),
        bio: form.bio.trim(),
        storyOrigin: form.storyOrigin.trim(),
        storyMethod: form.storyMethod.trim(),
        storyBuild: form.storyBuild.trim(),
        contactNote: form.contactNote.trim(),
      });
      setEditing(false);
    } catch {
      setFormError('Could not save owner profile. Please try again.');
    }
  };

  const storyChapters = [
    {
      num: '01',
      title: 'Why We Built GRIT',
      body: owner.storyOrigin,
    },
    {
      num: '02',
      title: 'The Mind-Map Method',
      body: owner.storyMethod,
    },
    {
      num: '03',
      title: 'Built for Every Student',
      body: owner.storyBuild,
    },
  ];

  const stats = [
    { label: 'Chapters', value: String(CHAPTERS.length) },
    { label: 'MCQs', value: String(ALL_QUESTIONS.length) },
    { label: 'SVG Graphs', value: String(Object.keys(SVG_GRAPHS).length) },
    { label: 'Student Vault', value: 'Cloud' },
  ];

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {onBack && (
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </button>
        </div>
      )}

      {/* Owner Editorial Masthead */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-start gap-6 sm:gap-8">
          <OwnerPortrait name={owner.name} photo={owner.photo} size="lg" />

          <div className="flex-1 min-w-0 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--sigt)] font-semibold">
                  About Website Owner
                </div>
                <h1 className="font-serif-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-[var(--ink)] leading-tight">
                  {owner.name}
                </h1>
                {owner.role && (
                  <p className="text-sm font-medium text-[var(--ink-2)]">{owner.role}</p>
                )}
              </div>

              {isAdmin && !editing && (
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setPhotoError(null);
                    setEditing(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition shrink-0 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Page</span>
                </button>
              )}
            </div>

            {owner.bio && (
              <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-2)] max-w-2xl">
                {owner.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 border-t border-[var(--line)] text-xs text-[var(--muted)]">
              {owner.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{owner.location}</span>
                </span>
              )}
              {owner.experience && (
                <span className="inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 shrink-0" />
                  <span>{owner.experience}</span>
                </span>
              )}
              {owner.email && (
                <a
                  href={`mailto:${owner.email}`}
                  className="inline-flex items-center gap-1.5 text-[var(--ink-2)] hover:text-[var(--ink)] transition"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span className="break-all">{owner.email}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Admin-Only Inline Editor */}
      {isAdmin && editing && (
        <section className="rounded-2xl border border-[var(--sigt)]/40 bg-[var(--surface)] p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
            <div>
              <h2 className="font-serif-editorial text-xl font-semibold text-[var(--ink)]">
                Edit Owner Page
              </h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Changes save to the cloud and appear for all students and visitors.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing(false)}
              aria-label="Close editor"
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Photo Controls */}
            <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
              <OwnerPortrait name={form.name} photo={form.photo} size="sm" />
              <div className="flex-1 space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Upload Photo</span>
                  </button>

                  {googlePhotoURL && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoError(null);
                        setForm((prev) => ({ ...prev, photo: googlePhotoURL }));
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
                    >
                      <UserRound className="w-3.5 h-3.5" />
                      <span>Use Google Photo</span>
                    </button>
                  )}

                  {form.photo && (
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, photo: '' }))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--err-text)] hover:bg-[var(--err-tint)] transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="owner-photo-url"
                    className="block text-[11px] font-medium text-[var(--muted)] mb-1"
                  >
                    Or paste a direct image URL (https://...)
                  </label>
                  <input
                    id="owner-photo-url"
                    type="text"
                    value={form.photo.startsWith('data:') ? '' : form.photo}
                    onChange={(e) => setForm((prev) => ({ ...prev, photo: e.target.value }))}
                    placeholder={
                      form.photo.startsWith('data:')
                        ? 'Uploaded photo active (click Remove to clear)'
                        : 'https://example.com/your-photo.jpg'
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                  />
                </div>
                {photoError && (
                  <p className="text-xs text-[var(--err-text)]">{photoError}</p>
                )}
              </div>
            </div>

            {/* Basic Details */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label htmlFor="owner-name" className="block text-xs font-semibold text-[var(--ink)]">
                  Name *
                </label>
                <input
                  id="owner-name"
                  type="text"
                  maxLength={100}
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="owner-role" className="block text-xs font-semibold text-[var(--ink)]">
                  Title / Role
                </label>
                <input
                  id="owner-role"
                  type="text"
                  maxLength={120}
                  value={form.role}
                  onChange={(e) => setForm((prev) => ({ ...prev, role: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="owner-location" className="block text-xs font-semibold text-[var(--ink)]">
                  Location
                </label>
                <input
                  id="owner-location"
                  type="text"
                  maxLength={100}
                  value={form.location}
                  onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="owner-exp" className="block text-xs font-semibold text-[var(--ink)]">
                  Experience / Tagline
                </label>
                <input
                  id="owner-exp"
                  type="text"
                  maxLength={120}
                  value={form.experience}
                  onChange={(e) => setForm((prev) => ({ ...prev, experience: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="owner-email" className="block text-xs font-semibold text-[var(--ink)]">
                  Public Contact Email
                </label>
                <input
                  id="owner-email"
                  type="email"
                  maxLength={254}
                  value={form.email}
                  onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="owner-bio" className="text-xs font-semibold text-[var(--ink)]">
                  Short Intro / Bio
                </label>
                <span className="text-[11px] font-mono text-[var(--muted)] tabular-nums">
                  {form.bio.length}/600
                </span>
              </div>
              <textarea
                id="owner-bio"
                rows={3}
                maxLength={600}
                value={form.bio}
                onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </div>

            {/* How We Built This fields */}
            <div className="space-y-4 pt-2 border-t border-[var(--line)]">
              <div className="text-xs font-mono uppercase tracking-[0.12em] text-[var(--muted)] font-semibold">
                How We Built This
              </div>
              {(
                [
                  ['storyOrigin', '01 · Why We Built GRIT'],
                  ['storyMethod', '02 · The Mind-Map Method'],
                  ['storyBuild', '03 · Built for Every Student'],
                ] as const
              ).map(([field, label]) => (
                <div key={field} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor={`owner-${field}`}
                      className="text-xs font-semibold text-[var(--ink)]"
                    >
                      {label}
                    </label>
                    <span className="text-[11px] font-mono text-[var(--muted)] tabular-nums">
                      {form[field].length}/800
                    </span>
                  </div>
                  <textarea
                    id={`owner-${field}`}
                    rows={3}
                    maxLength={800}
                    value={form[field]}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, [field]: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="owner-contact-note"
                className="block text-xs font-semibold text-[var(--ink)]"
              >
                Footer Note
              </label>
              <input
                id="owner-contact-note"
                type="text"
                maxLength={240}
                value={form.contactNote}
                onChange={(e) => setForm((prev) => ({ ...prev, contactNote: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
              />
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--err-border)]/50 bg-[var(--err-tint)] px-3.5 py-2 text-xs text-[var(--err-text)]"
              >
                {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 rounded-lg border border-[var(--line)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Platform Numbers Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--line)] border border-[var(--line)] rounded-xl overflow-hidden">
        {stats.map((item) => (
          <div key={item.label} className="bg-[var(--surface)] px-4 py-4 text-center">
            <div className="font-serif-editorial text-2xl font-semibold text-[var(--ink)] tabular-nums">
              {item.value}
            </div>
            <div className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--muted)] mt-0.5">
              {item.label}
            </div>
          </div>
        ))}
      </section>

      {/* How We Built This */}
      <section className="space-y-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--muted)] font-semibold">
            Behind the Revision System
          </div>
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ink)]">
            How We Built This
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {storyChapters.map((part) => (
            <article
              key={part.num}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 flex flex-col gap-2.5"
            >
              <span className="font-mono text-xs text-[var(--sigt)] font-semibold tabular-nums">
                {part.num}
              </span>
              <h3 className="font-serif-editorial text-lg font-semibold text-[var(--ink)] leading-snug">
                {part.title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--ink-2)]">{part.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Contact Footer */}
      {(owner.contactNote || owner.email) && (
        <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-[var(--ink-2)]">
            {owner.contactNote || 'Questions or feedback about any chapter?'}
          </p>
          {owner.email && (
            <a
              href={`mailto:${owner.email}`}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Write to {owner.name}</span>
            </a>
          )}
        </section>
      )}
    </main>
  );
}
