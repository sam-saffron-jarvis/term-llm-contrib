package main

import (
	"fmt"
	"image"
	"image/color"
	"math"
	"strings"
	"sync"
	"unicode"
	"unicode/utf8"

	"golang.org/x/image/font"
	"golang.org/x/image/font/gofont/gobold"
	"golang.org/x/image/font/opentype"
	"golang.org/x/image/math/fixed"
)

const keySize = 144

type tonePalette struct {
	accent, sub, top, bottom color.RGBA
}

var (
	blankTop, blankBottom = rgb(0x16, 0x17, 0x1a), rgb(0x0a, 0x0a, 0x0c)
	whiteInk, brightInk   = rgb(0xff, 0xff, 0xff), rgb(0x0d, 0x15, 0x20)
	neutralPalette        = tonePalette{rgb(0xed, 0xf1, 0xf8), rgb(0xdd, 0xe4, 0xef), rgb(0x32, 0x36, 0x40), rgb(0x10, 0x12, 0x17)}
	tonePalettes          = map[string]tonePalette{
		"online": {rgb(0x83, 0xe5, 0xae), rgb(0x83, 0xe5, 0xae), rgb(0x1b, 0x50, 0x3c), rgb(0x0b, 0x28, 0x1e)},
		"wait":   {rgb(0xff, 0xbd, 0x54), rgb(0xff, 0xbd, 0x54), rgb(0x53, 0x37, 0x17), rgb(0x2b, 0x1c, 0x09)},
		"run":    {rgb(0xb7, 0xe5, 0xee), rgb(0xb7, 0xe5, 0xee), rgb(0x2a, 0x41, 0x49), rgb(0x10, 0x25, 0x2d)},
		"recent": {rgb(0xca, 0xbd, 0xff), rgb(0xca, 0xbd, 0xff), rgb(0x40, 0x34, 0x61), rgb(0x1d, 0x17, 0x32)},
		"ready":  {rgb(0x74, 0xba, 0xff), rgb(0x74, 0xba, 0xff), rgb(0x18, 0x3f, 0x78), rgb(0x0a, 0x21, 0x49)},
		"failed": {rgb(0xff, 0x92, 0x92), rgb(0xff, 0x92, 0x92), rgb(0x60, 0x23, 0x27), rgb(0x36, 0x0e, 0x15)},
	}
	boldFontOnce sync.Once
	boldFontData *opentype.Font
)

func rgb(r, g, b uint8) color.RGBA { return color.RGBA{R: r, G: g, B: b, A: 0xff} }

func boldFont() *opentype.Font {
	boldFontOnce.Do(func() {
		f, err := opentype.Parse(gobold.TTF)
		if err != nil {
			panic(fmt.Sprintf("streamdeck: parse gobold: %v", err))
		}
		boldFontData = f
	})
	return boldFontData
}

