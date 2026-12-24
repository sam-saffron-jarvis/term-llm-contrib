# Skills for term-llm

Open **Skills** in the Web sidebar to edit a `SKILL.md` alongside its scripts, examples and assets. Switch between the structured editor, raw Markdown and preview without losing your draft. The files on disk are the source of truth.

![A sample weather skill in the editor, with its file tree and invocation settings](.github/skills.png)

## Install

Requires [term-llm Web v0.9.155](https://github.com/term-llm/term-llm/releases/tag/v0.9.155) or later for `ui.skills` and `ui.ai.generate`. AI drafting is optional and uses the server’s configured fast model.

In **Settings → Extensions → Install from GitHub**, enter `term-llm/term-llm-contrib/extensions/term-skills`. Or run this as the Web server user:

```sh
term-llm extensions install term-llm/term-llm-contrib/extensions/term-skills
```

Review the code and scan results before installing. After a CLI install, select **Rescan files**. Enable **Skills**, save and reload. No build step, widget or extra service is needed. To recover from a broken extension, open the Web UI with `?safe-mode=1` and disable it.

Already using the [standalone extension](https://github.com/sam-saffron-jarvis/term-skills)? It uses the same `term-skills` ID. To switch sources, save drafts and remove the old extension first. Don't enable two copies.

**Trust:** Web extensions run with your signed-in access. This one can edit real skills, including executable scripts. The static scan may flag `eval` in the bundled editor: [CodeMirror's Python completion list](https://github.com/codemirror/lang-python) includes the *name* of that Python built-in. The readable source is in `src/`, the prebuilt assets in `dist/` and third-party notices in `dist/NOTICE.txt`.

## Try it

- **New skill → Draft with AI:** try “Turn meeting notes into a list of decisions and open questions. Put a worked example in `references/example.md`.” Review each file, open the draft, then save explicitly. **Ask AI** on an existing skill sends your request, skill name, path and open file contents to the configured fast model. Don't send sensitive files.
- **Try skill:** enter arguments to see the expanded instructions without calling a model or running any scripts. Use **Raw** for custom frontmatter. Markdown the rich editor cannot represent opens as source.
- **Save** with Ctrl/Cmd+S. You can switch skills or return to chat with **×** (top right) without losing edits in that tab. **Esc** dismisses the current menu or panel first. Reloading the page loses unsaved drafts. Revision conflicts keep your draft; copy your work before reloading from disk.

The [native skills API](https://github.com/term-llm/term-llm/blob/main/docs-site/content/guides/extensions.md#skill-files) edits the server user's `~/.config/term-llm/skills`. Other user-scope skills are read-only; project skills are excluded. New chats see saved changes.

## Storage and removal

The installer puts the extension in `term-skills/` under the server’s extensions directory (normally `~/.config/term-llm/extensions/`). Run `term-llm extensions remove term-skills`, rescan and reload. For a manual copy, disable it in Settings and remove just that directory. Neither method deletes saved skills.

Only pinned names and the last opened skill are stored by the extension in browser local storage. To forget them, delete the `term-skills:<page path>:pins` and `term-skills:<page path>:last` keys in your browser’s developer tools.

## Development

Run these steps from `extensions/term-skills/`. Tested against term-llm [82456241](https://github.com/term-llm/term-llm/commit/82456241) with Node.js 26, Chromium and Playwright WebKit (touch emulation).

With a recent Node.js and npm, run `npm ci`, `npm run build` and `npm test`. Commit the rebuilt `dist/` with source changes. For a manual install, copy `extension.yaml` and the `dist/` directory together into a `term-skills` extension directory.

The browser tests require `term-llm` on PATH, Python Playwright and Chromium at `/usr/bin/chromium`. They start a disposable loopback Web host with synthetic skills. AI responses are stubbed. The 409 in `flows` is intentional: a file changes on disk before saving.

```sh
for mode in flows ai inspect phone dark; do python test/browser.py "$mode" || exit 1; done
```

For `python test/browser.py webkit`, supply a Node Playwright installation via `PLAYWRIGHT_MODULE` and optionally a matching executable via `WEBKIT_PATH`. Test screenshots and logs go to `tmp/`.
