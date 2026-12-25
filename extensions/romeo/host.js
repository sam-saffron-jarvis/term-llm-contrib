// The only host DOM dependencies. Never watch the transcript, sample the draft,
// or turn a disappearing Stop button into a guessed success or failure.
export function watchHost(ui, { changeSession, changePhase, resize, typing }) {
  let box, controls, id;
  const legacy = typeof ui.onActivityChanged !== 'function';
  // The textarea grows vertically on wrap; only the ledge width matters.
  let lastWidth;
  const bounds = new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === lastWidth) return;
    lastWidth = entry.contentRect.width;
    resize();
  });
  function readControls() {
    const busy = controls?.querySelector('#stopBtn.visible, #sendBtn.loading, #sendBtn.steer');
    changePhase(busy ? 'working' : 'idle');
  }
  const observer = new MutationObserver(readControls);
  function attach() {
    if (box?.isConnected && ui.mount.parentNode === box && (!legacy || controls?.isConnected))
      return;
    const next = ui.root.querySelector('.composer .composer-box');
    if (next !== box) {
      bounds.disconnect();
      lastWidth = undefined;
      observer.disconnect();
      controls = null;
      box = next;
      if (box) bounds.observe(box);
    }
    if (!box) return;
    if (ui.mount.parentNode !== box) box.append(ui.mount);
    if (legacy) {
      controls = box.querySelector('.composer-actions') || box;
      observer.disconnect();
      observer.observe(controls, {
        attributes: true,
        attributeFilter: ['class'],
        subtree: true,
        childList: true,
      });
      readControls();
    }
    resize();
  }
  function edited(event) {
    if (
      event.isTrusted &&
      event.target instanceof HTMLTextAreaElement &&
      event.target.id === 'promptInput'
    )
      typing();
  }
  ui.root.addEventListener('input', edited, { passive: true });
  function select(sessionId) {
    if (id === sessionId) return;
    id = sessionId;
    changeSession();
    if (legacy) readControls();
  }
  const unsubscribe = legacy
    ? ui.onSessionChanged(select)
    : ui.onActivityChanged((snapshot) => {
        select(snapshot.sessionId);
        changePhase(snapshot.phase);
      });
  attach();
  return {
    attach,
    dispose() {
      unsubscribe();
      ui.root.removeEventListener('input', edited);
      observer.disconnect();
      bounds.disconnect();
    },
  };
}
