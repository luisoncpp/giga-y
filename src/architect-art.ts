'use strict';
// ===== NULL ARCHITECT art (CORE WORKS boss; docs/plans/campaign-redesign/stages/11-core-works-redesign.md, "Null Architect") =====
// A 24x34 floating drafting construct: violet armour, a white hard-light halo ruled with ticks, compass-leg arms and a green core.
// The retained procedural draft uses a 40x44 canvas with anchor (20, 22), the centre of the 24x34 hitbox (canvas x 8..32, y 5..39), so the sprite is drawn
// at the hitbox centre. Plates are cel-shaded like the Warden's; the blink pose is a wireframe of the float pose. Telegraphs (scan band,
// wipe grid, blink outline, field ring, slab) are drawn here too and read by shape and motion, not colour alone.
// Runtime body art uses checkerboard-guided recovered native maps; the procedural draft below is retained for comparison.
interface ArchSprites { idle: Sprite; scan: Sprite; wipe: Sprite; blink: Sprite; field: Sprite; hurt: Sprite; orb: Sprite; }
interface ArchPose {
  dx: number; arms: number[][][]; ring?: boolean; scan?: boolean; pads?: boolean;
}

const ARCH_R = {
  violet: rampOf('#6a44a0'), violetFar: rampOf('#4a2e74'),
  light: rampOf('#cfeeff'),                  // hard-light: halo, compass legs, visor glint
  green: rampOf('#31bd66'),                  // core
};
const ARCH_SLOT = '#120a1e';
const ARCH_EDGE = '#e8fbff', ARCH_HATCH = '#5fd4ec', ARCH_DIM = '#3c2a64';
// Arms are absolute canvas points [shoulder, joint, tip]; the body parts move with dx (the hurt recoil).
const ARCH_POSES: Record<'float' | 'scan' | 'wipe' | 'field' | 'hurt', ArchPose> = {
  float: { dx: 0, arms: [[[12, 22], [8, 27], [10.5, 37]], [[28, 22], [32, 27], [29.5, 37]]] },
  scan: { dx: 0, scan: true, arms: [[[12, 21], [6, 19], [3, 19]], [[28, 21], [34, 19], [37, 19]]] },
  wipe: { dx: 0, pads: true, arms: [[[12, 22], [9, 30], [9, 38]], [[28, 22], [31, 30], [31, 38]]] },
  field: { dx: 0, ring: true, arms: [[[12, 21], [5, 16], [7, 8]], [[28, 21], [35, 16], [33, 8]]] },
  hurt: { dx: -1, arms: [[[12, 22], [4, 25], [2, 33]], [[28, 22], [36, 25], [38, 33]]] },
};

