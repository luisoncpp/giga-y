'use strict';
// ---------- Display: fixed logical resolution, integer-scaled blit ----------
const W = 256, H = 224, TS = 16;
const screenCv = document.getElementById('screen');
const sctx = screenCv.getContext('2d');
const buf = document.createElement('canvas');
buf.width = W; buf.height = H;
const ctx = buf.getContext('2d');
ctx.imageSmoothingEnabled = false;
let VIEW = { s: 1, ox: 0, oy: 0 };

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const cw = Math.floor(innerWidth * dpr), ch = Math.floor(innerHeight * dpr);
  screenCv.width = cw; screenCv.height = ch;
  screenCv.style.width = innerWidth + 'px';
  screenCv.style.height = innerHeight + 'px';
  const s = Math.max(1, Math.floor(Math.min(cw / W, ch / H)));
  VIEW = { s, ox: Math.floor((cw - W * s) / 2), oy: Math.floor((ch - H * s) / 2) };
  sctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

function present() {
  sctx.imageSmoothingEnabled = false;
  sctx.fillStyle = '#000';
  sctx.fillRect(0, 0, screenCv.width, screenCv.height);
  sctx.drawImage(buf, 0, 0, W, H, VIEW.ox, VIEW.oy, W * VIEW.s, H * VIEW.s);
}

// ---------- Global game state ----------
const G = {
  state: 'title', t: 0, camx: 0, camy: 0,
  level: null, player: null, boss: null,
  ents: [], pshots: [], eshots: [], fx: [],
  lives: 3, shake: 0,
  progress: { intro: false, mantis: false, tortoise: false, serpent: false },
};

function saveGame() {
  try { localStorage.setItem('novavanguard_save', JSON.stringify(G.progress)); } catch (e) {}
}
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem('novavanguard_save'));
    if (s && typeof s === 'object') { Object.assign(G.progress, s); return true; }
  } catch (e) {}
  return false;
}
function hasSave() {
  try { return !!localStorage.getItem('novavanguard_save'); } catch (e) { return false; }
}

// ---------- Input (keyboard + gamepad) ----------
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  KeyZ: 'jump', KeyJ: 'jump', Space: 'jump',
  KeyX: 'shoot', KeyK: 'shoot',
  KeyC: 'dash', KeyL: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
  KeyQ: 'prev', KeyE: 'next',
  Enter: 'start', Escape: 'start', KeyP: 'start',
  KeyM: 'mute',
};
const keyState = {}, keyHit = {};
let inCur = {}, inPrev = {};
let anyKeyHit = false;
window.addEventListener('keydown', e => {
  const a = KEYMAP[e.code];
  if (a) { keyState[a] = true; keyHit[a] = true; e.preventDefault(); }
  anyKeyHit = true;
});
window.addEventListener('keyup', e => {
  const a = KEYMAP[e.code];
  if (a) { keyState[a] = false; e.preventDefault(); }
});
window.addEventListener('blur', () => { for (const k in keyState) keyState[k] = false; });
window.addEventListener('mousedown', () => { anyKeyHit = true; });

const PADMAP = { 0: 'jump', 2: 'shoot', 1: 'dash', 3: 'dash', 4: 'prev', 5: 'next', 6: 'prev', 7: 'next',
  9: 'start', 8: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

function inputUpdate() {
  inPrev = inCur;
  inCur = Object.assign({}, keyState, keyHit);
  for (const k in keyHit) delete keyHit[k];
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue;
    p.buttons.forEach((b, i) => { if (b.pressed && PADMAP[i]) { inCur[PADMAP[i]] = true; anyKeyHit = true; } });
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    if (ax < -0.5) inCur.left = true;
    if (ax > 0.5) inCur.right = true;
    if (ay < -0.5) inCur.up = true;
    if (ay > 0.5) inCur.down = true;
  }
}
const btn = a => !!inCur[a];
const btnp = a => !!inCur[a] && !inPrev[a];
const btnr = a => !inCur[a] && !!inPrev[a];

