'use strict';
// ---------- Stage art: terrain and backdrops (rules: docs/architecture/art-direction.md) ----------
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
function farCloudBank(p, x, y, len, th, w, F = FOUNDRY_FAR) {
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
// ----- Magma Foundry foreground terrain (full contrast; see art direction layer budget) -----
// Warm gunmetal plating, deliberately warmer and brighter than the cool back wall.
const FOUNDRY_PLATE = { k: '#120a0a', d: '#2c201f', b: '#43332f', m: '#5a4740', l: '#766054', h: '#a48a78', s: '#e0cbb4' };
// Tiles three or more cells from open air sit one step darker so mass interiors stay quiet.
const FOUNDRY_PLATE_DEEP = { k: '#0c0707', d: '#211716', b: '#332624', m: '#443530', l: '#58463e', h: '#786457', s: '#a48a78' };
// Brass construction girders for alternate ('=') tiles: shelves and crates.
const FOUNDRY_GIRDER = { k: '#1a0e06', d: '#4a2a10', b: '#6c4218', m: '#905a20', l: '#b87a30', h: '#e8b058' };
// Every 64 px: an 8 px riveted course beam, then two rows of 32×28 plates (second row staggered).
function foundryWall(X, Y, depth = 1) {
    const R = depth >= 3 ? FOUNDRY_PLATE_DEEP : FOUNDRY_PLATE, cy = Y & 63;
    if (cy < 8) {
        if (cy === 0 || cy === 7)
            return R.k;
        if (cy === 1)
            return R.h;
        if (cy === 2)
            return R.l;
        if (cy === 6)
            return R.d;
        if (cy === 4 && (X & 15) === 8)
            return R.h;
        if (cy === 5 && (X & 15) === 9)
            return R.k;
        return R.m;
    }
    const rowB = cy >= 36, py = rowB ? cy - 36 : cy - 8, gx = X + (rowB ? 16 : 0), px = gx & 31;
    if (py === 27 || px === 31)
        return R.k;
    if (py === 0 || px === 0)
        return R.l;
    if (py === 26 || px === 30)
        return R.d;
    if ((px === 3 || px === 27) && (py === 3 || py === 23))
        return R.h;
    if ((px === 4 || px === 28) && (py === 4 || py === 24))
        return R.k;
    const id = hash2((gx >> 5) * 7 + 1, (Y >> 6) * 2 + (rowB ? 1 : 0));
    if (id < 0.22 && px >= 8 && px <= 23 && py >= 9 && py <= 19) { // louvre: dark slot over a lit lip
        const s = (py - 9) % 3;
        return s === 0 ? R.k : s === 1 ? R.l : R.d;
    }
    if (id >= 0.22 && id < 0.36 && px >= 7 && px <= 24 && py >= 7 && py <= 20) { // recessed inspection plate
        if (py === 7 || px === 7)
            return R.d;
        if (py === 20 || px === 24)
            return R.l;
        return (px === 10 || px === 21) && (py === 10 || py === 17) ? R.m : R.d;
    }
    if (id >= 0.36 && id < 0.46 && px === 16 && py > 1 && py < 26)
        return py & 1 ? R.m : R.d; // weld bead
    // lit upper strip under the bevel, stepped into the base with a checker row
    if (py < 3)
        return R.m;
    if (py === 3)
        return (X + Y) & 1 ? R.m : R.b;
    return R.b;
}
// Exposed tops: bright edge, diamond tread, then a seam into the plating below.
function foundryTop(X, _Y, ly) {
    const R = FOUNDRY_PLATE;
    if (ly === 0)
        return (X & 15) === 4 ? R.s : R.h;
    if (ly === 1)
        return R.l;
    if (ly === 2)
        return (X & 3) === 1 ? R.h : R.m;
    if (ly === 3)
        return (X & 3) === 3 ? R.l : R.m;
    if (ly === 4)
        return R.d;
    if (ly === 5)
        return R.k;
    return null;
}
// Open truss: chords, posts and X bracing; gaps are transparent so the back wall shows through.
const foundryAlt = (_X, _Y, lx, ly) => trussPx(FOUNDRY_GIRDER, lx, ly);
function trussPx(G, lx, ly) {
    if (ly === 0)
        return lx === 0 ? G.l : G.h;
    if (ly === 1)
        return G.l;
    if (ly === 2)
        return G.k;
    if (ly === 13)
        return G.l;
    if (ly === 14)
        return G.m;
    if (ly === 15)
        return G.k;
    if (lx === 0)
        return G.l;
    if (lx === 1)
        return G.m;
    if (lx === 14)
        return G.d;
    if (lx === 15)
        return G.k;
    const a = lx - 2, b = ly - 3, t = Math.round(a * 9 / 11), u = 9 - t;
    if (b === t)
        return G.l;
    if (b === t + 1)
        return G.d;
    if (b === u)
        return G.m;
    if (b === u + 1)
        return G.k;
    if ((lx === 2 || lx === 13) && (ly === 3 || ly === 12))
        return G.b; // gusset plates
    return null;
}
// ----- Magma Foundry rear machinery (press frames, lift and carrier rails) -----
// Neutral rig steel between the cool back wall and the warm terrain; hazard yellow marks crush zones.
// The rig helpers below take any ramp with these keys (Highway passes HIGHWAY_RIG).
const FOUNDRY_RIG = { k: '#0e0b10', d: '#28222a', b: '#3a3239', m: '#4e444b', l: '#6c6066', h: '#9a8c90', s: '#cabcbe', haz: '#d8a020', hazD: '#7a5410', lamp: '#ffca78', lampH: '#fff4c8' };
function rigFill(g, col, x, y, w, h) { g.fillStyle = col; g.fillRect(x, y, w, h); }
// Diagonal yellow/black warning band (4 px period), framed top and bottom.
function rigHazard(g, x, y, w, h, R = FOUNDRY_RIG) {
    for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++)
            rigFill(g, ((i + j + x + y) & 7) < 4 ? R.haz : R.k, x + i, y + j, 1, 1);
    rigFill(g, R.hazD, x, y + h - 1, w, 1);
}
// Polished vertical rod/rail: dark edge, specular line, falloff, shadow edge.
function rigRod(g, x, y0, y1, w = 4, R = FOUNDRY_RIG) {
    const cols = w >= 4 ? [R.k, R.h, R.m, R.k] : [R.k, R.l, R.k];
    cols.forEach((c, i) => rigFill(g, c, x + i, y0, 1, y1 - y0));
    if (w >= 4)
        for (let y = y0 + 3; y < y1; y += 9)
            rigFill(g, R.s, x + 1, y, 1, 1);
}
// Riveted bracket plate bolting a rail to the wall.
function rigBracket(g, x, y, w, R = FOUNDRY_RIG) {
    rigFill(g, R.k, x, y, w, 5);
    rigFill(g, R.m, x, y, w - 1, 4);
    rigFill(g, R.l, x, y, w - 1, 1);
    rigFill(g, R.d, x, y + 3, w - 1, 1);
    rigFill(g, R.h, x + 1, y + 1, 1, 1);
    rigFill(g, R.h, x + w - 3, y + 1, 1, 1);
}
// Amber landing/endpoint lamp in a small housing (gameplay cue colour preserved).
function rigLamp(g, x, y, R = FOUNDRY_RIG) {
    rigFill(g, R.k, x - 3, y, 6, 6);
    rigFill(g, R.m, x - 2, y + 1, 4, 4);
    rigFill(g, R.lamp, x - 1, y + 1, 2, 3);
    rigFill(g, R.lampH, x - 1, y + 1, 1, 1);
    rigFill(g, R.l, x - 3, y, 6, 1);
}
// ===================== Highway Ruins (city theme) =====================
// Dusk over a ruined city. Key light stays top-left; the low sun is the accent light that rims
// far silhouettes. Terrain is pale warm precast concrete under an asphalt road; everything behind
// it (piers, interiors) is darker and cooler.
const HIGHWAY_SKY = ['#110b24', '#170e2e', '#1e1238', '#271541', '#33194a', '#431e50', '#582454', '#702c56', '#8c3854', '#a84a50'];
const HIGHWAY_FAR = { body: '#1c1430', face: '#231937', lit: '#2c1f42', rim: '#5a3058', glow: '#8a4456', win: '#b8704c', beacon: '#e04848', smoke: '#2a1a40', smoke2: '#36204a' };
// sun disc, top to bottom, then two halo shades between the sun and the horizon sky
const HIGHWAY_SUN = ['#fff0c8', '#ffd890', '#f8b070', '#e88a5c', '#c86250', '#b2504e', '#9a424e'];
const HIGHWAY_MID = ['#0b0815', '#120d20', '#1a132b', '#241b38', '#302447', '#42325a'];
const HIGHWAY_WIN = ['#4a2a3a', '#a0603c', '#e0a060'];
// ----- far layer: downtown skyline -----
function hwSun(p, cx, cy, r) {
    const S = HIGHWAY_SUN;
    bgEll(p, cx, cy, r + 8, r + 8, S[6], 0.5);
    bgEll(p, cx, cy, r + 4, r + 4, S[6]);
    bgEll(p, cx, cy, r + 2, r + 2, S[5], 0.5);
    const band = (y) => y < -r * 0.55 ? 0 : y < -r * 0.15 ? 1 : y < r * 0.25 ? 2 : y < r * 0.6 ? 3 : 4;
    for (let y = -r; y <= r; y++) {
        // the lower half is sliced by widening bands of haze
        const d = y - Math.round(r * 0.1);
        if (d > 0 && d % 6 < Math.min(4, 1 + (d >> 3)))
            continue;
        const hw = Math.round(Math.sqrt(r * r - y * y)), k = band(y), next = band(y + 1);
        for (let x = -hw; x <= hw; x++)
            p.px(cx + x, cy + y, bdDith(x, y, next !== k, S[k], S[next]));
    }
}
// One building mass: lit left face, shadow right, a lit roof edge and a regular window grid
// whose lit windows come in floor runs rather than scattered dots.
function farBlock(p, x, w, top, h, seed) {
    const F = HIGHWAY_FAR;
    for (let i = 0; i < w; i++) {
        const u = i / w;
        p.vl(x + i, top, h - top, i === 0 ? F.rim : u < 0.3 ? F.lit : u < 0.72 ? F.face : F.body);
    }
    p.hl(x, top, w, F.rim);
    p.hl(x + 1, top + 1, w - 2, F.lit);
    for (let wy = top + 5, f = 0; wy < h - 6; wy += 4, f++)
        for (let wx = x + 2; wx < x + w - 2; wx += 3) {
            const run = hash2(seed * 31 + f, (wx - x) >> 3);
            if (run < 0.16)
                p.vl(wx, wy, 2, run < 0.05 ? F.win : F.glow);
            else if ((wx - x) / w < 0.72)
                p.vl(wx, wy, 2, F.body);
        }
}
function farTower(p, x, w, top, h, kind, seed) {
    const F = HIGHWAY_FAR, cx = x + (w >> 1);
    if (kind === 1 || kind === 2) { // setbacks
        farBlock(p, x, w, top + 18, h, seed);
        farBlock(p, x + 3, w - 6, top + 8, top + 18, seed + 1);
        farBlock(p, x + 6, w - 12, top, top + 8, seed + 2);
        if (kind === 2) {
            p.vl(cx, top - 16, 16, F.lit);
            p.vl(cx + 1, top - 12, 12, F.body);
            p.px(cx, top - 17, F.beacon);
        }
    }
    else {
        farBlock(p, x, w, top, h, seed);
        if (kind === 3) { // antenna mast with crossbars
            p.vl(cx, top - 20, 20, F.lit);
            p.hl(cx - 2, top - 14, 5, F.face);
            p.hl(cx - 1, top - 8, 3, F.face);
            p.px(cx, top - 21, F.beacon);
        }
        else { // rooftop plant boxes
            p.r(x + 2, top - 3, 6, 3, F.face);
            p.hl(x + 2, top - 3, 6, F.rim);
            if (w > 18) {
                p.r(x + w - 9, top - 5, 5, 5, F.body);
                p.hl(x + w - 9, top - 5, 5, F.lit);
            }
        }
    }
}
function highwayFar(p, w, h) {
    const F = HIGHWAY_FAR;
    hwSun(p, 404, 126, 26);
    for (const [x, y, len, th] of [[20, 30, 140, 7], [230, 18, 160, 9], [360, 118, 110, 4], [120, 70, 80, 4], [440, 50, 100, 6]])
        farCloudBank(p, x, y, len, th, w, F);
    // [x, width, top, kind]: tall core left of centre, low blocks under the sun
    const towers = [
        [0, 22, 92, 0], [24, 30, 64, 2], [58, 18, 100, 3], [80, 26, 78, 1], [110, 16, 110, 0], [130, 34, 50, 2], [168, 20, 86, 3],
        [192, 28, 70, 1], [224, 18, 104, 0], [246, 24, 82, 3], [274, 30, 96, 1], [308, 20, 118, 0], [332, 16, 140, 0],
        [352, 26, 150, 3], [384, 22, 158, 0], [410, 18, 146, 0], [432, 28, 124, 1], [464, 20, 100, 3], [488, 24, 88, 0],
    ];
    towers.forEach(([x, tw, top, kind], i) => farTower(p, x, tw, top, h, kind, i * 7 + 3));
    // distant freeway along the horizon, piers every 32 px
    p.hl(0, 176, w, F.rim);
    p.r(0, 177, w, 3, F.lit);
    p.hl(0, 180, w, F.body);
    for (let x = 10; x < w; x += 32) {
        p.r(x, 181, 3, h - 181, F.face);
        p.px(x, 181, F.lit);
    }
    p.r(0, 196, w, h - 196, F.body);
    p.dith(0, 194, w, 2, F.body);
}
// ----- mid layer: ruined blocks, a broken viaduct and a tower crane -----
// Ruined roofs step down in 2 px units toward the broken side; floor slabs and rebar stick out.
function midBlock(p, x, w, top, h, broken, seed) {
    const M = HIGHWAY_MID, W = HIGHWAY_WIN;
    const roof = (i) => {
        if (!broken)
            return top;
        const t = broken < 0 ? 1 - i / w : i / w, step = Math.floor(hash2(seed, i >> 2) * 3) * 2;
        return top + Math.max(0, Math.round((t - 0.4) * 50 / 2) * 2) + (t > 0.4 ? step : 0);
    };
    for (let i = 0; i < w; i++) {
        const u = i / w, y0 = roof(i);
        p.vl(x + i, y0, h - y0, i === 0 ? M[4] : u < 0.28 ? M[3] : u < 0.8 ? M[2] : M[1]);
        p.px(x + i, y0, broken && y0 > top ? M[4] : M[5]);
    }
    for (let fy = top + 8, f = 0; fy < h - 4; fy += 10, f++) {
        for (let i = 0; i < w; i++) {
            if (fy <= roof(i) + 1)
                continue;
            p.px(x + i, fy, i / w < 0.8 ? M[4] : M[3]);
            p.px(x + i, fy + 1, M[1]);
        }
        for (let wx = x + 3; wx < x + w - 4; wx += 6) {
            if (fy + 3 <= roof(wx - x) + 2 || fy + 3 <= roof(wx - x + 2) + 2)
                continue;
            const lit = hash2(seed * 17 + f, (wx - x) >> 4);
            p.r(wx, fy + 3, 3, 5, M[0]);
            p.hl(wx, fy + 3, 3, M[1]);
            if (lit < 0.12) {
                p.r(wx, fy + 4, 3, 4, W[1]);
                p.hl(wx, fy + 4, 3, W[2]);
            }
            else if (lit < 0.2)
                p.r(wx, fy + 5, 3, 3, W[0]);
        }
        // floor slabs and rebar sticking out of the broken edge
        if (broken) {
            const edge = broken < 0 ? x - 1 : x + w, dir = broken < 0 ? -1 : 1;
            if (fy > roof(broken < 0 ? 0 : w - 1)) {
                const len = 2 + Math.floor(hash2(seed, f) * 4);
                for (let k = 0; k < len; k++) {
                    p.px(edge + k * dir, fy, M[4]);
                    p.px(edge + k * dir, fy + 1, M[2]);
                }
                p.px(edge + len * dir, fy - 1, M[3]);
                p.px(edge + (len + 1) * dir, fy - 2, M[3]);
            }
        }
    }
    if (broken)
        for (let i = 2; i < w; i += 5) {
            const y0 = roof(i);
            if (y0 > top)
                p.vl(x + i, y0 - 3, 3, M[3]);
        }
}
function midPier(p, cx, top, h) {
    const M = HIGHWAY_MID;
    p.r(cx - 8, top, 16, 4, M[3]);
    p.hl(cx - 8, top, 16, M[5]);
    p.hl(cx - 7, top + 4, 14, M[2]);
    p.hl(cx - 6, top + 5, 12, M[1]);
    for (let i = 0; i < 8; i++)
        p.vl(cx - 4 + i, top + 6, h - top - 6, bdCylinder(i / 7, M));
    for (let y = top + 22; y < h; y += 16)
        p.hl(cx - 3, y, 6, M[1]);
}
function midCrane(p, x, top, h) {
    const M = HIGHWAY_MID;
    // lattice mast
    p.vl(x, top, h - top, M[4]);
    p.vl(x + 7, top, h - top, M[2]);
    for (let y = top; y < h; y += 8) {
        for (let t = 0; t < 7; t++)
            p.px(x + t, y + t, M[3]);
        p.hl(x, y, 8, M[3]);
    }
    // jib and counter-jib trusses with a counterweight, trolley, cable and hook
    for (const [x0, x1] of [[x - 70, x + 8], [x + 8, x + 40]]) {
        p.hl(x0, top - 6, x1 - x0, M[4]);
        p.hl(x0, top, x1 - x0, M[2]);
        for (let i = x0; i < x1; i += 6) {
            for (let t = 0; t < 6; t++)
                p.px(i + t, top - 6 + t, M[3]);
        }
    }
    p.r(x + 26, top - 4, 12, 9, M[2]);
    p.hl(x + 26, top - 4, 12, M[4]);
    p.vl(x + 37, top - 4, 9, M[1]);
    p.r(x - 2, top - 16, 12, 10, M[3]);
    p.hl(x - 2, top - 16, 12, M[5]);
    p.r(x + 5, top - 13, 3, 3, M[1]);
    p.vl(x + 3, top - 26, 10, M[4]);
    p.px(x + 3, top - 27, HIGHWAY_FAR.beacon);
    p.r(x - 44, top + 1, 6, 3, M[3]);
    p.vl(x - 42, top + 4, 34, M[3]);
    p.map(['.ab.', 'ab..', 'b..b', '.bb.'], x - 44, top + 38, { a: M[5], b: M[3] });
}
function highwayMid(p, w, h) {
    const M = HIGHWAY_MID, W = HIGHWAY_WIN;
    // [x, width, top, broken side (-1 left, 1 right)]
    const blocks = [[0, 48, 104, 1], [64, 40, 124, 0], [116, 58, 86, -1], [184, 42, 116, 0], [262, 64, 76, 1], [342, 40, 112, 0], [394, 54, 94, -1], [458, 46, 128, 0]];
    blocks.forEach(([x, bw, top, broken], i) => midBlock(p, x, bw, top, h, broken, i * 13 + 5));
    // water tower and billboard frame on intact roofs
    p.r(70, 108, 14, 10, M[3]);
    p.hl(70, 108, 14, M[5]);
    p.vl(83, 108, 10, M[1]);
    p.hl(69, 106, 16, M[4]);
    for (const x of [71, 76, 81])
        p.vl(x, 118, 6, M[2]);
    p.r(350, 90, 30, 16, M[2]);
    p.hl(350, 90, 30, M[4]);
    p.vl(350, 90, 16, M[4]);
    p.hl(352, 95, 26, M[3]);
    p.hl(352, 100, 26, M[3]);
    for (const x of [354, 374])
        p.vl(x, 106, 6, M[3]);
    midCrane(p, 226, 44, h);
    // viaduct: deck, rail and lamps, hammerhead piers; one span has collapsed
    const gap0 = 296, gap1 = 352;
    for (const x of [32, 96, 160, 224, 384, 448])
        midPier(p, x, 158, h);
    for (const [x0, x1] of [[0, gap0], [gap1, w]]) {
        p.hl(x0, 148, x1 - x0, M[4]);
        p.r(x0, 149, x1 - x0, 7, M[3]);
        p.hl(x0, 150, x1 - x0, M[5]);
        p.hl(x0, 155, x1 - x0, M[1]);
        p.hl(x0, 156, x1 - x0, M[0]);
        for (let x = x0 + 2; x < x1; x += 4)
            p.vl(x, 144, 4, M[2]);
        p.hl(x0, 143, x1 - x0, M[3]);
    }
    for (let x = 40; x < w; x += 64)
        if (x < gap0 - 8 || x > gap1 + 8) {
            p.vl(x, 128, 15, M[3]);
            p.hl(x, 128, 5, M[3]);
            p.r(x + 3, 129, 3, 2, W[2]);
        }
    // broken span: jagged ends with rebar and a slab hanging down from the east end
    for (let i = 0; i < 6; i++) {
        p.vl(gap0 + i, 148 + i, 9 - i, M[2]);
        p.vl(gap1 - 1 - i, 148 + (i >> 1), 9 - (i >> 1), M[2]);
    }
    for (const [x, y] of [[gap0 + 6, 151], [gap0 + 8, 153], [gap1 - 8, 150]])
        p.hl(x, y, 3, M[4]);
    for (let i = 0; i < 30; i++) {
        const x = gap1 - 6 - i, y = 156 + Math.round(i * 1.4);
        p.vl(x, y, 6, i < 2 ? M[4] : M[3]);
        p.px(x, y, M[5]);
        p.px(x, y + 6, M[1]);
    }
    // rubble field along the bottom
    p.r(0, 198, w, h - 198, M[1]);
    for (let x = 0; x < w; x += 2) {
        const r = hash2(x >> 3, 41);
        p.vl(x, 198 - Math.floor(r * 4) * 2, 2, M[2]);
    }
    p.hl(0, 198, w, M[2]);
}
// ----- foreground terrain: precast concrete under an asphalt road -----
const HIGHWAY_CONC = { k: '#17131d', d: '#423c48', st: '#4c4650', t: '#57515a', b: '#605a5e', m: '#746c6c', l: '#908680', h: '#b8aa98', s: '#ece0c8' };
const HIGHWAY_CONC_DEEP = { k: '#120f18', d: '#38323e', st: '#3e3844', t: '#474149', b: '#504a52', m: '#5e5860', l: '#746c6c', h: '#908680', s: '#b8aa98' };
const HIGHWAY_ROAD = { k: '#120e16', a: '#29232f', b: '#342d3a', c: '#433a46', paint: '#e2b84c' };
const HIGHWAY_RUST = { d: '#3c2624', m: '#6a3e30', l: '#9a6448' };
// Spall outline rows (first/last column per row from py 14).
const HIGHWAY_SPALL = [[14, 18], [11, 20], [10, 22], [10, 23], [11, 23], [12, 22], [14, 21], [16, 19]];
// Galvanised sign-gantry steel for alternate ('=') tiles: open trusses, a distinct safe material.
const HIGHWAY_GIRDER = { k: '#0c1418', d: '#24404a', b: '#30545c', m: '#447078', l: '#68989a', h: '#a8d0c4' };
// Every 64 px (aligned so road surfaces at y176/y368 sit on it): an 8 px precast band, then two
// rows of 32×28 board-formed panels (second row staggered): chamfered joints, faint board lines
// every 5 px, two form-tie holes and hashed variants (rain stain, spalled rebar, repair, weep pipe).
function highwayWall(X, Y, depth = 1) {
    const R = depth >= 3 ? HIGHWAY_CONC_DEEP : HIGHWAY_CONC, cy = (Y + 16) & 63;
    if (cy < 8) {
        if (cy === 0 || cy === 7)
            return R.k;
        if ((X & 63) === 0)
            return R.k;
        if (cy === 1 || (X & 63) === 1)
            return R.h;
        if (cy === 6)
            return R.d;
        return cy === 2 ? R.l : R.m;
    }
    const rowB = cy >= 36, py = rowB ? cy - 36 : cy - 8, gx = X + (rowB ? 16 : 0), px = gx & 31;
    if (py === 27 || px === 31)
        return R.k;
    if (py === 0 || px === 0)
        return R.l;
    if (py === 26 || px === 30)
        return R.d;
    // form-tie holes: a dark pit with a lit lower-right lip
    if (py === 13 && (px === 7 || px === 24))
        return R.k;
    if (py === 14 && (px === 8 || px === 25))
        return R.l;
    const id = hash2((gx >> 5) * 7 + 3, (Y >> 6) * 2 + (rowB ? 1 : 0));
    if (id < 0.18) { // rain stain running down from the top joint, ending in a ragged edge
        const sx = 10 + Math.floor(id * 80) % 10, len = 13 + Math.floor(id * 97) % 9;
        if (px >= sx && px <= sx + 1 && py < len)
            return R.st;
        if (px >= sx && px <= sx + 1 && py === len && ((X + Y) & 1))
            return R.st;
    }
    else if (id < 0.25 && py >= 14 && py <= 21) { // irregular spall exposing two rebars and a stirrup
        const [a, b] = HIGHWAY_SPALL[py - 14];
        if (px >= a && px <= b) {
            const pa = HIGHWAY_SPALL[Math.max(0, py - 15)][0];
            if (px === a || py === 14 || px < pa)
                return R.k;
            if (px === b || py === 21)
                return R.l;
            if (py === 16 || py === 19)
                return px === a + 1 ? HIGHWAY_RUST.l : HIGHWAY_RUST.m;
            if (px === 17)
                return HIGHWAY_RUST.m;
            if (py === 17 || py === 20)
                return HIGHWAY_RUST.d;
            return R.d;
        }
    }
    else if (id < 0.34 && px >= 5 && px <= 17 && py >= 4 && py <= 11) { // flush repair patch
        if (py === 4 || px === 5)
            return R.l;
        if (py === 11 || px === 17)
            return R.d;
        return R.m;
    }
    else if (id < 0.42 && px >= 21 && px <= 24 && py >= 3) { // weep pipe and the stain under it
        if (py === 3)
            return px === 21 ? R.l : R.k;
        if (py === 4)
            return px === 21 ? R.k : px === 24 ? R.l : R.k;
        if (py === 5)
            return px === 21 || px === 24 ? R.b : R.l;
        if (px >= 22 && px <= 23 && py < 18)
            return R.st;
    }
    if (py < 3)
        return R.m;
    if (py === 3)
        return (X + Y) & 1 ? R.m : R.b;
    // board-form lines with short breaks every 8 px segment
    if (py % 5 === 4 && py < 24 && hash2(gx >> 3, Y) > 0.3)
        return R.t;
    return R.b;
}
// Exposed tops: bright kerb edge, asphalt with lane dashes, then the concrete slab lip.
function highwayTop(X, _Y, ly) {
    const A = HIGHWAY_ROAD, R = HIGHWAY_CONC;
    if (ly === 0)
        return (X & 15) === 4 ? R.s : R.h;
    if (ly === 1)
        return A.c;
    if (ly === 2)
        return (X & 7) === 3 ? A.c : A.b;
    if (ly === 3)
        return (X & 31) >= 8 && (X & 31) < 20 ? A.paint : A.b;
    if (ly === 4)
        return (X & 7) === 7 ? A.b : A.a;
    if (ly === 5)
        return A.k;
    if (ly === 6)
        return R.l;
    if (ly === 7)
        return R.d;
    return null;
}
const highwayAlt = (_X, _Y, lx, ly) => trussPx(HIGHWAY_GIRDER, lx, ly);
// ----- rear structures: piers, deck girders, gantry posts, rails (between interiors and terrain) -----
// Pier concrete: cooler and darker than the terrain, brighter than the mid layer.
const HIGHWAY_PIER = ['#12101c', '#1c1a2a', '#272538', '#33314a', '#423f5a', '#57536f'];
const HIGHWAY_RIG = { k: '#0c1016', d: '#1e2a34', b: '#2a3a46', m: '#3a4e5a', l: '#557078', h: '#86a4a6', s: '#c4dcd4', haz: '#d8a020', hazD: '#7a5410', lamp: '#ffca78', lampH: '#fff4c8' };
// Interior back wall (pier alcove, ruin cache, recess under the deck lip): cool blue-violet concrete.
const HIGHWAY_WALL = { k: '#0a0912', d: '#13111d', b: '#1a1828', m: '#222034', l: '#2c2a42', h: '#3e3b58', r: '#3a1e1c', y: '#c8c0a0' };
// Round pier with a hammerhead cap, bearing pads, lift lines every 32 px, a drain pipe and a footing.
function paintHighwayPier(g, x, top, bottom) {
    const P = HIGHWAY_PIER, R = HIGHWAY_RIG, w = 24;
    const fill = (c, X, Y, W, H) => rigFill(g, c, X, Y, W, H);
    // bearing pads, then a cap that tapers from 40 px to the shaft over 8 rows
    for (const X of [x - 4, x + 6, x + 16]) {
        fill(R.k, X, top, 6, 2);
        fill(R.m, X, top, 5, 1);
    }
    for (let j = 0; j < 10; j++) {
        const inset = Math.max(0, j - 2), X0 = x - 8 + inset, W0 = w + 16 - inset * 2;
        for (let i = 0; i < W0; i++)
            fill(j === 0 ? P[5] : i === 0 ? P[4] : j === 9 ? P[1] : i >= W0 - 2 ? P[1] : j < 3 ? P[4] : P[3], X0 + i, top + 2 + j, 1, 1);
    }
    const y0 = top + 12;
    for (let i = 0; i < w; i++) {
        const c = bdCylinder(i / (w - 1), P), k = P.indexOf(c);
        fill(c, x + i, y0, 1, bottom - y0);
        for (let y = y0 + 20; y < bottom - 8; y += 32) {
            fill(P[Math.max(0, k - 2)], x + i, y, 1, 1);
            fill(P[Math.min(5, k + 1)], x + i, y + 1, 1, 1);
        }
    }
    fill(P[1], x + 1, y0, w - 2, 2); // shadow under the cap
    // drain pipe down the shadow side, clamped every 32 px
    fill(R.k, x + w - 7, y0, 4, bottom - y0);
    fill(R.l, x + w - 6, y0, 1, bottom - y0);
    fill(R.m, x + w - 5, y0, 1, bottom - y0);
    for (let y = y0 + 8; y < bottom - 8; y += 32) {
        fill(R.k, x + w - 8, y, 6, 3);
        fill(R.l, x + w - 8, y, 6, 1);
    }
    // footing
    fill(P[1], x - 4, bottom - 8, w + 8, 8);
    fill(P[4], x - 4, bottom - 8, w + 8, 1);
    fill(P[3], x - 4, bottom - 7, 1, 7);
    fill(P[0], x + w + 3, bottom - 7, 1, 7);
}
// Steel girder seen beyond the deck fascia: dark flange, web with stiffeners, lit bottom flange.
function paintHighwayGirder(g, x0, x1, y) {
    const R = HIGHWAY_RIG;
    rigFill(g, R.k, x0, y, x1 - x0, 1);
    rigFill(g, R.d, x0, y + 1, x1 - x0, 4);
    rigFill(g, R.l, x0, y + 5, x1 - x0, 1);
    rigFill(g, R.m, x0, y + 6, x1 - x0, 1);
    rigFill(g, R.k, x0, y + 7, x1 - x0, 1);
    for (let x = x0 + 8; x < x1; x += 16) {
        rigFill(g, R.b, x, y + 1, 1, 4);
        rigFill(g, R.k, x + 1, y + 1, 1, 4);
    }
}
// Lattice post for a sign gantry, with a base plate on the road.
function paintHighwayGantryPost(g, x, top, bottom) {
    const R = HIGHWAY_RIG;
    rigFill(g, R.k, x, top, 8, bottom - top);
    rigFill(g, R.l, x, top, 1, bottom - top);
    rigFill(g, R.m, x + 1, top, 1, bottom - top);
    rigFill(g, R.d, x + 6, top, 1, bottom - top);
    for (let y = top; y < bottom - 6; y += 6)
        for (let t = 0; t < 5; t++)
            rigFill(g, (y >> 1) & 2 ? R.b : R.m, x + 1 + t, y + t, 1, 1);
    rigFill(g, R.k, x - 3, bottom - 4, 14, 4);
    rigFill(g, R.l, x - 3, bottom - 4, 14, 1);
    rigFill(g, R.m, x - 2, bottom - 3, 12, 1);
    for (const X of [x - 1, x + 8])
        rigFill(g, R.h, X, bottom - 3, 1, 1);
}
// Interior back wall modules (32 px panels split per 16 px cell, lintel under ceilings, kerb over floors).
let HIGHWAY_WALL_ART = null;
function highwayWallArt() {
    if (HIGHWAY_WALL_ART)
        return HIGHWAY_WALL_ART;
    const C = HIGHWAY_WALL;
    const tie = (p, x, y) => { p.px(x, y, C.k); p.px(x + 1, y, C.d); p.px(x, y + 1, C.d); p.px(x + 1, y + 1, C.l); };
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
        for (const [x, y] of [[5, 5], [25, 5], [5, 25], [25, 25]])
            tie(p, x, y);
        if (variant === 0) { // cable conduit with clamps
            p.hl(2, 12, 28, C.k);
            p.hl(2, 13, 28, C.h);
            p.hl(2, 14, 28, C.m);
            p.hl(2, 15, 28, C.k);
            for (const x of [8, 22]) {
                p.vl(x, 11, 6, C.k);
                p.vl(x + 1, 11, 6, C.l);
            }
        }
        else if (variant === 1) { // rain stain from the top joint
            for (let y = 2; y < 24; y++)
                for (let i = 0; i < 3; i++)
                    if (y < 16 || ((y + i) & 1))
                        p.px(14 + i, y, C.d);
        }
        else if (variant === 2) { // rust bleed from a tie hole
            for (let y = 7; y < 22; y++)
                if (y < 12 || (y & 1))
                    p.px(6, y, C.r);
        }
    }, null);
    const lintel = paint(16, 16, p => {
        p.r(0, 0, 16, 9, C.m);
        p.hl(0, 7, 16, C.d);
        p.hl(0, 8, 16, C.k);
        p.hl(0, 0, 16, C.k);
        p.hl(0, 1, 16, C.l);
        p.px(4, 4, C.h);
        p.px(5, 5, C.k);
        p.px(12, 4, C.h);
        p.px(13, 5, C.k);
        p.dith(0, 9, 16, 2, C.k);
    }, null);
    const kerb = paint(16, 16, p => {
        p.hl(0, 10, 16, C.l);
        p.hl(0, 11, 16, C.m);
        p.r(0, 12, 16, 4, C.d);
        p.hl(0, 15, 16, C.k);
        p.vl(15, 11, 5, C.k);
    }, null);
    // caged bulkhead lamp: the only bright pixels on the wall, kept small
    const lamp = paint(8, 7, p => p.map(['.kkkkk..', 'kllllld.', 'klyyyld.', 'kdyydld.', 'klyyyld.', 'kddddd..', '.kkkk...'], 0, 0, C), null);
    const box = paint(10, 12, p => p.map([
        'kkkkkkkkk.', 'khhhhhhlk.', 'khmmmmmdk.', 'khmkkkmdk.', 'khmmmmmdk.', 'khmmmmmdk.', 'khmmmlmdk.', 'khmmmmmdk.', 'kldddddkk.', 'kkkkkkkkk.', '...lk.....', '...lk.....',
    ], 0, 0, C), null);
    HIGHWAY_WALL_ART = { panels: [0, 1, 2, 3].map(panel), lintel, kerb, lamp, box };
    return HIGHWAY_WALL_ART;
}
// ===================== Glacier Base (ice theme) =====================
// Polar night under an aurora. Key light stays top-left; the aurora is the accent light that rims
// far peaks teal. Terrain is steel-blue glacial ice under packed snow; slippery sheets are a
// brighter, saturated clear ice; everything behind the playfield is darker and more violet.
const GLACIER_SKY = ['#05081a', '#070c22', '#09112a', '#0c1632', '#0f1c3a', '#132242', '#17294a', '#1c3152', '#22395a', '#2a4462'];
const GLACIER_AURORA = ['#0e2234', '#123642', '#184c52', '#206460'];
const GLACIER_STAR = ['#26365a', '#4a5e86', '#9aaed0'];
// far ranges: [back, front]; each a peak ramp (rock body/face/lit) plus a snow pair and an aurora rim
const GLACIER_FAR = [
    { body: '#0f1430', face: '#131a38', lit: '#18213f', snow: '#22304f', snowL: '#2c3e60', rim: '#2a4a5c', smoke: '#121a36', smoke2: '#16203c' },
    { body: '#121935', face: '#172040', lit: '#1d2849', snow: '#2c3c5e', snowL: '#3a5072', rim: '#36606e', smoke: '#151d3a', smoke2: '#1b2644' },
];
const GLACIER_BEACON = '#d84848';
// mid: blue-steel ice and station steel, dark (0) to highlight (5); snow and window colours stay below terrain
const GLACIER_MID = ['#060a16', '#0b1222', '#111a30', '#18243e', '#22304e', '#2e3e60'];
// serac ice: bluer and a step brighter than station steel
const GLACIER_MID_ICE = ['#0a1226', '#111d38', '#192a4a', '#22375c', '#2e4870', '#3e5c86'];
const GLACIER_MID_SNOW = ['#22304c', '#2e3e60', '#3c5074', '#4c6488'];
const GLACIER_WIN = ['#1a2c3c', '#4e8294', '#9cd0dc'];
// ----- far layer: aurora, stars, two mountain ranges and a radar station on a ridge -----
// Curtain of rays hanging from a wavy crest. An envelope thins the curtain into separate folds
// with gaps; ray lengths vary in 2 px steps and fade by checker steps into the sky.
function glAurora(p, w, y0, amp, k, ph, len, top) {
    const A = GLACIER_AURORA;
    for (let x = 0; x < w; x++) {
        const t = x / w * Math.PI * 2, e = 0.5 + 0.5 * Math.sin(t * (k + 1) + ph * 3) * Math.cos(t * 2 + ph);
        if (e < 0.22)
            continue;
        const yc = Math.round(y0 + Math.sin(t * k + ph) * amp + Math.sin(t * (k + 3) + ph * 2) * amp * 0.35);
        const L = Math.round(len * e / 2) * 2 + Math.floor(hash2(x >> 1, k * 7 + 3) * 4) * 2, crest = e > 0.6 ? top : top - 1;
        for (let j = 0; j < L; j++) {
            const u = j / L, y = yc + j, ch = (x + y) & 1;
            const s = j < 1 ? crest : u < 0.3 ? crest - 1 : u < 0.4 ? crest - 1 - ch : u < 0.7 ? crest - 2 : crest - 2 - ch;
            if (s < 0 || (u >= 0.85 && ch))
                continue;
            p.px(x, y, A[s]);
        }
    }
}
// Ridge height at x: the lowest of every peak's slopes, measured with wrap-around distance.
function glRidge(peaks, x, w) {
    let best = 1e9, who = 0;
    peaks.forEach(([px, top, s], i) => {
        let d = x - px;
        d -= Math.round(d / w) * w;
        const y = top + Math.abs(d) * s;
        if (y < best) {
            best = y;
            who = i;
        }
    });
    return [Math.round(best), who];
}
// Faceted range: lit west faces, shaded east faces, a stepped snowline and gullies under it.
function glRange(p, peaks, F, w, h) {
    for (let x = 0; x < w; x++) {
        const [y0, i] = glRidge(peaks, x, w), [px, top, , sd] = peaks[i];
        let d = x - px;
        d -= Math.round(d / w) * w;
        const west = d < 0, snowLine = top + sd + Math.floor(hash2(x >> 2, i * 5 + 1) * 3) * 2 + Math.abs(d) * 0.4;
        for (let y = y0; y < h; y++) {
            let c;
            if (y === y0)
                c = west ? F.rim : F.snow;
            else if (y < snowLine)
                c = west ? F.snowL : F.snow;
            else if (y < snowLine + 2)
                c = bdDith(x, y, true, west ? F.snow : F.face, west ? F.lit : F.body);
            else
                c = west ? F.lit : F.face;
            // gullies: short dark runs below the snowline on a 6 px rhythm
            if (y >= snowLine + 2 && (x + i * 3) % 6 === 0 && y < snowLine + 6 + (hash2(x, i) * 10 | 0))
                c = west ? F.face : F.body;
            if (d === 0 && y > y0)
                c = F.face; // crest line between the faces
            p.px(x, y, c);
        }
    }
}
function glStation(p, cx, base) {
    const F = GLACIER_FAR[1];
    // radome: hemisphere lit from the left with lattice seams, on a short drum
    for (let j = 0; j < 7; j++) {
        const hw = Math.round(Math.sqrt(49 - (7 - j) ** 2));
        for (let i = -hw; i <= hw; i++)
            p.px(cx + i, base - 10 + j, (i + j * 2 + 70) % 5 === 0 ? F.face : i < -1 ? F.snowL : F.snow);
    }
    p.r(cx - 6, base - 3, 13, 3, F.lit);
    p.hl(cx - 6, base - 3, 13, F.snow);
    // mast with crossbars and a beacon
    const mx = cx + 14;
    p.vl(mx, base - 26, 26, F.snow);
    p.vl(mx + 1, base - 22, 22, F.face);
    for (const y of [base - 18, base - 10])
        p.hl(mx - 2, y, 5, F.snow);
    p.px(mx, base - 27, GLACIER_BEACON);
    p.r(cx - 10, base, 30, 2, F.lit);
    p.hl(cx - 10, base, 30, F.snowL);
}
const GLACIER_FAR_FRONT = [[70, 128, 0.85, 10], [170, 140, 1.1, 8], [262, 120, 0.8, 12], [356, 136, 1.0, 9], [448, 124, 0.9, 11]];
function glacierFar(p, w, h) {
    const S = GLACIER_STAR;
    for (let i = 0; i < 70; i++) {
        const x = Math.floor(hash2(i, 91) * w), y = 4 + Math.floor(hash2(i, 37) * 96), r = hash2(i, 5);
        if (r > 0.9) {
            p.px(x, y, S[2]);
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
                p.px((x + dx + w) % w, y + dy, S[0]);
        }
        else
            p.px(x, y, r > 0.6 ? S[1] : S[0]);
    }
    glAurora(p, w, 20, 9, 2, 0.6, 20, 3);
    glAurora(p, w, 52, 6, 3, 2.1, 12, 2);
    // [x, top, slope, snow depth]
    glRange(p, [[20, 74, 1.05, 18], [118, 92, 1.2, 14], [196, 66, 0.95, 22], [300, 88, 1.1, 16], [384, 70, 1.0, 20], [462, 96, 1.25, 12]], GLACIER_FAR[0], w, h);
    for (const [x, y, len, th] of [[40, 118, 120, 5], [250, 126, 140, 6], [430, 112, 90, 4]])
        farCloudBank(p, x, y, len, th, w, { ...GLACIER_FAR[0], rim: GLACIER_FAR[0].smoke2 });
    glRange(p, GLACIER_FAR_FRONT, GLACIER_FAR[1], w, h);
    glStation(p, 258, glRidge(GLACIER_FAR_FRONT, 258, w)[0] + 2);
    // ice shelf along the horizon
    const F = GLACIER_FAR[1];
    p.hl(0, 182, w, F.snowL);
    p.r(0, 183, w, 4, F.snow);
    p.hl(0, 187, w, F.face);
    for (let x = 6; x < w; x += 16)
        p.vl(x, 183, 4, F.lit);
    p.r(0, 188, w, h - 188, F.body);
}
// ----- mid layer: seracs, a stilted research station and snowed-in pines -----
// Serac: adjacent ice facets with slanted tops (cut down to the right), snow on each cut, lit west
// edges and one partial crevasse line per facet.
function midSerac(p, x, w, top, h, seed) {
    const I = GLACIER_MID_ICE, S = GLACIER_MID_SNOW;
    for (let fx = 0, f = 0; fx < w; f++) {
        const fw = Math.min(w - fx, 12 + Math.floor(hash2(seed, f) * 5) * 2), ft = top + Math.floor(hash2(seed + 1, f) * 6) * 8;
        const slope = 0.25 + hash2(seed + 2, f) * 0.5, lit = !(f & 1), cy = ft + 16 + Math.floor(hash2(seed + 3, f) * 4) * 8;
        for (let i = 0; i < fw; i++) {
            const X = x + fx + i, y0 = ft + Math.round(i * slope), u = i / fw;
            p.vl(X, y0, h - y0, i === 0 ? I[lit ? 5 : 4] : u < 0.3 ? I[lit ? 4 : 3] : u < 0.8 ? I[lit ? 3 : 2] : I[1]);
            p.px(X, y0, S[3]);
            p.vl(X, y0 + 1, 2, i < fw - 2 ? S[2] : S[1]);
            p.px(X, y0 + 3, i & 1 ? S[0] : S[1]);
            if (i > 0 && i < fw * 0.7) {
                p.px(X, cy + (i >> 2), I[0]);
                p.px(X, cy + 1 + (i >> 2), I[lit ? 5 : 4]);
            }
        }
        fx += fw;
    }
}
function midHut(p, x, w, top, legs, seed) {
    const M = GLACIER_MID, S = GLACIER_MID_SNOW, Wn = GLACIER_WIN, ht = 18;
    // stilts with X bracing between them
    for (let lx = x + 3; lx < x + w - 2; lx += 12)
        p.r(lx, top + ht, 2, legs, M[2]);
    for (let lx = x + 3; lx + 12 < x + w - 2; lx += 12)
        for (let t = 0; t < 10; t++) {
            const y = top + ht + 1 + Math.round(t * (legs - 3) / 10);
            p.px(lx + 1 + t, y, M[1]);
            p.px(lx + 11 - t, y, M[1]);
        }
    p.r(x, top, w, ht, M[3]);
    p.vl(x, top, ht, M[4]);
    p.vl(x + w - 1, top, ht, M[1]);
    p.hl(x, top + ht - 1, w, M[1]);
    for (let sx = x + 8; sx < x + w - 2; sx += 8)
        p.vl(sx, top + 2, ht - 3, M[2]);
    for (let wx = x + 3, i = 0; wx < x + w - 5; wx += 8, i++) {
        p.r(wx, top + 6, 4, 4, M[0]);
        const lit = hash2(seed, i);
        if (lit < 0.45) {
            p.r(wx, top + 7, 4, 3, Wn[1]);
            p.hl(wx, top + 7, 4, Wn[2]);
        }
        else if (lit < 0.6)
            p.r(wx, top + 8, 4, 2, Wn[0]);
    }
    p.r(x - 1, top - 3, w + 2, 3, S[2]);
    p.hl(x - 1, top - 3, w + 2, S[3]);
    p.hl(x - 1, top, w + 2, S[0]);
}
function midRadome(p, cx, top, r, h) {
    const M = GLACIER_MID;
    for (let y = 0; y <= r; y++) {
        const hw = Math.round(Math.sqrt(r * r - (r - y) ** 2));
        for (let i = -hw; i <= hw; i++) {
            let c = bdCylinder((i + r) / (2 * r), M);
            const seam = (y > 1 && (r - y) % 6 === 0) || (y > 2 && (Math.abs(i) === Math.round(hw * 0.5) || i === 0));
            if (seam && hw > 2)
                c = M[Math.max(1, M.indexOf(c) - 1)];
            p.px(cx + i, top + y, c);
        }
    }
    p.hl(cx - 9, top + 3, 4, M[5]);
    p.hl(cx - 11, top + 4, 3, M[5]);
    const w = r * 2 - 4;
    for (let i = 0; i < w; i++)
        p.vl(cx - r + 2 + i, top + r + 1, h - top - r - 1, bdCylinder(i / (w - 1), M));
    p.hl(cx - r, top + r + 1, r * 2 + 1, M[0]);
}
function midMast(p, x, top, h) {
    const M = GLACIER_MID;
    p.vl(x, top, h - top, M[4]);
    p.vl(x + 5, top, h - top, M[2]);
    for (let y = top + 2; y < h; y += 6) {
        for (let t = 0; t < 5; t++)
            p.px(x + t, y + t, M[3]);
        p.hl(x, y, 6, M[3]);
    }
    // dish on the lit side, a beacon on the tip
    p.map(['..aab', '.abbc', 'abbcc', 'abbc.', '.bc..'], x - 7, top + 8, { a: M[5], b: M[3], c: M[1] });
    p.hl(x - 2, top + 10, 3, M[2]);
    p.vl(x + 2, top - 8, 8, M[4]);
    p.px(x + 2, top - 9, GLACIER_BEACON);
}
function midPine(p, cx, base, tiers) {
    const M = GLACIER_MID, S = GLACIER_MID_SNOW;
    p.r(cx - 1, base - 4, 3, 4, M[1]);
    for (let t = 0; t < tiers; t++) {
        const y = base - 4 - (t + 1) * 7, hw = 3 + (tiers - t) * 2;
        for (let j = 0; j < 8; j++) {
            const ww = Math.round(hw * (j + 2) / 9);
            p.hl(cx - ww, y + j, ww * 2 + 1, j === 7 ? M[1] : M[2]);
            p.hl(cx - ww, y + j, Math.max(1, ww - 1), M[3]);
            if (j < 3)
                p.hl(cx - ww, y + j, ww * 2 + 1 - j, j === 0 ? S[3] : S[2]);
        }
    }
    p.px(cx, base - 5 - tiers * 7, S[3]);
}
function midPipeRun(p, x0, x1, y) {
    const M = GLACIER_MID, S = GLACIER_MID_SNOW, rows = [0, 4, 5, 3, 2, 1, 0];
    rows.forEach((r, i) => p.hl(x0, y + i, x1 - x0, M[r]));
    p.hl(x0, y, x1 - x0, S[1]);
    for (let x = x0 + 12; x < x1 - 3; x += 24) {
        p.r(x, y - 1, 3, 9, M[3]);
        p.vl(x, y - 1, 9, M[5]);
        p.vl(x + 2, y - 1, 9, M[1]);
    }
}
function glacierMid(p, w, h) {
    const M = GLACIER_MID, S = GLACIER_MID_SNOW;
    midSerac(p, 0, 64, 92, h, 3);
    midSerac(p, 354, 74, 104, h, 7);
    midSerac(p, 470, 42, 126, h, 11);
    // station: pipeline trestle behind, radome, comms mast and two huts on stilts
    for (let x = 108; x < 352; x += 24) {
        p.r(x, 168, 2, 18, M[2]);
        p.px(x, 168, M[4]);
    }
    midPipeRun(p, 100, 356, 160);
    midRadome(p, 244, 112, 20, 186);
    midMast(p, 296, 70, 186);
    midHut(p, 128, 48, 132, 36, 5);
    midHut(p, 310, 40, 146, 22, 9);
    for (const [x, tiers] of [[78, 4], [92, 3], [104, 5], [196, 3], [436, 4], [450, 5], [462, 3]])
        midPine(p, x, 188, tiers);
    // snow field along the bottom: wavy drift crest, lit top, darker body
    for (let x = 0; x < w; x++) {
        const t = x / w * Math.PI * 2, y = 186 + Math.round((Math.sin(t * 3) + Math.sin(t * 7 + 1) * 0.5) * 2);
        p.px(x, y, S[3]);
        p.px(x, y + 1, S[2]);
        p.vl(x, y + 2, 3, S[1]);
        p.vl(x, y + 5, h - y - 5, S[0]);
    }
    p.dith(0, 200, w, 2, M[2]);
}
// ----- foreground terrain: glacial ice blocks under packed snow -----
// Steel-blue old ice: desaturated so the saturated clear-ice sheets, pale thin ice and the cobalt
// ice-block material stay distinct. Firn strata are grey-violet with embedded pebbles.
const GLACIER_ICE = { k: '#0c1124', d: '#283656', b: '#364a6e', m: '#465e86', l: '#5e7aa0', h: '#8eaaca', s: '#e2f0ff' };
const GLACIER_ICE_DEEP = { k: '#090d1c', d: '#202c48', b: '#2c3c5c', m: '#384c70', l: '#4a6286', h: '#6c86a8', s: '#8eaaca' };
const GLACIER_FIRN = { k: '#0e0d1c', d: '#262640', m: '#363652', l: '#4a4866', peb: '#6e6a84', pebD: '#1a1a2c' };
const GLACIER_SNOW = { k: '#2a3454', d: '#6c7ea6', m: '#a8bad8', l: '#d4e2f2', h: '#f2f8ff' };
// Slippery sheet ice: clear, saturated and glossy, with diagonal sheen streaks; no snow on it.
const GLACIER_CLEAR = { k: '#0c2a50', d: '#1a5890', b: '#2874b0', m: '#3890cc', l: '#62b4e6', h: '#a4dcf6', s: '#f0fcff' };
// Cold steel catwalk trusses for alternate tiles (not used by the current map).
const GLACIER_GIRDER = { k: '#0a1018', d: '#26384a', b: '#32485c', m: '#46607a', l: '#6a88a2', h: '#a8c4d8' };
// Icicles hanging under ledges: left lit, right shaded, pale tip.
const GLACIER_ICICLE = { d: '#3a6a9c', m: '#6ea4d4', l: '#a8d4f2', h: '#e4f6ff' };
// Every 64 px: an 8 px firn stratum with pebbles, then two rows of 32×28 cleaved ice blocks
// (second row staggered). Each block has a lit upper-left fracture facet and a shaded lower-right
// corner; hashed variants add trapped bubbles, a frozen-in stone or a fracture.
function glacierWall(X, Y, depth = 1) {
    const R = depth >= 3 ? GLACIER_ICE_DEEP : GLACIER_ICE, F = GLACIER_FIRN, cy = Y & 63;
    if (cy < 8) {
        if (cy === 0 || cy === 7)
            return F.k;
        if (cy === 1)
            return F.l;
        if (cy === 6)
            return F.d;
        // pebbles: about a third of the 4 px cells hold one of three small shapes
        const r = hash2(X >> 2, (Y >> 6) + 3), q = X & 3;
        if (r < 0.34 && q < 3) {
            const shape = Math.floor(r * 9) % 3;
            if (cy === 3 && (q === 1 || (shape === 1 && q === 0)))
                return F.peb;
            if (cy === 4 && shape !== 2 && q === 0)
                return F.peb;
            if (cy === 4 && q > 0)
                return F.pebD;
            if (cy === 5 && shape === 2 && q === 1)
                return F.pebD;
        }
        // sediment streaks: lit and shaded runs by 8 px segment
        const seg = hash2(X >> 3, Y >> 6);
        if (cy === 2 && seg < 0.5)
            return (X + Y) & 1 ? F.l : F.m;
        if (cy === 5 && seg > 0.6)
            return (X + Y) & 1 ? F.d : F.m;
        return F.m;
    }
    const rowB = cy >= 36, py = rowB ? cy - 36 : cy - 8, gx = X + (rowB ? 16 : 0), px = gx & 31;
    if (py === 27 || px === 31)
        return R.k;
    if (py === 0 || px === 0)
        return R.l;
    if (py === 26 || px === 30)
        return R.d;
    const id = hash2((gx >> 5) * 7 + 5, (Y >> 6) * 2 + (rowB ? 1 : 0)), sum = px + py;
    const facet = 12 + Math.floor(id * 37) % 9, shadow = 44 + Math.floor(id * 53) % 5;
    if (id < 0.16) { // a rising trail of trapped bubbles: lit rim top-left, shaded bottom-right
        for (const [bx, by] of [[11, 19], [14, 13], [12, 7], [19, 16]]) {
            const dx = px - bx, dy = py - by;
            if (Math.abs(dx) + Math.abs(dy) !== 1)
                continue;
            return dx < 0 || dy < 0 ? R.h : R.d;
        }
    }
    else if (id < 0.26) { // frozen-in stone
        const dx = px - 20, dy = py - 17, e = dx * dx / 20 + dy * dy / 9;
        if (e <= 1)
            return e > 0.55 && dx + dy > 0 ? F.k : dx + dy < -3 ? F.peb : F.l;
        if (e <= 1.5 && dx + dy > 2)
            return R.d;
    }
    else if (id < 0.38) { // fracture running down from the top joint: dark groove, lit far wall
        const cx = 9 + ((py >> 2) & 1) - ((py >> 3) & 1) * 2;
        if (py < 21 && px === cx)
            return R.k;
        if (py < 21 && px === cx + 1)
            return R.h;
    }
    if (sum === facet)
        return R.h;
    if (sum < facet)
        return py === 1 || px === 1 ? R.l : R.m;
    if (sum === facet + 1)
        return R.d;
    if (sum >= shadow)
        return sum === shadow ? ((X + Y) & 1 ? R.d : R.b) : R.d;
    return R.b;
}
// Exposed tops: packed snow whose depth drifts by 8 px segments, a ripple line, then a shadow seam.
function glacierTop(X, _Y, ly) {
    const S = GLACIER_SNOW, seg = X >> 3, a = 5 + Math.floor(hash2(seg, 17) * 3), b = 5 + Math.floor(hash2(seg + 1, 17) * 3);
    const d = Math.round(a + (b - a) * (X & 7) / 8);
    if (ly === 0)
        return (X & 15) === 5 ? S.l : S.h;
    if (ly === 1)
        return S.l;
    if (ly === 2)
        return ((X + (seg & 1) * 4) & 7) < 3 ? S.m : S.l;
    if (ly < d - 1)
        return S.l;
    if (ly === d - 1)
        return S.m;
    if (ly === d)
        return S.d;
    if (ly === d + 1)
        return S.k;
    return null;
}
// Clear sheet ice: glossy edge, diagonal sheen streaks, darker base and a seam.
function glacierIce(X, Y, _lx, ly) {
    const C = GLACIER_CLEAR;
    if (ly === 0)
        return C.s;
    if (ly === 1)
        return C.h;
    if (ly === 2)
        return C.l;
    if (ly === 15)
        return C.k;
    if (ly >= 13)
        return C.d;
    const t = ((X - Y * 2) % 24 + 24) % 24;
    if (t === 0 || t === 1)
        return C.h;
    if (t === 2 || t === 9)
        return C.l;
    return ly >= 11 ? C.b : C.m;
}
const glacierAlt = (_X, _Y, lx, ly) => trussPx(GLACIER_GIRDER, lx, ly);
// One hanging icicle column (dx 0..2 across, k rows down, len rows long), or null.
function glacierIciclePx(dx, k, len) {
    const I = GLACIER_ICICLE, width = k < len * 0.35 ? 3 : k < len * 0.7 ? 2 : 1;
    if (dx >= width)
        return null;
    if (k === len - 1)
        return I.m;
    return dx === 0 ? (k < 2 ? I.h : I.l) : dx === 1 ? I.m : I.d;
}
// ----- interior back walls: ice caves, the refrigeration plant and the Tortoise lair -----
// Caves: deep indigo ice, darker and more violet than the steel-blue terrain; cyan crystals are the only glow.
const GLACIER_CAVE = { k: '#06071a', d: '#0c0e26', b: '#121532', m: '#181c3e', l: '#21274c', h: '#2d365e', g: '#16405a', G: '#2e8098', Y: '#86d8e8' };
// The cave keys under crystal light (a palette remap, never alpha).
const GLACIER_CAVE_GLOW = { k: '#071422', d: '#0b1c30', b: '#10263c', m: '#153048', l: '#1c3c56', h: '#284c68' };
// Plant: cold teal-grey steel with frost; lair: darker navy armour with red alert lamps.
const GLACIER_PLANT = { k: '#080b12', d: '#10161f', b: '#16202c', m: '#1e2a38', l: '#2a3848', h: '#3e5064', f: '#4a6078', F: '#7290aa', g: '#164a56', G: '#2c98a8', Y: '#98ecec' };
const GLACIER_LAIR = { k: '#05060e', d: '#0a0d1a', b: '#0f1424', m: '#151b30', l: '#1d253e', h: '#2b3654', f: '#3e4c6c', F: '#5e7092', g: '#4a1420', G: '#a83040', Y: '#ff8a80' };
let GLACIER_CAVE_ART = null;
function glacierCaveArt() {
    if (GLACIER_CAVE_ART)
        return GLACIER_CAVE_ART;
    const C = GLACIER_CAVE;
    // Flowstone: vertical flutes of frozen meltwater (widths per variant), lit west, shaded east, with
    // a drip lip every 32 rows staggered per flute. Tiles vertically; variants differ only by column.
    const flow = (widths) => paint(32, 32, p => {
        let x0 = 0;
        widths.forEach((fw, f) => {
            for (let i = 0; i < fw; i++) {
                const u = i / fw, c = i === 0 ? C.l : u < 0.4 ? C.m : i === fw - 1 ? C.d : C.b;
                p.vl(x0 + i, 0, 32, c);
                for (let y = (f * 11 + 3) & 31; y < 32; y += 32) {
                    if (u < 0.5)
                        p.px(x0 + i, y, C.l);
                    if (u < 0.7)
                        p.px(x0 + i, y + 1, C.d);
                }
            }
            x0 += fw;
        });
    }, null);
    // Fused ice column: wavy edges, cylinder shading, flaring into the ceiling (part 1) or floor (part 2).
    const pillar = (part) => paint(16, 16, p => {
        const ramp = [C.k, C.d, C.b, C.m, C.l, C.h];
        for (let y = 0; y < 16; y++) {
            const flare = part === 1 ? Math.max(0, 6 - y) >> 1 : part === 2 ? Math.max(0, y - 9) >> 1 : 0;
            const hw = 5 + (((y >> 2) & 1) ? 1 : 0) + flare, x0 = 8 - hw;
            for (let i = 0; i < hw * 2; i++)
                p.px(x0 + i, y, i === 0 || i === hw * 2 - 1 ? C.k : bdCylinder(i / (hw * 2 - 1), ramp));
        }
    }, null);
    // Strata: a darker band of old compressed ice; no lit top, so it never reads as a ledge.
    const strata = paint(16, 16, p => {
        p.dith(0, 4, 16, 1, C.d);
        p.r(0, 5, 16, 4, C.d);
        p.dith(0, 9, 16, 1, C.d);
        for (const x of [3, 10]) {
            p.px(x, 6, C.b);
            p.px(x + 1, 7, C.k);
        }
        p.hl(0, 8, 16, C.m);
    }, null);
    const fringe = paint(16, 16, p => {
        p.r(0, 0, 16, 2, C.d);
        p.hl(0, 2, 16, C.m);
        for (const [x, len] of [[1, 8], [5, 5], [9, 11], [13, 6]])
            for (let k = 0; k < len; k++) {
                const wd = k < len * 0.35 ? 3 : k < len * 0.7 ? 2 : 1;
                for (let dx = 0; dx < wd && x + dx < 16; dx++)
                    p.px(x + dx, 3 + k, dx === 0 ? C.h : dx === 1 ? C.l : C.d);
            }
    }, null);
    // Drift against the floor: low and barely lit on top, so the terrain snow stays the only walkable white.
    const drift = paint(16, 16, p => {
        const tops = [11, 11, 10, 10, 10, 11, 11, 12, 12, 11, 11, 11, 12, 12, 12, 11];
        tops.forEach((t, x) => { p.px(x, t, C.l); p.vl(x, t + 1, 15 - t, C.m); });
    }, null);
    const crystal = paint(16, 16, p => p.map([
        '.......k........',
        '......kYk.......',
        '......kYGk......',
        '..k...kYGk..k...',
        '.kYk..kYGk.kYk..',
        '.kYGk.kGGgkkYGk.',
        '.kGGk.kGGgkkGGk.',
        '.kGgk.kGGgkkGgk.',
        '..kGgkkGGgkkGgk.',
        '..kGgkkGggkkGgk.',
        '..kggkkGggkkggk.',
        '...kgkkgggkkgk..',
        '...kkkkkkkkkkk..',
    ], 0, 3, C), null);
    const bubbles = paint(16, 16, p => {
        for (const [x, y] of [[5, 11], [8, 7], [6, 3], [11, 9]]) {
            p.px(x, y - 1, C.h);
            p.px(x - 1, y, C.l);
            p.px(x + 1, y, C.d);
            p.px(x, y + 1, C.k);
        }
    }, null);
    GLACIER_CAVE_ART = {
        flows: [[8, 6, 10, 8], [6, 10, 8, 8], [10, 8, 6, 8], [8, 8, 10, 6]].map(flow),
        pillars: [0, 1, 2].map(pillar), strata, fringe, drift, crystal, bubbles,
    };
    return GLACIER_CAVE_ART;
}
const GLACIER_STEEL_ART = {};
// Plant and lair modules share shapes; each gets its own ramp. Frost settles on lit top edges.
function glacierSteelArt(name) {
    const cached = GLACIER_STEEL_ART[name];
    if (cached)
        return cached;
    const C = name === 'plant' ? GLACIER_PLANT : GLACIER_LAIR;
    const rivet = (p, x, y) => { p.px(x, y, C.h); p.px(x + 1, y, C.l); p.px(x, y + 1, C.l); p.px(x + 1, y + 1, C.k); };
    const frost = (p, x, y, w) => { for (let i = 0; i < w; i++)
        p.px(x + i, y, i % 3 === 1 ? C.F : C.f); };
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
        if (variant === 0) { // stiffening rib with frost on its top
            p.hl(2, 14, 28, C.l);
            p.hl(2, 15, 28, C.m);
            p.hl(2, 16, 28, C.d);
            p.hl(2, 17, 28, C.k);
            frost(p, 3, 13, 26);
        }
        else if (variant === 1) { // circulation fan behind a round grille
            for (let y = 5; y < 28; y++)
                for (let x = 5; x < 28; x++) {
                    const dx = x - 16, dy = y - 16, d2 = dx * dx + dy * dy;
                    if (d2 > 121)
                        continue;
                    const blade = (((Math.atan2(dy, dx) / Math.PI * 3 + 6) % 1) + 1) % 1 < 0.45;
                    p.px(x, y, d2 > 100 ? (dx + dy < 0 ? C.k : C.l) : d2 < 6 ? (dx + dy < 0 ? C.h : C.m) : blade ? C.m : C.d);
                }
            for (let y = 7; y < 26; y += 3)
                for (let x = 6; x < 27; x++) {
                    const dx = x - 16, dy = y - 16;
                    if (dx * dx + dy * dy < 96)
                        p.px(x, y, C.k);
                }
        }
        else if (variant === 2) { // coolant risers with a sight glass
            for (const x of [8, 20]) {
                p.vl(x, 2, 28, C.k);
                p.vl(x + 1, 2, 28, C.h);
                p.vl(x + 2, 2, 28, C.m);
                p.vl(x + 3, 2, 28, C.d);
                p.vl(x + 4, 2, 28, C.k);
            }
            p.r(20, 11, 5, 8, C.k);
            p.r(21, 12, 3, 6, C.g);
            p.vl(21, 12, 6, C.G);
            p.px(21, 12, C.Y);
            for (const y of [6, 24]) {
                p.r(7, y, 7, 2, C.l);
                p.hl(7, y + 1, 7, C.k);
                p.r(19, y, 7, 2, C.l);
                p.hl(19, y + 1, 7, C.k);
            }
        }
        else { // recessed hatch with a frosted sill
            p.r(8, 8, 16, 16, C.d);
            p.hl(8, 8, 16, C.k);
            p.vl(8, 8, 16, C.k);
            p.hl(9, 23, 15, C.l);
            p.vl(23, 9, 15, C.l);
            p.r(12, 14, 8, 3, C.m);
            p.hl(12, 14, 8, C.h);
            p.hl(12, 17, 8, C.k);
            frost(p, 9, 24, 15);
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
    }, null);
    const beam = paint(16, 16, p => {
        p.hl(0, 0, 16, C.k);
        frost(p, 0, 1, 16);
        p.hl(0, 2, 16, C.l);
        p.r(0, 3, 16, 3, C.d);
        p.hl(0, 6, 16, C.m);
        p.hl(0, 7, 16, C.k);
        p.px(7, 4, C.l);
        p.px(15, 4, C.l);
        p.dith(0, 8, 16, 2, C.k);
    }, null);
    const pipes = paint(16, 16, p => {
        [C.k, C.f, C.h, C.m, C.b, C.d, C.k].forEach((c, i) => p.hl(0, 2 + i, 16, c));
        [C.k, C.l, C.d, C.k].forEach((c, i) => p.hl(0, 10 + i, 16, c));
        p.r(11, 1, 3, 9, C.m);
        p.vl(11, 1, 9, C.h);
        p.vl(13, 1, 9, C.d);
        p.hl(11, 1, 3, C.k);
        p.hl(11, 9, 3, C.k);
        for (const x of [3, 7]) {
            p.px(x, 14, C.f);
            p.px(x, 15, C.F);
        } // frost drips
    }, null);
    const skirt = paint(16, 16, p => {
        p.hl(0, 6, 16, C.l);
        p.hl(0, 7, 16, C.m);
        p.r(0, 8, 16, 7, C.d);
        p.hl(0, 15, 16, C.k);
        p.vl(15, 7, 8, C.k);
        rivet(p, 3, 10);
        rivet(p, 11, 10);
        frost(p, 0, 5, 16);
    }, null);
    // status lamp in a caged housing: the only bright pixels on the wall, kept small
    const lamp = paint(8, 7, p => p.map(['.kkkkk..', 'kllllld.', 'klYGGld.', 'kdGGgld.', 'klGggld.', 'kddddd..', '.kkkk...'], 0, 0, C), null);
    // thermometer: coolant column low in a frosted tube
    const gauge = paint(6, 14, p => p.map([
        '.kkk..', 'kfFfk.', 'kfkfk.', 'kfkfk.', 'kfkfk.', 'kfkfk.', 'kfGfk.', 'kfGfk.', 'kfGfk.', 'kkGkk.', 'kGYGk.', 'kGGgk.', '.kkk..', '..lk..',
    ], 0, 0, C), null);
    return GLACIER_STEEL_ART[name] = { panels: [0, 1, 2, 3].map(panel), lattice, beam, pipes, skirt, lamp, gauge };
}
// ===================== Storm Reactor (elec theme) =====================
// A power station under a night thunderstorm. Key light stays top-left; lightning is the accent
// light that rims cloud undersides and far silhouettes lavender. Terrain is switchgear-green
// painted steel under a grating deck; alternate tiles are zinc trusses. Interiors are dark
// blue-violet switch rooms whose only glow is violet-white lamps and capacitor light, so cyan
// and white stay reserved for pulse blocks and arc beams.
const STORM_SKY = ['#07060f', '#0a0914', '#0d0c1a', '#110f20', '#151327', '#1a172e', '#1f1c35', '#25213c', '#2b2742', '#322d49'];
// storm cloud billows: outline, shade, body, lit; rim and glow are the lightning accent on undersides
const STORM_CLOUD = { k: '#0b0a16', d: '#131122', b: '#19172b', m: '#201d35', l: '#2a2641', rim: '#3d3659', glow: '#564c7c' };
const STORM_FAR = { body: '#0e0c19', face: '#131120', lit: '#191628', rim: '#352f4f', win: '#625c8c', beacon: '#c83c4c', line: '#1d1a2e' };
// mid: slate steel, dark (0) to highlight (5), and dark-glazed porcelain for insulators
const STORM_MID = ['#07080e', '#0c0e17', '#121622', '#191e2d', '#22293a', '#2e374b'];
const STORM_PORCELAIN = ['#120d12', '#1e161b', '#2c2026', '#3c2c30'];
const STORM_MID_LAMP = ['#2c2a58', '#7470c4'];
// Wrap-safe pixel for 512 px parallax strips.
const stPx = (p, x, y, c, w) => p.px(((x % w) + w) % w, y, c);
// ----- far layer: thunderheads, a transmission line and the reactor complex on the horizon -----
// Cumulus roll: a flat, lightning-rimmed underside at `base` under a crown of overlapping
// billows (heights hashed per billow). Lit on the top-left of each billow, with a shaded crease
// where two billows meet; band edges are checker-dithered between neighbouring cloud shades.
function stCumulus(p, x0, len, base, hgt, seed, w, C = STORM_CLOUD) {
    const bumps = [];
    for (let x = x0 - 4, i = 0; x < x0 + len; i++) {
        const r = Math.round(hgt * (0.45 + hash2(seed, i) * 0.55)), u = (x - x0) / len, taper = Math.min(1, u * 4, (1 - u) * 4);
        bumps.push([x + r, Math.max(3, Math.round(r * (0.4 + taper * 0.6)))]);
        x += Math.max(4, Math.round(r * 1.1));
    }
    const top = (x) => {
        let best = -1, who = -1;
        bumps.forEach(([cx, r], i) => { const d = x - cx; if (Math.abs(d) < r) {
            const y = Math.sqrt(r * r - d * d);
            if (y > best) {
                best = y;
                who = i;
            }
        } });
        return [Math.round(best), who];
    };
    for (let x = x0; x < x0 + len; x++) {
        const [ht, i] = top(x);
        if (i < 0)
            continue;
        const [cx, r] = bumps[i], nx = (x - cx) / r, crease = top(x - 1)[1] !== i;
        for (let j = 0; j <= ht; j++) {
            const y = base - ht + j, ch = (x + y) & 1, fromTop = j / Math.max(1, r);
            let c = nx < -0.15 && fromTop < 0.45 ? C.l : nx < 0.35 && fromTop < 0.3 ? C.l : C.m;
            if (c === C.l && (fromTop > 0.38 || nx > 0.25) && ch)
                c = C.m;
            if (nx > 0.55 || fromTop > 0.8)
                c = fromTop > 0.8 && fromTop < 0.9 && ch ? C.m : C.b;
            if (j === 0)
                c = nx < 0.4 ? C.l : C.m;
            if (crease && j > 1 && fromTop < 0.6)
                c = C.d;
            if (y === base)
                c = nx < 0.5 ? C.rim : C.d;
            stPx(p, x, y, c, w);
        }
    }
}
// Overcast shelf: stacked dark bands with dithered joints and a ragged, lightning-rimmed lower edge.
function stOvercast(p, y0, y1, w) {
    const C = STORM_CLOUD;
    for (let x = 0; x < w; x++) {
        const t = x / w * Math.PI * 2, bot = y1 + Math.round(3 + Math.sin(t * 5) * 3 + Math.sin(t * 13 + 1) * 1.5);
        for (let y = y0; y < bot; y++) {
            const ch = (x + y) & 1, t = bot - y;
            let c = t > 12 ? C.k : t === 12 ? (ch ? C.k : C.d) : t > 6 ? C.d : t === 6 ? (ch ? C.d : C.b) : t > 2 ? C.b : C.rim;
            if (t === 2)
                c = ch ? C.rim : C.b;
            p.px(x, y, c);
        }
    }
}
// Lattice transmission pylon: tapered legs with X bracing, two crossarms with insulator strings.
function stPylon(p, cx, top, base, w) {
    const F = STORM_FAR, h = base - top;
    for (let y = 0; y < h; y++) {
        const hw = 2 + Math.round(y * 10 / h);
        stPx(p, cx - hw, top + y, F.rim, w);
        stPx(p, cx + hw, top + y, F.line, w);
        if (y % 8 === 0)
            for (let i = -hw; i <= hw; i++)
                stPx(p, cx + i, top + y, F.line, w);
        const t = y % 8, k = Math.round((t / 8) * hw * 2) - hw;
        if (y > 6) {
            stPx(p, cx + k, top + y, F.line, w);
            stPx(p, cx - k, top + y, F.line, w);
        }
    }
    for (const [ay, aw] of [[10, 14], [22, 18]]) {
        for (let i = -aw; i <= aw; i++) {
            stPx(p, cx + i, top + ay, F.rim, w);
            stPx(p, cx + i, top + ay + 1, F.line, w);
        }
        for (const ix of [-aw + 1, aw - 1])
            for (let j = 2; j < 6; j++)
                stPx(p, cx + ix, top + ay + j, j & 1 ? F.lit : F.rim, w);
    }
    stPx(p, cx, top - 1, F.beacon, w);
}
// Sagging conductor between two pylon arms (a parabola with 1 px steps).
function stCable(p, x0, x1, y, sag, w) {
    for (let x = x0; x <= x1; x++) {
        const u = (x - x0) / (x1 - x0);
        stPx(p, x, y + Math.round(4 * sag * u * (1 - u)), STORM_FAR.line, w);
    }
}
// Reactor containment dome on a drum, lit from the left, with ring seams and a crane rail cap.
function stDome(p, cx, top, r, h) {
    const F = STORM_FAR, ramp = [F.body, F.body, F.face, F.lit, F.rim, F.rim];
    for (let y = 0; y <= r; y++) {
        const hw = Math.round(Math.sqrt(r * r - (r - y) ** 2));
        for (let i = -hw; i <= hw; i++) {
            let c = bdCylinder((i + r) / (2 * r), ramp);
            if (y > 2 && (r - y) % 7 === 0)
                c = F.body;
            p.px(cx + i, top + y, c);
        }
    }
    for (let i = 0; i < r * 2; i++)
        p.vl(cx - r + i, top + r + 1, h - top - r - 1, bdCylinder(i / (r * 2 - 1), ramp));
    p.hl(cx - r, top + r + 1, r * 2, F.body);
    for (let y = top + r + 8; y < h; y += 10)
        p.hl(cx - r + 2, y, r * 2 - 4, F.body);
    p.px(cx - 1, top - 1, F.beacon);
}
// Hyperbolic cooling tower in the far ramp.
function stTower(p, cx, top, rw, h) {
    const F = STORM_FAR, waist = top + Math.round((h - top) * 0.32);
    for (let y = top; y < h; y++) {
        const d = (y - waist) / (y < waist ? (waist - top) / 0.6 : (h - waist) / 1.2), hw = Math.round(rw * Math.sqrt(1 + d * d));
        for (let x = -hw; x <= hw; x++) {
            const u = (x + hw) / (2 * hw);
            p.px(cx + x, y, x === -hw ? F.rim : u < 0.35 ? F.lit : u < 0.7 ? F.face : F.body);
        }
    }
    const tw = Math.round(rw * Math.sqrt(1.36));
    p.hl(cx - tw, top, tw * 2 + 1, F.rim);
}
// Turbine hall: a long block with a lit roof edge and window runs lit floor by floor.
function stHall(p, x, wd, top, h, seed) {
    const F = STORM_FAR;
    for (let i = 0; i < wd; i++)
        p.vl(x + i, top, h - top, i === 0 ? F.rim : i / wd < 0.3 ? F.lit : F.face);
    p.hl(x, top, wd, F.rim);
    for (let wy = top + 5, f = 0; wy < h - 4; wy += 5, f++)
        for (let wx = x + 3; wx < x + wd - 3; wx += 4) {
            const run = hash2(seed * 13 + f, (wx - x) >> 4);
            if (run < 0.22)
                p.hl(wx, wy, 2, F.win);
            else
                p.hl(wx, wy, 2, F.body);
        }
}
function stormFar(p, w, h) {
    const F = STORM_FAR;
    // the overcast shelf, then a broken lower deck with lit undersides
    stOvercast(p, 0, 16, w);
    for (const [x, len, base, hgt, seed] of [[-30, 150, 52, 18, 3], [150, 120, 40, 14, 7], [290, 170, 60, 22, 11], [440, 110, 44, 12, 5], [60, 90, 92, 9, 13], [360, 80, 100, 8, 17]])
        stCumulus(p, x, len, base, hgt, seed, w);
    // reactor complex: cooling tower, dome, stacks with beacons and the turbine hall
    stTower(p, 96, 96, 18, h);
    stHall(p, 150, 92, 126, h, 3);
    stDome(p, 270, 98, 24, h);
    for (const [x, top] of [[316, 72], [328, 84]]) {
        p.r(x, top, 5, h - top, F.face);
        p.vl(x, top, h - top, F.rim);
        p.hl(x, top, 5, F.rim);
        p.px(x + 2, top - 1, F.beacon);
        for (let y = top + 8; y < h; y += 14)
            p.hl(x, y, 5, F.body);
    }
    stHall(p, 344, 70, 134, h, 9);
    stTower(p, 450, 108, 14, h);
    // transmission line in front of the complex: pylons every 128 px, wrap-safe
    for (let x = 40; x < w; x += 128) {
        stPylon(p, x, 88, 152, w);
        for (const [ay, aw] of [[10, 14], [22, 18]])
            for (const s of [-1, 1])
                stCable(p, x + s * (aw - 1), x + 128 + s * (aw - 1), 88 + ay + 6, 12, w);
    }
    p.hl(0, 152, w, F.rim);
    p.r(0, 153, w, h - 153, F.body);
    p.dith(0, 153, w, 2, F.face);
}
// ----- mid layer: the substation yard -----
// Lattice post: two chords with zig-zag bracing every 8 px.
function stLatticePost(p, x, top, h) {
    const M = STORM_MID;
    p.vl(x, top, h - top, M[5]);
    p.vl(x + 1, top, h - top, M[3]);
    p.vl(x + 6, top, h - top, M[2]);
    p.vl(x + 7, top, h - top, M[0]);
    for (let y = top; y < h; y += 8) {
        for (let t = 0; t < 6; t++)
            p.px(x + 1 + t, y + t, (y >> 3) & 1 ? M[3] : M[2]);
        p.hl(x, y, 8, M[4]);
    }
}
// Insulator stack: porcelain sheds (discs) on a post, lit left, with a metal cap.
function stInsulator(p, cx, top, sheds, hang = false) {
    const P = STORM_PORCELAIN, M = STORM_MID;
    for (let s = 0; s < sheds; s++) {
        const y = top + s * 3;
        p.hl(cx - 3, y, 7, P[2]);
        p.px(cx - 3, y, P[3]);
        p.px(cx + 3, y, P[0]);
        p.hl(cx - 2, y + 1, 5, P[1]);
        p.px(cx - 2, y + 1, P[2]);
        p.px(cx - 1, y + 2, P[2]);
        p.px(cx, y + 2, P[1]);
        p.px(cx + 1, y + 2, P[0]);
    }
    const capY = hang ? top + sheds * 3 : top - 2;
    p.hl(cx - 1, capY, 3, M[4]);
    p.hl(cx - 1, capY + 1, 3, M[2]);
}
// Power transformer: tank with a radiator fin bank, a conservator drum on brackets and three bushings.
function stTransformer(p, x, wd, top, h) {
    const M = STORM_MID, fins = Math.round(wd * 0.35), body = wd - fins;
    p.r(x, top, body, h - top, M[3]);
    p.vl(x, top, h - top, M[4]);
    p.hl(x, top, body, M[5]);
    p.vl(x + body - 1, top, h - top, M[1]);
    for (let y = top + 6; y < h - 4; y += 12) {
        p.hl(x + 2, y, body - 4, M[2]);
        p.hl(x + 2, y + 1, body - 4, M[4]);
    }
    // radiator fins: vertical ribs, lit edge then shadow, with headers top and bottom
    for (let i = 0; i < fins; i++)
        p.vl(x + body + i, top + 6, h - top - 10, i % 3 === 0 ? M[4] : i % 3 === 1 ? M[2] : M[1]);
    p.hl(x + body, top + 5, fins, M[4]);
    p.hl(x + body, h - 5, fins, M[2]);
    // conservator drum on brackets
    const dy = top - 14;
    for (let i = 0; i < 16; i++)
        p.vl(x + 2 + i, dy, 7, bdCylinder(i / 15, M));
    p.hl(x + 2, dy, 16, M[5]);
    p.vl(x + 5, dy + 7, 7, M[2]);
    p.vl(x + 14, dy + 7, 7, M[2]);
    for (let b = 0; b < 3; b++)
        stInsulator(p, x + body * (b + 1) / 4 | 0, top - 12, 4);
}
// Post insulator on a lattice stand (disconnect switch / breaker pole).
function stBreaker(p, cx, top, h) {
    const M = STORM_MID;
    stLatticePost(p, cx - 4, top + 18, h);
    p.r(cx - 6, top + 15, 13, 3, M[4]);
    p.hl(cx - 6, top + 15, 13, M[5]);
    p.hl(cx - 6, top + 17, 13, M[1]);
    stInsulator(p, cx, top, 5);
}
// Busbar gantry: two lattice posts and a lattice beam, insulator strings hanging to the busbars.
function stGantry(p, x0, x1, top, h) {
    const M = STORM_MID;
    stLatticePost(p, x0, top, h);
    stLatticePost(p, x1 - 8, top, h);
    p.hl(x0, top, x1 - x0, M[5]);
    p.hl(x0, top + 1, x1 - x0, M[3]);
    p.hl(x0, top + 7, x1 - x0, M[3]);
    p.hl(x0, top + 8, x1 - x0, M[0]);
    for (let x = x0 + 8; x < x1 - 8; x += 12)
        for (let t = 0; t < 6; t++) {
            p.px(x + t, top + 2 + t, M[2]);
            p.px(x + 11 - t, top + 2 + t, M[2]);
        }
    for (const x of [x0 + 18, (x0 + x1) >> 1, x1 - 18])
        stInsulator(p, x, top + 9, 4, true);
    for (const dy of [23, 26]) {
        p.hl(x0 + 8, top + dy, x1 - x0 - 16, M[4]);
        p.hl(x0 + 8, top + dy + 1, x1 - x0 - 16, M[1]);
    }
}
// Lightning mast: tall slim lattice with a spike and a beacon.
function stMast(p, x, top, h) {
    const M = STORM_MID;
    p.vl(x, top, h - top, M[4]);
    p.vl(x + 4, top, h - top, M[2]);
    for (let y = top + 3; y < h; y += 6) {
        for (let t = 0; t < 4; t++)
            p.px(x + t, y + t, M[3]);
        p.hl(x, y, 5, M[3]);
    }
    p.vl(x + 2, top - 14, 14, M[4]);
    p.px(x + 2, top - 15, STORM_FAR.beacon);
}
function stormMid(p, w, h) {
    const M = STORM_MID, Lm = STORM_MID_LAMP, g = 172;
    stGantry(p, 10, 112, 72, g);
    stGantry(p, 300, 404, 80, g);
    stMast(p, 196, 26, g);
    stTransformer(p, 124, 62, 126, g);
    stTransformer(p, 420, 52, 132, g);
    for (const x of [222, 248, 274])
        stBreaker(p, x, 102, g);
    p.hl(222, 102, 52, M[1]);
    p.hl(222, 105, 52, M[1]);
    stMast(p, 486, 48, g);
    // control house with two small cool windows
    p.r(330, 136, 50, 36, M[2]);
    p.hl(330, 136, 50, M[4]);
    p.vl(330, 136, 36, M[3]);
    p.vl(379, 136, 36, M[1]);
    p.r(328, 132, 54, 4, M[3]);
    p.hl(328, 132, 54, M[5]);
    p.hl(328, 135, 54, M[0]);
    for (const x of [338, 362]) {
        p.r(x, 144, 8, 6, M[0]);
        p.r(x + 1, 145, 6, 4, Lm[0]);
        p.hl(x + 1, 145, 6, Lm[1]);
    }
    p.r(352, 154, 8, 18, M[1]);
    p.vl(352, 154, 18, M[3]);
    // yard wall with posts every 32 px and its coping
    p.r(0, g, w, h - g, M[1]);
    p.hl(0, g, w, M[4]);
    p.hl(0, g + 1, w, M[3]);
    p.hl(0, g + 3, w, M[0]);
    for (let x = 6; x < w; x += 32) {
        p.r(x, g - 6, 4, 6, M[3]);
        p.vl(x, g - 6, 6, M[4]);
        p.hl(x, g - 6, 4, M[5]);
        p.vl(x + 3, g - 6, 6, M[1]);
    }
    for (let x = 22; x < w; x += 32)
        p.vl(x, g + 4, h - g - 4, M[0]);
}
// ----- foreground terrain: switchgear-green steel under a grating deck -----
// Painted plant steel, green-grey so it parts from the violet sky, the navy pulse cells and the
// blue-violet interiors. Highlights shift warm, shadows cool.
const STORM_PLATE = { k: '#0b0e12', d: '#1f2b2b', b: '#2d3d3a', m: '#3c4f4a', l: '#556a60', h: '#809886', s: '#dbe6c8' };
const STORM_PLATE_DEEP = { k: '#080a0d', d: '#182220', b: '#23302d', m: '#2f3e3a', l: '#42544c', h: '#5f7468', s: '#809886' };
// rubber-jacketed cable in the 8 px cable-tray course
const STORM_CABLE = { k: '#07080c', m: '#171a22', l: '#30343f' };
// Zinc-grey galvanised trusses for alternate ('=') tiles: crates, shelves, rod crossbars.
const STORM_GIRDER = { k: '#0d0f18', d: '#2a3044', b: '#384058', m: '#4c5672', l: '#6e7a98', h: '#aab4d0' };
// Every 64 px: an 8 px cable-tray course (three cables held by clamps every 16 px), then two
// rows of 32×28 plates (second row staggered) with louvre, breaker lever, conduit and label variants.
function stormWall(X, Y, depth = 1) {
    const R = depth >= 3 ? STORM_PLATE_DEEP : STORM_PLATE, Cb = STORM_CABLE, cy = Y & 63;
    if (cy < 8) {
        if (cy === 0 || cy === 7)
            return R.k;
        if (cy === 1)
            return R.h;
        if (cy === 6)
            return R.d;
        const q = X & 15;
        if (q === 8)
            return cy === 2 ? R.h : R.l;
        if (q === 9)
            return R.d;
        if (cy === 2)
            return R.b;
        return cy === 3 ? Cb.l : cy === 4 ? Cb.m : Cb.k;
    }
    const rowB = cy >= 36, py = rowB ? cy - 36 : cy - 8, gx = X + (rowB ? 16 : 0), px = gx & 31;
    if (py === 27 || px === 31)
        return R.k;
    if (py === 0 || px === 0)
        return R.l;
    if (py === 26 || px === 30)
        return R.d;
    if ((px === 3 || px === 27) && (py === 3 || py === 23))
        return R.h;
    if ((px === 4 || px === 28) && (py === 4 || py === 24))
        return R.k;
    const id = hash2((gx >> 5) * 7 + 9, (Y >> 6) * 2 + (rowB ? 1 : 0));
    if (id < 0.2 && px >= 8 && px <= 23 && py >= 9 && py <= 19) { // louvre: dark slot over a lit lip
        const s = (py - 9) % 3;
        return s === 0 ? R.k : s === 1 ? R.l : R.d;
    }
    if (id >= 0.2 && id < 0.32 && px >= 12 && px <= 19 && py >= 6 && py <= 19) { // breaker lever in a recessed slot
        if (py >= 9 && py <= 11 && px >= 13 && px <= 18)
            return py === 9 ? R.h : py === 10 ? R.l : R.d;
        if (py === 6 || px === 12)
            return R.d;
        if (py === 19 || px === 19)
            return R.h;
        return px === 15 || px === 16 ? R.d : R.k;
    }
    if (id >= 0.32 && id < 0.44 && px >= 20 && px <= 22 && py > 0 && py < 26) { // conduit with a coupling
        const c = py === 12 || py === 13 ? 1 : 0;
        return px === 20 ? (c ? R.h : R.l) : px === 21 ? (c ? R.l : R.m) : R.k;
    }
    if (id >= 0.44 && id < 0.54 && px >= 6 && px <= 25 && py >= 17 && py <= 21) { // stencilled label plate
        if (py === 17 || px === 6)
            return R.h;
        if (py === 21 || px === 25)
            return R.d;
        return py === 19 && px > 8 && px < 23 && (px % 4) !== 0 ? R.b : R.l;
    }
    if (py < 3)
        return R.m;
    if (py === 3)
        return (X + Y) & 1 ? R.m : R.b;
    return R.b;
}
// Exposed tops: a bright nosing, two rows of grating slots, then a seam into the plating.
function stormTop(X, _Y, ly) {
    const R = STORM_PLATE;
    if (ly === 0)
        return (X & 15) === 4 ? R.s : R.h;
    if (ly === 1)
        return (X & 31) === 0 ? R.m : R.l;
    if (ly === 2)
        return (X & 3) === 3 ? R.k : R.m;
    if (ly === 3)
        return (X & 3) === 3 ? R.d : R.b;
    if (ly === 4)
        return R.d;
    if (ly === 5)
        return R.k;
    return null;
}
const stormAlt = (_X, _Y, lx, ly) => trussPx(STORM_GIRDER, lx, ly);
// ----- rear machinery: arc emitters, ground terminals, rod masts and lift rails -----
// Neutral zinc rig between the interior wall and the terrain; the amber lamp keeps its endpoint cue.
const STORM_RIG = { k: '#0a0b12', d: '#1c2030', b: '#272c40', m: '#363d54', l: '#525b78', h: '#8590b0', s: '#c4cce0', haz: '#d8a020', hazD: '#7a5410', lamp: '#ffca78', lampH: '#fff4c8' };
// Ceiling arc emitter: a recessed socket plate with two porcelain-capped electrode stubs above the
// beam's dynamic nodes (x is the beam's left edge, w its width, y the ceiling underside).
function paintStormEmitter(g, x, w, y) {
    const R = STORM_RIG, P = STORM_PORCELAIN, x0 = x - 8, x1 = x + w + 8;
    rigFill(g, R.k, x0, y - 7, x1 - x0, 7);
    rigFill(g, R.d, x0 + 1, y - 6, x1 - x0 - 2, 5);
    rigFill(g, R.l, x0, y - 8, x1 - x0, 1);
    rigFill(g, R.h, x0, y - 7, 1, 6);
    rigFill(g, R.m, x1 - 1, y - 7, 1, 7);
    for (const X of [x0 + 2, x1 - 4]) {
        rigFill(g, R.h, X, y - 5, 1, 1);
        rigFill(g, R.k, X + 1, y - 4, 1, 1);
    }
    for (const nx of [x - 3, x + w - 1]) {
        rigFill(g, P[3], nx, y - 5, 4, 1);
        rigFill(g, P[2], nx, y - 4, 4, 1);
        rigFill(g, P[1], nx + 1, y - 3, 2, 1);
        rigFill(g, P[3], nx, y - 2, 4, 1);
        rigFill(g, P[1], nx + 1, y - 1, 2, 1);
    }
}
// Floor ground terminal: a dark copper-grey strike plate set into the deck under a beam.
function paintStormTerminal(g, x, w, y) {
    const R = STORM_RIG, x0 = x - 4, x1 = x + w + 4;
    rigFill(g, R.k, x0, y + 1, x1 - x0, 4);
    rigFill(g, R.m, x0 + 1, y + 1, x1 - x0 - 2, 1);
    rigFill(g, R.b, x0 + 1, y + 2, x1 - x0 - 2, 2);
    for (let X = x0 + 2; X < x1 - 1; X += 3)
        rigFill(g, R.l, X, y + 2, 1, 1);
}
// Lightning-rod mast under a roof crossbar: two lattice legs either side of the beam, footed on the roof.
function paintStormRodMast(g, x0, x1, top, bottom) {
    const R = STORM_RIG;
    for (const x of [x0, x1 - 5]) {
        rigFill(g, R.k, x, top, 5, bottom - top);
        rigFill(g, R.l, x, top, 1, bottom - top);
        rigFill(g, R.d, x + 3, top, 1, bottom - top);
        for (let y = top + 2; y < bottom - 4; y += 6)
            for (let t = 0; t < 3; t++)
                rigFill(g, R.m, x + 1 + t, y + t, 1, 1);
        rigFill(g, R.k, x - 2, bottom - 3, 9, 3);
        rigFill(g, R.l, x - 2, bottom - 3, 9, 1);
    }
}
// Vertical lift guide: two rods with wall brackets every 32 px, a head beam and a bottom buffer.
function paintStormLiftRails(g, cx, top, bottom) {
    const R = STORM_RIG;
    for (const x of [cx - 19, cx + 15]) {
        rigRod(g, x, top, bottom, 4, R);
        for (let y = top + 8; y < bottom - 8; y += 32)
            rigBracket(g, x - 2, y, 8, R);
    }
    rigFill(g, R.k, cx - 20, bottom - 2, 40, 2);
    rigFill(g, R.m, cx - 20, bottom - 2, 40, 1);
    // head beam tying the rails together above the top stop
    rigFill(g, R.k, cx - 21, top - 4, 42, 5);
    rigFill(g, R.l, cx - 21, top - 4, 42, 1);
    rigFill(g, R.m, cx - 20, top - 3, 40, 2);
    for (const X of [cx - 18, cx + 16])
        rigFill(g, R.h, X, top - 3, 1, 1);
}
// ----- interior back walls: switch rooms and the capacitor core -----
// Darker and bluer than the green terrain; g/G/Y are the violet-white lamp shades.
const STORM_WALL = { k: '#06060c', d: '#0c0d17', b: '#121420', m: '#181b2a', l: '#212536', h: '#2e3349', c: '#0e0f18', C: '#1d2030', g: '#26245a', G: '#5c58c0', Y: '#c4c0ff' };
// The wall keys under capacitor light (a violet palette remap, never alpha).
const STORM_WALL_GLOW = { k: '#0a0818', d: '#110e24', b: '#181430', m: '#201b3c', l: '#2a244a', h: '#3a325e', c: '#120f22', C: '#241e3c' };
let STORM_WALL_ART = null;
function stormWallArt() {
    if (STORM_WALL_ART)
        return STORM_WALL_ART;
    const C = STORM_WALL;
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
        if (variant !== 1)
            for (const [x, y] of [[3, 3], [26, 3], [3, 26], [26, 26]])
                rivet(p, x, y);
        if (variant === 0) { // stiffening rib
            p.hl(2, 14, 28, C.l);
            p.hl(2, 15, 28, C.m);
            p.hl(2, 16, 28, C.d);
            p.hl(2, 17, 28, C.k);
        }
        else if (variant === 1) { // switchgear cabinet: two door leaves, handles and a dark meter window
            p.vl(15, 2, 28, C.k);
            p.vl(16, 2, 28, C.l);
            for (const x of [12, 19]) {
                p.vl(x, 13, 6, C.h);
                p.vl(x + 1, 13, 6, C.k);
            }
            p.r(4, 5, 8, 6, C.k);
            p.r(5, 6, 6, 4, C.c);
            p.hl(5, 9, 6, C.C);
            p.px(8, 7, C.h);
            for (let y = 22; y < 28; y += 2) {
                p.hl(4, y, 8, C.d);
                p.hl(20, y, 8, C.d);
            }
        }
        else if (variant === 2) { // cable run: three jacketed cables dropping through clamps
            for (const x of [9, 14, 19]) {
                p.vl(x, 0, 32, C.c);
                p.vl(x + 1, 0, 32, C.C);
                p.vl(x + 2, 0, 32, C.c);
                p.vl(x + 3, 0, 32, C.k);
            }
            for (const y of [7, 23]) {
                p.r(7, y, 18, 3, C.m);
                p.hl(7, y, 18, C.h);
                p.hl(7, y + 2, 18, C.k);
            }
        }
        else { // louvred vent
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
    }, null);
    // bus duct riser: a flanged vertical housing, lit left, with a joint every 16 px
    const duct = paint(16, 16, p => {
        const ramp = [C.k, C.d, C.b, C.m, C.l, C.h];
        for (let i = 0; i < 12; i++)
            p.vl(2 + i, 0, 16, bdCylinder(i / 11, ramp));
        p.vl(1, 0, 16, C.k);
        p.vl(14, 0, 16, C.k);
        p.r(0, 6, 16, 3, C.m);
        p.hl(0, 6, 16, C.h);
        p.hl(0, 8, 16, C.k);
        p.px(3, 7, C.h);
        p.px(12, 7, C.d);
    }, null);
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
    // ceiling cable tray on hangers, cables showing over its lip
    const tray = paint(16, 16, p => {
        for (const x of [3, 11]) {
            p.vl(x, 0, 6, C.l);
            p.vl(x + 1, 0, 6, C.k);
        }
        p.hl(0, 6, 16, C.c);
        p.hl(0, 7, 16, C.C);
        p.hl(0, 8, 16, C.c);
        p.hl(0, 9, 16, C.h);
        p.r(0, 10, 16, 2, C.m);
        p.hl(0, 12, 16, C.d);
        p.hl(0, 13, 16, C.k);
        p.dith(0, 14, 16, 1, C.k);
    }, null);
    const skirt = paint(16, 16, p => {
        p.hl(0, 6, 16, C.l);
        p.hl(0, 7, 16, C.m);
        p.r(0, 8, 16, 7, C.d);
        p.hl(0, 15, 16, C.k);
        p.vl(15, 7, 8, C.k);
        p.hl(0, 10, 16, C.c);
        p.hl(0, 11, 16, C.C);
        p.hl(0, 12, 16, C.k);
        rivet(p, 3, 13);
        rivet(p, 11, 13);
    }, null);
    // caged violet lamp: the only bright pixels on a switch-room wall, kept small
    const lamp = paint(8, 7, p => p.map(['.kkkkk..', 'kllllld.', 'klYGGld.', 'kdGGgld.', 'klGggld.', 'kddddd..', '.kkkk...'], 0, 0, C), null);
    // round panel voltmeter with a dim face and a needle
    const meter = paint(10, 12, p => p.map([
        '..kkkkk...', '.kllllldk.', 'klhhhhhldk', 'klhkhhhhdk', 'klhhkhhhdk', 'klhhhkhhdk', 'kldddddddk', '.kkkkkkkk.', '....lk....', '....lk....', '....lk....', '....lk....',
    ], 0, 0, C), null);
    // capacitor can: a tall drum with two porcelain terminals and a violet charge band
    const cap = paint(16, 32, p => {
        const ramp = [C.k, C.d, C.b, C.m, C.l, C.h], P = STORM_PORCELAIN;
        for (let i = 0; i < 12; i++)
            p.vl(2 + i, 8, 24, bdCylinder(i / 11, ramp));
        p.hl(2, 8, 12, C.h);
        p.hl(2, 9, 12, C.l);
        p.hl(2, 31, 12, C.k);
        for (const y of [14, 25]) {
            p.hl(2, y, 12, C.k);
            p.hl(2, y + 1, 12, C.d);
        }
        p.hl(3, 19, 10, C.g);
        p.hl(3, 20, 10, C.G);
        p.hl(5, 20, 3, C.Y);
        p.hl(3, 21, 10, C.g);
        for (const x of [4, 9]) {
            p.hl(x, 2, 3, P[3]);
            p.hl(x, 3, 3, P[1]);
            p.hl(x, 4, 3, P[3]);
            p.hl(x, 5, 3, P[1]);
            p.hl(x, 6, 3, P[2]);
            p.px(x + 1, 1, C.h);
            p.px(x + 1, 7, C.k);
        }
    }, null);
    return STORM_WALL_ART = { panels: [0, 1, 2, 3].map(panel), duct, beam, tray, skirt, lamp, meter, cap };
}
// Panel variants by weight: rib, cabinet, cable run, vent.
function stormPanelVariant(col, row) {
    const r = hash2((col >> 1) * 29 + 5, (row >> 1) * 13 + 7);
    return r < 0.42 ? 0 : r < 0.68 ? 1 : r < 0.84 ? 2 : 3;
}
// One back-wall cell. Bus duct risers every 12 columns, beams every 6 rows, cable trays under
// ceilings, skirting over floors; lamps ride the beams mid-bay and meters sit above floors. In the
// capacitor core, cans stand on the floor every 4 columns and return their glow centres.
function paintStormWallCell(b, col, row, ceiling, floor, core, glows) {
    const art = stormWallArt(), x = col * 16, y = row * 16, bay = col % 12;
    b.drawImage(art.panels[stormPanelVariant(col, row)], (col & 1) * 16, (row & 1) * 16, 16, 16, x, y, 16, 16);
    if (bay === 0)
        b.drawImage(art.duct, x, y);
    else if (row % 6 === 0 && !ceiling && !floor) {
        b.drawImage(art.beam, x, y);
        if (bay === 6)
            b.drawImage(art.lamp, x + 4, y + 9);
    }
    if (ceiling && bay !== 0)
        b.drawImage(art.tray, x, y);
    if (floor)
        b.drawImage(art.skirt, x, y);
    if (core && floor && bay % 4 === 2) {
        b.drawImage(art.cap, x, y - 16);
        glows.push([x + 8, y + 4]);
    }
    else if (!core && floor && bay === 9)
        b.drawImage(art.meter, x + 3, y - 8);
}
// Capacitor light: wall colours near each charge band remap to the violet tier with a dithered edge.
function stormCapacitorLight(b, W, H, glows) {
    const C = STORM_WALL;
    const map = new Map(Object.entries(STORM_WALL_GLOW).map(([k, v]) => [hexRGB(C[k]), hexRGB(v)]));
    for (const [cx, cy] of glows) {
        const x0 = Math.max(0, cx - 22), y0 = Math.max(0, cy - 26), w = Math.min(W - x0, 44), h = Math.min(H - y0, 40);
        const img = b.getImageData(x0, y0, w, h), d = img.data;
        for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
                const dx = x0 + i - cx, dy = (y0 + j - cy) * 1.2, r = Math.sqrt(dx * dx + dy * dy);
                if (r > 20 || (r > 14 && ((i + j) & 1)))
                    continue;
                const o = (j * w + i) * 4, to = map.get((d[o] << 16) | (d[o + 1] << 8) | d[o + 2]);
                if (to !== undefined && d[o + 3]) {
                    d[o] = to >> 16;
                    d[o + 1] = (to >> 8) & 255;
                    d[o + 2] = to & 255;
                }
            }
        b.putImageData(img, x0, y0);
    }
    // hang each mine lamp under its cap (the first glow is the Fault's amber lamp, painted by the stage)
    for (const [cx, cy] of glows.slice(1))
        b.drawImage(quarryMineArt().lamp, cx - 4, cy - 6);
}
// ----- gameplay skins: stage spikes, boss shutter and the cracked cabinet seal -----
const CITADEL_RIG = { ...STORM_RIG, k: '#100c1a', d: '#292038', b: '#3a304c', m: '#504260', l: '#706080', h: '#a090b4', s: '#e0d0f0' };
// Runtime recolor of the approved pixels: violet armor/orbit and powered green trim.
const ZENITH_STEEL = ['#140a22', '#28153e', '#392052', '#503074', '#7950a0', '#b28cda', '#ead8ff'];
// Citadel Ramparts material ramps; independent of the shared fortress backdrop.
const RAMPARTS_ARMOR = ['#140a22', '#28153e', '#392052', '#503074', '#7950a0', '#b28cda', '#ead8ff'];
const RAMPARTS_BRONZE = ['#241824', '#503132', '#865038', '#bb8050', '#e6bb78'];
const RAMPARTS_REAR = ['#0b1020', '#19213a', '#293452', '#435373'];
const ZENITH_TRUSS = ['#101624', '#293b51', '#4c6382', '#91a2be', '#d8e2f0'];
const ZENITH_WALL = ['#0b1020', '#19213a', '#293452', '#435373'];
const ZENITH_LAMP = ['#153e2e', '#2a8a58', '#50ff98'];
const ZENITH_SKY = ['#040208', '#08040e', '#10071c', '#1b0c2d', '#28123d'];
const ZENITH_PLANET = ['#27123f', '#4a216a', '#74419a', '#ae78d4'];
const ZENITH_FAR = ['#171027', '#2a1940', '#472a64'];
const ZENITH_MID = ['#102332', '#1c3848', '#31576b', '#507c90'];
const ZENITH_HAZE = ['#12091e', '#20102f', '#331747'];
const ZENITH_PORT = ['#1c4a38', '#40e088'];
// A continuous mounting rail, with a bright edge, recessed fasteners and a dark underside.
function spikeRail(p, R, down) {
    const Y = (y) => down ? 15 - y : y;
    for (let y = 12; y < 16; y++)
        p.hl(0, Y(y), 16, y === 12 ? R.h : y === 13 ? R.m : y === 14 ? R.d : R.k);
    for (const x of [2, 10]) {
        p.px(x, Y(13), R.s);
        p.px(x + 1, Y(14), R.k);
    }
}
// Highway: sharpened ribbed rebar in a rusted retaining strip, with separated steel points.
function highwaySpikes(p, down = false) {
    const R = HIGHWAY_RIG, U = HIGHWAY_RUST, Y = (y) => down ? 15 - y : y;
    spikeRail(p, R, down);
    for (const x of [1, 5, 9, 13]) {
        p.px(x, Y(1), R.s);
        p.px(x, Y(2), R.h);
        for (let y = 3; y < 12; y++) {
            p.px(x, Y(y), y % 3 === 0 ? R.s : R.h);
            p.px(x + 1, Y(y), y > 8 ? U.m : R.d);
            if (y % 3 === 0)
                p.px(x - 1, Y(y), U.l);
        }
    }
    p.hl(0, Y(14), 16, U.d);
}
// Foundry: tapered steel teeth with small heat-white tips, rather than a continuous glow band.
function foundrySpikes(p, down = false) {
    const R = FOUNDRY_RIG, F = FOUNDRY_GLOW, Y = (y) => down ? 15 - y : y;
    spikeRail(p, R, down);
    for (const x0 of [0, 4, 8, 12])
        for (let y = 1; y < 12; y++) {
            const w = y < 4 ? 1 : y < 8 ? 2 : 3, x = x0 + (w === 3 ? 0 : 1);
            for (let i = 0; i < w; i++)
                p.px(x + i, Y(y), y < 4 ? F[5 - y] : i === 0 ? R.s : i === w - 1 ? R.d : R.m);
        }
}
// Glacier: two faceted shards of unequal height, fused into ice instead of a metal holder.
function glacierSpikes(p, down = false) {
    const R = GLACIER_CLEAR, Y = (y) => down ? 15 - y : y;
    for (let y = 12; y < 16; y++)
        p.hl(0, Y(y), 16, y === 12 ? R.h : y === 13 ? R.m : y === 14 ? R.d : R.k);
    for (const [x0, tip] of [[0, 1], [8, 3]])
        for (let y = tip; y < 13; y++) {
            const w = 1 + 2 * Math.floor((y - tip) / 4), x = x0 + 3 - (w >> 1);
            for (let i = 0; i < w; i++)
                p.px(x + i, Y(y), y === tip ? R.s : i <= (w >> 1) ? (i === 0 ? R.h : R.l) : i === w - 1 ? R.d : R.m);
            if (y === tip + 5)
                p.px(x + (w >> 1), Y(y), R.s);
        }
}
// Citadel: two broad bevelled blades; dark gaps preserve the hazard silhouette across seams.
function citadelSpikes(p, down = false) {
    const R = CITADEL_RIG, Y = (y) => down ? 15 - y : y;
    spikeRail(p, R, down);
    for (const x0 of [0, 8])
        for (let y = 1; y < 12; y++) {
            const w = 1 + 2 * Math.floor((y - 1) / 3), x = x0 + 3 - (w >> 1);
            for (let i = 0; i < w; i++)
                p.px(x + i, Y(y), y === 1 ? R.s : i === 0 ? R.h : i < (w >> 1) ? R.l : i === (w >> 1) ? R.s : i === w - 1 ? R.k : R.d);
        }
}
// Spike tile: four tapered electrode prongs (lit left, shaded right, dark gaps) on a busbar rail, each
// with a pale-yellow charged tip; yellow here keeps its danger meaning. `down` hangs it from a ceiling.
const STORM_SPARK = { d: '#8a6a18', m: '#e0b830', h: '#fff4b0' };
function stormSpikes(p, down = false) {
    const R = STORM_RIG, S = STORM_SPARK, Y = (y) => down ? 15 - y : y;
    // rail: lit nosing, body with insulator studs, dark underside
    for (let x = 0; x < 16; x++) {
        p.px(x, Y(12), R.h);
        p.px(x, Y(13), x % 8 === 3 ? STORM_PORCELAIN[3] : R.m);
        p.px(x, Y(14), x % 8 === 3 ? STORM_PORCELAIN[1] : R.d);
        p.px(x, Y(15), R.k);
    }
    // prongs taper 3 -> 2 -> 1 px with a 1 px gap between them; the top two rows are the charged tip
    for (const x0 of [0, 4, 8, 12])
        for (let r = 0; r < 11; r++) {
            const y = Y(11 - r), w = r < 4 ? 3 : r < 8 ? 2 : 1;
            for (let i = 0; i < w; i++) {
                let c = w === 1 ? R.h : i === 0 ? R.h : i === w - 1 ? R.d : R.m;
                if (r === 10)
                    c = S.h;
                else if (r === 9)
                    c = S.m;
                else if (r === 8)
                    c = S.d;
                p.px(x0 + 1 + i - (w === 3 ? 1 : 0), y, c);
            }
            if (r < 4)
                p.px(x0 + 3, y, R.k);
        }
}
// Boss shutter: riveted blast slats every 8 px between guide channels, a hazard band on the closing
// edge (a stop zone) and a lamp housing whose blinking cue is drawn live. Rows retract from the top.
const SHUTTER_RAMPS = {
    city: HIGHWAY_RIG,
    fire: FOUNDRY_RIG,
    ice: { ...STORM_RIG, ...GLACIER_GIRDER, s: GLACIER_SNOW.h },
    fortress: CITADEL_RIG,
    elec: STORM_RIG,
};
const SHUTTER_ART = {};
function stormShutterArt(h) {
    return stageShutterArt('elec', h);
}
function stageShutterArt(theme, h) {
    const key = theme + ':' + h;
    if (SHUTTER_ART[key])
        return SHUTTER_ART[key];
    const R = SHUTTER_RAMPS[theme] || STORM_RIG;
    return SHUTTER_ART[key] = paint(16, h, p => {
        for (let y = 0; y < h; y++) {
            const s = y & 7;
            p.hl(2, y, 12, s === 0 ? R.h : s === 1 ? R.l : s === 6 ? R.d : s === 7 ? R.k : s === 3 ? R.l : s === 4 ? R.b : R.m);
            p.px(0, y, R.k);
            p.px(1, y, R.l);
            p.px(14, y, R.d);
            p.px(15, y, R.k);
            if (s === 2 || s === 5) {
                p.px(3, y, s === 2 ? R.s : R.k);
                p.px(12, y, s === 2 ? R.s : R.k);
            }
        }
        for (let j = 0; j < 4; j++)
            for (let i = 2; i < 14; i++)
                p.px(i, h - 4 + j, j === 3 ? R.hazD : ((i + j) & 7) < 4 ? R.haz : R.k);
        p.r(5, h - 10, 6, 5, R.k);
        p.hl(5, h - 10, 6, R.l);
    }, null);
}
// Cracked cabinet seal: a paler riveted seal plate held by two straps, split by a jagged open
// fracture (lit near lip, dark gap and lee side) with hairline branches; the straps snap where the fracture crosses them. Reads as breakable.
function paintStormSeal(p, w, h) {
    const R = STORM_PLATE, Cb = STORM_CABLE, straps = [6, h - 9];
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            let c = x === 0 || y === 0 ? R.s : x === w - 1 || y === h - 1 ? R.k : x === 1 || y === 1 ? R.h : x === w - 2 || y === h - 2 ? R.m : R.l;
            const sy = straps.find(v => y >= v && y < v + 3);
            if (sy !== undefined && x > 0 && x < w - 1)
                c = y === sy ? R.s : y === sy + 1 ? R.h : R.m;
            p.px(x, y, c);
        }
    for (let cell = 0; cell < w / 16; cell++) {
        const cx = cell * 16;
        for (const [rx, ry] of [[3, 3], [12, 3], [3, h - 4], [12, h - 4]]) {
            p.px(cx + rx, ry, R.s);
            p.px(cx + rx + 1, ry + 1, R.k);
        }
        let x = 6 + Math.floor(hash2(cell + 41, h) * 3);
        for (let y = 1; y < h - 1; y++) {
            const r = hash2(cell * 23 + y, 19);
            p.px(cx + x - 1, y, R.s);
            p.px(cx + x, y, R.k);
            p.px(cx + x + 1, y, R.k);
            p.px(cx + x + 2, y, R.d);
            // dark hairline branches every 9 rows, and a snapped strap end with a cable stub
            if (y % 9 === 4) {
                const d = r < 0.5 ? -1 : 1;
                for (let k = 1; k < 4; k++)
                    p.px(cx + x + (d < 0 ? -1 : 2) + d * k, y + k, R.d);
            }
            if (straps.includes(y)) {
                p.px(cx + x + 3, y + 3, Cb.l);
                p.px(cx + x + 3, y + 4, Cb.k);
            }
            if (r < 0.3)
                x = Math.max(5, x - 1);
            else if (r > 0.7)
                x = Math.min(9, x + 1);
        }
    }
}
// ===================== Seismic Quarry (earth theme) =====================
// An open-pit quarry at dusk. Key light stays top-left; the low sun is the accent light that rims
// far bench edges warm. Terrain is stratified ochre sandstone with umber shale beds under a pale
// gravel bench cap; timber is the safe-platform material. Behind the playfield everything is
// darker and cooler (slate mine steel, violet-umber mine rock).
const QUARRY_SKY = ['#10141f', '#151a28', '#1e2232', '#33303e', '#523c44', '#6a4846', '#7a5248', '#86594a', '#8e5e4c', '#94624e'];
// far: the terraced quarry wall across the pit and a mesa skyline beyond it
const QUARRY_FAR = {
    mesa: '#2c2632', mesaL: '#352d38', mesaR: '#5c4446',
    k: '#1e1a24', body: '#25202a', face: '#2b252f', lit: '#322a33', bench: '#3c3138', rim: '#4c3c40', sun: '#5e4846',
    smoke: '#2e2832', smoke2: '#362e37', haze: '#40343a', line: '#1c1820',
};
// mid: slate mine steel dark (0) to highlight (5), spoil rock and old timber, all below terrain contrast
const QUARRY_MID = ['#0a090d', '#121016', '#1b171f', '#27212a', '#352d36', '#4a3f48'];
const QUARRY_SPOIL = ['#0e0b0d', '#181314', '#231b1b', '#302523', '#40322c'];
const QUARRY_MID_WOOD = ['#0f0b0b', '#1a1312', '#261b18', '#33241e'];
const QUARRY_MID_WIN = ['#1a2028', '#3e4c56'];
// terrain: ochre sandstone beds, a browner sandstone bed and umber shale partings
const QUARRY_SAND = { k: '#1c120e', d: '#4e3524', b: '#6c4b30', m: '#8a6840', l: '#ab8852', h: '#cdab70', s: '#efd9a4' };
const QUARRY_SAND_DEEP = { k: '#150d0a', d: '#3e2a1d', b: '#563c27', m: '#6c5033', l: '#8a6840', h: '#ab8852', s: '#cdab70' };
const QUARRY_BROWN = { k: '#180e0c', d: '#3e261c', b: '#573626', m: '#714a30', l: '#8f613c', h: '#b08252', s: '#d6b480' };
const QUARRY_BROWN_DEEP = { k: '#120a09', d: '#311e16', b: '#462b1e', m: '#5a3b27', l: '#714a30', h: '#8f613c', s: '#b08252' };
const QUARRY_SHALE = { k: '#120b0b', d: '#2a1a17', m: '#3c2720', l: '#52362a', peb: '#866246', pebD: '#1c110f' };
// bench cap: packed pale gravel with a bright lip, distinct from the ochre faces
const QUARRY_CAP = { k: '#24160f', d: '#5e4634', m: '#8e7558', l: '#b8a07c', h: '#dccaa4', s: '#f6ecd2' };
// timber trestles and crates for alternate ('=') tiles: weathered grey-brown, the safe-platform material
const QUARRY_TIMBER = { k: '#150e0b', d: '#3a2a22', b: '#514034', m: '#6a5646', l: '#8a745e', h: '#b8a284', nail: '#2a2224' };
// drill steel and iron fittings
const QUARRY_STEEL = { k: '#121218', d: '#363a46', m: '#596070', l: '#8a92a4', h: '#c2c8d4', s: '#f2f4f8' };
// rig: iron and mine timber hardware between the back wall and the terrain; amber stays the lamp cue
const QUARRY_RIG = { k: '#0e0c10', d: '#25222a', b: '#332f38', m: '#46404a', l: '#635b66', h: '#928898', s: '#c8bfcc', haz: '#d8a020', hazD: '#7a5410', lamp: '#ffb440', lampH: '#fff0c0' };
// ----- far layer: mesas, the terraced far wall of the pit and a dust bank at its foot -----
const qWave = (x, w, terms) => terms.reduce((s, [a, k, ph]) => s + a * Math.sin(x / w * Math.PI * 2 * k + ph), 0);
const qFarTop = (x, w) => 110 + 2 * Math.round(qWave(x, w, [[3, 2, 0.7], [1.6, 5, 1.3]]));
// Mesa skyline: flat tops held for whole 16-48 px runs with 3 px steps, a lit west lip on each rise.
function qMesas(p, w, h) {
    const F = QUARRY_FAR, tops = [];
    for (let x = 0, y = 92; x < w;) {
        const run = 16 + Math.floor(hash2(x, 3) * 3) * 16, next = 84 + Math.floor(hash2(x, 5) * 7) * 3;
        for (let i = 0; i < run && x + i < w; i++)
            tops[x + i] = y;
        x += run;
        y = next;
    }
    for (let x = 0; x < w; x++) {
        const t = tops[x], up = tops[(x + w - 1) % w] > t;
        for (let y = t; y < h; y++)
            p.px(x, y, y === t || (up && y < t + 6) ? F.mesaR : y < t + 3 ? F.mesaL : F.mesa);
    }
}
// The far wall: a rim, then six benches whose lit floors follow the wall's bays; faces carry drill
// lines and darken toward their foot; gullies cut down through two faces (lit east wall, dark crease).
function qFarWall(p, w, h) {
    const F = QUARRY_FAR;
    const bench = (x, k) => qFarTop(x, w) + 12 + k * 12 + 2 * Math.round(qWave(x, w, [[1, 3, k * 1.7]]));
    const gullies = [];
    for (let x = 20; x < w - 8; x += 44 + Math.floor(hash2(x, 9) * 3) * 12)
        gullies.push([x, 3 + Math.floor(hash2(x, 11) * 3), Math.floor(hash2(x, 13) * 3)]);
    for (let x = 0; x < w; x++) {
        const t = qFarTop(x, w);
        p.px(x, t, F.sun);
        p.px(x, t + 1, F.rim);
        let k = 0, b = bench(x, 0), y0 = t + 2;
        for (let y = y0; y < h; y++) {
            if (y >= b && k < 6) { // bench floor: a lit strip, then the next face starts with a warm lip
                p.px(x, y, F.bench);
                p.px(x, y + 1, ((x + y) & 1) ? F.bench : F.lit);
                p.px(x, y + 2, F.rim);
                y += 2;
                y0 = y + 1;
                k++;
                b = k < 6 ? bench(x, k) : h;
                continue;
            }
            const depth = (y - y0) / Math.max(1, b - y0);
            let c = depth > 0.75 ? (depth > 0.85 || ((x + y) & 1) ? F.body : F.face) : depth < 0.3 ? F.lit : F.face;
            if (c !== F.body && (x * 7 + k * 3) % 5 === 0 && ((y + x) % 7) < 5)
                c = c === F.lit ? F.face : F.body; // drill lines
            for (const [gx, gw, gk] of gullies)
                if (x >= gx && x < gx + gw && k >= gk && k < gk + 2)
                    c = x === gx ? F.k : x === gx + gw - 1 ? F.lit : F.body;
            p.px(x, y, c);
        }
    }
    // a haul road climbing the wall: a lit ramp edge over a dark cut
    for (const [x0, k] of [[150, 1], [390, 3]])
        for (let i = 0; i < 72; i++) {
            const x = (x0 + i) % w, y = Math.round(bench(x, k) + (bench(x, k + 1) - bench(x, k)) * i / 72);
            p.px(x, y, F.bench);
            p.px(x, y + 1, F.k);
        }
}
// Tiny rim structures: a headframe with its sheave, and timber power poles carrying one line.
function qFarRim(p, w) {
    const F = QUARRY_FAR, hx = 208, base = qFarTop(hx, w), ht = base - 24;
    for (let y = ht; y < base; y++) {
        const s = Math.round((y - ht) / 4);
        p.px(hx - s, y, F.rim);
        p.px(hx + 6 + s, y, F.body);
        if ((y - ht) % 5 === 0)
            for (let i = -s; i <= 6 + s; i++)
                p.px(hx + i, y, F.face);
    }
    for (let i = 0; i < 7; i++)
        p.px(hx + i, ht, F.rim);
    for (const [dx, dy] of [[1, -3], [2, -4], [3, -4], [4, -4], [5, -3], [6, -2], [0, -2], [1, -1], [5, -1]])
        p.px(hx + dx, ht + dy, F.rim);
    for (let x = 40; x < w; x += 96) {
        const y = qFarTop(x, w);
        p.vl(x, y - 12, 12, F.body);
        p.px(x, y - 12, F.rim);
        p.hl(x - 2, y - 11, 5, F.face);
        for (let i = 1; i < 96; i++) {
            const u = i / 96;
            stPx(p, x + i, y - 10 + Math.round(5 * u * (1 - u)) + Math.round((qFarTop((x + i) % w, w) - y) * u), F.line, w);
        }
    }
}
function quarryFar(p, w, h) {
    const F = QUARRY_FAR;
    qMesas(p, w, h);
    for (const [x, y, len, th] of [[30, 62, 140, 6], [260, 54, 170, 8], [420, 70, 110, 5]])
        farCloudBank(p, x, y, len, th, w, { smoke: F.mesa, smoke2: F.mesaL, rim: F.mesaR });
    qFarWall(p, w, h);
    qFarRim(p, w);
    // dust raised in the pit, banked against the foot of the wall
    for (const [x, y, len, th] of [[-40, 158, 220, 10], [150, 166, 200, 8], [330, 160, 240, 12]])
        farCloudBank(p, x, y, len, th, w, { smoke: F.smoke, smoke2: F.smoke2, rim: F.haze });
}
// ----- mid layer: the mine plant on the pit floor -----
// Lattice column: two chords with zig-zag bracing every 8 px (wrap-safe).
function qLattice(p, x, top, bottom, wd, w) {
    const M = QUARRY_MID;
    for (let y = top; y < bottom; y++) {
        stPx(p, x, y, M[4], w);
        stPx(p, x + 1, y, M[2], w);
        stPx(p, x + wd - 2, y, M[2], w);
        stPx(p, x + wd - 1, y, M[0], w);
        const t = (y - top) % 8, k = Math.round(t * (wd - 3) / 7);
        stPx(p, x + 1 + (((y - top) >> 3) & 1 ? wd - 3 - k : k), y, M[3], w);
        if (t === 0)
            for (let i = 0; i < wd; i++)
                stPx(p, x + i, y, M[3], w);
    }
}
// Spoil cone: a granular heap lit on its west slope, with runnels down both faces.
function qSpoil(p, cx, base, hw, ht, w) {
    const S = QUARRY_SPOIL;
    for (let i = -hw; i <= hw; i++) {
        const t = base - Math.round(ht * (1 - Math.abs(i) / hw)), run = ((i + hw) % 9) === 0;
        for (let y = t; y < base + 60; y++) {
            let c = i < 0 ? S[3] : S[1];
            if (i >= 0 && i < 3)
                c = (i + y) & 1 ? S[1] : S[2];
            if (i < 0 && y - t > 18)
                c = (y - t > 22 || ((i + y) & 1)) ? S[2] : S[3];
            if (y === t)
                c = i < 0 ? S[4] : S[2];
            if (run && y > t + 2 && y < t + 14)
                c = i < 0 ? S[2] : S[0];
            stPx(p, cx + i, y, c, w);
        }
    }
}
// Headframe: twin lattice legs, a raking back strut, a head sheave and a winder house at its foot.
function qHeadframe(p, x, top, g, w) {
    const M = QUARRY_MID;
    qLattice(p, x, top + 10, g, 8, w);
    qLattice(p, x + 22, top + 10, g, 8, w);
    for (let y = top + 18; y < g; y += 16)
        for (let i = 8; i < 22; i++)
            stPx(p, x + i, y, M[3], w);
    for (let i = 0; i <= 44; i++) {
        const y = top + 12 + Math.round(i * (g - top - 12) / 44);
        stPx(p, x + 30 + i, y, M[3], w);
        stPx(p, x + 31 + i, y, M[1], w);
    }
    for (let i = -2; i < 32; i++) {
        stPx(p, x + i, top + 9, M[5], w);
        stPx(p, x + i, top + 10, M[2], w);
    }
    // the sheave: a spoked wheel lit on its upper left
    const cx = x + 15, cy = top + 1;
    for (let dy = -8; dy <= 8; dy++)
        for (let dx = -8; dx <= 8; dx++) {
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d > 8.4)
                continue;
            const rim = d > 6.6, spoke = dx === 0 || dy === 0 || dx === dy || dx === -dy;
            if (rim)
                stPx(p, cx + dx, cy + dy, dx + dy < -2 ? M[5] : dx + dy > 2 ? M[1] : M[3], w);
            else if (spoke || d < 1.5)
                stPx(p, cx + dx, cy + dy, M[3], w);
        }
    // winder house with a corrugated wall and one dim window
    const hx = x + 40;
    for (let i = 0; i < 34; i++)
        for (let y = g - 24; y < g; y++)
            stPx(p, hx + i, y, i === 0 ? M[4] : i % 3 === 0 ? M[2] : M[3], w);
    for (let i = -2; i < 36; i++) {
        stPx(p, hx + i, g - 26, M[5], w);
        stPx(p, hx + i, g - 25, M[1], w);
    }
    for (let i = 0; i < 6; i++)
        for (let j = 0; j < 4; j++)
            stPx(p, hx + 8 + i, g - 18 + j, j === 0 ? QUARRY_MID_WIN[1] : QUARRY_MID_WIN[0], w);
}
// Screening house: corrugated cladding under a stepped roof, a hopper with a chute, on lattice legs.
function qScreenHouse(p, x, wd, top, g, w) {
    const M = QUARRY_MID, body = top + 46;
    for (let i = 0; i < wd; i++)
        for (let y = top; y < body; y++)
            stPx(p, x + i, y, i === 0 ? M[5] : i === wd - 1 ? M[1] : i % 3 === 0 ? M[2] : i < wd * 0.4 ? M[4] : M[3], w);
    for (let i = -3; i < wd + 3; i++) {
        stPx(p, x + i, top - 2, M[5], w);
        stPx(p, x + i, top - 1, M[2], w);
    }
    for (let i = 4; i < wd - 10; i++) {
        stPx(p, x + i, top - 9, M[5], w);
        for (let y = top - 8; y < top - 2; y++)
            stPx(p, x + i, y, i % 3 === 0 ? M[2] : M[3], w);
    }
    for (let y = top + 10; y < body - 6; y += 12)
        for (const ox of [6, wd - 12])
            for (let i = 0; i < 6; i++)
                for (let j = 0; j < 4; j++)
                    stPx(p, x + ox + i, y + j, j === 0 ? QUARRY_MID_WIN[1] : QUARRY_MID_WIN[0], w);
    for (let y = body; y < body + 4; y++)
        for (let i = -2; i < wd + 2; i++)
            stPx(p, x + i, y, y === body ? M[4] : M[1], w);
    // hopper narrowing to a chute
    for (let j = 0; j < 16; j++)
        for (let i = j; i < wd - j; i++)
            stPx(p, x + i, body + 4 + j, i === j ? M[4] : i === wd - j - 1 ? M[0] : M[2], w);
    for (const lx of [2, wd - 8])
        qLattice(p, x + lx, body + 4, g, 6, w);
}
// Inclined conveyor gallery: a lattice truss from the ground up to the screening house, on trestle bents.
function qConveyor(p, x0, y0, x1, y1, g, w) {
    const M = QUARRY_MID, len = x1 - x0, yAt = (x) => Math.round(y0 + (y1 - y0) * (x - x0) / len);
    for (let x = x0; x <= x1; x++) {
        const y = yAt(x), t = (x - x0) % 10;
        stPx(p, x, y - 6, M[5], w);
        stPx(p, x, y - 5, M[3], w);
        stPx(p, x, y, M[3], w);
        stPx(p, x, y + 1, M[0], w);
        stPx(p, x, y - 5 + (t < 5 ? t : 10 - t), M[2], w);
        if (t === 0)
            for (let j = -4; j < 0; j++)
                stPx(p, x, y + j, M[2], w);
    }
    for (let x = x0 + 24; x < x1 - 8; x += 36)
        qLattice(p, x, yAt(x) + 2, g, 6, w);
}
// Ore bins: two cylinders with cone bottoms on legs.
function qSilos(p, x, top, g, w) {
    const M = QUARRY_MID;
    for (const sx of [x, x + 26]) {
        for (let i = 0; i < 22; i++) {
            const c = bdCylinder(i / 21, M), cone = Math.round(Math.min(i, 21 - i) * 0.8);
            for (let y = top; y < top + 40 + cone; y++)
                stPx(p, sx + i, y, y < top + 40 && (y - top) % 10 === 0 ? M[1] : c, w);
            stPx(p, sx + i, top, M[5], w);
        }
        for (const lx of [1, 19])
            for (let y = top + 40; y < g; y++) {
                stPx(p, sx + lx, y, M[3], w);
                stPx(p, sx + lx + 1, y, M[1], w);
            }
    }
}
// Timber H-pole with a crossarm.
function qPole(p, x, top, g, w) {
    const T = QUARRY_MID_WOOD;
    for (let y = top; y < g; y++) {
        stPx(p, x, y, T[3], w);
        stPx(p, x + 1, y, T[1], w);
    }
    for (let i = -5; i < 7; i++) {
        stPx(p, x + i, top + 3, T[3], w);
        stPx(p, x + i, top + 4, T[0], w);
    }
}
function quarryMid(p, w, h) {
    const M = QUARRY_MID, g = 174;
    qSpoil(p, 70, g, 70, 44, w);
    qSpoil(p, 455, g, 60, 34, w);
    qPole(p, 20, 96, g, w);
    qPole(p, 252, 100, g, w);
    for (const [a, b, ya, yb] of [[20, 252, 99, 103], [252, 532, 103, 99]])
        for (let x = a; x <= b; x++) {
            const u = (x - a) / (b - a);
            stPx(p, x + 1, Math.round(ya + (yb - ya) * u + 12 * u * (1 - u)), QUARRY_MID_WOOD[2], w);
        }
    qHeadframe(p, 132, 50, g, w);
    qConveyor(p, 214, g - 4, 300, 88, g, w);
    qScreenHouse(p, 296, 54, 62, g, w);
    qSilos(p, 370, 104, g, w);
    qSpoil(p, 300, g, 34, 16, w);
    // pit floor: a haul road with a lit edge and ruts
    for (let x = 0; x < w; x++)
        for (let y = g; y < h; y++)
            p.px(x, y, y === g ? M[4] : y === g + 1 ? M[2] : y === g + 6 && (x & 31) < 20 ? M[0] : M[1]);
}
// ----- foreground terrain: stratified sandstone under a gravel bench cap -----
// Every 64 px: a 6 px umber shale parting, a 26 px ochre sandstone bed, a 4 px pale marker bed and a
// 28 px browner sandstone bed. Each bed is lit along its top, rounds into shadow toward its undercut
// base and carries broken lamination lines; joints fall on hashed 16 px boundaries (dark crack, lit
// west face of the next block), and hashed segments add a drill-hole half-pipe, a pebble lens or an
// iron stain, so the face reads as quarried rock rather than masonry.
function quarryWall(X, Y, depth = 1) {
    const cy = Y & 63, deep = depth >= 3, S = QUARRY_SHALE;
    if (cy < 6) {
        if (cy === 0)
            return S.k;
        if (cy === 5)
            return S.d;
        const r = hash2(X >> 2, (Y >> 6) + 7), q = X & 3;
        if (r < 0.3 && q < 2 && (cy === 2 || cy === 3))
            return cy === 2 ? (q ? S.peb : S.l) : (q ? S.pebD : S.peb);
        const seg = hash2(X >> 3, (Y >> 6) + 1);
        if (cy === 1)
            return seg < 0.5 ? S.l : S.m;
        if (cy === 4)
            return ((X + Y) & 1) && seg > 0.5 ? S.d : S.m;
        return S.m;
    }
    if (cy >= 32 && cy < 36) { // pale marker bed: a thin lit sandstone with a shaded base
        const R = deep ? QUARRY_SAND_DEEP : QUARRY_SAND;
        return cy === 32 ? R.h : cy === 35 ? R.d : (X >> 2) % 5 === 0 && cy === 34 ? R.b : R.l;
    }
    const bedB = cy >= 36, R = bedB ? (deep ? QUARRY_BROWN_DEEP : QUARRY_BROWN) : (deep ? QUARRY_SAND_DEEP : QUARRY_SAND);
    const py = bedB ? cy - 36 : cy - 6, ph = bedB ? 28 : 26, bid = (Y >> 6) * 2 + (bedB ? 1 : 0);
    const sx = X + bid * 5, seg = sx >> 4, lx = sx & 15;
    const joint = (s) => hash2(s, bid * 7 + 1) < 0.34;
    // undercut base and lit top of the bed
    if (py === ph - 1)
        return R.k;
    if (py === ph - 2)
        return lx === 0 && joint(seg) ? R.k : R.d;
    if (joint(seg) && lx === 0)
        return py === 0 ? R.d : R.k;
    if (py === 0)
        return lx === 15 && joint(seg + 1) ? R.l : R.h;
    if (joint(seg) && lx === 1)
        return py < ph - 4 ? R.l : R.b;
    if (joint(seg + 1) && lx === 15)
        return R.d;
    const id = hash2(seg * 3 + 11, bid * 13 + 5);
    if (id < 0.16 && py > 1 && py < ph - 3 && lx >= 6 && lx <= 9) { // drill-hole half-pipe: shaded west wall, lit east lip
        return lx === 6 ? R.k : lx === 7 ? R.d : lx === 8 ? R.b : R.h;
    }
    if (id >= 0.16 && id < 0.26) { // pebble lens: rounded stones lit top-left
        for (const [bx, by] of [[4, 12], [9, 14], [12, 10]]) {
            const dx = lx - bx, dy = py - by;
            if (dx * dx + dy * dy <= 2)
                return dx + dy < 0 ? R.h : dx + dy > 0 ? R.d : R.l;
        }
    }
    else if (id >= 0.26 && id < 0.34 && py > 2 && py < ph - 5 && lx >= 5 && lx <= 10 && (((lx + py) & 1) || lx < 8) && py < 4 + (lx - 4) * 3) {
        return R.b; // iron stain bleeding from the bed top
    }
    // broken lamination lines: a darker run with a lit pixel above its start
    const lam = py % 7 === 4 && py < ph - 4, run = hash2((sx >> 3) + py, bid * 3 + 2);
    if (lam && run < 0.62)
        return R.b;
    if (py % 7 === 3 && py < ph - 4 && run < 0.62 && (sx & 7) === 0)
        return R.l;
    // light falls off down the bed: lit band, dithered step, body, dithered step into the shaded base
    const step = 6 + Math.floor(hash2(seg, bid + 3) * 3);
    if (py < step)
        return py === 1 ? R.l : R.m;
    if (py === step)
        return (X + Y) & 1 ? R.m : R.b;
    if (py >= ph - 5)
        return py === ph - 5 ? ((X + Y) & 1 ? R.b : R.d) : R.d;
    return R.b;
}
// Exposed tops: a bright lip, packed gravel with lit pebbles, then an uneven shadowed edge into the face.
function quarryTop(X, _Y, ly) {
    const C = QUARRY_CAP, seg = X >> 3, d = 4 + Math.floor(hash2(seg, 29) * 2);
    if (ly === 0)
        return (X & 15) === 6 ? C.s : C.h;
    if (ly === 1)
        return (X % 11) === 3 ? C.h : C.l;
    if (ly < d) {
        if (hash2(X >> 1, ly + 41) < 0.14)
            return (X & 1) ? C.d : C.h;
        return ly === d - 1 ? C.m : C.l;
    }
    if (ly === d)
        return (X + seg) % 7 === 0 ? C.m : C.d;
    if (ly === d + 1)
        return C.k;
    return null;
}
// Timber trestle: a plank deck with nail heads on posts with one brace; gaps stay transparent.
function quarryAlt(X, _Y, lx, ly) {
    const T = QUARRY_TIMBER;
    if (ly === 0)
        return lx === 15 ? T.l : T.h;
    if (ly === 1)
        return (lx === 3 || lx === 11) ? T.nail : T.l;
    if (ly === 2)
        return lx === 7 ? T.d : T.m;
    if (ly === 3)
        return T.k;
    if (ly === 13)
        return T.m;
    if (ly === 14)
        return T.d;
    if (ly === 15)
        return T.k;
    if (lx === 0 || lx === 15)
        return T.k;
    if (lx === 1 || lx === 2)
        return lx === 1 ? T.l : T.m;
    if (lx === 13 || lx === 14)
        return lx === 13 ? T.b : T.d;
    const flip = (X >> 4) & 1, a = flip ? 12 - lx : lx - 3, b = ly - 4, t = Math.round(a * 8 / 9);
    if (b === t)
        return T.l;
    if (b === t + 1)
        return T.b;
    if (b === t + 2)
        return T.k;
    return null;
}
// Spike tile: three hexagonal drill steels driven into a rubble bed, lit left, bright points.
function quarrySpikes(p, down = false) {
    const S = QUARRY_STEEL, R = QUARRY_SHALE, Y = (y) => down ? 15 - y : y;
    for (let x = 0; x < 16; x++)
        for (let y = 12; y < 16; y++) {
            const chunk = (x + (y > 13 ? 3 : 0)) % 6;
            p.px(x, Y(y), y === 12 ? (chunk === 0 ? R.k : R.l) : chunk === 0 || y === 15 ? R.k : chunk < 3 ? R.m : R.d);
        }
    for (const [x0, tip] of [[1, 1], [6, 3], [11, 1]])
        for (let y = tip; y < 13; y++) {
            const wd = y < tip + 3 ? 1 : y < tip + 7 ? 2 : 3, x = x0 + (wd === 3 ? 0 : 1);
            for (let i = 0; i < wd; i++) {
                let c = y === tip ? S.s : y === tip + 1 ? S.h : i === 0 ? S.h : i === wd - 1 ? S.k : S.m;
                if (y === 10)
                    c = i === 0 ? S.l : S.d;
                p.px(x + i, Y(y), c);
            }
        }
}
// ----- interior back walls: mine drifts with timber sets, natural rock pockets and the arena -----
// Mine rock: dark violet-umber, cooler and far darker than the ochre terrain. Timber sets are a warm
// brown between the wall and the terrain; g/G/Y are the pale bulkhead lamp shades.
const QUARRY_MINE = { k: '#09070b', d: '#110d14', b: '#18131b', m: '#1f1923', l: '#29212d', h: '#382d3c', g: '#4a3e22', G: '#b8a060', Y: '#fff2c4' };
// The wall keys under lamp light (a palette remap, never alpha).
const QUARRY_MINE_GLOW = { k: '#0e0a0b', d: '#18110f', b: '#201714', m: '#291e18', l: '#35271e', h: '#46352a' };
const QUARRY_PROP = { k: '#0b0706', d: '#1e140e', b: '#2a1c13', m: '#382618', l: '#4b3420', h: '#644629', i: '#3a3640', I: '#5a5562' };
let QUARRY_MINE_ART = null;
function quarryMineArt() {
    if (QUARRY_MINE_ART)
        return QUARRY_MINE_ART;
    const C = QUARRY_MINE, T = QUARRY_PROP;
    // Blasted rock: courses of angular blocks whose heights and joints vary per variant; each block has a
    // lit upper-left facet, a shaded lower-right edge and a dark crevice; the module tiles both ways.
    const rock = (seed) => paint(32, 32, p => {
        const courses = [[9, 7, 10, 6], [8, 10, 6, 8], [7, 9, 8, 8], [10, 6, 9, 7]][seed];
        // each course's top drops 0-2 px per 4 px column, so the bedding crevices are ragged, not ruled
        const jag = (x, ci) => { const r = hash2((x >> 2) + seed * 9, ci * 5 + seed); return r < 0.5 ? 0 : r < 0.8 ? 1 : 2; };
        let y0 = 0;
        courses.forEach((ch, ci) => {
            const start = Math.floor(hash2(seed * 7 + ci, 3) * 12);
            for (let x = start; x < start + 32;) {
                const bw = Math.min(start + 32 - x, 12 + Math.floor(hash2(seed * 13 + ci, x) * 4) * 3), f = 5 + Math.floor(hash2(x, seed + ci) * 5), tone = hash2(x + ci, seed * 3) < 0.45;
                for (let i = 0; i < bw; i++) {
                    const X = (x + i) & 31, top = jag(X, ci);
                    for (let j = 0; j < ch; j++) {
                        const Y = y0 + j, jj = j - top;
                        let c = tone ? C.m : C.b;
                        if (jj < 0)
                            c = jj === -1 ? C.k : C.d;
                        else if (i + jj < f)
                            c = jj === 0 ? (i < 3 && tone ? C.h : C.l) : tone ? C.l : C.m;
                        else if (i + jj === f)
                            c = (X + Y) & 1 ? (tone ? C.l : C.m) : c;
                        if (jj >= 0 && j === ch - 1)
                            c = C.d;
                        if (jj >= 0 && i === bw - 1)
                            c = C.k;
                        p.px(X, Y, c);
                    }
                }
                x += bw;
            }
            y0 += ch;
        });
    }, null);
    // A darker bedding band: no lit top, so it never reads as a ledge.
    const strata = paint(16, 16, p => {
        p.dith(0, 5, 16, 1, C.d);
        p.r(0, 6, 16, 4, C.d);
        p.hl(0, 9, 16, C.k);
        p.dith(0, 10, 16, 1, C.d, 1);
        for (const x of [2, 9, 13]) {
            p.px(x, 7, C.b);
            p.px(x + 1, 8, C.k);
        }
    }, null);
    // Squared timber post: lit west face, grain, a shadowed east face and an iron strap.
    const post = paint(16, 16, p => {
        p.vl(3, 0, 16, T.k);
        p.vl(4, 0, 16, T.h);
        p.vl(5, 0, 16, T.l);
        p.r(6, 0, 4, 16, T.m);
        p.vl(10, 0, 16, T.b);
        p.vl(11, 0, 16, T.d);
        p.vl(12, 0, 16, T.k);
        for (const [x, y, n] of [[7, 1, 6], [8, 9, 5], [6, 11, 4]])
            p.vl(x, y, n, T.b);
        p.hl(3, 6, 10, T.k);
        p.hl(4, 7, 8, T.I);
        p.hl(4, 8, 8, T.i);
        p.px(11, 8, T.k);
        p.dith(13, 0, 2, 16, C.k);
    }, null);
    // Post footing: a sill block on the floor and a wedge.
    const foot = paint(16, 16, p => {
        p.r(1, 11, 14, 5, T.b);
        p.hl(1, 11, 14, T.l);
        p.vl(1, 11, 5, T.l);
        p.vl(14, 11, 5, T.k);
        p.hl(1, 15, 14, T.k);
        p.px(5, 13, T.d);
        p.px(10, 13, T.d);
    }, null);
    // Cap: a squared beam under the ceiling with lagging boards above it and a dithered shadow below.
    const cap = paint(16, 16, p => {
        for (let x = 0; x < 16; x++) {
            p.vl(x, 0, 4, (x & 3) === 3 ? T.k : (x & 3) === 0 ? T.l : T.b);
        }
        p.hl(0, 4, 16, T.k);
        p.hl(0, 5, 16, T.h);
        p.hl(0, 6, 16, T.l);
        p.r(0, 7, 16, 3, T.m);
        p.hl(0, 10, 16, T.d);
        p.hl(0, 11, 16, T.k);
        p.hl(3, 8, 5, T.b);
        p.hl(10, 7, 4, T.b);
        p.dith(0, 12, 16, 2, C.k);
    }, null);
    // Knee braces from a post up into the cap (west and east of the post).
    const knee = (east) => paint(16, 16, p => {
        for (let t = 0; t < 13; t++) {
            const x = east ? t : 15 - t, y = 12 - t;
            p.px(x, y, T.l);
            p.px(x, y + 1, T.m);
            p.px(x, y + 2, T.k);
        }
    }, null);
    // Narrow-gauge track along mine floors: dark ties every 8 px under a lit rail.
    const rails = paint(16, 16, p => {
        for (const x of [1, 9]) {
            p.r(x, 13, 6, 3, T.d);
            p.hl(x, 13, 6, T.b);
        }
        p.hl(0, 12, 16, T.I);
        p.hl(0, 13, 16, T.i);
        p.hl(0, 14, 16, C.k);
    }, null);
    // Scree against natural floors: low rubble lit on top-left, kept below the terrain cap's brightness.
    const scree = paint(16, 16, p => {
        const tops = [13, 12, 12, 13, 14, 13, 11, 11, 12, 13, 14, 14, 13, 12, 13, 14];
        tops.forEach((t, x) => { p.px(x, t, x < 8 ? C.h : C.l); p.vl(x, t + 1, 15 - t, (x + t) % 5 === 0 ? C.d : C.m); });
    }, null);
    // Caged bulkhead lamp on a short cable: the only bright pixels on a mine wall, kept small.
    const lamp = paint(8, 11, p => p.map([
        '...kk...', '...dk...', '..kkkk..', '.kdhhdk.', '.kGYYgk.', '.kdGGdk.', '.kgGGgk.', '.kddddk.', '..kkkk..', '........', '........',
    ], 0, 0, { ...C, d: T.d, h: T.h }), null);
    // Plank lining for the ore bin interior.
    const planks = paint(16, 16, p => {
        for (let y = 0; y < 16; y++)
            p.hl(0, y, 16, y % 5 === 0 ? T.k : y % 5 === 1 ? T.b : T.d);
        for (const [x, y] of [[3, 2], [12, 7], [5, 12]])
            p.px(x, y, T.i);
    }, null);
    QUARRY_MINE_ART = { rocks: [0, 1, 2, 3].map(rock), strata, post, foot, cap, kneeL: knee(false), kneeR: knee(true), rails, scree, lamp, planks };
    return QUARRY_MINE_ART;
}
// One back-wall cell. Rock modules everywhere, a bedding band every 6 rows; mine cells add timber
// sets every 8 columns (posts, knee braces and a cap under the ceiling), track over the floor and a
// lamp under the cap mid-bay (its centre is returned for the light remap). Natural pockets get scree.
function paintQuarryWallCell(b, col, row, o, glows) {
    const art = quarryMineArt(), x = col * 16, y = row * 16, bay = col & 7;
    const v = Math.floor(hash2((col >> 1) * 17 + 3, (row >> 1) * 23 + 1) * 4);
    b.drawImage(art.rocks[v], (col & 1) * 16, (row & 1) * 16, 16, 16, x, y, 16, 16);
    if (row % 6 === 2 && !o.ceiling && !o.floor)
        b.drawImage(art.strata, x, y);
    if (!o.mine) {
        if (o.floor)
            b.drawImage(art.scree, x, y);
        return;
    }
    if (o.floor)
        b.drawImage(art.rails, x, y);
    if (bay === 0) {
        b.drawImage(art.post, x, y);
        if (o.floor)
            b.drawImage(art.foot, x, y);
    }
    if (o.ceiling) {
        b.drawImage(art.cap, x, y);
        if (bay === 0)
            b.drawImage(art.post, 0, 12, 16, 4, x, y + 12, 16, 4);
        if (bay === 4)
            glows.push([x + 8, y + 18]); // the lamp itself is hung after the light remap (quarryLampLight)
    }
    else if (o.capAbove && (bay === 1 || bay === 7))
        b.drawImage(bay === 1 ? art.kneeR : art.kneeL, x, y - 4); // knee braces under the cap
}
// Lamp light: wall colours near each bulkhead lamp remap to the warm tier with a dithered edge.
function quarryLampLight(b, W, H, glows) {
    const C = QUARRY_MINE;
    const map = new Map(Object.entries(QUARRY_MINE_GLOW).map(([k, v]) => [hexRGB(C[k]), hexRGB(v)]));
    for (const [cx, cy] of glows) {
        const x0 = Math.max(0, cx - 30), y0 = Math.max(0, cy - 20), w = Math.min(W - x0, 60), h = Math.min(H - y0, 44);
        const img = b.getImageData(x0, y0, w, h), d = img.data;
        for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
                const dx = x0 + i - cx, dy = (y0 + j - cy) * 1.4, r = Math.sqrt(dx * dx + dy * dy);
                if (r > 28 || (r > 20 && ((i + j) & 1)))
                    continue;
                const o = (j * w + i) * 4, to = map.get((d[o] << 16) | (d[o + 1] << 8) | d[o + 2]);
                if (to !== undefined && d[o + 3]) {
                    d[o] = to >> 16;
                    d[o + 1] = (to >> 8) & 255;
                    d[o + 2] = to & 255;
                }
            }
        b.putImageData(img, x0, y0);
    }
    // hang each mine lamp under its cap (the first glow is the Fault's amber lamp, painted by the stage)
    for (const [cx, cy] of glows.slice(1))
        b.drawImage(quarryMineArt().lamp, cx - 4, cy - 6);
}
// ===================== Tidal Aqueduct (water theme) =====================
// A working aqueduct on a clear, pale morning. Key light stays top-left; there is no coloured accent outdoors. Terrain is
// worn buff sandstone ashlar between teal concrete string courses under a teal concrete coping (the walkable cap); verdigris
// bronze girders are the safe-platform material. Behind the playfield everything is darker and bluer: tiled cistern walls,
// a reservoir under dark hills, and a hazy arcade of arches on the horizon. Warm service lamps are the only warm light.
const AQUEDUCT_SKY = ['#2c4f6e', '#365c78', '#426a82', '#50798c', '#628896', '#76979e', '#8aa6a6', '#9cb2ac', '#aabcb2', '#b4c4b6'];
// far: hazy blue-grey arches over paler hills; the cumulus shadow (rim) sits on the cloud base in daylight
const AQUEDUCT_CLOUD = { k: '#46687e', d: '#54758a', b: '#628296', m: '#7896a6', l: '#a2bcc0', rim: '#5e7e90', glow: '#5e7e90' };
const AQUEDUCT_FAR = {
    hill: '#5e7e88', hillL: '#6c8c92', k: '#2e4852', body: '#3a5862', face: '#43626a', lit: '#527078', rim: '#6c8a8e',
    mist: '#7894a0', mist2: '#86a0a6', mistR: '#98b0b0',
};
// mid: dark hills with cypresses, the reservoir, a valve tower and penstock pipes (all below terrain contrast)
const AQUEDUCT_MID_HILL = ['#0e1c1e', '#142628', '#1a3030', '#223a38', '#2c4842', '#3a5850'];
const AQUEDUCT_MID_STONE = ['#101a20', '#18242a', '#213036', '#2c3c42', '#3a4c50', '#4c5e60'];
const AQUEDUCT_MID_WATER = ['#16303c', '#1c3a48', '#234654', '#2c5462', '#3a6672', '#557e86'];
const AQUEDUCT_MID_ROOF = ['#12282a', '#1c3a3a', '#285048', '#386658'];
const AQUEDUCT_MID_WIN = ['#1c3038', '#5a8c8c'];
// terrain: cool buff sandstone ashlar (greyer and paler than the Quarry's ochre), teal concrete courses and coping, moss
const AQUEDUCT_SAND = { k: '#16121a', d: '#433a36', b: '#605548', m: '#7f725c', l: '#9d8e72', h: '#bfae88', s: '#e2d4ac' };
const AQUEDUCT_SAND_DEEP = { k: '#130f17', d: '#3d3532', b: '#574d42', m: '#716552', l: '#8d7f66', h: '#ad9e7c', s: '#cfc09a' };
const AQUEDUCT_CONC = { k: '#0b1a1f', d: '#1a3a42', b: '#245058', m: '#2f6268', l: '#468080', h: '#76ac9f', s: '#dcf4e6' };
const AQUEDUCT_CONC_DEEP = { k: '#0a171c', d: '#18363d', b: '#214a51', m: '#2b5a60', l: '#3d7576', h: '#629b91', s: '#a8d0c2' };
const AQUEDUCT_MOSS = { d: '#24372a', m: '#36523a', l: '#4e6c46' };
// verdigris bronze girders for alternate ('=') tiles: the safe-platform material
const AQUEDUCT_GIRDER = { k: '#0d1814', d: '#284636', b: '#36604a', m: '#4a7c5e', l: '#6ea47c', h: '#acd8a8' };
// urchin grates: rusted iron bars carrying violet sea urchins whose pale spine tips are the lethal edge
const AQUEDUCT_RUST = { k: '#140c0c', d: '#3a1e16', m: '#6a3620', l: '#9a5a30', h: '#c8884a' };
const AQUEDUCT_URCHIN = { k: '#14081a', d: '#341634', m: '#5c2652', l: '#8e3c72', h: '#d684a4', s: '#fff0f2' };
// rig: teal-painted steel for rungs, guide rails, housings and gantries; amber stays the lamp and clue cue
const AQUEDUCT_RIG = { k: '#0a1418', d: '#1a2e34', b: '#24404a', m: '#30545c', l: '#4a7276', h: '#7aa4a2', s: '#c4e0d8', haz: '#d8a020', hazD: '#7a5410', lamp: '#ffb440', lampH: '#fff0c0' };
SHUTTER_RAMPS.water = AQUEDUCT_RIG;
// ----- far layer: cumulus, hazy hills and a two-tier arcade of arches -----
const aqFarHill = (x, w) => 120 + Math.round(qWave(x, w, [[5, 2, 0.4], [2.5, 5, 2.1], [1, 11, 0.7]]));
function aqueductFar(p, w, h) {
    const F = AQUEDUCT_FAR;
    for (const [x, len, base, hgt, seed] of [[20, 120, 56, 16, 3], [196, 90, 42, 12, 7], [330, 150, 66, 18, 11], [470, 70, 30, 10, 5]])
        stCumulus(p, x, len, base, hgt, seed, w, AQUEDUCT_CLOUD);
    // hills: lit where the ridge rises to the right (a west-facing slope), flat haze below
    for (let x = 0; x < w; x++) {
        const t = aqFarHill(x, w), rising = aqFarHill((x + w - 1) % w, w) > t;
        for (let y = t; y < h; y++)
            p.px(x, y, y === t || (rising && y < t + 3) ? F.hillL : F.hill);
    }
    // the arcade: coping, an upper tier of small arches every 16 px, a string course, then tall arches every 32 px
    const top = 98, upper = 103, course = 122, lower = 125;
    const arch = (dx, y, cx, spring, r) => y >= spring ? Math.abs(dx - cx) <= r : (dx - cx) ** 2 + (y - spring) ** 2 <= r * r;
    for (let x = 0; x < w; x++) {
        for (let y = top; y < h; y++) {
            let c = null;
            if (y < upper)
                c = y === top ? F.rim : y === top + 1 ? F.lit : y === upper - 1 ? F.k : F.face;
            else if (y < course) {
                const dx = x & 15;
                if (arch(dx, y, 10.5, 109, 4.6))
                    c = null; // opening
                else if (arch(dx, y, 10.5, 109, 5.8))
                    c = dx < 11 && y < 110 ? F.rim : F.body; // arch ring, lit on its upper left
                else
                    c = dx === 0 ? F.lit : dx === 5 ? F.k : (y - upper) % 5 === 4 ? F.body : F.face;
            }
            else if (y < lower)
                c = y === course ? F.rim : y === course + 1 ? F.face : F.k;
            else {
                const dx = x & 31;
                if (arch(dx, y, 20.5, 139, 10.6))
                    c = null;
                else if (arch(dx, y, 20.5, 139, 12))
                    c = dx < 21 && y < 140 ? F.rim : F.body;
                else if (y === 138 || y === 139)
                    c = y === 138 ? F.rim : F.body; // impost band on the pier
                else
                    c = dx === 0 ? F.lit : dx === 1 ? F.face : dx === 9 ? F.k : dx === 8 ? F.body : (y - lower) % 7 === 6 ? F.body : F.face;
            }
            if (c)
                p.px(x, y, c);
        }
    }
    // two small sluice towers on the deck
    for (const tx of [120, 376])
        for (let y = 84; y < top; y++)
            for (let i = 0; i < 14; i++) {
                const roof = y < 89, inset = roof ? 89 - y : 0;
                if (i < inset - 1 || i > 13 - inset + 1)
                    continue;
                p.px(tx + i, y, roof ? (i < 7 ? F.rim : F.body) : i === 0 ? F.lit : i === 13 ? F.k : (i === 6 || i === 7) && y > 91 && y < 96 ? F.k : F.face);
            }
    // morning mist banked against the pier feet
    for (const [x, y, len, th] of [[-30, 152, 200, 9], [150, 158, 190, 8], [320, 150, 230, 11]])
        farCloudBank(p, x, y, len, th, w, { smoke: F.mist, smoke2: F.mist2, rim: F.mistR });
}
// ----- mid layer: hills, the reservoir, a valve tower with its footbridge and penstock pipes to a pump house -----
const aqMidHill = (x, w) => 128 + Math.round(qWave(x, w, [[8, 1, 2.2], [4, 3, 0.9], [1.5, 7, 1.7]]));
const AQ_SHORE = 148;
// Cypress: a tapered flame of foliage lit on the west side, with a dark trunk foot.
function aqCypress(p, cx, base, ht, w) {
    const M = AQUEDUCT_MID_HILL;
    for (let j = 0; j < ht; j++) {
        const u = j / ht, hw = Math.max(0, Math.round(2.6 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.95)));
        for (let i = -hw; i <= hw; i++)
            stPx(p, cx + i, base - ht + j, i === -hw && hw > 0 ? M[4] : i < 0 ? M[3] : i === hw ? M[0] : (j + i) % 4 === 0 ? M[1] : M[2], w);
    }
}
// Round valve tower: a stone drum (cylinder shading), a verdigris cone roof, slit windows and a footing course in the water.
function aqValveTower(p, x, top, w) {
    const S = AQUEDUCT_MID_STONE, R = AQUEDUCT_MID_ROOF, wd = 24;
    for (let i = 0; i < wd; i++) {
        const u = i / (wd - 1), c = bdCylinder(u, S);
        for (let y = top; y < AQ_SHORE + 6; y++)
            stPx(p, x + i, y, (y - top) % 9 === 8 ? S[1] : c, w);
        stPx(p, x + i, top, S[5], w);
    }
    for (let j = 0; j < 14; j++)
        for (let i = -2 + j; i < wd + 2 - j; i++)
            stPx(p, x + i, top - 1 - j, i - j < 6 ? R[3] : i > wd - j - 3 ? R[0] : R[2], w);
    stPx(p, x + wd / 2, top - 15, R[3], w);
    stPx(p, x + wd / 2, top - 16, S[5], w);
    for (const [ox, oy] of [[6, 10], [14, 10], [10, 26]])
        for (let j = 0; j < 7; j++) {
            stPx(p, x + ox, top + oy + j, j === 0 ? AQUEDUCT_MID_WIN[1] : AQUEDUCT_MID_WIN[0], w);
            stPx(p, x + ox + 1, top + oy + j, S[0], w);
        }
    for (let i = -3; i < wd + 3; i++) {
        stPx(p, x + i, top + 2, S[5], w);
        stPx(p, x + i, top + 3, S[1], w);
    } // gallery ring under the roof
}
// Penstock: two pipes falling down a slope on saddle supports, with a flange every 12 px.
function aqPenstock(p, x0, y0, x1, y1, w) {
    const S = AQUEDUCT_MID_STONE, len = x1 - x0;
    for (let x = x0; x <= x1; x++) {
        const y = Math.round(y0 + (y1 - y0) * (x - x0) / len), fl = (x - x0) % 12 === 0;
        for (const [oy, d] of [[0, 4], [6, 3]])
            for (let j = 0; j < d; j++)
                stPx(p, x, y + oy + j, fl ? S[5] : j === 0 ? S[4] : j === d - 1 ? S[0] : S[2], w);
        if ((x - x0) % 24 === 6)
            for (let j = 10; j < 22; j++)
                stPx(p, x, y + j, j === 10 ? S[3] : S[1], w);
    }
}
function aqPumpHouse(p, x, wd, top, w) {
    const S = AQUEDUCT_MID_STONE, R = AQUEDUCT_MID_ROOF;
    for (let i = 0; i < wd; i++)
        for (let y = top; y < AQ_SHORE; y++)
            stPx(p, x + i, y, i === 0 ? S[4] : i === wd - 1 ? S[0] : (y - top) % 6 === 5 ? S[1] : i < wd * 0.3 ? S[3] : S[2], w);
    for (let j = 0; j < 6; j++)
        for (let i = -2 + j; i < wd + 2 - j; i++)
            stPx(p, x + i, top - 1 - j, j === 5 ? R[3] : i < wd / 2 ? R[2] : R[1], w);
    for (let i = 0; i < 5; i++)
        for (let j = 0; j < 6; j++)
            stPx(p, x + 5 + i, top + 6 + j, j === 0 ? AQUEDUCT_MID_WIN[1] : AQUEDUCT_MID_WIN[0], w);
    for (let i = 0; i < 6; i++)
        for (let j = 0; j < 9; j++)
            stPx(p, x + wd - 10 + i, top + 9 + j, i === 0 ? S[0] : S[1], w); // door
}
function aqueductMid(p, w, h) {
    const M = AQUEDUCT_MID_HILL, Wt = AQUEDUCT_MID_WATER, S = AQUEDUCT_MID_STONE;
    for (let x = 0; x < w; x++) {
        const t = aqMidHill(x, w), rising = aqMidHill((x + w - 1) % w, w) > t;
        for (let y = t; y < AQ_SHORE; y++) {
            const d = y - t;
            let c = d === 0 ? (rising ? M[5] : M[4]) : rising && d < 4 ? M[4] : d < 10 ? M[3] : d < 11 ? ((x + y) & 1 ? M[3] : M[2]) : M[2];
            if (d > 12 && (x * 5 + Math.floor(y / 5) * 3) % 23 === 0)
                c = M[1]; // terrace lines across the slope
            p.px(x, y, c);
        }
    }
    for (const [x, ht] of [[60, 16], [66, 21], [72, 14], [210, 18], [216, 13], [440, 20], [446, 15], [452, 22], [458, 12]])
        aqCypress(p, x, aqMidHill(x % w, w) + 3, ht, w);
    aqPenstock(p, 150, aqMidHill(150, w) + 4, 238, AQ_SHORE - 18, w);
    aqPumpHouse(p, 236, 34, AQ_SHORE - 26, w);
    // embankment: a lit coping and a dressed wall along the shore
    for (let x = 0; x < w; x++) {
        p.px(x, AQ_SHORE, S[5]);
        p.px(x, AQ_SHORE + 1, S[3]);
        p.px(x, AQ_SHORE + 2, (x & 15) === 0 ? S[0] : S[2]);
        p.px(x, AQ_SHORE + 3, S[1]);
    }
    // reservoir: dark hill reflections broken by ripple rows, brighter ripples toward the near shore
    for (let x = 0; x < w; x++) {
        const refl = Math.round((AQ_SHORE - aqMidHill(x, w)) * 0.5);
        for (let y = AQ_SHORE + 4; y < h; y++) {
            const d = y - AQ_SHORE - 4, ripple = (y & 3) === 0, hsh = hash2(x >> 3, y);
            let c = d < refl ? Wt[1] : d < 30 ? Wt[2] : Wt[3];
            if (ripple && hsh < 0.5)
                c = d < refl ? Wt[2] : Wt[4];
            if (ripple && hsh < 0.08 && d > 6)
                c = Wt[5];
            p.px(x, y, c);
        }
    }
    // the valve tower stands off the embankment with a three-span footbridge to the shore
    aqValveTower(p, 372, 98, w);
    for (let x = 330; x < 372; x++) {
        p.px(x, 128, S[4]);
        p.px(x, 129, S[2]);
        p.px(x, 130, S[0]);
    }
    for (const px of [334, 350, 366])
        for (let y = 131; y < AQ_SHORE + 6; y++) {
            p.px(px, y, S[3]);
            p.px(px + 1, y, S[1]);
        }
}
// ----- foreground terrain: sandstone ashlar between teal concrete courses -----
// Every 64 px: an 8 px teal concrete string course (lit top, board-form line, weep holes every 32 px) over four 14 px courses
// of ashlar. Blocks are 16-64 px long on staggered hashed joints, bevelled (lit top/left arris, shaded bottom/right) with a
// damp darker foot; hashed blocks are a darker replaced stone, pitted, cracked or mossy at the foot. One shade darker at depth 3.
function aqueductWall(X, Y, depth = 1) {
    const cy = Y & 63, deep = depth >= 3;
    if (cy < 8) {
        const C = deep ? AQUEDUCT_CONC_DEEP : AQUEDUCT_CONC, jx = X & 63;
        if (cy === 0 || cy === 7)
            return C.k;
        if (cy === 6)
            return C.d;
        if (cy === 1)
            return jx === 63 ? C.d : C.l;
        if (jx === 63)
            return C.k;
        if (jx === 0)
            return C.l;
        const wx = (X + 13) & 31, weep = hash2((X + 13) >> 5, Y >> 6) < 0.6;
        if (weep && cy >= 3 && cy <= 4 && wx >= 14 && wx <= 16)
            return wx === 16 ? C.b : C.k;
        if (weep && cy === 5 && wx === 15)
            return C.b; // stain from the weep hole
        return cy === 4 && (X & 7) < 5 ? C.b : C.m;
    }
    const R = deep ? AQUEDUCT_SAND_DEEP : AQUEDUCT_SAND, py = cy - 8, course = (py / 14) | 0, ly = py % 14, ci = (Y >> 6) * 4 + course;
    const sx = X + Math.floor(hash2(ci, 7) * 4) * 8, seg = sx >> 4;
    const joint = (s) => (s & 1) === 0 ? hash2(s, ci * 3 + 1) < 0.72 : hash2(s, ci * 3 + 2) < 0.18;
    let s0 = seg;
    while (!joint(s0) && seg - s0 < 3)
        s0--;
    let s1 = seg + 1;
    while (!joint(s1) && s1 - seg < 3)
        s1++;
    const bx = sx - s0 * 16, bw = (s1 - s0) * 16, id = hash2(s0, ci * 5 + 3);
    if (ly === 13 || bx === 0)
        return R.k;
    if (bx === 1 && ly === 0)
        return R.l; // worn corner
    if (bx === bw - 1 && ly === 12)
        return R.k;
    if (ly === 0)
        return R.h;
    if (ly === 12 || bx === bw - 1)
        return R.d;
    if (bx === 1)
        return R.l;
    const dark = id < 0.12;
    if (id >= 0.12 && id < 0.15 && ly >= 3 && ly <= 8 && bx >= bw - 12 && bx <= bw - 5) { // a weathered hollow: shaded upper lip, lit floor
        return ly === 3 ? R.d : ly === 8 ? R.l : R.b;
    }
    else if (id >= 0.22 && id < 0.3 && bw >= 32) { // a hairline crack running down from the top arris
        const cx = 9 + Math.round(ly * 0.6);
        if (bx === cx)
            return R.d;
        if (bx === cx + 1 && ly < 10)
            return R.l;
    }
    else if (id >= 0.3 && id < 0.42 && ly >= 9) { // moss on the damp foot
        const M = AQUEDUCT_MOSS, edge = ly === 9 ? ((bx + ly) & 1) === 0 && hash2(sx >> 2, ci) < 0.7 : true;
        if (edge)
            return ly === 11 ? M.d : (bx + ly) % 5 === 0 ? M.l : M.m;
    }
    if (ly === 1)
        return dark ? R.m : R.l;
    if (ly === 2)
        return (X + Y) & 1 ? (dark ? R.b : R.m) : (dark ? R.m : R.l);
    if (ly >= 10)
        return dark ? R.d : R.b;
    if (ly === 9)
        return (X + Y) & 1 ? (dark ? R.b : R.m) : (dark ? R.d : R.b);
    return dark ? R.b : R.m;
}
// Exposed tops: a teal concrete coping slab with a near-white arris, slab joints every 32 px and a dark drip groove under it.
function aqueductTop(X, _Y, ly) {
    const C = AQUEDUCT_CONC, jx = X & 31;
    if (ly === 0)
        return jx === 31 ? C.h : C.s;
    if (ly === 1)
        return jx === 31 ? C.l : C.h;
    if (jx === 31 && ly < 5)
        return C.k;
    if (jx === 0 && ly < 5)
        return C.l;
    if (ly === 2)
        return C.l;
    if (ly === 3)
        return (X % 13) === 5 ? C.l : C.m;
    if (ly === 4)
        return (X + ly) & 1 ? C.m : C.b;
    if (ly === 5)
        return C.k;
    return null;
}
const aqueductAlt = (_X, _Y, lx, ly) => trussPx(AQUEDUCT_GIRDER, lx, ly);
// Spike tile: a rusted iron grate (two bars and posts with dark slots) carrying two violet sea urchins whose 1 px spines
// radiate upward with pale tips. Tips stay inside the tile, so neighbouring tiles keep a gap between their spines.
function aqueductSpikes(p, down = false) {
    const R = AQUEDUCT_RUST, U = AQUEDUCT_URCHIN, Y = (y) => down ? 15 - y : y;
    for (let x = 0; x < 16; x++) {
        p.px(x, Y(12), x % 5 === 0 ? R.m : R.l);
        p.px(x, Y(15), R.k);
        for (const y of [13, 14])
            p.px(x, Y(y), x % 3 === 1 ? (y === 13 ? R.m : R.d) : R.k);
    }
    const cx = 7.5, cy = 10;
    for (const [deg, len] of [[-90, 10], [-66, 9.5], [-114, 9.5], [-42, 8], [-138, 8], [-18, 6.5], [-162, 6.5]]) {
        const a = deg * Math.PI / 180;
        for (let r = 4; r <= len; r++) {
            const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
            if (x < 1 || x > 14 || y < 0)
                continue;
            p.px(x, Y(y), r >= len - 1 ? U.s : r >= len - 3 ? U.h : r < 6 ? U.d : U.m);
        }
    }
    for (let y = 6; y <= 11; y++)
        for (let x = 2; x <= 13; x++) {
            const dx = (x - cx) / 5, dy = (y - 11.5) / 5, r = dx * dx + dy * dy;
            if (r > 1)
                continue;
            p.px(x, Y(y), r > 0.72 ? U.k : dx + dy < -0.55 ? U.h : dx + dy < -0.2 ? U.l : dx + dy < 0.3 ? U.m : U.d);
        }
    for (const [x, y] of [[5, 8], [8, 7], [10, 9]])
        p.px(x, Y(y), U.k); // spine sockets on the shell
}
// ----- interior back walls: tiled cistern walls between sandstone pilasters, with waterline stains and service lamps -----
// Glazed tiles in a dark blue-teal (far darker and bluer than the buff terrain), a wet ramp below each room's waterline that
// leans green, and back-wall sandstone for pilasters. g/G/Y are the warm service-lamp shades (the only warm wall light).
const AQUEDUCT_TILE = { k: '#060e13', d: '#0b1920', b: '#10222a', m: '#152c34', l: '#1c3840', h: '#28484e', g: '#4a3c1c', G: '#c8a458', Y: '#fff2c8' };
const AQUEDUCT_TILE_WET = { k: '#050b0d', d: '#08151a', b: '#0c1d20', m: '#102628', l: '#163230', h: '#1f403a' };
// The dry wall keys under a service lamp (a palette remap, never alpha).
const AQUEDUCT_TILE_GLOW = { k: '#0a1716', d: '#11252a', b: '#173033', m: '#1e3b3c', l: '#284a46', h: '#385c52' };
const AQUEDUCT_TILE_GLOW2 = { k: '#0f1e1c', d: '#18302e', b: '#21403a', m: '#2c4e44', l: '#3c6252', h: '#587c62' };
const AQUEDUCT_PIER = { k: '#0a090d', d: '#161418', b: '#1f1b1d', m: '#2a2524', l: '#37302b', h: '#4a4036' };
const AQUEDUCT_PIER_GLOW = { b: '#2a221e', m: '#352a24', l: '#42342a', h: '#544434' };
const AQUEDUCT_PIER_GLOW2 = { b: '#352a22', m: '#44362a', l: '#564434', h: '#6e5a42' };
const AQUEDUCT_STAIN = { crust: '#3e4c46', crustD: '#18241f', rust: '#1e1d18', algae: '#10221a', algaeL: '#1a3424' };
let AQUEDUCT_WALL_ART = null;
function aqueductWallArt() {
    if (AQUEDUCT_WALL_ART)
        return AQUEDUCT_WALL_ART;
    const P = AQUEDUCT_PIER, C = AQUEDUCT_TILE, Rg = AQUEDUCT_RIG;
    // Staggered 16x8 glazed tiles: lit top/left edge, shaded bottom/right, dark grout; hashed tiles are a darker glaze, carry a
    // glint, a hairline crack or are missing (dark mortar bed). Tiles are fixed per module, so there is no speckle.
    const tiles = (R, seed) => paint(32, 32, p => {
        for (let ty = 0; ty < 4; ty++)
            for (let tx = -1; tx < 2; tx++) {
                const x0 = tx * 16 + ((ty & 1) ? 8 : 0), y0 = ty * 8, id = hash2(x0 + seed * 31, ty + seed * 7);
                for (let j = 0; j < 8; j++)
                    for (let i = 0; i < 16; i++) {
                        const X = x0 + i;
                        if (X < 0 || X > 31)
                            continue;
                        let c = j === 7 || i === 15 ? R.k : j === 0 || i === 0 ? R.l : j === 6 || i === 14 ? R.b : id < 0.2 ? R.b : R.m;
                        if (id > 0.93 && j < 7 && i < 15)
                            c = j === 0 ? R.k : R.d; // a missing tile shows the mortar bed
                        if (id > 0.88 && id <= 0.93 && j > 0 && j < 6 && i === 4 + j)
                            c = R.d; // hairline crack
                        if (id > 0.6 && id < 0.7 && j === 1 && (i === 2 || i === 3))
                            c = R.h; // glaze glint
                        p.px(X, y0 + j, c);
                    }
            }
    }, null);
    // Sandstone pilaster, 12 px wide on the cell's west side: lit west arris, shaded east face, a block joint every 16 px.
    const pier = paint(16, 16, p => {
        p.vl(0, 0, 16, P.k);
        p.vl(1, 0, 16, P.h);
        p.vl(2, 0, 16, P.l);
        p.r(3, 0, 7, 16, P.m);
        p.vl(10, 0, 16, P.b);
        p.vl(11, 0, 16, P.d);
        p.vl(12, 0, 16, P.k);
        p.hl(1, 15, 11, P.k);
        p.hl(2, 0, 9, P.h);
        p.px(6, 7, P.b);
        p.px(7, 8, P.l);
        p.dith(13, 0, 2, 16, C.k);
    }, null);
    // Capital under the ceiling: a stepped corbel wider than the shaft, lit on top of each step.
    const capital = paint(16, 16, p => {
        p.r(0, 0, 15, 5, P.k);
        p.hl(0, 1, 14, P.l);
        p.r(0, 2, 14, 2, P.m);
        p.hl(0, 4, 14, P.d);
        p.r(0, 5, 14, 3, P.k);
        p.hl(1, 5, 12, P.h);
        p.r(1, 6, 11, 1, P.m);
        p.dith(0, 8, 15, 1, C.k);
    }, null);
    // Plinth over the floor: a wider block with a lit top.
    const plinth = paint(16, 16, p => { p.r(0, 9, 15, 7, P.k); p.hl(1, 10, 13, P.h); p.r(1, 11, 12, 4, P.m); p.vl(1, 11, 4, P.l); p.vl(12, 11, 4, P.d); }, null);
    // Lintel: a dark concrete beam under the ceiling with drip stains below it (no lit top: it is against the ceiling).
    const lintel = paint(16, 16, p => {
        p.r(0, 0, 16, 7, C.d);
        p.hl(0, 1, 16, C.l);
        p.r(0, 2, 16, 3, C.b);
        p.hl(0, 5, 16, C.d);
        p.hl(0, 6, 16, C.k);
        p.px(5, 7, C.d);
        p.px(5, 8, C.d);
        p.px(12, 7, C.d);
        p.dith(0, 7, 16, 2, C.k, 1);
    }, null);
    // A course band every few rows: a recessed dark concrete band, shaded on top so it never reads as a ledge.
    const course = paint(16, 16, p => { p.hl(0, 6, 16, C.k); p.r(0, 7, 16, 3, C.d); p.hl(0, 10, 16, C.b); p.hl(0, 11, 16, C.k); for (const x of [3, 11])
        p.px(x, 8, C.k); }, null);
    // Floor gutter: a drain channel along the foot of the wall.
    const gutter = paint(16, 16, p => { p.hl(0, 11, 16, C.l); p.r(0, 12, 16, 2, C.d); p.hl(0, 14, 16, C.k); p.hl(0, 15, 16, C.b); p.px(7, 13, C.k); }, null);
    // Caged service lamp on a short bracket: teal steel cage around warm glass, the only bright pixels on a wall.
    const lamp = paint(8, 11, p => p.map([
        '...kk...', '...mk...', '..kkkk..', '.kmllmk.', '.kGYYgk.', '.kmGGmk.', '.kgGGgk.', '.kmmmmk.', '..kkkk..', '...gg...', '........',
    ], 0, 0, { k: Rg.k, m: Rg.m, l: Rg.l, g: C.g, G: C.G, Y: C.Y }), null);
    // Two pipes along the wall (gallery): a 4 px main and a 3 px return, clamped, with a bolted flange on alternate modules.
    const pipes = [0, 1].map(fl => paint(16, 16, p => {
        for (const [y, d] of [[3, 4], [10, 3]]) {
            const R = [Rg.k, Rg.h, Rg.l, Rg.m, Rg.d];
            for (let j = 0; j < d; j++)
                p.hl(0, y + j, 16, d === 3 ? [R[0], R[2], R[4]][j] : [R[1], R[2], R[3], R[0]][j]);
            if (fl) {
                p.r(6, y - 1, 3, d + 2, Rg.k);
                p.vl(6, y - 1, d + 2, Rg.l);
                p.px(7, y, Rg.s);
            }
        }
        if (!fl) {
            p.r(11, 7, 2, 3, Rg.k);
            p.px(11, 7, Rg.d);
        } // clamp strap down to the wall
    }, null));
    // Drain outlet at the wall foot (arena): a round-topped mouth with three iron bars and a lit sill.
    const grate = paint(16, 16, p => {
        for (let y = 4; y < 14; y++)
            for (let x = 2; x < 14; x++) {
                const dx = x - 7.5, dy = y - 8.5, inside = y >= 8.5 ? Math.abs(dx) < 5.5 : dx * dx + dy * dy < 30;
                const ring = y >= 8.5 ? Math.abs(dx) < 6.5 : dx * dx + dy * dy < 44;
                if (inside)
                    p.px(x, y, x === 4 || x === 7 || x === 10 ? (y < 7 ? Rg.l : Rg.m) : x === 5 || x === 8 || x === 11 ? Rg.k : C.k);
                else if (ring)
                    p.px(x, y, dx < 0 && dy < 0 ? P.h : P.d);
            }
        p.hl(1, 14, 14, P.h);
        p.hl(1, 15, 14, P.k);
    }, null);
    // Culvert ring: a concrete rib across the barrel every few columns (lit west edge).
    const rib = paint(16, 16, p => { p.vl(5, 0, 16, C.k); p.vl(6, 0, 16, C.l); p.r(7, 0, 3, 16, C.b); p.vl(10, 0, 16, C.k); }, null);
    AQUEDUCT_WALL_ART = { tiles: [0, 1, 2].map(s => tiles(AQUEDUCT_TILE, s)), wet: [0, 1, 2].map(s => tiles(AQUEDUCT_TILE_WET, s + 5)), pier, capital, plinth, lintel, course, gutter, lamp, pipes, grate, rib };
    return AQUEDUCT_WALL_ART;
}
// One back-wall cell: tiles (dry above the room's waterline, wet below), a course band every 6 rows, a sandstone pilaster
// every 8 columns (capital under ceilings, plinth over floors), a lintel under ceilings, a gutter over floors, the waterline
// crust and stain, and the optional pipe run, drain outlets or culvert ribs. Dry bays get a lamp under the lintel mid-bay.
function paintAqueductWallCell(b, col, row, o, glows) {
    const art = aqueductWallArt(), x = col * 16, y = row * 16, bay = col & 7, S = AQUEDUCT_STAIN;
    const v = Math.floor(hash2((col >> 1) * 13 + 5, (row >> 1) * 29 + 3) * 3), sx = (col & 1) * 16, sy = (row & 1) * 16;
    const split = Math.max(0, Math.min(16, o.waterY - y));
    if (split > 0)
        b.drawImage(art.tiles[v], sx, sy, 16, split, x, y, 16, split);
    if (split < 16)
        b.drawImage(art.wet[v], sx, sy + split, 16, 16 - split, x, y + split, 16, 16 - split);
    if (row % 6 === 2 && !o.ceiling && !o.floor && !o.culvert)
        b.drawImage(art.course, x, y);
    if (o.culvert && (col & 3) === 1)
        b.drawImage(art.rib, x, y);
    const fill = (c, X, Y, w, h) => { b.fillStyle = c; b.fillRect(X, Y, w, h); };
    // waterline: a pale mineral crust, a dark line under it, then a dithered rust-and-algae stain fading down
    if (o.waterY >= y && o.waterY < y + 16) {
        const w = o.waterY;
        fill(S.crust, x, w - 1, 16, 1);
        fill(S.crustD, x, w, 16, 1);
        for (let j = 1; j < 7 && w + j < y + 16; j++)
            for (let i = (j + col) & 1; i < 16; i += j < 3 ? 1 : 2)
                fill(j < 3 ? S.rust : S.algae, x + i, w + j, 1, 1);
        for (const i of [3, 10])
            if (hash2(col * 16 + i, row) < 0.6)
                for (let j = 2; j < 9 + ((i * 7) & 3) && w + j < y + 16; j++)
                    fill(S.algaeL, x + i, w + j, 1, 1);
    }
    if (o.pipesRow === row)
        b.drawImage(art.pipes[(col & 1)], x, y);
    if (o.floor)
        b.drawImage(o.grates && (col & 3) === 2 ? art.grate : art.gutter, x, y);
    if (o.ceiling && !o.culvert)
        b.drawImage(art.lintel, x, y);
    if (bay === 0 && !o.culvert) {
        b.drawImage(art.pier, x, y);
        if (o.ceiling)
            b.drawImage(art.capital, x, y);
        if (o.floor)
            b.drawImage(art.plinth, x, y);
    }
    if (o.lamps && o.ceiling && bay === 4 && y + 24 < o.waterY && !o.culvert)
        glows.push([x + 8, y + 16]); // the lamp itself hangs after the light remap
}
// Lamp light: dry wall and pilaster colours near each service lamp remap to the warm tier with a dithered edge, then the
// lamps are hung (each [x, y] is the lamp's bracket point under the lintel).
function aqueductLampLight(b, W, H, glows) {
    const C = AQUEDUCT_TILE, P = AQUEDUCT_PIER;
    const tier = (T, Q) => new Map([...Object.entries(T).map(([k, v]) => [hexRGB(C[k]), hexRGB(v)]), ...Object.entries(Q).map(([k, v]) => [hexRGB(P[k]), hexRGB(v)])]);
    const outer = tier(AQUEDUCT_TILE_GLOW, AQUEDUCT_PIER_GLOW), inner = tier(AQUEDUCT_TILE_GLOW2, AQUEDUCT_PIER_GLOW2);
    for (const [cx, cy0] of glows) {
        const cy = cy0 + 6, x0 = Math.max(0, cx - 30), y0 = Math.max(0, cy - 18), w = Math.min(W - x0, 60), h = Math.min(H - y0, 42);
        const img = b.getImageData(x0, y0, w, h), d = img.data;
        for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
                const dx = x0 + i - cx, dy = (y0 + j - cy) * 1.35, r = Math.sqrt(dx * dx + dy * dy);
                if (r > 27 || (r > 20 && ((i + j) & 1)))
                    continue;
                const map = r < 11 || (r < 14 && !((i + j) & 1)) ? inner : outer;
                const o = (j * w + i) * 4, to = map.get((d[o] << 16) | (d[o + 1] << 8) | d[o + 2]);
                if (to !== undefined && d[o + 3]) {
                    d[o] = to >> 16;
                    d[o + 1] = (to >> 8) & 255;
                    d[o + 2] = to & 255;
                }
            }
        b.putImageData(img, x0, y0);
    }
    for (const [cx, cy] of glows)
        b.drawImage(aqueductWallArt().lamp, cx - 4, cy - 1);
}
