'use strict';
// ---------- Tilesets, parallax backgrounds, stage maps, tile collision ----------
function srng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}
const T_EMPTY = 0, T_SOLID = 1, T_ALT = 2, T_SPIKE = 3, T_SPIKED = 4, T_LAVA = 5, T_ICE = 6, T_DOOR = 7;
const TILE_CHARS = { '#': 1, '=': 2, '^': 3, 'v': 4, '~': 5, 'i': 6, 'D': 7 };

// ----- per-theme tile painters (16x16) -----
function spikes(p, base, tip, dark, down) {
  for (let i = 0; i < 4; i++) {
    for (let r = 0; r < 12; r++) {
      const w = Math.max(1, Math.round((r + 1) / 3));
      const y = down ? r : 15 - r;
      const x = i * 4 + 2 - (w >> 1);
      p.hl(x, y, w, r > 9 ? tip : base);
      p.px(x, y, r > 9 ? tip : shade(base, 1.3));
      if (w > 1) p.px(x + w - 1, y, dark);
    }
  }
  p.r(0, down ? 0 : 13, 16, 3, dark);
}
function bricks(p, c, l, d, off) {
  p.r(0, 0, 16, 16, c);
  for (let y = 0; y < 16; y += 8) {
    p.hl(0, y, 16, l); p.hl(0, y + 7, 16, d);
    const o = ((y >> 3) & 1) * 8 + off;
    p.vl(o % 16, y, 8, d); p.vl((o + 1) % 16, y + 1, 6, l);
  }
}
const THEMES = {
  city: {
    sky: ['#1a1038', '#2c1850', '#482266', '#6e2c6e', '#a0406c', '#d06462', '#f09060', '#ffc078'],
    tile(p, k, v) {
      if (k === 'inner' || k === 'top') {
        bricks(p, '#5e5870', '#7c7690', '#403a52', v * 4);
        if (v === 2) { p.px(4, 11, '#8a8498'); p.px(11, 3, '#8a8498'); }
      }
      if (k === 'top') {
        p.r(0, 0, 16, 7, '#46425a'); p.hl(0, 0, 16, '#c8c0d0'); p.hl(0, 1, 16, '#9690a8');
        p.hl(0, 6, 16, '#2a2640');
        if (v !== 1) p.r(3, 3, 7, 1, '#f0c040');
      }
      if (k === 'alt') {
        p.r(0, 0, 16, 16, '#b04830'); p.r(0, 0, 16, 2, '#e07850'); p.r(0, 14, 16, 2, '#6a2418');
        for (let i = 2; i < 14; i++) { p.px(i, i, '#6a2418'); p.px(15 - i, i, '#6a2418'); }
        p.r(0, 2, 2, 12, '#e07850'); p.r(14, 2, 2, 12, '#6a2418');
      }
      if (k === 'spike') spikes(p, '#b8c0d0', '#ffffff', '#4a4e60');
      if (k === 'spikeD') spikes(p, '#b8c0d0', '#ffffff', '#4a4e60', true);
    },
    far(p, w, h, R) {
      p.circ(380, 150, 26, '#ffd890'); p.circ(380, 150, 22, '#fff0c0');
      for (let x = 0; x < w;) {
        const bw = 16 + Math.floor(R() * 26), bh = 40 + Math.floor(R() * 70);
        p.r(x, h - 40 - bh, bw, bh + 40, '#2a1a48');
        for (let wy = h - 36 - bh; wy < h - 44; wy += 6) for (let wx = x + 3; wx < x + bw - 3; wx += 5) if (R() < 0.3) p.r(wx, wy, 2, 2, '#e8b060');
        x += bw + Math.floor(R() * 6);
      }
    },
    mid(p, w, h, R) {
      for (let x = 0; x < w;) {
        const bw = 30 + Math.floor(R() * 40), bh = 30 + Math.floor(R() * 50);
        p.r(x, h - 30 - bh, bw, bh + 30, '#170e2c');
        for (let k = 0; k < 4; k++) p.r(x + Math.floor(R() * bw), h - 30 - bh - 3 - Math.floor(R() * 5), 3 + Math.floor(R() * 5), 8, '#170e2c');
        if (R() < 0.5) p.vl(x + (bw >> 1), h - 50 - bh, 20, '#170e2c');
        for (let wy = h - 24 - bh; wy < h - 30; wy += 8) for (let wx = x + 4; wx < x + bw - 4; wx += 7) if (R() < 0.15) p.r(wx, wy, 3, 3, '#ff9050');
        x += bw + 10 + Math.floor(R() * 30);
      }
      // highway pillars
      for (let x = 0; x < w; x += 128) { p.r(x + 20, h - 90, 12, 90, '#221638'); p.r(x, h - 96, 128, 8, '#221638'); }
    },
  },
  fire: {
    sky: ['#140404', '#240808', '#3a0c0a', '#58120c', '#7a1c0e', '#a02c10', '#c84414'],
    tile(p, k, v) {
      bricks(p, '#3a2622', '#58403a', '#1e1210', v * 5);
      if (v === 1) { p.px(5, 4, '#ff6020'); p.px(6, 5, '#ff9030'); p.px(7, 5, '#ff6020'); p.px(12, 11, '#ff6020'); p.px(11, 12, '#ff6020'); }
      if (k === 'top') {
        p.r(0, 0, 16, 5, '#6c5c52'); p.hl(0, 0, 16, '#a89080'); p.hl(0, 4, 16, '#2a1e1a');
        p.px(2, 2, '#c8b0a0'); p.px(13, 2, '#c8b0a0'); p.r(5, 2, 6, 1, '#ff7020');
      }
      if (k === 'alt') {
        p.r(0, 0, 16, 16, '#4a3c38'); p.r(0, 0, 16, 2, '#7a6860'); p.r(0, 14, 16, 2, '#241c1a');
        p.r(3, 5, 10, 6, '#2a201e'); p.r(4, 6, 8, 1, '#ff6020'); p.r(4, 9, 8, 1, '#c03810');
      }
      if (k === 'spike') spikes(p, '#8a4030', '#ffb040', '#3a1410');
      if (k === 'spikeD') spikes(p, '#8a4030', '#ffb040', '#3a1410', true);
    },
    far(p, w, h, R) {
      for (let i = 0; i < 3; i++) {
        const cx = 80 + i * 170 + Math.floor(R() * 40), top = 70 + Math.floor(R() * 30);
        for (let y = top; y < h; y++) { const hw = 10 + (y - top) * 1.3; p.hl(cx - hw, y, hw * 2, '#34100c'); }
        p.r(cx - 10, top, 20, 3, '#ff6020'); p.r(cx - 6, top - 2, 12, 2, '#ffa030');
        for (let y = top + 3; y < top + 40; y += 3) p.px(cx - 4 + Math.floor(R() * 8), y, '#c83010');
      }
    },
    mid(p, w, h, R) {
      for (let x = 0; x < w;) {
        const bw = 20 + Math.floor(R() * 30), bh = 40 + Math.floor(R() * 60);
        p.r(x, h - bh, bw, bh, '#1c0806');
        if (R() < 0.6) { p.r(x + 4, h - bh - 30, 8, 30, '#1c0806'); p.r(x + 3, h - bh - 32, 10, 3, '#300c08'); }
        p.r(x, h - bh + 10, bw, 2, '#3a1008');
        x += bw + Math.floor(R() * 20);
      }
      for (let x = 0; x < w; x += 64) p.r(x, h - 60, 64, 6, '#260a08');
    },
  },
  ice: {
    sky: ['#1a3c88', '#2450a0', '#3068b8', '#4484cc', '#62a0dc', '#88bce8', '#b4d8f4', '#dcecfa'],
    tile(p, k, v) {
      if (k === 'ice' || k === 'iceTop') {
        p.r(0, 0, 16, 16, '#78c4ec'); p.hl(0, 0, 16, '#e8f8ff'); p.vl(0, 0, 16, '#b8e4f8');
        p.hl(0, 15, 16, '#3a88c0'); p.vl(15, 0, 16, '#3a88c0');
        for (let i = 0; i < 6; i++) p.px(3 + i, 9 - i, '#ffffff');
        p.px(11, 11, '#b8e4f8');
        if (k === 'iceTop') { p.r(0, 0, 16, 2, '#f4fcff'); p.px(4, 2, '#f4fcff'); p.px(10, 2, '#f4fcff'); }
        return;
      }
      bricks(p, '#4a6488', '#7090b4', '#2c3e5c', v * 3);
      if (k === 'top') {
        p.r(0, 0, 16, 4, '#f4faff'); p.hl(0, 4, 16, '#c0d8ee');
        p.r(2, 4, 3, 2, '#f4faff'); p.r(9, 4, 4, 2, '#f4faff'); p.px(14, 4, '#f4faff'); p.hl(0, 0, 16, '#ffffff');
      }
      if (k === 'alt') {
        p.r(0, 0, 16, 16, '#6a88a8'); p.r(0, 0, 16, 2, '#f4faff'); p.r(0, 14, 16, 2, '#34486a');
        p.r(2, 5, 12, 1, '#9ab4d0'); p.r(2, 9, 12, 1, '#9ab4d0');
      }
      if (k === 'spike') spikes(p, '#90d0f8', '#ffffff', '#2a5890');
      if (k === 'spikeD') spikes(p, '#90d0f8', '#ffffff', '#2a5890', true);
    },
    far(p, w, h, R) {
      for (let i = 0; i < 5; i++) {
        const cx = i * 110 + Math.floor(R() * 40), top = 60 + Math.floor(R() * 40);
        for (let y = top; y < h; y++) {
          const hw = (y - top) * 1.1;
          p.hl(cx - hw, y, hw * 2, '#7898c0'); p.hl(cx, y, hw, '#5a78a4');
          if (y - top < 18) { p.hl(cx - hw, y, hw * 2, '#e8f4ff'); p.hl(cx + 2, y, hw - 2, '#b8cce4'); }
        }
      }
    },
    mid(p, w, h, R) {
      p.r(0, h - 50, w, 50, '#2a4668');
      for (let x = 0; x < w; x += 9 + Math.floor(R() * 8)) {
        const th = 30 + Math.floor(R() * 30), base = h - 40;
        for (let y = 0; y < th; y++) { const hw = Math.floor(y / 2.4) + 1; p.hl(x - hw, base - th + y, hw * 2, '#1c3452'); }
        p.px(x, base - th, '#e8f4ff'); p.hl(x - 2, base - th + 6, 4, '#c8dcf0');
      }
    },
  },
  elec: {
    sky: ['#06060e', '#0c0e1c', '#121a2e', '#1a2440', '#223050', '#2c3c5e'],
    tile(p, k, v) {
      p.r(0, 0, 16, 16, '#262c36'); p.hl(0, 0, 16, '#3c4452'); p.vl(0, 0, 16, '#3c4452');
      p.hl(0, 15, 16, '#12161c'); p.vl(15, 0, 16, '#12161c');
      p.px(2, 2, '#5a6474'); p.px(13, 2, '#5a6474'); p.px(2, 13, '#5a6474'); p.px(13, 13, '#5a6474');
      if (v === 1) { p.r(0, 7, 16, 2, '#0c3040'); p.r(0, 7, 16, 1, '#30c8f0'); }
      if (v === 2) { p.r(7, 0, 2, 16, '#0c3040'); p.r(7, 0, 1, 16, '#30c8f0'); }
      if (k === 'top') {
        p.r(0, 0, 16, 4, '#e0c020');
        for (let i = -4; i < 16; i += 6) for (let j = 0; j < 4; j++) p.hl(i + j, j, 3, '#1a1a1a');
        p.hl(0, 4, 16, '#12161c');
      }
      if (k === 'alt') {
        p.r(0, 0, 16, 16, '#4a5262'); p.r(0, 0, 16, 1, '#8a94a8');
        for (let i = 2; i < 16; i += 3) p.vl(i, 2, 12, '#2a303c');
        p.r(0, 15, 16, 1, '#1a1e26');
      }
      if (k === 'spike') spikes(p, '#6a7488', '#fff060', '#1a1e26');
      if (k === 'spikeD') spikes(p, '#6a7488', '#fff060', '#1a1e26', true);
    },
    far(p, w, h, R) {
      for (let i = 0; i < 7; i++) {
        const y = 20 + Math.floor(R() * 80), x = Math.floor(R() * w);
        p.r(x, y, 80 + Math.floor(R() * 80), 8 + Math.floor(R() * 10), '#1e2a44');
        p.r(x + 10, y + 4, 60, 4, '#28365a');
      }
      for (let x = 20; x < w; x += 128) {
        const b = h - 30;
        for (let y = 0; y < 110; y++) { const hw = 2 + Math.floor(y / 8); p.hl(x - hw, b - 110 + y, 2, '#0e121e'); p.hl(x + hw - 2, b - 110 + y, 2, '#0e121e'); }
        p.r(x - 18, b - 96, 36, 3, '#0e121e'); p.r(x - 12, b - 80, 24, 2, '#0e121e');
        p.px(x - 18, b - 97, '#ff3030');
      }
    },
    mid(p, w, h, R) {
      for (let x = 0; x < w;) {
        const bw = 24 + Math.floor(R() * 40), bh = 30 + Math.floor(R() * 50);
        p.r(x, h - bh, bw, bh, '#0a0e16');
        if (R() < 0.5) { p.r(x + 6, h - bh - 16, 6, 16, '#0a0e16'); p.px(x + 8, h - bh - 17, '#40e0ff'); }
        for (let wy = h - bh + 6; wy < h; wy += 8) if (R() < 0.4) p.r(x + 4, wy, bw - 8, 1, '#123a48');
        x += bw + Math.floor(R() * 24);
      }
    },
  },
  fortress: {
    sky: ['#040208', '#08040e', '#0e0618', '#160a24', '#1e0e30'],
    tile(p, k, v) {
      p.r(0, 0, 16, 16, '#34204e'); p.hl(0, 0, 16, '#4e3470'); p.vl(0, 0, 16, '#4e3470');
      p.hl(0, 15, 16, '#1a0e2a'); p.vl(15, 0, 16, '#1a0e2a');
      p.r(3, 3, 10, 10, '#2a1840'); p.hl(3, 3, 10, '#1a0e2a'); p.hl(3, 12, 10, '#4e3470');
      if (v === 1) { p.r(5, 7, 6, 2, '#20a060'); p.r(6, 7, 4, 1, '#60ffa0'); }
      if (v === 2) { p.px(5, 5, '#8a70b0'); p.px(10, 10, '#8a70b0'); }
      if (k === 'top') {
        p.r(0, 0, 16, 4, '#8a78b0'); p.hl(0, 0, 16, '#c8b8e8'); p.hl(0, 3, 16, '#3a2a58');
        p.r(2, 1, 12, 1, '#50ff98');
      }
      if (k === 'alt') {
        p.r(0, 0, 16, 16, '#4a4a64'); p.r(0, 0, 16, 2, '#9a9ab8'); p.r(0, 14, 16, 2, '#22222e');
        p.r(4, 5, 8, 6, '#2a2a3a'); p.r(6, 7, 4, 2, '#50ff98');
      }
      if (k === 'spike') spikes(p, '#a0a0c0', '#ffffff', '#2a1a40');
      if (k === 'spikeD') spikes(p, '#a0a0c0', '#ffffff', '#2a1a40', true);
    },
    far(p, w, h, R) {
      for (let i = 0; i < 160; i++) p.px(Math.floor(R() * w), Math.floor(R() * h * 0.8), R() < 0.2 ? '#ffffff' : '#6a5a9a');
      p.circ(120, 60, 30, '#3a1a5a'); p.circ(112, 54, 26, '#5a2a80'); p.circ(108, 50, 12, '#7a4aa0');
      for (let x = 0; x < w; x += 40 + Math.floor(R() * 40)) {
        const th = 60 + Math.floor(R() * 80);
        p.r(x, h - th, 14, th, '#140a24'); p.r(x - 3, h - th, 20, 4, '#140a24'); p.px(x + 6, h - th - 2, '#ff40a0');
      }
    },
    mid(p, w, h, R) {
      for (let x = 0; x < w; x += 96) {
        p.r(x + 10, 0, 20, h, '#0e0818'); p.r(x + 8, 40, 24, 6, '#1c1030'); p.r(x + 8, 140, 24, 6, '#1c1030');
        p.r(x + 18, 0, 3, h, '#1a0e2c'); p.px(x + 19, 60 + Math.floor(R() * 60), '#50ff98');
      }
      p.r(0, h - 40, w, 40, '#0c0616');
      for (let x = 0; x < w; x += 16) p.r(x, h - 40, 10, 3, '#1c1030');
    },
  },
};

