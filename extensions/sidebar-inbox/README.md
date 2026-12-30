# Sidebar inbox

A [term-llm](https://github.com/term-llm/term-llm) web UI extension that treats the sidebar like an inbox. The Today / Yesterday / This week / Older groups are replaced with:

- **Frequent**: threads you open often, shared across every device using the same server.
- **Active**: every unsettled thread, newest activity first.
- **Settled**: a shelf of archived threads.

Settling a thread archives it on the server, so it follows you across devices. **With the widget installed, eligible threads idle for 14 days are archived automatically**, including existing threads. Pinned threads stay put. A thread's menu can also park it until a date (tomorrow, next Monday, in 2 weeks, in a month) or follow a GitHub PR linked in the thread, so it settles once the PR merges.

![The sidebar with Frequent, Active and Settled sections and a followed PR](.github/overview.png)

| Thread menu |
| --- |
| ![A thread's menu with Park, Park until and Unfollow PR](.github/menu.png) |

_Fictional threads and PR on a throwaway server, stock term-llm UI._

## Install

For new installs and ongoing updates, use the [standalone repository](https://github.com/keegangeorge/term-llm-sidebar-inbox). This compatibility snapshot is not synced with that repository.

Run these on the machine that serves your term-llm web UI, as the same user.

1. Install the extension:

   ```bash
   term-llm extensions install keegangeorge/term-llm-sidebar-inbox
   ```

   The installer flags access to the sign-in token. On direct connections, Sidebar inbox reads the `term_llm_token` cookie to authorize requests to the same term-llm server. Review `main.js` before enabling it.

2. Install the optional widget that stores open times, parked threads and followed PRs. It's a small Python server that term-llm starts on demand, and `extensions install` doesn't copy it:

   ```bash
   git clone --depth 1 https://github.com/keegangeorge/term-llm-sidebar-inbox.git
   mkdir -p ~/.config/term-llm/widgets/sidebar-inbox
   cp -R term-llm-sidebar-inbox/widget/. ~/.config/term-llm/widgets/sidebar-inbox/
   ```

   If you already cloned `term-llm-sidebar-inbox`, skip the clone step. Restart `term-llm serve`, or reload widgets with `POST <base>/admin/widgets/reload`.

3. In **Settings → Extensions**, select **Rescan files** if needed, enable **Sidebar inbox**, then **Save and reload UI**.

Without the widget, Active and Settled still work, but Frequent, parking, PR following and automatic archiving don't.

The widget needs Python 3. PR following also needs the [`gh`](https://cli.github.com/) CLI signed in on the server. The widget finds PR links in user and assistant messages in `~/.local/share/term-llm/sessions.db` (set `TERM_LLM_SESSIONS_DB` to change it) and keeps its state in `~/.local/share/term-llm/sidebar-inbox/` (`SIDEBAR_INBOX_DIR`). It stores session IDs, timestamps and PR metadata, not message bodies. The browser caches thread titles, activity and shelf preferences in local storage.

## Maintenance

The default extension directory is `~/.config/term-llm/extensions/sidebar-inbox/`. Existing installs do not migrate automatically. `update` follows the original source, including `term-llm-contrib`. To switch, remove the old extension first and install from the standalone repository.

```bash
term-llm extensions update sidebar-inbox
term-llm extensions rollback sidebar-inbox
term-llm extensions remove sidebar-inbox
```

Updates are manual and only cover the extension. To update the widget, pull the repo and copy `widget/` again. To remove it, delete `~/.config/term-llm/widgets/sidebar-inbox`. To bypass extensions, open a fresh tab with `?safe-mode=1`.

This is a trusted JavaScript extension, not a sandbox. It hides the native date list and reads row state from it, so a term-llm update can break it. Tested on term-llm 0.9.148.

## Test

On a test server, settle a new thread and check that it moves from Active to Settled. Choose **Un-settle** and check that it returns to Active. Removing the extension does not undo server-side archives.

## License

Copyright (c) 2026 Keegan George. [MIT](../../LICENSE).

Source: [keegangeorge/term-llm-sidebar-inbox](https://github.com/keegangeorge/term-llm-sidebar-inbox) ([revision](https://github.com/keegangeorge/term-llm-sidebar-inbox/tree/c2decf0f6b9e8e0472d62e1b0e6bf6a4f1eab7d4)).
