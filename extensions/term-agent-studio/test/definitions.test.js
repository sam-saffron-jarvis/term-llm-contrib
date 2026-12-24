import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  Y,
  S,
  sourceEntry,
  load,
  listDir,
  loadFile,
  loadIncludes,
  parse,
  validName,
  duplicate,
  draft,
  dirty,
  changed,
  persist,
  setFields,
  effective,
  preferencePatch,
  definitionPath,
} from '../src/definitions.js';
const yaml = `name: writer\ndescription: Write a report. # preserve\nsearch: true\nmax_turns: 9\ntools:\n  enabled: [read_file]\ncustom_field: true\n`;
function fixture(values = {}, files = { [Y]: yaml, [S]: 'Body' }) {
  const calls = [];
  const api = {
    async files(n, dir = '') {
      calls.push(['list', n, dir]);
      const rows = new Map();
      const prefix = dir ? dir + '/' : '';
      for (const [path, content] of Object.entries(files))
        if (path.startsWith(prefix)) {
          const rest = path.slice(prefix.length).split('/');
          const key = prefix + rest[0];
          rows.set(key, {
            kind: rest.length === 1 ? 'file' : 'directory',
            path: key,
            size: content.length,
          });
        }
      return [...rows.values()];
    },
    async read(n, f) {
      calls.push(['read', n, f]);
      assert.ok(Object.hasOwn(files, f));
      return {
        content: typeof files[f] === 'string' ? new TextEncoder().encode(files[f]) : files[f],
        revision: f + '-v1',
        executable: f.endsWith('.sh'),
      };
    },
    async preferences() {
      return { revision: 'r1', values };
    },
    async updatePreferences(n, patch, opts) {
      calls.push(['prefs', n, patch, opts]);
      return { revision: 'r2', values: { ...values, ...patch } };
    },
    async catalog() {
      return [{ name: 'writer' }];
    },
    async update(n, edits, opts) {
      calls.push(['update', n, edits, opts]);
      return { revisions: Object.fromEntries(Object.keys(edits).map((k) => [k, k + '-v2'])) };
    },
    async create(n, edits) {
      calls.push(['create', n, edits]);
      return { revisions: Object.fromEntries(Object.keys(edits).map((k) => [k, k + '-v1'])) };
    },
  };
  return {
    api,
    calls,
    open: (source = 'user') => load(api, sourceEntry({ name: 'writer', source })),
  };
}
test('user field edits preserve unknown keys, comments and prompt bytes', async () => {
  const { api, calls, open } = fixture();
  const a = await open();
  setFields(a, { description: 'Quote: #not a comment', 'spawn.allowed_agents': ['reviewer'] });
  assert.deepEqual(changed(a), [Y]);
  assert.match(a.files[Y], /# preserve/);
  assert.equal(parse(a).cfg.custom_field, true);
  assert.equal(parse(a).cfg.description, 'Quote: #not a comment');
  await persist(api, a);
  assert.deepEqual(Object.keys(calls.at(-1)[2]), [Y]);
  assert.equal(calls.at(-1)[3].ifMatch[Y], Y + '-v1');
  assert.equal(dirty(a), false);
  setFields(a, { max_turns: 10 });
  await persist(api, a);
  assert.equal(calls.at(-1)[3].ifMatch[Y], Y + '-v2');
});
test('a missing system.md is optional and new paths require absence', async () => {
  const { api, calls, open } = fixture({}, { [Y]: yaml });
  const a = await open();
  assert.equal(a.files[S], '');
  assert.ok(!dirty(a));
  a.files[S] = 'Hi';
  a.files['file.md'] = '';
  await persist(api, a);
  assert.deepEqual({ ...calls.at(-1)[3].ifMatch }, { [S]: null, 'file.md': null });
});
test('conflict and incomplete receipts preserve the draft and never retry writes', async () => {
  const { api, open } = fixture();
  const a = await open();
  a.files[S] = 'Change';
  let count = 0;
  api.update = async () => {
    count++;
    throw Object.assign(new Error('changed'), { status: 409 });
  };
  await assert.rejects(persist(api, a), { status: 409 });
  assert.equal(count, 1);
  api.update = async () => ({});
  await assert.rejects(persist(api, a), /not confirmed/);
  assert.equal(a.files[S], 'Change');
  assert.equal(a.base[S], 'Body');
  assert.ok(dirty(a));
});
test('malformed YAML is repairable in raw and blocks writes', async () => {
  const { api, open } = fixture();
  const a = await open();
  for (const input of [
    'name: [',
    '---\nname: a\n---\nname: b',
    'tools: {enabled: 7}',
    'mcp: [7]',
  ]) {
    a.files[Y] = input;
    assert.ok(parse(a).error);
    await assert.rejects(persist(api, a));
  }
  a.files[Y] = yaml;
  assert.equal(dirty(a), false);
});
test('built-ins write a flat revision-guarded patch only, reset by null', async () => {
  const { api, calls, open } = fixture({
    model: 'original',
    max_turns: 20,
    tools_disabled: ['shell'],
  });
  const a = await open('builtin');
  assert.equal(effective(a, 'tools.enabled'), undefined);
  assert.equal(effective(a, 'max_turns'), 20);
  assert.throws(() => setFields(a, { skills: 'all' }));
  setFields(a, {
    search: false,
    model: undefined,
    'tools.disabled': undefined,
    'tools.enabled': ['grep'],
    mcp: [],
  });
  assert.deepEqual(preferencePatch(a), {
    search: false,
    model: null,
    tools_disabled: null,
    tools_enabled: ['grep'],
    mcp: [],
  });
  assert.equal(a.files[Y], yaml);
  await persist(api, a);
  assert.equal(calls.at(-1)[0], 'prefs');
  assert.deepEqual(calls.at(-1)[3], { ifMatch: 'r1' });
  assert.equal(a.prefRevision, 'r2');
  assert.equal(dirty(a), false);
  a.files[S] = 'bad';
  await assert.rejects(persist(api, a), /read-only/);
});
test('an older host or failed preference read cannot save preferences, even after reload', async () => {
  const { api, open } = fixture({ model: 'a' });
  const a = await open('builtin');
  assert.equal(a.canOverride, true);
  api.preferences = async () => {
    throw Error('forbidden');
  };
  const b = await load(api, sourceEntry(a));
  assert.equal(b.canOverride, false);
  assert.throws(() => setFields(b, { model: 'b' }));
  delete api.preferences;
  const c = await open('builtin');
  assert.equal(c.canOverride, false);
  const d = await open('search-path');
  assert.equal(d.locked, true);
  assert.throws(() => setFields(d, { model: 'b' }));
});
test('user preferences are previewed separately and never written with YAML', async () => {
  const { api, calls, open } = fixture({ search: false, model: 'override' });
  const a = await open();
  setFields(a, { model: 'source' });
  assert.equal(effective(a, 'model'), 'override');
  assert.equal(parse(a).cfg.model, 'source');
  await persist(api, a);
  assert.equal(calls.at(-1)[0], 'update');
  assert.equal(effective(a, 'search'), false);
});
test('directory reads and user copies exclude unrelated state and scripts', async () => {
  const { api, calls, open } = fixture(
    { model: 'chosen' },
    {
      [Y]: yaml + 'include: [prompts/hints.md]\n',
      [S]: 'Hello',
      'prompts/hints.md': 'hints',
      'prompts/other.md': 'other',
      'scripts/foo.sh': 'run',
      'memory.db': 'NO',
      'memory/private.md': 'NO',
      '.env': 'NO',
    },
  );
  const a = await open();
  assert.equal(a.entries.has('memory'), false);
  assert.equal(a.entries.has('memory.db'), false);
  assert.equal(a.entries.has('.env'), false);
  const copy = await duplicate(api, a, 'copy');
  assert.equal(parse(copy).cfg.name, 'copy');
  assert.deepEqual(Object.keys(copy.files), [Y, S, 'prompts/hints.md']);
  assert.equal(effective(copy, 'model'), undefined);
  assert.deepEqual(
    calls.filter(([op]) => op === 'read').map((r) => r[2]),
    [Y, S, 'prompts/hints.md'],
  );
  assert.ok(dirty(copy));
  await persist(api, copy);
  assert.equal(calls.at(-1)[0], 'create');
  assert.ok(!dirty(copy));
});
test('embedded copy includes nested supporting source without inheriting overrides', async () => {
  const { api, open } = fixture(
    { max_turns: 25 },
    { [Y]: yaml, [S]: 'Hello', 'recipes/test/compose.yaml': 'x', 'scripts/helper.sh': 'run' },
  );
  const a = await open('builtin');
  const copy = await duplicate(api, a, 'copy');
  assert.equal(copy.files['recipes/test/compose.yaml'], 'x');
  assert.equal(copy.exec['scripts/helper.sh'], true);
  assert.equal(effective(copy, 'max_turns'), 9);
  assert.equal(copy.locked, false);
});
test('bounded reads fail closed on binary and missing includes', async () => {
  const { api, open } = fixture(
    {},
    { [Y]: yaml + 'include: [missing.md]\n', 'scripts/blob': new Uint8Array([255]) },
  );
  const a = await open();
  await listDir(api, a, 'scripts');
  await assert.rejects(loadFile(api, a, 'scripts/blob'), /binary/);
  assert.deepEqual(await loadIncludes(api, a), ['missing.md']);
  await assert.rejects(duplicate(api, a, 'copy'), /missing.md/);
  assert.ok(!dirty(a));
});
test('names and copy-on-create cannot silently shadow the catalog', async () => {
  for (const bad of ['../x', 'a/b', 'a\\b', 'a--b', '.sh', 'Writer', 'x'.repeat(65), ''])
    assert.ok(!validName(bad, [{ name: 'writer' }]));
  assert.ok(validName('שלום-world 2', []));
  for (const bad of ['../file', '.env', 'memory/x', 'secrets/x', 'memory.db-wal', 'user.cred.json'])
    assert.ok(!definitionPath(bad));
  const { api } = fixture();
  const a = draft('writer');
  await assert.rejects(persist(api, a), /taken/);
  assert.equal(dirty(a), true);
});

test('viewing a script does not turn it into a copyable Markdown include', async () => {
  const { api, open } = fixture(
    {},
    {
      [Y]: yaml + 'include: [scripts/helper.sh]\n',
      [S]: 'Prompt',
      'scripts/helper.sh': 'echo test',
    },
  );
  const a = await open();
  await listDir(api, a, 'scripts');
  await loadFile(api, a, 'scripts/helper.sh');
  await assert.rejects(duplicate(api, a, 'copy'), /helper.sh/);
});
