// Opens /files/*.md links in a rendered panel instead of a raw text tab.
// Only extension-owned DOM is created; app nodes are never moved or edited.
import { Marked } from './vendor/marked.esm.js';
import DOMPurify from './vendor/purify.es.mjs';

const MODES = ['side', 'modal', 'full'];
const MAX_BYTES = 5 * 1024 * 1024;
const KEY = 'term-llm:md-viewer';
const MIN_WIDTH = 360;
// Keep room for the sidebar plus a readable chat column. Mirrored in style.css.
const MIN_MAIN = 600;

const icons = {
  doc: '<path d="M5 2.5h6.5L15 6v11.5H5z"/><path d="M11.5 2.5V6H15M7.5 10h5M7.5 13h5"/>',
  refresh: '<path d="M16 8a6 6 0 1 0 0 4M16 3v5h-5"/>',
  copy: '<rect x="7" y="7" width="9.5" height="9.5" rx="1.5"/><path d="M13 7V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13H7"/>',
  check: '<path d="m4.5 10.5 3.5 3.5 7.5-8"/>',
  external: '<path d="M11 3.5h5.5V9M16.5 3.5 9 11M14 12v4.5H3.5V6H8"/>',
  side: '<rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><path d="M11.5 3.5v13"/>',
  modal: '<rect x="2.5" y="3.5" width="15" height="13" rx="1.5"/><rect x="5.5" y="6.5" width="9" height="7" rx="1"/>',
  full: '<path d="M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5"/>',
  exitFull: '<path d="M7.5 3v4.5H3M17 7.5h-4.5V3M12.5 17v-4.5H17M3 12.5h4.5V17"/>',
  close: '<path d="m5 5 10 10M15 5 5 15"/>',
};

