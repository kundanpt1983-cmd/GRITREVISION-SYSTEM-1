import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_QUESTIONS, CHAPTERS, SVG_GRAPHS } from '../data/questionBank';
import { REAGENT_SWITCHBOARD } from '../data/reagentSwitchboard';
import {
  filterReagents,
  getDistinguishingTestQuestions,
  getNamedReactionQuestions,
  getReagentMatchingQuestions,
} from './organicDrills';

test('combined question bank has 23 chapters, 1218 unique MCQs, and 51 SVGs', () => {
  assert.equal(CHAPTERS.length, 23);
  assert.equal(ALL_QUESTIONS.length, 1218);
  assert.equal(Object.keys(SVG_GRAPHS).length, 51);
  const ids = new Set(ALL_QUESTIONS.map((q) => q.id));
  assert.equal(ids.size, 1218);
  const redoxQs = ALL_QUESTIONS.filter((q) => q.ch === 'redox');
  assert.equal(redoxQs.length, 50);
  assert.equal(redoxQs.filter((q) => q.svg === 'redox_ban153_kmno4').length, 3);
  assert.equal(redoxQs.filter((q) => q.svg === 'redox_double_titration').length, 2);
});

test('all 8 Organic SVGs (including 2 newly linked + 2 new diagrams) are attached to real MCQs', () => {
  const mustBeLinked = [
    'goc_aromaticity_stability',
    'sn1_vs_sn2_profile',
    'iupac_priority_ladder',
    'ox_red_reagent_map',
    'cip_ez_rs',
    'newman_butane',
    'amines_basicity_map',
    'aldol_vs_cannizzaro',
  ];
  for (const key of mustBeLinked) {
    assert.ok(SVG_GRAPHS[key], `Missing SVG definition: ${key}`);
    const count = ALL_QUESTIONS.filter((q) => q.svg === key).length;
    assert.ok(count >= 1, `SVG ${key} is not linked to any question`);
  }
  assert.equal(ALL_QUESTIONS.filter((q) => q.svg === 'goc_aromaticity_stability').length, 4);
  assert.equal(ALL_QUESTIONS.filter((q) => q.svg === 'sn1_vs_sn2_profile').length, 4);
  assert.equal(ALL_QUESTIONS.filter((q) => q.svg === 'iupac_priority_ladder').length, 2);
  assert.equal(ALL_QUESTIONS.filter((q) => q.svg === 'ox_red_reagent_map').length, 6);
});

test('distinguishing tests sprint extracts organic test questions cleanly', () => {
  const tests = getDistinguishingTestQuestions(ALL_QUESTIONS);
  assert.ok(tests.length >= 15, `Expected >=15 test questions, got ${tests.length}`);
  assert.ok(tests.some((q) => /iodoform/i.test(q.q) || /iodoform/i.test(q.redPen)));
  assert.ok(tests.some((q) => /hinsberg/i.test(q.q) || /hinsberg/i.test(q.redPen)));
  assert.ok(tests.every((q) => ['nm', 'is', 'goc', 'hc', 'hh', 'ape', 'akc', 'am'].includes(q.ch)));
});

test('named reactions sprint extracts organic named reaction questions cleanly', () => {
  const named = getNamedReactionQuestions(ALL_QUESTIONS);
  assert.ok(named.length >= 25, `Expected >=25 named reaction questions, got ${named.length}`);
  assert.ok(named.some((q) => /aldol/i.test(q.q) || /aldol/i.test(q.box)));
  assert.ok(named.some((q) => /cannizzaro/i.test(q.q) || /cannizzaro/i.test(q.box)));
  assert.ok(named.some((q) => /sandmeyer/i.test(q.q) || /gabriel/i.test(q.q)));
});

test('reagent switchboard filters by query/category and matches real MCQs', () => {
  assert.equal(REAGENT_SWITCHBOARD.length, 16);
  const red = filterReagents(REAGENT_SWITCHBOARD, '', 'reduction');
  assert.ok(red.length >= 4);
  const byAlias = filterReagents(REAGENT_SWITCHBOARD, 'dibal', 'all');
  assert.equal(byAlias.length, 1);
  assert.equal(byAlias[0].id, 'dibalh');

  for (const r of REAGENT_SWITCHBOARD) {
    const matches = getReagentMatchingQuestions(r, ALL_QUESTIONS);
    assert.ok(matches.length >= 1, `Reagent ${r.formula} matched 0 MCQs`);
  }
});
