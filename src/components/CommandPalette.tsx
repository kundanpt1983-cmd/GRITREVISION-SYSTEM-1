import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpDown,
  Atom,
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Command,
  FlaskConical,
  Keyboard,
  Layers,
  LayoutGrid,
  LineChart,
  Map as MapIcon,
  Moon,
  Palette,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Swords,
  Timer,
  User as UserIcon,
  Volume2,
  VolumeX,
  ShieldCheck,
  Database,
  Info,
  Mic,
} from 'lucide-react';
import { CHAPTERS } from '../data/questionBank';
import type { AppView, ChapterId, Question } from '../types/grit';
import { unifiedSearch } from '../utils/upgradeLogic';

interface CommandAction {
  id: string;
  group: string;
  label: string;
  hint: string;
  icon: typeof LayoutGrid;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  darkMode: boolean;
  soundEnabled: boolean;
  isAdmin: boolean;
  questionPool?: Question[];
  onNavigate: (view: AppView) => void;
  onStartChapter: (chapterId: ChapterId) => void;
  onStartWarmup: () => void;
  onOpenMockBuilder: () => void;
  onStartBoss: () => void;
  onToggleDark: () => void;
  onToggleSound: () => void;
  onOpenTimer: () => void;
  onOpenFormula?: (chapterId?: ChapterId) => void;
  onOpenVoice?: () => void;
  onOpenPlanner?: () => void;
  onStartAdaptive?: () => void;
  onStartStructured?: () => void;
  onOpenReagents?: () => void;
  onOpenInorganicBoard?: () => void;
  onOpenFlashcards?: () => void;
  onStartTestsDrill?: () => void;
  onStartNamedDrill?: () => void;
  onOpenPhysicalBoard?: () => void;
  onOpenConversionRoadmap?: () => void;
  onOpenNtaPaper?: () => void;
  onOpenLast48?: () => void;
  onOpenOrderingLab?: () => void;
  onOpenColorLab?: () => void;
  onOpenWrongNotesCards?: () => void;
  onOpenShortcuts?: () => void;
  onDrillQuestion?: (question: Question) => void;
}

