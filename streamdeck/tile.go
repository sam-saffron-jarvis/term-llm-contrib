// Command streamdeck is an OpenDeck plugin for the term-llm Hub activity board.
package main

// Face is the visible part of a key. No session identity or credentials are
// passed to the renderer. Its zero value is an unlit key.
type Face struct {
	Kind  string // "count", "session", "control", "probe", or ""
	Tone  string // "wait", "online", "run", "ready", "recent", "failed", or "" (neutral)
	Title string // count value, short session title, control name or probe label
	Sub   string // lane name, node name, page number or probe coordinates
	Icon  string // optional: shell, theme, pr, index, ios, docs, csv, login, cache, cli, next, hub, back, failed, question, more
}
