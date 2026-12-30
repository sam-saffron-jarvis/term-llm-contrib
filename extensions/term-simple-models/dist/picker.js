const SVG_NS = 'http://www.w3.org/2000/svg';
const MAX_PRESETS = 5;
const MAX_NAME_LENGTH = 24;

const ICON_PATHS = Object.freeze({
  check: 'M4 12l5 5L20 6',
  sliders:
    'M3 6h5m4 0h9M3 18h10m4 0h4M8 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  plus: 'M12 5v14M5 12h14',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  back: 'M20 12H4m6 6-6-6 6-6',
  trash:
    'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3',
  standard: 'M8 5l7 7-7 7',
  fast: 'M4 5l7 7-7 7m9-14 7 7-7 7',
  ultra: 'M1 6l6 6-6 6m8-12 6 6-6 6m8-12 6 6-6 6',
});

const sessions = new WeakMap();
let uidCounter = 0;

function nextId(prefix) {
  uidCounter += 1;
  return `tsm-${prefix}-${uidCounter}`;
}

function getSession(root) {
  let session = sessions.get(root);
  if (!session) {
    session = {
      state: null,
      act: null,
      editing: false,
      draft: null,
      localError: '',

      pendingFocus: null,
      pendingSelect: false,
      lastRail: Object.create(null),
    };
    sessions.set(root, session);
  }
  return session;
}

function normalizePreset(preset) {
  return {
    name: String(preset?.name ?? ''),
    provider: String(preset?.provider ?? ''),
    model: String(preset?.model ?? ''),
    effort: String(preset?.effort ?? ''),
    speed: String(preset?.speed ?? ''),
  };
}

function cloneConfig(config) {
  const presets = Array.isArray(config?.presets)
    ? config.presets.slice(0, MAX_PRESETS).map(normalizePreset)
    : [];
  return {
    presets,
    names: Boolean(config?.names),
    effort: Boolean(config?.effort),
    speed: Boolean(config?.speed),
  };
}

function normalizeChoices(list) {
  if (!Array.isArray(list)) return [];
  return list.map((item) => ({
    value: String(item?.value ?? ''),
    label: String(item?.label ?? item?.value ?? ''),
  }));
}

function normalizeState(raw) {
  const config = cloneConfig(raw?.config);
  const current = {
    provider: String(raw?.current?.provider ?? ''),
    model: String(raw?.current?.model ?? ''),
    effort: String(raw?.current?.effort ?? ''),
    speed: String(raw?.current?.speed ?? ''),
    label: String(raw?.current?.label ?? ''),
    providerLabel: String(raw?.current?.providerLabel ?? ''),
    listed: Boolean(raw?.current?.listed),
  };
  const efforts = normalizeChoices(raw?.efforts);
  const speeds = normalizeChoices(raw?.speeds);
  const rawMatch = typeof raw?.match === 'number' && Number.isInteger(raw.match) ? raw.match : -1;
  const match = rawMatch >= 0 && rawMatch < config.presets.length ? rawMatch : -1;
  const unavailable = config.presets.map((_, i) => Boolean(raw?.unavailable?.[i]));
  return {
    config,
    current,
    efforts,
    speeds,
    locked: Boolean(raw?.locked),
    busy: Boolean(raw?.busy),
    full: Boolean(raw?.full),
    error: String(raw?.error ?? '').trim(),
    notice: String(raw?.notice ?? '').trim(),
    match,
    unavailable,
  };
}

function configKey(item) {
  return `${item.provider}\0${item.model}\0${item.effort}\0${item.speed}`;
}

function sameConfig(a, b) {
  return (
    a.provider === b.provider && a.model === b.model && a.effort === b.effort && a.speed === b.speed
  );
}

function hasDuplicateConfig(presets, target, skipIndex = -1) {
  return presets.some((preset, index) => index !== skipIndex && sameConfig(preset, target));
}

function canUseCurrent(current) {
  return Boolean(current.listed && current.provider && current.model);
}

function formatEffortLabel(value, efforts) {
  const found = efforts.find((choice) => choice.value === value);
  if (found && found.label) return found.label;
  return value || 'Auto';
}

function formatSpeedLabel(value, speeds) {
  const found = speeds.find((choice) => choice.value === value);
  if (found && found.label) return found.label;
  if (value === 'priority') return 'Fast';
  if (value === 'ultrafast') return 'Ultrafast';
  return value || 'Standard';
}

function speedIconName(value) {
  if (value === 'ultrafast') return 'ultra';
  if (value === 'priority') return 'fast';
  if (value === '') return 'standard';
  return 'fast';
}

function createIcon(name, className = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', className ? `tsm-icon ${className}` : 'tsm-icon');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', ICON_PATHS[name] || '');
  svg.appendChild(path);
  return svg;
}

