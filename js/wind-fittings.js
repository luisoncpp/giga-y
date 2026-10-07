'use strict';
// Native Sky Turbine fittings. Construction follows complete spans,
// so neither open braces nor deck joints are clipped at arbitrary tile cells.
const windBeamCache = {};
let windFanHousingCache;
function windBeamPx(x, y, width) {
    const S = WIND_STEEL, B = WIND_COPPER;
    // Top chord keeps the deck's bright tread; the bottom chord is a heavier lipped flange.
    if (y < 4)
        return y === 0 ? S[6] : y === 1 ? S[4] : y === 2 ? S[3] : S[0];
    if (y > 11)
        return y === 12 ? S[4] : y === 13 ? S[3] : y === 14 ? S[1] : S[0];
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
    // Vertical post at each bay edge with a copper rivet at mid height.
    const post = x <= left + 2 ? x - left : right - x;
    if (post <= 2) {
        if (post === 0 && x === left)
            return S[5];
        if (post === 0)
            return S[1];
        if (post === 1)
            return y === 8 ? B[4] : x < left + 3 && x === left + 1 ? S[4] : S[3];
        return S[2];
    }
    const dx = x - left - 3, span = right - left - 6;
    if (dx < 0 || dx > span)
        return null;
    // Warren zigzag: 45-degree web members (two lit rows plus a shadow row) meeting at gusset rivets on the chords.
    const u = dx % 16, k = 4 + (u < 8 ? u : 15 - u);
    if (u === 0 || u === 8) {
        if ((y === (u === 0 ? 4 : 11)))
            return B[4];
    }
    if (y >= 4 && y <= 11) {
        if (y === k)
            return S[5];
        if (y === k + 1)
            return S[4];
        if (y === k + 2)
            return S[1];
    }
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
        const R = WIND_REAR, B = WIND_COPPER;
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
        // Native four-blade rotor: clean polygons, lit on the upper-left edge of each blade.
        for (let i = 0; i < 4; i++) {
            const a = Math.PI / 4 + i * Math.PI / 2, cs = Math.cos(a), sn = Math.sin(a);
            const pt = (d, w) => [Math.round(32 + cs * d - sn * w), Math.round(32 + sn * d + cs * w)];
            tint(p, SH.poly([pt(4, -2), pt(13, -6), pt(14, -1), pt(14, 4), pt(5, 3)]), (xx, yy) => yy < 32 - 4 ? R[4] : xx < 32 ? R[3] : R[2]);
        }
        p.circ(32, 32, 5, R[0]);
        p.circ(32, 32, 4, B[1]);
        p.circ(31, 31, 3, B[2]);
        p.px(30, 30, B[4]);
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
