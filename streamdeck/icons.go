package main

import (
	"bytes"
	"embed"
	"fmt"
	"image"
	"image/color"
	"image/draw"
	"image/png"
	"io/fs"
	"path"
	"strings"
	"sync"

	xdraw "golang.org/x/image/draw"
)

//go:embed icons/*.png
var iconFS embed.FS

var (
	iconMasksOnce sync.Once
	iconMasks     map[string]*image.Alpha
	toneIcons     = map[string]string{
		"wait": "question", "online": "", "run": "", "recent": "", "ready": "ready", "failed": "failed",
	}
)

func loadIconMasks() map[string]*image.Alpha {
	iconMasksOnce.Do(func() {
		entries, err := fs.ReadDir(iconFS, "icons")
		if err != nil {
			panic(fmt.Sprintf("streamdeck: read icons: %v", err))
		}
		iconMasks = make(map[string]*image.Alpha, len(entries))
		for _, e := range entries {
			name, ok := strings.CutSuffix(e.Name(), ".png")
			if e.IsDir() || !ok {
				continue
			}
			raw, err := iconFS.ReadFile(path.Join("icons", e.Name()))
			if err != nil {
				panic(fmt.Sprintf("streamdeck: read %s: %v", e.Name(), err))
			}
			img, err := png.Decode(bytes.NewReader(raw))
			if err != nil {
				panic(fmt.Sprintf("streamdeck: decode %s: %v", e.Name(), err))
			}
			b := img.Bounds()
			mask := image.NewAlpha(image.Rect(0, 0, b.Dx(), b.Dy()))
			draw.Draw(mask, mask.Bounds(), img, b.Min, draw.Src)
			iconMasks[name] = mask
		}
	})
	return iconMasks
}

// resolveIcon picks the icon name for a normalized Face. Explicit recognized
// icons win; generic sessions fall back to a tone-derived status icon.
func resolveIcon(kind, tone, icon string) string {
	if kind == "session" && tone == "run" && icon == "run" {
		return ""
	}
	if _, ok := loadIconMasks()[icon]; icon != "" && ok {
		return icon
	}
	if kind != "session" {
		return ""
	}
	if fallback, ok := toneIcons[tone]; ok {
		return fallback
	}
	return "session"
}

func drawIcon(dst *image.RGBA, name string, box image.Rectangle, col color.RGBA, shadowAlpha uint8) {
	mask, ok := loadIconMasks()[name]
	if !ok || box.Empty() {
		return
	}
	if mask.Bounds().Size() != box.Size() {
		scaled := image.NewAlpha(image.Rect(0, 0, box.Dx(), box.Dy()))
		xdraw.BiLinear.Scale(scaled, scaled.Bounds(), mask, mask.Bounds(), xdraw.Src, nil)
		mask = scaled
	}
	if shadowAlpha > 0 {
		draw.DrawMask(dst, box.Add(image.Pt(0, 1)), image.NewUniform(color.RGBA{A: shadowAlpha}), image.Point{}, mask, image.Point{}, draw.Over)
	}
	draw.DrawMask(dst, box, image.NewUniform(col), image.Point{}, mask, image.Point{}, draw.Over)
}