// ---------- Math utils ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const sign = v => v < 0 ? -1 : v > 0 ? 1 : 0;
const approach = (v, t, s) => v < t ? Math.min(v + s, t) : Math.max(v - s, t);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const cx = e => e.x + e.w / 2;
const cy = e => e.y + e.h / 2;

// ---------- Procedural pixel-art helpers ----------
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return c;
}

// Painter: rects, pixel runs, bevels, circles. Optional auto-outline pass.
function paint(w, h, fn, ol = '#0c0a14') {
  const c = makeCanvas(w, h), g = c.getContext('2d');
  const p = {
    g,
    r(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); },
    px(x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); },
    hl(x, y, n, col) { g.fillStyle = col; g.fillRect(x, y, n, 1); },
    vl(x, y, n, col) { g.fillStyle = col; g.fillRect(x, y, 1, n); },
    // bevel: [base, light, dark]
    bev(x, y, w, h, pal) {
      g.fillStyle = pal[0]; g.fillRect(x, y, w, h);
      g.fillStyle = pal[1]; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h);
      g.fillStyle = pal[2]; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x + w - 1, y, 1, h);
    },
    circ(cx, cy, r, col) {
      g.fillStyle = col;
      for (let y = -r; y <= r; y++) {
        const hw = Math.floor(Math.sqrt(r * r - y * y + r * 0.8));
        g.fillRect(cx - hw, cy + y, hw * 2 + 1, 1);
      }
    },
    ring(cx, cy, r, col) {
      g.fillStyle = col;
      for (let a = 0; a < 64; a++) {
        const t = a / 64 * Math.PI * 2;
        g.fillRect(Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 1, 1);
      }
    },
    // dithered checker fill
    dith(x, y, w, h, col, ph = 0) {
      g.fillStyle = col;
      for (let j = 0; j < h; j++) for (let i = (j + ph) & 1; i < w; i += 2) g.fillRect(x + i, y + j, 1, 1);
    },
  };
  fn(p);
  if (ol) outline(c, ol);
  return c;
}

function outline(c, col) {
  const g = c.getContext('2d');
  const w = c.width, h = c.height;
  const id = g.getImageData(0, 0, w, h), d = id.data;
  const src = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) src[i] = d[i * 4 + 3] > 0 ? 1 : 0;
  const r = parseInt(col.slice(1, 3), 16), gg = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (src[i]) continue;
    if ((x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])) {
      d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
    }
  }
  g.putImageData(id, 0, 0);
}