const make = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const svg = (name) =>
  `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const load = (name, fallback) => {
  try {
    return localStorage.getItem(`${KEY}:${name}`) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (name, value) => {
  try {
    localStorage.setItem(`${KEY}:${name}`, String(value));
  } catch {
    /* Storage may be unavailable; the defaults still work. */
  }
};

// A same-origin link to a served markdown file, e.g. /files/notes.md or a
// Hub-rebased /node/dev-local/files/notes.md.
export function markdownFileURL(href, base = location.href) {
  let url;
  try {
    url = new URL(href, base);
  } catch {
    return null;
  }
  if (url.origin !== location.origin) return null;
  if (!/\/files\/[^?#]*\.(md|markdown|mdown|mkd)$/i.test(url.pathname)) return null;
  url.hash = '';
  return url;
}

export function slugify(text) {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-') || 'section'
  );
}

const marked = new Marked({ gfm: true, breaks: false });

export function renderMarkdown(source, fileURL) {
  // Front matter is metadata, not content.
  const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  const html = DOMPurify.sanitize(marked.parse(body), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select'],
    FORBID_ATTR: ['style'],
  });
  const template = document.createElement('template');
  template.innerHTML = html;
  const doc = template.content;
  const seen = new Map();
  for (const heading of doc.querySelectorAll('h1,h2,h3,h4,h5,h6')) {
    const base = slugify(heading.textContent || '');
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    heading.id = `mdv-${count ? `${base}-${count}` : base}`;
  }
  for (const anchor of doc.querySelectorAll('a[href]')) {
    const raw = anchor.getAttribute('href') || '';
    if (raw.startsWith('#')) {
      anchor.dataset.mdvFragment = slugify(decodeURIComponentSafe(raw.slice(1)));
      continue;
    }
    let url;
    try {
      url = new URL(raw, fileURL);
    } catch {
      anchor.removeAttribute('href');
      continue;
    }
    if (!/^(https?|mailto):$/.test(url.protocol)) {
      anchor.removeAttribute('href');
      continue;
    }
    anchor.href = url.href;
    if (url.protocol !== 'mailto:') {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
  }
  for (const image of doc.querySelectorAll('img[src]')) {
    try {
      const url = new URL(image.getAttribute('src') || '', fileURL);
      if (!/^https?:$/.test(url.protocol)) throw new Error('unsupported');
      image.src = url.href;
      image.loading = 'lazy';
      if (url.origin !== location.origin) image.referrerPolicy = 'no-referrer';
    } catch {
      image.remove();
    }
  }
  for (const table of doc.querySelectorAll('table')) {
    const wrap = make('div', 'mdv-table');
    table.replaceWith(wrap);
    wrap.append(table);
  }
  return doc;
}

function decodeURIComponentSafe(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function fileName(url) {
  return decodeURIComponentSafe(url.pathname.split('/').pop() || 'document.md');
}

export function activate(api) {
  const root = api.root || document.getElementById('root');
  const host = api.mount || document.body;
  let mode = MODES.includes(load('mode', 'side')) ? load('mode', 'side') : 'side';
  let lastWindowed = mode === 'full' ? 'side' : mode;
  let width = Number(load('width', 620)) || 620;
  let current = null; // { url, source }
  let controller = null;
  let returnFocus = null;
  let disposed = false;

  const backdrop = make('div', 'mdv-backdrop');
  backdrop.hidden = true;
  const panel = make('section', 'mdv');
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-labelledby', 'mdv-title');
  panel.tabIndex = -1;

  const resizer = make('div', 'mdv-resizer');
  resizer.setAttribute('role', 'separator');
  resizer.setAttribute('aria-orientation', 'vertical');
  resizer.setAttribute('aria-label', 'Resize markdown viewer');
  resizer.tabIndex = 0;

  const header = make('header', 'mdv-header');
  const titleWrap = make('div', 'mdv-titlewrap');
  const docIcon = make('span', 'mdv-doc-icon');
  docIcon.innerHTML = svg('doc');
  const title = make('h2', 'mdv-title');
  title.id = 'mdv-title';
  const path = make('span', 'mdv-path');
  const titleText = make('div', 'mdv-titletext');
  titleText.append(title, path);
  titleWrap.append(docIcon, titleText);

  const actions = make('div', 'mdv-actions');
  const button = (name, label, onClick) => {
    const node = make('button', 'mdv-btn');
    node.type = 'button';
    node.title = label;
    node.setAttribute('aria-label', label);
    node.innerHTML = svg(name);
    node.addEventListener('click', onClick);
    actions.append(node);
    return node;
  };
  const setIcon = (node, name, label) => {
    node.innerHTML = svg(name);
    node.title = label;
    node.setAttribute('aria-label', label);
  };
  const refreshBtn = button('refresh', 'Reload file', () => current && open(current.url));
  const copyBtn = button('copy', 'Copy markdown', copySource);
  const rawLink = make('a', 'mdv-btn');
  rawLink.target = '_blank';
  rawLink.rel = 'noopener noreferrer';
  rawLink.title = 'Open raw file in a new tab';
  rawLink.setAttribute('aria-label', rawLink.title);
  rawLink.innerHTML = svg('external');
  actions.append(rawLink);
  const sep = make('span', 'mdv-sep');
  actions.append(sep);
  const layoutBtn = button('modal', 'Show as modal', () =>
    setMode(mode === 'side' ? 'modal' : 'side'),
  );
  const fullBtn = button('full', 'Fullscreen', () =>
    setMode(mode === 'full' ? lastWindowed : 'full'),
  );
  button('close', 'Close', close);
  header.append(titleWrap, actions);

  const scroller = make('div', 'mdv-scroll');
  const article = make('article', 'markdown-body mdv-doc');
  const status = make('div', 'mdv-status');
  status.setAttribute('role', 'status');
  scroller.append(status, article);
  panel.append(resizer, header, scroller);
  host.append(backdrop, panel);

  function applyMode() {
    panel.dataset.mode = mode;
    backdrop.hidden = panel.hidden || mode === 'side';
    panel.setAttribute('aria-modal', String(mode !== 'side'));
    // Docked: narrow the app (like the host's right-docked terminal) so the
    // chat stays visible beside the panel. Styling only; no app node moves.
    document.documentElement.classList.toggle('mdv-docked', !panel.hidden && mode === 'side');
    setIcon(
      layoutBtn,
      mode === 'side' ? 'modal' : 'side',
      mode === 'side' ? 'Show as modal' : 'Dock to the right',
    );
    layoutBtn.hidden = mode === 'full';
    setIcon(fullBtn, mode === 'full' ? 'exitFull' : 'full', mode === 'full' ? 'Exit fullscreen' : 'Fullscreen');
  }

  function setMode(next) {
    mode = next;
    if (next !== 'full') lastWindowed = next;
    save('mode', next);
    applyMode();
  }

  function setStatus(text, kind = '') {
    status.textContent = text;
    status.dataset.kind = kind;
    status.hidden = !text;
  }

  async function open(url, fragment = '') {
    controller?.abort();
    const request = new AbortController();
    controller = request;
    const name = fileName(url);
    title.textContent = name;
    path.textContent = decodeURIComponentSafe(url.pathname.replace(/^.*?\/files\//, 'files/'));
    path.title = url.pathname;
    rawLink.href = url.href;
    panel.setAttribute('aria-busy', 'true');
    if (panel.hidden) {
      panel.hidden = false;
      applyMode();
      panel.focus({ preventScroll: true });
    }
    if (current?.url.href !== url.href) article.replaceChildren();
    setStatus('Loading…');
    try {
      const response = await fetch(url.href, {
        credentials: 'same-origin',
        cache: 'no-cache',
        signal: request.signal,
        headers: { Accept: 'text/markdown, text/plain;q=0.9, */*;q=0.1' },
      });
      if (!response.ok)
        throw new Error(response.status === 404 ? 'File not found.' : `Could not load file (HTTP ${response.status}).`);
      const length = Number(response.headers.get('Content-Length'));
      if (length > MAX_BYTES) throw new Error('File is too large to preview. Open the raw file instead.');
      const source = await response.text();
      if (source.length > MAX_BYTES) throw new Error('File is too large to preview. Open the raw file instead.');
      if (request.signal.aborted || disposed) return;
      const sameDoc = current?.url.href === url.href;
      const top = scroller.scrollTop;
      current = { url, source };
      article.replaceChildren(renderMarkdown(source, url));
      setStatus(source.trim() ? '' : 'This file is empty.');
      if (fragment) scrollToFragment(fragment);
      else scroller.scrollTop = sameDoc ? top : 0;
    } catch (error) {
      if (request.signal.aborted) return;
      setStatus(error instanceof Error ? error.message : String(error), 'error');
    } finally {
      if (controller === request) {
        controller = null;
        panel.removeAttribute('aria-busy');
      }
    }
  }

  function scrollToFragment(slug) {
    const target = article.querySelector(`#${CSS.escape(`mdv-${slug}`)}`);
    target?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function close() {
    controller?.abort();
    panel.hidden = true;
    backdrop.hidden = true;
    applyMode();
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    returnFocus = null;
  }

  async function copySource() {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(current.source);
      setIcon(copyBtn, 'check', 'Copied');
      copyBtn.dataset.done = '';
      setTimeout(() => {
        setIcon(copyBtn, 'copy', 'Copy markdown');
        delete copyBtn.dataset.done;
      }, 1400);
    } catch {
      setStatus('Clipboard unavailable.', 'error');
    }
  }

  // Capture so the app's own link handling never opens the raw file first.
  // Modified clicks keep the browser's normal behaviour (new tab, download).
  function onClick(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!anchor || anchor.hasAttribute('download')) return;
    const url = markdownFileURL(anchor.href);
    if (!url) return;
    event.preventDefault();
    event.stopPropagation();
    if (!panel.contains(anchor)) returnFocus = anchor;
    const hash = new URL(anchor.href).hash.slice(1);
    open(url, hash ? slugify(decodeURIComponentSafe(hash)) : '');
  }

  function onArticleClick(event) {
    const anchor = event.target instanceof Element ? event.target.closest('a') : null;
    if (anchor?.dataset.mdvFragment) {
      event.preventDefault();
      scrollToFragment(anchor.dataset.mdvFragment);
    }
  }

  function onKeydown(event) {
    if (panel.hidden || event.key !== 'Escape') return;
    // In docked mode Esc belongs to the app unless focus is inside the panel.
    if (mode === 'side' && !panel.contains(document.activeElement)) return;
    event.preventDefault();
    event.stopPropagation();
    if (mode === 'full') setMode(lastWindowed);
    else close();
  }

  // Docked-width drag handle (pointer and keyboard).
  function clampWidth(value) {
    return Math.round(Math.min(Math.max(value, MIN_WIDTH), Math.max(MIN_WIDTH, innerWidth - MIN_MAIN)));
  }
  function setWidth(value) {
    width = clampWidth(value);
    document.documentElement.style.setProperty('--mdv-width', `${width}px`);
    resizer.setAttribute('aria-valuenow', String(width));
  }
  resizer.addEventListener('pointerdown', (event) => {
    if (mode !== 'side') return;
    event.preventDefault();
    resizer.setPointerCapture(event.pointerId);
    panel.dataset.resizing = '';
    document.documentElement.classList.add('mdv-resizing');
    const move = (e) => setWidth(innerWidth - e.clientX);
    const up = () => {
      resizer.removeEventListener('pointermove', move);
      delete panel.dataset.resizing;
      document.documentElement.classList.remove('mdv-resizing');
      save('width', width);
    };
    resizer.addEventListener('pointermove', move);
    resizer.addEventListener('pointerup', up, { once: true });
    resizer.addEventListener('pointercancel', up, { once: true });
  });
  resizer.addEventListener('keydown', (event) => {
    const step = event.shiftKey ? 80 : 24;
    if (event.key === 'ArrowLeft') setWidth(width + step);
    else if (event.key === 'ArrowRight') setWidth(width - step);
    else return;
    event.preventDefault();
    save('width', width);
  });
  resizer.addEventListener('dblclick', () => {
    setWidth(620);
    save('width', width);
  });

  backdrop.addEventListener('click', close);
  article.addEventListener('click', onArticleClick);
  // Links inside the panel (other .md files) reuse the panel too.
  panel.addEventListener('click', onClick, true);
  root.addEventListener('click', onClick, true);
  document.addEventListener('keydown', onKeydown, true);
  setWidth(width);
  applyMode();

  function dispose() {
    if (disposed) return;
    disposed = true;
    controller?.abort();
    root.removeEventListener('click', onClick, true);
    panel.removeEventListener('click', onClick, true);
    document.removeEventListener('keydown', onKeydown, true);
    window.removeEventListener('pagehide', dispose);
    panel.remove();
    backdrop.remove();
    document.documentElement.classList.remove('mdv-docked', 'mdv-resizing');
    document.documentElement.style.removeProperty('--mdv-width');
  }
  window.addEventListener('pagehide', dispose, { once: true });
  return dispose;
}
