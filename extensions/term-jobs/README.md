# Jobs for term-llm Web

Open **Jobs** in the sidebar, or link directly with `?jobs=1` or `?jobs=nightly-report` (name or ID).

- **Inbox** groups failures separately from manual jobs. Inspect the schedule, preview a command or agent instructions, compare output with the previous success, or open a linked chat.
- **Run grid** shows recent attempts, newest on the right. Select a cell for details.
- **Today** shows latest and next starts in your browser’s time zone, not every future occurrence. Schedule also shows the scheduler’s zone.

## Install

Use owner access on term-llm Web and Jobs v0.9.168 or later. Run `term-llm serve web jobs` together, or point Web at a separate scheduler with `--jobs-server` or `TERM_LLM_JOBS_SERVER`. Use `TERM_LLM_JOBS_TOKEN` for scheduler authentication.

```sh
term-llm extensions install term-llm/term-llm-contrib/extensions/term-jobs
```

In **Settings → Extensions**, rescan, enable **Jobs**, save and reload. No build required.

## Data and controls

The extension uses `ui.jobs` and keeps no persistent data. Treat output and definition previews as sensitive: redaction is heuristic. History covers up to 100 attempts. An open active attempt refreshes every five seconds while visible. Refresh the catalogue for other changes.

**Pause** and **Resume** affect future scheduled starts. **Run now** queues one extra attempt on eligible cron or reusable manual jobs. Confirmations change the real scheduler. If a response is lost, check history before retrying.

Remove `~/.config/term-llm/extensions/term-jobs/` with `term-llm extensions remove term-jobs` and reload. Removal does not undo scheduler changes.

## Development

Run `npm ci && npm test && npm run build` here. Commit `dist/` with source changes. Manual installs need only `extension.yaml` and `dist/`.

`python3 test/browser.py` tests desktop and emulated touch layouts against disposable loopback services and synthetic jobs. Requires Python Playwright, Chromium, `printf` and `term-llm` on PATH (overrides: `CHROMIUM`, `TERM_LLM_BIN`).
