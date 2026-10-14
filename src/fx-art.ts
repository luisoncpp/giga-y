'use strict';
// ---------- Shared effect sprites built from the native maps in fx-art-data.ts ----------
function fxSprite(rows: string[], pal: Record<string, string>, ax: number, ay: number): Sprite {
  return mkSpr(paint(rows[0].length, rows.length, p => p.map(rows, 0, 0, pal), null), ax, ay);
}
// Fills the shared effect slots of SPR; called from buildSprites() at boot.
function buildFxSprites() {
  SPR.boom = FX_BOOM_ART.map(rows => fxSprite(rows, FX_FIRE, 18, 18));
  SPR.hit = FX_HIT_ART.map(rows => fxSprite(rows, FX_FIRE, 7, 7));
  SPR.dust = FX_DUST_ART.map(rows => fxSprite(rows, FX_DUST, 8, 8));
  const orbPal = (M: string[]) => ({ a: M[2], b: M[0], c: M[1], W: '#ffffff' });
  SPR.orb = HERO_PALS.map(M => fxSprite(FX_ORB_ART[0], orbPal(M), 8, 8));
  SPR.orbFlash = HERO_PALS.map(M => fxSprite(FX_ORB_ART[1], orbPal(M), 8, 8));
}
// Impact frames for one weapon ramp (dark to white) in the order gale, quake, tidal, hive, gravity.
function fxImpactFrames(ramp: string[], index: number): Sprite[] {
  const pal: Record<string, string> = {};
  ramp.forEach((col, i) => { pal[i + 1] = col; });
  return Object.values(FX_IMPACT_ART)[index].map(rows => fxSprite(rows, pal, 11, 11));
}
