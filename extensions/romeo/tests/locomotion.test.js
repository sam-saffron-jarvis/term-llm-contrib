import { stride, paw } from '../stride.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { solveLeg, createLocomotion } from '../locomotion.js';

const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

test('two-link IK respects bone lengths for reachable endpoints', () => {
  for (const bend of [-1, 1]) {
    const knee = solveLeg(0, 0, 7, 18, 13, 12.5, bend);
    close(Math.hypot(knee.x, knee.y), 13);
    close(Math.hypot(7 - knee.x, 18 - knee.y), 12.5);
  }
});

test('elbows and hind-leg joints bend in opposite directions', () => {
  const left = solveLeg(0, 0, 0, 20, 13, 12.5, -1);
  const right = solveLeg(0, 0, 0, 20, 13, 12.5, 1);
  assert.ok(left.x > 0);
  assert.ok(right.x < 0);
  close(left.y, right.y);
});

test('degenerate and unreachable targets do not produce NaN', () => {
  for (const [fx, fy] of [
    [0, 0],
    [1000, 0],
    [0, -1000],
    [0.001, 0.001],
  ]) {
    const knee = solveLeg(0, 0, fx, fy, 13, 12.5, -1);
    assert.ok(Number.isFinite(knee.x));
    assert.ok(Number.isFinite(knee.y));
  }
});

function mockPet() {
  const attributes = [];
  const styles = new Map();
  const part = () => {
    const values = new Map();
    attributes.push(values);
    return { setAttribute: (key, value) => values.set(key, value) };
  };
  const nodes = new Map();
  for (const id of ['far-hind', 'far-front', 'near-hind', 'near-front']) {
    const paths = [part(), part()];
    const paw = part();
    nodes.set(id, { querySelectorAll: () => paths, querySelector: () => paw });
  }
  return {
    pet: {
      dataset: {},
      querySelector(selector) {
        if (selector === '.romeo-spine') return { ...part(), getAttribute: () => 'M0 0' };
        if (selector.startsWith('[')) return nodes.get(selector.match(/"([^"]+)"/)[1]);
        const style = {
          setProperty(key, value) {
            this[key] = value;
          },
        };
        styles.set(selector, style);
        return { style };
      },
    },
    attributes,
    styles,
  };
}

test('rig emits finite paths across walking speed changes, stops and turns', () => {
  const fixture = mockPet();
  const rig = createLocomotion(fixture.pet);
  for (let i = 0; i < 1200; i++) {
    const velocity = i % 240 < 120 ? 18 : 60;
    rig.update({ delta: velocity / 30, dt: 1 / 30, velocity, direction: i < 600 ? 1 : -1 });
    for (const attributes of fixture.attributes) {
      for (const value of attributes.values()) assert.doesNotMatch(String(value), /NaN|Infinity/);
    }
    if (i % 200 === 0) rig.rest();
  }
  rig.rest();
  for (const name of ['awake', 'head', 'tag'])
    assert.equal(fixture.styles.get(`.romeo-${name}`).transform, '');
});

test('rotary gallop: staggered forefeet, gathered flight, opposite hind lead, extended flight', () => {
  const sample = (phase) => {
    const gait = stride((1.34 + phase) * 108, 500, true);
    return [
      paw(gait, true, false),
      paw(gait, true, true),
      paw(gait, false, true),
      paw(gait, false, false),
    ];
  };
  const contacts = (t) =>
    sample(t)
      .map((f) => Number(f.planted))
      .join('');
  assert.deepEqual([0.04, 0.16, 0.27, 0.4, 0.51, 0.62, 0.74, 0.91].map(contacts), [
    '1000',
    '1100',
    '0100',
    '0000',
    '0010',
    '0011',
    '0001',
    '0000',
  ]);
  const width = (t) => {
    const [fore, , , hind] = sample(t);
    return 77 + fore.x - 39 - hind.x;
  };
  assert.ok(width(0.91) > 78 && width(0.4) < 10);
});

test('stance paws stay on the same world point through the cruise phase, independent of frame rate', () => {
  for (const gallop of [true, false]) {
    for (const hz of [24, 30, 60, 120]) {
      const step = (gallop ? 302 : 164) / hz;
      let previous;
      for (let d = 30; d < 550; d += step) {
        const g = stride(d, 600, gallop);
        const feet = [
          paw(g, true, false),
          paw(g, true, true),
          paw(g, false, true),
          paw(g, false, false),
        ];
        feet.forEach((foot, i) => {
          assert.ok(foot.y <= 0 && Number.isFinite(foot.x));
          if (foot.planted && previous?.[i].planted) {
            close(foot.x + step, previous[i].x);
            close(foot.y, 0);
          }
        });
        previous = feet;
      }
    }
  }
});

test('an interrupted fetch restores the normal walking rig', () => {
  const { pet } = mockPet();
  const rig = createLocomotion(pet);
  rig.run({ stride: stride(86, 300, true) });
  assert.equal(pet.dataset.rig, 'run');
  rig.update({ delta: 1, dt: 1 / 30, velocity: 30, direction: -1 });
  assert.equal(pet.dataset.rig, undefined);
});