function buildTheme(name) {
  const th = THEMES[name];
  if (th.built) return th;
  const kinds = ['top', 'inner', 'alt', 'spike', 'spikeD', 'ice', 'iceTop'];
  th.tiles = {};
  for (const k of kinds) th.tiles[k] = [0, 1, 2].map(v => paint(16, 16, p => th.tile(p, k, v), null));
  th.skyC = paint(W, H, p => bandFill(p.g, th.sky, 0, H, W), null);
  th.farC = paint(512, H, p => th.far(p, 512, H, srng(name.length * 977 + 1)), null);
  th.midC = paint(512, H, p => th.mid(p, 512, H, srng(name.length * 131 + 7)), null);
  th.built = true;
  return th;
}

// ---------- Stage maps (14 rows per chunk; chunks concatenated left→right) ----------
const E10 = '..........';
const BOSS_ROOM = [
  '################', '################',
  '#..............#', '#..............#', '#..............#', '#..............#', '#..............#', '#..............#',
  'D..............#', 'D..............#', 'D..........B...#',
  '################', '################', '################',
];
const col = n => '.'.repeat(n);
const flat = (w, row10, extra = {}) => Array.from({ length: 14 }, (_, y) => y >= 11 ? '#'.repeat(w) : y === 10 ? row10.padEnd(w, '.') : (extra[y] || '').padEnd(w, '.'));
const DOOR_APPROACH = (a, b) => [
  '....' + col(10) + '######', '....' + col(10) + '######', '....' + col(10) + '######', '####' + col(10) + '######',
  '####' + col(10) + '######', '####' + col(10) + '######', '####' + col(10) + '######', '####' + col(10) + '######',
  '####' + col(16), '####' + (a || '').padEnd(16, '.'), '####' + (b || '').padEnd(16, '.'),
  '####################', '####################', '####################',
];

