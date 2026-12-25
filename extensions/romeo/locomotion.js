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
    { id: 'far-hind', x: 39, y: 58, bend: -1, walk: .5, trot: .5 },
    { id: 'far-front', x: 77, y: 57, bend: 1, walk: .25, trot: 0 },
    { id: 'near-hind', x: 34, y: 58, bend: -1, walk: 0, trot: 0 },
    { id: 'near-front', x: 71, y: 57, bend: 1, walk: .75, trot: .5 },
  ];
  const legs = specs.map(spec => {
    const node = pet.querySelector(`[data-rig-leg="${spec.id}"]`);
    return { ...spec, paths: [...node.querySelectorAll('path')], paw: node.querySelector('ellipse'), planted: null, anchor: 0, liftFrom: 0 };
  });
  let travel = 0, phase = 0, gait = 'walk', facing = 1, active = false;
  let body = 0, sprinting = false;
  const spine = pet.querySelector('.romeo-spine');
  const contour = spine.getAttribute('d');
  function drawLeg(leg, fx, fy, x = leg.x, y = leg.y, power = 0, fore = false) {
    // The parent carries body motion; cancel it at the foot, not at the hip.
    const footY = fy - body;
    const solved = solveLeg(x, y, fx, footY, 13, 12.5, leg.bend);
    // Soften the exaggerated 2D knee/elbow silhouette without moving either
    // endpoint. Keep slightly more flex in the faster trot than in the walk.
    const bendWeight = sprinting ? .44 + .28 * power : active && leg.mode === 'trot' ? .64 : .44;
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
    pet.style.setProperty('--romeo-lift', '0px');
    pet.style.setProperty('--romeo-nod', '0deg');
    pet.style.setProperty('--romeo-tag', '0deg');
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
      drawRun(pet, spine, legs, pose, drawLeg);
    },
    update({ delta, dt, velocity, direction }) {
      if (sprinting) rest();
      // delta and velocity are in SVG units, independent of mobile display size.
      if (!active || direction !== facing) {
        travel = phase = 0; body = 0; gait = 'walk';
        for (const leg of legs) leg.planted = null;
        facing = direction; active = true;
      }
      const stride = gait === 'trot' ? 30 : 24;
      const oldCycle = Math.floor(phase);
      travel += Math.max(0, delta);
      phase += Math.max(0, delta) / stride;
      // Keep existing foot phases intact during speed changes. Change gait only
      // at a cycle boundary; planted world-space anchors are never reassigned.
      if (Math.floor(phase) !== oldCycle) {
        if (velocity > 37) gait = 'trot';
        else if (velocity < 29) gait = 'walk';
      }
      const energy = clamp((velocity - 18) / 42, 0, 1);
      const desiredBody = -(.25 + energy * .75) * (1 - Math.cos(phase * TAU * 2)) / 2;
      body += (desiredBody - body) * (1 - Math.exp(-dt * 14));
      for (const leg of legs) {
        const offset = gait === 'trot' ? leg.trot : leg.walk;
        if (leg.planted === null) {
          leg.phase = phase + offset; leg.mode = gait;
        } else {
          const priorCycle = Math.floor(leg.phase);
          let error = frac(phase + offset) - frac(leg.phase);
          if (error > .5) error -= 1;
          if (error < -.5) error += 1;
          // Synchronize gradually; never rewind a foot or teleport a swing.
          leg.phase += Math.max(0, delta) / stride * (1 + clamp(error * 3, -.3, .3));
          if (Math.floor(leg.phase) !== priorCycle) leg.mode = gait;
        }
        const p = frac(leg.phase);
        const cycleStride = leg.mode === 'trot' ? 30 : 24;
        const duty = leg.mode === 'trot' ? .54 : .72;
        const reach = cycleStride * duty / 2;
        const stance = p < duty;
        if (leg.planted === null) {
          leg.planted = stance;
          leg.anchor = travel + leg.x + reach - cycleStride * p;
          leg.liftFrom = travel + leg.x - reach - cycleStride * Math.max(0, p - duty);
        }
        let footX, footY = 79;
        if (stance) {
          if (!leg.planted) leg.anchor = travel + leg.x + reach;
          footX = leg.anchor - travel;
        } else {
          if (leg.planted) leg.liftFrom = leg.anchor;
          const t = (p - duty) / (1 - duty);
          // Predict where the body will be at touchdown to avoid dragging toes.
          const landing = travel + leg.x + reach + cycleStride * (1 - p);
          footX = mix(leg.liftFrom, landing, smooth(t)) - travel;
          footY -= Math.sin(Math.PI * t) ** 2 * (leg.mode === 'trot' ? 3.6 : 1.9);
        }
        leg.planted = stance;
        // Reach safety is only needed for abrupt resizes/turns and interruptions.
        footX = clamp(footX, leg.x - 10.5, leg.x + 10.5);
        drawLeg(leg, footX, footY);
      }
      pet.style.setProperty('--romeo-lift', `${body.toFixed(2)}px`);
      pet.style.setProperty('--romeo-nod', `${(Math.sin(phase * TAU - .4) * (.6 + energy * .6)).toFixed(2)}deg`);
      pet.style.setProperty('--romeo-tag', `${(Math.sin(phase * TAU - .8) * (4 + energy * 4)).toFixed(2)}deg`);
    },
  };
}