function flipCanvas(c) {
  const f = makeCanvas(c.width, c.height), g = f.getContext('2d');
  g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0);
  return f;
}
function silhouette(c, col) {
  const s = makeCanvas(c.width, c.height), g = s.getContext('2d');
  g.drawImage(c, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return s;
}
// sprite = canvas + flipped copy + anchor point (ax, ay)
function mkSpr(c, ax, ay) {
  return { c, f: flipCanvas(c), ax: ax === undefined ? c.width >> 1 : ax, ay: ay === undefined ? c.height : ay, w: c.width, h: c.height, sil: {} };
}
function drawSpr(s, x, y, flip, flash) {
  if (!s) return;
  let img = flip ? s.f : s.c;
  if (flash) {
    const k = flash + (flip ? 'f' : 'n');
    if (!s.sil[k]) s.sil[k] = silhouette(img, flash);
    img = s.sil[k];
  }
  const ax = flip ? s.w - s.ax : s.ax;
  ctx.drawImage(img, Math.round(x - ax), Math.round(y - s.ay));
}
// world-space draw
function drawW(s, x, y, flip, flash) { drawSpr(s, x - G.camx, y - G.camy, flip, flash); }

// ---------- Bitmap font (5x7) ----------
const GLYPHS = {
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [14,17,16,16,16,17,14], D: [30,17,17,17,17,17,30],
  E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16], G: [14,17,16,23,17,17,15], H: [17,17,17,31,17,17,17],
  I: [14,4,4,4,4,4,14], J: [7,2,2,2,2,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31],
  M: [17,27,21,21,17,17,17], N: [17,25,21,19,17,17,17], O: [14,17,17,17,17,17,14], P: [30,17,17,30,16,16,16],
  Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17], S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4],
  U: [17,17,17,17,17,17,14], V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,21,10], X: [17,17,10,4,10,17,17],
  Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
  0: [14,17,19,21,25,17,14], 1: [4,12,4,4,4,4,14], 2: [14,17,1,2,4,8,31], 3: [31,2,4,2,1,17,14],
  4: [2,6,10,18,31,2,2], 5: [31,16,30,1,1,17,14], 6: [6,8,16,30,17,17,14], 7: [31,1,2,4,8,8,8],
  8: [14,17,17,14,17,17,14], 9: [14,17,17,15,1,2,12],
  ' ': [0,0,0,0,0,0,0], '.': [0,0,0,0,0,12,12], ',': [0,0,0,0,12,4,8], '!': [4,4,4,4,4,0,4],
  '?': [14,17,1,2,4,0,4], '-': [0,0,0,31,0,0,0], ':': [0,12,12,0,12,12,0], "'": [4,4,8,0,0,0,0],
  '/': [1,1,2,4,8,16,16], '>': [8,4,2,1,2,4,8], '<': [2,4,8,16,8,4,2], '(': [2,4,8,8,8,4,2],
  ')': [8,4,2,2,2,4,8], '*': [0,17,10,4,10,17,0], '=': [0,0,31,0,31,0,0], '+': [0,4,4,31,4,4,0],
  '&': [12,18,20,8,21,18,13], '#': [10,31,10,10,31,10,0],
};
const GLYPH_KEYS = Object.keys(GLYPHS);
const GLYPH_IDX = {};
GLYPH_KEYS.forEach((k, i) => GLYPH_IDX[k] = i);
const fontCache = {};
function fontAtlas(col) {
  if (fontCache[col]) return fontCache[col];
  const c = makeCanvas(GLYPH_KEYS.length * 6, 7), g = c.getContext('2d');
  g.fillStyle = col;
  GLYPH_KEYS.forEach((k, i) => {
    const rows = GLYPHS[k];
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) if (rows[y] & (16 >> x)) g.fillRect(i * 6 + x, y, 1, 1);
  });
  return fontCache[col] = c;
}
const textWidth = s => s.length * 6 - 1;
function text(str, x, y, col = '#fff', align = 'left', shadow = '#000') {
  str = String(str).toUpperCase();
  if (align === 'center') x -= textWidth(str) >> 1;
  else if (align === 'right') x -= textWidth(str);
  x = Math.round(x); y = Math.round(y);
  const pass = (atlas, ox, oy) => {
    for (let i = 0; i < str.length; i++) {
      const gi = GLYPH_IDX[str[i]];
      if (gi === undefined) continue;
      ctx.drawImage(atlas, gi * 6, 0, 5, 7, x + i * 6 + ox, y + oy, 5, 7);
    }
  };
  if (shadow) pass(fontAtlas(shadow), 1, 1);
  pass(fontAtlas(col), 0, 0);
}

// Dithered vertical gradient bands (SNES-style limited palette sky)
function bandFill(g, cols, y0, y1, w) {
  const n = cols.length, bh = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const a = Math.floor(y0 + i * bh), b = Math.floor(y0 + (i + 1) * bh);
    g.fillStyle = cols[i]; g.fillRect(0, a, w, b - a);
    if (i < n - 1) {
      g.fillStyle = cols[i + 1];
      for (let yy = b - 2; yy < b; yy++) for (let x = (yy & 1); x < w; x += 2) g.fillRect(x, yy, 1, 1);
    }
  }
}
