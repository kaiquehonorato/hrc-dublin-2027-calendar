---
name: logo-vectorize
description: Upscale and convert a user-supplied flat-colour brand logo (PNG) to SVG by auto-tracing it, and render that SVG to a PNG of any size (e.g. for the A1 poster). Use when the user asks to sharpen, enlarge, upscale or vectorize the logo in public/brand/. Never use it to draw, download or redesign a logo.
---

# Logo vectorize

Turns the logo the **user supplied** into a scalable SVG. Every shape comes from
their file, so this is a machine conversion, not a redraw (CLAUDE.md rule 6).
Only run it when the user asks for it.

An official vector file from the brand owner always beats a trace. If the user can
get one, use that instead and keep this as a stopgap.

## Setup (once per session; not a project dependency)
Make a venv in your scratchpad and install the tracer there. Never add it to `package.json`.
```bash
python3 -m venv --system-site-packages "$SCRATCH/venv"
"$SCRATCH/venv/bin/pip" install vtracer==1.0.0
```
Pillow and numpy come from the system Python. Rendering uses the project's
`@playwright/test` (run `npm ci` first).

## 1. Trace PNG → SVG
```bash
"$SCRATCH/venv/bin/python" -I .claude/skills/logo-vectorize/scripts/vectorize_logo.py \
  public/brand/hrc-dublin-logo.png public/brand/hrc-dublin-logo.svg
```
What it does:
1. Picks the logo's own dominant colours. For the current logo these are `#080808` (background), `#FFFFFF` and `#E3BF7F`. No new colours are introduced.
2. Upscales 8× with Lanczos.
3. Snaps edges to the background-to-colour blend that owns each neighbourhood, so there are no halos or fringes.
4. Traces with vtracer (`cutout` mode, spline curves).
5. Drops the background so the SVG is transparent with real holes in the letter counters.

Options: `--colors N` (default 3, including the background), `--scale`, `--smooth` (default 4; above about scale/2 adds stair-steps), `--length-threshold` (default 8), `--speckle` (default 4; higher fills letter counters), `--keep-background`, `--png OUT` (the snapped high-res raster).

## 2. Render SVG → PNG at any size
```bash
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium node .claude/skills/logo-vectorize/scripts/render_svg.cjs \
  public/brand/hrc-dublin-logo.svg "$SCRATCH/logo-4000.png" 4000 '#0a0a0a'
```
Omit the background argument for a transparent PNG.

## 3. Always check by eye before committing
Render at 4000 px and compare crops with the original, scaled up the same amount. Check:
- no halo or outline around shapes,
- letter counters (a, d, o, R, D, B) are open,
- no slivers of another colour on the letters,
- colours match the palette printed by the script.

## Known limits of a trace from a 476 × 336 px source
- **The ® mark is lost.** It is a ~5 px grey blur in the source, so there is nothing to trace. Do not draw it back in; ask the user for a better source file.
- Edges show a slight wobble at poster size, because sub-pixel detail isn't in the source. A higher-resolution source fixes this, and the same command works on it unchanged.
