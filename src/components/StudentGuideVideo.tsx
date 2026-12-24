import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  FlaskConical,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SkipBack,
  SkipForward,
  Subtitles,
  Timer,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { NUMERIC_QUESTIONS } from '../data/numericQuestions';
import {
  ALL_QUESTIONS,
  CHAPTERS,
  INORGANIC_CHAPTERS,
  ORGANIC_CHAPTERS,
  PHYSICAL_CHAPTERS,
  SVG_GRAPHS,
} from '../data/questionBank';

interface GuideScene {
  id: string;
  num: string;
  title: string;
  durationSec: number;
  tag: string;
  accent: string;
  caption: string;
  narration: string;
  tip: string;
}

interface StudentGuideVideoProps {
  autoPlaySignal?: number;
  compact?: boolean;
  onStartLab?: () => void;
  onClose?: () => void;
}

const SPEED_OPTIONS = [1, 1.25, 1.5] as const;

export function StudentGuideVideo({
  autoPlaySignal = 0,
  compact = false,
  onStartLab,
  onClose,
}: StudentGuideVideoProps) {
  const totalQ = ALL_QUESTIONS.length + NUMERIC_QUESTIONS.length;
  const totalGraphs = Object.keys(SVG_GRAPHS).length;

  const scenes = useMemo<GuideScene[]>(
    () => [
      {
        id: 'welcome',
        num: '01',
        title: 'Welcome to GRIT',
        durationSec: 12,
        tag: 'Intro · 0:12',
        accent: 'var(--sigt)',
        caption:
          'Hey guys! Main Aarav hoon, JEE aspirant. GRIT mein Physical, Inorganic aur Organic — teeno ek hi calm lab mein milte hain: 23 chapters aur 1,228 questions!',
        narration:
          'Hey guys! Main Aarav hoon. GRIT mein aapko Physical, Inorganic aur Organic Chemistry teeno ek hi calm revision lab mein milte hain. Total 23 chapters, 1228 questions, aur 51 interactive diagrams.',
        tip: 'Tip: Pehle apna sabse weak branch select karke 10-min sprint start karo.',
      },
      {
        id: 'sprint',
        num: '02',
        title: '10-Min Chapter Sprint',
        durationSec: 13,
        tag: 'Sprints · 0:13',
        accent: 'var(--chem)',
        caption:
          'Bade lectures re-watch karne ke bajaye chapter sprint lagao. Har question mein 25-second pace line aur Rapid vs NTA Trap filter milta hai.',
        narration:
          'Bade lectures baar-baar dekhne ke bajaye 10-minute chapter sprint lagao. Har question ke saath 25 second ka pace target hota hai, aur aap Rapid 1-liners ya NTA Statement Traps alag se filter kar sakte ho.',
        tip: 'Shortcut: Quiz ke andar keyboard keys 1-4 ya A-D se options tick karo.',
      },
      {
        id: 'weakbank',
        num: '03',
        title: '2-Streak Weak Bank',
        durationSec: 13,
        tag: 'Retention · 0:13',
        accent: 'var(--err-border)',
        caption:
          'Jo sawaal galat hota hai, wo automatically Weak Bank mein lock ho jaata hai. Jab tak 2 baar lagataar sahi na karo, clear nahi hoga!',
        narration:
          'Yaha sabse best feature hai 2-streak Weak Bank. Jo bhi sawaal galat hoga wo yaha save ho jayega. Sirf tukka maarke clear nahi hoga — jab tak 2 baar lagataar sahi na karo, wo wahi wait karega.',
        tip: 'Rule: Har mock se pehle Weak Bank ko zero karne ka target rakho.',
      },
      {
        id: 'blind',
        num: '04',
        title: 'Blind Exam (+4 / −1)',
        durationSec: 12,
        tag: 'Exam Mode · 0:12',
        accent: 'var(--accent-warm)',
        caption:
          'Real JEE hall jaisi feel chahiye? Blind Exam mode on karo — instant answer off ho jayega aur end mein exact +4/−1 scorecard milega.',
        narration:
          'Exam hall jaisi real feel ke liye Blind Exam mode on karo. Isme instant feedback band ho jaata hai, strict +4 minus 1 marking hoti hai, aur end mein aapki accuracy aur slow questions dikhte hain.',
        tip: 'Goal: 23 chapters × 4 marks = 92 safe marks ka map dheere-dheere fill karo.',
      },
      {
        id: 'labs',
        num: '05',
        title: '3D Labs & Switchboard',
        durationSec: 13,
        tag: 'Tools · 0:13',
        accent: 'var(--sigt)',
        caption:
          'Equations offline MathJax se render hoti hain. 3D Orbitals ghuma ke dekho, kinetics graphs drag karo, aur Organic ke liye Reagent Switchboard kholo.',
        narration:
          'GRIT sirf MCQ app nahi hai. Isme live 3D orbitals hain, draggable kinetics graphs hain, offline MathJax hai, aur Organic Chemistry ke liye ek crazy Reagent Switchboard bhi milta hai.',
        tip: 'Pro tip: Lab mein kahi se bhi Ctrl+K dabao aur kisi bhi tool par jump karo.',
      },
      {
        id: 'sync',
        num: '06',
        title: 'Cloud Sync & 3→7→14',
        durationSec: 12,
        tag: 'Sync · 0:12',
        accent: 'var(--ok-border)',
        caption:
          'Google Sign-In se progress private cloud vault mein safe rehti hai, aur 3 → 7 → 14 day spacing aapko yaad dilati hai ki aaj kya revise karna hai.',
        narration:
          'Bas Google se sign in karo aur aapki saari mastery cloud vault mein safely sync rahegi. Offline bhi chalta hai, aur 3, 7, 14 day spaced revision batata hai ki aaj kya revise karna hai. All the best, ab phod do!',
        tip: 'Ready? Neeche "Start First Sprint" dabao aur aaj ka streak lock karo.',
      },
    ],
    []
  );

  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEED_OPTIONS)[number]>(1);
  const [muted, setMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [hasFinished, setHasFinished] = useState(false);

  const scene = scenes[sceneIdx];
  const lastSignalRef = useRef(0);

  const stopSpeech = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore speech cleanup errors
    }
    setIsSpeaking(false);
  }, []);

  const speakText = useCallback(
    (text: string) => {
      stopSpeech();
      if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        const utter = new SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => /en[-_]IN/i.test(v.lang)) ||
          voices.find((v) => /hi[-_]IN/i.test(v.lang)) ||
          voices.find((v) => /en/i.test(v.lang));
        if (preferred) utter.voice = preferred;
        utter.lang = preferred?.lang || 'en-IN';
        utter.rate = Math.min(1.8, 0.98 * speed);
        utter.pitch = 1.02;
        utter.onstart = () => setIsSpeaking(true);
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
      }
    },
    [muted, speed, stopSpeech]
  );

  // External auto-play trigger (e.g. clicking "Watch Hinglish Guide" in Hero)
  useEffect(() => {
    if (autoPlaySignal > 0 && autoPlaySignal !== lastSignalRef.current) {
      lastSignalRef.current = autoPlaySignal;
      setHasFinished(false);
      setSceneIdx(0);
      setElapsedSec(0);
      setPlaying(true);
    }
  }, [autoPlaySignal]);

  // Trigger narration whenever scene changes while playing
  useEffect(() => {
    if (playing) {
      speakText(scene.narration);
    } else {
      stopSpeech();
    }
    return () => {
      // Cleanup handled explicitly on pause/unmount
    };
  }, [playing, sceneIdx, muted, speed, scene.narration, speakText, stopSpeech]);

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

  // Scene timer + auto-advance
  useEffect(() => {
    if (!playing) return;
    const stepMs = 100;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + (stepMs / 1000) * speed;
        if (next >= scene.durationSec) {
          if (sceneIdx < scenes.length - 1) {
            setSceneIdx((i) => i + 1);
            return 0;
          }
          setPlaying(false);
          setHasFinished(true);
          stopSpeech();
          return scene.durationSec;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [playing, speed, scene.durationSec, sceneIdx, scenes.length, stopSpeech]);

  const handleTogglePlay = () => {
    if (hasFinished) {
      setHasFinished(false);
      setSceneIdx(0);
      setElapsedSec(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  const selectScene = (idx: number) => {
    const clamped = Math.max(0, Math.min(scenes.length - 1, idx));
    setHasFinished(false);
    setSceneIdx(clamped);
    setElapsedSec(0);
    if (!playing) setPlaying(true);
  };

  const handleRestart = () => {
    setHasFinished(false);
    setSceneIdx(0);
    setElapsedSec(0);
    setPlaying(true);
  };

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(speed);
    setSpeed(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
  };

  const scenePct = Math.min(100, (elapsedSec / Math.max(1, scene.durationSec)) * 100);
  const totalDur = scenes.reduce((acc, s) => acc + s.durationSec, 0);
  const elapsedTotal =
    scenes.slice(0, sceneIdx).reduce((acc, s) => acc + s.durationSec, 0) + elapsedSec;
  const formatClock = (s: number) => {
    const sec = Math.max(0, Math.floor(s));
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  };

  const renderStageVisual = () => {
    switch (scene.id) {
      case 'welcome':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-xl mx-auto">
            {[
              {
                label: 'Physical',
                ch: PHYSICAL_CHAPTERS.length,
                note: 'Laws, Graphs & Numericals',
                color: 'var(--sigt)',
              },
              {
                label: 'Inorganic',
                ch: INORGANIC_CHAPTERS.length,
                note: 'Trends, VSEPR & CFT',
                color: 'var(--accent-warm)',
              },
              {
                label: 'Organic',
                ch: ORGANIC_CHAPTERS.length,
                note: 'GOC, Reagents & Stereo',
                color: 'var(--chem)',
              },
            ].map((item, idx) => (
              <div
                key={item.label}
                style={{ animationDelay: `${idx * 0.08}s` }}
                className="anim-guide-stage rounded-xl border border-white/15 bg-white/8 backdrop-blur-sm p-4 text-left space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="font-mono text-[11px] text-slate-300">{item.ch} ch</span>
                </div>
                <div className="font-serif-editorial text-lg font-medium text-white">
                  {item.label}
                </div>
                <div className="text-[11px] text-slate-300 leading-snug">{item.note}</div>
              </div>
            ))}
            <div className="sm:col-span-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 pt-2 font-mono text-[11px] text-slate-300 tabular-nums">
              <span>{CHAPTERS.length} Chapters</span>
              <span>·</span>
              <span>{totalQ} Questions</span>
              <span>·</span>
              <span>{totalGraphs} Diagrams</span>
            </div>
          </div>
        );

      case 'sprint':
        return (
          <div className="w-full max-w-lg mx-auto rounded-xl border border-white/15 bg-white/8 backdrop-blur-sm p-4 sm:p-5 text-left space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 text-teal-300 font-semibold">
                <Timer className="w-3.5 h-3.5" />
                Pace: 0:18 / 0:25
              </span>
              <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-200 border border-sky-400/30">
                Rapid 1-Liner
              </span>
            </div>
            <div className="text-sm sm:text-[15px] font-medium text-white leading-snug">
              For a Zero Order reaction, what is the relation between t₁₀₀% and t₁/₂?
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-slate-300">
                A. t₁₀₀% = ∞
              </div>
              <div className="rounded-lg border border-emerald-400/60 bg-emerald-500/20 px-3 py-2 text-emerald-100 font-semibold inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                B. t₁₀₀% = 2 × t₁/₂
              </div>
            </div>
            <div className="h-1 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full w-3/4 rounded-full bg-teal-400 anim-progress-sheen" />
            </div>
          </div>
        );

      case 'weakbank':
        return (
          <div className="w-full max-w-lg mx-auto space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: 'Wrong Once', sub: 'Locked in Weak Bank', tone: 'border-rose-400/45 bg-rose-500/15 text-rose-100' },
                { label: 'Right #1', sub: 'Streak: 1 / 2', tone: 'border-amber-400/45 bg-amber-500/15 text-amber-100' },
                { label: 'Right #2', sub: 'Cleared! ✓', tone: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100' },
              ].map((step, i) => (
                <div
                  key={step.label}
                  style={{ animationDelay: `${i * 0.12}s` }}
                  className={`anim-guide-stage rounded-xl border p-3.5 text-left space-y-1 ${step.tone}`}
                >
                  <div className="font-mono text-[10px] opacity-80">STEP 0{i + 1}</div>
                  <div className="text-xs sm:text-sm font-semibold">{step.label}</div>
                  <div className="text-[11px] opacity-90">{step.sub}</div>
                </div>
              ))}
            </div>
            <div className="inline-flex items-center gap-2 text-xs text-slate-300 font-mono">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-300" />
              Zero guessing — har trap sirf 2-streak se clear hota hai
            </div>
          </div>
        );

      case 'blind':
        return (
          <div className="w-full max-w-lg mx-auto rounded-xl border border-white/15 bg-white/8 backdrop-blur-sm p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-amber-200">
              <span>BLIND EXAM MODE</span>
              <span>+4 / −1 GRADING</span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/35 py-3">
                <div className="font-mono text-2xl font-semibold text-emerald-200">18</div>
                <div className="text-[11px] text-emerald-100/80">Right (+72)</div>
              </div>
              <div className="rounded-lg bg-rose-500/15 border border-rose-400/35 py-3">
                <div className="font-mono text-2xl font-semibold text-rose-200">2</div>
                <div className="text-[11px] text-rose-100/80">Wrong (−2)</div>
              </div>
              <div className="rounded-lg bg-sky-500/15 border border-sky-400/35 py-3">
                <div className="font-mono text-2xl font-semibold text-sky-200">70/80</div>
                <div className="text-[11px] text-sky-100/80">JEE Score</div>
              </div>
            </div>
            <div className="text-xs text-slate-300 font-mono">
              Avg pace: 19s/Q · 90% accuracy · Ready for mock hall
            </div>
          </div>
        );

      case 'labs':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl mx-auto">
            <div className="rounded-xl border border-white/15 bg-white/8 backdrop-blur-sm p-4 text-left space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-sky-300 font-semibold">
                <FlaskConical className="w-3.5 h-3.5" />
                3D Orbitals &amp; Graphs
              </div>
              <div className="text-sm font-medium text-white">Interactive Kinetics Sim</div>
              <div className="flex items-end gap-1.5 h-10 pt-1">
                {[88, 68, 52, 38, 28, 21, 16, 12].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t bg-sky-400/80"
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/8 backdrop-blur-sm p-4 text-left space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-teal-300 font-semibold">
                <Zap className="w-3.5 h-3.5" />
                Reagent Switchboard
              </div>
              <div className="text-sm font-medium text-white">Instant Organic Lookup</div>
              <div className="space-y-1.5 text-[11px] font-mono text-slate-200 pt-1">
                <div className="rounded bg-white/10 px-2 py-1">PCC → 1° Alc → Aldehyde</div>
                <div className="rounded bg-white/10 px-2 py-1">HBr + ROOR → Anti-Mark</div>
              </div>
            </div>
          </div>
        );

      case 'sync':
      default:
        return (
          <div className="w-full max-w-lg mx-auto rounded-xl border border-white/15 bg-white/8 backdrop-blur-sm p-5 space-y-4">
            <div className="flex items-center justify-center gap-2 text-emerald-300 text-xs font-mono font-semibold">
              <Cloud className="w-4 h-4" />
              PRIVATE GOOGLE CLOUD VAULT · OFFLINE PWA
            </div>
            <div className="flex items-center justify-center gap-3">
              {['Day 3', 'Day 7', 'Day 14', 'Locked ✓'].map((d, i) => (
                <div
                  key={d}
                  style={{ animationDelay: `${i * 0.08}s` }}
                  className="anim-guide-stage flex-1 rounded-lg border border-emerald-400/35 bg-emerald-500/15 py-2.5 text-center font-mono text-[11px] sm:text-xs font-semibold text-emerald-100"
                >
                  {d}
                </div>
              ))}
            </div>
            <div className="text-xs text-slate-200">
              Phone, tablet ya laptop — jaha chhodo wahi se resume karo.
            </div>
          </div>
        );
    }
  };

  return (
    <div
      className={`rounded-2xl border border-[var(--line)] bg-[var(--surface)] overflow-hidden editorial-card ${
        compact ? 'w-full' : ''
      }`}
    >
      {/* Top Player Bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-[var(--line)] bg-[var(--sidebar)]/80 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[var(--sigt)] text-white flex items-center justify-center font-serif-editorial text-sm font-semibold shrink-0">
            A
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-[var(--ink)] truncate">
              GRIT Student Guide · Hinglish Walkthrough
            </div>
            <div className="text-[11px] font-mono text-[var(--muted)] truncate">
              Hosted by Aarav (JEE Aspirant) · {formatClock(totalDur)} interactive tour
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isSpeaking && (
            <div className="inline-flex items-end gap-0.5 h-4 px-1.5" aria-label="Narrating">
              {[0, 0.2, 0.1, 0.3].map((delay, i) => (
                <span
                  key={i}
                  className="w-0.5 h-full rounded-full bg-[var(--sigt)] anim-eq-bar"
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </div>
          )}
          {onClose && (
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Close guide player"
              className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Split: 16:9 Animated Cinema Stage + Chapter Playlist */}
      <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'}`}>
        <div className={`${compact ? '' : 'lg:col-span-8'} flex flex-col`}>
          {/* Stage Canvas */}
          <div className="relative bg-gradient-to-br from-[#0b1322] via-[#101c30] to-[#0a1622] px-5 sm:px-8 pt-6 pb-8 min-h-[300px] sm:min-h-[340px] flex flex-col justify-between overflow-hidden">
            {/* Subtle Ambient Light Orbs */}
            <div
              className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full blur-3xl opacity-25"
              style={{ backgroundColor: scene.accent }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full blur-3xl opacity-15 bg-teal-400"
              aria-hidden="true"
            />

            {/* Stage Top Row */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 text-[11px] font-mono text-slate-300">
                <span
                  className="px-2 py-0.5 rounded-md font-semibold text-slate-950"
                  style={{ backgroundColor: scene.accent }}
                >
                  {scene.num} / 0{scenes.length}
                </span>
                <span>{scene.tag}</span>
              </div>

              {!playing && !hasFinished && (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold backdrop-blur-sm transition cursor-pointer"
                >
                  <Play className="w-3 h-3 fill-current" />
                  Play with Voice
                </button>
              )}
            </div>

            {/* Center Animated Visual */}
            <div
              key={scene.id}
              className="relative z-10 my-5 text-center space-y-4 anim-guide-stage"
            >
              <h3 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-white tracking-tight">
                {scene.title}
              </h3>
              {renderStageVisual()}
            </div>

            {/* Hinglish Live Subtitles (CC) */}
            <div className="relative z-10 min-h-[3.2rem] flex items-end justify-center">
              {showCaptions ? (
                <p
                  key={scene.id}
                  className="anim-guide-stage max-w-2xl text-center rounded-xl bg-black/55 border border-white/10 backdrop-blur-sm px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed text-slate-100"
                >
                  <span className="font-mono text-[10px] font-semibold text-amber-300 mr-2">
                    AARAV:
                  </span>
                  {scene.caption}
                </p>
              ) : (
                <div className="text-[11px] font-mono text-slate-400">Captions hidden (CC)</div>
              )}
            </div>
          </div>

          {/* Progress Scrubber Bar */}
          <div className="px-4 sm:px-5 pt-3 bg-[var(--surface)]">
            <div className="flex items-center gap-1.5" role="group" aria-label="Scene progress">
              {scenes.map((s, idx) => {
                const fill =
                  idx < sceneIdx ? 100 : idx === sceneIdx ? scenePct : 0;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectScene(idx)}
                    aria-label={`Jump to ${s.title}`}
                    className="h-1.5 flex-1 rounded-full bg-[var(--track)] overflow-hidden cursor-pointer hover:opacity-90 transition"
                  >
                    <div
                      className="h-full rounded-full transition-[width] duration-100"
                      style={{
                        width: `${fill}%`,
                        backgroundColor: idx <= sceneIdx ? s.accent : 'transparent',
                      }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Video Controls Row */}
          <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 bg-[var(--surface)] border-t border-[var(--line)]/60 mt-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="btn-tactile inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--ink)] text-[var(--paper)] text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                {hasFinished ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Replay
                  </>
                ) : playing ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Play
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => selectScene(sceneIdx - 1)}
                disabled={sceneIdx === 0}
                aria-label="Previous chapter"
                className="p-2 rounded-lg border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] disabled:opacity-35 transition cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => selectScene(sceneIdx + 1)}
                disabled={sceneIdx === scenes.length - 1}
                aria-label="Next chapter"
                className="p-2 rounded-lg border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] disabled:opacity-35 transition cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>

              <span className="ml-1.5 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                {formatClock(elapsedTotal)} / {formatClock(totalDur)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleSpeed}
                aria-label="Change playback speed"
                className="px-2.5 py-1.5 rounded-lg border border-[var(--line)] font-mono text-[11px] font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer tabular-nums"
              >
                {speed}x
              </button>
              <button
                type="button"
                onClick={() => setShowCaptions((c) => !c)}
                aria-label={showCaptions ? 'Hide captions' : 'Show captions'}
                className={`p-2 rounded-lg border transition cursor-pointer ${
                  showCaptions
                    ? 'border-[var(--sigt)] bg-[var(--selected)] text-[var(--sigt)]'
                    : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Subtitles className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMuted((m) => {
                    const next = !m;
                    if (next) stopSpeech();
                    return next;
                  });
                }}
                aria-label={muted ? 'Unmute Hinglish voice' : 'Mute Hinglish voice'}
                className="p-2 rounded-lg border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] transition cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              {hasFinished && (
                <button
                  type="button"
                  onClick={handleRestart}
                  className="hidden sm:inline-flex px-2.5 py-1.5 rounded-lg border border-[var(--line)] text-xs font-semibold text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
                >
                  Restart
                </button>
              )}
            </div>
          </div>

          {/* Student Tip Bar */}
          <div className="px-4 sm:px-5 py-2.5 border-t border-[var(--line)] bg-[var(--sidebar)]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--ink-2)]">
            <span>{scene.tip}</span>
            {onStartLab && (
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  onStartLab();
                }}
                className="self-start sm:self-auto font-semibold text-[var(--sigt)] hover:underline whitespace-nowrap cursor-pointer"
              >
                Start First Sprint →
              </button>
            )}
          </div>
        </div>

        {/* Playlist Sidebar */}
        {!compact && (
          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[var(--line)] bg-[var(--sidebar)]/40 flex flex-col">
            <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ink)]">Guide Chapters</span>
              <span className="font-mono text-[10px] text-[var(--muted)] tabular-nums">
                {scenes.length} steps
              </span>
            </div>
            <div className="divide-y divide-[var(--line)]/70 flex-1">
              {scenes.map((s, idx) => {
                const active = idx === sceneIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => selectScene(idx)}
                    className={`w-full px-4 py-3 text-left flex items-start gap-3 transition cursor-pointer ${
                      active
                        ? 'bg-[var(--selected)]/80'
                        : 'hover:bg-[var(--surface)]/70'
                    }`}
                  >
                    <span
                      className="font-mono text-[11px] font-semibold mt-0.5 tabular-nums shrink-0"
                      style={{ color: active ? s.accent : 'var(--muted)' }}
                    >
                      {s.num}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-xs font-semibold truncate ${
                          active ? 'text-[var(--ink)]' : 'text-[var(--ink-2)]'
                        }`}
                      >
                        {s.title}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] font-mono">
                        {s.durationSec}s {active && playing ? '· Playing' : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
