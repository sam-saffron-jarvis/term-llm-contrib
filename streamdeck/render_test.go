package main

import (
	"bytes"
	"image"
	"image/png"
	"strings"
	"sync"
	"testing"
	"unicode/utf8"
)

func mustRGBA(t *testing.T, img image.Image) *image.RGBA {
	t.Helper()
	b := img.Bounds()
	if b != image.Rect(0, 0, 144, 144) {
		t.Fatalf("bounds = %v, want (0,0)-(144,144)", b)
	}
	rgba, ok := img.(*image.RGBA)
	if !ok {
		t.Fatalf("got %T, want *image.RGBA", img)
	}
	if !rgba.Opaque() {
		t.Fatalf("rendered image is not opaque")
	}
	var buf bytes.Buffer
	if err := png.Encode(&buf, rgba); err != nil {
		t.Fatalf("png.Encode failed: %v", err)
	}
	decoded, err := png.Decode(bytes.NewReader(buf.Bytes()))
	if err != nil {
		t.Fatalf("png.Decode failed: %v", err)
	}
	if decoded.Bounds() != image.Rect(0, 0, 144, 144) {
		t.Fatalf("decoded bounds = %v, want 144x144", decoded.Bounds())
	}
	return rgba
}

func avgRGB(img *image.RGBA, r image.Rectangle) (float64, float64, float64) {
	var sr, sg, sb float64
	n := float64(r.Dx() * r.Dy())
	for y := r.Min.Y; y < r.Max.Y; y++ {
		for x := r.Min.X; x < r.Max.X; x++ {
			off := img.PixOffset(x, y)
			sr += float64(img.Pix[off+0])
			sg += float64(img.Pix[off+1])
			sb += float64(img.Pix[off+2])
		}
	}
	return sr / n, sg / n, sb / n
}

