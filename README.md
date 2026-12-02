# for Anu ♡

A birthday present that is not a card and not a slideshow. Her photograph is
broken into a grid of light values, and the browser draws that grid back —
**eight thousand characters, one at a time**, each flying in from the dark,
until her face is standing there in white on black.

Then the languages arrive. Then the letter.

Plain HTML, CSS and canvas. No build step, no frameworks, no backend, no
network calls at runtime except the two Google Fonts. It is a folder of files,
so it lives on GitHub Pages for free.

```
index.html              the experience
make-portrait.html      run once: her photo → the portrait
assets/
  config.js             ← the only file you normally edit
  portrait.js           the baked portrait (numbers only — never the photo)
  app.js                the engine: baking, particles, scenes
  style.css             the look
tools/
  photo_to_ascii.py     command-line baker (same result as the HTML one)
  preview.py            renders a still PNG of what the canvas will draw
  check.py              pre-flight check
```

---

## 1 · Run it locally

No installation:

```bash
cd Love
python3 -m http.server 8080
# open http://localhost:8080
```

Opening `index.html` directly also works, but browsers block `file://` for some
audio autoplay — the local server avoids surprises.

---

## 2 · Put her face in

The page **never loads a photograph**. It loads a grid of numbers, and redraws
the photograph from them. Nothing about her face is stored as an image.

### The easy way — in the browser

1. Open `make-portrait.html` (double-click it).
2. Drop her photo onto the page. It is processed locally; nothing is uploaded.
3. Nudge the crop until her eyes sit on the upper third, and the top of her
   hair and her shoulders are both in frame.
4. Press **save**, and put the downloaded `portrait.js` into `assets/`.

### The command line

```bash
python3 -m venv .venv && .venv/bin/pip install pillow numpy

.venv/bin/python tools/photo_to_ascii.py her.jpg \
  --rows 96 --aspect 0.70 --crop 0.27,0.015,0.73,0.925 \
  --blur 1.1 --detail-radius 4 --local 2.6 --local-gain 2.1 \
  --anchor 1.35 --gamma 1.02 --contrast 1.3 --vignette 1.0 \
  --source-label "anuuu"

.venv/bin/python tools/preview.py            # a still PNG of the result
```

`--crop x0,y0,x1,y1` is in fractions of the photo. `--anchor` is the one that
matters: it centres her skin on mid-grey, and without it a softly lit face goes
uniformly white and the portrait turns into a blob.

**Keep the photograph out of the repository.** `data/` is in `.gitignore`; the
baker writes `assets/portrait.js`, and that file contains numbers and a label,
nothing else.

---

## 3 · Portrait resolution

The grid is baked, so resolution is a baking choice, not a runtime one.

| `--rows` | feel |
|---|---|
| 60–72 | chunky, poster-like, very legible on phones |
| **96** | the default — detailed enough for eyes, brows and lips |
| 120+ | almost photographic, heavy on a low-end phone |

The engine drops to **every other character** automatically when the viewport is
narrower than 640 px or shorter than 560 px — half the characters, twice the
size, same face. That's `stride` in `app.js`.

To change the character ramp, edit `assets/config.js`:

```js
texture: "ascii"   // · . : - ~ * + = % @ #     (default, ordered by ink)
texture: "type"    // · . : - = + * 8 B M W $ & O X # % @
texture: "hearts"  // hearts and blossoms
texture: "words"   // letters harvested from "I love you"
```

Tone mapping lives in two constants in `app.js` (`TONE_EXP`, `TONE_GAIN`) and is
mirrored in `tools/preview.py`, calibrated by rendering the same face thirty
ways and measuring the result against the photo.

---

## 4 · Change what it says

**The letter is in `assets/letter.js`.** It is a list of blocks, and the `k` on
each one is how it gets set:

```js
{ k: 'p',       text: "an ordinary paragraph" }
{ k: 'beat',    text: "a short line, larger and italic" }
{ k: 'big',     text: "a loud line" }
{ k: 'refrain', text: "the emotional centre — larger, italic, with a rose halo" }
{ k: 'litany',  items: ["one line", "another line"] }   // revealed one by one
{ k: 'final',   text: "the closing word, set in mono" }
```

Leave out `k` and it is a paragraph. It is about 2,400 words at the moment;
the timings are all driven by scrolling, so length costs nothing.

**The card and the small copy are in `assets/config.js`:**

```js
herName: "Anu",                       // HAPPY BIRTHDAY, ANU
greeting: "Anuuu, My loveee❤️",        // how the letter opens
finaleTitle: "Happy Birthday",
finaleSub: "Happy Birthday, my favourite person.",
forever: "Forever my favourite person.",
```

The scene timings (how long she looks at the portrait before the card arrives,
and before the letter) are the `later(showBirthday, 6200)` and
`later(showLetter, 5200)` lines in `app.js`.

The languages are the `PHRASES` array at the top of `app.js` — the ticker, the
phrases drifting in the dark parts of the portrait, and the ones orbiting her all
read from that one list.

---

## 5 · Music

The site ships silent, and stays silent until she taps **Open your surprise** —
music never autoplays, and the ♪ button only exists once there is a file.

**Putting the file in, without a terminal.** On GitHub, open the repo, switch the
branch selector to `arena/769b41d3-love` (that is the branch Pages publishes —
a file added to `main` will not appear on the site), open the `assets/music`
folder, then **Add file → Upload files**, drag the mp3 in, and commit.

