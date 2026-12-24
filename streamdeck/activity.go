package main

import (
	"cmp"
	"regexp"
	"slices"
	"strings"
)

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
type nodeSession struct {
	ID             string
	Number         int64    `json:"number"`
	Title          string   `json:"short_title"`
	ResumePath     string   `json:"resume_path"`
	Waiting        bool     `json:"interaction_required"`
	Kinds          []string `json:"pending_interaction_kinds"`
	ActiveRun      bool     `json:"active_run"`
	ActiveChildren bool     `json:"active_children"`
	LastMessageAt  int64    `json:"last_message_at"`
}

type nodesReply struct {
	Nodes []struct {
		ID, Name string
		Status   struct{ Reachable bool }
		Sessions struct {
			ActiveCount    int `json:"active_count"`
			Active, Recent []nodeSession
		}
	}
}

func sessionTitle(title string) string {
	if title = strings.TrimSpace(title); title == "" {
		return "Untitled"
	}
	return title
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

// Match Hub's ValidateID: a single safe proxy path segment, at most 64 bytes.
var nodeIDPattern = regexp.MustCompile(`^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$`)

func newestFirst(a, b session) int { return cmp.Compare(b.lastMessageAt, a.lastMessageAt) }

func (h *hub) onlineAgents(n nodesReply) ([]session, map[string]string) {
	liveNames := map[string]string{}
	var online []session
	for _, node := range n.Nodes {
		if !node.Status.Reachable || !nodeIDPattern.MatchString(node.ID) || liveNames[node.ID] != "" {
			continue
		}
		name := strings.TrimSpace(node.Name)
		if name == "" {
			name = node.ID
		}
		liveNames[node.ID] = name
		// Reachability is independent of attention support. Even an agent
		// with no session summaries can be opened via its Hub workspace.
		var latest int64
		for _, group := range [][]nodeSession{node.Sessions.Active, node.Sessions.Recent} {
			for _, item := range group {
				latest = max(latest, item.LastMessageAt)
			}
		}
		online = append(online, session{
			id: identity{node: node.ID}, title: name, lastMessageAt: latest,
			url: h.base.JoinPath("node", node.ID+"/").String(),
		})
	}
	slices.SortStableFunc(online, newestFirst)
	return online, liveNames
}

func (h *hub) combine(n nodesReply, a attentionReply) snapshot {
	online, liveNames := h.onlineAgents(n)
	s := snapshot{hubURL: h.base.String(), online: online}
	counts := map[string]int{}
	for _, node := range a.Nodes {
		if node.Stale || node.Capability == "lost" {
			delete(liveNames, node.ID)
			continue
		}
		counts[node.ID] = node.Running
	}
	// Hub reports separate projections. A blocked run wins over a live run,
	// which in turn wins over an unread result from an earlier turn.
	seen := map[identity]bool{}
	add := func(lane int, it attentionItem) {
		id := identity{it.NodeID, it.SessionID}
		if it.Stale || liveNames[id.node] == "" || seen[id] {
			return
		}
		seen[id] = true
		link := h.conversation(id.node, it.ResumePath)
		if id.session == "" || link == "" {
			s.more[lane] = true
			return
		}
		entry := session{
			id: id, node: liveNames[id.node], title: sessionTitle(it.Title), url: link,
			icon:   interactionIcon(it.Kinds),
			failed: it.Outcome == "failed" || it.Outcome == "orphaned",
		}
		s.items[lane] = append(s.items[lane], entry)
	}
	for _, it := range a.Input {
		add(waiting, it)
	}
	for _, node := range n.Nodes {
		if liveNames[node.ID] == "" {
			continue
		}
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
	if len(s.items[ready]) == 0 {
		s.recent = h.recentSessions(n, liveNames, seen)
	}
	return s
}

// Hub orders each node's recent window separately and promotes pins. Merge
// by last message time, keeping dashboard order for ties.
func (h *hub) recentSessions(n nodesReply, liveNames map[string]string, seen map[identity]bool) []session {
	var recent []session
	for _, node := range n.Nodes {
		name := liveNames[node.ID]
		if name == "" {
			continue
		}
		for _, item := range node.Sessions.Recent {
			id := identity{node.ID, item.ID}
			if item.ID == "" || seen[id] || item.Waiting || item.ActiveRun || item.ActiveChildren {
				continue
			}
			link := h.conversation(node.ID, item.ResumePath)
			if link == "" {
				continue
			}
			seen[id] = true
			recent = append(recent, session{
				id: id, node: name, title: sessionTitle(item.Title),
				url: link, lastMessageAt: item.LastMessageAt,
			})
		}
	}
	slices.SortStableFunc(recent, newestFirst)
	return recent
}
