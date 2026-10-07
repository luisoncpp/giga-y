'use strict';
// Sky Turbine terrain and ImageGen detail-bank construction.
const WIND_STEEL = ['#041024', '#0c2140', '#193660', '#2b4b76', '#456997', '#7394bb', '#c9daea'];
const WIND_COPPER = ['#251410', '#4c251a', '#774026', '#a86934', '#db9d48', '#fac368', '#ffdd9e'];
const WIND_REAR = ['#070f25', '#0d1834', '#162446', '#1e3058', '#2a3e6b', '#3f5078', '#5a6b90'];
const WIND_BEACON = ['#461c31', '#9d3648', '#ee7767'];
let windArtBank;
const windMutedModuleCache = {};
function windMutedModule(id, ramp) {
    const key = id + ':' + ramp.join();
    if (!windMutedModuleCache[key])
        windMutedModuleCache[key] = paint(32, 32, p => {
            const colors = windArtBank.pixels[id];
            for (let i = 0; i < colors.length; i++) {
                const c = colors[i];
                if (!c)
                    continue;
                const k = WIND_STEEL.indexOf(c), warm = WIND_COPPER.indexOf(c);
                p.px(i % 32, i >> 5, warm >= 0 ? WIND_COPPER[Math.min(2, warm)] : ramp[Math.max(0, Math.round(k * 5 / 6))]);
            }
        }, null);
    return windMutedModuleCache[key];
}
function loadWindArt() {
    if (windArtBank)
        return;
    const modules = [], pixels = [];
    for (let m = 0; m < 16; m++) {
        const colors = [];
        modules.push(paint(32, 32, p => {
            for (let y = 0; y < 32; y++)
                for (let x = 0; x < 32; x++) {
                    const raw = WIND_ATLAS_PALETTE[WIND_ATLAS_ROWS[(m >> 2) * 32 + y][(m % 4) * 32 + x]];
                    if (!raw) {
                        colors.push(null);
                        continue;
                    }
                    const n = parseInt(raw.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255, lum = (r * 3 + gg * 6 + b) / 10;
                    const key = lum < 18 ? 0 : lum < 30 ? 1 : lum < 47 ? 2 : lum < 65 ? 3 : lum < 88 ? 4 : lum < 124 ? 5 : 6;
                    const rear = m >= 8 && m < 12, warm = r > gg * 1.18 && gg > b * 1.04;
                    const ramp = rear ? WIND_REAR : warm ? WIND_COPPER : WIND_STEEL;
                    const color = ramp[rear ? Math.min(3, key) : key];
                    colors.push(color);
                    p.px(x, y, color);
                }
        }, null));
        pixels.push(colors);
    }
    // The generated bank carries lone off-colour pixels; fold each into its neighbours.
    for (let m = 0; m < 16; m++) {
        const colors = pixels[m], ctx = modules[m].getContext('2d');
        const at = (x, y) => x < 0 || y < 0 || x > 31 || y > 31 ? undefined : colors[y * 32 + x];
        const fixed = [];
        for (let y = 0; y < 32; y++)
            for (let x = 0; x < 32; x++) {
                const c = colors[y * 32 + x], n = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
                if (n.some(v => v === c))
                    continue;
                const votes = {};
                for (const v of n)
                    if (v)
                        votes[v] = (votes[v] || 0) + 1;
                const best = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
                if (best && votes[best] >= 3 && c)
                    fixed.push([x, y, best]);
            }
        for (const [x, y, v] of fixed) {
            colors[y * 32 + x] = v;
            ctx.fillStyle = v;
            ctx.fillRect(x, y, 1, 1);
        }
    }
    windArtBank = { modules, pixels };
}
/** Native 24x24 flanged pipe run (replaces the noisy generated pipe module). */
function windPipePx(x, y) {
    const S = WIND_STEEL, B = WIND_COPPER;
    if (y < 6 || y > 17)
        return null;
    const flange = (x >= 3 && x <= 5) || (x >= 18 && x <= 20);
    if (flange)
        return y === 6 || y === 17 ? S[0] : x === 3 ? S[5] : x === 5 ? S[1] : S[3];
    if (y <= 7 && y >= 6)
        return y === 6 ? S[0] : S[5];
    if (y === 17)
        return S[0];
    if (y === 16)
        return S[1];
    if (y === 11 && x === 12)
        return B[4];
    if (y >= 10 && y <= 12 && x >= 10 && x <= 14)
        return x === 10 ? B[3] : B[1];
    return y <= 9 ? S[4] : y <= 12 ? S[3] : S[2];
}
function windMaterialPx(x, y, depth = 1) {
    const S = WIND_STEEL, B = WIND_COPPER, cy = y & 63;
    if (cy < 8) { // cable tray is a material course, not an outline around every tile
        if (cy === 0)
            return S[1];
        if (cy === 1)
            return S[4];
        if (cy === 7)
            return S[0];
        if ((x & 31) === 16)
            return cy === 2 ? B[4] : B[2];
        return cy === 3 || cy === 5 ? B[2] : cy === 4 || cy === 6 ? B[0] : S[2];
    }
    const lower = cy >= 36, py = lower ? cy - 36 : cy - 8, gx = x + (lower ? 48 : 0), u = gx & 127;
    const start = u < 64 ? 0 : u < 96 ? 64 : 96, width = start === 0 ? 64 : 32, px = u - start;
    if (py === 27 || px === width - 1)
        return S[0];
    if (py === 0 || px === 0)
        return S[4];
    if (py === 26 || px === width - 2)
        return S[1];
    if ((px === 3 || px === width - 5) && (py === 3 || py === 23))
        return S[5];
    if ((px === 4 || px === width - 4) && (py === 4 || py === 24))
        return S[0];
    const course = (y >> 6) * 2 + (lower ? 1 : 0);
    const variant = Math.floor(hash2((gx - u + start) >> 4, course) * 7);
    // Give machinery breathing room: plain plates, pressed channels and grilles
    // are interleaved with the generated hatch, louvre and service-pipe details.
    if (variant >= 3 && variant <= 5) {
        const dx = px - Math.floor((width - 24) / 2), dy = py - 2;
        if (dx >= 0 && dx < 24 && dy >= 0 && dy < 24) {
            const id = variant === 3 ? 2 : variant === 4 ? 1 : 3;
            const c = variant === 5 ? windPipePx(dx, dy) : windArtBank.pixels[id][(dy + 4) * 32 + dx + 4];
            if (c)
                return depth >= 3 && c === S[3] ? S[2] : c;
        }
    }
    if (variant === 2 && px > 7 && px < width - 7 && py > 7 && py < 20)
        return py % 3 === 0 ? S[3] : S[0];
    if (variant === 6 && px === width - 9 && py > 4 && py < 23)
        return S[2];
    // A pressed channel is a different long-panel variant; no speckle/noise.
    if (width === 64 && px > 12 && px < 50 && (py === 8 || py === 9))
        return py === 8 ? S[1] : S[3];
    return depth >= 3 ? S[2] : S[3];
}
/** Native repeat swatch plus deck, truss, caps and remapped machinery. */
function windTilesetCanvas() {
    return paint(128, 128, p => {
        for (let y = 0; y < 64; y++)
            for (let x = 0; x < 128; x++)
                p.px(x, y, windMaterialPx(x, y));
        for (let y = 0; y < 16; y++)
            for (let x = 0; x < 128; x++) {
                const c = windDeckPx(x, 64 + y, y);
                if (c)
                    p.px(x, 64 + y, c);
                const truss = windGirderPx(x, 80 + y, x % 16, y);
                if (truss)
                    p.px(x, 80 + y, truss);
            }
        windEndCap(p.g, 0, 64, false);
        windEndCap(p.g, 112, 64, true);
        for (let i = 0; i < 4; i++)
            p.g.drawImage(windArtBank.modules[i], i * 32, 96);
    }, null);
}
function windDeckPx(x, _y, ly) {
    const S = WIND_STEEL, B = WIND_COPPER, u = x % 48;
    if (ly === 0)
        return S[6];
    if (ly === 1)
        return S[4];
    if (ly === 2)
        return u % 4 === 0 ? S[2] : S[5];
    if (ly === 3)
        return S[0];
    if (ly < 8)
        return u === 3 || u === 42 ? S[5] : ly === 4 ? S[4] : S[2];
    if (ly === 8)
        return S[0];
    if (ly === 9)
        return B[3];
    if (ly === 10)
        return u === 24 ? B[4] : B[1];
    if (ly === 11)
        return S[0];
    if (ly === 12)
        return B[0];
    if (ly === 13)
        return S[2];
    if (ly === 14)
        return S[1];
    if (ly === 15)
        return S[0];
    return null;
}
function windGirderPx(x, _y, _lx, ly) {
    return windBeamPx(x & 31, ly, 32);
}
function windEndCap(g, x, y, right) {
    const c = paint(6, 16, p => {
        const S = WIND_STEEL;
        p.r(0, 0, 6, 16, S[2]);
        p.hl(0, 0, 6, S[6]);
        p.vl(right ? 5 : 0, 1, 15, right ? S[0] : S[5]);
        p.hl(1, 3, 4, S[0]);
        p.r(2, 5, 2, 6, S[1]);
        p.px(2, 12, WIND_COPPER[4]);
        p.hl(0, 15, 6, S[0]);
    }, null);
    g.drawImage(c, x + (right ? 10 : 0), y);
}
let windLatticeCache;
/** Rear lattice column: 12 px wide, X-braced every 16 px between two posts. */
function windLattice() {
    return windLatticeCache ||= paint(12, 16, p => {
        const R = WIND_REAR;
        p.vl(0, 0, 16, R[1]);
        p.vl(1, 0, 16, R[3]);
        p.vl(10, 0, 16, R[0]);
        p.vl(11, 0, 16, R[1]);
        p.vl(9, 0, 16, R[2]);
        for (let i = 0; i < 8; i++) {
            p.px(2 + i, i * 2, R[3]);
            p.px(2 + i, i * 2 + 1, R[3]);
            p.px(9 - i, i * 2, R[2]);
            p.px(9 - i, i * 2 + 1, R[2]);
        }
        p.hl(1, 0, 10, R[3]);
        p.hl(1, 15, 10, R[0]);
    }, null);
}
/** One clean 58x58 rear-wall bay; variety comes from a few modules on a fixed rhythm. */
function windWallBay(kind) {
    return windWallBayCache[kind] ||= paint(64, 64, p => {
        const R = WIND_REAR, B = WIND_COPPER;
        p.r(3, 3, 58, 58, R[2]);
        p.hl(4, 3, 56, R[3]);
        p.vl(3, 4, 56, R[3]);
        p.hl(4, 60, 56, R[1]);
        p.vl(60, 4, 56, R[1]);
        p.hl(3, 61, 58, R[0]);
        p.hl(3, 62, 58, R[0]);
        for (const [x, y] of [[6, 6], [56, 6], [6, 56], [56, 56]]) {
            p.px(x, y, R[4]);
            p.px(x + 1, y + 1, R[0]);
        }
        if (kind === 1) { // pressed rib pair
            for (const x of [20, 42]) {
                p.vl(x, 10, 44, R[1]);
                p.vl(x + 1, 10, 44, R[3]);
            }
        }
        else if (kind === 2) { // louvre
            p.r(15, 17, 34, 28, R[0]);
            p.r(16, 18, 32, 26, R[1]);
            for (let y = 20; y < 43; y += 4) {
                p.hl(17, y, 30, R[2]);
                p.hl(17, y + 1, 30, R[0]);
            }
            p.hl(15, 17, 34, R[3]);
        }
        else if (kind === 3) { // service hatch
            p.r(18, 12, 28, 40, R[0]);
            p.r(19, 13, 26, 38, R[2]);
            p.hl(19, 13, 26, R[4]);
            p.vl(19, 13, 38, R[3]);
            p.vl(44, 14, 37, R[1]);
            p.hl(20, 50, 25, R[1]);
            p.r(39, 28, 2, 8, R[1]);
            p.px(39, 28, R[4]);
            for (const [x, y] of [[22, 16], [42, 16], [22, 47], [42, 47]])
                p.px(x, y, R[5]);
        }
        else if (kind === 4) { // conduit run with flanges
            p.r(0, 26, 64, 10, R[1]);
            p.hl(0, 26, 64, R[4]);
            p.hl(0, 27, 64, R[3]);
            p.hl(0, 35, 64, R[0]);
            for (const x of [10, 32, 54]) {
                p.r(x, 23, 4, 16, R[0]);
                p.vl(x + 1, 24, 14, R[4]);
                p.px(x + 2, 31, B[2]);
            }
        }
    }, null);
}
const windWallBayCache = [];
function windBackWall(g, rect) {
    const [x, y, w, h] = rect, R = WIND_REAR;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = R[1];
    g.fillRect(x, y, w, h);
    const kinds = [0, 0, 1, 1, 2, 3, 0, 4];
    for (let yy = y; yy < y + h; yy += 64)
        for (let xx = x; xx < x + w; xx += 64)
            g.drawImage(windWallBay(kinds[Math.floor(hash2(xx >> 4, yy >> 4) * kinds.length)]), xx, yy);
    for (let xx = x + 8; xx < x + w; xx += 192) {
        g.fillStyle = R[0];
        g.fillRect(xx - 2, y, 16, h);
        for (let yy = y; yy < y + h; yy += 16)
            g.drawImage(windLattice(), xx, yy);
    }
    for (let yy = y + 6; yy < y + h; yy += 96) {
        g.fillStyle = R[0];
        g.fillRect(x, yy, w, 7);
        g.fillStyle = R[3];
        g.fillRect(x, yy, w, 1);
        g.fillStyle = R[2];
        g.fillRect(x, yy + 3, w, 2);
    }
    g.restore();
}
