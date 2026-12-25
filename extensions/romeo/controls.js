const key = 'term-llm.romeo.v1';
const labels = {
  compact: 'Compact size',
  sound: 'Bark on nose pokes',
  ritual: 'Bedtime mischief',
  surprises: 'Dreams, visitors & welcomes',
};

export function installControls(mount, reduced, play, changed, signal) {
  const prefs = { compact: false, sound: true, ritual: false, surprises: true };
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    for (const name of Object.keys(prefs))
      if (typeof saved?.[name] === 'boolean') prefs[name] = saved[name];
  } catch {
    /* Memory only if storage is disabled. */
  }
  const rail = document.createElement('div');
  rail.className = 'romeo-rail';
  rail.title = 'Double-tap to throw a tennis ball';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'romeo-options';
  button.title = 'Romeo settings & fetch';
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-expanded', 'false');
  button.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <ellipse cx="4" cy="9" rx="2.3" ry="3"/><ellipse cx="9" cy="5" rx="2.4" ry="3.3"/>
    <ellipse cx="15" cy="5" rx="2.4" ry="3.3"/><ellipse cx="20" cy="9" rx="2.3" ry="3"/>
    <path d="M12 10C8 10 2 18 6 21C8 23 10 21 12 21S16 23 18 21C22 18 16 10 12 10Z"/></svg>`;
  const panel = document.createElement('div');
  panel.className = 'romeo-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', 'Romeo preferences');
  panel.innerHTML = `<button type="button">Play fetch</button>`;
  const fetch = panel.firstElementChild;
  let busy = false;
  function motion() {
    fetch.disabled = reduced.matches || busy;
    fetch.textContent = reduced.matches
      ? 'Fetch off · reduced motion'
      : busy
        ? 'Fetch paused'
        : 'Play fetch';
    rail.hidden = reduced.matches || busy;
  }
  motion();
  reduced.addEventListener('change', motion, { signal });
  for (const [name, text] of Object.entries(labels)) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = prefs[name];
    input.addEventListener(
      'change',
      () => {
        prefs[name] = input.checked;
        try {
          localStorage.setItem(key, JSON.stringify(prefs));
        } catch {
          /* Session only. */
        }
        changed(name);
      },
      { signal },
    );
    label.append(input, text);
    panel.append(label);
  }
  mount.append(rail, button, panel);
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  }
  button.addEventListener(
    'click',
    () => {
      if (!panel.hidden) return close();
      panel.hidden = false;
      button.setAttribute('aria-expanded', 'true');
    },
    { signal },
  );
  function outside(e) {
    if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) close();
  }
  document.addEventListener('pointerdown', outside, { signal, capture: true });
  document.addEventListener('focusin', outside, { signal });
  mount.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !panel.hidden) {
        e.stopPropagation();
        close();
        button.focus({ preventScroll: true });
      }
    },
    { signal },
  );
  fetch.addEventListener(
    'click',
    () => {
      close();
      button.focus({ preventScroll: true });
      play();
    },
    { signal },
  );
  let lastTap = -Infinity,
    lastX = 0;
  rail.addEventListener(
    'click',
    (e) => {
      const now = performance.now();
      if (now - lastTap < 420 && Math.abs(lastX - e.offsetX) < 28) {
        lastTap = -Infinity;
        play(e.offsetX);
      } else {
        lastTap = now;
        lastX = e.offsetX;
      }
    },
    { signal },
  );
  // Suppress pointer focus transfer, not the click or keyboard activation.
  mount.addEventListener(
    'pointerdown',
    (e) => {
      if (e.target === rail || e.target.closest('.romeo-pet')) e.preventDefault();
    },
    { signal },
  );
  return {
    prefs,
    setBusy(value) {
      busy = value;
      motion();
    },
    reset() {
      lastTap = -Infinity;
      close();
    },
  };
}
