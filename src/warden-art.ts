'use strict';
// ===== AEGIS WARDEN art (CITADEL RAMPARTS boss; docs/plans/campaign-redesign/stages/10-citadel-ramparts-redesign.md) =====
// Checkerboard-guided mechanical bronze/violet poses use native row maps, a 64x64 canvas and (32,54) foot anchor.
// The collision body remains 28x40; crest, shield and extended cannon have transparent room outside it.
// Facing right; the game mirrors the equipped side-view sprite. Procedural draft retained for visual comparisons and bolt art.
interface WardenSprites { idle: Sprite; raise: Sprite; rush: Sprite; fire: Sprite; plant: Sprite; hurt: Sprite; bolt: Sprite; }
interface WardenPose {
  dx: number; dy: number; legs: 'stand' | 'stride' | 'brace' | 'recoil'; shield: 'low' | 'lean' | 'up' | 'back' | 'plant';
  near: number[][]; far: number[][]; cannon?: boolean;
}
interface WardenShield { x: number; y: number; h: number; tip?: boolean; slats: number[]; }

const WARDEN_R = {
  bronze: rampOf('#a86e34'), bronzeFar: rampOf('#7a5026'),
  violet: rampOf('#6a44a0'), violetFar: rampOf('#4a2e74'),
  amber: rampOf('#f2a92e'),
  green: ['#0c3a24', '#1c7646', '#31bd66', '#9cffc4', '#effff6'],
};
const WARDEN_SLOT = '#120a1e';
// [hip, knee, foot] per leg: the near leg is in front of the body, the far leg behind it.
const WARDEN_LEGS: Record<WardenPose['legs'], { near: number[][]; far: number[][] }> = {
  stand: { far: [[11, 27], [10, 32], [10, 36]], near: [[16, 27], [17, 32], [17, 36]] },
  stride: { far: [[11, 27], [8, 32], [6, 36]], near: [[16, 27], [20, 31], [23, 36]] },
  brace: { far: [[10, 29], [6, 33], [5, 36]], near: [[17, 29], [21, 33], [22, 36]] },
  recoil: { far: [[11, 27], [7, 32], [4, 36]], near: [[16, 27], [19, 32], [21, 36]] },
};
// Torso, head and core ride dx/dy; limbs and the shield use absolute coordinates. Rush leans forward, plant crouches, hurt recoils.
const WARDEN_POSES: Record<'idle' | 'raise' | 'rush' | 'fire' | 'plant' | 'hurt', WardenPose> = {
  idle: { dx: 0, dy: 0, legs: 'stand', shield: 'low', near: [[16, 16], [19, 21]], far: [[9, 16], [6, 23]] },
  raise: { dx: 0, dy: 0, legs: 'stand', shield: 'up', near: [[16, 15], [20, 9]], far: [[9, 16], [6, 23]] },
  rush: { dx: 2, dy: 0, legs: 'stride', shield: 'lean', near: [[18, 16], [21, 19]], far: [[10, 16], [8, 23]] },
  fire: { dx: 0, dy: 0, legs: 'stand', shield: 'back', near: [[16, 16], [23, 17]], far: [[9, 16], [5, 22]], cannon: true },
  plant: { dx: 0, dy: 3, legs: 'brace', shield: 'plant', near: [[16, 18], [20, 20]], far: [[9, 19], [7, 25]] },
  hurt: { dx: -2, dy: 0, legs: 'recoil', shield: 'low', near: [[16, 15], [22, 11]], far: [[9, 16], [4, 13]] },
};
// Tower shields: the face carries louvred blower slots (dark bars) that stay visible in every pose.
const WARDEN_SHIELD: Record<WardenPose['shield'], WardenShield> = {
  low: { x: 19, y: 8, h: 18, slats: [5, 8, 11, 14] },
  lean: { x: 20, y: 10, h: 17, slats: [4, 7, 10] },
  up: { x: 19, y: 1, h: 17, slats: [3, 6, 9, 12] },
  back: { x: 1, y: 8, h: 18, slats: [5, 8, 11, 14] },
  plant: { x: 20, y: 15, h: 23, tip: false, slats: [4, 7, 10, 13, 16] },
};