// renderFace renders a single 144x144 opaque PNG-ready Stream Deck MK.2 key face.
func renderFace(f Face) image.Image {
	dst := image.NewRGBA(image.Rect(0, 0, keySize, keySize))
	kind, tone, iconName := norm(f.Kind), norm(f.Tone), norm(f.Icon)
	title, sub := cleanLabel(f.Title), cleanLabel(f.Sub)

	if (kind == "" || kind == "empty") && title == "" && sub == "" && iconName == "" {
		fillFace(dst, blankTop, blankBottom, false, true)
		return dst
	}

	pal, ok := tonePalettes[tone]
	if !ok {
		pal = neutralPalette
	}
	switch kind {
	case "count":
		fillFace(dst, pal.accent, pal.accent, true, false)
		drawStack(dst, stackSpec{
			title: title, sub: sub,
			titleSizes: []float64{64, 54, 46, 38, 32, 26}, subSizes: []float64{20.5, 19, 17.5},
			titleMaxW: 126, subMaxW: 130, textGap: 12, yNudge: -1.5, titleCol: brightInk, subCol: brightInk,
		})
	case "probe":
		fillFace(dst, pal.accent, pal.accent, true, false)
		if icon := resolveIcon("probe", tone, iconName); icon != "" {
			drawStack(dst, stackSpec{
				icon: icon, title: title, sub: sub, iconSize: 50,
				titleSizes: []float64{26, 23, 20}, subSizes: []float64{20, 18.5},
				titleMaxW: 126, subMaxW: 128, iconGap: 10, textGap: 10,
				iconCol: brightInk, titleCol: brightInk, subCol: brightInk,
			})
		} else {
			drawStack(dst, stackSpec{
				title: title, sub: sub,
				titleSizes: []float64{31, 27, 24}, subSizes: []float64{22, 20, 18.5},
				titleMaxW: 126, subMaxW: 126, textGap: 14, titleCol: brightInk, subCol: brightInk,
			})
		}
	default:
		fillFace(dst, pal.top, pal.bottom, false, false)
		icon := resolveIcon(kind, tone, iconName)
		if kind == "session" && icon == "" && title != "" {
			drawSessionText(dst, title, sub, pal.sub)
			break
		}
		iconSize, titleSizes, iconGap := 54, []float64{26, 23, 20}, 9.0
		if icon == "" {
			titleSizes = []float64{28, 25}
		} else if title == "" && sub == "" {
			iconSize = 62
		}
		if sub == "" {
			iconGap = 11.0
		}
		drawStack(dst, stackSpec{
			icon: icon, title: title, sub: sub, iconSize: iconSize,
			titleSizes: titleSizes, subSizes: []float64{20, 18.5},
			titleMaxW: 126, subMaxW: 128, iconGap: iconGap, textGap: 10,
			iconCol: pal.accent, titleCol: whiteInk, subCol: pal.sub, shadow: 72,
		})
	}
	return dst
}

type stackSpec struct {
	icon, title, sub         string
	iconSize                 int
	titleSizes, subSizes     []float64
	titleMaxW, subMaxW       float64
	iconGap, textGap, yNudge float64
	iconCol, titleCol        color.RGBA
	subCol                   color.RGBA
	shadow                   uint8
}

type fittedLine struct {
	text      string
	face      font.Face
	bounds    fixed.Rectangle26_6
	advance   fixed.Int26_6
	capHeight float64
}

func (l fittedLine) widthPx() float64 {
	return float64(max(l.advance, l.bounds.Max.X-l.bounds.Min.X)) / 64.0
}

func drawStack(dst *image.RGBA, s stackSpec) {
	var titleLine, subLine fittedLine
	var totalH float64
	if s.icon != "" {
		totalH = float64(s.iconSize)
	}
	if s.title != "" {
		titleLine = fitText(s.title, s.titleSizes, s.titleMaxW)
		if totalH > 0 {
			totalH += s.iconGap
		}
		totalH += titleLine.capHeight
	}
	if s.sub != "" {
		subLine = fitText(s.sub, s.subSizes, s.subMaxW)
		if totalH > 0 {
			if s.title != "" {
				totalH += s.textGap
			} else {
				totalH += s.iconGap
			}
		}
		totalH += subLine.capHeight
	}
	if totalH == 0 {
		return
	}

	y := (float64(keySize)-totalH)*0.5 + s.yNudge
	if s.icon != "" {
		ix, iy := (keySize-s.iconSize)/2, int(math.Round(y))
		drawIcon(dst, s.icon, image.Rect(ix, iy, ix+s.iconSize, iy+s.iconSize), s.iconCol, s.shadow)
		y += float64(s.iconSize) + s.iconGap
	}
	if s.title != "" {
		drawLine(dst, titleLine, y+titleLine.capHeight, s.titleCol, s.shadow)
		y += titleLine.capHeight + s.textGap
	}
	if s.sub != "" {
		drawLine(dst, subLine, y+subLine.capHeight, s.subCol, s.shadow)
	}
}

