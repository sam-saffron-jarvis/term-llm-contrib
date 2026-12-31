const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const tokens = n => compact.format(n).replace('K', 'k');
const exact = n => n.toLocaleString('en-US');

export function reading(usage) {
  const { usedTokens: used, inputLimit: limit, autoCompactAt, estimated } = usage ?? {};
  if (!Number.isFinite(used) || used <= 0) return null;
  const mark = estimated ? '~' : '';
  const rows = [['In context', mark + exact(used)]];
  if (!Number.isFinite(limit) || limit <= 0) {
    rows.push(['Window', 'Unknown']);
    return { value: mark + tokens(used), detail: ' tokens', rows };
  }

  const share = used / limit;
  const percent = Math.round(share * 100);
  const value = mark + (percent ? `${percent}%` : '<1%');
  rows.push(['Free', mark + exact(Math.max(0, limit - used))], ['Window', exact(limit)]);
  const at = autoCompactAt > 0 && autoCompactAt <= limit ? autoCompactAt : null;
  if (at) {
    rows.push(['Auto-compact at', exact(at)], ['Until compaction', mark + exact(Math.max(0, at - used))]);
  }
  // Match the composer ring. Warning colors aren't evidence of a configured threshold.
  const hot = at ?? limit * 0.9;
  const warm = Math.min(limit * 0.7, hot * (0.7 / 0.9));
  const tone = used >= hot ? 'hot' : used >= warm ? 'warm' : 'calm';
  return { value, detail: ` · ${tokens(limit)}`, fill: Math.min(1, Math.max(0.02, share)), tone, rows };
}

function node(tag, text) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  return el;
}

export function activate(ui) {
  ui.header.mount(({ element }) => {
    const button = node('button');
    button.type = 'button';
    button.className = 'term-context';
    const ring = node('span'), value = node('span'), detail = node('span');
    ring.className = 'term-context-ring';
    button.append(ring, value, detail);
    const panel = node('div');
    panel.className = 'term-context-panel';
    panel.popover = 'auto';
    const heading = node('strong'), figures = node('dl');
    panel.append(heading, figures);
    button.popoverTargetElement = panel;
    element.append(button, panel);

    const close = () => panel.hidePopover?.();
    const stopSession = ui.onSessionChanged(close);
    const stopUsage = ui.onContextUsageChanged(usage => {
      const r = reading(usage);
      element.hidden = !r;
      if (!r) return close();
      ring.hidden = !r.fill;
      ring.style.setProperty('--fill', `${(r.fill ?? 0) * 100}%`);
      button.dataset.tone = r.tone ?? 'calm';
      value.textContent = r.value;
      detail.textContent = r.detail;
      const counts = r.rows.map(row => row.join(': ')).join('. ');
      const summary = `Context window${usage.estimated ? ' (estimated)' : ''}: ${r.value}${r.detail}. ${counts}`;
      button.setAttribute('aria-label', summary);
      button.title = summary;
      heading.textContent = usage.estimated ? 'Context · estimated tokens' : 'Context · tokens';
      figures.replaceChildren(...r.rows.flatMap(([name, count]) => [node('dt', name), node('dd', count)]));
    });
    return () => {
      stopSession();
      stopUsage();
      panel.remove();
      button.remove();
    };
  });
}