// One cel-shaded plate: lit top-left rim, base body, shaded bottom-right rim. The sprite outline is applied once at the end.
function wardenPlate(p: Painter, f: ShapeFn, R: string[]) { blob(p, f, R, { flat: true, dith: 0, ol: null }); }
function wardenLimb(p: Painter, a: number[], b: number[], r: number, R: string[]) { wardenPlate(p, SH.cap(a[0], a[1], b[0], b[1], r), R); }
function wardenLeg(p: Painter, l: number[][], thigh: string[], shin: string[]) {
  const [hip, knee, foot] = l;
  wardenLimb(p, hip, knee, 2.4, thigh);
  wardenLimb(p, knee, foot, 2, shin);
  wardenPlate(p, SH.ell(foot[0] + 0.5, foot[1] + 1.4, 2.9, 1.6), thigh);
}
// Tower shield: bronze rim, amber face, dark louvre slots across it. A tip gives the usual pointed foot; plant has a flat
// bronze foot on the floor instead.
function wardenShield(p: Painter, s: WardenShield) {
  const { x, y, h } = s, pointed = s.tip !== false;
  const rim = SH.or(SH.rect(x - 1, y - 1, 10, h + 2, 1), pointed ? SH.poly([[x - 1, y + h - 1], [x + 9, y + h - 1], [x + 4, y + h + 6]]) : SH.rect(x - 2, y + h, 12, 2, 0));
  const face = SH.or(SH.rect(x, y, 8, h, 1), pointed ? SH.poly([[x, y + h - 2], [x + 8, y + h - 2], [x + 4, y + h + 4]]) : (() => false));
  wardenPlate(p, rim, WARDEN_R.bronze);
  wardenPlate(p, face, WARDEN_R.amber);
  for (const k of s.slats) p.hl(x + 1, y + k, 6, WARDEN_SLOT);
}
// Battery cannon on the forearm: bronze housing, dark muzzle at the pose's fire point, green core in the breech.
function wardenCannon(p: Painter) {
  wardenPlate(p, SH.rect(21, 13, 6, 6, 1), WARDEN_R.bronze);
  p.r(26, 14, 1, 4, WARDEN_SLOT);
  wardenPlate(p, SH.ell(23, 16, 1.3, 1.3), WARDEN_R.green);
}
function wardenDraw(p: Painter, o: WardenPose) {
  const R = WARDEN_R, dx = o.dx, dy = o.dy, legs = WARDEN_LEGS[o.legs], S = WARDEN_SHIELD[o.shield];
  const body = (pts: number[][]) => pts.map(([x, y]) => [x + dx, y + dy]);
  if (o.shield === 'back') wardenShield(p, S);
  wardenLeg(p, legs.far, R.violetFar, R.bronzeFar);
  wardenLimb(p, o.far[0], o.far[1], 1.8, R.bronzeFar);
  wardenLeg(p, legs.near, R.violet, R.bronze);
  // torso: bronze chest, violet tassets and gorget
  wardenPlate(p, SH.poly(body([[9, 15], [18, 14], [20, 20], [19, 27], [11, 28], [8, 22]])), R.bronze);
  wardenPlate(p, SH.poly(body([[9, 25], [19, 25], [19, 29], [10, 29]])), R.violet);
  wardenPlate(p, SH.rect(10 + dx, 11 + dy, 8, 4, 0), R.violet);
  // helm: violet plume, bronze dome, cheek plate and a dark visor slit with a green glint
  wardenPlate(p, SH.poly(body([[10, 3], [12, 0], [15, 0], [16, 3], [13, 4]])), R.violet);
  wardenPlate(p, SH.ell(13 + dx, 7.5 + dy, 5.4, 6), R.bronze);
  wardenPlate(p, SH.poly(body([[9, 10], [17, 10], [16, 13], [10, 13]])), R.bronzeFar);
  p.r(9 + dx, 7 + dy, 10, 2, WARDEN_SLOT); p.px(16 + dx, 7 + dy, R.green[3]);
  // green core on the chest
  wardenPlate(p, SH.ell(13 + dx, 20 + dy, 2.2, 2.2), R.green);
  p.px(12 + dx, 19 + dy, R.green[4]);
  wardenLimb(p, o.near[0], o.near[1], 2, R.bronze);
  if (o.cannon) wardenCannon(p);
  if (o.shield !== 'back') wardenShield(p, S);
}

let WARDEN_DRAFT_SPRITES: WardenSprites | null = null;
function wardenBoltSprite(): Sprite {
  return mkSpr(selout(paint(8, 8, p => {
    p.circ(4, 4, 3, WARDEN_R.bronze[2]); p.circ(4, 4, 2, WARDEN_R.amber[3]);
    p.r(3, 3, 2, 2, WARDEN_R.green[2]); p.px(3, 3, WARDEN_R.green[4]);
  }, OL), OL), 4, 4);
}
// Poses share one 28x40 canvas and anchor (14, 40): the hitbox is the whole canvas.
function wardenDraftSprites(): WardenSprites {
  if (WARDEN_DRAFT_SPRITES) return WARDEN_DRAFT_SPRITES;
  const art = (pose: keyof typeof WARDEN_POSES) => mkSpr(selout(paint(28, 40, p => wardenDraw(p, WARDEN_POSES[pose]), OL), OL), 14, 40);
  return WARDEN_DRAFT_SPRITES = { idle: art('idle'), raise: art('raise'), rush: art('rush'), fire: art('fire'), plant: art('plant'), hurt: art('hurt'), bolt: wardenBoltSprite() };
}

