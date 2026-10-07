'use strict';
// Sky Turbine rooms on the fallback `wind` theme. Everything carved indoors paints a back wall so the
// hall, the core, the dry shaft and the ballast tunnel do not show the sky through the terrain (the
// Mooring Well must not give itself away). The proposed ImageGen v3 art (wind-art.ts and friends)
// stays in the isolated inspector until it is approved; this file only needs the theme's own palette.
const windInteriors = [
    [44, 35, 2, 4], [46, 26, 40, 13], [60, 18, 10, 8], [86, 28, 2, 4], // tower doorway, Intake Hall, stack, east doorway
    [88, 33, 52, 6], // gallery terrace under the balcony slab
    [140, 28, 2, 4], [142, 23, 7, 9], [149, 20, 25, 12], [149, 7, 20, 13], [169, 7, 7, 4], // Turbine Core
    [194, 20, 2, 16], [196, 23, 26, 5], [203, 28, 3, 2], [210, 28, 3, 2], // Mooring Well below the deck, ballast tunnel and dips
];
const windInside = (col, row) => windInteriors.some(([x, y, w, h]) => col >= x && col < x + w && row >= y && row < y + h);
function windRearRamp() {
    const base = EXPANSION_THEMES.wind.base;
    return { k: shade(base, .26), d: shade(base, .38), m: shade(base, .5), l: shade(base, .68), h: shade(base, .92) };
}
// 32 px rear panels: bevelled seams, corner bolts and an occasional louvre, all drawn from the ramp.
function windRearPx(x, y, R) {
    const px = x & 31, py = y & 31, h = hash2(x >> 5, y >> 5);
    if (px === 31 || py === 31)
        return R.k;
    if (px === 0 || py === 0)
        return R.l;
    if (px === 30 || py === 30)
        return R.d;
    if ((px === 3 || px === 27) && (py === 3 || py === 27))
        return R.h;
    if (h < 0.25 && px > 8 && px < 23 && py > 9 && py < 22)
        return py % 3 === 0 ? R.d : R.k;
    return R.m;
}
function paintWindDetails(g, L) {
    const R = windRearRamp(), PW = L.w * 16, PH = L.h * 16;
    const open = (col, row) => tileAt2(L, col, row) === T_EMPTY;
    const solid = (col, row) => isSolidT(tileAt2(L, col, row));
    const back = makeCanvas(PW, PH), b = back.getContext('2d');
    const img = b.createImageData(PW, PH), px = new Uint32Array(img.data.buffer), cache = new Map();
    const rgba = (hex) => {
        let v = cache.get(hex);
        if (v === undefined) {
            const n = parseInt(hex.slice(1), 16);
            v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
            cache.set(hex, v);
        }
        return v;
    };
    for (const [x0, y0, w, h] of windInteriors)
        for (let row = y0; row < y0 + h; row++)
            for (let col = x0; col < x0 + w; col++) {
                if (!open(col, row))
                    continue;
                const ceiling = solid(col, row - 1), wall = solid(col - 1, row);
                for (let ly = 0; ly < 16; ly++)
                    for (let lx = 0; lx < 16; lx++) {
                        const X = col * 16 + lx, Y = row * 16 + ly;
                        // terrain casts a short dithered shadow down and to the right
                        const shadow = (ceiling && ly < 3 || wall && lx < 2) && ((lx + ly) & 1) === 0;
                        px[Y * PW + X] = rgba(shadow ? R.k : windRearPx(X, Y, R));
                    }
            }
    b.putImageData(img, 0, 0);
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(back, 0, 0);
    g.globalCompositeOperation = 'source-over';
    paintMooringWellClue(g, R);
}
// The Mooring Well shows no shredder grate: maintenance rungs run down its east wall and an amber
// cargo lamp hangs just inside the camera's view from the deck (the plan's clue for the Boots tunnel).
function paintMooringWellClue(g, R) {
    const fill = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const wallX = 195 * 16 + 9;
    fill(R.d, wallX, 18 * 16, 1, 4 * 16);
    for (let y = 18 * 16 + 4; y < 22 * 16; y += 6) {
        fill(R.k, wallX - 1, y + 1, 7, 1);
        fill(R.h, wallX - 1, y, 7, 1);
    }
    const lx = 194 * 16 + 5, ly = 19 * 16 + 5;
    fill(R.k, 194 * 16, ly - 3, lx - 194 * 16, 2);
    fill(R.h, 194 * 16, ly - 3, lx - 194 * 16, 1); // bracket arm from the west wall
    fill(R.k, lx - 1, ly - 1, 8, 10);
    fill(R.m, lx, ly, 6, 8);
    fill('#a05a1c', lx + 1, ly + 1, 4, 5);
    fill('#ffb040', lx + 1, ly + 1, 4, 4);
    fill('#ffe090', lx + 2, ly + 2, 2, 2);
    for (const [x, y] of [[lx - 3, ly + 4], [lx + 8, ly + 4], [lx + 2, ly + 10], [lx + 2, ly - 3]])
        fill('#a05a1c', x, y, 1, 1);
}
