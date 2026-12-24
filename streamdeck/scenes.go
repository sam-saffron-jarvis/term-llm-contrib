package main

import (
	"fmt"
	"strconv"
)

// Demo data has no URLs. A fixture must never launch an application.
func example(name string) (snapshot, error) {
	var s snapshot
	add := func(lane int, title, node, icon string) {
		s.items[lane] = append(s.items[lane], session{id: identity{node, title}, node: node, title: title, icon: icon})
	}
	add(waiting, "Shell", "Nova", "shell")
	add(waiting, "Theme", "Pico", "theme")
	add(running, "PR 84", "Nova", "pr")
	add(running, "Index", "Echo", "index")
	add(running, "iOS", "Pico", "ios")
	add(running, "Docs", "Otto", "docs")
	add(ready, "CSV", "Echo", "csv")
	add(ready, "Login", "Byte", "login")
	add(ready, "Cache", "Byte", "cache")
	add(ready, "CLI", "Otto", "cli")
	switch name {
	case "", "typical":
	case "finished":
		runs := s.items[running]
		s.items[ready] = append([]session{runs[1]}, s.items[ready]...)
		s.items[running] = append(runs[:1], runs[2:]...)
	case "busy":
		add(waiting, "Access", "Echo", "login")
		failure := session{id: identity{"Nova", "build"}, node: "Nova", title: "Build", failed: true}
		s.items[ready] = append([]session{failure}, s.items[ready]...)
		for i := 1; i <= 9; i++ {
			add(ready, "PR "+strconv.Itoa(i), "Otto", "pr")
		}
	case "online", "recent":
		if name == "online" {
			s.items[waiting] = nil
			for _, agent := range []string{"Nova", "Echo", "Pico", "Otto", "Byte", "Atlas", "Olive"} {
				s.online = append(s.online, session{id: identity{node: agent}, title: agent})
			}
		}
		s.items[running] = nil
		add(running, "Review proxy costs", "Nova", "")
		add(running, "Fix flaky tests", "Echo", "")
		s.items[ready] = nil
		for _, item := range []struct{ title, node string }{
			{"Stream Deck layout", "Pico"}, {"Hub sign-in flow", "Nova"},
			{"Update the docs", "Echo"}, {"Search filters", "Otto"}, {"CLI flags", "Nova"},
		} {
			s.recent = append(s.recent, session{id: identity{item.node, item.title}, title: item.title, node: item.node})
		}
	case "quiet":
		return snapshot{}, nil
	case "offline":
		return snapshot{problem: "Offline"}, nil
	default:
		return snapshot{}, fmt.Errorf("unknown scene %q", name)
	}
	return s, nil
}
