#!/usr/bin/env python3
"""
photo_to_ascii.py — bake a photo into assets/portrait.js

    python3 tools/photo_to_ascii.py her.jpg
    python3 tools/photo_to_ascii.py her.jpg --rows 66 --zoom 1.08 --gamma 1.15
    python3 tools/photo_to_ascii.py her.jpg --crop 0.18,0.05,0.82,0.92 --preview

The page never loads the photograph. This script squeezes her face into a grid
of brightness + edge values; the browser re-draws that grid out of hearts.
The .jpg stays on your machine — only the numbers ship.

    python3 -m venv .venv
    .venv/bin/pip install pillow numpy
"""
from __future__ import annotations

import argparse
import datetime
import json
import os

import numpy as np
from PIL import Image, ImageFilter, ImageOps

# glyph cell width / height — must match AR in assets/app.js
CELL_ASPECT = 0.59

PREVIEW_RAMP = " ·˙✧✦♡❀✿❁♥"


# ──────────────────────────────────────────────────────────────────────
# geometry
# ──────────────────────────────────────────────────────────────────────
def crop_box(img: Image.Image, aspect: float, zoom: float, focus_y: float,
             manual: tuple | None):
    w, h = img.size
    if manual:
        x0, y0, x1, y1 = manual
        return (int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))

    if w / h > aspect:                       # too wide → trim the sides
        nw, nh = int(h * aspect), h
    else:                                    # too tall → trim top & bottom
        nw, nh = w, int(w / aspect)

    nw, nh = max(8, int(nw / zoom)), max(8, int(nh / zoom))
    cx, cy = w / 2, h * focus_y
    left = int(max(0, min(w - nw, cx - nw / 2)))
    top = int(max(0, min(h - nh, cy - nh / 2)))
    return (left, top, left + nw, top + nh)


# ──────────────────────────────────────────────────────────────────────
# tone
# ──────────────────────────────────────────────────────────────────────
def tone_map(gray: Image.Image, local_radius: float, local_amount: float,
             lo_pct: float, hi_pct: float, gamma: float,
             contrast: float = 1.0, local_gain: float = 1.45,
             anchor_gain: float = 1.35) -> np.ndarray:
    """Local contrast → percentile stretch → gamma. Returns floats 0..1."""
    a = np.asarray(gray, dtype=np.float32) / 255.0

    # local contrast: this is what makes cheeks, lips and eye sockets
    # survive the drop to ~60 rows of characters
    blur = np.asarray(gray.filter(ImageFilter.GaussianBlur(local_radius)),
                      dtype=np.float32) / 255.0
    a = a + (a - blur) * local_amount
    # deliberately NOT clipped here: the percentile stretch below needs the
    # full spread, and clipping now would flatten the gradients we just made
    a = local_norm(a, (5, 5), local_gain)

    lo, hi = np.percentile(a, [lo_pct, hi_pct])
    if hi - lo < 1e-3:
        lo, hi = float(a.min()), float(a.max()) + 1e-6

    a = np.clip((a - lo) / (hi - lo), 0.0, 1.0)

    # anchor the mid-tone to grey. A soft, frontally lit face otherwise sits
    # near white everywhere, every cell goes dense, and the portrait turns into
    # a flat blob of hearts. This re-centres her skin on 0.5 so the glyph ramp
    # has somewhere to go in both directions.
    if anchor_gain > 0:
        fg = a[a > 0.08]
        med = float(np.median(fg)) if fg.size > 32 else 0.5
        a = np.clip(0.5 + (a - med) * anchor_gain, 0.0, 1.0)

    a = np.power(a, gamma)

    # gentle S-curve: pushes the mid-tones apart so the glyph ramp has
    # something to say. Luminance is preserved at 0 and 1.
    if abs(contrast - 1.0) > 1e-3:
        s = np.clip(0.5 + (a - 0.5) * contrast, 0.0, 1.0)
        a = 0.75 * s + 0.25 * a
    return a


