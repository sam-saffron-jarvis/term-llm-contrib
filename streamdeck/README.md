# Hub status rows

A live view of term-llm conversations on a **15-key Stream Deck MK.2**.
Target host: [OpenDeck](https://github.com/nekename/OpenDeck) 2.14.3 on Arch Linux.

The Linux plugin is implemented and tested against a fake OpenAction host.
**Physical testing is still needed.** OpenDeck stays in charge of the device.
The plugin does not install itself, edit your profiles, or open the USB device.

## Try it without the hardware

From this directory, with Go 1.26+ and Make:

```sh
make preview                         # dist/board.png, real key renderer
make preview SCENE=busy FLAGS='-lane ready -page 2'
make check ARGS=-race                # isolated tests, vet and build
make smoke                           # build bundle; run all three modes against fakes
```

Preview scenes: `typical`, `finished`, `busy`, `quiet`, `offline`, `probe`.
Use `-lane wait`, `-lane run` or `-lane ready` for a list. The preview uses
the same 144×144 PNG faces as the plugin, with a stand-in for Home. For the
original interactive **design sketch**, open [preview.html](preview.html) in a
browser. It uses separate synthetic data and does not connect to OpenDeck.

## First hardware test

1. `make plugin` creates `dist/com.term-llm.hub.sdPlugin/` for the local Linux
   architecture. It contains the executable, manifest and plugin icon.
2. Create `term-llm-streamdeck/config.json` under `$XDG_CONFIG_HOME` (normally
   `~/.config`) with `{"mode":"probe"}`. The plugin reads it once at startup.
3. Copy the **whole bundle directory** into the `plugins/` directory under
   OpenDeck's configuration directory (Settings → open configuration directory).
   Don't overwrite another installation. Reload the plugin or restart OpenDeck
   after installing or changing config.
4. Create a **new disposable 5×3 profile**. Put **term-llm Hub → Hub Tile** on
   one key. Top left should read `R1 C1`; bottom right should read `R3 C5`.
   Press repeatedly: amber → ice → blue → amber. Compare the software and
   physical keys, then switch away and back and try a device reconnect.
5. To try the whole board, switch to `{"mode":"demo","scene":"busy"}` and
   reload. Place Hub Tile on every key except the top right. Put OpenDeck's
   **Switch Profile** there, aimed at your usual profile. No config file also
   works: it defaults to the `typical` demo. Demo counts, Rows and Page work;
   simulated sessions never launch anything.

For a separate diagnostic profile alongside a demo board, the action's
per-key `settings` may contain `{"probe":true}`. Only demo mode honours this
override. Probe mode logs the coordinates and colour of each image sent,
never the device identifier. Live mode always uses the Hub board.

To remove, switch to the previous profile and remove only the test profile and
this bundle from OpenDeck. Remove the separate plugin config if no longer needed.
No full profile restore or Hub changes are required.

## Connect to a test Hub

```json
{
  "mode": "hub",
  "hub_url": "http://127.0.0.1:8090/hub/"
}
```

Set `hub_url` to the actual mount, including the base path (`/` if unmounted).
Plain HTTP is accepted only on loopback. For a disposable bearer-protected Hub,
add `"token_file": "/absolute/path/to/private-file"` to the object. Use a
regular file containing only the token, readable by the owner only (`chmod 600`).
Never put a token in a URL, profile or exported settings. **The plugin makes
read-only requests, but a Hub operator bearer is NOT read-only.** Don't use a
production admin credential. Passkey-only pairing isn't implemented. The browser
signs in separately; the plugin doesn't transfer its token or read cookies.

One watcher serves all visible keys. It reads `api/changes` before the first
snapshot, then long-polls for 15 seconds and refreshes on changes and timeouts.
`api/nodes` and `api/attention` provide the session links. The watcher stops
when the last tile disappears. Session keys run `xdg-open` on the Hub's own
conversation route, not a backend URL. There is no approve or clear action.

- **Sign in**: check the plugin credential and reload. Browser login alone
  doesn't authenticate the plugin. **Offline**: check the address, mount and
  Hub availability. Retries back off up to 30 seconds.
- **Partial** replaces Next if node data is stale, unreachable or invalid. Tap
  it to inspect Hub. Counts show only known usable conversations. **More in
  Hub** in an expanded list opens the dashboard for missing entries. Hub may
  supply only two running sessions per node even when more are active.
- Live tiles show a status or interaction icon, the session title and node.
  Labels are shortened to fit the embedded Go Bold font. The project-specific
  icons in the sample data are illustrative.

## Profile layout

```text
┌───────────┬────────┬────────┬────────┬────────┐
│ Needs you │ Shell  │ Theme  │ Next   │ Home   │
│     2     │ Nova   │ Pico   │        │        │
├───────────┼────────┼────────┼────────┼────────┤
│ Running   │ PR 84  │ Index  │ iOS    │ Docs   │
│     4     │ Nova   │ Echo   │ Pico   │ Otto   │
├───────────┼────────┼────────┼────────┼────────┤
│ Ready     │ CSV    │ Login  │ Cache  │ CLI    │
│     4     │ Echo   │ Byte   │ Byte   │ Otto   │
└───────────┴────────┴────────┴────────┴────────┘
```

- **Needs you** (amber): questions and approvals. **Next** opens the oldest
  outstanding request, otherwise the newest unread result. It never approves,
  clears or cancels work. It's idle if neither exists.
- **Running** (ice): work in progress. A session waiting for input appears
  under Needs you instead, not in both rows.
- **Ready** (blue): finished, unread results. A failure is still reviewable;
  give it an explicit red **Failed** marker. Visiting a result does not remove
  it until Hub reports it seen.
- **Counts** expand a row in place. Keep the top-right Home key fixed, use
  **Rows** to collapse and **Page** to cycle through groups of twelve. Empty
  slots do nothing. A `+` beside a count label indicates hidden entries.
- **Home** belongs to OpenDeck, not the plugin. Use the built-in Switch Profile
  action both to enter this board from an existing profile and to leave it.
  The preview only simulates leaving the profile.

[Implementation plan, open questions and test gates →](PLAN.md)
