import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  ClipboardCheck,
  Clock,
  Flame,
  Layers,
  Palette,
  Play,
  ShieldAlert,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { ALL_QUESTIONS, CH_MAP } from '../data/questionBank';
import type { ChapterId, Question, StudentProgress, UiLang } from '../types/grit';
import { buildLast48HoursBundle } from '../utils/activeRecallLogic';
import { getDisplayRedPen } from '../utils/gritLogic';
import { useSpeechPlayer } from '../utils/useSpeechPlayer';
import { ChemText } from './ChemText';

interface Last48HoursModalProps {
  open: boolean;
  progress: StudentProgress;
  uiLang: UiLang;
  daysLeft: number | null;
  onClose: () => void;
  onStartWeak: () => void;
  onStartBoss: () => void;
  onOpenNtaPaper: () => void;
  onOpenOrdering: () => void;
  onOpenColors: () => void;
  onOpenFlashcards: () => void;
  onSprintQuestions: (title: string, qs: Question[]) => void;
  onOpenChapter: (chId: ChapterId) => void;
}

type BundleTab = 'traps' | 'formulas' | 'weak' | 'drills';

export function Last48HoursModal({
  open,
  progress,
  uiLang,
  daysLeft,
  onClose,
  onStartWeak,
  onStartBoss,
  onOpenNtaPaper,
  onOpenOrdering,
  onOpenColors,
  onOpenFlashcards,
  onSprintQuestions,
  onOpenChapter,
}: Last48HoursModalProps) {
  const [tab, setTab] = useState<BundleTab>('traps');
  const [lang, setLang] = useState<UiLang>(uiLang);
  const speech = useSpeechPlayer();

  const bundle = useMemo(() => buildLast48HoursBundle(progress, ALL_QUESTIONS), [progress]);

  if (!open) return null;

  const handleClose = () => {
    speech.stop();
    onClose();
  };

  const handleReadAllTraps = () => {
    if (speech.isPlaying) {
      speech.stop();
      return;
    }
    const items = bundle.traps.map((q, i) => ({
      id: q.id,
      lang,
      text: `Trap ${i + 1}, ${CH_MAP[q.ch]?.short ?? q.ch}. ${getDisplayRedPen(q)}`,
    }));
    speech.playQueue(items, 0);
  };

  const handleReadAllFormulas = () => {
    if (speech.isPlaying) {
      speech.stop();
      return;
    }
    const items = bundle.formulas.map((f, i) => ({
      id: f.id,
      lang,
      text: `Formula ${i + 1}, ${f.chapterShort}: ${f.item.title}. Trap: ${
        lang === 'hi' ? f.item.trapHi : f.item.trap
      }`,
    }));
    speech.playQueue(items, 0);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Last 48 Hours Exam Revision Bundle"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl flex flex-col overflow-hidden anim-view-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--line)] bg-[var(--sidebar)]/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[var(--err-tint)] text-[var(--err-text)] border border-[var(--err-border)]/40 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif-editorial text-lg sm:text-xl font-semibold text-[var(--ink)] leading-tight">
                  Last-48-Hours Revision Bundle
                </h2>
                {daysLeft !== null && daysLeft >= 0 && (
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--err-tint)] text-[var(--err-text)] border border-[var(--err-border)]/35">
                    {daysLeft === 0 ? 'EXAM DAY' : `${daysLeft}d left`}
                  </span>
                )}
              </div>
              <p className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                {bundle.stats.trapCount} Red-Pen traps · {bundle.stats.formulaCount} core formulas · {bundle.stats.weakCount} weak items
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'hi' : 'en'))}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[11px] font-mono font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
            >
              {lang === 'hi' ? 'Hinglish' : 'English'}
            </button>
            {speech.supported && (
              <button
                type="button"
                onClick={speech.cycleRate}
                title="Adjust audio readout speed"
                className="px-2 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[11px] font-mono font-semibold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                {speech.rate}×
              </button>
            )}
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Last 48 Hours Bundle"
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs + Audio CTA */}
        <div className="px-5 py-2.5 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2 bg-[var(--surface)]">
          <div className="inline-flex items-center gap-1 overflow-x-auto" role="tablist">
            {(
              [
                { id: 'traps', label: `Traps (${bundle.stats.trapCount})` },
                { id: 'formulas', label: `Formulas (${bundle.stats.formulaCount})` },
                { id: 'weak', label: `Weak (${bundle.stats.weakCount})` },
                { id: 'drills', label: 'Quick Drills' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => {
                  speech.stop();
                  setTab(item.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                  tab === item.id
                    ? 'bg-[var(--ink)] text-[var(--paper)]'
                    : 'text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--sidebar)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {speech.supported && (tab === 'traps' || tab === 'formulas') && (
            <button
              type="button"
              onClick={tab === 'traps' ? handleReadAllTraps : handleReadAllFormulas}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                speech.isPlaying
                  ? 'border-[var(--err-border)] bg-[var(--err-tint)] text-[var(--err-text)]'
                  : 'border-[var(--chem)]/50 bg-[var(--paper)] text-[var(--chem)] hover:border-[var(--chem)]'
              }`}
            >
              {speech.isPlaying ? <Square className="w-3 h-3" /> : <Volume2 className="w-3.5 h-3.5" />}
              {speech.isPlaying ? 'Stop Audio' : `Read All ${tab === 'traps' ? 'Traps' : 'Formulas'}`}
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[var(--paper)]/45">
          {tab === 'traps' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <p className="text-xs text-[var(--muted)]">
                  Your highest-yield Red-Pen rules across all chapters — weak items appear first.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onSprintQuestions('Last-48-Hrs Trap Sprint', bundle.traps);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--sigt)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  Sprint These {bundle.stats.trapCount}
                </button>
              </div>
              <div className="space-y-2.5">
                {bundle.traps.map((q, idx) => {
                  const speakingThis = speech.isPlaying && speech.activeId === q.id;
                  const isWeak = Boolean(progress.weak[q.id]);
                  return (
                    <div
                      key={q.id}
                      className={`rounded-xl border p-3.5 transition ${
                        speakingThis
                          ? 'border-[var(--chem)] bg-[var(--selected)]'
                          : 'border-[var(--line)] bg-[var(--surface)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[var(--muted)]">
                            <span className="font-semibold text-[var(--ink-2)]">#{idx + 1}</span>
                            <span>{CH_MAP[q.ch]?.short ?? q.ch}</span>
                            <span>·</span>
                            <span>{q.box}</span>
                            {isWeak && (
                              <span className="text-[var(--err-text)] font-bold uppercase">Weak</span>
                            )}
                          </div>
                          <div className="text-sm font-medium text-[var(--ink)] leading-relaxed">
                            <ChemText text={getDisplayRedPen(q)} />
                          </div>
                        </div>
                        {speech.supported && (
                          <button
                            type="button"
                            onClick={() =>
                              speech.speakOne(
                                q.id,
                                `${CH_MAP[q.ch]?.short ?? q.ch}. ${getDisplayRedPen(q)}`,
                                lang
                              )
                            }
                            aria-label={`Listen to trap ${idx + 1}`}
                            className="p-2 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)] hover:text-[var(--chem)] hover:border-[var(--chem)] shrink-0 cursor-pointer"
                          >
                            {speakingThis ? <Square className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'formulas' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {bundle.formulas.map((entry) => {
                const speakingThis = speech.isPlaying && speech.activeId === entry.id;
                return (
                  <div
                    key={entry.id}
                    className={`rounded-xl border p-4 space-y-2 transition ${
                      speakingThis
                        ? 'border-[var(--chem)] bg-[var(--selected)]'
                        : 'border-[var(--line)] bg-[var(--surface)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--chem)]">
                          {entry.chapterShort}
                        </div>
                        <div className="text-xs font-semibold text-[var(--ink)]">
                          {entry.item.title}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {speech.supported && (
                          <button
                            type="button"
                            onClick={() =>
                              speech.speakOne(
                                entry.id,
                                `${entry.chapterShort}: ${entry.item.title}. Trap: ${
                                  lang === 'hi' ? entry.item.trapHi : entry.item.trap
                                }`,
                                lang
                              )
                            }
                            aria-label={`Read ${entry.item.title}`}
                            className="p-1.5 rounded-md border border-[var(--line)] bg-[var(--paper)] text-[var(--ink-2)] hover:text-[var(--chem)] cursor-pointer"
                          >
                            {speakingThis ? <Square className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            handleClose();
                            onOpenChapter(entry.chapterId);
                          }}
                          className="px-2 py-1 rounded-md border border-[var(--line)] bg-[var(--paper)] text-[10px] font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
                        >
                          Drill
                        </button>
                      </div>
                    </div>
                    <div className="py-1 overflow-x-auto text-sm text-[var(--ink)]">
                      <ChemText text={entry.item.latex} />
                    </div>
                    <div className="text-[11px] text-[var(--err-text)] leading-snug border-t border-[var(--line)] pt-2">
                      <strong>Trap:</strong>{' '}
                      <ChemText text={lang === 'hi' ? entry.item.trapHi : entry.item.trap} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'weak' && (
            bundle.weakQuestions.length === 0 ? (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-[var(--ink)]">Weak Bank is completely clear!</p>
                <p className="text-xs text-[var(--muted)]">
                  Switch to Traps or Quick Drills to run high-yield revision right before the exam.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[var(--muted)]">
                    Every question here previously tripped you up. Clear them with a 2-streak.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onStartWeak();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--err-border)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Replay All {bundle.weakQuestions.length} Weak Qs
                  </button>
                </div>
                <div className="space-y-2">
                  {bundle.weakQuestions.slice(0, 25).map((q) => (
                    <div key={q.id} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3.5 space-y-1">
                      <div className="font-mono text-[10px] text-[var(--muted)]">
                        {q.id} · {CH_MAP[q.ch]?.short ?? q.ch} · {q.box}
                      </div>
                      <div className="text-xs sm:text-sm text-[var(--ink)] leading-snug">
                        <ChemText text={q.q} />
                      </div>
                      <div className="text-xs text-[var(--err-text)] pt-1">
                        <ChemText text={getDisplayRedPen(q)} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}

          {tab === 'drills' && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: 'Wrong-Notes Flashcards',
                  sub: 'Flip your weak Qs & notes with spaced scheduling',
                  icon: Layers,
                  tone: 'text-[var(--sigt)]',
                  run: () => {
                    handleClose();
                    onOpenFlashcards();
                  },
                },
                {
                  title: 'Ordering Puzzles',
                  sub: '14 high-frequency acidity, radius, CFT & SN2 trends',
                  icon: ArrowUpDown,
                  tone: 'text-[var(--chem)]',
                  run: () => {
                    handleClose();
                    onOpenOrdering();
                  },
                },
                {
                  title: 'Color & Flame Matcher',
                  sub: 'Visual recall for flames, ppts & organic tests',
                  icon: Palette,
                  tone: 'text-[var(--accent-warm)]',
                  run: () => {
                    handleClose();
                    onOpenColors();
                  },
                },
                {
                  title: 'Boss: NTA Traps',
                  sub: 'Statement I/II & Assertion–Reason traps',
                  icon: Flame,
                  tone: 'text-[var(--err-text)]',
                  run: () => {
                    handleClose();
                    onStartBoss();
                  },
                },
                {
                  title: 'NTA Paper (100M)',
                  sub: 'Section A + Section B timed full simulation',
                  icon: ClipboardCheck,
                  tone: 'text-[var(--ink)]',
                  run: () => {
                    handleClose();
                    onOpenNtaPaper();
                  },
                },
                {
                  title: 'Weak Bank Replay',
                  sub: `${bundle.stats.weakCount} items queued to recover marks fast`,
                  icon: BookOpen,
                  tone: 'text-[var(--ok-text)]',
                  run: () => {
                    handleClose();
                    onStartWeak();
                  },
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.title}
                    type="button"
                    onClick={card.run}
                    className="btn-tactile text-left rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--ink)]/50 transition space-y-2 cursor-pointer"
                  >
                    <Icon className={`w-5 h-5 ${card.tone}`} />
                    <div className="text-sm font-semibold text-[var(--ink)]">{card.title}</div>
                    <div className="text-xs text-[var(--muted)] leading-snug">{card.sub}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
