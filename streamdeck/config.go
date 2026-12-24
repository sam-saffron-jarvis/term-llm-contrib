package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http/cookiejar"
	"os"
	"path/filepath"
	"strings"
)

// OpenDeck profiles are exportable, so keep Hub credentials out of plugin
// settings. Live mode requires explicit local configuration.
type config struct {
	Mode      string `json:"mode"`
	Passkey   bool   `json:"passkey"`
	Scene     string `json:"scene"`
	HubURL    string `json:"hub_url"`
	TokenFile string `json:"token_file"`
}

func readConfig(file string) (config, error) {
	optional := file == ""
	if optional {
		dir, err := os.UserConfigDir()
		if err != nil {
			return config{}, err
		}
		file = filepath.Join(dir, "term-llm-streamdeck", "config.json")
	}
	raw, err := os.ReadFile(file)
	if optional && errors.Is(err, os.ErrNotExist) {
		return config{Mode: "demo"}, nil
	}
	if err != nil {
		return config{}, fmt.Errorf("read plugin config: %w", err)
	}
	var cfg config
	dec := json.NewDecoder(bytes.NewReader(raw))
	dec.DisallowUnknownFields()
	if dec.Decode(&cfg) != nil || dec.Decode(new(any)) != io.EOF {
		return config{}, errors.New("invalid plugin config; check mode, scene, hub_url, passkey and token_file")
	}
	return cfg, nil
}

func (cfg config) configure(p *plugin) error {
	switch cfg.Mode {
	case "probe":
		p.probe = true
	case "demo":
		s, err := example(cfg.Scene)
		if err != nil {
			return err
		}
		p.data = s
	case "hub":
		if cfg.Passkey && cfg.TokenFile != "" {
			return errors.New("choose passkey or token_file, not both")
		}
		var token string
		if cfg.TokenFile != "" {
			if !filepath.IsAbs(cfg.TokenFile) {
				return errors.New("token_file requires an absolute path")
			}
			f, err := os.Open(cfg.TokenFile)
			if err != nil {
				return fmt.Errorf("open token_file: %w", err)
			}
			defer f.Close()
			info, err := f.Stat()
			if err != nil || !info.Mode().IsRegular() || info.Mode().Perm()&0077 != 0 || info.Size() > 16384 {
				return errors.New("token_file must be a private regular file (chmod 600)")
			}
			raw, err := io.ReadAll(io.LimitReader(f, 16385))
			token = strings.TrimSpace(string(raw))
			if err != nil || len(raw) > 16384 || token == "" || strings.ContainsAny(token, " \t\n\r") {
				return errors.New("invalid token_file")
			}
		}
		h, err := newHub(cfg.HubURL, token)
		if err != nil {
			return err
		}
		if cfg.Passkey {
			h.client.Jar, _ = cookiejar.New(nil)
			h.openLogin = p.open
		}
		p.watch = h.watch
	default:
		return errors.New("mode must be probe, demo or hub")
	}
	return nil
}
