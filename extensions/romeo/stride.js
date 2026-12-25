// Distance in the 120 x 85 drawing, not elapsed frames. Rotary gallop:
// far fore -> near fore -> gathered flight -> near hind -> far hind -> reach.
// See Walter & Carrier, J Exp Biol 210 (2007), doi:10.1242/jeb.02645.
// Timing and arcs here are stylised for a short-legged terrier.
const tau = 2 * Math.PI;
const smooth = (t) => t * t * (3 - 2 * t);
const unit = (t) => Math.max(0, Math.min(1, t));
const frac = (t) => t - Math.floor(t);

// Offset each end of the trunk instead of bouncing the whole dog as a block.
export function stride(distance, length, gallop) {
  const span = gallop ? 108 : 55;
  const power = smooth(unit(Math.min(distance, length - distance) / (span * 0.21)));
  const phase = frac(distance / span + (gallop ? 0.66 : 0.2));
  const wave = (offset) => Math.cos(tau * (phase - offset));
  const stretch = gallop ? wave(0.92) * power : 0;
  const flight = 3.0 * Math.max(0, stretch) ** 2;
  const spring = -power * (1.55 - 2.1 * Math.cos(2 * tau * (phase - 0.19)));
  const hip = gallop ? (4.7 * wave(0.62) - 1.6) * power - flight : spring;
  const chest = gallop ? (4.4 * wave(0.19) - 1.4) * power - flight : spring;
  return {
    phase,
    span,
    power,
    gallop,
    hip,
    chest,
    hipX: -stretch * 4,
    chestX: stretch * 3,
    arch: gallop ? 4 * (power - stretch) : 0,
    reach: gallop ? (3.5 + wave(0.83) * 2) * power : power,
    nod: (gallop ? 6 * wave(0.25) + 4 : 2 * wave(0.3)) * power,
    ear: (gallop ? 42 + 23 * wave(0.07) : 14 + 12 * wave(0.18)) * power,
    tail: (gallop ? -43 + 11 * wave(0.32) : -12 + 8 * wave(0.5)) * power,
  };
}

export function paw(gait, fore, near) {
  const { gallop, phase, span, power } = gait;
  const strike = gallop ? (fore ? (near ? 0.11 : 0) : near ? 0.47 : 0.58) : fore === near ? 0.5 : 0;
  const p = frac(phase - strike);
  const duty = gallop ? 0.225 : 0.425;
  const half = (span * duty) / 2;
  // A foot in contact retreats exactly one drawing unit per unit of travel.
  if (p <= duty) return { x: (half - span * p) * power, y: 0, planted: true };
  const t = (p - duty) / (1 - duty);
  const lift = Math.sin(t * Math.PI);
  // The paw leaves the ground still travelling back, folds under, then reaches
  // *past* its next foothold. The hind legs recover earlier than the forelegs.
  const sweep = gallop ? (fore ? -0.045 : 0.055) : 0;
  const progress = t + sweep * lift * lift;
  // Let the toes trail behind the hips and reach past the shoulder
  // during the long flight. Both end velocities still match stance.
  const extension = gallop ? Math.sin(Math.PI * unit((fore ? t - 0.51 : t) / 0.49)) ** 2 : 0;
  const x = -half + span * (smooth(progress) - (1 - duty) * t) + (fore ? 9 : -9) * extension;
  const y = -(gallop ? 11 : 6) * lift * lift - 3 * lift - 5 * extension;
  return { x: x * power, y: y * power, planted: false };
}

// The chest and croup are the anchors for everything except the feet. Build
// the contour between them so the spine can arch without stretching the face.
export function drawRun(parts, spineNode, legs, pose, drawLeg) {
  const { dip = 0, bow = 0, front = 0 } = pose;
  const gait = pose.stride || stride(0, 0, false);
  const { hipX: hx, chestX: cx, arch, power } = gait;
  const hy = gait.hip + 3 * bow;
  const cy = gait.chest + 12 * dip + 9 * bow;
  const h = 36 + hx,
    c = 75 + cx;
  const mid = (cy + hy) / 2;
  const spine = `M${h - 8} ${47 + hy}
    Q${h - 3} ${41 + hy} ${h + 5} ${43 + hy}
    Q55 ${46 + mid - arch * 1.65} ${c - 4} ${41 + cy}
    Q${c + 6} ${35 + cy} ${c + 10} ${44 + cy}
    L${c + 11} ${55 + cy} Q${c + 8} ${63 + cy} ${c - 2} ${65 + cy}
    Q55 ${69 + mid - arch} ${h} ${64 + hy} Q${h - 12} ${61 + hy} ${h - 8} ${47 + hy}Z`;
  spineNode.setAttribute('d', spine);
  const rump = `translate(${hx}px,${hy}px)`;
  parts.patch.setProperty('--rump', rump);
  parts.tail.setProperty('--rump', rump);
  parts.tail.setProperty('--tail', `${gait.tail + 20 * bow}deg`);
  parts.neck.setProperty('--chest', `translate(${cx}px,${cy}px)`);
  // A lowered jaw pivots forward of the shoulder. Cancel its horizontal arc
  // at full extension so the catch point stays at (104, 73) in local space.
  const angle = gait.nod + 28 * dip - 4 * bow;
  const rad = (angle * Math.PI) / 180;
  const dx = gait.reach + dip * (24 - 24 * Math.cos(rad) + 4 * Math.sin(rad));
  const dy = -gait.chest * 0.45 + 3.2 * dip + 2 * bow + 2 * power;
  parts.head.setProperty('--head', `translate(${dx}px,${dy}px) rotate(${angle}deg)`);
  parts.ear.setProperty('--ear', `${gait.ear}deg`);
  if (pose.front != null) {
    // One readable outline throughout the turn; do not dissolve between dogs.
    const side = Math.max(0.48, 1 - front);
    parts.awake.setProperty('--side', side);
    parts.neck.setProperty('--cheek', 0.6 + 0.4 / side);
    const look = `${(pose.direction * (1 - front) * 44).toFixed(2)}px`;
    parts['front-head'].setProperty('--look', look);
    parts['upright-chest'].setProperty('--look', look);
    parts['front-head'].setProperty(
      '--tilt',
      `${(pose.direction * (1 - front) * -18).toFixed(2)}deg`,
    );
  }
  parts.tag.setProperty('--romeo-tag', `${13 * Math.sin(tau * gait.phase) * power}deg`);
  for (const leg of legs) {
    const fore = leg.id.endsWith('front');
    const foot = paw(gait, fore, leg.id.startsWith('near'));
    const x = leg.x + (fore ? cx : hx);
    const y = leg.y + (fore ? cy : hy);
    const fx = leg.x + foot.x + (fore ? 7 * bow + 5 * dip : 0);
    drawLeg(leg, fx, 79 + foot.y, x, y, power, fore);
  }
}
