'use strict';
// ---------- Game states, HUD, stage flow, main loop ----------
const stageHasMap = (id) => !!(LEVEL_DATA[id] && Array.isArray(LEVEL_DATA[id].chunks));
const availableMasterStages = () => Object.keys(LEVEL_DATA).filter(id => LEVEL_DATA[id].campaign && LEVEL_DATA[id].campaign.category === 'master' && stageHasMap(id));
const masterClearFields = () => Object.keys(LEVEL_DATA).filter(id => LEVEL_DATA[id].campaign && LEVEL_DATA[id].campaign.category === 'master').map(id => LEVEL_DATA[id].campaign.clearField);
const allMastersCleared = () => masterClearFields().every(field => G.progress[field]);
const availableMastersCleared = () => availableMasterStages().every(id => G.progress[LEVEL_DATA[id].campaign.clearField]);
// The fortress chain (Ramparts -> Core Works -> Zenith) takes over once Core Works has a map. Until then the legacy Zenith unlock
// stays, so the Zenith Citadel remains reachable after the masters even though Ramparts is playable.
const fortressContentAvailable = () => stageHasMap('fortress2');
const allBeaten = () => fortressContentAvailable() ? allMastersCleared() : availableMastersCleared();
const isStageUnlocked = (id) => {
    const def = LEVEL_DATA[id], meta = def && def.campaign;
    if (!meta)
        return false;
    if (meta.category === 'intro')
        return true;
    if (meta.category === 'master')
        return !!G.progress.intro;
    if (id === 'fortress1')
        return allMastersCleared();
    if (id === 'fortress2')
        return !!G.progress.fortress1;
    if (id === 'final')
        return !!G.progress.fortress2 || (!!meta.compatibilityFinal && !fortressContentAvailable() && availableMastersCleared());
    return false;
};
const STAGES = ['fire', 'ice', 'elec', 'wind', null, 'earth', 'water', 'nature', 'gravity'].map(id => id
    ? { stage: id, key: LEVEL_DATA[id].campaign.clearField, boss: LEVEL_DATA[id].boss }
    : { fortress: true });
const FORTRESS_STAGES = ['fortress1', 'fortress2', 'final'];
const canLaunchStage = (id) => stageHasMap(id) && typeof BOSS_TYPES[LEVEL_DATA[id].boss] === 'function';
const fortressCenterUnlocked = () => allMastersCleared() || (!fortressContentAvailable() && isStageUnlocked('final'));
const STORY = [
    'YEAR 2247.', '', 'THE ORBITAL AI ZENITH HAS SEIZED', "CONTROL OF THE CITY'S ROBOTS.", '',
    'EIGHT OF ITS GENERALS GUARD THE', 'ROAD TO THE CITADEL.', '', 'ONE ANDROID STILL STANDS FREE.', '', "NOVA... IT'S UP TO YOU.",
];
const ENDING = [
    "ZENITH'S CORE FALLS SILENT.", '', "ACROSS THE CITY, THE ROBOTS", 'WAKE UP FREE AT LAST.', '', 'NOVA WATCHES THE SUNRISE', 'FROM THE HIGHWAY RUINS...', '',
    '...AND WONDERS WHAT COMES NEXT.', '', '', '', 'NOVA VANGUARD', '', 'ALL GRAPHICS, MUSIC AND SOUND', 'GENERATED PROCEDURALLY', '', '', 'THANKS FOR PLAYING!', '', '', '', 'THE END',
];
// ---------- helpers ----------
function textTo(g, str, x, y, col) {
    const a = fontAtlas(col);
    for (let i = 0; i < str.length; i++) {
        const gi = GLYPH_IDX[str[i]];
        if (gi !== undefined)
            g.drawImage(a, gi * 6, 0, 5, 7, x + i * 6, y, 5, 7);
    }
}
function bigText(str, scale, bands) {
    const w = textWidth(str) * scale, h = 7 * scale;
    const c = makeCanvas(w + 4, h + 4), g = c.getContext('2d');
    const tmp = makeCanvas(textWidth(str), 7);
    textTo(tmp.getContext('2d'), str, 0, 0, '#ffffff');
    g.drawImage(tmp, 0, 0, tmp.width, 7, 2, 2, w, h);
    g.globalCompositeOperation = 'source-atop';
    bandFill(g, bands, 2, h + 2, w + 4);
    g.globalCompositeOperation = 'source-over';
    outline(c, '#200a30');
    return c;
}
function drawScaled(s, x, y, k, flip, flash) {
    let img = flip ? s.f : s.c;
    if (flash) {
        const key = flash + (flip ? 'f' : 'n');
        if (!s.sil[key])
            s.sil[key] = silhouette(img, flash);
        img = s.sil[key];
    }
    const ax = flip ? s.w - s.ax : s.ax;
    ctx.drawImage(img, Math.round(x - ax * k), Math.round(y - s.ay * k), s.w * k, s.h * k);
}
function panel(x, y, w, h) {
    ctx.fillStyle = '#000';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#1a1438';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#5a4ca0';
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillStyle = '#0c0820';
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x + w - 1, y, 1, h);
}
const STARS = Array.from({ length: 70 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(0.2, 1.4) }));
function starfield(speed = 1, col = '#8078c0') {
    ctx.fillStyle = '#06040e';
    ctx.fillRect(0, 0, W, H);
    for (const s of STARS) {
        const x = ((s.x - G.t * s.s * speed) % W + W) % W;
        ctx.fillStyle = s.s > 1 ? '#ffffff' : col;
        ctx.fillRect(Math.round(x), Math.round(s.y), s.s > 1 ? 2 : 1, 1);
    }
}
function drawBar(x, y, val, max, c1, c2, icon) {
    const h = max * 2 + 2;
    ctx.fillStyle = '#000';
    ctx.fillRect(x - 1, y - 1, 10, h + 2);
    ctx.fillStyle = '#2a2a40';
    ctx.fillRect(x, y, 8, h);
    for (let i = 0; i < max; i++) {
        const yy = y + h - 3 - i * 2;
        ctx.fillStyle = i < val ? c1 : '#141420';
        ctx.fillRect(x + 1, yy, 6, 1);
        ctx.fillStyle = i < val ? c2 : '#141420';
        ctx.fillRect(x + 2, yy + 1, 4, 1);
    }
    ctx.fillStyle = '#000';
    ctx.fillRect(x - 3, y + h + 1, 14, 13);
    ctx.fillStyle = '#4a4a6a';
    ctx.fillRect(x - 2, y + h + 2, 12, 11);
    ctx.fillStyle = '#6a6a8a';
    ctx.fillRect(x - 2, y + h + 2, 12, 1);
    if (icon)
        drawSpr(icon, x + 4, y + h + 7);
}
function weaponIcon(i) { return SPR.wicon[i] || SPR.wicon[0]; }
// ---------- title logo ----------
let LOGO1, LOGO2;
function buildLogo() {
    LOGO1 = bigText('NOVA', 5, ['#ffffff', '#c8fff0', '#70f0d0', '#30c8a8', '#18a088', '#0c7060', '#084840']);
    LOGO2 = bigText('VANGUARD', 2, ['#fff8c0', '#ffd060', '#ff9030', '#e05818']);
}
// ---------- flow ----------
function goTitle() { G.state = 'title'; G.st = 0; G.titleSel = 0; if (AudioSys.ac)
    Music.play('title'); }
