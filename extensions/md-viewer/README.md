# Markdown viewer

A [term-llm](https://github.com/term-llm/term-llm) web UI extension that opens links to `/files/*.md` in a rendered side panel instead of a raw text tab. You can expand the panel to a modal or go fullscreen.

It works with Hub-rebased links too (e.g. `/node/<id>/files/notes.md`), and it picks up your theme's colors and fonts, including [Varnish](https://github.com/keegangeorge/term-llm-varnish).

![A markdown file open in the side panel next to the chat that linked it](.github/panel.png)

_Fictional chat and document on a throwaway server, stock term-llm UI._

## Install

For new installs and ongoing updates, use the [standalone repository](https://github.com/keegangeorge/term-llm-md-viewer). This compatibility snapshot is not synced with that repository.

Run this on the machine that serves your term-llm web UI, as the same user:

```bash
term-llm extensions install keegangeorge/term-llm-md-viewer
```

Review the prompts. In **Settings → Extensions**, select **Rescan files** if needed, enable **Markdown viewer**, then **Save and reload UI**. Click any `.md` link under `/files/` in a chat to open it.

## Maintenance

The default extension directory is `~/.config/term-llm/extensions/md-viewer/`. Existing installs do not migrate automatically. `update` follows the original source, including `term-llm-contrib`. To switch, remove the old extension first and install from the standalone repository.

```bash
term-llm extensions update md-viewer
term-llm extensions rollback md-viewer
term-llm extensions remove md-viewer
```

Updates are manual. To bypass extensions, open a fresh tab with `?safe-mode=1`.

This is a trusted JavaScript extension, not a sandbox. The file is fetched from the same server and rendered with [marked](https://github.com/markedjs/marked) 18.1.1, then cleaned with [DOMPurify](https://github.com/cure53/DOMPurify) 3.4.17. Both are bundled in `vendor/`, so nothing loads from other sites. No build step or server changes needed. Tested on term-llm 0.9.148.

## Test

Open a `/files/notes.md` link in a chat. Check that a heading renders, switch to fullscreen and press Escape. The browser saves the panel width and display mode in local storage.

## License

Copyright (c) 2026 Keegan George. [MIT](../../LICENSE). marked is MIT and DOMPurify is Apache 2.0 / MPL 2.0; their licenses are in `vendor/`.

Source: [keegangeorge/term-llm-md-viewer](https://github.com/keegangeorge/term-llm-md-viewer) ([revision](https://github.com/keegangeorge/term-llm-md-viewer/tree/2eefb5d61f41fe8bac26542a4240c503c7501e48)).
