import test from 'node:test';
import assert from 'node:assert/strict';
import { createBarkPlayer } from '../audio.js';

test('a denied or disposed bark does not construct an AudioContext', async () => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'window');
  let constructions = 0;
  globalThis.window = { AudioContext: class { constructor() { constructions++; } } };
  try {
    const denied = createBarkPlayer(() => false);
    await denied.play();
    const disposed = createBarkPlayer(() => true);
    disposed.dispose();
    await disposed.play();
    assert.equal(constructions, 0);
  } finally {
    if (prior) Object.defineProperty(globalThis, 'window', prior);
    else delete globalThis.window;
  }
});

test('disposal during a pending resume prevents stale audio work', async () => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'window');
  let resume, closed = 0, buffers = 0;
  globalThis.window = {
    AudioContext: class {
      state = 'suspended';
      resume() { return new Promise(resolve => { resume = resolve; }); }
      close() { this.state = 'closed'; closed++; return Promise.resolve(); }
      createBuffer() { buffers++; throw new Error('must not create stale audio'); }
    },
  };
  try {
    const player = createBarkPlayer(() => true);
    const pending = player.play();
    player.dispose();
    resume();
    await pending;
    assert.equal(closed, 1);
    assert.equal(buffers, 0);
  } finally {
    if (prior) Object.defineProperty(globalThis, 'window', prior);
    else delete globalThis.window;
  }
});
