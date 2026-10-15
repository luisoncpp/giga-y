'use strict';
// Native hangar construction and a checkerboard-guided aircraft, beyond the glass.
const BASE_HANGAR = {
    far: { k: '#080f1d', d: '#101d2d', b: '#1b2b3c', l: '#293e50' },
    steel: { k: '#101b29', d: '#203044', b: '#32485b', l: '#4a6273', h: '#617b88', s: '#7b91a0' },
    hull: { d: '#1c303a', b: '#304b54', l: '#45636a', h: '#5b7980' },
    glass: { d: '#102a37', m: '#285361', l: '#4a8490' },
    marking: { badge: '#8b9386', d: '#80623b', l: '#ac8952' },
};
function baseHangarFar(p) {
    const F = BASE_HANGAR.far;
    p.r(0, 0, 512, 224, F.k);
    for (let x = 0; x < 512; x += 128) {
        // Recessed segmented hangar door, side gallery and a braced structural pier.
        p.r(x + 12, 32, 100, 76, F.d);
        p.hl(x + 12, 32, 100, F.b);
        for (let y = 44; y < 106; y += 16) {
            p.hl(x + 16, y, 92, F.k);
            p.hl(x + 16, y + 1, 92, F.b);
        }
        p.vl(x + 62, 34, 72, F.k);
        p.vl(x + 64, 34, 72, F.b);
        p.r(x + 1, 28, 8, 80, F.b);
        p.vl(x + 2, 28, 80, F.l);
        p.vl(x + 7, 28, 80, F.k);
        for (let y = 44; y < 108; y += 16) {
            p.r(x + 1, y, 8, 3, F.d);
            for (let d = 0; d < 8; d++)
                p.px(x + 1 + d, y + 3 + d, F.d);
        }
        p.r(x + 23, 36, 14, 3, F.l);
        p.hl(x + 25, 37, 10, F.b);
        // Recessed service light, visible just below the window's upper sightline.
        p.r(x + 38, 48, 42, 3, F.k);
        p.hl(x + 42, 49, 34, F.l);
        p.r(x + 94, 80, 14, 22, F.k);
        p.r(x + 96, 82, 10, 18, F.b);
        p.r(x + 98, 84, 6, 3, F.l);
        p.hl(x + 98, 90, 6, F.d);
        p.hl(x + 98, 94, 6, F.d);
    }
    // Overhead service gallery, continuous across the 512px wrap.
    p.r(0, 24, 512, 5, F.d);
    p.hl(0, 28, 512, F.b);
    for (let x = 0; x < 512; x += 16) {
        p.vl(x, 18, 7, F.b);
        p.hl(x, 18, 16, F.d);
    }
    p.r(0, 108, 512, 32, F.d);
    p.hl(0, 108, 512, F.b);
    for (let x = 0; x < 512; x += 64) {
        p.r(x + 5, 115, 42, 2, F.b);
        p.vl(x, 110, 28, F.k);
    }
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
function baseHangarCrane() {
    return baseModule('hangar-crane', 112, 76, p => {
        const T = BASE_HANGAR.steel, G = BASE_HANGAR.glass;
        // Box truss, travelling trolley, twin cables and an engine on its maintenance cradle.
        p.r(0, 0, 112, 9, T.k);
        p.hl(0, 1, 112, T.b);
        p.hl(0, 8, 112, T.d);
        for (let x = 0; x < 112; x += 16)
            for (let d = 0; d < 8; d++) {
                p.px(x + d, 2 + d / 2 | 0, T.d);
                p.px(x + 8 + d, 5 - d / 2 | 0, T.d);
            }
        for (const x of [4, 103]) {
            p.r(x, 9, 5, 61, T.d);
            p.vl(x, 9, 61, T.b);
            p.r(x - 3, 69, 11, 4, T.k);
        }
        p.r(41, 5, 22, 10, T.d);
        p.r(44, 7, 16, 6, T.b);
        p.r(46, 9, 4, 2, G.m);
        p.vl(48, 15, 23, T.b);
        p.vl(57, 15, 23, T.d);
        p.r(46, 38, 14, 4, T.d);
        p.r(42, 42, 23, 14, T.k);
        p.r(43, 43, 21, 11, T.b);
        p.hl(45, 43, 17, T.l);
        p.r(43, 47, 21, 5, T.d);
        for (let x = 46; x < 63; x += 4)
            p.vl(x, 45, 7, T.k);
        p.r(39, 56, 29, 4, T.d);
        p.r(40, 59, 3, 10, T.k);
        p.r(64, 59, 3, 10, T.k);
        p.hl(38, 69, 31, T.b);
        p.r(77, 54, 14, 17, T.k);
        p.r(78, 55, 12, 14, T.d);
        p.r(80, 57, 8, 5, G.d);
        p.hl(81, 58, 5, G.m);
    });
}
function baseHangarMid(p) {
    const T = BASE_HANGAR.steel;
    for (const shift of [-512, 0, 512]) {
        // Dock markings remain below the craft feet and connect through the strip boundary.
        p.r(shift, 107, 512, 3, T.k);
        p.hl(shift, 108, 512, T.d);
        for (let x = 8; x < 512; x += 32)
            p.hl(x + shift, 119, 13, T.d);
        p.r(-20 + shift, 106, 156, 2, T.k);
        p.r(310 + shift, 106, 156, 2, T.k);
        p.g.drawImage(baseHangarShuttle(), -24 + shift, 44);
        p.g.drawImage(baseHangarCrane(), 194 + shift, 35);
        p.g.drawImage(baseHangarCarrier(), 296 + shift, 44);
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