function createEl(tag, props = null, children = null) {
  const node = document.createElement(tag);
  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === undefined || value === null || value === false) continue;
      if (key === 'className') {
        node.className = value;
      } else if (key === 'text') {
        node.textContent = value;
      } else if (key === 'dataset') {
        for (const [dk, dv] of Object.entries(value)) {
          if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
        }
      } else if (key === 'style') {
        for (const [sk, sv] of Object.entries(value)) {
          if (sv !== undefined && sv !== null) node.style.setProperty(sk, String(sv));
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (key === 'disabled' || key === 'checked') {
        node[key] = Boolean(value);
      } else if (key === 'value') {
        node.value = String(value);
      } else if (value === true) {
        node.setAttribute(key, '');
      } else {
        node.setAttribute(key, String(value));
      }
    }
  }
  if (children !== null && children !== undefined) {
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child === null || child === undefined || child === false) continue;
      if (typeof child === 'string') {
        node.appendChild(document.createTextNode(child));
      } else {
        node.appendChild(child);
      }
    }
  }
  return node;
}

function captureFocus(root) {
  const active = document.activeElement;
  if (!active || !root.contains(active)) return null;
  const key = active.dataset?.tsmFocus;
  if (!key) return null;
  const info = { key, start: null, end: null };
  if (active.tagName === 'INPUT' && active.type === 'text') {
    info.start = active.selectionStart;
    info.end = active.selectionEnd;
  }
  return info;
}

function findFocusTarget(root, key) {
  if (!key) return null;
  const candidates = root.querySelectorAll('[data-tsm-focus]');
  for (const node of candidates) {
    if (node.dataset.tsmFocus === key) return node;
  }
  return null;
}

function restoreFocus(root, target, selectAll = false) {
  if (!target || !target.key) return;
  const el = findFocusTarget(root, target.key);
  if (!el || el.disabled) return;
  el.focus({ preventScroll: true });
  if (el.tagName === 'INPUT' && el.type === 'text') {
    try {
      if (selectAll) {
        el.select();
      } else if (typeof target.start === 'number' && typeof target.end === 'number') {
        el.setSelectionRange(target.start, target.end);
      }
    } catch {
      // Ignore selection errors on unsupported inputs.
    }
  }
}

function attachRadioGroupKeys(group, buttons) {
  group.addEventListener('keydown', (event) => {
    const enabled = buttons.filter((btn) => !btn.disabled);
    if (enabled.length === 0) return;
    const currentIndex = enabled.indexOf(event.target);
    if (currentIndex < 0) return;

    let nextIndex = -1;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        nextIndex = (currentIndex + 1) % enabled.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (currentIndex - 1 + enabled.length) % enabled.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = enabled.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    const targetBtn = enabled[nextIndex];
    if (targetBtn && targetBtn !== event.target) {
      for (const item of enabled) item.tabIndex = item === targetBtn ? 0 : -1;
      targetBtn.focus();
    }
  });
}

function assignRovingTabIndex(buttons, checkedIndex) {
  let focusIndex = -1;
  if (checkedIndex >= 0 && checkedIndex < buttons.length && !buttons[checkedIndex].disabled) {
    focusIndex = checkedIndex;
  } else {
    focusIndex = buttons.findIndex((btn) => !btn.disabled);
  }
  buttons.forEach((btn, index) => {
    btn.tabIndex = index === focusIndex ? 0 : -1;
  });
}

function animateRailIfNeeded(rail, railKey, count, pos, session) {
  const prev = session.lastRail[railKey];
  session.lastRail[railKey] = { count, pos };
  if (!prev || prev.count !== count || prev.pos < 0 || pos < 0 || prev.pos === pos) {
    return;
  }
  rail.style.setProperty('--pos', String(prev.pos));
  // Trigger style recalc so the thumb slides smoothly across synchronous replacement.
  void rail.offsetWidth;
  rail.style.setProperty('--pos', String(pos));
}

function renderBanners(error, notice) {
  const nodes = [];
  if (error) {
    nodes.push(
      createEl('div', { className: 'tsm-banner tsm-banner-error', role: 'alert', text: error }),
    );
  }
  if (notice) {
    nodes.push(
      createEl('div', { className: 'tsm-banner tsm-banner-notice', role: 'status', text: notice }),
    );
  }
  return nodes;
}

function hasMultipleProviders(presets) {
  const set = new Set();
  for (const preset of presets) {
    if (preset.provider) set.add(preset.provider);
  }
  return set.size > 1;
}