// One cel-shaded plate: the same rule as the Warden's plates (flat, no dither, outline applied once at the end).
function archPlate(p: Painter, f: ShapeFn, R: string[]) { blob(p, f, R, { flat: true, dith: 0, ol: null }); }
// A compass leg: shoulder to joint to tip, the joint a violet pivot and the tip a bright point.
function archLeg(p: Painter, arm: number[][]) {
  const [s, j, t] = arm, R = ARCH_R;
  archPlate(p, SH.cap(s[0], s[1], j[0], j[1], 1.1), R.light);
  archPlate(p, SH.cap(j[0], j[1], t[0], t[1], 0.8), R.light);
  archPlate(p, SH.ell(j[0], j[1], 1.7, 1.7), R.violet);
  p.px(Math.round(t[0]), Math.round(t[1]), R.light[4]);
}
// The ruled halo: a hard-light ring with twelve ticks just inside it.
function archHalo(p: Painter, dx: number) {
  tint(p, SH.and(SH.ell(20 + dx, 12, 11, 11), SH.not(SH.ell(20 + dx, 12, 9.4, 9.4))), () => ARCH_R.light[4]);
  for (let k = 0; k < 12; k++) {
    const a = k * Math.PI / 6;
    p.px(Math.round(20 + dx + Math.cos(a) * 8.4), Math.round(12 + Math.sin(a) * 8.4), ARCH_R.light[3]);
  }
}
function archDraw(p: Painter, o: ArchPose) {
  const dx = o.dx, R = ARCH_R;
  for (const arm of o.arms) archLeg(p, arm);
  if (o.scan) for (const x of [4, 6, 8, 10, 30, 32, 34, 36]) p.hl(x, 19, 2, R.light[4]); // the scan line between the points
  if (o.pads) { p.hl(7, 39, 5, R.light[4]); p.hl(28, 39, 5, R.light[4]); }             // emitter pads under the wipe arms
  archHalo(p, dx);
  // hooded head with a cowl point and a hard-light visor slit
  archPlate(p, SH.or(SH.ell(20 + dx, 13.5, 6, 6.2), SH.poly([[14 + dx, 11], [20 + dx, 3.5], [26 + dx, 11]])), R.violet);
  p.r(15 + dx, 12, 10, 2, ARCH_SLOT); p.hl(16 + dx, 12, 8, R.light[4]);
  // torso, waist band, and the green core in the chest
  archPlate(p, SH.poly([[12 + dx, 21], [28 + dx, 21], [26 + dx, 31], [14 + dx, 31]]), R.violet);
  archPlate(p, SH.rect(14 + dx, 29, 12, 3, 0), R.violetFar);
  archPlate(p, SH.ell(20 + dx, 25.5, 2.6, 2.6), R.green); p.px(19 + dx, 24, R.green[4]);
  if (o.ring) tint(p, SH.and(SH.ell(20 + dx, 25.5, 5.6, 5.6), SH.not(SH.ell(20 + dx, 25.5, 4.6, 4.6))), () => R.light[3]);
  // drafting base: a tapered stand with a hard-light hairline at its foot (floats, no legs)
  archPlate(p, SH.poly([[13 + dx, 31], [27 + dx, 31], [23 + dx, 39], [17 + dx, 39]]), R.violetFar);
  p.hl(18 + dx, 38, 4, R.light[4]);
}

// Wireframe of a painted pose: outline pixels solid, every third interior pixel faint, so the body reads as a drafted outline.
function archWire(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width, h = src.height, d = src.getContext('2d')!.getImageData(0, 0, w, h).data;
  const out = makeCanvas(w, h), g = out.getContext('2d')!;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!solid(x, y)) continue;
    const edge = !solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1);
    if (edge) g.fillStyle = ARCH_EDGE;
    else if ((x + y) % 3 === 0) g.fillStyle = ARCH_HATCH;
    else continue;
    g.fillRect(x, y, 1, 1);
  }
  return out;
}
function architectOrbSprite(): Sprite {
  return mkSpr(selout(paint(8, 8, p => {
    p.circ(4, 4, 3, ARCH_R.violet[2]); p.circ(4, 4, 2, ARCH_R.light[4]); p.px(4, 4, ARCH_R.green[3]);
  }, OL), OL), 4, 4);
}

let ARCH_DRAFT_SPRITES: ArchSprites | null = null;
// Poses share one 40x44 canvas and anchor (20, 22): the hitbox centre. The blink pose is the float pose as a wireframe.
function architectDraftSprites(): ArchSprites {
  if (ARCH_DRAFT_SPRITES) return ARCH_DRAFT_SPRITES;
  const art = (o: ArchPose) => mkSpr(selout(paint(40, 44, p => archDraw(p, o), OL), OL), 20, 22);
  return ARCH_DRAFT_SPRITES = {
    idle: art(ARCH_POSES.float), scan: art(ARCH_POSES.scan), wipe: art(ARCH_POSES.wipe), field: art(ARCH_POSES.field), hurt: art(ARCH_POSES.hurt),
    blink: mkSpr(archWire(paint(40, 44, p => archDraw(p, ARCH_POSES.float), null)), 20, 22),
    orb: architectOrbSprite(),
  };
}