func measureLine(face font.Face, s string, sizePx float64) fittedLine {
	bounds, adv := font.BoundString(face, s)
	capH := float64(face.Metrics().CapHeight) / 64.0
	if capH <= 0 {
		capH = sizePx * 0.72
	}
	return fittedLine{text: s, face: face, bounds: bounds, advance: adv, capHeight: capH}
}

func labelFace(size float64) font.Face {
	face, err := opentype.NewFace(boldFont(), &opentype.FaceOptions{Size: size, DPI: 72, Hinting: font.HintingFull})
	if err != nil {
		panic(fmt.Sprintf("streamdeck: create face: %v", err))
	}
	return face
}

func boundedLabel(s string) string {
	// Bound font work for arbitrarily long node or session names. Far fewer
	// than 64 visible glyphs can fit on a key even at the smallest size.
	for i, n := 0, 0; i < len(s); n++ {
		if n == 64 {
			return s[:i] + "…"
		}
		_, size := utf8.DecodeRuneInString(s[i:])
		i += size
	}
	return s
}

func fitText(s string, sizes []float64, maxWidth float64) fittedLine {
	s = boundedLabel(s)
	var face font.Face
	var smallest float64
	for _, sz := range sizes {
		smallest = sz
		face = labelFace(sz)
		if line := measureLine(face, s, sz); line.widthPx() <= maxWidth {
			return line
		}
	}
	const ellipsis = "\u2026"
	runes := []rune(s)
	for n := len(runes) - 1; n > 0; n-- {
		k := n
		for k > 0 && (unicode.IsSpace(runes[k-1]) || unicode.Is(unicode.Mn, runes[k-1])) {
			k--
		}
		if k == 0 {
			break
		}
		if line := measureLine(face, string(runes[:k])+ellipsis, smallest); line.widthPx() <= maxWidth {
			return line
		}
	}
	return measureLine(face, ellipsis, smallest)
}

// Find a word boundary within a key. Only split a long identifier when it
// cannot fit even at the smallest size.
func titleBreak(face font.Face, text string, split bool) int {
	space := 0
	for i, r := range text {
		if r == ' ' {
			space = i
		}
		if font.MeasureString(face, text[:i+utf8.RuneLen(r)]) > fixed.I(128) {
			if space == 0 && split {
				return i
			}
			return space
		}
	}
	return len(text)
}

func wrapSessionTitle(title string) []fittedLine {
	const smallest = 18.5
	title = boundedLabel(title)
	for _, size := range []float64{28, 25, 22, 20, smallest} {
		face := labelFace(size)
		limit := 3
		if size <= 22 {
			limit = 4
		}
		var lines []fittedLine
		rest := title
		for rest != "" && len(lines) < limit {
			if size == smallest && len(lines) == limit-1 {
				return append(lines, fitText(rest, []float64{size}, 128))
			}
			end := titleBreak(face, rest, size == smallest)
			if end == 0 {
				break
			}
			lines = append(lines, measureLine(face, rest[:end], size))
			rest = strings.TrimSpace(rest[end:])
		}
		if rest == "" {
			return lines
		}
	}
	return nil
}

func drawSessionText(dst *image.RGBA, title, node string, nodeColor color.RGBA) {
	lines := wrapSessionTitle(title)
	bottom := float64(keySize)
	if node != "" {
		drawLine(dst, fitText(node, []float64{20, 18.5}, 128), 126, nodeColor, 72)
		bottom = 108
	}
	if len(lines) == 0 {
		return
	}
	capH := lines[0].capHeight
	step := capH + 9
	y := (bottom + capH - float64(len(lines)-1)*step) / 2
	for _, line := range lines {
		drawLine(dst, line, y, whiteInk, 72)
		y += step
	}
}

