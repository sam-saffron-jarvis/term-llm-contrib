// The host owns transcript visibility, snippets and offscreen turns. DOM rows
// are anchors for measuring the viewport, never a count of the conversation.
function el(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function button(cls, label, action, ...children) {
  const b = el('button', cls);
  b.type = 'button';
  b.setAttribute('aria-label', label);
  b.append(...children);
  b.onclick = action;
  return b;
}
// A long tool run can exhaust the host's row budget after just a few prompts.
// Fill a short tail page, but cap both requests and retained entries. A cursor
// can point at a tool row; don't substitute the first prompt's ID for it.
export async function readPromptPage(api, params, signal) {
  const limit = 250;
  const first = await api.prompts({ ...params, limit, signal });
  if (params.before || params.after || first.totalExact) return first;

  let page = first;
  for (let extra = 0; extra < 2 && page.prompts.length < limit && page.nextBefore; extra++) {
    if (signal.aborted) return first;
    let older;
    try {
      older = await api.prompts({
        before: page.nextBefore,
        limit: limit - page.prompts.length,
        signal,
      });
    } catch {
      // A failed optional read shouldn't discard a usable tail.
      break;
    }
    if (
      older.sessionId !== first.sessionId ||
      older.rev !== first.rev ||
      older.nextBefore === page.nextBefore
    )
      break;
    const prompts = [...older.prompts, ...page.prompts];
    page = { ...first, prompts, nextBefore: older.nextBefore };
    // Only the host can confirm a count. Reaching the start isn't proof:
    // a row too large to inspect may have been skipped.
    if (
      older.totalExact &&
      older.total >= prompts.length &&
      (older.nextBefore || older.total === prompts.length)
    ) {
      const offset = older.total - prompts.length;
      return {
        ...page,
        totalExact: true,
        total: older.total,
        prompts: prompts.map((entry, i) => ({ ...entry, ordinal: offset + i + 1 })),
      };
    }
  }
  return page;
}

export function activate(ui) {
  if (!ui.transcript) return;
  let mounted, stop;
  function bind() {
    const messages = ui.root.querySelector('#appMain > #chatScroll > #messages');
    if (mounted === messages) return;
    stop?.();
    mounted = messages;
    stop = messages ? attach(ui, messages) : null;
  }
  // App may still be booting at activation. Rebind if the host replaces the
  // transcript (e.g. signing back in), not on each streaming text mutation.
  const lifecycle = new MutationObserver(() => {
    if (!mounted?.isConnected) bind();
  });
  lifecycle.observe(ui.root, { childList: true, subtree: true });
  ui.onSessionChanged(bind);
}
function attach(ui, messages) {
  const sc = messages.parentElement,
    main = sc.parentElement;
  const phoneOffset = 64; // Clear the 63px floating prompt bar.
  const mobile = matchMedia('(max-width: 767px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController(),
    opts = { signal: controller.signal };
  const layer = el('nav', 'tb-nav');
  layer.setAttribute('aria-label', 'Prompt navigation');
  layer.hidden = true;
  // A sibling overlay, never a wrapper or a child of the scrolling messages.
  main.append(layer);
  const icon = (name) => ui.icon(name);
  const dialog = el('dialog', 'tb-dialog');
  dialog.setAttribute('aria-label', 'Your prompts');
  ui.mount.append(dialog);
  const upper = el('div', 'tb-edge tb-upper'),
    lower = el('div', 'tb-edge tb-lower');
  const upText = el('span', ''),
    downText = el('span', ''),
    countText = el('span', '');
  const up = button('header-action tb-quote', 'Back', back, icon('arrow-up'), upText);
  const down = button('header-action tb-quote', 'Next prompt', next, icon('arrow-down'), downText);
  const count = button('header-action tb-count', 'Your prompts', openList, icon('menu'), countText);
  const topPair = el('div', 'tb-pair'),
    bottomPair = el('div', 'tb-pair');
  topPair.append(up, el('i', ''), count);
  bottomPair.append(down);
  const end = button('btn primary tb-end', 'Go to end', goEnd, icon('arrow-down'));
  lower.inert = true;
  upper.append(topPair);
  lower.append(bottomPair, end);
  const rail = el('div', 'tb-rail'),
    ticks = el('div', 'tb-ticks'),
    preview = el('div', 'tb-preview');
  const number = button('tb-number', 'Your prompts', openList);
  const tail = button('btn primary tb-tail', 'Go to end', goEnd, icon('arrow-down'));
  const strip = el('div', 'tb-strip');
  strip.append(number, ticks);
  rail.append(strip, preview, tail);
  layer.append(upper, lower, rail);
  for (const b of [number, count]) b.setAttribute('aria-haspopup', 'dialog');
  preview.hidden = true;
  const sheet = card(dialog, true),
    pop = card(preview, false);
  let session,
    entries = [],
    active = 0,
    previous = -1,
    mounted = [],
    frame,
    closeTimer,
    dirty = true,
    resized = true;
  let revision = 0,
    signature = '',
    scrollFrame,
    target = null,
    spotlight;
  let rowButtons = [],
    tickButtons = [],
    available = false,
    atEnd = false;
  const api = ui.transcript;
  let page,
    browse,
    query = {},
    jumped = false,
    requestedRev,
    refreshTimer,
    read,
    navigation;
  const notice = el('div', 'tb-notice');
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  layer.append(notice);
  let noticeTimer;
  function feedback(text) {
    clearTimeout(noticeTimer);
    notice.textContent = text;
    notice.hidden = false;
    noticeTimer = setTimeout(() => (notice.hidden = true), 3500);
  }
  function card(host, modal) {
    const box = el('div', 'tb-card'),
      head = el('div', 'tb-heading', 'Your prompts');
    if (modal) head.append(button('header-action', 'Close', () => dialog.close(), icon('close')));
    const list = el('div', 'tb-rows'),
      foot = el('div', 'tb-foot');
    function pager(label, dir) {
      const b = button('chip-popover-item tb-earlier', label, () => more(dir), label);
      b.hidden = true;
      return b;
    }
    const earlier = pager('Earlier prompts', 'before'),
      later = pager('Later prompts', 'after');
    foot.append(button('header-action', 'Go to end', goEnd, icon('arrow-down'), 'Go to end'));
    box.append(head, earlier, list, later, foot);
    host.append(box);
    return { list, earlier, later, foot };
  }
  // Keep just the active page and, while browsing, one other page.
  async function fetchPage(params) {
    read?.abort();
    const req = (read = new AbortController());
    try {
      const data = await readPromptPage(api, params, req.signal);
      if (!req.signal.aborted && session && data.sessionId === session) return data;
    } catch (e) {
      if (!req.signal.aborted && e.name !== 'AbortError') {
        if (dialog.open) dialog.close();
        feedback('Could not load prompts');
      }
    } finally {
      if (read === req) read = null;
    }
  }
  function install(data, params) {
    page = data;
    query = params;
    entries = data.prompts.map((item) => ({ ...item, text: item.snippet }));
    dirty = resized = true;
    revision++;
    renderList();
    schedule();
  }
  async function refresh(params = query) {
    if (!session || browse || navigation || controller.signal.aborted) return;
    const data = await fetchPage(params);
    if (data) {
      install(data, params);
    }
  }
  function queueRefresh() {
    clearTimeout(refreshTimer);
    if (!controller.signal.aborted && session && (!page || requestedRev > page.rev))
      refreshTimer = setTimeout(() => refresh(), page ? 280 : 60);
  }
  function restoreList() {
    if (browse) {
      browse = null;
      renderList();
    }
    queueRefresh();
  }
  async function more(dir, step = false) {
    const source = step ? page : browse?.data || page;
    const cursor = dir === 'before' ? source?.nextBefore : source?.nextAfter;
    if (!cursor) return;
    clearTimeout(refreshTimer);
    const params = { [dir]: cursor };
    const data = await fetchPage(params);
    if (!data || (!step && !dialog.open && preview.hidden)) return;
    const entry = dir === 'before' ? data.prompts.at(-1) : data.prompts[0];
    if (step && entry) return jump(entry, data, params);
    if (step) openList();
    browse = { data, params };
    renderList();
    const c = dialog.open ? sheet : pop;
    c.list.scrollTop = dir === 'before' ? c.list.scrollHeight : 0;
  }
  function renderList() {
    const source = browse?.data || page;
    rowButtons = [];
    for (const c of [sheet, pop]) {
      c.earlier.hidden = !source?.nextBefore;
      c.later.hidden = !source?.nextAfter;
      const buttons = (source?.prompts || []).map((item) => {
        const b = button(
          'chip-popover-item',
          `Prompt ${item.ordinal ?? ''}: ${item.snippet}`,
          () => jump(item, source, browse?.params || query),
          el('small', '', item.ordinal ?? '·'),
          el('span', '', item.snippet),
        );
        b.lastChild.dir = 'auto';
        return b;
      });
      rowButtons.push(buttons);
      c.list.replaceChildren(...buttons);
      if (!buttons.length && source)
        c.list.append(el('div', 'tb-empty', 'No indexed prompts in this range'));
    }
    signature = '';
    schedule();
  }
  function hide() {
    clearTimeout(closeTimer);
    if (!preview.hidden) {
      preview.hidden = true;
      if (!dialog.open) restoreList();
    }
  }
  function cancel() {
    cancelAnimationFrame(scrollFrame);
    target = null;
  }
  dialog.addEventListener('close', restoreList, opts);
  function goEnd() {
    read?.abort();
    navigation?.abort();
    navigation = null;
    cancel();
    hide();
    if (dialog.open) dialog.close();
    restoreList();
    const alreadyLive = !jumped;
    api.returnToLatest();
    if (alreadyLive && (query.before || query.after)) refresh({});
  }
  function back() {
    const i = target ? entries.indexOf(target) - 1 : previous;
    if (i >= 0) jump(entries[i]);
    else more('before', true);
  }
  function next() {
    const e = entries[(target ? entries.indexOf(target) : active) + 1];
    if (e) jump(e);
    else if (page?.nextAfter) more('after', true);
    else goEnd();
  }
  async function jump(entry, source = page, params = query) {
    if (!entry || source?.sessionId !== session) return;
    navigation?.abort();
    const req = (navigation = new AbortController());
    read?.abort();
    cancel();
    hide();
    if (dialog.open) dialog.close();
    restoreList();
    try {
      const local = entries.find((e) => e.id === entry.id);
      if (local?.row && messages.contains(local.row)) return glide(local);
      const result = await api.jumpTo(entry.id, {
        sessionId: session,
        rev: source.rev,
        signal: req.signal,
      });
      if (req.signal.aborted) return;
      if (!result.ok) {
        if (result.mode !== 'aborted') {
          feedback(
            result.mode === 'too_large' ? 'Turn too large to open here' : 'Prompt unavailable',
          );
          if (result.mode === 'stale' || result.mode === 'not_found')
            queueMicrotask(() => refresh({}));
        }
        return;
      }
      if (page !== source) install(source, params);
      dirty = true;
      schedule();
      // Core positions the selected row, not the start of the fetched page.
      // Only clear the floating phone controls if they overlap that row.
      if (mobile.matches && entry.ordinal !== 1) {
        requestAnimationFrame(() => {
          if (req.signal.aborted || session !== source.sessionId || navigation) return;
          const row = messages.querySelector(`article.message.user[data-durable-id="${entry.id}"]`);
          if (!row) return;
          const top = row.getBoundingClientRect().top - sc.getBoundingClientRect().top;
          if (top >= 0 && top < phoneOffset) sc.scrollTop += top - phoneOffset;
        });
      }
    } catch (e) {
      if (!req.signal.aborted && e.name !== 'AbortError') feedback('Could not open prompt');
    } finally {
      if (navigation === req) {
        navigation = null;
        queueRefresh();
      }
    }
  }
  function glide(entry) {
    const row = entry.row,
      start = sc.scrollTop,
      began = performance.now();
    const offset = mobile.matches ? phoneOffset : 16;
    const delta = () => row.getBoundingClientRect().top - sc.getBoundingClientRect().top - offset;
    const duration = reduced.matches ? 0 : Math.min(300, 110 + Math.abs(delta()) * 0.12);
    target = entry;
    // Recompute the destination during a prepend or a late image reflow.
    function move(now) {
      if (!messages.contains(row) || session !== messages.dataset.sessionId) {
        cancel();
        return;
      }
      const f = duration ? Math.min(1, Math.max(0, (now - began) / duration)) : 1;
      const dest = entry.ordinal === 1 ? 0 : sc.scrollTop + delta();
      sc.scrollTop = start + (dest - start) * (1 - (1 - f) ** 3);
      if (f < 1) {
        scrollFrame = requestAnimationFrame(move);
        return;
      }
      target = null;
      spotlight?.cancel();
      if (!reduced.matches)
        spotlight = row
          .querySelector('.message-body')
          ?.animate?.(
            [{ boxShadow: '0 0 0 2px var(--text-muted)' }, { boxShadow: '0 0 0 2px transparent' }],
            { duration: 850, easing: 'ease-in' },
          );
    }
    move(began);
  }
  function reveal(list, row) {
    if (!row) return;
    const dy = row.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (dy < 0) list.scrollTop += dy;
    else if (dy + row.offsetHeight > list.clientHeight)
      list.scrollTop += dy + row.offsetHeight - list.clientHeight;
  }
  function openList() {
    if (!available || dialog.open) return;
    hide();
    cancel();
    dialog.showModal();
    const selected = sheet.list.children[active];
    selected?.focus({ preventScroll: true });
    reveal(sheet.list, selected);
  }
  function show() {
    clearTimeout(closeTimer);
    if (!available || mobile.matches || dialog.open || !preview.hidden) return;
    preview.hidden = false;
    reveal(pop.list, pop.list.children[active]);
  }
  strip.onpointerenter = (e) => {
    if (e.pointerType === 'mouse') show();
  };
  rail.onpointerleave = () => {
    closeTimer = setTimeout(hide, 140);
  };
  preview.onpointerenter = () => clearTimeout(closeTimer);
  rail.onfocusin = (e) => {
    if (e.target.matches(':focus-visible')) show();
  };
  rail.onfocusout = (e) => {
    if (!rail.contains(e.relatedTarget)) hide();
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  function rows() {
    const byId = new Map(
      entries.map((e, i) => {
        e.row = null;
        e.index = i;
        return [e.id, e];
      }),
    );
    mounted = [];
    for (const row of messages.querySelectorAll(':scope > article.message.user')) {
      const e = byId.get(Number(row.dataset.durableId));
      if (e) {
        e.row = row;
        mounted.push(e);
      }
    }
    if (target) {
      target = byId.get(target.id);
      if (!target?.row) cancel();
    }
  }
  function buildTicks() {
    const amount = Math.max(
      1,
      Math.min(entries.length, 16, Math.floor((sc.clientHeight - 96) / 21)),
    );
    tickButtons = [];
    for (let i = 0; i < amount && entries.length; i++) {
      const b = button('tb-tick', 'Jump to prompt', () => jump(entries[+b.dataset.index]));
      b.tabIndex = -1; // The count opens the complete keyboard-accessible list.
      b.onpointerenter = () => {
        if (preview.hidden) return;
        const row = pop.list.children[+b.dataset.index];
        row?.classList.add('tb-hover');
        reveal(pop.list, row);
      };
      b.onpointerleave = () => pop.list.querySelector('.tb-hover')?.classList.remove('tb-hover');
      tickButtons.push(b);
    }
    ticks.replaceChildren(...tickButtons);
  }
  function update() {
    frame = 0;
    if (messages.dataset.sessionId !== session) {
      layer.hidden = true;
      return;
    }
    if (dirty) {
      rows();
      dirty = false;
    }
    const height = sc.clientHeight,
      y = sc.scrollTop,
      remaining = sc.scrollHeight - height - y;
    available =
      !!page &&
      (entries.length > 0 || page.nextBefore || page.nextAfter) &&
      height > 145 &&
      (sc.scrollHeight - height > 2 ||
        jumped ||
        page.nextBefore ||
        page.nextAfter ||
        entries.length > mounted.length) &&
      !messages.hasAttribute('aria-busy') &&
      !!sc.clientWidth;
    if (!available) {
      layer.hidden = true;
      hide();
      if (dialog.open) dialog.close();
      signature = '';
      return;
    }
    const box = sc.getBoundingClientRect();
    if (resized) {
      const parent = main.getBoundingClientRect();
      layer.style.top = `${box.top - parent.top}px`;
      layer.style.height = `${height}px`;
      layer.style.setProperty('--tb-width', `${Math.max(160, Math.min(325, box.width - 70))}px`);
      buildTicks();
      resized = false;
      signature = '';
    }
    const phone = mobile.matches;
    const offset = phone ? phoneOffset : 16;
    const threshold = box.top + offset + 4;
    let lo = 0,
      hi = mounted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (mounted[mid].row.getBoundingClientRect().top <= threshold) lo = mid + 1;
      else hi = mid;
    }
    const current = mounted[Math.max(0, lo - 1)];
    atEnd = !jumped && remaining <= 1;
    active = atEnd && !page.nextAfter ? entries.length - 1 : (current?.index ?? -1);
    const here = entries[active];
    const top = here?.row?.getBoundingClientRect().top - box.top;
    previous = top < (here?.ordinal === 1 ? 0 : offset - 8) ? active : active - 1;
    const atTop = y <= 1 && !page.nextBefore && active <= 0 && entries.length > 0;
    // The loaded rows may end well before the latest reply.
    // Separate reveal and dismiss distances keep small reversals from flickering.
    const showLower = phone && (jumped || (lower.inert ? remaining >= 400 : remaining > 200));
    const key = [revision, phone, active, previous, atTop, atEnd, showLower, jumped, !!browse].join('/');
    if (signature === key) return;
    if (phone && (layer.hidden || !rail.hidden)) wakePhone();
    if (!phone && (layer.hidden || rail.hidden || !signature)) wakeRail();
    signature = key;
    layer.hidden = false;
    upper.hidden = !phone || atTop || (previous < 0 && !page.nextBefore && active >= 0);
    lower.hidden = !phone;
    lower.inert = !showLower;
    rail.hidden = phone;
    tail.hidden = atEnd;
    if (phone) hide();
    if (!upper.hidden) {
      upText.textContent = entries[previous]?.text || 'Earlier prompts';
      up.title = (previous === active ? 'Back to prompt: ' : 'Previous: ') + upText.textContent;
      up.setAttribute('aria-label', up.title);
    }
    const later = entries[active + 1];
    bottomPair.hidden = !later && !page.nextAfter;
    downText.textContent = later?.text || 'Later prompts';
    down.title = 'Next: ' + downText.textContent;
    down.setAttribute('aria-label', down.title);
    const total = entries.length;
    const pos = here?.ordinal ?? '…',
      size = page.total ?? '…';
    const minimum = total ? `${total}+` : '?';
    countText.textContent = page.totalExact ? `${pos} / ${size}` : minimum;
    number.textContent = page.totalExact ? `${pos}/${size}` : minimum;
    rail.classList.toggle('tb-wide', number.textContent.length > 6);
    for (const b of [number, count]) {
      b.title = `Your prompts${page.totalExact ? ` · ${pos} of ${size}` : total ? ` · at least ${total}` : ' · total unknown'} · Alt+P`;
      b.setAttribute('aria-label', b.title);
    }
    for (const c of [sheet, pop]) c.foot.hidden = atEnd && !browse;
    for (const buttons of rowButtons)
      buttons.forEach((b, i) => b.setAttribute('aria-current', String(!browse && i === active)));
    tickButtons.forEach((b, i) => {
      const last = tickButtons.length - 1;
      const index = last ? Math.round((i * (total - 1)) / last) : Math.max(active, 0);
      const here = active >= 0 && (total === 1 || i === Math.round((active * last) / (total - 1)));
      const position = here ? active : index;
      b.dataset.index = position;
      b.setAttribute('aria-current', String(here));
      b.setAttribute(
        'aria-label',
        `Prompt ${entries[position].ordinal ?? ''}: ${entries[position].text}`,
      );
    });
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  const resize = new ResizeObserver((items) => {
    if (items.some((item) => item.target !== messages)) resized = true;
    schedule();
  });
  for (const node of [main, sc, messages, main.querySelector('.main-header')])
    if (node) resize.observe(node);
  const changes = new MutationObserver((events) => {
    if (!events.some((e) => e.target === messages || e.target.matches?.('.message.user'))) return;
    dirty = true;
    schedule();
  });
  changes.observe(messages, {
    childList: true,
    attributes: true,
    attributeFilter: ['data-session-id', 'aria-busy', 'data-durable-id'],
    subtree: true,
  });
  // Let a tap reach the text underneath before bringing the controls back.
  let phoneTimer;
  function wakePhone() {
    if (!mobile.matches) return;
    clearTimeout(phoneTimer);
    layer.classList.remove('tb-reading');
    phoneTimer = setTimeout(() => layer.classList.add('tb-reading'), 3000);
  }
  sc.addEventListener('click', wakePhone, opts);
  layer.addEventListener('pointerdown', wakePhone, opts);
  layer.addEventListener('focusin', wakePhone, opts);
  dialog.addEventListener('close', wakePhone, opts);

  // Only reading gestures should wake the index, not a stream pinned to the tail.
  let idleTimer;
  function wakeRail() {
    if (mobile.matches) return;
    clearTimeout(idleTimer);
    rail.classList.remove('tb-idle');
    idleTimer = setTimeout(() => rail.classList.add('tb-idle'), 1500);
  }
  rail.addEventListener('pointerleave', wakeRail, opts);
  rail.addEventListener('focusout', wakeRail, opts);
  sc.addEventListener(
    'scroll',
    () => {
      if (!atEnd || sc.scrollHeight - sc.clientHeight - sc.scrollTop > 1) {
        if (mobile.matches) wakePhone();
        else wakeRail();
      }
      schedule();
    },
    { ...opts, passive: true },
  );
  for (const type of ['wheel', 'touchstart', 'pointerdown'])
    sc.addEventListener(
      type,
      () => {
        cancel();
        hide();
      },
      { ...opts, passive: true },
    );
  mobile.addEventListener(
    'change',
    () => {
      resized = true;
      schedule();
    },
    opts,
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape') {
        hide();
        return;
      }
      if (
        !available ||
        e.defaultPrevented ||
        !e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.isComposing ||
        dialog.open
      )
        return;
      if (
        document.querySelector(
          'dialog[open], .sidebar.open, .shell-overlay, [aria-modal="true"]:not([hidden])',
        ) ||
        main.closest('[inert]')
      )
        return;
      const node = e.composedPath()[0];
      if (
        node instanceof Element &&
        (node.isContentEditable ||
          node.closest(
            'input,textarea,select,[role="textbox"],[role="combobox"],[role="menu"],.xterm',
          ) ||
          (!main.contains(node) && node !== document.body))
      )
        return;
      const action = { KeyJ: next, KeyK: back, KeyP: openList }[e.code];
      if (action) {
        e.preventDefault();
        action();
      }
    },
    opts,
  );
  const off = api.onChanged((event) => {
    const switched = session !== event.sessionId;
    const returned = jumped && !event.jumped;
    if (returned && !navigation) read?.abort();
    if (switched) {
      read?.abort();
      navigation?.abort();
      navigation = null;
      cancel();
      hide();
      if (dialog.open) dialog.close();
      session = event.sessionId;
      page = browse = null;
      query = {};
      entries = [];
      mounted = [];
      signature = '';
      available = false;
      lower.inert = true;
      layer.hidden = notice.hidden = true;
      renderList();
    }
    jumped = event.jumped;
    requestedRev = event.rev;
    dirty = true;
    schedule();
    if (!switched && returned && !navigation && (query.before || query.after)) {
      browse = null;
      refresh({});
    } else queueRefresh();
  });
  schedule();
  return () => {
    off();
    read?.abort();
    navigation?.abort();
    clearTimeout(noticeTimer);
    clearTimeout(refreshTimer);

    controller.abort();
    clearTimeout(idleTimer);
    clearTimeout(phoneTimer);
    hide();
    cancel();
    cancelAnimationFrame(frame);
    resize.disconnect();
    changes.disconnect();
    dialog.close();
    dialog.remove();
    layer.remove();
  };
}