// The select-screen and intro portrait: a 40x40 bust of the same design (anchor 20, 40), facing right like the poses.
let ARCH_DRAFT_PORTRAIT: Sprite | null = null;
function architectDraftPortrait(): Sprite {
  if (ARCH_DRAFT_PORTRAIT) return ARCH_DRAFT_PORTRAIT;
  const R = ARCH_R;
  return ARCH_DRAFT_PORTRAIT = mkSpr(selout(paint(40, 40, p => {
    archPlate(p, SH.poly([[3, 40], [5, 29], [13, 24], [27, 24], [35, 29], [37, 40]]), R.violet);
    archPlate(p, SH.ell(8, 30, 3.6, 3.6), R.violetFar);
    archPlate(p, SH.ell(32, 30, 3.6, 3.6), R.violetFar);
    tint(p, SH.and(SH.ell(20, 14, 11, 11), SH.not(SH.ell(20, 14, 9.4, 9.4))), () => R.light[4]);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; p.px(Math.round(20 + Math.cos(a) * 8.4), Math.round(14 + Math.sin(a) * 8.4), R.light[3]); }
    archPlate(p, SH.or(SH.ell(20, 16, 7.4, 8), SH.poly([[12.5, 14], [20, 3], [27.5, 14]])), R.violet);
    p.r(13, 15, 14, 3, ARCH_SLOT); p.hl(14, 16, 12, R.light[4]);
    archPlate(p, SH.ell(20, 32, 3.4, 3.4), R.green); p.px(19, 31, R.green[4]);
    archLeg(p, [[9, 28], [5, 33], [7, 38]]); archLeg(p, [[31, 28], [35, 33], [33, 38]]);
  }, OL), OL), 20, 40);
}

// Checkerboard-guided native poses, registered to the reactor at (32,35).
// Sprite anchor (32,32) is the unchanged 24x34 collision centre; construction is synchronous.
let ARCH_SPRITES: ArchSprites | null = null;
function architectSprites(): ArchSprites {
  if (ARCH_SPRITES) return ARCH_SPRITES;
  const pose = (key: string) => {
    const f = ARCH_PIXEL_FRAMES[key];
    return mkSpr(paint(64, 64, p => p.map(f.rows, f.x, f.y, ARCH_PIXEL_PAL), null), 32, 32);
  };
  const idle = pose('idle');
  return ARCH_SPRITES = {
    idle, scan: pose('scan'), wipe: pose('wipe'), field: pose('field'), hurt: pose('hurt'),
    blink: mkSpr(archWire(idle.c), 32, 32), orb: architectOrbSprite(),
  };
}
let ARCH_PORTRAIT: Sprite | null = null;
function architectPortrait(): Sprite {
  return ARCH_PORTRAIT || (ARCH_PORTRAIT = mkSpr(paint(40, 40, p => {
    ARCH_PORTRAIT_ROWS.forEach((row, y) => {
      [...row].forEach((cell, x) => { if (cell !== '.') p.r(x * 2, y * 2, 2, 2, ARCH_PIXEL_PAL[cell]); });
    });
  }, null), 20, 40));
}

