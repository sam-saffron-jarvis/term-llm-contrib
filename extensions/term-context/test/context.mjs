import assert from 'node:assert/strict';
import test from 'node:test';
import { reading } from '../main.js';

test('no stale reading on a blank chat or empty context', () => {
  for (const usage of [null, {}, { usedTokens: 0 }, { usedTokens: -1 }]) assert.equal(reading(usage), null);
});

test('occupancy is not cumulative cached input; estimates apply only to derived counts', () => {
  const r = reading({ usedTokens: 35200, cachedInputTokens: 960000, inputLimit: 200000, estimated: true });
  assert.equal(r.value + r.detail, '~18% · 200k');
  assert.deepEqual(r.rows, [['In context', '~35,200'], ['Free', '~164,800'], ['Window', '200,000']]);
  assert.equal(r.tone, 'calm');
});

test('unknown window: tokens only, no invented percentage or compaction point', () => {
  const r = reading({ usedTokens: 35200, autoCompactAt: 90000 });
  assert.equal(r.value + r.detail, '35.2k tokens');
  assert.deepEqual(r.rows, [['In context', '35,200'], ['Window', 'Unknown']]);
  assert.equal(r.fill, undefined);
});

test('small and over-limit readings keep meaningful labels and bounded rings', () => {
  const small = reading({ usedTokens: 10, inputLimit: 1000000 });
  assert.equal(small.value + small.detail, '<1% · 1M');
  assert.ok(small.fill > 0);
  const large = reading({ usedTokens: 1100, inputLimit: 1000, autoCompactAt: 1200 });
  assert.equal(large.value, '110%');
  assert.equal(large.fill, 1);
  assert.deepEqual(large.rows, [['In context', '1,100'], ['Free', '0'], ['Window', '1,000']]);
});

test('an early threshold moves the warnings and counts down separately from free space', () => {
  const read = usedTokens => reading({ usedTokens, inputLimit: 100000, autoCompactAt: 60000 });
  assert.equal(read(50000).tone, 'warm');
  assert.deepEqual(read(50000).rows.slice(-2), [['Auto-compact at', '60,000'], ['Until compaction', '10,000']]);
  assert.equal(read(60000).tone, 'hot');
  assert.deepEqual(read(61000).rows.at(-1), ['Until compaction', '0']);
});
