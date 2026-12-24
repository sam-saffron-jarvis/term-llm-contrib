package main

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"testing/synctest"
	"time"
)

func TestHubURLs(t *testing.T) {
	for _, bad := range []string{"", "http://remote.example/", "file:///tmp/", "https://user:pass@hub/", "https://hub/?token=test", "https://hub/#/"} {
		if _, err := newHub(bad, ""); err == nil {
			t.Errorf("accepted %q", bad)
		}
	}
	for _, mount := range []string{"/", "/hub/"} {
		h, err := newHub("https://hub.test"+strings.TrimSuffix(mount, "/"), "")
		if err != nil {
			t.Fatal(err)
		}
		good := mount + "node/local/chat/42"
		if got := h.conversation("local", good); got != "https://hub.test"+good {
			t.Fatal(got)
		}
		for _, bad := range []string{"https://other.example/", "//other.example/foo", "../node/local/chat/42", mount + "node/other/chat/42", mount + "node/local/chat/%2e%2e", good + "?token=foo", good + "#other", good + "%2f", good + "%252f", good + "/../oops", good + "\\x"} {
			if got := h.conversation("local", bad); got != "" {
				t.Errorf("accepted %q as %q", bad, got)
			}
		}
	}
}

const nodesJSON = `{"nodes":[{"id":"n","name":"Nova","status":{"reachable":true},"sessions":{"active_count":6,"active":[
 {"id":"a","short_title":"Same","resume_path":"/hub/node/n/chat/1"},
 {"id":"b","short_title":"Same","resume_path":"/hub/node/n/chat/2"}]}},
 {"id":"x","name":"Echo","status":{"reachable":true},"sessions":{"active":[{"id":"b","short_title":"Same","resume_path":"/hub/node/x/chat/3"}]}}]}`
const attnJSON = `{"nodes":[{"node_id":"n","capability_state":"supported"}],
 "input_required":[{"node_id":"n","session_id":"a","title":"Shell","pending_interaction_kinds":["approval.shell"],"resume_path":"/hub/node/n/chat/1"}],
 "inbox":[{"node_id":"n","session_id":"b","title":"Same","resume_path":"/hub/node/n/chat/2"},
 {"node_id":"n","session_id":"c","outcome":"failed","title":"Build","resume_path":"/hub/node/n/chat/4"}],
 "has_more":true,"total_input_required":1,"total_unseen":501}`

func TestSnapshotOverlapStaleAndTruncation(t *testing.T) {
	h, _ := newHub("https://hub.test/hub/", "")
	var n nodesReply
	var a attentionReply
	if err := json.Unmarshal([]byte(nodesJSON), &n); err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal([]byte(attnJSON), &a); err != nil {
		t.Fatal(err)
	}
	s := h.combine(n, a)
	if len(s.items[waiting]) != 1 || s.items[waiting][0].icon != "shell" || len(s.items[running]) != 2 || len(s.items[ready]) != 1 || !s.items[ready][0].failed || s.more != [3]bool{false, true, true} {
		t.Fatalf("snapshot: %+v", s)
	}
	if s.items[running][1].url != "https://hub.test/hub/node/x/chat/3" {
		t.Fatal(s)
	}
	a.Nodes[0].Stale = true
	s = h.combine(n, a)
	if s.more != [3]bool{false, false, true} || len(s.items[waiting]) != 0 || len(s.items[running]) != 1 || len(s.items[ready]) != 0 {
		t.Fatal(s)
	}
	a.Nodes[0].Stale = false
	n.Nodes[0].Status.Reachable = false
	a.HasMore = false
	s = h.combine(n, a)
	if g := new(board).layout(s); g[3] != (tile{}) || g[1] != (tile{}) || s.more != [3]bool{} {
		t.Fatal(g)
	}

	// One offline node must not displace a request on a healthy node.
	a.Input = append(a.Input, attentionItem{NodeID: "x", SessionID: "b", ResumePath: "/hub/node/x/chat/3"})
	s = h.combine(n, a)
	if g := new(board).layout(s); g[3].Title != "Next" || g[3].url != "https://hub.test/hub/node/x/chat/3" || g[0].Title != "1" || s.more != [3]bool{} {
		t.Fatal(g)
	}
}

func TestWatchSequenceAndCancellation(t *testing.T) {
	var i atomic.Int32
	const changes = "/hub/api/changes"
	const nodes = "/hub/api/nodes"
	const attention = "/hub/api/attention?limit=500"
	steps := []string{changes, nodes, attention, changes + "?since=7&timeout=15", nodes, attention, changes + "?since=8&timeout=15", nodes, attention, changes + "?since=8&timeout=15"}
	parked := make(chan bool)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		idx := int(i.Add(1)) - 1
		if idx >= len(steps) || r.URL.RequestURI() != steps[idx] || r.Method != "GET" || r.Header.Get("Authorization") != "Bearer fixture" {
			t.Errorf("unexpected request #%d %s %s", idx, r.Method, r.URL)
			w.WriteHeader(400)
			return
		}
		switch idx {
		case 0:
			fmt.Fprint(w, `{"version":7}`)
		case 3, 6:
			fmt.Fprint(w, `{"version":8}`)
		case 1, 4, 7:
			fmt.Fprint(w, nodesJSON)
		case 2, 5, 8:
			fmt.Fprint(w, attnJSON)
		case 9:
			close(parked)
			<-r.Context().Done()
		}
	}))
	defer server.Close()
	ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
	defer cancel()
	h, _ := newHub(server.URL+"/hub", "fixture")
	h.minRefresh = 0
	out := make(chan snapshot)
	done := make(chan bool)
	go func() { h.watch(ctx, out); close(done) }()
	for range 3 {
		select {
		case s := <-out:
			if s.problem != "" || len(s.items[ready]) != 1 {
				t.Fatal(s)
			}
		case <-ctx.Done():
			t.Fatal("snapshot timed out")
		}
	}
	select {
	case <-parked:
		cancel()
	case <-ctx.Done():
		t.Fatal("not parked")
	}
	select {
	case <-done:
	case <-time.After(2 * time.Second):
		t.Fatal("did not cancel")
	}
}