const LEVEL_DATA = {
  intro: {
    name: 'HIGHWAY RUINS', theme: 'city', music: 'intro', boss: 'goliath',
    chunks: [
      flat(20, '..@..............w..'),
      ['', '', '', '', '', '..............f', '', '', '', '................====',
        '...........e....####..w.', '########...#############', '########...#############', '########...#############'],
      ['', '', '', '', '', '', '...............t', '............############', '.........###############', '......##################',
        '...h..##################', '########################', '########################', '########################'],
      ['', '', '', '', '', '...........f', '', '####', '####', '####......===',
        '####.C', '#######.........########', '#######.........########', '#######.........########'],
      ['', '', '', '..................E.t...', '..............########..', '..............########..', '..............########..', '......f.......########..', '..............########..', '..............########..',
        '.........w....########..', '########################', '########################', '########################'],
      ['..............######', '..............######', '..............######', '..............######', '..............######', '..............######', '..............######', '..............######', '', '',
        '.....r.....r', '####################', '####################', '####################'],
      BOSS_ROOM,
    ],
  },
  fire: {
    name: 'MAGMA FOUNDRY', theme: 'fire', music: 'fire', boss: 'mantis',
    chunks: [
      flat(20, '..@...........w.....'),
      ['', '', '', '', '', '.............f', '', '', '..........##', '..........##..==..##',
        '...h......##......##', '######....##......##..##', '######~~~~##~~~~~~##~~##', '######~~~~##~~~~~~##~~##'],
      ['########################', '########################', 'vvvvvvvvvvvvvvvvvvvvvvvv', '', '', '', '', '', '........t', '......#####',
        '..r...#####.....r....w..', '########################', '########################', '########################'],
      ['', '', '', '', '', '', '..............f', '.............E', '.............==', '........==........==',
        '.C..................e', '#####..............#####', '#####~~~~~~~~~~~~~~#####', '#####~~~~~~~~~~~~~~#####'],
      ['', '', '...................P', '..........#...##########', '..........#...##########', '..........#...##########', '..........#...##########', '......f...#...##########', '..........#...##########', '..........#...##########',
        '....w.....#...##########', '###########...##########', '###########~~~##########', '###########~~~##########'],
      DOOR_APPROACH('.......h', '....h'),
      BOSS_ROOM,
    ],
  },
  ice: {
    name: 'GLACIER BASE', theme: 'ice', music: 'ice', boss: 'tortoise',
    chunks: [
      flat(20, '..@..........w......'),
      ['', '', '', '', '', '', '', '..........f', '', '.............iiii',
        '......h.......##', 'iiiiiiiiii....##.....iii', '##########....##.....###', '##########....##.....###'],
      ['########################', '########################', '########################', '...I.....I.....I....I...', '', '', '', '', '...........t', '..........###',
        '....h.....###......h....', '########################', '########################', '########################'],
      ['', '', '', '', '', '................f', '', '..........f..E', '............iii', '.......iii.......iii',
        '..C', 'iiiiii..............iiii', '######..............####', '######..............####'],
      ['', '', '......................L', '.............###########', '.............###########', '.............###########', '.............###########', '........f....###########', '.............###########', '.............###########',
        '....h........###########', '########################', '########################', '########################'],
      DOOR_APPROACH('.......f', '...h......w'),
      BOSS_ROOM,
    ],
  },
  elec: {
    name: 'STORM REACTOR', theme: 'elec', music: 'elec', boss: 'serpent',
    chunks: [
      flat(20, '..@...........w.....'),
      ['', '', '', '', '', '', '', '', '', '............f',
        '..w', '#######.m.........######', '#######...........######', '#######...........######'],
      ['', '', '', '', '', '..........f', '', '', '', '......==....==',
        '..................t', '####^^^^^^^^^^^^########', '########################', '########################'],
      ['', '', '', '', '...............#########', '...............#########', '...............#########', '...............#########', '...............#########', '...............#########',
        '.C........M....#########', '#######.........########', '#######.........########', '#######.........########'],
      ['', '', '', '......w.........f.....E', '##########....##########', '##########....##########', '##########....##########', '##########....##########', '##########^^^^##########', '########################',
        '########################', '########################', '########################', '########################'],
      ['..............######', '..............######', '..............######', '..............######', '####..........######', '####..........######', '####..........######', '####..........######', '####', '####...f',
        '####......t', '####################', '####################', '####################'],
      BOSS_ROOM,
    ],
  },
  final: {
    name: 'ZENITH CITADEL', theme: 'fortress', music: 'final', boss: 'zenith',
    chunks: [
      flat(20, '..@..........w......'),
      ['', '', '', '', '', '', '', '', '', '..........f',
        '..h', '######.m..........######', '######^^^^^^^^^^^^######', '########################'],
      ['', '', '...............P', '.........#....##########', '.........#....##########', '.........#....##########', '.........#....##########', '.........#....##########', '.........#....##########', '....t....#....##########',
        '.........#....##########', '##########^^^^##########', '##########^^^^##########', '########################'],
      ['', '', '.....h', '##########', '##########', '##########', '##########', '##########', '##########', '##########',
        '##########.....C....r...', '########################', '########################', '########################'],
      ['', '', '', '.................#######', '.................#######', '.................#######', '.................#######', '.................#######', '.................#######', '.............M...#######',
        '.....w....==.....#######', '########.........#######', '########^^^^^^^^^#######', '########################'],
      ['', '', '', '######', '######..........f', '######', '######....==......==', '######........==', '######', '######',
        '######.................E', '######^^^^^^^^^^^^^^####', '########################', '########################'],
      DOOR_APPROACH('..........t', '....w.....h'),
      BOSS_ROOM,
    ],
  },
};

