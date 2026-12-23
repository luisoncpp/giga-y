'use strict';
const HUB_NURSE_HOME = 1880, HUB_NURSE_DOOR = 1832, HUB_NURSE_WALK = 40, HUB_NURSE_HEAL = 120, HUB_NURSE_DOOR_X = 1824, HUB_NURSE_NOTICE = 150;
// The room whose x span holds `x` and whose vertical span holds Giga's feet (so the two Trophy and Trans floors can share x).
const hubRoomAt = (x, feet) => HUB_ROOMS.find(r => x >= r.x0 && x < r.x1 && feet > r.y0 && feet <= r.y1) || HUB_ROOMS[0];
const masterClearCount = () => MASTER_KEYS.filter(k => G.progress[k]).length;
const isGigaFull = () => players().every(P => P.hp >= P.maxhp) && G.energy.every(e => e >= 28) && (!G.partner || G.partnerEnergy.every(e => e >= 28));
// Enters the base at a named spawn. `refill` is a return from a stage: full HP and weapon energy, and on the Trans pad
// the beam-in. Otherwise Giga keeps `hp` (grid returns and rematch ends).
function startHub(spawn, entry = {}) {
    if (!G.level || G.level.id !== 'hub')
        G.level = loadLevel('hub');
    G.stageId = 'hub';
    G.state = 'hub';
    G.phase = 'play';
    G.pt = 0;
    G.st = 0;
    G.rematch = null;
    G.rewardDemo = null;
    G.checkpoint = null;
    G.boss = null;
    G.bossDefeated = false;
    G.healQueue = 0;
    G.pshots = [];
    G.eshots = [];
    G.fx = [];
    G.upgradeBanner = null;
    G.hold = null;
    const HB = { dialog: null, choice: null, launch: null, fade: null, doorX: null, nurse: 'idle', nurseT: 0, nurseDoor: 0, gateT: 0, card: null, talkId: null, talkN: 0, actors: [] };
    G.hub = HB;
    G.ents = hubEntities(HB);
    const at = HUB_SPAWNS[spawn], pad = entry.pad ? HUB_PADS.find(p => p.stage === entry.pad) : undefined;
    const P = createPlayer(pad ? pad.x : at.x, at.floorY), partnerHp = G.partner && !entry.refill ? G.partner.hp : undefined;
    G.player = P;
    if (entry.refill) {
        refillEnergy();
        P.hp = P.maxhp;
    }
    else
        P.hp = clamp(entry.hp ?? P.maxhp, 1, P.maxhp);
    P.state = pad || (spawn === 'trans' && entry.refill) ? 'warp' : 'normal';
    hubCamera(true);
    P.beamY = G.camy - 40;
    placePartner(partnerHp);
    Charge.stop();
    if (entry.welcome)
        HB.dialog = { lines: HUB_WELCOME.slice(), i: 0, then: null };
    if (allMastersCleared() && !G.progress.gateOnline) {
        G.progress.gateOnline = true;
        saveGame();
        HB.gateT = 240;
        HB.card = { lines: [SCREEN_TEXT.hub.dialog.gateOnline], t: 200 };
    }
    Music.play(G.level.def.music);
}
function hubEntities(HB) {
    const residents = HUB_RESIDENTS.map(r => hubActor(r.x, r.floorY, r.look));
    const nurse = hubNurseActor(HB), operator = hubActor(1664, HUB_LOWER_Y, 'operator');
    HB.actors = [...residents, nurse, operator];
    return [...['concourse', 'trans', 'trophy', 'sim'].map(hubRoomScenery), hubPadsActor(), hubPedestalsActor(), hubGateActor(), ...HB.actors];
}
// A person standing on `floorY` at `x`; faces Giga when she is close.
function hubActor(x, floorY, look) {
    const a = {
        x: x - 7, y: floorY - 26, w: 14, h: 26, face: -1, look, homeX: x,
        update() {
            const dx = cx(G.player) - cx(a);
            if (Math.abs(dx) < 56)
                a.face = dx < 0 ? -1 : 1;
        },
        draw() { drawW(hubFigure(look, G.t % 180 >= 174 ? 1 : 0), cx(a), floorY, a.face > 0); },
    };
    return a;
}
// The Nurse stands at her post until she walks into her door; she is out of sight while she is inside.
function hubNurseActor(HB) {
    const a = {
        x: HUB_NURSE_HOME - 7, y: HUB_LOWER_Y - 26, w: 14, h: 26, face: -1, look: 'nurse', homeX: HUB_NURSE_HOME,
        update() {
            a.x = (HB.nurse === 'walk' ? lerp(HUB_NURSE_HOME, HUB_NURSE_DOOR, 1 - HB.nurseT / HUB_NURSE_WALK) : HUB_NURSE_HOME) - 7;
            a.face = HB.nurse === 'walk' || cx(G.player) < cx(a) ? -1 : 1;
        },
        draw() {
            if (HB.nurse === 'inside')
                return;
            const walking = HB.nurse === 'walk', frame = walking ? (HB.nurseT >> 3) & 1 : G.t % 180 >= 174 ? 1 : 0;
            drawW(hubFigure('nurse', frame, walking), cx(a), HUB_LOWER_Y, a.face > 0);
        },
    };
    return a;
}
function updateHub() {
    const HB = G.hub, P = G.player;
    // Effects keep aging while hub interactions lock Giga's movement.
    for (const f of G.fx)
        f.update();
    G.fx = G.fx.filter(f => !f.dead);
    if (HB.card && --HB.card.t <= 0)
        HB.card = null;
    if (HB.gateT > 0) {
        HB.gateT--;
        G.shake = HB.gateT > 200 ? 3 : 0;
    }
    for (const a of HB.actors)
        a.update();
    if (HB.nurse === 'walk' && --HB.nurseT <= 0)
        HB.nurse = 'inside';
    HB.nurseDoor = clamp(HB.nurseDoor + (HB.nurse === 'walk' ? 2 : -2), 0, 16);
    if (HB.launch) {
        updateHubPlayers();
        if (--HB.launch.t <= 0)
            HB.launch.then();
        return;
    } // a pad's beam-out, then the stage intro
    if (HB.fade) {
        stepHubFade();
        return;
    }
    if (HB.dialog) {
        if (HB.trophyInspect != null) {
            if (btnp('ui_ok') || btnp('ui_back'))
                closeTrophyInspect();
        }
        else if (btnp('ui_ok'))
            advanceDialog();
        for (const p of players())
            if (p.state !== 'normal')
                p.update(); // a beam-in still lands behind the box
        return;
    }
    if (HB.choice) {
        updateHubChoice();
        return;
    }
    if (pausePressed('hub'))
        return;
    updateHubPlayers();
    hubCamera();
    stepRegroup(P);
    if (P.state === 'normal' && btnp('up'))
        hubInteract(); // only player 1 uses doors, pads and people
}
function updateHubPlayers() { for (const p of players())
    asPlayer(p, () => p.update()); }
