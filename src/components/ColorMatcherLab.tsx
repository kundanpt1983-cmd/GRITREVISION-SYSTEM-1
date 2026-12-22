import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Layers,
  RotateCw,
  Shuffle,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { COLOR_MATCH_CARDS, type ColorMatchCard, type ColorTestCategory } from '../data/colorMatcherData';
import { useSpeechPlayer } from '../utils/useSpeechPlayer';
import { ChemText } from './ChemText';

interface ColorMatcherLabProps {
  onPlayCue: (kind: 'tick' | 'correct' | 'wrong') => void;
}

type CategoryFilter = 'all' | ColorTestCategory;

function buildChoices(target: ColorMatchCard, pool: ColorMatchCard[], seed: number): ColorMatchCard[] {
  const sameCat = pool.filter((c) => c.id !== target.id && c.category === target.category);
  const others = pool.filter((c) => c.id !== target.id && c.category !== target.category);
  const candidates = [...sameCat, ...others];
  // Deterministic rotate/mix based on seed
  const picked: ColorMatchCard[] = [];
  for (let i = 0; i < candidates.length && picked.length < 3; i++) {
    const idx = (i * 3 + seed) % candidates.length;
    const item = candidates[idx];
    if (!picked.some((p) => p.id === item.id)) picked.push(item);
  }
  const all = [target, ...picked];
  // Rotate target position smoothly
  const shift = seed % all.length;
  return [...all.slice(shift), ...all.slice(0, shift)];
}