func TestRenderFaceVariantsAndOpacity(t *testing.T) {
	cases := []struct {
		name string
		face Face
	}{
		{"blank_zero", Face{}},
		{"blank_empty", Face{Kind: "empty"}},
		{"count_wait", Face{Kind: "count", Tone: "wait", Title: "2", Sub: "Needs you"}},
		{"count_wait_overflow", Face{Kind: "count", Tone: "wait", Title: "12", Sub: "Needs you +"}},
		{"count_run", Face{Kind: "count", Tone: "run", Title: "4", Sub: "Running"}},
		{"count_ready", Face{Kind: "count", Tone: "ready", Title: "13", Sub: "Ready +"}},
		{"count_zero", Face{Kind: "count", Tone: "ready", Title: "0", Sub: "Ready"}},
		{"count_huge", Face{Kind: "count", Tone: "wait", Title: "99999", Sub: "Needs you +"}},
		{"probe_wait", Face{Kind: "probe", Tone: "wait", Title: "Needs you", Sub: "R1 C1"}},
		{"probe_run", Face{Kind: "probe", Tone: "run", Title: "Running", Sub: "R2 C3"}},
		{"probe_ready", Face{Kind: "probe", Tone: "ready", Title: "Ready", Sub: "R3 C5"}},
		{"probe_icon", Face{Kind: "probe", Tone: "ready", Title: "Ready", Sub: "R1 C1", Icon: "hub"}},
		{"session_shell", Face{Kind: "session", Tone: "wait", Title: "Shell", Sub: "Nova", Icon: "shell"}},
		{"session_theme", Face{Kind: "session", Tone: "wait", Title: "Theme", Sub: "Pico", Icon: "theme"}},
		{"session_pr", Face{Kind: "session", Tone: "run", Title: "PR 84", Sub: "Nova", Icon: "pr"}},
		{"session_index", Face{Kind: "session", Tone: "run", Title: "Index", Sub: "Echo", Icon: "index"}},
		{"session_ios", Face{Kind: "session", Tone: "run", Title: "iOS", Sub: "Pico", Icon: "ios"}},
		{"session_docs", Face{Kind: "session", Tone: "run", Title: "Docs", Sub: "Otto", Icon: "docs"}},
		{"session_csv", Face{Kind: "session", Tone: "ready", Title: "CSV", Sub: "Echo", Icon: "csv"}},
		{"session_login", Face{Kind: "session", Tone: "ready", Title: "Login", Sub: "Byte", Icon: "login"}},
		{"session_cache", Face{Kind: "session", Tone: "ready", Title: "Cache", Sub: "Byte", Icon: "cache"}},
		{"session_cli", Face{Kind: "session", Tone: "ready", Title: "CLI", Sub: "Otto", Icon: "cli"}},
		{"session_failed", Face{Kind: "session", Tone: "failed", Title: "Failed", Sub: "Nova / Build", Icon: "failed"}},
		{"session_generic_wait", Face{Kind: "session", Tone: "wait", Title: "Approve", Sub: "Nova"}},
		{"session_generic_run", Face{Kind: "session", Tone: "run", Title: "Build", Sub: "Echo"}},
		{"session_generic_ready", Face{Kind: "session", Tone: "ready", Title: "Report", Sub: "Otto"}},
		{"session_generic_failed", Face{Kind: "session", Tone: "failed", Title: "Crash", Sub: "Byte"}},
		{"session_generic_neutral", Face{Kind: "session", Title: "Chat", Sub: "Nova"}},
		{"session_unknown_icon", Face{Kind: "session", Tone: "run", Title: "Task", Sub: "Nova", Icon: "unknown-icon"}},
		{"control_home", Face{Kind: "control", Title: "Home", Icon: "hub"}},
		{"control_next", Face{Kind: "control", Title: "Next", Icon: "next"}},
		{"control_rows", Face{Kind: "control", Title: "Rows", Sub: "Ready", Icon: "back"}},
		{"control_page", Face{Kind: "control", Title: "Page", Sub: "1 / 2", Icon: "next"}},
		{"control_more", Face{Kind: "control", Title: "More", Sub: "in Hub", Icon: "more"}},
		{"control_offline", Face{Kind: "control", Tone: "failed", Title: "Offline", Sub: "Hub", Icon: "failed"}},
		{"control_plugin_icon", Face{Kind: "control", Tone: "ready", Title: "Hub", Icon: "hub"}},
		{"control_text_only", Face{Kind: "control", Title: "Action", Sub: "Sub"}},
		{"long_ascii", Face{Kind: "session", Tone: "run", Title: "Refactor authentication middleware", Sub: "prod-west-node-01"}},
		{"unicode_latin", Face{Kind: "session", Tone: "ready", Title: "Café résumé naïve Überprüfung", Sub: "Zürich"}},
		{"unicode_cyrillic_greek", Face{Kind: "session", Tone: "wait", Title: "Ελληνικά Кириллица", Sub: "Москва"}},
		{"unicode_cjk_emoji", Face{Kind: "session", Tone: "run", Title: "日本語セッション 🚀 テスト", Sub: "東京"}},
		{"combining_marks", Face{Kind: "session", Tone: "ready", Title: strings.Repeat("e\u0301", 20), Sub: "Node"}},
		{"control_chars", Face{Kind: "session", Tone: "wait", Title: "  Line 1\n\tLine 2\x00  ", Sub: " \rNode\tA "}},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			mustRGBA(t, renderFace(tc.face))
		})
	}
}

func TestRenderFaceDeterminismAndConcurrency(t *testing.T) {
	samples := []Face{
		{},
		{Kind: "count", Tone: "wait", Title: "2", Sub: "Needs you"},
		{Kind: "probe", Tone: "ready", Title: "Ready", Sub: "R1 C1"},
		{Kind: "session", Tone: "run", Title: "PR 84", Sub: "Nova", Icon: "pr"},
		{Kind: "session", Tone: "wait", Title: "Café résumé long title", Sub: "Echo"},
		{Kind: "control", Tone: "failed", Title: "Offline", Sub: "Hub", Icon: "failed"},
	}

	expected := make([][]byte, len(samples))
	for i, f := range samples {
		img := mustRGBA(t, renderFace(f))
		expected[i] = append([]byte(nil), img.Pix...)
		// Mutate returned image to prove no shared pixel buffer is cached.
		for j := range img.Pix {
			img.Pix[j] ^= 0xff
		}
		again := mustRGBA(t, renderFace(f))
		if !bytes.Equal(again.Pix, expected[i]) {
			t.Fatalf("sample %d not deterministic after mutating returned image", i)
		}
	}

	var wg sync.WaitGroup
	for g := 0; g < 6; g++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i, f := range samples {
				img := renderFace(f).(*image.RGBA)
				if !bytes.Equal(img.Pix, expected[i]) {
					t.Errorf("concurrent render mismatch for sample %d", i)
				}
			}
		}()
	}
	wg.Wait()
}

