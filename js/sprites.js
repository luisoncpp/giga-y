'use strict';
// ---------- Procedural sprite generation (hero, enemies, shots, items, FX) ----------
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 1) { r *= f; g *= f; b *= f; }
  else { r += (255 - r) * (f - 1); g += (255 - g) * (f - 1); b += (255 - b) * (f - 1); }
  return '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}
const pal3 = c => [c, shade(c, 1.45), shade(c, 0.55)];

const HERO_PALS = [
  ['#1fa88e', '#6ff0cc', '#0b5e52'], // Nova buster
  ['#d8541c', '#ff9c5c', '#7a200c'], // Blaze Arc
  ['#3c8ce8', '#9cd4ff', '#1a4498'], // Cryo Shield
  ['#d4b418', '#fff278', '#806808'], // Spark Seeker
];
const WHITE = ['#dfe6f2', '#ffffff', '#8c96b0'];
const WHITE_D = ['#a8b0c8', '#d0d8ec', '#5c647c'];
const JOINT = '#3a3a58';
const VISOR = '#ff8a1c';
const GREY = ['#8890a0', '#c8d0e0', '#484c5c'];

// leg table: [thighX, thighY, bootX, bootY] for back (b) and front (f) legs
const HERO_POSES = {
  idle: { dy: 0, b: [12, 21, 10, 26], f: [17, 21, 16, 26] },
  blink: { dy: 0, b: [12, 21, 10, 26], f: [17, 21, 16, 26], blink: 1 },
  run0: { dy: 0, b: [11, 21, 6, 24], f: [18, 21, 19, 26] },
  run1: { dy: -1, b: [13, 20, 11, 23], f: [16, 20, 15, 26] },
  run2: { dy: 0, b: [17, 21, 18, 26], f: [12, 21, 7, 24] },
  run3: { dy: -1, b: [16, 20, 15, 26], f: [13, 20, 11, 23] },
  jump: { dy: -3, b: [12, 19, 9, 22], f: [17, 18, 18, 21] },
  fall: { dy: -2, b: [12, 19, 10, 25], f: [17, 19, 18, 22] },
  dash: { dy: 3, hx: 2, b: [10, 23, 3, 25], f: [19, 23, 21, 26] },
  wall: { dy: 0, b: [12, 21, 9, 24], f: [17, 21, 16, 26], wall: 1 },
  land: { dy: 2, b: [12, 22, 9, 26], f: [17, 22, 17, 26] },
  hurt: { dy: 0, hx: -1, b: [12, 21, 10, 26], f: [17, 21, 17, 26], hurt: 1 },
};

