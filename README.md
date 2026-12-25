# term-llm-contrib

A community-maintained home for things people build for
[term-llm](https://github.com/term-llm/term-llm): skills, extensions, plugins,
agent setups, scripts, integrations, and examples. This is a shared repo where
contributors can maintain their own projects and help with others.

Everything here is opt-in. Each contribution has its own setup instructions,
requirements, and level of maturity. Start with its README before installing it.

## Browse contributions

| Contribution | Type | What it does |
| --- | --- | --- |
| [Dot (`/dot`)](skills/dot/) | Skill | Saves a short task checkpoint in SQLite so you can pick it up in a fresh chat. |
| [Agents](extensions/term-agent-studio/) | Web extension | Browse native agents, edit your own and override built-in defaults without copying their files. |
| [Bookends](extensions/term-bookends/) | Web extension | Jump between your prompts in long conversations on desktop or mobile. |
| [Romeo](extensions/romeo/) | Web extension | A little Jack Russell who fetches, dreams and keeps you company above the composer. |
| [Skills](extensions/term-skills/) | Web extension | Edit `SKILL.md` and its files from the sidebar, preview arguments, and review AI drafts before saving. |
| [Stream Deck](streamdeck/) | OpenDeck plugin for Linux | Shows term-llm Hub activity on a Stream Deck. Try it without hardware with `make -C streamdeck preview`. |

## Contribute

Small examples and experiments are welcome alongside full integrations. Open a
pull request with your contribution in its own directory, and add it to the table
above. Use `skills/<name>/` for a skill; for other contributions, choose a path
that makes it easy to find.

Include a README that says what it does, what it needs, and how to try it. If it
installs anything or stores data, explain where and how to remove it. Say what
has been tested and use synthetic examples instead of real credentials, local
profiles, device IDs, or session exports.

Build against public term-llm interfaces so your contribution can run without a
checkout of the core repo. Changes to the core CLI, Hub, or shared APIs belong in
[term-llm](https://github.com/term-llm/term-llm).
