// The installed web host has no runtime extension API. Keep this version-specific
// bridge separate. Never infer a value from the header's shortened model label.
const field = (dialog, selector) => {
  const items = dialog.querySelectorAll(selector);
  if (items.length !== 1) throw Error('Unexpected runtime controls');
  return items[0];
};
const has = (select, id) => Array.from(select.options).some((o) => o.value === id && !o.disabled);
export const same = (a, b) => ['provider', 'model', 'effort', 'speed'].every((k) => a[k] === b[k]);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export function controls(panel) {
  const fields = field(panel, '.runtime-popover-fields');
  const select = (name) => field(fields, `select[aria-label="${name}"]`);
  const provider = select('Provider'),
    model = select('Runtime model'),
    effort = select('Reasoning effort');
  const chip = field(
    document,
    `[data-chip="model"] button[aria-controls="${CSS.escape(panel.id)}"]`,
  );
  const radios = Array.from(fields.querySelectorAll('.speed-option input[type=radio]'));
  const fast = fields.querySelector('.runtime-popover-fast-toggle');
  if ((radios.length && fast) || (radios.length && !radios.some((r) => r.checked)))
    throw Error('Unknown speed selector');
  const options = radios.map((r) => ({
    value: r.closest('[data-speed]').dataset.speed,
    label: r.getAttribute('aria-label'),
    button: r,
  }));
  if (fast)
    options.push(
      { value: '', label: 'Standard', button: fast },
      {
        value: 'priority',
        label: fast.getAttribute('aria-label').replace(/ mode$/i, ''),
        button: fast,
      },
    );
  const speed = fast
    ? fast.getAttribute('aria-checked') === 'true'
      ? 'priority'
      : ''
    : options.find((x) => x.button.checked)?.value || '';
  const fixed = !options.length && !!chip.querySelector('.runtime-speed-badge');
  const listed = !!(
    provider.value &&
    model.value &&
    provider.selectedIndex >= 0 &&
    model.selectedIndex >= 0 &&
    !fixed &&
    chip.getAttribute('aria-busy') !== 'true'
  );
  const current = {
    provider: provider.value,
    model: model.value,
    effort: effort.value,
    speed,
    label:
      chip.querySelector('.chip-label')?.textContent.trim() ||
      model.selectedOptions[0]?.label ||
      'Auto',
    providerLabel: provider.selectedOptions[0]?.label || '',
    listed,
  };
  return {
    provider,
    model,
    effort,
    options,
    chip,
    current,
    fixed,
    locked: provider.disabled || model.disabled,
    missing: provider.selectedIndex < 0 || model.selectedIndex < 0,
    speeds: options.map(({ value, label }) => ({ value, label })),
    efforts: Array.from(effort.options)
      .filter((o) => !o.disabled)
      .map((o) => ({ value: o.value, label: o.value ? o.label : 'Auto' })),
    unavailable: (p) =>
      provider.selectedIndex < 0 ||
      (model.selectedIndex < 0 && !(provider.value === p.provider && has(model, p.model))) ||
      !has(provider, p.provider) ||
      (provider.value === p.provider && model.options.length > 1 && !has(model, p.model)) ||
      (provider.value === p.provider &&
        model.value === p.model &&
        (!has(effort, p.effort) || (!!p.speed && !options.some((x) => x.value === p.speed)))),
  };
}
function set(select, value) {
  if (select.disabled || !has(select, value)) throw Error('Choice unavailable');
  if (select.value === value && select.selectedIndex >= 0) return;
  select.value = value;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}
function tier(c, value) {
  if (c.fixed) throw Error('Fixed speed');
  if (c.current.speed === value) return;
  const target = c.options.find((o) => o.value === value);
  if (!target || target.button.disabled) throw Error('Speed unavailable');
  target.button.click();
}
// A preset is always an explicit user action. The dialog stays modal from
// the first write through readback, including any recovery after a timeout.
export async function apply(panel, alive, action, value) {
  function read() {
    if (!alive() || !panel.matches(':modal')) throw Error('Chat changed');
    const c = controls(panel);
    if (c.locked && action !== 'effort') throw Error('Runtime locked');
    return c;
  }
  const before = read();
  if (action === 'effort') {
    set(before.effort, value);
    await pause(0);
    if (read().effort.value !== value) throw Error('Check effort in Full picker.');
    return;
  }
  if (action === 'speed') {
    tier(before, value);
    await pause(0);
    if (read().current.speed !== value) throw Error('Check speed in Full picker.');
    return;
  }
  if (action !== 'pick' || before.unavailable(value) || before.fixed)
    throw Error('Preset unavailable.');
  if (same(before.current, value)) return;
  async function change(target) {
    const start = read();
    if (
      start.current.speed &&
      (start.current.model !== target.model || start.current.provider !== target.provider)
    ) {
      tier(start, '');
      await pause(0);
      if (read().current.speed) throw Error('Speed unchanged');
    }
    set(read().provider, target.provider);
    await pause(0);
    // Core allows 15 seconds for discovery. Never abort an uncached CLI
    // catalog just because launching its provider is slow.
    const until = performance.now() + 17000;
    let loading = false;
    for (;;) {
      const c = read();
      if (c.provider.value !== target.provider) throw Error('Provider changed');
      if (has(c.model, target.model) && c.chip.getAttribute('aria-busy') !== 'true') break;
      if (loading && c.chip.getAttribute('aria-busy') !== 'true')
        throw Error('Missing catalog entry');
      loading = c.chip.getAttribute('aria-busy') === 'true';
      if (performance.now() > until) throw Error('Model unavailable');
      await pause(40);
    }
    set(read().model, target.model);
    await pause(0);
    const verify = () => {
      const c = read();
      if (c.model.value !== target.model || c.provider.value !== target.provider || c.missing)
        throw Error('Selection changed');
      return c;
    };
    set(verify().effort, target.effort);
    await pause(0);
    tier(verify(), target.speed);
    await pause(0);
    if (!same(verify().current, target)) throw Error('Preset did not apply');
  }
  try {
    await change(value);
  } catch {
    if (!alive()) return;
    if (!before.missing) {
      let restored = false;
      try {
        await change(before.current);
        restored = true;
      } catch {}
      if (restored) throw Error('Preset unavailable. Previous selection restored.');
    }
    throw Error('Could not restore the previous selection. Check the runtime before sending.');
  }
}
