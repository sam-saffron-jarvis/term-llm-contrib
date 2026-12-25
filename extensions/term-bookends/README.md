# Bookends for term-llm Web

Use your prompts as a table of contents. Select a question to jump to it, then scroll normally in either direction. `12/182` means prompt 12 of 182, not message 12.

## Install

Requires [term-llm v0.9.156](https://github.com/term-llm/term-llm/releases/tag/v0.9.156) or later for continuous transcript scrolling. No build step.

In **Settings → Extensions → Install from GitHub**, enter `term-llm/term-llm-contrib/extensions/term-bookends`. Alternatively, run as the Web server user:

```sh
term-llm extensions install term-llm/term-llm-contrib/extensions/term-bookends
```

Review the code and scan results. After CLI installation, rescan files. Enable **Bookends**, save and reload. Update with `term-llm extensions update term-bookends` and reload.

**Switching from [standalone Bookends](https://github.com/sam-saffron-jarvis/term-bookends)?** This directory is the new home. Both use the `term-bookends` ID. Remove the old copy before installing from here.

## Try it

- **Desktop:** hover over the right-hand index to preview prompts. Click a mark to jump or the count to open the list. Idle marks shrink to dots; the count stays visible.
- **Phone:** tap the upper snippet to go back, the lower one to advance, or the count for the list. Tap **↓** for the latest reply. Controls fade after three seconds. Tap or scroll to bring them back.
- **Keyboard:** outside text fields, **Alt+K** goes back, **Alt+J** goes forward and **Alt+P** opens the list.

## Data and removal

Bookends reads up to 250 snippets per page through `ui.transcript`. Use **Earlier prompts** and **Later prompts** for longer conversations. `250+` indicates a lower bound; `?` means the count is unknown. Bookends neither saves prompts nor sends them elsewhere.

Run `term-llm extensions remove term-bookends`, rescan and reload. For manual installs, disable Bookends and remove its directory (normally `~/.config/term-llm/extensions/term-bookends/`). Chats remain intact.

## Tests

Run `node --test test/count.mjs` here with Node.js 24+. Tested navigation and draft preservation in Chromium with term-llm v0.9.167 and synthetic chats of up to 2,049 prompts on desktop and emulated phones.
