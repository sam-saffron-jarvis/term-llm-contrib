import { drawRun } from './stride.js';

// Original, lightweight 2D locomotion rig. No dependencies or external assets.
// Stance feet remain fixed relative to the ledge; swing feet follow a raised arc.
const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const frac = x => x - Math.floor(x);
const smooth = t => t * t * (3 - 2 * t);

// Two-link IK with a fixed bend direction (elbow vs hind-leg stifle).
export function solveLeg(hx, hy, fx, fy, upper, lower, bend) {
  const dx = fx - hx, dy = fy - hy;
  const d = clamp(Math.hypot(dx, dy), Math.abs(upper - lower) + .001, upper + lower - .001);
  const a = Math.atan2(dy, dx);
  const b = Math.acos(clamp((upper * upper + d * d - lower * lower) / (2 * upper * d), -1, 1));
  return { x: hx + Math.cos(a + bend * b) * upper, y: hy + Math.sin(a + bend * b) * upper };
}

export function createLocomotion(pet) {
  const specs = [
    { id: 'far-hind', x: 39, y: 58, bend: -1, walk: .5 },
    { id: 'far-front', x: 77, y: 57, bend: 1, walk: .25 },
    { id: 'near-hind', x: 34, y: 58, bend: -1, walk: 0 },
    { id: 'near-front', x: 71, y: 57, bend: 1, walk: .75 },
  ];
  const legs = specs.map(spec => {
    const node = pet.querySelector(`[data-rig-leg="${spec.id}"]`);
    return { ...spec, paths: [...node.querySelectorAll('path')], paw: node.querySelector('ellipse'), planted: null, anchor: 0, liftFrom: 0 };
  });
  let travel = 0, phase = 0, facing = 1, active = false;
  let body = 0, sprinting = false;
  const spine = pet.querySelector('.romeo-spine');
  const contour = spine.getAttribute('d');
  // Keep per-frame changes on the parts that move, not the entire pet tree.
  const parts = {};
  for (const name of ['awake', 'head', 'tag', 'tail', 'patch', 'ear', 'neck', 'front-head', 'upright-chest']) {
    parts[name] = pet.querySelector(`.romeo-${name}`).style;
  }
  function drawLeg(leg, fx, fy, x = leg.x, y = leg.y, power = 0, fore = false) {
    // The parent carries body motion; cancel it at the foot, not at the hip.
    const footY = fy - body;
    const solved = solveLeg(x, y, fx, footY, 13, 12.5, leg.bend);
    // Soften the exaggerated 2D knee/elbow silhouette without moving either
    // endpoint. Fetch adds flex as the stride opens up.
    const bendWeight = .44 + .28 * power;
    const along = 13 / 25.5;
    const knee = {
      x: mix(mix(x, fx, along), solved.x, bendWeight),
      y: mix(mix(y, footY, along), solved.y, bendWeight),
    };
    // Break the lower leg at the wrist/hock rather than folding it like scissors.
    const fold = power * clamp((79 - fy) / 11, 0, 1);
    const ankle = mix(knee.x, fx, .64) + (fore ? 4 : -5) * power;
    const joint = mix(knee.y, footY, .64) - 2 * fold;
    const d = `M${x} ${y} L${knee.x.toFixed(2)} ${knee.y.toFixed(2)} L${ankle.toFixed(2)} ${joint.toFixed(2)} L${fx.toFixed(2)} ${footY.toFixed(2)}`;
    for (const path of leg.paths) path.setAttribute('d', d);
    leg.paw.setAttribute('cx', (fx + .7).toFixed(2));
    leg.paw.setAttribute('cy', (footY + .5).toFixed(2));
  }
  function finishRun() {
    if (!sprinting) return;
    sprinting = false;
    spine.setAttribute('d', contour);
    delete pet.dataset.rig;
    active = true; // redraw the four legs even if the next pose is stationary
  }
  function rest() {
    finishRun();
    if (!active && legs[0].planted !== null) return;
    active = false; travel = phase = body = 0;
    for (const leg of legs) { leg.planted = false; drawLeg(leg, leg.x, 79); }
    parts.awake.transform = parts.head.transform = parts.tag.transform = '';
  }
  rest();
  return {
    rest,
    run(pose) {
      if (!sprinting) {
        rest();
        pet.dataset.rig = 'run';
        sprinting = true;
      }
      drawRun(parts, spine, legs, pose, drawLeg);
    },
    update({ delta, dt, velocity, direction }) {
      if (sprinting) rest();
      // delta and velocity are in SVG units, independent of mobile display size.
      if (!active || direction !== facing) {
        travel = phase = 0; body = 0;
        for (const leg of legs) leg.planted = null;
        facing = direction; active = true;
      }
      // The ledge always uses a four-beat walk, even after a delayed frame.
      const stride = 24, duty = .72, reach = stride * duty / 2;
      travel += Math.max(0, delta);
      phase = travel / stride;
      const energy = clamp((velocity - 18) / 42, 0, 1);
      const desiredBody = -(.25 + energy * .75) * (1 - Math.cos(phase * TAU * 2)) / 2;
      body += (desiredBody - body) * (1 - Math.exp(-dt * 14));
      for (const leg of legs) {
        const p = frac(phase + leg.walk);
        const stance = p < duty;
        if (leg.planted === null) {
          leg.planted = stance;
          leg.anchor = travel + leg.x + reach - stride * p;
          leg.liftFrom = travel + leg.x - reach - stride * Math.max(0, p - duty);
        }
        let footX, footY = 79;
        if (stance) {
          if (!leg.planted) leg.anchor = travel + leg.x + reach;
          footX = leg.anchor - travel;
        } else {
          if (leg.planted) leg.liftFrom = leg.anchor;
          const t = (p - duty) / (1 - duty);
          // Predict where the body will be at touchdown to avoid dragging toes.
          const landing = travel + leg.x + reach + stride * (1 - p);
          footX = mix(leg.liftFrom, landing, smooth(t)) - travel;
          footY -= Math.sin(Math.PI * t) ** 2 * 1.9;
        }
        leg.planted = stance;
        // Reach safety is only needed for abrupt resizes/turns and interruptions.
        footX = clamp(footX, leg.x - 10.5, leg.x + 10.5);
        drawLeg(leg, footX, footY);
      }
      parts.awake.transform = `translateY(${body.toFixed(2)}px)`;
      // Stalking has its own lowered head pose in the stylesheet.
      parts.head.transform = pet.dataset.act === 'stalk' ? '' : `rotate(${(Math.sin(phase * TAU - .4) * (.6 + energy * .6)).toFixed(2)}deg)`;
      parts.tag.transform = `rotate(${(Math.sin(phase * TAU - .8) * (4 + energy * 4)).toFixed(2)}deg)`;
    },
  };
}
