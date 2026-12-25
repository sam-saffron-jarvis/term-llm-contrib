# Bookends for term-llm

Jump between your prompts in a long [term-llm](https://github.com/term-llm/term-llm) Web conversation without loading every reply in between.

- **Phone:** tap the quote above to return to the current prompt or move back one. The lower quote goes forward. Tap the count to choose a prompt, or **End** to return to the latest reply.
- **Desktop:** hover over the right-hand index for snippets. Click a mark to jump or the count to open the list. The marks shrink to dots when idle; the count stays visible.
- **Keyboard:** outside text fields, use **Alt+K** to go back, **Alt+J** to go forward and **Alt+P** for the list.

## Install

Requires a Web build with [`ui.transcript` (#1540)](https://github.com/term-llm/term-llm/pull/1540). In **Settings → Extensions → Install from GitHub**, enter `sam-saffron-jarvis/term-bookends`. Or run as the Web server user:

```sh
term-llm extensions install sam-saffron-jarvis/term-bookends
```

Enable **Bookends** in **Settings → Extensions**, then save and reload. For a manual install, copy `extension.yaml`, `main.js` and `style.css` into an extension directory named `term-bookends` and rescan. No build step.

## Long conversations

`12/182` means you're at prompt 12 of 182, not message 12. Selecting a prompt outside the rendered transcript opens that turn in a read-only view. **Back to latest** restores the live conversation.

Bookends requests up to 250 snippets at a time. When tool messages fill a scan before the host can count prompts, Bookends can make two additional reads to fill the initial list. It won't keep fetching the entire conversation. Use **Earlier prompts** and **Later prompts** to browse beyond that list.

If the host can't confirm a total, `250+` means at least 250 prompts, and `?` means none could be counted in the scanned range. Oversized prompts may be omitted. Bookends uses the host's transcript API and doesn't store your prompts or send them to an external service.

## Test

Run `node --test test/count.mjs` with Node.js 24 or later. The tests use synthetic prompt pages and require no server.