// ---------- Loading & prerender ----------
function loadLevel(id) {
  const def = LEVEL_DATA[id];
  const rows = Array.from({ length: 14 }, () => '');
  for (const ch of def.chunks) {
    const w = Math.max(...ch.map(r => r.length));
    for (let y = 0; y < 14; y++) rows[y] += (ch[y] || '').padEnd(w, '.');
  }
  const LW = rows[0].length, LH = 14;
  const t = new Uint8Array(LW * LH);
  const L = { id, def, theme: def.theme, w: LW, h: LH, t, spawns: [], checkpoints: [], lava: [], door: null, start: { x: 32, y: 160 } };
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const c = rows[y][x];
    if (TILE_CHARS[c]) {
      t[y * LW + x] = TILE_CHARS[c];
      if (c === '~') L.lava.push([x, y]);
      if (c === 'D') {
        if (!L.door) L.door = { col: x, top: y, bot: y, h: 48, state: 'closed' };
        L.door.bot = y;
      }
    } else if (c === '@') L.start = { x: x * 16 + 8, y: (y + 1) * 16 };
    else if (c === 'C') L.checkpoints.push({ x: x * 16 + 8, y: (y + 1) * 16, on: false });
    else if (c !== '.') L.spawns.push({ k: c, x: x * 16 + 8, y: (y + 1) * 16, ent: null, seen: false, gone: false });
  }
  L.bossRoomX = L.door ? L.door.col * 16 : LW * 16 - W;
  // prerender static tiles
  const th = buildTheme(def.theme);
  L.theme = def.theme;
  L.th = th;
  L.canvas = makeCanvas(LW * 16, LH * 16);
  const g = L.canvas.getContext('2d');
  const R = srng(id.length * 31 + 5);
  const isS = (x, y) => { const v = tileAt2(L, x, y); return v === 1 || v === 2 || v === 6 || v === 7; };
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    const v = t[y * LW + x], vr = Math.floor(R() * 3);
    let img = null;
    if (v === 1) img = th.tiles[isS(x, y - 1) || y === 0 ? 'inner' : 'top'][vr];
    else if (v === 2) img = th.tiles.alt[0];
    else if (v === 3) img = th.tiles.spike[0];
    else if (v === 4) img = th.tiles.spikeD[0];
    else if (v === 6) img = th.tiles[isS(x, y - 1) ? 'ice' : 'iceTop'][0];
    if (!img) continue;
    g.drawImage(img, x * 16, y * 16);
    if (v === 1 || v === 6) {
      if (!isS(x - 1, y)) { g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x * 16, y * 16, 1, 16); }
      if (!isS(x + 1, y)) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x * 16 + 15, y * 16, 1, 16); }
      if (!isS(x, y + 1) && y < LH - 1) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x * 16, y * 16 + 14, 16, 2); }
    }
  }
  return L;
}
function tileAt2(L, tx, ty) {
  if (tx < 0 || tx >= L.w) return 1;
  if (ty < 0 || ty >= L.h) return 0;
  return L.t[ty * L.w + tx];
}

