'use strict';
// Native hangar construction and a checkerboard-guided aircraft, beyond the glass.
// Only strip rows 48-128 ever show through the windows; the mid floor covers far rows from 102.
const BASE_HANGAR = {
    far: { k: '#070d1a', d: '#0e1a2a', b: '#162536', m: '#1f3142', l: '#2a4052', h: '#3a5568', g: '#173a48', gl: '#2a5e6c', e: '#9cbcc4' },
    steel: { k: '#101b29', d: '#203044', b: '#32485b', l: '#4a6273', h: '#617b88', s: '#7b91a0' },
    hull: { d: '#1c303a', b: '#304b54', l: '#45636a', h: '#5b7980' },
    glass: { d: '#102a37', m: '#285361', l: '#4a8490' },
    marking: { badge: '#8b9386', d: '#80623b', l: '#ac8952' },
};
const BASE_HANGAR_DIGITS = {
    '0': ['###', '#.#', '#.#', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'],
};
function baseFarDigits(p, x, y, text) {
    [...text].forEach((ch, i) => BASE_HANGAR_DIGITS[ch].forEach((row, j) => [...row].forEach((v, k) => {
        if (v === '#')
            p.r(x + i * 16 + k * 2, y + j * 2, 2, 2, BASE_HANGAR.far.l);
    })));
}
// Roof truss: chords lit on top, alternating Warren diagonals and a vertical every 16 px.
function baseFarTruss(p) {
    const F = BASE_HANGAR.far;
    p.r(0, 36, 512, 8, F.d);
    for (let x = 0; x < 512; x += 16)
        p.vl(x, 36, 8, F.k);
    p.hl(0, 44, 512, F.l);
    p.hl(0, 45, 512, F.m);
    p.hl(0, 46, 512, F.d);
    p.hl(0, 53, 512, F.l);
    p.hl(0, 54, 512, F.m);
    p.hl(0, 55, 512, F.d);
    for (let x = 0; x < 512; x += 16) {
        p.vl(x, 47, 6, F.b);
        for (let d = 0; d < 12; d++) {
            const y = (x >> 4) & 1 ? 47 + (d >> 1) : 52 - (d >> 1);
            p.px(x + 2 + d, y, F.m);
            p.px(x + 2 + d, y + 1, F.d);
        }
    }
}
function baseFarLamp(p, x) {
    const F = BASE_HANGAR.far;
    p.vl(x + 3, 56, 2, F.d);
    p.hl(x, 58, 7, F.m);
    p.px(x, 58, F.l);
    p.hl(x - 1, 59, 9, F.b);
    p.hl(x + 1, 60, 5, F.e);
}
// Box column with stiffener plates, a teal status lamp and knee braces into the truss.
function baseFarColumn(p, x) {
    const F = BASE_HANGAR.far;
    p.r(x, 56, 10, 42, F.m);
    p.vl(x, 56, 42, F.h);
    p.vl(x + 8, 56, 42, F.d);
    p.vl(x + 9, 56, 42, F.k);
    for (let y = 64; y < 96; y += 16) {
        p.hl(x + 1, y, 7, F.l);
        p.hl(x + 1, y + 1, 7, F.d);
    }
    p.r(x + 3, 68, 3, 2, F.gl);
    p.r(x - 2, 94, 14, 4, F.b);
    p.hl(x - 2, 94, 14, F.l);
    for (let d = 0; d < 12; d++) {
        p.px(x + 10 + d, 67 - d, F.m);
        p.px(x + 10 + d, 68 - d, F.d);
        p.px(x - 1 - d, 67 - d, F.b);
        p.px(x - 1 - d, 68 - d, F.d);
    }
}
// Sliding blast door: ribbed leaves, a plain rail band carrying the painted bay number, viewports.
function baseFarDoor(p, x, number) {
    const F = BASE_HANGAR.far;
    p.r(x + 6, 58, 106, 4, F.m);
    p.hl(x + 6, 58, 106, F.l);
    p.hl(x + 6, 61, 106, F.d);
    p.r(x + 6, 62, 3, 32, F.m);
    p.vl(x + 6, 62, 32, F.l);
    p.r(x + 109, 62, 3, 32, F.d);
    p.r(x + 9, 62, 100, 32, F.b);
    for (let rx = x + 12; rx < x + 108; rx += 6)
        if (rx < x + 56 || rx > x + 61) {
            p.vl(rx, 63, 10, F.m);
            p.vl(rx + 1, 63, 10, F.d);
            p.vl(rx, 87, 6, F.m);
            p.vl(rx + 1, 87, 6, F.d);
        }
    p.hl(x + 9, 73, 100, F.m);
    p.hl(x + 9, 85, 100, F.d);
    p.hl(x + 9, 86, 100, F.k);
    p.hl(x + 9, 93, 100, F.d);
    baseFarDigits(p, x + 47, 75, number);
    p.vl(x + 58, 62, 32, F.k);
    p.vl(x + 59, 62, 32, F.m);
    for (const vx of [x + 22, x + 84]) {
        p.r(vx, 65, 12, 5, F.k);
        p.r(vx + 1, 66, 10, 3, F.g);
        p.hl(vx + 1, 66, 10, F.gl);
    }
}
// Control gallery with a lit window run, catwalk, stair and a roll-up workshop shutter.
function baseFarGallery(p, x) {
    const F = BASE_HANGAR.far;
    p.r(x + 8, 59, 100, 18, F.m);
    p.hl(x + 8, 59, 100, F.l);
    p.vl(x + 8, 59, 18, F.l);
    p.hl(x + 8, 76, 100, F.d);
    for (let i = 0; i < 5; i++) {
        const wx = x + 12 + i * 19;
        p.r(wx, 62, 16, 10, F.k);
        p.r(wx + 1, 63, 14, 8, F.g);
        p.hl(wx + 1, 63, 14, F.gl);
        p.vl(wx + 1, 63, 8, F.gl);
        if (i === 1 || i === 3) {
            p.r(wx + 6, 67, 4, 4, F.b);
            p.r(wx + 7, 65, 2, 2, F.b);
        }
    }
    p.r(x + 4, 77, 108, 3, F.b);
    p.hl(x + 4, 77, 108, F.l);
    p.hl(x + 4, 79, 108, F.d);
    for (const sx of [x + 16, x + 60]) {
        p.r(sx, 80, 3, 14, F.b);
        p.vl(sx, 80, 14, F.l);
        p.vl(sx + 2, 80, 14, F.d);
    }
    for (let s = 0; s < 7; s++) {
        p.hl(x + 104 - s * 2, 81 + s * 2, 4, F.m);
        p.hl(x + 104 - s * 2, 82 + s * 2, 4, F.d);
    }
    for (let d = 0; d < 16; d++)
        p.px(x + 108 - d, 73 + d, F.b);
    p.r(x + 24, 82, 32, 12, F.d);
    for (let y = 83; y < 93; y += 3) {
        p.hl(x + 25, y, 30, F.m);
        p.hl(x + 25, y + 1, 30, F.b);
    }
    p.r(x + 58, 85, 2, 2, F.gl);
}
// Pallet racks: lit uprights, beam pairs and crates sized deterministically.
function baseFarRacks(p, x) {
    const F = BASE_HANGAR.far;
    for (let s = 0; s < 3; s++)
        for (const [shelf, top] of [[0, 72], [1, 84], [2, 94]]) {
            let cx = x + 16 + s * 32;
            while (cx < x + 42 + s * 32) {
                const r = hash2(cx, shelf), w = 6 + (r * 7 | 0), h = 5 + (hash2(shelf, cx) * 4 | 0);
                if (cx + w > x + 44 + s * 32)
                    break;
                if (r > 0.18) {
                    p.r(cx, top - h, w, h, F.b);
                    p.hl(cx, top - h, w, F.l);
                    p.vl(cx, top - h, h, F.l);
                    p.vl(cx + w - 1, top - h, h, F.d);
                    p.hl(cx + 1, top - h + (h >> 1), w - 2, F.m);
                }
                cx += w + 1;
            }
        }
    for (const [y] of [[60], [72], [84]]) {
        p.hl(x + 12, y, 104, F.l);
        p.hl(x + 12, y + 1, 104, F.d);
    }
    for (let s = 0; s < 4; s++) {
        const ux = x + 12 + s * 33;
        p.r(ux, 60, 3, 34, F.m);
        p.vl(ux, 60, 34, F.l);
        p.vl(ux + 2, 60, 34, F.d);
    }
}
// Far wall lamps light the wall below them by palette remap only, checkered at the edges.
function baseFarLampLight(g, x) {
    const F = BASE_HANGAR.far, img = g.getImageData(x - 28, 61, 64, 33), data = img.data;
    const rgb = [F.k, F.d, F.b, F.m, F.l, F.h].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    for (let yy = 0; yy < 33; yy++)
        for (let xx = 0; xx < 64; xx++) {
            const dist = Math.abs(xx - 31.5), half = 5 + yy * 0.55;
            if (dist > half || (dist > half - 2 && ((xx + yy) & 1)))
                continue;
            const i = (yy * 64 + xx) * 4, k = rgb.findIndex(c => c[0] === data[i] && c[1] === data[i + 1] && c[2] === data[i + 2]);
            if (k < 0)
                continue;
            const c = rgb[Math.min(k + 1, 5)];
            data[i] = c[0];
            data[i + 1] = c[1];
            data[i + 2] = c[2];
        }
    g.putImageData(img, x - 28, 61);
}
function baseHangarFar(p) {
    const F = BASE_HANGAR.far;
    p.r(0, 0, 512, 224, F.k);
    baseFarDoor(p, 0, '07');
    baseFarGallery(p, 128);
    baseFarDoor(p, 256, '08');
    baseFarRacks(p, 384);
    p.r(0, 94, 512, 8, F.d);
    p.hl(0, 94, 512, F.m);
    p.hl(0, 95, 512, F.l);
    for (let x = 0; x < 512; x += 128)
        baseFarColumn(p, x);
    for (let x = 32; x < 512; x += 64)
        baseFarLampLight(p.g, x + 3);
    baseFarTruss(p);
    for (let x = 32; x < 512; x += 64)
        baseFarLamp(p, x);
}
// Both parking bays share the same interceptor fleet. Native pixels are padded, never scaled.
function baseHangarPlanePalette() {
    const T = BASE_HANGAR.steel, H = BASE_HANGAR.hull, G = BASE_HANGAR.glass, M = BASE_HANGAR.marking;
    return { '0': T.k, '1': T.d, '2': T.b, '3': T.l, '4': T.h, '5': H.d, '6': H.b, '7': H.l,
        '8': H.h, '9': G.d, a: G.m, b: G.l, c: M.badge, d: M.d, e: M.l, f: T.s };
}
function baseHangarShuttle() {
    return baseModule('hangar-shuttle', 164, 64, p => p.map(BASE_PLANE_ROWS, 4, 8, baseHangarPlanePalette()));
}
function baseHangarCarrier() {
    return baseModule('hangar-carrier', 184, 64, p => p.map(BASE_PLANE_ROWS, 14, 8, baseHangarPlanePalette()));
}
// Turbofan profile: cowl lip, ringed body, tapering exhaust cone and nozzle petals.
function baseHangarEngine(p, x0, cy) {
    const T = BASE_HANGAR.steel, H = BASE_HANGAR.hull, G = BASE_HANGAR.glass;
    for (let x = 0; x < 55; x++) {
        const r = x < 6 ? 8 : x < 41 ? 7 : x < 49 ? 7 - ((x - 40) >> 1) : 3;
        const shades = x >= 49 ? [T.b, T.d, T.d, T.k] : [H.h, H.l, H.b, H.b, H.d, T.k];
        for (let y = -r; y <= r; y++)
            p.px(x0 + x, cy + y, shades[Math.min(shades.length - 1, ((y + r) * shades.length / (2 * r + 1)) | 0)]);
    }
    p.vl(x0, cy - 7, 15, T.h);
    p.vl(x0 + 1, cy - 6, 13, G.d);
    p.vl(x0 + 5, cy - 8, 17, T.k);
    for (let x = x0 + 12; x < x0 + 40; x += 7) {
        p.vl(x, cy - 6, 13, H.d);
        p.vl(x + 1, cy - 6, 13, H.h);
    }
    for (let x = x0 + 50; x < x0 + 55; x += 2)
        p.vl(x, cy - 2, 5, T.l);
}
// Engine slung from the overhead crane on twin cables, resting in its transport dolly.
function baseHangarHoist() {
    return baseModule('hangar-hoist', 60, 106, p => {
        const T = BASE_HANGAR.steel, H = BASE_HANGAR.hull, G = BASE_HANGAR.glass;
        p.vl(27, 0, 60, T.b);
        p.vl(28, 0, 60, T.k);
        p.vl(32, 0, 60, T.b);
        p.vl(33, 0, 60, T.k);
        p.r(24, 60, 13, 9, T.d);
        p.hl(24, 60, 13, T.l);
        p.vl(24, 60, 9, T.l);
        p.vl(36, 60, 9, T.k);
        p.r(29, 63, 3, 3, T.h);
        p.r(29, 69, 3, 3, T.b);
        p.px(28, 72, T.b);
        p.px(32, 72, T.l);
        p.hl(29, 73, 3, T.b);
        p.r(6, 74, 48, 2, T.b);
        p.hl(6, 74, 48, T.l);
        for (const sx of [10, 44]) {
            p.vl(sx, 76, 4, T.d);
            p.vl(sx + 1, 76, 4, T.b);
        }
        baseHangarEngine(p, 3, 87);
        p.r(4, 96, 52, 3, T.b);
        p.hl(4, 96, 52, T.l);
        p.hl(4, 98, 52, T.d);
        for (const cx of [12, 42]) {
            p.r(cx, 93, 6, 3, T.d);
            p.hl(cx, 93, 6, T.l);
        }
        for (const wx of [6, 22, 34, 49]) {
            p.r(wx, 100, 5, 5, T.k);
            p.r(wx + 1, 101, 3, 3, T.d);
            p.px(wx + 2, 102, T.h);
        }
        for (let d = 0; d < 4; d++)
            p.px(3 - d, 99 + d, T.b);
    });
}
// Ground power cart; its cable runs along the deck to the parked interceptor.
function baseHangarPowerCart() {
    return baseModule('hangar-power', 30, 22, p => {
        const T = BASE_HANGAR.steel, G = BASE_HANGAR.glass, M = BASE_HANGAR.marking;
        p.r(7, 0, 10, 3, T.d);
        p.hl(7, 0, 10, T.b);
        p.r(0, 3, 26, 14, T.b);
        p.hl(0, 3, 26, T.l);
        p.vl(0, 3, 14, T.l);
        p.vl(25, 3, 14, T.d);
        p.hl(0, 16, 26, T.d);
        p.r(3, 6, 9, 6, T.k);
        p.r(4, 7, 7, 4, G.d);
        p.hl(4, 7, 4, G.m);
        p.px(9, 9, G.l);
        for (let y = 6; y < 14; y += 2)
            p.hl(15, y, 8, T.k);
        p.r(3, 13, 6, 2, M.badge);
        for (const wx of [2, 19]) {
            p.r(wx, 17, 5, 5, T.k);
            p.r(wx + 1, 18, 3, 3, T.d);
            p.px(wx + 2, 19, T.h);
        }
        for (let d = 0; d < 4; d++)
            p.px(26 + d, 14 + d, T.l);
    });
}
// Ordnance trolley: two tiers of missiles with cream warheads and finned tails.
function baseHangarRack() {
    return baseModule('hangar-rack', 44, 24, p => {
        const T = BASE_HANGAR.steel, M = BASE_HANGAR.marking;
        for (const ux of [1, 40]) {
            p.r(ux, 0, 3, 18, T.d);
            p.vl(ux, 0, 18, T.l);
        }
        for (const ry of [7, 15]) {
            p.r(0, ry, 44, 2, T.b);
            p.hl(0, ry, 44, T.l);
        }
        for (const my of [2, 10]) {
            p.r(7, my, 28, 4, T.b);
            p.hl(7, my, 28, T.h);
            p.hl(7, my + 1, 28, T.l);
            p.hl(7, my + 3, 28, T.d);
            p.r(35, my, 3, 4, M.badge);
            p.hl(35, my + 3, 3, M.d);
            p.vl(38, my + 1, 2, M.badge);
            p.r(5, my - 1, 3, 6, T.d);
            p.vl(5, my - 1, 6, T.l);
            p.vl(12, my, 4, T.d);
        }
        p.r(2, 17, 40, 2, T.d);
        for (const wx of [3, 19, 35]) {
            p.r(wx, 19, 5, 5, T.k);
            p.r(wx + 1, 20, 3, 3, T.d);
            p.px(wx + 2, 21, T.h);
        }
    });
}
// Floodlight mast on a tripod; its lens is the layer's only emissive accent.
function baseHangarFlood() {
    return baseModule('hangar-flood', 20, 56, p => {
        const T = BASE_HANGAR.steel, G = BASE_HANGAR.glass;
        p.r(3, 0, 14, 7, T.d);
        p.hl(3, 0, 14, T.l);
        p.vl(3, 0, 7, T.l);
        p.vl(16, 0, 7, T.k);
        p.r(4, 2, 12, 3, G.l);
        p.hl(5, 2, 4, T.s);
        p.vl(5, 7, 3, T.b);
        p.vl(14, 7, 3, T.d);
        p.hl(5, 9, 10, T.b);
        p.r(9, 10, 2, 37, T.b);
        p.vl(9, 10, 37, T.l);
        p.r(7, 24, 6, 3, T.d);
        p.hl(7, 24, 6, T.l);
        p.r(7, 46, 6, 3, T.d);
        p.hl(7, 46, 6, T.l);
        for (let d = 0; d < 8; d++) {
            p.px(8 - d, 48 + d, T.l);
            p.px(11 + d, 48 + d, T.d);
        }
        p.vl(10, 49, 7, T.b);
    });
}
// Deck plates with perspective-spaced bands, painted guide lines and shadows under each craft.
function baseHangarFloor(p) {
    const T = BASE_HANGAR.steel, M = BASE_HANGAR.marking;
    p.r(0, 102, 512, 122, T.d);
    p.r(0, 102, 512, 2, T.k);
    const bands = [[104, 5, 16], [109, 7, 32], [116, 9, 32], [125, 12, 64]];
    for (const [y, h, step] of bands) {
        p.hl(0, y, 512, T.b);
        if (y > 104)
            p.hl(0, y - 1, 512, T.k);
        for (let x = (y * 7) % step; x < 512; x += step)
            p.vl(x, y, h - 1, T.k);
    }
    for (let x = 0; x < 512; x += 32)
        p.r(x + 4, 119, 16, 2, T.l);
    for (let x = 0; x < 512; x += 64) {
        p.r(x + 44, 127, 4, 2, T.k);
        p.hl(x + 44, 127, 4, T.h);
    }
    // Parking corners and fuselage shadows for both craft (first craft crosses the wrap).
    for (const sx of [-20, 310])
        for (const w of [-512, 0, 512]) {
            const x = sx + w;
            p.dith(x + 10, 104, 112, 4, T.k);
            p.r(x + 2, 111, 8, 2, M.badge);
            p.r(x + 2, 111, 2, 4, M.badge);
            p.r(x + 142, 111, 8, 2, M.badge);
            p.r(x + 148, 111, 2, 4, M.badge);
        }
}
function baseHangarMid(p) {
    const T = BASE_HANGAR.steel;
    baseHangarFloor(p);
    for (const shift of [-512, 0, 512]) {
        p.hl(108 + shift, 105, 44, T.k);
        p.hl(108 + shift, 104, 44, T.b);
        p.vl(108 + shift, 100, 5, T.k);
        p.g.drawImage(baseHangarShuttle(), -24 + shift, 44);
        p.g.drawImage(baseHangarCarrier(), 296 + shift, 44);
        p.g.drawImage(baseHangarPowerCart(), 146 + shift, 84);
        p.g.drawImage(baseHangarHoist(), 190 + shift, 0);
        p.g.drawImage(baseHangarRack(), 258 + shift, 82);
        p.g.drawImage(baseHangarFlood(), 469 + shift, 50);
    }
}
// The strips share the lower deck's world height, so climbing changes their position
// by exactly the same amount as the window. Horizontal depth parallax is retained.
function drawBaseHangarBackground(th) {
    ctx.drawImage(th.skyC, 0, 0);
    for (const [c, f] of [[th.farC, 0.12], [th.midC, 0.35]]) {
        const x = -Math.floor((G.camx * f) % 512), y = H - G.camy;
        ctx.drawImage(c, x, y);
        ctx.drawImage(c, x + 512, y);
    }
}