function ColorSwatchVisual({ card, size = 'md' }: { card: ColorMatchCard; size?: 'sm' | 'md' | 'lg' }) {
  const dims =
    size === 'lg' ? 'w-32 h-36' : size === 'sm' ? 'w-14 h-14' : 'w-24 h-28';

  if (card.shape === 'flame') {
    return (
      <div
        className={`${dims} rounded-2xl relative flex items-end justify-center overflow-hidden border border-[var(--line)]`}
        style={{ background: '#11131a', boxShadow: `0 0 28px ${card.glowCss}` }}
        aria-label={`${card.colorName} flame visual`}
      >
        <div
          className="w-[62%] h-[82%] rounded-t-full rounded-b-[45%] mb-1.5"
          style={{ background: card.swatchCss, filter: 'blur(0.4px)' }}
        />
        <div className="absolute bottom-0 w-10 h-2.5 rounded-t bg-slate-500/80" />
      </div>
    );
  }

  if (card.shape === 'ring') {
    return (
      <div
        className={`${dims} rounded-2xl relative overflow-hidden border border-[var(--line)] flex items-center justify-center`}
        style={{ background: '#141720', boxShadow: `0 0 24px ${card.glowCss}` }}
        aria-label={`${card.colorName} test tube visual`}
      >
        <div
          className="w-[54%] h-[82%] rounded-b-full rounded-t-md border-2 border-white/50 overflow-hidden"
          style={{ background: card.swatchCss }}
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims} rounded-2xl relative overflow-hidden border border-[var(--line)] flex items-end justify-center`}
      style={{ background: '#141720', boxShadow: `0 0 24px ${card.glowCss}` }}
      aria-label={`${card.colorName} visual swatch`}
    >
      <div
        className={`${card.shape === 'precipitate' ? 'w-[58%] h-[78%]' : 'w-[58%] h-[84%]'} rounded-b-full rounded-t-sm border-2 border-white/45 mb-1.5 relative overflow-hidden`}
        style={{ background: card.shape === 'precipitate' ? '#e2e8f0' : card.swatchCss }}
      >
        {card.shape === 'precipitate' && (
          <div
            className="absolute bottom-0 left-0 right-0 h-[56%]"
            style={{ background: card.swatchCss }}
          />
        )}
      </div>
    </div>
  );
}

export function ColorMatcherLab({ onPlayCue }: ColorMatcherLabProps) {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [mode, setMode] = useState<'quiz' | 'browse'>('quiz');
  const [idx, setIdx] = useState(0);
  const [seed, setSeed] = useState(1);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });
  const speech = useSpeechPlayer();

  const pool = useMemo(
    () => (category === 'all' ? COLOR_MATCH_CARDS : COLOR_MATCH_CARDS.filter((c) => c.category === category)),
    [category]
  );

  const current = pool[idx % pool.length] ?? COLOR_MATCH_CARDS[0];
  const choices = useMemo(() => buildChoices(current, COLOR_MATCH_CARDS, seed + idx), [current, seed, idx]);

  const handleAnswer = (id: string) => {
    if (chosenId) return;
    setChosenId(id);
    const ok = id === current.id;
    setScore((s) => ({
      right: s.right + (ok ? 1 : 0),
      total: s.total + 1,
      streak: ok ? s.streak + 1 : 0,
    }));
    onPlayCue(ok ? 'correct' : 'wrong');
  };

  const handleNext = () => {
    speech.stop();
    setChosenId(null);
    setIdx((i) => (i + 1) % pool.length);
    onPlayCue('tick');
  };

  const handleCategory = (next: CategoryFilter) => {
    speech.stop();
    setCategory(next);
    setIdx(0);
    setChosenId(null);
    setSeed((s) => s + 1);
    onPlayCue('tick');
  };

  const acc = score.total ? Math.round((score.right / score.total) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Header Filter + Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter color tests"
          className="inline-flex flex-wrap items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 gap-0.5"
        >
          {(
            [
              { id: 'all', label: `All (${COLOR_MATCH_CARDS.length})` },
              { id: 'flame', label: 'Flames' },
              { id: 'precipitate', label: 'Precipitates' },
              { id: 'complex', label: 'Complexes' },
              { id: 'organic', label: 'Organic Tests' },
            ] as const
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={category === c.id}
              onClick={() => handleCategory(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                category === c.id
                  ? 'bg-[var(--ink)] text-[var(--paper)]'
                  : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5">
            <button
              type="button"
              onClick={() => setMode('quiz')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                mode === 'quiz' ? 'bg-[var(--sigt)] text-white' : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              Quiz
            </button>
            <button
              type="button"
              onClick={() => setMode('browse')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                mode === 'browse' ? 'bg-[var(--sigt)] text-white' : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
              }`}
            >
              <Layers className="w-3 h-3" />
              Swatches
            </button>
          </div>
          {mode === 'quiz' && (
            <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
              {score.right}/{score.total} ({acc}%) · Streak {score.streak}
            </span>
          )}
        </div>
      </div>

      {mode === 'quiz' ? (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <ColorSwatchVisual card={current} size="lg" />

            <div className="flex-1 text-center sm:text-left space-y-2 min-w-0">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-[var(--chem)]">
                <Flame className="w-3.5 h-3.5" />
                {current.category} · Visual Recall #{(idx % pool.length) + 1}/{pool.length}
              </div>
              <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[var(--ink)]">
                {current.colorName}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--ink-2)] leading-relaxed">
                <ChemText text={current.testCue} />
              </p>
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                Clue: <ChemText text={current.promptHint} />
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {choices.map((opt) => {
              const isChosen = chosenId === opt.id;
              const isRight = opt.id === current.id;
              let cls =
                'border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--sigt)]';
              if (chosenId) {
                if (isRight) {
                  cls = 'border-[var(--ok-border)] bg-[var(--ok-tint)]/75 text-[var(--ink)]';
                } else if (isChosen) {
                  cls = 'border-[var(--err-border)] bg-[var(--err-tint)]/75 text-[var(--ink)]';
                } else {
                  cls = 'border-[var(--line)] bg-[var(--paper)]/50 text-[var(--muted)] opacity-70';
                }
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(chosenId)}
                  onClick={() => handleAnswer(opt.id)}
                  className={`btn-tactile rounded-xl border p-4 text-left flex items-center justify-between gap-3 transition cursor-pointer disabled:cursor-default ${cls}`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">
                      <ChemText text={opt.speciesLabel} />
                    </div>
                    {chosenId && (
                      <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5 truncate">
                        {opt.colorName}
                      </div>
                    )}
                  </div>
                  {chosenId && isRight && <CheckCircle2 className="w-4 h-4 text-[var(--ok-text)] shrink-0" />}
                  {chosenId && isChosen && !isRight && <XCircle className="w-4 h-4 text-[var(--err-text)] shrink-0" />}
                </button>
              );
            })}
          </div>

          {chosenId && (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 space-y-2 anim-view-enter">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    chosenId === current.id ? 'text-[var(--ok-text)]' : 'text-[var(--err-text)]'
                  }`}
                >
                  {chosenId === current.id ? 'Spot on!' : `Correct answer: ${current.speciesLabel}`}
                </span>
                {speech.supported && (
                  <button
                    type="button"
                    onClick={() =>
                      speech.speakOne(
                        current.id,
                        `${current.colorName}: ${current.speciesLabel}. ${current.trap}`
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--line)] bg-[var(--surface)] text-[11px] font-semibold text-[var(--ink-2)] hover:border-[var(--chem)] cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    {speech.isPlaying && speech.activeId === current.id ? 'Stop' : 'Listen'}
                  </button>
                )}
              </div>
              <p className="text-xs text-[var(--err-text)] leading-relaxed">
                <strong>Red-Pen Trap:</strong> <ChemText text={current.trap} />
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setSeed((s) => s + 3);
                setChosenId(null);
                setIdx((i) => (i + 1) % pool.length);
                onPlayCue('tick');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Skip &amp; Shuffle
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Next Color Test
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pool.map((card) => (
            <div
              key={card.id}
              className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 flex items-start gap-3.5"
            >
              <ColorSwatchVisual card={card} size="sm" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wide text-[var(--chem)] font-semibold">
                  {card.category} · {card.colorName}
                </div>
                <div className="text-sm font-semibold text-[var(--ink)]">
                  <ChemText text={card.speciesLabel} />
                </div>
                <p className="text-[11px] text-[var(--muted)] leading-snug">
                  <ChemText text={card.testCue} />
                </p>
                <p className="text-[11px] text-[var(--err-text)] leading-snug pt-0.5">
                  <ChemText text={card.trap} />
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
