package main

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"image/png"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"testing"
	"time"
)

var bundle = flag.String("bundle", "", "test the compiled Linux plugin in this .sdPlugin directory")

// This test launches the binary named by the actual manifest. The host, Hub
// and browser launcher are local stand-ins; no desktop or USB access is needed.
func TestPackagedPlugin(t *testing.T) {
	if *bundle == "" {
		t.Skip("make smoke builds the plugin first")
	}
	var manifest struct {
		CodePathLin, Icon string
		Actions           []struct{ UUID string }
	}
	raw, err := os.ReadFile(filepath.Join(*bundle, "manifest.json"))
	if err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(raw, &manifest); err != nil {
		t.Fatal(err)
	}
	if len(manifest.Actions) != 1 || manifest.Actions[0].UUID != actionID || filepath.Base(*bundle) != "com.term-llm.hub.sdPlugin" {
		t.Fatal("plugin identifiers disagree")
	}
	icon, err := os.ReadFile(filepath.Join(*bundle, manifest.Icon+".png"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := png.Decode(bytes.NewReader(icon)); err != nil {
		t.Fatal(err)
	}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/hub/api/changes":
			if r.URL.Query().Has("since") {
				<-r.Context().Done()
				return
			}
			fmt.Fprint(w, `{"version":0}`)
		case "/hub/api/nodes":
			fmt.Fprint(w, nodesJSON)
		case "/hub/api/attention":
			fmt.Fprint(w, attnJSON)
		default:
			t.Errorf("unknown path: %s", r.URL.Path)
			w.WriteHeader(404)
		}
	}))
	defer srv.Close()
	for _, mode := range []string{"probe", "demo", "hub"} {
		t.Run(mode, func(t *testing.T) {
			dir := t.TempDir()
			cfgDir := filepath.Join(dir, "term-llm-streamdeck")
			if err := os.Mkdir(cfgDir, 0700); err != nil {
				t.Fatal(err)
			}
			cfg, _ := json.Marshal(config{Mode: mode, HubURL: srv.URL + "/hub/"})
			if err := os.WriteFile(filepath.Join(cfgDir, "config.json"), cfg, 0600); err != nil {
				t.Fatal(err)
			}
			if err := os.WriteFile(filepath.Join(dir, "xdg-open"), []byte("#!/bin/sh\nprintf '%s\\n' \"$1\"\n"), 0700); err != nil {
				t.Fatal(err)
			}
			args, accept := fakeHost(t)
			ctx, cancel := context.WithTimeout(t.Context(), 12*time.Second)
			defer cancel()
			cmd := exec.CommandContext(ctx, filepath.Join(*bundle, manifest.CodePathLin), "-port", strconv.Itoa(args.port), "-pluginUUID", args.uuid, "-registerEvent", args.register, "-info", "{}")
			cmd.Env = []string{"HOME=" + dir, "XDG_CONFIG_HOME=" + dir, "PATH=" + dir}
			output, err := cmd.StdoutPipe()
			if err != nil {
				t.Fatal(err)
			}
			cmd.Stderr = os.Stderr
			if err := cmd.Start(); err != nil {
				t.Fatal(err)
			}
			c := accept()
			sendKey(t, c, "willAppear", "ctx", 1)
			first := readImage(t, c, "ctx")
			if first.Bounds().Dx() != 144 || first.Bounds().Dy() != 144 {
				t.Fatal(first.Bounds())
			}
			if mode == "hub" {
				// Blank while syncing, then Shell.
				readImage(t, c, "ctx")
			}
			sendKey(t, c, "keyDown", "ctx", 1)
			switch mode {
			case "hub":
				line, err := bufio.NewReader(output).ReadString('\n')
				if err != nil || line != srv.URL+"/hub/node/n/chat/1\n" {
					t.Fatalf("open wrong destination: %q %v", line, err)
				}
			case "probe":
				readImage(t, c, "ctx")
			case "demo":
				// A fresh image is a barrier for the preceding events.
				sendKey(t, c, "willAppear", "next", 0)
				readImage(t, c, "next")
			}
			c.Close()
			if err := cmd.Wait(); err != nil {
				t.Fatal(err)
			}
		})
	}
}
