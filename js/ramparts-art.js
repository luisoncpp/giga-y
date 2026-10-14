"use strict";
// Approved v3 native masonry, connected girders and interior walls. Art owns no collision.
const RAMPARTS_ROOMS = [
    [1296, 256, 352, 80], // gate passage, Room A (cols 81-102, rows 16-20)
    [1296, 160, 816, 80], // winch hall, Room B (cols 81-131, rows 10-14)
    [2400, 96, 160, 48], // T1 passage (cols 150-159, rows 6-8)
    [3200, 96, 256, 48], // T2 passage (cols 200-215, rows 6-8)
    [3712, 256, 64, 48], // postern under the inner tower (cols 232-235, rows 16-18)
    [4736, 224, 288, 80], // Room G, gatehouse lift room (cols 296-313, rows 14-18)
];
let rampartsAtlas;
let rampartsTopDistance = new Uint16Array(0), rampartsTerrainWidth = 0;
/** Hidden cells participate as mass so their cover never gains an exposed cornice. */
function prepareRampartsTerrain(L, mass) {
    rampartsTerrainWidth = L.w;
    rampartsTopDistance = new Uint16Array(L.w * L.h);
    for (let x = 0; x < L.w; x++)
        for (let y = 0; y < L.h; y++) {
            if (!mass(x, y))
                continue;
            const i = y * L.w + x;
            rampartsTopDistance[i] = y === 0 ? 64 : !mass(x, y - 1) ? 0 : Math.min(64, rampartsTopDistance[i - L.w] + 16);
        }
}
function rampartsAtlasColor(cell, x, y) {
    return RAMPARTS_PALETTE[RAMPARTS_MODULE_ROWS[cell][y][x]];
}
function rampartsAtlasCanvas() {
    if (!rampartsAtlas)
        rampartsAtlas = paint(128, 128, p => {
            for (let c = 0; c < 4; c++)
                for (let y = 0; y < 64; y++)
                    for (let x = 0; x < 64; x++) {
                        p.px(c % 2 * 64 + x, Math.floor(c / 2) * 64 + y, rampartsAtlasColor(c, x, y));
                    }
        }, null);
    return rampartsAtlas;
}
function rampartsMaterialPx(x, y, depth = 1) {
    const i = Math.floor(y / 16) * rampartsTerrainWidth + Math.floor(x / 16);
    const topDistance = (rampartsTopDistance[i] ?? 64) + y % 16;
    if (topDistance < 32)
        return rampartsAtlasColor(2, x % 64, topDistance);
    const rib = (x + 48) % 96;
    const color = rib < 16 ? rampartsAtlasColor(1, 24 + rib, y % 64) : rampartsAtlasColor(0, x % 64, y % 64);
    return depth >= 3 && color === RAMPARTS_ARMOR[4] ? RAMPARTS_ARMOR[3] : color;
}
function rampartsDeckPx(x, y, ly) {
    return ly === 0 ? RAMPARTS_ARMOR[6] : ly === 1 ? RAMPARTS_ARMOR[4] : null;
}
function rampartsGirderPx(x, y, lx, ly) {
    const B = RAMPARTS_BRONZE, q = x % 32;
    if (ly === 0)
        return RAMPARTS_ARMOR[6];
    if (ly === 1)
        return RAMPARTS_ARMOR[4];
    if (ly === 2 || ly === 13)
        return B[2];
    if (ly === 3 || ly === 15)
        return B[0];
    if (ly === 14)
        return B[3];
    if (q < 4 || q > 27)
        return q === 0 || q === 28 ? B[3] : B[1];
    const dy = ly - 4, a = Math.abs(q - (4 + dy * 2)), b = Math.abs(q - (27 - dy * 2));
    if (Math.min(a, b) <= 2)
        return Math.min(a, b) < 1 ? B[3] : B[1];
    if (q >= 13 && q <= 18 && ly >= 7 && ly <= 11)
        return q === 13 || ly === 7 ? B[3] : B[1];
    return null;
}
const RAMPARTS_TERRAIN = { wall: rampartsMaterialPx, top: rampartsDeckPx, alt: rampartsGirderPx, openAlt: true };
/** Match the approved palette lock at exposed edges; the loader caches each shade. */
function rampartsNearestTerrainColor(hex) {
    const rgb = (c) => parseInt(c.slice(1), 16), n = rgb(hex);
    let nearest = RAMPARTS_ARMOR[0], distance = Infinity;
    for (const color of [...RAMPARTS_ARMOR, ...RAMPARTS_BRONZE]) {
        const v = rgb(color);
        const d = ((n >> 16) - (v >> 16)) ** 2 + (((n >> 8) & 255) - ((v >> 8) & 255)) ** 2 + ((n & 255) - (v & 255)) ** 2;
        if (d < distance) {
            nearest = color;
            distance = d;
        }
    }
    return nearest;
}
function paintRampartsBackWalls(g, L) {
    const rear = makeCanvas(L.w * 16, L.h * 16), rg = rear.getContext('2d'), R = RAMPARTS_REAR;
    const rect = (c, x, y, w, h) => { rg.fillStyle = c; rg.fillRect(x, y, w, h); };
    const rooms = [...RAMPARTS_ROOMS, [L.bossRoomX, L.bossRoomY + 32, 256, 144]];
    for (const [x0, y0, w, h] of rooms) {
        rg.save();
        rg.beginPath();
        rg.rect(x0, y0, w, h);
        rg.clip();
        for (let y = y0; y < y0 + h; y += 64)
            for (let x = x0; x < x0 + w; x += 64) {
                rg.drawImage(rampartsAtlasCanvas(), 64, 64, 64, 64, x, y, 64, 64);
            }
        for (let x = x0; x < x0 + w; x += 128) {
            rect(R[0], x, y0, 10, h);
            rect(R[2], x + 2, y0, 2, h);
            for (let y = y0 + 12; y < y0 + h; y += 32) {
                rect(R[3], x + 1, y, 7, 2);
                rect(R[1], x + 1, y + 2, 7, 3);
            }
        }
        rect(R[0], x0, y0, w, 5);
        rect(R[2], x0, y0 + 5, w, 2);
        rect(R[0], x0, y0 + h - 5, w, 5);
        rg.restore();
    }
    g.save();
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(rear, 0, 0);
    g.restore();
}