func TestPaletteAndToneDistinction(t *testing.T) {
	blank := mustRGBA(t, renderFace(Face{}))
	br, bg, bb := avgRGB(blank, image.Rect(20, 20, 124, 124))
	if br > 30 || bg > 30 || bb > 30 {
		t.Fatalf("blank key too bright: avg RGB (%.1f, %.1f, %.1f)", br, bg, bb)
	}

	// Probe and count faces must be bright and preserve tone hue order.
	probeWait := mustRGBA(t, renderFace(Face{Kind: "probe", Tone: "wait", Title: "Needs you", Sub: "R1 C1"}))
	wr, wg, wb := avgRGB(probeWait, image.Rect(20, 12, 124, 36))
	if !(wr > wg && wg > wb && wr > 180) {
		t.Fatalf("wait probe color not amber: (%.1f, %.1f, %.1f)", wr, wg, wb)
	}

	probeReady := mustRGBA(t, renderFace(Face{Kind: "probe", Tone: "ready", Title: "Ready", Sub: "R1 C1"}))
	rr, rg, rb := avgRGB(probeReady, image.Rect(20, 12, 124, 36))
	if !(rb > rg && rg > rr && rb > 180) {
		t.Fatalf("ready probe color not blue: (%.1f, %.1f, %.1f)", rr, rg, rb)
	}

	probeRun := mustRGBA(t, renderFace(Face{Kind: "probe", Tone: "run", Title: "Running", Sub: "R1 C1"}))
	ir, ig, ib := avgRGB(probeRun, image.Rect(20, 12, 124, 36))
	if !(ib >= ig && ig > ir && ib > 180) {
		t.Fatalf("run probe color not ice: (%.1f, %.1f, %.1f)", ir, ig, ib)
	}

	// Dark faces have a 160deg gradient: upper-left brighter than lower-right.
	dark := mustRGBA(t, renderFace(Face{Kind: "control", Tone: "ready", Title: "Hub"}))
	_, _, bTopLeft := avgRGB(dark, image.Rect(14, 14, 36, 36))
	_, _, bBotRight := avgRGB(dark, image.Rect(108, 108, 130, 130))
	if bTopLeft <= bBotRight {
		t.Fatalf("expected top-left (%.1f) brighter than bottom-right (%.1f)", bTopLeft, bBotRight)
	}
}

func TestGenericSessionToneIcons(t *testing.T) {
	tones := []struct {
		tone     string
		wantIcon string
	}{
		{"wait", "question"},
		{"ready", "ready"},
		{"failed", "failed"},
		{"", "session"},
	}
	for _, tc := range tones {
		if got := resolveIcon("session", tc.tone, ""); got != tc.wantIcon {
			t.Errorf("resolveIcon(session, %q, \"\") = %q, want %q", tc.tone, got, tc.wantIcon)
		}
		if got := resolveIcon("session", tc.tone, "nonexistent"); got != tc.wantIcon {
			t.Errorf("resolveIcon(session, %q, nonexistent) = %q, want %q", tc.tone, got, tc.wantIcon)
		}
		// Rendered generic session must match explicit icon render and differ from iconless control.
		generic := mustRGBA(t, renderFace(Face{Kind: "session", Tone: tc.tone, Title: "Task", Sub: "Nova"}))
		explicit := mustRGBA(t, renderFace(Face{Kind: "session", Tone: tc.tone, Title: "Task", Sub: "Nova", Icon: tc.wantIcon}))
		if !bytes.Equal(generic.Pix, explicit.Pix) {
			t.Errorf("generic session for tone %q differs from explicit %q icon", tc.tone, tc.wantIcon)
		}
		noIcon := mustRGBA(t, renderFace(Face{Kind: "control", Tone: tc.tone, Title: "Task", Sub: "Nova"}))
		if bytes.Equal(generic.Pix, noIcon.Pix) {
			t.Errorf("generic session for tone %q rendered without a status icon", tc.tone)
		}
	}
}

