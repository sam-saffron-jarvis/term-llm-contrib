import { render, disposePicker } from './picker.js';
import { apply, controls, same } from './adapter.js';
import * as defaults from './defaults.js';

const initial = { presets: defaults.default, names: true, effort: true, speed: true };
function validate(config) {
  const { names, effort, speed, presets } = config;
  if (
    ![names, effort, speed].every((x) => typeof x === 'boolean') ||
    !Array.isArray(presets) ||
    presets.length > 5
  )
    throw Error('Invalid settings');
  const rows = [];
  for (const { name, provider, model, effort, speed } of presets) {
    if (
      ![name, provider, model, effort, speed].every(
        (s) => typeof s === 'string' && s.length <= 256 && !/[\u0000-\u001f]/.test(s),
      ) ||
      !name.trim() ||
      !provider ||
      !model ||
      !['', 'priority', 'ultrafast'].includes(speed)
    )
      throw Error('Invalid shortcut');
    const p = { name: name.trim(), provider, model, effort, speed };
    if (rows.some((r) => same(p, r) || r.name.toLowerCase() === p.name.toLowerCase()))
      throw Error('Duplicate shortcut');
    rows.push(p);
  }
  return { names, effort, speed, presets: rows };
}
const selector = 'dialog.chip-popover-runtime[open]';
export function activate(ui) {
  const baseKey = 'term-simple-models:v1:' + ui.getContext().prefix;
  // Read-only migration. A saved server row always wins.
  const key = defaults.profile ? `${baseKey}:${defaults.profile}` : baseKey;
  let active = null;
  ui.onSessionChanged((id) => {
    if (active && active.id !== id) active.stop();
  });
  function mount(d) {
    if (!d?.matches(selector) || active?.d === d || !d.matches(':modal')) return;
    active?.stop();
    const id = ui.getContext().sessionId;
    const root = document.createElement('div');
    root.className = 'tsm-root';
    const title = d.querySelector('.runtime-popover-title'),
      fields = d.querySelector('.runtime-popover-fields');
    if (!title || !fields) return;
    const original = title.textContent;
    const events = new AbortController(),
      signal = events.signal;
    let config,
      revision = -1,
      draftRevision,
      importing = false,
      full = false,
      editing = false,
      busy = false,
      error = '',
      last = '',
      frame;
    const alive = () =>
      !signal.aborted && d.isConnected && d.open && ui.getContext().sessionId === id;
    const observer = new MutationObserver(() => {
      if (!d.isConnected || !d.open) stop();
      else schedule();
    });
    function stop() {
      if (signal.aborted) return;
      events.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      fields.querySelector('[data-tsm-count]')?.removeAttribute('data-tsm-count');
      disposePicker(root);
      root.remove();
      d.classList.remove('tsm-simple', 'tsm-edit', 'tsm-applying');
      title.textContent = original;
      if (active?.d === d) active = null;
    }
    function legacy(seed) {
      const saved = localStorage.getItem(key);
      if (saved !== null) return validate(JSON.parse(saved));
      const previous = key !== baseKey && localStorage.getItem(baseKey);
      if (previous) return { ...validate(JSON.parse(previous)), presets: seed.presets };
      return null;
    }
    function accept({ rows }) {
      if (!alive()) return;
      const row = rows[0];
      const incoming = row?.revision ?? 0;
      if (incoming <= revision || (importing && incoming === 0)) return;
      const next = validate(row ? JSON.parse(row.value) : initial);
      // Revision zero is an optional installation seed, not a user save.
      if (incoming === 0) {
        let saved;
        try {
          saved = legacy(next);
        } catch {
          /* Ignore inaccessible or corrupt browser data. */
        }
        if (saved) {
          importing = true;
          // A competing import or explicit save cannot be overwritten.
          ui.db
            .execute('save', { value: JSON.stringify(saved), expected: 0 })
            .then(() => ui.db.query('config'))
            .then(accept)
            .catch(stop);
          return;
        }
      }
      config = next;
      revision = incoming;
      if (!editing && !busy) paint();
    }
    function paint(force = false) {
      if (!alive()) {
        stop();
        return;
      }
      if (editing || !config) return;
      try {
        const c = controls(d);
        const manage = fields.querySelector('.runtime-mcp-manage');
        if (manage) {
          const count = manage.textContent.trim().match(/^(\d+) enabled$/)?.[1];
          if (count !== manage.dataset.tsmCount) {
            if (count) manage.dataset.tsmCount = count;
            else delete manage.dataset.tsmCount;
          }
        }
        const state = {
          config,
          current: c.current,
          efforts: c.efforts,
          speeds: c.speeds,
          locked: c.locked,
          busy,
          full: full || c.fixed || c.provider.selectedIndex < 0,
          error,
          notice: busy
            ? 'Switching…'
            : c.missing
              ? 'Not listed. Switching away may be permanent.'
              : '',
          match: c.current.listed ? config.presets.findIndex((p) => same(p, c.current)) : -1,
          unavailable: config.presets.map((p) => c.provider.selectedIndex < 0 || c.unavailable(p)),
        };
        const snapshot = JSON.stringify(state);
        if (!force && snapshot === last) return;
        render(root, state, act);
        last = snapshot;
        d.classList.toggle('tsm-simple', !state.full);
        const next = state.full ? original : 'Model';
        if (title.textContent !== next) title.textContent = next;
      } catch {
        stop();
      }
    }
    function schedule() {
      if (busy || editing || signal.aborted || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        paint();
      });
    }
    async function act(action, arg) {
      if (!alive() || busy) return;
      error = '';
      if (action === 'editing') {
        editing = arg;
        if (editing) draftRevision = revision;
        d.classList.toggle('tsm-edit', editing);
        d.scrollTop = 0;
        return;
      }
      if (action === 'cancel') {
        paint(true);
        return;
      }
      if (action === 'full') {
        full = arg;
        d.scrollTop = 0;
        paint(true);
        return;
      }
      if (action === 'save') {
        busy = true;
        d.classList.add('tsm-applying');
        root.inert = true;
        try {
          const next = validate(arg);
          const value = JSON.stringify(next);
          const { changes } = await ui.db.execute('save', { value, expected: draftRevision });
          if (changes === 0) {
            error = 'Shortcuts changed elsewhere. Not saved.';
            accept(await ui.db.query('config'));
          } else {
            accept({ rows: [{ value, revision: draftRevision + 1 }] });
          }
        } catch {
          error = 'Save not confirmed. Reopen to check.';
        } finally {
          root.inert = false;
          busy = false;
          if (alive()) {
            d.classList.remove('tsm-applying');
            paint(true);
          }
        }
        return;
      }
      if (!['pick', 'effort', 'speed'].includes(action)) return;
      if (action === 'pick' && !config.presets[arg]) return;
      busy = true;
      d.classList.add('tsm-applying');
      const focus = root.contains(document.activeElement) ? document.activeElement : null;
      const hint = focus?.getAttribute('aria-label') || focus?.textContent;
      const pending = setTimeout(() => paint(true), 150);
      try {
        await apply(d, alive, action, action === 'pick' ? config.presets[arg] : arg);
      } catch (e) {
        error = e.message;
        full = true;
      } finally {
        clearTimeout(pending);
        busy = false;
        d.classList.remove('tsm-applying');
        paint(true);
        if (focus && alive() && !root.contains(document.activeElement)) {
          const buttons = [...root.querySelectorAll('button:not(:disabled)')];
          (
            buttons.find((b) => (b.getAttribute('aria-label') || b.textContent) === hint) ||
            buttons[0]
          )?.focus({ preventScroll: true });
        }
      }
    }
    try {
      const { chip } = controls(d);
      fields.before(root);
      active = { id, d, stop };
      // A drag from a text field to the backdrop synthesizes a click on the
      // dialog itself. Only a press AND release outside should dismiss it.
      let backdropDown = false;
      function outside(e) {
        if (e.target !== d) return false;
        const rect = d.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX >= rect.right ||
          e.clientY < rect.top ||
          e.clientY >= rect.bottom
        );
      }
      d.addEventListener(
        'pointerdown',
        (e) => {
          backdropDown = outside(e);
        },
        { capture: true, signal },
      );
      d.addEventListener(
        'pointercancel',
        () => {
          backdropDown = false;
        },
        { capture: true, signal },
      );
      d.addEventListener(
        'click',
        (e) => {
          const dismiss = backdropDown && outside(e);
          backdropDown = false;
          if (e.target === d && !dismiss) e.stopImmediatePropagation();
        },
        { capture: true, signal },
      );
      for (const type of ['click', 'cancel', 'keydown'])
        d.addEventListener(
          type,
          (e) => {
            if (busy && (type !== 'click' || e.isTrusted)) {
              e.preventDefault();
              e.stopImmediatePropagation();
            }
          },
          { capture: true, signal },
        );
      d.addEventListener('close', stop, { signal });
      d.addEventListener('change', schedule, { signal });
      d.addEventListener('click', schedule, { signal });
      const unsubscribe = ui.db.watch(
        'config',
        {},
        (result) => {
          try {
            accept(result);
          } catch {
            stop();
          }
        },
        stop,
      );
      signal.addEventListener('abort', unsubscribe, { once: true });
      for (const el of [fields, chip])
        observer.observe(el, {
          subtree: true,
          attributes: true,
          childList: true,
          characterData: true,
        });
      observer.observe(d.parentNode, { childList: true });
      observer.observe(d, { attributes: true, attributeFilter: ['open'] });
      paint(true);
    } catch {
      stop();
    }
  }
  document.addEventListener(
    'toggle',
    (e) => {
      if (e.target.matches?.(selector)) mount(e.target);
    },
    true,
  );
  // Older WebKit doesn't emit dialog toggle. Watch only during lazy opening.
  document.addEventListener(
    'click',
    (e) => {
      const trigger = e.target.closest?.('[data-chip="model"] button[aria-controls]');
      if (!trigger || trigger.getAttribute('aria-expanded') === 'true') return;
      const parent = trigger.closest('header') || trigger.parentElement.parentElement.parentElement;
      const obs = new MutationObserver(() => {
        const d = document.getElementById(trigger.getAttribute('aria-controls'));
        if (d?.matches(selector)) {
          obs.disconnect();
          clearTimeout(timer);
          mount(d);
        }
      });
      const timer = setTimeout(() => obs.disconnect(), 8000);
      obs.observe(parent, { subtree: true, childList: true });
    },
    true,
  );
  mount(document.querySelector(selector));
}