function drawHero(p, M, pose, shoot) {
  const Md = [M[2], M[0], shade(M[2], 0.6)];
  const dy = pose.dy, hx = pose.hx || 0;
  const leg = (L, pal, wide) => {
    const [tx, ty, bx, by] = L;
    p.r(tx, ty + (dy > 0 ? 0 : 0), 4, 5, JOINT);
    p.px(tx + 1, ty + 1, '#5a5a80');
    const bw = wide ? 8 : 7;
    p.bev(bx, by, bw, 6, pal);
    p.r(bx + bw - 3, by + 1, 2, 2, pal[1]);
    p.hl(bx, by + 5, bw, shade(pal[2], 0.7));
    p.hl(bx + 1, by + 3, bw - 2, WHITE[2]);
  };
  // back leg + back arm
  leg(pose.b, Md, false);
  const ty = 13 + dy;
  if (pose.wall) {
    p.bev(8, ty, 5, 5, Md);
    p.bev(4, ty + 2, 6, 4, WHITE_D);
    p.r(3, ty + 1, 2, 6, JOINT);
  } else if (pose.hurt) {
    p.bev(8 + hx, ty - 5, 4, 7, WHITE_D);
  } else {
    p.bev(8 + hx, ty, 5, 5, Md);
    p.bev(9 + hx, ty + 5, 4, 5, WHITE_D);
    p.r(9 + hx, ty + 10, 4, 2, JOINT);
  }
  // torso
  const tx = 11 + (hx > 0 ? 1 : hx);
  p.bev(tx, ty, 11, 7, M);
  p.bev(tx + 2, ty + 1, 6, 4, WHITE);
  p.r(tx + 4, ty + 2, 2, 2, VISOR);
  p.px(tx + 4, ty + 2, '#ffe0a0');
  p.r(tx, ty + 7, 11, 2, '#4a4a6a');
  p.r(tx + 4, ty + 7, 3, 2, '#9090b8');
  // front leg
  leg(pose.f, M, true);
  // head
  const X = 11 + hx, Y = 1 + dy;
  p.r(X + 1, Y, 9, 1, M[1]);
  p.bev(X, Y + 1, 11, 10, M);
  p.r(X + 2, Y - 1, 5, 2, WHITE[0]); p.hl(X + 2, Y - 1, 5, WHITE[1]);
  p.r(X + 1, Y + 4, 4, 4, WHITE[0]); p.r(X + 2, Y + 5, 2, 2, pose.hurt ? '#fff' : VISOR);
  p.r(X + 6, Y + 4, 5, 5, '#1c2438');
  p.r(X + 6, Y + 5, 5, 2, pose.blink ? '#7a3c10' : pose.hurt ? '#ffffff' : VISOR);
  if (!pose.blink) p.px(X + 9, Y + 5, '#ffe8a0');
  p.r(X + 6, Y + 8, 5, 2, WHITE[0]); p.hl(X + 6, Y + 9, 5, WHITE[2]);
  // front arm
  const ax = 19 + (hx > 0 ? hx : 0);
  if (pose.hurt) {
    p.bev(ax + 1, ty - 5, 5, 7, WHITE);
    p.bev(ax, ty, 6, 5, M);
  } else if (shoot) {
    p.bev(ax, ty, 6, 6, M);
    p.bev(ax + 3, ty + 2, 8, 6, WHITE);
    p.r(ax + 6, ty + 2, 1, 6, M[0]);
    p.r(ax + 11, ty + 3, 2, 4, JOINT);
    p.px(ax + 12, ty + 4, '#8080a0');
  } else {
    p.r(ax + 1, ty - 1, 4, 1, M[1]);
    p.bev(ax, ty, 6, 6, M);
    p.bev(ax + 1, ty + 6, 5, 5, WHITE);
    p.r(ax + 2, ty + 11, 3, 1, JOINT);
  }
}

