import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildReviewCalendar,
  computeConfidenceSummary,
  convertUnit,
  evaluateSciExpression,
  formatCalcResult,
  generateRoomCode,
  normalizeRoomCode,
} from './labLogic';
import { sanitizeForSpeech } from './speechCue';
import type { ActiveSession, Question } from '../types/grit';

test('evaluateSciExpression evaluates arithmetic, powers, logs, trig, and constants safely', () => {
  assert.equal(evaluateSciExpression('2 + 3 * 4'), 14);
  assert.equal(evaluateSciExpression('(2 + 3) * 4'), 20);
  assert.equal(evaluateSciExpression('2^3^2'), 512);
  assert.ok(Math.abs(evaluateSciExpression('log(1000)') - 3) < 1e-9);
  assert.ok(Math.abs(evaluateSciExpression('ln(exp(2.5))') - 2.5) < 1e-9);
  assert.ok(Math.abs(evaluateSciExpression('sin(30)', 0, true) - 0.5) < 1e-9);
  assert.ok(Math.abs(evaluateSciExpression('sqrt(144) + Ans', 8) - 20) < 1e-9);
  assert.ok(Math.abs(evaluateSciExpression('8.314 * 300') - 2494.2) < 1e-6);
  assert.throws(() => evaluateSciExpression('10 / 0'));
  assert.throws(() => evaluateSciExpression('ln(-1)'));
});

test('convertUnit converts temp, pressure, energy, and volume accurately', () => {
  assert.ok(Math.abs(convertUnit(25, 'temp', 'C', 'K') - 298.15) < 1e-6);
  assert.ok(Math.abs(convertUnit(1, 'pressure', 'atm', 'kPa') - 101.325) < 1e-4);
  assert.ok(Math.abs(convertUnit(1, 'energy', 'cal', 'J') - 4.184) < 1e-6);
  assert.ok(Math.abs(convertUnit(250, 'volume', 'mL', 'L') - 0.25) < 1e-6);
});

test('formatCalcResult formats normal, tiny, and huge values cleanly', () => {
  assert.equal(formatCalcResult(0), '0');
  assert.equal(formatCalcResult(12.345), '12.345');
  assert.match(formatCalcResult(1.23e-6), /e-/);
  assert.match(formatCalcResult(9.65e7), /e\+/);
});

test('computeConfidenceSummary separates lucky guesses and blind spots', () => {
  const session: ActiveSession = {
    title: 'Test',
    modeId: 'test',
    blind: false,
    questions: [],
    idx: 0,
    answers: {
      a: { chosen: 0, correct: true, timeSec: 10, slow: false, tag: null, streakMsg: '', confidence: 'low' },
      b: { chosen: 1, correct: false, timeSec: 15, slow: false, tag: 'Sign Flip', streakMsg: '', confidence: 'high' },
      c: { chosen: 2, correct: true, timeSec: 12, slow: false, tag: null, streakMsg: '', confidence: 'high' },
      d: { chosen: 0, correct: true, timeSec: 12, slow: false, tag: null, streakMsg: '' },
    },
    skipped: new Set(),
    flagged: new Set(),
    eliminated: {},
    remainingSec: 100,
    qStartMs: 0,
    paceLeft: 25,
  };
  const s = computeConfidenceSummary(session);
  assert.equal(s.totalRated, 3);
  assert.equal(s.luckyGuesses, 1);
  assert.equal(s.blindSpots, 1);
  assert.equal(s.sureRight, 1);
});

test('buildReviewCalendar buckets due and upcoming spaced-repetition items', () => {
  const now = new Date('2026-12-22T12:00:00Z').getTime();
  const msDay = 86_400_000;
  const qs = [
    { id: 'q1' },
    { id: 'q2' },
    { id: 'q3' },
  ] as unknown as Question[];
  const buckets = buildReviewCalendar(
    {
      q1: { ts: now - 4 * msDay, lvl: 1 }, // overdue -> day 0
      q2: { ts: now - 1 * msDay, lvl: 1 }, // due in ~2 days
      q3: { ts: now, lvl: 3 }, // due in 14 days
    },
    qs,
    28,
    now
  );
  assert.equal(buckets.length, 28);
  assert.ok(buckets[0].questionIds.includes('q1'));
  const totalScheduled = buckets.reduce((acc, b) => acc + b.count, 0);
  assert.equal(totalScheduled, 3);
});

test('generateRoomCode and normalizeRoomCode produce safe 6-char uppercase codes', () => {
  const code = generateRoomCode(6);
  assert.equal(code.length, 6);
  assert.match(code, /^[A-Z0-9]{6}$/);
  assert.equal(normalizeRoomCode('ab-12!cd99'), 'AB12CD');
});

test('sanitizeForSpeech converts LaTeX and mhchem into readable spoken English', () => {
  const out = sanitizeForSpeech('$$\\Delta G = \\frac{1}{2} \\ce{H2O} -> \\ce{OH-}$$');
  assert.match(out, /delta G/);
  assert.match(out, /1 over 2/);
  assert.match(out, /H2O/);
  assert.doesNotMatch(out, /\$\$/);
});
