import {
  Atom,
  Beaker,
  Flame,
  FlaskConical,
  Gem,
  Hexagon,
  Orbit,
  Waves,
} from 'lucide-react';
import type { CustomAvatarId } from '../utils/profileLogic';

export const AVATAR_PRESETS: Record<
  CustomAvatarId,
  { label: string; bg: string; fg: string; Icon: typeof Atom }
> = {
  beaker: { label: 'Beaker', bg: '#0f766e', fg: '#ffffff', Icon: Beaker },
  atom: { label: 'Atom', bg: '#1d4ed8', fg: '#ffffff', Icon: Atom },
  benzene: { label: 'Benzene', bg: '#7e36ab', fg: '#ffffff', Icon: Hexagon },
  flask: { label: 'Flask', bg: '#c8320a', fg: '#ffffff', Icon: FlaskConical },
  flame: { label: 'Flame', bg: '#b45309', fg: '#ffffff', Icon: Flame },
  crystal: { label: 'Crystal', bg: '#0369a1', fg: '#ffffff', Icon: Gem },
  wave: { label: 'Wave', bg: '#1f7a4d', fg: '#ffffff', Icon: Waves },
  orbit: { label: 'Orbit', bg: '#17171b', fg: '#ffffff', Icon: Orbit },
};

interface StudentAvatarProps {
  name: string;
  photoURL: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLS = {
  xs: { box: 'w-7 h-7', icon: 'w-3.5 h-3.5', text: 'text-[11px]' },
  sm: { box: 'w-9 h-9', icon: 'w-4 h-4', text: 'text-xs' },
  md: { box: 'w-11 h-11', icon: 'w-5 h-5', text: 'text-sm' },
  lg: { box: 'w-16 h-16', icon: 'w-7 h-7', text: 'text-lg' },
};

export function StudentAvatar({
  name,
  photoURL,
  size = 'sm',
  className = '',
}: StudentAvatarProps) {
  const s = SIZE_CLS[size];

  if (photoURL.startsWith('avatar:')) {
    const key = photoURL.slice(7) as CustomAvatarId;
    const preset = AVATAR_PRESETS[key];
    if (preset) {
      const Icon = preset.Icon;
      return (
        <span
          className={`${s.box} rounded-full inline-flex items-center justify-center shrink-0 border border-[var(--line)] ${className}`}
          style={{ backgroundColor: preset.bg, color: preset.fg }}
          aria-hidden="true"
        >
          <Icon className={s.icon} />
        </span>
      );
    }
  }

  if (photoURL && /^https?:\/\//i.test(photoURL)) {
    return (
      <img
        src={photoURL}
        alt={name}
        className={`${s.box} rounded-full object-cover border border-[var(--line)] shrink-0 ${className}`}
        referrerPolicy="no-referrer"
      />
    );
  }

  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'S';

  return (
    <span
      className={`${s.box} rounded-full bg-[var(--ink)] text-[var(--paper)] font-mono font-semibold inline-flex items-center justify-center shrink-0 ${s.text} ${className}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
