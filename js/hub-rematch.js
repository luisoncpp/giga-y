'use strict';
// ---------- Simulator EX rematches and the gauntlet run ----------
// A rematch is an ordinary 'play' session on the master's own map with G.rematch set. The differences sit at existing
// seams: spawns, checkpoints, permanents and drops are skipped in game.ts and enemies.ts, and damage is scaled here.
// Nothing about the rematch touches lives, clears, collectibles or tanks. Numbers are the proposed values from the hub plan.
const EX_BOSS_DURABILITY = 0.75; // the boss takes this share of each hit, rounded up, at least 1
const EX_GIGA_DAMAGE = 1.5; // Giga takes this multiple of contact and shot damage, rounded up
function rematchGigaDamage(d) { return G.rematch ? Math.ceil(d * EX_GIGA_DAMAGE) : d; }
function exBossDurability(d) { return G.rematch ? Math.max(1, Math.ceil(d * EX_BOSS_DURABILITY)) : d; }
// Launches an EX rematch from the Simulator: the master's arena entered at its shutter, carrying the hub HP and the weapon energy.
function startRematch(id) {
    const def = LEVEL_DATA[id], key = def.campaign.clearField;
    const hp = G.player ? G.player.hp : maxPlayerHp(), partnerHp = G.partner ? G.partner.hp : maxPlayerHp();
    G.stageId = id;
    G.level = loadLevel(id);
    G.upgradeBanner = null;
    G.hold = null;
    G.rematch = { stage: id, boss: def.boss, key };
    const door = G.level.door;
    G.checkpoint = { x: door.col * 16 - 40, y: (door.bot + 1) * 16 };
    G.hub = null;
    G.state = 'play';
    spawnPlayer(false);
    G.player.hp = clamp(hp, 1, G.player.maxhp);
    if (G.partner)
        G.partner.hp = clamp(partnerHp, 1, G.partner.maxhp);
}
// EX win: the clear is recorded, the gauntlet advances, and Giga returns to the Simulator door with the HP she left with.
function finishRematch() {
    const r = G.rematch, hp = G.player.hp, P = G.progress;
    G.rematch = null;
    if (!P.rematches.includes(r.key))
        P.rematches = [...P.rematches, r.key].sort();
    const tiers = recordGauntletWin(r.key);
    saveGame();
    startHub('sim', { hp, pad: r.stage });
    G.hub.card = { lines: [SCREEN_TEXT.hub.dialog.exClear, BOSS_DISPLAY[r.boss].name], t: 150 };
    if (tiers.length)
        G.hub.card = { lines: [SCREEN_TEXT.hub.dialog.gauntletComplete, ...tiers.map(id => ACHIEVEMENTS.find(a => a.id === id).name)], t: 240 };
}
// Death in a rematch costs no lives: the run ends and Giga beams back in on the pad she left, with full HP and energy.
function endRematchDeath() {
    const pad = G.rematch ? G.rematch.stage : undefined;
    G.rematch = null;
    G.gauntlet = null;
    startHub('sim', { refill: true, pad });
}
// Pause EXIT from a rematch abandons the fight: the run ends, Giga keeps her HP and returns to the pad she left.
function exitRematch() {
    const hp = G.player.hp, pad = G.rematch ? G.rematch.stage : undefined;
    G.rematch = null;
    G.gauntlet = null;
    startHub('sim', { hp, pad });
}
// Records a master beaten in this run (re-fights add nothing) and returns the medal tiers when all eight are in.
function recordGauntletWin(key) {
    const run = G.gauntlet || (G.gauntlet = { beaten: [], heals: 0 });
    if (!run.beaten.includes(key))
        run.beaten = [...run.beaten, key];
    if (run.beaten.length < MASTER_KEYS.length)
        return [];
    const heals = run.heals;
    G.gauntlet = null;
    const tiers = heals === 0 ? ['gauntlet', 'gauntlet-heal2', 'gauntlet-heal1', 'gauntlet-heal0']
        : heals <= 1 ? ['gauntlet', 'gauntlet-heal2', 'gauntlet-heal1'] : heals <= 2 ? ['gauntlet', 'gauntlet-heal2'] : ['gauntlet'];
    grantAchievements(tiers);
    return tiers;
}
// Using a Simulator pad: an uncleared master or an unavailable mission is refused; a cleared one offers an EX rematch (NO by default).
function useSimPad(stage) {
    const HB = G.hub, def = LEVEL_DATA[stage];
    if (!G.progress[def.campaign.clearField]) {
        openDialog([[SCREEN_TEXT.hub.dialog.system, SCREEN_TEXT.hub.dialog.noCombat], [SCREEN_TEXT.hub.dialog.system, SCREEN_TEXT.hub.dialog.clearFirst(def.name)]]);
        return;
    }
    if (!canLaunchStage(stage)) {
        openDialog([[SCREEN_TEXT.hub.dialog.system, SCREEN_TEXT.hub.dialog.unavailable]]);
        return;
    }
    HB.choice = { prompt: SCREEN_TEXT.hub.dialog.rematch(BOSS_DISPLAY[def.boss].name), yes: () => launchRematchBeam(stage), sel: 1 };
}
// The beam-out: Giga rises from the pad, then the master's stage intro starts the rematch.
function launchRematchBeam(stage) {
    for (const P of players()) {
        P.state = 'warpout';
        P.stT = 0;
        P.beamY = P.y + P.h;
    }
    SFX('warpout');
    G.hub.launch = { t: 48, then: () => goStageIntro(stage, true) };
}
// The gauntlet monitor's three lines: the current run, or the EX wins when no run is active.
function gauntletBoardLines() {
    const run = G.gauntlet;
    return run ? [SCREEN_TEXT.hub.board.title, SCREEN_TEXT.format.stageCount(run.beaten.length), SCREEN_TEXT.hub.board.heals(run.heals)] : [SCREEN_TEXT.hub.board.title, SCREEN_TEXT.hub.board.none, SCREEN_TEXT.hub.board.exWins(G.progress.rematches.length)];
}
