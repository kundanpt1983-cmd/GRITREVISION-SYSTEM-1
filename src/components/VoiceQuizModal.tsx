import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Play, RotateCcw, Square, Volume2, X } from 'lucide-react';
import type { Question, UiLang } from '../types/grit';
import { shuffleArray } from '../utils/gritLogic';
import { isSpeechSupported, sanitizeForSpeech, speakText, stopSpeaking } from '../utils/speechCue';
import { ChemText } from './ChemText';

interface VoiceQuizModalProps {
  open: boolean;
  questions: Question[];
  uiLang: UiLang;
  onClose: () => void;
  onPlayCue: (kind: 'tick' | 'correct' | 'wrong') => void;
}

type SpeechRecCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

const LETTERS = ['A', 'B', 'C', 'D'];

export function VoiceQuizModal({
  open,
  questions,
  uiLang,
  onClose,
  onPlayCue,
}: VoiceQuizModalProps) {
  const [deck, setDeck] = useState<Question[]>([]);
  const [idx, setIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, wrong: 0 });
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recRef = useRef<InstanceType<SpeechRecCtor> | null>(null);

  const speechOk = useMemo(() => isSpeechSupported(), []);
  const recOk = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      try { recRef.current?.stop(); } catch { /* ignore */ }
      setSpeaking(false);
      setListening(false);
      return;
    }
    const eligible = questions.filter((q) => q.qType !== 'numeric' && q.opts.length === 4 && !q.svg);
    setDeck(shuffleArray(eligible).slice(0, 10));
    setIdx(0);
    setChosen(null);
    setScore({ right: 0, wrong: 0 });
    setTranscript('');
  }, [open, questions]);

  const current = deck[idx];

  const readQuestion = (q: Question | undefined) => {
    if (!q || !speechOk) return;
    stopSpeaking();
    const text = [
      `Question ${idx + 1}.`,
      q.qType === 'assertion' && q.assertionText
        ? `Assertion: ${q.assertionText}. Reason: ${q.reasonText ?? ''}`
        : q.q,
      ...q.opts.map((o, i) => `Option ${LETTERS[i]}: ${sanitizeForSpeech(o)}`),
    ].join(' ');
    setSpeaking(true);
    speakText(text, uiLang, () => setSpeaking(false));
  };

  useEffect(() => {
    if (open && current) {
      setChosen(null);
      setTranscript('');
      readQuestion(current);
    }
    return () => {
      stopSpeaking();
    };
  }, [open, idx, deck.length]);

  if (!open) return null;

  const done = deck.length > 0 && idx >= deck.length;

  const handlePick = (optIdx: number) => {
    if (!current || chosen !== null) return;
    stopSpeaking();
    setSpeaking(false);
    try { recRef.current?.stop(); } catch { /* ignore */ }
    setListening(false);
    setChosen(optIdx);
    const correct = optIdx === current.ans;
    setScore((s) => ({
      right: s.right + (correct ? 1 : 0),
      wrong: s.wrong + (correct ? 0 : 1),
    }));
    onPlayCue(correct ? 'correct' : 'wrong');
    if (speechOk) {
      const msg = correct
        ? uiLang === 'hi'
          ? `Bilkul sahi! ${current.redPen}`
          : `Correct! ${current.redPen}`
        : uiLang === 'hi'
        ? `Galti hui. Sahi option ${LETTERS[current.ans]} hai. ${current.redPen}`
        : `Incorrect. The right option is ${LETTERS[current.ans]}. ${current.redPen}`;
      speakText(msg, uiLang);
    }
  };

  const toggleListen = () => {
    if (!recOk || chosen !== null) return;
    if (listening) {
      try { recRef.current?.stop(); } catch { /* ignore */ }
      setListening(false);
      return;
    }
    stopSpeaking();
    setSpeaking(false);
    const w = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 2;
    recRef.current = rec;
    setListening(true);
    rec.onresult = (ev) => {
      const heard = (ev.results[0]?.[0]?.transcript || '').toLowerCase().trim();
      setTranscript(heard);
      if (/\b(option\s*)?(a|alpha|one|1|first)\b/.test(heard)) handlePick(0);
      else if (/\b(option\s*)?(b|beta|bee|two|2|second)\b/.test(heard)) handlePick(1);
      else if (/\b(option\s*)?(c|charlie|see|sea|three|3|third)\b/.test(heard)) handlePick(2);
      else if (/\b(option\s*)?(d|delta|dee|four|4|fourth)\b/.test(heard)) handlePick(3);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    try { rec.start(); } catch { setListening(false); }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice rapid-fire quiz"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden anim-view-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--line)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[var(--chem)]" />
            <h2 className="text-sm font-semibold text-[var(--ink)]">
              {uiLang === 'hi' ? 'Voice Rapid-Fire (Sunke Jawab Do)' : 'Voice-Guided Rapid-Fire'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice quiz"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--sidebar)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {done ? (
            <div className="text-center py-6 space-y-4">
              <div className="font-mono text-4xl font-bold text-[var(--ink)] tabular-nums">
                {score.right} / {deck.length}
              </div>
              <p className="text-xs text-[var(--muted)]">
                {uiLang === 'hi'
                  ? 'Badhiya oral recall! Ek aur rapid round try karo.'
                  : 'Oral recall round complete! Great work keeping your recall sharp.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  const eligible = questions.filter((q) => q.qType !== 'numeric' && q.opts.length === 4 && !q.svg);
                  setDeck(shuffleArray(eligible).slice(0, 10));
                  setIdx(0);
                  setChosen(null);
                  setScore({ right: 0, wrong: 0 });
                }}
                className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {uiLang === 'hi' ? 'Phir Se Shuru Karo' : 'New 10-Q Oral Round'}
              </button>
            </div>
          ) : current ? (
            <>
              <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)]">
                <span>Q {idx + 1} / {deck.length}</span>
                <span className="tabular-nums">
                  {score.right} right · {score.wrong} wrong
                </span>
              </div>

              <div className="text-base font-medium text-[var(--ink)] leading-relaxed">
                <ChemText text={current.q} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {speechOk && (
                  <button
                    type="button"
                    onClick={() => (speaking ? (stopSpeaking(), setSpeaking(false)) : readQuestion(current))}
                    className="btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--line)] bg-[var(--paper)] text-xs font-semibold text-[var(--ink)] cursor-pointer"
                  >
                    {speaking ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {speaking ? 'Stop' : uiLang === 'hi' ? 'Suno' : 'Read Aloud'}
                  </button>
                )}
                {recOk && chosen === null && (
                  <button
                    type="button"
                    onClick={toggleListen}
                    className={`btn-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      listening
                        ? 'bg-[var(--err-border)] text-white'
                        : 'border border-[var(--chem)]/50 text-[var(--chem)] bg-[var(--paper)]'
                    }`}
                  >
                    {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {listening ? 'Listening… say A/B/C/D' : 'Speak Option (A–D)'}
                  </button>
                )}
                {transcript && (
                  <span className="text-[11px] font-mono text-[var(--muted)]">
                    Heard: “{transcript}”
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {current.opts.map((opt, i) => {
                  const isRight = i === current.ans;
                  const picked = chosen === i;
                  const cls =
                    chosen === null
                      ? 'border-[var(--line)] bg-[var(--paper)] hover:border-[var(--ink)] text-[var(--ink)]'
                      : isRight
                      ? 'border-[var(--ok-border)] bg-[var(--ok-tint)] text-[var(--ok-text)]'
                      : picked
                      ? 'border-[var(--err-border)] bg-[var(--err-tint)] text-[var(--err-text)]'
                      : 'border-[var(--line)] bg-[var(--paper)] opacity-55 text-[var(--muted)]';
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handlePick(i)}
                      disabled={chosen !== null}
                      className={`text-left rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 transition cursor-pointer ${cls}`}
                    >
                      <span className="font-mono font-bold shrink-0">{LETTERS[i]}.</span>
                      <ChemText text={opt} />
                    </button>
                  );
                })}
              </div>

              {chosen !== null && (
                <div className="rounded-xl border border-[var(--line)] bg-[var(--sidebar)]/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[var(--ink-2)] leading-relaxed">
                    <strong className="text-[var(--ink)]">Rule:</strong> <ChemText text={current.redPen} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setIdx((n) => n + 1)}
                    className="btn-tactile px-4 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    {idx >= deck.length - 1 ? 'Finish' : uiLang === 'hi' ? 'Agla Sawal' : 'Next Question'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="py-8 text-center text-xs text-[var(--muted)]">
              Loading oral rapid-fire deck...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
