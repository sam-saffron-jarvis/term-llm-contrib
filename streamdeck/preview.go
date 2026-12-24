package main

import (
	"errors"
	"image"
	"image/color"
	"image/draw"
	"image/png"
	"os"
)

func savePNG(file string, img image.Image) error {
	f, err := os.Create(file)
	if err != nil {
		return err
	}
	if err := png.Encode(f, img); err != nil {
		f.Close()
		return err
	}
	return f.Close()
}

// Use the plugin's actual board and images. Only the native Home key is
// simulated; OpenDeck supplies it in the real profile.
func preview(scene, lane string, page int) (image.Image, error) {
	var b board
	var g grid
	if scene == "probe" {
		for pos := range g {
			g[pos].Face = probeFace(pos, pos%laneCount)
		}
	} else {
		s, err := example(scene)
		if err != nil {
			return nil, err
		}
		if scene == "finished" {
			initial, _ := example("typical")
			b.layout(initial)
		}
		if lane != "" {
			b.layout(s)
			for i := range lanes {
				meta, _ := s.row(i)
				if lane == meta.tone {
					b.navigate(5 * i)
				}
			}
			_, items := s.row(b.lane)
			if !b.expanded || page < 1 || page > max(1, (len(items)+11)/12) {
				return nil, errors.New("invalid lane or page")
			}
			b.page = page - 1
		}
		g = b.layout(s)
		g[homeKey] = control("Home", "", "hub")
	}
	const size, gap = keySize, 20
	out := image.NewRGBA(image.Rect(0, 0, 5*(size+gap)+gap, 3*(size+gap)+gap))
	draw.Draw(out, out.Bounds(), image.NewUniform(color.RGBA{35, 36, 40, 255}), image.Point{}, draw.Src)
	for i, k := range g {
		img := renderFace(k.Face)
		origin := image.Pt(gap+i%5*(size+gap), gap+i/5*(size+gap))
		draw.Draw(out, img.Bounds().Add(origin), img, image.Point{}, draw.Src)
	}
	return out, nil
}
