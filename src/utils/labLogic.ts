/**
 * Pure utility functions for the Scientific Calculator, Unit Converter,
 * Confidence Analytics, Review Calendar, and Guided Numerical Solver.
 */

import type { ActiveSession, MasteredEntry, Question } from '../types/grit';
import { getDueIds } from './gritLogic';

// ────────────────────────── SAFE SCIENTIFIC CALCULATOR ──────────────────────────

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
};

type Token =
  | { type: 'num'; val: number }
  | { type: 'op'; val: string }
  | { type: 'fn'; val: string }
  | { type: 'lp' }
  | { type: 'rp' };

function tokenize(expr: string, ansValue: number): Token[] {
  const s = expr
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/Ans/gi, `(${ansValue})`);

  const tokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (ch === '(') {
      tokens.push({ type: 'lp' });
      i += 1;
    } else if (ch === ')') {
      tokens.push({ type: 'rp' });
      i += 1;
    } else if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i += 1;
    } else if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i];
        i += 1;
      }
      // Scientific notation like 1.5e-3 or 2E4
      if (i < s.length && (s[i] === 'e' || s[i] === 'E') && /[0-9+-]/.test(s[i + 1] || '')) {
        numStr += s[i];
        i += 1;
        if (s[i] === '+' || s[i] === '-') {
          numStr += s[i];
          i += 1;
        }
        while (i < s.length && /[0-9]/.test(s[i])) {
          numStr += s[i];
          i += 1;
        }
      }
      const n = Number(numStr);
      if (!Number.isFinite(n)) throw new Error('Invalid number');
      tokens.push({ type: 'num', val: n });
    } else if (/[a-zA-Zπ]/.test(ch)) {
      let name = '';
      while (i < s.length && /[a-zA-Zπ]/.test(s[i])) {
        name += s[i];
        i += 1;
      }
      const lower = name.toLowerCase();
      if (lower in CONSTANTS) {
        tokens.push({ type: 'num', val: CONSTANTS[lower] });
      } else if (name in CONSTANTS) {
        tokens.push({ type: 'num', val: CONSTANTS[name] });
      } else if (['sin', 'cos', 'tan', 'log', 'ln', 'sqrt', 'exp', 'abs'].includes(lower)) {
        tokens.push({ type: 'fn', val: lower });
      } else {
        throw new Error(`Unknown token: ${name}`);
      }
    } else {
      throw new Error(`Unexpected symbol: ${ch}`);
    }
  }
  return tokens;
}

/**
 * Evaluates a math expression safely using recursive descent (no eval/Function).
 */
export function evaluateSciExpression(expr: string, ansValue = 0, useDegrees = true): number {
  const trimmed = expr.trim();
  if (!trimmed) throw new Error('Empty expression');
  const tokens = tokenize(trimmed, ansValue);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const toRad = (v: number) => (useDegrees ? (v * Math.PI) / 180 : v);

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek() as { type: 'op'; val: string }).val.match(/[+-]/)) {
      const op = (consume() as { type: 'op'; val: string }).val;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek()?.type === 'op' && (peek() as { type: 'op'; val: string }).val.match(/[*/]/)) {
      const op = (consume() as { type: 'op'; val: string }).val;
      const right = parsePower();
      if (op === '/' && right === 0) throw new Error('Division by zero');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { type: 'op'; val: string }).val === '^') {
      consume();
      const exp = parsePower(); // right-associative
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op') {
      const op = (peek() as { type: 'op'; val: string }).val;
      if (op === '+') {
        consume();
        return parseUnary();
      }
      if (op === '-') {
        consume();
        return -parseUnary();
      }
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Incomplete expression');
    if (tok.type === 'num') {
      consume();
      return tok.val;
    }
    if (tok.type === 'fn') {
      consume();
      if (peek()?.type !== 'lp') throw new Error(`Expected ( after ${tok.val}`);
      consume();
      const arg = parseExpression();
      if (peek()?.type !== 'rp') throw new Error('Missing closing )');
      consume();
      switch (tok.val) {
        case 'sin':
          return Math.sin(toRad(arg));
        case 'cos':
          return Math.cos(toRad(arg));
        case 'tan':
          return Math.tan(toRad(arg));
        case 'log':
          if (arg <= 0) throw new Error('log domain error');
          return Math.log10(arg);
        case 'ln':
          if (arg <= 0) throw new Error('ln domain error');
          return Math.log(arg);
        case 'sqrt':
          if (arg < 0) throw new Error('sqrt domain error');
          return Math.sqrt(arg);
        case 'exp':
          return Math.exp(arg);
        case 'abs':
          return Math.abs(arg);
        default:
          throw new Error(`Unsupported fn: ${tok.val}`);
      }
    }
    if (tok.type === 'lp') {
      consume();
      const val = parseExpression();
      if (peek()?.type !== 'rp') throw new Error('Missing closing )');
      consume();
      return val;
    }
    throw new Error('Syntax error');
  }

  const out = parseExpression();
  if (pos !== tokens.length || !Number.isFinite(out)) {
    throw new Error('Invalid expression');
  }
  return out;
}

