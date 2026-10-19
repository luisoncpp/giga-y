'use strict';
// ---------- Vanguard Base residents and live fittings ----------
// Native scenery uses BASE; checkerboard-guided residents have independent character palettes.
const hubFigureCache = Object.create(null);
// Native left-facing pixels, padded to 32x40 with a shared foot anchor. Idle never moves the boots.
function hubFigure(look, frame, walking = false) {
    const art = HUB_NPC_ART[look];
    const pose = walking && frame && art.step ? 'step' : frame && !walking ? 'blink' : 'idle';
    const key = look + pose;
    if (hubFigureCache[key])
        return hubFigureCache[key];
    return hubFigureCache[key] = mkSpr(paint(32, 40, p => {
        p.map(art[pose], 0, 0, art.palette);
    }, null), 16, 38);
}
// Screen-space rectangle for a world-space position (ctx is the logical buffer).
function hubRect(x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x - G.camx), Math.round(y - G.camy), w, h);
}
function hubLabel(str, x, y, col = BASE.screen.h) {
    text(str, Math.round(x - G.camx), Math.round(y - G.camy), col, 'center');
}
// Static room fittings draw behind the residents.
function hubRoomScenery(room) {
    return { x: 0, y: 0, w: 0, h: 0, draw() { drawBaseRoomScenery(room); } };
}
// The Simulator Bay's eight pads and the gauntlet board, drawn as one actor so the monitors sit behind the Nurse.
function hubPadsActor() {
    return {
        x: 0, y: 0, w: 0, h: 0,
        draw() {
            for (const p of HUB_PADS)
                hubPadMonitor(p.stage, p.x);
            hubBoard();
        },
    };
}
// A pad's monitor: dark with NO DATA until its master is cleared; then the current selection mugshot, short name, an EX plaque
// on the support (a rematch won) and a dimmed screen with a green check (beaten in the current gauntlet run).
function hubPadMonitor(stage, x) {
    const def = LEVEL_DATA[stage], key = def.campaign.clearField, cleared = !!G.progress[key], T = BASE.trim, S = BASE.screen;
    baseBlit(baseMonitorCanvas(48, 38), x - 24, 314);
    hubRect(x - 2, 352, 4, 40, T.k);
    hubRect(x - 1, 352, 1, 40, T.b);
    baseBlit(basePadCanvas(32, cleared), x - 16, 392);
    if (!cleared) {
        hubLabel(SCREEN_TEXT.hub.signs.noData, x, 322, T.m);
        return;
    }
    const screenX = Math.round(x - G.camx), screenY = Math.round(317 - G.camy);
    // The 42x32 mugshot sits inside a 48x38 bezel; the monitor stays bottom-aligned with its support.
    ctx.drawImage(menuPortrait(def.boss), screenX - 21, screenY, 42, 32);
    hubLabel(SCREEN_TEXT.select.menuShort[stage], x, 304, S.h);
    // Gold EX and green check are earned-state cues, retained independently of the base palette.
    if (G.progress.rematches.includes(key))
        hubExPlaque(x, 355);
    if (G.gauntlet?.beaten.includes(key)) {
        for (let y = 317; y < 349; y += 2)
            hubRect(x - 21, y, 42, 1, S.k);
        hubCheck(x - 7, 327);
    }
}
// A gold EX plate bolted across the monitor support.
function hubExPlaque(x, y) {
    hubRect(x - 9, y, 19, 11, '#000');
    hubRect(x - 8, y + 1, 17, 9, '#6a4810');
    hubRect(x - 8, y + 1, 17, 1, '#c08a28');
    hubRect(x - 8, y + 9, 17, 1, '#3a2408');
    hubLabel(SCREEN_TEXT.hub.signs.ex, x + 1, y + 2, '#ffe070');
}
// A 15x12 green check with a black outline and a darker underside, top-left at (x, y).
const HUB_CHECK = [
    '            ###', '           ####', '          #### ', '         ####  ', '##      ####   ', '###    ####    ',
    '####  ####     ', ' #########     ', '  #######      ', '   #####       ', '    ###        ', '     #         '
];
function hubCheck(x, y) {
    const on = (cx, cy) => HUB_CHECK[cy]?.[cx] === '#';
    for (let cy = -1; cy <= 12; cy++)
        for (let cx = -1; cx <= 15; cx++)
            if (!on(cx, cy) && [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]].some(([dx, dy]) => on(cx + dx, cy + dy)))
                hubRect(x + cx, y + cy, 1, 1, '#000');
    for (let cy = 0; cy < 12; cy++)
        for (let cx = 0; cx < 15; cx++)
            if (on(cx, cy))
                hubRect(x + cx, y + cy, 1, 1, on(cx, cy + 1) ? BASE_LAND.l : BASE_LAND.m);
}
// The gauntlet board: GAUNTLET with the run's count and heals, or the EX wins when no run is active.
function hubBoard() {
    const T = BASE.trim, S = BASE.screen;
    hubRect(HUB_BOARD_X - 2, 352, 4, 48, T.k);
    hubRect(HUB_BOARD_X - 1, 352, 1, 48, T.b);
    baseBlit(baseMonitorCanvas(64, 56), HUB_BOARD_X - 32, 296);
    gauntletBoardLines().forEach((line, i) => hubLabel(line, HUB_BOARD_X, 308 + i * 12, i === 0 ? S.h : S.l));
}
// Trophy pedestals: a bronze or gold statue when earned, a dark silhouette with a question mark when locked.
function pedestalColour(id) {
    if (id.startsWith('ex-') || id === 'champion')
        return '#e0b030';
    if (id.startsWith('gauntlet'))
        return '#90e0ff';
    if (id === 'hearts')
        return '#e05080';
    if (id === 'armor')
        return '#60a0c0';
    if (id === 'tanks')
        return '#50c0a0';
    if (id === 'plaque')
        return '#c0c0d0';
    return '#b07a40';
}
function hubPedestalsActor() {
    return {
        x: 0, y: 0, w: 0, h: 0,
        draw() {
            const P = G.progress;
            trophyList().forEach((t, i) => {
                const x = hubPedestalX(i), y = hubPedestalFloorY(i), got = t.earned(P);
                hubRect(x - 6, y - 6, 12, 6, BASE.trim.k);
                hubRect(x - 5, y - 5, 10, 4, BASE.trim.b);
                hubRect(x - 5, y - 5, 10, 1, BASE.trim.l);
                hubRect(x - 4, y - 16, 8, 10, got ? pedestalColour(t.id) : BASE.trim.d);
                if (!got)
                    hubLabel(SCREEN_TEXT.hub.dialog.trophyUnknown, x, y - 13, BASE.trim.m);
                if (t.count)
                    hubLabel(t.count(P), x, y + 2, got ? BASE.screen.h : BASE.trim.m);
            });
        },
    };
}
// The Zenith Gate: dark and sparking until the eighth clear; the lamps light one by one during the activation event.
function hubGateActor() {
    return {
        x: 0, y: 0, w: 0, h: 0,
        draw() {
            const on = G.progress.gateOnline, HB = G.hub, x = 1256, y = 80, w = 80, h = 96;
            baseBlit(baseGateCanvas(on), x - 4, y - 4);
            const lit = on ? (HB && HB.gateT > 0 ? Math.min(8, Math.floor((240 - HB.gateT) / 25) + 1) : 8) : 0;
            for (let i = 0; i < 8; i++)
                hubRect(x + 6 + i * 9, y + 2, 5, 3, i < lit ? BASE.screen.h : BASE.trim.d);
            if (!on && G.t % 180 < 6)
                hubRect(x + 36, y + 30, 4, 4, BASE.screen.l);
            hubLabel(SCREEN_TEXT.hub.signs.zenithGate, x + w / 2, y - 8, BASE.screen.h);
        },
    };
}
