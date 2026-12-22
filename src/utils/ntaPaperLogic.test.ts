import assert from 'node:assert/strict';
import test from 'node:test';
import { NUMERIC_QUESTIONS } from '../data/numericQuestions';
import { ALL_QUESTIONS, CHAPTERS } from '../data/questionBank';
import type { ChapterId } from '../types/grit';
import {
  NTA_SECTION_A_COUNT,
  NTA_SECTION_B_MAX_ATTEMPT,
  NTA_SECTION_B_TOTAL,
  NTA_TOTAL_MARKS,
  buildNtaPaper,
  estimateChemistryPercentile,
  isNumericAnswerCorrect,
  scoreNtaPaper,
} from './ntaPaperLogic';

const subjectMap = Object.fromEntries(
  CHAPTERS.map((c) => [c.id, c.subject || 'physical'])
) as Record<ChapterId, 'physical' | 'inorganic' | 'organic'>;

test('buildNtaPaper builds 20 balanced Section A MCQs and 10 Section B numericals', () => {
  const paper = buildNtaPaper(ALL_QUESTIONS, NUMERIC_QUESTIONS, subjectMap, (a) => [...a]);
  assert.equal(paper.sectionA.length, NTA_SECTION_A_COUNT);
  assert.equal(paper.sectionB.length, Math.min(NTA_SECTION_B_TOTAL, NUMERIC_QUESTIONS.length));
  assert.equal(new Set(paper.sectionA.map((q) => q.id)).size, NTA_SECTION_A_COUNT);

  const phyCount = paper.sectionA.filter((q) => subjectMap[q.ch] === 'physical').length;
  const inorgCount = paper.sectionA.filter((q) => subjectMap[q.ch] === 'inorganic').length;
  const orgCount = paper.sectionA.filter((q) => subjectMap[q.ch] === 'organic').length;
  assert.equal(phyCount, 7);
  assert.equal(inorgCount, 6);
  assert.equal(orgCount, 7);
});

test('scoreNtaPaper enforces max 5 attempted in Section B and +4/-1 scoring', () => {
  const paper = buildNtaPaper(ALL_QUESTIONS, NUMERIC_QUESTIONS, subjectMap, (a) => [...a]);
  const aAnswers: Record<string, number> = {};
  // First 10 right, next 2 wrong, rest skipped -> 10*4 - 2 = 38
  paper.sectionA.forEach((q, idx) => {
    if (idx < 10) aAnswers[q.id] = q.ans;
    else if (idx < 12) aAnswers[q.id] = (q.ans + 1) % 4;
  });

  const bAnswers: Record<string, string> = {};
  // Fill 7 numericals; only first 5 should count (4 right, 1 wrong -> 15)
  paper.sectionB.forEach((q, idx) => {
    if (idx < 4) bAnswers[q.id] = String(q.numericAns ?? 0);
    else if (idx === 4) bAnswers[q.id] = '999999';
    else if (idx < 7) bAnswers[q.id] = String(q.numericAns ?? 0);
  });

  const score = scoreNtaPaper(paper, aAnswers, bAnswers);
  assert.equal(score.sectionARight, 10);
  assert.equal(score.sectionAWrong, 2);
  assert.equal(score.sectionASkipped, 8);
  assert.equal(score.sectionAScore, 38);
  assert.equal(score.sectionBAttempted, NTA_SECTION_B_MAX_ATTEMPT);
  assert.equal(score.sectionBRight, 4);
  assert.equal(score.sectionBWrong, 1);
  assert.equal(score.sectionBScore, 15);
  assert.equal(score.totalScore, 53);
  assert.equal(score.maxScore, NTA_TOTAL_MARKS);
});

test('isNumericAnswerCorrect handles tolerance and estimateChemistryPercentile returns bands', () => {
  const q = NUMERIC_QUESTIONS[0];
  assert.equal(isNumericAnswerCorrect(q, String(q.numericAns)), true);
  assert.equal(isNumericAnswerCorrect(q, ''), false);
  assert.equal(isNumericAnswerCorrect(q, 'abc'), false);
  assert.match(estimateChemistryPercentile(92), /99\.5/);
  assert.match(estimateChemistryPercentile(10), /62/);
});
