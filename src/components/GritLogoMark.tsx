import type { SVGProps } from 'react';

interface GritLogoMarkProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * Custom geometric GRIT emblem: hexagonal molecular lattice with an
 * electric-teal G-vector bar, crisp at 20px–512px in dark and light modes.
 */
export function GritLogoMark({ size = 28, className = '', ...rest }: GritLogoMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      <rect width="40" height="40" rx="6" fill="var(--ink)" />
      <polygon
        points="20,6.5 31.7,13.25 31.7,26.75 20,33.5 8.3,26.75 8.3,13.25"
        stroke="var(--paper)"
        strokeWidth="2.1"
        strokeLinejoin="round"
        opacity="0.92"
      />
      <path
        d="M20 13.5 L26 17 V23 L20 26.5 L14 23 V17 Z"
        stroke="var(--sigt)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M20 20 H29.5"
        stroke="var(--sigt)"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="2.1" fill="var(--paper)" />
    </svg>
  );
}
