'use strict';
// ===== GRAVITON BEETLE art (JACKPOT ORBIT boss) =====
// Checkerboard-guided native maps are the live body/portrait. The procedural Raptor-kit draft remains for comparison and chip/coin art.
// Every pose is a 64x52 canvas with anchor (32, 42): the 30x26 hitbox occupies columns 17-46 and rows 15-40, so the sprite is drawn at
// feet + 1 like the other bosses (row 41 is the first floor row). Facing right; the game mirrors it. Casino skin only: no real casino
// names or branding. Gold shell plates, the navy belly and the blue legs are separate colour families so they read apart at 1x.
interface BeetleSprites {
  entry: Sprite; idle0: Sprite; idle1: Sprite; warnRoll: Sprite; roll0: Sprite; roll1: Sprite; rest: Sprite; warnBolts: Sprite; bolt: Sprite;
  patch: Sprite; stun: Sprite; death: Sprite; chip: Sprite[]; coin: Sprite[];
}
interface BeetlePose {
  dy?: number; head?: number; lean?: number; open?: number; ant?: number; fan?: string[]; glow?: boolean; crack?: boolean; eye?: string; legs?: keyof typeof BEETLE_LEGS;
  fx?: (p: Painter) => void;
}
type BeetleKit = ReturnType<typeof raptorKit>;
const BEETLE_RAMPS = {
  Au: ['#5a300e', '#b06c1a', '#eaa82a', '#fcd042', '#fff4b4'],   // gold shell and trim
  AuL: ['#8a4e14', '#eaa82a', '#fcd042', '#fff0a0', '#ffffff'],  // shell glow (one step up)
  AuD: ['#3a1c08', '#80480f', '#b87418', '#e09c26', '#f8c850'],  // darker brass of the head, so the head and shield read as two plates
  Nv: ['#0a1030', '#17255a', '#2a4a8c', '#4c78bc', '#92baf4'],   // navy belly and near legs
  NvF: ['#060a22', '#0c1640', '#17285e', '#284a88', '#4472b0'],  // far-side legs
  Mg: ['#4c0c3c', '#a8187a', '#ee3aae', '#ff8ad6', '#ffd6f2'],   // magenta neon
  Cy: ['#06465e', '#0b8aae', '#22d6ec', '#8cf4ff', '#e4ffff'],   // cyan neon
};
// [hipX, hipY, kneeX, kneeY, footX, footY] per leg: near legs (front, middle, hind) then the far-side set. Feet end on row 40 (hitbox bottom).
const BEETLE_LEGS = {
  stand: { near: [[39, 31, 46, 34, 48, 39.5], [30, 32, 35, 35, 34, 39.5], [22, 31, 14, 34, 12, 39.5]], far: [[36, 31, 42, 35, 43, 39.5], [26, 32, 23, 36, 22, 39.5], [24, 31, 18, 35, 17, 39.5]] },
  plant: { near: [[39, 31, 49, 33, 54, 39.5], [30, 32, 35, 35, 34, 39.5], [22, 31, 14, 34, 12, 39.5]], far: [[36, 31, 46, 34, 50, 39.5], [26, 32, 23, 36, 22, 39.5], [24, 31, 18, 35, 17, 39.5]] },
  splay: { near: [[39, 31, 49, 34, 54, 39.5], [30, 32, 37, 36, 41, 39.5], [22, 31, 12, 34, 7, 39.5]], far: [[36, 31, 45, 35, 49, 39.5], [26, 32, 21, 36, 18, 39.5], [24, 31, 15, 35, 11, 39.5]] },
  tuck: { near: [[39, 31, 45, 33, 44, 37], [30, 32, 33, 34, 30, 37], [22, 31, 17, 33, 17, 37]], far: [[36, 31, 41, 33, 40, 36], [26, 32, 25, 34, 23, 36], [24, 31, 20, 33, 20, 36]] },
};
const beetleGem = (p: Painter, x: number, y: number, R: string[]) => { p.r(x, y, 2, 2, R[2]); p.px(x, y, R[4]); p.px(x + 1, y + 1, R[1]); };
function beetleLine(p: Painter, x0: number, y0: number, x1: number, y1: number, col: string) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  for (let i = 0; i <= n; i++) p.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), col);
}
function beetleLeg(K: BeetleKit, l: number[], dy: number, R: string[]) {
  const hy = l[1] + dy, ky = l[3] + dy * 0.5;
  return [K.C(l[0], hy, l[2], ky, 2.2, 1.7, R), K.C(l[2], ky, l[4], l[5], 1.7, 1.1, R)];
}
// A cel-shaded plate in the Raptor kit's item form: mostly light gold, a bright rim on the lit contour, a shadow band lower right.
// `rib` pixels step one tone darker.
function beetlePlate(K: BeetleKit, shape: ShapeFn, bb: number[], R: string[], rib?: (x: number, y: number) => boolean) {
  const it = K.E(0, 0, 1, 1, 0, R);
  it.f = shape; it.bb = bb; it.ol = R[0];
  it.tone = (x, y, dl, dd) => {
    const t = (x + 0.5 - bb[0]) / (bb[2] - bb[0] + 1) * 0.45 + (y + 0.5 - bb[1]) / (bb[3] - bb[1] + 1) * 0.55;
    let v = t < 0.36 ? 3 : t < 0.72 ? 2 : 1;
    if (dl === 0 && t < 0.7) v = 4;
    if (dd === 0) v = Math.max(1, v - 1);
    if (rib && rib(x, y)) v = Math.max(1, v - 1);
    return R[v];
  };
  return it;
}
function beetleHead(p: Painter, K: BeetleKit, hx: number, hy: number, eye: string) {
  const { Au, AuD, Nv, Cy } = BEETLE_RAMPS;
  K.group(p, [beetlePlate(K, SH.poly([[hx - 3, hy - 4], [hx + 3, hy - 4], [hx + 9, hy - 1], [hx + 8, hy + 2], [hx + 4, hy + 4], [hx - 3, hy + 4]]), [hx - 3, hy - 4, hx + 9, hy + 4], AuD)]);
  for (const [tx, ty] of [[hx + 5, hy + 4], [hx + 7, hy + 3], [hx + 9, hy + 1]]) { p.r(tx, ty, 1, 2, Au[3]); p.px(tx, ty + 1, Au[0]); }
  p.r(hx - 1, hy - 3, 6, 3, Nv[0]); p.hl(hx, hy - 2, 4, eye); p.hl(hx, hy - 1, 3, eye === Cy[3] ? Cy[2] : eye); p.px(hx, hy - 2, '#ffffff');
}
function beetleAntennae(p: Painter, hx: number, hy: number, a: number, Cy: string[]) {
  const { Au } = BEETLE_RAMPS;
  for (const k of [0, 1]) {
    const bx = hx - 1 + k * 2, by = hy - 4, droop = a < 0;
    const tx = Math.round(bx + 2 + k * 2 + (droop ? 3 : a * (k ? 1.6 : 0.4))), ty = Math.round(droop ? by + 2 - a * 2 : by - 6 - a * (k ? 0.5 : 1.4));
    beetleLine(p, bx, by, tx, ty, Au[3]);
    const hot = a > 1, core = hot ? '#ffffff' : Cy[4], fan = hot ? Cy[4] : Cy[3], wide = hot ? 3 : 2, up = droop ? 1 : -1;
    // a flared antenna sits in a star of neon light
    if (hot) for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3], [0, -4], [0, 4], [-4, 0], [4, 0]]) beetleLine(p, tx + (dx >> 1), ty + (dy >> 1), tx + dx, ty + dy, Cy[2]);
    for (const d of [-wide, 0, wide]) beetleLine(p, tx, ty, tx + d, ty + up * (hot ? 4 : 3), d ? fan : core);
    p.px(tx, ty, core);
  }
}
function beetleBody(p: Painter, o: BeetlePose) {
  const K = raptorKit(), { Au, AuL, Nv, NvF, Mg, Cy } = BEETLE_RAMPS, S = o.glow ? AuL : Au;
  const dy = o.dy || 0, hd = o.head || 0, open = o.open || 0, legs = BEETLE_LEGS[o.legs || 'stand'], sb = 28 + dy - open;
  for (const l of legs.far) K.group(p, beetleLeg(K, l, dy, NvF));
  // belly: a navy plate with a gold pinstripe and segment lines; the soft body glows magenta and cyan when the shell is raised
  K.group(p, [beetlePlate(K, SH.poly([[16, 29 + dy], [43, 29 + dy], [45, 32 + dy], [41, 35 + dy], [20, 35 + dy], [16, 32 + dy]]), [16, 29 + dy, 45, 35 + dy], Nv)]);
  for (let x = 22; x < 42; x += 5) p.vl(x, 31 + dy, 3, Nv[0]);
  p.hl(18, 29 + dy, 24, Au[2]);
  if (open) { p.r(20, 29 + dy - open, 22, open + 1, Mg[1]); p.hl(22, 29 + dy - open, 18, Mg[2]); p.hl(24, 30 + dy - open, 14, Mg[3]); p.r(30, 29 + dy - open, 4, 3, Cy[3]); p.px(30, 29 + dy - open, Cy[4]); }
  for (const l of legs.near) K.group(p, beetleLeg(K, l, dy, Nv));
  for (const l of [...legs.near, ...legs.far]) { const ky = Math.round(l[3] + dy * 0.5); p.r(Math.round(l[2]) - 1, ky - 1, 2, 2, Au[2]); p.px(Math.round(l[2]) - 1, ky - 1, Au[4]); }
  for (const l of legs.near) p.hl(Math.round(l[4]) - 1, 40, 3, Au[3]);
  // shell: one long dome of gold with two ribs, a bronze trim band studded with cyan along its lower edge and cyan gems on the ribs
  const cy0 = sb, dome = SH.and(SH.ell(28.5, cy0, 13.5, 13), (x, y) => y <= cy0);
  const ribs = (x: number, y: number) => { const d = ((x - 28.5) / 13.5) ** 2 + ((y - cy0) / 13) ** 2; return (d > 0.52 && d < 0.6) || (d > 0.76 && d < 0.83); };
  if (o.glow) {
    const halo = SH.and(SH.ell(28.5, cy0 + 1, 16.5, 16), SH.not(dome), (x, y) => y <= cy0 + 1);
    K.fill(p, halo, [11, cy0 - 17, 47, cy0 + 2], (x, y) => ((x + y) & 1) ? Mg[3] : Mg[2]);
    K.fill(p, SH.and(SH.ell(28.5, cy0 + 0.5, 14.8, 14.4), SH.not(dome), (x, y) => y <= cy0 + 1), [12, cy0 - 15, 45, cy0 + 2], () => Mg[4]);
  }
  K.group(p, [beetlePlate(K, dome, [15, cy0 - 13, 42, cy0], S, ribs)]);
  p.hl(16, cy0, 26, Au[0]); p.hl(16, cy0 - 1, 26, Au[1]); for (let x = 19; x < 40; x += 4) p.px(x, cy0 - 1, Cy[3]);
  if (o.crack) { beetleLine(p, 23, cy0 - 12, 27, cy0 - 6, Au[0]); beetleLine(p, 27, cy0 - 6, 24, cy0 - 1, Au[0]); beetleLine(p, 27, cy0 - 6, 33, cy0 - 3, Au[0]); }
  else for (const [gx, gy] of [[20, 20], [25, 17], [31, 17], [35, 21]]) beetleGem(p, gx, gy + dy - open, Cy);
  // pronotum: the head shield, its own plate sloping down to the head, with a big magenta stone in a gold bezel; `lean` rears it up
  const ln = o.lean || 0, fy = dy - ln;
  const shield = beetlePlate(K, SH.poly([[36, 26 + dy], [37, 21 + fy], [41, 18 + fy], [45, 19 + fy], [48, 23 + fy], [49, 28 + fy], [47, 32 + fy], [43, 34 + fy], [37, 33 + dy]]), [36, 18 + fy, 49, 34 + dy], S);
  K.group(p, [shield]);
  p.r(40, 22 + fy, 5, 5, Au[1]); p.hl(40, 22 + fy, 5, Au[4]); p.r(41, 23 + fy, 3, 3, Mg[2]); p.px(41, 23 + fy, Mg[4]); p.px(43, 25 + fy, Mg[1]);
  const hx = 51, hy = 30 + dy + hd - ln;
  beetleHead(p, K, hx, hy, o.eye || Cy[3]);
  beetleAntennae(p, hx, hy, o.ant || 0, o.fan || Cy);
  if (o.fx) o.fx(p);
}
// Rolling ball: a spinning roulette wheel. Gold rim, eight magenta and navy pockets split by gold spokes, a gold boss and a cyan hub;
// the white ball sits in the rim. `phase` turns the pockets and the ball.
function beetleBall(phase: number) {
  const { Au, Nv, Mg, Cy } = BEETLE_RAMPS, cxp = 32, cyp = 28, R0 = 13, sec = Math.PI / 4;
  return mkSpr(paint(64, 52, p => {
    for (let y = 0; y < 52; y++) for (let x = 0; x < 64; x++) {
      const u = x + 0.5 - cxp, v = y + 0.5 - cyp, r = Math.hypot(u, v);
      if (r > R0) continue;
      const lit = (u + v) / (R0 * 1.4), band = lit < -0.35 ? 0 : lit > 0.3 ? 2 : 1;
      const ang = (Math.atan2(v, u) + phase) / sec, frac = ang - Math.floor(ang), spoke = Math.min(frac, 1 - frac) * r * sec < 0.8;
      let col: string;
      if (r > 11.2) col = Au[[4, 3, 1][band]];
      else if (r < 3) col = r < 1.6 ? Cy[4] : Cy[3 - (band === 2 ? 1 : 0)];
      else if (r < 5.2 || spoke) col = Au[[4, 3, 2][band]];
      else col = (Math.floor(ang) & 1) ? Mg[[3, 2, 1][band]] : Nv[[3, 2, 1][band]];
      p.px(x, y, col);
    }
    const ba = phase * 3 - 0.9;
    p.r(Math.round(cxp + Math.cos(ba) * 9.4) - 1, Math.round(cyp + Math.sin(ba) * 9.4) - 1, 2, 2, '#ffffff');
  }, OL), 32, 42);
}
function beetleChip(body: string[], notch: string, dark: string) {
  const pal: Record<string, string> = { x: OL, m: body[2], c: body[3], w: notch, d: dark };
  const face = ['..xxxx..', '.xwmmwx.', 'xwmccmwx', 'xmcmmcmd', 'xmcmmcmd', 'xwmccmwd', '.xdmmdx.', '..xxxx..'];
  const tilt = ['..xxxx..', '.xwmmwx.', '.xmccmx.', '.xmmmmx.', '.xmmmmd.', '.xmccmx.', '.xdmmdx.', '..xxxx..'];
  const edge = ['...xx...', '..xwwx..', '..xmmx..', '..xwwx..', '..xmmx..', '..xwwx..', '..xddx..', '...xx...'];
  return [face, tilt, edge, tilt].map(rows => mkSpr(paint(8, 8, p => p.map(rows, 0, 0, pal), null), 4, 4));
}
let BEETLE_DRAFT_SPRITES: BeetleSprites | null = null;
function beetleDraftSprites(): BeetleSprites {
  if (BEETLE_DRAFT_SPRITES) return BEETLE_DRAFT_SPRITES;
  const { Mg, Cy, Nv } = BEETLE_RAMPS;
  const art = (o: BeetlePose) => mkSpr(selout(paint(64, 52, p => beetleBody(p, o), null)), 32, 42);
  const spark = (p: Painter, pts: number[][], a: string, b: string) => pts.forEach(([x, y], i) => p.px(x, y, i & 1 ? b : a));
  return BEETLE_DRAFT_SPRITES = {
    entry: art({ legs: 'tuck', ant: 2, head: -1, eye: '#ffffff' }),
    idle0: art({}),
    idle1: art({ head: 1, ant: 1 }),
    warnRoll: art({ dy: 3, glow: true, eye: Mg[3], fx: p => { spark(p, [[22, 9], [30, 6], [38, 11], [44, 16]], '#ffffff', Mg[3]); for (const [x, y] of [[21, 22], [25, 18], [30, 17]]) beetleLine(p, x, y, x + 3, y - 2, '#ffffff'); } }),
    roll0: beetleBall(0),
    roll1: beetleBall(Math.PI / 8),
    rest: art({ open: 4, dy: 2, head: 3, legs: 'splay', eye: Cy[4], fx: p => spark(p, [[20, 8], [30, 6], [40, 9]], '#ffffff', Cy[3]) }),
    warnBolts: art({ ant: 3, lean: 3, head: -1, eye: '#ffffff', fx: p => spark(p, [[38, 6], [60, 4], [50, 1], [44, 11], [61, 11]], '#ffffff', Cy[3]) }),
    bolt: art({ ant: 2, lean: 1, head: 2, eye: Mg[3], fx: p => spark(p, [[55, 14], [59, 12], [57, 18], [52, 10]], '#ffffff', Mg[3]) }),
    patch: art({ dy: 2, legs: 'plant', lean: -1, head: 2, ant: 1, fan: Mg, eye: Mg[3], fx: p => { p.hl(44, 41, 14, Mg[2]); p.hl(47, 41, 8, Mg[4]); p.hl(8, 41, 10, Mg[2]); p.hl(10, 41, 6, Mg[4]); } }),
    stun: art({ dy: 2, head: 4, ant: -1, legs: 'splay', eye: '#ffffff', fx: p => spark(p, [[44, 14], [32, 9], [52, 18]], '#ffffff', Cy[3]) }),
    death: art({ dy: 4, head: 5, ant: -2, legs: 'splay', eye: Nv[0], crack: true }),
    chip: beetleChip(Mg, '#ffffff', Mg[1]),
    coin: beetleChip(Cy, '#ffffff', Cy[1]),
  };
}

