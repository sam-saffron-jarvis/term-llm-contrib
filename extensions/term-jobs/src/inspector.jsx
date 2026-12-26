import { render } from 'preact';
import { useState, useEffect, useRef } from 'preact/hooks';
import { catalog, time, snapshot, zoneLabel, confirmedAction } from './model.js';
import { Context, Icon, useSize } from './shared.jsx';
import { Inbox, Grid, Today } from './views.jsx';
import { Detail } from './detail.jsx';
import css from './app.css';
function App({ ui, win, root, close, requested }) {
  const [night, theme] = useState(matchMedia('(prefers-color-scheme:dark)').matches),
    [mode, setMode] = useState(0),
    [q, query] = useState(''),
    [selection, select] = useState(null),
    [load, setLoad] = useState({}),
    [rev, reload] = useState(0);
  const [notice, notify] = useState(null),
    [busy, setBusy] = useState(false),
    sending = useRef(false);
  const initial = useRef(requested),
    small = useSize();
  const { jobs, now, snap, failed } = load;
  const sheet = mode !== 0 && selection && jobs?.find((j) => j.id === selection.id);
  function back() {
    select(null);
  }
  function refresh() {
    if (sending.current) return;
    notify(null);
    reload((n) => n + 1);
  }
  async function command(job, op) {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      const receipt = await confirmedAction(ui.jobs, job, op);
      notify({
        id: job.id,
        text:
          op === 'runNow'
            ? 'Queued · ' + receipt.runId
            : op === 'pause'
              ? 'Schedule paused'
              : 'Schedule resumed',
      });
      pick(job, receipt.runId ? { id: receipt.runId } : undefined, op !== 'runNow');
      reload((n) => n + 1);
    } catch (err) {
      const text =
        {
          403: 'Control is not permitted.',
          404: 'Job not found. Refresh the catalogue.',
          409: 'Job changed, is busy or cannot perform this action.',
          501: 'This scheduler does not support job controls.',
        }[err?.status] ?? 'Action not confirmed. Check history before retrying.';
      notify({ id: job.id, error: true, text });
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  function setQ(s) {
    query(s);
    back();
  }
  function pick(j, r, schedule = false) {
    select({ id: j.id, run: r?.id, schedule });
  }
  useEffect(() => {
    let stopped = false;
    const cache = snapshot(ui.jobs);
    setLoad({});
    catalog(ui.jobs, () => stopped).then(
      (list) => {
        if (stopped) return;
        if (initial.current) {
          const target = list.find((j) => j.id === initial.current || j.name === initial.current);
          if (target) pick(target);
          else query(initial.current);
          initial.current = null;
        }
        setLoad({ jobs: list, now: Date.now(), snap: cache });
      },
      () => {
        if (!stopped) setLoad({ failed: true });
      },
    );
    return () => {
      stopped = true;
      cache.stop();
    };
  }, [rev]);
  useEffect(() => {
    const cancel = (e) => {
      if (sheet || (small && selection)) {
        e.preventDefault();
        back();
      }
    };
    win.addEventListener('cancel', cancel);
    return () => win.removeEventListener('cancel', cancel);
  }, [sheet, small, selection]);
  useEffect(() => {
    if (sheet) root.querySelector('.sheetbar button')?.focus();
  }, [sheet]);
  function key(e) {
    e.stopPropagation();
    if (e.target.tagName === 'INPUT') {
      if (e.key === 'Escape' && q) {
        e.preventDefault();
        setQ('');
      }
      return;
    }
    if (e.key === '/' && !sheet && !e.metaKey && !e.ctrlKey) {
      let input = root.querySelector('input');
      if (input?.offsetWidth) {
        e.preventDefault();
        input.focus();
      }
    }
  }
  const context = {
    command,
    busy,
    notice,
    ui,
    now,
    snap,
    small,
    close,
    refresh,
    pick,
    q,
    setQ,
  };
  return (
    <Context.Provider value={context}>
      <div id="app" class={night ? 'dark' : ''} onKeyDown={key}>
        <div
          class="hostview"
          inert={sheet ? true : undefined}
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            flex: 1,
          }}
        >
          <header>
            <div class="brand row">
              <span class="logo">
                <Icon k="terminal" />
              </span>
              <span class="wordmark">term-llm</span>
              <i />
              Jobs
            </div>
            <nav class="seg">
              {['Inbox', 'Run grid', 'Today'].map((s, i) => (
                <button
                  key={i}
                  aria-pressed={mode === i}
                  class={mode === i ? 'active' : ''}
                  onClick={() => {
                    setMode(i);
                    setQ('');
                  }}
                >
                  <Icon k={['inbox', 'grid', 'calendar'][i]} />
                  {s}
                </button>
              ))}
            </nav>
            <div class="grow" />
            <span class="row clock">
              {now && (
                <>
                  As of {time(now)} <span class="zone">{zoneLabel}</span>
                </>
              )}
            </span>
            <div class="right">
              <button
                class="ico"
                disabled={busy}
                title="Refresh jobs"
                aria-label="Refresh jobs"
                onClick={refresh}
              >
                <Icon k="refresh" />
              </button>
              <button
                class="ico theme"
                title="Toggle theme"
                aria-label="Toggle theme"
                onClick={() => theme(!night)}
              >
                <Icon k={night ? 'sun' : 'moon'} />
              </button>
              <button
                class="ico exit"
                title="Back to chat"
                aria-label="Back to chat"
                onClick={close}
              >
                <Icon k="bad" />
              </button>
            </div>
          </header>
          <div style={{ display: 'none' }} class="mobiletag">
            <span>{jobs?.some((job) => job.canControl) ? 'Jobs' : 'Read-only'}</span>
            <span>{now && `As of ${time(now)} ${zoneLabel}`}</span>
          </div>
          {failed ? (
            <div class="stat">
              Cannot read jobs. Check owner access and the scheduler connection. For a separate
              scheduler, set --jobs-server on Web.
              <button class="box" onClick={refresh}>
                Retry
              </button>
            </div>
          ) : !jobs ? (
            <div class="stat">Loading jobs…</div>
          ) : !jobs.length ? (
            <div class="stat">No jobs configured.</div>
          ) : mode === 0 ? (
            <Inbox jobs={jobs} selection={selection} back={back} />
          ) : mode === 1 ? (
            <Grid jobs={jobs} />
          ) : (
            <Today jobs={jobs} />
          )}
        </div>
        {sheet && (
          <>
            <button class="shade" tabIndex={-1} aria-label="Dismiss" onClick={back} />
            <aside class="sheet" role="dialog" aria-label="Job details">
              <div class="sheetbar row spread">
                <button class="link" onClick={back}>
                  <Icon k="prev" />
                  {mode === 1 ? 'Run history' : 'Today'}
                </button>
                <button class="ico" aria-label="Close details" onClick={back}>
                  <Icon k="bad" />
                </button>
              </div>
              <Detail key={sheet.id} job={sheet} selection={selection} />
            </aside>
          </>
        )}
      </div>
    </Context.Provider>
  );
}
export function create(ui) {
  const win = document.createElement('dialog');
  win.id = 'termJobsWindow';
  win.setAttribute('aria-label', 'Jobs');
  const shell = document.createElement('div');
  win.append(shell);
  ui.mount.append(win);
  const root = shell.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = css;
  const host = document.createElement('div');
  host.style.height = '100%';
  root.append(style, host);
  const close = () => win.close();
  win.addEventListener('close', () => {
    if (!win.open) render(null, host);
  });
  return (requested) => {
    if (win.open) return;
    render(<App ui={ui} win={win} close={close} requested={requested} root={root} />, host);
    win.showModal();
  };
}
