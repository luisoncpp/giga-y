'use strict';
// ---------- Achievements and the Trophy Gallery ----------
// One registry holds every achievement. Campaign entries are checked against the save, so they cannot drift from it;
// gauntlet entries are granted only when a run completes (hub-rematch.ts). Earned IDs are saved, so each is announced once.
const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'all-hearts', name: 'HEART OF STEEL', earned: p => heartCount(p) === 8 },
  { id: 'full-armor', name: 'VANGUARD ARMOR', earned: p => ARMOR_IDS.every(id => ownsCollectible(p, id)) },
  { id: 'all-masters', name: "GENERALS' BANE", earned: p => MASTER_KEYS.every(k => p[k]) },
  { id: 'gauntlet', name: 'IRON WILL', earned: null },
  { id: 'gauntlet-heal2', name: 'FIELD MEDIC', earned: null },
  { id: 'gauntlet-heal1', name: 'LAST AID', earned: null },
  { id: 'gauntlet-heal0', name: 'UNTOUCHABLE', earned: null },
];
// Gauntlet tiers are cumulative: a no-heal run also earns the easier three.
const ACHIEVEMENTS_IMPLIED: Partial<Record<AchievementId, AchievementId[]>> = {
  'gauntlet-heal0': ['gauntlet-heal1', 'gauntlet-heal2', 'gauntlet'],
  'gauntlet-heal1': ['gauntlet-heal2', 'gauntlet'],
  'gauntlet-heal2': ['gauntlet'],
};
// Normalises a saved list: keeps known IDs, adds the easier gauntlet tiers they imply, and adds every campaign achievement the record meets.
function achievementIdsFor(p: Progress, raw: unknown[]): AchievementId[] {
  const ids = new Set<AchievementId>();
  for (const id of raw) if (typeof id === 'string' && ACHIEVEMENTS.some(a => a.id === id)) ids.add(id as AchievementId);
  for (const id of [...ids]) for (const more of ACHIEVEMENTS_IMPLIED[id] || []) ids.add(more);
  for (const a of ACHIEVEMENTS) if (a.earned && a.earned(p)) ids.add(a.id);
  return [...ids].sort();
}
// Campaign achievements the save now meets. Each is earned once and its banner queued; the caller saves.
function checkCampaignAchievements(): void {
  const p = G.progress;
  for (const a of ACHIEVEMENTS) {
    if (!a.earned || p.achievements.includes(a.id) || !a.earned(p)) continue;
    p.achievements = [...p.achievements, a.id].sort();
    G.achQueue.push(a.name);
  }
}
// Gauntlet completion: the tiers the run qualifies for, granted together.
function grantAchievements(ids: AchievementId[]): void {
  for (const id of ids) {
    if (G.progress.achievements.includes(id)) continue;
    G.progress.achievements = [...G.progress.achievements, id].sort();
    G.achQueue.push(ACHIEVEMENTS.find(a => a.id === id)!.name);
  }
}
// Banners show one at a time, after any pickup banner that is still on screen.
function tickAchievementBanner(): void {
  if (G.achBanner && --G.achBanner.t <= 0) G.achBanner = null;
  if (!G.achBanner && G.achQueue.length && !(G.upgradeBanner && G.upgradeBanner.t > 0)) {
    G.achBanner = { name: G.achQueue.shift()!, t: 150 };
    SFX('upgrade');
  }
}
function drawAchievementBanner(): void {
  const b = G.achBanner;
  if (!b) return;
  panel(40, 30, 176, 20);
  text('ACHIEVEMENT', 128, 35, '#ffe070', 'center');
  text(b.name, 128, 43, '#ffffff', 'center');
}

// ---------- Trophy Gallery ----------
const armorCount = (p: Progress): number => ARMOR_IDS.filter(id => ownsCollectible(p, id)).length;
const tankCount = (p: Progress): number => [...HEALTH_TANK_IDS, AMMO_TANK_ID].filter(id => ownsCollectible(p, id as CollectibleId)).length;
const masterStageOf = (key: MasterKey): string => Object.keys(LEVEL_DATA).find(id => LEVEL_DATA[id].campaign.clearField === key)!;
const masterTrophy = (key: MasterKey): TrophyDef => {
  const stage = masterStageOf(key);
  return { id: key, name: BOSS_DISPLAY[LEVEL_DATA[stage].boss].name, how: 'CLEAR ' + LEVEL_DATA[stage].name, earned: p => !!p[key] };
};
const exTrophy = (key: MasterKey): TrophyDef => {
  const t = masterTrophy(key);
  return { id: 'ex-' + key, name: t.name + ' EX', how: 'WIN AN EX REMATCH', earned: p => p.rematches.includes(key) };
};
const medalTrophy = (id: AchievementId, how: string): TrophyDef => ({
  id, name: ACHIEVEMENTS.find(a => a.id === id)!.name, how, earned: p => p.achievements.includes(id),
});
// Index order is the pedestal order in hub-map.ts: fifteen on the floor, fourteen on the raised gallery tier.
function trophyList(): TrophyDef[] {
  return [
    { id: 'goliath', name: BOSS_DISPLAY.goliath.name, how: 'CLEAR HIGHWAY RUINS', earned: p => p.intro },
    ...MASTER_KEYS.map(masterTrophy),
    { id: 'fortress-1', name: BOSS_DISPLAY.warden.name, how: 'CLEAR CITADEL RAMPARTS', earned: p => p.fortress1 },
    { id: 'fortress-2', name: BOSS_DISPLAY.architect.name, how: 'CLEAR CORE WORKS', earned: p => p.fortress2 },
    { id: 'fortress-3', name: BOSS_DISPLAY.zenith.name, how: 'CLEAR ZENITH CITADEL', earned: p => p.final || p.legacyFinal },
    { id: 'hearts', name: 'HEART CORES', how: 'COLLECT ALL EIGHT HEART CORES', earned: p => heartCount(p) === 8, count: p => heartCount(p) + '/8' },
    { id: 'armor', name: 'VANGUARD ARMOR', how: 'COLLECT ALL FOUR ARMOR PARTS', earned: p => armorCount(p) === 4, count: p => armorCount(p) + '/4' },
    { id: 'tanks', name: 'RESERVE TANKS', how: 'FIND ALL THREE TANKS', earned: p => tankCount(p) === 3, count: p => tankCount(p) + '/3' },
    ...MASTER_KEYS.map(exTrophy),
    { id: 'plaque', name: "GENERALS' PLAQUE", how: 'CLEAR ALL EIGHT ROBOT MASTERS', earned: p => MASTER_KEYS.every(k => p[k]), count: p => MASTER_KEYS.filter(k => p[k]).length + '/8' },
    medalTrophy('gauntlet-heal0', 'EIGHT EX WINS, NO HEALS'),
    medalTrophy('gauntlet-heal1', 'EIGHT EX WINS, AT MOST 1 HEAL'),
    medalTrophy('gauntlet-heal2', 'EIGHT EX WINS, AT MOST 2 HEALS'),
    medalTrophy('gauntlet', 'EIGHT EX WINS ON ONE LIFE'),
    { id: 'champion', name: 'BASE CHAMPION', how: 'WIN ALL EIGHT EX REMATCHES', earned: p => p.rematches.length === 8 },
  ];
}