export function formatCalcResult(val: number): string {
  if (!Number.isFinite(val)) return 'Error';
  if (Math.abs(val) === 0) return '0';
  if (Math.abs(val) >= 1e7 || Math.abs(val) < 1e-4) {
    return val.toExponential(4);
  }
  return Number(val.toPrecision(8)).toString();
}

// ────────────────────────── UNIT CONVERTER ──────────────────────────

export type UnitCategory = 'temp' | 'pressure' | 'energy' | 'volume';

export interface UnitOption {
  id: string;
  label: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

export const UNIT_CATEGORIES: Record<UnitCategory, { label: string; units: UnitOption[] }> = {
  temp: {
    label: 'Temp',
    units: [
      { id: 'K', label: 'K', toBase: (v) => v, fromBase: (v) => v },
      { id: 'C', label: '°C', toBase: (v) => v + 273.15, fromBase: (v) => v - 273.15 },
      { id: 'F', label: '°F', toBase: (v) => ((v - 32) * 5) / 9 + 273.15, fromBase: (v) => ((v - 273.15) * 9) / 5 + 32 },
    ],
  },
  pressure: {
    label: 'Pressure',
    units: [
      { id: 'atm', label: 'atm', toBase: (v) => v * 101325, fromBase: (v) => v / 101325 },
      { id: 'bar', label: 'bar', toBase: (v) => v * 100000, fromBase: (v) => v / 100000 },
      { id: 'Pa', label: 'Pa', toBase: (v) => v, fromBase: (v) => v },
      { id: 'kPa', label: 'kPa', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'mmHg', label: 'mmHg', toBase: (v) => v * 133.322, fromBase: (v) => v / 133.322 },
    ],
  },
  energy: {
    label: 'Energy',
    units: [
      { id: 'J', label: 'J', toBase: (v) => v, fromBase: (v) => v },
      { id: 'kJ', label: 'kJ', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'cal', label: 'cal', toBase: (v) => v * 4.184, fromBase: (v) => v / 4.184 },
      { id: 'Latm', label: 'L·atm', toBase: (v) => v * 101.325, fromBase: (v) => v / 101.325 },
      { id: 'eV', label: 'eV', toBase: (v) => v * 1.60218e-19, fromBase: (v) => v / 1.60218e-19 },
    ],
  },
  volume: {
    label: 'Volume',
    units: [
      { id: 'L', label: 'L', toBase: (v) => v, fromBase: (v) => v },
      { id: 'mL', label: 'mL / cm³', toBase: (v) => v / 1000, fromBase: (v) => v * 1000 },
      { id: 'm3', label: 'm³', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
    ],
  },
};

export function convertUnit(value: number, category: UnitCategory, fromId: string, toId: string): number {
  const units = UNIT_CATEGORIES[category].units;
  const from = units.find((u) => u.id === fromId);
  const to = units.find((u) => u.id === toId);
  if (!from || !to) return NaN;
  return to.fromBase(from.toBase(value));
}

// ────────────────────────── CONFIDENCE ANALYTICS ──────────────────────────

export interface ConfidenceSummary {
  totalRated: number;
  luckyGuesses: number; // low + correct
  blindSpots: number; // high + wrong
  sureRight: number; // high + correct
  medRight: number;
  medWrong: number;
  lowWrong: number;
}

export function computeConfidenceSummary(session: ActiveSession): ConfidenceSummary {
  const summary: ConfidenceSummary = {
    totalRated: 0,
    luckyGuesses: 0,
    blindSpots: 0,
    sureRight: 0,
    medRight: 0,
    medWrong: 0,
    lowWrong: 0,
  };
  for (const ans of Object.values(session.answers)) {
    if (!ans.confidence) continue;
    summary.totalRated += 1;
    if (ans.confidence === 'low' && ans.correct) summary.luckyGuesses += 1;
    else if (ans.confidence === 'low' && !ans.correct) summary.lowWrong += 1;
    else if (ans.confidence === 'high' && ans.correct) summary.sureRight += 1;
    else if (ans.confidence === 'high' && !ans.correct) summary.blindSpots += 1;
    else if (ans.confidence === 'med' && ans.correct) summary.medRight += 1;
    else if (ans.confidence === 'med' && !ans.correct) summary.medWrong += 1;
  }
  return summary;
}

// ────────────────────────── SPACED-REPETITION CALENDAR ──────────────────────────

export interface ReviewDayBucket {
  dateKey: string; // YYYY-MM-DD
  dayLabel: string; // e.g., "22"
  monthShort: string; // e.g., "Dec"
  weekdayShort: string; // e.g., "Tue"
  offsetDays: number;
  questionIds: string[];
  count: number;
}

function getReviewIntervalDays(lvl: number): number {
  if (lvl <= 1) return 3;
  if (lvl === 2) return 7;
  return 14;
}

function formatDayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Projects upcoming spaced-repetition review load across the next `days` days.
 * Day 0 includes all currently due/overdue items.
 */
export function buildReviewCalendar(
  mastered: Record<string, MasteredEntry>,
  validQuestions: Question[],
  days = 28,
  nowMs = Date.now()
): ReviewDayBucket[] {
  const validSet = new Set(validQuestions.map((q) => q.id));
  const dueNow = new Set(getDueIds({ mastered, weak: {}, history: {} }, validSet, nowMs));
  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const msPerDay = 86_400_000;

  const buckets: ReviewDayBucket[] = [];
  const byOffset = new Map<number, string[]>();

  for (const [id, entry] of Object.entries(mastered)) {
    if (!validSet.has(id)) continue;
    if (dueNow.has(id)) {
      const list = byOffset.get(0) ?? [];
      list.push(id);
      byOffset.set(0, list);
      continue;
    }
    const interval = getReviewIntervalDays(entry.lvl);
    const dueMs = entry.ts + interval * msPerDay;
    const diffDays = Math.max(0, Math.floor((dueMs - startOfToday.getTime()) / msPerDay));
    if (diffDays < days) {
      const list = byOffset.get(diffDays) ?? [];
      list.push(id);
      byOffset.set(diffDays, list);
    }
  }

  for (let i = 0; i < days; i += 1) {
    const dt = new Date(startOfToday.getTime() + i * msPerDay);
    const qIds = byOffset.get(i) ?? [];
    buckets.push({
      dateKey: formatDayKey(dt),
      dayLabel: String(dt.getDate()),
      monthShort: dt.toLocaleString('en-US', { month: 'short' }),
      weekdayShort: dt.toLocaleString('en-US', { weekday: 'short' }),
      offsetDays: i,
      questionIds: qIds,
      count: qIds.length,
    });
  }
  return buckets;
}

// ────────────────────────── INVITE CODE GENERATOR ──────────────────────────

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRoomCode(len = 6): string {
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}
