'use strict';
// Permanent content contract shared by pickups, Player abilities and the world loader.
const UPGRADE_DATA: Record<CollectibleId, UpgradeItem> = {
  'heart-fire': { stage: 'fire', kind: 'heart', col: 9, floorRow: 25 },
  'heart-ice': { stage: 'ice', kind: 'heart', col: 163, floorRow: 14, clueRect: [159, 13, 2, 1] },
  'heart-elec': { stage: 'elec', kind: 'heart', col: 178, floorRow: 21, clueRect: [199, 11, 2, 3] },
  'heart-wind': { stage: 'wind', kind: 'heart', col: 152, floorRow: 8 },
  'heart-earth': { stage: 'earth', kind: 'heart', col: 168, floorRow: 8 },
  'heart-water': { stage: 'water', kind: 'heart', col: 184, floorRow: 8 },
  'heart-nature': { stage: 'nature', kind: 'heart', col: 152, floorRow: 8 },
  'heart-gravity': { stage: 'gravity', kind: 'heart', col: 136, floorRow: 8 },
  'armor-boots': { stage: 'wind', kind: 'boots', col: 88, floorRow: 7 },
  'armor-arms': { stage: 'fire', kind: 'arms', col: 129, floorRow: 9 },
  'armor-body': { stage: 'earth', kind: 'body', col: 232, floorRow: 7 },
  'armor-helmet': { stage: 'nature', kind: 'helmet', col: 232, floorRow: 7 },
  'tank-health-1': { stage: 'ice', kind: 'healthTank', col: 119, floorRow: 23, clueRect: [110, 21, 1, 2] },
  'tank-health-2': { stage: 'water', kind: 'healthTank', col: 72, floorRow: 9, clueRect: [66, 10, 1, 2] },
  'tank-ammo': { stage: 'gravity', kind: 'ammoTank', col: 248, floorRow: 9 },
};
for (const [id, item] of Object.entries(UPGRADE_DATA) as [CollectibleId, UpgradeItem][]) {
  item.id = id;
  if (!item.clueRect) item.clueRect = [item.col, item.floorRow - 2, 1, 2];
  if (id !== 'heart-fire' && id !== 'heart-ice' && id !== 'armor-arms' && id !== 'heart-elec' && id !== 'tank-health-1' && id !== 'tank-health-2') item.gateId = id + '-gate';
}
const HEART_IDS = COLLECTIBLE_IDS.filter(id => id.startsWith('heart-'));
const ARMOR_IDS: CollectibleId[] = ['armor-boots', 'armor-arms', 'armor-body', 'armor-helmet'];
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
  if (!tankId(kind)) return { amount: 0, message: 'NOT FOUND' };
  if (!G.player) return { amount: 0, message: 'NOT FOUND' };
  if (!tankOwned(kind)) return { amount: 0, message: 'NOT FOUND' };
  const tanks = G.progress.tanks;
  if (kind === 'health1' || kind === 'health2') {
    const deficit = Math.max(0, G.player.maxhp - G.player.hp - (G.healQueue || 0));
    if (!deficit) return { amount: 0, message: 'HEALTH FULL' };
    if (!tanks[kind]) return { amount: 0, message: 'TANK EMPTY' };
    const amount = Math.min(tanks[kind], deficit);
    tanks[kind] -= amount; G.player.hp += amount; saveGame();
    return { amount, message: 'HEAL +' + amount };
  }
  const weapon = G.player.weapon;
  if (!weapon || !hasWeapon(weapon)) return { amount: 0, message: 'SELECT SPECIAL' };
  const deficit = Math.max(0, 28 - G.energy[weapon]);
  if (!deficit) return { amount: 0, message: 'AMMO FULL' };
  if (!tanks.ammo) return { amount: 0, message: 'TANK EMPTY' };
  const amount = Math.min(tanks.ammo, deficit);
  tanks.ammo -= amount; G.energy[weapon] += amount; saveGame();
  return { amount, message: 'AMMO +' + amount };
}
function collectPermanent(id: CollectibleId) {
  const P = G.player;
  if (!P) return false;
  const actor = (G.ents as PermanentPickup[]).find(e => e.permanent && e.id === id);
  if (!UPGRADE_DATA[id] || UPGRADE_DATA[id].stage !== G.stageId || hasCollectible(id) || P.state === 'dead') return false;
  G.progress.collectibles = [...G.progress.collectibles, id].sort();
  if (id.startsWith('heart-')) {
    const oldMax = P.maxhp;
    P.maxhp = maxPlayerHp();
    P.hp = Math.min(P.maxhp, P.hp + (P.maxhp - oldMax));
  }
  for (const entity of G.ents as PermanentPickup[]) if (entity.permanent && entity.id === id) entity.dead = true;
  if (actor) actor.dead = true;
  if (P.helmetTarget === id) { P.helmetTarget = null; P.helmetOutline = 0; }
  G.upgradeBanner = { id, t: 90 };
  saveGame(); SFX(id.startsWith('tank-') ? 'tank' : 'upgrade');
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
    if (P === G.player) collectPermanent(this.id);
  }
  draw() {
    drawW(pickupFrame(SPR.permanent[this.kind], G.t), this.anchorX, this.anchorY);
  }
}
function updateHelmetDetector(P: Player) {
  if (!hasCollectible('armor-helmet') || G.phase !== 'play' || (P.state !== 'normal' && P.state !== 'hurt')) {
    if (P.helmetOutline > 0 && G.phase !== 'play') P.helmetOutline = 0;
    return;
  }
  P.helmetT = (P.helmetT || 0) + 1;
  if (P.helmetOutline > 0) P.helmetOutline--;
  if (P.helmetT < 60) return;
  P.helmetT = 0;
  const candidates = (G.ents as PermanentPickup[]).filter(actor => actor.permanent && !hasCollectible(actor.id))
    .map(actor => ({ item: actor, d: (actor.anchorX - cx(P)) ** 2 + (actor.anchorY - (P.y + P.h / 2)) ** 2 }))
    .filter(v => v.d <= 96 * 96).sort((a, b) => a.d - b.d || a.item.id.localeCompare(b.item.id));
  P.helmetTarget = candidates[0] ? candidates[0].item.id : null;
  P.helmetOutline = P.helmetTarget ? 30 : 0;
  if (P.helmetTarget) SFX('ting');
}
function drawHelmetDetector(P: Player) {
  if (!hasCollectible('armor-helmet') || G.phase !== 'play' || (P.state !== 'normal' && P.state !== 'hurt')) return;
  const item = (G.ents as PermanentPickup[]).find(actor => actor.permanent && actor.id === P.helmetTarget);
  if (item && P.helmetOutline > 0) {
    const [x, y, w, h] = item.clueRect;
    ctx.strokeStyle = '#fff080'; ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(x * 16 - G.camx) + 0.5, Math.round(y * 16 - G.camy) + 0.5, w * 16, h * 16);
  }
  if (item) {
    const dx = item.anchorX - cx(P);
    ctx.fillStyle = '#fff080'; ctx.fillRect(38, 20, 7, 7);
    ctx.fillStyle = '#101020'; ctx.fillRect(dx < 0 ? 39 : 43, 22, 2, 3);
  }
}
