# Romeo

A scruffy Jack Russell who lives on the edge of your term-llm Web composer. Based on [Sam Saffron’s original Romeo](https://github.com/SamSaffron/term-llm-romeo) and a real dog. Hand-drawn SVG, CSS and browser JavaScript. No build step or runtime dependencies.

## Install

In **Settings → Extensions → Install from GitHub**, enter `term-llm/term-llm-contrib/extensions/romeo`, or run on the Web host:

```sh
term-llm extensions install term-llm/term-llm-contrib/extensions/romeo
```

Review the files, rescan after CLI installation, enable **Romeo** and reload. Already have the standalone version? Both use the `romeo` ID. Disable it and move the old directory outside the extension root first; keep a backup of local edits.

## Meet Romeo

- **Double-tap empty space on the ledge** to throw a ball there, or choose **Play fetch** under the paw. He usually gives it back.
- Pat his head or back, rub his tummy, or try three nose pokes in quick succession. Keyboard activation is always friendly. Try a second pat while he's enjoying the first.
- He notices typing, walks while you work and eventually curls up. Give him a few uninterrupted minutes to dream or spot a visitor. Come back to the same tab after an hour away for a welcome.
- On hosts with `ui.onActivityChanged`, he digs during long runs, offers a paw when you’re needed, buries a bone during compaction and sniffs when offline. A completed run earns a newspaper; a failed one gets droopy ears. These are gestures, not authoritative status indicators.

On older hosts (tested with v0.9.167) he infers work from the composer controls and never guesses its outcome. Positioning and typing detection still depend on the Web composer markup; see `host.js` and `style.css`. Use HTTP(S) and a modern browser with SVG, modules, `ResizeObserver` and CSS `:has()`.

The **paw** opens compact sizing, bark, surprise and bedtime settings. Bedtime mischief is an opt-in 1-in-30 chance of a brief bed-humping animation per wind-down. Reduced motion disables travel, animated surprises, fetch and mischief. Escape closes settings.

## Data and removal

Only four switches are saved in this browser’s `localStorage` under `term-llm.romeo.v1`. Clearing that key resets them. No prompt text, remote requests, tracking or microphone. A bark can play only after repeated nose pokes. Like all Web extensions, Romeo runs as trusted page code.

Disable in Settings or run `term-llm extensions remove romeo`, rescan and reload. For a manual installation, disable and remove the directory instead. To bypass extensions for one tab, open the Web URL with `?safe-mode=1`.

## Development

Run `npm run check && npm test` with Node 22+. No install needed. For Chromium interaction checks with an offline fixture, run `CHROMIUM_PATH=/path/to/chromium uv run --with playwright python tests/browser.py`. The fixture covers desktop and emulated touch, not a real phone keyboard.

Want your own companion? [Build a pet](docs/BUILD_A_PET.md) · [Prompt cookbook](docs/PROMPTS.md) · [MIT license](LICENSE)
