# term-llm-contrib

Community-maintained projects for [term-llm](https://github.com/term-llm/term-llm). All are optional.
Check each README for maturity, requirements and setup.

## Browse contributions

| Contribution | Type | What it does |
| --- | --- | --- |
| [Dot (`/dot`)](skills/dot/) | Skill | Saves a short task checkpoint in SQLite so you can pick it up in a fresh chat. |
| [Agents](extensions/term-agent-studio/) | Web extension | Browse native agents, edit your own and override built-in defaults without copying their files. |
| [Bookends](extensions/term-bookends/) | Web extension | Jump between your prompts in long conversations on desktop or mobile. |
| [Context window](extensions/term-context/) | Web extension | See the percentage used and the context window size in the chat header. |
| [Conversation cost](extensions/term-cost/) | Web extension | See chat costs by agent. |
| [Jobs](extensions/term-jobs/) | Web extension | Inspect scheduled runs, compare output and control recurring jobs. |
| [Markdown viewer](https://github.com/keegangeorge/term-llm-md-viewer) | Web extension | Open Markdown files alongside the chat that linked them. |
| [Romeo](extensions/romeo/) | Web extension | A little Jack Russell who fetches, dreams and keeps you company above the composer. |
| [Sidebar inbox](https://github.com/keegangeorge/term-llm-sidebar-inbox) | Web extension | Group threads by activity. The optional Python 3 widget adds parking and PR tracking. With it, eligible threads (including existing ones) are automatically archived after 14 idle days. |
| [Simple Models](extensions/term-simple-models/) | Web extension | Switch between up to five named model presets shared across devices. Experimental. |
| [Skills](extensions/term-skills/) | Web extension | Edit `SKILL.md` and its files from the sidebar, preview arguments, and review AI drafts before saving. |
| [Subscription usage](https://github.com/keegangeorge/term-llm-subscription-usage) | Web extension | See Codex, Claude and Gemini plan limits and reset times in the sidebar. Requires a separate Python 3 widget on the server. |
| [Varnish](https://github.com/keegangeorge/term-llm-varnish) | Web extension | A light and dark theme for term-llm Web with frosted panels, seven accent colors and a command palette. |
| [Viewed images](extensions/viewed-images/) | Web extension | Preview inspected images inside collapsed tool cards. |
| [Stream Deck](streamdeck/) | OpenDeck plugin for Linux | Shows term-llm Hub activity on a Stream Deck. Try it without hardware with `make -C streamdeck preview`. |

## Install web extensions

Use the linked README for setup. The [extension catalog](extensions/catalog.json)
lists the install sources. To print them from this checkout:

```sh
jq -r '.extensions[] | [.title, .source] | @tsv' extensions/catalog.json
```

Markdown viewer, Sidebar inbox and Subscription usage are maintained only in
[their standalone repositories](#browse-contributions). If you installed one
from `term-llm-contrib`, your local copy still works, but `update` can't
follow the move. Run `term-llm extensions list` to check your install source.

To switch, remove the old extension and install it from its new source. For
example:

```sh
term-llm extensions remove md-viewer
term-llm extensions install keegangeorge/term-llm-md-viewer
```

Re-enable it in **Settings → Extensions**. Install and update companion widgets
separately. If you already installed from `keegangeorge/`, no change is needed.

## Contribute

To list your project, open a PR adding it to the table above. Link to its public
repository or include it here in its own directory (`skills/<name>/` or
`extensions/<name>/`).

For web extensions, also add an entry to [catalog.json](extensions/catalog.json):

- Use `owner/repo` or `owner/repo/subdir` pointing to a public GitHub directory
  with `extension.yaml` on the default branch. Omit URLs, `.git` and refs.
- Use the default install ID. For example, `keegangeorge/term-llm-md-viewer`
  becomes `md-viewer`, while the bundled `extensions/term-cost` becomes `term-cost`.
- Write a single line of plain text for each title (100 UTF-8 bytes max) and
  description (300 bytes max). Mention separate dependencies and automatic
  changes to user data. Include `"database": true` only for extensions using SQL.
- Run `python3 scripts/check_catalog.py` from the repository root with
  Python 3.9 or later. This runs offline. CI also checks public manifests on
  GitHub for new external sources and changes to their database flag.

Version 1 can gain display-only metadata once readers and CI support the new
keys. CI rejects unknown keys. Any change to how a source is interpreted, such
as adding a branch, tag or commit ref, requires a catalog version bump.

Document purpose, requirements, usage, tests, installation paths, storage and
removal in a README. Use synthetic examples, never real credentials, profiles,
device IDs or session exports.

Use public interfaces without requiring a core checkout. Submit CLI, Hub and
shared API changes to [term-llm](https://github.com/term-llm/term-llm).

## License

This repository is licensed under the [MIT License](LICENSE).
