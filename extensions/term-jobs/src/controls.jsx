import { useState } from 'preact/hooks';
import { useJobs, Icon } from './shared.jsx';
import { active, actionsFor } from './model.js';

const names = { pause: 'Pause', resume: 'Resume', runNow: 'Run now' };
export function Controls({ job }) {
  const { ui, command, busy, notice, refresh } = useJobs();
  const [choice, set] = useState('');
  const cron = job.triggerType === 'cron';
  const actions = actionsFor(ui.jobs, job);
  if (!actions.length) return null;
  const hint = {
    pause: 'Future scheduled starts will stop. Queued and running attempts will continue.',
    resume:
      'Scheduling will restart at the next matching time. Missed starts will not be replayed.',
    runNow: `Queue one extra attempt immediately.${cron ? ' The regular schedule stays unchanged.' : ''}${active(job.lastRun) ? ' Another attempt is already active.' : ''}`,
  };
  const message = notice?.id === job.id ? notice : null;
  const ask = choice && actions.includes(choice);
  return (
    <div class="controls">
      {ask ? (
        <div class="decision">
          <b>
            {names[choice]} · {job.name}?
          </b>
          <p>{hint[choice]}</p>
          <div class="wrap">
            <button class="box" onClick={() => set('')}>
              Cancel
            </button>
            <button
              class="box apply"
              disabled={busy}
              onClick={() => {
                set('');
                command(job, choice);
              }}
            >
              Confirm {names[choice].toLowerCase()}
            </button>
          </div>
        </div>
      ) : (
        <div class="wrap">
          {actions.map((op) => (
            <button
              key={op}
              class="box"
              disabled={busy || message?.error}
              title={hint[op]}
              onClick={() => set(op)}
            >
              <Icon k={op === 'pause' ? 'pause' : op === 'runNow' ? 'go' : 'clock'} />
              {names[op]}
            </button>
          ))}
          {busy && <small role="status">Waiting for the scheduler…</small>}
          {message && !busy && (
            <span role="status" class={message.error ? 'warning' : 'action-result'}>
              {message.text}
              {message.error && (
                <button class="link" onClick={refresh}>
                  Refresh
                </button>
              )}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
