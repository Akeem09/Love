#!/usr/bin/env python3
"""
make_placeholder.py — draws a stand-in portrait so the page runs before her
real photo is baked in. Purely a placeholder: throw it away.

    .venv/bin/python tools/make_placeholder.py
    .venv/bin/python tools/photo_to_ascii.py data/placeholder-face.png --preview
"""
import math
import os
import random

from PIL import Image, ImageChops, ImageDraw, ImageFilter

S = 3                                  # supersample
W, H = 800 * S, 1000 * S
CX = 400 * S

BG = (10, 6, 10)
HAIR = (34, 22, 26)
SKIN_LO = (214, 172, 158)
SKIN_HI = (248, 218, 200)
LIP = (168, 84, 100)


def px(v):
    return int(v * S)


def e(x0, y0, x1, y1):
    return [px(x0), px(y0), px(x1), px(y1)]


def blank(mode="RGB", color=(0, 0, 0)):
    return Image.new(mode, (W, H), color)


def soft(img, r):
    return img.filter(ImageFilter.GaussianBlur(r * S))


def main():
    random.seed(11)
    canvas = blank("RGB", BG)
    alpha = blank("L", 0)

    # ── backdrop: a warm bloom behind the head ─────────────────────
    bg = blank("RGB", BG)
    d = ImageDraw.Draw(bg)
    for i in range(26):
        k = i / 26
        d.ellipse(e(150 - 100 * k, 90 - 100 * k, 660 + 100 * k, 720 + 100 * k),
                  fill=(int(20 + 34 * (1 - k)), int(11 + 16 * (1 - k)), int(18 + 26 * (1 - k))))
    bg = soft(bg, 40)
    canvas = bg

    # ── shoulders and neck ────────────────────────────────────────
    sh = blank("RGBA", (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    d.ellipse(e(30, 800, 770, 1180), fill=(44, 26, 40, 255))
    d.ellipse(e(330, 700, 470, 840), fill=(186, 140, 130, 255))   # neck front
    canvas = Image.alpha_composite(canvas.convert("RGBA"), soft(sh, 3)).convert("RGB")

    # ── hair, back layer ─────────────────────────────────────────
    hair = blank("RGBA", (0, 0, 0, 0))
    d = ImageDraw.Draw(hair)
    d.ellipse(e(222, 120, 578, 640), fill=HAIR + (255,))
    d.ellipse(e(196, 240, 300, 620), fill=HAIR + (255,))
    d.ellipse(e(500, 240, 604, 620), fill=HAIR + (255,))
    d.ellipse(e(240, 92, 560, 300), fill=HAIR + (255,))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), soft(hair, 3)).convert("RGB")

    # ── face ─────────────────────────────────────────────────────
    face = blank("RGBA", (0, 0, 0, 0))
    d = ImageDraw.Draw(face)
    d.ellipse(e(258, 178, 542, 566), fill=SKIN_LO + (255,))
    d.polygon([tuple(map(px, p)) for p in
               [(268, 420), (532, 420), (500, 640), (462, 672),
                (338, 672), (300, 640)]], fill=SKIN_LO + (255,))
    d.ellipse(e(262, 560, 538, 690), fill=SKIN_LO + (255,))
    canvas = Image.alpha_composite(canvas.convert("RGBA"), soft(face, 2)).convert("RGB")

    # ── lighting map: multiply over everything ───────────────────
    light = blank("L", 176)
    d = ImageDraw.Draw(light)
    # broad key light from the upper left
    for i in range(14):
        k = i / 14
        d.ellipse(e(210 - 60 * k, 150 - 60 * k, 560 + 40 * k, 640 + 40 * k),
                  fill=int(176 + 58 * (1 - k)))
    # forehead, cheek and chin highlights
    d.ellipse(e(300, 210, 500, 330), fill=238)
    d.ellipse(e(276, 430, 372, 520), fill=232)
    d.ellipse(e(432, 430, 528, 520), fill=214)
    d.ellipse(e(352, 600, 452, 664), fill=226)
    # nose bridge + tip
    d.ellipse(e(376, 380, 428, 486), fill=236)
    # eye sockets recede
    d.ellipse(e(276, 348, 380, 428), fill=120)
    d.ellipse(e(422, 348, 526, 428), fill=112)
    # temples
    d.ellipse(e(252, 300, 300, 470), fill=126)
    d.ellipse(e(500, 300, 552, 470), fill=112)
    # under the nose, under the lip, under the jaw
    d.ellipse(e(360, 486, 444, 522), fill=118)
    d.ellipse(e(348, 556, 456, 600), fill=126)
    d.ellipse(e(300, 640, 504, 700), fill=104)
    d.ellipse(e(320, 690, 486, 790), fill=96)
    # hair shadow falling on the forehead
    d.ellipse(e(240, 130, 570, 250), fill=104)
    # rim light down the right edge
    d.ellipse(e(520, 200, 570, 620), fill=206)
    light = soft(light, 26)

    canvas = ImageChops.multiply(canvas, Image.merge("RGB", (light, light, light)))

    # ── a little coloured warmth on the lit side ─────────────────
    warm = blank("RGB", (255, 226, 212))          # warm highlights
    cool = blank("RGB", (226, 200, 222))          # rose-tinted shadows
    canvas = Image.blend(canvas, ImageChops.multiply(canvas, warm), 0.42)
    shadows = light.point(lambda v: max(0, 176 - v) * 2)
    canvas = Image.composite(ImageChops.multiply(canvas, cool), canvas, shadows)

    # ── features ─────────────────────────────────────────────────
    feat = blank("RGBA", (0, 0, 0, 0))
    d = ImageDraw.Draw(feat)

    for ex, tilt in ((322, 1), (478, -1)):
        # brow
        d.arc(e(ex - 56, 300, ex + 56, 372), 202, 338, fill=(46, 26, 26, 255), width=px(9))
        # eyelid crease
        d.arc(e(ex - 50, 344, ex + 50, 392), 196, 344, fill=(120, 76, 72, 200), width=px(3))
        # eye white
        d.ellipse(e(ex - 40, 364, ex + 40, 402), fill=(247, 240, 236, 255))
        # iris + pupil + catchlight
        d.ellipse(e(ex - 17, 362, ex + 17, 400), fill=(74, 48, 44, 255))
        d.ellipse(e(ex - 8, 372, ex + 8, 394), fill=(16, 9, 11, 255))
        d.ellipse(e(ex - 12, 368, ex - 3, 379), fill=(255, 255, 255, 240))
        # lashes on the upper lid
        d.arc(e(ex - 46, 358, ex + 46, 404), 190, 350, fill=(28, 15, 17, 255), width=px(6))
        # lower lid shadow
        d.arc(e(ex - 40, 372, ex + 40, 412), 18, 162, fill=(150, 104, 98, 170), width=px(3))

    # nose: nostrils + tip shade
    d.ellipse(e(378, 462, 396, 480), fill=(120, 74, 72, 190))
    d.ellipse(e(404, 462, 422, 480), fill=(120, 74, 72, 190))
    d.ellipse(e(374, 452, 426, 470), fill=(158, 104, 98, 120))

    # lips
    d.ellipse(e(348, 528, 452, 556), fill=(150, 74, 92, 255))     # upper
    d.ellipse(e(350, 540, 450, 576), fill=LIP + (255,))           # lower
    d.ellipse(e(362, 540, 438, 556), fill=(96, 44, 58, 220))      # opening
    d.ellipse(e(388, 546, 412, 554), fill=(255, 220, 214, 120))   # highlight
    d.ellipse(e(348, 566, 452, 586), fill=(150, 88, 100, 90))     # chin crease

    feat = soft(feat, 1.1)
    canvas = Image.alpha_composite(canvas.convert("RGBA"), feat).convert("RGB")

    # ── hair falling in front + shine ────────────────────────────
    front = blank("RGBA", (0, 0, 0, 0))
    d = ImageDraw.Draw(front)
    d.polygon([tuple(map(px, p)) for p in
               [(230, 140), (296, 132), (272, 470), (238, 430)]], fill=HAIR + (255,))
    d.polygon([tuple(map(px, p)) for p in
               [(570, 140), (504, 132), (528, 470), (562, 430)]], fill=HAIR + (255,))
    d.ellipse(e(236, 108, 564, 268), fill=HAIR + (255,))
    d.ellipse(e(286, 128, 470, 186), fill=(104, 66, 70, 90))
    front = soft(front, 2.4)
    canvas = Image.alpha_composite(canvas.convert("RGBA"), front).convert("RGB")

    # ── bloom over the highlights + grain ────────────────────────
    bright = canvas.convert("L").point(lambda v: max(0, v - 208) * 3)
    bloom = Image.merge("RGB", (bright, bright.point(lambda v: v * 0.8), bright.point(lambda v: v * 0.75)))
    canvas = ImageChops.add(canvas, soft(bloom, 10))

    noise = Image.effect_noise((W, H), 16).convert("L")
    canvas = Image.blend(canvas, Image.merge("RGB", (noise, noise, noise)), 0.045)

    os.makedirs("data", exist_ok=True)
    out = "data/placeholder-face.png"
    canvas.resize((W // S, H // S), Image.LANCZOS).save(out)
    print("✓ wrote", out)


if __name__ == "__main__":
    main()
