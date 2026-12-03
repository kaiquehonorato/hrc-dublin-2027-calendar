"""Upscale and vectorize a flat-colour logo supplied by the user.

Pipeline:
  1. Upscale the raster with Lanczos (smooth sub-pixel edges).
  2. Snap every pixel to the logo's own dominant colours (no new colours are
     invented), which turns the soft edges into clean high-resolution contours.
  3. Trace the result to SVG with vtracer (colour mode, spline curves).
  4. Optionally drop the background colour so the SVG is transparent.
  5. Optionally write a high-resolution PNG of the snapped raster.

This never draws or downloads anything: every shape comes from the input file.

Usage (run with -I so nothing is imported from the current directory):
  python -I vectorize_logo.py IN.png OUT.svg [--colors 3] [--scale 8]
      [--keep-background] [--png OUT_hi.png]
Requires: Pillow, vtracer 1.0 (pip install vtracer==1.0.0).
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

from PIL import Image

Color = tuple[int, int, int]


def dominant_colors(img: Image.Image, n: int, min_dist: int = 60) -> list[Color]:
    """Most common colours, skipping anti-aliasing shades close to one already picked."""
    rgb = img.convert("RGB")
    counts = rgb.getcolors(maxcolors=rgb.width * rgb.height) or []
    picked: list[Color] = []
    for _, color in sorted(counts, reverse=True):
        if all(sum((a - b) ** 2 for a, b in zip(color, p)) ** 0.5 >= min_dist for p in picked):
            picked.append(color)
            if len(picked) == n:
                break
    return picked


def _box_mean(a, r: int):
    """Mean over a (2r+1)x(2r+1) window, edges clamped. Pure numpy (summed-area table)."""
    import numpy as np

    p = np.pad(a, r + 1, mode="edge").astype(np.float64)
    s = p.cumsum(0).cumsum(1)
    k = 2 * r + 1
    return (s[k:, k:] - s[:-k, k:] - s[k:, :-k] + s[:-k, :-k])[: a.shape[0], : a.shape[1]] / (k * k)


def snap_to_palette(img: Image.Image, palette: list[Color], radius: int, smooth: int) -> Image.Image:
    """Snap each pixel to a palette colour, treating edges as background/colour blends.

    Plain nearest-colour snapping turns a grey white-on-black edge into gold, which
    draws a halo. Instead, for each foreground colour f, measure how far along the
    background->f line the pixel sits (t) and how far off that line it is (err).
    The colour whose line fits best over the pixel's neighbourhood owns it (averaging
    err stops colour fringes in the source from flipping single pixels); the pixel
    becomes that colour when t >= 0.5, else background.
    """
    import numpy as np

    px = np.asarray(img.convert("RGB"), dtype=np.float32)
    bg = np.array(palette[0], dtype=np.float32)
    d = px - bg
    ts, errs = [], []
    for color in palette[1:]:
        f = np.array(color, dtype=np.float32) - bg
        t = np.clip((d @ f) / float(f @ f), 0.0, 1.0)
        if smooth > 0:  # two box passes ~ Gaussian: irons out the source pixel grid
            t = _box_mean(_box_mean(t, smooth), smooth)
        ts.append(t)
        errs.append(_box_mean(np.linalg.norm(d - t[..., None] * f, axis=-1), radius))
    owner = np.argmin(np.stack(errs), axis=0)
    t_owner = np.take_along_axis(np.stack(ts), owner[None], axis=0)[0]
    colors = np.array(palette[1:], dtype=np.uint8)
    out = np.where((t_owner >= 0.5)[..., None], colors[owner], np.array(palette[0], dtype=np.uint8))
    return Image.fromarray(out.astype(np.uint8), "RGB")


def hex_of(color: Color) -> str:
    return "#{:02X}{:02X}{:02X}".format(*color)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input", type=Path)
    ap.add_argument("output", type=Path)
    ap.add_argument("--colors", type=int, default=3, help="number of flat colours in the logo (incl. background)")
    ap.add_argument("--scale", type=int, default=8, help="upscale factor before tracing")
    ap.add_argument("--resample", default="lanczos", choices=["lanczos", "bicubic", "bilinear"], help="upscale filter")
    ap.add_argument("--smooth", type=int, default=4, help="edge smoothing radius in upscaled px (0 = off; above ~scale/2 adds stair-steps)")
    ap.add_argument("--length-threshold", type=float, default=8.0, help="vtracer min segment length; higher = smoother curves")
    ap.add_argument("--speckle", type=int, default=4, help="drop patches smaller than NxN px (upscaled units); too high fills letter counters")
    ap.add_argument("--keep-background", action="store_true", help="keep the background colour layer")
    ap.add_argument("--png", type=Path, help="also write the snapped high-res PNG here")
    args = ap.parse_args()

    import vtracer  # imported late so --help works without it

    src = Image.open(args.input).convert("RGB")
    w, h = src.size
    palette = dominant_colors(src, args.colors)
    background = palette[0]
    print(f"input {w}x{h}, palette: {', '.join(hex_of(c) for c in palette)} (background {hex_of(background)})")

    big = src.resize((w * args.scale, h * args.scale), Image.Resampling[args.resample.upper()])
    snapped = snap_to_palette(big, palette, radius=args.scale, smooth=args.smooth)
    if args.png:
        snapped.save(args.png, optimize=True)
        print(f"wrote {args.png} ({snapped.width}x{snapped.height})")

    config = vtracer.Config(
        clustering="color-cluster",
        hierarchical="cutout",  # real holes, so dropping the background keeps counters
        mode="spline",
        filter_speckle=args.speckle,
        color_precision=8,
        layer_difference=16,
        corner_threshold=60,
        length_threshold=args.length_threshold,
        splice_threshold=45,
        path_precision=2,
    )
    svg = vtracer.convert_pixels(snapped.convert("RGBA").tobytes(), snapped.width, snapped.height, config)

    # Scalable: a viewBox in the upscaled units, displayed at the source size.
    sw, sh = snapped.size
    svg = re.sub(r'<svg[^>]*>', f'<svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {sw} {sh}" width="{w}" height="{h}">', svg, count=1)

    if not args.keep_background:
        bg = hex_of(background).lower()
        before = svg.count("<path")
        svg = re.sub(rf'<path[^>]*fill="{bg}"[^>]*/>\s*', "", svg, flags=re.IGNORECASE)
        print(f"dropped {before - svg.count('<path')} background path(s)")

    args.output.write_text(svg, encoding="utf-8")
    print(f"wrote {args.output} ({args.output.stat().st_size} bytes, {svg.count('<path')} paths)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