// The camera stays inside the room Giga is standing in. Wings keep one view per floor (y0 of the room); in the atrium it follows
// her feet, so crossing from the atrium into a wing never jumps. Rooms narrower than W (Trans Server) pin camx to room.x0 and
// centre themselves visually via hubRoomView(). `snap` jumps at once (entries, placements); otherwise it eases.
function hubRoomView() {
    if (!G.level || G.level.id !== 'hub' || !G.player)
        return null;
    const room = hubRoomAt(cx(G.player), G.player.y + G.player.h), rw = room.x1 - room.x0;
    return rw < W ? { ox: (W - rw) >> 1, pad: 16 } : null;
}
function hubCamera(snap = false) {
    const P = G.player, x = cx(P), feet = P.y + P.h, room = hubRoomAt(x, feet);
    G.camx = room.x1 - room.x0 <= W ? room.x0 : Math.round(clamp(x - W / 2, room.x0, room.x1 - W));
    let ty = room.y0;
    if (room.id === 'concourse')
        ty = x >= 512 && x < 896 ? clamp(feet - 176, 0, 224) : (feet <= 288 ? 0 : 224);
    G.camy = Math.round(snap ? ty : approach(G.camy, ty, 4));
}
// ---------- interaction ----------
function hubPointAt(P) {
    const x = cx(P), feet = P.y + P.h;
    return HUB_POINTS.find(p => x >= p.x0 && x < p.x1 && Math.abs(feet - p.floorY) <= 2 && hubPointReady(p)) || null;
}
// The Nurse's zone is live only while she stands at her post; her door only once she has walked inside.
function hubPointReady(p) {
    if (p.kind === 'nurse')
        return G.hub.nurse === 'idle';
    if (p.kind === 'nurse-door')
        return G.hub.nurse === 'inside';
    return true;
}
function hubInteract() {
    const p = hubPointAt(G.player);
    if (!p)
        return;
    if (p.kind === 'door')
        return useHubDoor(p.ref);
    if (p.kind === 'lift') {
        G.hub.choice = { prompt: SCREEN_TEXT.hub.dialog.returnToHighway, yes: () => { SFX('select'); goStageIntro('intro'); }, sel: 1 };
        return;
    }
    if (p.kind === 'npc')
        return talkResident(p.ref);
    if (p.kind === 'operator')
        return openDialog([[SCREEN_TEXT.hub.dialog.operator, SCREEN_TEXT.hub.dialog.selectDestination]], () => goSelect());
    if (p.kind === 'pad')
        return useSimPad(p.ref);
    if (p.kind === 'board')
        return openDialog([[SCREEN_TEXT.hub.dialog.system, SCREEN_TEXT.hub.dialog.boardGoal], [SCREEN_TEXT.hub.dialog.system, SCREEN_TEXT.hub.dialog.boardHeals]]);
    if (p.kind === 'gate')
        return useZenithGate();
    if (p.kind === 'nurse')
        return talkNurse();
    if (p.kind === 'nurse-door')
        return healAtNurse();
    if (p.kind === 'pedestal')
        showTrophy(Number(p.ref));
}
function useHubDoor(id) {
    const from = HUB_DOORS.find(d => d.id === id), to = HUB_DOORS.find(d => d.id === from.to);
    G.hub.doorX = from.x0 + 8;
    SFX('dooropen');
    fadeHub(() => placeGiga(to.front, to.floorY));
}
function placeGiga(x, floorY) {
    const P = G.player;
    P.x = x - 7;
    P.y = floorY - P.h;
    P.vx = 0;
    P.vy = 0;
    P.onGround = true;
    P.state = 'normal';
    if (G.partner)
        Object.assign(G.partner, besideSpot(P, P.x, P.y), { vx: 0, vy: 0, onGround: true, state: 'normal', warpTo: null, warpAt: null, offT: 0 }); // player 2 comes through too
    hubCamera(true);
}
function talkResident(id) {
    const HB = G.hub, r = HUB_RESIDENTS.find(x => x.id === id);
    HB.talkN = HB.talkId === id ? HB.talkN + 1 : 1;
    HB.talkId = id;
    openDialog([[r.name, HB.talkN % 5 === 0 ? SCREEN_TEXT.hub.dialog.residentRepeat : SCREEN_TEXT.hub.dialog.residentTalk]]);
}
// Inspecting a trophy draws its hologram chamber (drawTrophyHoloShowcase) instead of a dialog; the open dialog only locks Giga.
function showTrophy(i) {
    G.hub.trophyInspect = i;
    openDialog([]);
}
function closeTrophyInspect() {
    G.hub.dialog = null;
    G.hub.trophyInspect = null;
}
// The Zenith Gate is a dead frame until the eighth clear; after that it opens the fortress submenu.
function useZenithGate() {
    if (!G.progress.gateOnline) {
        openDialog([[SCREEN_TEXT.hub.dialog.system, SCREEN_TEXT.hub.dialog.noSignal(8 - masterClearCount())]]);
        return;
    }
    openFortressMenu();
}
// ---------- Nurse ----------
function talkNurse() {
    const HB = G.hub;
    if (isGigaFull()) {
        openDialog([[SCREEN_TEXT.hub.dialog.nurse, SCREEN_TEXT.hub.dialog.fullHealth]]);
        return;
    }
    openDialog([[SCREEN_TEXT.hub.dialog.nurse, SCREEN_TEXT.hub.dialog.help]], () => { HB.nurse = 'walk'; HB.nurseT = HUB_NURSE_WALK; });
}
// How far a base door's leaves have slid open (0 shut, 16 open). Giga's doors slide during her fade-out; the Nurse's door
// opens as she walks through it, so it is open before she reaches the frame.
function hubDoorSlide(x, floorY) {
    const HB = G.hub;
    if (!HB)
        return 0;
    const fadeSlide = HB.doorX === x && HB.fade?.phase === 'out' && Math.abs(G.player.y + G.player.h - floorY) < 2 ? Math.min(16, HB.fade.t) : 0;
    return Math.max(fadeSlide, x === HUB_NURSE_DOOR_X && floorY === HUB_LOWER_Y ? HB.nurseDoor : 0);
}
// Behind the door: a black hold while the health-recover sound plays, then Giga steps back out with HP full and every energy
// pool at 28, and a HEALTH RESTORED notice appears as the screen fades back in.
function healAtNurse() {
    const HB = G.hub;
    HB.doorX = HUB_NURSE_DOOR_X;
    SFX('dooropen');
    fadeHub(() => {
        const restored = !isGigaFull();
        for (const P of players())
            P.hp = P.maxhp;
        G.healQueue = G.partnerHeal = 0;
        refillEnergy();
        HB.nurse = 'idle';
        SFX('heal');
        if (restored && G.gauntlet)
            G.gauntlet.heals++;
    }, HUB_NURSE_HEAL, () => { HB.card = { lines: [SCREEN_TEXT.hub.dialog.healthRestored], t: HUB_NURSE_NOTICE }; });
}
// ---------- Surface Lift confirm ----------
function updateHubChoice() {
    const HB = G.hub, c = HB.choice;
    if (btnp('ui_left') || btnp('ui_right') || btnp('ui_up') || btnp('ui_down')) {
        c.sel ^= 1;
        SFX('move');
    }
    if (btnp('ui_back') || (btnp('ui_ok') && c.sel === 1)) {
        HB.choice = null;
        SFX('pause');
        return;
    }
    if (btnp('ui_ok')) {
        HB.choice = null;
        c.yes();
    }
}
// ---------- dialog, fades and cards ----------
function openDialog(lines, then = null) { G.hub.dialog = { lines, i: 0, then }; }
function advanceDialog() {
    const HB = G.hub, d = HB.dialog;
    if (++d.i < d.lines.length)
        return;
    HB.dialog = null;
    if (d.then)
        d.then();
}
// Fades out, runs `then` while black, holds for `hold` ticks, then fades back in.
function fadeHub(then, hold = 0, reveal) { G.hub.fade = { phase: 'out', t: 0, hold, then, reveal }; }
function stepHubFade() {
    const HB = G.hub, f = HB.fade;
    if (f.phase === 'out') {
        if (++f.t < 16)
            return;
        f.then();
        if (f.hold) {
            f.phase = 'hold';
            f.t = f.hold;
        }
        else
            fadeIn(f);
    }
    else if (f.phase === 'hold') {
        if (--f.t > 0)
            return;
        fadeIn(f);
    }
    else if (--f.t <= 0) {
        HB.fade = null;
        HB.doorX = null;
    }
}
function fadeIn(f) { f.phase = 'in'; f.t = 16; f.reveal?.(); }
// ---------- drawing ----------
function drawHub() {
    drawWorld();
    drawHUD();
    drawPartnerHUD();
    const HB = G.hub;
    if (HB.trophyInspect !== undefined && HB.trophyInspect !== null) {
        const t = trophyList()[HB.trophyInspect];
        drawTrophyHoloShowcase(t, HB.trophyInspect, t.earned(G.progress), G.progress);
    }
    else if (HB.dialog)
        drawHubDialog(HB.dialog);
    else if (HB.choice)
        drawHubChoice(HB.choice);
    else if (!HB.fade && hubPointAt(G.player))
        drawInteractMarker();
    if (HB.card)
        drawHubCard(HB.card);
    if (HB.fade)
        drawHubFade(HB.fade);
    drawAchievementBanner();
}
// The ▲ marker bobs over Giga when she can use something here (hub points and armor capsules in reach).
function drawInteractMarker() {
    const P = G.player, hr = hubRoomView();
    const x = Math.round(cx(P) - G.camx) + (hr ? hr.ox : 0), y = Math.round(P.y - G.camy - 10 - ((G.t >> 3) & 1) * 2);
    ctx.fillStyle = '#ffe070';
    ctx.fillRect(x, y, 1, 1);
    ctx.fillRect(x - 1, y + 1, 3, 1);
    ctx.fillRect(x - 2, y + 2, 5, 1);
}
// Dialog text starts at x16 inside the 240 px box, so each row is kept within 224 px (37 glyphs) and longer lines wrap at spaces.
const HUB_DIALOG_ROW_PX = 224;
const wrapDialogLine = (line) => wrapTextPx(line, HUB_DIALOG_ROW_PX);
function drawHubDialog(d) {
    const [who, line] = d.lines[d.i];
    panel(UI_OX + 8, 152, 240, 56);
    panel(UI_OX + 12, 142, textWidth(who) + 8, 12);
    text(who, UI_OX + 16, 145, '#ffe070');
    wrapDialogLine(line).forEach((row, i) => text(row, UI_OX + 16, 170 + i * 10, '#ffffff'));
    ctx.fillStyle = '#ffe070';
    ctx.fillRect(UI_OX + 236, 196, 5, 1);
    ctx.fillRect(UI_OX + 237, 197, 3, 1);
    ctx.fillRect(UI_OX + 238, 198, 1, 1);
}
// The prompt's panel is at least the old 176 px wide and grows to fit a longer prompt, centred on the screen.
function drawHubChoice(c) {
    const w = Math.max(176, textWidth(c.prompt) + 16), mid = W >> 1;
    panel((W - w) >> 1, 100, w, 52);
    text(c.prompt, mid, 108, '#ffffff', 'center');
    text((c.sel === 0 ? SCREEN_TEXT.symbols.cursor : SCREEN_TEXT.symbols.blankChoice) + SCREEN_TEXT.hub.dialog.yes, mid - 32, 126, c.sel === 0 ? '#ffe070' : '#9890c0');
    text((c.sel === 1 ? SCREEN_TEXT.symbols.cursor : SCREEN_TEXT.symbols.blankChoice) + SCREEN_TEXT.hub.dialog.no, mid - 32, 138, c.sel === 1 ? '#ffe070' : '#9890c0');
}
function drawHubCard(card) {
    const mid = W >> 1;
    panel(mid - 88, 84, 176, 12 + card.lines.length * 12);
    card.lines.forEach((l, i) => text(l, mid, 92 + i * 12, '#ffe070', 'center'));
}
function drawHubFade(f) {
    ctx.fillStyle = 'rgba(0,0,0,' + (f.phase === 'hold' ? 1 : f.t / 16) + ')';
    ctx.fillRect(0, 0, W, H);
}