Name it `song.mp3`. No spaces, no capitals — a path that does not match the file
exactly fails silently.

**Then point at it**, in `assets/config.js`:

```js
musicFile: "assets/music/song.mp3",
```

Uploading to the wrong branch is the one mistake that looks like the upload
worked. If you are unsure, say so and the file can be moved and wired up from
here.

Limits worth knowing: the GitHub web uploader caps a file at 25 MB, and the repo
should stay under 1 GB. A three-minute track at 128 kbps is roughly 3 MB, which
is also about as much as is kind to her phone over mobile data.

---

## 6 · Publish it

```bash
git add -A
git commit -m "for Anu"
git push
```

Then, on GitHub: **Settings → Pages → Source: Deploy from a branch →
Branch: `main` → `/ (root)` → Save.**

A minute later it is at `https://<your-username>.github.io/Love/`. All paths are
relative, and `.nojekyll` is present so nothing gets filtered.

---

## 7 · How it actually works

**Bake.** `photo_to_ascii.py` grayscales the photo, applies local contrast,
anchors her skin to mid-grey, then samples it into a grid. For each cell it
keeps two numbers: brightness and edge strength (Sobel, normalised to the 98th
percentile so one specular highlight can't crush the rest of her face). That's
`portrait.js` — 114 × 96 × 2 numbers.

**Draw.** For each cell, brightness becomes a density; density picks a glyph from
the ramp with a dither between neighbours; edges add the brows, the lash line,
the lips. Glyphs are drawn once into an offscreen canvas at the same size as the
cell, so they never smear into each other.

**Assemble.** Every character is given a launch time: mostly top-to-bottom, but
warped by a smooth noise field so the face arrives in organic clusters rather
than as a wipe. While in flight it is a one-pixel ember with an arc; on landing
it is written into the reveal surface — drawn exactly once, never redrawn.

**One ink.** Every character is `#ffffff` at full opacity, and the canvas is the
only thing on the page — no scrim, no scanlines, no grain, no vignette, no bloom,
no glow, no shadow.

**The band.** Brightness is ranked between `TONE_LO = 0.22` and
`TONE_LO + TONE_SPAN` (0.84) and that rank becomes a *density* between `INK_LO = 0.04` and
`INK_HI = 0.96`; the density then picks a glyph from the ramp, which is ordered
by measured ink coverage — `· . : - ~ * + = %`, lightest to densest — so a
brighter cell is always a denser character. The ramp deliberately stops at `%`:
the ceiling is enforced by which characters exist rather than by squeezing the
band, because squeezing it is what left the portrait looking like dots and
dashes. It is also what makes her face evenly lit — nothing can print solid.

**Read.** Scene 5 is a real reading surface. The section scrolls, and an
`IntersectionObserver` lights each block as it comes into view; a hairline at the
top of the screen shows how much is left. Nothing is timed, so the letter can be
any length.

**Reading light.** On every scroll frame — one `requestAnimationFrame`, reads then
writes — each block gets a `--focus` between 0.34 and 1 based on how far it is
from a focus line 40% down the screen. The block she is reading is at full
brightness; the rest of the letter falls back behind it, and long paragraphs stay
lit for their whole length because they straddle the line. Display lines (the
beats, the big lines, the refrain, the closing word) wipe up from the baseline
instead of fading, and the portrait drifts 52px across the whole letter for a
little depth. All of it is off under reduced motion.

**Live.** White hearts drift from the first frame — thicker while the invitation
is on screen (up to ~260 on a desktop, 110 on a phone), thinning to ~130 during the
portrait and ~150 over the letter. Some of them rise; about one in five drifts
*across* the screen instead, which is what makes the field feel like it is moving
through the page. A few are very large and very faint — bokeh, for depth.
Each one has its own lateral sway, size pulse and lifespan, and a few large faint
ones sit behind the rest for depth. Then: a heartbeat that scales the whole
portrait by less than half a percent, and the assembly's own particles.

**You.** Point at her and the characters part — a soft void opens and the glyphs
inside it step outward with a slight swirl, then settle back. Same white, same
opacity: they move, they never brighten.

**Performance.** One canvas, one requestAnimationFrame loop, zero DOM particles.
~8.3k glyphs baked once per resize; per frame it's a handful of `drawImage`
calls plus the ~300 glyphs inside the cursor's radius. Phones render half the
grid. `prefers-reduced-motion` skips the assembly, the scan band and the
interaction entirely.

---

## 8 · Checks

```bash
node --check assets/app.js      # syntax
node data/smoke.js              # full run against a stub DOM (dev only)
python3 tools/check.py          # is the portrait baked? is anything missing?
```

`tools/check.py` fails loudly if `portrait.js` still says `stand-in`, which is
what stops a placeholder face from ever being deployed by accident.

---

## 9 · If something looks wrong

| symptom | cause |
|---|---|
| Her face is a white blob | `--anchor` too high; lower it (1.0–1.3) |
| Her face is grey mush | `--rows` too low, or `--local-gain` too low |
| Horizontal streaks in the skin | `fontPx` is wider than the cell — keep `FONT_K = 1.00` |
| The portrait is tiny on a phone | raise the `padBottom`/`padSide` allowance in `layout()` |
| Fonts look plain | Google Fonts are blocked; the fallbacks are Georgia + system mono |
| Nothing but black | `assets/portrait.js` failed to load — check the console |
