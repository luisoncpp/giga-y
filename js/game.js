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
// The Trans Server menu lists MENU_STAGES (teleport-menu.ts); the fortress missions are opened from the Zenith Gate in the hub.
const FORTRESS_STAGES = ['fortress1', 'fortress2', 'final'];
const canLaunchStage = (id) => stageHasMap(id) && typeof BOSS_TYPES[LEVEL_DATA[id].boss] === 'function';
const STORY = SCREEN_TEXT.ui.story.lines;
const ENDING = SCREEN_TEXT.ui.ending.lines;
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
const STARS = Array.from({ length: 110 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(0.2, 1.4) }));
function starfield(speed = 1, col = '#8078c0') {
    ctx.fillStyle = '#06040e';
    ctx.fillRect(0, 0, W, H);
    for (const s of STARS) {
        const x = ((s.x - G.t * s.s * speed) % W + W) % W;
        ctx.fillStyle = s.s > 1 ? '#ffffff' : col;
        ctx.fillRect(Math.round(x), Math.round(s.y), s.s > 1 ? 2 : 1, 1);
    }
}
function weaponIcon(i) { return i === 0 && isOne() ? oneIconSprites().saber : SPR.wicon[i] || SPR.wicon[0]; }
// ---------- title logo ----------
let LOGO1;
function buildLogo() {
    // GIGA keeps the teal chrome; the Y takes the gold, joined on one canvas at the space's advance.
    const giga = bigText(SCREEN_TEXT.logo.giga, 5, ['#ffffff', '#c8fff0', '#70f0d0', '#30c8a8', '#18a088', '#0c7060', '#084840']);
    const y = bigText(SCREEN_TEXT.logo.y, 5, ['#fff8c0', '#ffd060', '#ff9030', '#e05818']);
    LOGO1 = makeCanvas(giga.width - 4 + y.width, giga.height);
    const lg = LOGO1.getContext('2d');
    lg.drawImage(giga, 0, 0);
    lg.drawImage(y, giga.width - 4, 0);
}
// ---------- flow ----------
function goTitle() { dropPartner(); G.state = 'title'; G.st = 0; G.titleSel = 0; G.gauntlet = null; G.hub = null; if (AudioSys.ac)
    Music.play('title'); }