// The select-screen and stage-intro portrait: a 40x40 bust (anchor 20, 40), facing right like the poses.
let BEETLE_DRAFT_PORTRAIT: Sprite | null = null;
function beetleDraftPortrait(): Sprite {
  if (BEETLE_DRAFT_PORTRAIT) return BEETLE_DRAFT_PORTRAIT;
  const K = raptorKit(), { Au, AuD, Nv, Mg, Cy } = BEETLE_RAMPS;
  return BEETLE_DRAFT_PORTRAIT = mkSpr(selout(paint(40, 40, p => {
    // shell dome behind with its ribs and two cyan stones, the shield over the neck with the magenta stone in a gold bezel
    const rib = (x: number, y: number) => { const d = ((x - 4) / 21) ** 2 + ((y - 40) / 25) ** 2; return (d > 0.55 && d < 0.63) || (d > 0.8 && d < 0.87); };
    K.group(p, [beetlePlate(K, SH.and(SH.ell(4, 40, 21, 25), (x, y) => y < 40), [0, 15, 25, 40], Au, rib)]);
    beetleGem(p, 4, 19, Cy); beetleGem(p, 11, 21, Cy);
    K.group(p, [beetlePlate(K, SH.poly([[9, 40], [11, 29], [16, 22], [24, 20], [30, 24], [33, 32], [32, 40]]), [9, 20, 33, 40], Au)]);
    p.r(16, 27, 7, 7, Au[1]); p.hl(16, 27, 7, Au[4]); p.vl(16, 27, 7, Au[3]); p.r(17, 28, 5, 5, Mg[2]); p.r(17, 28, 2, 2, Mg[4]); p.px(19, 28, Mg[3]); p.hl(19, 32, 3, Mg[1]); p.vl(21, 29, 3, Mg[1]);
    // head: darker brass with a clypeal horn, a toothed jaw, a navy visor and a neon eye
    K.group(p, [
      beetlePlate(K, SH.poly([[25, 24], [29, 20], [35, 20], [39, 24], [40, 28], [37, 32], [38, 35], [33, 36], [27, 35], [24, 30]]), [24, 20, 40, 36], AuD),
      beetlePlate(K, SH.poly([[33, 21], [35, 13], [39, 7], [40, 15], [38, 22]]), [33, 7, 40, 22], Au),
    ]);
    for (const [tx, ty] of [[29, 35], [32, 36], [35, 35]]) { p.r(tx, ty, 2, 3, Au[3]); p.px(tx + 1, ty + 2, Au[0]); }
    p.r(26, 25, 12, 5, Nv[0]); p.hl(27, 26, 10, Cy[3]); p.hl(27, 27, 9, Cy[2]); p.hl(27, 28, 6, Cy[1]); p.px(27, 26, '#ffffff'); p.px(28, 26, '#ffffff');
    p.r(2, 36, 36, 4, Nv[2]); p.hl(2, 36, 36, Nv[4]); p.hl(2, 37, 36, Nv[3]);
    for (const [x, tx] of [[27, 22], [30, 28]]) {
      beetleLine(p, x, 20, tx, 11, Au[3]); beetleLine(p, tx, 11, tx - 1, 5, Au[3]);
      for (const d of [-2, 0, 2]) beetleLine(p, tx - 1, 5, tx - 1 + d, 1, d ? Cy[3] : Cy[4]);
    }
  }, null)), 20, 40);
}

