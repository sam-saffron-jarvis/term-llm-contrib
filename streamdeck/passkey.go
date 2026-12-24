package main

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"time"
)

// Hub's native-app flow issues an independent session after a fresh browser
// approval. Keep the PKCE verifier and resulting cookie inside the plugin.
// The desktop handler only forwards a one-use code to a pending local request.
const sessionName = "term_llm_hub_session"

func validNativeValue(s string) bool {
	if len(s) != 43 {
		return false
	}
	data, err := base64.RawURLEncoding.Strict().DecodeString(s)
	return err == nil && len(data) == 32
}

func callbackSocket(state string) (*net.UnixAddr, error) {
	dir := os.Getenv("XDG_RUNTIME_DIR")
	info, err := os.Stat(dir)
	if !validNativeValue(state) || !filepath.IsAbs(dir) || err != nil || !info.IsDir() || info.Mode().Perm()&0077 != 0 {
		return nil, errors.New("missing private runtime directory or invalid sign-in state")
	}
	return &net.UnixAddr{Net: "unixgram", Name: filepath.Join(dir, "term-llm-deck-"+state)}, nil
}

// This entry point can be invoked by an arbitrary web page. Never accept a
// server address, redirect target, file path or command from the callback.
func forwardCallback(raw string) error {
	invalid := errors.New("invalid or expired Hub sign-in callback")
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "termllm-auth" || u.Host != "callback" || u.Path != "" || u.User != nil || u.Fragment != "" {
		return invalid
	}
	q, err := url.ParseQuery(u.RawQuery)
	if err != nil || len(q) != 2 || len(q["code"]) != 1 || len(q["state"]) != 1 || !validNativeValue(q.Get("code")) {
		return invalid
	}
	addr, err := callbackSocket(q.Get("state"))
	if err != nil {
		return invalid
	}
	sock, err := net.DialUnix("unixgram", nil, addr)
	if err != nil {
		return invalid
	}
	defer sock.Close()
	sock.SetWriteDeadline(time.Now().Add(time.Second))
	if _, err := sock.Write([]byte(q.Get("code"))); err != nil {
		return invalid
	}
	return nil
}

func (h *hub) signIn(ctx context.Context) error {
	var random [32]byte
	rand.Read(random[:])
	verifier := base64.RawURLEncoding.EncodeToString(random[:])
	hash := sha256.Sum256([]byte(verifier))
	challenge := base64.RawURLEncoding.EncodeToString(hash[:])
	addr, err := callbackSocket(challenge)
	if err != nil {
		return err
	}
	sock, err := net.ListenUnixgram("unixgram", addr)
	if err != nil {
		return errors.New("cannot start private Hub callback")
	}
	defer os.Remove(addr.Name)
	defer sock.Close()
	stop := context.AfterFunc(ctx, func() { sock.Close() })
	defer stop()
	sock.SetReadDeadline(time.Now().Add(3 * time.Minute))
	h.openLogin(h.base.String() + "auth/native/" + challenge)
	var data [44]byte
	n, _, err := sock.ReadFromUnix(data[:])
	if err != nil || !validNativeValue(string(data[:n])) {
		return errors.New("Hub approval cancelled or timed out")
	}
	return h.redeem(ctx, string(data[:n]), verifier)
}

func (h *hub) redeem(ctx context.Context, code, verifier string) error {
	body, err := json.Marshal(map[string]string{"code": code, "code_verifier": verifier})
	if err != nil {
		return err
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, h.base.String()+"api/auth/native/redeem", bytes.NewReader(body))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Origin", h.base.Scheme+"://"+h.base.Host)
	// The activity client has a memory-only jar. Don't send any old session or
	// let an unsuccessful response populate that jar during redemption.
	client := *h.client
	client.Jar = nil
	res, err := client.Do(req)
	if err != nil {
		return errors.New("Hub sign-in unavailable")
	}
	defer res.Body.Close()
	if res.StatusCode == http.StatusOK {
		for _, c := range res.Cookies() {
			if c.Name == sessionName && c.Value != "" && c.MaxAge >= 0 && c.HttpOnly && c.Domain == "" && (c.Secure || h.base.Scheme == "http") {
				h.client.Jar.SetCookies(req.URL, []*http.Cookie{c})
				return nil
			}
		}
	}
	return errors.New("Hub did not issue a session")
}

func (h *hub) awaitApproval(ctx context.Context, out chan<- snapshot) bool {
	for ctx.Err() == nil {
		start := make(chan struct{}, 1)
		select {
		case out <- snapshot{problem: "Sign in", signIn: start}:
		case <-ctx.Done():
			return false
		}
		select {
		case <-start:
		case <-ctx.Done():
			return false
		}
		select {
		case out <- snapshot{problem: "Approve"}:
		case <-ctx.Done():
			return false
		}
		if err := h.signIn(ctx); err == nil {
			return true
		}
	}
	return false
}
