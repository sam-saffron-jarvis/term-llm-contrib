import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../main.js', import.meta.url), 'utf8');
const { activate } = await import('data:text/javascript,' + encodeURIComponent(source));

test('requires a compatible host', () => {
  assert.throws(() => activate({}), /Update term-llm/);
});

test('only previews completed inspections on collapsed cards', () => {
  let render;
  activate({ transcript: { registerToolGroupDecoration(fn) { render = fn; } } });
  const node = () => ({ children: [], append(child) { this.children.push(child); }, setAttribute() {} });
  const tool = { name: 'view_image', status: 'done', images: [{createButton: node}] };
  const element = node();
  const tools = [tool, {...tool, status: 'running'}, {...tool, resultStatus: 'error'}, {...tool, name: 'image_generate'}];
  render({element, tools, expanded: true});
  assert.equal(element.children.length, 0);
  globalThis.document = { createElement: node };
  try {
    render({element, tools, expanded: false});
    assert.equal(element.children[0].children[0].children.length, 1);
  } finally { delete globalThis.document; }
});