// Native pixels are padded and registered at the existing world foot anchor; there are no image fetches or decode races.
let BEETLE_SPRITES: BeetleSprites | null = null;
function beetleSprites(): BeetleSprites {
  if (BEETLE_SPRITES) return BEETLE_SPRITES;
  const pose = (key: typeof BEETLE_POSE_KEYS[number]) => {
    const frame = BEETLE_PIXEL_FRAMES[key];
    return mkSpr(paint(64, 52, p => p.map(frame.rows, frame.x, frame.y, BEETLE_PIXEL_PAL), null), 32, 42);
  };
  const { Mg, Cy } = BEETLE_RAMPS;
  return BEETLE_SPRITES = {
    entry: pose('entry'), idle0: pose('idle0'), idle1: pose('idle1'), warnRoll: pose('warnRoll'),
    roll0: pose('roll0'), roll1: pose('roll1'), rest: pose('rest'), warnBolts: pose('warnBolts'),
    bolt: pose('bolt'), patch: pose('patch'), stun: pose('stun'), death: pose('death'),
    chip: beetleChip(Mg, '#ffffff', Mg[1]), coin: beetleChip(Cy, '#ffffff', Cy[1]),
  };
}

// Integer 2x close-up from the neutral front anchor, matching the 40x40 select/intro contract.
let BEETLE_PORTRAIT: Sprite | null = null;
function beetlePortrait(): Sprite {
  return BEETLE_PORTRAIT || (BEETLE_PORTRAIT = mkSpr(paint(40, 40, p => {
    BEETLE_PORTRAIT_ROWS.forEach((row, y) => {
      [...row].forEach((cell, x) => { if (cell !== '.') p.r(x * 2, y * 2, 2, 2, BEETLE_PIXEL_PAL[cell]); });
    });
  }, null), 20, 40));
}
