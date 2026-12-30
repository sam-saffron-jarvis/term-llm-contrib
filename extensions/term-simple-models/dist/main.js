import { render, disposePicker, sameConfig } from './picker.js';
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
    if (rows.some((r) => sameConfig(p, r) || r.name.toLowerCase() === p.name.toLowerCase()))
      throw Error('Duplicate shortcut');
    rows.push(p);
  }
  return { names, effort, speed, presets: rows };
}
export function activate(ui) {
  const baseKey = 'term-simple-models:v1:' + ui.getContext().prefix;
  // Read-only migration. A saved server row always wins.
  const key = defaults.profile ? `${baseKey}:${defaults.profile}` : baseKey;
  // On older hosts leave the native picker alone.
  if (!ui.runtime?.registerPicker) return;
  ui.runtime.registerPicker(({ element, showDefault }) => {
    const root = document.createElement('div');
    root.className = 'tsm-root';
    root.textContent = 'Loading shortcuts…';
    element.append(root);
    let disposed = false,
      editing = false,
      busy = false,
      importing = false;
    let config,
      revision = -1,
      draftRevision,
      error = '';
    // Keep focus on the selected shortcut while discovery is pending. Block
    // keyboard activation too, but leave the host's Escape/close behavior alone.
    root.addEventListener(
      'click',
      (event) => {
        if (busy) event.stopImmediatePropagation();
      },
      true,
    );
    function fallback() {
      if (!disposed) showDefault();
    }
    function legacy(seed) {
      const saved = localStorage.getItem(key);
      if (saved !== null) return validate(JSON.parse(saved));
      const previous = key !== baseKey && localStorage.getItem(baseKey);
      if (previous) return { ...validate(JSON.parse(previous)), presets: seed.presets };
      return null;
    }
    function accept({ rows }) {
      if (disposed) return;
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
            .catch(fallback);
          return;
        }
      }
      config = next;
      revision = incoming;
      paint();
    }

    function paint() {
      if (disposed || editing || busy || !config) return;
      const snap = ui.runtime.current();
      const current = { ...snap, label: snap.modelName, listed: snap.listed && !snap.fixedSpeed };
      const unlisted = !snap.pending && !snap.listed && !!snap.model;
      render(
        root,
        {
          config,
          current,
          error,
          locked: snap.locked,
          match: current.listed ? config.presets.findIndex((p) => sameConfig(p, current)) : -1,
          efforts: snap.efforts.map((value) => ({ value, label: value || 'Auto' })),
          speeds: snap.speeds.map(({ id, name }) => ({ value: id, label: name })),
          notice: unlisted ? 'Not listed. Switching away may be permanent.' : '',
          // The API only knows the current model's capabilities. Other targets
          // are validated by set() before it changes the selection.
          unavailable: config.presets.map(
            (p) =>
              (unlisted && p.provider !== snap.provider) ||
              (p.provider === snap.provider && p.model === snap.model && snap.fixedSpeed),
          ),
        },
        act,
      );
    }

    async function save(draft) {
      const value = JSON.stringify(validate(draft));
      const { changes } = await ui.db.execute('save', { value, expected: draftRevision });
      if (!changes) {
        error = 'Shortcuts changed elsewhere. Not saved.';
        accept(await ui.db.query('config'));
      } else {
        accept({ rows: [{ value, revision: draftRevision + 1 }] });
      }
    }

    async function act(action, arg) {
      if (disposed || busy) return;
      error = '';
      if (action === 'editing') {
        editing = arg;
        if (editing) draftRevision = revision;
        return;
      }
      if (action === 'cancel') return paint();
      if (action === 'full') return showDefault();
      busy = true;
      root.classList.add('tsm-applying');
      root.setAttribute('aria-busy', 'true');
      try {
        if (action === 'save') {
          root.inert = true;
          await save(arg);
        } else if (action === 'pick') {
          const { provider, model, effort, speed } = config.presets[arg];
          await ui.runtime.set({ provider, model, effort, speed });
        } else if (action === 'effort' || action === 'speed') {
          await ui.runtime.set({ [action]: arg });
        }
      } catch (e) {
        error =
          action === 'save'
            ? 'Save not confirmed. Reopen to check.'
            : e.code === 'locked'
              ? 'Runtime is busy.'
              : e.code === 'superseded'
                ? 'Selection changed. Check the current model.'
                : 'Unavailable. Check Full picker.';
      } finally {
        busy = false;
        root.inert = false;
        root.classList.remove('tsm-applying');
        root.removeAttribute('aria-busy');
        paint();
      }
    }
    const stopRuntime = ui.runtime.onChange(paint);
    const stopConfig = ui.db.watch(
      'config',
      {},
      (result) => {
        try {
          accept(result);
        } catch {
          fallback();
        }
      },
      fallback,
    );
    return () => {
      disposed = true;
      stopRuntime();
      stopConfig();
      disposePicker(root);
    };
  });
}
