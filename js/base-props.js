'use strict';
// Non-colliding headquarters fittings, at native scale and on the selected ramps.
function baseBlit(c, x, y) {
    ctx.drawImage(c, Math.round(x - G.camx), Math.round(y - G.camy));
}
function basePadCanvas(w, lit) {
    return baseModule('pad' + w + lit, w, 8, p => {
        const T = BASE.trim, S = BASE.screen;
        p.r(0, 0, w, 8, T.k);
        p.r(1, 1, w - 2, 6, T.d);
        p.hl(2, 1, w - 4, T.l);
        p.hl(2, 6, w - 4, T.b);
        p.hl(6, 2, w - 12, lit ? S.l : S.d);
        p.hl(6, 4, w - 12, lit ? S.b : T.k);
        for (let x = 4; x < w - 4; x += 8)
            p.r(x, 2, 2, 3, lit ? S.h : T.b);
    });
}
function baseMonitorCanvas(w, h) {
    return baseModule('monitor' + w + ',' + h, w, h, p => {
        baseBezel(p.g, [0, 0, w, h]);
        p.r(3, 3, w - 6, h - 6, BASE.screen.k);
        p.hl(4, 3, w - 8, BASE.screen.d);
        p.r(w - 5, h - 3, 2, 1, BASE.screen.l);
    });
}
function drawBaseDoor(x, floorY, label) {
    const T = BASE.trim, slide = hubDoorSlide(x, floorY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 8 - G.camx, floorY - 48 - G.camy, 32, 48);
    ctx.clip();
    for (const [offset, dir] of [[-8, -1], [8, 1]]) {
        const c = baseModule('doorleaf', 16, 48, p => {
            p.r(0, 0, 16, 48, T.k);
            p.r(1, 1, 14, 46, T.m);
            p.hl(1, 1, 14, T.l);
            p.vl(1, 1, 46, T.l);
            p.r(4, 8, 8, 28, T.b);
            p.hl(4, 8, 8, T.d);
            p.vl(11, 8, 28, T.d);
            p.r(5, 21, 6, 5, T.d);
            p.hl(5, 21, 6, T.h);
            p.r(2, 43, 12, 2, T.d);
        });
        baseBlit(c, x + offset + slide * dir, floorY - 48);
    }
    ctx.restore();
    if (label) {
        const w = Math.max(40, textWidth(label) + 8);
        hubRect(x + 8 - w / 2, floorY - 68, w, 10, T.k);
        hubRect(x + 9 - w / 2, floorY - 67, w - 2, 8, T.b);
        hubLabel(label, x + 8, floorY - 66, BASE.screen.h);
    }
}
function baseCargoCanvas() {
    return baseModule('cargo', 16, 16, p => {
        const C = BASE.cargo;
        p.r(0, 0, 16, 16, C.k);
        p.r(1, 1, 14, 14, C.m);
        p.hl(1, 1, 14, C.l);
        p.vl(1, 1, 14, C.l);
        p.r(3, 4, 10, 8, C.d);
        p.hl(4, 4, 8, C.k);
        p.r(2, 1, 2, 14, C.d);
        p.r(12, 1, 2, 14, C.d);
        p.r(6, 6, 4, 3, C.h);
        p.hl(5, 13, 6, C.k);
    });
}
function baseConsole(x, floor, w) {
    const c = baseModule('console' + w, w, 24, p => {
        const T = BASE.trim, S = BASE.screen;
        p.r(2, 10, w - 4, 14, T.k);
        p.r(3, 11, w - 6, 11, T.d);
        p.r(5, 12, w - 10, 4, T.b);
        p.r(0, 2, w, 10, T.k);
        p.r(1, 3, w - 2, 8, T.b);
        p.hl(1, 3, w - 2, T.m);
        for (let xx = 4; xx < w - 5; xx += 12) {
            p.r(xx, 4, 9, 5, S.d);
            p.hl(xx + 1, 5, 5, S.m);
            p.hl(xx + 1, 7, 3, S.l);
        }
        for (let xx = 6; xx < w - 6; xx += 6)
            p.r(xx, 17, 3, 1, T.m);
    });
    baseBlit(c, x, floor - 24);
}
function baseSurfaceLift() {
    const T = BASE.trim, S = BASE.screen;
    for (const x of [36, 88]) {
        hubRect(x, 272, 4, 116, T.k);
        hubRect(x + 1, 272, 2, 116, T.b);
        for (let y = 276; y < 380; y += 16)
            hubRect(x, y, 4, 3, T.d);
    }
    const c = baseModule('lift', 64, 12, p => {
        p.r(0, 0, 64, 12, T.k);
        p.r(1, 1, 62, 10, T.d);
        p.hl(2, 1, 60, T.l);
        p.r(4, 3, 56, 4, T.b);
        for (let x = 8; x < 60; x += 8) {
            p.vl(x, 3, 4, T.d);
            p.r(x, 9, 3, 1, S.b);
        }
        p.r(2, 0, 4, 8, T.m);
        p.r(58, 0, 4, 8, T.m);
    });
    baseBlit(c, 32, 388);
    hubLabel(SCREEN_TEXT.hub.signs.surfaceLift, 64, 368, S.h);
}
function drawBaseRoomScenery(room) {
    const L = HUB_LOWER_Y, U = HUB_UPPER_Y, S = BASE.screen;
    if (room === 'concourse') {
        baseConsole(104, U, 24);
        baseConsole(504, U, 24);
        baseSurfaceLift();
        baseBlit(baseCargoCanvas(), 112, 384);
        baseBlit(baseCargoCanvas(), 128, 384);
        drawBaseDoor(256, L, SCREEN_TEXT.hub.signs.trans);
        drawBaseDoor(256, U, SCREEN_TEXT.hub.signs.gallery);
        drawBaseDoor(1088, L, SCREEN_TEXT.hub.signs.simulator);
        hubLabel(SCREEN_TEXT.hub.signs.commandDeck, 704, 296, S.h);
        hubRect(702, 302, 5, 1, S.l);
        hubRect(703, 301, 3, 1, S.l);
        hubRect(704, 300, 1, 1, S.l);
    }
    if (room === 'trans') {
        drawBaseDoor(1456, L, SCREEN_TEXT.hub.signs.concourse);
        for (let i = 0; i < 8; i++) {
            const x = 1504 + (i % 4) * 40, y = 280 + Math.floor(i / 4) * 24;
            baseBlit(baseMonitorCanvas(20, 16), x, y);
            if (G.progress[MASTER_KEYS[i]]) {
                hubRect(x + 4, y + 4, 12, 7, S.d);
                hubRect(x + 5, y + 5, 8, 1, S.l);
                hubRect(x + 5, y + 8, 5, 1, S.m);
            }
        }
        baseBlit(basePadCanvas(64, true), 1552, 392);
        baseConsole(1640, L, 48);
    }
    if (room === 'trophy')
        drawBaseDoor(1456, U, SCREEN_TEXT.hub.signs.concourse);
    if (room === 'sim') {
        drawBaseDoor(1744, L, SCREEN_TEXT.hub.signs.concourse);
        drawBaseDoor(1824, L, null);
    }
}
function baseGateCanvas(on) {
    return baseModule('gate' + on, 88, 100, p => {
        const T = BASE.trim, A = BASE.accent, S = BASE.screen;
        baseBezel(p.g, [0, 0, 88, 100]);
        p.r(8, 8, 72, 92, T.k);
        p.r(10, 12, 68, 88, T.d);
        p.r(16, 14, 56, 86, on ? S.d : BASE.wall.k);
        for (const x of [6, 74]) {
            p.r(x, 8, 8, 92, T.m);
            p.vl(x, 8, 92, T.h);
            p.vl(x + 7, 8, 92, T.k);
            for (let y = 16; y < 96; y += 16) {
                p.r(x + 1, y, 6, 4, A.d);
                p.hl(x + 1, y, 6, A.m);
            }
        }
        for (let y = 20; y < 92; y += 12) {
            p.r(20, y, 48, 5, on ? S.b : T.d);
            p.hl(20, y, 48, on ? S.m : T.b);
            p.hl(20, y + 4, 48, T.k);
        }
        p.r(42, 14, 3, 86, T.k);
        p.r(44, 14, 1, 86, on ? S.l : T.b);
        p.r(16, 8, 56, 6, A.d);
        p.hl(16, 8, 56, A.l);
        p.r(18, 94, 52, 6, T.b);
    });
}
