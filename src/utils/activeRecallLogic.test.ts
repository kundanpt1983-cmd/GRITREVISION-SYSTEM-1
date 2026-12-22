import assert from 'node:assert/strict';
import test from 'node:test';
import { COLOR_MATCH_CARDS } from '../data/colorMatcherData';
import { ORDERING_PUZZLES } from '../data/orderingPuzzles';
import { ALL_QUESTIONS } from '../data/questionBank';
import { createEmptyProgress } from './gritLogic';
import { formatChemHTML } from './chemFormat';
import {
  buildLast48HoursBundle,
  buildWrongNoteCards,
  evaluateOrderAttempt,
  moveOrderItem,
  pickNextBestAction,
  rateSrsCard,
  scrambleOrderIds,
} from './activeRecallLogic';

test('formatChemHTML converts standalone carets, braced sub/sup, decimal exponents, and ions before superscripts', () => {
  const f1 = formatChemHTML('Acid hydration (H3O^+) forms C^+ → rearrangement occurs!');
  assert.ok(!f1.includes('^'), `expected no raw caret in: ${f1}`);
  assert.ok(f1.includes('H<sub>3</sub>O<sup>+</sup>'));
  assert.ok(f1.includes('C<sup>+</sup>'));

  const f2 = formatChemHTML('S2O3^2- → SO4^2- and Cr^2+ with t_2g^3');
  assert.ok(!f2.includes('^') && !f2.includes('_'), `unexpected raw markup: ${f2}`);
  assert.ok(f2.includes('S<sub>2</sub>O<sub>3</sub><sup>2-</sup>'));
  assert.ok(f2.includes('SO<sub>4</sub><sup>2-</sup>'));
  assert.ok(f2.includes('t<sub>2g</sub><sup>3</sup>'));

  const f3 = formatChemHTML('CO_{3}^{2-} and Δn_{g} and [B]^0.5');
  assert.ok(!f3.includes('{') && !f3.includes('^') && !f3.includes('_'), `unexpected braces/carets: ${f3}`);
  assert.ok(f3.includes('<sup>0.5</sup>'));

  // XSS escaping remains intact
  const xss = formatChemHTML('<script>alert(1)</script> H^+');
  assert.ok(!xss.includes('<script>'));
  assert.ok(xss.includes('&lt;script&gt;'));
  assert.ok(xss.includes('H<sup>+</sup>'));
});

test('ORDERING_PUZZLES has complete, unique datasets across all 3 branches', () => {
  assert.ok(ORDERING_PUZZLES.length >= 12);
  const subjects = new Set(ORDERING_PUZZLES.map((p) => p.subject));
  assert.ok(subjects.has('physical') && subjects.has('inorganic') && subjects.has('organic'));
  for (const p of ORDERING_PUZZLES) {
    assert.ok(p.items.length >= 4, `${p.id} should have at least 4 items`);
    const itemIds = new Set(p.items.map((x) => x.id));
    assert.equal(itemIds.size, p.items.length, `${p.id} item IDs must be unique`);
  }
});

test('COLOR_MATCH_CARDS covers flame, precipitate, complex, and organic categories with valid swatches', () => {
  assert.ok(COLOR_MATCH_CARDS.length >= 18);
  const cats = new Set(COLOR_MATCH_CARDS.map((c) => c.category));
  assert.ok(cats.has('flame') && cats.has('precipitate') && cats.has('complex') && cats.has('organic'));
  for (const c of COLOR_MATCH_CARDS) {
    assert.ok(c.swatchCss.length > 10 && c.colorName.trim() && c.speciesLabel.trim());
  }
});

