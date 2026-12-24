package main

import (
	"fmt"
	"slices"
	"strconv"
)

const (
	waiting = iota
	running
	ready
	laneCount
)

const homeKey = 4 // reserved for OpenDeck's Switch Profile, including while paging

var lanes = [laneCount]struct{ name, tone string }{
	{"Needs you", "wait"}, {"Running", "run"}, {"Ready", "ready"},
}
var listSlots = [...]int{1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14}

type identity struct{ node, session string }
type session struct {
	id                     identity
	title, node, icon, url string
	failed                 bool
}

// Lists are ordered by priority, not by the user's physical key positions.
type snapshot struct {
	items   [laneCount][]session
	more    [laneCount]bool // missing entries, not merely overflowing the visible slots
	hubURL  string
	problem string // no trustworthy board (e.g. signed out or disconnected)
	partial bool   // some nodes are stale or unavailable
}

type tile struct {
	Face
	url string
}
type grid [15]tile

type board struct {
	pinned     [15]identity
	expanded   bool
	lane, page int
}

func control(title, sub, icon string) tile {
	return tile{Face: Face{Kind: "control", Title: title, Sub: sub, Icon: icon}}
}

func sessionTile(lane int, s session) tile {
	f := Face{Kind: "session", Tone: lanes[lane].tone, Title: s.title, Sub: s.node, Icon: s.icon}
	if s.failed {
		f.Tone, f.Icon, f.Title = "failed", "failed", "Failed"
		f.Sub = s.node + " / " + s.title
	}
	return tile{Face: f, url: s.url}
}

// Keep existing sessions under their keys. Refresh visible metadata, then
// fill vacancies in Hub order. Never key by display title or by slice index.
func (b *board) place(g *grid, lane int, items []session, more bool) {
	first, size := 5*lane+1, 4
	if lane == waiting {
		size = 2
	}
	slots := b.pinned[first : first+size]
	remaining := make(map[identity]session, len(items))
	for _, s := range items {
		remaining[s.id] = s
	}
	for i, id := range slots {
		if s, ok := remaining[id]; ok {
			g[first+i] = sessionTile(lane, s)
			delete(remaining, id)
		} else {
			slots[i] = identity{}
		}
	}
	for _, s := range items {
		if _, ok := remaining[s.id]; !ok {
			continue
		}
		i := slices.Index(slots, identity{})
		if i < 0 {
			break
		}
		slots[i] = s.id
		g[first+i] = sessionTile(lane, s)
		delete(remaining, s.id)
	}
	name := lanes[lane].name
	if len(items) > size || more {
		name += " +"
	}
	g[first-1] = tile{Face: Face{Kind: "count", Tone: lanes[lane].tone, Title: strconv.Itoa(len(items)), Sub: name}}
}

func (b *board) layout(s snapshot) grid {
	var g grid
	if s.problem != "" {
		b.expanded = false
		g[0] = control(s.problem, "Hub", "failed")
		g[0].Tone = "failed"
		return g
	}
	for lane, items := range s.items {
		b.place(&g, lane, items, s.more[lane])
	}
	if b.expanded {
		return b.list(s)
	}
	if s.partial {
		g[3] = control("Partial", "See Hub", "failed")
		g[3].Tone, g[3].url = "failed", s.hubURL
	} else {
		for _, lane := range []int{waiting, ready} {
			if items := s.items[lane]; len(items) > 0 {
				g[3] = control("Next", "", "next")
				g[3].url = items[0].url
				break
			}
		}
	}
	return g
}

func (b *board) list(s snapshot) grid {
	var g grid
	items := s.items[b.lane]
	n := len(items)
	if s.more[b.lane] {
		n++
	}
	const size = len(listSlots)
	pages := max(1, (n+size-1)/size)
	if b.page >= pages {
		b.page = 0
	}
	g[0] = control("Rows", lanes[b.lane].name, "back")
	g[3] = control("Page", fmt.Sprintf("%d / %d", b.page+1, pages), "next")
	for i, pos := range listSlots {
		index := b.page*size + i
		if index >= n {
			break
		}
		if index == len(items) {
			g[pos] = control("More", "in Hub", "more")
			g[pos].url = s.hubURL
		} else {
			g[pos] = sessionTile(b.lane, items[index])
		}
	}
	return g
}

// Navigation uses the fixed controls; session presses use the URL on the
// rendered key instead. Home is never a plugin control.
func (b *board) navigate(pos int) {
	if b.expanded {
		switch pos {
		case 0:
			b.expanded = false
		case 3:
			b.page++
		}
	} else if pos%5 == 0 {
		b.expanded = true
		b.lane = pos / 5
		b.page = 0
	}
}
