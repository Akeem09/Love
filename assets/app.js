/* ═══════════════════════════════════════════════════════════════════════
   for Anu ♡ — the engine

   Her photograph is never loaded by this page. It was baked, once, into a
   grid of brightness + edge numbers (assets/portrait.js); everything you
   see below is those numbers turned back into characters, by hand, on a
   canvas.

   layers:
     1 · the portrait        — white glyphs, density follows light
     2 · love, in languages  — small phrases kept in the dark parts only
     3 · hearts              — three colours, used sparingly
     4 · particles           — assembly, sparks, the light that follows you

   no libraries. no build step. no network. just maths and type.
   ═══════════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const CFG = window.LOVE_CONFIG || {};
  const P = window.PORTRAIT;

  /* ── every language, said once ─────────────────────────────────────
     The ticker, the phrases drifting in the dark and the portrait's own
     quiet layer all read from here.                                    */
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

  /* ── palette ───────────────────────────────────────────────────────── */
  const PALETTES = {
    mono: {
      stops: ['#111113', '#2c2c30', '#4c4c51', '#727277', '#9e9ea4', '#d4d4d8', '#ffffff'],
      word: 'rgba(226,226,232,',
      spark: '#ffffff',
    },
    // a whisper of warmth, if you ever want it back
    frost: {
      stops: ['#0f1013', '#292c32', '#474c55', '#6c717a', '#999ea6', '#ced2d6', '#fbfcff'],
      word: 'rgba(232,238,248,',
      spark: '#ffffff',
    },
  };
  const PAL = PALETTES[CFG.palette] || PALETTES.mono;

  /* three accents, borrowed from the brief, used almost nowhere */
  const ACCENT = { crimson: '#c2183a', rose: '#ff6b91', gold: '#d6b36a' };

  /* ── glyph ramps ───────────────────────────────────────────────────── */
  const RAMP_ASCII  = ['·', '.', ':', '-', '=', '+', '*', '#', '%', '@'];
  const RAMP_TYPE   = ['·', '.', ':', '-', '=', '+', '*', '8', 'B', 'W', 'M', '$', '&', 'O', 'X', '#', '%', '@'];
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
  const SKIP = 0.13;        // darker than this, a cell stays black
  const TONE_EXP = 1.45;
  const TONE_GAIN = 2.00;
  const EDGE_GAIN = 0.30;   // edges carry the eyes, brows, lips, jaw
  const DENS_MAX = 0.95;
  const ALPHA_FLOOR = 0.42; // thin glyphs still need to be seen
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
  const forever = $('forever');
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
  let base = null, glowCv = null, revealCv = null, revealCtx = null;
  let baseDPR = 1;
  let cells = [], cellMap = null, arrivedCount = 0;

  let started = false, startedAt = 0, revealed = false;
  let phase = 'intro';        // intro → reveal → phrases → birthday → letter → forever
  let lastT = 0;
  let paletteLUT = [];
  let timers = [];

  const pointer = { x: -9e9, y: -9e9, inside: false, alive: 0, sx: 0, sy: 0 };
  const particles = [];
  let live = [];
  let phrases = [];
  let orbitEls = [];
  let bloom = null;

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

  /* ── colour ────────────────────────────────────────────────────────── */
  function hexToRgb(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function buildLUT() {
    const stops = PAL.stops.map(hexToRgb);
    paletteLUT = [];
    const N = 64;
    for (let i = 0; i < N; i++) {
      const t = (i / (N - 1)) * (stops.length - 1);
      const i0 = Math.floor(t), i1 = Math.min(stops.length - 1, i0 + 1), f = t - i0;
      const a = stops[i0], b = stops[i1];
      paletteLUT.push(`rgb(${Math.round(lerp(a[0], b[0], f))},${Math.round(lerp(a[1], b[1], f))},${Math.round(lerp(a[2], b[2], f))})`);
    }
  }
  const colorAt = b => paletteLUT[clamp(Math.round(b * 63), 0, 63)];

  /* ── layout ────────────────────────────────────────────────────────── */
  function layout() {
    DPR = Math.min(2.25, window.devicePixelRatio || 1);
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
    buildPhrases();
    layoutOrbit();
    reseedLive();
  }

  /* ── bake every character once ─────────────────────────────────────── */
  function buildBase() {
    const t0 = performance.now();
    baseDPR = Math.min(DPR, 2);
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

        const tone = Math.pow(br, TONE_EXP);
        const dens = Math.min(DENS_MAX, tone * TONE_GAIN + ed * EDGE_GAIN);

        const h1 = hash2(c0, r0, 7);
        const hv = dens + (h1 - 0.5) * 0.9 / N;      // dither between neighbours
        const idx = clamp(Math.floor(hv * N * 0.999), 0, N - 1);
        const glyph = RAMP[idx];

        const cb = clamp(0.10 + tone * 0.95 + ed * 0.20, 0, 1);
        const alpha = clamp(ALPHA_FLOOR + dens * (1 - ALPHA_FLOOR), 0, 1);

        b.globalAlpha = alpha;
        b.fillStyle = colorAt(cb);
        b.fillText(glyph, gc * cellW + cellW * 0.5, cy);

        // when does this one arrive, and from where?
        const h2 = hash2(c0, r0, 23);
        const h3 = hash2(c0, r0, 41);
        const delay01 = clamp(0.52 * (gr / grows) + 0.48 * fieldAt(gc, gr) + (h3 - 0.5) * 0.12, 0, 1);

        const cell = {
          gc, gr, glyph,
          color: colorAt(cb),
          alpha,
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

    buildGlow();
    console.debug(`[portrait] ${gcols}×${grows} cells (stride ${stride}), ${cells.length} characters, ${(performance.now() - t0).toFixed(0)}ms`);
  }

  /* soft bloom: two blurred copies, screened on top while drawing */
  function buildGlow() {
    glowCv = document.createElement('canvas');
    glowCv.width = base.width;
    glowCv.height = base.height;
    const g = glowCv.getContext('2d');
    g.setTransform(baseDPR, 0, 0, baseDPR, 0, 0);

    let ok = false;
    try { g.filter = 'blur(2px)'; ok = g.filter === 'blur(2px)'; } catch (e) { ok = false; }

    if (ok) {
      g.filter = `blur(${Math.max(2, fontPx * 0.45).toFixed(1)}px)`;
      g.globalAlpha = 0.9;
      g.drawImage(base, 0, 0, gw, gh);
      g.filter = `blur(${Math.max(8, fontPx * 1.8).toFixed(1)}px)`;
      g.globalAlpha = 0.55;
      g.drawImage(base, 0, 0, gw, gh);
      g.filter = 'none';
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU;
        g.globalAlpha = 0.15;
        g.drawImage(base, Math.cos(a) * 3, Math.sin(a) * 3, gw, gh);
      }
    }
    g.globalAlpha = 1;
  }

  /* ── layer 2 — love phrases, only where the face isn't ─────────────── */
  function buildPhrases() {
    phrases = [];
    if (!P || !P.bright) return;
    const bright = P.bright;
    const maxW = gw * 0.62;

    const isQuiet = (gc, gr) => {
      for (let d = 0; d < stride; d++) {
        const row = bright[gr * stride + d] || [];
        for (let e = 0; e < stride; e++) {
          if ((row[gc * stride + e] || 0) / 100 > 0.24) return false;
        }
      }
      return true;
    };

    const size = Math.max(9, Math.min(13, cellH * 1.5));
    ctx.save();
    ctx.font = `200 ${size.toFixed(1)}px ${MONO}`;
    const wanted = coarse ? 7 : 12;

    for (let i = 0; i < wanted * 6 && phrases.length < wanted; i++) {
      const p = PHRASES[Math.floor(Math.random() * PHRASES.length)];
      const w = ctx.measureText(p.t).width;
      if (w > maxW) continue;

      for (let tries = 0; tries < 24; tries++) {
        const gr = 1 + Math.floor(Math.random() * (grows - 2));
        const span = Math.max(1, Math.ceil(w / cellW));
        const gc = Math.floor(Math.random() * Math.max(1, gcols - span));
        let quiet = true;
        for (let k = 0; k < span && quiet; k++) quiet = isQuiet(gc + k, gr);
        if (!quiet) continue;
        phrases.push({
          text: p.t,
          x: ox + gc * cellW,
          y: oy + gr * cellH + cellH * 0.5,
          w,
          size,
          base: rand(0.05, 0.13),
          phase: rand(0, TAU),
          sway: rand(6, 22),
          speed: rand(0.05, 0.16),
        });
        break;
      }
    }
    ctx.restore();
  }

  function updatePhrases(t) {
    for (const p of phrases) {
      p.dx = Math.sin(t * p.speed + p.phase) * p.sway;
      p.pulse = 0.65 + 0.35 * Math.sin(t * 0.7 + p.phase * 1.7);
    }
  }

  function drawPhrases(alphaMul) {
    if (!phrases.length) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox - 4, oy - 4, gw + 8, gh + 8);
    ctx.clip();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PAL.word + '1)';
    for (const p of phrases) {
      ctx.globalAlpha = p.base * (p.pulse || 1) * alphaMul;
      ctx.font = `200 ${p.size.toFixed(1)}px ${MONO}`;
      ctx.fillText(p.text, p.x + (p.dx || 0), p.y);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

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
    const slots = [
      { x: ox - gw * 0.10, y: oy + gh * 0.18 },
      { x: ox - gw * 0.16, y: oy + gh * 0.62 },
      { x: ox + gw * 1.10, y: oy + gh * 0.30 },
      { x: ox + gw * 1.15, y: oy + gh * 0.72 },
      { x: ox + gw * 0.10, y: oy - gh * 0.04 },
      { x: ox + gw * 0.92, y: oy + gh * 1.02 },
      { x: ox - gw * 0.13, y: oy + gh * 0.92 },
      { x: ox + gw * 0.50, y: oy + gh * 1.06 },
      { x: ox + gw * 1.12, y: oy + gh * 0.05 },
      { x: ox - gw * 0.11, y: oy + gh * 0.40 },
    ];
    orbitEls.forEach((el, i) => {
      const s = slots[i % slots.length];
      const x = clamp(s.x, W * 0.06, W * 0.94);
      const y = clamp(s.y, H * 0.08, H * 0.94);
      el.style.left = x + 'px';
      el.style.top = y + 'px';
    });
  }

  /* ── layer 4 — hearts and sparks ───────────────────────────────────── */
  const HEART_GLYPHS = ['♥', '♡', '✦', '✧', '·'];
  const HEART_TINTS = [ACCENT.rose, ACCENT.crimson, '#ffffff', '#ffffff', '#ffffff'];

  function heartColor() {
    const i = Math.random() < 0.34 ? Math.floor(rand(0, 2)) : 2 + Math.floor(rand(0, 3));
    return HEART_TINTS[i];
  }

  function spawnAmbient(dt) {
    if (reduceMotion) return;
    const cap = coarse ? 26 : 54;
    if (particles.length < cap && Math.random() < dt * (coarse ? 1.4 : 2.2)) {
      particles.push({
        x: rand(0, W),
        y: H + 20,
        vx: rand(-7, 7),
        vy: rand(-30, -11),
        size: rand(0.5, 1.2) * Math.max(9, cellH * 1.4),
        glyph: HEART_GLYPHS[Math.floor(rand(0, 3))],
        color: heartColor(),
        alpha: rand(0.10, 0.34),
        rot: rand(-0.3, 0.3),
        vr: rand(-0.4, 0.4),
        life: 0,
        ttl: rand(10, 24),
        kind: 'ambient',
      });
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
      p.vy += (p.kind === 'trail' ? 22 : -2.5) * dt;
      p.vx *= (1 - 1.05 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.kind === 'fall') { p.vy += 30 * dt; p.vx += Math.sin(p.life * 2.1 + p.seed) * 22 * dt; }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const k = p.life / p.ttl;
      let a = p.alpha;
      if (p.kind === 'ambient') a *= Math.sin(Math.PI * k);
      else a *= (1 - Math.pow(k, 1.7));
      if (a <= 0.004) continue;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * 0.4);
      ctx.globalAlpha = a;
      ctx.font = `${p.size.toFixed(1)}px ${MONO}`;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = p.kind === 'trail' ? 14 : 9;
      ctx.fillText(p.glyph, 0, 0);
      ctx.restore();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  /* ── twinkles living inside the portrait ───────────────────────────── */
  function reseedLive() {
    live = [];
    if (reduceMotion) return;
    const n = coarse ? 60 : 120;
    for (let i = 0; i < n; i++) live.push(newLive(true));
  }

  function newLive(seedling) {
    let cell = null;
    for (let tries = 0; tries < 14; tries++) {
      const c = cells[Math.floor(Math.random() * cells.length)];
      if (c && c.alpha > 0.6) { cell = c; break; }
    }
    if (!cell) cell = cells[0];
    return {
      cell,
      t: seedling ? Math.random() * 2 : 0,
      dur: rand(0.8, 2.8),
      glyph: Math.random() < 0.34 ? '♥' : (Math.random() < 0.5 ? '✦' : '✧'),
    };
  }

  function updateLive(dt) {
    for (let i = 0; i < live.length; i++) {
      live[i].t += dt;
      if (live[i].t > live[i].dur) live[i] = newLive(false);
    }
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

  /* ── cursor: characters part, light follows ────────────────────────── */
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

        ctx.globalAlpha = clamp(cell.alpha * (0.75 + k * 0.9), 0, 1);
        ctx.fillStyle = cell.color;
        ctx.fillText(cell.glyph, x, y);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    // the light that follows the cursor
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const light = ctx.createRadialGradient(px, py, 0, px, py, R * 2.1);
    light.addColorStop(0, `rgba(255,255,255,${0.10 + beat * 0.03})`);
    light.addColorStop(0.4, 'rgba(220,225,240,0.045)');
    light.addColorStop(1, 'rgba(200,210,230,0)');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(px, py, R * 2.1, 0, TAU);
    ctx.fill();
    ctx.restore();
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

    /* bloom */
    if (glowCv && revealed) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.30 + beat * 0.16;
      ctx.drawImage(glowCv, ox, oy, gw, gh);
      ctx.restore();
    }

    /* the portrait */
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

    /* CRT refresh band */
    if (revealed && !reduceMotion) {
      const period = 8.5;
      const k = (t % period) / period;
      const bandH = Math.max(50, gh * 0.15);
      const bandY = oy - bandH + k * (gh + bandH * 2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox - 24, bandY, gw + 48, bandH);
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.16 + beat * 0.07;
      ctx.drawImage(base, ox, oy, gw, gh);
      const edge = ctx.createLinearGradient(0, bandY, 0, bandY + bandH);
      edge.addColorStop(0, 'rgba(255,255,255,0)');
      edge.addColorStop(0.5, 'rgba(255,255,255,0.05)');
      edge.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = edge;
      ctx.fillRect(ox - 24, bandY, gw + 48, bandH);
      ctx.restore();
    }

    /* twinkles */
    if (revealed && !reduceMotion) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const L of live) {
        const pr = L.t / L.dur;
        const env = Math.sin(Math.PI * clamp(pr, 0, 1));
        if (env < 0.06) continue;
        const cx = ox + L.cell.gc * cellW + cellW * 0.5;
        const cy = oy + L.cell.gr * cellH + cellH * 0.5;
        ctx.globalAlpha = env * 0.7;
        ctx.font = `${(fontPx * (1 + env * 0.15)).toFixed(1)}px ${MONO}`;
        ctx.fillStyle = L.glyph === '♥' && Math.random() < 0.7 ? '#ffffff' : PAL.spark;
        ctx.shadowColor = 'rgba(255,255,255,0.95)';
        ctx.shadowBlur = 12 * env;
        ctx.fillText(L.glyph, cx, cy);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }

    /* the phrases hiding in the dark parts of her */
    if (revealed) {
      drawPhrases(clamp((el - 2) / 2.5, 0, 1) * (phase === 'intro' ? 0 : 1));
    }

    /* you */
    cursorEffect(t, beat);

    ctx.restore();

    /* bloom pops (clicks, the reveal) */
    if (bloom) {
      const bt = (performance.now() - bloom.t0) / 1000;
      if (bt > bloom.dur) bloom = null;
      else {
        const k = bt / bloom.dur;
        const rad = bloom.r0 + (bloom.r1 - bloom.r0) * easeOut(k);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(bloom.x, bloom.y, 0, bloom.x, bloom.y, rad);
        g.addColorStop(0, `rgba(255,255,255,${0.14 * (1 - k)})`);
        g.addColorStop(0.55, 'rgba(255,107,145,' + (0.05 * (1 - k)).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(200,210,230,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bloom.x, bloom.y, rad, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }

    /* hearts & sparks, in screen space */
    spawnAmbient(dt);
    if (pointer.alive > 0) {
      pointer.alive -= dt;
      if (Math.random() < dt * 16) spawnTrail(pointer.x + rand(-8, 8), pointer.y + rand(-8, 8), 1, 0.55);
    }
    updateParticles(dt);
    updateLive(dt);
    updatePhrases(t);
    drawParticles();

    if (started && el > 14) hint.classList.add('fade');
  }

  function burstAt(x, y, n = 22, power = 1) {
    spawnTrail(x, y, n, power);
    bloom = { x, y, t0: performance.now(), dur: 1.1, r0: 16, r1: Math.max(W, H) * 0.3 };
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

  function showLetter() {
    if (phase === 'letter' || phase === 'forever') return;
    phase = 'letter';
    document.body.classList.add('scene-5');

    const paras = Array.isArray(CFG.letter) ? CFG.letter : [];
    letterBody.innerHTML = '';
    letterGreeting.textContent = CFG.greeting || '';

    const inc = [];
    if (letterGreeting.textContent) inc.push(letterGreeting);
    paras.forEach(text => {
      const p = document.createElement('p');
      if (/^i love you\.?$/i.test(text.trim())) p.className = 'loud';
      p.textContent = text;
      letterBody.appendChild(p);
      inc.push(p);
    });
    if (CFG.signoff) {
      letterSignoff.textContent = CFG.signoff;
      inc.push(letterSignoff);
    } else {
      letterSignoff.textContent = '';
    }

    inc.forEach((el, i) => later(() => el.classList.add('in'), 350 + i * 900));
    later(() => {
      forever.textContent = CFG.forever || 'Forever my favourite person.';
      forever.classList.add('in');
      phase = 'forever';
      // small screens: make sure the last line is actually on screen
      if (letterBlock.scrollHeight > letterBlock.clientHeight + 8) {
        letterBlock.scrollTo({ top: letterBlock.scrollHeight, behavior: 'smooth' });
      }
      burstAt(W / 2, H * 0.42, coarse ? 12 : 22, 1.1);
    }, 350 + inc.length * 900 + 700);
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
    forever.classList.remove('in');
    letterGreeting.classList.remove('in');
    letterSignoff.classList.remove('in');
    [...letterBody.children].forEach(p => p.classList.remove('in'));
    orbitEls.forEach(el => { el.classList.remove('in', 'dim'); });
    hint.classList.remove('fade');
    particles.length = 0;
    if (letterBlock.scrollTo) {
      try { letterBlock.scrollTo({ top: 0 }); } catch (e) { letterBlock.scrollTop = 0; }
    }

    cells.forEach(c => { c.arrived = false; });
    if (revealCtx) revealCtx.clearRect(0, 0, gw, gh);

    replayBtn.classList.add('spin');
    later(() => replayBtn.classList.remove('spin'), 900);
    later(onRevealed, 1000 + (0.55 + ASSY_SPAN) * 1000);
  }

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
    buildLUT();
    layout();
    buildOrbit();
    layoutOrbit();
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
    phrases: phrases.length,
    orbit: orbitEls.length,
    finaleShown: finale.classList.contains('show'),
  });
})();
