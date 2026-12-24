// Mutable drafts are scoped to one open studio. Only persist() makes writes.
import { parseDocument, stringify } from 'yaml';
export const Y = 'agent.yaml',
  S = 'system.md';
// The preference API uses the same flat field names as `agents set`.
const prefKeys = {
  provider: 'provider',
  model: 'model',
  max_turns: 'max_turns',
  search: 'search',
  'tools.enabled': 'tools_enabled',
  'tools.disabled': 'tools_disabled',
  'spawn.allowed_agents': 'spawn_allowed_agents',
  mcp: 'mcp',
};
const own = (o, k) => Object.hasOwn(o, k);
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
export const same = (v, w) => JSON.stringify(v) === JSON.stringify(w);
export const changed = (a) => Object.keys(a.files).filter((f) => a.base[f] !== a.files[f]);
export const dirty = (a) =>
  a.fresh || changed(a).length > 0 || Object.keys(preferencePatch(a)).length > 0;
export const get = (o, k) => k.split('.').reduce((v, key) => v?.[key], o);
export function validName(name, catalog) {
  return (
    typeof name === 'string' &&
    /^[\p{L}\p{N}_]+(?:[-. ][\p{L}\p{N}_]+)*$/u.test(name) &&
    [...name].length <= 64 &&
    !catalog.some((a) => a.name.toLowerCase() === name.toLowerCase())
  );
}
export function sourceEntry(entry) {
  return {
    name: entry.name,
    description: entry.description,
    model: entry.model,
    provider: entry.provider,
    source: entry.source,
    locked: entry.source !== 'user',
    builtin: entry.source === 'builtin',
    tab: 'editor',
    file: S,
    files: Object.create(null),
    base: Object.create(null),
    revisions: Object.create(null),
    exec: Object.create(null),
    entries: new Map(),
    dirs: new Set(),
    over: {},
    previous: {},
    loaded: false,
  };
}
// The file API can also address runtime data. Keep the editor on definition
// sources, never directory-clone a running agent's database, logs or secrets.
export function definitionPath(path) {
  if (typeof path !== 'string' || !path || /[\\\p{Cc}]/u.test(path)) return false;
  const parts = path.split('/');
  return (
    parts.every(
      (n) =>
        n &&
        !n.startsWith('.') &&
        !/^(?:memory|sessions?|history|credentials?|secrets?|cache|logs?|node_modules|__pycache__|backups?|tmp)$/i.test(
          n,
        ),
    ) && !/\.(?:db|db-wal|db-shm|sqlite\d*|key|pem|env|log|bak|cred\.json)$/i.test(path)
  );
}
function pathOK(a, f) {
  return (
    definitionPath(f) ||
    (a.builtin &&
      f.startsWith('recipes/') &&
      /\/(?:\.template.yaml|\.env)$/.test(f) &&
      definitionPath(f.slice(0, f.lastIndexOf('/'))))
  );
}
export async function listDir(api, a, dir = '') {
  if (a.fresh || a.dirs.has(dir)) return;
  const files = await api.files(a.name, dir || undefined);
  for (const info of files) {
    if (pathOK(a, info.path)) a.entries.set(info.path, info);
  }
  a.dirs.add(dir);
}
export async function loadFile(api, a, f) {
  if (own(a.files, f)) return a.files[f];
  if (a.fresh || !pathOK(a, f)) throw Error(`Not an agent source file: ${f}`);
  const info = a.entries.get(f);
  if (!info || info.kind !== 'file') throw Error(`File not found: ${f}`);
  if (info.size > 2 << 20) throw Error(`Too large for the text editor: ${f}`);
  const result = await api.read(a.name, f, { encoding: 'bytes' });
  if (typeof result.revision !== 'string' || !result.revision)
    throw Error(`Missing revision for ${f}`);
  let text;
  try {
    text = decoder.decode(result.content);
  } catch {
    throw Error(`Cannot edit binary file: ${f}`);
  }
  if (text.includes('\0')) throw Error(`Cannot edit binary file: ${f}`);
  a.files[f] = a.base[f] = text;
  a.exec[f] = result.executable;
  a.revisions[f] = result.revision;
  return text;
}
function acceptPreferences(a, result) {
  if (
    typeof result?.revision !== 'string' ||
    !result.revision ||
    !result.values ||
    Array.isArray(result.values) ||
    typeof result.values !== 'object'
  )
    throw Error('Missing preference revision or values.');
  const values = {};
  for (const [key, wire] of Object.entries(prefKeys)) {
    const v = result.values[wire];
    if (v == null || v === '' || (Array.isArray(v) && !v.length && key !== 'mcp')) continue;
    if (Array.isArray(v) && v.some((x) => typeof x !== 'string'))
      throw Error('Malformed preference');
    values[key] = key === 'mcp' ? v.map((name) => ({ name })) : v;
  }
  a.prefRevision = result.revision;
  a.over = values;
  a.previous = { ...a.over };
}
export async function load(api, entry) {
  if (entry.loaded) return entry;
  const a = sourceEntry(entry);
  await listDir(api, a);
  await Promise.all([loadFile(api, a, Y), a.entries.has(S) ? loadFile(api, a, S) : null]);
  if (!own(a.files, S)) a.files[S] = a.base[S] = '';
  if (api.preferences) {
    try {
      acceptPreferences(a, await api.preferences(a.name));
    } catch {
      a.prefError = 'Could not read preferences. Reload to try again.';
    }
  } else a.prefError = 'This host does not expose agent preferences.';
  a.canOverride = !!(a.builtin && a.prefRevision && api.updatePreferences);
  a.loaded = true;
  return a;
}
export function parse(a) {
  try {
    const doc = parseDocument(a.files[Y]);
    if (doc.errors.length) throw doc.errors[0];
    const cfg = doc.toJS({ maxAliasCount: 10 });
    if (!cfg || Array.isArray(cfg) || typeof cfg !== 'object')
      throw Error('Expected a YAML mapping.');
    if (cfg.tools != null && (typeof cfg.tools !== 'object' || Array.isArray(cfg.tools)))
      throw Error('tools must be a mapping.');
    if (cfg.max_turns != null && (!Number.isSafeInteger(cfg.max_turns) || cfg.max_turns < 0))
      throw Error('Max turns must be a non-negative whole number.');
    for (const key of ['model', 'provider', 'description', 'name', 'skills'])
      if (cfg[key] != null && typeof cfg[key] !== 'string') throw Error(`${key} must be text.`);
    for (const key of ['tools.enabled', 'tools.disabled', 'spawn.allowed_agents', 'include']) {
      const v = get(cfg, key);
      if (v != null && (!Array.isArray(v) || !v.every((x) => typeof x === 'string')))
        throw Error(`${key} must be a list of names.`);
    }
    if (
      cfg.mcp != null &&
      (!Array.isArray(cfg.mcp) || cfg.mcp.some((item) => typeof item?.name !== 'string'))
    )
      throw Error('mcp must be a list of server definitions.');
    if (cfg.search != null && typeof cfg.search !== 'boolean')
      throw Error('search must be true or false.');
    return { doc, cfg };
  } catch (err) {
    return { cfg: {}, error: err.message.split('\n')[0] };
  }
}
export function effective(a, k, cfg = parse(a).cfg) {
  if (k === 'tools.enabled' && a.over['tools.disabled']?.length) return undefined;
  if (
    k === 'tools.disabled' &&
    a.over['tools.enabled']?.length &&
    !a.over['tools.disabled']?.length
  )
    return undefined;
  return own(a.over, k) ? a.over[k] : get(cfg, k);
}
export function setFields(a, entries) {
  const { doc, cfg, error } = parse(a);
  if (error) throw Error(error);
  if (a.locked) {
    if (!a.canOverride) throw Error('Read-only agent. Make a copy to edit it.');
    const over = { ...a.over };
    for (const [k, v] of Object.entries(entries)) {
      if (!own(prefKeys, k)) throw Error(`${k} is not a preference.`);
      if (v === undefined || same(v, get(cfg, k))) delete over[k];
      else over[k] = v;
    }
    a.over = over;
    return;
  }
  let touched = false;
  for (const [k, v] of Object.entries(entries)) {
    const keys = k.split('.');
    if (same(get(cfg, k), v)) continue;
    if (v === undefined) {
      if (doc.hasIn(keys)) {
        doc.deleteIn(keys);
        touched = true;
      }
    } else {
      doc.setIn(keys, v);
      touched = true;
    }
  }
  if (touched) {
    const next = serialize(doc, a.files[Y]);
    // Don't let a structured edit silently discard unrelated custom YAML.
    const check = parse({ files: { [Y]: next } });
    if (check.error) throw Error(check.error + ' Edit in Raw instead.');
    a.files[Y] = next;
  }
}
function serialize(doc, src) {
  const out = doc.toString({ lineWidth: 0 });
  return (
    (src.startsWith('\ufeff') ? '\ufeff' : '') +
    (src.includes('\r\n') ? out.replace(/\n/g, '\r\n') : out)
  );
}
export function draft(name, description = '') {
  const a = sourceEntry({ name, source: 'user', description });
  a.fresh = a.loaded = true;
  a.files[Y] = stringify(
    {
      name,
      description,
      tools: { enabled: ['read_file', 'glob', 'grep'] },
      skills: 'none',
      max_turns: 40,
    },
    { lineWidth: 0 },
  );
  a.files[S] = '';
  return a;
}
export async function loadIncludes(api, a) {
  const missing = [];
  let budget = 32;
  const paths = parse(a).cfg.include || [];
  for (const f of new Set(paths)) {
    if (!definitionPath(f) || !f.endsWith('.md') || budget-- <= 0 || f.split('/').length > 12) {
      missing.push(f);
      continue;
    }
    if (own(a.files, f)) continue;
    try {
      const parts = f.split('/');
      for (let j = 1; j < parts.length; j++) await listDir(api, a, parts.slice(0, j).join('/'));
      await loadFile(api, a, f);
    } catch {
      missing.push(f);
    }
  }
  return missing;
}
export async function duplicate(api, source, name) {
  const a = draft(name),
    { doc, error, cfg } = parse(source);
  if (error) throw Error(error);
  doc.set('name', name);
  a.files[Y] = serialize(doc, source.files[Y]);
  a.files[S] = source.files[S];
  // Only embedded bundles are immutable, distributable trees. User copies
  // deliberately include prompts only, not scripts or arbitrary sibling files.
  if (source.builtin) {
    for (const [path, info] of source.entries) {
      if (info.kind === 'directory') await listDir(api, source, path);
      else if (path !== Y && path !== S) {
        a.files[path] = await loadFile(api, source, path);
        a.exec[path] = source.exec[path];
      }
    }
  } else {
    const missing = await loadIncludes(api, source);
    if (missing.length)
      throw Error(`Cannot copy these included Markdown files: ${missing.join(', ')}`);
    for (const path of cfg.include || []) if (path !== Y) a.files[path] = source.files[path];
  }
  return a;
}
export function preferencePatch(a) {
  const patch = {};
  for (const [key, wire] of Object.entries(prefKeys)) {
    if (same(a.over[key], a.previous[key])) continue;
    const v = a.over[key];
    patch[wire] = v === undefined ? null : key === 'mcp' ? v.map((s) => s.name) : v;
  }
  return patch;
}
export async function persist(api, a) {
  if (!dirty(a)) return;
  if (a.locked) {
    if (!a.canOverride || !a.prefRevision || changed(a).length)
      throw Error('The definition is read-only.');
    const patch = preferencePatch(a);
    if (!Object.keys(patch).length) return;
    const result = await api.updatePreferences(a.name, patch, { ifMatch: a.prefRevision });
    acceptPreferences(a, result);
    return;
  }
  const { error, cfg } = parse(a);
  if (error) throw Error(error);
  if (a.fresh && cfg.name !== a.name) throw Error('Set the name using the title above the draft.');
  const edits = Object.create(null),
    ifMatch = Object.create(null);
  for (const f of changed(a)) {
    const existing = own(a.base, f) && !(f === S && !a.entries.has(S));
    if (existing && !a.revisions[f])
      throw Error(`Missing revision for ${f}. Reload before saving.`);
    edits[f] = { content: a.files[f], ...(a.fresh && a.exec[f] ? { executable: true } : {}) };
    ifMatch[f] = existing ? a.revisions[f] : null;
  }
  if (a.fresh && Object.keys(edits).length === 0) throw Error('No agent definition to save.');
  if (a.fresh && !validName(a.name, await api.catalog()))
    throw Error('This name is already taken. Pick a different name.');
  const receipt = a.fresh
    ? await api.create(a.name, edits)
    : await api.update(a.name, edits, { ifMatch });
  for (const f of Object.keys(edits))
    if (!receipt?.revisions?.[f])
      throw Error(`Save not confirmed for ${f}. Check on disk before retrying.`);
  for (const f of Object.keys(edits)) {
    a.revisions[f] = receipt.revisions[f];
    a.base[f] = edits[f].content;
    a.entries.set(f, { kind: 'file', path: f });
  }
  a.fresh = false;
  a.description = parse(a).cfg.description;
}
