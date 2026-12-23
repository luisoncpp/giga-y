'use strict';
// ---------- Achievements and the Trophy Gallery ----------
// One registry holds every achievement. Campaign entries are checked against the save, so they cannot drift from it;
// gauntlet entries are granted only when a run completes (hub-rematch.ts). Earned IDs are saved, so each is announced once.
const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'all-hearts', name: SCREEN_TEXT.achievements.allHearts, earned: p => heartCount(p) === 8 },
  { id: 'full-armor', name: SCREEN_TEXT.achievements.fullArmor, earned: p => ARMOR_IDS.every(id => ownsCollectible(p, id)) },
  { id: 'all-masters', name: SCREEN_TEXT.achievements.allMasters, earned: p => MASTER_KEYS.every(k => p[k]) },
  { id: 'gauntlet', name: SCREEN_TEXT.achievements.gauntlet, earned: null },
  { id: 'gauntlet-heal2', name: SCREEN_TEXT.achievements.heal2, earned: null },
  { id: 'gauntlet-heal1', name: SCREEN_TEXT.achievements.heal1, earned: null },
  { id: 'gauntlet-heal0', name: SCREEN_TEXT.achievements.heal0, earned: null },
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
function drawAchievementBanner(mid = W >> 1): void {
  const b = G.achBanner;
  if (!b) return;
  panel(mid - 88, 30, 176, 20);
  text(SCREEN_TEXT.achievements.banner, mid, 35, '#ffe070', 'center');
  text(b.name, mid, 43, '#ffffff', 'center');
}

// ---------- Trophy Gallery ----------
const armorCount = (p: Progress): number => ARMOR_IDS.filter(id => ownsCollectible(p, id)).length;
const tankCount = (p: Progress): number => [...HEALTH_TANK_IDS, AMMO_TANK_ID].filter(id => ownsCollectible(p, id as CollectibleId)).length;
const masterStageOf = (key: MasterKey): string => Object.keys(LEVEL_DATA).find(id => LEVEL_DATA[id].campaign.clearField === key)!;
const masterTrophy = (key: MasterKey): TrophyDef => {
  const stage = masterStageOf(key);
  return { id: key, name: BOSS_DISPLAY[LEVEL_DATA[stage].boss].name, how: SCREEN_TEXT.format.clearStage(LEVEL_DATA[stage].name), earned: p => !!p[key] };
};
const exTrophy = (key: MasterKey): TrophyDef => {
  const t = masterTrophy(key);
  return { id: 'ex-' + key, name: SCREEN_TEXT.format.exName(t.name), how: SCREEN_TEXT.trophies.allMasters, earned: p => p.rematches.includes(key) };
};
const medalTrophy = (id: AchievementId, how: string): TrophyDef => ({
  id, name: ACHIEVEMENTS.find(a => a.id === id)!.name, how, earned: p => p.achievements.includes(id),
});
// Index order is the pedestal order in hub-map.ts: fifteen on the floor, fourteen on the raised gallery tier.
function trophyList(): TrophyDef[] {
  return [
    { id: 'goliath', name: BOSS_DISPLAY.goliath.name, how: SCREEN_TEXT.trophies.goliath, earned: p => p.intro },
    ...MASTER_KEYS.map(masterTrophy),
    { id: 'fortress-1', name: BOSS_DISPLAY.warden.name, how: SCREEN_TEXT.trophies.ramparts, earned: p => p.fortress1 },
    { id: 'fortress-2', name: BOSS_DISPLAY.architect.name, how: SCREEN_TEXT.trophies.works, earned: p => p.fortress2 },
    { id: 'fortress-3', name: BOSS_DISPLAY.zenith.name, how: SCREEN_TEXT.trophies.zenith, earned: p => p.final || p.legacyFinal },
    { id: 'hearts', name: SCREEN_TEXT.trophies.hearts.name, how: SCREEN_TEXT.trophies.hearts.how, earned: p => heartCount(p) === 8, count: p => SCREEN_TEXT.format.progressCount(heartCount(p), 8) },
    { id: 'armor', name: SCREEN_TEXT.trophies.armor.name, how: isOne() ? SCREEN_TEXT.trophies.armor.howOne : SCREEN_TEXT.trophies.armor.how, earned: p => armorCount(p) === 4, count: p => SCREEN_TEXT.format.progressCount(armorCount(p), 4) },
    { id: 'tanks', name: SCREEN_TEXT.trophies.tanks.name, how: SCREEN_TEXT.trophies.tanks.how, earned: p => tankCount(p) === 3, count: p => SCREEN_TEXT.format.progressCount(tankCount(p), 3) },
    ...MASTER_KEYS.map(exTrophy),
    { id: 'plaque', name: SCREEN_TEXT.trophies.plaque.name, how: SCREEN_TEXT.trophies.plaque.how, earned: p => MASTER_KEYS.every(k => p[k]), count: p => SCREEN_TEXT.format.progressCount(MASTER_KEYS.filter(k => p[k]).length, 8) },
    medalTrophy('gauntlet-heal0', SCREEN_TEXT.trophies.gauntletNoHeals),
    medalTrophy('gauntlet-heal1', SCREEN_TEXT.trophies.gauntletAtMostOne),
    medalTrophy('gauntlet-heal2', SCREEN_TEXT.trophies.gauntletAtMostTwo),
    medalTrophy('gauntlet', SCREEN_TEXT.trophies.gauntlet),
    { id: 'champion', name: SCREEN_TEXT.trophies.champion.name, how: SCREEN_TEXT.trophies.champion.how, earned: p => p.rematches.length === 8 },
  ];
}