function buildPresetMeta(presets, index, state) {
  const preset = presets[index];
  if (state.unavailable[index]) return `${preset.model} · Unavailable`;

  const sameModelDiffProvider = presets.some(
    (other, i) => i !== index && other.model === preset.model && other.provider !== preset.provider,
  );
  const sameModelSameProvider = presets.some(
    (other, i) => i !== index && other.model === preset.model && other.provider === preset.provider,
  );
  const multiProvider = hasMultipleProviders(presets);
  const parts = [];

  if (state.config.names) {
    if (sameModelDiffProvider && preset.provider) {
      parts.push(preset.model ? `${preset.provider} · ${preset.model}` : preset.provider);
    } else if (multiProvider && preset.provider && preset.model) {
      parts.push(`${preset.model} · ${preset.provider}`);
    } else if (preset.model) {
      parts.push(preset.model);
    } else if (preset.provider) {
      parts.push(preset.provider);
    }
  } else if (sameModelDiffProvider && preset.provider) {
    parts.push(preset.provider);
  }

  if (sameModelSameProvider) {
    parts.push(formatEffortLabel(preset.effort, state.efforts));
  }
  if (preset.speed) {
    parts.push(formatSpeedLabel(preset.speed, state.speeds));
  }

  return parts.join(' · ');
}

