export function installFetch(mount, reduced, play, signal) {
  const rail = document.createElement('button');
  rail.type = 'button';
  rail.className = 'romeo-rail';
  rail.title = 'Double-tap to throw a tennis ball';
  rail.setAttribute('aria-label', 'Play fetch with Romeo');
  mount.append(rail);
  let busy = false;
  let lastTap = -Infinity,
    lastX = 0;
  function motion() {
    rail.hidden = reduced.matches || busy;
    if (rail.hidden) lastTap = -Infinity;
  }
  motion();
  reduced.addEventListener('change', motion, { signal });
  rail.addEventListener(
    'click',
    (e) => {
      // Native keyboard and assistive activation throw without aiming.
      if (e.detail === 0) {
        lastTap = -Infinity;
        play();
        return;
      }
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
    setBusy(value) {
      busy = value;
      motion();
    },
    reset() {
      lastTap = -Infinity;
    },
  };
}
