import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScenes } from '../scenes.js';

const track = { width: 100, limit: 600, x: 20 };
const idle = { asleep: true, surprises: true };
const awake = { ...idle, asleep: false };

test('throw, bow, chase, lift, turn, bring the ball back, sometimes keep it', () => {
  for (const x of [10, 585]) {
    for (const roll of [0, 0.2, 0.99]) {
      const scenes = createScenes(() => roll);
      const range = { ...track, x };
      scenes.start('fetch', 0, range, x > 300 ? 0 : 688);
      const actions = new Set();
      let end;
      for (let ms = 0; ms < 15000; ms += 32) {
        const pose = scenes.sample(ms, range, awake);
        if (!pose) break;
        if (pose.x != null) assert.ok(pose.x >= 0 && pose.x <= range.limit);
        if (pose.ball != null) assert.ok(pose.ball >= 0 && pose.ball <= range.limit + range.width);
        if (pose.act === 'carry') assert.equal(pose.direction, x > 300 ? 1 : -1);
        actions.add(pose.act);
        end = pose;
      }
      assert.deepEqual(
        [...actions],
        ['watch', 'bow', 'chase', 'pick', 'turn', 'carry', ...(roll < 0.2 ? ['keep'] : []), 'drop'],
      );
      assert.equal(end.x, x);
      assert.equal(scenes.playing, false);
    }
  }
});

test('dreams and visitors are scheduled per nap, not per frame', () => {
  const scenes = createScenes(() => 0);
  const at = (ms) => scenes.sample(ms, track, idle);
  assert.equal(at(0), null);
  assert.equal(at(89999), null);
  assert.equal(at(90000).dream, 'ball');
  assert.equal(at(94500).act, 'peek');
  assert.equal(at(96000), null);
  assert.equal(at(210000).visitor, 'butterfly');
  assert.equal(at(212100).act, 'stalk');
  assert.equal(at(214500).act, 'leap');
  assert.equal(at(215100).act, 'miss');
  assert.equal(at(217000), null);
  scenes.reset();
  assert.equal(at(1000000), null);
});

test('working bouts and their outcomes never replay on a new chat, idle stop or reconnect', () => {
  const scenes = createScenes(() => 0);
  const phase = (name, ms) => {
    scenes.activity(name, ms, track);
    return scenes.sample(ms, track, awake)?.act;
  };
  assert.equal(phase('completed', 0), undefined);
  assert.equal(phase('working', 1), 'alert');
  assert.equal(phase('working', 900), undefined);
  assert.equal(phase('working', 22001), 'dig');
  assert.equal(phase('waiting', 22002), 'paw');
  assert.equal(phase('compacting', 22003), 'bury');
  assert.equal(phase('completed', 22004), 'paper');
  assert.equal(phase('idle', 22005), 'paper');
  assert.equal(phase('idle', 26000), undefined);
  phase('working', 27000);
  assert.equal(phase('failed', 27001), 'sad');
  scenes.reset();
  assert.equal(phase('failed', 27002), undefined);
  phase('working', 28000);
  assert.equal(phase('idle', 28001), undefined);
  assert.equal(phase('offline', 28002), 'lost');
  assert.equal(phase('completed', 28003), undefined);
});

test('welcome has two round trips, keyboard focus and reduced motion cancel travel', () => {
  const scenes = createScenes();
  scenes.start('welcome', 0, track);
  assert.equal(scenes.sample(200, track, idle).act, 'jump');
  for (let i = 0; i < 4; ++i)
    assert.equal(scenes.sample(800 + i * 840, track, idle).direction, i % 2 ? -1 : 1);
  assert.equal(scenes.sample(4200, track, idle).x, track.x);
  for (const option of ['paused', 'reduced']) {
    scenes.start('fetch', 0, track);
    assert.equal(scenes.sample(300, track, { ...idle, [option]: true }), null);
    assert.equal(scenes.playing, false);
  }
});

test('the chase overlaps the moving ball, slows to a pickup and comes home at a trot', () => {
  const scenes = createScenes(() => 0.6);
  scenes.start('fetch', 0, track, 680);
  const at = (ms) => scenes.sample(ms, track, awake);
  const a = at(650),
    b = at(750);
  assert.ok(b.ball > a.ball && b.x > a.x);
  const hz = ((((b.x - a.x) * 120) / track.width) * 10) / b.stride.span;
  assert.ok(a.stride.gallop && hz > 2.7 && hz < 2.9);
  let pose, previous;
  for (let t = 800; t < 5000; t += 16) {
    pose = at(t);
    if (pose.act === 'pick' && previous.act === 'chase') {
      assert.ok(Math.abs(pose.x - previous.x) < 1);
    }
    if (pose.act === 'carry') break;
    previous = pose;
  }
  assert.equal(pose.act, 'carry');
  assert.equal(pose.stride.gallop, false);
});
