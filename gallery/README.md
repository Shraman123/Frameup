# Product Hunt gallery kit

Assets for the Frameup launch. PH wants gallery images **≥ 1270 × 760** (they
crop to that ratio), first image is the thumbnail.

## Ready to upload

| File                    | What it is                                              |
| ----------------------- | ------------------------------------------------------- |
| `01-hero-export.png`    | A real Frameup export (2540 × 1520) — Stripe.com on the Aurora background with a macOS frame. Strong candidate for image 1. |
| `02-tool-in-action.jpg` | The full editor in one screen, a screenshot loaded.     |
| `00-raw.jpg`            | The raw input screenshot (for a before/after).          |

## `boards.html` — 5 more polished slides

A self-contained page with 5 artboards (cover, before/after, presets,
how-it-works, editor). To turn each into an image:

1. From this folder run `python -m http.server 5177` and open
   `http://localhost:5177/boards.html` (or just open `boards.html` directly).
2. Add `#b1` … `#b5` to the URL to show one board at a time.
3. Screenshot the 1270 × 760 board — OS screenshot tool, or a full-page-capture
   extension, or drop the screenshot into Frameup on the "Auto" preset.

Boards: `#b1` cover · `#b2` before/after · `#b3` presets · `#b4` how it works ·
`#b5` editor.

## Recommended upload order

1. `01-hero-export.png` (thumbnail — reads well small)
2. `#b3` presets — the core differentiator
3. `02-tool-in-action.jpg` — proof it's a real, simple tool
4. `#b2` before/after
5. `#b4` how it works
6. Optional: a 15–30s screen recording of drop → preset → download
