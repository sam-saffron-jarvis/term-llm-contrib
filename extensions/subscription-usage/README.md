# Subscription usage

A [term-llm](https://github.com/term-llm/term-llm) web UI extension that pins your Codex, Claude and Gemini (Antigravity) subscription limits to the bottom of the sidebar. Each provider shows plan usage, reset countdowns and its tier. You can expand, collapse or minimize the panel to one row of small bars per provider.

Percentages are quota used as reported by the provider, not token counts. Bars turn amber at 70% and red at 90%. A provider that has never reported limits on that server is hidden.

| Expanded | Minimized |
| --- | --- |
| ![Expanded panel with Codex and Claude limits](.github/expanded.png) | ![Minimized row with a tooltip open on Claude](.github/minimized.png) |

_Fictional usage numbers on a throwaway server, stock term-llm UI._

## Install

For new installs and ongoing updates, use the [standalone repository](https://github.com/keegangeorge/term-llm-subscription-usage). This compatibility snapshot is not synced with that repository.

Run these on the machine that serves your term-llm web UI, as the same user.

1. Install the extension:

   ```bash
   term-llm extensions install keegangeorge/term-llm-subscription-usage
   ```

2. Install the widget that reads the limits. It's a small Python server that term-llm starts on demand, and `extensions install` doesn't copy it:

   ```bash
   git clone --depth 1 https://github.com/keegangeorge/term-llm-subscription-usage.git
   mkdir -p ~/.config/term-llm/widgets/subscription-usage
   cp -R term-llm-subscription-usage/widget/. ~/.config/term-llm/widgets/subscription-usage/
   ```

   If you already cloned `term-llm-subscription-usage`, skip the clone step. Restart `term-llm serve`, or reload widgets with `POST <base>/admin/widgets/reload`.

3. In **Settings → Extensions**, select **Rescan files** if needed, enable **Subscription usage**, then **Save and reload UI**.

The panel needs the widget; without it there's nothing to show. The widget needs Python 3 and runs these fixed commands, which read limits without making model requests:

```bash
term-llm usage -p chatgpt --json
term-llm usage -p claude-bin --json
term-llm usage -p agy-bin --json
```

Sign in to whichever providers you use on that server. The widget caches results in memory for two minutes. It checks local Antigravity CLI logs for sign-in failures so it can pause retries. It never returns raw CLI output, credentials or prompts. The browser saves the panel state in local storage. In a Hub, install it on each node you want limits for; each node reports its own sign-ins.

## Maintenance

The default extension directory is `~/.config/term-llm/extensions/subscription-usage/`. Existing installs do not migrate automatically. `update` follows the original source, including `term-llm-contrib`. To switch, remove the old extension first and install from the standalone repository.

```bash
term-llm extensions update subscription-usage
term-llm extensions rollback subscription-usage
term-llm extensions remove subscription-usage
```

Updates are manual and only cover the extension. To update the widget, pull the repo and copy `widget/` again. To remove it, delete `~/.config/term-llm/widgets/subscription-usage`. To bypass extensions, open a fresh tab with `?safe-mode=1`.

This is a trusted JavaScript extension, not a sandbox. Tested on term-llm 0.9.148.

## Tests

```bash
cd widget
python3 -m unittest -v test_server.py
```

## License

Copyright (c) 2026 Keegan George. [MIT](../../LICENSE).

Source: [keegangeorge/term-llm-subscription-usage](https://github.com/keegangeorge/term-llm-subscription-usage) ([revision](https://github.com/keegangeorge/term-llm-subscription-usage/tree/62f01b1ea9afb18e8365245e1c8fbe9147c680c8)).