function buildPresetTitle(preset, state, unavailable) {
  const details = [
    preset.provider,
    preset.model,
    formatEffortLabel(preset.effort, state.efforts),
    preset.speed ? formatSpeedLabel(preset.speed, state.speeds) : '',
    unavailable ? 'Unavailable' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return details ? `${preset.name} — ${details}` : preset.name;
}

function buildCurrentSummary(current, efforts, speeds) {
  const modelText = current.label || current.model;
  const providerText = current.providerLabel || current.provider;
  const includeProvider =
    providerText && (!modelText || !modelText.toLowerCase().includes(providerText.toLowerCase()));
  return [
    includeProvider ? providerText : '',
    modelText,
    formatEffortLabel(current.effort, efforts),
    current.speed ? formatSpeedLabel(current.speed, speeds) : '',
  ]
    .filter(Boolean)
    .join(' · ');
}

function suggestPresetName(current, presets, efforts, speeds) {
  const baseRaw = (current.label || current.model || 'Shortcut').trim() || 'Shortcut';
  const base = baseRaw.slice(0, MAX_NAME_LENGTH).trim();
  const exists = (candidate) =>
    presets.some((p) => p.name.trim().toLowerCase() === candidate.toLowerCase());

  if (!exists(base)) return base;

  const hints = [];
  if (current.speed) hints.push(formatSpeedLabel(current.speed, speeds));
  if (current.effort) hints.push(formatEffortLabel(current.effort, efforts));
  if (current.providerLabel || current.provider) {
    hints.push(current.providerLabel || current.provider);
  }

  for (const hint of hints) {
    const suffix = ` ${hint}`;
    const candidate = `${base.slice(0, Math.max(1, MAX_NAME_LENGTH - suffix.length)).trim()}${suffix}`;
    if (!exists(candidate)) return candidate;
  }

  for (let n = 2; n <= 99; n += 1) {
    const suffix = ` ${n}`;
    const candidate = `${base.slice(0, Math.max(1, MAX_NAME_LENGTH - suffix.length)).trim()}${suffix}`;
    if (!exists(candidate)) return candidate;
  }
  return base;
}

// The probe is independent of the visible layout. It measures the widest
// label at selected weight, so choosing a different preset never changes fit.
function fitPresets(rail, session) {
  const probe = rail.querySelector('.tsm-measure');
  function fit() {
    const stacked = probe.getBoundingClientRect().width > rail.clientWidth - 6;
    rail.classList.toggle('tsm-stacked', stacked);
  }
  fit();
  const observer = new ResizeObserver(fit);
  observer.observe(rail);
  observer.observe(probe);
  session.fit = observer;
}

export function disposePicker(root) {
  sessions.get(root)?.fit?.disconnect();
}

function renderFullView(root, state, act) {
  const view = createEl('div', { className: 'tsm-view tsm-full-view' });

  const backBtn = createEl(
    'button',
    {
      type: 'button',
      className: 'tsm-btn tsm-btn-quiet tsm-simple-return',
      disabled: state.busy,
      dataset: { tsmFocus: 'full-return' },
      onClick: () => {
        if (state.busy) return;
        act('full', false);
      },
    },
    [createIcon('back'), createEl('span', { text: 'Simple picker' })],
  );

  view.append(backBtn, ...renderBanners(state.error, state.notice));
  return view;
}

function enterEditing(root, session, stageCurrent = false) {
  const state = session.state;
  const act = session.act;
  if (!state || !act || state.busy) return;

  const draft = cloneConfig(state.config);
  let focusKey = 'settings-cancel';
  let selectAll = false;

  if (
    stageCurrent &&
    canUseCurrent(state.current) &&
    draft.presets.length < MAX_PRESETS &&
    !hasDuplicateConfig(draft.presets, state.current)
  ) {
    const newIndex = draft.presets.length;
    draft.presets.push({
      name: suggestPresetName(state.current, draft.presets, state.efforts, state.speeds),
      provider: state.current.provider,
      model: state.current.model,
      effort: state.current.effort,
      speed: state.current.speed,
    });
    focusKey = `settings-name:${newIndex}`;
    selectAll = true;
  } else if (draft.presets.length > 0) {
    focusKey = null;
  } else if (canUseCurrent(state.current)) {
    focusKey = 'settings-add';
  }

  session.editing = true;
  session.draft = draft;
  session.localError = '';
  session.pendingFocus = { key: focusKey, start: null, end: null };
  session.pendingSelect = selectAll;

  act('editing', true);
  renderCurrent(root, session);
}

function renderSimpleView(root, session) {
  const state = session.state;
  const act = session.act;
  const presets = state.config.presets;
  const view = createEl('div', { className: 'tsm-view tsm-simple-view' });

  const editBtn = createEl(
    'button',
    {
      type: 'button',
      className: 'tsm-edit-btn',
      disabled: state.busy,
      title: 'Edit shortcuts',
      'aria-label': 'Edit shortcuts',
      dataset: { tsmFocus: 'edit-btn' },
      onClick: () => enterEditing(root, session, false),
    },
    createIcon('sliders'),
  );
  view.appendChild(editBtn);

  const banners = renderBanners(state.error, state.notice);
  if (banners.length) view.append(...banners);

  const animations = [];

  if (presets.length === 0) {
    const addable = canUseCurrent(state.current);
    const emptyBox = createEl('div', { className: 'tsm-empty' }, [
      createEl('p', {
        className: 'tsm-empty-text',
        text: addable
          ? 'No shortcuts yet. Save this chat’s current model for one-tap switching.'
          : 'No shortcuts yet. Pick an explicit model in Full picker to add it.',
      }),
      createEl(
        'button',
        {
          type: 'button',
          className: 'tsm-btn tsm-btn-action tsm-empty-add',
          disabled: state.busy || !addable,
          dataset: { tsmFocus: 'empty-add' },
          onClick: () => enterEditing(root, session, true),
        },
        [createIcon('plus'), createEl('span', { text: 'Add current' })],
      ),
    ]);
    view.appendChild(emptyBox);
  } else {
    const list = createEl('div', {
      className: 'tsm-rail tsm-models' + (state.match < 0 ? ' tsm-rail-empty' : ''),
      role: 'radiogroup',
      'aria-label': 'Model shortcuts',
      style: { '--n': presets.length, '--pos': state.match },
    });
    const buttons = presets.map((preset, index) => {
      const checked = index === state.match;
      const unavailable = Boolean(state.unavailable[index]);
      const disabled = state.busy || state.locked || unavailable;
      const meta = buildPresetMeta(presets, index, state);

      return createEl(
        'button',
        {
          type: 'button',
          role: 'radio',
          className: unavailable ? 'tsm-preset-item tsm-unavailable' : 'tsm-preset-item',
          'aria-label': `${preset.name} · ${buildPresetTitle(preset, state, unavailable)}`,
          'aria-checked': checked ? 'true' : 'false',
          disabled,
          title: buildPresetTitle(preset, state, unavailable),
          dataset: { tsmFocus: `preset:${index}`, tsmIndex: index },
          onClick: () => {
            if (disabled) return;
            session.pendingFocus = { key: `preset:${index}`, start: null, end: null };
            act('pick', index);
          },
        },
        [
          createEl('span', { className: 'tsm-preset-name', text: preset.name }),
          meta ? createEl('small', { className: 'tsm-preset-meta', text: meta }) : null,
          createIcon('check', 'tsm-preset-check'),
        ],
      );
    });

    assignRovingTabIndex(buttons, state.match);
    attachRadioGroupKeys(list, buttons);

    const measure = createEl(
      'div',
      { className: 'tsm-measure', 'aria-hidden': 'true' },
      presets.map((p) => createEl('span', { dataset: { label: p.name } })),
    );
    list.append(...buttons, createEl('div', { className: 'tsm-measure-clip' }, measure));
    view.appendChild(list);
    animations.push(() => {
      fitPresets(list, session);
      animateRailIfNeeded(list, 'presets', presets.length, state.match, session);
    });
  }

  const selected = presets[state.match];
  if (!selected || state.config.names) {
    const model = selected?.model || state.current.label || state.current.model || 'Auto';
    const provider = selected?.provider || state.current.provider;
    view.appendChild(
      createEl('div', {
        className: selected ? 'tsm-route' : 'tsm-route tsm-current-row',
        text: [model, provider, !selected && 'This chat'].filter(Boolean).join(' · '),
      }),
    );
  }

  // Effort section (explicit effort stays enabled when locked; disabled only when busy)
  if (state.config.effort && state.efforts.length > 0) {
    const headingId = nextId('effort');
    const activeIdx = state.efforts.findIndex((choice) => choice.value === state.current.effort);
    const useGrid = state.efforts.length >= 6;
    const cols = useGrid ? Math.min(4, Math.ceil(state.efforts.length / 2)) : state.efforts.length;

    const group = createEl('div', {
      className: [
        'tsm-rail',
        'tsm-effort',
        useGrid ? 'tsm-rail-grid' : '',
        !useGrid && activeIdx < 0 ? 'tsm-rail-empty' : '',
      ]
        .filter(Boolean)
        .join(' '),
      role: 'radiogroup',
      'aria-labelledby': headingId,
      style: useGrid ? { '--cols': cols } : { '--n': state.efforts.length, '--pos': activeIdx },
    });

    const buttons = state.efforts.map((choice, index) => {
      const checked = index === activeIdx;
      const disabled = state.busy;
      return createEl(
        'button',
        {
          type: 'button',
          role: 'radio',
          'aria-checked': checked ? 'true' : 'false',
          disabled,
          title: choice.label,
          dataset: { tsmFocus: `effort:${choice.value}`, tsmValue: choice.value },
          onClick: () => {
            if (disabled) return;
            session.pendingFocus = { key: `effort:${choice.value}`, start: null, end: null };
            act('effort', choice.value);
          },
        },
        createEl('span', { className: 'tsm-choice-label', text: choice.label }),
      );
    });

    assignRovingTabIndex(buttons, activeIdx);
    attachRadioGroupKeys(group, buttons);

    group.append(...buttons);

    const section = createEl('section', { className: 'tsm-part' }, [
      createEl('div', { className: 'tsm-line' }, [
        createEl('h2', { id: headingId, className: 'tsm-section-title', text: 'Effort' }),
      ]),
      group,
    ]);
    view.appendChild(section);

    if (!useGrid) {
      animations.push(() =>
        animateRailIfNeeded(group, 'effort', state.efforts.length, activeIdx, session),
      );
    } else {
      delete session.lastRail.effort;
    }
  } else {
    delete session.lastRail.effort;
  }

  // Speed section (disabled when busy or locked; minimal notice when speed raised)
  const speedRaised = Boolean(state.current.speed);
  if (state.config.speed && state.speeds.length > 0) {
    const headingId = nextId('speed');
    const activeIdx = state.speeds.findIndex((choice) => choice.value === state.current.speed);
    const useGrid = state.speeds.length >= 5;
    const cols = useGrid ? Math.min(3, Math.ceil(state.speeds.length / 2)) : state.speeds.length;

    const group = createEl('div', {
      className: [
        'tsm-rail',
        'tsm-speed',
        useGrid ? 'tsm-rail-grid' : '',
        !useGrid && activeIdx < 0 ? 'tsm-rail-empty' : '',
      ]
        .filter(Boolean)
        .join(' '),
      role: 'radiogroup',
      'aria-labelledby': headingId,
      style: useGrid ? { '--cols': cols } : { '--n': state.speeds.length, '--pos': activeIdx },
    });

    const buttons = state.speeds.map((choice, index) => {
      const checked = index === activeIdx;
      const disabled = state.busy || state.locked;
      return createEl(
        'button',
        {
          type: 'button',
          role: 'radio',
          'aria-checked': checked ? 'true' : 'false',
          disabled,
          title: choice.label,
          dataset: { tsmFocus: `speed:${choice.value}`, tsmValue: choice.value },
          onClick: () => {
            if (disabled) return;
            session.pendingFocus = { key: `speed:${choice.value}`, start: null, end: null };
            act('speed', choice.value);
          },
        },
        [
          createIcon(speedIconName(choice.value), 'tsm-speed-icon'),
          createEl('span', { className: 'tsm-choice-label', text: choice.label }),
        ],
      );
    });

    assignRovingTabIndex(buttons, activeIdx);
    attachRadioGroupKeys(group, buttons);

    group.append(...buttons);

    const section = createEl('section', { className: 'tsm-part' }, [
      createEl('div', { className: 'tsm-line' }, [
        createEl('h2', { id: headingId, className: 'tsm-section-title', text: 'Speed' }),
        speedRaised
          ? createEl('span', { className: 'tsm-badge', text: 'Uses more of your plan' })
          : null,
      ]),
      group,
    ]);
    view.appendChild(section);

    if (!useGrid) {
      animations.push(() =>
        animateRailIfNeeded(group, 'speed', state.speeds.length, activeIdx, session),
      );
    } else {
      delete session.lastRail.speed;
    }
  } else {
    delete session.lastRail.speed;
    if (speedRaised) {
      const label = formatSpeedLabel(state.current.speed, state.speeds);
      view.appendChild(
        createEl('div', {
          className: 'tsm-banner tsm-banner-warn',
          role: 'status',
          text: `${label} · Uses more of your plan`,
        }),
      );
    }
  }

  const footer = createEl('div', { className: 'tsm-bar' }, [
    createEl(
      'button',
      {
        type: 'button',
        className: 'tsm-btn tsm-btn-quiet',
        disabled: state.busy,
        dataset: { tsmFocus: 'full-toggle' },
        onClick: () => {
          if (state.busy) return;
          act('full', true);
        },
      },
      [createEl('span', { text: 'Full picker' }), createIcon('arrow')],
    ),
  ]);
  view.appendChild(footer);

  return { view, animations };
}

function exitEditing(root, session, action, payload) {
  const act = session.act;

  session.editing = false;
  session.draft = null;
  session.localError = '';
  session.pendingFocus = { key: 'edit-btn', start: null, end: null };
  session.pendingSelect = false;

  act('editing', false);
  if (action === 'save') {
    act('save', payload);
  } else {
    act('cancel');
  }
}

function saveDraft(root, session) {
  const draft = session.draft;
  if (!draft || session.state?.busy) return;

  const seenNames = new Set();
  const seenConfigs = new Set();
  const cleanedPresets = [];

  for (let i = 0; i < draft.presets.length; i += 1) {
    const preset = draft.presets[i];
    const trimmed = preset.name.replace(/[\u0000-\u001f]/g, '').trim();
    if (!trimmed) {
      session.localError = 'Enter a name for every shortcut.';
      session.pendingFocus = { key: `settings-name:${i}`, start: 0, end: 0 };
      renderCurrent(root, session);
      return;
    }
    const lower = trimmed.toLowerCase();
    if (seenNames.has(lower)) {
      session.localError = 'Choose a unique name for each shortcut.';
      session.pendingFocus = { key: `settings-name:${i}`, start: 0, end: trimmed.length };
      session.pendingSelect = true;
      renderCurrent(root, session);
      return;
    }
    seenNames.add(lower);

    const normalized = {
      name: trimmed,
      provider: preset.provider,
      model: preset.model,
      effort: preset.effort,
      speed: preset.speed,
    };
    const key = configKey(normalized);
    if (seenConfigs.has(key)) {
      session.localError = 'Remove duplicate shortcut configurations before saving.';
      session.pendingFocus = { key: `settings-name:${i}`, start: null, end: null };
      renderCurrent(root, session);
      return;
    }
    seenConfigs.add(key);
    cleanedPresets.push(normalized);
  }

  const nextConfig = {
    presets: cleanedPresets.slice(0, MAX_PRESETS),
    names: Boolean(draft.names),
    effort: Boolean(draft.effort),
    speed: Boolean(draft.speed),
  };

  exitEditing(root, session, 'save', nextConfig);
}

function renderSettingsView(root, session) {
  const state = session.state;
  const draft = session.draft;
  const busy = state.busy;
  const current = state.current;
  const currentAvailable = canUseCurrent(current);

  const unavailableKeys = new Set();
  state.config.presets.forEach((preset, index) => {
    if (state.unavailable[index]) {
      unavailableKeys.add(configKey(preset));
    }
  });

  const view = createEl('div', {
    className: 'tsm-view tsm-settings-view',
    onKeyDown: (event) => {
      if (event.key === 'Escape' && !busy) {
        event.preventDefault();
        event.stopPropagation();
        exitEditing(root, session, 'cancel');
      }
    },
  });

  // Display and behavior toggles
  const toggleItems = [
    ['names', 'Model names'],
    ['effort', 'Effort'],
    ['speed', 'Speed'],
  ];

  const togglesBlock = createEl(
    'div',
    { className: 'tsm-block' },
    toggleItems.map(([key, label]) =>
      createEl(
        'button',
        {
          type: 'button',
          role: 'switch',
          className: 'tsm-toggle',
          'aria-checked': draft[key] ? 'true' : 'false',
          disabled: busy,
          dataset: { tsmFocus: `settings-toggle:${key}` },
          onClick: () => {
            if (busy) return;
            draft[key] = !draft[key];
            session.pendingFocus = { key: `settings-toggle:${key}`, start: null, end: null };
            renderCurrent(root, session);
          },
        },
        [
          createEl('span', { text: label }),
          createEl('span', { className: 'tsm-switch', 'aria-hidden': 'true' }),
        ],
      ),
    ),
  );
  view.appendChild(togglesBlock);

  view.appendChild(
    createEl('div', { className: 'tsm-line tsm-settings-head' }, [
      createEl('h2', { className: 'tsm-settings-title', text: 'Edit shortcuts' }),
      createEl('small', {
        className: 'tsm-settings-count',
        text: `${draft.presets.length}/${MAX_PRESETS}`,
      }),
    ]),
  );

  const banners = renderBanners(session.localError || state.error, state.notice);
  if (banners.length) view.append(...banners);

  const listEl = createEl('div', { className: 'tsm-edit-list' });

  if (draft.presets.length === 0) {
    listEl.appendChild(
      createEl('p', {
        className: 'tsm-empty-inline',
        text: 'No shortcuts configured.',
      }),
    );
  } else {
    draft.presets.forEach((preset, index) => {
      const matchesCurrent = currentAvailable && sameConfig(preset, current);
      const duplicateWithOther =
        currentAvailable && hasDuplicateConfig(draft.presets, current, index);
      const canReplace = !busy && currentAvailable && !matchesCurrent && !duplicateWithOther;
      const isUnavailable = unavailableKeys.has(configKey(preset));

      const nameInput = createEl('input', {
        type: 'text',
        className: 'tsm-input',
        maxlength: MAX_NAME_LENGTH,
        autocomplete: 'off',
        spellcheck: 'false',
        placeholder: 'Shortcut name',
        'aria-label': `Shortcut ${index + 1} name`,
        value: preset.name,
        disabled: busy,
        dataset: { tsmFocus: `settings-name:${index}` },
        onInput: (event) => {
          preset.name = event.currentTarget.value;
          if (session.localError) {
            session.localError = '';
            const errBanner = view.querySelector('.tsm-banner-error');
            if (errBanner && !state.error) errBanner.remove();
          }
        },
        onKeyDown: (event) => {
          if (event.key === 'Enter' && !busy) {
            event.preventDefault();
            saveDraft(root, session);
          }
        },
      });

      const upBtn = createEl(
        'button',
        {
          type: 'button',
          className: 'tsm-icon-btn',
          disabled: busy || index === 0,
          title: 'Move up',
          'aria-label': `Move ${preset.name || `shortcut ${index + 1}`} up`,
          dataset: { tsmFocus: `settings-up:${index}` },
          onClick: () => {
            if (busy || index === 0) return;
            [draft.presets[index - 1], draft.presets[index]] = [
              draft.presets[index],
              draft.presets[index - 1],
            ];
            const nextIdx = index - 1;
            session.pendingFocus = {
              key: nextIdx > 0 ? `settings-up:${nextIdx}` : `settings-down:${nextIdx}`,
              start: null,
              end: null,
            };
            renderCurrent(root, session);
          },
        },
        createIcon('up'),
      );

      const downBtn = createEl(
        'button',
        {
          type: 'button',
          className: 'tsm-icon-btn',
          disabled: busy || index === draft.presets.length - 1,
          title: 'Move down',
          'aria-label': `Move ${preset.name || `shortcut ${index + 1}`} down`,
          dataset: { tsmFocus: `settings-down:${index}` },
          onClick: () => {
            if (busy || index >= draft.presets.length - 1) return;
            [draft.presets[index], draft.presets[index + 1]] = [
              draft.presets[index + 1],
              draft.presets[index],
            ];
            const nextIdx = index + 1;
            session.pendingFocus = {
              key:
                nextIdx < draft.presets.length - 1
                  ? `settings-down:${nextIdx}`
                  : `settings-up:${nextIdx}`,
              start: null,
              end: null,
            };
            renderCurrent(root, session);
          },
        },
        createIcon('down'),
      );

      const removeBtn = createEl(
        'button',
        {
          type: 'button',
          className: 'tsm-icon-btn tsm-btn-danger',
          disabled: busy,
          title: 'Remove shortcut',
          'aria-label': `Remove ${preset.name || `shortcut ${index + 1}`}`,
          dataset: { tsmFocus: `settings-remove:${index}` },
          onClick: () => {
            if (busy) return;
            draft.presets.splice(index, 1);
            session.localError = '';
            if (draft.presets.length > 0) {
              const targetIdx = Math.min(index, draft.presets.length - 1);
              session.pendingFocus = { key: `settings-name:${targetIdx}`, start: null, end: null };
            } else {
              session.pendingFocus = {
                key: currentAvailable ? 'settings-add' : 'settings-save',
                start: null,
                end: null,
              };
            }
            renderCurrent(root, session);
          },
        },
        createIcon('trash'),
      );

      const topRow = createEl('div', { className: 'tsm-edit-top' }, [
        nameInput,
        createEl('div', { className: 'tsm-edit-actions' }, [upBtn, downBtn, removeBtn]),
      ]);

      const detailText = [
        preset.provider,
        preset.model,
        formatEffortLabel(preset.effort, state.efforts),
        preset.speed ? formatSpeedLabel(preset.speed, state.speeds) : '',
        isUnavailable ? 'Unavailable' : '',
      ]
        .filter(Boolean)
        .join(' · ');

      let replaceControl = null;
      if (matchesCurrent) {
        replaceControl = createEl('span', { className: 'tsm-chip-tag', text: 'Current' });
      } else if (canReplace) {
        replaceControl = createEl('button', {
          type: 'button',
          className: 'tsm-btn tsm-btn-inline',
          disabled: busy,
          text: 'Use current',
          title: 'Replace with current model configuration',
          dataset: { tsmFocus: `settings-replace:${index}` },
          onClick: () => {
            if (busy) return;
            preset.provider = current.provider;
            preset.model = current.model;
            preset.effort = current.effort;
            preset.speed = current.speed;
            session.localError = '';
            session.pendingFocus = { key: `settings-name:${index}`, start: null, end: null };
            renderCurrent(root, session);
          },
        });
      }

      const metaRow = createEl('div', { className: 'tsm-edit-meta' }, [
        createEl('small', {
          className: isUnavailable ? 'tsm-edit-summary tsm-text-warn' : 'tsm-edit-summary',
          text: detailText,
          title: detailText,
        }),
        replaceControl,
      ]);

      listEl.appendChild(createEl('div', { className: 'tsm-edit-item' }, [topRow, metaRow]));
    });
  }

  view.appendChild(listEl);

  // Add current explicit native configuration
  const isDuplicateCurrent = currentAvailable && hasDuplicateConfig(draft.presets, current);
  if (draft.presets.length < MAX_PRESETS) {
    const canAddCurrent = !busy && currentAvailable && !isDuplicateCurrent;

    let addHint = '';
    if (!currentAvailable) {
      addHint = 'Select a model in Full picker, then add it here.';
    } else if (isDuplicateCurrent) {
      addHint = 'Current configuration is already in your shortcuts.';
    } else {
      const summary = buildCurrentSummary(current, state.efforts, state.speeds);
      addHint = summary
        ? `Current: ${summary}. Pick another model in Full picker to add it.`
        : 'Pick another model in Full picker to add it.';
    }

    const addSection = createEl('div', { className: 'tsm-add-section' }, [
      createEl(
        'button',
        {
          type: 'button',
          className: 'tsm-btn tsm-btn-action tsm-add-btn',
          disabled: !canAddCurrent,
          dataset: { tsmFocus: 'settings-add' },
          onClick: () => {
            if (!canAddCurrent) return;
            const newIndex = draft.presets.length;
            draft.presets.push({
              name: suggestPresetName(current, draft.presets, state.efforts, state.speeds),
              provider: current.provider,
              model: current.model,
              effort: current.effort,
              speed: current.speed,
            });
            session.localError = '';
            session.pendingFocus = { key: `settings-name:${newIndex}`, start: null, end: null };
            session.pendingSelect = true;
            renderCurrent(root, session);
          },
        },
        [createIcon('plus'), createEl('span', { text: 'Add current' })],
      ),
      createEl('p', { className: 'tsm-help', text: addHint }),
    ]);
    view.appendChild(addSection);
  }

  const footer = createEl('div', { className: 'tsm-bar tsm-settings-bar' }, [
    createEl('button', {
      type: 'button',
      className: 'tsm-btn tsm-btn-quiet',
      disabled: busy,
      text: 'Cancel',
      dataset: { tsmFocus: 'settings-cancel' },
      onClick: () => {
        if (busy) return;
        exitEditing(root, session, 'cancel');
      },
    }),
    createEl('button', {
      type: 'button',
      className: 'tsm-btn tsm-btn-primary',
      disabled: busy,
      text: 'Save',
      dataset: { tsmFocus: 'settings-save' },
      onClick: () => saveDraft(root, session),
    }),
  ]);
  view.appendChild(footer);

  return view;
}

function renderCurrent(root, session) {
  const captured = captureFocus(root);
  const pending = session.pendingFocus;
  const selectAll = session.pendingSelect;
  session.pendingFocus = null;
  session.pendingSelect = false;

  const state = session.state;
  const act = session.act;
  let node;
  let animations = [];

  if (state.full) {
    session.editing = false;
    session.draft = null;
    session.localError = '';
    node = renderFullView(root, state, act);
  } else if (session.editing && session.draft) {
    node = renderSettingsView(root, session);
  } else {
    const result = renderSimpleView(root, session);
    node = result.view;
    animations = result.animations;
  }

  disposePicker(root);
  root.replaceChildren(node);

  for (const run of animations) {
    run();
  }

  restoreFocus(root, pending || captured, Boolean(pending && selectAll));
}

export function render(root, state, act) {
  if (!root || typeof root.replaceChildren !== 'function') {
    throw new TypeError('render(root, state, act) requires a DOM container root');
  }
  const session = getSession(root);

  session.state = normalizeState(state);
  session.act = typeof act === 'function' ? act : () => {};
  renderCurrent(root, session);
}
