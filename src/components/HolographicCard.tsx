import { useRef, useState, type MouseEvent, type ReactNode } from 'react';

interface HolographicCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  as?: 'div' | 'button';
  maxTilt?: number;
  ariaLabel?: string;
}

/**
 * Interactive pointer-tracked tilt card with subtle holographic specular sheen.
 * Uses compositor-only transforms and respects prefers-reduced-motion.
 */
export function HolographicCard({
  children,
  className = '',
  onClick,
  as = 'div',
  maxTilt = 4.5,
  ariaLabel,
}: HolographicCardProps) {
  const ref = useRef<HTMLDivElement & HTMLButtonElement | null>(null);
  const [style, setStyle] = useState<{ rx: number; ry: number; gx: number; gy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 2 * maxTilt;
    const rx = (0.5 - py) * 2 * maxTilt;
    setStyle({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  };

  const handleLeave = () => {
    setStyle((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  };

  const transform = style.active
    ? `perspective(900px) rotateX(${style.rx.toFixed(2)}deg) rotateY(${style.ry.toFixed(2)}deg) translateY(-1px)`
    : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)';

  const content = (
    <>
      <span
        aria-hidden="true"
        className="holo-sheen pointer-events-none"
        style={{
          opacity: style.active ? 1 : 0,
          background: `radial-gradient(circle 220px at ${style.gx}% ${style.gy}%, var(--holo-glow), transparent 72%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </>
  );

  const sharedClasses = `holo-card relative overflow-hidden ${className}`;
  const inlineMotion = { transform };

  if (as === 'button') {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={inlineMotion}
        className={sharedClasses}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      ref={ref}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={inlineMotion}
      className={sharedClasses}
    >
      {content}
    </div>
  );
}
