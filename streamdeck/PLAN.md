# OpenDeck status rows — implementation plan

**Decision:** integrate, don't replace. OpenDeck owns USB, brightness, profiles
and ordinary shortcuts. Start with one 5×3 profile and browser navigation.
No new daemon, background service, direct HID access or fork of OpenDeck.

```text
Hub HTTP API ──► one plugin process ──► OpenDeck ──► 14 Hub Tile keys
                 snapshot + layout       │
                 + image renderer        └────────► 1 native Home key
                        │
                        └── on press: open Hub's conversation link in the browser
```

The Linux binary speaks the documented OpenAction WebSocket protocol.
Support for Elgato's app and other controllers has not been tested.

## 1. Prove one key first

The physical test needs an explicit opt-in. Use a disposable profile, **not**
the user's working layout. No Hub connection or credentials.

- [x] Package a `.sdPlugin` directory with a manifest, Linux executable, icon
  and one **Hub Tile** keypad action. First drive the binary with a fake host.
- [x] Connect to the loopback port OpenDeck supplies. Register using the launch
  event and UUID, not hardcoded values. Track visible action contexts from
  `willAppear` / `willDisappear`, including device and row/column.
- [x] Set a synthetic PNG via `setImage` for that context. Press to cycle
  amber → ice → blue in the fake host.
- [x] Register on OpenDeck 2.14.3 on Linux with the MK.2 connected. A new
  profile's top-left tile received row 0 / column 0, labelled `R1 C1`, and
  OpenDeck persisted the expected 144×144 amber image. In the on-disk action
  schema `property_inspector` must be a string (empty for this plugin), not
  null: an invalid action can cause the entire profile to load empty.
- [ ] Verify the display and software preview agree. Check
  coordinate origin at opposite corners, readability and title overlays.
- [ ] Switch away and back, reconnect the device and restart the plugin. Verify
  a fresh context gets its image even when the logical tile is unchanged. No
  sends to retired contexts. Removing the test profile and plugin restores the
  previous setup without editing its files.

**Gate:** one press gives one transition, including after re-entry. Record
actual key dimensions, coordinate mapping and lifecycle events without device
identifiers. If this fails, fix the adapter before adding Hub or board logic.

References: [registration](https://openaction.amankhanna.me/api/registration.html),
[manifest](https://openaction.amankhanna.me/manifest.html),
[instances and events](https://openaction.amankhanna.me/print.html),
[image updates](https://openaction.amankhanna.me/api/serverbound/states.html).

## 2. Prove the board with fixtures

- [x] Assign the **same** action to 14 keys. `setImage` targets an action
  context; a plugin cannot assume it can paint unassigned keys. Reserve the
  top-right key for OpenDeck's native Switch Profile action, even in lists.
- [x] Keep one activity snapshot, with layout state per device. Render the
  [status rows](README.md) from it, not one HTTP client per key. Keep a
  session in the same slot while it stays in the same lane. Fill holes before
  displacing another session. Expanded lists use request age (oldest first),
  Hub order for runs, and completion time (newest first) for results.
- [x] Bind each press to the **displayed** session at key-down. Never look up
  a new slot occupant on release. When changing profiles, invalidate the old
  bindings. Send only changed images to visible contexts.
- [x] Test empty, full, overflow, multi-page, long/Unicode titles, duplicate
  titles on different nodes, failures, rapid state changes and disconnects.

**Gate:** every known conversation is reachable; a refresh during a press
cannot open a different session. Home works with the plugin stopped. The
browser preview is a design aid, not a second production layout engine.

## 3. Connect to Hub, read-only

Start against a local fixture server, then a disposable test Hub. Keep the Hub
base path (including `/hub/` when mounted there). Use these existing endpoints:

| Request relative to Hub | Use | Limitation |
| --- | --- | --- |
| `GET api/attention` | Waiting requests, unread results, stale flags and counts | Running count, not running rows. Honour `has_more`. |
| `GET api/nodes` | Named active sessions and `resume_path` | May probe backends. Older Hubs list only two active sessions per node. |
| `GET node/<id>/v1/sessions/status` | Recover active rows missing from a legacy Hub's active and recent lists | Validated Hub proxy route only, with a shared two-second budget. |
| `GET api/changes?since=N&timeout=15` | Long-poll for a new version | A wake-up, not a delta. Reconcile on timeout too. |

- [x] Obtain a changes version **before** the initial snapshot. Maintain one
  watch, coalesce refreshes, bound node probes and back off after failures.
  Pause work when the board is hidden; refresh when it returns.
- [x] Use node and session identity, never title. Avoid counting a blocked
  run twice. Don't infer exact lane totals by subtracting independent counts.
  For incomplete data, show known entries plus a **More in Hub** link, not
  invented sessions. Skip unreachable nodes and stale data silently.
- [x] Open only validated, same-origin Hub resume links under the configured
  mount in the user's browser. Test roots and subpaths. Never append credentials
  to a URL. The browser handles its own sign-in. Never send approval, clear or
  seen requests. The node decides when the result has actually been read.

**Gate:** compare the board to Hub during a blocked → running → unread → seen
cycle, including node loss, expired authentication and recovery. No stale
session should be presented as a fresh request for approval.

See [Hub activity and attention](https://github.com/term-llm/term-llm/blob/main/docs-site/content/guides/hub.md#hub-wide-activity-and-attention).

### Verification record

`make smoke` drives the built Linux executable via a loopback WebSocket and
mock Hub. A separate isolated run against `term-llm serve hub --base-path
/hub` and a synthetic Web node exercised blocked → running → unread → seen.
The key moved through all three rows then cleared. The mock browser received
`/hub/node/test/chat/42` at all three stages. That integration run did **not** use real
user sessions, a physical display, or a signed-in browser.

On a connected MK.2, OpenDeck loaded the board from the home profile and
rendered all three live count keys after the operator approved native passkey
sign-in. The desktop callback was also checked using a synthetic ticket.
Profile switching does not require another login while the session remains
valid. Activity requests are GET-only; native login adds the ticket redemption
POST. The plugin does not have a dedicated least-privilege grant.

## 4. Decide what core needs before release

1. **Complete activity.** Hub already collects running records. Prefer exposing
   a bounded list with stable identities, short titles, node names, resume
   paths, freshness and explicit truncation via the existing attention API
   over a new Stream Deck endpoint. Check that overlap, paging and fallback
   for older nodes work for other clients too.
2. **Least privilege.** A normal Hub bearer is an operator secret. Don't ship
   one in a profile, settings export, log or example. Decide how to pair a
   revocable activity-only reader with bearer and passkey Hubs. Native sign-in currently
   grants an operator session, even though the board only reads activity.
3. **Distribution.** Verify whether this OpenDeck version can safely import a
   single new profile. Otherwise document the 14 assignments and Home setup.
   Never restore an entire configuration or overwrite a live profile to install.
   Test clean install, update and removal before publishing artifacts.

**Deferred:** worker inspection, richer progress, auto-switching, a dynamic
summary on the user's main profile, terminal focus, other sizes and platforms.
