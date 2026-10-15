'use strict';
// Rear wall construction: scratch layer first, one destination-over composite behind terrain.
function baseBezel(g, box, ramp = BASE.trim) {
    const [x, y, w, h] = box;
    g.fillStyle = ramp.k;
    g.fillRect(x, y, w, h);
    g.fillStyle = ramp.b;
    g.fillRect(x + 1, y + 1, w - 2, h - 2);
    g.fillStyle = ramp.l;
    g.fillRect(x + 1, y + 1, w - 2, 1);
    g.fillRect(x + 1, y + 1, 1, h - 2);
    g.fillStyle = ramp.d;
    g.fillRect(x + w - 2, y + 2, 1, h - 3);
    g.fillRect(x + 2, y + h - 2, w - 3, 1);
}
function baseCeilingLamp() {
    return baseModule('lamp', 32, 12, p => {
        const T = BASE.trim, L = BASE.lamp;
        p.r(0, 0, 32, 10, T.k);
        p.r(1, 1, 30, 8, T.d);
        p.hl(1, 1, 30, T.b);
        p.r(4, 3, 24, 4, L.m);
        p.hl(4, 3, 24, L.l);
        p.hl(6, 4, 20, L.s);
        p.hl(4, 7, 24, L.d);
        p.r(3, 2, 2, 6, T.b);
        p.r(27, 2, 2, 6, T.b);
    });
}
// Palette-only trapezoid. The wall hue remains intact; checker occurs only at its two edges.
function baseLampLight(g, x, y) {
    const img = g.getImageData(x - 32, y, 64, 48), data = img.data;
    const ramp = [BASE.wall.k, BASE.wall.d, BASE.wall.b, BASE.wall.m, BASE.wall.l];
    const rgb = ramp.map(c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
    for (let yy = 0; yy < 48; yy++)
        for (let xx = 0; xx < 64; xx++) {
            const dist = Math.abs(xx - 31.5), half = 16 + yy / 3;
            if (dist > half || (dist > half - 2 && ((xx + yy) & 1)))
                continue;
            const i = (yy * 64 + xx) * 4, k = rgb.findIndex(c => c[0] === data[i] && c[1] === data[i + 1] && c[2] === data[i + 2]);
            if (k < 0)
                continue;
            const c = rgb[Math.min(k + 1, 4)];
            data[i] = c[0];
            data[i + 1] = c[1];
            data[i + 2] = c[2];
        }
    g.putImageData(img, x - 32, y);
}
function basePilaster(g, x, y, h) {
    const T = BASE.trim;
    const r = (c, dx, dy, w, hh) => { g.fillStyle = c; g.fillRect(x + dx, y + dy, w, hh); };
    r(T.k, 0, 0, 16, h);
    r(T.d, 2, 0, 12, h);
    r(T.b, 3, 0, 2, h);
    r(T.k, 12, 0, 2, h);
    for (let yy = 0; yy < h; yy += 32) {
        r(T.b, 1, yy, 14, 4);
        r(T.d, 2, yy + 4, 12, 2);
    }
}
function baseDoorFrame(g, x, floor, nurse = false) {
    const T = BASE.trim, W = BASE.wall, S = BASE.screen;
    baseBezel(g, [x - 12, floor - 56, 40, 56]);
    g.fillStyle = W.k;
    g.fillRect(x - 8, floor - 48, 32, 48);
    g.fillStyle = T.d;
    g.fillRect(x - 6, floor - 48, 28, 3);
    baseBezel(g, [x - 12, floor - 68, 40, 10]);
    if (!nurse) {
        g.fillStyle = S.d;
        g.fillRect(x + 24, floor - 35, 3, 8);
        g.fillStyle = S.l;
        g.fillRect(x + 24, floor - 34, 3, 3);
    }
}
function baseBand(g, band) {
    const [x, y, w, h] = band, R = BASE.wall, T = BASE.trim;
    // 32px quiet wainscot: dark upper rail cannot be mistaken for a walkable top.
    g.fillStyle = R.d;
    g.fillRect(x, y + h - 32, w, 32);
    g.fillStyle = T.k;
    g.fillRect(x, y + h - 32, w, 2);
    g.fillStyle = T.b;
    g.fillRect(x, y + h - 30, w, 1);
    for (let xx = x; xx < x + w; xx += 32) {
        g.fillStyle = R.k;
        g.fillRect(xx, y + h - 29, 1, 29);
    }
    g.fillStyle = R.k;
    g.fillRect(x, y, w, 8);
    g.fillStyle = R.d;
    g.fillRect(x, y + 8, w, 8);
    const frames = [...HUB_DOORS.map(d => ({ x: d.x0 + 16, floor: d.floorY })), { x: 1832, floor: 400 }];
    for (let xx = Math.ceil((x - 64) / 128) * 128 + 64; xx < x + w; xx += 128) {
        if (frames.some(d => Math.abs(xx + 8 - d.x) < 38 && d.floor === y + h))
            continue;
        // Monitor bays have their own frames, never a column behind a boss portrait.
        if (y === 256 && xx >= 1900)
            continue;
        basePilaster(g, xx, y, h);
    }
    for (let xx = Math.ceil(x / 128) * 128; xx < x + w; xx += 128) {
        if (xx - 16 < x || xx + 16 > x + w)
            continue;
        baseLampLight(g, xx, y + 16);
        g.drawImage(baseCeilingLamp(), xx - 16, y + 2);
    }
}
function paintBaseBackWalls(g, L) {
    const rear = makeCanvas(L.w * 16, L.h * 16), rg = rear.getContext('2d', { willReadFrequently: true });
    for (let y = 0; y < rear.height; y += 32)
        for (let x = 0; x < rear.width; x += 32) {
            const variant = Math.floor(hash2(Math.floor(x / 64), Math.floor(y / 224)) * 3);
            rg.drawImage(baseRearPanel(variant), x, y);
        }
    for (const band of [[16, 32, 496, 144], [896, 32, 512, 144], [16, 256, 496, 144], [896, 256, 512, 144],
        [1440, 256, 256, 144], [1728, 256, 640, 144], [1440, 32, 448, 144], [1888, 32, 384, 112]])
        baseBand(rg, band);
    basePilaster(rg, 528, 32, 368);
    basePilaster(rg, 864, 32, 368);
    baseLampLight(rg, 704, 48);
    rg.drawImage(baseCeilingLamp(), 688, 34);
    baseBezel(rg, [640, 40, 128, 80]);
    rg.drawImage(baseMapCanvas(), 644, 46);
    // Gallery banners and both continuous plinth courses end at the room's jambs.
    for (let x = 1536; x < 2272; x += 128) {
        const A = BASE.accent;
        rg.fillStyle = A.d;
        rg.fillRect(x, 52, 16, 42);
        rg.fillStyle = A.m;
        rg.fillRect(x + 2, 54, 12, 36);
        rg.fillStyle = A.l;
        rg.fillRect(x + 4, 58, 2, 24);
        rg.fillStyle = BASE.trim.d;
        rg.fillRect(x - 2, 50, 20, 3);
    }
    for (const [x, y, w] of [[1496, 168, 392], [1888, 136, 384]]) {
        rg.fillStyle = BASE.trim.d;
        rg.fillRect(x, y, w, 8);
        rg.fillStyle = BASE.trim.b;
        rg.fillRect(x, y + 2, w, 2);
    }
    // Nurse's facade is an unmarked inset, preserving the shared door silhouette.
    rg.fillStyle = BASE.wall.k;
    rg.fillRect(1808, 324, 48, 76);
    for (const d of HUB_DOORS)
        baseDoorFrame(rg, d.x0 + 8, d.floorY);
    baseDoorFrame(rg, 1824, 400, true);
    for (const [x, y, w, h] of BASE_WINDOWS) {
        baseBezel(rg, [x - 4, y - 4, w + 8, h + 8]);
        rg.clearRect(x, y, w, h);
        rg.fillStyle = BASE.trim.d;
        rg.fillRect(x + w / 2 - 2, y, 4, h);
    }
    g.save();
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(rear, 0, 0);
    g.restore();
    // Spire markings must sit on the solid spire, rather than being hidden behind it.
    g.drawImage(baseInsignia(), 680, 232);
    baseBezel(g, [652, 292, 104, 16]);
    for (const x of [688, 717]) {
        g.fillStyle = BASE.trim.d;
        g.fillRect(x, 182, 3, 164);
        g.fillStyle = BASE.trim.h;
        g.fillRect(x, 182, 1, 164);
        for (let y = 190; y < 346; y += 16) {
            g.fillStyle = BASE.screen.d;
            g.fillRect(x, y, 3, 5);
            g.fillStyle = BASE.screen.l;
            g.fillRect(x, y, 2, 2);
        }
    }
}
