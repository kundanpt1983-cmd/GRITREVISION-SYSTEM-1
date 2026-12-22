import assert from 'node:assert/strict';
import test from 'node:test';
import { NUMERIC_QUESTIONS } from '../data/numericQuestions.ts';
import type { Question } from '../types/grit.ts';
import {
  formatPomodoro,
  getHeatmapBucket,
  isNumericAnswerCorrect,
  normalizeBatchCode,
  selectMockQuestions,
} from './examLogic.ts';

test('isNumericAnswerCorrect handles exact, negative, decimal, and tolerance values', () => {
  assert.equal(isNumericAnswerCorrect('30', 30, 0), true);
  assert.equal(isNumericAnswerCorrect(' 30.0 ', 30, 0), true);
  assert.equal(isNumericAnswerCorrect('29.5', 30, 0.5), true);
  assert.equal(isNumericAnswerCorrect('29', 30, 0.5), false);
  assert.equal(isNumericAnswerCorrect('abc', 30, 0), false);
  assert.equal(isNumericAnswerCorrect('', 0, 0), false);
});

test('normalizeBatchCode strips unsafe chars and uppercases cleanly', () => {
  assert.equal(normalizeBatchCode(' jee-2027! @batch '), 'JEE-2027BATCH');
  assert.equal(normalizeBatchCode('a'.repeat(40)).length, 24);
});

test('selectMockQuestions filters by chapter, style, numeric, and count', () => {
  const pool: Question[] = [
    ...NUMERIC_QUESTIONS,
    {
      id: 'R1',
      ch: 'kinetics',
      box: 'B1',
      style: 'rapid',
      ntaType: null,
      ts: 0,
      tsLabel: '0:00',
      svg: null,
      q: 'Rapid question?',
      opts: ['A', 'B', 'C', 'D'],
      ans: 0,
      exp: 'Exp',
      redPen: 'Rule',
    },
  ];

  const nums = selectMockQuestions(pool, ['kinetics', 'mole'], 'numeric', 10);
  assert.ok(nums.length >= 2);
  assert.ok(nums.every((q) => q.qType === 'numeric' && (q.ch === 'kinetics' || q.ch === 'mole')));

  const capped = selectMockQuestions(pool, ['kinetics'], 'numeric', 1);
  assert.equal(capped.length, 1);

  const rapid = selectMockQuestions(pool, ['kinetics'], 'rapid', 5);
  assert.equal(rapid[0].id, 'R1');
});

test('getHeatmapBucket classifies fast/slow/wrong/skipped accurately', () => {
  assert.equal(getHeatmapBucket(false, false, 0), 'skipped');
  assert.equal(getHeatmapBucket(true, false, 12), 'wrong');
  assert.equal(getHeatmapBucket(true, true, 18), 'fast_ok');
  assert.equal(getHeatmapBucket(true, true, 32), 'slow_ok');
});

test('formatPomodoro formats MM:SS cleanly', () => {
  assert.equal(formatPomodoro(1500), '25:00');
  assert.equal(formatPomodoro(65), '01:05');
  assert.equal(formatPomodoro(-4), '00:00');
});
