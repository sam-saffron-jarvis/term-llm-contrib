package main

import (
	"context"
	"net/url"
	"strconv"
	"time"
)

// Older Hubs capped sessions.active at two even when active_count was higher.
// First reuse active rows from the same snapshot's recent window. Only if that
// doesn't suffice, try the node status route through Hub, with one shared time
// budget. An unavailable node must not take the rest of the board offline.
func (h *hub) completeLegacyActive(ctx context.Context, n *nodesReply, a attentionReply) {
	stale := make(map[string]bool)
	for _, state := range a.Nodes {
		stale[state.ID] = state.Stale || state.Capability == "lost"
	}
	ctx, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()
	for i := range n.Nodes {
		node := &n.Nodes[i]
		s := &node.Sessions
		if len(s.Active) != 2 || s.ActiveCount <= 2 || !node.Status.Reachable || stale[node.ID] || !nodeIDPattern.MatchString(node.ID) {
			continue
		}
		seen := map[string]bool{s.Active[0].ID: true, s.Active[1].ID: true}
		add := func(item nodeSession) {
			if item.ID == "" || seen[item.ID] || !(item.ActiveRun || item.ActiveChildren) || h.conversation(node.ID, item.ResumePath) == "" {
				return
			}
			seen[item.ID] = true
			s.Active = append(s.Active, item)
		}
		for _, item := range s.Recent {
			add(item)
		}
		if len(s.Active) >= s.ActiveCount || ctx.Err() != nil {
			continue
		}
		var status struct{ Sessions []nodeSession }
		if err := h.get(ctx, "node/"+node.ID+"/v1/sessions/status", &status); err != nil {
			continue
		}
		for _, item := range status.Sessions {
			selector := item.ID
			if item.Number > 0 {
				selector = strconv.FormatInt(item.Number, 10)
			}
			item.ResumePath = h.base.EscapedPath() + "node/" + node.ID + "/chat/" + url.PathEscape(selector)
			add(item)
		}
	}
}
