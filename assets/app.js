/* ═══════════════════════════════════════════════════════════════════════
   for you ♥ — the engine
   A portrait, re-drawn out of hearts, sparkles and "I love you" in
   40 languages. Everything below is plain canvas — no libraries.
   ═══════════════════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const CFG = window.LOVE_CONFIG || {};
  const P = window.PORTRAIT;

  /* ── the words ─────────────────────────────────────────────────────
     Every language on the page lives here once. The ticker under the
     title, the drifting texture over her face and the letter all pull
     from this list.                                                   */
  const PHRASES = [
    { t: 'I love you', n: 'English' },
    { t: 'Ti amo', n: 'Italian' },
    { t: "Je t'aime", n: 'French' },
    { t: 'Te amo', n: 'Spanish' },
    { t: 'Ich liebe dich', n: 'German' },
    { t: 'Ik hou van jou', n: 'Dutch' },
    { t: 'Jag älskar dig', n: 'Swedish' },
    { t: 'Eg elska þig', n: 'Icelandic' },
    { t: 'Miluji tě', n: 'Czech' },
    { t: 'Kocham cię', n: 'Polish' },
    { t: 'Szeretlek', n: 'Hungarian' },
    { t: 'Volim te', n: 'Croatian' },
    { t: 'Te iubesc', n: 'Romanian' },
    { t: "Σ' αγαπώ", n: 'Greek' },
    { t: 'Я тебя люблю', n: 'Russian' },
    { t: 'Те сакам', n: 'Macedonian' },
    { t: 'Të dua', n: 'Albanian' },
    { t: 'T\'estimo', n: 'Catalan' },
    { t: 'Main tumse pyaar karta hoon', n: 'Hindi' },
    { t: 'আমি তোমাকে ভালোবাসি', n: 'Bengali' },
    { t: 'Naan unnai kadhalikkiren', n: 'Tamil' },
    { t: 'मैं तुमसे प्यार करता हूँ', n: 'Hindi' },
    { t: 'શું પ્રેમ કરું છું', n: 'Gujarati' },
    { t: 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ', n: 'Punjabi' },
    { t: 'میں تم سے پیار کرتا ہوں', n: 'Urdu' },
    { t: 'أحبك', n: 'Arabic' },
    { t: 'אני אוהב אותך', n: 'Hebrew' },
    { t: 'Seni seviyorum', n: 'Turkish' },
    { t: 'ს მიყვარხარ', n: 'Georgian' },
    { t: 'Ես սիրում եմ քեզ', n: 'Armenian' },
    { t: 'მე შენ მიყვარხარ', n: 'Georgian' },
    { t: 'Nakupenda', n: 'Swahili' },
    { t: 'Ngiyakuthanda', n: 'Zulu' },
    { t: 'Aku cinta kamu', n: 'Indonesian' },
    { t: 'Mahal kita', n: 'Filipino' },
    { t: 'Anh yêu em', n: 'Vietnamese' },
    { t: '我爱你', n: 'Mandarin' },
    { t: '我愛你', n: 'Cantonese' },
    { t: '愛してる', n: 'Japanese' },
    { t: '사랑해', n: 'Korean' },
    { t: 'Aloha au ia ʻoe', n: 'Hawaiian' },
    { t: 'Eu te amo', n: 'Portuguese' },
    { t: 'Mina rakastan sinua', n: 'Finnish' },
    { t: 'Jeg elsker deg', n: 'Norwegian' },
    { t: 'Ma armastan sind', n: 'Estonian' },
    { t: 'Aš tave myliu', n: 'Lithuanian' },
    { t: 'Es mīlu tevi', n: 'Latvian' },
    { t: 'Ndimakukonda', n: 'Chichewa' },
    { t: 'Ke a u rata', n: 'Sesotho' },
    { t: 'Iniibig kita', n: 'Tagalog' },
    { t: 'Obicham te', n: 'Bulgarian' },
    { t: 'Sevirem seni', n: 'Azerbaijani' },
  ];

  /* ── palettes ─────────────────────────────────────────────────────── */
  const PALETTES = {
    mono: {
      stops: ['#101012', '#2b2b2e', '#4a4a4e', '#6f6f74', '#9c9ca2', '#d2d2d6', '#ffffff'],
      word: 'rgba(226,226,232,',
      spark: '#ffffff',
      glow: 'rgba(235,235,245,',
    },
    // a trace of warmth, if you ever want it back
    frost: {
      stops: ['#0e0f12', '#282b31', '#464b54', '#6b7078', '#989da4', '#cdd1d5', '#fbfcff'],
      word: 'rgba(232,238,248,',
      spark: '#ffffff',
      glow: 'rgba(220,230,245,',
    },
  };
  const PAL = PALETTES[CFG.palette] || PALETTES.mono;

  /* ── glyph ramps (thin → dense; density follows brightness) ────────── */
  const RAMP_ASCII  = ['·', '.', ':', '-', '=', '+', '*', '#', '%', '@'];
  const RAMP_HEARTS = ['·', '˙', '✧', '✦', '♡', '❀', '✿', '❁', '♥'];
  const RAMP_WORDS  = ['·', '.', '·', 'i', 'l', 'o', 'v', 'e', 'y', '♥'];

  /* alternates per density band — keeps a lit forehead from turning into
     nine identical hearts in a row */
  const ALT = {
    3: ['✦', '✧', '·'],
    4: ['♡', '✦', '❀'],
    5: ['❀', '✦', '♡'],
    6: ['✿', '❀', '❁'],
    7: ['❁', '✿', '♥'],
    8: ['♥', '❁', '✿'],
  };

  /* tuning constants — chosen by rendering the same face ~40 ways */
  const SKIP = 0.14;        // below this brightness a cell stays empty
  const TONE_EXP = 1.7;     // mid-tones go airy so structure can breathe
  const TONE_GAIN = 1.60;
  const EDGE_GAIN = 0.40;   // edges carry eyes, lips, jaw
  const DENS_MAX = 0.90;

  /* letters harvested from every language, for "words" texturing */
  const LETTER_POOL = (() => {
    const set = [];
    for (const p of PHRASES) {
      for (const ch of p.t) {
        if (ch.trim()) set.push(ch);
      }
    }
    // bias toward latin letters, which read as "text" at small sizes
    const latin = set.filter(c => /[a-zA-Z]/.test(c));
    return latin.concat(set);
  })();

  const TEXTURE = CFG.texture || 'ascii';
  const RAMP = TEXTURE === 'words' ? RAMP_WORDS
    : TEXTURE === 'hearts' ? RAMP_HEARTS
    : RAMP_ASCII;
  const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, "DejaVu Sans Mono", monospace';

  /* ── dom ──────────────────────────────────────────────────────────── */
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: true });
  const gate = document.getElementById('gate');
  const enterBtn = document.getElementById('enterBtn');
  const letterEl = document.getElementById('letter');
  const letterText = document.getElementById('letterText');
  const caret = document.getElementById('caret');
  const finaleEl = document.getElementById('finale');
  const finaleTitle = document.getElementById('finaleTitle');
  const finaleLine = document.getElementById('finaleLine');
  const musicBtn = document.getElementById('musicBtn');
  const replayBtn = document.getElementById('replayBtn');
  const againBtn = document.getElementById('againBtn');
  const hint = document.getElementById('hint');
  const song = document.getElementById('song');
  const langTicker = document.getElementById('langTicker');
  const langWord = document.getElementById('langWord');
  const langName = document.getElementById('langName');
  const demoPill = document.getElementById('demoPill');

  /* ── state ────────────────────────────────────────────────────────── */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;

  let W = 0, H = 0, DPR = 1;
  let cellH = 0, cellW = 0, fontPx = 0, gw = 0, gh = 0, ox = 0, oy = 0;
  let base = null, glow = null, baseDPR = 1;
  let cols = 0, rows = 0;

  let started = false, startedAt = 0;
  let revealed = false;
  let lastT = 0;
  let phase = 'gate';         // gate → reveal → letter → finale
  let rowJitter = [];
  let paletteLUT = [];

  const pointer = { x: -9e9, y: -9e9, alive: 0, down: false };
  const smooth = { x: 0, y: 0 };
  let particles = [];
  let live = [];
  let words = [];
  let bloom = null;

  /* ── tiny helpers ─────────────────────────────────────────────────── */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const rand = (a, b) => a + Math.random() * (b - a);

  function hash2(x, y, s) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = (h ^ (h >>> 16)) >>> 0;
    return h / 4294967296;
  }

  /* ── colour lookup table ──────────────────────────────────────────── */
  function hexToRgb(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function buildLUT() {
    const rgbStops = PAL.stops.map(hexToRgb);
    paletteLUT = [];
    const N = 64;
    for (let i = 0; i < N; i++) {
      const t = (i / (N - 1)) * (rgbStops.length - 1);
      const i0 = Math.floor(t), i1 = Math.min(rgbStops.length - 1, i0 + 1), f = t - i0;
      const a = rgbStops[i0], b = rgbStops[i1];
      paletteLUT.push(`rgb(${Math.round(lerp(a[0], b[0], f))},${Math.round(lerp(a[1], b[1], f))},${Math.round(lerp(a[2], b[2], f))})`);
    }
  }
  const colorAt = b => paletteLUT[clamp(Math.round(b * 63), 0, 63)];

  /* ── layout ───────────────────────────────────────────────────────── */
  const AR = 0.59;            // glyph width ÷ height for the mono stack

  function layout() {
    DPR = Math.min(isCoarse ? 2 : 2.25, window.devicePixelRatio || 1);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';

    if (!P || !P.bright) return;

    cols = P.cols;
    rows = P.rows;

    // space kept clear top (ticker) and bottom (letter + controls)
    const padTop = H * (W < 620 ? 0.10 : 0.055);
    const padBottom = H * (W < 620 ? 0.26 : 0.17);
    const padSide = W * (W < 620 ? 0.035 : 0.14);
    const availW = Math.max(120, W - padSide * 2);
    const availH = Math.max(120, H - padTop - padBottom);

    cellH = Math.min(availH / rows, availW / (cols * AR));
    cellH = Math.max(cellH, 3);
    cellW = cellH * AR;
    fontPx = cellH * 1.26;   // slight overlap kills the row-stripe look

    gw = cols * cellW;
    gh = rows * cellH;
    ox = (W - gw) / 2;
    oy = padTop + (availH - gh) / 2;

    buildBase();
    reseedLive();
  }

  /* ── bake the portrait once per layout ────────────────────────────── */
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

    const ramp = RAMP;
    const N = ramp.length;

    for (let r = 0; r < rows; r++) {
      const brightRow = P.bright[r] || [];
      const edgeRow = P.edge ? (P.edge[r] || []) : [];
      const cy = r * cellH + cellH * 0.5;

      for (let c = 0; c < cols; c++) {
        const br = (brightRow[c] || 0) / 100;
        if (br < SKIP) continue;

        const ed = (edgeRow[c] || 0) / 100;
        const h1 = hash2(c, r, 7);
        const h2 = hash2(c, r, 19);

        // mid-tones stay airy; edges and highlights carry the structure
        const tone = Math.pow(br, TONE_EXP);
        const dens = Math.min(DENS_MAX, tone * TONE_GAIN + ed * EDGE_GAIN);

        // stochastic dither: converts banding into smooth tone
        const dv = dens + (h1 - 0.5) * 0.9 / N;
        const idx = clamp(Math.floor(dv * N * 0.999), 0, N - 1);

        let glyph = ramp[idx];
        if (TEXTURE === 'words' && h2 < 0.4) {
          glyph = LETTER_POOL[Math.floor(h1 * LETTER_POOL.length)];
        } else if (TEXTURE === 'hearts' && ALT[idx] && h2 < 0.34) {
          glyph = ALT[idx][Math.floor(h1 * ALT[idx].length)];
        }

        const cb = clamp(0.10 + tone * 0.95 + ed * 0.20, 0, 1);

        b.fillStyle = colorAt(cb);
        b.globalAlpha = clamp(0.34 + dens * 0.70, 0, 1);
        b.fillText(glyph, c * cellW + cellW * 0.5, cy);
      }
    }
    b.globalAlpha = 1;

    buildGlow();
    console.debug(`[portrait] baked ${cols}×${rows} in ${(performance.now() - t0).toFixed(0)}ms`);
  }

  /* soft bloom layer: one blurred copy of the whole portrait */
  function buildGlow() {
    glow = document.createElement('canvas');
    glow.width = base.width;
    glow.height = base.height;
    const g = glow.getContext('2d');
    const ok = (() => {
      try { g.filter = 'blur(2px)'; return g.filter === 'blur(2px)'; } catch (e) { return false; }
    })();
    g.setTransform(baseDPR, 0, 0, baseDPR, 0, 0);
    if (ok) {
      g.filter = `blur(${Math.max(2.5, fontPx * 0.5).toFixed(1)}px)`;
      g.globalAlpha = 0.85;
      g.drawImage(base, 0, 0, gw, gh);
      g.filter = `blur(${Math.max(9, fontPx * 1.9).toFixed(1)}px)`;
      g.globalAlpha = 0.5;
      g.drawImage(base, 0, 0, gw, gh);
    } else {
      // fallback: stack a few offset copies
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.globalAlpha = 0.16;
        g.drawImage(base, Math.cos(a) * 3, Math.sin(a) * 3, gw, gh);
      }
    }
    g.filter = 'none';
    g.globalAlpha = 1;
  }

  /* ── particles ────────────────────────────────────────────────────── */
  const HEART_GLYPHS = ['♥', '♡', '✦', '✧', '·', '❀', '✿'];

  function spawnAmbient(dt) {
    if (reduceMotion) return;
    const cap = isCoarse ? 34 : 62;
    if (particles.length < cap && Math.random() < dt * (isCoarse ? 2.2 : 3.4)) {
      particles.push({
        x: rand(0, W),
        y: H + 20,
        vx: rand(-9, 9),
        vy: rand(-34, -13),
        size: rand(0.5, 1.35) * Math.max(9, cellH * 1.5),
        glyph: HEART_GLYPHS[Math.floor(rand(0, 3))],
        alpha: rand(0.06, 0.28),
        rot: rand(-0.3, 0.3),
        vr: rand(-0.5, 0.5),
        life: 0,
        ttl: rand(9, 22),
        kind: 'ambient',
      });
    }
  }

  function spawnTrail(x, y, n = 1, power = 1) {
    if (reduceMotion) return;
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(12, 70) * power;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp * 0.55,
        vy: Math.sin(a) * sp - 18,
        size: rand(0.4, 1.05) * Math.max(10, cellH * 1.5),
        glyph: HEART_GLYPHS[Math.floor(rand(0, 4))],
        alpha: rand(0.35, 0.95),
        rot: rand(-0.4, 0.4),
        vr: rand(-2.5, 2.5),
        life: 0,
        ttl: rand(0.9, 2.3),
        kind: 'trail',
      });
    }
    if (particles.length > 420) particles.splice(0, particles.length - 420);
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life > p.ttl || p.y < -80) { particles.splice(i, 1); continue; }
      p.vy += (p.kind === 'trail' ? 26 : -2) * dt;   // trail hearts sink, ambient hearts rise
      p.vx *= (1 - 1.1 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.kind === 'confetti') { p.vy += 34 * dt; p.vx += Math.sin(p.life * 2.2 + p.seed) * 26 * dt; }
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const t = p.life / p.ttl;
      let a = p.alpha;
      if (p.kind === 'ambient') a *= Math.sin(Math.PI * t);
      else a *= (1 - Math.pow(t, 1.7));
      if (a <= 0.004) continue;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot * 0.5);
      ctx.globalAlpha = a;
      ctx.font = `${p.size.toFixed(1)}px ${MONO}`;
      ctx.fillStyle = p.hot ? '#ffffff' : 'rgba(226,228,235,1)';
      ctx.shadowColor = 'rgba(235,238,250,0.85)';
      ctx.shadowBlur = p.kind === 'trail' ? 14 : 8;
      ctx.fillText(p.glyph, 0, 0);
      ctx.restore();
    }
  }

  /* ── live twinkles on the portrait ────────────────────────────────── */
  function reseedLive() {
    live = [];
    if (reduceMotion) return;
    const n = isCoarse ? 70 : 130;
    for (let i = 0; i < n; i++) live.push(newLive(true));
  }
  function newLive(seedling) {
    let c = 0, r = 0, l = 0;
    for (let tries = 0; tries < 12; tries++) {
      c = Math.floor(Math.random() * cols);
      r = Math.floor(Math.random() * rows);
      l = ((P.bright[r] || [])[c] || 0) / 100;
      if (l > 0.3) break;
    }
    return {
      c, r, l,
      t: seedling ? Math.random() * 2 : 0,
      dur: rand(0.7, 2.6),
      glyph: l > 0.72 ? '♥' : (l > 0.5 ? '✦' : '✧'),
    };
  }

  function updateLive(dt) {
    for (let i = 0; i < live.length; i++) {
      const L = live[i];
      L.t += dt;
      if (L.t > L.dur) live[i] = newLive(false);
    }
  }

  /* ── drifting love words ──────────────────────────────────────────── */
  function seedWords() {
    words = [];
    const n = isCoarse ? 9 : 15;
    for (let i = 0; i < n; i++) {
      const p = PHRASES[Math.floor(Math.random() * PHRASES.length)];
      words.push({
        text: p.t,
        x: rand(-gw * 0.1, gw * 1.05),
        y: rand(gh * 0.06, gh * 0.96),
        vx: rand(3, 11) * (Math.random() < 0.5 ? 1 : 1),
        size: Math.max(11, cellH * rand(2.0, 3.4)),
        alpha: rand(0.05, 0.12),
        wobble: rand(0, 6.28),
      });
    }
  }
  function updateWords(dt, t) {
    for (const w of words) {
      w.x += w.vx * dt;
      const wpx = measure(w.text, w.size);
      if (w.x > gw + wpx) { w.x = -wpx - rand(0, gw * 0.4); w.y = rand(gh * 0.06, gh * 0.96); }
    }
  }
  const measureCache = new Map();
  function measure(text, size) {
    const k = size.toFixed(1) + '|' + text;
    let v = measureCache.get(k);
    if (v == null) {
      ctx.save();
      ctx.font = `${size.toFixed(1)}px ${MONO}`;
      v = ctx.measureText(text).width;
      ctx.restore();
      measureCache.set(k, v);
    }
    return v;
  }

  /* ── heartbeat ────────────────────────────────────────────────────── */
  function beatEnv(t) {
    const period = 1.12;
    const p = (t % period) / period;
    const f = (x, w) => Math.exp(-Math.pow((p - x) / w, 2));
    return 0.62 * f(0.03, 0.052) + 0.38 * f(0.21, 0.062);
  }

  /* ── reveal timing ────────────────────────────────────────────────── */
  const ROW_STAGGER = 0.022;   // s between rows starting
  const ROW_DUR = 0.42;        // s for a single row to fade in

  function rowProgress(r, elapsed) {
    const jitter = rowJitter[r] || 0;
    const start = r * ROW_STAGGER + jitter;
    return clamp((elapsed - start) / ROW_DUR, 0, 1);
  }

  /* ── the frame ────────────────────────────────────────────────────── */
  function frame(now) {
    requestAnimationFrame(frame);
    const t = now / 1000;
    let dt = lastT ? t - lastT : 1 / 60;
    lastT = t;
    dt = Math.min(dt, 0.05);
    if (document.hidden) return;

    const elapsed = started ? (performance.now() - startedAt) / 1000 : 0;
    const hidden = phase === 'finale';

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (!base) return;

    const beat = beatEnv(t);
    const breath = 1 + beat * 0.009;

    // pointer parallax, smoothed
    const px = clamp(-(pointer.x - W / 2) / W, -0.6, 0.6) * 16;
    const py = clamp(-(pointer.y - H / 2) / H, -0.6, 0.6) * 12;
    smooth.x = lerp(smooth.x, px, 0.05);
    smooth.y = lerp(smooth.y, py, 0.05);

    /* — glow layer — */
    if (glow) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (0.42 + beat * 0.2) * (hidden ? 0.7 : 1);
      ctx.translate(W / 2 + smooth.x, H / 2 + smooth.y);
      ctx.scale(breath * 1.005, breath * 1.005);
      ctx.translate(-W / 2, -H / 2);
      ctx.drawImage(glow, ox, oy, gw, gh);
      ctx.restore();
    }

    /* — portrait rows (only the revealed part) — */
    const anyRevealed = started && elapsed > 0;
    const rowTop = oy;
    const srcCellH = cellH * baseDPR;
    const srcW = base.width;

    ctx.save();
    ctx.translate(W / 2 + smooth.x, H / 2 + smooth.y);
    ctx.scale(breath, breath);
    ctx.translate(-W / 2, -H / 2);

    let fullReveal = true;
    for (let r = 0; r < rows; r++) {
      const p = anyRevealed ? rowProgress(r, elapsed) : 0;
      if (p <= 0) { fullReveal = false; continue; }
      if (p < 1) fullReveal = false;
      const e = easeOut(p);
      ctx.globalAlpha = e;
      const dy = (1 - e) * cellH * 0.9;
      ctx.drawImage(
        base,
        0, r * srcCellH, srcW, srcCellH,
        ox, rowTop + r * cellH + dy, gw, cellH + 0.6
      );
    }
    ctx.globalAlpha = 1;

    if (!revealed && fullReveal && anyRevealed) {
      revealed = true;
      onRevealed();
    }

    /* — the printing head: a bright edge where the portrait is being written — */
    if (!revealed && anyRevealed) {
      const fy = oy + Math.min(rows, elapsed / ROW_STAGGER) * cellH;
      const head = ctx.createLinearGradient(0, fy - 30, 0, fy + 3);
      head.addColorStop(0, 'rgba(255,255,255,0)');
      head.addColorStop(0.8, 'rgba(255,255,255,0.16)');
      head.addColorStop(1, 'rgba(255,255,255,0.55)');
      ctx.fillStyle = head;
      ctx.fillRect(ox - 14, fy - 30, gw + 28, 33);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(ox - 14, fy, gw + 28, 1.2);
    }

    /* — CRT refresh: a band of light redraws her, top to bottom — */
    if (revealed && !reduceMotion) {
      const period = 7.5;
      const k = ((t % period) / period);
      const bandH = Math.max(48, gh * 0.16);
      const bandY = oy - bandH + k * (gh + bandH * 2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox - 20, bandY, gw + 40, bandH);
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.20 + beat * 0.08;
      ctx.drawImage(base, ox, oy, gw, gh);
      ctx.globalAlpha = 1;
      // the leading edge of the scan
      const edge = ctx.createLinearGradient(0, bandY, 0, bandY + bandH);
      edge.addColorStop(0, 'rgba(255,255,255,0)');
      edge.addColorStop(0.5, 'rgba(255,255,255,0.05)');
      edge.addColorStop(1, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = edge;
      ctx.fillRect(ox - 20, bandY, gw + 40, bandH);
      ctx.restore();
    }

    /* — live twinkles — */
    if (revealed && !reduceMotion) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const L of live) {
        const pr = L.t / L.dur;
        const env = Math.sin(Math.PI * clamp(pr, 0, 1));
        if (env < 0.05) continue;
        const cx = ox + L.c * cellW + cellW * 0.5;
        const cy = oy + L.r * cellH + cellH * 0.5;
        ctx.globalAlpha = env * 0.75;
        ctx.font = `${(fontPx * (1 + env * 0.16)).toFixed(1)}px ${MONO}`;
        ctx.fillStyle = PAL.spark;
        ctx.shadowColor = 'rgba(255,255,255,0.95)';
        ctx.shadowBlur = 12 * env;
        ctx.fillText(L.glyph, cx, cy);
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }

    /* — drifting words over her face — */
    if (words.length && started && elapsed > 1.6) {
      const fade = clamp((elapsed - 1.6) / 2.2, 0, 1);
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox - 40, oy - 40, gw + 80, gh + 80);
      ctx.clip();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = PAL.glow + '0.9)';
      ctx.shadowBlur = 18;
      for (const w of words) {
        ctx.globalAlpha = w.alpha * fade * (0.75 + 0.25 * Math.sin(t * 0.6 + w.wobble));
        ctx.font = `${w.size.toFixed(1)}px ${MONO}`;
        ctx.fillStyle = PAL.word + '1)';
        ctx.fillText(w.text, ox + w.x, oy + w.y);
      }
      ctx.restore();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }

    ctx.restore(); // portrait transform

    /* — pointer bloom — */
    if (bloom) {
      const bt = (performance.now() - bloom.t0) / 1000;
      if (bt > bloom.dur) bloom = null;
      else {
        const k = bt / bloom.dur;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = bloom.r0 + (bloom.r1 - bloom.r0) * easeOut(k);
        const g = ctx.createRadialGradient(bloom.x, bloom.y, 0, bloom.x, bloom.y, rad);
        g.addColorStop(0, `rgba(255,255,255,${0.16 * (1 - k)})`);
        g.addColorStop(0.5, `rgba(220,225,240,${0.07 * (1 - k)})`);
        g.addColorStop(1, 'rgba(200,210,230,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bloom.x, bloom.y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    /* — particles in screen space — */
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    spawnAmbient(dt);
    if (pointer.alive > 0) {
      pointer.alive -= dt;
      if (Math.random() < dt * 26) spawnTrail(pointer.x + rand(-8, 8), pointer.y + rand(-8, 8), 1, 0.6);
    }
    updateParticles(dt);
    updateLive(dt);
    updateWords(dt, t);
    drawParticles();

    // fade the hint out after a while
    if (started && elapsed > 12) hint.classList.add('fade');
  }

  /* ── acts ─────────────────────────────────────────────────────────── */
  function onRevealed() {
    setTimeout(showLetter, 260);
    setTimeout(() => hint.classList.add('show'), 1200);
  }

  /* the typed letter */
  let letterTimers = [];
  function showLetter() {
    if (phase === 'finale') return;
    phase = 'letter';
    letterEl.classList.add('show');
    letterEl.setAttribute('aria-hidden', 'false');

    const lines = (CFG.letter && CFG.letter.length) ? CFG.letter : ['i love you.'];
    const text = lines.join('\n');
    const speed = reduceMotion ? 0 : 26;
    let i = 0;

    const type = () => {
      if (phase === 'finale') return;
      i++;
      letterText.textContent = text.slice(0, i);
      if (i < text.length) {
        const ch = text[i - 1];
        const delay = ch === '\n' ? 420 : speed * (ch === ' ' ? 0.6 : 1);
        letterTimers.push(setTimeout(type, delay * rand(0.7, 1.35)));
      } else {
        caret.classList.add('hide');
        letterTimers.push(setTimeout(startFinale, 1500));
      }
    };
    if (speed === 0) {
      letterText.textContent = text;
      caret.classList.add('hide');
      letterTimers.push(setTimeout(startFinale, 2200));
    } else {
      type();
    }
  }

  function startFinale() {
    if (phase === 'finale') return;
    phase = 'finale';
    finaleEl.classList.add('show');
    finaleEl.setAttribute('aria-hidden', 'false');

    const name = (CFG.herName || '').trim();
    const title = `${CFG.finaleTitle || 'Happy Birthday'}${name ? ', ' + name : ''}`;
    finaleTitle.innerHTML = '';
    [...title].forEach((ch, i) => {
      const s = document.createElement('span');
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      s.style.animationDelay = (0.25 + i * 0.045) + 's';
      finaleTitle.appendChild(s);
    });
    finaleLine.textContent = CFG.finaleLine || '';

    // confetti of hearts
    if (!reduceMotion) {
      const n = isCoarse ? 26 : 46;
      for (let i = 0; i < n; i++) {
        setTimeout(() => {
          particles.push({
            x: rand(0, W), y: -30,
            vx: rand(-18, 18), vy: rand(20, 70),
            size: rand(0.6, 1.6) * Math.max(12, cellH * 1.8),
            glyph: HEART_GLYPHS[Math.floor(rand(0, 5))],
            alpha: rand(0.35, 0.9),
            rot: rand(-0.5, 0.5), vr: rand(-1.6, 1.6),
            life: 0, ttl: rand(6, 12),
            kind: 'confetti', hot: Math.random() < 0.35, seed: rand(0, 9),
          });
        }, i * 55);
      }
    }
    burstAt(W / 2, H / 2, 40, 1.5);
  }

  function burstAt(x, y, n = 22, power = 1) {
    spawnTrail(x, y, n, power);
    bloom = { x, y, t0: performance.now(), dur: 1.05, r0: 20, r1: Math.max(W, H) * 0.35 };
  }

  /* ── the gate ─────────────────────────────────────────────────────── */
  function begin() {
    if (started) return;
    started = true;
    startedAt = performance.now();
    document.body.classList.add('started');
    gate.setAttribute('aria-hidden', 'true');

    rowJitter = Array.from({ length: rows }, () => rand(-0.14, 0.16));

    if (CFG.musicFile) {
      song.volume = 0;
      const p = song.play();
      if (p && p.catch) p.catch(() => {});
      fadeAudio(0.55, 4000);
      musicBtn.setAttribute('aria-pressed', 'true');
    }
    setTimeout(() => burstAt(W / 2, oy + gh * 0.45, 18, 1.1), 220);
  }

  /* ── audio ────────────────────────────────────────────────────────── */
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
    song.addEventListener('error', () => { musicBtn.classList.add('unavailable'); });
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
      const start = song.volume;
      let v = start;
      clearInterval(fadeTimer);
      fadeTimer = setInterval(() => {
        v -= 0.05;
        song.volume = clamp(v, 0, 1);
        if (v <= 0) { clearInterval(fadeTimer); song.pause(); }
      }, 40);
      musicBtn.setAttribute('aria-pressed', 'false');
    }
  });

  /* ── language ticker ──────────────────────────────────────────────── */
  let langIdx = 0;
  function rotateLang() {
    langTicker.classList.add('swap');
    setTimeout(() => {
      langIdx = (langIdx + 1) % PHRASES.length;
      const p = PHRASES[langIdx];
      langWord.textContent = p.t;
      langName.textContent = p.n;
      langWord.dir = /[\u0600-\u06FF\u0590-\u05FF]/.test(p.t) ? 'rtl' : 'ltr';
      langTicker.classList.remove('swap');
    }, 480);
  }

  /* ── input ────────────────────────────────────────────────────────── */
  let lastMove = 0;
  function onMove(x, y) {
    pointer.x = x; pointer.y = y; pointer.alive = 1.1;
    const now = performance.now();
    if (now - lastMove > 34) {
      lastMove = now;
      spawnTrail(x, y, isCoarse ? 1 : 2, 0.75);
    }
  }

  window.addEventListener('pointermove', e => {
    if (!started) return;
    onMove(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('pointerdown', e => {
    if (!started) return;
    if (e.target.closest('button')) return;
    pointer.down = true;
    onMove(e.clientX, e.clientY);
    burstAt(e.clientX, e.clientY, isCoarse ? 16 : 26, 1.15);
  }, { passive: true });

  window.addEventListener('pointerup', () => { pointer.down = false; }, { passive: true });

  enterBtn.addEventListener('click', begin);

  replayBtn.addEventListener('click', e => { e.stopPropagation(); replay(); });
  againBtn.addEventListener('click', e => { e.stopPropagation(); replay(); });

  window.addEventListener('keydown', e => {
    if (e.key === 'r' || e.key === 'R') replay();
    if (e.key === 'm' || e.key === 'M') musicBtn.click();
    if (e.key === ' ' && started) { e.preventDefault(); burstAt(W / 2, H * 0.55, 30, 1.2); }
  });

  function replay() {
    letterTimers.forEach(clearTimeout);
    letterTimers = [];
    phase = 'reveal';
    revealed = false;
    startedAt = performance.now();
    letterText.textContent = '';
    letterEl.classList.remove('show');
    letterEl.setAttribute('aria-hidden', 'true');
    caret.classList.remove('hide');
    finaleEl.classList.remove('show');
    finaleEl.setAttribute('aria-hidden', 'true');
    hint.classList.remove('fade');
    particles.length = 0;
    rowJitter = Array.from({ length: rows }, () => rand(-0.14, 0.16));
    const b = replayBtn;
    b.classList.add('spin');
    setTimeout(() => b.classList.remove('spin'), 900);
  }

  /* ── resize / boot ────────────────────────────────────────────────── */
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const wasStarted = started;
      const el = performance.now() - startedAt;
      layout();
      seedWords();
      if (wasStarted) {
        // don't replay the reveal on resize
        startedAt = performance.now() - Math.max(el, 1000) * 1000;
      }
    }, 220);
  });

  window.addEventListener('visibilitychange', () => { lastT = 0; });

  function boot() {
    buildLUT();
    layout();
    seedWords();
    if (!P || !P.bright) {
      console.warn('[portrait] assets/portrait.js is missing a portrait.');
    }
    // warn (loudly, but gracefully) while the demo face is still in place
    if (P && P.source && /stand.?in|placeholder|demo|test/i.test(P.source) && demoPill) {
      demoPill.hidden = false;
      console.warn('[portrait] this is still the stand-in face — bake her photo with make-portrait.html');
    }
    requestAnimationFrame(frame);
    // gently cycle the ticker even before entering, so the gate feels alive
    setInterval(() => { if (started) rotateLang(); }, 3000);
  }

  boot();

  /* tiny state probe — handy for tests and for checking things at 2am */
  window.__love = () => ({
    phase, revealed, started,
    elapsed: started ? (performance.now() - startedAt) / 1000 : 0,
    cols, rows, particles: particles.length,
    finaleShown: finaleEl.classList.contains('show'),
  });
})();