// The Trans Server teleport menu, opened by the operator. The base stays loaded behind it.
function goSelect() {
    G.state = 'select';
    G.st = 0;
    G.rewardDemo = null;
    G.selectMenu = 'grid';
    Music.play('select');
    G.selCur = Number.isInteger(G.selCur) ? clamp(G.selCur, 0, MENU_STAGES.length - 1) : 0;
}
// The Zenith Gate's fortress submenu, opened from the base once the gate is online.
function openFortressMenu() {
    G.state = 'select';
    G.st = 0;
    G.rewardDemo = null;
    G.selectMenu = 'fortress';
    G.selectMessage = '';
    G.fortressSel = clamp(G.fortressSel || 0, 0, 2);
    Music.play('select');
    SFX('select');
}
function goStageIntro(id, rematch = false) { G.state = 'stageintro'; G.st = 0; G.nextStage = id; G.stageRematch = rematch; Music.play('stageintro'); }
function startStage(id) {
    G.stageId = id;
    G.level = loadLevel(id);
    G.checkpoint = null;
    G.upgradeBanner = null;
    G.hold = null;
    G.gauntlet = null;
    G.hub = null;
    G.rematch = null;
    refillEnergy();
    G.state = 'play';
    spawnPlayer(true);
}
function refillEnergy() { G.energy = Array(WPN.length).fill(28); G.partnerEnergy = Array(WPN.length).fill(28); }
// Leaves a stage for the base: a full refill, except a rematch exit, which keeps the HP Giga has.
function exitStage() {
    Charge.stop();
    if (G.rematch) {
        exitRematch();
        return;
    }
    startHub(G.stageId === 'intro' ? 'lift' : 'trans', { refill: true });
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
    G.hold = null;
    resetSpawns();
    resetWorldClock();
    spawnWorldPlatforms(L);
    // TODO(types): LevelDef.permanents is Partial<LevelPermanent>[]; spawnPermanentActors takes (string | UpgradeRecord)[].
    // EX rematches place no permanent pickups.
    if (!G.rematch)
        spawnPermanentActors((L.permanents && L.permanents.length ? L.permanents : (L.def.permanents || [])));
    const sp = G.checkpoint || L.start;
    G.phase = 'ready';
    G.pt = 0;
    G.doorStage = 0;
    G.doorCamX0 = 0;
    G.camx = clamp(Math.round(sp.x - W / 2), 0, camMaxX());
    G.camy = clamp(Math.round(sp.y - 176), 0, camMaxY());
    G.player = createPlayer(sp.x, sp.y);
    G.player.beamY = G.camy - 40;
    placePartner();
    Charge.stop();
    Music.play(L.def.music);
}
function camMaxX() {
    const L = G.level;
    if (L.door && G.doorStage < 1)
        return Math.max(0, L.door.col * 16 + 16 - W);
    return Math.max(0, L.w * 16 - activeViewW());
}
function camMaxY() { return Math.max(0, G.level.h * 16 - H); }
function finishStage() {
    const id = G.stageId;
    const meta = LEVEL_DATA[id].campaign;
    Charge.stop();
    const firstIntro = meta.category === 'intro' && !G.progress.intro;
    G.progress[meta.clearField] = true;
    if (meta.compatibilityFinal && !fortressContentAvailable()) {
        G.progress.final = false;
        G.progress.legacyFinal = true;
    }
    checkCampaignAchievements();
    saveGame();
    if (meta.category === 'intro') {
        startHub('trans', { refill: true, welcome: firstIntro });
        return;
    }
    if (meta.nextStage) {
        if (stageHasMap(meta.nextStage))
            goStageIntro(meta.nextStage);
        else
            startHub('gate', { refill: true });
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
    startHub('trans', { refill: true });
}
// ---------- weather / ambience ----------
const WX = Array.from({ length: 75 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(0.4, 1.4), p: rnd(0, 6.28) }));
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
// Subtank acquisition beat: the world, enemies, shots and Giga's timers stay frozen; only effects run. The jump or
// shoot button ends the hold after a minimum time. Pause still opens above this, and resuming continues the hold.
function updateHold() {
    const hold = G.hold;
    hold.t++;
    for (const f of G.fx)
        f.update();
    G.fx = G.fx.filter(f => !f.dead);
    const skipped = hold.t > 30 && (anyBtnp('jump') || anyBtnp('shoot'));
    if (skipped || hold.t >= PERMANENT_HOLD_TICKS)
        G.hold = null;
}
// Either player may pause. Player 2 gets the same screen for their own weapons, without the choices that belong to player 1.
function pausePressed(ret) {
    const seat = btnp('pause') ? 0 : G.partner && asPlayer(G.partner, () => btnp('pause')) ? 1 : null;
    if (seat === null)
        return false;
    const all = players();
    asPlayer(all[seat], () => openPause(ret));
    for (const p of all)
        p.stopCharge();
    return true;
}
// One player against everything that touches: pickups, enemies, enemy shots, and the armor capsule they stand in.
function collidePlayer(P) {
    if (P.state === 'normal' || P.state === 'hurt' || P.state === 'frozen') {
        const hb = { x: P.x + 2, y: P.y + 3, w: P.w - 4, h: P.h - 3 };
        for (const e of G.ents) {
            if (e.dead)
                continue;
            if (e.permanent && (P.state !== 'normal' && P.state !== 'hurt'))
                continue;
            if (e.item && overlap(P, e)) {
                e.collect(P);
                if (G.hold)
                    break;
                continue;
            } // a subtank starts its hold here: nothing else hits this frame
            if (e.enemy && !e.faller && !(e.boss && e.state !== 'fight') && overlap(hb, e))
                P.damage(rematchGigaDamage(e.dmg), cx(e)); // falling stones hurt through TremorStone.update
        }
        if (!G.hold)
            for (const s of G.eshots)
                if (!s.dead && overlap(hb, s)) {
                    P.damage(rematchGigaDamage(s.dmg), cx(s));
                    if (!s.big && !s.pierce)
                        s.dead = true;
                }
    }
    const armor = btnp('up') ? armorInReach(P) : null; // UP equips the armor capsule Giga is standing in
    if (armor && !collectPermanent(armor.id))
        SFX('ting');
}
function healPlayer(P) {
    if (P.state === 'dead' || !(G.healQueue > 0) || G.t % 3 !== 0)
        return;
    if (P.hp < P.maxhp) {
        P.hp++;
        SFX('hp');
        G.healQueue--;
    }
    else
        G.healQueue = 0;
}
function reachCheckpoints(P) {
    const L = G.level;
    for (const cp of L.checkpoints) {
        const traversing = G.phase === 'play' && (P.state === 'normal' || P.state === 'hurt');
        const nearCheckpoint = L.h === 14 || (traversing && P.onGround && Math.abs(P.y + P.h - cp.y) <= 16);
        if (!cp.on && nearCheckpoint && cx(P) >= cp.x) {
            cp.on = true;
            G.checkpoint = cp;
            SFX('pickup');
            reviveFallen(P);
        }
    }
}
// Standing on the floor in front of the closed arena door, touching it.
function atBossDoor(P) {
    const d = G.level.door;
    if (!d || d.state !== 'closed' || P.state !== 'normal' || !P.onGround)
        return false;
    const doorFloor = (d.bot + 1) * 16;
    return P.x + P.w >= d.col * 16 - 1 && P.x < (d.col + 1) * 16 && P.y + P.h >= d.top * 16 && P.y < doorFloor && Math.abs(P.y + P.h - doorFloor) <= 2;
}
function updatePlay() {
    const P = G.player, L = G.level;
    G.pt++;
    if (G.flash > 0)
        G.flash--;
    if (G.shake > 0)
        G.shake--;
    if ((G.phase === 'play' || G.phase === 'boss') && players().some(p => p.state !== 'dead') && pausePressed('play'))
        return;
    if (G.phase === 'ready') {
        if (G.pt > 80) {
            G.phase = 'play';
        }
        return;
    }
    if (G.hold) {
        updateHold();
        return;
    }
    advanceWorldClock(P);
    doorUpdate();
    if (G.phase === 'play' && !G.rematch)
        updateSpawns(); // EX rematches hold no ordinary spawns or supply markers
    for (const e of G.ents)
        if (e.platform && !e.dead)
            e.update();
    for (const e of G.ents)
        if (!e.platform && !e.dead)
            updateAgainstTarget(e);
    updateWorldActors();
    for (const p of players())
        asPlayer(p, () => { p.update(); updateWorldHazards(p); });
    if (G.phase === 'play' && G.upgradeBanner && --G.upgradeBanner.t <= 0)
        G.upgradeBanner = null;
    updatePlayerShots();
    for (const s of G.eshots)
        updateAgainstTarget(s);
    for (const f of G.fx)
        f.update();
    for (const p of players())
        if (!G.hold)
            asPlayer(p, () => collidePlayer(p));
    G.ents = G.ents.filter(e => !e.dead);
    G.eshots = G.eshots.filter(s => !s.dead);
    G.fx = G.fx.filter(f => !f.dead);
    for (const p of players())
        asPlayer(p, () => healPlayer(p));
    // checkpoints (EX rematches keep their shutter checkpoint and light no markers)
    if (!G.rematch)
        for (const p of standing())
            reachCheckpoints(p);
    // phases
    const d = L.door;
    if (G.phase === 'play') {
        followLead();
        const opener = players().find(atBossDoor);
        if (opener)
            openBossDoor(opener);
    }
    else if (G.phase === 'door') {
        if (G.doorStage === 0 && G.partner)
            followDoorOpener();
        if (G.doorStage === 0 && d.state === 'open' && !(G.partner && players().some(beaming))) {
            G.doorStage = 1;
            for (const p of standing())
                p.state = 'auto';
            G.doorCamX0 = G.camx;
        }
        if (G.doorStage >= 1) {
            G.camx = Math.round(approach(G.camx, L.bossRoomX, 4));
            G.camy = Math.round(approach(G.camy, L.bossRoomY, 2.5));
        }
        if (G.doorStage === 1 && stepDoorWalk()) {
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
                for (const p of standing())
                    p.state = 'normal';
                G.phase = 'boss';
            }
        }
    }
    else if (G.phase === 'boss') {
        if (G.bossDefeated) {
            G.phase = 'victory';
            G.vt = 0;
            for (const p of players())
                p.stopCharge();
            for (const s of G.pshots)
                s.dead = true;
        }
    }
    else if (G.phase === 'victory') {
        G.vt++;
        if (G.vt === 60) {
            Music.play('clear');
            for (const p of players())
                if (inControl(p)) {
                    p.state = 'frozen';
                    p.inv = 0;
                }
        }
        if (G.vt === 260) {
            for (const p of standing()) {
                p.state = 'warpout';
                p.stT = 0;
                p.beamY = p.y + p.h;
            }
            SFX('warpout');
        }
        if (G.vt === 330) {
            if (G.rematch)
                finishRematch();
            else
                finishStage();
        }
    }
    // death: a life is lost only when nobody is left standing
    const all = players();
    if (all.every(p => p.state === 'dead') && Math.min(...all.map(p => p.deadT)) >= 170) {
        if (G.rematch) {
            endRematchDeath();
            return;
        }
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
    const hr = L.id === 'hub' ? hubRoomView() : null;
    if (hr) {
        const wallX = (L.w - 1) * 16;
        for (let x = 0; x < W; x += 16)
            ctx.drawImage(L.canvas, wallX, G.camy, 16, H, x, 0, 16, H);
        ctx.save();
        ctx.beginPath();
        ctx.rect(hr.ox - hr.pad, 0, W - (hr.ox - hr.pad) * 2, H);
        ctx.clip();
        ctx.translate(hr.ox, 0);
    }
    drawBackground();
    if (L.theme === 'elec' && (G.t % 317 < 5 || (G.t % 317 > 9 && G.t % 317 < 12))) {
        ctx.fillStyle = 'rgba(200,220,255,0.35)';
        ctx.fillRect(0, 0, activeViewW(), H);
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
    if (G.partner)
        G.partner.draw();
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
    if (hr)
        ctx.restore();
}
function drawFakeWalls() {
    const L = G.level;
    for (const [x, y, w, h] of L.fakeWalls) {
        if (w <= 0 || h <= 0)
            continue;
        ctx.drawImage(L.canvas, x, y, w, h, x - G.camx, y - G.camy, w, h);
    }
}
// Centred card for a subtank's acquisition beat: icon, name, effect, and where to use it.
function drawHoldCard(id, mid = W >> 1) {
    const tank = TANK_TEXT[id];
    if (!tank)
        return;
    panel(mid - 88, 66, 176, 62);
    drawSprCentred(pickupFrame(SPR.permanent[UPGRADE_DATA[id].kind], G.t), mid, 80);
    text(tank.name, mid, 92, '#ffe070', 'center');
    text(tank.effect, mid, 102, '#ffffff', 'center');
    text(SCREEN_TEXT.tanks.use(bindLabel('start')), mid, 112, '#c8c0e8', 'center');
}
// Armor in reach: a ▲ over Giga, Dr. Simi's hologram message at the top of the screen and the part's panel below it.
// It waits for UP and never stops the world.
function drawArmorPrompt(id, vw = W) {
    const info = ARMOR_TEXT[id];
    const w = Math.max(204, textWidth(info.effect) + 16), x = (vw - w) >> 1;
    panel(x, 4, w, 40);
    drawSimiHologram(x + 4, 8);
    (isOne() ? SCREEN_TEXT.armor.wrongModel.quote : ARMOR_CAPSULE_QUOTE).forEach((line, i) => text(line, x + 42, 11 + i * 10, '#d4ecff'));
    if (isOne()) {
        panel(x, 50, w, 26);
        text(info.name, vw / 2, 56, '#ffe070', 'center');
        text(SCREEN_TEXT.armor.wrongModel.effect, vw / 2, 66, '#ffffff', 'center');
        return;
    }
    panel(x, 50, w, 46);
    text(info.name, vw / 2, 56, '#ffe070', 'center');
    text(info.effect, vw / 2, 66, '#ffffff', 'center');
    text(info.how(), vw / 2, 76, '#c8c0e8', 'center');
    text(SCREEN_TEXT.format.equip(bindLabel('up')), vw / 2, 86, '#ffe070', 'center');
    drawInteractMarker();
}
function drawPlay() {
    withPlayView(vw => {
        const mid = vw >> 1;
        drawWorld();
        drawHUD();
        if (G.hold)
            drawHoldCard(G.hold.id, mid);
        else if (G.upgradeBanner && G.upgradeBanner.t > 0) {
            const info = UPGRADE_DATA[G.upgradeBanner.id];
            const tank = TANK_TEXT[G.upgradeBanner.id];
            const label = tank ? tank.effect : info.kind === 'heart' ? SCREEN_TEXT.ui.play.maxHp : info.kind === 'boots' ? SCREEN_TEXT.ui.play.airDash : info.kind === 'arms' ? SCREEN_TEXT.ui.play.ricochet : info.kind === 'body' ? SCREEN_TEXT.ui.play.anchor : SCREEN_TEXT.ui.play.ramCrest;
            const name = tank ? tank.name : SCREEN_TEXT.collectibles[G.upgradeBanner.id];
            panel(mid - 90, 180, 180, 28);
            text(name, mid, 186, '#ffe070', 'center');
            text(label, mid, 196, '#ffffff', 'center');
        }
        // One prompt at a time, and in co-op the player who can wear the part comes first.
        const at = players().filter(p => armorInReach(p)).sort((a, b) => Number(b.wears === Player.prototype.wears) - Number(a.wears === Player.prototype.wears))[0];
        if (at)
            asPlayer(at, () => drawArmorPrompt(armorInReach(at).id, vw));
        if (G.phase === 'ready' && (G.pt >> 3) & 1)
            text(SCREEN_TEXT.ui.play.ready, mid, H / 2 - 12, '#ffffff', 'center');
        if (G.phase === 'ready' && G.pt < 50)
            text(G.level.def.name, mid, 60, '#ffe070', 'center');
        if (G.phase === 'bossintro' && G.boss && G.boss.state !== 'enter')
            text(G.boss.name, mid, 48, '#ffffff', 'center');
        if (G.phase === 'victory' && G.vt > 60 && G.vt < 260)
            text(G.stageId === 'final' ? SCREEN_TEXT.ui.play.zenithDefeated : SCREEN_TEXT.ui.play.missionComplete, mid, 70, '#ffe070', 'center');
        drawAchievementBanner(mid);
        if (G.flash > 0) {
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.fillRect(0, 0, vw, H);
        }
    });
    drawPartnerHUD();
}
// ---------- PAUSE ----------
// One screen: weapons on the left; Giga wearing her armor, heart cores and tanks on the right; system buttons below.
// Every focusable item carries its screen rect, and the D-pad moves focus to the nearest item in that direction.
const PAUSE_ARMOR = [
    { id: 'armor-helmet', label: SCREEN_TEXT.armor.pause.helmet.label, help: SCREEN_TEXT.armor.pause.helmet.help, x: UI_OX + 122, y: 26 },
    { id: 'armor-arms', label: SCREEN_TEXT.armor.pause.arms.label, help: SCREEN_TEXT.armor.pause.arms.help, x: UI_OX + 122, y: 60 },
    { id: 'armor-body', label: SCREEN_TEXT.armor.pause.body.label, help: SCREEN_TEXT.armor.pause.body.help, x: UI_OX + 212, y: 26 },
    { id: 'armor-boots', label: SCREEN_TEXT.armor.pause.boots.label, help: SCREEN_TEXT.armor.pause.boots.help, x: UI_OX + 212, y: 60 },
];
const PAUSE_TANKS = ['health1', 'health2', 'ammo'];
const PAUSE_GIGA = { x: UI_OX + 181, y: 94 }; // feet of the 2x Giga portrait
// Opens the pause menu over a stage ('play') or the Vanguard Base ('hub'); closing it returns to the same screen.
function openPause(ret) {
    G.state = 'pause';
    G.pauseRet = ret;
    G.pauseSeat = coopSeat;
    G.pauseT = 0;
    G.pauseMessage = '';
    G.pauseMessageT = 0;
    G.pauseFocus = 'w' + (hasWeapon(G.player.weapon) ? G.player.weapon : 0);
    SFX('pause');
}
function pauseItems() {
    const items = [];
    WPN.forEach((_, i) => { if (hasWeapon(i))
        items.push({ key: 'w' + i, weapon: i, x: UI_OX + 12, y: 25 + items.length * 13, w: 102, h: 13 }); });
    if (!isOne())
        for (const a of PAUSE_ARMOR)
            items.push({ key: a.id, id: a.id, label: a.label, x: a.x, y: a.y, w: 30, h: 30 });
    items.push({ key: 'hearts', hearts: true, x: UI_OX + 122, y: 106, w: 120, h: 18 });
    PAUSE_TANKS.forEach((tank, i) => items.push({ key: tank, tank, x: UI_OX + 122 + i * 41, y: 130, w: 38, h: 22 }));
    const sys = coopSeat ? [{ key: 'leave', leave: true, label: SCREEN_TEXT.ui.pause.leaveCoop, x: 0, y: 0, w: 0, h: 0 }]
        : [{ key: 'cfg', cfg: true, label: SCREEN_TEXT.ui.pause.config, x: 0, y: 0, w: 0, h: 0 }];
    if (coopSeat) { /* CONFIG, EXIT and TITLE are player 1's */ }
    else if (G.pauseRet === 'hub')
        sys.push({ key: 'title', title: true, label: SCREEN_TEXT.ui.pause.returnTitle, x: 0, y: 0, w: 0, h: 0 });
    else if (G.progress.intro)
        sys.push({ key: 'exit', exit: true, label: SCREEN_TEXT.ui.pause.exit, x: 0, y: 0, w: 0, h: 0 });
    for (const s of sys) {
        s.w = textWidth(s.label) + 14;
        s.h = 14;
        s.y = 198;
    }
    let x = (W - sys.reduce((n, s) => n + s.w + 6, -6)) >> 1;
    for (const s of sys) {
        s.x = x;
        x += s.w + 6;
        items.push(s);
    }
    return items;
}
// Nearest item whose centre lies in direction (dx, dy). Off-axis cost is the gap between the two rects' spans on the
// other axis (zero when they overlap) at twelve times the weight, so columns stay together; items whose gap exceeds
// half the distance along are out of reach, and centre offset only breaks ties.
function pauseStep(items, cur, dx, dy) {
    const cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2;
    let best = cur, score = Infinity;
    for (const it of items) {
        const ix = it.x + it.w / 2 - cx, iy = it.y + it.h / 2 - cy, along = ix * dx + iy * dy;
        if (along <= 2)
            continue;
        const gap = dx ? Math.max(0, it.y - (cur.y + cur.h), cur.y - (it.y + it.h)) : Math.max(0, it.x - (cur.x + cur.w), cur.x - (it.x + it.w));
        if (gap * 2 > along)
            continue;
        const s = along + gap * 12 + Math.abs(dx ? iy : ix) * 0.01;
        if (s < score) {
            score = s;
            best = it;
        }
    }
    return best;
}
// The screen belongs to whoever opened it; player 1 can always close player 2's.
function updatePause() {
    if (G.pauseSeat === 1 && btnp('pause')) {
        G.state = G.pauseRet;
        SFX('pause');
        return;
    }
    asPlayer(players()[G.pauseSeat] || G.player, updatePauseMenu);
}
function updatePauseMenu() {
    G.pauseT = (G.pauseT || 0) + 1;
    const items = pauseItems();
    let cur = items.find(it => it.key === G.pauseFocus) || items[0];
    if (G.pauseMessageT > 0 && --G.pauseMessageT === 0)
        G.pauseMessage = '';
    const dy = btnp('ui_down') ? 1 : btnp('ui_up') ? -1 : 0, dx = dy ? 0 : btnp('ui_right') ? 1 : btnp('ui_left') ? -1 : 0;
    if (dx || dy) {
        const next = pauseStep(items, cur, dx, dy);
        if (next !== cur) {
            cur = next;
            G.pauseMessage = '';
            G.pauseMessageT = 0;
            SFX('move');
        }
    }
    G.pauseFocus = cur.key;
    if (btnp('ui_back')) {
        G.state = G.pauseRet;
        SFX('pause');
        return;
    }
    if (!(btnp('ui_ok') || btnp('shoot')))
        return;
    if (cur.weapon !== undefined) {
        if (G.pauseRet === 'hub') {
            G.pauseMessage = SCREEN_TEXT.ui.pause.noFiring;
            G.pauseMessageT = 90;
            SFX('ting');
            return;
        }
        G.player.setWeapon(cur.weapon);
        G.state = 'play';
        SFX('select');
        return;
    }
    if (cur.leave) {
        Input.p2Pad = null;
        G.state = G.pauseRet;
        SFX('pause');
        return;
    } // coopTick clears the seat on the next tick
    if (cur.cfg) {
        goConfig('pause');
        return;
    }
    if (cur.title) {
        goTitle();
        return;
    }
    if (cur.exit) {
        exitStage();
        return;
    }
    if (cur.tank) {
        const result = useTank(cur.tank);
        G.pauseMessage = result.message;
        G.pauseMessageT = 90;
        SFX(result.amount ? 'tank' : 'ting');
        return;
    }
    SFX('ting');
}
const techniqueHint = () => SCREEN_TEXT.format.techniqueUse(bindLabel('up'), bindLabel('down'), bindLabel('shoot'));
// Title and detail line shown in the info strip for the focused item.
function pauseInfo(it) {
    const P = G.player;
    if (it.weapon !== undefined)
        return [weaponName(it.weapon), it.weapon ? SCREEN_TEXT.format.energy(G.energy[it.weapon]) + (isOne() ? '   ' + techniqueHint() : '') : SCREEN_TEXT.ui.pause.unlimited];
    if (it.id) {
        const a = PAUSE_ARMOR.find(r => r.id === it.id);
        return hasCollectible(it.id) ? [SCREEN_TEXT.format.armorTitle(a.label), a.help] : [SCREEN_TEXT.armor.pause.unknown, SCREEN_TEXT.ui.pause.notFound];
    }
    if (it.hearts)
        return [SCREEN_TEXT.format.heartCount(heartCount()), SCREEN_TEXT.ui.pause.maxHp(P.maxhp)];
    if (it.tank) {
        const ammo = it.tank === 'ammo', name = ammo ? SCREEN_TEXT.ui.pause.tankAmmo : SCREEN_TEXT.ui.pause.tankHealth;
        if (!tankOwned(it.tank))
            return [SCREEN_TEXT.ui.pause.unknownTank, SCREEN_TEXT.ui.pause.notFound];
        return [SCREEN_TEXT.format.tankCount(name, G.progress.tanks[it.tank], ammo ? 28 : P.maxhp), ammo ? SCREEN_TEXT.ui.pause.confirmAmmo : SCREEN_TEXT.ui.pause.confirmHealth];
    }
    if (it.cfg)
        return [SCREEN_TEXT.ui.pause.config, SCREEN_TEXT.ui.pause.controls];
    if (it.leave)
        return [SCREEN_TEXT.ui.pause.leaveCoop, SCREEN_TEXT.ui.pause.leaveCoopHelp];
    if (it.exit)
        return [SCREEN_TEXT.ui.pause.exit, SCREEN_TEXT.ui.pause.exitHelp];
    return [SCREEN_TEXT.ui.pause.returnTitle, SCREEN_TEXT.ui.pause.leaveBase];
}
// Four-point star that blinks on for 12 of every 96 ticks, offset by `phase` so owned items twinkle in turn.
function pauseSparkle(x, y, phase) {
    const t = (G.t + phase) % 96;
    if (t >= 12)
        return;
    const arm = t < 3 || t >= 9 ? 1 : 2;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, 1, 1);
    ctx.fillStyle = '#c8f8ff';
    for (let i = 1; i <= arm; i++) {
        ctx.fillRect(x - i, y, 1, 1);
        ctx.fillRect(x + i, y, 1, 1);
        ctx.fillRect(x, y - i, 1, 1);
        ctx.fillRect(x, y + i, 1, 1);
    }
}
// Yellow corner brackets just outside a rect; they pulse on the menu blink clock.
function pauseBrackets(x, y, w, h) {
    ctx.fillStyle = (G.t >> 3) & 1 ? '#fff8c0' : '#ffd040';
    const x1 = x + w, y1 = y + h;
    for (const [cx, cy, sx, sy] of [[x - 2, y - 2, 1, 1], [x1 + 1, y - 2, -1, 1], [x - 2, y1 + 1, 1, -1], [x1 + 1, y1 + 1, -1, -1]]) {
        ctx.fillRect(Math.min(cx, cx + sx * 3), cy, 4, 1);
        ctx.fillRect(cx, Math.min(cy, cy + sy * 3), 1, 4);
    }
}
// Crisp pixel disc of radius r centred on (cx, cy).
function pixelDisc(cx, cy, r, col) {
    ctx.fillStyle = col;
    for (let y = -r; y <= r; y++) {
        const hw = Math.round(Math.sqrt(r * r - y * y));
        ctx.fillRect(cx - hw, cy + y, hw * 2 + 1, 1);
    }
}
function drawPauseBackdrop() {
    pixelDisc(PAUSE_GIGA.x, PAUSE_GIGA.y - 34, 30, '#201a4c');
    pixelDisc(PAUSE_GIGA.x, PAUSE_GIGA.y - 34, 24, '#262058');
    pixelDisc(PAUSE_GIGA.x, PAUSE_GIGA.y - 34, 17, '#2c2664');
    ctx.fillStyle = '#0c0820';
    ctx.fillRect(PAUSE_GIGA.x - 18, PAUSE_GIGA.y, 37, 2);
    ctx.fillRect(PAUSE_GIGA.x - 13, PAUSE_GIGA.y + 2, 27, 1);
}
// Pause portrait of Giga in her current armor and weapon colours, flanked by the four part sockets.
function drawPauseArmor(P) {
    const head = '#7f78c0', done = '#80f0d0';
    const armorOwned = ARMOR_IDS.filter(id => hasCollectible(id)).length;
    text(SCREEN_TEXT.ui.pause.armor, UI_OX + 122, 14, head);
    text(SCREEN_TEXT.format.armorOwned(armorOwned), UI_OX + 242, 14, armorOwned === 4 ? done : head, 'right');
    drawPauseBackdrop();
    for (const a of PAUSE_ARMOR) { // owned parts get a leader line from the socket toward Giga
        if (!hasCollectible(a.id))
            continue;
        const left = a.x < PAUSE_GIGA.x, x0 = left ? a.x + 30 : PAUSE_GIGA.x + 12, x1 = left ? PAUSE_GIGA.x - 12 : a.x;
        ctx.fillStyle = '#2f8f8a';
        ctx.fillRect(x0, a.y + 15, x1 - x0, 1);
    }
    drawScaled(heroSprites(WPN[P.weapon].palette)[(G.t % 200) < 8 ? 'blink' : 'idle'], PAUSE_GIGA.x, PAUSE_GIGA.y, 2);
    PAUSE_ARMOR.forEach((a, i) => {
        const own = hasCollectible(a.id);
        ctx.drawImage(hudHousing(30, 30), a.x, a.y);
        if (own) {
            ctx.fillStyle = '#123a4c';
            ctx.fillRect(a.x + 3, a.y + 3, 24, 24);
            ctx.fillStyle = '#2a7a86';
            ctx.fillRect(a.x + 3, a.y + 3, 24, 1);
        }
        // Parts draw at 2x to match the Giga portrait's pixel scale.
        drawScaled(equipmentSprite(UPGRADE_DATA[a.id].kind, own), a.x + 15, a.y + 27, 2);
        if (own)
            pauseSparkle(a.x + 24, a.y + 6, i * 24);
    });
}
// One has no armor: the same space shows him performing the focused slot's attack.
function drawPauseOne(weapon) {
    text(SCREEN_TEXT.characters.one.name, UI_OX + 122, 14, '#7f78c0');
    drawPauseBackdrop();
    ctx.save();
    ctx.beginPath();
    ctx.rect(UI_OX + 119, 22, 125, 74);
    ctx.clip();
    drawOneDemo(weapon, G.pauseT, PAUSE_GIGA.x - (weapon ? 14 : 12), PAUSE_GIGA.y, 1);
    ctx.restore();
}
function drawPause() {
    withPlayView(() => { drawWorld(); drawHUD(); });
    drawPartnerHUD();
    ctx.fillStyle = 'rgba(6,4,20,0.6)';
    ctx.fillRect(0, 0, W, H);
    asPlayer(players()[G.pauseSeat] || G.player, drawPauseMenu);
}
function drawPauseMenu() {
    const open = Math.min(1, (G.pauseT + 1) / 6), ph = Math.max(4, Math.round(184 * open));
    panel(UI_OX + 8, 8 + ((184 - ph) >> 1), 240, ph);
    if (open < 1)
        return;
    const P = G.player, items = pauseItems(), focus = items.find(it => it.key === G.pauseFocus) || items[0];
    const head = '#7f78c0', done = '#80f0d0';
    // dividers
    ctx.fillStyle = '#0c0820';
    ctx.fillRect(UI_OX + 116, 12, 1, 144);
    ctx.fillRect(UI_OX + 12, 158, 232, 1);
    ctx.fillStyle = '#3a3078';
    ctx.fillRect(UI_OX + 117, 12, 1, 144);
    ctx.fillRect(UI_OX + 12, 159, 232, 1);
    // weapons
    text(isOne() ? SCREEN_TEXT.ui.pause.techniques : SCREEN_TEXT.ui.pause.weapons, UI_OX + 14, 14, head);
    for (const it of items) {
        if (it.weapon === undefined)
            continue;
        const w = it.weapon, sel = it === focus, pal = HERO_PALS[WPN[w].palette];
        if (sel) {
            ctx.fillStyle = '#2e2668';
            ctx.fillRect(it.x, it.y, it.w, it.h);
            ctx.fillStyle = '#ffd040';
            ctx.fillRect(it.x, it.y, 1, it.h);
        }
        drawSprCentred(weaponIcon(w), it.x + 8, it.y + 6);
        text(weaponName(w), it.x + 17, it.y + 1, sel ? '#ffffff' : w === P.weapon ? pal[1] : '#8981b0');
        // energy: a recessed track, each unit two lit columns and a seam like the HUD gauges
        const e = w ? G.energy[w] : 28, bx = it.x + 17, by = it.y + 10;
        ctx.fillStyle = '#0a0820';
        ctx.fillRect(bx - 1, by - 1, 85, 4);
        for (let k = 0; k < e; k++) {
            ctx.fillStyle = w ? pal[1] : '#3c8a80';
            ctx.fillRect(bx + k * 3, by, 2, 1);
            ctx.fillStyle = w ? pal[0] : '#24605a';
            ctx.fillRect(bx + k * 3, by + 1, 2, 1);
        }
    }
    if (isOne())
        drawPauseOne(focus.weapon ?? P.weapon);
    else
        drawPauseArmor(P);
    // heart cores
    const hearts = heartCount();
    text(SCREEN_TEXT.ui.pause.hearts, UI_OX + 122, 98, head);
    text(SCREEN_TEXT.format.heartsOwned(hearts), UI_OX + 242, 98, hearts === 8 ? done : head, 'right');
    ctx.drawImage(hudHousing(120, 18), UI_OX + 122, 106);
    HEART_IDS.forEach((id, i) => {
        const frame = pickupFrame(SPR.permanent.heart, G.t + i * 5), x = UI_OX + 133 + i * 14;
        if (hasCollectible(id))
            drawSpr(frame, x, 121);
        else
            drawSpr(SPR.permanent.heart[0], x, 121, false, '#2e2a5c');
    });
    // tanks
    PAUSE_TANKS.forEach((tank, i) => {
        const it = items.find(r => r.key === tank), own = tankOwned(tank), ammo = tank === 'ammo';
        const cap = ammo ? 28 : P.maxhp, amount = G.progress.tanks[tank];
        ctx.drawImage(hudHousing(16, 22), it.x, it.y);
        if (own && it === focus && G.pauseMessageT > 78) {
            ctx.fillStyle = '#e8fff8';
            ctx.fillRect(it.x + 2, it.y + 2, 12, 18);
        }
        drawSprCentred(equipmentSprite(ammo ? 'ammoTank' : 'healthTank', own, amount, cap), it.x + 8, it.y + 11);
        if (own) {
            text(String(amount), it.x + 19, it.y + 3, amount ? (ammo ? '#ffe070' : '#6ff0cc') : '#706a90');
            text(SCREEN_TEXT.format.ammoCap(cap), it.x + 19, it.y + 12, '#706a90');
            if (amount >= cap)
                pauseSparkle(it.x + 13, it.y + 4, 48 + i * 16);
        }
        else
            text(SCREEN_TEXT.ui.pause.noTank, it.x + 19, it.y + 8, '#4a4478');
    });
    // info strip for the focused item
    const [title, line] = pauseInfo(focus);
    text(title, UI_OX + 16, 166, '#ffe070');
    text(SCREEN_TEXT.ui.pause.back, UI_OX + 240, 166, '#6a64a0', 'right');
    text(G.pauseMessage || line, UI_OX + 16, 178, G.pauseMessage ? '#ffffff' : '#b0a8e0');
    // system buttons
    for (const it of items) {
        if (!it.label || it.id)
            continue;
        ctx.drawImage(hudHousing(it.w, it.h), it.x, it.y);
        text(it.label, it.x + it.w / 2, it.y + 4, it === focus ? '#ffffff' : '#9890c0', 'center', null);
    }
    if (focus.weapon === undefined)
        pauseBrackets(focus.x, focus.y, focus.w, focus.h);
    text(coopSeat ? SCREEN_TEXT.ui.pause.player2 : SCREEN_TEXT.format.saveSlot(G.saveSlot), W / 2, 215, '#b0a8d8', 'center');
}
// ---------- TITLE / STORY ----------
function updateTitle() {
    G.st++;
    menuWarmStep();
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
        if (o === SCREEN_TEXT.ui.title.config) {
            goConfig('title');
            return;
        }
        SFX('select');
        openSaveMenu(o === SCREEN_TEXT.ui.title.continue ? 'continue' : 'new');
    }
}
const titleOpts = () => hasSave() ? [SCREEN_TEXT.ui.title.newGame, SCREEN_TEXT.ui.title.continue, SCREEN_TEXT.ui.title.config] : [SCREEN_TEXT.ui.title.newGame, SCREEN_TEXT.ui.title.config];
// two-line controls summary built from the current bindings of the device in use
function controlsHelp() {
    const pad = usingPad(), L = (a) => bindLabel(a, pad);
    const kb = Input.binds[pad ? 'pad' : 'keys'];
    const arrows = pad ? kb.left[0] === 'b14' && kb.right[0] === 'b15' : kb.left[0] === 'ArrowLeft' && kb.right[0] === 'ArrowRight';
    const move = arrows ? (pad ? SCREEN_TEXT.ui.titleHelp.dpad : SCREEN_TEXT.ui.titleHelp.arrows) : L('left') + '/' + L('right');
    return [SCREEN_TEXT.format.titleControl1(move, L('jump'), L('shoot')), SCREEN_TEXT.format.titleControl2(L('dash'), L('prev'), L('next'), L('start'))];
}
function drawTitle() {
    starfield(0.5);
    const th = buildTheme('city'), mid = W >> 1;
    ctx.drawImage(th.midC, -((G.t * 0.3) % 512), 0);
    ctx.drawImage(th.midC, 512 - ((G.t * 0.3) % 512), 0);
    ctx.fillStyle = '#0c0818';
    ctx.fillRect(0, 196, W, 28);
    const bob = Math.round(Math.sin(G.t * 0.05) * 2);
    ctx.drawImage(LOGO1, mid - (LOGO1.width >> 1), 26 + bob);
    drawScaled(SPR.hero[0][(G.t % 200) < 8 ? 'blink' : 'idle'], mid, 167, 2);
    if (!G.audioReady) {
        if ((G.st >> 4) & 1)
            text(SCREEN_TEXT.ui.title.anyKey, mid, 180, '#ffffff', 'center');
    }
    else {
        const opts = titleOpts();
        opts.forEach((o, i) => text((i === G.titleSel ? SCREEN_TEXT.symbols.cursor : '') + o, mid, 174 + i * 10, i === G.titleSel ? '#ffffff' : '#8078a8', 'center'));
    }
    const [l1, l2] = controlsHelp();
    text(l1, mid, 206, '#6a6090', 'center', null);
    text(l2, mid, 215, '#6a6090', 'center', null);
}
function updateStory() {
    G.st++;
    if (btnp('ui_ok') || G.st > 60 * 12)
        goStageIntro('intro');
}
function drawStory() {
    starfield(0.3);
    const n = Math.min(STORY.length, Math.floor(G.st / 30)), mid = W >> 1;
    for (let i = 0; i < n; i++)
        text(STORY[i], mid, 40 + i * 12, i === STORY.length - 1 ? '#ffe070' : '#d8d0ff', 'center');
    if ((G.st >> 4) & 1)
        text(SCREEN_TEXT.ui.story.prompt, mid, 200, '#8078a8', 'center');
}
// ---------- STAGE SELECT ----------
function selectFeedback(message) { G.selectMessage = message; G.selectMessageT = 60; SFX('ting'); }
function updateSelect() {
    G.st++;
    if (G.selectMessageT > 0 && --G.selectMessageT === 0)
        G.selectMessage = '';
    if (G.selectMenu === 'fortress') {
        updateFortressSelect();
        return;
    }
    updateTeleportMenu();
}
// Back from the Trans Server menu returns to the operator's spot in the base.
function leaveSelect() { startHub('trans', { hp: G.player.hp }); }
function updateFortressSelect() {
    if (btnp('ui_back')) {
        startHub('gate', { hp: G.player.hp });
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
        selectFeedback(G.fortressSel === 0 ? SCREEN_TEXT.select.clearMasters : G.fortressSel === 1 ? SCREEN_TEXT.select.clearRamparts : SCREEN_TEXT.select.clearWorks);
        return;
    }
    if (!canLaunchStage(id)) {
        selectFeedback(SCREEN_TEXT.select.missionUnavailable);
        return;
    }
    goStageIntro(id);
}
function drawFortressSelect() {
    const mid = W >> 1;
    panel(UI_OX + 24, 40, 208, 144);
    text(SCREEN_TEXT.ui.fortress.title, mid, 46, '#ffe070', 'center');
    FORTRESS_STAGES.forEach((id, i) => {
        const y = 64 + i * 40, unlocked = isStageUnlocked(id), cleared = id === 'final' && !fortressContentAvailable() ? G.progress.legacyFinal : G.progress[LEVEL_DATA[id].campaign.clearField];
        const name = SCREEN_TEXT.select.fortressNames[i];
        text((G.fortressSel === i ? SCREEN_TEXT.symbols.cursor : '') + name, UI_OX + 30, y, G.fortressSel === i ? '#ffffff' : '#9890c0');
        text(cleared ? SCREEN_TEXT.ui.fortress.clear : !unlocked ? SCREEN_TEXT.ui.fortress.locked : canLaunchStage(id) ? SCREEN_TEXT.ui.fortress.ready : SCREEN_TEXT.ui.fortress.unavailable, UI_OX + 30, y + 12, cleared ? '#80f0d0' : '#bca9ce');
    });
    text(G.selectMessage || SCREEN_TEXT.ui.fortress.back, mid, 200, G.selectMessage ? '#ffe070' : '#9890c0', 'center');
}
// The menu and the fortress list draw over the live base; the starfield is only a fallback outside it.
function drawSelect() {
    if (G.level && G.level.id === 'hub')
        drawWorld();
    else
        starfield(.25, '#4e4665');
    if (G.selectMenu === 'fortress')
        drawFortressSelect();
    else
        drawTeleportMenu();
}
// ---------- STAGE INTRO (boss reveal) ----------
function updateStageIntro() {
    G.st++;
    if (G.st > 190 || (G.st > 30 && btnp('ui_ok'))) {
        if (G.stageRematch)
            startRematch(G.nextStage);
        else
            startStage(G.nextStage);
    }
}
function drawStageIntro() {
    const id = G.nextStage, def = LEVEL_DATA[id], mid = W >> 1;
    ctx.fillStyle = '#04030a';
    ctx.fillRect(0, 0, W, H);
    const bandY = 66;
    ctx.fillStyle = '#1a1438';
    ctx.fillRect(0, bandY, W, 92);
    ctx.fillStyle = '#3a2c78';
    for (let i = 0; i < 18; i++) {
        const x = ((i * 53 - G.st * 6) % (W + 60) + W + 60) % (W + 60) - 30;
        ctx.fillRect(x, bandY + 6 + (i * 29) % 80, 24, 1);
    }
    ctx.fillStyle = '#5a4ca0';
    ctx.fillRect(0, bandY, W, 1);
    ctx.fillRect(0, bandY + 91, W, 1);
    const display = BOSS_DISPLAY[def.boss], bk = display.reveal ? def.boss : null;
    if (bk && display.introSprite) {
        const tx = UI_OX + 80, x = G.st < 40 ? lerp(W + 40, tx, G.st / 40) : tx;
        drawScaled(display.introSprite(), x, bandY + (display.introOffsetY ?? 80), 1, true);
        const nm = display.name;
        const shown = nm.slice(0, Math.max(0, Math.floor((G.st - 45) / 3)));
        const parts = shown.split(' ');
        parts.forEach((p, i) => text(p, UI_OX + 150, bandY + 30 + i * 12, '#ffffff'));
    }
    else {
        drawScaled(characterSprites(0).idle, UI_OX + 70, bandY + 84, 2);
        if (G.st > 40)
            text(SCREEN_TEXT.ui.reveal.start, UI_OX + 150, bandY + 36, '#ffffff');
    }
    if (G.st > 90)
        text(def.name, mid, bandY + 110, '#ffe070', 'center');
}
// ---------- WEAPON GET ----------
function updateWeaponGet() {
    G.st++;
    const def = WPN[G.wg];
    if (isOne()) {
        if (G.st > 90 && (G.st - 91) % (Math.min(ONE_ATTACKS[ONE_TECHNIQUES[G.wg]].len, 34) + 30) === 0)
            SFX(def.sound);
    } // drawOneDemo's loop
    else if (def && G.st > 90 && (G.st - 91) % 40 === 0) {
        G.rewardDemo = new PShot(def.demo, UI_OX + 116, 108, 1, { id: -1, weapon: def.index, hitSet: new Set() });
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
        startHub('trans', { refill: true });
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
        shot.x = UI_OX + 176 - 40;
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
    const w = G.wg, def = WPN[w], S = characterSprites(G.st < 90 ? 0 : def.palette), mid = W >> 1;
    text(isOne() ? SCREEN_TEXT.ui.weapon.technique : SCREEN_TEXT.ui.weapon.acquired, mid, 30, '#ffe070', 'center');
    if (isOne() && G.st > 90)
        drawOneDemo(w, G.st - 91, UI_OX + 88, 150, 2);
    else
        drawScaled(S[G.st > 90 && (G.st % 40) < 16 ? 'idleS' : 'idle'], UI_OX + (isOne() ? 88 : 80), 150, isOne() ? 2 : 3);
    if (G.rewardDemo)
        drawProjectile(G.rewardDemo, cx(G.rewardDemo), cy(G.rewardDemo));
    if (G.st > 40) {
        text(weaponName(w), UI_OX + 176, 58, '#ffffff', 'center');
        drawScaled(weaponIcon(w), UI_OX + 232, 58, 2);
    }
    if (G.st > 90) {
        text(SCREEN_TEXT.format.switchWeapon(bindLabel('prev'), bindLabel('next')), mid, 178, '#9890c0', 'center');
        if (isOne())
            text(techniqueHint(), mid, 166, '#80f0d0', 'center');
        if ((G.st >> 4) & 1)
            text(SCREEN_TEXT.ui.story.prompt, mid, 196, '#ffffff', 'center');
    }
    drawAchievementBanner();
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
            startHub(FORTRESS_STAGES.includes(G.stageId) ? 'gate' : 'trans', { refill: true });
        else
            goTitle();
    }
}
function drawGameOver() {
    const mid = W >> 1;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    text(SCREEN_TEXT.ui.gameOver.title, mid, 80, '#ff4060', 'center');
    if (G.st >= 40)
        [SCREEN_TEXT.ui.gameOver.retry, G.progress.intro ? SCREEN_TEXT.ui.gameOver.returnBase : SCREEN_TEXT.ui.gameOver.titleOption].forEach((o, i) => text((G.goSel === i ? SCREEN_TEXT.symbols.cursor : '') + o, mid, 120 + i * 14, G.goSel === i ? '#ffffff' : '#8078a8', 'center'));
}
// ---------- ENDING ----------
function updateEnding() { G.st++; if (G.st > 300 && btnp('ui_ok'))
    goTitle(); }
