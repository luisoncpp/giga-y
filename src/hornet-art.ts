'use strict';
// ===== VERDANT HORNET art (Overgrown Bioforge boss) =====
// Procedural pixel art built with the shared Raptor kit (raptorKit). Palette family from assets/overgrown-bioforge-v3: emerald glass
// body, yellow-green leaf plates, copper/amber trim and glass wings. Each pose is a 64x56 canvas, anchor (32, 46): the 24x28 hitbox
// occupies columns 20-43 and rows 18-45, so the sprite is drawn at feet + 1 like the other bosses. Facing right; the game mirrors it.
interface HornetSprites {
  entry: Sprite; hover0: Sprite; hover1: Sprite; warnFan: Sprite; fanFire: Sprite; warnDive: Sprite; dive: Sprite;
  warnPods: Sprite; pods: Sprite; ground: Sprite; stun: Sprite; death: Sprite; needle: Sprite; pod: Sprite[];
}
interface HornetPose {
  dy?: number; head?: number; wing?: number; far?: number; curl?: number; ant?: number; glow?: boolean; eye?: string; legs?: boolean; open?: number;
  fx?: (p: Painter) => void;
}
const HORNET_RAMPS = {
  E: ['#073b3c', '#12634d', '#28936b', '#67bc91', '#b8e8c4'],   // emerald body
  Ef: ['#052b30', '#0d4a3e', '#1c7355', '#3f9a76', '#73c29a'],  // far-side body
  Y: ['#092c2b', '#125b36', '#408e38', '#a4d64c', '#e4f59c'],   // yellow-green leaf plates
  Cu: ['#552c2e', '#9c5139', '#cd854b', '#f3bd69', '#ffe2a0'],  // copper and amber trim
  W: ['#28936b', '#67bc91', '#a8e3c0', '#d8f6df', '#ffffff'],   // glass wings
  Wf: ['#12634d', '#28936b', '#4fae82', '#82cfa4', '#b8e8c4'],  // far wings
  D: ['#0e1224', '#1a2136', '#2b3856', '#44587c'],
  GLOW: ['#9c5139', '#e0902e', '#ffc84a', '#ffe9a0', '#ffffff'],  // charged stripes and sting
};
let HORNET_DRAFT_SPRITES: HornetSprites | null = null;
function hornetDraftSprites(): HornetSprites {
  if (HORNET_DRAFT_SPRITES) return HORNET_DRAFT_SPRITES;
  const K = raptorKit(), { E, Ef, Y, Cu, W, Wf, D, GLOW } = HORNET_RAMPS;
  // A glass wing: three overlapping chisel feathers fanned from the shoulder (angle in degrees, -90 is straight up).
  const wing2 = (sx: number, sy: number, deg: number, R: string[], B: string[]) =>
    [K.F(sx, sy, deg, 21, 3.6, R, 1, undefined, B[0]), K.F(sx, sy, deg + 16, 16, 3, R, 1, undefined, B[0]), K.F(sx, sy, deg - 14, 15, 2.6, R, 1, undefined, B[0])];
  const art = (o: HornetPose) => mkSpr(selout(paint(64, 56, p => {
    const dy = o.dy || 0, hd = o.head || 0, curl = o.curl || 0, lit = o.glow ? GLOW : Cu, hx = 38, hy = 29 + dy + hd;
    const ax = 20, ay = 31 + dy, bx = 8 - curl * 0.4, by = 33 + dy + curl;   // abdomen root and tip
    const ang = Math.atan2(by - ay, bx - ax);
    // far wing, then far legs
    K.group(p, wing2(28, 22 + dy, o.far === undefined ? (o.wing || -112) + 14 : o.far, Wf, Ef));
    if (o.legs) K.group(p, [K.C(30, 36 + dy, 28, 45, 1.3, 1, D), K.C(35, 36 + dy, 36, 45, 1.3, 1, D)]);
    // abdomen: tapering emerald capsule with three copper bands and a barbed sting at the tip
    const sting = K.P([[bx + 1, by - 2.5], [bx - 7, by + 2 + curl * 0.3], [bx + 1, by + 2.5]], lit, true);
    const abd = K.C(ax, ay, bx + 3, by, 6.2, 3, E);
    const bands = [0.25, 0.5, 0.75].map(t => K.E(ax + (bx + 3 - ax) * t, ay + (by - ay) * t, 1.2, 5.2 - t * 3, ang + Math.PI / 2, lit, true));
    K.group(p, [sting, abd]);
    K.group(p, bands);
    // thorax with a yellow-green back plate and a copper chest shield
    K.group(p, [K.E(29, 28 + dy, 7, 6.6, 0, E), K.E(28, 25 + dy, 5, 3, 0, Y), K.E(32, 31 + dy, 3, 3.4, 0, Cu, true)]);
    // petiole and head: leaf-green skull, dark visor with a large compound eye, copper mandibles
    K.group(p, [K.C(33, 29 + dy, hx - 1, hy, 2.6, 3, E), K.E(hx + 1, hy, 6, 5.4, 0, Y)]);
    const ey = o.eye || '#ffcc78';
    p.r(hx - 1, hy - 3, 6, 4, D[0]); p.r(hx, hy - 2, 4, 2, ey); p.px(hx + 3, hy - 3, '#fff3c4'); p.px(hx, hy - 2, '#fff3c4');
    const op = o.open || 0;
    K.group(p, [K.C(hx + 3, hy + 3, hx + 6 + op, hy + 6 + op, 1.1, 0.5, Cu), K.C(hx + 1, hy + 4, hx + 3, hy + 7 + op, 1, 0.5, Cu)]);
    // antennae: two jointed filaments from the brow, spread and tipped with glowing buds while warning
    const an = o.ant || 0;
    for (const [sx, k] of [[hx, 0], [hx + 3, 1]]) {
      const tx = sx + 3 + an * (k ? 1 : 0.6), ty = hy - 9 - an * (k ? 0.6 : 1) - k;
      p.px(sx, hy - 5, Y[3]); p.px((sx + tx) >> 1, hy - 7 - (an >> 1), Y[3]); p.px(Math.round(tx), Math.round(ty), an ? '#ffe9a0' : Y[4]);
      if (an) p.px(Math.round(tx), Math.round(ty) - 1, '#ffffff');
    }
    // near wing last so it overlaps the thorax
    K.group(p, wing2(27, 22 + dy, o.wing || -112, W, E));
    if (o.fx) o.fx(p);
  }, null)), 32, 46);
  const S: HornetSprites = {
    entry: art({ dy: 1, head: 3, curl: -3, wing: -140, legs: true }),
    hover0: art({ wing: -118 }),
    hover1: art({ dy: 1, wing: -62, far: -52 }),
    warnFan: art({ head: -1, ant: 5, wing: -128, eye: '#ff7a3c', fx: p => { p.px(46, 19, '#ffffff'); p.px(41, 15, '#ffe9a0'); } }),
    fanFire: art({ head: 1, ant: 2, open: 2, wing: -90, eye: '#fff3c4', fx: p => { for (const dy of [-5, 0, 5]) p.hl(49, 30 + dy, 3, '#e4f59c'); } }),
    warnDive: art({ dy: -1, head: 3, curl: 9, ant: 3, wing: -150, eye: '#ff7a3c', glow: true }),
    dive: art({ dy: 2, head: 7, curl: -9, wing: -172, far: -166, eye: '#fff3c4', glow: true, fx: p => { p.hl(4, 22, 6, '#b8e8c4'); p.hl(8, 40, 7, '#b8e8c4'); } }),
    warnPods: art({ curl: 6, wing: -122, glow: true, eye: '#ffc84a', fx: p => { p.px(9, 41, '#ffffff'); p.px(12, 43, '#ffe9a0'); p.px(6, 38, '#ffe9a0'); } }),
    pods: art({ curl: 3, wing: -96, glow: true, fx: p => { p.px(7, 44, '#ffffff'); p.px(11, 46, '#ffc84a'); p.px(4, 42, '#ffc84a'); } }),
    ground: art({ dy: 0, head: 1, curl: -1, wing: -150, far: -140, legs: true }),
    stun: art({ dy: 1, head: 6, curl: -4, wing: -158, far: -150, eye: '#ffffff', legs: true, fx: p => { p.px(42, 20, '#ffffff'); p.px(30, 17, '#b8e8c4'); p.px(47, 25, '#b8e8c4'); } }),
    death: art({ dy: 3, head: 8, curl: -6, wing: -164, far: -156, eye: D[0], legs: true }),
    needle: mkSpr(paint(8, 8, p => p.map(['...xx...', '..xyyx..', '.xyywyx.', 'xyywwyyx', 'xcyywyyx', '.xcyyyx.', '..xccx..', '...xx...'], 0, 0, { x: OL, y: Y[3], w: Y[4], c: Cu[3] }), null), 4, 4),
    pod: [],
  };
  // 12x12 seed pods: a green husk with a copper cap; the second frame is charged (amber core) for the last 15 ticks before it fires.
  const pod = (core: string, ring: string) => mkSpr(paint(12, 12, p => p.map(['...xxxxxx...', '..xYYYYYYx..', '.xYyyyyyyYx.', 'xYyyccccyyYx', 'xYycrrrrcyYx', 'xYycrrrrcyYx', 'xYycrrrrcyYx', 'xYyyccccyyYx', '.xYyyyyyyYx.', '..xkYYYYkx..', '...xkkkkx...', '....xxxx....'], 0, 0, { x: OL, Y: Y[1], y: Y[2], c: ring, r: core, k: Cu[1] }), null), 6, 6);
  S.pod = [pod(Y[3], Y[4]), pod('#ffe9a0', '#e0902e')];
  return HORNET_DRAFT_SPRITES = S;
}

