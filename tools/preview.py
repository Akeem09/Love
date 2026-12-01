#!/usr/bin/env python3
"""
preview.py — a still frame of what the browser will draw.

This is a developer tool, not part of the site: it re-implements the canvas
renderer in PIL so you can eyeball the portrait as a PNG before opening it.

    .venv/bin/python tools/photo_to_ascii.py her.jpg --json data/portrait.json
    .venv/bin/python tools/preview.py
"""
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1400, 900
AR = 0.59
CELL_ASPECT_AR = AR

RAMP_ASCII = ['·', '.', ':', '-', '~', '*', '+', '=', '%']
RAMP_HEARTS = ['·', '˙', '✧', '✦', '♡', '❀', '✿', '❁', '♥']
RAMP = RAMP_ASCII
INK_LO, INK_HI = 0.04, 0.96   # must match assets/app.js
TONE_LO, TONE_SPAN = 0.22, 0.62
DENSITY = 1.0

STOPS = ['#3d1631', '#70244f', '#ab3c72', '#dc6395', '#ff92b3', '#ffc3d4', '#ffe8d8']

LETTERS = list("aeiouylmntrhdILOVEYOU")


def hash2(x, y, s=7):
    h = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    h ^= h >> 13
    h = (h * 1274126177) & 0xFFFFFFFF
    h ^= h >> 16
    return h / 4294967296.0


def hex2rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


RGB_STOPS = [hex2rgb(s) for s in STOPS]


def color_at(b):
    """one ink — every glyph is the same white, whatever its density"""
    return (255, 255, 255)


def backdrop():
    img = Image.new("RGB", (W, H), (7, 3, 8))
    d = ImageDraw.Draw(img)
    cx, cy = W * 0.5, H * 0.42
    rad = math.hypot(W, H) * 0.62
    for i in range(60):
        k = i / 60
        r = rad * (1 - k)
        v = int(6 + 24 * (1 - k) ** 2); col = (v, v, v + 2)
        d.ellipse([cx - r, cy - r * 0.78, cx + r, cy + r * 0.78], fill=col)
    img = img.filter(ImageFilter.GaussianBlur(18))
    # rose bloom
    bloom = Image.new("RGB", (W, H), (0, 0, 0))
    bd = ImageDraw.Draw(bloom)
    for i in range(40):
        k = i / 40
        r = min(W, H) * 0.62 * (1 - k * 0.9)
        bd.ellipse([cx - r, cy - r, cx + r, cy + r],
                   fill=(int(22 * (1 - k) ** 1.6), int(22 * (1 - k) ** 1.6), int(26 * (1 - k) ** 1.6)))
    bloom = bloom.filter(ImageFilter.GaussianBlur(40))
    return Image.blend(img, Image.eval(img, lambda v: v), 0)


def main():
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument("--e", type=float, default=1.45, help="density exponent")
    ap.add_argument("--g", type=float, default=2.00, help="density gain")
    ap.add_argument("--skip", type=float, default=0.13)
    ap.add_argument("--edge", type=float, default=0.32)
    ap.add_argument("--ctone", type=float, default=0.86)
    ap.add_argument("--band", default="", help="lo,hi — compress every cell into this ink band")
    ap.add_argument("--ink", default="", help="lo,hi — override the ink band")
    ap.add_argument("--amin", type=float, default=0.42, help="alpha floor for thin glyphs")
    ap.add_argument("--out", default="data/preview.png")
    ap.add_argument("--size", default="1400x900")
    ap.add_argument("--fscale", type=float, default=1.00)
    ap.add_argument("--scurve", type=int, default=0)
    ap.add_argument("--lo", type=float, default=0.22)
    ap.add_argument("--hi", type=float, default=0.84)
    ap.add_argument("--mono", type=int, default=1)
    ap.add_argument("--ramp", default="ascii",
                    help="ascii | hearts | a literal ramp, characters separated by spaces")
    args = ap.parse_args()
    global W, H, INK_LO, INK_HI
    W, H = (int(v) for v in args.size.split("x"))
    if args.ink:
        INK_LO, INK_HI = (float(v) for v in args.ink.split(","))

    global RAMP
    if args.ramp == "ascii":
        RAMP = RAMP_ASCII
    elif args.ramp == "hearts":
        RAMP = RAMP_HEARTS
    else:
        RAMP = args.ramp.split()

    data = json.load(open("data/portrait.json"))
    cols, rows = data["cols"], data["rows"]
    bright, edge = data["bright"], data["edge"]

    img = Image.new("RGB", (W, H), (0, 0, 0))
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # layout — mirrors app.js
    pad_top = H * 0.055
    pad_bottom = H * 0.10
    pad_side = W * 0.09
    avail_w = W - pad_side * 2
    avail_h = H - pad_top - pad_bottom
    cell_h = min(avail_h / rows, avail_w / (cols * AR))
    cell_w = cell_h * AR
    font_px = max(6, round(cell_h * args.fscale))
    gw, gh = cols * cell_w, rows * cell_h
    ox, oy = (W - gw) / 2, pad_top + (avail_h - gh) / 2

    font = ImageFont.truetype("/usr/share/fonts/truetype/DejaVuSansMono/DejaVuSansMono.ttf", font_px)
    N = len(RAMP)

    for r in range(rows):
        cy = oy + r * cell_h + cell_h * 0.5
        for c in range(cols):
            br = bright[r][c] / 99.0
            if br < args.skip:
                continue
            ed = edge[r][c] / 99.0
            h1 = hash2(c, r, 7)
            h2 = hash2(c, r, 19)

            # mid-tones stay airy; edges and highlights carry the structure
            tone = br ** args.e
            if args.scurve:
                ts = max(0.0, min(1.0, (tone - args.lo) / max(1e-3, args.hi - args.lo)))
                ts = ts * ts * (3 - 2 * ts)      # smoothstep: real blacks, real whites
            else:
                ts = tone
            # same rule as the engine: the photograph ranks the cell, and the
            # rank is placed inside a fixed ink band
            rank = max(0.0, min(1.0, (ts - TONE_LO) / TONE_SPAN + ed * args.edge))
            dens = INK_LO + (INK_HI - INK_LO) * rank

            dv = dens + (h1 - 0.5) * 0.9 / len(RAMP)
            idx = min(len(RAMP) - 1, max(0, int(dv * len(RAMP) * 0.999)))
            glyph = RAMP[idx]

            d.text((ox + c * cell_w + cell_w * 0.5, cy), glyph, font=font,
                   fill=(255, 255, 255, 255), anchor="mm")

    img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")

    os.makedirs("data", exist_ok=True)
    img.save(args.out)
    print("✓ wrote %s  (%dx%d, cell %.1fpx, font %dpx)" % (args.out, W, H, cell_h, font_px))


if __name__ == "__main__":
    main()
