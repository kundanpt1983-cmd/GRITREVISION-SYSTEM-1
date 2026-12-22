import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  Play,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { NUMERIC_QUESTIONS } from '../data/numericQuestions';
import { ALL_QUESTIONS, CH_MAP, CHAPTERS } from '../data/questionBank';
import type { ChapterId } from '../types/grit';
import { formatTimeMMSS } from '../utils/gritLogic';
import {
  NTA_DURATION_SEC,
  NTA_SECTION_B_MAX_ATTEMPT,
  buildNtaPaper,
  isNumericAnswerCorrect,
  scoreNtaPaper,
  type NtaPaper,
} from '../utils/ntaPaperLogic';
import { ChemText } from './ChemText';

interface NtaPaperModalProps {
  open: boolean;
  onClose: () => void;
  onFinishPaper?: (score: number, totalRight: number, totalAttempted: number) => void;
}

type PaperPhase = 'intro' | 'exam' | 'confirm' | 'result';
type SectionId = 'A' | 'B';

export function NtaPaperModal({ open, onClose, onFinishPaper }: NtaPaperModalProps) {
  const subjectMap = useMemo(
    () =>
      Object.fromEntries(
        CHAPTERS.map((c) => [c.id, c.subject || 'physical'])
      ) as Record<ChapterId, 'physical' | 'inorganic' | 'organic'>,
    []
  );

  const [phase, setPhase] = useState<PaperPhase>('intro');
  const [paper, setPaper] = useState<NtaPaper | null>(null);
  const [section, setSection] = useState<SectionId>('A');
  const [qIdx, setQIdx] = useState(0);
  const [aAns, setAAns] = useState<Record<string, number>>({});
  const [bAns, setBAns] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [remainingSec, setRemainingSec] = useState(NTA_DURATION_SEC);

  const startFreshPaper = () => {
    const nextPaper = buildNtaPaper(ALL_QUESTIONS, NUMERIC_QUESTIONS, subjectMap);
    setPaper(nextPaper);
    setSection('A');
    setQIdx(0);
    setAAns({});
    setBAns({});
    setFlagged(new Set());
    setVisited(new Set(nextPaper.sectionA[0] ? [nextPaper.sectionA[0].id] : []));
    setRemainingSec(NTA_DURATION_SEC);
    setPhase('exam');
  };

  useEffect(() => {
    if (!open || phase !== 'exam') return;
    const id = window.setInterval(() => {
      setRemainingSec((sec) => {
        if (sec <= 1) {
          setPhase('result');
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, phase]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase !== 'exam') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, phase, onClose]);

  const activeList = paper ? (section === 'A' ? paper.sectionA : paper.sectionB) : [];
  const activeQ = activeList[qIdx] || activeList[0];

  const bAttemptedCount = useMemo(() => {
    if (!paper) return 0;
    return paper.sectionB.filter((q) => (bAns[q.id] ?? '').trim().length > 0).length;
  }, [paper, bAns]);

  const scoreSummary = useMemo(() => {
    if (!paper) return null;
    return scoreNtaPaper(paper, aAns, bAns);
  }, [paper, aAns, bAns]);

  if (!open) return null;

  const jumpTo = (sec: SectionId, idx: number) => {
    if (!paper) return;
    setSection(sec);
    setQIdx(idx);
    const target = sec === 'A' ? paper.sectionA[idx] : paper.sectionB[idx];
    if (target) setVisited((prev) => new Set(prev).add(target.id));
  };

  const toggleFlag = () => {
    if (!activeQ) return;
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(activeQ.id)) next.delete(activeQ.id);
      else next.add(activeQ.id);
      return next;
    });
  };

  const finalizePaper = () => {
    setPhase('result');
    if (paper && onFinishPaper) {
      const res = scoreNtaPaper(paper, aAns, bAns);
      onFinishPaper(
        res.totalScore,
        res.sectionARight + res.sectionBRight,
        res.sectionARight + res.sectionAWrong + res.sectionBAttempted
      );
    }
  };

  const handleSetB = (val: string) => {
    if (!activeQ) return;
    const currentlyEmpty = !(bAns[activeQ.id] ?? '').trim();
    if (currentlyEmpty && val.trim() && bAttemptedCount >= NTA_SECTION_B_MAX_ATTEMPT) {
      return; // Enforce JEE Main max 5 attempts in Section B
    }
    setBAns((prev) => ({ ...prev, [activeQ.id]: val }));
  };

  const getPaletteStatus = (id: string, isNumeric: boolean) => {
    const answered = isNumeric ? Boolean((bAns[id] ?? '').trim()) : aAns[id] !== undefined;
    const isFlag = flagged.has(id);
    if (isFlag && answered) return 'bg-violet-600 text-white border-violet-600';
    if (isFlag) return 'bg-amber-500 text-white border-amber-500';
    if (answered) return 'bg-emerald-600 text-white border-emerald-600';
    if (visited.has(id)) return 'bg-rose-500/20 text-rose-600 border-rose-400';
    return 'bg-[var(--paper)] text-[var(--muted)] border-[var(--line)]';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[var(--paper)] text-[var(--ink)]"
      role="dialog"
      aria-modal="true"
      aria-label="JEE Main NTA Paper Mode"
    >
      {/* Top Exam Bar */}
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="px-2 py-0.5 rounded bg-[var(--ink)] text-[var(--paper)] font-mono text-[10px] font-bold">
            NTA CBT
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">
              JEE Main Chemistry Full Paper
            </div>
            <div className="font-mono text-[10px] text-[var(--muted)] truncate">
              Sec A: 20 MCQs · Sec B: 10 Numericals (Any 5) · 100 Marks
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {phase === 'exam' && (
            <>
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs font-bold tabular-nums ${
                  remainingSec <= 300
                    ? 'border-[var(--err-border)] bg-[var(--err-bg)] text-[var(--err-text)]'
                    : 'border-[var(--line)] bg-[var(--paper)] text-[var(--ink)]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {formatTimeMMSS(remainingSec)}
              </div>
              <button
                type="button"
                onClick={() => setPhase('confirm')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Submit
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              if (phase === 'exam') setPhase('confirm');
              else onClose();
            }}
            aria-label="Close NTA Paper Mode"
            className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Intro Phase */}
      {phase === 'intro' && (
        <div className="flex-1 overflow-y-auto flex items-center justify-center p-5">
          <div className="w-full max-w-2xl rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[var(--chem)]">
                Authentic Exam Hall Simulation
              </div>
              <h2 className="font-serif-editorial text-2xl sm:text-3xl font-semibold">
                Real NTA Paper Mode — Chemistry (100 Marks)
              </h2>
              <p className="text-sm text-[var(--ink-2)] leading-relaxed">
                Practice under real JEE Main CBT rules with free navigation between Section A and Section B, color-coded question palette, and strict marking scheme.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3.5">
                <div className="font-mono text-[10px] text-[var(--muted)] uppercase">Section A</div>
                <div className="mt-1 font-semibold text-sm">20 Single-Choice MCQs</div>
                <div className="mt-0.5 text-[var(--muted)]">7 Phy · 6 Inorg · 7 Org (+4 / −1)</div>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3.5">
                <div className="font-mono text-[10px] text-[var(--muted)] uppercase">Section B</div>
                <div className="mt-1 font-semibold text-sm">10 Numerical (Any 5)</div>
                <div className="mt-0.5 text-[var(--muted)]">Max 5 attempts enforced (+4 / −1)</div>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3.5">
                <div className="font-mono text-[10px] text-[var(--muted)] uppercase">Duration</div>
                <div className="mt-1 font-semibold text-sm">60 Minutes</div>
                <div className="mt-0.5 text-[var(--muted)]">Auto-submits at 00:00</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={startFreshPaper}
                className="btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--ink)] text-[var(--paper)] text-sm font-semibold hover:opacity-90 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Begin 60-Min NTA Paper
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-[var(--line)] text-sm font-medium text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exam Phase */}
      {phase === 'exam' && paper && activeQ && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
            {/* Section Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
              <div className="inline-flex rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5">
                <button
                  type="button"
                  onClick={() => jumpTo('A', 0)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    section === 'A'
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  Section A (MCQ · {Object.keys(aAns).length}/20)
                </button>
                <button
                  type="button"
                  onClick={() => jumpTo('B', 0)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    section === 'B'
                      ? 'bg-[var(--chem)] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  Section B (Numerical · {bAttemptedCount}/{NTA_SECTION_B_MAX_ATTEMPT})
                </button>
              </div>
              <span className="font-mono text-[11px] text-[var(--muted)]">
                Q{qIdx + 1} of {activeList.length} · {CH_MAP[activeQ.ch]?.short || activeQ.ch}
              </span>
            </div>

            {/* Question Card */}
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm sm:text-base font-medium leading-relaxed text-[var(--ink)]">
                  <ChemText text={activeQ.q} />
                </div>
                <button
                  type="button"
                  onClick={toggleFlag}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold shrink-0 cursor-pointer ${
                    flagged.has(activeQ.id)
                      ? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                      : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {flagged.has(activeQ.id) ? 'Marked' : 'Mark'}
                </button>
              </div>

              {section === 'A' ? (
                <div className="space-y-2.5">
                  {activeQ.opts.map((opt, idx) => {
                    const selected = aAns[activeQ.id] === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setAAns((prev) => ({ ...prev, [activeQ.id]: idx }))}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition cursor-pointer ${
                          selected
                            ? 'border-[var(--chem)] bg-[var(--selected)] text-[var(--ink)] font-semibold'
                            : 'border-[var(--line)] bg-[var(--paper)] hover:border-[var(--ink)]'
                        }`}
                      >
                        <span className="font-mono font-bold mr-2">
                          ({String.fromCharCode(65 + idx)})
                        </span>
                        <ChemText text={opt} />
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-mono uppercase tracking-wider text-[var(--muted)]">
                      Enter Numerical Value (max {NTA_SECTION_B_MAX_ATTEMPT} of 10 attempted)
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={bAns[activeQ.id] ?? ''}
                      onChange={(e) => handleSetB(e.target.value)}
                      disabled={
                        !(bAns[activeQ.id] ?? '').trim() &&
                        bAttemptedCount >= NTA_SECTION_B_MAX_ATTEMPT
                      }
                      placeholder={
                        !(bAns[activeQ.id] ?? '').trim() &&
                        bAttemptedCount >= NTA_SECTION_B_MAX_ATTEMPT
                          ? 'Max 5 Section B questions already answered'
                          : 'e.g. 25 or 1.5'
                      }
                      className="w-full max-w-xs px-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] font-mono text-sm focus:outline-none focus:border-[var(--chem)] disabled:opacity-60"
                    />
                  </label>
                  {!(bAns[activeQ.id] ?? '').trim() &&
                    bAttemptedCount >= NTA_SECTION_B_MAX_ATTEMPT && (
                      <div className="inline-flex items-center gap-1.5 text-xs text-amber-600">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Clear an existing Section B response to attempt this one.
                      </div>
                    )}
                </div>
              )}
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (section === 'A') {
                      setAAns((prev) => {
                        const copy = { ...prev };
                        delete copy[activeQ.id];
                        return copy;
                      });
                    } else {
                      setBAns((prev) => {
                        const copy = { ...prev };
                        delete copy[activeQ.id];
                        return copy;
                      });
                    }
                  }}
                  className="px-3 py-2 rounded-lg border border-[var(--line)] text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  Clear Response
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={qIdx === 0}
                  onClick={() => jumpTo(section, Math.max(0, qIdx - 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[var(--line)] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (qIdx < activeList.length - 1) jumpTo(section, qIdx + 1);
                    else if (section === 'A') jumpTo('B', 0);
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
                >
                  {qIdx < activeList.length - 1
                    ? 'Save & Next'
                    : section === 'A'
                    ? 'Go to Section B'
                    : 'Stay / Review'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Right Question Palette */}
          <aside className="lg:col-span-4 xl:col-span-3 border-t lg:border-t-0 lg:border-l border-[var(--line)] bg-[var(--surface)] overflow-y-auto p-4 space-y-5">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] font-semibold mb-2">
                Section A — 20 MCQs
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {paper.sectionA.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => jumpTo('A', idx)}
                    className={`h-8 rounded-md border font-mono text-xs font-bold cursor-pointer transition ${getPaletteStatus(
                      q.id,
                      false
                    )} ${section === 'A' && qIdx === idx ? 'ring-2 ring-[var(--ink)] ring-offset-1' : ''}`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] font-semibold mb-2">
                Section B — Any {NTA_SECTION_B_MAX_ATTEMPT}/10 ({bAttemptedCount} filled)
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {paper.sectionB.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => jumpTo('B', idx)}
                    className={`h-8 rounded-md border font-mono text-xs font-bold cursor-pointer transition ${getPaletteStatus(
                      q.id,
                      true
                    )} ${section === 'B' && qIdx === idx ? 'ring-2 ring-[var(--chem)] ring-offset-1' : ''}`}
                  >
                    {idx + 21}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--line)] grid grid-cols-2 gap-2 text-[10.5px] text-[var(--muted)]">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-600" /> Answered
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-rose-500/30 border border-rose-400" /> Skipped
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500" /> Marked
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[var(--paper)] border border-[var(--line)]" /> Not visited
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Pre-Submit Confirm */}
      {phase === 'confirm' && paper && scoreSummary && (
        <div className="flex-1 flex items-center justify-center p-5">
          <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-5">
            <h3 className="font-serif-editorial text-xl font-semibold">
              Submit NTA Chemistry Paper?
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3">
                <div className="text-[var(--muted)]">Section A Answered</div>
                <div className="font-mono text-base font-bold">{Object.keys(aAns).length} / 20</div>
              </div>
              <div className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3">
                <div className="text-[var(--muted)]">Section B Attempted</div>
                <div className="font-mono text-base font-bold">
                  {bAttemptedCount} / {NTA_SECTION_B_MAX_ATTEMPT}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 justify-end">
              <button
                type="button"
                onClick={() => setPhase('exam')}
                className="px-4 py-2 rounded-lg border border-[var(--line)] text-xs font-semibold cursor-pointer"
              >
                Return to Exam
              </button>
              <button
                type="button"
                onClick={finalizePaper}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
              >
                Final Submit &amp; Score
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Result Scorecard */}
      {phase === 'result' && paper && scoreSummary && (
        <div className="flex-1 overflow-y-auto p-5 sm:p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                  Official-Style NTA Scorecard
                </div>
                <h2 className="font-serif-editorial text-3xl font-semibold">
                  {scoreSummary.totalScore} / {scoreSummary.maxScore}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Estimated Chemistry Percentile Band:{' '}
                  <strong className="text-[var(--ink)]">{scoreSummary.percentileBand}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={startFreshPaper}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[var(--line)] text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  New Paper
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <div className="font-mono text-[10px] text-[var(--muted)] uppercase">Section A (MCQs)</div>
                <div className="mt-1 font-mono text-2xl font-bold">{scoreSummary.sectionAScore} / 80</div>
                <div className="text-xs text-[var(--muted)] mt-1">
                  +{scoreSummary.sectionARight} · −{scoreSummary.sectionAWrong} · skip {scoreSummary.sectionASkipped}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <div className="font-mono text-[10px] text-[var(--muted)] uppercase">Section B (Numerical)</div>
                <div className="mt-1 font-mono text-2xl font-bold">{scoreSummary.sectionBScore} / 20</div>
                <div className="text-xs text-[var(--muted)] mt-1">
                  +{scoreSummary.sectionBRight} · −{scoreSummary.sectionBWrong} · skip {scoreSummary.sectionBSkipped}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
                <div className="font-mono text-[10px] text-[var(--muted)] uppercase">Accuracy</div>
                <div className="mt-1 font-mono text-2xl font-bold">{scoreSummary.accuracy}%</div>
                <div className="text-xs text-[var(--muted)] mt-1">
                  Attempted {scoreSummary.sectionARight + scoreSummary.sectionAWrong + scoreSummary.sectionBAttempted} of 25
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
              <h3 className="text-sm font-semibold">Section B Numerical Key</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                {paper.sectionB.map((q, idx) => {
                  const userVal = (bAns[q.id] ?? '').trim();
                  const right = userVal ? isNumericAnswerCorrect(q, userVal) : false;
                  return (
                    <div
                      key={q.id}
                      className="rounded-lg border border-[var(--line)] bg-[var(--paper)] p-3 flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-medium">
                        Q{idx + 21}. {CH_MAP[q.ch]?.short}
                      </span>
                      <span className="font-mono shrink-0">
                        You: <strong>{userVal || '—'}</strong> · Ans:{' '}
                        <strong className={right ? 'text-emerald-600' : 'text-[var(--ink)]'}>
                          {q.numericAns}
                        </strong>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