const SPR = {};
function buildSprites() {
  // ---- hero ----
  SPR.hero = HERO_PALS.map(M => {
    const set = {};
    for (const k in HERO_POSES) {
      set[k] = mkSpr(paint(34, 34, p => { p.g.translate(1, 1); drawHero(p, M, HERO_POSES[k], false); }), 17, 33);
      if (k !== 'hurt' && k !== 'blink')
        set[k + 'S'] = mkSpr(paint(34, 34, p => { p.g.translate(1, 1); drawHero(p, M, HERO_POSES[k], true); }), 17, 33);
    }
    set.beam = mkSpr(paint(12, 34, p => {
      p.r(3, 0, 6, 32, M[0]); p.r(4, 0, 4, 32, M[1]); p.r(5, 0, 2, 32, '#ffffff');
    }), 6, 33);
    set.tp0 = mkSpr(paint(20, 16, p => {
      p.r(4, 8, 12, 6, M[0]); p.r(6, 4, 8, 4, M[1]); p.r(8, 0, 4, 4, '#fff'); p.r(2, 12, 16, 2, M[2]);
    }), 10, 15);
    return set;
  });
  SPR.lifeIcon = mkSpr(paint(14, 14, p => {
    const M = HERO_PALS[0];
    p.bev(2, 3, 10, 9, M); p.r(3, 2, 8, 1, M[1]); p.r(4, 1, 4, 2, WHITE[0]);
    p.r(7, 6, 5, 3, '#1c2438'); p.r(7, 6, 5, 2, VISOR); p.r(3, 6, 3, 3, WHITE[0]);
  }), 7, 14);

  // ---- player shots ----
  SPR.pellet = mkSpr(paint(10, 8, p => {
    p.r(2, 1, 6, 1, '#ffd040'); p.r(1, 2, 8, 4, '#ffd040'); p.r(2, 6, 6, 1, '#ffd040');
    p.r(3, 2, 5, 3, '#fffbe0');
  }, '#8a3a00'), 5, 4);
  SPR.charge1 = [0, 1].map(f => mkSpr(paint(20, 14, p => {
    p.r(6, 2, 10, 10, '#ffb020'); p.r(4, 4, 14, 6, '#ffb020');
    p.r(8, 4, 7, 6, '#ffe070'); p.r(10, 5, 4, 4, '#fffbe0');
    p.r(1 + f, 5, 3, 1, '#ffd040'); p.r(2 - f, 8, 3, 1, '#ffd040');
  }, '#7a3000'), 12, 7));
  SPR.charge2 = [0, 1].map(f => mkSpr(paint(32, 22, p => {
    for (let i = 0; i < 5; i++) {
      const y = 3 + i * 3 + ((i + f) & 1);
      p.r(2 + ((i * 3 + f * 2) % 5), y, 14, 3, i % 2 ? '#1880d0' : '#28a8f0');
    }
    p.circ(21, 11, 8, '#40d8ff'); p.circ(22, 11, 5, '#b8f4ff'); p.circ(23, 11, 2, '#ffffff');
  }, '#063050'), 22, 11));
  SPR.fireball = [0, 1].map(f => mkSpr(paint(14, 14, p => {
    p.circ(7, 7, 5, '#ff5010'); p.circ(8, 6, 3, '#ffb030'); p.circ(8, 6, 1, '#fff6c0');
    p.r(1, 5 + f * 2, 3, 2, '#ff8020');
  }, '#601000'), 7, 7));
  SPR.flame = [0, 1].map(f => mkSpr(paint(14, 20, p => {
    p.r(3, 10, 8, 9, '#ff5010'); p.r(4 + f, 5, 6, 6, '#ff5010'); p.r(6 - f, 1, 3, 5, '#ff7020');
    p.r(5, 11, 4, 7, '#ffb030'); p.r(6, 13, 2, 4, '#fff0b0');
  }, '#601000'), 7, 19));
  SPR.iceOrb = mkSpr(paint(14, 14, p => {
    p.circ(7, 7, 5, '#78c8ff'); p.circ(6, 6, 3, '#c8ecff'); p.r(5, 4, 2, 2, '#ffffff');
    p.px(9, 9, '#3a88e0');
  }, '#123a80'), 7, 7);
  SPR.spark = [0, 1].map(f => mkSpr(paint(16, 16, p => {
    const Y = '#ffe840';
    if (f) { p.r(7, 0, 2, 16, Y); p.r(0, 7, 16, 2, Y); }
    else { for (let i = 0; i < 14; i++) { p.px(1 + i, 1 + i, Y); p.px(14 - i, 1 + i, Y); } }
    p.circ(8, 8, 4, '#fff27a'); p.circ(8, 8, 2, '#ffffff');
  }, '#705000'), 8, 8));

  // ---- enemy shots ----
  SPR.ebullet = mkSpr(paint(8, 8, p => { p.circ(4, 4, 2, '#ff5aa0'); p.px(4, 3, '#fff'); }, '#500020'), 4, 4);
  SPR.eball = [0, 1].map(f => mkSpr(paint(14, 14, p => {
    p.circ(7, 7, 5, f ? '#ff3070' : '#ff70a0'); p.circ(7, 7, 3, '#ffc0d8'); p.circ(7, 7, 1, '#fff');
  }, '#500020'), 7, 7));
  SPR.missile = [0, 1].map(f => mkSpr(paint(16, 10, p => {
    p.bev(3, 3, 9, 4, GREY); p.r(12, 3, 2, 4, '#ff4040'); p.px(14, 4, '#ff4040'); p.px(14, 5, '#ff4040');
    p.r(3, 1, 2, 8, '#606878'); p.r(0, 4, 3, 2, f ? '#ffe060' : '#ff9020');
  }), 8, 5));
  SPR.shock = [0, 1].map(f => mkSpr(paint(16, 16, p => {
    p.r(2, 8 - f, 12, 7 + f, '#ff9020'); p.r(4, 4 - f, 8, 5, '#ffc040'); p.r(6, 1, 4 + f, 4, '#fff0a0');
    p.r(4, 11, 8, 3, '#fff0a0');
  }, '#5a2000'), 8, 15));
  SPR.icicle = mkSpr(paint(12, 20, p => {
    for (let i = 0; i < 17; i++) {
      const w = Math.max(1, 8 - Math.floor(i / 2.2));
      p.hl(6 - (w >> 1), i + 1, w, i < 3 ? '#e8f8ff' : '#90d0ff');
      p.px(6 - (w >> 1), i + 1, '#ffffff');
    }
  }, '#1a4a90'), 6, 1);
  SPR.iceSpike = mkSpr(paint(14, 10, p => {
    for (let i = 0; i < 12; i++) { const h = Math.max(1, 6 - Math.floor(i / 2)); p.vl(i + 1, 5 - (h >> 1), h, i < 3 ? '#e8f8ff' : '#90d0ff'); }
  }, '#1a4a90'), 7, 5);

  // ---- items ----
  const capsule = (s, col) => mkSpr(paint(s + 2, s + 2, p => {
    const P = pal3(col);
    p.bev(1, 1, s, s, P); p.r(1, 1 + (s >> 1) - 1, s, 2, '#ffffff');
    p.px(2, 2, '#ffffff');
  }), (s + 2) >> 1, s + 2);
  SPR.hpS = capsule(7, '#e83838');
  SPR.hpB = capsule(12, '#e83838');
  SPR.wpS = capsule(7, '#2890f0');
  SPR.wpB = capsule(12, '#2890f0');
  SPR.checkpoint = [0, 1].map(on => mkSpr(paint(10, 30, p => {
    p.bev(3, 8, 4, 20, GREY); p.bev(1, 26, 8, 3, GREY);
    p.circ(5, 5, 3, on ? '#40ff80' : '#ff4040'); p.px(4, 4, '#ffffff');
  }), 5, 30));

  // ---- FX ----
  SPR.boom = [0, 1, 2, 3, 4].map(i => mkSpr(paint(28, 28, p => {
    const c = 14;
    if (i === 0) { p.circ(c, c, 4, '#ffffff'); }
    if (i === 1) { p.circ(c, c, 8, '#ffe070'); p.circ(c, c, 5, '#ffffff'); }
    if (i === 2) { p.circ(c, c, 11, '#ff8a20'); p.circ(c, c, 8, '#ffe070'); p.circ(c, c, 4, '#ffffff'); }
    if (i === 3) { p.circ(c, c, 12, '#b83810'); p.circ(c, c, 9, '#ff8a20'); p.dith(c - 9, c - 9, 18, 18, '#ffe070'); }
    if (i === 4) { p.circ(c - 5, c - 4, 5, '#5a2a20'); p.circ(c + 5, c + 3, 5, '#5a2a20'); p.circ(c + 2, c - 6, 4, '#402020'); }
    if (i >= 3) { const g = p.g; g.globalCompositeOperation = 'destination-out'; p.circ(c, c, i === 3 ? 5 : 3, '#000'); g.globalCompositeOperation = 'source-over'; }
  }, null), 14, 14));
  SPR.hit = [0, 1, 2].map(i => mkSpr(paint(14, 14, p => {
    const r = 2 + i * 2, C = i === 2 ? '#ffb040' : '#ffffff';
    p.r(7 - r, 6, r * 2, 2, C); p.r(6, 7 - r, 2, r * 2, C);
    if (i > 0) { p.px(7 - r + 1, 7 - r + 1, '#ffe070'); p.px(6 + r - 1, 6 + r - 1, '#ffe070'); p.px(6 + r - 1, 7 - r + 1, '#ffe070'); p.px(7 - r + 1, 6 + r - 1, '#ffe070'); }
    p.r(6, 6, 2, 2, '#ffffff');
  }, null), 7, 7));
  SPR.dust = [0, 1, 2].map(i => mkSpr(paint(12, 12, p => {
    const c = ['#e0e0e8', '#a8a8b8', '#707080'][i];
    p.circ(6, 6, 2 + i, c);
    if (i === 2) { p.g.globalCompositeOperation = 'destination-out'; p.circ(6, 6, 2, '#000'); }
  }, null), 6, 6));
  SPR.orb = HERO_PALS.map(M => mkSpr(paint(14, 14, p => {
    p.circ(7, 7, 5, M[0]); p.circ(7, 7, 3, M[1]); p.circ(7, 7, 1, '#ffffff');
  }, null), 7, 7));

  // ---- weapon icons ----
  SPR.wicon = [
    paint(12, 12, p => { p.circ(6, 6, 4, HERO_PALS[0][0]); p.circ(5, 5, 2, HERO_PALS[0][1]); }),
    paint(12, 12, p => { p.r(3, 5, 6, 6, '#ff5010'); p.r(4, 2, 4, 4, '#ff7020'); p.r(5, 0, 2, 3, '#ff9030'); p.r(5, 6, 2, 4, '#ffe060'); }),
    paint(12, 12, p => { p.r(5, 0, 2, 12, '#9cd4ff'); p.r(0, 5, 12, 2, '#9cd4ff'); p.r(4, 4, 4, 4, '#ffffff'); p.px(2, 2, '#9cd4ff'); p.px(9, 9, '#9cd4ff'); p.px(9, 2, '#9cd4ff'); p.px(2, 9, '#9cd4ff'); }),
    paint(12, 12, p => { p.r(6, 0, 4, 2, '#ffe840'); p.r(4, 2, 4, 3, '#ffe840'); p.r(2, 5, 8, 2, '#ffe840'); p.r(4, 7, 3, 3, '#ffe840'); p.r(2, 10, 3, 2, '#ffe840'); }),
  ].map(c => mkSpr(c, 6, 6));
  SPR.enemyCache = {};
}

