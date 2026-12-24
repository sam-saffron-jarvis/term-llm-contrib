package main

import (
	"context"
	"fmt"
	"image"
	"os"
)

type binding struct {
	device     string
	pos, cycle int
	shown      tile
	painted    bool
	probe      bool
}

type plugin struct {
	probe  bool
	data   snapshot
	watch  func(context.Context, chan<- snapshot)
	open   func(string)
	render func(Face) image.Image
	keys   map[string]*binding
	boards map[string]*board
}

func (p *plugin) run(ctx context.Context, args launch) error {
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	h, err := connect(ctx, args)
	if err != nil {
		return err
	}
	defer h.conn.Close()
	events := make(chan hostEvent)
	go h.read(ctx, events)
	p.keys = make(map[string]*binding)
	p.boards = make(map[string]*board)
	var updates <-chan snapshot
	var stop context.CancelFunc
	for {
		select {
		case <-ctx.Done():
			return nil
		case e, ok := <-events:
			if !ok {
				return nil
			}
			if !p.handle(e) {
				continue
			}
			if len(p.keys) == 0 && updates != nil {
				stop()
				updates = nil
			}
			if len(p.keys) > 0 && updates == nil && p.watch != nil {
				updates, stop = p.subscribe(ctx)
				p.data = snapshot{problem: "Syncing"}
			}
		case s := <-updates:
			p.data = s
		}
		if err := p.refresh(h); err != nil {
			return fmt.Errorf("update OpenDeck: %w", err)
		}
	}
}

// Each subscription gets its own channel; late frames from a hidden profile
// cannot repaint a profile that has just been re-entered.
func (p *plugin) subscribe(ctx context.Context) (<-chan snapshot, context.CancelFunc) {
	active, stop := context.WithCancel(ctx)
	updates := make(chan snapshot)
	go p.watch(active, updates)
	return updates, stop
}

func (p *plugin) handle(e hostEvent) bool {
	if e.Event == "deviceDidDisconnect" {
		for id, k := range p.keys {
			if k.device == e.Device {
				delete(p.keys, id)
			}
		}
		delete(p.boards, e.Device)
		return true
	}
	if e.Context == "" || e.Action != actionID {
		return false
	}
	k := p.keys[e.Context]
	switch e.Event {
	case "willAppear":
		pos, ok := e.position()
		// A standalone diagnostic key can coexist with the demo profile.
		// In live mode the global Hub configuration always takes precedence.
		probe := p.probe || (p.watch == nil && e.Payload.Settings.Probe)
		if !ok || e.Device == "" || (!probe && pos == homeKey) {
			return false
		}
		// A replacement can appear before the old context disappears.
		for id, other := range p.keys {
			if other.device == e.Device && other.pos == pos {
				delete(p.keys, id)
			}
		}
		if p.boards[e.Device] == nil {
			p.boards[e.Device] = &board{}
		}
		p.keys[e.Context] = &binding{device: e.Device, pos: pos, probe: probe}
	case "willDisappear":
		if k == nil {
			return false
		}
		delete(p.keys, e.Context)
		for _, other := range p.keys {
			if other.device == k.device {
				return true
			}
		}
		delete(p.boards, k.device)
	case "keyDown":
		if k == nil || !k.painted || (e.Device != "" && e.Device != k.device) {
			return false
		}
		if k.probe {
			k.cycle = (k.cycle + 1) % laneCount
			return true
		}
		if k.pos == 0 && p.data.signIn != nil {
			select {
			case p.data.signIn <- struct{}{}:
			default:
			}
			return false
		}
		if k.shown.url != "" {
			p.open(k.shown.url)
			return false
		}
		p.boards[k.device].navigate(k.pos)
	default:
		return false // in particular, never resolve a second target on keyUp
	}
	return true
}

func probeFace(pos, cycle int) Face {
	return Face{Kind: "probe", Tone: lanes[cycle].tone, Title: lanes[cycle].name, Sub: fmt.Sprintf("R%d C%d", pos/5+1, pos%5+1)}
}

func (p *plugin) refresh(h *host) error {
	grids := make(map[string]grid, len(p.boards))
	if !p.probe {
		for device, b := range p.boards {
			grids[device] = b.layout(p.data)
		}
	}
	for id, k := range p.keys {
		value := grids[k.device][k.pos]
		if k.probe {
			value.Face = probeFace(k.pos, k.cycle)
		}
		if !k.painted || k.shown.Face != value.Face {
			if err := h.paint(id, p.render(value.Face)); err != nil {
				return err
			}
			if k.probe {
				fmt.Fprintf(os.Stderr, "Sent probe image: %s %s\n", value.Sub, value.Tone)
			}
		}
		k.shown, k.painted = value, true
	}
	return nil
}