// ---------- Collision helpers ----------
function tileAt(tx, ty) { return tileAt2(G.level, tx, ty); }
const isSolidT = v => v === 1 || v === 2 || v === 6 || v === 7;
function solidAt(px, py) { return isSolidT(tileAt(Math.floor(px / 16), Math.floor(py / 16))); }
function boxTouches(x, y, w, h, pred) {
  const x0 = Math.floor(x / 16), x1 = Math.floor((x + w - 0.01) / 16);
  const y0 = Math.floor(y / 16), y1 = Math.floor((y + h - 0.01) / 16);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (pred(tileAt(tx, ty))) return true;
  return false;
}
function moveX(e, dx) {
  if (!dx) return false;
  e.x += dx;
  const y0 = Math.floor(e.y / 16), y1 = Math.floor((e.y + e.h - 0.01) / 16);
  if (dx > 0) {
    const tx = Math.floor((e.x + e.w - 0.01) / 16);
    for (let ty = y0; ty <= y1; ty++) if (isSolidT(tileAt(tx, ty))) { e.x = tx * 16 - e.w; return true; }
  } else {
    const tx = Math.floor(e.x / 16);
    for (let ty = y0; ty <= y1; ty++) if (isSolidT(tileAt(tx, ty))) { e.x = (tx + 1) * 16; return true; }
  }
  return false;
}
function moveY(e, dy) {
  if (!dy) return false;
  e.y += dy;
  const x0 = Math.floor(e.x / 16), x1 = Math.floor((e.x + e.w - 0.01) / 16);
  if (dy > 0) {
    const ty = Math.floor((e.y + e.h - 0.01) / 16);
    for (let tx = x0; tx <= x1; tx++) if (isSolidT(tileAt(tx, ty))) { e.y = ty * 16 - e.h; return true; }
  } else {
    const ty = Math.floor(e.y / 16);
    for (let tx = x0; tx <= x1; tx++) if (isSolidT(tileAt(tx, ty))) { e.y = (ty + 1) * 16; return true; }
  }
  return false;
}
const onGroundTile = e => solidAt(e.x + 1, e.y + e.h + 0.5) || solidAt(e.x + e.w - 1, e.y + e.h + 0.5);
const groundType = e => {
  const a = tileAt(Math.floor((e.x + 2) / 16), Math.floor((e.y + e.h + 0.5) / 16));
  const b = tileAt(Math.floor((e.x + e.w - 2) / 16), Math.floor((e.y + e.h + 0.5) / 16));
  return a === T_ICE || b === T_ICE ? T_ICE : isSolidT(a) ? a : b;
};

