import { Definition } from './definition.jsx';
import { Controls } from './controls.jsx';
import { useEffect, useState } from 'preact/hooks';
import { useJobs, Icon, Pill, ErrorBox } from './shared.jsx';
import {
  zone,
  time,
  date,
  sameDay,
  stamp,
  ms,
  duration,
  active,
  tone,
  status,
  runner,
  cadence,
  next,
  prior,
  start,
} from './model.js';
function Schedule({ job: j }) {
  const { now } = useJobs();
  const rows = [
    ['Schedule', cadence(j)],
    ['State', j.enabled ? 'Enabled' : j.triggerType === 'once' ? 'Inactive' : 'Paused'],
    ['Runner', runner(j)],
    ['Next run', next(j, now)],
    ['Last started', stamp(j.lastRun?.startedAt, now)],
    ['Cron', j.cronExpression],
    ['Scheduler zone', j.timezone],
    ['Run at', j.runAt && stamp(j.runAt, now)],
    ['Displayed in', zone],
    ['Job ID', j.id],
  ];
  return (
    <>
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <div key={k} class="kv">
            <span>{k}</span>
            {k === 'Cron' || k === 'Job ID' ? <code>{v}</code> : <b>{v}</b>}
          </div>
        ))}
    </>
  );
}
function History({ runs, run, select }) {
  const { now, small } = useJobs(),
    [hint, setHint] = useState('');
  const count = small ? 8 : 14;
  const at = Math.max(
    0,
    runs.findIndex((x) => x.id === run.id),
  );
  const from = Math.floor(at / count) * count,
    rows = runs.slice(from, from + count).reverse();
  const peak = rows.reduce((a, b) => ((ms(a, now) || 0) > (ms(b, now) || 0) ? a : b));
  const name = (r) => `${stamp(start(r), now)} · ${status(r)} · ${duration(r, now)}`;
  function choose(r) {
    setHint('');
    select(r);
  }
  return (
    <div class="history">
      <div class="row spread histhead">
        <h3>Run duration</h3>
        <small>
          {hint ||
            `${rows.length} ${rows.length === 1 ? 'attempt' : 'attempts'} · max ${duration(peak, now)}`}
        </small>
      </div>
      <div class="bars">
        {rows.map((r) => (
          <button
            key={r.id}
            title={name(r)}
            aria-label={name(r)}
            aria-pressed={r.id === run.id}
            onFocus={() => setHint(name(r))}
            onBlur={() => setHint('')}
            onMouseEnter={() => setHint(name(r))}
            onMouseLeave={() => setHint('')}
            class={r.id === run.id ? 'picked' : ''}
            style={{
              color: `var(--${{ ok: 'green', bad: 'red', late: 'gold', go: 'blue', idle: 'dim' }[tone(r)]})`,
            }}
            onClick={() => choose(r)}
          >
            <i
              class={'bar ' + tone(r)}
              style={{ height: Math.max(6, ((ms(r, now) || 0) / (ms(peak, now) || 1)) * 89) + '%' }}
            />
          </button>
        ))}
      </div>
      <div class="row spread histfoot">
        <button disabled={from + count >= runs.length} onClick={() => choose(runs[from + count])}>
          <Icon k="prev" />
          Older
        </button>
        <span class="range">
          {date(start(rows[0]))}
          {rows.length > 1 &&
            (sameDay(start(rows[0]), start(rows.at(-1)))
              ? ` · ${time(start(rows[0]))} – ${time(start(rows.at(-1)))}`
              : ` – ${date(start(rows.at(-1)))}`)}
        </span>
        <button disabled={!from} onClick={() => choose(runs[from - 1])}>
          Newer
          <Icon k="arrow" />
        </button>
      </div>
    </div>
  );
}
function RunOutput({ run }) {
  const { ui, close, refresh, now } = useJobs();
  const [d, set] = useState(),
    [error, fail] = useState(false),
    [tab, setTab] = useState(''),
    [problem, chatError] = useState(false);
  useEffect(() => {
    let stopped = false,
      timer;
    async function load() {
      if (stopped) return;
      if (document.hidden) {
        timer = setTimeout(load, 5000);
        return;
      }
      try {
        const data = await ui.jobs.run(run.id);
        if (stopped) return;
        if (data.id !== run.id || data.jobId !== run.jobId) throw Error();
        set(data);
        if (active(data)) timer = setTimeout(load, 5000);
        else if (active(run)) refresh();
      } catch {
        if (!stopped) fail(true);
      }
    }
    load();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [run.id]);
  if (error) return <ErrorBox>Run output unavailable.</ErrorBox>;
  if (!d) return <div class="hint">Loading output…</div>;
  const channels = [
    ['stderr', d.stderr],
    ['Response', d.response],
    ['stdout', d.stdout],
  ].filter(([, v]) => v);
  if (d.status === 'succeeded') channels.reverse();
  const current = channels.find(([k]) => k === tab) || channels[0];
  const issue = d.outputUnavailable
    ? 'Output is unavailable.'
    : d.outputTruncated
      ? 'Preview shortened by the server.'
      : d.truncated
        ? 'The runner truncated this output.'
        : null;
  async function open() {
    try {
      await ui.sessions.open(d.sessionId);
      close();
    } catch {
      chatError(true);
    }
  }
  const meta = [
    !current && d.exitCode != null ? 'exit ' + d.exitCode : '',
    d.turnCount != null ? d.turnCount + ' turns' : '',
    d.inputTokens != null ? d.inputTokens.toLocaleString() + ' in' : '',
    d.outputTokens != null ? d.outputTokens.toLocaleString() + ' out' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <div class="output">
      {d.error && (
        <div class="warning break" style={{ marginBottom: 9 }}>
          {d.error}
        </div>
      )}
      {current ? (
        <div class="console">
          <div class="row top">
            {channels.map(([k]) => (
              <button key={k} class={k === current[0] ? 'active' : ''} onClick={() => setTab(k)}>
                {k}
              </button>
            ))}
            <div class="grow" />
            <small>{d.exitCode != null ? 'exit ' + d.exitCode : active(d) ? 'partial' : ''}</small>
          </div>
          <pre key={current[0]} class={current[0] === 'stderr' ? 'error' : ''}>
            {current[1]}
          </pre>
        </div>
      ) : (
        !issue &&
        !d.error && (
          <div class="hint">{active(d) ? 'Waiting for output…' : 'No output recorded.'}</div>
        )
      )}
      {issue && <div class="hint">{issue}</div>}
      <div class="compare">
        <small>
          {active(d)
            ? 'Refreshes every 5 seconds'
            : meta || d.exitReason?.replaceAll('_', ' ') || ''}
        </small>
        {d.sessionId && ui.sessions?.open && (
          <button class="box" onClick={open}>
            <Icon k="chat" />
            Open chat
            <Icon k="arrow" />
          </button>
        )}
      </div>
      {problem && <div class="warning">Could not open this chat.</div>}
      <details class="runmeta">
        <summary class="small" style={{ cursor: 'pointer' }}>
          Run details
        </summary>
        {[
          ['Run ID', d.id],
          ['Trigger', d.trigger],
          ['Attempt', String(d.attempt ?? 1)],
          ['Scheduled', stamp(d.scheduledFor, now)],
          ['Started', stamp(d.startedAt, now)],
          ['Finished', stamp(d.finishedAt, now)],
          ['Exit reason', d.exitReason],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} class="kv">
              <span>{k}</span>
              <code>{v}</code>
            </div>
          ))}
      </details>
    </div>
  );
}
function Runs({ job, requested }) {
  const { snap, now } = useJobs();
  const [runs, set] = useState(),
    [choice, select] = useState(requested),
    [compare, toggle] = useState(false);
  useEffect(() => {
    let stopped = false;
    snap.history(job.id).then(
      (rows) => {
        if (!stopped) set(rows);
      },
      () => {
        if (!stopped) set(null);
      },
    );
    return () => {
      stopped = true;
    };
  }, [job.id, snap]);
  if (runs === null) return <ErrorBox>Could not load attempts.</ErrorBox>;
  if (!runs) return <div class="hint">Loading attempts…</div>;
  if (!runs.length) return <div class="hint">No attempts recorded.</div>;
  const r = runs.find((x) => x.id === choice) || runs[0],
    previous = prior(runs, r.id);
  return (
    <>
      {choice && r.id !== choice && (
        <div class="warning">Requested attempt not in recent history. Showing latest.</div>
      )}
      <History
        runs={runs}
        run={r}
        select={(a) => {
          select(a.id);
          toggle(false);
        }}
      />
      <div class="row wrap runline">
        <h2>{stamp(start(r), now)}</h2>
        <Pill r={r} />
        <div class="grow" />
        <span class="small row">
          <Icon k="clock" />
          {duration(r, now)}
        </span>
      </div>
      <RunOutput key={r.id} run={r} />
      {previous ? (
        <>
          <div class="compare keyline">
            <button
              class="link"
              style={{ marginTop: 8 }}
              onClick={() => toggle(!compare)}
              aria-expanded={compare}
            >
              <Icon k="compare" />
              {compare ? 'Hide comparison' : 'Compare with last success'}
            </button>
            <small>
              {date(start(previous))} · {duration(previous, now)}
            </small>
          </div>
          {compare && (
            <>
              <div class="wrap comp">
                <h3>{stamp(start(previous), now)}</h3>
                <Pill r={previous} />
              </div>
              <RunOutput key={'prev' + previous.id} run={previous} />
            </>
          )}
        </>
      ) : (
        r.status !== 'succeeded' && (
          <div class="hint">
            No earlier success in the {runs.length} most recent{' '}
            {runs.length === 1 ? 'attempt' : 'attempts'}.
          </div>
        )
      )}
    </>
  );
}
export function Detail({ job: j, selection }) {
  const { now, ui } = useJobs();
  const [tab, set] = useState(selection?.schedule || !j.lastRun ? 'schedule' : 'runs');
  return (
    <div class="detail">
      <div class="row titleline">
        <div class={'tile ' + (j.runnerType === 'llm' ? 'agent' : 'go')}>
          <Icon k={j.runnerType === 'llm' ? 'spark' : 'terminal'} />
        </div>
        <div class="grow">
          <h1>{j.name}</h1>
          <div class="subtitle">
            <span>{runner(j)}</span>
            <span>{cadence(j)}</span>
            {j.nextRunAt && <span>Next: {next(j, now)}</span>}
            {!j.enabled && <span>{j.triggerType === 'cron' ? 'Paused' : 'Inactive'}</span>}
          </div>
        </div>
      </div>
      <Controls job={j} />
      <div class="tabs">
        <button
          aria-pressed={tab === 'runs'}
          class={tab === 'runs' ? 'active' : ''}
          onClick={() => set('runs')}
        >
          <Icon k="history" />
          Runs
        </button>
        {ui.jobs.definition && (
          <button
            aria-pressed={tab === 'definition'}
            class={tab === 'definition' ? 'active' : ''}
            onClick={() => set('definition')}
          >
            <Icon k="terminal" />
            Definition
          </button>
        )}
        <button
          aria-pressed={tab === 'schedule'}
          class={tab === 'schedule' ? 'active' : ''}
          onClick={() => set('schedule')}
        >
          <Icon k="calendar" />
          Schedule
        </button>
      </div>
      {tab === 'definition' ? (
        <Definition job={j} />
      ) : tab === 'schedule' ? (
        <Schedule job={j} />
      ) : (
        <Runs job={j} requested={selection?.run} />
      )}
    </div>
  );
}
