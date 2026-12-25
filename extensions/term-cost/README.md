# Conversation cost

Requires [term-llm Web #1563](https://github.com/term-llm/term-llm/pull/1563) (after v0.9.167). [#1567](https://github.com/term-llm/term-llm/pull/1567) handles mixed billing and credits.

```sh
term-llm extensions install term-llm/term-llm-contrib/extensions/term-cost
```

In **Settings → Extensions**, rescan, enable **Conversation cost** and reload.
Tap the header total to explore subagents.

Each call counts once: reported charge or, if absent, estimated API price
(including subscriptions). `≥` means incomplete. Zero and unknown totals stay hidden.

Stores no data. Remove the default `~/.config/term-llm/extensions/term-cost/`
with `term-llm extensions remove term-cost` and reload.

Tested in Chromium on desktop and emulated phones. Run `node --test test/cost.mjs`.