// ---------- Door ----------
function doorUpdate() {
  const d = G.level.door; if (!d) return;
  if (d.state === 'opening') { d.h -= 1.5; if (d.h <= 0) { d.h = 0; d.state = 'open'; setDoorTiles(0); } }
  else if (d.state === 'closing') { d.h += 1.5; if (d.h >= 48) { d.h = 48; d.state = 'closed'; } }
}
function setDoorTiles(v) {
  const d = G.level.door, L = G.level;
  for (let y = d.top; y <= d.bot; y++) L.t[y * L.w + d.col] = v;
}

// ---------- Draw ----------
function drawBackground() {
  const th = G.level.th, cx = G.camx;
  ctx.drawImage(th.skyC, 0, 0);
  const drawLayer = (c, f) => {
    const o = -Math.floor((cx * f) % 512);
    ctx.drawImage(c, o, 0); ctx.drawImage(c, o + 512, 0);
  };
  drawLayer(th.farC, 0.12);
  drawLayer(th.midC, 0.35);
}
function drawLevelTiles() {
  const L = G.level, cx = G.camx;
  const sx0 = clamp(cx, 0, L.canvas.width - W);
  ctx.drawImage(L.canvas, sx0, 0, W, H, sx0 - cx, 0, W, H);
  // animated lava
  for (const [x, y] of L.lava) {
    const sx = x * 16 - cx; if (sx < -16 || sx > W) continue;
    const sy = y * 16, top = tileAt(x, y - 1) !== T_LAVA;
    ctx.fillStyle = '#d83810'; ctx.fillRect(sx, sy, 16, 16);
    ctx.fillStyle = '#ff7020';
    for (let i = 0; i < 16; i += 4) ctx.fillRect(sx + i, sy + 6 + Math.round(Math.sin((G.t + x * 16 + i) * 0.08 + y) * 3), 3, 2);
    if (top) {
      for (let i = 0; i < 16; i++) {
        const hh = 2 + Math.round(Math.sin((G.t * 0.12) + (x * 16 + i) * 0.4) * 1.5);
        ctx.fillStyle = '#ffd040'; ctx.fillRect(sx + i, sy, 1, hh);
        ctx.fillStyle = '#ffa020'; ctx.fillRect(sx + i, sy + hh, 1, 2);
      }
    }
  }
  // door shutter
  const d = L.door;
  if (d && d.h > 0) {
    const sx = d.col * 16 - cx, sy = d.top * 16;
    ctx.fillStyle = '#2a2a3a'; ctx.fillRect(sx, sy, 16, d.h);
    for (let y = 0; y < d.h; y += 6) {
      ctx.fillStyle = '#8a90a8'; ctx.fillRect(sx + 1, sy + y, 14, 4);
      ctx.fillStyle = '#c8cce0'; ctx.fillRect(sx + 1, sy + y, 14, 1);
      ctx.fillStyle = '#4a4e62'; ctx.fillRect(sx + 1, sy + y + 4, 14, 1);
    }
    ctx.fillStyle = (G.t >> 3) & 1 ? '#ff4040' : '#ffa040';
    ctx.fillRect(sx + 6, sy + Math.max(0, d.h - 8), 4, 3);
  }
}
