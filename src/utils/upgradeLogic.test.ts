import assert from 'node:assert/strict';
import test from 'node:test';
import { STRUCTURED_QUESTIONS } from '../data/structuredQuestions';
import type { Question, StudentProgress } from '../types/grit';
import {
  buildCrunchPlan,
  computeNextAdaptiveLevel,
  getQuestionDifficulty,
  pickAdaptiveNextQuestion,
  unifiedSearch,
} from './upgradeLogic';

function makeQ(id: string, style: 'rapid' | 'nta' = 'rapid', svg: string | null = null): Question {
  return {
    id,
    ch: 'kinetics',
    box: 'Test Box',
    style,
    ntaType: null,
    ts: 0,
    tsLabel: '0:00',
    svg,
    q: `Question ${id} about Arrhenius slope`,
    opts: ['A', 'B', 'C', 'D'],
    ans: 0,
    exp: 'Exp',
    redPen: 'Rule',
  };
}

test('computeNextAdaptiveLevel steps up on 2 correct and steps down on wrong', () => {
  assert.equal(computeNextAdaptiveLevel('easy', true, 1), 'easy');
  assert.equal(computeNextAdaptiveLevel('easy', true, 2), 'medium');
  assert.equal(computeNextAdaptiveLevel('medium', true, 2), 'hard');
  assert.equal(computeNextAdaptiveLevel('hard', false, 0), 'medium');
  assert.equal(computeNextAdaptiveLevel('medium', false, 0), 'easy');
  assert.equal(computeNextAdaptiveLevel('easy', false, 0), 'easy');
});

test('getQuestionDifficulty and pickAdaptiveNextQuestion match target level', () => {
  const easy = makeQ('e1', 'rapid', null);
  const med = makeQ('m1', 'rapid', 'arrhenius');
  const hard = STRUCTURED_QUESTIONS[0];
  assert.equal(getQuestionDifficulty(easy), 'easy');
  assert.equal(getQuestionDifficulty(med), 'medium');
  assert.equal(getQuestionDifficulty(hard), 'hard');

  const picked = pickAdaptiveNextQuestion([easy, med, hard], new Set(), 'medium');
  assert.equal(picked?.id, 'm1');

  const fallback = pickAdaptiveNextQuestion([easy, hard], new Set(['e1']), 'medium');
  assert.equal(fallback?.id, hard.id);
});

test('buildCrunchPlan prioritizes weak bank and spans exam countdown days', () => {
  const progress: StudentProgress = {
    mastered: { e1: { ts: Date.now(), lvl: 1 } },
    weak: { w1: { streak: 0, tag: 'Formula Trap', ts: Date.now() } },
    history: {},
  };
  const plan = buildCrunchPlan(progress, [makeQ('e1'), makeQ('w1')], 5);
  assert.ok(plan.length >= 6);
  assert.equal(plan[0].action, 'weak');
  assert.equal(plan[plan.length - 1].dayOffset, 4);
});

test('unifiedSearch returns hits across formulas, graphs, and MCQs', () => {
  const pool = [makeQ('q1', 'rapid', 'arrhenius'), ...STRUCTURED_QUESTIONS];
  const hits = unifiedSearch('arrhenius', pool, 5);
  assert.ok(hits.some((h) => h.kind === 'formula'));
  assert.ok(hits.some((h) => h.kind === 'graph'));
  assert.ok(hits.some((h) => h.kind === 'mcq'));
  assert.equal(unifiedSearch('a', pool).length, 0);
});