test('evaluateOrderAttempt, moveOrderItem, and scrambleOrderIds behave correctly', () => {
  const target = ['a', 'b', 'c', 'd'];
  const exact = evaluateOrderAttempt(['a', 'b', 'c', 'd'], target);
  assert.equal(exact.exactMatch, true);
  assert.equal(exact.correctCount, 4);

  const partial = evaluateOrderAttempt(['a', 'c', 'b', 'd'], target);
  assert.equal(partial.exactMatch, false);
  assert.equal(partial.correctCount, 2);
  assert.deepEqual(partial.correctPositions, [true, false, false, true]);

  assert.deepEqual(moveOrderItem(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a']);
  const scrambled = scrambleOrderIds(target, 7);
  assert.equal(scrambled.length, target.length);
  assert.notDeepEqual(scrambled, target);
});

test('rateSrsCard schedules Again/Hard/Easy intervals monotonically', () => {
  const now = 1_700_000_000_000;
  const again = rateSrsCard(undefined, 'again', now);
  const hard = rateSrsCard(undefined, 'hard', now);
  const easy = rateSrsCard(undefined, 'easy', now);
  assert.ok(again.nextDueMs < hard.nextDueMs);
  assert.ok(hard.nextDueMs < easy.nextDueMs);
  const easy2 = rateSrsCard(easy, 'easy', now);
  assert.ok(easy2.intervalDays > easy.intervalDays);
});

test('buildWrongNoteCards prioritizes due weak+note items and excludes empty non-weak notes', () => {
  const p = createEmptyProgress();
  const q1 = ALL_QUESTIONS[0];
  const q2 = ALL_QUESTIONS[1];
  const q3 = ALL_QUESTIONS[2];
  p.weak[q1.id] = { streak: 0, tag: 'Concept Slip', ts: Date.now() };
  p.weak[q2.id] = { streak: 0, tag: 'Silly Error', ts: Date.now() };

  const notes = {
    [q1.id]: { questionId: q1.id, note: 'Watch the sign flip!', updatedAtMs: Date.now() },
    [q3.id]: { questionId: q3.id, note: '   ', updatedAtMs: Date.now() },
  };
  const futureMs = Date.now() + 5 * 86_400_000;
  const srs = {
    [q2.id]: { intervalDays: 3, ease: 2.3, reps: 1, nextDueMs: futureMs, lastRating: 'easy' as const },
  };

  const cards = buildWrongNoteCards(p, notes, srs, ALL_QUESTIONS);
  assert.equal(cards.length, 2);
  assert.equal(cards[0].id, q1.id);
  assert.equal(cards[0].source, 'both');
  assert.equal(cards[0].isDue, true);
  assert.equal(cards[1].id, q2.id);
  assert.equal(cards[1].isDue, false);
});

test('pickNextBestAction prioritizes exam-week 48hr bundle, then streak risk, then weak bank, then warmup', () => {
  const p = createEmptyProgress();
  const baseStats = {
    masteredCount: 0,
    dueCount: 0,
    weakCount: 0,
    safeMarks: 0,
    totalSprints: 0,
  };

  const exam48 = pickNextBestAction({
    progress: p,
    stats: { ...baseStats, weakCount: 5 },
    streak: { current: 4, longest: 4, lastActiveDate: '2026-12-21', todayCount: 0, todayDate: '2026-12-22' },
    dailyGoal: 10,
    warmupDoneToday: false,
    daysLeft: 1,
  });
  assert.equal(exam48.id, 'last_48');

  const streakRisk = pickNextBestAction({
    progress: p,
    stats: { ...baseStats, weakCount: 5 },
    streak: { current: 4, longest: 4, lastActiveDate: '2026-12-21', todayCount: 2, todayDate: '2026-12-22' },
    dailyGoal: 10,
    warmupDoneToday: false,
    daysLeft: 30,
  });
  assert.equal(streakRisk.id, 'streak_protect');

  const weak = pickNextBestAction({
    progress: p,
    stats: { ...baseStats, weakCount: 4 },
    streak: { current: 0, longest: 4, lastActiveDate: '', todayCount: 0, todayDate: '2026-12-22' },
    dailyGoal: 10,
    warmupDoneToday: false,
    daysLeft: 30,
  });
  assert.equal(weak.id, 'weak_bank');
});

test('buildLast48HoursBundle assembles traps, formulas, and weak questions', () => {
  const p = createEmptyProgress();
  p.weak[ALL_QUESTIONS[0].id] = { streak: 0, tag: 'Concept Slip', ts: Date.now() };
  const bundle = buildLast48HoursBundle(p, ALL_QUESTIONS);
  assert.ok(bundle.stats.trapCount >= 10);
  assert.ok(bundle.stats.formulaCount >= 10);
  assert.equal(bundle.stats.weakCount, 1);
  assert.equal(bundle.traps[0].id, ALL_QUESTIONS[0].id);
});
