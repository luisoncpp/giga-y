'use strict';
// ---------- Stage backdrop art (rules: docs/architecture/art-direction.md) ----------
// Named ramps, cached modules and deterministic placement for parallax strips and
// interior back walls. Backdrops never add collision. Light comes from the top-left.
// ----- Magma Foundry ramps -----
const FOUNDRY_SKY = ['#12060e', '#1a0811', '#240b15', '#300e18', '#3e1119', '#50161a', '#681d1a', '#842818', '#a43a18', '#c4521c'];
// far: dusk refinery silhouettes, plum shifted toward the sky; rim catches the horizon glow
const FOUNDRY_FAR = { body: '#1e0d1a', face: '#271221', lit: '#331828', rim: '#5a2024', glow: '#8e3420', lamp: '#d06a2a', band: '#3a1520', smoke: '#2c1420', smoke2: '#38192a' };
// mid: steel ramp, dark (0) to highlight (5)
const FOUNDRY_MID = ['#0d070c', '#170d14', '#22131b', '#2f1b23', '#42262b', '#5c3632'];
const FOUNDRY_GLOW = ['#401410', '#7a2812', '#c04e18', '#f08a30', '#ffd890'];
// interior back wall: cool steel-violet, darker than the warm brick terrain; o/O/Y are furnace glow
const FOUNDRY_WALL = { k: '#0a070e', d: '#130f19', b: '#1a1521', m: '#221c2b', l: '#2d2537', h: '#41364f', r: '#26141a', o: '#481c12', O: '#8a3616', Y: '#d0742a' };
// The same wall keys under lava light: tier 1 (warm cast) and tier 2 (strong underglow).
const FOUNDRY_WALL_WARM1 = { k: '#120709', d: '#1e0f14', b: '#28141a', m: '#331a1f', l: '#422226', h: '#5e2e2c', r: '#3a1414' };
const FOUNDRY_WALL_WARM2 = { k: '#1c0808', d: '#2e120e', b: '#3e1a12', m: '#4c2214', l: '#602c16', h: '#8a4020', r: '#562012' };
const hexRGB = (hex) => parseInt(hex.slice(1), 16);
// Per-column cylinder shading across u = 0..1 (top-left key light): outline, lit band, falloff, shadow.
function bdCylinder(u, ramp) {
    if (u < 0.04 || u > 0.96)
        return ramp[0];
    if (u < 0.12)
        return ramp[3];
    if (u < 0.22)
        return ramp[4];
    if (u < 0.3)
        return ramp[5];
    if (u < 0.42)
        return ramp[4];
    if (u < 0.62)
        return ramp[3];
    if (u < 0.84)
        return ramp[2];
    return ramp[1];
}
// Checker-dithered boundary between two bands, so steps read as SNES dithering rather than hard lines.
const bdDith = (x, y, edge, a, b) => edge && ((x + y) & 1) ? b : a;
// ----- far layer: refinery skyline -----
function farCoolingTower(p, cx, top, rw, h) {
    const F = FOUNDRY_FAR, waist = top + Math.round((h - top) * 0.3);
    const kTop = (waist - top) / 0.6, kBot = (h - waist) / 1.2;
    for (let y = top; y < h; y++) {
        const d = (y - waist) / (y < waist ? kTop : kBot), hw = Math.round(rw * Math.sqrt(1 + d * d));
        for (let x = -hw; x <= hw; x++) {
            const u = (x + hw) / (2 * hw);
            let c = u < 0.35 ? F.lit : u < 0.68 ? F.face : F.body;
            c = bdDith(x, y, Math.abs(u - 0.35) * 2 * hw < 1.5, c, F.face);
            c = bdDith(x, y, Math.abs(u - 0.68) * 2 * hw < 1.5, c, F.body);
            if (x === -hw)
                c = F.rim;
            p.px(cx + x, y, c);
        }
    }
    const tw = Math.round(rw * Math.sqrt(1.36));
    p.hl(cx - tw, top, tw * 2 + 1, F.glow);
    p.hl(cx - tw, top + 1, tw * 2 + 1, F.rim);
}
function farStack(p, x, top, w, h) {
    const F = FOUNDRY_FAR, G = FOUNDRY_GLOW;
    p.r(x, top, w, h - top, F.body);
    p.r(x + 1, top, Math.max(1, (w >> 1) - 1), h - top, F.lit);
    p.vl(x, top, h - top, F.rim);
    for (let y = top + 6; y < h; y += 13)
        p.hl(x, y, w, F.band);
    p.r(x - 1, top, w + 2, 2, F.lit);
    p.hl(x - 1, top, w + 2, F.glow);
    p.px(x + w - 2, top + 4, F.lamp);
    // gas flare: a small static flame above the lip
    const cx = x + (w >> 1);
    p.map(['..a..', '.aba.', '.bcb.', 'abcba', '.aba.'], cx - 2, top - 5, { a: G[1], b: G[2], c: G[3] });
}
// Sawtooth factory roofs: each tooth slopes up to a glazed steep face lit from inside.
function farFactory(p, x, w, top, h) {
    const F = FOUNDRY_FAR;
    p.r(x, top + 6, w, h - top - 6, F.body);
    for (let i = 0; i < w; i++) {
        const t = i % 12, ry = top + 6 - Math.min(6, t >> 1);
        if (t < 11) {
            p.vl(x + i, ry, top + 6 - ry, F.face);
            p.px(x + i, ry, F.lit);
        }
        else
            p.vl(x + i, top, 6, (i + top) & 1 ? F.glow : F.rim);
    }
    for (let wy = top + 12; wy < h - 4; wy += 7)
        for (let wx = x + 3; wx < x + w - 3; wx += 5) {
            const r = hash2(wx * 3 + 11, wy * 7 + 5);
            if (r < 0.16)
                p.r(wx, wy, 2, 2, r < 0.05 ? F.lamp : F.rim);
        }
}
function farGasHolder(p, cx, top, rw, h) {
    const F = FOUNDRY_FAR;
    for (let y = top; y < h; y++) {
        const dome = y - top < 5 ? Math.round(rw * Math.sqrt(1 - ((5 - (y - top)) / 6) ** 2)) : rw;
        for (let x = -dome; x <= dome; x++) {
            const u = (x + dome) / (2 * dome);
            p.px(cx + x, y, x === -dome ? F.rim : u < 0.3 ? F.lit : u < 0.7 ? F.face : F.body);
        }
    }
    // guide frame of the telescoping holder
    p.hl(cx - rw - 2, top - 8, rw * 2 + 5, F.lit);
    for (let x = -rw - 2; x <= rw + 2; x += 8)
        p.vl(cx + x, top - 8, h - top + 8, x < 0 ? F.lit : F.face);
    for (let y = top + 10; y < h; y += 10)
        p.hl(cx - rw, y, rw * 2 + 1, F.band);
}
// Stratus bank: dithered crown, solid body, flat underside lit by the furnace glow below.
function farCloudBank(p, x, y, len, th, w) {
    const F = FOUNDRY_FAR;
    for (let j = 0; j < th; j++) {
        const t = (th - j) / th, hw = Math.round(len / 2 * Math.sqrt(1 - t * t * 0.9)), cx = x + len / 2;
        for (let i = -hw; i <= hw; i++) {
            const X = ((Math.round(cx + i) % w) + w) % w, Y = y + j, edge = Math.abs(i) > hw - 3;
            let c = j === th - 1 ? F.rim : j === th - 2 ? ((X + Y) & 1 ? F.rim : F.smoke2) : j < 2 || edge ? ((X + Y) & 1 ? '' : F.smoke) : F.smoke;
            if (c)
                p.px(X, Y, c);
        }
    }
}
function foundryFar(p, w, h) {
    const F = FOUNDRY_FAR;
    // smoke banks first so silhouettes sit in front of them
    for (const [cx, cy, r] of [[110, 88, 1], [430, 100, 0.8]]) {
        for (let k = 0; k < 8; k++)
            bgEll(p, cx + 6 + k * 14 * r, cy - k * 4, 8 + k * 6 * r, 4 + k * 0.8, k < 3 ? F.smoke2 : F.smoke, k < 3 ? 1 : 0.5, w);
    }
    for (const [x, y, len, th] of [[10, 22, 150, 9], [200, 40, 120, 7], [330, 14, 170, 11], [440, 60, 90, 5], [120, 66, 70, 4]])
        farCloudBank(p, x, y, len, th, w);
    farCoolingTower(p, 110, 94, 20, h);
    farCoolingTower(p, 430, 108, 16, h);
    for (const [x, fw, top] of [[0, 70, 140], [78, 50, 150], [196, 88, 136], [300, 60, 146], [370, 84, 140], [462, 50, 148]])
        farFactory(p, x, fw, top, h);
    farGasHolder(p, 290, 120, 22, h);
    for (const [x, top, sw] of [[172, 58, 5], [182, 74, 4], [258, 52, 6], [350, 68, 5], [500, 82, 4]])
        farStack(p, x, top, sw, h);
    // pipe rack along the horizon
    p.hl(0, 158, w, F.lit);
    p.hl(0, 159, w, F.face);
    p.hl(0, 161, w, F.face);
    for (let x = 4; x < w; x += 24) {
        p.vl(x, 158, h - 158, F.body);
        p.px(x, 158, F.rim);
    }
    p.r(0, 176, w, h - 176, F.body);
}
// ----- mid layer: plant structures -----
function midLattice(p, x, top, w, h) {
    const M = FOUNDRY_MID, G = FOUNDRY_GLOW;
    for (let y = top; y < h; y += w) {
        for (let t = 0; t < w - 3; t++) {
            const k = Math.round(t * (w - 6) / (w - 4));
            p.px(x + 2 + k, y + 2 + t, M[3]);
            p.px(x + w - 3 - k, y + 2 + t, M[2]);
        }
        p.hl(x, y, w, M[4]);
        p.hl(x, y + 1, w, M[1]);
    }
    p.vl(x, top, h - top, M[0]);
    p.vl(x + 1, top, h - top, M[4]);
    p.vl(x + w - 2, top, h - top, M[2]);
    p.vl(x + w - 1, top, h - top, M[0]);
    p.r(x - 2, top - 3, w + 4, 3, M[3]);
    p.hl(x - 2, top - 3, w + 4, M[5]);
    p.hl(x - 2, top - 1, w + 4, M[0]);
    p.r(x + (w >> 1) - 1, top - 6, 2, 3, M[1]);
    p.px(x + (w >> 1) - 1, top - 6, G[3]);
}
function midTank(p, cx, top, w, h) {
    const M = FOUNDRY_MID, x0 = cx - (w >> 1), dh = Math.round(w * 0.16);
    for (let y = top; y < h; y++) {
        const hw = y - top < dh ? (w / 2) * Math.sqrt(1 - ((dh - (y - top)) / (dh + 1)) ** 2) : w / 2;
        const a = Math.round(cx - hw), b = Math.round(cx + hw);
        for (let x = a; x < b; x++)
            p.px(x, y, bdCylinder((x - x0) / (w - 1), M));
        if (y - top < dh) {
            p.px(a, y, M[0]);
            p.px(b - 1, y, M[0]);
        }
    }
    p.hl(Math.round(cx - w * 0.2), top, Math.round(w * 0.3), M[5]);
    for (let y = top + dh + 10; y < h; y += 14) {
        p.hl(x0 + 1, y, w - 2, M[0]);
        for (let x = x0 + 3; x < x0 + w - 3; x += 6) {
            const u = (x - x0) / w;
            if (u > 0.08 && u < 0.7)
                p.px(x, y - 2, M[5]);
        }
    }
    // service ladder on the shadow side
    const lx = x0 + w - 12;
    p.vl(lx, top + dh, h - top - dh, M[1]);
    p.vl(lx + 4, top + dh, h - top - dh, M[1]);
    for (let y = top + dh + 1; y < h; y += 3)
        p.hl(lx + 1, y, 3, M[3]);
}
function midPipeH(p, x0, x1, y, d) {
    const M = FOUNDRY_MID, rows = d >= 7 ? [0, 4, 5, 4, 3, 2, 1, 0] : [0, 4, 3, 1, 0];
    for (let r = 0; r < rows.length; r++)
        p.hl(x0, y + r, x1 - x0, M[rows[r]]);
    if (d < 7)
        return;
    for (let x = x0 + 10; x < x1 - 3; x += 24) {
        p.r(x, y - 1, 3, rows.length + 2, M[3]);
        p.vl(x, y - 1, rows.length + 2, M[5]);
        p.vl(x + 2, y - 1, rows.length + 2, M[1]);
        p.hl(x, y - 1, 3, M[0]);
        p.hl(x, y + rows.length, 3, M[0]);
    }
}
function midPipeV(p, x, y0, y1) {
    const M = FOUNDRY_MID, cols = [0, 4, 5, 4, 3, 2, 1, 0];
    for (let c = 0; c < cols.length; c++)
        p.vl(x + c, y0, y1 - y0, M[cols[c]]);
}
function midTruss(p, x0, x1, y, h) {
    const M = FOUNDRY_MID, s = h - 4;
    p.hl(x0, y, x1 - x0, M[5]);
    p.hl(x0, y + 1, x1 - x0, M[3]);
    p.hl(x0, y + h - 2, x1 - x0, M[3]);
    p.hl(x0, y + h - 1, x1 - x0, M[0]);
    for (let x = x0; x < x1; x += s * 2) {
        for (let t = 0; t < s; t++) {
            p.px(x + t, y + 2 + t, M[3]);
            if (x + 2 * s - t < x1)
                p.px(x + 2 * s - t, y + 2 + t, M[2]);
        }
        p.vl(x, y + 2, s, M[2]);
    }
}
function midCatwalk(p, x0, x1, y) {
    const M = FOUNDRY_MID, w = x1 - x0;
    p.hl(x0, y - 8, w, M[4]);
    p.hl(x0, y - 4, w, M[2]);
    for (let x = x0 + 2; x < x1; x += 12)
        p.vl(x, y - 8, 8, M[3]);
    p.hl(x0, y, w, M[5]);
    p.hl(x0, y + 1, w, M[3]);
    p.hl(x0, y + 2, w, M[0]);
    for (let x = x0 + 6; x < x1; x += 24) {
        p.vl(x, y + 3, 6, M[2]);
        p.px(x + 1, y + 3, M[0]);
    }
}
function foundryMid(p, w, h) {
    const M = FOUNDRY_MID, G = FOUNDRY_GLOW;
    midLattice(p, 28, 44, 14, h);
    midLattice(p, 300, 64, 14, h);
    // gantry crane: lattice legs, truss beam, trolley and hook
    midLattice(p, 150, 70, 10, h);
    midLattice(p, 248, 70, 10, h);
    midTruss(p, 142, 268, 64, 10);
    p.r(186, 74, 16, 6, M[3]);
    p.hl(186, 74, 16, M[5]);
    p.hl(186, 79, 16, M[0]);
    p.px(189, 76, G[3]);
    p.vl(193, 80, 30, M[1]);
    p.vl(194, 80, 30, M[3]);
    p.map(['.aab.', 'abbcb', 'b..cb', '...cb', '.b.cb', '.bcc.'], 191, 110, { a: M[5], b: M[3], c: M[1] });
    midTank(p, 96, 100, 60, h);
    midTank(p, 372, 118, 46, h);
    midTank(p, 424, 130, 34, h);
    midCatwalk(p, 126, 248, 152);
    midCatwalk(p, 446, 512, 160);
    midPipeH(p, 126, 344, 128, 7);
    midPipeV(p, 336, 128, 176);
    // underglow from the slag below the decks
    p.r(0, 176, w, h - 176, M[1]);
    for (let y = 196; y < h; y++)
        p.dith(0, y, w, 1, y < 210 ? G[0] : G[1], y);
}
// ----- interior back wall modules (16 px grid; panels are 32 px and split per cell) -----
let FOUNDRY_WALL_ART = null;
function foundryWallArt() {
    if (FOUNDRY_WALL_ART)
        return FOUNDRY_WALL_ART;
    const C = FOUNDRY_WALL;
    const rivet = (p, x, y) => { p.px(x, y, C.h); p.px(x + 1, y, C.l); p.px(x, y + 1, C.l); p.px(x + 1, y + 1, C.k); };
    const panel = (variant) => paint(32, 32, p => {
        p.r(0, 0, 32, 32, C.b);
        p.hl(0, 0, 31, C.l);
        p.vl(0, 0, 31, C.l);
        p.hl(1, 1, 29, C.m);
        p.vl(1, 1, 29, C.m);
        p.hl(0, 31, 32, C.k);
        p.vl(31, 0, 32, C.k);
        p.hl(1, 30, 30, C.d);
        p.vl(30, 1, 30, C.d);
        for (const [x, y] of [[3, 3], [26, 3], [3, 26], [26, 26]])
            rivet(p, x, y);
        if (variant === 0) { // stiffening rib
            p.hl(2, 14, 28, C.l);
            p.hl(2, 15, 28, C.m);
            p.hl(2, 16, 28, C.d);
            p.hl(2, 17, 28, C.k);
            for (let x = 7; x < 26; x += 8)
                rivet(p, x, 15);
        }
        else if (variant === 1) { // louvred vent: dark slot over a lit lower lip
            p.r(6, 7, 20, 18, C.d);
            p.hl(6, 7, 20, C.k);
            p.vl(6, 7, 18, C.k);
            p.hl(6, 25, 20, C.l);
            p.vl(26, 7, 19, C.l);
            for (let y = 9; y < 24; y += 3) {
                p.hl(8, y, 16, C.k);
                p.hl(8, y + 1, 16, C.m);
            }
        }
        else if (variant === 2) { // rust run streaking down from a rivet
            for (let y = 5; y < 29; y++) {
                const n = y < 12 ? 3 : y < 20 ? 2 : 1;
                for (let i = 0; i < n; i++)
                    if (((y + i) & 1) || y < 9)
                        p.px(4 + i, y, C.r);
            }
            p.hl(2, 14, 28, C.l);
            p.hl(2, 15, 28, C.k);
        }
        else { // recessed hatch: inverted bevel and a handle
            p.r(8, 8, 16, 16, C.d);
            p.hl(8, 8, 16, C.k);
            p.vl(8, 8, 16, C.k);
            p.hl(9, 23, 15, C.l);
            p.vl(23, 9, 15, C.l);
            p.r(12, 14, 8, 3, C.m);
            p.hl(12, 14, 8, C.h);
            p.hl(12, 17, 8, C.k);
        }
    }, null);
    const lattice = paint(16, 16, p => {
        for (let t = 0; t < 14; t++) {
            const k = Math.round(t * 7 / 13);
            p.px(4 + k, 2 + t, C.m);
            p.px(11 - k, 2 + t, C.d);
        }
        p.hl(3, 0, 10, C.l);
        p.hl(3, 1, 10, C.k);
        p.vl(0, 0, 16, C.k);
        p.vl(1, 0, 16, C.h);
        p.vl(2, 0, 16, C.m);
        p.vl(3, 0, 16, C.k);
        p.vl(12, 0, 16, C.k);
        p.vl(13, 0, 16, C.l);
        p.vl(14, 0, 16, C.d);
        p.vl(15, 0, 16, C.k);
        p.px(2, 6, C.h);
        p.px(13, 6, C.h);
    }, null);
    const pipes = paint(16, 16, p => {
        const big = [C.k, C.l, C.h, C.m, C.b, C.d, C.k];
        big.forEach((c, i) => p.hl(0, 2 + i, 16, c));
        [C.k, C.l, C.d, C.k].forEach((c, i) => p.hl(0, 10 + i, 16, c));
        p.vl(6, 9, 6, C.l);
        p.vl(7, 9, 6, C.k);
        p.px(6, 14, C.k);
        p.r(11, 1, 3, 9, C.m);
        p.vl(11, 1, 9, C.h);
        p.vl(13, 1, 9, C.d);
        p.hl(11, 1, 3, C.k);
        p.hl(11, 9, 3, C.k);
    }, null);
    const skirt = paint(16, 16, p => {
        p.hl(0, 6, 16, C.l);
        p.hl(0, 7, 16, C.m);
        p.r(0, 8, 16, 7, C.d);
        p.hl(0, 15, 16, C.k);
        p.vl(15, 7, 8, C.k);
        rivet(p, 3, 10);
        rivet(p, 11, 10);
    }, null);
    // horizontal I-beam spanning the wall at a fixed height
    const beam = paint(16, 16, p => {
        p.hl(0, 0, 16, C.k);
        p.hl(0, 1, 16, C.h);
        p.hl(0, 2, 16, C.l);
        p.r(0, 3, 16, 3, C.d);
        p.hl(0, 6, 16, C.m);
        p.hl(0, 7, 16, C.k);
        p.px(7, 4, C.l);
        p.px(15, 4, C.l);
        p.dith(0, 8, 16, 2, C.k);
    }, null);
    const grate = paint(16, 16, p => {
        p.r(2, 2, 12, 12, C.k);
        p.hl(3, 3, 10, C.d);
        p.vl(3, 3, 10, C.d);
        p.hl(3, 13, 11, C.l);
        p.vl(13, 3, 11, C.l);
        const rows = [C.o, C.o, C.O, C.O, C.Y, C.O, C.O, C.o];
        rows.forEach((c, i) => p.hl(4, 4 + i, 9, c));
        p.hl(6, 8, 5, C.Y);
        p.px(5, 8, C.O);
        p.px(11, 8, C.O);
        for (const x of [5, 8, 11]) {
            p.vl(x, 4, 9, C.k);
            p.px(x, 4, C.d);
        }
        p.dith(3, 14, 10, 1, C.r);
    }, null);
    const gauge = paint(8, 12, p => p.map([
        '..kkkk..', '.kllllk.', 'klhhhhdk', 'klhhkhdk', 'klhkhhdk', 'klhhhhdk', '.kddddk.', '..kkkk..',
        '...lk...', '...lk...', '...lk...', '...lk...',
    ], 0, 0, C), null);
    FOUNDRY_WALL_ART = { panels: [0, 1, 2, 3].map(panel), lattice, pipes, skirt, beam, grate, gauge };
    return FOUNDRY_WALL_ART;
}
// Panel variants by weight: rib, vent, rust run, hatch.
function foundryPanelVariant(col, row) {
    const r = hash2((col >> 1) * 31 + 7, (row >> 1) * 17 + 3);
    return r < 0.5 ? 0 : r < 0.7 ? 1 : r < 0.85 ? 2 : 3;
}
