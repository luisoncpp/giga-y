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
// A pad's monitor: dark with NO DATA until its master is cleared; then the master's bust, its short name, and the EX star
// (a rematch won) and RUN tag (beaten in the current gauntlet run).
function hubPadMonitor(stage, x) {
    const def = LEVEL_DATA[stage], key = def.campaign.clearField, cleared = !!G.progress[key], T = BASE.trim, S = BASE.screen;
    baseBlit(baseMonitorCanvas(48, 52), x - 24, 300);
    hubRect(x - 2, 352, 4, 40, T.k);
    hubRect(x - 1, 352, 1, 40, T.b);
    baseBlit(basePadCanvas(32, cleared), x - 16, 392);
    if (!cleared) {
        hubLabel('NO DATA', x, 322, T.m);
        return;
    }
    drawBossBust(def.boss, x - G.camx, 302 - G.camy, 44, 48, true);
    hubLabel(MENU_SHORT[stage], x, 286, S.h);
    // Gold star and green RUN are earned-state cues, retained independently of the base palette.
    if (G.progress.rematches.includes(key)) {
        hubRect(x + 22, 299, 1, 5, '#ffe070');
        hubRect(x + 20, 301, 5, 1, '#ffe070');
    }
    if (G.gauntlet?.beaten.includes(key)) {
        hubRect(x - 24, 298, 20, 8, BASE_LAND.d);
        hubLabel('RUN', x - 14, 299, BASE_LAND.l);
    }
}
// The gauntlet board: GAUNTLET with the run's count and heals, or the EX wins when no run is active.
function hubBoard() {
    const T = BASE.trim, S = BASE.screen;
    hubRect(HUB_BOARD_X - 2, 352, 4, 40, T.k);
    hubRect(HUB_BOARD_X - 1, 352, 1, 40, T.b);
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
                    hubLabel('?', x, y - 13, BASE.trim.m);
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
            hubLabel('ZENITH GATE', x + w / 2, y - 8, BASE.screen.h);
        },
    };
}
