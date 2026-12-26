import { useState, useEffect } from 'preact/hooks';
import { useJobs } from './shared.jsx';

function Fields({ rows }) {
  return rows
    .filter(([, v]) => v != null && v !== '')
    .map(([key, value]) => (
      <div class="kv" key={key}>
        <span>{key}</span>
        <code>{value}</code>
      </div>
    ));
}

export function Definition({ job }) {
  const { ui } = useJobs();
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let stopped = false;
    ui.jobs.definition(job.id).then(
      (result) => {
        if (stopped) return;
        if (result.id !== job.id || result.runnerType !== job.runnerType) {
          setError('The job changed. Refresh the catalogue.');
          return;
        }
        setData(result);
      },
      (e) => {
        if (!stopped)
          setError(
            {
              403: 'The host denied access to this definition. Check owner access.',
              404: 'Job not found. Refresh the catalogue.',
              501: 'This scheduler does not support definition previews.',
            }[e?.status] ?? 'Could not load the definition. Check the scheduler.',
          );
      },
    );
    return () => {
      stopped = true;
    };
  }, [job.id, attempt]);
  if (error)
    return (
      <div class="warning">
        {error}{' '}
        <button
          class="link"
          onClick={() => {
            setError('');
            setAttempt((a) => a + 1);
          }}
        >
          Retry
        </button>
      </div>
    );
  if (!data)
    return (
      <div class="hint" role="status">
        Loading definition…
      </div>
    );
  const { program: p, llm: l, retryPolicy: r } = data;
  return (
    <section class="definition">
      {(data.redacted || data.truncated) && (
        <p class="warning">
          {data.redacted ? 'Sensitive text was removed. ' : ''}
          {data.truncated ? 'Preview shortened.' : ''}
        </p>
      )}
      {p && (
        <>
          <h3>{p.shell ? 'Shell command' : 'Program'}</h3>
          <pre>{p.command}</pre>
          {p.args.length > 0 && (
            <>
              <h3>Arguments</h3>
              <ol>
                {p.args.map((arg, n) => (
                  <li key={n}>
                    <code>{JSON.stringify(arg)}</code>
                  </li>
                ))}
              </ol>
            </>
          )}
          <p class="mini-note">Environment variables are omitted.</p>
          <Fields rows={[['Working directory', p.cwd]]} />
        </>
      )}
      {l && (
        <>
          <h3>Instructions for @{l.agentName}</h3>
          <pre>{l.instructions}</pre>
          <p class="mini-note">
            This preview omits the system message, directory permissions, search settings, output
            token limit and model policy.
          </p>
          {l.continueWith && (
            <>
              <h3>Follow-up</h3>
              <pre>{l.continueWith}</pre>
            </>
          )}
          <Fields
            rows={[
              ['Working directory', l.cwd],
              ['Provider override', l.provider],
              ['Model override', l.model],
              ['Turn limit', l.maxTurns],
              ['Tools', l.tools],
              ['Skills', l.skills],
              ['Progressive', l.progressive ? 'Yes' : undefined],
              ['Stop when', l.stopWhen],
            ]}
          />
        </>
      )}
      <h3>Execution</h3>
      <Fields
        rows={[
          ['Timeout', data.timeoutSeconds + 's'],
          [
            'Concurrency',
            data.concurrencyPolicy === 'forbid'
              ? 'No overlapping runs'
              : `${data.concurrencyPolicy} · ${data.maxConcurrentRuns} max`,
          ],
          ['Missed runs', data.misfirePolicy],
          ['Max attempts', r.maxAttempts],
          [
            'Retry delay',
            r.maxAttempts > 1 ? `${r.backoff} · ${r.initialDelay} (max ${r.maxDelay})` : null,
          ],
        ]}
      />
    </section>
  );
}
