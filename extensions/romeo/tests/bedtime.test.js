import test from 'node:test';
import assert from 'node:assert/strict';
import { BEDTIME, createBedtimeRoutine } from '../bedtime.js';

const start = 10000;

test('normal wind-down skips the Easter egg', () => {
  const routine = createBedtimeRoutine({ random: () => .5 });
  assert.equal(routine.poseAt(start, start), 'yawn');
  assert.equal(routine.poseAt(start + 2599, start), 'yawn');
  assert.equal(routine.poseAt(start + 2600, start), 'flop');
  assert.equal(routine.poseAt(start + 6100, start), 'belly');
  assert.equal(routine.poseAt(start + 11100, start), 'sleep');
});

test('winning roll inserts the brief ritual before settling', () => {
  const routine = createBedtimeRoutine({ random: () => 0 });
  assert.equal(routine.poseAt(start + BEDTIME.yawnMs, start), 'bedtime');
  assert.equal(routine.poseAt(start + 5799, start), 'bedtime');
  assert.equal(routine.poseAt(start + 5800, start), 'flop');
  assert.equal(routine.poseAt(start + 9300, start), 'belly');
  assert.equal(routine.poseAt(start + 14300, start), 'sleep');
});

test('randomness is evaluated once per wind-down, including long sleep', () => {
  let rolls = 0;
  const routine = createBedtimeRoutine({ random: () => { rolls++; return .5; } });
  for (let i = 0; i < 1000; i++) routine.poseAt(start + i * 200, start);
  assert.equal(rolls, 1);
  routine.poseAt(start + 300000, start + 300000);
  assert.equal(rolls, 2);
});

test('the probability boundary is one in thirty', () => {
  const win = createBedtimeRoutine({ random: () => 1 / 30 - .000001 });
  const lose = createBedtimeRoutine({ random: () => 1 / 30 });
  assert.equal(win.poseAt(start + 2700, start), 'bedtime');
  assert.equal(lose.poseAt(start + 2700, start), 'flop');
});

test('reduced motion suppresses both the ritual and the initial random roll', () => {
  let rolls = 0;
  const routine = createBedtimeRoutine({ random: () => { rolls++; return 0; } });
  assert.equal(routine.poseAt(start + 2700, start, true), 'flop');
  assert.equal(rolls, 0);
  assert.equal(routine.poseAt(start + 2800, start, false), 'flop');
  assert.equal(rolls, 0);
});

test('reduced motion can suppress a previously selected ritual', () => {
  const routine = createBedtimeRoutine({ random: () => 0 });
  assert.equal(routine.poseAt(start + 2700, start), 'bedtime');
  assert.equal(routine.poseAt(start + 2800, start, true), 'flop');
});

test('zero odds disables the optional ritual without consuming randomness', () => {
  const routine = createBedtimeRoutine({ ritualOdds: 0, random: () => { throw new Error('not expected'); } });
  assert.equal(routine.poseAt(start + 2700, start), 'flop');
});

test('reset permits a fresh decision for a new session', () => {
  let rolls = 0;
  const routine = createBedtimeRoutine({ random: () => { rolls++; return 0; } });
  routine.poseAt(start, start);
  routine.reset();
  routine.poseAt(start, start);
  assert.equal(rolls, 2);
});

test('invalid odds are rejected', () => {
  for (const ritualOdds of [-1, 1.5, NaN, Infinity]) {
    assert.throws(() => createBedtimeRoutine({ ritualOdds }), RangeError);
  }
});
