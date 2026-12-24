import type { SVGProps } from 'react';

interface GritLogoMarkProps extends SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * GRIT rounded electric-blue emblem inspired by the clean modern
 * Niera aesthetic — crisp geometric monogram on royal blue gradient.
 */
export function GritLogoMark({ size = 30, className = '', ...rest }: GritLogoMarkProps) {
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
      <defs>
        <linearGradient id="gritBlueGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#gritBlueGrad)" />
      <polygon
        points="20,7.5 30.8,13.75 30.8,26.25 20,32.5 9.2,26.25 9.2,13.75"
        stroke="#ffffff"
        strokeWidth="2.3"
        strokeLinejoin="round"
        opacity="0.96"
      />
      <path
        d="M20 20 H28.5"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="2.6" fill="#ffffff" />
    </svg>
  );
}
