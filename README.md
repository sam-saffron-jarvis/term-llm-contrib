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
| [Markdown viewer](extensions/md-viewer/) | Web extension | Open Markdown files alongside the chat that linked them. |
| [Romeo](extensions/romeo/) | Web extension | A little Jack Russell who fetches, dreams and keeps you company above the composer. |
| [Sidebar inbox](extensions/sidebar-inbox/) | Web extension | Group threads by activity, park them until later or archive them when a PR merges. |
| [Simple Models](extensions/term-simple-models/) | Web extension | Switch between up to five named model presets shared across devices. Experimental. |
| [Skills](extensions/term-skills/) | Web extension | Edit `SKILL.md` and its files from the sidebar, preview arguments, and review AI drafts before saving. |
| [Subscription usage](extensions/subscription-usage/) | Web extension | See Codex, Claude and Gemini plan limits and reset times in the sidebar. |
| [Stream Deck](streamdeck/) | OpenDeck plugin for Linux | Shows term-llm Hub activity on a Stream Deck. Try it without hardware with `make -C streamdeck preview`. |

## Contribute

Examples, experiments and integrations welcome. Open a PR adding your project
in its own directory (`skills/<name>/` for skills) and listing it above.

Document purpose, requirements, usage, tests, installation paths, storage and
removal in a README. Use synthetic examples, never real credentials, profiles,
device IDs or session exports.

Use public interfaces without requiring a core checkout. Submit CLI, Hub and
shared API changes to [term-llm](https://github.com/term-llm/term-llm).

## License

This repository is licensed under the [MIT License](LICENSE).