// The select-screen and intro portrait: a 40x40 bust of the same design (anchor 20, 40), facing right like the poses.
let WARDEN_DRAFT_PORTRAIT: Sprite | null = null;
function wardenDraftPortrait(): Sprite {
  if (WARDEN_DRAFT_PORTRAIT) return WARDEN_DRAFT_PORTRAIT;
  const R = WARDEN_R;
  return WARDEN_DRAFT_PORTRAIT = mkSpr(selout(paint(40, 40, p => {
    // shoulders, gorget and pauldrons
    wardenPlate(p, SH.poly([[4, 40], [5, 29], [13, 23], [27, 23], [35, 29], [36, 40]]), R.bronze);
    wardenPlate(p, SH.rect(14, 20, 12, 5, 1), R.violet);
    wardenPlate(p, SH.ell(8, 28, 4.2, 4), R.bronze);
    wardenPlate(p, SH.ell(32, 28, 4.2, 4), R.bronze);
    // helm: violet plume, bronze dome, darker cheeks and a dark visor slit with a green glint
    wardenPlate(p, SH.poly([[13, 5], [16, 0], [22, 0], [26, 4], [24, 6], [16, 6]]), R.violet);
    wardenPlate(p, SH.ell(20, 15, 9.5, 10.5), R.bronze);
    wardenPlate(p, SH.poly([[11, 22], [16, 19], [17, 29], [11, 27]]), R.bronzeFar);
    wardenPlate(p, SH.poly([[29, 22], [24, 19], [23, 29], [29, 27]]), R.bronzeFar);
    p.r(12, 14, 16, 3, WARDEN_SLOT); p.px(21, 14, R.green[3]); p.px(22, 14, R.green[4]);
    // amber shield edge at the right, louvre slots, and the green core on the chest
    wardenPlate(p, SH.poly([[28, 28], [40, 24], [40, 40], [31, 40]]), R.amber);
    for (const y of [30, 33, 36]) p.hl(33, y, 6, WARDEN_SLOT);
    wardenPlate(p, SH.ell(20, 32, 2.8, 2.8), R.green);
    p.px(19, 31, R.green[4]);
  }, OL), OL), 20, 40);
}

// Synchronous native construction, no PNG fetching or image-decode races at stage entry.
let WARDEN_SPRITES: WardenSprites | null = null;
function wardenSprites(): WardenSprites {
  if (WARDEN_SPRITES) return WARDEN_SPRITES;
  const pose = (key: string) => {
    const f = WARDEN_PIXEL_FRAMES[key];
    return mkSpr(paint(64, 64, p => p.map(f.rows, f.x, f.y, WARDEN_PIXEL_PAL), null), 32, 54);
  };
  return WARDEN_SPRITES = {
    idle: pose('idle'), raise: pose('raise'), rush: pose('rush'), fire: pose('fire'),
    plant: pose('plant'), hurt: pose('hurt'), bolt: wardenBoltSprite(),
  };
}

// Integer 2x bust of the revised mechanical front anchor, matching select/intro dimensions.
let WARDEN_PORTRAIT: Sprite | null = null;
function wardenPortrait(): Sprite {
  return WARDEN_PORTRAIT || (WARDEN_PORTRAIT = mkSpr(paint(40, 40, p => {
    WARDEN_PORTRAIT_ROWS.forEach((row, y) => {
      [...row].forEach((cell, x) => { if (cell !== '.') p.r(x * 2, y * 2, 2, 2, WARDEN_PIXEL_PAL[cell]); });
    });
  }, null), 20, 40));
}

