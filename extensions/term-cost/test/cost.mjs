import assert from 'node:assert/strict';
import test from 'node:test';
import { activate } from '../main.js';

// Exercise the public header subscription without opening a browser or a chat.
function header(total, own, descendants) {
  const slot = { classList: { add() {} }, append(node) { this.button = node; } };
  const previous = globalThis.document;
  globalThis.document = { createElement: () => ({ append() {}, setAttribute() {} }) };
  try {
    activate({
      header: { mount: mount => mount({ element: slot }) },
      onSessionCostChanged(listener, options) {
        assert.ok(!options?.agents, 'the header should not request agent details');
        listener({ sessionId: 'example', total, own, descendants });
        return () => {};
      },
    });
    assert.equal(slot.hidden, !slot.button.textContent);
    return slot.button.textContent;
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

function cost(list, metered, reportedUsd = 0) {
  return { apiValue: { usd: list }, spend: { usd: metered, reportedUsd } };
}

test('a $2 receipt replaces one $5 estimate, leaving the other $5 intact', () => {
  assert.equal(header({ ...cost(10, 2, 2), effective: { usd: 7 } }), '$7.00');
});

test('a full credit overrides a nonzero list price', () => {
  assert.equal(header({ ...cost(5, 0), effective: { usd: 0 } }), '');
});

test('partial costs are lower bounds, never rounded up', () => {
  assert.equal(header({ effective: { usd: 1.239, partial: true } }), '≥$1.23');
  assert.equal(header({ effective: { usd: 0.003, partial: true } }), '>$0');
});

test('distinguish a small positive amount from zero or missing prices', () => {
  assert.equal(header(cost(0.003, 0)), '<$0.01');
  assert.equal(header(cost(0, 0)), '');
  assert.equal(header(cost(null, null)), '');
});

test('older hosts: include plans without adding metered work twice', () => {
  assert.equal(header(cost(10, 5)), '$10.00');
});

test('older hosts: keep plan usage separate from receipt-bearing branches', () => {
  const plan = cost(5, 0), branch = cost(12, 2, 2);
  assert.equal(header(cost(17, 2, 2), plan, branch), '≥$7.00');
  assert.equal(header(cost(17, 2, 2), branch, plan), '≥$7.00');
});
