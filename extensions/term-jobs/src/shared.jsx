import { paths } from './icons.js';
import { tone, status } from './model.js';
import { createContext } from 'preact';
import { useContext, useState, useEffect } from 'preact/hooks';
export const Context = createContext(null),
  useJobs = () => useContext(Context);
export const Icon = ({ k }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={paths[k]} />
  </svg>
);
export const Dot = ({ r }) => (
  <span title={r ? status(r) : 'Scheduled'} class={'sicon ' + tone(r)}>
    <Icon k={tone(r)} />
  </span>
);
export const Pill = ({ r }) => (
  <span class={'pill ' + tone(r)}>
    <Icon k={tone(r)} />
    {status(r)}
  </span>
);
export const ErrorBox = ({ children }) => {
  const { refresh } = useJobs();
  return (
    <div class="stat">
      <span>{children}</span>
      <button class="box" onClick={refresh}>
        Retry
      </button>
    </div>
  );
};
export function useSize() {
  const m = matchMedia('(max-width:630px)');
  const [small, set] = useState(m.matches);
  useEffect(() => {
    const change = () => set(m.matches);
    m.addEventListener('change', change);
    return () => m.removeEventListener('change', change);
  }, []);
  return small;
}
export function Search() {
  const { q, setQ } = useJobs();
  return (
    <label class="search">
      <Icon k="search" />
      <input
        type="search"
        aria-label="Find a job"
        placeholder="Find a job"
        value={q}
        onInput={(e) => setQ(e.currentTarget.value)}
      />
      <kbd>/</kbd>
    </label>
  );
}
