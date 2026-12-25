const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const floor = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', roundingMode: 'floor',
});

// Older hosts don't identify which slice of list price a receipt replaces.
// Use a single basis for each side of the tree, never add retail to spend.
function valuation(part, group = part) {
  if (part.effective) return part.effective;
  if (!group.spend.reportedUsd) return part.apiValue;
  return { usd: part.spend.usd, partial: true };
}

function conversationCost(cost) {
  if (cost.total.effective || !cost.total.spend.reportedUsd) return valuation(cost.total);
  const own = valuation(cost.own), below = valuation(cost.descendants);
  return { usd: (own.usd ?? 0) + (below.usd ?? 0), partial: true };
}

function amount({ usd, partial }) {
  if (!Number.isFinite(usd)) return '—';
  if (partial) return usd >= 0.01 ? `≥${floor.format(usd)}` : usd > 0 ? '>$0' : '—';
  return usd > 0 && usd < 0.005 ? '<$0.01' : dollars.format(usd);
}

function el(tag, cls, ...content) {
  const node = document.createElement(tag);
  node.className = cls;
  node.append(...content);
  return node;
}

function button(cls, label, action, ...content) {
  const node = el('button', cls, ...content);
  node.type = 'button';
  node.setAttribute('aria-label', label);
  node.onclick = action;
  return node;
}

function modelName({ model, agent }) {
  const family = model.match(/(?:^|[-./ ])(astra|sol|luna|opus|sonnet|haiku|neon)(?=$|[-. ])/i);
  if (!family) return model || agent || 'Agent';
  return family[1][0].toUpperCase() + family[1].slice(1);
}

