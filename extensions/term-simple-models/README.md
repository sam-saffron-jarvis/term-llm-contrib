# Simple Models

A compact alternative to the term-llm Web runtime picker. Save up to five named provider, model, effort and speed combinations. Shortcuts share one row, switching to an inset list when their labels no longer fit. This is presentation, not a model policy.

![Simple Models with five example shortcuts](picker.png)

**Experimental. Tested with v0.9.170.** This version uses a compatibility adapter for the native runtime dialog. It depends on private markup, not a stable public runtime API. Recheck with each Web upgrade before distributing. Do not enable alongside another runtime picker replacement.

## Install and use

Copy `extension.yaml`, `database/` and `dist/` into `~/.config/term-llm/extensions/term-simple-models/`. Review the SQL and run `term-llm extensions approve-db term-simple-models`. In Settings → Extensions rescan, enable Simple Models and save. No build or external requests. The source package starts empty. A local installation can provide initial shortcuts in `dist/defaults.js`.

Open the header model chip. Choose **Full picker**, select an explicit provider and model, set effort and speed, then return to **Simple picker**. Use the sliders to add the current combination, replace one, rename, reorder or remove it. Full picker lasts until you close the dialog. Disable the extension for the native picker everywhere. Native MCP controls remain available.

Opening the picker or a chat never applies a preset. **This chat** means the current controls don't exactly match a shortcut. Missing models aren't silently replaced. Only listed, same-provider presets can be used directly from an unlisted model, which you may not be able to reselect. Use the full picker for other changes. During a response only explicit effort changes are available in the simplified controls.

The native app owns switching, handovers and remembered choices. Speed can carry over between chats. Auto effort may retain the previous effort. Faster tiers may consume more quota. A provider switch waits for discovery and checks the chosen values; on failure it attempts to restore the prior selection and shows the full picker. Check the runtime before sending if restoration fails. This is not a transactional API.

## Storage and removal

Shortcuts and display switches are one JSON document in the extension’s server-side SQLite database, shared by clients of the same server store. An open picker watches for changes. Saving a stale draft never overwrites a newer save. An optional `seed` operation installs defaults only into an empty database (revision zero). Until a user config exists, opening the picker imports valid legacy browser settings from `term-simple-models:v1:<web prefix>` (with `:<profile>` if configured). Open your preferred browser first. The first import or explicit save wins; local copies are left untouched and ignored thereafter.

Reinstalling reuses the database. To uninstall, disable, save and remove the local directory. Native runtime preferences remain. Use `?safe-mode=1` to bypass extensions.

## Tests

With `term-llm`, system Chromium, util-linux `script` and Python Playwright installed, run `python test/browser.py`. A temporary loopback debug host uses synthetic catalogs and chats. The test checks import, live updates across two browsers, stale edits and clean-browser persistence. It intercepts outgoing responses before inference, checks runtime fields and exercises mobile layouts, active runs, slow discovery, temporary switching and rollback.
