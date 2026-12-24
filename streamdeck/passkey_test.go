package main

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"
)

func privateRuntime(t *testing.T) {
	// Unix socket names are limited to 108 bytes on Linux.
	dir, err := os.MkdirTemp("", "sd-")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { os.RemoveAll(dir) })
	t.Setenv("XDG_RUNTIME_DIR", dir)
}

func TestPasskeyBoard(t *testing.T) {
	privateRuntime(t)
	urls := make(chan string, 2)
	approved := make(chan string, 1)
	code := strings.Repeat("A", 43)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/hub/api/auth/native/redeem" {
			var data map[string]string
			if r.Method != "POST" || r.Header.Get("Origin") != "http://"+r.Host || r.Header.Get("Content-Type") != "application/json" || r.Header.Get("Cookie") != "" || json.NewDecoder(r.Body).Decode(&data) != nil {
				t.Error("bad redemption")
				w.WriteHeader(400)
				return
			}
			digest := sha256.Sum256([]byte(data["code_verifier"]))
			if data["code"] != code || base64.RawURLEncoding.EncodeToString(digest[:]) != <-approved {
				t.Error("challenge mismatch")
				w.WriteHeader(400)
				return
			}
			http.SetCookie(w, &http.Cookie{Name: sessionName, Value: "approved", Path: "/hub/", HttpOnly: true})
			fmt.Fprint(w, `{"ok":true}`)
			return
		}
		c, err := r.Cookie(sessionName)
		if err != nil || c.Value != "approved" {
			w.WriteHeader(401)
			return
		}
		switch r.URL.Path {
		case "/hub/api/changes":
			if r.URL.Query().Has("since") {
				<-r.Context().Done()
				return
			}
			fmt.Fprint(w, `{"version":5}`)
		case "/hub/api/nodes":
			fmt.Fprint(w, nodesJSON)
		case "/hub/api/attention":
			fmt.Fprint(w, attnJSON)
		default:
			t.Errorf("unexpected route: %s", r.URL.Path)
			w.WriteHeader(404)
		}
	}))
	t.Cleanup(server.Close)
	p := &plugin{open: func(dest string) { urls <- dest }}
	if err := (config{Mode: "hub", HubURL: server.URL + "/hub/", Passkey: true}).configure(p); err != nil {
		t.Fatal(err)
	}
	c := testPlugin(t, p)
	sendKey(t, c, "willAppear", "login", 0)
	checkTone(t, c, "login", 4) // syncing
	checkTone(t, c, "login", 3) // sign in
	if len(urls) != 0 {
		t.Fatal("opened browser without a press")
	}
	sendKey(t, c, "keyDown", "login", 0)
	checkTone(t, c, "login", 1)
	var challenge string
	select {
	case dest := <-urls:
		challenge = strings.TrimPrefix(dest, server.URL+"/hub/auth/native/")
		if !validNativeValue(challenge) {
			t.Fatal("unexpected browser destination")
		}
	case <-time.After(2 * time.Second):
		t.Fatal("no browser request")
	}
	approved <- challenge
	cb := "termllm-auth://callback?code=" + code + "&state="
	if forwardCallback(cb+strings.Repeat("B", 42)+"A") == nil {
		t.Fatal("accepted unsolicited callback")
	}
	if err := forwardCallback(cb + challenge); err != nil {
		t.Fatal(err)
	}
	checkTone(t, c, "login", 1) // needs-you count
	if forwardCallback(cb+challenge) == nil {
		t.Fatal("accepted callback replay")
	}
	sendKey(t, c, "willAppear", "shell", 1)
	checkTone(t, c, "shell", 1)
	sendKey(t, c, "keyDown", "shell", 1)
	select {
	case dest := <-urls:
		if dest != server.URL+"/hub/node/n/chat/1" {
			t.Fatal("wrong session link")
		}
	case <-time.After(2 * time.Second):
		t.Fatal("missing session link")
	}
}

func TestCancelPasskey(t *testing.T) {
	privateRuntime(t)
	h, _ := newHub("https://example.com/hub", "")
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()
	h.openLogin = func(url string) { cancel() }
	if err := h.signIn(ctx); err == nil {
		t.Fatal("cancelled approval succeeded")
	}
	if entries, err := os.ReadDir(os.Getenv("XDG_RUNTIME_DIR")); err != nil || len(entries) > 0 {
		t.Fatal("stale login socket")
	}
}
