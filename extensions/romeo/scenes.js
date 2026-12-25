import { stride } from './stride.js';

// Short, interruptible stories. Position is the left of the dog in ledge pixels.
// Each story samples its randomness once, never on a paint or a scroll event.
const clamp = (v, max = 1) => Math.min(max, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const arc = (t) => 4 * t * (1 - t);
const ease = (t) => t * t * (3 - 2 * t);
const still = (state, act, extra) => ({ state, act, ...extra });
const run = (x, direction, act, extra) => ({ state: 'walk', x, direction, act, ...extra });

// A bounce, two successively smaller rebounds, then a roll.
function bounce(t) {
  if (t < 0.56) return arc(t / 0.56);
  if (t < 0.84) return 0.37 * arc((t - 0.56) / 0.28);
  return 0.12 * arc((t - 0.84) / 0.16);
}

// Accelerate, cover ground at a steady cadence, then brake on the forefeet.
// Durations grow with distance, not the other way around.
function travel(ms, duration) {
  const t = clamp(ms / duration);
  const up = Math.min(0.34, 165 / duration);
  const down = Math.min(0.4, 245 / duration);
  const area = 1 - (up + down) / 2;
  if (t < up) return (t * t) / (2 * up * area);
  if (t > 1 - down) return 1 - (1 - t) ** 2 / (2 * down * area);
  return (t - up / 2) / area;
}

function dash(from, to, t, width, act, gallop, extra) {
  const length = (Math.abs(to - from) * 120) / width;
  return run(lerp(from, to, t), to >= from ? 1 : -1, act, {
    stride: stride(length * t, length, gallop && length > 70),
    ...extra,
  });
}

function turnAt(x, direction, t, width, withBall = false) {
  const profile = Math.cos(Math.PI * t);
  return still('rest', 'turn', {
    x,
    direction: t < 0.5 ? direction : -direction,
    front: 1 - Math.abs(profile),
    facingCamera: Math.abs(profile) < 0.48,
    ball: withBall ? x + ((60 + direction * 44 * profile) * width) / 120 : null,
    lift: 0.54 - 0.05 * Math.sin(Math.PI * t),
  });
}

function fetchBall(s, age, width, limit) {
  const { origin, direction, target, reluctant } = s;
  const scale = width / 120;
  const distance = Math.abs(target - origin) / scale;
  const mouth = 60 + direction * 44;
  const ball = target + mouth * scale;
  // A 108-unit stride at 302 units/s gives ~2.8 cycles/s. Don't spin the
  // shorter diagonal gait twice as fast just because the throw was short.
  const chase = Math.max(410, 205 + distance / (distance > 70 ? 0.302 : 0.164));
  const returning = Math.max(480, 205 + distance / 0.164);
  const out = age - 375;
  const grab = out - chase;
  const pivot = grab - 440;
  const back = pivot - 430;
  const home = back - returning;
  if (grab < 0) {
    // Start in front of the muzzle. He springs while it's still bouncing.
    const flight = clamp(age / (375 + chase * 0.92));
    const bounceTime = clamp(age / Math.min(1250, 375 + chase * 0.8));
    const rolling = {
      ball: lerp(origin + mouth * scale, ball, flight * (1.6 - 0.6 * flight)),
      // Spin eases out at the pickup instead of continuing through the turn.
      spin: ((-direction * distance) / 8) * (1 - flight * (1.6 - 0.6 * flight)),
      lift: bounce(bounceTime) * Math.min(1, 0.46 + distance / 360),
    };
    if (out < 0)
      return still('rest', age < 165 ? 'watch' : 'bow', {
        direction,
        bow: ease(clamp((age - 145) / 150)),
        ...rolling,
      });
    return dash(origin, target, travel(out, chase), width, 'chase', true, {
      direction,
      bow: 1 - ease(clamp(out / 120)),
      ...rolling,
    });
  }
  if (pivot < 0) {
    // Mouth descends to the stationary ball, then both come up together.
    const caught = grab >= 210;
    const dip = ease(clamp(caught ? -pivot / 195 : grab / 185));
    return still('rest', 'pick', {
      x: target,
      direction,
      dip,
      held: caught,
      ball: caught ? null : ball,
    });
  }
  if (back < 0) return turnAt(target, direction, pivot / 430, width, true);
  if (home < 0)
    return dash(target, origin, travel(back, returning), width, 'carry', false, {
      direction: -direction,
      held: true,
    });
  if (reluctant && home < 2300)
    return still('rest', 'keep', { x: origin, direction: -direction, held: true });
  const drop = home - (reluctant ? 2300 : 0);
  if (drop < 1450)
    return still('rest', 'drop', {
      x: origin,
      direction: -direction,
      ball: clamp(
        origin + (120 - mouth - direction * 34 * clamp(drop / 650)) * scale,
        limit + width - 8 * scale,
      ),
      spin: ((-direction * 34) / 8) * clamp(drop / 650),
      lift: drop < 260 ? 0.54 * (1 - (drop / 260) ** 2) : 0.18 * bounce(clamp((drop - 260) / 540)),
    });
  return null;
}

function encounter(s, age, width) {
  const { direction, origin, target, visitor } = s;
  const creep = Math.abs(target - origin) * 0.56;
  const stalk = Math.max(800, (creep / width) * 1700);
  const leap = age - 2050 - stalk;
  const from = origin + direction * creep;
  const land = clamp(age / 1100);
  const flee = clamp((leap - 180) / 720);
  const insect = {
    visitor,
    fly:
      target +
      width * (direction > 0 ? 0.89 : 0.11) -
      direction * width * (0.55 * (1 - land) + flee),
    altitude: (1 - land) * 0.75 + 0.16 * Math.sin(land * Math.PI * 4) + flee * 0.88,
    opacity: Math.min(1, age / 200, 1 - flee),
  };
  if (age < 2050) return still('rest', 'watch', { direction, ...insect });
  if (leap < 0) return run(lerp(origin, from, (age - 2050) / stalk), direction, 'stalk', insect);
  if (leap < 570) return run(lerp(from, target, ease(leap / 570)), direction, 'leap', insect);
  if (leap < 2050) return still('rest', 'miss', { x: target, direction, ...insect });
  return null;
}

function frame(s, age, width, limit) {
  const { kind, origin, target, direction } = s;
  switch (kind) {
    case 'fetch':
      return fetchBall(s, age, width, limit);
    case 'encounter':
      return encounter(s, age, width);
    case 'dream':
      if (age < 4400) return still('sleep', 'dream', { dream: s.dream });
      if (age < 5700) return still('flop', 'peek');
      return null;
    case 'sprint': {
      const duration = 205 + (Math.abs(target - origin) * 120) / width / 0.228;
      return age < duration
        ? dash(origin, target, travel(age, duration), width, 'sprint', true)
        : null;
    }
    case 'welcome': {
      if (age < 730) return still('beg', 'jump');
      const lap = (age - 730) / 840;
      if (lap >= 4) return lap < 4.9 ? still('sit', 'happy', { x: origin }) : null;
      const away = Math.floor(lap) % 2 === 0;
      const ms = (lap % 1) * 840;
      if (ms >= 635 && lap < 3)
        return turnAt(
          away ? target : origin,
          away ? direction : -direction,
          (ms - 635) / 205,
          width,
        );
      const t = travel(ms, lap < 3 ? 635 : 840);
      return dash(away ? origin : target, away ? target : origin, t, width, 'zoom', true);
    }
    case 'paper':
      if (age < 1500) return dash(origin, target, travel(age, 1500), width, 'paper', false);
      return age < 3500 ? still('rest', 'paper', { x: target, direction }) : null;
    case 'alert':
      return age < 650 ? still('sit', 'alert') : null;
    case 'sad':
      return age < 3600 ? still('sit', 'sad') : null;
    case 'dig':
      return age < 2400 ? still('rest', 'dig') : null;
  }
}

export function createScenes(random = Math.random) {
  let scene, nextDream, nextVisitor, nextDig, phase;
  function reset() {
    scene = null;
    phase = null;
    nextDream = nextVisitor = nextDig = Infinity;
  }
  reset();
  function start(kind, now, { x, limit, width }, aim) {
    let direction = (aim ?? (x < limit / 2 ? limit : 0)) > x ? 1 : -1;
    if (kind === 'paper') direction = x > width * 0.7 ? -1 : 1;
    if (kind === 'sprint') direction = aim;
    const reach = kind === 'paper' ? 1.5 : kind === 'fetch' ? 4 : kind === 'encounter' ? 2.5 : 1.8;
    const pickup = (aim ?? 0) - (width * (60 + direction * 44)) / 120;
    const target = clamp(
      kind === 'fetch' && aim != null ? pickup : x + direction * width * reach,
      limit,
    );
    scene = { kind, now, origin: x, direction, target };
    if (kind === 'fetch') scene.reluctant = random() < 0.2;
    if (kind === 'dream') scene.dream = ['ball', 'bone', 'squirrel'][Math.floor(random() * 3)];
    if (kind === 'encounter') scene.visitor = random() < 0.5 ? 'butterfly' : 'ladybird';
  }
  function activity(next, now, track) {
    if (phase === next) return;
    // A host may discard its finished projection immediately after publishing it.
    if (next === 'idle' && ['completed', 'failed'].includes(phase)) {
      phase = next;
      return;
    }
    const wasWorking = ['working', 'waiting', 'compacting'].includes(phase);
    phase = next;
    scene = null;
    nextDream = nextVisitor = Infinity;
    nextDig = now + 22000;
    if (!wasWorking && next === 'working') start('alert', now, track);
    if (wasWorking && next === 'completed') start('paper', now, track);
    if (wasWorking && next === 'failed') start('sad', now, track);
  }
  function sample(now, track, { asleep, reduced, paused, surprises }) {
    if (paused || reduced || !asleep) {
      nextDream = nextVisitor = Infinity;
    }
    if (paused || reduced || ['waiting', 'compacting', 'offline'].includes(phase)) scene = null;
    if (paused) return null;
    if (phase === 'waiting') return still('sit', 'paw');
    if (phase === 'compacting') return still('rest', 'bury');
    if (phase === 'offline') return still('sniff', 'lost');
    if (reduced) return null;
    if (phase === 'working' && !scene && now >= nextDig) {
      start('dig', now, track);
      nextDig = now + 36000 + random() * 24000;
    }
    if (asleep && surprises && !scene) {
      if (nextDream === Infinity) {
        nextDream = now + 90000 + random() * 180000;
        nextVisitor = now + 210000 + random() * 330000;
      }
      if (now >= nextVisitor) {
        start('encounter', now, track);
        nextVisitor = now + 300000 + random() * 360000;
      } else if (now >= nextDream) {
        start('dream', now, track);
        nextDream = now + 120000 + random() * 180000;
      }
    }
    if (!scene) return null;
    const pose = frame(scene, Math.max(0, now - scene.now), track.width, track.limit);
    if (!pose) scene = null;
    return pose;
  }
  return {
    reset,
    start,
    activity,
    sample,
    get ambient() {
      return scene?.kind === 'encounter' || scene?.kind === 'dream';
    },
    cancel: () => {
      scene = null;
    },
    get playing() {
      return !!scene;
    },
    get nextIdle() {
      return Math.min(nextDream, nextVisitor);
    },
  };
}
