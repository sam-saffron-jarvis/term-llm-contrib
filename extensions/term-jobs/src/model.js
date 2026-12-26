export const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
export const zoneLabel = zone.split('/').at(-1).replaceAll('_', ' ');
const fmt = (options) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, ...options });
const dt = fmt({ day: 'numeric', month: 'short' }),
  clock = fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  full = fmt({ weekday: 'long', day: 'numeric', month: 'long' }),
  calendar = fmt({ day: 'numeric', month: 'long', year: 'numeric' });
export const time = (t) => (t ? clock.format(new Date(t)) : '—'),
  date = (t) => (t ? dt.format(new Date(t)) : '—'),
  day = (t) => (t ? full.format(new Date(t)) : '—');
export const sameDay = (t, n) =>
  !!t && calendar.format(new Date(t)) === calendar.format(new Date(n));
export const stamp = (t, now) =>
  t ? (sameDay(t, now) ? 'Today' : date(t)) + ' · ' + time(t) : '—';
export const start = (r) => r?.startedAt || r?.createdAt || r?.scheduledFor;
export const active = (r) => ['running', 'claimed', 'queued'].includes(r?.status);
export const failed = (r) => ['failed', 'timed_out'].includes(r?.status);
export const tone = (r) =>
  active(r)
    ? 'go'
    : r?.status === 'failed'
      ? 'bad'
      : r?.status === 'timed_out'
        ? 'late'
        : r?.status === 'succeeded'
          ? 'ok'
          : 'idle';
export const status = (r) =>
  r?.status ? r.status[0].toUpperCase() + r.status.slice(1).replaceAll('_', ' ') : 'No runs';
export function ms(r, now) {
  if (!r?.startedAt || (!r.finishedAt && !active(r))) return null;
  return Math.max(0, (r.finishedAt ? Date.parse(r.finishedAt) : now) - Date.parse(r.startedAt));
}
export function duration(r, now) {
  let v = ms(r, now);
  if (v == null) return '—';
  if (v < 1000) return Math.round(v) + 'ms';
  let s = Math.floor(v / 1000);
  return s >= 3600
    ? `${Math.floor(s / 3600)}h ${Math.floor(s / 60) % 60}m`
    : s >= 60
      ? `${Math.floor(s / 60)}m ${s % 60}s`
      : s + 's';
}
export const runner = (j) =>
  j.agent ? '@' + j.agent : j.runnerType === 'llm' ? 'Agent' : 'Program';
// No client cron evaluator: use scheduler timestamps. Group minute/hour cadences conservatively.
export function frequent(j) {
  if (j.triggerType !== 'cron') return false;
  const [m, h] = j.cronExpression?.trim().split(/\s+/) || [];
  return h === '*' || !!m?.match(/[*\/,-]/);
}
export function cadence(j) {
  if (j.triggerType === 'manual') return 'Manual';
  if (j.triggerType === 'once') return 'One time';
  const c = j.cronExpression || '';
  if (c === '* * * * *') return 'Every minute';
  const a = c.match(/^\*\/(\d+) \* \* \* \*$/);
  if (a) return `Every ${a[1]} min`;
  if (/^\d+ \* \* \* \*$/.test(c)) return 'Hourly';
  if (/^\d+ \d+ \* \* \*$/.test(c)) return 'Daily';
  if (/^\d+ \d+ \* \* \d$/.test(c)) return 'Weekly';
  if (frequent(j)) return 'Recurring';
  return 'Cron';
}
export function next(j, now) {
  if (!j.enabled) return j.triggerType === 'once' ? 'Inactive' : 'Paused';
  if (!j.nextRunAt) return '—';
  return (sameDay(j.nextRunAt, now) ? '' : date(j.nextRunAt) + ' ') + time(j.nextRunAt);
}
export function group(j) {
  if (active(j.lastRun)) return 'Running';
  if (j.triggerType === 'manual') return 'Manual';
  if (!j.enabled) return j.triggerType === 'once' ? 'Past & inactive' : 'Paused';
  if (failed(j.lastRun)) return 'Needs attention';
  if (frequent(j)) return 'Frequent';
  if (!j.lastRun) return 'No runs yet';
  return 'Recent';
}
export const order = [
  'Needs attention',
  'Running',
  'Recent',
  'Frequent',
  'No runs yet',
  'Paused',
  'Past & inactive',
  'Manual',
];
export const matches = (j, q) =>
  !q ||
  [j.name, j.agent, j.runnerType, j.triggerType, j.id].some((s) =>
    s?.toLowerCase().includes(q.toLowerCase().trim()),
  );
