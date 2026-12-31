# Context window

See **36% · 200k** in the chat header without opening the composer meter.
Tap for tokens in context, free space and the full window. When term-llm
reports an auto-compaction point, the panel also shows how many tokens
remain before it. The composer meter and its actions are unchanged.

`~` marks estimates. An unknown window shows just the used token count.
An empty chat or missing usage shows nothing. The figures update when the
host reports new usage, not from cumulative billing or cache totals.

Requires term-llm Web with `ui.header.mount` and `ui.onContextUsageChanged`
(tested on v0.9.172) and a browser with the Popover API.

```sh
term-llm extensions install term-llm/term-llm-contrib/extensions/term-context
```

In **Settings → Extensions**, rescan, enable **Context window** and reload.
The default install directory is `~/.config/term-llm/extensions/term-context/`.
The extension makes no network requests and stores no data. To remove it,
run `term-llm extensions remove term-context` and reload.

Run `node --test test/context.mjs` from this directory. To check the UI, open
a chat with usage, tap the meter, then switch to a blank chat. The panel
and the reading should both disappear.