def local_norm(a: np.ndarray, tiles: tuple[int, int] = (5, 5),
               gain: float = 1.45) -> np.ndarray:
    """Normalise against a smooth local mean.

    The single most important step for an ASCII portrait: it drags every
    patch of skin back to a common mid-tone so shadows and highlights
    survive the drop to ~68 rows, and it rescues photos lit unevenly
    (bright window behind her, dark room in front). Plain histogram
    equalisation needs thousands of pixels per tile — at this grid size it
    only flattens, so we normalise against the local mean instead.
    """
    h, w = a.shape
    ty, tx = tiles
    means = np.zeros((ty, tx), dtype=np.float32)
    for i in range(ty):
        for j in range(tx):
            y0, y1 = int(i * h / ty), max(int(i * h / ty) + 1, int((i + 1) * h / ty))
            x0, x1 = int(j * w / tx), max(int(j * w / tx) + 1, int((j + 1) * w / tx))
            means[i, j] = float(a[y0:y1, x0:x1].mean())
    m = np.asarray(Image.fromarray(means).resize((w, h), Image.BILINEAR), dtype=np.float32)
    return 0.5 + (a - m) * gain


def edge_map(img: Image.Image, cols: int, rows: int, ss: int = 3) -> np.ndarray:
    """Sobel detail, normalised against a high percentile rather than the max.

    Dividing by the maximum lets one specular highlight (a hair shine, a window)
    crush every other edge to nothing, which is what makes a soft portrait look
    like noise. Dividing by the 98th percentile keeps the whole face legible.
    """
    small = img.convert("L").resize((cols * ss, rows * ss), Image.LANCZOS)
    # restore a little bite: phone photos are often soft to begin with
    small = small.filter(ImageFilter.UnsharpMask(radius=2, percent=120, threshold=2))
    g = np.asarray(small, dtype=np.float32) / 255.0
    g = g - g.mean()

    gx = np.zeros_like(g)
    gy = np.zeros_like(g)
    gx[:, 1:-1] = g[:, 2:] - g[:, :-2]
    gy[1:-1, :] = g[2:, :] - g[:-2, :]
    mag = np.hypot(gx, gy)

    ref = float(np.percentile(mag, 98)) or 1.0
    mag = np.clip(mag / (ref + 1e-6), 0, 1) ** 0.60

    mag = mag.reshape(rows, ss, cols, ss).mean(axis=(1, 3))
    return np.clip(mag, 0, 1)


def vignette(cols: int, rows: int, strength: float) -> np.ndarray:
    "soft elliptical falloff so the photo melts into the dark page"
    ny = np.linspace(-1.0, 1.0, rows)[:, None]
    nx = np.linspace(-1.0, 1.0, cols)[None, :]
    d = np.hypot(nx, ny * 0.92)
    f = 1.0 - strength * np.clip((d - 0.42) / 0.80, 0, None) ** 1.35
    return np.clip(f, 0.0, 1.0)


# ──────────────────────────────────────────────────────────────────────
def build(args):
    rows = args.rows
    cols = args.cols or max(40, min(220, round(rows * args.aspect / CELL_ASPECT)))

    src = ImageOps.exif_transpose(Image.open(args.photo)).convert("RGB")
    box = crop_box(src, args.aspect, args.zoom, args.focus_y, args.crop)
    face = src.crop(box)
    if args.flip:
        face = ImageOps.mirror(face)

    gray = ImageOps.grayscale(face)
    gray = gray.filter(ImageFilter.GaussianBlur(args.blur))
    small = gray.resize((cols, rows), Image.LANCZOS)

    toned = tone_map(small, args.detail_radius, args.local, args.pct[0],
                     args.pct[1], args.gamma, args.contrast, args.local_gain,
                     args.anchor)
    edges = edge_map(face, cols, rows)
    vig = vignette(cols, rows, args.vignette)

    bright = np.clip(toned * vig * 99.0, 0, 99)
    edge = np.clip(edges * vig * 99.0, 0, 99)

    return {
        "cols": cols, "rows": rows,
        "source": args.source_label or os.path.basename(args.photo),
        "generated": datetime.datetime.now().strftime("%Y-%m-%d"),
        "bright": [[int(v) for v in row] for row in bright],
        "edge": [[int(v) for v in row] for row in edge],
    }


