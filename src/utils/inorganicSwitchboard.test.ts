import assert from 'node:assert/strict';
import test from 'node:test';
import { INORGANIC_SWITCHBOARD } from '../data/inorganicSwitchboard';
import { CH_MAP } from '../data/questionBank';

test('INORGANIC_SWITCHBOARD has unique IDs, valid Inorganic chapters, and non-empty fields', () => {
  assert.ok(INORGANIC_SWITCHBOARD.length >= 12, 'Expected at least 12 Inorganic exception cards');
  const seen = new Set<string>();
  const categories = new Set<string>();

  for (const item of INORGANIC_SWITCHBOARD) {
    assert.ok(!seen.has(item.id), `Duplicate id: ${item.id}`);
    seen.add(item.id);
    categories.add(item.category);

    assert.ok(item.title.trim().length > 0, `Empty title on ${item.id}`);
    assert.ok(item.order.trim().length > 0, `Empty order on ${item.id}`);
    assert.ok(item.reason.trim().length > 0, `Empty reason on ${item.id}`);
    assert.ok(item.trap.trim().length > 0, `Empty trap on ${item.id}`);
    assert.ok(item.trapHi.trim().length > 0, `Empty trapHi on ${item.id}`);
    assert.ok(item.keywords.length > 0, `Empty keywords on ${item.id}`);

    const ch = CH_MAP[item.ch];
    assert.ok(ch, `Invalid chapter id ${item.ch} on ${item.id}`);
    assert.equal(ch.subject, 'inorganic', `Expected inorganic chapter for ${item.id}, got ${ch.subject}`);
  }

  for (const expectedCat of ['periodic', 'bonding', 'dfblock', 'coordination', 'pblock']) {
    assert.ok(categories.has(expectedCat), `Missing category ${expectedCat}`);
  }
});