func TestNoRedirectOrCredentialForwarding(t *testing.T) {
	for code, want := range map[int]string{401: "Sign in", 403: "Sign in", 302: "Sign in", 503: "Offline", 200: "Offline"} {
		t.Run(fmt.Sprint(code), func(t *testing.T) {
			srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				if r.URL.Path != "/api/changes" {
					t.Error("redirect followed")
				}
				w.Header().Set("Location", "/wrong")
				w.WriteHeader(code)
			}))
			defer srv.Close()
			h, _ := newHub(srv.URL, "fixture")
			ctx, cancel := context.WithTimeout(t.Context(), 2*time.Second)
			defer cancel()
			out := make(chan snapshot)
			go h.watch(ctx, out)
			select {
			case s := <-out:
				if s.problem != want {
					t.Fatal(s)
				}
			case <-ctx.Done():
				t.Fatal("did not report failure")
			}
		})
	}
}

type transportFunc func(*http.Request) (*http.Response, error)

func (f transportFunc) RoundTrip(r *http.Request) (*http.Response, error) { return f(r) }

func TestWatchAuthenticationLossAndRecovery(t *testing.T) {
	// Use virtual time for the real retry path; never sleep in the test.
	synctest.Test(t, func(t *testing.T) {
		ctx, cancel := context.WithCancel(t.Context())
		defer cancel()
		h, _ := newHub("http://localhost/hub/", "")
		changes := 0
		h.client.Transport = transportFunc(func(r *http.Request) (*http.Response, error) {
			status, body := 200, ""
			switch r.URL.Path {
			case "/hub/api/changes":
				changes++
				switch changes {
				case 1, 3:
					if r.URL.RawQuery != "" {
						t.Error("did not reset version")
					}
					body = `{"version":0}`
				case 2:
					status = http.StatusUnauthorized
				default:
					<-r.Context().Done()
					return nil, r.Context().Err()
				}
			case "/hub/api/nodes":
				body = nodesJSON
			case "/hub/api/attention":
				body = attnJSON
			}
			return &http.Response{StatusCode: status, Body: io.NopCloser(strings.NewReader(body))}, nil
		})
		out := make(chan snapshot)
		go h.watch(ctx, out)
		var b board
		initial := b.layout(<-out)
		if initial[1].url == "" {
			t.Fatal("missing initial target")
		}
		if g := b.layout(<-out); g[0].Title != "Sign in" || g[1].url != "" {
			t.Fatal("stale navigation survived auth loss")
		}
		if g := b.layout(<-out); g != initial {
			t.Fatal("did not recover")
		}
	})
}

func TestRecentAcrossHub(t *testing.T) {
	h, _ := newHub("https://hub.test/hub/", "")
	var n nodesReply
	if err := json.Unmarshal([]byte(`{"nodes":[
		{"id":"a","name":"Alpha","status":{"reachable":true},"sessions":{
			"active":[{"id":"busy","resume_path":"/hub/node/a/chat/9"}],
			"recent":[
				{"id":"busy","last_message_at":90,"resume_path":"/hub/node/a/chat/9"},
				{"id":"1","short_title":"Pinned","last_message_at":10,"resume_path":"/hub/node/a/chat/1"},
				{"id":"2","short_title":"Latest","last_message_at":30,"resume_path":"/hub/node/a/chat/2"},
				{"id":"bad","last_message_at":80,"resume_path":"/hub/node/b/chat/2"}]}},
		{"id":"b","status":{"reachable":true},"sessions":{"recent":[
				{"id":"1","short_title":"Middle","last_message_at":20,"resume_path":"/hub/node/b/chat/1"},
				{"id":"hidden","active_children":true,"resume_path":"/hub/node/b/chat/8"},
				{"id":"wait","interaction_required":true,"resume_path":"/hub/node/b/chat/7"}]}},
		{"id":"c","status":{"reachable":false},"sessions":{"recent":[{"id":"1","resume_path":"/hub/node/c/chat/1"}]}}
	]}`), &n); err != nil {
		t.Fatal(err)
	}
	var b board
	g := b.layout(h.combine(n, attentionReply{}))
	if g[10].Sub != "Recent" || g[10].Title != "3" || g[3] != (tile{}) || g[14] != (tile{}) {
		t.Fatal(g)
	}
	if g[11].Title != "Latest" || g[11].Sub != "Alpha" || g[12].url != "https://hub.test/hub/node/b/chat/1" || g[13].Title != "Pinned" {
		t.Fatal(g)
	}
	// Recent reorders on new activity, even when every key was already assigned.
	n.Nodes[0].Sessions.Recent[1].LastMessageAt = 50
	if g = b.layout(h.combine(n, attentionReply{})); g[11].Title != "Pinned" {
		t.Fatal(g)
	}
	var a attentionReply
	if err := json.Unmarshal([]byte(`{"nodes":[{"node_id":"a","stale":true}]}`), &a); err != nil {
		t.Fatal(err)
	}
	if g = b.layout(h.combine(n, a)); g[10].Title != "1" || g[11].Title != "Middle" || g[12] != (tile{}) {
		t.Fatal(g)
	}
}
