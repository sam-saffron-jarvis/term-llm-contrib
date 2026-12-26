import test from 'node:test';
import assert from 'node:assert/strict';
import {
  snapshot,
  catalog,
  agenda,
  group,
  prior,
  duration,
  confirmedAction,
  actionsFor,
} from '../src/model.js';
import { execFileSync } from 'node:child_process';
const now = Date.parse('2026-12-25T03:00Z');
test('display zone follows the browser, including daylight saving and local midnight', () => {
  const url = new URL('../src/model.js', import.meta.url);
  const sample = (TZ) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          '--input-type=module',
          '-e',
          `
    import { stamp, time, zoneLabel } from '${url}';
    console.log(JSON.stringify([zoneLabel, stamp('2026-12-24T13:00Z', ${now}), time('2026-07-01T13:00Z')]));
  `,
        ],
        { env: { ...process.env, TZ } },
      ),
    );
  assert.deepEqual(sample('Australia/Sydney'), ['Sydney', 'Today · 00:00', '23:00']);
  assert.deepEqual(sample('America/New_York'), ['New York', 'Today · 08:00', '09:00']);
  assert.deepEqual(sample('UTC'), ['UTC', '24 Dec · 13:00', '13:00']);
});
test('do not let stale manual attempts overrun alerts', () => {
  const manual = { triggerType: 'manual', enabled: true, lastRun: { status: 'failed' } };
  assert.equal(group(manual), 'Manual');
  assert.equal(group({ ...manual, lastRun: { status: 'running' } }), 'Running');
  assert.equal(group({ ...manual, triggerType: 'cron' }), 'Needs attention');
  assert.equal(group({ ...manual, triggerType: 'once', enabled: false }), 'Past & inactive');
});
test('today uses actual timestamps, groups frequent jobs, no projected times', () => {
  const j = {
    triggerType: 'cron',
    enabled: true,
    cronExpression: '0 5 * * *',
    lastRun: { scheduledFor: new Date(now).toISOString() },
    nextRunAt: new Date(now + 86400000 * 2).toISOString(),
  };
  let a = agenda(
    [j, { ...j, cronExpression: '*/5 * * * *' }, { ...j, triggerType: 'manual' }],
    now,
  );
  assert.equal(a.rows.length, 1);
  assert.equal(a.repeat.length, 1);
  assert.equal(a.rows[0].r, j.lastRun);
});
test('previous means strictly earlier, not a newer success', () => {
  const rows = ['succeeded', 'failed', 'skipped', 'succeeded'].map((status, id) => ({
    id,
    status,
  }));
  assert.equal(prior(rows, 1).id, 3);
  assert.equal(prior(rows, 3), undefined);
  assert.equal(prior(rows, 12), undefined);
  assert.equal(duration({ status: 'running', startedAt: '2026-12-25T02:58:19Z' }, now), '1m 41s');
});
test('list paginates and deduplicates boundary shifts', async () => {
  let offsets = [];
  const list = async ({ offset }) => {
    offsets.push(offset);
    return { total: 4, items: (offset ? ['b', 'c'] : ['a', 'b']).map((id) => ({ id, name: id })) };
  };
  assert.equal((await catalog({ list }, () => false)).length, 3);
  assert.deepEqual(offsets, [0, 2]);
});
test('bounded concurrency, reuse summaries and stop on close', async () => {
  let calls = 0,
    n = 0,
    max = 0;
  const s = snapshot({
    async runs() {
      calls++;
      max = Math.max(++n, max);
      await new Promise((r) => setTimeout(r, 1));
      n--;
      return { items: [] };
    },
  });
  const list = Array.from({ length: 20 }, (_, id) => ({ id, lastRun: { id } }));
  await s.pool(list, () => {});
  await s.history(0, 14);
  assert.equal(max, 3);
  assert.equal(calls, 20);
  s.stop();
  await s.pool(list, () => assert.fail());
  assert.equal(calls, 20);
});

const job = { id: 'job_a', name: 'report', enabled: true, canControl: true, triggerType: 'cron' };
test('offer only eligible actions supported by the host', () => {
  const fn = () => {};
  const api = { read: fn, pause: fn, resume: fn, runNow: fn };
  assert.deepEqual(actionsFor(api, job), ['pause', 'runNow']);
  assert.deepEqual(actionsFor(api, { ...job, enabled: false }), ['resume']);
  assert.deepEqual(actionsFor(api, { ...job, triggerType: 'manual' }), ['runNow']);
  for (const delta of [
    { triggerType: 'once' },
    { triggerType: 'manual', canControl: false },
    { canControl: undefined },
    { triggerType: 'unknown' },
  ]) {
    assert.deepEqual(actionsFor(api, { ...job, ...delta }), []);
  }
  assert.deepEqual(actionsFor({ read: fn }, job), []);
});

test('stale confirmation never dispatches and an ambiguous mutation is never replayed', async () => {
  const sends = [];
  const api = {
    runNow: async (...args) => {
      sends.push(args);
      throw Error('lost reply');
    },
  };
  for (const delta of [
    { id: 'job_b' },
    { name: 'different' },
    { canControl: false },
    { enabled: false },
    { cronExpression: '0 1 * * *' },
  ]) {
    api.read = async () => ({ ...job, ...delta });
    await assert.rejects(confirmedAction(api, job, 'runNow'), { status: 409 });
  }
  assert.equal(sends.length, 0);
  api.read = async () => job;
  await assert.rejects(confirmedAction(api, job, 'runNow'), /lost reply/);
  assert.deepEqual(sends, [[job.id, job.name]]);
  api.runNow = async () => ({ id: job.id, enabled: true });
  await assert.rejects(confirmedAction(api, job, 'runNow'), /No receipt/);
});
