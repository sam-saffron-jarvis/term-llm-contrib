import assert from 'node:assert/strict';
import test from 'node:test';
import { readPromptPage } from '../main.js';

function page(start, length, nextBefore, total = null) {
  return Object.freeze({
    sessionId: 'sample',
    rev: 1,
    nextBefore,
    totalExact: total !== null,
    total,
    prompts: Array.from({ length }, (_, i) =>
      Object.freeze({ id: start + i, ordinal: total === null ? null : start + i }),
    ),
  });
}
function fixture(...pages) {
  const calls = [];
  const controller = new AbortController();
  const api = {
    async prompts({ signal, ...query }) {
      calls.push(query);
      const next = pages.shift();
      if (!next) throw Error('no more pages');
      return next;
    },
  };
  return { calls, read: (params = {}) => readPromptPage(api, params, controller.signal) };
}

test('tool-heavy history: combine short pages and recover global ordinals', async () => {
  const { calls, read } = fixture(
    page(166, 17, 9000),
    page(151, 15, 4000),
    page(1, 150, null, 182),
  );
  const data = await read();
  assert.deepEqual(calls, [
    { limit: 250 },
    { before: 9000, limit: 233 },
    { before: 4000, limit: 218 },
  ]);
  assert.equal(data.total, 182);
  assert.equal(data.nextBefore, null);
  assert.equal(data.prompts.length, 182);
  assert.ok(data.prompts.every((p, i) => p.ordinal === i + 1 && p.id === i + 1));
});

test('a full page never triggers another request, even with unknown total', async () => {
  const { calls, read } = fixture(page(9999751, 250, 9999751));
  assert.equal((await read()).total, null);
  assert.equal(calls.length, 1);
});

test('three reads maximum, even when the first two pages are empty', async () => {
  const { calls, read } = fixture(page(0, 0, 90), page(0, 0, 70), page(51, 2, 50));
  const data = await read();
  assert.equal(calls.length, 3);
  assert.equal(data.nextBefore, 50);
  assert.equal(data.totalExact, false);
});

test('never splice revisions, sessions, or repeated cursors', async () => {
  for (const changed of [{ rev: 2 }, { sessionId: 'other' }, { nextBefore: 20 }]) {
    const first = page(11, 10, 20);
    const { read, calls } = fixture(first, { ...page(1, 10, null, 20), ...changed });
    assert.equal(await read(), first);
    assert.equal(calls.length, 2);
  }
});

test('skipped rows cannot be counted by guessing from the last page', async () => {
  const { read } = fixture(page(11, 10, 20), page(1, 9, null));
  assert.equal((await read()).totalExact, false);
});

test('manual paging, ordinary chats and failed optional reads preserve the first result', async () => {
  for (const [params, total, n] of [
    [{ before: 7 }, null, 1],
    [{ after: 8 }, null, 1],
    [{}, 20, 1],
    [{}, null, 2],
  ]) {
    const first = page(11, 10, 9, total);
    const { read, calls } = fixture(first);
    assert.equal(await read(params), first);
    assert.equal(calls.length, n);
  }
});