function goSelect() { G.state = 'select'; G.st = 0; G.rewardDemo = null; G.selectMenu = 'grid'; Music.play('select'); G.selCur = Number.isInteger(G.selCur) ? clamp(G.selCur, 0, 8) : 0; }
function goStageIntro(id) { G.state = 'stageintro'; G.st = 0; G.nextStage = id; Music.stop(); SFX('start'); }
function startStage(id) {
    G.stageId = id;
    G.level = loadLevel(id);
    G.checkpoint = null;
    G.upgradeBanner = null;
    G.energy = Array(WPN.length).fill(28);
    G.state = 'play';
    spawnPlayer(true);
}
function spawnPlayer(fresh) {
    const L = G.level;
    L.door = L.door && Object.assign(L.door, { h: 48, state: 'closed' });
    if (L.door)
        setDoorTiles(T_DOOR);
    G.ents = [];
    G.pshots = [];
    G.eshots = [];
    G.fx = [];
    G.boss = null;
    G.bossDefeated = false;
    G.healQueue = 0;
    G.upgradeBanner = null;
    resetSpawns();
    resetWorldClock();
    spawnWorldPlatforms(L);
    // TODO(types): LevelDef.permanents is Partial<LevelPermanent>[]; spawnPermanentActors takes (string | UpgradeRecord)[].
    spawnPermanentActors((L.permanents && L.permanents.length ? L.permanents : (L.def.permanents || [])));
    const sp = G.checkpoint || L.start;
    G.phase = 'ready';
    G.pt = 0;
    G.doorStage = 0;
    G.camx = clamp(Math.round(sp.x - W / 2), 0, camMaxX());
    G.camy = clamp(Math.round(sp.y - 176), 0, camMaxY());
    G.player = new Player(sp.x, sp.y);
    G.player.beamY = G.camy - 40;
    Charge.stop();
    Music.play(L.def.music);
}
function camMaxX() {
    const L = G.level;
    if (L.door && G.doorStage < 1)
        return L.door.col * 16 + 16 - W;
    return L.w * 16 - W;
}
function camMaxY() { return Math.max(0, G.level.h * 16 - H); }
function finishStage() {
    const id = G.stageId;
    const meta = LEVEL_DATA[id].campaign;
    Charge.stop();
    G.progress[meta.clearField] = true;
    if (meta.compatibilityFinal && !fortressContentAvailable()) {
        G.progress.final = false;
        G.progress.legacyFinal = true;
    }
    saveGame();
    if (meta.category === 'intro') {
        goSelect();
        return;
    }
    if (meta.nextStage) {
        if (stageHasMap(meta.nextStage))
            goStageIntro(meta.nextStage);
        else
            goSelect();
        return;
    }
    if (meta.rewardWeapon !== null) {
        G.state = 'weaponget';
        G.st = 0;
        G.rewardDemo = null;
        G.wg = meta.rewardWeapon;
        Music.play('weapon');
        return;
    }
    if (meta.category === 'fortress' || meta.compatibilityFinal) {
        G.state = 'ending';
        G.st = 0;
        Music.play('ending');
        return;
    }
    goSelect();
}
// ---------- weather / ambience ----------
const WX = Array.from({ length: 48 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(0.4, 1.4), p: rnd(0, 6.28) }));
function drawWeather() {
    const th = G.level.theme;
    for (const p of WX) {
        let x, y;
        if (th === 'ice') {
            y = (p.y + G.t * p.s * 0.6) % H;
            x = ((p.x - G.camx * p.s * 0.6 + Math.sin(G.t * 0.02 + p.p) * 8) % W + W) % W;
            ctx.fillStyle = p.s > 1 ? '#ffffff' : '#c8dcf0';
            ctx.fillRect(Math.round(x), Math.round(y), p.s > 1 ? 2 : 1, p.s > 1 ? 2 : 1);
        }
        else if (th === 'fire') {
            y = ((p.y - G.t * p.s * 0.5) % H + H) % H;
            x = ((p.x - G.camx * p.s * 0.5 + Math.sin(G.t * 0.03 + p.p) * 6) % W + W) % W;
            ctx.fillStyle = (G.t + p.p * 10) % 20 < 10 ? '#ffa030' : '#ff5010';
            ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
        }
        else if (th === 'elec') {
            y = (p.y + G.t * p.s * 4) % H;
            x = ((p.x - G.camx * p.s * 0.5 - G.t * 0.8) % W + W) % W;
            // outdoors only: a streak is dropped where either end is over terrain or inside the reactor
            const wx = Math.round(x) + G.camx, wy = Math.round(y) + G.camy;
            if (stormSheltered(G.level, wx, wy) || stormSheltered(G.level, wx, wy + 3))
                continue;
            ctx.fillStyle = '#4a5a80';
            ctx.fillRect(Math.round(x), Math.round(y), 1, 4);
        }
        else if (th === 'fortress') {
            y = ((p.y - G.t * p.s * 0.2) % H + H) % H;
            x = ((p.x - G.camx * p.s * 0.3) % W + W) % W;
            if ((G.t >> 3) % 4 !== (p.p | 0) % 4) {
                ctx.fillStyle = '#7050c0';
                ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
            }
        }
    }
}
// ---------- PLAY ----------
function updatePlay() {
    const P = G.player, L = G.level;
    G.pt++;
    if (G.flash > 0)
        G.flash--;
    if (G.shake > 0)
        G.shake--;
    if (btnp('pause') && (G.phase === 'play' || G.phase === 'boss') && P.state !== 'dead') {
        G.state = 'pause';
        G.pauseTab = 0;
        G.pauseSelByTab = G.pauseSelByTab || [0, 0, 0];
        G.pauseSel = G.pauseSelByTab[0];
        SFX('pause');
        P.stopCharge();
        return;
    }
    if (G.phase === 'ready') {
        if (G.pt > 80) {
            G.phase = 'play';
        }
        return;
    }
    advanceWorldClock(P);
    doorUpdate();
    if (G.phase === 'play')
        updateSpawns();
    for (const e of G.ents)
        if (e.platform && !e.dead)
            e.update();
    for (const e of G.ents)
        if (!e.platform && !e.dead)
            e.update();
    updateWorldActors();
    P.update();
    updateWorldHazards(P);
    if (G.phase === 'play' && G.upgradeBanner && --G.upgradeBanner.t <= 0)
        G.upgradeBanner = null;
    updatePlayerShots();
    for (const s of G.eshots)
        s.update();
    for (const f of G.fx)
        f.update();
    // collisions
    if (P.state === 'normal' || P.state === 'hurt' || P.state === 'frozen') {
        const hb = { x: P.x + 2, y: P.y + 3, w: P.w - 4, h: P.h - 3 };
        for (const e of G.ents) {
            if (e.dead)
                continue;
            if (e.permanent && (P.state !== 'normal' && P.state !== 'hurt'))
                continue;
            if (e.item && overlap(P, e)) {
                e.collect(P);
                continue;
            }
            if (e.enemy && !e.faller && !(e.boss && e.state !== 'fight') && overlap(hb, e))
                P.damage(e.dmg, cx(e)); // falling stones hurt through TremorStone.update
        }
        for (const s of G.eshots)
            if (!s.dead && overlap(hb, s)) {
                P.damage(s.dmg, cx(s));
                if (!s.big && !s.pierce)
                    s.dead = true;
            }
    }
    G.ents = G.ents.filter(e => !e.dead);
    G.eshots = G.eshots.filter(s => !s.dead);
    G.fx = G.fx.filter(f => !f.dead);
    // healing
    if (P.state !== 'dead' && G.healQueue > 0 && G.t % 3 === 0) {
        if (P.hp < P.maxhp) {
            P.hp++;
            SFX('hp');
            G.healQueue--;
        }
        else
            G.healQueue = 0;
    }
    // checkpoints
    for (const cp of L.checkpoints) {
        const traversing = G.phase === 'play' && (P.state === 'normal' || P.state === 'hurt');
        const nearCheckpoint = L.h === 14 || (traversing && P.onGround && Math.abs(P.y + P.h - cp.y) <= 16);
        if (!cp.on && nearCheckpoint && cx(P) >= cp.x) {
            cp.on = true;
            G.checkpoint = cp;
            SFX('pickup');
        }
    }
    // phases
    const d = L.door;
    if (G.phase === 'play') {
        G.camx = Math.round(clamp(cx(P) - W / 2, 0, camMaxX()));
        if (P.state === 'normal' || P.state === 'hurt')
            G.camy = Math.round(clamp(P.y + P.h - 176, 0, camMaxY()));
        const doorFloor = d && (d.bot + 1) * 16;
        const atDoorRun = d && P.y + P.h >= d.top * 16 && P.y < (d.bot + 1) * 16;
        const atDoorFloor = d && Math.abs(P.y + P.h - doorFloor) <= 2;
        if (d && d.state === 'closed' && P.state === 'normal' && P.x + P.w >= d.col * 16 - 1 && P.x < (d.col + 1) * 16 && P.onGround && atDoorRun && atDoorFloor) {
            G.phase = 'door';
            d.state = 'opening';
            SFX('door');
            P.state = 'frozen';
            P.stopCharge();
            P.vx = 0;
            G.checkpoint = { x: d.col * 16 - 40, y: doorFloor };
            for (const s of G.pshots)
                s.dead = true;
        }
    }
    else if (G.phase === 'door') {
        if (G.doorStage === 0 && d.state === 'open') {
            G.doorStage = 1;
            P.state = 'auto';
        }
        if (G.doorStage >= 1) {
            G.camx = Math.round(approach(G.camx, L.bossRoomX, 2.5));
            G.camy = Math.round(approach(G.camy, L.bossRoomY, 2.5));
        }
        if (G.doorStage === 1 && P.x > d.col * 16 + 22) {
            P.state = 'frozen';
            P.vx = 0;
            d.state = 'closing';
            setDoorTiles(T_DOOR);
            SFX('door');
            G.doorStage = 2;
        }
        if (G.doorStage === 2 && d.state === 'closed' && G.camx === L.bossRoomX && G.camy === L.bossRoomY) {
            for (const e of G.ents)
                if (!e.boss)
                    e.dead = true;
            const sp = L.spawns.find(s => s.k === 'B');
            G.boss = new BOSS_TYPES[L.def.boss](sp ? sp.x : L.bossRoomX + 180);
            G.ents.push(G.boss);
            if (G.boss.segs)
                G.ents.push(...G.boss.segs);
            G.phase = 'bossintro';
            Music.play(L.id === 'final' ? 'finalboss' : 'boss');
        }
    }
    else if (G.phase === 'bossintro') {
        const B = G.boss;
        if (B.state === 'ready') {
            if (G.t % 2 === 0) {
                B.hp++;
                SFX('bosshp');
            }
            if (B.hp >= B.maxhp) {
                B.hp = B.maxhp;
                B.start();
                P.state = 'normal';
                G.phase = 'boss';
            }
        }
    }
    else if (G.phase === 'boss') {
        if (G.bossDefeated) {
            G.phase = 'victory';
            G.vt = 0;
            P.stopCharge();
            for (const s of G.pshots)
                s.dead = true;
        }
    }
    else if (G.phase === 'victory') {
        G.vt++;
        if (G.vt === 60) {
            Music.play('clear');
            if (P.state === 'normal' || P.state === 'hurt') {
                P.state = 'frozen';
                P.inv = 0;
            }
        }
        if (G.vt === 260) {
            P.state = 'warpout';
            P.stT = 0;
            P.beamY = P.y + P.h;
            SFX('warpout');
        }
        if (G.vt === 330)
            finishStage();
    }
    // death
    if (P.state === 'dead' && P.deadT === 170) {
        G.lives--;
        if (G.lives < 0) {
            G.state = 'gameover';
            G.st = 0;
            G.goSel = 0;
            Music.play('gameover');
        }
        else
            spawnPlayer(false);
    }
}
function drawWorld() {
    const P = G.player, L = G.level;
    const sx = G.shake > 0 ? rndi(-2, 2) : 0, sy = G.shake > 0 ? rndi(-1, 1) : 0;
    drawBackground();
    if (L.theme === 'elec' && (G.t % 317 < 5 || (G.t % 317 > 9 && G.t % 317 < 12))) {
        ctx.fillStyle = 'rgba(200,220,255,0.35)';
        ctx.fillRect(0, 0, W, H);
    }
    ctx.save();
    ctx.translate(sx, sy);
    drawLevelTiles();
    drawWorldMechanics();
    for (const cp of L.checkpoints)
        drawW(SPR.checkpoint[cp.on ? 1 : 0], cp.x, cp.y);
    for (const e of G.ents)
        if (e.platform)
            e.draw();
    for (const e of G.ents)
        if (!e.platform && !e.boss)
            e.draw();
    if (G.boss && !G.boss.dead)
        G.boss.draw();
    P.draw();
    for (const s of G.pshots)
        s.draw();
    for (const s of G.eshots)
        s.draw();
    for (const f of G.fx)
        f.draw();
    drawFakeWalls();
    drawWorldWater();
    ctx.restore();
    drawWeather();
}
function drawFakeWalls() {
    const L = G.level;
    for (const [x, y, w, h] of L.fakeWalls) {
        if (w <= 0 || h <= 0)
            continue;
        ctx.drawImage(L.canvas, x, y, w, h, x - G.camx, y - G.camy, w, h);
    }
}
function drawHUD() {
    const P = G.player;
    drawBar(8, 20, P.hp, P.maxhp, '#fff4b0', '#e8a020', SPR.lifeIcon);
    text('' + Math.max(0, G.lives), 12, 134, '#ffffff');
    if (P.weapon > 0) {
        const pal = WPN[P.weapon].palette;
        drawBar(21, 20, G.energy[P.weapon], 28, HERO_PALS[pal][1], HERO_PALS[pal][0], weaponIcon(P.weapon));
    }
    const B = G.boss;
    if (B && (G.phase === 'bossintro' || G.phase === 'boss' || G.phase === 'victory')) {
        drawBar(W - 18, 20, B.hp, B.maxhp, '#ffb0c0', '#e03050', null);
        const iconY = 20 + B.maxhp * 2 + 8;
        ctx.fillStyle = '#e03050';
        ctx.fillRect(W - 17, iconY, 6, 6);
        ctx.fillStyle = '#000';
        ctx.fillRect(W - 16, iconY + 2, 1, 1);
        ctx.fillRect(W - 13, iconY + 2, 1, 1);
    }
}
function drawPlay() {
    drawWorld();
    drawHUD();
    if (G.upgradeBanner && G.upgradeBanner.t > 0) {
        const info = UPGRADE_DATA[G.upgradeBanner.id];
        const label = info.kind === 'heart' ? 'MAX HP +2' : info.kind === 'boots' ? 'AIR DASH' : info.kind === 'arms' ? 'RICOCHET BREAKER' : info.kind === 'body' ? 'ANCHOR PLATING' : info.kind === 'helmet' ? 'RAM CREST' : info.kind === 'healthTank' ? 'HEALTH RESERVE' : 'AMMO RESERVE';
        const name = G.upgradeBanner.id.toUpperCase().replace(/-/g, ' ');
        panel(38, 180, 180, 28);
        text(name, 128, 186, '#ffe070', 'center');
        text(label, 128, 196, '#ffffff', 'center');
    }
    if (G.phase === 'ready' && (G.pt >> 3) & 1)
        text('READY', W / 2, H / 2 - 12, '#ffffff', 'center');
    if (G.phase === 'ready' && G.pt < 50)
        text(G.level.def.name, W / 2, 60, '#ffe070', 'center');
    if (G.phase === 'bossintro' && G.boss && G.boss.state !== 'enter')
        text(G.boss.name, W / 2, 48, '#ffffff', 'center');
    if (G.phase === 'victory' && G.vt > 60 && G.vt < 260)
        text(G.stageId === 'final' ? 'ZENITH DEFEATED' : 'MISSION COMPLETE', W / 2, 70, '#ffe070', 'center');
    if (G.flash > 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillRect(0, 0, W, H);
    }
}
// ---------- PAUSE ----------
const PAUSE_EQUIPMENT = [
    { id: 'armor-boots', label: 'BOOTS', help: 'AIR DASH' }, { id: 'armor-arms', label: 'ARMS', help: 'RICOCHET BREAKER' },
    { id: 'armor-body', label: 'BODY', help: 'HALF DAMAGE / STEADY' }, { id: 'armor-helmet', label: 'HELMET', help: 'RAM BRITTLE CEILINGS' },
    { tank: 'health1', label: 'HEALTH 1' }, { tank: 'health2', label: 'HEALTH 2' }, { tank: 'ammo', label: 'AMMO' },
];
const PAUSE_TABS = ['WEAPONS', 'EQUIPMENT/TANKS', 'SYSTEM'];
function pauseRows(tab = G.pauseTab || 0) {
    if (tab === 0)
        return WPN.map((w, i) => hasWeapon(i) ? { weapon: i } : null).filter(Boolean);
    if (tab === 1)
        return PAUSE_EQUIPMENT;
    return [{ cfg: true }, ...(G.progress.intro && G.stageId !== 'intro' ? [{ exit: true }] : [])];
}
function updatePause() {
    G.pauseTab = G.pauseTab || 0;
    G.pauseSelByTab = G.pauseSelByTab || [0, 0, 0];
    if (!Number.isInteger(G.pauseSel))
        G.pauseSel = G.pauseSelByTab[G.pauseTab] || 0;
    let rows = pauseRows();
    G.pauseSel = clamp(G.pauseSel, 0, Math.max(0, rows.length - 1));
    if (G.pauseMessageT > 0 && --G.pauseMessageT === 0)
        G.pauseMessage = '';
    if (btnp('ui_left') || btnp('ui_right')) {
        G.pauseSelByTab[G.pauseTab] = G.pauseSel;
        G.pauseTab = (G.pauseTab + (btnp('ui_right') ? 1 : 2)) % 3;
        rows = pauseRows();
        G.pauseSel = Math.min(G.pauseSelByTab[G.pauseTab] || 0, rows.length - 1);
        SFX('move');
    }
    if (btnp('ui_down')) {
        G.pauseSel = (G.pauseSel + 1) % rows.length;
        SFX('move');
    }
    if (btnp('ui_up')) {
        G.pauseSel = (G.pauseSel - 1 + rows.length) % rows.length;
        SFX('move');
    }
    G.pauseSelByTab[G.pauseTab] = G.pauseSel;
    if (btnp('ui_back')) {
        G.state = 'play';
        SFX('pause');
        return;
    }
    if (!(btnp('ui_ok') || btnp('shoot')))
        return;
    const row = rows[G.pauseSel];
    if (row.weapon !== undefined) {
        G.player.setWeapon(row.weapon);
        G.state = 'play';
        SFX('select');
        return;
    }
    if (row.cfg) {
        goConfig('pause');
        return;
    }
    if (row.exit) {
        Charge.stop();
        goSelect();
        return;
    }
    if (row.tank) {
        const result = useTank(row.tank);
        G.pauseMessage = result.message;
        G.pauseMessageT = 90;
        SFX(result.amount ? 'tank' : 'ting');
        return;
    }
    G.pauseMessage = hasCollectible(row.id) ? row.help : 'NOT FOUND';
    G.pauseMessageT = 90;
    SFX('ting');
}
function drawPause() {
    drawWorld();
    drawHUD();
    panel(12, 12, 232, 200);
    PAUSE_TABS.forEach((label, i) => text(label, [26, 86, 190][i], 24, i === G.pauseTab ? '#ffe070' : '#8981b0'));
    const rows = pauseRows();
    rows.forEach((row, i) => {
        const y = G.pauseTab === 0 ? 44 + i * 16 : G.pauseTab === 1 ? 48 + i * 18 : 64 + i * 24;
        const selected = i === G.pauseSel;
        if (selected && (G.t >> 3) & 1)
            text('>', 19, y, '#ffffff');
        if (row.weapon !== undefined) {
            const w = row.weapon;
            drawSpr(weaponIcon(w), 31, y + 3);
            text(WPN[w].name, 42, y, selected ? '#ffffff' : '#9890c0');
            if (!w)
                text('FREE', 126, y, '#80f0d0');
            else
                for (let k = 0; k < 28; k++) {
                    ctx.fillStyle = k < G.energy[w] ? HERO_PALS[w][1] : '#2a2a40';
                    ctx.fillRect(126 + k * 2, y + 8, 1, 4);
                }
        }
        else if (row.id) {
            drawSpr(equipmentSprite(UPGRADE_DATA[row.id].kind, hasCollectible(row.id)), 32, y + 10);
            text(row.label, 42, y, selected ? '#ffffff' : '#9890c0');
            text(hasCollectible(row.id) ? 'FOUND' : 'NOT FOUND', 112, y, hasCollectible(row.id) ? '#80f0d0' : '#706a90');
        }
        else if (row.tank) {
            text(row.label, 42, y, selected ? '#ffffff' : '#9890c0');
            const key = row.tank, id = key === 'health1' ? 'tank-health-1' : key === 'health2' ? 'tank-health-2' : 'tank-ammo';
            const cap = key === 'ammo' ? 28 : G.player.maxhp, amount = G.progress.tanks[key];
            drawSpr(equipmentSprite(key === 'ammo' ? 'ammoTank' : 'healthTank', hasCollectible(id), amount, cap), 32, y + 12);
            text(hasCollectible(id) ? amount + '/' + cap : 'NOT FOUND', 112, y, '#b0e8df');
        }
        else
            text(row.cfg ? 'CONFIG' : 'EXIT STAGE', 28, y, selected ? '#ffffff' : '#9890c0');
    });
    if (G.pauseTab === 1) {
        text('HEARTS ' + heartCount() + '/8  HP ' + G.player.hp + '/' + G.player.maxhp, 128, 184, '#9890c0', 'center');
        const row = rows[G.pauseSel] || {}, help = G.pauseMessage || (row.help && hasCollectible(row.id) ? row.help : '');
        text(help, 128, 200, G.pauseMessage ? '#ffe070' : '#9890c0', 'center');
    }
    else if (G.pauseTab === 0) {
        const row = rows[G.pauseSel];
        text(row ? (row.weapon ? 'ENERGY ' + G.energy[row.weapon] : 'NOVA BUSTER FREE') : '', 128, 200, '#9890c0', 'center');
    }
    else
        text(G.pauseMessage || 'BACK: RESUME', 128, 200, G.pauseMessage ? '#ffe070' : '#9890c0', 'center');
}
// ---------- TITLE / STORY ----------
function updateTitle() {
    G.st++;
    if (!G.audioReady) {
        if (anyKeyHit && G.st > 10) {
            AudioSys.init();
            G.audioReady = true;
            Music.play('title');
            SFX('start');
            G.st = 0;
        }
        return;
    }
    const opts = titleOpts();
    G.titleSel = Math.min(G.titleSel, opts.length - 1);
    if (btnp('ui_down')) {
        G.titleSel = (G.titleSel + 1) % opts.length;
        SFX('move');
    }
    if (btnp('ui_up')) {
        G.titleSel = (G.titleSel - 1 + opts.length) % opts.length;
        SFX('move');
    }
    if (G.st > 20 && btnp('ui_ok')) {
        const o = opts[G.titleSel];
        if (o === 'CONFIG') {
            goConfig('title');
            return;
        }
        SFX('select');
        G.lives = 2;
        if (o === 'CONTINUE') {
            if (loadGame()) {
                if (G.progress.intro)
                    goSelect();
                else
                    goStageIntro('intro');
            }
        }
        else {
            G.progress = defaultProgress();
            G.selCur = 0;
            G.fortressSel = 0;
            saveGame();
            G.state = 'story';
            G.st = 0;
        }
    }
}
const titleOpts = () => hasSave() ? ['NEW GAME', 'CONTINUE', 'CONFIG'] : ['NEW GAME', 'CONFIG'];
// two-line controls summary built from the current bindings of the device in use
function controlsHelp() {
    const pad = usingPad(), L = (a) => bindLabel(a, pad);
    const kb = Input.binds[pad ? 'pad' : 'keys'];
    const arrows = pad ? kb.left[0] === 'b14' && kb.right[0] === 'b15' : kb.left[0] === 'ArrowLeft' && kb.right[0] === 'ArrowRight';
    const move = arrows ? (pad ? 'D-PAD' : 'ARROWS') : L('left') + '/' + L('right');
    return [move + ' MOVE  ' + L('jump') + ' JUMP  ' + L('shoot') + ' SHOOT', L('dash') + ' DASH  ' + L('prev') + '/' + L('next') + ' WEAPON  ' + L('start') + ' PAUSE'];
}
function drawTitle() {
    starfield(0.5);
    const th = buildTheme('city');
    ctx.drawImage(th.midC, -((G.t * 0.3) % 512), 0);
    ctx.drawImage(th.midC, 512 - ((G.t * 0.3) % 512), 0);
    ctx.fillStyle = '#0c0818';
    ctx.fillRect(0, 196, W, 28);
    const bob = Math.round(Math.sin(G.t * 0.05) * 2);
    ctx.drawImage(LOGO1, 128 - (LOGO1.width >> 1), 26 + bob);
    ctx.drawImage(LOGO2, 128 - (LOGO2.width >> 1), 70 + bob);
    drawScaled(SPR.hero[0][(G.t % 200) < 8 ? 'blink' : 'idle'], 128, 167, 2);
    if (!G.audioReady) {
        if ((G.st >> 4) & 1)
            text('PRESS ANY KEY', 128, 180, '#ffffff', 'center');
    }
    else {
        const opts = titleOpts();
        opts.forEach((o, i) => text((i === G.titleSel ? '> ' : '') + o, 128, 174 + i * 10, i === G.titleSel ? '#ffffff' : '#8078a8', 'center'));
    }
    const [l1, l2] = controlsHelp();
    text(l1, 128, 206, '#6a6090', 'center', null);
    text(l2, 128, 215, '#6a6090', 'center', null);
}
function updateStory() {
    G.st++;
    if (btnp('ui_ok') || G.st > 60 * 12)
        goStageIntro('intro');
}
function drawStory() {
    starfield(0.3);
    const n = Math.min(STORY.length, Math.floor(G.st / 30));
    for (let i = 0; i < n; i++)
        text(STORY[i], 128, 40 + i * 12, i === STORY.length - 1 ? '#ffe070' : '#d8d0ff', 'center');
    if ((G.st >> 4) & 1)
        text('PRESS START', 128, 200, '#8078a8', 'center');
}
// ---------- STAGE SELECT ----------
const SEL_POS = [[44, 24], [128, 24], [212, 24], [44, 80], [128, 80], [212, 80], [44, 136], [128, 136], [212, 136]];
function selectFeedback(message) { G.selectMessage = message; G.selectMessageT = 60; SFX('ting'); }
function updateSelect() {
    G.st++;
    if (G.selectMessageT > 0 && --G.selectMessageT === 0)
        G.selectMessage = '';
    if (G.selectMenu === 'fortress') {
        updateFortressSelect();
        return;
    }
    let row = Math.floor(G.selCur / 3), col = G.selCur % 3;
    if (btnp('ui_left'))
        col = (col + 2) % 3;
    if (btnp('ui_right'))
        col = (col + 1) % 3;
    if (btnp('ui_up'))
        row = (row + 2) % 3;
    if (btnp('ui_down'))
        row = (row + 1) % 3;
    const c = row * 3 + col;
    if (c !== G.selCur) {
        G.selCur = c;
        G.selectMessage = '';
        G.selectMessageT = 0;
        SFX('move');
    }
    if (!(G.st > 15 && (btnp('ui_ok') || btnp('shoot'))))
        return;
    if (STAGES[c].fortress) {
        if (!fortressCenterUnlocked()) {
            selectFeedback('CLEAR ALL 8 MASTERS');
            return;
        }
        G.selectMenu = 'fortress';
        G.fortressSel = clamp(G.fortressSel || 0, 0, 2);
        G.selectMessage = '';
        SFX('select');
        return;
    }
    const id = STAGES[c].stage;
    if (!isStageUnlocked(id)) {
        selectFeedback('CLEAR INTRO FIRST');
        return;
    }
    if (!canLaunchStage(id)) {
        selectFeedback('MISSION UNAVAILABLE');
        return;
    }
    goStageIntro(id);
}
function updateFortressSelect() {
    if (btnp('ui_back')) {
        G.selectMenu = 'grid';
        G.selCur = 4;
        G.selectMessage = '';
        SFX('move');
        return;
    }
    const old = G.fortressSel;
    if (btnp('ui_up'))
        G.fortressSel = (old + 2) % 3;
    if (btnp('ui_down'))
        G.fortressSel = (old + 1) % 3;
    if (old !== G.fortressSel) {
        G.selectMessage = '';
        G.selectMessageT = 0;
        SFX('move');
    }
    if (!(btnp('ui_ok') || btnp('shoot')))
        return;
    const id = FORTRESS_STAGES[G.fortressSel];
    if (!isStageUnlocked(id)) {
        selectFeedback(G.fortressSel === 0 ? 'CLEAR ALL 8 MASTERS' : G.fortressSel === 1 ? 'CLEAR RAMPARTS FIRST' : 'CLEAR CORE WORKS FIRST');
        return;
    }
    if (!canLaunchStage(id)) {
        selectFeedback('MISSION UNAVAILABLE');
        return;
    }
    goStageIntro(id);
}
function drawFortressEmblem(x, y, unlocked) {
    ctx.fillStyle = unlocked ? '#8d7ab0' : '#4c4863';
    ctx.fillRect(x - 18, y + 19, 36, 25);
    ctx.fillRect(x - 22, y + 7, 12, 37);
    ctx.fillRect(x + 10, y + 7, 12, 37);
    ctx.fillRect(x - 5, y + 2, 10, 42);
    ctx.fillStyle = '#17142a';
    ctx.fillRect(x - 4, y + 30, 8, 14);
    for (const X of [-17, 15]) {
        ctx.fillStyle = '#d4c5e2';
        ctx.fillRect(x + X, y + 13, 2, 3);
    }
    if (!unlocked)
        text(masterClearFields().filter(f => G.progress[f]).length + '/8', x, y + 25, '#fff0c0', 'center');
}
function drawPortrait(i, x, y) {
    const entry = STAGES[i], selected = G.selCur === i, fx = x - 26, fy = y - 2;
    // Exactly 52px; bottom row ends at186, leaving footer188 clear.
    ctx.fillStyle = selected ? '#ffe070' : '#77708f';
    ctx.fillRect(fx, fy, 52, 52);
    ctx.fillStyle = '#131426';
    ctx.fillRect(fx + 1, fy + 1, 50, 50);
    if (entry.fortress) {
        drawFortressEmblem(x, y, fortressCenterUnlocked());
        return;
    }
    const display = BOSS_DISPLAY[entry.boss], beaten = !!G.progress[entry.key];
    ctx.fillStyle = THEMES[display.theme].sky[1];
    ctx.fillRect(x - 24, y, 48, 48);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 24, y, 48, 48);
    ctx.clip();
    drawSpr(bossSprite(entry.boss), x, y + display.portraitY, true, beaten ? '#5a5a70' : null);
    ctx.restore();
    if (beaten)
        text('CLEAR', x, y + 20, '#ffe070', 'center');
}
function drawFortressSelect() {
    text('FORTRESS MISSIONS', 128, 22, '#ffe070', 'center');
    FORTRESS_STAGES.forEach((id, i) => {
        const y = 64 + i * 40, unlocked = isStageUnlocked(id), cleared = id === 'final' && !fortressContentAvailable() ? G.progress.legacyFinal : G.progress[LEVEL_DATA[id].campaign.clearField];
        const name = ['RAMPARTS', 'CORE WORKS', 'ZENITH CITADEL'][i];
        text((G.fortressSel === i ? '> ' : '') + name, 30, y, G.fortressSel === i ? '#ffffff' : '#9890c0');
        text(cleared ? 'CLEAR' : !unlocked ? 'LOCKED' : canLaunchStage(id) ? 'READY' : 'UNAVAILABLE', 30, y + 12, cleared ? '#80f0d0' : '#bca9ce');
    });
    text(G.selectMessage || 'BACK: STAGE SELECT', 128, 200, G.selectMessage ? '#ffe070' : '#9890c0', 'center');
}
function drawSelect() {
    starfield(.25, '#4e4665');
    if (G.selectMenu === 'fortress') {
        drawFortressSelect();
        return;
    }
    text('STAGE SELECT', 128, 10, '#ffe070', 'center');
    for (let i = 0; i < 9; i++)
        drawPortrait(i, ...SEL_POS[i]);
    const entry = STAGES[G.selCur];
    const name = entry.fortress ? 'FORTRESS' : BOSS_DISPLAY[entry.boss].name;
    const status = entry.fortress ? fortressCenterUnlocked() ? 'ENTER FORTRESS' : 'CLEAR ALL 8 MASTERS'
        : LEVEL_DATA[entry.stage].name + (G.progress[entry.key] ? ' / CLEAR' : '');
    text(name, 128, 188, '#ffffff', 'center');
    text(G.selectMessage || status, 128, 200, G.selectMessage ? '#ffe070' : '#9890c0', 'center');
    text('LIVES ' + G.lives + '   CLEARS ' + masterClearFields().filter(f => G.progress[f]).length + '/8', 128, 216, '#b1a4cd', 'center');
}
// ---------- STAGE INTRO (boss reveal) ----------
function updateStageIntro() {
    G.st++;
    if (G.st > 190 || (G.st > 30 && btnp('ui_ok')))
        startStage(G.nextStage);
}
function drawStageIntro() {
    const id = G.nextStage, def = LEVEL_DATA[id];
    ctx.fillStyle = '#04030a';
    ctx.fillRect(0, 0, W, H);
    const bandY = 66;
    ctx.fillStyle = '#1a1438';
    ctx.fillRect(0, bandY, W, 92);
    ctx.fillStyle = '#3a2c78';
    for (let i = 0; i < 12; i++) {
        const x = ((i * 53 - G.st * 6) % (W + 60) + W + 60) % (W + 60) - 30;
        ctx.fillRect(x, bandY + 6 + (i * 29) % 80, 24, 1);
    }
    ctx.fillStyle = '#5a4ca0';
    ctx.fillRect(0, bandY, W, 1);
    ctx.fillRect(0, bandY + 91, W, 1);
    const display = BOSS_DISPLAY[def.boss], bk = display.reveal ? def.boss : null;
    if (bk) {
        const tx = 80, x = G.st < 40 ? lerp(W + 40, tx, G.st / 40) : tx;
        drawScaled(bossSprite(bk), x, bandY + display.introY, 2, true);
        const nm = display.name;
        const shown = nm.slice(0, Math.max(0, Math.floor((G.st - 45) / 3)));
        const parts = shown.split(' ');
        parts.forEach((p, i) => text(p, 150, bandY + 30 + i * 12, '#ffffff'));
    }
    else {
        drawScaled(SPR.hero[0].idle, 70, bandY + 84, 2);
        if (G.st > 40)
            text('MISSION START', 150, bandY + 36, '#ffffff');
    }
    if (G.st > 90)
        text(def.name, 128, bandY + 110, '#ffe070', 'center');
}
// ---------- WEAPON GET ----------
function updateWeaponGet() {
    G.st++;
    const def = WPN[G.wg];
    if (def && G.st > 90 && (G.st - 91) % 40 === 0) {
        G.rewardDemo = new PShot(def.demo, 116, 108, 1, { id: -1, weapon: def.index, hitSet: new Set() });
        G.rewardDemo.demoAge = 0;
        G.rewardDemo.until = G.st + 38;
        SFX(def.sound);
    }
    if (G.rewardDemo) {
        updateWeaponDemo(G.rewardDemo);
        if (G.st > G.rewardDemo.until || G.rewardDemo.x > W + G.rewardDemo.w)
            G.rewardDemo = null;
    }
    if (G.st > 90 && btnp('ui_ok'))
        goSelect();
}
function updateWeaponDemo(shot) {
    // Local visual simulation only: never calls PShot.update, world interaction or damage.
    shot.demoAge++;
    shot.t++;
    if (shot.kind === 'gale') {
        shot.vx = shot.demoAge < 14 ? 4 : -4;
        shot.x += shot.vx;
        return;
    }
    if (shot.kind === 'quakePod' && shot.demoAge === 9) {
        shot.kind = 'quakeWave';
        shot.w = 16;
        shot.h = 12;
        shot.y = 114;
        shot.t = 0;
    }
    if (shot.kind === 'gravityOrb' && shot.demoAge === 11) {
        shot.kind = 'gravityField';
        shot.w = 80;
        shot.h = 80;
        shot.x = 176 - 40;
        shot.y = 114 - 40;
        shot.t = 0;
    }
    if (shot.kind !== 'gravityField')
        shot.x += shot.kind === 'quakeWave' ? 2 : 4;
    if (shot.kind === 'quakePod')
        shot.y += shot.demoAge * 0.12;
}
function drawWeaponGet() {
    starfield(1.5, '#5a50a0');
    const w = G.wg, def = WPN[w], S = SPR.hero[G.st < 90 ? 0 : def.palette];
    text('WEAPON ACQUIRED', 128, 30, '#ffe070', 'center');
    drawScaled(S[G.st > 90 && (G.st % 40) < 16 ? 'idleS' : 'idle'], 80, 150, 3);
    if (G.rewardDemo)
        drawProjectile(G.rewardDemo, cx(G.rewardDemo), cy(G.rewardDemo));
    if (G.st > 40) {
        text(WPN[w].name, 176, 58, '#ffffff', 'center');
        drawScaled(weaponIcon(w), 232, 58, 2);
    }
    if (G.st > 90) {
        text(bindLabel('prev') + '/' + bindLabel('next') + ' TO SWITCH', 128, 178, '#9890c0', 'center');
        if ((G.st >> 4) & 1)
            text('PRESS START', 128, 196, '#ffffff', 'center');
    }
}
// ---------- GAME OVER ----------
function updateGameOver() {
    G.st++;
    if (G.st < 40)
        return;
    if (btnp('ui_up') || btnp('ui_down')) {
        G.goSel ^= 1;
        SFX('move');
    }
    if (btnp('ui_ok')) {
        SFX('select');
        G.lives = 2;
        if (G.goSel === 0)
            goStageIntro(G.stageId);
        else if (G.progress.intro)
            goSelect();
        else
            goTitle();
    }
}
function drawGameOver() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    text('GAME OVER', 128, 80, '#ff4060', 'center');
    if (G.st >= 40)
        ['CONTINUE', G.progress.intro ? 'STAGE SELECT' : 'TITLE'].forEach((o, i) => text((G.goSel === i ? '> ' : '') + o, 128, 120 + i * 14, G.goSel === i ? '#ffffff' : '#8078a8', 'center'));
}
// ---------- ENDING ----------
function updateEnding() { G.st++; if (G.st > 300 && btnp('ui_ok'))
    goTitle(); }
