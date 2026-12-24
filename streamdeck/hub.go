package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"path"
	"strings"
	"time"
)

// The observer never follows redirects, sends credentials to nodes, or shares
// the browser's session. All activity requests are GETs on one Hub mount.
type hub struct {
	base       *url.URL
	token      string
	client     *http.Client
	minRefresh time.Duration
	openLogin  func(string)
}

func newHub(raw, token string) (*hub, error) {
	u, err := url.Parse(raw)
	if err != nil || u.Hostname() == "" || u.User != nil || u.RawQuery != "" || u.ForceQuery || u.Fragment != "" || strings.ContainsAny(u.Path, `\%`) {
		return nil, errors.New("hub_url must be an HTTP(S) Hub root without credentials, query or fragment")
	}
	local := u.Hostname() == "localhost" || net.ParseIP(u.Hostname()).IsLoopback()
	if u.Scheme != "https" && !(u.Scheme == "http" && local) {
		return nil, errors.New("hub_url requires HTTPS except on loopback")
	}
	u.Path = path.Clean("/" + u.Path)
	if u.Path != "/" {
		u.Path += "/"
	}
	u.RawPath = ""
	return &hub{base: u, token: token, minRefresh: 2 * time.Second, client: &http.Client{
		Timeout:       25 * time.Second,
		CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse },
	}}, nil
}

// Hub emits mount-absolute paths. Accept only the exact conversation route
// for this node, not arbitrary links, relative navigation or encoded slashes.
func (h *hub) conversation(node, resume string) string {
	if node == "" || node == "." || node == ".." || strings.ContainsAny(node, `/\%`) {
		return ""
	}
	prefix := h.base.EscapedPath() + "node/" + url.PathEscape(node) + "/chat/"
	tail, ok := strings.CutPrefix(resume, prefix)
	if !ok || tail == "" || strings.ContainsAny(tail, "/?#\\") {
		return ""
	}
	selector, err := url.PathUnescape(tail)
	if err != nil || selector == "." || selector == ".." || strings.ContainsAny(selector, "/\\%\r\n\x00") {
		return ""
	}
	return h.base.JoinPath("node", url.PathEscape(node), "chat", url.PathEscape(selector)).String()
}

var errAuth = errors.New("Hub authentication required")

func (h *hub) get(ctx context.Context, endpoint string, dest any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, h.base.String()+endpoint, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Accept", "application/json")
	if h.token != "" {
		req.Header.Set("Authorization", "Bearer "+h.token)
	}
	client := *h.client
	if strings.HasPrefix(endpoint, "node/") && client.Jar != nil {
		// Authenticate to Hub, but never let a proxied node response change
		// the plugin's Hub session.
		for _, cookie := range client.Jar.Cookies(req.URL) {
			req.AddCookie(cookie)
		}
		client.Jar = nil
	}
	res, err := client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	switch res.StatusCode {
	case http.StatusOK:
	case http.StatusUnauthorized, http.StatusForbidden, http.StatusFound, http.StatusSeeOther:
		return errAuth
	default:
		return fmt.Errorf("Hub returned HTTP %d", res.StatusCode)
	}
	const maxBody = 8 << 20
	body, err := io.ReadAll(io.LimitReader(res.Body, maxBody+1))
	if err != nil {
		return err
	}
	if len(body) > maxBody {
		return errors.New("Hub response too large")
	}
	return json.Unmarshal(body, dest)
}

func (h *hub) changes(ctx context.Context, since *uint64) (uint64, error) {
	endpoint := "api/changes"
	if since != nil {
		endpoint += fmt.Sprintf("?since=%d&timeout=15", *since)
	}
	var res struct{ Version *uint64 }
	if err := h.get(ctx, endpoint, &res); err != nil {
		return 0, err
	}
	if res.Version == nil {
		return 0, errors.New("no changes version")
	}
	return *res.Version, nil
}

func (h *hub) fetch(ctx context.Context) (snapshot, error) {
	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	var n nodesReply
	var a attentionReply
	if err := h.get(ctx, "api/nodes", &n); err != nil {
		return snapshot{}, err
	}
	if err := h.get(ctx, "api/attention?limit=500", &a); err != nil {
		return snapshot{}, err
	}
	if n.Nodes == nil || a.Input == nil || a.Inbox == nil {
		return snapshot{}, errors.New("incomplete Hub response")
	}
	h.completeLegacyActive(ctx, &n, a)
	return h.combine(n, a), nil
}

func pause(ctx context.Context, d time.Duration) bool {
	if d <= 0 {
		return ctx.Err() == nil
	}
	timer := time.NewTimer(d)
	defer timer.Stop()
	select {
	case <-ctx.Done():
		return false
	case <-timer.C:
		return true
	}
}

// Read the version before the first snapshot to avoid losing a wake-up.
// Repeat even on an unchanged timeout (health isn't part of the feed).
func (h *hub) watch(ctx context.Context, out chan<- snapshot) {
	var since *uint64
	var nextProbe time.Time
	retry := time.Second
	for ctx.Err() == nil {
		version, err := h.changes(ctx, since)
		var s snapshot
		if err == nil {
			if !pause(ctx, time.Until(nextProbe)) {
				return
			}
			nextProbe = time.Now().Add(h.minRefresh)
			s, err = h.fetch(ctx)
		}
		if errors.Is(err, errAuth) && h.openLogin != nil {
			if !h.awaitApproval(ctx, out) {
				return
			}
			since = nil
			nextProbe = time.Time{}
			retry = time.Second
			continue
		}
		if err != nil {
			s = snapshot{problem: "Offline"}
			if errors.Is(err, errAuth) {
				s.problem = "Sign in"
			}
		}
		select {
		case out <- s:
		case <-ctx.Done():
			return
		}
		if err != nil {
			since = nil
			if !pause(ctx, retry) {
				return
			}
			retry = min(30*time.Second, 2*retry)
		} else {
			since = &version
			retry = time.Second
		}
	}
}
