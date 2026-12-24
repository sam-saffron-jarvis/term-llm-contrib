# Agents for term-llm

Open **Agents** in the Web sidebar to browse the server’s agent registry, edit your own definitions, or tune built-in agents. The prompt editor, source editor and theme come from [Skills](../term-skills/). No widget, database, background job or separate service.

## Install

Use a Web host with native `ui.agents` file APIs. Personal overrides require `ui.agents.preferences` and `ui.agents.updatePreferences`. Older hosts can still browse, copy and edit files, but built-ins are read-only and the preview can only show definition values. **Ask AI** requires `ui.ai.generate`. Agent administration requires owner Web access.

For a local build, copy `extension.yaml` and `dist/` into a new `term-agent-studio/` directory under the server user's `$XDG_CONFIG_HOME/term-llm/extensions/` (usually `~/.config/term-llm/extensions/`). In **Settings → Extensions**, rescan files, enable **Agents**, save and reload. This ID is distinct from the `term-agents` chat roster. Skills need not be installed.

## Try it

- **New agent** starts blank or from another definition. A blank agent starts with three file-reading tools and no skills. Drafts stay in this tab. **×** or Escape returns to chat; reload loses unsaved edits. `Ctrl/Cmd+S` saves to the server. Use **Review changes** to inspect the diff first.
- **Editor** edits the description in `agent.yaml` and the prompt in `system.md`. **Raw** shows the same draft, including advanced settings. Structured YAML edits can reformat the document. Open a supporting file to edit its source. The model picker offers values found in the catalog; **Custom…** accepts provider and model IDs.
- **Built-in** files are immutable. Change model, turn limit, search, tools, MCP server names or allowed sub-agents under **Your preferences**. Reset one setting or all *shown* overrides, then save. Shell rules and model allowlists are outside the preference editor. Use **Make a copy** for a different prompt or skills. Configured search paths are read-only.
- **Preview** shows the definition plus supported overrides and the source of each value. **Try agent** adds your proposed message. Neither runs tools or calls a model. This is a preview of source files, not a live request: template variables, inline file directives, session settings, policy, global defaults and injected context may change what runs.
- **Ask AI** sends only your request and current `system.md` to the host's fast model. It proposes a diff, never saves or executes it. Check for omitted instructions and unexpected directives. Do not send secrets.

`?agent-studio=1` opens the editor, or use e.g. `?agent-studio=reviewer` to open a specific agent. `/` focuses search, `N` opens a new draft.

## Data and trust

Save changes real files, potentially executable scripts, under the user's native agent directory. Built-in overrides go to the host config under `agents.preferences`. Existing tools and permissions matter: review a copied agent before use. A copy gets a new name, not a conversation history, preferences or memory store. Embedded copies include bundled files. Other copies include `agent.yaml`, `system.md` and Markdown sources listed in `include`; check custom tools, inline references and any absolute paths yourself. This is not a directory backup. The editor omits common state/hidden paths, supports text files up to 2 MiB and previews a bounded set of Markdown includes.

Saves use file or preference revisions. A conflict keeps your draft. Copy it out before reloading from disk. Multi-file writes can partially succeed; inspect before retrying. Disabling or removing `term-agent-studio` leaves agent files and preferences intact.

## Development

Build in this checkout alongside `../term-skills/src`. Its source is bundled at build time, not fetched at runtime. Keep generated `dist/` in Git. From this directory:

```sh
npm ci
npm test
npm run build
python3 test/browser.py prefs    # with the preference API
python3 test/browser.py phone
python3 test/browser.py legacy   # instead of prefs on a file-only host
```

Browser tests start a disposable loopback Web server with a private home, synthetic agents, Skills installed alongside Agents, a debug provider and a stubbed AI response. Set `TERM_LLM_BIN` to a host binary or use `term-llm` on PATH. They need Python Playwright and Chromium. `python3 test/browser.py webkit` additionally uses Node Playwright (`PLAYWRIGHT_MODULE`) and optional `WEBKIT_PATH` for the touch flow.