// ---------- Enemy sprites (themed palette) ----------
const ENEMY_PALS = {
  city: { m: '#5870b0', a: '#ff3040' },
  fire: { m: '#8c8478', a: '#ffcc00' },
  ice: { m: '#d8e4f0', a: '#2080ff' },
  elec: { m: '#50606c', a: '#ffe040' },
  fortress: { m: '#7040a0', a: '#40ff90' },
};
function enemySprites(theme) {
  if (SPR.enemyCache[theme]) return SPR.enemyCache[theme];
  const E = ENEMY_PALS[theme] || ENEMY_PALS.city;
  const M = pal3(E.m), A = E.a, D = '#101018';
  const S = {};
  S.walker = [0, 1, 2].map(f => mkSpr(paint(24, 24, p => {
    const l1 = f === 1 ? -1 : 0, l2 = f === 2 ? -1 : 0;
    p.bev(5, 15 + l1, 4, 5, GREY); p.r(4, 19 + l1, 6, 3, GREY[2]); p.hl(4, 19 + l1, 6, GREY[0]);
    p.bev(12, 15 + l2, 4, 5, GREY); p.r(11, 19 + l2, 6, 3, GREY[2]); p.hl(11, 19 + l2, 6, GREY[0]);
    p.bev(3, 4, 15, 12, M); p.r(4, 3, 13, 1, M[1]);
    p.r(9, 6, 8, 4, D); p.r(13, 7, 2, 2, A); p.px(13, 7, '#ffffff');
    p.vl(6, 0, 3, GREY[1]); p.px(6, 0, A);
    p.r(5, 12, 10, 2, M[2]);
    p.bev(16, 10, f === 0 ? 6 : 5, 3, GREY); p.vl(f === 0 ? 21 : 20, 10, 3, '#303040');
  }), 11, 23));
  S.drone = [0, 1].map(f => mkSpr(paint(22, 16, p => {
    const wy = f ? 3 : 8;
    p.r(1, 6, 6, 3, GREY[0]); p.r(0, wy, 3, 3, GREY[1]);
    p.r(15, 6, 6, 3, GREY[0]); p.r(19, wy, 3, 3, GREY[1]);
    p.circ(11, 7, 5, M[0]); p.r(8, 3, 4, 2, M[1]); p.r(8, 10, 7, 2, M[2]);
    p.r(10, 6, 5, 3, D); p.r(12, 7, 2, 1, A);
    p.r(10, 13, 3, 2, f ? '#ffe060' : '#ff8020');
  }), 11, 8));
  S.turret = [0, 1, 2].map(f => mkSpr(paint(18, 16, p => {
    if (f === 0) p.bev(11, 6, 7, 3, GREY);
    if (f === 1) { p.r(11, 4, 3, 3, GREY[0]); p.r(13, 2, 3, 3, GREY[0]); p.r(15, 0, 2, 2, '#303040'); }
    if (f === 2) p.bev(7, 0, 4, 6, GREY);
    p.circ(9, 10, 6, M[0]); p.r(5, 5, 5, 2, M[1]);
    p.r(8, 8, 4, 3, D); p.px(10, 9, A);
    p.bev(1, 11, 16, 5, GREY);
  }), 9, 16));
  S.hopper = [0, 1].map(f => mkSpr(paint(20, 22, p => {
    const by = f ? 2 : 7;
    const coil = (x) => { for (let y = by + 8; y < 19; y++) p.hl(x + ((y >> 1) & 1), y, 3, (y & 1) ? GREY[1] : GREY[2]); };
    coil(4); coil(12);
    p.r(3, 19, 6, 2, GREY[2]); p.r(11, 19, 6, 2, GREY[2]);
    p.bev(3, by, 14, 9, M); p.r(4, by + 7, 12, 2, M[2]);
    p.r(5, by - 2, 4, 4, '#ffffff'); p.r(11, by - 2, 4, 4, '#ffffff');
    p.r(7, by - 1, 2, 2, D); p.r(13, by - 1, 2, 2, D);
    p.r(7, by + 4, 7, 1, A);
  }), 10, 21));
  S.roller = [0, 1].map(f => mkSpr(paint(18, 18, p => {
    const SP = GREY[1];
    if (f) { p.r(2, 2, 3, 3, SP); p.r(13, 2, 3, 3, SP); p.r(2, 13, 3, 3, SP); p.r(13, 13, 3, 3, SP); }
    else { p.r(8, 0, 2, 3, SP); p.r(8, 15, 2, 3, SP); p.r(0, 8, 3, 2, SP); p.r(15, 8, 3, 2, SP); }
    p.circ(9, 9, 6, M[0]); p.circ(8, 8, 4, M[1]); p.circ(9, 9, 3, M[0]);
    p.r(7, 7, 4, 4, GREY[2]); p.r(8, 8, 2, 2, A);
  }), 9, 17));
  S.flyer = S.drone;
  return SPR.enemyCache[theme] = S;
}