export function sortJobs(jobs) {
  return jobs.sort(
    (a, b) =>
      order.indexOf(group(a)) - order.indexOf(group(b)) ||
      (Date.parse(start(b.lastRun)) || 0) - (Date.parse(start(a.lastRun)) || 0) ||
      a.name.localeCompare(b.name),
  );
}
// A confirmation applies to the schedule the owner saw. The scheduler still
// makes the final decision inside its transaction; never retry a mutation.
export function actionsFor(api, job) {
  if (!job.canControl || !job.name || typeof api.read !== 'function') return [];
  let actions = [];
  if (job.triggerType === 'cron') actions.push(job.enabled ? 'pause' : 'resume');
  if (job.enabled && ['cron', 'manual'].includes(job.triggerType)) actions.push('runNow');
  return actions.filter((op) => typeof api[op] === 'function');
}

export async function confirmedAction(api, job, op) {
  const current = await api.read(job.id);
  const fields = [
    'id',
    'name',
    'enabled',
    'runnerType',
    'agent',
    'triggerType',
    'cronExpression',
    'timezone',
  ];
  if (fields.some((k) => current[k] !== job[k]) || !actionsFor(api, current).includes(op)) {
    throw Object.assign(new Error('Job changed'), { status: 409 });
  }
  const receipt = await api[op](job.id, job.name);
  if (
    receipt.id !== job.id ||
    receipt.enabled !== (op !== 'pause') ||
    (op === 'runNow' && !receipt.runId)
  ) {
    throw new Error('No receipt');
  }
  return receipt;
}

export async function catalog(api, dead) {
  const jobs = new Map();
  let offset = 0;
  for (;;) {
    const { items, total } = await api.list({ limit: 200, offset });
    if (dead()) return [];
    for (const j of items) jobs.set(j.id, j);
    offset += items.length;
    if (offset >= total) break;
    if (!items.length) throw Error('Incomplete page');
  }
  return sortJobs([...jobs.values()]);
}
export function agenda(jobs, now) {
  let rows = [],
    repeat = [];
  for (const j of jobs) {
    if (j.triggerType === 'manual') continue;
    let t = j.lastRun?.scheduledFor || start(j.lastRun);
    const has = sameDay(t, now),
      due = j.enabled && sameDay(j.nextRunAt, now);
    if (j.enabled && frequent(j)) {
      repeat.push(j);
      continue;
    }
    if (has) rows.push({ j, t, r: j.lastRun });
    if (due) rows.push({ j, t: j.nextRunAt });
  }
  return { rows: rows.sort((a, b) => Date.parse(a.t) - Date.parse(b.t)), repeat };
}
export function prior(runs, id) {
  let i = runs.findIndex((r) => r.id === id);
  return i < 0 ? undefined : runs.slice(i + 1).find((r) => r.status === 'succeeded');
}
export function snapshot(api) {
  // Keep summaries for this open view only. Never cache output, or queue all manual jobs.
  const cache = new Map();
  let stopped = false;
  function history(id, limit = 100) {
    const main = 'full:' + id,
      key = limit === 100 ? main : 'recent:' + id;
    if (cache.has(main)) return cache.get(main);
    if (!cache.has(key)) {
      const request = api.runs({ jobId: id, limit }).then((p) => p.items);
      cache.set(key, request);
      request.catch(() => cache.delete(key));
    }
    return cache.get(key);
  }
  return {
    history,
    stop() {
      stopped = true;
      cache.clear();
    },
    async pool(list, onResult, cancelled = () => false) {
      let i = 0;
      async function worker() {
        while (!stopped && !cancelled() && i < list.length) {
          const j = list[i++];
          let rows;
          try {
            rows = j.lastRun ? await history(j.id, 14) : [];
          } catch {
            rows = null;
          }
          if (!stopped) onResult(j.id, rows);
        }
      }
      await Promise.all(Array.from({ length: 3 }, worker));
    },
  };
}
