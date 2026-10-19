'use strict';
// Display and constructor registration are one contract; later stage scripts extend entries here.
const BOSS_TYPES: Record<string, BossCtor> = Object.create(null), BOSS_DISPLAY: Record<string, BossDisplay> = Object.create(null);
function registerBoss(key: string, definition: BossDefinition) {
  BOSS_DISPLAY[key] = { ...BOSS_DISPLAY[key], ...definition } as BossDisplay;
  if (typeof definition.ctor === 'function') BOSS_TYPES[key] = definition.ctor;
  return BOSS_DISPLAY[key];
}
const bossSprite = (key: string) => BOSS_DISPLAY[key].sprite();
const BOSS_PORTRAIT_CACHE: Record<string, Sprite> = Object.create(null);
function masterPortrait(key: string) {
  if (BOSS_PORTRAIT_CACHE[key]) return BOSS_PORTRAIT_CACHE[key];
  const forms: Record<string, number[][]> = {
    raptor: [[5, 16], [13, 5], [27, 7], [34, 20], [23, 26], [12, 31]],
    rhino: [[3, 13], [10, 6], [25, 6], [34, 14], [31, 31], [6, 31]],
    manta: [[0, 8], [16, 15], [19, 4], [22, 15], [38, 8], [31, 29], [8, 29]],
    hornet: [[9, 6], [29, 6], [34, 17], [19, 33], [4, 17]],
    beetle: [[5, 12], [11, 4], [27, 4], [33, 12], [32, 29], [19, 35], [6, 29]],
  };
  const colors: Record<string, string> = { raptor: '#77bacb', rhino: '#b9945b', manta: '#479faf', hornet: '#70a54d', beetle: '#9672bf' };
  return BOSS_PORTRAIT_CACHE[key] = mkSpr(paint(40, 40, p => {
    blob(p, SH.poly(forms[key]), rampOf(colors[key]), { flat: true });
    armorPlate(p, [[7, 15], [15, 11], [29, 15], [25, 25], [12, 25]], ['#1b2234', '#728899', '#c9dbe5']);
    p.r(9, 17, 23, 5, '#132035'); p.r(12, 18, 6, 2, '#ffcc78'); p.r(24, 18, 6, 2, '#ffcc78');
    if (key === 'raptor') armorPlate(p, [[22, 22], [38, 21], [30, 28], [21, 28]], ['#514232', '#c1a466', '#fff0be']);
    if (key === 'rhino') armorPlate(p, [[19, 14], [24, 0], [28, 14]], ['#514232', '#c6bd9c', '#fff0be']);
    if (key === 'hornet') { p.vl(11, 0, 9, '#cee9a8'); p.vl(27, 0, 9, '#cee9a8'); p.hl(12, 27, 14, '#232b3d'); }
    if (key === 'beetle') { p.vl(19, 0, 12, '#e0c9f8'); p.hl(14, 2, 11, '#e0c9f8'); }
  }, null), 20, 40);
}
let SERPENT_REVEAL: Sprite | null = null;
function serpentRevealSprite(): Sprite {
  if (SERPENT_REVEAL) return SERPENT_REVEAL;
  const S = serpentSprites(), c = makeCanvas(128, 56), g = c.getContext('2d')!;
  const put = (s: Sprite, x: number, y: number) => g.drawImage(s.c, Math.round(x - s.ax), Math.round(y - s.ay));
  put(S.tail, 20, 42);
  [[29, 37], [38, 31], [47, 25], [56, 20], [65, 18], [74, 20], [83, 24], [91, 28]].forEach(([x, y], i) => put(S.body[7 - i], x, y));
  put(S.open, 100, 29);
  return SERPENT_REVEAL = mkSpr(c, 64, 56);
}
registerBoss('goliath', { ctor: Goliath, name: SCREEN_TEXT.bosses.goliath, theme: 'city', sprite: () => goliathSprites().idle, reveal: false, portraitY: 48, introY: 86 });
registerBoss('mantis', { ctor: Mantis, name: SCREEN_TEXT.bosses.mantis, theme: 'fire', sprite: () => mantisPortrait(), introSprite: () => mantisSprites().idle, reveal: true, portraitY: 44, introY: 76 });
registerBoss('tortoise', { ctor: Tortoise, name: SCREEN_TEXT.bosses.tortoise, theme: 'ice', sprite: () => tortoisePortrait(), introSprite: () => tortoiseSprites().idle, reveal: true, portraitY: 44, introY: 76 });
registerBoss('serpent', { ctor: Serpent, name: SCREEN_TEXT.bosses.serpent, theme: 'elec', sprite: () => serpentSprites().open, introSprite: () => serpentRevealSprite(), reveal: true, portraitY: 28, introY: 62 });
registerBoss('zenith', { ctor: Zenith, name: SCREEN_TEXT.bosses.zenith, theme: 'fortress', sprite: () => zenithSprites().idle, introSprite: () => zenithSprites().idle, reveal: true, portraitY: 48, introY: 86 });
for (const [key, name, theme] of [
  ['raptor', SCREEN_TEXT.bosses.raptor, 'wind'], ['rhino', SCREEN_TEXT.bosses.rhino, 'earth'], ['manta', SCREEN_TEXT.bosses.manta, 'water'],
  ['hornet', SCREEN_TEXT.bosses.hornet, 'nature'], ['beetle', SCREEN_TEXT.bosses.beetle, 'gravity'],
]) {
  registerBoss(key, { name, theme, sprite: () => masterPortrait(key), reveal: true, portraitY: 44, introY: 76 });
}
// Gale Raptor has its encounter class and its own 40x40 bust (name, theme and portrait offsets come from the loop above).
registerBoss('raptor', { ctor: Raptor, sprite: () => raptorPortrait(), introSprite: () => raptorSprites().hover0 });
// Seismic Rhino has its encounter class and its own 40x40 bust (name, theme and portrait offsets come from the loop above).
registerBoss('rhino', { ctor: Rhino, sprite: () => rhinoPortrait(), introSprite: () => rhinoSprites().idle0 });
// Tidal Manta has its encounter class and its own 40x40 bust (name, theme and portrait offsets come from the loop above).
registerBoss('manta', { ctor: Manta, sprite: () => mantaPortrait(), introSprite: () => mantaSprites().hover0 });
// Verdant Hornet uses a 40x40 close-up of its approved generated front anchor.
registerBoss('hornet', { ctor: Hornet, sprite: () => hornetPortrait(), introSprite: () => hornetSprites().hover0 });
// Graviton Beetle has its encounter class and its own 40x40 bust (name, theme and portrait offsets come from the loop above).
registerBoss('beetle', { ctor: Beetle, sprite: () => beetlePortrait(), introSprite: () => beetleSprites().idle0 });
registerBoss('warden', { ctor: Warden, name: SCREEN_TEXT.bosses.warden, theme: 'fortress', sprite: () => wardenPortrait(), introSprite: () => wardenSprites().idle, reveal: true, portraitY: 48, introY: 86 });
// Aegis Warden has its encounter class and its own 40x40 bust (name, theme and portrait offsets come from the registration above).
// The idle pose's art spans anchor-18 .. anchor+19, so anchor 45 (band top + 45) centres it in the band interior.
registerBoss('architect', { ctor: Architect, name: SCREEN_TEXT.bosses.architect, theme: 'fortress', sprite: () => architectPortrait(), introSprite: () => architectSprites().idle, introOffsetY: 45, reveal: true, portraitY: 48, introY: 86 });
// Null Architect has its encounter class and its own 40x40 bust (name, theme and portrait offsets come from the registration above).