func drawLine(dst *image.RGBA, line fittedLine, baselineY float64, col color.RGBA, shadow uint8) {
	cx := fixed.I(keySize) / 2
	dotX := cx - line.advance/2
	if line.bounds.Max.X > line.bounds.Min.X {
		dotX = cx - (line.bounds.Min.X+line.bounds.Max.X)/2
	}
	dotY := fixed.Int26_6(math.Round(baselineY * 64.0))
	if shadow > 0 {
		(&font.Drawer{Dst: dst, Src: image.NewUniform(color.RGBA{A: shadow}), Face: line.face, Dot: fixed.Point26_6{X: dotX, Y: dotY + fixed.I(1)}}).DrawString(line.text)
	}
	(&font.Drawer{Dst: dst, Src: image.NewUniform(col), Face: line.face, Dot: fixed.Point26_6{X: dotX, Y: dotY}}).DrawString(line.text)
}

// fillFace paints either a bright count/probe gradient (white top sheen over
// base) or a 160deg dark gradient, plus subtle sculpted inset keycap lighting.
func fillFace(dst *image.RGBA, top, bottom color.RGBA, bright, blank bool) {
	const (
		dx, dy   = 0.3420201433256687, 0.9396926207859084
		topSheen = float64(0x60) / 255.0
	)
	inv := 1.0 / float64(keySize-1)
	vig, spec, shade := 0.34, 0.24, 0.30
	if bright {
		vig, spec, shade = 0.20, 0.22, 0.22
	} else if blank {
		vig, spec, shade = 0.28, 0.08, 0.22
	}

	for y := 0; y < keySize; y++ {
		ny, row := float64(y)*inv-0.5, y*dst.Stride
		sheen := topSheen * (1.0 - float64(y)*inv)
		for x := 0; x < keySize; x++ {
			var r, g, b float64
			if bright {
				r, g, b = lerp(float64(top.R), 255, sheen), lerp(float64(top.G), 255, sheen), lerp(float64(top.B), 255, sheen)
			} else {
				t := clamp01(0.5 + ((float64(x)*inv-0.5)*dx+ny*dy)/(dx+dy))
				r, g, b = lerp(float64(top.R), float64(bottom.R), t), lerp(float64(top.G), float64(bottom.G), t), lerp(float64(top.B), float64(bottom.B), t)
			}
			dL, dR, dT, dB := float64(x), float64(keySize-1-x), float64(y), float64(keySize-1-y)
			if dEdge := min(min(dL, dR), min(dT, dB)); dEdge < 12 {
				v := 1 - smoothstep(0, 12, dEdge)
				k := 1 - vig*v*v
				r, g, b = r*k, g*k, b*k
			}
			if dT < 5 {
				s := (1 - smoothstep(0, 5, dT)) * spec * (0.35 + 0.65*smoothstep(0, 8, min(dL, dR)))
				r, g, b = lerp(r, 255, s), lerp(g, 255, s), lerp(b, 255, s)
			}
			if dB < 6 {
				k := 1 - (1-smoothstep(0, 6, dB))*shade
				r, g, b = r*k, g*k, b*k
			}
			off := row + x*4
			dst.Pix[off+0], dst.Pix[off+1], dst.Pix[off+2], dst.Pix[off+3] = clampByte(r), clampByte(g), clampByte(b), 0xff
		}
	}
}

func norm(s string) string { return strings.ToLower(strings.TrimSpace(s)) }

func cleanLabel(s string) string {
	s = strings.Map(func(r rune) rune {
		if unicode.IsControl(r) && !unicode.IsSpace(r) {
			return -1
		}
		return r
	}, s)
	return strings.Join(strings.Fields(s), " ")
}

func lerp(a, b, t float64) float64 { return a + (b-a)*t }
func clamp01(v float64) float64    { return min(1.0, max(0.0, v)) }
func clampByte(v float64) uint8    { return uint8(math.Round(min(255.0, max(0.0, v)))) }
func smoothstep(e0, e1, x float64) float64 {
	t := clamp01((x - e0) / (e1 - e0))
	return t * t * (3 - 2*t)
}
