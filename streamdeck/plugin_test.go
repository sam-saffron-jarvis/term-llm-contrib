package main

import (
	"context"
	"image"
	"image/color"
	"testing"
	"time"

	"github.com/gorilla/websocket"
)

func sendKey(t *testing.T, c *websocket.Conn, event, id string, pos int) {
	t.Helper()
	if err := c.WriteJSON(map[string]any{"event": event, "action": actionID, "device": "deck", "context": id, "payload": map[string]any{"coordinates": map[string]int{"row": pos / 5, "column": pos % 5}}}); err != nil {
		t.Fatal(err)
	}
}

func testPlugin(t *testing.T, p *plugin) *websocket.Conn {
	t.Helper()
	args, accept := fakeHost(t)
	p.render = func(f Face) image.Image {
		img := image.NewRGBA(image.Rect(0, 0, 1, 1))
		img.Set(0, 0, color.RGBA{R: map[string]uint8{"wait": 1, "run": 2, "ready": 3, "failed": 4}[f.Tone], A: 255})
		return img
	}
	done := make(chan error, 1)
	go func() { done <- p.run(t.Context(), args) }()
	c := accept()
	t.Cleanup(func() {
		c.Close()
		select {
		case err := <-done:
			if err != nil {
				t.Error(err)
			}
		case <-time.After(5 * time.Second):
			t.Error("plugin did not stop")
		}
	})
	return c
}

func checkTone(t *testing.T, c *websocket.Conn, id string, want uint8) {
	t.Helper()
	pixel := color.RGBAModel.Convert(readImage(t, c, id).At(0, 0)).(color.RGBA)
	if pixel.R != want {
		t.Fatalf("tone %d want %d", pixel.R, want)
	}
}

func TestProbeCycleAndContextLifetime(t *testing.T) {
	c := testPlugin(t, &plugin{probe: true})
	sendKey(t, c, "willAppear", "a", 0)
	checkTone(t, c, "a", 1)
	for _, want := range []uint8{2, 3, 1} {
		sendKey(t, c, "keyDown", "a", 0)
		sendKey(t, c, "keyUp", "a", 0)
		checkTone(t, c, "a", want)
	}
	sendKey(t, c, "willDisappear", "a", 0)
	sendKey(t, c, "keyDown", "a", 0)
	sendKey(t, c, "willAppear", "b", 0)
	checkTone(t, c, "b", 1)
	sendKey(t, c, "willAppear", "c", 0)
	checkTone(t, c, "c", 1)
	sendKey(t, c, "keyDown", "b", 0)
	sendKey(t, c, "deviceDidDisconnect", "", 0)
	sendKey(t, c, "keyDown", "c", 0)
	sendKey(t, c, "willAppear", "d", 14)
	checkTone(t, c, "d", 1)
}

func TestOneWatchWhileVisible(t *testing.T) {
	starts := make(chan chan<- snapshot, 3)
	stops := make(chan bool, 3)
	opened := make(chan string, 5)
	p := &plugin{open: func(url string) { opened <- url }, watch: func(ctx context.Context, out chan<- snapshot) {
		starts <- out
		<-ctx.Done()
		stops <- true
	}}
	c := testPlugin(t, p)
	sendKey(t, c, "willAppear", "one", 1)
	checkTone(t, c, "one", 0)
	sendKey(t, c, "willAppear", "two", 6)
	checkTone(t, c, "two", 0)
	var out chan<- snapshot
	select {
	case out = <-starts:
	case <-time.After(time.Second):
		t.Fatal("no watch")
	}
	update := func(s snapshot) {
		t.Helper()
		select {
		case out <- s:
		case <-time.After(time.Second):
			t.Fatal("watch stalled")
		}
	}
	var s snapshot
	s.items[waiting] = []session{{id: identity{"a", "1"}, title: "First", url: "first"}}
	update(s)
	checkTone(t, c, "one", 1)
	sendKey(t, c, "keyDown", "one", 1)
	select {
	case url := <-opened:
		if url != "first" {
			t.Fatal(url)
		}
	case <-time.After(time.Second):
		t.Fatal("not opened on down")
	}
	update(s) // identical refresh should not generate a frame
	s.items[waiting] = []session{{id: identity{"a", "2"}, title: "Second", failed: true, url: "second"}}
	update(s)
	checkTone(t, c, "one", 4)
	sendKey(t, c, "keyUp", "one", 1)
	sendKey(t, c, "willDisappear", "one", 1)
	sendKey(t, c, "keyDown", "one", 1)
	sendKey(t, c, "willDisappear", "two", 6)
	select {
	case <-stops:
	case <-time.After(time.Second):
		t.Fatal("watch still active")
	}
	if len(starts) != 0 || len(opened) != 0 {
		t.Fatal("extra watcher or navigation")
	}
	sendKey(t, c, "willAppear", "other", 0)
	checkTone(t, c, "other", 4)
	select {
	case <-starts:
	case <-time.After(time.Second):
		t.Fatal("watch did not resume")
	}
}

func TestDemoProbeReturnsToBoard(t *testing.T) {
	s, _ := example("typical")
	c := testPlugin(t, &plugin{data: s})
	if err := c.WriteMessage(websocket.TextMessage, []byte(`{"action":"com.term-llm.hub.tile","event":"willAppear","device":"deck","context":"test","payload":{"coordinates":{"row":0,"column":0},"settings":{"probe":true}}}`)); err != nil {
		t.Fatal(err)
	}
	checkTone(t, c, "test", 1)
	sendKey(t, c, "keyDown", "test", 0)
	checkTone(t, c, "test", 2)
	sendKey(t, c, "willDisappear", "test", 0)
	sendKey(t, c, "willAppear", "normal", 0)
	checkTone(t, c, "normal", 1)
	sendKey(t, c, "keyDown", "normal", 0)
	checkTone(t, c, "normal", 0) // Rows control on the expanded board
}
