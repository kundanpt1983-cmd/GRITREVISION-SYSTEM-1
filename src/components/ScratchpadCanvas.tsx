import { useEffect, useRef, useState } from 'react';
import { Eraser, PenLine, Trash2, Undo2 } from 'lucide-react';

interface ScratchpadCanvasProps {
  questionId: string;
  initialDataUrl?: string;
  onSaveDataUrl: (questionId: string, dataUrl: string) => void;
  darkMode: boolean;
}

export function ScratchpadCanvas({
  questionId,
  initialDataUrl,
  onSaveDataUrl,
  darkMode,
}: ScratchpadCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [strokeWidth, setStrokeWidth] = useState(2.2);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<string[]>([]);

  const strokeColor = darkMode ? '#38bdf8' : '#0f172a';

  // Restore saved rough work whenever question changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [];
    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = initialDataUrl;
    }
  }, [questionId, initialDataUrl]);

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height,
    };
  };

  const pushSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    historyRef.current.push(canvas.toDataURL('image/png'));
    if (historyRef.current.length > 15) historyRef.current.shift();
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pushSnapshot();
    drawingRef.current = true;
    lastPtRef.current = getPos(e);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const pt = getPos(e);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 18;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
    }
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPtRef.current = pt;
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPtRef.current = null;
    if (canvasRef.current) {
      onSaveDataUrl(questionId, canvasRef.current.toDataURL('image/png'));
    }
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const prev = historyRef.current.pop();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (prev) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        onSaveDataUrl(questionId, prev);
      };
      img.src = prev;
    } else {
      onSaveDataUrl(questionId, '');
    }
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    pushSnapshot();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onSaveDataUrl(questionId, '');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-[var(--line)] bg-[var(--paper)]">
          <button
            type="button"
            onClick={() => setTool('pen')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
              tool === 'pen' ? 'bg-[var(--sigt)] text-white' : 'text-[var(--ink-2)]'
            }`}
          >
            <PenLine className="w-3 h-3" /> Pen
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
              tool === 'eraser' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--ink-2)]'
            }`}
          >
            <Eraser className="w-3 h-3" /> Eraser
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {[1.8, 3.2].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => {
                setTool('pen');
                setStrokeWidth(w);
              }}
              aria-label={`Stroke ${w}`}
              className={`w-6 h-6 rounded border flex items-center justify-center cursor-pointer ${
                tool === 'pen' && strokeWidth === w
                  ? 'border-[var(--sigt)] bg-[var(--selected)]'
                  : 'border-[var(--line)] bg-[var(--paper)]'
              }`}
            >
              <span
                className="rounded-full bg-[var(--ink)]"
                style={{ width: w * 2.2, height: w * 2.2 }}
              />
            </button>
          ))}
          <button
            type="button"
            onClick={handleUndo}
            title="Undo stroke"
            className="p-1.5 rounded border border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            title="Clear rough sheet"
            className="p-1.5 rounded border border-[var(--line)] bg-[var(--paper)] text-[var(--err-text)] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] overflow-hidden relative">
        <canvas
          ref={canvasRef}
          width={680}
          height={260}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          className="w-full h-[210px] block touch-none cursor-crosshair"
        />
        <span className="absolute bottom-2 right-3 text-[10px] font-mono text-[var(--muted)] pointer-events-none">
          Saved per question
        </span>
      </div>
    </div>
  );
}