export function CommandPalette({
  open,
  onClose,
  darkMode,
  soundEnabled,
  isAdmin,
  questionPool = [],
  onNavigate,
  onStartChapter,
  onStartWarmup,
  onOpenMockBuilder,
  onStartBoss,
  onToggleDark,
  onToggleSound,
  onOpenTimer,
  onOpenFormula,
  onOpenVoice,
  onOpenPlanner,
  onStartAdaptive,
  onStartStructured,
  onOpenReagents,
  onOpenInorganicBoard,
  onOpenFlashcards,
  onStartTestsDrill,
  onStartNamedDrill,
  onOpenPhysicalBoard,
  onOpenConversionRoadmap,
  onOpenNtaPaper,
  onOpenLast48,
  onOpenOrderingLab,
  onOpenColorLab,
  onOpenWrongNotesCards,
  onOpenShortcuts,
  onDrillQuestion,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const actions = useMemo<CommandAction[]>(() => {
    const base: CommandAction[] = [
      { id: 'nav-hub', group: 'Navigate', label: 'Chapters Hub', hint: 'Main study workspace', icon: LayoutGrid, run: () => onNavigate('hub') },
      { id: 'nav-labs', group: 'Navigate', label: 'Interactive Chemistry Labs', hint: '6 Curves, 3D Molecules, Solver, Periodic', icon: FlaskConical, run: () => onNavigate('labs') },
      { id: 'nav-duel', group: 'Navigate', label: '1v1 Friend Duel Room', hint: 'Live battle via invite code', icon: Swords, run: () => onNavigate('duel') },
      { id: 'nav-insights', group: 'Navigate', label: 'Progress & Insights', hint: 'Analytics, Calendar, Vault, Board', icon: BarChart3, run: () => onNavigate('insights') },
      { id: 'nav-redpen', group: 'Navigate', label: 'Red-Pen Flashcards', hint: 'Swipeable traps & audio read-aloud', icon: BookOpen, run: () => onNavigate('redpen') },
      { id: 'nav-backups', group: 'Navigate', label: 'Backups & Cloud Vault', hint: 'Snapshots & JSON import', icon: Database, run: () => onNavigate('backups') },
      { id: 'nav-profile', group: 'Navigate', label: 'Student Profile', hint: 'Goals, batch code, avatar', icon: UserIcon, run: () => onNavigate('profile') },
      { id: 'nav-about', group: 'Navigate', label: 'About Owner', hint: 'Creator story & details', icon: Info, run: () => onNavigate('about') },
      ...(isAdmin
        ? [{ id: 'nav-admin', group: 'Navigate', label: 'Admin Console', hint: 'Cohort, MCQs, Weekly Challenge', icon: ShieldCheck, run: () => onNavigate('admin') }]
        : []),
      { id: 'act-mock', group: 'Quick Practice', label: 'Build Custom Mock', hint: '1-click JEE presets, numericals & timer', icon: SlidersHorizontal, run: onOpenMockBuilder },
      ...(onOpenLast48 ? [{ id: 'act-last48', group: 'Quick Practice', label: 'Last-48-Hours Revision Bundle', hint: 'Traps, core formulas, weak bank & audio', icon: Clock, run: onOpenLast48 }] : []),
      ...(onOpenOrderingLab ? [{ id: 'act-ordering', group: 'Quick Practice', label: 'Ordering Puzzles Lab', hint: '14 stability & periodic trend drills', icon: ArrowUpDown, run: onOpenOrderingLab }] : []),
      ...(onOpenColorLab ? [{ id: 'act-colors', group: 'Quick Practice', label: 'Color & Flame-Test Lab', hint: '22 visual flame, ppt & organic tests', icon: Palette, run: onOpenColorLab }] : []),
      ...(onOpenNtaPaper ? [{ id: 'act-nta-paper', group: 'Quick Practice', label: 'NTA Paper Mode (100M)', hint: '60-min Section A (20 MCQ) + B (10/5 Num)', icon: ClipboardCheck, run: onOpenNtaPaper }] : []),
      ...(onOpenPhysicalBoard ? [{ id: 'act-phy-board', group: 'Quick Practice', label: 'Physical Chemistry Switchboard', hint: '18 equations, graph cues & sign traps', icon: Calculator, run: onOpenPhysicalBoard }] : []),
      ...(onOpenInorganicBoard ? [{ id: 'act-inorg-board', group: 'Quick Practice', label: 'Inorganic Exception Switchboard', hint: 'Periodic, Bonding, d/f, Coordination & p-Block traps', icon: Atom, run: onOpenInorganicBoard }] : []),
      ...(onOpenConversionRoadmap ? [{ id: 'act-conv-roadmap', group: 'Quick Practice', label: 'Organic Conversion Roadmap', hint: '18 cross-chapter bridges & flip cards', icon: MapIcon, run: onOpenConversionRoadmap }] : []),
      ...(onOpenFlashcards ? [{ id: 'act-flashcards', group: 'Quick Practice', label: 'Red-Pen Flip Flashcards', hint: 'Active-recall flip mode across all 23 chapters', icon: Layers, run: onOpenFlashcards }] : []),
      ...(onOpenWrongNotesCards ? [{ id: 'act-wrong-cards', group: 'Quick Practice', label: 'My Wrong Notes Flashcards (Spaced)', hint: 'Personal notes & weak bank SM-2 deck', icon: BookOpen, run: onOpenWrongNotesCards }] : []),
      ...(onStartAdaptive ? [{ id: 'act-adaptive', group: 'Quick Practice', label: 'Adaptive Difficulty Drill', hint: 'Level adjusts mid-test', icon: Activity, run: onStartAdaptive }] : []),
      ...(onStartStructured ? [{ id: 'act-ar', group: 'Quick Practice', label: 'Assertion–Reason & Match Drill', hint: '14 JEE/NEET structured items', icon: Sparkles, run: onStartStructured }] : []),
      ...(onOpenVoice ? [{ id: 'act-voice', group: 'Quick Practice', label: 'Voice Rapid-Fire Quiz', hint: 'Hands-free oral recall', icon: Mic, run: onOpenVoice }] : []),
      ...(onOpenFormula ? [{ id: 'act-formulas', group: 'Quick Practice', label: 'Formula Cheat Sheets', hint: 'Units, signs & Hinglish traps', icon: BookOpen, run: () => onOpenFormula() }] : []),
      ...(onOpenPlanner ? [{ id: 'act-planner', group: 'Quick Practice', label: 'Exam-Week Crunch Planner', hint: 'Daily countdown checklist', icon: CalendarDays, run: onOpenPlanner }] : []),
      ...(onOpenReagents ? [{ id: 'act-reagents', group: 'Quick Practice', label: 'Reagent Switchboard', hint: '16 Organic reagents + traps', icon: FlaskConical, run: onOpenReagents }] : []),
      ...(onStartTestsDrill ? [{ id: 'act-tests-sprint', group: 'Quick Practice', label: 'All Distinguishing Tests Sprint', hint: 'Iodoform, Lucas, Hinsberg, Br₂/H₂O', icon: FlaskConical, run: onStartTestsDrill }] : []),
      ...(onStartNamedDrill ? [{ id: 'act-named-sprint', group: 'Quick Practice', label: 'Named Reactions Sprint', hint: 'Aldol, Cannizzaro, Gabriel, Sandmeyer', icon: Sparkles, run: onStartNamedDrill }] : []),
      { id: 'act-warmup', group: 'Quick Practice', label: 'Daily 5-Question Warmup', hint: 'Synced cross-chapter drill', icon: Sparkles, run: onStartWarmup },
      { id: 'act-boss', group: 'Quick Practice', label: 'Boss: NTA Traps', hint: 'All statement traps across syllabus', icon: Play, run: onStartBoss },
      ...CHAPTERS.map((ch) => ({
        id: `ch-${ch.id}`,
        group: 'Start Chapter Sprint',
        label: ch.name,
        hint: ch.dur,
        icon: Play,
        run: () => onStartChapter(ch.id),
      })),
      ...(onOpenShortcuts ? [{ id: 'pref-shortcuts', group: 'Preferences', label: 'Keyboard Shortcuts Cheat Sheet', hint: 'Press ? anywhere', icon: Keyboard, run: onOpenShortcuts }] : []),
      { id: 'pref-theme', group: 'Preferences', label: darkMode ? 'Switch to Light Lab Theme' : 'Switch to Dark Precision Theme', hint: 'Appearance', icon: darkMode ? Sun : Moon, run: onToggleDark },
      { id: 'pref-sound', group: 'Preferences', label: soundEnabled ? 'Mute Tactile UI Sounds' : 'Enable Tactile UI Sounds', hint: 'Audio cues', icon: soundEnabled ? VolumeX : Volume2, run: onToggleSound },
      { id: 'pref-timer', group: 'Preferences', label: 'Open Pomodoro Focus Timer', hint: '25m focus / 5m break', icon: Timer, run: onOpenTimer },
    ];
    return base;
  }, [
    darkMode,
    soundEnabled,
    isAdmin,
    onNavigate,
    onOpenMockBuilder,
    onStartAdaptive,
    onStartStructured,
    onOpenReagents,
    onOpenInorganicBoard,
    onOpenFlashcards,
    onStartTestsDrill,
    onStartNamedDrill,
    onOpenPhysicalBoard,
    onOpenConversionRoadmap,
    onOpenNtaPaper,
    onOpenLast48,
    onOpenOrderingLab,
    onOpenColorLab,
    onOpenWrongNotesCards,
    onOpenShortcuts,
    onOpenVoice,
    onOpenFormula,
    onOpenPlanner,
    onStartWarmup,
    onStartBoss,
    onStartChapter,
    onToggleDark,
    onToggleSound,
    onOpenTimer,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    const baseHits = actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q)
    );
    const searchHits = unifiedSearch(query, questionPool, 4).map<CommandAction>((h) => ({
      id: `uni-${h.id}`,
      group:
        h.kind === 'formula'
          ? 'Formula Sheets'
          : h.kind === 'graph'
          ? 'Graphs'
          : 'Matching Questions',
      label: h.title,
      hint: h.subtitle,
      icon: h.kind === 'formula' ? BookOpen : h.kind === 'graph' ? LineChart : Search,
      run: () => {
        if (h.kind === 'formula' && onOpenFormula) {
          onOpenFormula(h.chapterId);
        } else if (h.questionId && onDrillQuestion) {
          const found = questionPool.find((x) => x.id === h.questionId);
          if (found) onDrillQuestion(found);
          else onStartChapter(h.chapterId);
        } else {
          onStartChapter(h.chapterId);
        }
      },
    }));
    return [...baseHits, ...searchHits];
  }, [actions, query, questionPool, onOpenFormula, onDrillQuestion, onStartChapter]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onWinKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onWinKey);
    return () => window.removeEventListener('keydown', onWinKey);
  }, [open, onClose]);

  if (!open) return null;

  const execute = (item: CommandAction | undefined) => {
    if (!item) return;
    onClose();
    item.run();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/45"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl overflow-hidden anim-view-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 h-12 border-b border-[var(--line)] flex items-center gap-2.5">
          <Search className="w-4 h-4 text-[var(--muted)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) =>
                  filtered.length ? (i - 1 + filtered.length) % filtered.length : 0
                );
              } else if (e.key === 'Enter') {
                e.preventDefault();
                execute(filtered[activeIdx]);
              }
            }}
            placeholder="Jump to a chapter, mock builder, theme, or tab..."
            className="flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-[var(--muted)]">
              No matching commands found.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === activeIdx;
              const showGroup = idx === 0 || filtered[idx - 1].group !== item.group;
              return (
                <div key={item.id}>
                  {showGroup && (
                    <div className="px-3 pt-2.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => execute(item)}
                    className={`w-full px-3 py-2 rounded-lg flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--selected)] text-[var(--ink)]'
                        : 'text-[var(--ink-2)] hover:bg-[var(--sidebar)]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected ? 'text-[var(--sigt)]' : 'text-[var(--muted)]'
                        }`}
                      />
                      <span className="text-xs font-semibold truncate">{item.label}</span>
                    </span>
                    <span className="text-[11px] font-mono text-[var(--muted)] shrink-0">
                      {item.hint}
                    </span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-[var(--line)] bg-[var(--sidebar)]/70 flex items-center justify-between text-[11px] font-mono text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Command className="w-3 h-3" />
            Navigate with ↑↓ · Enter to run
          </span>
          <span>{filtered.length} commands</span>
        </div>
      </div>
    </div>
  );
}