function showBreakdown(ui, trigger, initial) {
  const panel = el('dialog', 'tc-panel');
  panel.setAttribute('aria-label', 'Conversation cost');
  const total = el('strong', 'tc-total');
  const close = button('tc-close', 'Close cost breakdown', () => panel.close(), ui.icon('close'));
  const heading = el('div', 'tc-head', el('strong', '', 'Conversation cost'), total, close);
  const rows = el('div', 'tc-rows');
  const message = el('div', 'tc-note');
  message.setAttribute('role', 'status');
  const billed = el('span', ''), estimated = el('span', '');
  const footer = el('div', 'tc-foot', el('span', '', 'Reported'), billed,
    el('span', '', 'Estimated'), estimated);
  panel.append(el('div', 'tc-content', heading, rows, message, footer));
  ui.mount.append(panel);

  const expanded = new Set();
  let report = initial;
  let opening = false;
  async function navigate(agent) {
    if (opening) return;
    opening = true;
    try {
      const result = await ui.sessions.open(agent.sessionId);
      if (result === 'missing') message.textContent = 'This agent’s conversation is no longer available.';
      else panel.close();
    } catch {
      message.textContent = 'Could not open this conversation.';
    } finally {
      opening = false;
    }
  }

  function draw() {
    const value = conversationCost(report);
    const reported = report.total.spend.reportedUsd;
    total.textContent = amount(value);
    billed.textContent = amount({ usd: reported });
    estimated.textContent = amount({ usd: Math.max(0, value.usd - reported), partial: value.partial });
    const notices = [];
    if (value.partial) notices.push('Incomplete pricing. The total is a lower bound.');
    if (report.agentsTruncated) notices.push('Showing the first 200 sessions. The total includes all agents.');
    message.textContent = notices.join(' ');
    if (!report.agents.length) {
      rows.replaceChildren(el('div', 'tc-loading', 'Loading agents…'));
      return;
    }

    // The host sends a root-first depth-first list. A folded row represents
    // its whole branch; opening it shows its own cost plus separate children.
    const focused = document.activeElement?.dataset?.tcKey;
    const scrollTop = rows.scrollTop;
    const visible = [];
    let skipBelow = Infinity;
    report.agents.forEach((agent, i, agents) => {
      if (agent.depth > skipBelow) return;
      const branch = agent.depth > 0 && agents[i + 1]?.depth > agent.depth;
      const folded = branch && !expanded.has(agent.sessionId);
      skipBelow = folded ? agent.depth : Infinity;
      const part = folded ? agent.total : agent.own;
      const cost = valuation(part, agent.depth ? report.descendants : report.own);
      visible.push({ agent, branch, folded, cost });
    });
    const largest = Math.max(...visible.map(row => row.cost.usd || 0));
    const list = document.createDocumentFragment();
    for (const { agent, branch, folded, cost } of visible) {
      const { sessionId, depth } = agent;
      const name = modelName(agent);
      const detail = depth ? agent.agent || agent.title : 'This chat';
      const label = el('span', 'tc-label', el('span', '', name));
      if (detail && detail !== name) label.append(el('small', '', detail));
      const fill = el('span', 'tc-fill');
      fill.style.width = `${largest ? (cost.usd || 0) / largest * 100 : 0}%`;
      const bar = el('span', 'tc-track', fill);
      bar.setAttribute('aria-hidden', 'true');
      const price = el('span', 'tc-price', amount(cost));
      const line = el('div', 'tc-line');
      line.style.setProperty('--depth', Math.min(depth, 4));
      if (branch) {
        const toggle = button('tc-toggle', `${folded ? 'Expand' : 'Collapse'} ${name}`, () => {
          if (folded) expanded.add(sessionId);
          else expanded.delete(sessionId);
          draw();
        }, ui.icon(folded ? 'chevron-right' : 'chevron-down'));
        toggle.setAttribute('aria-expanded', String(!folded));
        toggle.dataset.tcKey = `toggle-${sessionId}`;
        line.append(toggle);
      } else if (depth) line.classList.add('tc-leaf');
      const body = depth ? button('tc-item', `Open ${name} · ${agent.title || agent.agent} · ${price.textContent}`,
        () => navigate(agent), label, bar, price, ui.icon('arrow-up-right'))
        : el('div', 'tc-item', label, bar, price);
      body.dataset.tcKey = `row-${sessionId}`;
      body.title = [agent.model, depth && agent.title, folded && 'Includes subagents'].filter(Boolean).join(' · ');
      line.append(body);
      list.append(line);
    }
    rows.replaceChildren(list);
    rows.scrollTop = scrollTop;
    if (focused) {
      const prev = [...rows.querySelectorAll('button')].find(node => node.dataset.tcKey === focused);
      (prev || close).focus({ preventScroll: true });
    }
  }

  function position() {
    const anchor = trigger.getBoundingClientRect();
    panel.style.setProperty('--tc-top', `${anchor.bottom + 8}px`);
    panel.style.setProperty('--tc-right', `${Math.max(10, innerWidth - anchor.right - 16)}px`);
  }
  position();
  draw();
  trigger.setAttribute('aria-expanded', 'true');
  panel.showModal();
  panel.onclick = event => { if (event.target === panel) panel.close(); };
  let start;
  heading.onpointerdown = event => { start = event.clientY; };
  heading.onpointerup = event => { if (event.clientY - start > 48) panel.close(); };
  window.addEventListener('resize', position);
  const timeout = setTimeout(() => {
    if (!report.agents.length) rows.textContent = 'Agent details unavailable. Reopen to retry.';
  }, 8000);
  const stop = ui.onSessionCostChanged(cost => {
    if (!panel.open || !cost || cost.sessionId !== initial.sessionId) return;
    report = cost;
    draw();
  }, { agents: true });
  panel.onclose = () => {
    stop();
    clearTimeout(timeout);
    window.removeEventListener('resize', position);
    trigger.setAttribute('aria-expanded', 'false');
    panel.remove();
  };
  return panel;
}

export function activate(ui) {
  ui.header.mount(({ element }) => {
    let current, panel, previous = 0;
    const trigger = button('tc-trigger', 'Conversation cost', () => {
      if (current && !panel?.open) panel = showBreakdown(ui, trigger, current);
    });
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    element.classList.add('term-cost');
    element.append(trigger);
    const stop = ui.onSessionCostChanged(cost => {
      const value = cost && conversationCost(cost);
      const usd = value?.usd ?? 0;
      const text = usd > 0 ? amount(value) : '';
      if (!text || current?.sessionId !== cost.sessionId) panel?.close();
      const increased = previous > 0 && usd > previous && text !== trigger.textContent;
      current = cost;
      previous = usd;
      element.hidden = !text;
      trigger.textContent = text;
      trigger.setAttribute('aria-label', `Conversation cost ${text} USD. Show breakdown`);
      element.title = text ? (value.partial ? 'Incomplete total. ' : '') + 'Show conversation cost in USD, including plan usage and subagents' : '';
      if (increased && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        trigger.animate([{ color: 'var(--accent-blue)' }, { color: 'var(--text-muted)' }], 700);
      }
    });
    return () => {
      stop();
      panel?.close();
      trigger.remove();
    };
  });
}
