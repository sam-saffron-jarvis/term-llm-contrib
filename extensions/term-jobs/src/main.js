// Keep the inspector and all owner data off the normal chat load path.
export function activate(ui) {
  if (
    !['list', 'runs', 'run'].every((op) => typeof ui.jobs?.[op] === 'function') ||
    location.pathname.includes('/widgets/')
  )
    return;
  const sidebar = ui.root.querySelector('#sidebarContent'),
    actions = sidebar?.querySelector('.sidebar-actions');
  if (!actions || actions.querySelector('#termJobsButton')) return;
  const button = document.createElement('button');
  button.id = 'termJobsButton';
  button.type = 'button';
  button.className = 'widgets-sidebar-btn';
  button.innerHTML =
    '<svg class="sidebar-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>Jobs</span>';
  function place() {
    const anchor = ['termAgentStudioButton', 'termSkillsButton', 'widgetsOpenBtn', 'newChatBtn']
      .map((id) => actions.querySelector('#' + id))
      .find(Boolean);
    if (anchor && anchor.nextElementSibling !== button) anchor.after(button);
  }
  place();
  new MutationObserver(place).observe(actions, { childList: true });
  let show;
  async function open(requested) {
    if (button.hasAttribute('aria-busy')) return;
    button.setAttribute('aria-busy', 'true');
    try {
      show ??= (await import('./inspector.jsx')).create(ui);
      sidebar.closest('[aria-modal="true"]')?.querySelector('#sidebarCloseBtn')?.click();
      show(requested);
    } catch {
      alert('Could not open Jobs. Reload this page and try again.');
    } finally {
      button.removeAttribute('aria-busy');
    }
  }
  button.onclick = () => open();
  const link = new URL(location.href).searchParams.get('jobs');
  if (link !== null) open(link === '1' ? undefined : link);
}
