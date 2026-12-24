# term-llm-contrib

Optional integrations for [term-llm](https://github.com/term-llm/term-llm).
Each directory stands on its own. Nothing here is required to run term-llm.

| Integration | Status | Try it |
| --- | --- | --- |
| [Stream Deck](streamdeck/) | OpenDeck plugin for Linux · hardware validation pending | `make -C streamdeck preview` |

## What belongs here?

Keep devices, app-specific behaviour, packaging and installation here. Use
public interfaces, not a sibling checkout, Go `internal` packages, or Hub's
private database. If an integration needs a capability other clients could
also use, propose that API in term-llm itself.

Keep examples runnable with synthetic data. Never check in local profiles,
credentials, hardware identifiers or session exports.
