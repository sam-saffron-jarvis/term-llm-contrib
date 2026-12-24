package main

import (
	"bytes"
	"context"
	"encoding/base64"
	"errors"
	"fmt"
	"image"
	"image/png"
	"time"

	"github.com/gorilla/websocket"
)

const actionID = "com.term-llm.hub.tile"

type launch struct {
	port           int
	uuid, register string
}

type hostEvent struct {
	Event, Action, Context, Device string
	Payload                        struct {
		Coordinates *struct{ Row, Column int }
		Settings    struct{ Probe bool }
	}
}

func (e hostEvent) position() (int, bool) {
	c := e.Payload.Coordinates
	if c == nil || c.Row < 0 || c.Row >= 3 || c.Column < 0 || c.Column >= 5 {
		return 0, false
	}
	return 5*c.Row + c.Column, true
}

type host struct{ conn *websocket.Conn }

func connect(ctx context.Context, args launch) (*host, error) {
	if args.port < 1 || args.port > 65535 || args.uuid == "" || args.register == "" {
		return nil, errors.New("expected OpenDeck launch arguments: -port, -pluginUUID and -registerEvent")
	}
	dialer := websocket.Dialer{HandshakeTimeout: 5 * time.Second}
	c, _, err := dialer.DialContext(ctx, fmt.Sprintf("ws://127.0.0.1:%d", args.port), nil)
	if err != nil {
		return nil, fmt.Errorf("connect to OpenDeck: %w", err)
	}
	c.SetReadLimit(1 << 20)
	h := &host{conn: c}
	if err := h.write(map[string]string{"event": args.register, "uuid": args.uuid}); err != nil {
		c.Close()
		return nil, fmt.Errorf("register with OpenDeck: %w", err)
	}
	return h, nil
}

// One reader, one writer. All board state and writes belong to the event loop.
func (h *host) read(ctx context.Context, events chan<- hostEvent) {
	defer close(events)
	for {
		var event hostEvent
		if err := h.conn.ReadJSON(&event); err != nil {
			return
		}
		select {
		case events <- event:
		case <-ctx.Done():
			return
		}
	}
}

func (h *host) write(message any) error {
	if err := h.conn.SetWriteDeadline(time.Now().Add(5 * time.Second)); err != nil {
		return err
	}
	return h.conn.WriteJSON(message)
}

func (h *host) paint(id string, img image.Image) error {
	var buf bytes.Buffer
	if err := png.Encode(&buf, img); err != nil {
		return err
	}
	return h.write(map[string]any{
		"event": "setImage", "context": id,
		"payload": map[string]any{"target": 0, "image": "data:image/png;base64," + base64.StdEncoding.EncodeToString(buf.Bytes())},
	})
}