def preview(data):
    print()
    for r in range(data["rows"]):
        line = []
        for c in range(data["cols"]):
            b = data["bright"][r][c] / 99
            e = data["edge"][r][c] / 99
            v = min(1.0, b + e * 0.18)
            line.append(PREVIEW_RAMP[min(len(PREVIEW_RAMP) - 1, int(v * len(PREVIEW_RAMP)))])
        print("".join(line))
    print()


def emit(data, out_path):
    lines = [
        "/* ═══════════════════════════════════════════════════════════",
        "   baked portrait — generated by tools/photo_to_ascii.py",
        f"   source: {data['source']}   ·   {data['generated']}",
        f"   grid: {data['cols']}×{data['rows']}   (brightness 0-99, edge 0-99)",
        "   The original photograph is NOT in this file — only numbers.",
        "   ═══════════════════════════════════════════════════════════ */",
        "window.PORTRAIT = {",
        f"  cols: {data['cols']},",
        f"  rows: {data['rows']},",
        f"  source: {json.dumps(data['source'], ensure_ascii=False)},",
        "  bright: [",
    ]
    lines += ["    [" + ",".join(map(str, row)) + "]," for row in data["bright"]]
    lines += ["  ],", "  edge: ["]
    lines += ["    [" + ",".join(map(str, row)) + "]," for row in data["edge"]]
    lines += ["  ],", "};"]
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"✓ wrote {out_path}  ({data['cols']}×{data['rows']} grid, "
          f"{os.path.getsize(out_path) / 1024:.0f} KB)")


def main(): 
    ap = argparse.ArgumentParser(description="Bake a photo into assets/portrait.js")
    ap.add_argument("photo")
    ap.add_argument("-o", "--out", default=os.path.join("assets", "portrait.js"))
    ap.add_argument("--rows", type=int, default=62, help="grid height (48–80 is the sweet spot)")
    ap.add_argument("--cols", type=int, default=0, help="override width (default: follows --aspect)")
    ap.add_argument("--aspect", type=float, default=0.80, help="crop width ÷ height")
    ap.add_argument("--crop", type=lambda s: tuple(float(p) for p in s.split(",")),
                    default=None, help="manual crop x0,y0,x1,y1 as fractions 0..1")
    ap.add_argument("--zoom", type=float, default=1.0)
    ap.add_argument("--focus-y", type=float, default=0.46, help="vertical centre of the crop")
    ap.add_argument("--flip", action="store_true", help="mirror horizontally")
    ap.add_argument("--blur", type=float, default=0.8)
    ap.add_argument("--local", type=float, default=1.25, help="local contrast amount")
    ap.add_argument("--detail-radius", type=float, default=2.0)
    ap.add_argument("--pct", type=lambda s: tuple(float(p) for p in s.split(",")),
                    default=(0.8, 99.6), help="percentiles for the tone stretch")
    ap.add_argument("--gamma", type=float, default=0.92)
    ap.add_argument("--contrast", type=float, default=1.12, help="S-curve strength")
    ap.add_argument("--anchor", type=float, default=1.35,
                    help="centre her skin on mid-grey (0 = off)")
    ap.add_argument("--local-gain", type=float, default=1.45,
                    help="local normalisation gain (1 = off, 1.6 = punchy)")
    ap.add_argument("--vignette", type=float, default=0.92)
    ap.add_argument("--preview", action="store_true", help="print the ASCII grid")
    ap.add_argument("--source-label", default="", help="label written into portrait.js")
    ap.add_argument("--json", dest="json_out", default="data/portrait.json",
                    help="also write raw JSON here (for tools/preview.py)")
    args = ap.parse_args()

    data = build(args)
    if args.preview:
        preview(data)
    if args.json_out:
        os.makedirs(os.path.dirname(args.json_out) or ".", exist_ok=True)
        with open(args.json_out, "w") as f:
            json.dump(data, f)
    emit(data, args.out)


if __name__ == "__main__":
    main()