// Checkerboard-guided v2 poses preserve the recovered native pixels. Extra canvas height is transparent padding for raised wings.
// The (32,54) anchor preserves the encounter's world foot position; projectiles keep the procedural draft art.
let HORNET_SPRITES: HornetSprites | null = null;
function hornetSprites(): HornetSprites {
  if (HORNET_SPRITES) return HORNET_SPRITES;
  const pose = (key: typeof HORNET_POSE_KEYS[number]) => {
    const frame = HORNET_PIXEL_FRAMES[key];
    return mkSpr(paint(64, 64, p => p.map(frame.rows, frame.x, frame.y, HORNET_PIXEL_PAL), null), 32, 54);
  };
  const draft = hornetDraftSprites();
  return HORNET_SPRITES = {
    entry: pose('entry'), hover0: pose('hover0'), hover1: pose('hover1'), warnFan: pose('warnFan'), fanFire: pose('fanFire'),
    warnDive: pose('warnDive'), dive: pose('dive'), warnPods: pose('warnPods'), pods: pose('pods'), ground: pose('ground'),
    stun: pose('stun'), death: pose('death'), needle: draft.needle, pod: draft.pod,
  };
}

// Integer 2x head-and-shoulders crop from the approved front anchor, matching the select/intro bust contract.
let HORNET_PORTRAIT: Sprite | null = null;
function hornetPortrait(): Sprite {
  return HORNET_PORTRAIT || (HORNET_PORTRAIT = mkSpr(paint(40, 40, p => {
    HORNET_PORTRAIT_ROWS.forEach((row, y) => {
      [...row].forEach((cell, x) => { if (cell !== '.') p.r(x * 2, y * 2, 2, 2, HORNET_PIXEL_PAL[cell]); });
    });
  }, null), 20, 40));
}