function drawEnding() {
    const th = buildTheme('city'), mid = W >> 1;
    ctx.drawImage(th.skyC, 0, 0);
    const sunY = Math.max(110, 190 - G.st * 0.05);
    ctx.fillStyle = '#fff0c0';
    ctx.beginPath();
    ctx.arc(UI_OX + 190, sunY, 18, 0, 7);
    ctx.fill();
    ctx.drawImage(th.farC, -40, 0);
    ctx.drawImage(th.farC, 512 - 40, 0);
    ctx.drawImage(th.midC, -120, 0);
    ctx.drawImage(th.midC, 512 - 120, 0);
    ctx.fillStyle = '#0c0818';
    ctx.fillRect(0, 180, W, 44);
    ctx.fillStyle = '#1c1430';
    ctx.fillRect(UI_OX + 20, 176, 90, 4);
    drawScaled(characterSprites(0)[(G.st % 240) < 8 ? 'blink' : 'idle'], UI_OX + 60, 176, 1);
    ctx.fillStyle = 'rgba(4,2,12,0.55)';
    ctx.fillRect(0, 0, W, 100);
    const y0 = 100 - G.st * 0.25;
    ENDING.forEach((l, i) => {
        const y = y0 + i * 12 + 40;
        if (y > -8 && y < 100)
            text(l, mid, y, l === SCREEN_TEXT.ui.ending.end || l === SCREEN_TEXT.logo.giga.trim() + ' ' + SCREEN_TEXT.logo.y ? '#ffe070' : '#e0d8ff', 'center');
    });
    if (y0 + ENDING.length * 12 + 40 < 50)
        text(SCREEN_TEXT.ui.ending.end, mid, 44, '#ffe070', 'center');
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
    return [{ tabs: true }, ...acts.map(a => ({ a })), { coop: true }, { reset: true }, { back: true }];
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
        c.msg = d === 'bound' ? (from ? SCREEN_TEXT.ui.config.bound(from.name) : SCREEN_TEXT.ui.config.boundShort) : d === 'clear' ? SCREEN_TEXT.ui.config.cleared : SCREEN_TEXT.ui.config.cancelled;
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
            c.msg = SCREEN_TEXT.ui.config.cleared;
            c.msgT = 50;
            SFX('ting');
            c.wait = true;
            return;
        }
    }
    if (r.coop && (btnp('ui_ok') || btnp('ui_left') || btnp('ui_right'))) {
        Input.setKeyboardP1(!Input.keyboardP1);
        SFX('select');
        return;
    }
    if (r.reset && btnp('ui_ok')) {
        Input.reset(cfgDev());
        c.msg = SCREEN_TEXT.ui.config.defaults(c.tab ? SCREEN_TEXT.ui.config.gamepad : SCREEN_TEXT.ui.config.keyboard);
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
    const c = G.cfg, rows = cfgRows(), dev = cfgDev(), blink = (G.t >> 3) & 1, mid = W >> 1;
    starfield(0.3);
    panel(UI_OX + 4, 4, 248, 216);
    text(SCREEN_TEXT.ui.config.title, mid, 9, '#ffe070', 'center');
    [SCREEN_TEXT.ui.config.keyboard, SCREEN_TEXT.ui.config.gamepad].forEach((t, i) => {
        const x = UI_OX + (i ? 176 : 80), on = c.tab === i;
        if (on) {
            ctx.fillStyle = '#3a2c78';
            ctx.fillRect(x - 32, 19, 64, 11);
            ctx.fillStyle = c.row === 0 && blink ? '#ffe070' : '#8a7cd0';
            ctx.fillRect(x - 32, 29, 64, 1);
        }
        text(t, x, 21, on ? '#ffffff' : '#6a6090', 'center');
    });
    if (c.row === 0 && blink) {
        text(SCREEN_TEXT.symbols.left, UI_OX + 38, 21, '#ffe070');
        text(SCREEN_TEXT.symbols.right, UI_OX + 213, 21, '#ffe070');
    }
    if (c.tab) {
        const p = Input.pad || Input.pad2, id = p ? p.id.replace(/\(.*?\)/g, '').replace(/[^\w .+-]/g, '').trim() : '';
        text(p ? SCREEN_TEXT.format.gamepadPrompt(id) : SCREEN_TEXT.ui.config.noGamepad, mid, 33, p ? '#8078a8' : '#ff8080', 'center', null);
    }
    const y0 = 44, rh = 10;
    for (let i = 1; i < rows.length; i++) {
        const r = rows[i], y = y0 + (i - 1) * rh, sel = c.row === i;
        if (sel) {
            ctx.fillStyle = '#2a2058';
            ctx.fillRect(UI_OX + 8, y - 2, 240, 11);
        }
        if (r.coop) {
            text(SCREEN_TEXT.ui.config.coop, UI_OX + 16, y, sel ? '#ffffff' : '#b0a8d8');
            text(Input.keyboardP1 ? SCREEN_TEXT.ui.config.on : SCREEN_TEXT.ui.config.off, UI_OX + 192, y, Input.keyboardP1 ? '#50ff98' : sel ? '#ffe070' : '#8078a8');
            continue;
        }
        if (!r.a) {
            text(r.reset ? SCREEN_TEXT.ui.config.reset : SCREEN_TEXT.ui.config.back, UI_OX + 16, y, sel ? '#ffffff' : '#b0a8d8');
            continue;
        }
        if (!c.L && btn(r.a.id)) {
            ctx.fillStyle = '#50ff98';
            ctx.fillRect(UI_OX + 10, y + 2, 3, 3);
        }
        text(r.a.name, UI_OX + 16, y, sel ? '#ffffff' : '#b0a8d8');
        for (let s = 0; s < SLOTS; s++) {
            const x = UI_OX + 72 + s * 60, t = Input.binds[dev][r.a.id][s], cur = sel && c.col === s, lis = cur && c.L;
            if (cur) {
                ctx.fillStyle = lis ? (blink ? '#ffe070' : '#a08020') : '#8a7cd0';
                ctx.fillRect(x - 3, y - 2, 58, 1);
                ctx.fillRect(x - 3, y + 8, 58, 1);
                ctx.fillRect(x - 3, y - 2, 1, 11);
                ctx.fillRect(x + 54, y - 2, 1, 11);
            }
            if (lis) {
                if (blink)
                    text(SCREEN_TEXT.symbols.pending, x, y, '#ffe070');
                continue;
            }
            text(dev === 'pad' ? padName(t) : keyName(t), x, y, !t ? '#4a4070' : cur ? '#ffe070' : '#d8d0ff');
        }
    }
    const fy = 199;
    if (c.L) {
        text(SCREEN_TEXT.format.bindFor(c.tab ? SCREEN_TEXT.ui.config.listenButton : SCREEN_TEXT.ui.config.listenKey, rows[c.row].a.name), mid, fy, '#ffe070', 'center');
        text(c.tab ? SCREEN_TEXT.ui.config.cancelClearTimeout(Math.ceil((361 - c.L.t) / 60)) : SCREEN_TEXT.ui.config.cancelClear, mid, fy + 10, '#9890c0', 'center');
    }
    else if (c.msgT > 0)
        text(c.msg, mid, fy + 5, '#50ff98', 'center');
    else if (rows[c.row].coop) {
        text(Input.keyboardP1 ? SCREEN_TEXT.ui.config.coopOn : SCREEN_TEXT.ui.config.coopOff, mid, fy, '#80f0d0', 'center');
        text(SCREEN_TEXT.ui.config.coopChange(c.tab ? padName(Input.first('pad', 'jump')) : keyName('Enter')), mid, fy + 10, '#6a6090', 'center');
    }
    else if (c.tab) {
        const n = (a) => padName(Input.first('pad', a));
        text(SCREEN_TEXT.ui.config.remapActions(n('jump'), n('shoot'), n('dash')), mid, fy, '#9890c0', 'center');
        text(SCREEN_TEXT.format.actionSwitch(n('prev'), n('next')), mid, fy + 10, '#6a6090', 'center');
    }
    else {
        text(SCREEN_TEXT.ui.config.bindKeys, mid, fy, '#9890c0', 'center');
        text(SCREEN_TEXT.ui.config.arrowSelect(keyName(Input.first('keys', 'prev')), keyName(Input.first('keys', 'next'))), mid, fy + 10, '#6a6090', 'center');
    }
}
// ---------- main loop ----------
const STATES = {
    title: [updateTitle, drawTitle], saves: [updateSaveMenu, drawSaveMenu], charselect: [updateCharacterSelect, drawCharacterSelect], story: [updateStory, drawStory], select: [updateSelect, drawSelect],
    stageintro: [updateStageIntro, drawStageIntro], play: [updatePlay, drawPlay], pause: [updatePause, drawPause],
    weaponget: [updateWeaponGet, drawWeaponGet], gameover: [updateGameOver, drawGameOver], ending: [updateEnding, drawEnding],
    config: [updateConfig, drawConfig], hub: [updateHub, drawHub],
};
function tick() {
    inputUpdate();
    coopTick();
    if (btnp('mute'))
        AudioSys.toggleMute();
    G.t++;
    if (G.saveWarning > 0)
        G.saveWarning--;
    tickAchievementBanner();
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
        text(SCREEN_TEXT.format.saveWarning, W / 2, 4, '#ffb060', 'center');
    present();
    requestAnimationFrame(frame);
}
buildSprites();
buildLogo();
loadGame();
goTitle();
requestAnimationFrame(frame);
