const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const tokens = n => compact.format(n).replace('K', 'k');

export function reading(usage) {
  const { usedTokens: used, inputLimit: limit, autoCompactAt, estimated } = usage ?? {};
  if (!Number.isFinite(used) || used <= 0) return null;
  const mark = estimated ? '~' : '';
  if (!Number.isFinite(limit) || limit <= 0) {
    return { value: mark + tokens(used), detail: ' tokens' };
  }

  const share = used / limit;
  const percent = Math.round(share * 100);
  const value = mark + (percent ? `${percent}%` : '<1%');
  const at = autoCompactAt > 0 && autoCompactAt <= limit ? autoCompactAt : null;
  // Match the composer ring. Warning colors aren't evidence of a configured threshold.
  const hot = at ?? limit * 0.9;
  const warm = Math.min(limit * 0.7, hot * (0.7 / 0.9));
  const tone = used >= hot ? 'hot' : used >= warm ? 'warm' : 'calm';
  return { value, detail: ` · ${tokens(limit)}`, fill: Math.min(1, Math.max(0.02, share)), tone };
}

export function activate(ui) {
  ui.header.mount(({ element }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'term-context';
    const ring = document.createElement('span'), value = document.createElement('span'), detail = document.createElement('span');
    ring.className = 'term-context-ring';
    button.append(ring, value, detail);
    button.setAttribute('aria-haspopup', 'dialog');
    // Let the host own the dialog, including compaction and session stats.
    button.onclick = () => ui.root.querySelector('button.context-meter')?.click();
    element.append(button);

    const stopUsage = ui.onContextUsageChanged(usage => {
      const r = reading(usage);
      element.hidden = button.hidden = !r;
      if (!r) return;
      ring.hidden = !r.fill;
      ring.style.setProperty('--fill', `${(r.fill ?? 0) * 100}%`);
      button.dataset.tone = r.tone ?? 'calm';
      value.textContent = r.value;
      detail.textContent = r.detail;
      button.setAttribute('aria-label', `Context window: ${r.value}${r.detail}`);
    });
    return () => {
      stopUsage();
      button.remove();
    };
  });
}
