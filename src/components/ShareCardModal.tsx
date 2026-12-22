import { useEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';

export interface ShareCardPayload {
  kind: 'scorecard' | 'streak';
  title: string;
  subtitle: string;
  studentName: string;
  primaryMetric: string;
  primaryLabel: string;
  stats: Array<{ label: string; value: string }>;
  footerTag: string;
}

interface ShareCardModalProps {
  payload: ShareCardPayload | null;
  darkMode: boolean;
  onClose: () => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function ShareCardModal({ payload, darkMode, onClose }: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(darkMode ? 'dark' : 'light');

  useEffect(() => {
    setTheme(darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    if (!payload || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 680;
    canvas.width = W;
    canvas.height = H;

    const isDark = theme === 'dark';
    const bg = isDark ? '#070b12' : '#f7f9fc';
    const card = isDark ? '#0f1623' : '#ffffff';
    const ink = isDark ? '#f1f5f9' : '#0f172a';
    const muted = isDark ? '#94a3b8' : '#64748b';
    const line = isDark ? '#1e293b' : '#dbe3ee';
    const accent = isDark ? '#38bdf8' : '#0369a1';
    const teal = isDark ? '#2dd4bf' : '#0f766e';

    // Background
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle scientific blueprint grid
    ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.06)' : 'rgba(15,23,42,0.045)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Main framed card
    drawRoundedRect(ctx, 56, 56, W - 112, H - 112, 28);
    ctx.fillStyle = card;
    ctx.fill();
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top accent bar
    drawRoundedRect(ctx, 56, 56, W - 112, 10, 5);
    const grad = ctx.createLinearGradient(56, 0, W - 56, 0);
    grad.addColorStop(0, accent);
    grad.addColorStop(1, teal);
    ctx.fillStyle = grad;
    ctx.fill();

    // Brand + kind label
    ctx.fillStyle = ink;
    ctx.font = '700 34px Georgia, serif';
    ctx.fillText('GRIT', 108, 134);
    ctx.fillStyle = accent;
    ctx.font = '600 18px monospace';
    ctx.fillText(
      payload.kind === 'scorecard' ? 'MOCK SCORECARD' : 'DAILY STREAK CARD',
      W - 108 - ctx.measureText(payload.kind === 'scorecard' ? 'MOCK SCORECARD' : 'DAILY STREAK CARD').width,
      130
    );

    // Title & subtitle
    ctx.fillStyle = ink;
    ctx.font = '600 42px Georgia, serif';
    ctx.fillText(payload.title.slice(0, 34), 108, 212);
    ctx.fillStyle = muted;
    ctx.font = '500 22px system-ui, sans-serif';
    ctx.fillText(`${payload.studentName} · ${payload.subtitle}`.slice(0, 58), 108, 250);

    // Primary hero metric
    drawRoundedRect(ctx, 108, 290, W - 216, 132, 20);
    ctx.fillStyle = isDark ? 'rgba(56,189,248,0.08)' : 'rgba(3,105,161,0.06)';
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.35)' : 'rgba(3,105,161,0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = '700 66px monospace';
    ctx.fillText(payload.primaryMetric, 148, 376);
    ctx.fillStyle = muted;
    ctx.font = '600 20px monospace';
    const plw = ctx.measureText(payload.primaryLabel).width;
    ctx.fillText(payload.primaryLabel, W - 148 - plw, 366);

    // Stat row (up to 4 tiles)
    const count = Math.min(4, payload.stats.length);
    const gap = 20;
    const tileW = (W - 216 - gap * (count - 1)) / count;
    payload.stats.slice(0, count).forEach((s, i) => {
      const tx = 108 + i * (tileW + gap);
      drawRoundedRect(ctx, tx, 448, tileW, 96, 14);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = line;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = muted;
      ctx.font = '600 14px monospace';
      ctx.fillText(s.label.toUpperCase(), tx + 20, 482);
      ctx.fillStyle = ink;
      ctx.font = '700 28px monospace';
      ctx.fillText(s.value, tx + 20, 522);
    });

    // Footer
    ctx.fillStyle = muted;
    ctx.font = '500 18px monospace';
    ctx.fillText(payload.footerTag, 108, 594);
    const rightFoot = 'Physical Chemistry CBT Lab';
    ctx.fillText(rightFoot, W - 108 - ctx.measureText(rightFoot).width, 594);
  }, [payload, theme]);

  if (!payload) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.download = `grit-${payload.kind}-${Date.now()}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.share) {
      handleDownload();
      return;
    }
    try {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (!blob) {
        handleDownload();
        return;
      }
      const file = new File([blob], `grit-${payload.kind}.png`, { type: 'image/png' });
      await navigator.share({
        title: `GRIT · ${payload.title}`,
        text: `${payload.studentName}: ${payload.primaryMetric} (${payload.primaryLabel})`,
        files: [file],
      });
    } catch {
      handleDownload();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shareable poster preview"
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden shadow-2xl anim-view-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3 border-b border-[var(--line)] flex items-center justify-between gap-2">
          <div className="text-sm font-semibold text-[var(--ink)]">
            Shareable {payload.kind === 'scorecard' ? 'Mock Scorecard' : 'Streak Poster'}
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--paper)] p-0.5">
              {(['light', 'dark'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                    theme === t ? 'bg-[var(--sigt)] text-white' : 'text-[var(--ink-2)]'
                  }`}
                >
                  {t === 'light' ? 'Light Lab' : 'Dark'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close share card"
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 bg-[var(--paper)]">
          <canvas
            ref={canvasRef}
            className="w-full h-auto rounded-xl border border-[var(--line)] block"
          />
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--line)] flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] hover:border-[var(--sigt)] cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            Share
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PNG
          </button>
        </div>
      </div>
    </div>
  );
}