function drawEnding() {
    const th = buildTheme('city');
    ctx.drawImage(th.skyC, 0, 0);
    const sunY = Math.max(110, 190 - G.st * 0.05);
    ctx.fillStyle = '#fff0c0';
    ctx.beginPath();
    ctx.arc(190, sunY, 18, 0, 7);
    ctx.fill();
    ctx.drawImage(th.farC, -40, 0);
    ctx.drawImage(th.midC, -120, 0);
    ctx.fillStyle = '#0c0818';
    ctx.fillRect(0, 180, W, 44);
    ctx.fillStyle = '#1c1430';
    ctx.fillRect(20, 176, 90, 4);
    drawScaled(SPR.hero[0][(G.st % 240) < 8 ? 'blink' : 'idle'], 60, 176, 1);
    ctx.fillStyle = 'rgba(4,2,12,0.55)';
    ctx.fillRect(0, 0, W, 100);
    const y0 = 100 - G.st * 0.25;
    ENDING.forEach((l, i) => {
        const y = y0 + i * 12 + 40;
        if (y > -8 && y < 100)
            text(l, 128, y, l === 'THE END' || l === 'NOVA VANGUARD' ? '#ffe070' : '#e0d8ff', 'center');
    });
    if (y0 + ENDING.length * 12 + 40 < 50)
        text('THE END', 128, 44, '#ffe070', 'center');
}
// ---------- CONFIG (keyboard / gamepad remapping) ----------
function goConfig(ret) {
    G.cfg = { ret, tab: usingPad() ? 1 : 0, row: 1, col: 0, wait: true, L: null, msg: '', msgT: 0 };
    G.state = 'config';
    SFX('select');
}
const cfgDev = () => G.cfg.tab ? 'pad' : 'keys';
function cfgRows() {
    const acts = ACTIONS.filter(a => !(G.cfg.tab && a.keysOnly));
    return [{ tabs: true }, ...acts.map(a => ({ a })), { reset: true }, { back: true }];
}
function updateConfig() {
    const c = G.cfg;
    if (c.msgT > 0)
        c.msgT--;
    if (c.L) {
        if (Input.listen)
            return; // still waiting for a key / button
        const d = c.L.done, from = c.L.from && ACTIONS.find(a => a.id === c.L.from);
        c.L = null;
        c.wait = true;
        c.msg = d === 'bound' ? (from ? 'BOUND - REMOVED FROM ' + from.name : 'BOUND') : d === 'clear' ? 'CLEARED' : 'CANCELLED';
        c.msgT = from ? 110 : 50;
        SFX(d === 'cancel' ? 'ting' : 'select');
        return;
    }
    // ignore input until everything is released (avoids re-triggering with the key that was just bound)
    if (c.wait) {
        if (!anyHeld())
            c.wait = false;
        return;
    }
    const rows = cfgRows();
    c.row = Math.min(c.row, rows.length - 1);
    const r = rows[c.row];
    const switchTab = () => { c.tab ^= 1; c.row = Math.min(c.row, cfgRows().length - 1); SFX('move'); };
    if (btnp('ui_down')) {
        c.row = (c.row + 1) % rows.length;
        SFX('move');
        return;
    }
    if (btnp('ui_up')) {
        c.row = (c.row - 1 + rows.length) % rows.length;
        SFX('move');
        return;
    }
    if (btnp('prev') || btnp('next')) {
        switchTab();
        return;
    }
    if (r.tabs && (btnp('ui_left') || btnp('ui_right') || btnp('ui_ok'))) {
        switchTab();
        return;
    }
    if (r.a) {
        if (btnp('ui_left')) {
            c.col = (c.col + SLOTS - 1) % SLOTS;
            SFX('move');
        }
        if (btnp('ui_right')) {
            c.col = (c.col + 1) % SLOTS;
            SFX('move');
        }
        if (btnp('ui_ok')) {
            c.L = Input.listen = { dev: cfgDev(), action: r.a.id, slot: c.col, t: 0, base: {} };
            SFX('pause');
            return;
        }
        if (btnp('ui_clear')) {
            Input.set(cfgDev(), r.a.id, c.col, null);
            c.msg = 'CLEARED';
            c.msgT = 50;
            SFX('ting');
            c.wait = true;
            return;
        }
    }
    if (r.reset && btnp('ui_ok')) {
        Input.reset(cfgDev());
        c.msg = (c.tab ? 'GAMEPAD' : 'KEYBOARD') + ' DEFAULTS RESTORED';
        c.msgT = 90;
        SFX('select');
        c.wait = true;
        return;
    }
    if ((r.back && btnp('ui_ok')) || btnp('ui_back')) {
        G.state = c.ret;
        if (c.ret === 'title')
            G.st = 21;
        SFX('pause');
    }
}
function drawConfig() {
    const c = G.cfg, rows = cfgRows(), dev = cfgDev(), blink = (G.t >> 3) & 1;
    starfield(0.3);
    panel(4, 4, 248, 216);
    text('CONFIG', 128, 9, '#ffe070', 'center');
    ['KEYBOARD', 'GAMEPAD'].forEach((t, i) => {
        const x = i ? 176 : 80, on = c.tab === i;
        if (on) {
            ctx.fillStyle = '#3a2c78';
            ctx.fillRect(x - 32, 19, 64, 11);
            ctx.fillStyle = c.row === 0 && blink ? '#ffe070' : '#8a7cd0';
            ctx.fillRect(x - 32, 29, 64, 1);
        }
        text(t, x, 21, on ? '#ffffff' : '#6a6090', 'center');
    });
    if (c.row === 0 && blink) {
        text('<', 38, 21, '#ffe070');
        text('>', 213, 21, '#ffe070');
    }
    if (c.tab) {
        const p = Input.pad, id = p ? p.id.replace(/\(.*?\)/g, '').replace(/[^\w .+-]/g, '').trim() : '';
        text(p ? id.slice(0, 38) : 'NO GAMEPAD - PRESS ANY BUTTON', 128, 33, p ? '#8078a8' : '#ff8080', 'center', null);
    }
    const y0 = 44, rh = 11;
    for (let i = 1; i < rows.length; i++) {
        const r = rows[i], y = y0 + (i - 1) * rh, sel = c.row === i;
        if (sel) {
            ctx.fillStyle = '#2a2058';
            ctx.fillRect(8, y - 2, 240, 11);
        }
        if (!r.a) {
            text(r.reset ? 'RESET DEFAULTS' : 'BACK', 16, y, sel ? '#ffffff' : '#b0a8d8');
            continue;
        }
        if (!c.L && btn(r.a.id)) {
            ctx.fillStyle = '#50ff98';
            ctx.fillRect(10, y + 2, 3, 3);
        }
        text(r.a.name, 16, y, sel ? '#ffffff' : '#b0a8d8');
        for (let s = 0; s < SLOTS; s++) {
            const x = 72 + s * 60, t = Input.binds[dev][r.a.id][s], cur = sel && c.col === s, lis = cur && c.L;
            if (cur) {
                ctx.fillStyle = lis ? (blink ? '#ffe070' : '#a08020') : '#8a7cd0';
                ctx.fillRect(x - 3, y - 2, 58, 1);
                ctx.fillRect(x - 3, y + 8, 58, 1);
                ctx.fillRect(x - 3, y - 2, 1, 11);
                ctx.fillRect(x + 54, y - 2, 1, 11);
            }
            if (lis) {
                if (blink)
                    text('...', x, y, '#ffe070');
                continue;
            }
            text(dev === 'pad' ? padName(t) : keyName(t), x, y, !t ? '#4a4070' : cur ? '#ffe070' : '#d8d0ff');
        }
    }
    const fy = 199;
    if (c.L) {
        text((c.tab ? 'PRESS A BUTTON FOR ' : 'PRESS A KEY FOR ') + rows[c.row].a.name, 128, fy, '#ffe070', 'center');
        text('ESC CANCEL   DEL CLEAR' + (c.tab ? '   ' + Math.ceil((361 - c.L.t) / 60) : ''), 128, fy + 10, '#9890c0', 'center');
    }
    else if (c.msgT > 0)
        text(c.msg, 128, fy + 5, '#50ff98', 'center');
    else if (c.tab) {
        const n = (a) => padName(Input.first('pad', a));
        text(n('jump') + ' BIND   ' + n('shoot') + ' CLEAR   ' + n('dash') + ' BACK', 128, fy, '#9890c0', 'center');
        text(n('prev') + '/' + n('next') + ' SWITCH TAB', 128, fy + 10, '#6a6090', 'center');
    }
    else {
        text('ENTER BIND   DEL CLEAR   ESC BACK', 128, fy, '#9890c0', 'center');
        text('ARROWS SELECT   ' + keyName(Input.first('keys', 'prev')) + '/' + keyName(Input.first('keys', 'next')) + ' SWITCH TAB', 128, fy + 10, '#6a6090', 'center');
    }
}
// ---------- main loop ----------
const STATES = {
    title: [updateTitle, drawTitle], story: [updateStory, drawStory], select: [updateSelect, drawSelect],
    stageintro: [updateStageIntro, drawStageIntro], play: [updatePlay, drawPlay], pause: [updatePause, drawPause],
    weaponget: [updateWeaponGet, drawWeaponGet], gameover: [updateGameOver, drawGameOver], ending: [updateEnding, drawEnding],
    config: [updateConfig, drawConfig],
};
function tick() {
    inputUpdate();
    if (btnp('mute'))
        AudioSys.toggleMute();
    G.t++;
    if (G.saveWarning > 0)
        G.saveWarning--;
    STATES[G.state][0]();
}
let acc = 0, last = performance.now();
function frame(now) {
    acc += Math.min(100, now - last);
    last = now;
    const step = 1000 / 60;
    let n = 0;
    while (acc >= step && n < 5) {
        tick();
        acc -= step;
        n++;
    }
    if (n === 5)
        acc = 0;
    ctx.imageSmoothingEnabled = false;
    STATES[G.state][1]();
    if (G.saveWarning > 0)
        text('SAVE UNAVAILABLE', 128, 4, '#ffb060', 'center');
    present();
    requestAnimationFrame(frame);
}
buildSprites();
buildLogo();
loadGame();
goTitle();
requestAnimationFrame(frame);
