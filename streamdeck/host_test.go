package main

import (
	"bytes"
	"encoding/base64"
	"image"
	"image/color"
	"image/png"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

// Accept the plugin just as OpenDeck would, without a USB device or any user files.
func fakeHost(t *testing.T) (launch, func() *websocket.Conn) {
	t.Helper()
	accepted := make(chan *websocket.Conn, 1)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		up := websocket.Upgrader{}
		c, err := up.Upgrade(w, r, nil)
		if err == nil {
			accepted <- c
		}
	}))
	t.Cleanup(server.Close)
	u, _ := url.Parse(server.URL)
	port, _ := strconv.Atoi(u.Port())
	a := launch{port: port, register: "testRegistration", uuid: "test.uuid"}
	return a, func() *websocket.Conn {
		t.Helper()
		select {
		case c := <-accepted:
			t.Cleanup(func() { c.Close() })
			c.SetReadDeadline(time.Now().Add(10 * time.Second))
			var reg map[string]string
			if err := c.ReadJSON(&reg); err != nil || reg["event"] != a.register || reg["uuid"] != a.uuid {
				t.Fatalf("registration: %v %v", reg, err)
			}
			return c
		case <-time.After(10 * time.Second):
			t.Fatal("plugin did not connect")
			return nil
		}
	}
}

func readImage(t *testing.T, c *websocket.Conn, id string) image.Image {
	t.Helper()
	var msg struct {
		Event, Context string
		Payload        struct {
			Image  string
			Target int
		}
	}
	if err := c.ReadJSON(&msg); err != nil {
		t.Fatal(err)
	}
	data, ok := strings.CutPrefix(msg.Payload.Image, "data:image/png;base64,")
	if !ok || msg.Event != "setImage" || msg.Context != id || msg.Payload.Target != 0 {
		t.Fatalf("unexpected %s to %q, wanted PNG for %q", msg.Event, msg.Context, id)
	}
	raw, err := base64.StdEncoding.DecodeString(data)
	if err != nil {
		t.Fatal(err)
	}
	img, err := png.Decode(bytes.NewReader(raw))
	if err != nil {
		t.Fatal(err)
	}
	return img
}

func TestHostRoundTrip(t *testing.T) {
	a, accept := fakeHost(t)
	h, err := connect(t.Context(), a)
	if err != nil {
		t.Fatal(err)
	}
	defer h.conn.Close()
	c := accept()
	events := make(chan hostEvent)
	go h.read(t.Context(), events)
	if err := c.WriteMessage(websocket.TextMessage, []byte(`{"event":"willAppear","context":"key","device":"deck","payload":{"coordinates":{"row":2,"column":4}}}`)); err != nil {
		t.Fatal(err)
	}
	select {
	case e := <-events:
		if pos, ok := e.position(); !ok || pos != 14 || e.Device != "deck" || e.Context != "key" {
			t.Fatal(e)
		}
	case <-time.After(5 * time.Second):
		t.Fatal("no event")
	}
	img := image.NewRGBA(image.Rect(0, 0, 1, 1))
	img.Set(0, 0, color.White)
	if err := h.paint("key", img); err != nil {
		t.Fatal(err)
	}
	if got := readImage(t, c, "key"); got.Bounds() != img.Bounds() {
		t.Fatal(got.Bounds())
	}
}
