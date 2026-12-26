import { useState, useEffect, useMemo } from 'preact/hooks';
import {
  group,
  order,
  matches,
  start,
  tone,
  status,
  failed,
  cadence,
  next,
  time,
  date,
  day,
  sameDay,
  stamp,
  duration,
  agenda,
  zoneLabel,
} from './model.js';
import { Dot, Pill, Icon, Search, useJobs } from './shared.jsx';
import { Detail } from './detail.jsx';
function Entry({ job: j, current }) {
  const { now, pick } = useJobs();
  const r = j.lastRun,
    t = start(r) || j.nextRunAt;
  const note = r
    ? [
        status(r),
        r.exitCode ? 'exit ' + r.exitCode : j.agent ? '@' + j.agent : '',
        duration(r, now),
      ]
        .filter(Boolean)
        .join(' · ')
    : j.enabled
      ? cadence(j)
      : 'Inactive';
  return (
    <button class={'entry ' + (current ? 'selected' : '')} title={j.name} onClick={() => pick(j)}>
      <Dot r={r} />
      <div class="grow">
        <div class="name trim">{j.name}</div>
        <small class="trim">{note}</small>
      </div>
      <span class="stamp">{sameDay(t, now) ? time(t) : date(t)}</span>
    </button>
  );
}
export function Inbox({ jobs, selection, back }) {
  const { q, small } = useJobs();
  const [closed, toggle] = useState(new Set(['Manual', 'Paused', 'Past & inactive']));
  const shown = jobs.filter((j) => matches(j, q));
  const current = shown.find((j) => j.id === selection?.id) || (!q && shown[0]);
  const showDetail = !!current && (!small || !!selection);
  return (
    <div class="split">
      <aside class={'area rail ' + (small && showDetail ? 'hidden' : '')}>
        <Search />
        {!shown.length && <div class="empty">No matching jobs</div>}
        {order.map((title) => {
          const rows = shown.filter((j) => group(j) === title);
          if (!rows.length) return null;
          const hidden = !q && closed.has(title);
          return (
            <div key={title}>
              <button
                class="group"
                disabled={!!q}
                aria-expanded={!hidden}
                onClick={() => {
                  const c = new Set(closed);
                  if (hidden) c.delete(title);
                  else c.add(title);
                  toggle(c);
                }}
              >
                {title}
                <span
                  class={
                    'count ' +
                    (title === 'Needs attention' ? 'bad' : title === 'Running' ? 'go' : 'idle')
                  }
                >
                  {rows.length}
                </span>
                <Icon k={hidden ? 'chev' : 'down'} />
              </button>
              {!hidden &&
                rows.map((j) => (
                  <Entry key={j.id} job={j} current={showDetail && current.id === j.id} />
                ))}
            </div>
          );
        })}
      </aside>
      {!small && !current && <div class="empty">Select a job to inspect its runs.</div>}
      {showDetail && (
        <main class="area detailarea" key={current.id}>
          {small && (
            <button class="link" style={{ margin: '12px 12px 0' }} onClick={back}>
              <Icon k="prev" />
              Inbox
            </button>
          )}
          <Detail job={current} selection={current.id === selection?.id ? selection : null} />
        </main>
      )}
    </div>
  );
}
function Cells({ job: j, rows, count }) {
  const { now, pick } = useJobs();
  if (!rows) return <small>{rows === null ? 'Could not load' : 'Loading…'}</small>;
  return (
    <div class="cells">
      {Array.from({ length: count }, (_, i) => {
        const r = rows[count - i - 1];
        if (!r) return <span key={i} class="cell none" />;
        const text = `${j.name} · ${stamp(start(r), now)} · ${status(r)} · ${duration(r, now)}`;
        return (
          <button
            key={i}
            class={'cell ' + tone(r)}
            aria-label={text}
            title={text}
            onClick={() => pick(j, r)}
          >
            <Icon k={tone(r)} />
          </button>
        );
      })}
    </div>
  );
}
function useHistory(list) {
  const { snap } = useJobs();
  const [results, set] = useState({});
  useEffect(() => {
    let disposed = false;
    snap.pool(
      list,
      (id, items) => {
        if (!disposed) set((old) => ({ ...old, [id]: items }));
      },
      () => disposed,
    );
    return () => {
      disposed = true;
    };
  }, [list, snap]);
  return results;
}
export function Grid({ jobs }) {
  const { q, pick, now, small } = useJobs();
  const [filter, scope] = useState('scheduled'),
    [limit, more] = useState(40);
  const count = small ? 8 : 14;
  const list = useMemo(
    () =>
      jobs
        .filter(
          (j) =>
            matches(j, q) &&
            {
              manual: j.triggerType === 'manual',
              scheduled: j.enabled && j.triggerType !== 'manual',
              agents: j.runnerType === 'llm',
              recent: j.enabled && j.triggerType !== 'manual',
              paused: !j.enabled,
              all: true,
            }[filter],
        )
        .slice(0, limit),
    [jobs, filter, q, limit],
  );
  const data = useHistory(list),
    shown =
      filter === 'recent' ? list.filter((j) => data[j.id]?.slice(0, count).some(failed)) : list,
    pending = list.some((j) => data[j.id] === undefined);
  return (
    <div class="area page">
      <div class="shell">
        <div class="toolbar row">
          <div class="grow">
            <h1>Run history</h1>
            <p>Last {count} attempts per job, newest on the right.</p>
          </div>
          <Search />
          <select
            aria-label="Filter jobs"
            value={filter}
            onChange={(e) => {
              scope(e.currentTarget.value);
              more(40);
            }}
          >
            {[
              ['scheduled', 'Scheduled'],
              ['recent', 'Scheduled · failures'],
              ['agents', 'Agents'],
              ['manual', 'Manual'],
              ['paused', 'Inactive'],
              ['all', 'All jobs'],
            ].map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div class="gridrow labels">
          <span>Job</span>
          <div class="row spread">
            <span>Older</span>
            <span>Latest →</span>
          </div>
          <span class="state">Last run</span>
          <span class="last">Next</span>
        </div>
        {shown.map((j) => {
          const rows = data[j.id];
          let r = rows?.[0] || j.lastRun;
          return (
            <div class="gridrow" key={j.id}>
              <button class="jobname" title={j.name} onClick={() => pick(j)}>
                <Icon k={j.runnerType === 'llm' ? 'spark' : 'terminal'} />
                <span class="trim">{j.name}</span>
              </button>
              {j.lastRun ? <Cells job={j} rows={rows} count={count} /> : <small>No runs</small>}
              <Pill r={r} />
              <span class="last">{next(j, now)}</span>
            </div>
          );
        })}
        {!shown.length && (
          <div class="empty">{pending ? 'Loading history…' : 'No matching jobs'}</div>
        )}
        {filter === 'recent' && list.some((j) => data[j.id] === null) && (
          <div class="warning">Some histories could not be loaded.</div>
        )}
        {list.length === limit && (
          <button class="box showmore" onClick={() => more(limit + 40)}>
            Load more
          </button>
        )}
        <div class="wrap legend small">
          {Object.entries({
            ok: 'Succeeded',
            bad: 'Failed',
            late: 'Timed out',
            go: 'Active',
            idle: 'Other',
          }).map(([s, n]) => (
            <span class="row" key={s}>
              <i class={s} />
              {n}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
function Event({ row: { j, r, t } }) {
  const { pick } = useJobs();
  return (
    <button title={j.name} class="event" onClick={() => pick(j, r, !r)}>
      <time>{time(t)}</time>
      <span class="track">
        <Dot r={r} />
      </span>
      <span class="grow trim">{j.name}</span>
      {r ? <Pill r={r} /> : <small>Next</small>}
      <Icon k="chev" />
    </button>
  );
}
export function Today({ jobs }) {
  const { now, pick } = useJobs(),
    [hour, setHour] = useState(-1),
    [hide, setHide] = useState(true);
  const { rows, repeat } = useMemo(() => agenda(jobs, now), [jobs, now]);
  const data = useHistory(repeat);
  const hours = Array.from({ length: 24 }, () => []);
  for (const row of rows) hours[Number(time(row.t).slice(0, 2))].push(row);
  const shown =
    hour === -1 ? rows.filter((a) => !hide || a.r?.status !== 'succeeded') : hours[hour];
  const pad = (i) => ('0' + i).slice(-2);
  const events = (list) => list.map((a) => <Event key={a.j.id + (a.r?.id || 'next')} row={a} />);
  return (
    <div class="area page">
      <div class="shell">
        <div class="datehead row spread">
          <h1>{day(now)}</h1>
          <span class="mut row zone">
            {time(now)} · {zoneLabel}
          </span>
        </div>
        <div class="sky">
          <div class="row spread">
            <h3>Latest & next runs</h3>
            <small>Excludes frequent jobs</small>
          </div>
          <div class="hours">
            {hours.map((list, i) => (
              <button
                key={i}
                class={
                  'hour ' +
                  (pad(i) === time(now).slice(0, 2) ? 'current ' : '') +
                  (hour === i ? 'selected' : '')
                }
                disabled={!list.length}
                title={`${pad(i)}:00 · ${list.length} starts`}
                onClick={() => setHour(i === hour ? -1 : i)}
              >
                <span class="tower">
                  {list.map((a) => (
                    <i key={a.j.id + a.t} class={tone(a.r)} />
                  ))}
                </span>
                <small>{pad(i)}</small>
              </button>
            ))}
          </div>
        </div>
        <div class="todaycols">
          <div>
            <div class="row spread fheading">
              <h2>{hour < 0 ? 'Agenda' : pad(hour) + ':00 – ' + pad(hour) + ':59'}</h2>
              <button class="link" onClick={() => (hour < 0 ? setHide(!hide) : setHour(-1))}>
                {hour !== -1 ? 'All hours' : hide ? 'Show completed' : 'Hide completed'}
              </button>
            </div>
            {events(shown.filter((a) => Date.parse(a.t) <= now))}
            {hour < 0 && <div class="now row">{time(now)} · Now</div>}
            {events(shown.filter((a) => Date.parse(a.t) > now))}
            {!shown.length && <p class="hint">Nothing else scheduled for today.</p>}
            <p class="hint keyline">
              Latest and next starts for today in {zoneLabel} time. This is not a full schedule.
            </p>
          </div>
          <div class="freq">
            <h2>Frequent jobs</h2>
            <p class="mini-note">Grouped by job · last 6 attempts</p>
            {repeat.map((j) => (
              <button key={j.id} title={j.name} onClick={() => pick(j)}>
                <div class="grow trim">
                  {j.name}
                  <small>
                    {cadence(j)} · next {next(j, now)}
                  </small>
                </div>
                <span class="cells">
                  {data[j.id]
                    ?.slice(0, 6)
                    .reverse()
                    .map((r) => (
                      <i key={r.id} title={status(r)} class={'cell ' + tone(r)} />
                    ))}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
