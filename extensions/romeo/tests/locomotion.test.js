import test from 'node:test';
import assert from 'node:assert/strict';
import { solveLeg, createLocomotion } from '../locomotion.js';

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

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
  for (const [fx, fy] of [[0, 0], [1000, 0], [0, -1000], [.001, .001]]) {
    const knee = solveLeg(0, 0, fx, fy, 13, 12.5, -1);
    assert.ok(Number.isFinite(knee.x));
    assert.ok(Number.isFinite(knee.y));
  }
});

function mockPet() {
  const attributes = [];
  const properties = new Map();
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
      querySelector: selector => nodes.get(selector.match(/"([^"]+)"/)[1]),
      style: { setProperty: (key, value) => properties.set(key, value) },
    },
    attributes,
    properties,
  };
}

test('rig emits finite paths across walk/trot changes, stops and turns', () => {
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
  assert.equal(fixture.properties.get('--romeo-lift'), '0px');
  assert.equal(fixture.properties.get('--romeo-nod'), '0deg');
});
