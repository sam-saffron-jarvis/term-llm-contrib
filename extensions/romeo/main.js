import { createLocomotion } from './locomotion.js';
import { installTouchZones } from './touch-zones.js';
import { createBarkPlayer } from './audio.js';
import { createBedtimeRoutine } from './bedtime.js';
import { artwork, props } from './art.js';
import { watchHost } from './host.js';
import { installControls } from './controls.js';
import { createScenes } from './scenes.js';

const reactions = { bark: 'Woof!', annoyed: 'Hey…', nose: '!', delighted: '♥' };
const descriptions = {
  dream: 'dreaming',
  peek: 'peeking out of bed',
  jump: 'welcoming you home',
  zoom: 'doing zoomies',
  watch: 'watching closely',
  stalk: 'stalking a visitor',
  leap: 'pouncing',
  miss: 'looking for his visitor',
  bow: 'ready to fetch',
  chase: 'chasing the ball',
  pick: 'picking up the ball',
  turn: 'turning around',
  sprint: 'sprinting',
  carry: 'bringing the ball back',
  keep: 'keeping the ball',
  drop: 'dropping the ball',
  paw: 'waiting for you',
  bury: 'burying a bone',
  dig: 'digging',
  sad: 'looking sorry',
  paper: 'delivering the paper',
  lost: 'sniffing for a connection',
  alert: 'perking up',
  happy: 'happy to see you',
  belly: 'sprawled on his back',
  scritch: 'enjoying a chin scratch',
  yawn: 'yawning',
  bedtime: 'doing his bedtime ritual',
  beg: 'sitting up with both paws raised',
  sit: 'sitting',
  flop: 'resting his chin on his paws',
  sleep: 'sleeping',
  delighted: 'loving his tummy scratches',
  nose: 'startled by a nose poke',
  bark: 'barking',
  annoyed: 'annoyed',
  walk: 'walking',
  sniff: 'sniffing',
};

function set(node, key, value) {
  if (node.dataset[key] !== value) node.dataset[key] = value;
}

