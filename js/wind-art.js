'use strict';
// Sky Turbine art proposal. Loaded by the isolated inspector only, pending review.
const WIND_STEEL = ['#100e19', '#241e2e', '#3b3043', '#514156', '#70606d', '#9c8991', '#ded0c6'];
const WIND_COPPER = ['#201715', '#422b24', '#674636', '#916b4b', '#c09963', '#e1bd81', '#f2d9ab'];
const WIND_REAR = ['#0e121e', '#161c2b', '#212a3b', '#2c374a', '#3a475b', '#4e5869', '#6a7380'];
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
async function loadWindArt() {
    if (windArtBank)
        return;
    const image = new Image();
    image.src = 'assets/sky-turbine-v3/atlas.png';
    await image.decode();
    const c = makeCanvas(128, 128), g = c.getContext('2d');
    g.drawImage(image, 0, 0);
    const data = g.getImageData(0, 0, 128, 128).data, modules = [], pixels = [];
    for (let m = 0; m < 16; m++) {
        const colors = [];
        modules.push(paint(32, 32, p => {
            for (let y = 0; y < 32; y++)
                for (let x = 0; x < 32; x++) {
                    const i = (((m >> 2) * 32 + y) * 128 + (m % 4) * 32 + x) * 4;
                    if (data[i + 3] === 0) {
                        colors.push(null);
                        continue;
                    }
                    const r = data[i], gg = data[i + 1], b = data[i + 2], lum = (r * 3 + gg * 6 + b) / 10;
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
    windArtBank = { modules, pixels };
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
            const c = windArtBank.pixels[id][(dy + 4) * 32 + dx + 4];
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
function windBackWall(g, rect) {
    const [x, y, w, h] = rect, R = WIND_REAR;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = R[1];
    g.fillRect(x, y, w, h);
    for (let yy = y; yy < y + h; yy += 64)
        for (let xx = x; xx < x + w; xx += 64) {
            g.fillStyle = R[2];
            g.fillRect(xx + 3, yy + 3, 58, 58);
            g.fillStyle = R[0];
            g.fillRect(xx + 3, yy + 61, 58, 2);
            const id = 8 + Math.floor(hash2(xx >> 4, yy >> 4) * 3);
            g.drawImage(windArtBank.modules[id], xx + 16, yy + 18);
            g.fillStyle = R[3];
            g.fillRect(xx + 4, yy + 3, 56, 1);
        }
    for (let xx = x + 8; xx < x + w; xx += 192) {
        g.fillStyle = R[0];
        g.fillRect(xx, y, 12, h);
        g.fillStyle = R[3];
        g.fillRect(xx + 2, y, 2, h);
        g.fillStyle = R[2];
        g.fillRect(xx + 6, y, 4, h);
        for (let yy = y + 8; yy < y + h; yy += 32)
            g.drawImage(windArtBank.modules[11], xx - 10, yy);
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