// ---- Portcullis drop (the plant attack's grille), in the Warden's own palette ----
// Head: 32x20, the hurting rail. A riveted top beam with chain lugs, a violet lattice, a bottom beam with a green core and six
// spear tips. `heat` 0 cold steel (lift), 1 amber (hold), 2 white-hot (fall). Winch: 40x12 ceiling housing drawn 4 px left of
// the lane, a bronze plate over a violet drum whose ribs roll with `phase` (0..2); `lit` turns the amber lamp on.
const WARDEN_GRILLE_CHAINS = [6, 25];
const WARDEN_CHAIN: RigRamp = { ...CITADEL_RIG, k: WARDEN_PIXEL_PAL.M, m: WARDEN_PIXEL_PAL['2'], l: WARDEN_PIXEL_PAL['5'], h: WARDEN_PIXEL_PAL['4'] };
const WARDEN_GRILLE_CACHE: Record<string, Sprite> = {};
function wardenGrilleHead(heat: number): Sprite {
  const key = 'head' + heat; if (WARDEN_GRILLE_CACHE[key]) return WARDEN_GRILLE_CACHE[key];
  const P = WARDEN_PIXEL_PAL, tip = [['F', 'E', 'D'], ['6', '5', '3'], ['N', '6', '4']][heat].map(k => P[k]);
  return WARDEN_GRILLE_CACHE[key] = mkSpr(paint(32, 20, p => {
    p.r(0, 0, 32, 14, P.M);
    // top beam: bronze, lit along its top edge, rivets between the lugs
    p.hl(1, 1, 30, P['5']); p.hl(1, 2, 30, P['4']); p.hl(1, 3, 30, P['2']);
    for (const x of [3, 15, 16, 28]) p.px(x, 2, P['6']);
    // lattice: dark violet void, cylinder-shaded bars every 5 px, one crossbar riveted where it meets each bar
    p.r(1, 4, 30, 6, P['7']);
    p.hl(1, 6, 30, P['8']); p.hl(1, 7, 30, P['7']);
    for (let bx = 2; bx < 30; bx += 5) { p.vl(bx, 4, 6, P.A); p.vl(bx + 1, 4, 6, P['9']); p.vl(bx + 2, 4, 6, P['8']); p.px(bx + 1, 6, P['5']); }
    // bottom beam: violet, lit top-left and shaded bottom-right
    p.hl(1, 10, 30, P.B); p.hl(1, 11, 30, P.A); p.hl(1, 12, 30, P['9']); p.vl(1, 10, 3, P.B); p.vl(30, 10, 3, P['8']);
    for (let bx = 3; bx < 30; bx += 5) if (bx !== 13 && bx !== 18) p.px(bx, 11, P['4']);
    // green core set in the beam
    p.r(13, 9, 6, 5, P.M); p.r(14, 10, 4, 3, P.I); p.hl(14, 10, 3, P.J); p.px(15, 10, P.L); p.hl(15, 12, 3, P.H);
    // chain lugs on the top beam
    for (const lx of WARDEN_GRILLE_CHAINS) { p.r(lx - 1, 0, 3, 3, P.M); p.px(lx, 1, P['6']); }
    // spear tips under each bar: bronze collar, a steel blade, a one-pixel point that touches the floor
    for (let bx = 2; bx < 30; bx += 5) {
      p.vl(bx - 1, 14, 3, P.M); p.vl(bx + 3, 14, 3, P.M); p.vl(bx, 17, 3, P.M); p.vl(bx + 2, 17, 3, P.M);
      p.hl(bx, 14, 3, P['3']); p.px(bx, 14, P['5']);
      for (const y of [15, 16]) { p.px(bx, y, tip[0]); p.px(bx + 1, y, tip[1]); p.px(bx + 2, y, tip[2]); }
      p.px(bx + 1, 17, tip[0]); p.px(bx + 1, 18, tip[1]); p.px(bx + 1, 19, tip[2]);
    }
  }, null), 0, 0);
}
function wardenGrilleWinch(phase: number, lit: boolean): Sprite {
  const key = `winch${phase}${lit}`; if (WARDEN_GRILLE_CACHE[key]) return WARDEN_GRILLE_CACHE[key];
  const P = WARDEN_PIXEL_PAL, drum = [P.B, P.A, P.A, P['9'], P['8'], P['7']];
  return WARDEN_GRILLE_CACHE[key] = mkSpr(paint(40, 12, p => {
    // ceiling plate with bolts and the lamp socket
    p.r(0, 0, 40, 5, P.M); p.hl(1, 0, 38, P['3']); p.hl(1, 1, 38, P['4']); p.hl(1, 2, 38, P['3']); p.hl(1, 3, 38, P['2']);
    for (const x of [3, 36]) p.px(x, 1, P['6']);
    p.r(18, 1, 4, 4, P.M);
    if (lit) { p.r(19, 2, 2, 2, P['5']); p.px(19, 2, P.N); } else p.r(19, 2, 2, 2, P['1']);
    // hangers
    for (const x of [1, 35]) { p.r(x, 4, 4, 8, P.M); p.vl(x + 1, 5, 6, P['4']); p.vl(x + 2, 5, 6, P['2']); p.px(x + 1, 8, P['6']); }
    // drum, ribs rolling with the phase, bronze chain wraps over each chain
    p.r(5, 4, 30, 8, P.M);
    drum.forEach((c, i) => p.hl(6, 5 + i, 28, (i + phase) % 3 === 0 ? P['7'] : c));
    for (const lx of WARDEN_GRILLE_CHAINS) for (let i = 0; i < 6; i++) p.hl(lx + 3, 5 + i, 3, (i + phase) & 1 ? P['5'] : i > 3 ? P['2'] : P['3']);
  }, null), 0, 0);
}