export function activate(ui) {
  const pet = document.createElement('button');
  pet.type = 'button';
  pet.className = 'romeo-pet';
  pet.hidden = true;
  pet.setAttribute('aria-label', 'Wake Romeo');
  pet.title =
    'Tummy scratches: bliss. Head/back pats: friendly. Repeated nose pokes: less welcome!';
  pet.innerHTML = artwork;
  const mountParent = ui.mount.parentNode;
  const mountNext = ui.mount.nextSibling;
  ui.mount.classList.add('romeo-layer');
  ui.mount.innerHTML = props;
  const ball = ui.mount.querySelector('.romeo-ball');
  const visitor = ui.mount.querySelector('.romeo-visitor');
  ui.mount.append(pet);
  const locomotion = createLocomotion(pet);
  installTouchZones(pet);
  const lifecycle = new AbortController();
  const { signal } = lifecycle;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = matchMedia('(max-width: 600px)');
  let x = 18,
    direction = 1,
    previous = performance.now(),
    lastBusy = performance.now();
  let frame = 0,
    disposed = false,
    lastPaint = -Infinity,
    width = 0,
    limit = 0;
  let wakeUntil = 0,
    annoyedUntil = 0,
    barkUntil = 0,
    lastPoke = -Infinity;
  let lastBark = -Infinity,
    pokes = 0;
  let rubUntil = 0,
    noseUntil = 0,
    lastNose = -Infinity,
    nosePokes = 0,
    nosePose = 'rest';
  let strollStarted = -Infinity,
    turnUntil = 0,
    speed = 0;
  let bout = 'amble',
    boutLeft = 2.4,
    lastRun = -Infinity;
  let greetingCount = 0,
    greetingPose = 'sit',
    greetingHat = 'none';
  let typingUntil = 0,
    typingStarted = -Infinity,
    lastTyping = -Infinity;
  let pendingTypingAt = null;
  let phase = 'idle',
    hiddenAt = document.hidden ? Date.now() : null,
    awake = true;
  const scenes = createScenes();
  const controls = installControls(
    ui.mount,
    reduced,
    play,
    (name) => {
      if (name === 'ritual') bedtime = routine();
      if (name === 'surprises') resetScenes();
      resize();
    },
    signal,
  );
  const { prefs } = controls;
  function routine() {
    return createBedtimeRoutine(prefs.ritual ? {} : { ritualOdds: 0 });
  }
  let bedtime = routine();
  const barkPlayer = createBarkPlayer(
    () => prefs.sound && !disposed && !document.hidden && performance.now() <= barkUntil,
  );
  const track = () => ({ x, width, limit });
  const playBlocked = () => ['waiting', 'compacting', 'offline'].includes(phase);
  function resize() {
    const available = ui.mount.clientWidth;
    const size = Math.min(prefs.compact ? 60 : smallScreen.matches ? 84 : 108, available - 52);
    const range = Math.max(0, available - size - 52);
    if (size !== width || range !== limit) {
      if (width) scenes.cancel();
      width = size;
      limit = range;
      x = Math.max(0, Math.min(x, limit));
      locomotion.rest();
      ui.mount.style.setProperty('--romeo-size', `${Math.max(0, width)}px`);
    }
    set(ui.mount, 'compact', String(prefs.compact));
    set(ui.mount, 'small', String(width < 44));
    sync();
  }
  function play(aim) {
    if (reduced.matches || width < 44 || playBlocked()) return;
    const now = performance.now();
    wakeUntil = barkUntil = annoyedUntil = noseUntil = rubUntil = 0;
    scenes.start('fetch', now, track(), aim);
    sync();
  }
  function showProps(pose) {
    const showBall = pose?.ball != null,
      showVisitor = pose?.visitor != null;
    ball.toggleAttribute('hidden', !showBall);
    visitor.toggleAttribute('hidden', !showVisitor);
    if (showBall) {
      const left = Math.max(width / 15, pose.ball);
      // The rail origin is 6px in; dog baseline is 81 on the 85-unit canvas.
      const bottom = (3 * width) / 120 - 2;
      ball.style.transform = `translate(${left}px, ${-bottom - (pose.lift || 0) * width * 0.4}px) rotate(${pose.spin || 0}rad)`;
    }
    if (showVisitor) {
      set(visitor, 'kind', pose.visitor);
      visitor.style.transform = `translate(${pose.fly}px, ${-pose.altitude * width * 0.65}px)`;
      visitor.style.opacity = pose.opacity;
    }
  }
  function nextBout(now) {
    // Choose a whole little action, never a new random speed on every frame.
    const room = direction > 0 ? limit - x : x;
    if (bout === 'sniff') {
      bout = 'amble';
      boutLeft = 2.2 + Math.random() * 2.6;
    } else if (room >= width && Math.random() < 0.72) {
      scenes.start('sprint', now, track(), direction);
      boutLeft = 2.2 + Math.random() * 2.6;
    } else {
      bout = 'sniff';
      boutLeft = 1.6;
    }
  }
  const reaction = pet.querySelector('.romeo-reaction');

  function poke(event) {
    scenes.cancel();
    const now = performance.now();
    // Native SVG targets follow each pose and facing transform. Keyboard/AT
    // activation is always kind, and never counts as a nose poke.
    const zone =
      event.detail === 0
        ? pet.dataset.state === 'belly'
          ? 'tummy'
          : 'pat'
        : event.target instanceof Element
          ? event.target.closest('[data-romeo-zone]')?.dataset.romeoZone || 'pat'
          : 'pat';
    if (zone === 'nose') {
      nosePokes = now - lastNose > 3500 ? 1 : Math.min(nosePokes + 1, 5);
      lastNose = now;
      if (nosePokes === 1)
        nosePose = ['sit', 'beg', 'scritch', 'yawn'].includes(pet.dataset.state) ? 'sit' : 'rest';
      rubUntil = 0;
      pokes = 0;
      noseUntil = now + 1100;
      wakeUntil = now + 6500;
      strollStarted = -Infinity;
      greetingPose = 'sit';
      greetingHat = 'none';
      if (nosePokes >= 2) annoyedUntil = now + 3200;
      if (nosePokes >= 3 && now - lastBark >= 1600) {
        lastBark = now;
        barkUntil = now + 850;
        void barkPlayer.play();
      }
    } else {
      // Affection never accumulates irritation, and reassures an annoyed Romeo.
      nosePokes = 0;
      lastNose = -Infinity;
      noseUntil = annoyedUntil = barkUntil = 0;
      if (zone === 'tummy') {
        rubUntil = now + 6500;
        wakeUntil = now + 9000;
        strollStarted = -Infinity;
        pokes = 0;
        greetingHat = 'none';
      } else {
        rubUntil = 0;
        pokes = now - lastPoke > 3500 ? 1 : Math.min(pokes + 1, 2);
        if (pokes === 1) {
          greetingCount++;
          greetingHat =
            greetingCount % 6 === 2 ? 'wood' : greetingCount % 6 === 5 ? 'melon' : 'none';
        }
        greetingPose = 'scritch';
        wakeUntil = now + 12500;
        strollStarted = now;
      }
    }
    lastPoke = now;
    turnUntil = 0;
    bout = 'amble';
    boutLeft = 2.4;
    cancelAnimationFrame(frame);
    frame = 0;
    sync();
  }
  function preventRepeatedPetActivation(event) {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  }
  pet.addEventListener('focus', sync, { signal });
  pet.addEventListener('blur', sync, { signal });
  pet.addEventListener('click', poke, { signal });
  pet.addEventListener('keydown', preventRepeatedPetActivation, { signal });
  function draw(now) {
    frame = 0;
    if (disposed || document.hidden || width < 44 || !ui.mount.isConnected) return;
    // A tiny companion does not need a full-rate game renderer. One scheduled
    // frame maximum. Brief scenes use display timing; patrols cap at ~30 Hz.
    if (now - lastPaint < (scenes.playing ? 15 : 32)) {
      frame = requestAnimationFrame(draw);
      return;
    }
    lastPaint = now;
    // Consume at most one timestamp on the existing pet tick, never from input.
    if (pendingTypingAt !== null) {
      if (scenes.ambient) scenes.cancel();
      const activityAt = pendingTypingAt;
      pendingTypingAt = null;
      if (activityAt >= typingUntil) {
        typingStarted = activityAt;
        if (['sleep', 'belly', 'flop', 'bedtime', 'yawn'].includes(pet.dataset.state)) {
          bout = 'amble';
          boutLeft = 2.4;
          speed = 0;
        }
      }
      typingUntil = activityAt + 8000;
      lastTyping = activityAt;
    }
    const elapsed = Math.min((now - previous) / 1000, 0.25);
    const dt = Math.min(elapsed, 0.08);
    previous = now;
    if (pet.hidden) pet.hidden = false;
    const busy = phase === 'working';
    if (busy) lastBusy = now;
    const interacting = now < wakeUntil;
    const typing = now < typingUntil;
    const typingPhase = (now - typingStarted) % 9000;
    const typingWander =
      typing && now - lastTyping < 1800 && typingPhase >= 2400 && typingPhase < 5400;
    const typingOnly = typing && !busy && !interacting;
    const age = now - strollStarted;
    const greetingLength = pokes === 2 || greetingPose === 'scritch' ? 2400 : 1600;
    const strolling = interacting && age >= greetingLength && age < 10800;
    const greeting = interacting && now - lastPoke < greetingLength;
    let mood = 'calm';
    if (now < barkUntil) mood = 'bark';
    else if (now < annoyedUntil) mood = 'annoyed';
    else if (now < noseUntil) mood = 'nose';
    else if (now < rubUntil) mood = 'delighted';
    else if (greeting) mood = 'alert';
    const wantsMotion = mood === 'calm' && (interacting ? strolling : busy || typingWander);
    const focused = pet.matches(':focus-visible');
    const held = now < turnUntil || focused;
    if (typingOnly) {
      bout = 'amble';
      boutLeft = 2.4;
    }
    if (wantsMotion && !typingOnly && !held && !scenes.playing && !reduced.matches) {
      boutLeft -= elapsed;
      if (boutLeft <= 0) nextBout(now);
    }
    let state;
    if (mood === 'annoyed' || mood === 'bark' || mood === 'nose') state = nosePose;
    else if (mood === 'delighted') state = 'belly';
    else if (greeting && pokes < 3) state = pokes === 2 ? 'beg' : greetingPose;
    else if (wantsMotion) state = held ? 'rest' : bout === 'sniff' ? 'sniff' : 'walk';
    else if (interacting || typing || now - lastBusy < 2200) state = 'sit';
    else {
      const settlingAt = Math.max(lastBusy + 2200, wakeUntil, typingUntil);
      state = bedtime.poseAt(now, settlingAt, reduced.matches);
    }
    if (!wantsMotion) {
      bout = 'amble';
      boutLeft = 1.8 + (x % 17) / 12;
    }
    const pose = scenes.sample(now, track(), {
      asleep: state === 'sleep' && !busy,
      reduced: reduced.matches,
      paused: focused || mood !== 'calm',
      surprises: prefs.surprises,
    });
    const oldX = x;
    if (pose) {
      state = pose.state;
      x = pose.x ?? x;
      direction = pose.direction ?? direction;
      if (!['dream', 'peek'].includes(pose.act)) lastBusy = now;
    }
    awake = state !== 'sleep' || scenes.playing;
    showProps(pose);
    set(pet, 'act', pose?.act || '');
    set(pet, 'held', String(!!pose?.held));
    set(pet, 'pivot', String(!!pose?.facingCamera));
    set(pet, 'dream', pose?.dream || '');
    set(pet, 'state', state);
    const hat =
      greeting && pokes === 1 && ['sit', 'scritch'].includes(state) ? greetingHat : 'none';
    if (pet.dataset.hat !== hat) pet.dataset.hat = hat;
    if (pet.dataset.mood !== mood) {
      pet.dataset.mood = mood;
      reaction.textContent = reactions[mood] || '';
    }
    const description =
      descriptions[pose?.act] ||
      (mood !== 'alert' && descriptions[mood]) ||
      descriptions[state] ||
      'awake';
    const label = `Romeo is ${description}. Activate to ${state === 'sleep' ? 'gently wake' : 'pet'} him`;
    if (pet.getAttribute('aria-label') !== label) pet.setAttribute('aria-label', label);
    if (!pose && state === 'walk' && !reduced.matches) {
      const scale = width / 96;
      const distance = Math.max(0, direction > 0 ? limit - x : x);
      // Ease both pace changes and approaches to the ledge. Runs stay short.
      const cruising = (strolling || typingOnly ? 14 : 19) * scale;
      const targetSpeed = Math.min(cruising, Math.sqrt(2 * 65 * scale * distance));
      const acceleration = (targetSpeed > speed ? 58 : 85) * scale;
      speed += Math.max(-acceleration * dt, Math.min(acceleration * dt, targetSpeed - speed));
      x += direction * dt * speed;
      if (distance < 0.7 || x >= limit || x <= 0) {
        x = direction > 0 ? limit : 0;
        direction *= -1;
        turnUntil = now + 450 + Math.random() * 350;
        speed = 0;
        bout = 'amble';
        boutLeft = 1.5 + Math.random() * 2;
      }
    }
    if (pose?.stride || pose?.bow != null || pose?.dip != null || pose?.front != null) {
      speed = Math.abs(x - oldX) / Math.max(dt, 0.001);
      locomotion.run(pose);
    } else if (state === 'walk' && !reduced.matches) {
      if (pose) speed = Math.abs(x - oldX) / Math.max(dt, 0.001);
      locomotion.update({
        delta: Math.abs(x - oldX) / (width / 120),
        dt,
        velocity: speed / (width / 120),
        direction,
      });
    } else {
      speed = 0;
      locomotion.rest();
    }
    const pace = speed > (30 * width) / 96 ? 'run' : 'amble';
    if (pet.dataset.pace !== pace) pet.dataset.pace = pace;
    if (pace === 'run') lastRun = now;
    const panting =
      !pose && now - lastRun < 4200 && mood === 'calm' && ['walk', 'rest', 'sit'].includes(state);
    set(pet, 'panting', String(panting));
    set(pet, 'direction', direction < 0 ? 'left' : 'right');
    const left = `${6 + x}px`;
    if (pet.style.left !== left) pet.style.left = left;
    if ((state === 'walk' || scenes.playing) && !reduced.matches && !focused)
      frame = requestAnimationFrame(draw);
  }
  function sync() {
    if (!frame && !disposed && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function changePhase(next) {
    if (next === phase) return;
    phase = next;
    controls.setBusy(playBlocked());
    const now = performance.now();
    scenes.activity(next, now, track());
    if (document.hidden) scenes.cancel();
    lastBusy = now;
    sync();
  }
  function changeSession() {
    scenes.reset();
    controls.reset();
    phase = 'idle';
    controls.setBusy(false);
    x = 18;
    direction = 1;
    lastBusy = performance.now();
    wakeUntil = annoyedUntil = barkUntil = typingUntil = rubUntil = noseUntil = 0;
    lastNose = -Infinity;
    nosePokes = 0;
    nosePose = 'rest';
    bedtime.reset();
    typingStarted = lastTyping = -Infinity;
    pendingTypingAt = null;
    lastPoke = lastBark = strollStarted = -Infinity;
    pokes = 0;
    turnUntil = speed = 0;
    locomotion.rest();
    bout = 'amble';
    boutLeft = 2.4;
    lastRun = -Infinity;
    sync();
  }
  // No scroll listener, per-keystroke work queue or continuous layout reads.
  // The mailbox tick also notices replacement of the host-owned composer.
  const host = watchHost(ui, {
    changeSession,
    changePhase,
    resize,
    typing() {
      pendingTypingAt = performance.now();
    },
  });
  const timer = setInterval(() => {
    if (document.hidden) return;
    host.attach();
    if (width >= 44 && (awake || pendingTypingAt !== null || performance.now() >= scenes.nextIdle))
      sync();
  }, 200);
  function resetScenes() {
    scenes.reset();
    scenes.activity(phase, performance.now(), track());
    sync();
  }
  reduced.addEventListener('change', resetScenes, { signal });
  smallScreen.addEventListener('change', resize, { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        cancelAnimationFrame(frame);
        frame = 0;
        scenes.cancel();
        controls.reset();
        return;
      }
      host.attach();
      if (
        hiddenAt !== null &&
        Date.now() - hiddenAt >= 3600000 &&
        prefs.surprises &&
        !reduced.matches
      ) {
        scenes.start('welcome', performance.now(), track());
      }
      hiddenAt = null;
      sync();
    },
    { signal },
  );
  return () => {
    disposed = true;
    clearInterval(timer);
    cancelAnimationFrame(frame);
    lifecycle.abort();
    host.dispose();
    barkPlayer.dispose();
    ui.mount.replaceChildren();
    ui.mount.classList.remove('romeo-layer');
    ui.mount.style.removeProperty('--romeo-size');
    delete ui.mount.dataset.compact;
    delete ui.mount.dataset.small;
    if (mountParent?.isConnected) {
      mountParent.insertBefore(ui.mount, mountNext?.parentNode === mountParent ? mountNext : null);
    } else ui.mount.remove();
  };
}
