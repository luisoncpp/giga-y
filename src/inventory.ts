'use strict';
// Permanent content contract shared by pickups, Player abilities and the world loader.
const UPGRADE_DATA: Record<CollectibleId, UpgradeItem> = {
  'heart-fire': { stage: 'fire', kind: 'heart', col: 9, floorRow: 25 },
  'heart-ice': { stage: 'ice', kind: 'heart', col: 163, floorRow: 14, clueRect: [159, 13, 2, 1] },
  'heart-elec': { stage: 'elec', kind: 'heart', col: 178, floorRow: 21, clueRect: [199, 11, 2, 3] },
  'heart-wind': { stage: 'wind', kind: 'heart', col: 230, floorRow: 6 },
  'heart-earth': { stage: 'earth', kind: 'heart', col: 13, floorRow: 16, clueRect: [30, 16, 2, 3] },
  'heart-water': { stage: 'water', kind: 'heart', col: 142, floorRow: 5, clueRect: [132, 3, 2, 3] },
  'heart-nature': { stage: 'nature', kind: 'heart', col: 173, floorRow: 19, clueRect: [162, 17, 1, 2] },
  'heart-gravity': { stage: 'gravity', kind: 'heart', col: 45, floorRow: 19, clueRect: [52, 7, 2, 1] },
  'armor-boots': { stage: 'wind', kind: 'boots', col: 219, floorRow: 28 },
  'armor-arms': { stage: 'fire', kind: 'arms', col: 129, floorRow: 9 },
  'armor-body': { stage: 'earth', kind: 'body', col: 188, floorRow: 9, clueRect: [195, 7, 1, 2] },
  'armor-helmet': { stage: 'nature', kind: 'helmet', col: 15, floorRow: 5, clueRect: [21, 5, 4, 1] },
  'tank-health-1': { stage: 'ice', kind: 'healthTank', col: 119, floorRow: 23, clueRect: [110, 21, 1, 2] },
  'tank-health-2': { stage: 'water', kind: 'healthTank', col: 34, floorRow: 20, clueRect: [44, 23, 4, 2] },
  'tank-ammo': { stage: 'gravity', kind: 'ammoTank', col: 281, floorRow: 19, clueRect: [276, 19, 2, 1] },
};
// Redesigned stages place their permanents in the open: no weapon gate owns them.
const UNGATED_IDS: CollectibleId[] = ['heart-fire', 'heart-ice', 'armor-arms', 'heart-elec', 'tank-health-1', 'tank-health-2', 'heart-wind', 'armor-boots', 'heart-earth', 'armor-body', 'heart-water', 'heart-nature', 'armor-helmet', 'heart-gravity', 'tank-ammo'];
for (const [id, item] of Object.entries(UPGRADE_DATA) as [CollectibleId, UpgradeItem][]) {
  item.id = id;
  if (!item.clueRect) item.clueRect = [item.col, item.floorRow - 2, 1, 2];
  if (!UNGATED_IDS.includes(id)) item.gateId = id + '-gate';
}
const HEART_IDS = COLLECTIBLE_IDS.filter(id => id.startsWith('heart-'));
const ARMOR_IDS: CollectibleId[] = ['armor-boots', 'armor-arms', 'armor-body', 'armor-helmet'];
// Armor capsules describe themselves in the in-reach panel (name, effect, how to use it); the panel is drawn by drawArmorPrompt().
const ARMOR_TEXT: Partial<Record<CollectibleId, { name: string; effect: string; how: () => string }>> = {
  'armor-boots': { name: SCREEN_TEXT.armor.boots.name, effect: SCREEN_TEXT.armor.boots.effect, how: () => SCREEN_TEXT.armor.boots.how(bindLabel('dash')) },
  'armor-arms': { name: SCREEN_TEXT.armor.arms.name, effect: SCREEN_TEXT.armor.arms.effect, how: () => SCREEN_TEXT.armor.arms.how(bindLabel('shoot')) },
  'armor-body': { name: SCREEN_TEXT.armor.body.name, effect: SCREEN_TEXT.armor.body.effect, how: () => SCREEN_TEXT.armor.body.how },
  'armor-helmet': { name: SCREEN_TEXT.armor.helmet.name, effect: SCREEN_TEXT.armor.helmet.effect, how: () => SCREEN_TEXT.armor.helmet.how },
};
// Dr. Simi's capsule message, shown above every part's description (pre-wrapped to the panel's text column).
const ARMOR_CAPSULE_QUOTE = SCREEN_TEXT.armor.capsuleQuote;
// Armor is equipped with UP, not by touch: Giga must stand on the capsule's floor, within its reach, in normal control.
const ARMOR_REACH_X = 20;
function armorInReach(P: Player | null): PermanentPickup | null {
  if (!P || G.phase !== 'play' || P.state !== 'normal' || G.hold) return null;
  return (G.ents as PermanentPickup[]).find(e => e.permanent && ARMOR_IDS.includes(e.id) && !e.dead && !hasCollectible(e.id)
    && Math.abs(cx(P) - e.anchorX) < ARMOR_REACH_X && Math.abs(P.y + P.h - e.anchorY) <= 2) || null;
}
const ownsCollectible = (progress: Progress | null | undefined, id: CollectibleId) => !!progress && Array.isArray(progress.collectibles) && progress.collectibles.includes(id);
const hasCollectible = (id: CollectibleId) => ownsCollectible(G.progress, id);
const heartCount = (progress?: Progress | null) => HEART_IDS.reduce((n, id) => n + Number(ownsCollectible(progress || G.progress, id)), 0);
const getMaxHP = (progress?: Progress | null) => 28 + heartCount(progress) * 2;
const maxPlayerHp = () => getMaxHP(G.progress);
const healthTankCapacity = () => maxPlayerHp();
const tankId = (kind: TankKind) => kind === 'health1' ? HEALTH_TANK_IDS[0] : kind === 'health2' ? HEALTH_TANK_IDS[1] : kind === 'ammo' ? AMMO_TANK_ID : null;
const tankOwned = (kind: TankKind) => { const id = tankId(kind); return id ? hasCollectible(id) : false; };
function markSaveIfTankChanged(before: ProgressTanks) {
  const t = G.progress.tanks;
  if (before.health1 !== t.health1 || before.health2 !== t.health2 || before.ammo !== t.ammo) saveGame();
}
function allocateHealthPickup(quantity: number): HealthPickupResult {
  const P = G.player;
  if (!P) return { queued: 0, health1: 0, health2: 0, discarded: Math.max(0, Math.floor(quantity)) };
  const q = Math.max(0, Math.floor(quantity));
  const queued = G.healQueue || 0;
  const reserved = Math.min(q, Math.max(0, P.maxhp - P.hp - queued));
  G.healQueue = queued + reserved;
  let spare = q - reserved, stored1 = 0, stored2 = 0;
  const before = { ...G.progress.tanks };
  for (const key of ['health1', 'health2'] as const) {
    if (!spare || !tankOwned(key)) continue;
    const add = Math.min(spare, healthTankCapacity() - G.progress.tanks[key]);
    G.progress.tanks[key] += add; spare -= add;
    if (key === 'health1') stored1 = add; else stored2 = add;
  }
  markSaveIfTankChanged(before);
  return { queued: reserved, health1: stored1, health2: stored2, discarded: spare };
}
function allocateAmmoPickup(quantity: number): AmmoPickupResult {
  const P = G.player;
  if (!P) return { weapon: 0, ammoTank: 0, discarded: Math.max(0, Math.floor(quantity)) };
  let spare = Math.max(0, Math.floor(quantity));
  const selected = P.weapon;
  let target = selected > 0 && hasWeapon(selected) ? selected : 0;
  if (selected === 0) target = Array.from({ length: WPN.length - 1 }, (_, i) => i + 1).find(i => hasWeapon(i) && G.energy[i] < 28) || 0;
  let weaponAmount = 0, tankAmount = 0;
  if (target) {
    const add = Math.min(spare, 28 - G.energy[target]);
    G.energy[target] += add; spare -= add; weaponAmount = add;
  }
  const before = { ...G.progress.tanks };
  if (spare && tankOwned('ammo')) {
    const add = Math.min(spare, 28 - G.progress.tanks.ammo);
    G.progress.tanks.ammo += add; spare -= add; tankAmount = add;
  }
  markSaveIfTankChanged(before);
  return { weapon: weaponAmount, ammoTank: tankAmount, discarded: spare };
}
function useTank(kind: TankKind): TankUseResult {
  if (!tankId(kind)) return { amount: 0, message: SCREEN_TEXT.inventoryMessages.notFound };
  if (!G.player) return { amount: 0, message: SCREEN_TEXT.inventoryMessages.notFound };
  if (!tankOwned(kind)) return { amount: 0, message: SCREEN_TEXT.inventoryMessages.notFound };
  const tanks = G.progress.tanks;
  if (G.player.state === 'dead') return { amount: 0, message: SCREEN_TEXT.inventoryMessages.down }; // co-op: only a checkpoint brings a player back
  if (kind === 'health1' || kind === 'health2') {
    const deficit = Math.max(0, G.player.maxhp - G.player.hp - (G.healQueue || 0));
    if (!deficit) return { amount: 0, message: SCREEN_TEXT.inventoryMessages.healthFull };
    if (!tanks[kind]) return { amount: 0, message: SCREEN_TEXT.inventoryMessages.empty };
    const amount = Math.min(tanks[kind], deficit);
    tanks[kind] -= amount; G.player.hp += amount; saveGame();
    return { amount, message: SCREEN_TEXT.format.heal(amount) };
  }
  const weapon = G.player.weapon;
  if (!weapon || !hasWeapon(weapon)) return { amount: 0, message: SCREEN_TEXT.inventoryMessages.selectSpecial };
  const deficit = Math.max(0, 28 - G.energy[weapon]);
  if (!deficit) return { amount: 0, message: SCREEN_TEXT.inventoryMessages.ammoFull };
  if (!tanks.ammo) return { amount: 0, message: SCREEN_TEXT.inventoryMessages.empty };
  const amount = Math.min(tanks.ammo, deficit);
  tanks.ammo -= amount; G.energy[weapon] += amount; saveGame();
  return { amount, message: SCREEN_TEXT.format.ammo(amount) };
}
// Subtanks freeze the world for a short acquisition beat (upgrade-feedback §1). Hearts and armor do not hold yet.
const PERMANENT_HOLD_TICKS = 45;
const TANK_TEXT: Record<string, { name: string; effect: string }> = {
  'tank-health-1': SCREEN_TEXT.tanks.health,
  'tank-health-2': SCREEN_TEXT.tanks.health,
  'tank-ammo': SCREEN_TEXT.tanks.ammo,
};
function collectPermanent(id: CollectibleId) {
  const P = G.player;
  if (!P) return false;
  const actor = (G.ents as PermanentPickup[]).find(e => e.permanent && e.id === id);
  if (!UPGRADE_DATA[id] || UPGRADE_DATA[id].stage !== G.stageId || hasCollectible(id) || P.state === 'dead') return false;
  if (isOne() && ARMOR_IDS.includes(id)) return false; // One wears no armor, in either seat; the capsule only explains itself
  G.progress.collectibles = [...G.progress.collectibles, id].sort();
  if (id.startsWith('heart-')) for (const p of players()) { // a heart is shared; whoever is down stays down
    const oldMax = p.maxhp;
    p.maxhp = maxPlayerHp();
    if (p.state !== 'dead') p.hp = Math.min(p.maxhp, p.hp + (p.maxhp - oldMax));
  }
  for (const entity of G.ents as PermanentPickup[]) if (entity.permanent && entity.id === id) entity.dead = true;
  if (actor) actor.dead = true;
  const tank = id.startsWith('tank-');
  G.upgradeBanner = { id, t: tank ? 150 : 90 };
  if (tank) G.hold = { t: 0, id };
  checkCampaignAchievements(); // Heart and armor milestones are earned in the same save as the pickup
  saveGame(); SFX(tank ? 'tank' : 'upgrade');
  return true;
}
function spawnPermanent(id: CollectibleId, col?: number, floorRow?: number, clueRect?: Rect4) {
  if (!UPGRADE_DATA[id] || UPGRADE_DATA[id].stage !== G.stageId || hasCollectible(id)) return null;
  const existing = (G.ents as PermanentPickup[]).find(entity => entity.permanent && entity.id === id && !entity.dead);
  if (existing) return existing;
  const item = UPGRADE_DATA[id];
  const x = col === undefined ? item.col : col, row = floorRow === undefined ? item.floorRow : floorRow;
  const clue = clueRect || item.clueRect!;
  const actor = new PermanentPickup(id, x * 16 + 8, row * 16, clue);
  G.ents.push(actor);
  return actor;
}
function spawnPermanentActors(records: (string | UpgradeRecord)[] = []) {
  for (const record of records) {
    const item = (typeof record === 'string' ? UPGRADE_DATA[record as CollectibleId] : record) as UpgradeRecord | undefined;
    if (item) spawnPermanent(item.id, item.col, item.floorRow, item.clueRect);
  }
}
class PermanentPickup {
  id: CollectibleId; kind: string; permanent: boolean; item: boolean;
  x: number; y: number; w: number; h: number; anchorX: number; anchorY: number; clueRect: Rect4; dead: boolean;
  constructor(id: CollectibleId, anchorX: number, anchorY: number, clueRect: Rect4) {
    this.id = id; this.kind = UPGRADE_DATA[id].kind; this.permanent = true; this.item = true;
    const armor = id.startsWith('armor-'), tank = id.startsWith('tank-');
    this.x = anchorX - (armor ? 10 : 6);
    this.y = anchorY - (armor ? 28 : tank ? 16 : 12);
    this.w = armor ? 20 : 12;
    this.h = armor ? 28 : tank ? 16 : 12;
    this.anchorX = anchorX; this.anchorY = anchorY; this.clueRect = clueRect; this.dead = false;
  }
  update() {}
  collect(P: Player) {
    if (G.phase !== 'play' || (P.state !== 'normal' && P.state !== 'hurt')) return;
    if (P === G.player && !this.id.startsWith('armor-')) collectPermanent(this.id); // armor waits for UP (armorInReach)
  }
  draw() {
    drawW(pickupFrame(SPR.permanent[this.kind], G.t), this.anchorX, this.anchorY);
  }
}
