'use strict';
// Approved ImageGen terrain, composed at native dimensions with no decode/fetch.
let zenithAtlas;
function zenithAtlasColor(cell, x, y) {
    return ZENITH_ATLAS_PALETTE[ZENITH_ATLAS_ROWS[(cell >> 2) * 32 + y][(cell % 4) * 32 + x]] || null;
}
function zenithAtlasCanvas() {
    if (!zenithAtlas)
        zenithAtlas = paint(128, 128, p => {
            for (let y = 0; y < 128; y++)
                for (let x = 0; x < 128; x++) {
                    const c = ZENITH_ATLAS_PALETTE[ZENITH_ATLAS_ROWS[y][x]];
                    if (c)
                        p.px(x, y, c);
                }
        }, null);
    return zenithAtlas;
}
function zenithMaterialPx(x, y, depth = 1) {
    const S = ZENITH_STEEL, band = y % 64;
    if (band < 8) {
        if (band === 0)
            return S[4];
        if (band === 1 || band === 7)
            return S[0];
        if ((x % 32 === 5 || x % 32 === 6) && (band === 3 || band === 4))
            return band === 3 ? S[5] : S[1];
        return band === 6 ? S[1] : S[3];
    }
    const course = Math.floor(y / 64) * 2 + (band >= 36 ? 1 : 0), py = (band - 8) % 28;
    const shifted = x + (course % 2) * 32, panel = Math.floor(shifted / 64), px = shifted % 64;
    if (py === 0 || px === 0)
        return S[0];
    if (py === 1 || px === 1)
        return S[4];
    if (py >= 26 || px >= 62)
        return S[1];
    if ((px === 4 || px === 59) && (py === 4 || py === 23))
        return S[5];
    const variant = Math.floor(hash2(panel, course) * 6);
    if (variant > 1 && px >= 23 && px < 43 && py >= 5 && py < 23) {
        const c = zenithAtlasColor(Math.min(3, variant - 2), 5 + px - 23, 6 + py - 5);
        if (c)
            return depth >= 3 && c === S[3] ? S[2] : c;
    }
    return depth >= 3 ? S[2] : S[3];
}
function zenithDeckPx(x, y, ly) {
    const S = ZENITH_STEEL;
    return ly === 0 ? S[6] : ly === 1 ? S[5] : ly === 2 ? (x % 8 < 2 ? ZENITH_LAMP[1] : ZENITH_LAMP[2]) : ly === 3 ? S[3] : ly === 4 ? S[0] : null;
}
function zenithGirderPx(x, y, lx, ly) {
    const R = ZENITH_TRUSS, q = x % 32;
    if (ly === 0)
        return R[4];
    if (ly === 1)
        return R[3];
    if (ly === 2 || ly === 14)
        return R[2];
    if (ly === 3 || ly === 15)
        return R[0];
    if (q < 2 || q >= 30)
        return q === 0 ? R[3] : R[1];
    const dy = ly - 4, brace = Math.abs(q - (3 + dy * 2)) <= 1 || Math.abs(q - (28 - dy * 2)) <= 1;
    return brace ? (q % 2 ? R[2] : R[3]) : null;
}
// Interior rooms in tile rects: the Command Halls, the drop hall, the crosswind gallery, the Undercroft with its pits, the Spire and the lantern loft.
const ZENITH_INTERIORS = [[46, 11, 104, 5], [150, 11, 12, 13], [162, 16, 8, 2], [46, 19, 104, 8], [24, 7, 20, 18], [30, 1, 4, 2]];
function paintZenithBackWalls(g, L) {
    const rear = makeCanvas(L.w * 16, L.h * 16), rg = rear.getContext('2d'), R = ZENITH_WALL;
    const rect = (c, x, y, w, h) => { rg.fillStyle = c; rg.fillRect(x, y, w, h); };
    // Interior rooms only (art does not install collision). The Crown, the sunken court, the G1 dip and the throne forecourt are exterior.
    for (const [c0, r0, cw, rh] of ZENITH_INTERIORS) {
        const x0 = c0 * 16, y0 = r0 * 16, w = cw * 16, h = rh * 16;
        rg.save();
        rg.beginPath();
        rg.rect(x0, y0, w, h);
        rg.clip();
        for (let y = y0; y < y0 + h; y += 32)
            for (let x = x0; x < x0 + w; x += 32) {
                const cell = 12 + Math.floor(hash2(Math.floor(x / 32), Math.floor(y / 32)) * 3);
                rg.drawImage(zenithAtlasCanvas(), (cell % 4) * 32, 96, 32, 32, x, y, 32, 32);
            }
        for (let x = x0; x < x0 + w; x += 128) {
            rect(R[0], x, y0, 12, h);
            rect(R[2], x + 3, y0, 3, h);
            for (let y = y0 + 12; y < y0 + h; y += 32) {
                rect(R[3], x + 1, y, 8, 2);
                rect(R[1], x + 1, y + 2, 8, 3);
            }
        }
        rect(R[0], x0, y0, w, 6);
        rect(R[2], x0, y0 + 6, w, 2);
        rect(R[0], x0, y0 + h - 6, w, 6);
        rect(R[1], x0, y0, 6, h);
        rect(R[1], x0 + w - 6, y0, 6, h);
        rg.restore();
    }
    g.save();
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(rear, 0, 0);
    g.restore();
}
/** Representative native export for the art inspector, not an exhaustive bank. */
function zenithTerrainSwatch() {
    return paint(128, 128, p => {
        for (let y = 0; y < 128; y++)
            for (let x = 0; x < 128; x++) {
                const color = y < 64 ? zenithMaterialPx(x, y) : y < 80 ? zenithDeckPx(x, y, y - 64) || zenithMaterialPx(x, y) : y < 96 ? zenithGirderPx(x, y, x % 16, y - 80) : zenithAtlasColor(12 + Math.floor(x / 32), x % 32, y - 96);
                if (color)
                    p.px(x, y, color);
            }
    }, null);
}
