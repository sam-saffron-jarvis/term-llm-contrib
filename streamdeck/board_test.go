package main

import (
	"fmt"
	"testing"
)

func TestBoardPreservesSlotsAcrossChanges(t *testing.T) {
	var b board
	typical, _ := example("typical")
	old := b.layout(typical)
	if old[homeKey] != (tile{}) || old[7].Title != "Index" || old[10].Title != "4" {
		t.Fatal(old)
	}
	finished, _ := example("finished")
	g := b.layout(finished)
	if g[5].Title != "3" || g[10].Title != "5" || g[10].Sub != "Ready +" || g[7] != (tile{}) {
		t.Fatal(g)
	}
	for _, i := range []int{6, 8, 9, 11, 12, 13, 14} {
		if old[i] != g[i] {
			t.Fatalf("moved key %d", i)
		}
	}
	b.navigate(10)
	if g := b.layout(finished); g[1].Title != "Index" || g[4] != (tile{}) {
		t.Fatal(g)
	}
	b.navigate(0)
	// Fill the hole with a different node's session, even though it has the
	// same title and session ID as an existing key.
	other := finished.items[running][0]
	other.id.node = "other"
	other.node = "Other"
	finished.items[running] = append([]session{other}, finished.items[running]...)
	g = b.layout(finished)
	if g[7].Sub != "Other" || g[6] != old[6] {
		t.Fatal(g)
	}
}

func TestBoardPagesAndMore(t *testing.T) {
	var b board
	s, _ := example("busy")
	s.hubURL = "https://example.org/hub/"
	s.more[ready] = true
	for i := range s.items[ready] {
		s.items[ready][i].url = fmt.Sprint(i)
	}
	g := b.layout(s)
	if g[11].Tone != "failed" || g[11].Title != "Failed" || g[10].Title != "14" {
		t.Fatal(g)
	}
	b.navigate(10)
	for page := 0; page < 2; page++ {
		g = b.layout(s)
		if g[homeKey] != (tile{}) || g[0].Title != "Rows" || g[3].Sub != fmt.Sprintf("%d / 2", page+1) {
			t.Fatal(g)
		}
		for i, pos := range listSlots {
			index := page*12 + i
			if index < 14 && g[pos].url != fmt.Sprint(index) {
				t.Fatal(index, g[pos])
			}
			if index == 14 && g[pos].url != s.hubURL {
				t.Fatal("no fallback")
			}
		}
		b.navigate(3)
	}
	if g = b.layout(s); g[3].Sub != "1 / 2" {
		t.Fatal(g)
	}
	b.navigate(3)
	if g = b.layout(snapshot{}); g[3].Sub != "1 / 1" || g[1] != (tile{}) {
		t.Fatal(g)
	}
}

func TestBoardPriorityAndLoss(t *testing.T) {
	s, _ := example("typical")
	s.items[waiting][0].url = "oldest"
	s.items[ready][0].url = "newest"
	var b board
	if b.layout(s)[3].url != "oldest" {
		t.Fatal("request not first")
	}
	s.items[waiting] = nil
	if b.layout(s)[3].url != "newest" {
		t.Fatal("result not next")
	}
	b.navigate(5)
	g := b.layout(snapshot{problem: "Offline"})
	if g[0].Title != "Offline" || b.expanded {
		t.Fatal(g)
	}
	for _, k := range g[1:] {
		if k != (tile{}) {
			t.Fatal("stale key", k)
		}
	}
	if g = b.layout(snapshot{}); g[0].Title != "0" || g[3] != (tile{}) {
		t.Fatal(g)
	}
}

func TestReadyReplacesRecent(t *testing.T) {
	var b board
	var s snapshot
	for i := range 14 {
		id := fmt.Sprint(i)
		s.recent = append(s.recent, session{id: identity{"n", id}, title: "Chat " + id, url: "recent/" + id})
	}
	g := b.layout(s)
	if g[10].Sub != "Recent +" || g[10].Title != "14" || g[14].url != "recent/3" || g[3] != (tile{}) {
		t.Fatal(g)
	}
	b.navigate(10)
	b.navigate(3)
	if g = b.layout(s); g[0].Sub != "Recent" || g[1].url != "recent/12" || g[3].Sub != "2 / 2" {
		t.Fatal(g)
	}
	s.items[ready] = []session{{id: identity{"n", "3"}, title: "Result", url: "result"}}
	if g = b.layout(s); g[0].Sub != "Ready" || g[1].url != "result" || g[2] != (tile{}) {
		t.Fatal(g)
	}
	b.navigate(0)
	if g = b.layout(s); g[10].Sub != "Ready" || g[11].url != "result" || g[3].url != "result" || g[14] != (tile{}) {
		t.Fatal(g)
	}
	s.items[ready] = nil
	if g = b.layout(s); g[10].Sub != "Recent +" || g[11].url != "recent/0" || g[3] != (tile{}) {
		t.Fatal(g)
	}
}

func TestOnlineYieldsToWaiting(t *testing.T) {
	var b board
	var s snapshot
	for i := range 14 {
		name := fmt.Sprintf("Agent%d", i)
		s.online = append(s.online, session{id: identity{node: name}, title: name, url: name})
	}
	g := b.layout(s)
	if g[0].Title != "14" || g[3].url != "Agent2" || g[homeKey] != (tile{}) {
		t.Fatal(g)
	}
	b.navigate(0)
	b.navigate(3)
	if g = b.layout(s); g[0].Sub != "Online" || g[1].url != "Agent12" || g[3].Sub != "2 / 2" {
		t.Fatal(g)
	}
	s.items[waiting] = []session{{id: identity{"n", "s"}, title: "Review", url: "request"}}
	if g = b.layout(s); g[0].Sub != "Needs you" || g[1].url != "request" || g[2] != (tile{}) {
		t.Fatal(g)
	}
	b.navigate(0)
	if g = b.layout(s); g[0].Sub != "Needs you" || g[3].Title != "Next" || g[3].url != "request" {
		t.Fatal(g)
	}
	s.items[waiting] = nil
	if g = b.layout(s); g[0].Sub != "Online +" || g[1].url != "Agent0" || g[3].url != "Agent2" {
		t.Fatal(g)
	}
}
