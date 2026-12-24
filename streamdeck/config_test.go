package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestExplicitModeAndPrivateToken(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("XDG_CONFIG_HOME", dir)
	c, err := readConfig("")
	if err != nil || c.Mode != "demo" {
		t.Fatal(c, err)
	}
	p := &plugin{}
	if err := c.configure(p); err != nil || p.watch != nil || len(p.data.items[running]) != 4 {
		t.Fatal("expected offline demo")
	}
	path := filepath.Join(dir, "config.json")
	if err := os.WriteFile(path, []byte(`{"mode":"hub","token":"not accepted"}`), 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := readConfig(path); err == nil {
		t.Fatal("accepted inline token")
	}
	c = config{Mode: "hub", HubURL: "http://127.0.0.1:8090/hub", TokenFile: filepath.Join(dir, "token")}
	if err := os.WriteFile(c.TokenFile, []byte("fixture\n"), 0600); err != nil {
		t.Fatal(err)
	}
	if err := c.configure(p); err != nil || p.watch == nil {
		t.Fatal("private token rejected", err)
	}
	if err := os.Chmod(c.TokenFile, 0644); err != nil {
		t.Fatal(err)
	}
	if err := c.configure(p); err == nil {
		t.Fatal("accepted publicly readable token")
	}
}
