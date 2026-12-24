// Keep the editor and its dependencies off the initial chat path.
export function activate(ui) {
  if (!ui.agents?.catalog || location.pathname.includes('/widgets/')) return;
  const sidebar = ui.root.querySelector('#sidebarContent');
  if (!sidebar || sidebar.querySelector('#termAgentStudioButton')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'widgets-sidebar-btn';
  btn.id = 'termAgentStudioButton';
  btn.innerHTML = `<svg class="sidebar-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 7V3H8M8.5 12v2m7-2v2M2 12v4m20-4v4"/></svg><span>Agents</span><span hidden class="new-chat-draft-dot" aria-hidden="true"></span>`;
  const place = () => {
    const actions = sidebar.querySelector('.sidebar-actions');
    const after =
      actions?.querySelector('#termSkillsButton') ||
      actions?.querySelector('#widgetsOpenBtn') ||
      actions?.querySelector('#newChatBtn');
    if (after && after.nextElementSibling !== btn) after.after(btn);
  };
  place();
  const actions = sidebar.querySelector('.sidebar-actions');
  if (actions) new MutationObserver(place).observe(actions, { childList: true });
  let module;
  async function open(requested) {
    // Keep keyboard focus on the launcher so the dialog can restore it on close.
    if (btn.hasAttribute('aria-busy')) return;
    btn.setAttribute('aria-busy', 'true');
    try {
      module ??= import('./studio.js').then(({ studio }) =>
        studio(ui, (dirty) => {
          btn.lastElementChild.hidden = !dirty;
          btn.classList.toggle('has-draft', dirty);
          btn.title = dirty ? 'Agents · unsaved changes' : 'Agents';
        }),
      );
      const view = await module;
      // A mobile sidebar is itself a modal. Don't leave it over the chat.
      sidebar.closest('[aria-modal="true"]')?.querySelector('#sidebarCloseBtn')?.click();
      view(requested);
    } catch (err) {
      module = null;
      alert('Could not open Agents. Reload the page and try again.\n' + err.message);
    } finally {
      btn.removeAttribute('aria-busy');
    }
  }
  btn.onclick = () => open();
  const link = new URL(location.href).searchParams.get('agent-studio');
  if (link !== null) open(link === '1' ? undefined : link);
}
