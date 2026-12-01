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

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1400, 900
AR = 0.59
CELL_ASPECT_AR = AR

RAMP_ASCII = ['·', '.', ':', '-', '=', '+', '*', '#', '%', '@']
RAMP_HEARTS = ['·', '˙', '✧', '✦', '♡', '❀', '✿', '❁', '♥']
RAMP = RAMP_ASCII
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
    b = max(0.0, min(1.0, b))
    v = int(28 + 227 * (b ** 0.85))
    return (min(255, v + 6), v, min(255, v + 2))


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
    ap.add_argument("--edge", type=float, default=0.30)
    ap.add_argument("--ctone", type=float, default=0.86)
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
    global W, H
    W, H = (int(v) for v in args.size.split("x"))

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

    img = backdrop()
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
            dens = min(0.95, ts * args.g + ed * args.edge)

            dv = dens + (h1 - 0.5) * 0.9 / len(RAMP)
            idx = min(len(RAMP) - 1, max(0, int(dv * len(RAMP) * 0.999)))
            glyph = RAMP[idx]

            cb = max(0.0, min(1.0, 0.24 + tone * args.ctone + ed * 0.24))
            a = int(255 * max(0.0, min(1.0, args.amin + dens * (1.0 - args.amin))))
            d.text((ox + c * cell_w + cell_w * 0.5, cy), glyph, font=font,
                   fill=color_at(cb) + (a,), anchor="mm")

    # bloom pass — screen blend the blurred copies, then lay crisp glyphs back
    glow_small = layer.filter(ImageFilter.GaussianBlur(max(3, font_px * 0.55)))
    glow_big = layer.filter(ImageFilter.GaussianBlur(max(9, font_px * 2.0)))

    import numpy as np
    base = np.asarray(img.convert("RGB"), dtype=np.float32)

    for g, amt in ((glow_big, 0.55), (glow_small, 0.9)):
        a = np.asarray(g, dtype=np.float32)
        alpha = (a[:, :, 3:4] / 255.0) * amt
        base = 255.0 - (255.0 - base) * (255.0 - a[:, :, :3]) / 255.0
        base = np.asarray(img.convert("RGB"), dtype=np.float32) + a[:, :, :3] * alpha

    img = Image.fromarray(np.clip(base, 0, 255).astype("uint8"))
    img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")

    # vignette
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = (xx - W / 2) / (W * 0.72)
    ny = (yy - H / 2) / (H * 0.72)
    dist = np.hypot(nx, ny * 0.92) - 0.42
    v = np.clip(1.0 - np.clip(dist, 0, 1.4) * 1.15, 0, 1)
    v = np.clip(v, 0.0, 1.0)[:, :, None]
    arr = np.asarray(img, dtype=np.float32) * v + np.array([2, 2, 3], dtype=np.float32) * (1 - v)
    img = Image.fromarray(np.clip(arr, 0, 255).astype("uint8"))

    # ── warm halo behind the head + drifting love words ────────────
    import numpy as np
    halo = np.zeros((H, W), dtype=np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    hx, hy = ox + gw * 0.5, oy + gh * 0.42
    r = np.hypot((xx - hx) / (gw * 0.75), (yy - hy) / (gh * 0.9))
    halo = np.clip(1.0 - r, 0, 1) ** 2.2
    arr = np.asarray(img, dtype=np.float32)
    arr[..., 0] += halo * 18
    arr[..., 1] += halo * 18
    arr[..., 2] += halo * 22
    img = Image.fromarray(np.clip(arr, 0, 255).astype("uint8"))

    words = [("I love you", 0.30), ("Ti amo", 0.55), ("Je t'aime", 0.74),
             ("Te amo", 0.18), ("Main tumse pyaar karta hoon", 0.62),
             ("\u6211\u7231\u4f60", 0.86), ("Seni seviyorum", 0.42)]
    wl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wl)
    wf = ImageFont.truetype("/usr/share/fonts/truetype/DejaVuSansMono/DejaVuSansMono.ttf",
                            max(10, int(cell_h * 2.1)))
    for i, (txt, fy) in enumerate(words):
        wd.text((ox + gw * (0.02 + 0.1 * (i % 3)), oy + gh * fy), txt, font=wf,
                fill=(240, 240, 246, 20), anchor="lm")
    wl = wl.filter(ImageFilter.GaussianBlur(2))
    img = Image.alpha_composite(img.convert("RGBA"), wl).convert("RGB")

    os.makedirs("data", exist_ok=True)
    img.save(args.out)
    print("✓ wrote %s  (%dx%d, cell %.1fpx, font %dpx)" % (args.out, W, H, cell_h, font_px))


if __name__ == "__main__":
    main()
