# for you ♥

A birthday page. Her face, re-drawn out of hearts and sparkles, saying *I love you*
in fifty languages — while petals drift, the portrait breathes with a heartbeat,
a letter types itself out, and the whole thing ends in confetti and **Happy Birthday**.

Plain HTML, CSS and canvas. No build step, no libraries, no backend.
It is a folder of files, so it can live on GitHub Pages for free.

```
index.html              the gift
make-portrait.html      ← you run this once: her photo → the portrait
assets/
  config.js             ← you edit this: her name, the letter, the song
  portrait.js           the baked portrait (numbers only, no photograph)
  app.js                the engine
  style.css             the evening dress
tools/                  optional command-line versions of the same thing
```

---

## 1 · Put her face in

The page never loads a photograph — it draws a **grid of numbers** that the
browser rebuilds out of hearts. Two ways to produce that grid. Pick one.

### The easy way (no installation)

1. Open **`make-portrait.html`** in your browser — double-click it, or visit
   `https://<your-username>.github.io/<repo>/make-portrait.html`.
2. Drop her photo on it. Front-facing, evenly lit, roughly head-and-shoulders.
3. Drag **zoom** until her face fills the frame, then trim **brightness** and
   **vignette** until the background melts into black.
4. Click **download portrait.js** and put that file in `assets/`, replacing
   the one that is there.

Nothing is uploaded. The photo is read by your own browser and thrown away;
the downloaded file contains only brightness values.

### The precise way (Python, better tonality control)

```bash
python3 -m venv .venv
.venv/bin/pip install pillow numpy

.venv/bin/python tools/photo_to_ascii.py her.jpg \
    --rows 68 --aspect 0.82 --zoom 1.45 --focus-y 0.42 --preview
```

Add `--preview` to print the portrait as text in your terminal, so you can
dial it in before you commit. Useful flags:

| flag | what it does |
| --- | --- |
| `--rows` | detail. 60–75 is the sweet spot; 90 gets fragile |
| `--zoom`, `--focus-y` | how tightly to frame her face |
| `--crop x0,y0,x1,y1` | manual crop in fractions, if framing is stubborn |
| `--gamma`, `--contrast` | brightness and the S-curve |
| `--local-gain` | local contrast — raise it if her face looks flat |
| `--anchor` | centres her skin on mid-grey; the fix for a soft, evenly-lit selfie |
| `--detail-radius` | scale of the local contrast — larger means structure, not skin texture |
| `--vignette` | how hard the edges fall into darkness |
| `--flip` | mirror, sometimes better |

`tools/preview.py` renders a still PNG of the final look (`data/preview.png`)
so you can see the hearts before opening the site.

> **Before you send the link:** run `python3 tools/check.py`. It refuses to
> pass while the stand-in face is still in place, or the song is missing.
> While the stand-in is loaded, the page shows a small amber "stand-in face"
> pill — it disappears on its own once her photo is baked in.

---

## 2 · Make it hers

Everything you need to change is in **`assets/config.js`**:

```js
herName: "Aarohi",                     // the finale says "Happy Birthday, Aarohi"

letter: [                              // typed under the portrait
  "every language has a way of saying it,",
  "and every one of them is about you.",
  "I love you — in all of them, always.",
  "happy birthday, my favourite person. ♥",
],

finaleTitle: "Happy Birthday",
finaleLine:  "one more year of you in the world — the best news there is.",

musicFile: "assets/song.mp3",          // drop her favourite song in assets/
texture: "both",                       // hearts + drifting love words
palette: "midnight",                   // or "dusk" / "blush"
```

**Music.** Put an `.mp3` in `assets/` and write its path in `musicFile`.
Keep it under ~15 MB (GitHub Pages is fine with it, mobile data is not).
It starts when she taps *open it* — browsers require that tap, which is why
the page opens on a gate. Leave `musicFile` empty and the ♪ button hides itself.

**Texture.** `"ascii"` (default) is the classic character ramp — `· . : - = + * #
% @` — white on black, the way terminal portraits look. `"hearts"` builds her
face from hearts and symbols instead. `"words"` builds it from actual letters
taken from every language: striking, but harder to read at a glance.

**Palette.** `"mono"` is pure white on black. `"frost"` adds the faintest cool
tint. (Earlier colour palettes are gone — this page is monochrome.)

---

## 3 · Put it online (GitHub Pages)

```bash
git add -A
git commit -m "for her birthday"
git push
```

Then on GitHub, four clicks:

1. **Settings** (top of the repo, not your account settings)
2. **Pages** in the left sidebar
3. Under *Build and deployment → Source*, choose **Deploy from a branch**
4. Branch **`main`**, folder **`/ (root)`** → **Save**

The first build takes a minute or two. It then lives at:

```
https://akeem09.github.io/Love/
```

Every later `git push` to `main` republishes it automatically — no CI needed.
The first visit can 404 for a minute while GitHub builds; that is normal.

Notes:

* **The repo has to be public** for Pages on a free account. That means the
  page (and the ASCII portrait) is public at that URL too — anyone with the
  link can see it, but nobody will find it. If you want it private, GitHub
  Pages on a private repo needs a paid plan; alternatively deploy to Netlify
  or Vercel and keep the repo private.
* The photo itself is **not** in the repo — only the numbers. Keep `data/`
  out of git (it already is).
* `.nojekyll` is included so GitHub serves the files as-is.
* On a phone, **Add to Home Screen** gives her a full-screen app with the
  heart icon.
* The URL is long and ugly. Either send it as is, or buy a cheap domain and
  point it at Pages — a link with her name in it is half the gift. If you want
  a short link, use a shortener, but you lose the nice preview card.

---

## 4 · What she will see

1. A dark gate: *something made for you · a birthday gift · headphones on*.
   She taps **open it** (this is what lets the music start).
2. Her face is printed, row by row, under a bright scanning head — the way an
   old terminal would draw it.
3. The portrait settles into a slow heartbeat. Every few seconds a band of
   light redraws her top to bottom, like a CRT refreshing; single characters
   flare and fade; sparks rise; *I love you* drifts across her face in fifty
   languages while the ticker above names them one by one.
4. A letter types itself out beneath her.
5. Confetti hearts fall, the light swells, and **Happy Birthday, her name**
   blooms in letter by letter.
6. Anywhere she touches, hearts scatter. ♪ toggles the song, ↺ watches it again.

---

## 5 · If something looks wrong

| symptom | fix |
| --- | --- |
| her face is a bright blob | lower `--gamma` toward 1.2, raise `--vignette` |
| her face is too dark | `--gamma 0.8`, lower `--vignette` |
| features are mushy | raise `--rows` to 74, raise `--contrast` |
| background is busy | raise `--vignette`, or crop tighter with `--zoom` |
| the portrait sits too low | raise `--focus-y`, e.g. `0.38` |
| music does not start | check the path in `musicFile`; iOS also needs the tap |
| everything is a stripe | that was a bug, long fixed — make sure `fontPx` in `app.js` stays above `cellH` |

Tested in current Chrome, Safari and Firefox, desktop and mobile. It respects
`prefers-reduced-motion` (particles calm down, nothing spins).

---

Made for one person. If you borrow it, borrow it for someone.
