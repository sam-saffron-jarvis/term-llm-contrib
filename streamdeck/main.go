package main

import (
	"context"
	"flag"
	"fmt"
	"os"
	"os/exec"
	"os/signal"
	"syscall"
)

func openBrowser(target string) {
	// Only validated absolute Hub URLs reach this point. No shell or token.
	go func() {
		cmd := exec.Command("xdg-open", target)
		cmd.Stdout = os.Stdout
		if err := cmd.Run(); err != nil {
			fmt.Fprintln(os.Stderr, "could not open Hub in the browser")
		}
	}()
}

func run(ctx context.Context) error {
	var args launch
	flag.IntVar(&args.port, "port", 0, "OpenDeck WebSocket port")
	flag.StringVar(&args.uuid, "pluginUUID", "", "OpenDeck plugin UUID")
	flag.StringVar(&args.register, "registerEvent", "", "OpenDeck registration event")
	flag.String("info", "", "OpenDeck host metadata (not stored)")
	callback := flag.String("callback", "", "receive a native Hub sign-in from the desktop")
	configPath := flag.String("config", "", "override plugin config path")
	icon := flag.String("icon", "", "write a plugin icon PNG and exit")
	output := flag.String("preview", "", "write an offline board PNG and exit")
	scene := flag.String("scene", "typical", "preview: typical, finished, busy, online, recent, quiet, offline or probe")
	lane := flag.String("lane", "", "expand preview lane: wait, online, run, ready or recent")
	page := flag.Int("page", 1, "expanded preview page")
	flag.Parse()
	if *callback != "" {
		return forwardCallback(*callback)
	}
	if *icon != "" {
		return savePNG(*icon, renderFace(Face{Kind: "control", Icon: "hub", Title: "Hub", Tone: "ready"}))
	}
	if *output != "" {
		img, err := preview(*scene, *lane, *page)
		if err != nil {
			return err
		}
		return savePNG(*output, img)
	}
	cfg, err := readConfig(*configPath)
	if err != nil {
		return err
	}
	p := &plugin{render: renderFace, open: openBrowser}
	if err := cfg.configure(p); err != nil {
		return err
	}
	return p.run(ctx, args)
}

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := run(ctx); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
