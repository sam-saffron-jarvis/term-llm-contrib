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

function fetchBall(s, age, width, limit) {
  const { origin, direction, target, reluctant } = s;
  const mouth = width * (direction > 0 ? 0.87 : 0.13);
  const ball = target + mouth;
  const trip = Math.max(520, (Math.abs(target - origin) / width) * 505);
  const out = age - 620;
  const back = out - trip - 390;
  const home = back - trip;
  if (out < 0)
    return still('rest', age < 200 ? 'watch' : 'bow', {
      direction,
      ball: lerp(origin + width / 2, ball, 1 - (1 - age / 620) ** 2),
      lift: bounce(age / 620),
    });
  if (out < trip) return run(lerp(origin, target, ease(out / trip)), direction, 'chase', { ball });
  if (back < 0)
    return still('rest', 'pick', {
      x: target,
      direction,
      ball,
      lift: 0.58 * clamp(1 + back / 190),
    });
  if (home < 0) return run(lerp(target, origin, ease(back / trip)), -direction, 'carry');
  if (reluctant && home < 2300) return still('rest', 'keep', { x: origin, direction: -direction });
  const drop = home - (reluctant ? 2300 : 0);
  if (drop < 1450)
    return still('rest', 'drop', {
      x: origin,
      direction: -direction,
      ball: clamp(
        origin + width - mouth - direction * width * 0.32 * clamp(drop / 650),
        limit + width - 7,
      ),
      lift: drop < 260 ? 0.58 * (1 - (drop / 260) ** 2) : 0.22 * bounce(clamp((drop - 260) / 540)),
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
    case 'welcome': {
      if (age < 730) return still('beg', 'jump');
      const lap = (age - 730) / 840;
      if (lap >= 4) return lap < 4.9 ? still('sit', 'happy', { x: origin }) : null;
      const away = Math.floor(lap) % 2 === 0;
      const t = ease(lap % 1);
      return run(lerp(origin, target, away ? t : 1 - t), away ? direction : -direction, 'zoom');
    }
    case 'paper':
      if (age < 1500) return run(lerp(origin, target, ease(age / 1500)), direction, 'paper');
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
    const reach = kind === 'paper' ? 1.5 : kind === 'encounter' ? 2.5 : 1.8;
    const pickup = (aim ?? 0) - width * (direction > 0 ? 0.87 : 0.13);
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
