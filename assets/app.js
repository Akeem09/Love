/* ═══════════════════════════════════════════════════════════════════════
   for Anu ♡ — the engine

   Her photograph is never loaded by this page. It was baked, once, into a
   grid of brightness + edge numbers (assets/portrait.js); everything you
   see below is those numbers turned back into characters, by hand, on a
   canvas.

   The portrait is one ink. Every character is #ffffff at full opacity, and
   the only thing that varies is which glyph was chosen — no palette, no
   gradients, no bloom, no glow, no shadows, nothing drawn on top of her.

   layers:
     1 · the portrait        — white glyphs, density follows light
     2 · love, in languages  — the ticker above, the words that orbit her
     3 · hearts              — a few, white, drifting upward
     4 · particles           — the assembly itself

   no libraries. no build step. no network. just maths and type.
   ═══════════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const CFG = window.LOVE_CONFIG || {};
  const P = window.PORTRAIT;

  /* ── every language, said once ─────────────────────────────────────
     The ticker and the phrases that orbit her in scene 3 read from
     here. Nothing from this list is ever drawn on top of her face.     */
  const PHRASES = [
    { t: 'I love you', n: 'English' },
    { t: "Je t'aime", n: 'French' },
    { t: 'Te amo', n: 'Spanish' },
    { t: 'Ti amo', n: 'Italian' },
    { t: 'Ich liebe dich', n: 'German' },
    { t: 'Eu te amo', n: 'Portuguese' },
    { t: 'Seni seviyorum', n: 'Turkish' },
    { t: 'ఐ లవ్ యూ', n: 'Telugu' },
    { t: 'నేను నిన్ను ప్రేమిస్తున్నాను', n: 'Telugu' },
    { t: 'मैं तुमसे प्यार करता हूँ', n: 'Hindi' },
    { t: 'আমি তোমাকে ভালোবাসি', n: 'Bengali' },
    { t: 'میں تم سے پیار کرتا ہوں', n: 'Urdu' },
    { t: 'أحبك', n: 'Arabic' },
    { t: 'אני אוהב אותך', n: 'Hebrew' },
    { t: 'Я тебя люблю', n: 'Russian' },
    { t: "Σ' αγαπώ", n: 'Greek' },
    { t: '愛してる', n: 'Japanese' },
    { t: '사랑해', n: 'Korean' },
    { t: '我爱你', n: 'Mandarin' },
    { t: 'ฉันรักคุณ', n: 'Thai' },
    { t: 'Anh yêu em', n: 'Vietnamese' },
    { t: 'Aku cinta kamu', n: 'Indonesian' },
    { t: 'Mahal kita', n: 'Filipino' },
    { t: 'Nakupenda', n: 'Swahili' },
    { t: 'Ik hou van jou', n: 'Dutch' },
    { t: 'Jag älskar dig', n: 'Swedish' },
    { t: 'Jeg elsker deg', n: 'Norwegian' },
    { t: 'Miluji tě', n: 'Czech' },
    { t: 'Kocham cię', n: 'Polish' },
    { t: 'Szeretlek', n: 'Hungarian' },
    { t: 'Volim te', n: 'Croatian' },
    { t: 'Te iubesc', n: 'Romanian' },
    { t: 'Të dua', n: 'Albanian' },
    { t: 'Ma armastan sind', n: 'Estonian' },
    { t: 'Aš tave myliu', n: 'Lithuanian' },
    { t: 'Es mīlu tevi', n: 'Latvian' },
    { t: 'Mina rakastan sinua', n: 'Finnish' },
    { t: 'Aloha au ia ʻoe', n: 'Hawaiian' },
    { t: 'Obicham te', n: 'Bulgarian' },
    { t: 'Ke a u rata', n: 'Sesotho' },
  ];

  /* ── one ink, and only one ──────────────────────────────────────────
     Every character on the canvas is this exact white at this exact
     opacity. Tone comes from which glyph is drawn and nothing else —
     no palette, no ramp of greys, no per-region shading.              */
  const INK = '#ffffff';
  const INK_ALPHA = 1;

  /* ── glyph ramps ───────────────────────────────────────────────────── */
  // ordered strictly by measured ink coverage, and deliberately *stopped* at
  // '%': a portrait built from these characters can never print a solid white
  // block, which is what used to make her forehead look lit from inside.
  const RAMP_ASCII  = ['·', '.', ':', '-', '~', '*', '+', '=', '%'];
  const RAMP_TYPE   = ['·', '.', ':', '-', '*', '+', '=', 'X', 'W', '&', '$', '@', 'B', '#'];
  const RAMP_HEARTS = ['·', '˙', '✧', '✦', '♡', '❀', '✿', '❁', '♥'];
  const RAMP_WORDS  = ['·', '.', '·', 'i', 'l', 'o', 'v', 'e', 'y', '♥'];

  const TEXTURE = CFG.texture || 'ascii';
  const RAMP = TEXTURE === 'words'  ? RAMP_WORDS
    : TEXTURE === 'hearts' ? RAMP_HEARTS
    : TEXTURE === 'type'   ? RAMP_TYPE
    : RAMP_ASCII;

  const MONO = '"Space Mono", ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "DejaVu Sans Mono", monospace';
  const SERIF = '"Cormorant Garamond", Georgia, serif';

  /* ── tuning ────────────────────────────────────────────────────────
     Calibrated by rendering this same face ~30 ways and measuring the
     result against the photograph. See tools/preview.py.              */
  const AR = 0.59;          // advance width ÷ font size for a mono face
  const SKIP = 0.13;        // darker than this, a cell stays empty

  /* ── the ink band ───────────────────────────────────────────────────
     No character is ever brighter than another: they are all #ffffff at
     full opacity, and their *weight* is confined to this band. The
     photograph does not set how bright a cell prints — it only ranks one
     glyph against another inside the band, so a cheek can never print
     heavier than the ceiling and the forehead can never become a solid
     white block. That ceiling is what removes the highlighted look.   */
  const INK_LO = 0.04;      // lightest character the portrait may use
  const INK_HI = 0.96;      // heaviest — '=', just under the solid end
  const TONE_EXP = 1.45;    // how the photograph is ranked, not how it prints
  const TONE_LO = 0.22;     // below this value a cell sits at the floor
  const TONE_SPAN = 0.62;   // …and by here it has reached the ceiling
  const EDGE_GAIN = 0.32;   // edges carry the eyes, brows, lips, jaw
  const FONT_K = 1.00;      // glyph advance == cell width: no smearing

  /* ── dom ───────────────────────────────────────────────────────────── */
  const $ = id => document.getElementById(id);
  const canvas = $('stage');
  const ctx = canvas.getContext('2d', { alpha: true });
  const intro = $('intro');
  const enterBtn = $('enterBtn');
  const orbit = $('orbit');
  const finale = $('finale');
  const finaleTitle = $('finaleTitle');
  const finaleSub = $('finaleSub');
  const letterBlock = $('letterBlock');
  const letterGreeting = $('letterGreeting');
  const letterBody = $('letterBody');
  const letterSignoff = $('letterSignoff');
  const letterEnd = $('letterEnd');
  const forever = $('forever');
  const readBar = $('readBar');
  const scrollCue = $('scrollCue');
  const againBtn = $('againBtn');
  const musicBtn = $('musicBtn');
  const replayBtn = $('replayBtn');
  const hint = $('hint');
  const song = $('song');
  const ticker = $('ticker');
  const tickerWord = $('tickerWord');
  const tickerLang = $('tickerLang');

  /* ── state ─────────────────────────────────────────────────────────── */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  let W = 0, H = 0, DPR = 1;
  let cellH = 0, cellW = 0, fontPx = 0, gw = 0, gh = 0, ox = 0, oy = 0;
  let stride = 1, gcols = 0, grows = 0;
  let base = null, revealCv = null, revealCtx = null;
  let baseDPR = 1;
  let cells = [], cellMap = null, arrivedCount = 0;

  let started = false, startedAt = 0, revealed = false;
  let phase = 'intro';        // intro → reveal → phrases → birthday → letter → forever
  let lastT = 0;
  let timers = [];

  const pointer = { x: -9e9, y: -9e9, inside: false, alive: 0, sx: 0, sy: 0 };
  const particles = [];
  let orbitEls = [];

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;

  function hash2(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967296;
  }

  /* smooth value noise on the character grid — used to stagger arrivals */
  function fnoise(c, r, n, seed) {
    const fx = c / n, fy = r / n;
    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    let tx = fx - x0, ty = fy - y0;
    tx = tx * tx * (3 - 2 * tx);
    ty = ty * ty * (3 - 2 * ty);
    const a = hash2(x0, y0, seed), b = hash2(x0 + 1, y0, seed);
    const c2 = hash2(x0, y0 + 1, seed), d2 = hash2(x0 + 1, y0 + 1, seed);
    return lerp(lerp(a, b, tx), lerp(c2, d2, tx), ty);
  }
  const fieldAt = (c, r) => 0.62 * fnoise(c, r, 9, 31) + 0.38 * fnoise(c, r, 4, 47);

  /* every character is drawn with exactly these two values */

  /* ── layout ────────────────────────────────────────────────────────── */
  function layout() {
    // sharpness matters more than the last few megapixels: match the screen,
    // otherwise every glyph is resampled and the portrait turns to mush
    DPR = Math.min(3, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    if (!P || !P.bright) return;

    // small screens get every other cell — fewer, larger, legible characters
    stride = (W < 640 || H < 560) ? 2 : 1;
    gcols = Math.ceil(P.cols / stride);
    grows = Math.ceil(P.rows / stride);

    // room for the ticker above and the controls below; the portrait owns the rest
    const padTop = H * (W < 640 ? 0.075 : 0.055);
    const padBottom = H * (W < 640 ? 0.15 : 0.10);
    const padSide = W * (W < 640 ? 0.04 : 0.09);
    const availW = Math.max(120, W - padSide * 2);
    const availH = Math.max(120, H - padTop - padBottom);

    cellH = Math.min(availH / grows, availW / (gcols * AR));
    cellH = Math.max(cellH, 3);
    cellW = cellH * AR;
    fontPx = cellH * FONT_K;

    gw = gcols * cellW;
    gh = grows * cellH;
    ox = (W - gw) / 2;
    oy = padTop + (availH - gh) / 2;

    buildBase();
    layoutOrbit();
  }

  /* ── bake every character once ─────────────────────────────────────── */
  function buildBase() {
    const t0 = performance.now();
    baseDPR = Math.min(DPR, 3);
    base = document.createElement('canvas');
    base.width = Math.max(1, Math.ceil(gw * baseDPR));
    base.height = Math.max(1, Math.ceil(gh * baseDPR));
    const b = base.getContext('2d');
    b.setTransform(baseDPR, 0, 0, baseDPR, 0, 0);
    b.textAlign = 'center';
    b.textBaseline = 'middle';
    b.font = `${fontPx.toFixed(2)}px ${MONO}`;

    // the reveal accumulates into its own surface: each glyph is drawn
    // exactly once, the frame after its particle lands
    revealCv = document.createElement('canvas');
    revealCv.width = base.width;
    revealCv.height = base.height;
    revealCtx = revealCv.getContext('2d');
    revealCtx.setTransform(baseDPR, 0, 0, baseDPR, 0, 0);
    revealCtx.textAlign = 'center';
    revealCtx.textBaseline = 'middle';
    revealCtx.font = `${fontPx.toFixed(2)}px ${MONO}`;

    cells = [];
    cellMap = new Array(gcols * grows);
    arrivedCount = 0;

    const N = RAMP.length;

    for (let gr = 0; gr < grows; gr++) {
      const r0 = gr * stride;
      const cy = gr * cellH + cellH * 0.5;

      for (let gc = 0; gc < gcols; gc++) {
        const c0 = gc * stride;

        // average the block (mobile stride) so tone survives the downsample
        let br = 0, ed = 0, n = 0;
        for (let dr = 0; dr < stride; dr++) {
          const row = P.bright[r0 + dr] || [];
          const erow = P.edge ? (P.edge[r0 + dr] || []) : [];
          for (let dc = 0; dc < stride; dc++) {
            br += (row[c0 + dc] || 0) / 100;
            ed += (erow[c0 + dc] || 0) / 100;
            n++;
          }
        }
        br /= n; ed /= n;
        if (br < SKIP) continue;

        // rank the cell, then place it in the band — never outside it
        const tone = Math.pow(br, TONE_EXP);
        const rank = clamp((tone - TONE_LO) / TONE_SPAN + ed * EDGE_GAIN, 0, 1);
        const dens = INK_LO + (INK_HI - INK_LO) * rank;

        const h1 = hash2(c0, r0, 7);
        const hv = dens + (h1 - 0.5) * 0.9 / N;      // dither between neighbours
        const idx = clamp(Math.floor(hv * N * 0.999), 0, N - 1);
        const glyph = RAMP[idx];

        b.globalAlpha = INK_ALPHA;
        b.fillStyle = INK;
        b.fillText(glyph, gc * cellW + cellW * 0.5, cy);

        // when does this one arrive, and from where?
        const h2 = hash2(c0, r0, 23);
        const h3 = hash2(c0, r0, 41);
        const delay01 = clamp(0.52 * (gr / grows) + 0.48 * fieldAt(gc, gr) + (h3 - 0.5) * 0.12, 0, 1);

        const cell = {
          gc, gr, glyph,
          color: INK,
          alpha: INK_ALPHA,
          delay: delay01,
          dur: 0.55 + h2 * 0.45,
          angle: h1 * TAU,
          dist: 0.42 + h2 * 0.85,
          arc: (h3 - 0.5) * 0.55,
          arrived: false,
        };
        cellMap[gr * gcols + gc] = cells.length;
        cells.push(cell);
      }
    }
    b.globalAlpha = 1;

    console.debug(`[portrait] ${gcols}×${grows} cells (stride ${stride}), ${cells.length} characters, ${(performance.now() - t0).toFixed(0)}ms`);
  }

  /* layer 2 — love in other languages lives outside the portrait now:
     the ticker above her, and the phrases that orbit her in scene 3.
     Nothing is ever drawn on top of the characters. */

  /* ── scene 3 — phrases orbiting her, in the page ────────────────────── */
  const ORBIT_KEYS = ['I love you', 'Je t\'aime', 'Te amo', 'నేను నిన్ను ప్రేమిస్తున్నాను',
    '愛してる', 'मैं तुमसे प्यार करता हूँ', '사랑해', 'أحبك', 'Ti amo', 'Seni seviyorum'];

  function buildOrbit() {
    if (orbitEls.length) return;
    ORBIT_KEYS.forEach(text => {
      const el = document.createElement('span');
      el.className = 'orbit-phrase';
      el.textContent = text;
      orbit.appendChild(el);
      orbitEls.push(el);
    });
  }

  function layoutOrbit() {
    buildOrbit();
    const pad = 16;
    const marginL = ox;
    const marginR = W - (ox + gw);
    const band = Math.max(marginL, marginR);

    // no room beside her (phones, narrow windows): the ticker still carries
    // the languages, so nothing is lost by letting her have the whole screen
    if (band < 130) {
      orbitEls.forEach(el => { el.style.display = 'none'; });
      return;
    }

    let n = 0;
    orbitEls.forEach((el, i) => {
      // measure it visible, or a phrase hidden at one width stays hidden forever
      el.style.display = '';
      const w = (el.getBoundingClientRect && el.getBoundingClientRect().width)
        || el.textContent.length * 8;
      const side = i % 2 === 0 ? 'left' : 'right';
      const room = side === 'left' ? marginL : marginR;

      // a phrase that cannot fit its margin is not shown — it would otherwise
      // run off the edge of the screen or across her face
      if (w + pad * 2 > room) {
        el.style.display = 'none';
        return;
      }
      const k = Math.floor(n / 2);
      const rows = 4;
      const t = 0.16 + (k % rows) * 0.22;
      const y = clamp(oy + gh * t, H * 0.10, H * 0.90);
      n++;
      const x = side === 'left'
        ? room - pad - w / 2                    // flush to the portrait edge
        : ox + gw + pad + w / 2;
      el.style.left = clamp(x, w / 2 + pad, W - w / 2 - pad) + 'px';
      el.style.top = y + 'px';
    });
  }

  /* ── layer 4 — hearts and sparks ───────────────────────────────────── */
  const HEART_GLYPHS = ['♥', '♡', '✦', '✧', '·'];
  const heartColor = () => INK;

  /* Hearts are the one thing moving from the very first frame — before she
     clicks anything, the intro should already be breathing. They arrive
     thicker while the invitation is on screen, then thin out to a drift so
     the portrait stays the subject. */
  function makeHeart(opts) {
    const big = !!(opts && opts.big);
    const huge = !!(opts && opts.huge);
    const base = Math.max(9, cellH * 1.4);
    return {
      x: (opts && opts.x != null) ? opts.x : rand(0, W),
      y: (opts && opts.y != null) ? opts.y : H + rand(10, 60),
      vx: (opts && opts.vx != null) ? opts.vx : rand(-9, 9),
      vy: (opts && opts.vy != null) ? opts.vy
        : huge ? rand(-13, -5)
        : big ? rand(-30, -10)
        : rand(-46, -14),
      size: huge ? rand(4.2, 7.4) * base
        : big ? rand(1.9, 3.6) * base
        : rand(0.6, 1.7) * base,
      glyph: huge ? '♡'
        : big ? (Math.random() < 0.5 ? '♥' : '♡')
        : ['♥', '♡', '✦', '✧'][Math.floor(Math.random() * 4)],
      color: INK,
      alpha: huge ? rand(0.03, 0.07)
        : big ? rand(0.08, 0.18)
        : rand(0.22, 0.62),
      rot: rand(-0.25, 0.25),
      vr: rand(-0.3, 0.3),
      // a slow lateral sway and a slow size pulse — this is what makes it
      // feel alive rather than like things on rails
      sway: huge ? rand(20, 46) : rand(6, 26),
      swayF: rand(0.3, 1.05),
      swayP: rand(0, TAU),
      pulseF: rand(0.6, 1.9),
      pulseA: huge ? rand(0.02, 0.05)
        : big ? rand(0.03, 0.09)
        : rand(0.08, 0.20),
      life: 0,
      ttl: huge ? rand(30, 55)
        : big ? rand(18, 34)
        : rand(9, 21),
      kind: 'ambient',
    };
  }

  /* some hearts don't rise — they drift across the screen, left to right or
     right to left, at a height of their own choosing. This is what makes the
     field feel like it is moving through the page rather than out of it. */
  function makeFlowHeart() {
    const dir = Math.random() < 0.5 ? 1 : -1;
    const speed = rand(26, 64);
    const h = makeHeart({
      x: dir > 0 ? -26 : W + 26,
      y: rand(H * 0.04, H * 0.96),
      vx: dir * speed,
      vy: rand(-6, 2),
      big: Math.random() < 0.28,
    });
    h.kind = 'flow';
    h.ttl = Math.min(44, (W + 60) / speed * rand(0.85, 1.1));
    h.sway = rand(2, 10);
    h.rot = rand(-0.2, 0.2);
    return h;
  }

  function countHuge() {
    let n = 0;
    for (const p of particles) if (p.glyph === '♡' && p.size > 30) n++;
    return n;
  }

  /* The whole page is a heart field. It is thickest while the invitation is on
     screen, a little thinner once the portrait takes over — and thinner again
     over the letter, where the words have to win. */
  function spawnAmbient(dt) {
    if (reduceMotion) return;
    const intro = !started;
    const letter = document.body.classList.contains('scene-5');
    const cap = coarse
      ? (intro ? 110 : letter ? 74 : 66)
      : (intro ? 260 : letter ? 150 : 132);
    const rate = intro ? (coarse ? 12 : 26) : (coarse ? 3.4 : 6.6);
    const want = Math.min(4, 1 + Math.floor(dt * rate));   // catch up on slow frames
    const room = particles.length < cap;
    if (!room) return;
    for (let i = 0; i < want; i++) {
      if (particles.length >= cap) break;
      if (Math.random() > dt * rate / want) continue;
      const r = Math.random();
      if (r > 0.80) { particles.push(makeFlowHeart()); continue; }
      const huge = r < 0.06 && countHuge() < (coarse ? 5 : 11);
      particles.push(makeHeart({ huge, big: !huge && r < 0.30 }));
    }
  }

  /* the page opens already full of hearts — seeded across the whole screen so
     the first frame is alive rather than empty at the top */
  function welcomeHearts() {
    if (reduceMotion) return;
    const n = coarse ? 48 : 104;
    for (let i = 0; i < n; i++) {
      const h = makeHeart({
        x: rand(0, W),
        y: rand(-H * 0.1, H * 1.02),
        vx: rand(-26, 26),
        vy: rand(-62, -12),
        huge: i < (coarse ? 3 : 7),
        big: Math.random() < 0.2,
      });
      h.life = rand(0, 2.4);          // staggered, so they don't all pulse together
      h.alpha *= rand(0.6, 1);
      particles.push(h);
    }
    for (let i = 0; i < (coarse ? 6 : 14); i++) {
      const f = makeFlowHeart();
      f.x = rand(0, W);
      f.life = rand(0, f.ttl * 0.5);
      particles.push(f);
    }
  }

  function spawnTrail(x, y, n = 1, power = 1) {
    if (reduceMotion) return;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const sp = rand(10, 60) * power;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp * 0.55,
        vy: Math.sin(a) * sp - 14,
        size: rand(0.4, 1) * Math.max(10, cellH * 1.5),
        glyph: HEART_GLYPHS[Math.floor(rand(0, 4))],
        color: Math.random() < 0.4 ? heartColor() : '#ffffff',
        alpha: rand(0.3, 0.9),
        rot: rand(-0.4, 0.4),
        vr: rand(-2.2, 2.2),
        life: 0,
        ttl: rand(0.9, 2.2),
        kind: 'trail',
      });
    }
    if (particles.length > 380) particles.splice(0, particles.length - 380);
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life > p.ttl || p.y < -90) { particles.splice(i, 1); continue; }
      p.vy += (p.kind === 'trail' ? 22 : p.kind === 'flow' ? 0 : -2.5) * dt;
      p.vx *= (1 - 1.05 * dt);
      p.x += p.vx * dt;
      if (p.sway) p.x += Math.sin(p.life * p.swayF + p.swayP) * p.sway * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.kind === 'fall') { p.vy += 30 * dt; p.vx += Math.sin(p.life * 2.1 + p.seed) * 22 * dt; }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const k = p.life / p.ttl;
      let a = p.alpha;
      if (p.kind === 'ambient' || p.kind === 'flow') a *= Math.sin(Math.PI * k);
      else a *= (1 - Math.pow(k, 1.7));
      if (a <= 0.004) continue;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * 0.4);
      ctx.globalAlpha = a;
      const pulse = 1 + (p.pulseA || 0) * Math.sin(p.life * (p.pulseF || 1));
      ctx.font = `${(p.size * pulse).toFixed(1)}px ${MONO}`;
      ctx.fillStyle = p.color;
      ctx.fillText(p.glyph, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* ── the assembly ──────────────────────────────────────────────────── */
  const ASSY_SPAN = 4.6;     // seconds for the last character to be launched

  function updateAssembly(el, t) {
    for (const cell of cells) {
      if (cell.arrived) continue;

      const start = 0.55 + cell.delay * ASSY_SPAN;   // a beat of black first
      const p = (el - start) / cell.dur;

      if (p >= 1) {
        // landed — write it once, and never think about it again
        const cx = cell.gc * cellW + cellW * 0.5;
        const cy = cell.gr * cellH + cellH * 0.5;
        revealCtx.globalAlpha = cell.alpha;
        revealCtx.fillStyle = cell.color;
        revealCtx.fillText(cell.glyph, cx, cy);
        cell.arrived = true;
        arrivedCount++;
        continue;
      }
    }
  }

  function drawInFlight(el, beat) {
    const reach = Math.max(W, H) * 0.62;
    const dot = Math.max(1, cellH * 0.17);
    ctx.fillStyle = '#ffffff';

    for (const cell of cells) {
      if (cell.arrived) continue;
      const start = 0.55 + cell.delay * ASSY_SPAN;
      const p = (el - start) / cell.dur;
      if (p <= 0 || p >= 1) continue;

      const hx = cell.gc * cellW + cellW * 0.5;
      const hy = cell.gr * cellH + cellH * 0.5;

      const sx = hx + Math.cos(cell.angle) * cell.dist * reach;
      const sy = hy + Math.sin(cell.angle) * cell.dist * reach;

      const e = easeOut(p);
      const arc = Math.sin(Math.PI * p) * cell.arc * reach * 0.18;
      const nx = -Math.sin(cell.angle), ny = Math.cos(cell.angle);

      const x = lerp(sx, hx, e) + nx * arc;
      const y = lerp(sy, hy, e) + ny * arc;

      const a = 0.15 + 0.75 * e;
      ctx.globalAlpha = a * (0.7 + beat * 0.3);
      const s = dot * (1 + (1 - e) * 1.4);
      ctx.fillRect(x - s * 0.5, y - s * 0.5, s, s);
    }
    ctx.globalAlpha = 1;
  }

  /* ── cursor: the characters step aside and come back ──────────────── */
  function cursorEffect(t, beat) {
    if (reduceMotion) return;
    if (!pointer.inside || !pointer.alive) return;

    const px = pointer.x, py = pointer.y;
    if (px < ox - cellW * 6 || px > ox + gw + cellW * 6) return;
    if (py < oy - cellH * 6 || py > oy + gh + cellH * 6) return;

    const R = clamp(cellH * (coarse ? 7 : 9), 34, 130);

    // a soft void: the characters that were there have moved aside
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    const hole = ctx.createRadialGradient(px, py, 0, px, py, R * 1.06);
    hole.addColorStop(0, 'rgba(0,0,0,0.95)');
    hole.addColorStop(0.55, 'rgba(0,0,0,0.55)');
    hole.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.arc(px, py, R * 1.06, 0, TAU);
    ctx.fill();
    ctx.restore();

    // the characters themselves, pushed gently outward
    const gc0 = Math.max(0, Math.floor((px - R - ox) / cellW));
    const gc1 = Math.min(gcols - 1, Math.ceil((px + R - ox) / cellW));
    const gr0 = Math.max(0, Math.floor((py - R - oy) / cellH));
    const gr1 = Math.min(grows - 1, Math.ceil((py + R - oy) / cellH));

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${fontPx.toFixed(2)}px ${MONO}`;
    ctx.globalAlpha = INK_ALPHA;

    for (let gr = gr0; gr <= gr1; gr++) {
      for (let gc = gc0; gc <= gc1; gc++) {
        const idx = cellMap[gr * gcols + gc];
        if (idx == null) continue;
        const cell = cells[idx];

        const hx = gc * cellW + cellW * 0.5;
        const hy = gr * cellH + cellH * 0.5;
        const dx = hx - px, dy = hy - py;
        const d = Math.hypot(dx, dy);
        if (d > R || d < 0.001) continue;

        const k = 1 - d / R;
        const push = k * k * cellH * 2.4;
        const swirl = Math.sin(t * 1.6 + cell.delay * 9) * k * cellH * 0.5;
        const ux = dx / d, uy = dy / d;

        const x = hx + ux * push + (-uy) * swirl;
        const y = hy + uy * push + (ux) * swirl;

        ctx.fillStyle = INK;
        ctx.fillText(cell.glyph, x, y);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  /* ── the heartbeat ─────────────────────────────────────────────────── */
  function beatEnv(t) {
    const period = 1.15;
    const p = (t % period) / period;
    const f = (x, w) => Math.exp(-Math.pow((p - x) / w, 2));
    return 0.62 * f(0.05, 0.055) + 0.38 * f(0.23, 0.065);
  }

  /* ── the frame ─────────────────────────────────────────────────────── */
  function frame(now) {
    requestAnimationFrame(frame);
    const t = now / 1000;
    let dt = lastT ? t - lastT : 1 / 60;
    lastT = t;
    dt = Math.min(dt, 0.05);
    if (document.hidden) return;
    if (!base) return;

    const el = started ? (performance.now() - startedAt) / 1000 : 0;
    const beat = beatEnv(t);
    const breath = 1 + Math.sin(t * 0.55) * 0.0035 + beat * 0.0045;

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // pointer parallax — a couple of pixels, no more
    const px = clamp(-(pointer.x - W / 2) / W, -0.6, 0.6) * 11;
    const py = clamp(-(pointer.y - H / 2) / H, -0.6, 0.6) * 8;
    pointer.sx = lerp(pointer.sx, px, 0.05);
    pointer.sy = lerp(pointer.sy, py, 0.05);

    ctx.save();
    ctx.translate(W / 2 + pointer.sx, H / 2 + pointer.sy);
    ctx.scale(breath, breath);
    ctx.translate(-W / 2, -H / 2);

    /* the portrait — characters, one white, one opacity, nothing else */
    if (started) {
      if (revealed) {
        ctx.globalAlpha = 1;
        ctx.drawImage(base, ox, oy, gw, gh);
      } else {
        updateAssembly(el, t);
        ctx.drawImage(revealCv, ox, oy, gw, gh);
        drawInFlight(el, beat);
        if (cells.length && arrivedCount >= cells.length) {
          revealed = true;
          onRevealed();
        }
      }
    }

    /* you */
    cursorEffect(t, beat);

    ctx.restore();

    /* hearts & sparks, in screen space */
    spawnAmbient(dt);
    if (pointer.alive > 0) {
      pointer.alive -= dt;
      if (Math.random() < dt * 16) spawnTrail(pointer.x + rand(-8, 8), pointer.y + rand(-8, 8), 1, 0.55);
    }
    updateParticles(dt);
    drawParticles();

    if (started && el > 14) hint.classList.add('fade');
  }

  function burstAt(x, y, n = 22, power = 1) {
    spawnTrail(x, y, n, power);
  }

  /* ── the scenes ────────────────────────────────────────────────────── */
  function later(fn, ms) {
    timers.push(setTimeout(fn, ms));
  }

  function finishAssembly() {
    if (!revealCtx) { revealed = true; onRevealed(); return; }
    for (const cell of cells) {
      if (cell.arrived) continue;
      revealCtx.globalAlpha = cell.alpha;
      revealCtx.fillStyle = cell.color;
      revealCtx.fillText(cell.glyph, cell.gc * cellW + cellW * 0.5, cell.gr * cellH + cellH * 0.5);
      cell.arrived = true;
      arrivedCount++;
    }
    revealed = true;
    onRevealed();
  }

  function begin() {
    if (started) return;
    started = true;
    startedAt = performance.now();
    document.body.classList.add('started', 'playing');
    intro.setAttribute('aria-hidden', 'true');
    phase = 'reveal';

    if (CFG.musicFile) {
      song.volume = 0;
      const p = song.play();
      if (p && p.catch) p.catch(() => {});
      fadeAudio(0.55, 4000);
      musicBtn.setAttribute('aria-pressed', 'true');
    }
    later(() => burstAt(W / 2, oy + gh * 0.5, 14, 0.9), 300);
    if (reduceMotion) later(finishAssembly, 700);
  }

  function onRevealed() {
    if (phase !== 'reveal') return;
    phase = 'phrases';
    hint.classList.add('show');
    burstAt(W / 2, oy + gh * 0.42, coarse ? 16 : 26, 1.15);

    // scene 3 — the languages arrive around her
    later(() => {
      orbitEls.forEach((el, i) => later(() => el.classList.add('in'), i * 320));
    }, 700);

    later(showBirthday, 6200);
  }

  function showBirthday() {
    if (phase === 'birthday' || phase === 'letter' || phase === 'forever') return;
    phase = 'birthday';
    document.body.classList.add('scene-4');

    orbitEls.forEach((el, i) => later(() => el.classList.add('dim'), i * 120));

    const name = (CFG.herName || '').trim();
    const title = `${CFG.finaleTitle || 'Happy Birthday'}${name ? ', ' + name : ''}`;
    finaleTitle.innerHTML = '';
    [...title].forEach((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      s.style.animationDelay = (0.35 + i * 0.07) + 's';
      finaleTitle.appendChild(s);
    });
    finaleSub.textContent = CFG.finaleSub || '';
    finale.classList.add('show');
    finale.setAttribute('aria-hidden', 'false');

    later(showLetter, 5200);
  }

  /* ── scene 5 — the letter ──────────────────────────────────────────
     It is far too long to time out paragraph by paragraph, so it is a real
     reading surface: the section itself scrolls, and each block lights up as
     it crosses into view. On a browser without IntersectionObserver (or with
     motion reduced) everything is simply present, which is also what the
     headless harness sees. */

  let letterIO = null;

  function buildLetter() {
    const blocks = Array.isArray(window.LOVE_LETTER) ? window.LOVE_LETTER : [];
    letterBody.innerHTML = '';
    blocks.forEach(b => {
      let el;
      if (b.k === 'litany') {
        el = document.createElement('ul');
        el.className = 'litany';
        (b.items || []).forEach((line, i) => {
          const li = document.createElement('li');
          li.textContent = line;
          if (li.style) li.style.transitionDelay = Math.min(i * 80, 640) + 'ms';
          el.appendChild(li);
        });
      } else {
        el = document.createElement('p');
        el.className = b.k === 'p' || !b.k ? 'lp' : b.k;
        el.textContent = b.text || '';
      }
      letterBody.appendChild(el);
    });
    letterGreeting.textContent = CFG.greeting || '';
    letterSignoff.textContent = CFG.signoff || '';
    forever.textContent = CFG.forever || 'Forever my favourite person.';
  }

  function letterTargets() {
    return [letterGreeting, ...letterBody.children, letterEnd, forever].filter(Boolean);
  }

  function revealAllLetter() {
    letterTargets().forEach(el => el.classList.add('in'));
    if (phase !== 'forever') {
      phase = 'forever';
      burstAt(W / 2, H * 0.42, coarse ? 12 : 22, 1.05);
    }
  }

  function watchLetter() {
    if (letterIO) { letterIO.disconnect(); letterIO = null; }
    if (typeof IntersectionObserver === 'undefined' || reduceMotion) { revealAllLetter(); return; }

    letterIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        if (e.target === letterEnd && phase !== 'forever') {
          phase = 'forever';
          burstAt(W / 2, H * 0.44, coarse ? 12 : 22, 1.05);
        }
      });
    }, { root: finale, rootMargin: '0px 0px -8% 0px', threshold: 0.15 });

    letterTargets().forEach(el => letterIO.observe(el));
  }

  /* Reading light.
     Every block is dimmed by how far it is from a focus line about 40% down
     the screen; the block she is actually reading sits at full brightness and
     everything above and below falls back. Long paragraphs straddle the line,
     so they stay lit for their whole length. Reads first, then writes, so the
     browser only lays out once per frame. */
  let scrollQueued = false;

  function queueScrollFx() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(applyScrollFx);
  }

  function applyScrollFx() {
    scrollQueued = false;
    updateProgress();
    if (reduceMotion || !document.body.classList.contains('scene-5')) return;

    const cH = finale.clientHeight || H;
    if (!cH) return;
    const line = cH * 0.40;
    const fTop = finale.getBoundingClientRect().top;

    const items = letterTargets();
    const spans = items.map(el => {
      const r = el.getBoundingClientRect();
      return [r.top - fTop, r.bottom - fTop];
    });

    items.forEach((el, i) => {
      const [top, bottom] = spans[i];
      let dist = 0;
      if (top > line) dist = top - line;
      else if (bottom < line) dist = line - bottom;
      const t = clamp(1 - dist / (cH * 0.55), 0, 1);
      const focus = (0.34 + 0.66 * t).toFixed(3);
      if (el.style && el.style.setProperty) el.style.setProperty('--focus', focus);
      else if (el.style) el.style.opacity = String(focus);
    });

    // the portrait drifts a little behind the text — depth without motion
    const max = (finale.scrollHeight || 0) - cH;
    const p = max > 8 ? clamp((finale.scrollTop || 0) / max, 0, 1) : 0;
    canvas.style.transform = `translate3d(0, ${(p * 52 - 26).toFixed(1)}px, 0) scale(1.03)`;
  }

  function updateProgress() {
    const max = (finale.scrollHeight || 0) - (finale.clientHeight || 0);
    const p = max > 8 ? clamp((finale.scrollTop || 0) / max, 0, 1) : 0;
    if (readBar) readBar.style.transform = `scaleX(${p.toFixed(4)})`;
    if (scrollCue && (finale.scrollTop || 0) > 40) scrollCue.classList.add('gone');
  }

  function showLetter() {
    if (phase === 'letter' || phase === 'forever') return;
    phase = 'letter';
    document.body.classList.add('scene-5');

    buildLetter();
    if (finale.scrollTo) {
      try { finale.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { finale.scrollTop = 0; }
    }
    later(() => {
      watchLetter();
      applyScrollFx();
      if (scrollCue) scrollCue.classList.add('show');
      // belt and braces: if nothing has lit up after a few seconds (an old
      // browser, or an observer that never fired), show the whole letter
      later(() => {
        if (!letterGreeting.classList.contains('in')) revealAllLetter();
      }, 2600);
    }, 80);
  }

  function replay() {
    timers.forEach(clearTimeout);
    timers = [];
    phase = 'reveal';
    revealed = false;
    arrivedCount = 0;
    startedAt = performance.now();
    document.body.classList.remove('scene-4', 'scene-5');
    finale.classList.remove('show');
    finale.setAttribute('aria-hidden', 'true');
    [letterGreeting, letterSignoff, letterEnd, forever, ...letterBody.children]
      .forEach(el => el.classList.remove('in'));
    if (letterIO) { letterIO.disconnect(); letterIO = null; }
    if (scrollCue) scrollCue.classList.remove('show', 'gone');
    if (readBar) readBar.style.transform = 'scaleX(0)';
    canvas.style.transform = '';
    orbitEls.forEach(el => { el.classList.remove('in', 'dim'); });
    hint.classList.remove('fade');
    particles.length = 0;
    if (finale.scrollTo) {
      try { finale.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) { finale.scrollTop = 0; }
    }

    cells.forEach(c => { c.arrived = false; });
    if (revealCtx) revealCtx.clearRect(0, 0, gw, gh);

    replayBtn.classList.add('spin');
    later(() => replayBtn.classList.remove('spin'), 900);
    later(onRevealed, 1000 + (0.55 + ASSY_SPAN) * 1000);
  }

  /* scrolling the finale drives the hairline progress bar at the top of the
     screen; passive, because this runs on every scroll frame on a phone */
  finale.addEventListener('scroll', queueScrollFx, { passive: true });

  /* ── audio ─────────────────────────────────────────────────────────── */
  let fadeTimer = null;
  function fadeAudio(to, ms) {
    clearInterval(fadeTimer);
    const from = song.volume;
    const steps = Math.max(1, Math.floor(ms / 40));
    let i = 0;
    fadeTimer = setInterval(() => {
      i++;
      song.volume = clamp(lerp(from, to, i / steps), 0, 1);
      if (i >= steps) clearInterval(fadeTimer);
    }, 40);
  }

  if (CFG.musicFile) {
    song.src = CFG.musicFile;
    song.addEventListener('error', () => musicBtn.classList.add('is-hidden'));
  } else {
    musicBtn.classList.add('is-hidden');
  }

  musicBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (!CFG.musicFile) return;
    if (song.paused) {
      song.play().catch(() => {});
      fadeAudio(0.55, 1200);
      musicBtn.setAttribute('aria-pressed', 'true');
    } else {
      let v = song.volume;
      clearInterval(fadeTimer);
      fadeTimer = setInterval(() => {
        v -= 0.05;
        song.volume = clamp(v, 0, 1);
        if (v <= 0) { clearInterval(fadeTimer); song.pause(); }
      }, 40);
      musicBtn.setAttribute('aria-pressed', 'false');
    }
  });

  /* ── the ticker ────────────────────────────────────────────────────── */
  let langIdx = 0;
  function rotateLang() {
    ticker.classList.add('swap');
    setTimeout(() => {
      langIdx = (langIdx + 1) % PHRASES.length;
      const p = PHRASES[langIdx];
      tickerWord.textContent = p.t;
      tickerLang.textContent = p.n;
      tickerWord.dir = /[\u0600-\u06FF\u0590-\u05FF]/.test(p.t) ? 'rtl' : 'ltr';
      ticker.classList.remove('swap');
    }, 460);
  }

  /* ── input ─────────────────────────────────────────────────────────── */
  function onMove(x, y) {
    pointer.x = x;
    pointer.y = y;
    pointer.alive = 1.2;
    if (started && Math.random() < 0.16) spawnTrail(x, y, 1, 0.5);
  }

  window.addEventListener('pointermove', e => {
    if (!started) return;
    pointer.inside = true;
    onMove(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('pointerleave', () => { pointer.inside = false; }, { passive: true });

  window.addEventListener('pointerdown', e => {
    if (!started) return;
    if (e.target.closest && e.target.closest('button')) return;
    onMove(e.clientX, e.clientY);
    pointer.inside = true;
    burstAt(e.clientX, e.clientY, coarse ? 12 : 20, 1.05);
  }, { passive: true });

  enterBtn.addEventListener('click', begin);
  replayBtn.addEventListener('click', e => { e.stopPropagation(); replay(); });
  againBtn.addEventListener('click', e => { e.stopPropagation(); replay(); });

  window.addEventListener('keydown', e => {
    if (e.key === 'r' || e.key === 'R') replay();
    if (e.key === 'm' || e.key === 'M') musicBtn.click();
    if (e.key === ' ' && started) { e.preventDefault(); burstAt(W / 2, H * 0.55, 24, 1.1); }
  });

  /* ── resize ────────────────────────────────────────────────────────── */
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const wasStarted = started;
      const el = performance.now() - startedAt;
      revealed = false;             // rebuild the reveal surface against the new grid
      layout();
      if (wasStarted) {
        startedAt = performance.now() - Math.max(el, 900) * 1000;
        // already-seen scenes shouldn't replay on a phone rotating
        cells.forEach(c => { c.arrived = false; });
        if (!document.body.classList.contains('scene-4')) {
          later(() => { if (phase === 'phrases') onRevealed(); }, 1200);
        } else {
          // keep the show where it was: skip straight past the assembly
          cells.forEach(c => {
            c.arrived = true;
            revealCtx.globalAlpha = c.alpha;
            revealCtx.fillStyle = c.color;
            revealCtx.fillText(c.glyph, c.gc * cellW + cellW * 0.5, c.gr * cellH + cellH * 0.5);
          });
          arrivedCount = cells.length;
          revealed = true;
        }
      }
    }, 240);
  });

  window.addEventListener('visibilitychange', () => { lastT = 0; });

  /* ── boot ──────────────────────────────────────────────────────────── */
  function boot() {
    layout();
    buildOrbit();
    layoutOrbit();
    welcomeHearts();
    requestAnimationFrame(frame);

    if (!P || !P.bright) console.warn('[portrait] assets/portrait.js has no portrait data.');
    if (P && P.source && /stand.?in|placeholder|demo|test/i.test(P.source)) {
      console.warn('[portrait] this is still a stand-in face — bake her photo with make-portrait.html');
    }

    setInterval(() => { if (started && phase === 'phrases') rotateLang(); }, 3200);
  }

  boot();

  /* a tiny state probe — for the smoke test and for checking things at 2am */
  window.__love = () => ({
    phase, revealed, started,
    elapsed: started ? (performance.now() - startedAt) / 1000 : 0,
    cols: gcols, rows: grows, stride,
    characters: cells.length,
    arrived: arrivedCount,
    particles: particles.length,
    orbit: orbitEls.length,
    finaleShown: finale.classList.contains('show'),
  });
})();
