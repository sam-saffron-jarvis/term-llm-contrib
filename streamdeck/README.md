# Hub status rows

A live view of term-llm conversations on a **15-key Stream Deck MK.2**.
Target host: [OpenDeck](https://github.com/nekename/OpenDeck) 2.14.3 on Arch Linux.

Tested with a real MK.2, OpenDeck 2.14.3 and a passkey Hub. OpenDeck stays
in charge of the device.
The plugin does not install itself, edit your profiles, or open the USB device.

## Try it without the hardware

From this directory, with Go 1.26+ and Make:

```sh
make preview                         # dist/board.png, real key renderer
make preview SCENE=busy FLAGS='-lane ready -page 2'
make check ARGS=-race                # isolated tests, vet and build
make smoke                           # build bundle; run all three modes against fakes
```

Preview scenes: `typical`, `finished`, `busy`, `online`, `recent`, `quiet`, `offline`, `probe`.
Use `-lane wait`, `-lane run` or `-lane ready` for a list, or try
`make preview SCENE=online FLAGS='-lane online'` to expand the agent list.
The preview uses the same 144×144 PNG faces as the plugin, with a stand-in for Home. For the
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
6. On your normal profile, assign another native **Switch Profile** to a free
   key, select the board as its destination and use `icons/hub.png` from the
   installed bundle for the key image. The default layout is otherwise unchanged.

For a separate diagnostic profile alongside a demo board, the action's
per-key `settings` may contain `{"probe":true}`. Only demo mode honours this
override. Probe mode logs the coordinates and colour of each image sent,
never the device identifier. Live mode always uses the Hub board.

To remove, switch to the previous profile and remove only the test profile and
this bundle from OpenDeck. Remove the separate plugin config if no longer needed.
No full profile restore or Hub changes are required.

## Connect to Hub

```json
{
  "mode": "hub",
  "hub_url": "http://127.0.0.1:8090/hub/"
}
```

Set `hub_url` to the actual mount, including the base path (`/` if unmounted).
Plain HTTP is accepted only on loopback.

### Passkey Hub (Linux)

Set `"passkey": true` alongside `"mode": "hub"` and your HTTPS `hub_url`.
Use the public origin you sign into in the browser. Do not set `token_file`.

1. Check `xdg-mime query default x-scheme-handler/termllm-auth`. Do not replace
   an existing handler belonging to another app. If none is registered, copy
   `term-llm-streamdeck.desktop.in` to
   `~/.local/share/applications/term-llm-streamdeck.desktop`, replacing `@PLUGIN@`
   with the absolute path to the **installed** `streamdeck` executable. Run
   `update-desktop-database ~/.local/share/applications` and check the handler
   again. Remove this entry and refresh that database when uninstalling.
2. Reload the plugin and open the board. Press **Sign in** at the top left,
   approve the native sign-in in your browser with your passkey, and allow it
   to open **term-llm Stream Deck**. Keep the board visible until counts appear.
   If the handoff times out, press Sign in again. A private `$XDG_RUNTIME_DIR`
   is required for the single-use callback socket.
3. The plugin redeems the one-time approval using Hub's native PKCE flow. It
   receives its **own operator session**, not a restricted activity grant. It
   never reads browser cookies. This session stays in memory across profile
   switches, not plugin restarts. When it expires or the plugin restarts,
   sign in again. To invalidate the session server-side, use Hub's session
   management. OpenDeck can save key images containing session titles locally.

### Bearer or loopback development Hub

For a disposable bearer-protected Hub,
add `"token_file": "/absolute/path/to/private-file"` to the object. Use a
regular file containing only the token, readable by the owner only (`chmod 600`).
Never put a token in a URL, profile or exported settings. A Hub operator bearer
is **not** read-only. Don't use a production admin token. For an isolated
unauthenticated loopback test Hub, omit both `token_file` and `passkey`.

### Activity and navigation

One watcher serves all visible keys. It reads `api/changes` before the first
snapshot, then long-polls for 15 seconds and refreshes on changes and timeouts.
`api/nodes` and `api/attention` provide the session links. The watcher stops
when the last tile disappears. Session keys run `xdg-open` on the Hub's own
conversation route, not a backend URL. There is no approve or clear action.

- **Sign in**: tap to pair in passkey mode. In bearer mode, check the token
  file and reload. **Offline**: check the address, mount and
  Hub availability. Retries back off up to 30 seconds.
- Unreachable nodes and stale activity are skipped silently. Online status
  comes from Hub reachability, even for nodes without session summaries.
- Running sessions from the same agent each get their own key. Older Hubs
  only list two active sessions per node. If the count is higher, the plugin
  checks active rows in the recent list, then, only if needed, reads
  `node/<id>/v1/sessions/status` through Hub. It never contacts a node directly.
  If any links are still missing, **More in Hub** opens the dashboard.
- Running and recent conversations use up to four lines for the title above the node
  name. Waiting and ready tiles keep their interaction or status icons.
  The project-specific icons in the sample data are illustrative.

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
  outstanding request. It never approves, clears or cancels work.
- **Online** (green) replaces Needs you when nothing is waiting. The three
  keys before Home open agent workspaces via Hub, most recent message first.
  Tap the count to browse all reachable agents. With fewer than three agents,
  **Next** can use the spare fourth key to open the newest unread result.
- **Running** (ice): work in progress. A session waiting for input appears
  under Needs you instead, not in both rows.
- **Ready** (blue): finished, unread results. A failure is still reviewable;
  give it an explicit red **Failed** marker. Visiting a result does not remove
  it until Hub reports it seen.
- **Recent** (lavender) replaces Ready when there are no unread results.
  It merges the recent conversations on Hub's node cards (up to four per
  reachable node), newest message first, skipping active and waiting sessions.
  Tap the count to browse the whole set. **Next** never opens history.
  Ready returns automatically when a new result arrives.
- **Counts** expand a row in place. Keep the top-right Home key fixed, use
  **Rows** to collapse and **Page** to cycle through groups of twelve. Empty
  slots do nothing. A `+` beside a count label indicates hidden entries.
- **Home** belongs to OpenDeck, not the plugin. Use the built-in Switch Profile
  action both to enter this board from an existing profile and to leave it.
  The preview only simulates leaving the profile.

[Implementation plan, open questions and test gates →](PLAN.md)
