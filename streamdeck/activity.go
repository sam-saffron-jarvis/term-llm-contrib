package main

import "strings"

// Decode just the fields used by this display. Hub, not the plugin, sorts
// requests oldest-first, results newest-first and nodes in dashboard order.
type attentionItem struct {
	NodeID     string `json:"node_id"`
	SessionID  string `json:"session_id"`
	Title      string
	Outcome    string
	ResumePath string   `json:"resume_path"`
	Kinds      []string `json:"pending_interaction_kinds"`
	Stale      bool
}
type attentionReply struct {
	Nodes []struct {
		ID         string `json:"node_id"`
		Capability string `json:"capability_state"`
		Stale      bool
		Running    int `json:"running_count"`
	}
	Input       []attentionItem `json:"input_required"`
	Inbox       []attentionItem
	HasMore     bool `json:"has_more"`
	TotalInput  int  `json:"total_input_required"`
	TotalUnseen int  `json:"total_unseen"`
}
type nodesReply struct {
	ResolverError string `json:"resolver_error"`
	Nodes         []struct {
		ID, Name string
		Status   struct{ Reachable bool }
		Sessions struct {
			ActiveCount int `json:"active_count"`
			Active      []struct {
				ID         string
				Title      string   `json:"short_title"`
				ResumePath string   `json:"resume_path"`
				Waiting    bool     `json:"interaction_required"`
				Kinds      []string `json:"pending_interaction_kinds"`
			}
		}
	}
}

func interactionIcon(kinds []string) string {
	for _, kind := range kinds {
		switch kind {
		case "approval.shell":
			return "shell"
		case "ask_user":
			return "question"
		}
	}
	return ""
}

func (h *hub) combine(n nodesReply, a attentionReply) snapshot {
	s := snapshot{hubURL: h.base.String(), partial: n.ResolverError != ""}
	names := map[string]string{}
	stale := map[string]bool{}
	counts := map[string]int{}
	for _, node := range n.Nodes {
		name := node.Name
		if name == "" {
			name = node.ID
		}
		names[node.ID] = name
		if !node.Status.Reachable {
			stale[node.ID] = true
			s.partial = true
		}
	}
	for _, node := range a.Nodes {
		if node.Stale || node.Capability == "lost" {
			stale[node.ID] = true
			s.partial = true
		}
		if node.Capability == "unavailable" {
			s.partial = true
		}
		counts[node.ID] = node.Running
	}
	// Hub reports separate projections. A blocked run wins over a live run,
	// which in turn wins over an unread result from an earlier turn.
	seen := map[identity]bool{}
	add := func(lane int, it attentionItem) {
		id := identity{it.NodeID, it.SessionID}
		if seen[id] {
			return
		}
		seen[id] = true
		link := h.conversation(id.node, it.ResumePath)
		if id.session == "" || it.Stale || stale[id.node] || names[id.node] == "" || link == "" {
			s.partial = true
			s.more[lane] = true
			return
		}
		title := strings.TrimSpace(it.Title)
		if title == "" {
			title = "Untitled"
		}
		entry := session{
			id: id, node: names[id.node], title: title, url: link,
			icon:   interactionIcon(it.Kinds),
			failed: it.Outcome == "failed" || it.Outcome == "orphaned",
		}
		s.items[lane] = append(s.items[lane], entry)
	}
	for _, it := range a.Input {
		add(waiting, it)
	}
	for _, node := range n.Nodes {
		if max(node.Sessions.ActiveCount, counts[node.ID]) > len(node.Sessions.Active) {
			s.more[running] = true
		}
		for _, active := range node.Sessions.Active {
			lane := running
			if active.Waiting {
				lane = waiting
			}
			add(lane, attentionItem{NodeID: node.ID, SessionID: active.ID, Title: active.Title, ResumePath: active.ResumePath, Kinds: active.Kinds})
		}
	}
	for _, it := range a.Inbox {
		add(ready, it)
	}
	if a.HasMore {
		// has_more is shared between both arrays. Prefer per-lane evidence;
		// if a server doesn't provide totals, don't hide the fallback link.
		input, results := a.TotalInput > len(a.Input), a.TotalUnseen > len(a.Inbox)
		if !input && !results {
			input, results = true, true
		}
		s.more[waiting] = s.more[waiting] || input
		s.more[ready] = s.more[ready] || results
	}
	return s
}