func TestSessionTitleSpace(t *testing.T) {
	for _, icon := range []string{"", "unknown-icon", "run"} {
		if got := resolveIcon("session", "run", icon); got != "" {
			t.Errorf("unexpected running icon %q", got)
		}
	}
	for _, tone := range []string{"run", "recent"} {
		face := Face{Kind: "session", Tone: tone, Title: "Update Hub profile links", Sub: "Nova"}
		before := mustRGBA(t, renderFace(face))
		face.Title = "Update Hub profile tests"
		after := mustRGBA(t, renderFace(face))
		if bytes.Equal(before.Pix, after.Pix) {
			t.Errorf("%s titles differing after the first line render identically", tone)
		}
	}
}

func TestSessionTitleWrap(t *testing.T) {
	const title = "Review Bedrock proxy costs"
	var words []string
	for _, line := range wrapSessionTitle(title) {
		words = append(words, line.text)
	}
	if len(words) < 2 || len(words) > 4 || strings.Join(words, " ") != title {
		t.Fatalf("expected whole words on multiple lines, got %q", words)
	}
	lines := wrapSessionTitle(strings.Repeat("μ", 10000))
	if len(lines) != 4 || !strings.HasSuffix(lines[3].text, "…") {
		t.Fatal("expected four lines ending with an ellipsis")
	}
	for _, line := range lines {
		if !utf8.ValidString(line.text) || line.widthPx() > 128 {
			t.Fatalf("invalid or overflowing line %q", line.text)
		}
	}
}

func TestBuiltinIconsLoaded(t *testing.T) {
	required := []string{
		"shell", "theme", "pr", "index", "ios", "docs", "csv", "login",
		"cache", "cli", "next", "hub", "back", "failed", "question", "more",
		"run", "ready", "session",
	}
	masks := loadIconMasks()
	for _, name := range required {
		m, ok := masks[name]
		if !ok {
			t.Errorf("missing embedded icon %q", name)
			continue
		}
		if m.Bounds() != image.Rect(0, 0, 64, 64) {
			t.Errorf("icon %q bounds = %v, want 64x64", name, m.Bounds())
		}
		nonZero := 0
		for _, a := range m.Pix {
			if a > 0 {
				nonZero++
			}
		}
		if nonZero < 50 {
			t.Errorf("icon %q looks empty (%d lit pixels)", name, nonZero)
		}
	}
}

func TestFitTextTruncationAndBounds(t *testing.T) {
	// Standard short labels must not truncate.
	for _, tc := range []struct {
		text  string
		sizes []float64
		maxW  float64
	}{
		{"Needs you +", []float64{20.5, 19, 17.5}, 130},
		{"Running +", []float64{20.5, 19, 17.5}, 130},
		{"Ready +", []float64{20.5, 19, 17.5}, 130},
		{"Needs you", []float64{31, 27, 24}, 126},
		{"R1 C1", []float64{22, 20, 18.5}, 126},
		{"128", []float64{64, 54, 46, 38, 32, 26}, 126},
	} {
		line := fitText(tc.text, tc.sizes, tc.maxW)
		if line.text != tc.text {
			t.Errorf("fitText(%q) unexpectedly truncated to %q", tc.text, line.text)
		}
		if line.widthPx() > tc.maxW {
			t.Errorf("fitText(%q) width %.1f exceeds max %.1f", tc.text, line.widthPx(), tc.maxW)
		}
	}

	// Long ASCII and Unicode strings must gracefully ellipsize and fit within bounds.
	for _, s := range []string{
		"Extremely long session title for testing ellipsis",
		"Café résumé naïve Überprüfung außergewöhnlich",
		"Ελληνικά Кириллица длинное название",
		"日本語セッション 🚀 とても長いタイトル",
		strings.Repeat("e\u0301", 25),
		strings.Repeat("μ", 100000),
	} {
		line := fitText(s, []float64{26}, 126)
		if !utf8.ValidString(line.text) {
			t.Errorf("fitText(%q) produced invalid UTF-8: %q", s, line.text)
		}
		if !strings.HasSuffix(line.text, "\u2026") {
			t.Errorf("fitText(%q) = %q, expected ellipsis suffix", s, line.text)
		}
		if line.widthPx() > 126 {
			t.Errorf("fitText(%q) -> %q width %.1f exceeds 126", s, line.text, line.widthPx())
		}
	}
}
