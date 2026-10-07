'use strict';
// Native fittings for the ImageGen review. Construction follows complete spans,
// so neither open braces nor deck joints are clipped at arbitrary tile cells.
const windBeamCache = {};
let windFanHousingCache;
function windBeamPx(x, y, width) {
    const S = WIND_STEEL, B = WIND_COPPER;
    if (y === 0)
        return S[6];
    if (y === 1)
        return S[4];
    if (y === 2)
        return S[2];
    if (y === 3 || y === 13 || y === 15)
        return S[0];
    if (y === 14)
        return S[4];
    if (x === 0 || x === width - 1)
        return S[0];
    if (x === 1)
        return S[5];
    if (x === width - 2)
        return S[2];
    if (x < 4 || x >= width - 4)
        return x === 2 && (y === 5 || y === 11) ? B[4] : S[2];
    const count = Math.max(1, Math.round(width / 32)), inside = width - 8;
    const bay = Math.min(count - 1, Math.floor((x - 4) * count / inside));
    const left = 4 + Math.floor(bay * inside / count), right = 4 + Math.floor((bay + 1) * inside / count) - 1;
    if (x === left || x === right)
        return S[2];
    if (x === left + 1)
        return S[4];
    const dx = x - left - 2, span = right - left - 4;
    if (dx < 0 || dx > span)
        return null;
    const rise = Math.round(dx * 8 / Math.max(1, span));
    if (x === Math.round((left + right) / 2) && y === 8)
        return B[4];
    if (y === 4 + rise || y === 12 - rise)
        return S[5];
    if (y === 5 + rise || y === 13 - rise)
        return S[2];
    return null;
}
function windBeamArt(width) {
    return windBeamCache[width] ||= paint(width, 16, p => {
        for (let y = 0; y < 16; y++)
            for (let x = 0; x < width; x++) {
                const c = windBeamPx(x, y, width);
                if (c)
                    p.px(x, y, c);
            }
    }, null);
}
/** A framed intake fan; only the generated circular rotor is retained. */
function windFanHousing() {
    return windFanHousingCache ||= paint(64, 64, p => {
        const R = WIND_REAR, B = WIND_COPPER, colors = windArtBank.pixels[12];
        p.r(2, 2, 60, 60, R[0]);
        p.r(3, 3, 58, 58, R[2]);
        p.hl(4, 3, 56, R[4]);
        p.vl(3, 4, 56, R[3]);
        p.hl(4, 60, 56, R[1]);
        p.vl(60, 4, 56, R[1]);
        for (const x of [7, 55])
            for (const y of [7, 55]) {
                p.r(x, y, 3, 3, R[0]);
                p.px(x, y, R[4]);
                p.px(x + 1, y + 1, B[2]);
            }
        for (let x = 20; x < 44; x += 4)
            p.r(x, 7, 2, 4, R[1]);
        p.circ(32, 32, 20, R[0]);
        p.circ(31, 31, 19, R[4]);
        p.circ(32, 32, 17, R[1]);
        p.circ(32, 32, 15, R[0]);
        for (let y = 0; y < 32; y++)
            for (let x = 0; x < 32; x++) {
                if ((x - 16) ** 2 + (y - 16) ** 2 > 14 ** 2)
                    continue;
                const c = colors[y * 32 + x];
                if (!c)
                    continue;
                const steel = WIND_STEEL.indexOf(c), copper = B.indexOf(c);
                p.px(x + 16, y + 16, copper >= 0 ? B[Math.max(1, Math.min(3, copper - 1))] : R[Math.max(0, Math.min(5, steel))]);
            }
        p.circ(32, 32, 3, R[1]);
        p.px(31, 30, R[5]);
        p.r(24, 54, 16, 4, R[1]);
        p.hl(25, 54, 14, R[3]);
    }, null);
}
function windDeckSocket(g, x, y, right) {
    const S = WIND_STEEL;
    // A coupler enters the taller wall; it ends the lower fascia deliberately.
    g.fillStyle = S[1];
    g.fillRect(x + (right ? 0 : -4), y, 4, 12);
    g.fillStyle = S[4];
    g.fillRect(x + (right ? 0 : -4), y, 4, 1);
    g.fillStyle = WIND_COPPER[3];
    g.fillRect(x + (right ? 1 : -2), y + 5, 1, 2);
    g.fillStyle = S[0];
    g.fillRect(x + (right ? 3 : -4), y + 1, 1, 11);
}
/** Finish each top/beam run before rear scenery is composited behind it. */
function windFinishTerrain(L) {
    const g = L.canvas.getContext('2d');
    const deck = (x, y) => tileAt2(L, x, y) === T_SOLID && y > 0 &&
        [T_EMPTY, T_ALT].includes(tileAt2(L, x, y - 1));
    for (const kind of ['deck', 'beam'])
        for (let y = 0; y < L.h; y++) {
            const matches = (x) => kind === 'deck' ? deck(x, y) : tileAt2(L, x, y) === T_ALT;
            for (let x = 0; x < L.w;) {
                if (!matches(x)) {
                    x++;
                    continue;
                }
                const first = x;
                while (x < L.w && matches(x))
                    x++;
                const X = first * 16, Y = y * 16, width = (x - first) * 16;
                if (kind === 'beam') {
                    g.clearRect(X, Y, width, 16);
                    g.drawImage(windBeamArt(width), X, Y);
                    continue;
                }
                g.drawImage(paint(width, 16, p => {
                    for (let ly = 0; ly < 16; ly++)
                        for (let lx = 0; lx < width; lx++) {
                            p.px(lx, ly, windDeckPx(X + lx, Y + ly, ly));
                        }
                }, null), X, Y);
                windEndCap(g, X, Y, false);
                windEndCap(g, X + width - 16, Y, true);
                if (first > 0 && tileAt2(L, first - 1, y) === T_SOLID)
                    windDeckSocket(g, X, Y, false);
                if (x < L.w && tileAt2(L, x, y) === T_SOLID)
                    windDeckSocket(g, X + width, Y, true);
            }
        }
}