// ---------- Telegraphs and owned effects (drawn over the world; each reads by shape and motion) ----------
// A hatched band (one row of dots every fourth pixel, the hatch scrolling 1 px per tick) with dashed edges that run along it.
function archBandHatch(x0: number, y0: number, w: number, h: number, phase: number) {
  ctx.fillStyle = ARCH_HATCH;
  for (let j = 0; j < h; j++) for (let i = (j + phase) & 3; i < w; i += 4) ctx.fillRect(x0 + i, y0 + j, 1, 1);
}
// Scan warning: the whole 8 px band the beam will fill is hatched across the room, and its two edges dash along it.
function drawArchScanWarn(b: Architect) {
  const R = ROOM(), band = R.floor + (b.scanLow ? ARCH_SCAN.low : ARCH_SCAN.high), top = Math.round(band - ARCH_SCAN.h / 2 - G.camy);
  const x0 = Math.round(R.l - G.camx), w = R.r - R.l;
  archBandHatch(x0, top, w, ARCH_SCAN.h, b.aiT & 3);
  ctx.fillStyle = ARCH_EDGE;
  for (let i = (b.aiT * 2) % 8; i < w; i += 8) { ctx.fillRect(x0 + i, top, 4, 1); ctx.fillRect(x0 + i, top + ARCH_SCAN.h - 1, 4, 1); }
}
// Wipe warning: the strip's 10 px at the floor is hatched, the floor's grid cells light in a sweep from the left wall, and the
// horizontal floor line is bright. Lit cells are bright and unlit cells dark, so the sweep reads without colour.
function drawArchWipeWarn(b: Architect) {
  const R = ROOM(), floorY = Math.round(R.floor - G.camy), x0 = Math.round(R.l - G.camx), w = R.r - R.l;
  const sweep = Math.round(w * clamp(b.aiT / ARCH_WARN.wipe, 0, 1));
  archBandHatch(x0, floorY - ARCH_WIPE.h, w, ARCH_WIPE.h, b.aiT & 3);
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = x < sweep ? ARCH_EDGE : ARCH_DIM;
    ctx.fillRect(x0 + x, floorY - 16, 1, 16);
  }
  ctx.fillStyle = ARCH_HATCH; ctx.fillRect(x0, floorY - 1, w, 1);
}
// Blink warning: the wireframe body at the destination, the same size and facing as the body will arrive.
function drawArchBlinkOutline(b: Architect) { drawW(b.S.blink, b.dest, cy(b), b.face < 0); }
// Field ring: sixteen dots on a 26 px ring around the Architect, alternating light and hatch colours, turning with the field.
function drawArchField(b: Architect) {
  const x = cx(b), y = cy(b);
  for (let k = 0; k < 16; k++) {
    const a = b.aiT * 0.12 + k * Math.PI / 8;
    ctx.fillStyle = k & 1 ? ARCH_EDGE : ARCH_HATCH;
    ctx.fillRect(Math.round(x + Math.cos(a) * 26 - G.camx) - 1, Math.round(y + Math.sin(a) * 26 - G.camy) - 1, 2, 2);
  }
}
// Floor-wipe slab: a 32x8 outlined panel. A fading slab is only its outline (alpha rises through the warning); a live slab is filled;
// a blinking slab flickers its fill for the last 12 ticks. It stays solid while it blinks.
function drawArchSlab(s: ArchSlab) {
  const x = Math.round(s.x - G.camx), y = Math.round(s.y - G.camy);
  const solid = s.mode === 'live' || (s.mode === 'blink' && ((s.t >> 1) & 1) === 1);
  ctx.globalAlpha = s.mode === 'fade' ? clamp(s.fade, 0, 1) : 1;
  if (solid) { ctx.fillStyle = '#2b8fb8'; ctx.fillRect(x + 1, y + 1, 30, 6); }
  ctx.fillStyle = ARCH_HATCH;
  ctx.fillRect(x, y, 32, 1); ctx.fillRect(x, y + 7, 32, 1); ctx.fillRect(x, y, 1, 8); ctx.fillRect(x + 31, y, 1, 8);
  ctx.fillStyle = ARCH_EDGE; ctx.fillRect(x + 1, y + 1, 30, 1);
  ctx.fillStyle = ARCH_DIM; ctx.fillRect(x + 1, y + 6, 30, 1);
  ctx.globalAlpha = 1;
}
// Beam: a 8 px hard-light bar with a bright core that flickers, and violet ticks that run along it (motion).
function drawArchBeam(s: EShot) {
  const x = Math.round(s.x - G.camx), y = Math.round(s.y - G.camy), f = (G.t >> 1) & 1;
  ctx.fillStyle = ARCH_DIM; ctx.fillRect(x, y - 1, s.w, s.h + 2);
  ctx.fillStyle = f ? ARCH_EDGE : ARCH_HATCH; ctx.fillRect(x, y, s.w, s.h);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y + 3, s.w, 2);
  ctx.fillStyle = ARCH_DIM;
  for (let k = (G.t * 3) % 12; k < s.w; k += 12) ctx.fillRect(x + k, y, 2, s.h);
}
// Strip: the room's floor band burns, amber and white flicker with a row of flame ticks rising from it.
function drawArchStrip(s: EShot) {
  const x = Math.round(s.x - G.camx), y = Math.round(s.y - G.camy), f = (G.t >> 1) & 1;
  ctx.fillStyle = f ? '#ffd27a' : '#ff9c5c'; ctx.fillRect(x, y, s.w, s.h);
  ctx.fillStyle = ARCH_EDGE; ctx.fillRect(x, y + 1, s.w, 3);
  ctx.fillStyle = '#ffd27a';
  for (let k = (G.t * 2) % 10; k < s.w; k += 10) ctx.fillRect(x + k, y - 2 - ((k + G.t) & 1), 2, 2);
}
function drawArchOrb(s: EShot) { drawW(architectSprites().orb, cx(s), cy(s)); }
