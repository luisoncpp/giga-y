'use strict';
// Sky Turbine's native art follows the real room boundaries, including the concealed Mooring Well.
const windInteriors = [
    [44, 35, 2, 4], [46, 26, 40, 13], [60, 18, 10, 8], [86, 28, 2, 4], // tower doorway, Intake Hall, stack, east doorway
    [88, 33, 52, 6], // gallery terrace under the balcony slab
    [140, 28, 2, 4], [142, 23, 7, 9], [149, 20, 25, 12], [149, 7, 20, 13], [169, 7, 7, 4], // Turbine Core
    [194, 20, 2, 16], [196, 23, 26, 5], [203, 28, 3, 2], [210, 28, 3, 2], // Mooring Well below the deck, ballast tunnel and dips
];
const windInside = (col, row) => windInteriors.some(([x, y, w, h]) => col >= x && col < x + w && row >= y && row < y + h);
function windRearRamp() {
    return { k: WIND_REAR[0], d: WIND_REAR[1], m: WIND_REAR[2], l: WIND_REAR[3], h: WIND_REAR[4] };
}
function paintWindDetails(g, L) {
    const R = windRearRamp(), PW = L.w * 16, PH = L.h * 16;
    windFinishTerrain(L);
    const back = makeCanvas(PW, PH), b = back.getContext('2d');
    for (const [x, y, w, h] of windInteriors)
        windBackWall(b, [x * 16, y * 16, w * 16, h * 16]);
    for (const [x, y] of [[49 * 16, 30 * 16], [60 * 16, 35 * 16], [148 * 16, 25 * 16], [164 * 16, 14 * 16]]) {
        b.drawImage(windFanHousing(), x - 16, y - 16);
        b.fillStyle = R.m;
        b.fillRect(x + 14, y + 48, 4, 32);
    }
    const post = paint(40, 52, p => {
        const R = WIND_NEAR;
        p.r(4, 11, 7, 41, R[2]);
        p.vl(4, 11, 41, R[4]);
        p.vl(10, 11, 41, R[0]);
        p.hl(1, 50, 14, R[0]);
        p.hl(1, 49, 14, R[3]);
        for (let y = 17; y < 49; y += 8)
            p.hl(3, y, 9, R[1]);
        windSock(p, 8, 17);
    }, null);
    for (const [x, y] of [[10 * 16, 39 * 16], [37 * 16, 39 * 16], [97 * 16, 32 * 16], [196 * 16, 18 * 16], [228 * 16, 18 * 16]])
        b.drawImage(post, x, y - 52);
    // Rear furniture cannot paint across the walkable lip or platform end caps.
    g.save();
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(back, 0, 0);
    g.restore();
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
