'use strict';
// ---------- Tilesets, parallax backgrounds, stage maps, tile collision ----------
function srng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}
const T_EMPTY = 0, T_SOLID = 1, T_ALT = 2, T_SPIKE = 3, T_SPIKED = 4, T_LAVA = 5, T_ICE = 6, T_DOOR = 7;
const TILE_CHARS = { '#': 1, '=': 2, '^': 3, 'v': 4, '~': 5, 'i': 6, 'D': 7 };
// ----- spike tiles (16x16) -----
function spikes(p, base, tip, dark, down) {
    const lt = shade(base, 1.35), dk = shade(base, 0.7);
    for (let i = 0; i < 4; i++) {
        for (let r = 0; r < 12; r++) {
            const w = Math.max(1, Math.round((r + 1) / 2.6)), y = down ? r : 15 - r, x = i * 4 + 2 - (w >> 1);
            p.hl(x, y, w, r > 9 ? tip : base);
            p.px(x, y, r > 9 ? tip : lt);
            if (w > 2)
                p.px(x + w - 1, y, dk);
            if (w > 1)
                p.px(x + w, y, dark);
        }
    }
    p.r(0, down ? 0 : 12, 16, 4, dark);
    p.hl(0, down ? 3 : 12, 16, dk);
    for (let x = 2; x < 16; x += 4)
        p.px(x, down ? 1 : 14, lt);
}
// ----- terrain texturing (per world pixel, so patterns span tile boundaries) -----
const hash2 = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// running-bond blocks with bevels, speckle, per-block tone and optional cracks
function blockPx(x, y, o) {
    const ch = o.ch, bw = o.bw, row = Math.floor(y / ch), by = y - row * ch;
    const off = (row * o.step) % bw, bid = Math.floor((x + off) / bw), bx = x + off - bid * bw;
    const h = hash2(bid * 7 + 3, row * 13 + 1);
    if (by === ch - 1 || bx === bw - 1)
        return o.mortar;
    if (by === 0 || bx === 0)
        return o.light;
    if (by === ch - 2 || bx === bw - 2)
        return o.dark;
    if (o.crack && h < o.crackP) {
        // short jagged crack: walks right from a random start, stepping up/down
        const x0 = 2 + Math.floor(h / o.crackP * (bw - 10));
        if (bx >= x0 && bx < x0 + 6) {
            let cy = 2 + Math.floor(hash2(bid, row) * (ch - 4));
            for (let k = x0 + 1; k <= bx; k++)
                cy += hash2(k + bid * 31, row) < 0.5 ? (cy > 1 ? -1 : 1) : (cy < ch - 3 ? 1 : 0);
            if (by === cy)
                return o.crack2 && (bx + row) % 3 === 0 ? o.crack2 : o.crack;
        }
    }
    const n = hash2(x, y);
    if (n < 0.07)
        return o.speck1;
    if (n > 0.94)
        return o.speck2;
    return h > 0.78 && o.tone ? o.tone : o.base;
}
// 32px machine panels: bevelled seams, corner bolts, vents, glowing traces and indicator lights
function panelPx(x, y, o) {
    const s = 32, px = x & 31, py = y & 31, h = hash2(x >> 5, y >> 5);
    if (px === 31 || py === 31)
        return o.seam;
    if (px === 0 || py === 0)
        return o.light;
    if (px === 30 || py === 30)
        return o.dark;
    if ((px === 3 || px === 27) && (py === 3 || py === 27))
        return o.bolt;
    if ((px === 4 || px === 28) && (py === 4 || py === 28))
        return o.dark;
    if (h < 0.28 && px >= 7 && px <= 24 && py >= 10 && py <= 21)
        return py % 3 === 0 ? o.vent : py % 3 === 1 ? o.dark : o.base;
    if (h >= 0.28 && h < 0.56) {
        const ty = 8 + Math.floor(hash2(x >> 5, (y >> 5) + 9) * 12), tx = 10 + Math.floor(h * 40) % 14;
        // circuit trace: enters from the left seam, turns down to the bottom seam, with a solder node at the bend
        if (Math.abs(px - tx) <= 1 && Math.abs(py - ty) <= 1)
            return px === tx && py === ty ? '#ffffff' : o.trace;
        const onH = py === ty && px >= 1 && px <= tx, onV = px === tx && py >= ty && py <= 30;
        if (onH || onV)
            return o.trace;
        if ((Math.abs(py - ty) === 1 && px >= 1 && px <= tx + 1) || (Math.abs(px - tx) === 1 && py >= ty - 1 && py <= 30))
            return o.traceD;
    }
    if (h > 0.84 && px >= 22 && px <= 25 && py >= 5 && py <= 6)
        return o.lamp;
    const n = hash2(x, y);
    return n < 0.05 ? o.speck : o.base;
}
const blockOf = (o) => (x, y) => blockPx(x, y, o);
const panelOf = (o) => (x, y) => panelPx(x, y, o);
// ----- background helpers (layers are 512px wide and wrap horizontally) -----
// filled ellipse; d = 1 solid, 0.5 checker dither, 0.25 sparse dither
function bgEll(p, cx, cy, rx, ry, col, d = 1, w = 512) {
    p.g.fillStyle = col;
    for (const ox of [0, -w, w]) {
        if (cx + ox + rx < 0 || cx + ox - rx > w)
            continue;
        for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
            const t = (y - cy) / ry, hw = rx * Math.sqrt(Math.max(0, 1 - t * t));
            for (let x = Math.round(cx + ox - hw); x <= Math.round(cx + ox + hw); x++) {
                if (d === 0.5 && ((x + y) & 1))
                    continue;
                if (d === 0.25 && ((x & 1) || (y & 1)))
                    continue;
                p.g.fillRect(x, y, 1, 1);
            }
        }
    }
}
// cloud = cluster of ellipses with a lit top and darker underside
function bgCloud(p, cx, cy, sz, cols, R) {
    const parts = Array.from({ length: 5 }, (_, i) => [cx + (i - 2) * sz * 0.8 + (R() - 0.5) * sz * 0.5, cy + (R() - 0.5) * sz * 0.3, sz * (0.7 + R() * 0.5)]);
    for (const [x, y, r] of parts)
        bgEll(p, x, y + r * 0.25, r, r * 0.45, cols[0]);
    for (const [x, y, r] of parts)
        bgEll(p, x, y, r * 0.95, r * 0.42, cols[1]);
    for (const [x, y, r] of parts)
        bgEll(p, x - r * 0.15, y - r * 0.12, r * 0.7, r * 0.26, cols[2], 0.5);
}
const THEMES = {
    city: {
        sky: ['#1a1038', '#2c1850', '#482266', '#6e2c6e', '#a0406c', '#d06462', '#f09060', '#ffc078'],
        spike: ['#b8c0d0', '#ffffff', '#3a3e50'],
        terrain: {
            wall: blockOf({ ch: 8, bw: 24, step: 13, base: '#5e5870', light: '#78728c', dark: '#4c465e', mortar: '#2e2a42', speck1: '#6a6480', speck2: '#524c66', tone: '#645c76', crack: '#38324c', crackP: 0.12 }),
            top: (x, y, ly) => {
                if (ly === 0)
                    return '#d8d0e0';
                if (ly === 1)
                    return '#a09ab2';
                if (ly <= 4) {
                    if (ly === 3 && (x & 31) >= 6 && (x & 31) < 18)
                        return '#f0c040';
                    const n = hash2(x, y);
                    return n < 0.12 ? '#56526a' : n > 0.93 ? '#3a364e' : '#46425a';
                }
                return ly === 5 ? '#2a2640' : ly === 6 ? '#3a3450' : null;
            },
            alt: (x, y, lx, ly) => {
                if (ly === 0 || lx === 0)
                    return '#e88a60';
                if (ly === 15 || lx === 15)
                    return '#3a1008';
                if (ly === 1 || lx === 1)
                    return '#c05838';
                if (ly === 14 || lx === 14)
                    return '#6a2418';
                if ((lx === 3 || lx === 12) && (ly === 3 || ly === 12))
                    return '#ffd0a0';
                const d1 = lx - ly, d2 = lx - (15 - ly);
                if (d1 === 0 || d2 === 0)
                    return '#e07850';
                if (d1 === 1 || d2 === 1)
                    return '#6a2418';
                return '#4a1a10';
            },
        },
        far(p, w, h, R) {
            bgEll(p, 380, 150, 40, 40, '#b85a6a', 0.25);
            bgEll(p, 380, 150, 33, 33, '#e07868', 0.5);
            p.circ(380, 150, 27, '#ffc890');
            p.circ(380, 150, 23, '#fff0c0');
            p.hl(340, 140, 80, '#e89078');
            p.hl(330, 146, 100, '#d07070');
            for (let x = 0; x < w;) {
                const bw = 16 + Math.floor(R() * 26), bh = 40 + Math.floor(R() * 70), top = h - 40 - bh;
                p.r(x, top, bw, bh + 40, '#2a1a48');
                p.vl(x, top, bh + 40, '#3a2660');
                if (R() < 0.4) {
                    p.r(x + 3, top - 4, bw - 6, 4, '#2a1a48');
                }
                if (R() < 0.35) {
                    const ax = x + 2 + Math.floor(R() * (bw - 4));
                    p.vl(ax, top - 12, 12, '#2a1a48');
                    p.px(ax, top - 13, '#ff4050');
                }
                for (let wy = top + 4; wy < h - 44; wy += 6)
                    for (let wx = x + 3; wx < x + bw - 3; wx += 5)
                        if (R() < 0.3)
                            p.r(wx, wy, 2, 2, R() < 0.2 ? '#fff0b0' : '#e8b060');
                x += bw + Math.floor(R() * 6);
            }
            p.dith(0, h - 46, w, 6, '#4a2a5a');
        },
        mid(p, w, h, R) {
            for (let x = 0; x < w;) {
                const bw = 30 + Math.floor(R() * 40), bh = 30 + Math.floor(R() * 50), top = h - 30 - bh;
                p.r(x, top, bw, bh + 30, '#170e2c');
                p.vl(x, top, bh + 30, '#241640');
                p.hl(x, top, bw, '#241640');
                const k = R();
                if (k < 0.3) { // water tower
                    const tx = x + 4 + Math.floor(R() * (bw - 16));
                    p.r(tx, top - 14, 10, 8, '#170e2c');
                    p.r(tx - 1, top - 16, 12, 2, '#170e2c');
                    p.vl(tx + 1, top - 6, 6, '#170e2c');
                    p.vl(tx + 8, top - 6, 6, '#170e2c');
                    p.hl(tx, top - 13, 10, '#241640');
                }
                else if (k < 0.6) { // antenna mast
                    const ax = x + (bw >> 1);
                    p.vl(ax, top - 22, 22, '#170e2c');
                    p.hl(ax - 3, top - 16, 7, '#170e2c');
                    p.px(ax, top - 23, '#ff4050');
                }
                else
                    for (let n = 0; n < 3; n++)
                        p.r(x + 3 + Math.floor(R() * (bw - 10)), top - 4, 5 + Math.floor(R() * 4), 4, '#170e2c');
                for (let wy = top + 6; wy < h - 30; wy += 8)
                    for (let wx = x + 4; wx < x + bw - 4; wx += 7)
                        if (R() < 0.18) {
                            p.r(wx, wy, 3, 3, R() < 0.3 ? '#ffd070' : '#ff9050');
                            p.hl(wx, wy + 3, 3, '#2a1830');
                        }
                x += bw + 10 + Math.floor(R() * 30);
            }
            // elevated highway: deck, guard rail, lamps, pillars
            for (let x = 0; x < w; x += 128) {
                p.r(x + 20, h - 88, 12, 88, '#1e1434');
                p.vl(x + 20, h - 88, 88, '#2c2048');
                p.r(x + 16, h - 88, 20, 4, '#1e1434');
            }
            p.r(0, h - 96, w, 8, '#221638');
            p.hl(0, h - 96, w, '#3a2a58');
            p.hl(0, h - 89, w, '#140c24');
            for (let x = 0; x < w; x += 4)
                p.vl(x, h - 100, 4, '#221638');
            p.hl(0, h - 101, w, '#2e2048');
            for (let x = 40; x < w; x += 64) {
                p.vl(x, h - 112, 12, '#221638');
                p.hl(x, h - 112, 4, '#221638');
                p.r(x + 3, h - 111, 2, 1, '#ffe8a0');
            }
        },
    },
    fire: {
        sky: FOUNDRY_SKY,
        spike: ['#8a4030', '#ffb040', '#2a0e08'],
        terrain: {
            wall: blockOf({ ch: 8, bw: 20, step: 7, base: '#3a2622', light: '#56403a', dark: '#2a1a16', mortar: '#140a08', speck1: '#48302a', speck2: '#2e1c18', tone: '#422a24', crack: '#ff5a18', crack2: '#ffb030', crackP: 0.14 }),
            top: (x, y, ly) => {
                if (ly === 0)
                    return '#c0a898';
                if (ly === 1)
                    return '#8a7468';
                if (ly === 2)
                    return (x & 7) === 3 ? '#e0c8b8' : '#6c5c52';
                if (ly === 3)
                    return (x & 15) < 10 ? ((x & 3) ? '#ff7020' : '#ffb040') : '#5a4a42';
                return ly === 4 ? '#241814' : null;
            },
            alt: (x, y, lx, ly) => {
                if (ly === 0 || lx === 0)
                    return '#8a7468';
                if (ly === 15 || lx === 15)
                    return '#140c0a';
                if (ly === 1 || lx === 1 || ly === 14 || lx === 14)
                    return '#4a3c38';
                if (lx % 4 === 2)
                    return '#2a201e';
                const t = Math.abs(ly - 7.5);
                return t < 2 ? '#ffb040' : t < 4 ? '#ff6020' : '#a02c10';
            },
        },
        // Foundry skyline and plant structures live in backdrop-art.ts.
        far: (p, w, h) => foundryFar(p, w, h),
        mid: (p, w, h) => foundryMid(p, w, h),
    },
    ice: {
        sky: ['#1a3c88', '#2450a0', '#3068b8', '#4484cc', '#62a0dc', '#88bce8', '#b4d8f4', '#dcecfa'],
        spike: ['#90d0f8', '#ffffff', '#1a4478'],
        terrain: {
            wall: blockOf({ ch: 8, bw: 16, step: 10, base: '#4a6488', light: '#7292b8', dark: '#3c5474', mortar: '#22344e', speck1: '#8aa8c8', speck2: '#40587a', tone: '#50709a', crack: '#2c3e5c', crackP: 0.1 }),
            top: (x, y, ly) => {
                const d = 4 + Math.round(Math.sin(x * 0.35) * 1.2 + Math.sin(x * 0.13 + 1) * 0.9);
                if (ly === 0)
                    return '#ffffff';
                if (ly < d - 1)
                    return hash2(x, y) < 0.08 ? '#dce8f6' : '#f4faff';
                if (ly === d - 1)
                    return '#c4daee';
                if (ly === d)
                    return '#6a86aa';
                return null;
            },
            ice: (x, y, lx, ly) => {
                const t = (x + y) % 22;
                if (t === 4 || t === 5)
                    return '#e8f8ff';
                if (t === 6)
                    return '#b8e4f8';
                if (t === 14)
                    return '#a8dcf6';
                const n = hash2(x, y);
                return ly < 3 ? '#9cd8f4' : n < 0.05 ? '#c8ecff' : ly > 12 ? '#5aa8dc' : '#78c4ec';
            },
            alt: (x, y, lx, ly) => {
                if (ly < 2)
                    return ly ? '#dceaf8' : '#ffffff';
                if (ly === 15 || lx === 15)
                    return '#26364e';
                if (lx === 0)
                    return '#8aa4c4';
                if (ly === 14)
                    return '#34486a';
                return (ly === 5 || ly === 10) ? '#9ab4d0' : (ly === 6 || ly === 11) ? '#4a6488' : '#6a88a8';
            },
        },
        far(p, w, h, R) {
            // aurora ribbons
            for (let x = 0; x < w; x++) {
                const y1 = 22 + Math.sin(x * 0.02) * 10 + Math.sin(x * 0.051 + 1) * 5, y2 = 44 + Math.sin(x * 0.017 + 2) * 8;
                for (let k = 0; k < 10; k++)
                    if (((x + k) & 1) === 0 || k > 3)
                        p.px(x, Math.round(y1 + k), k < 4 ? '#7af0d0' : '#4ab8c8');
                for (let k = 0; k < 6; k++)
                    if ((x + k) & 1)
                        p.px(x, Math.round(y2 + k), '#6ad0e8');
            }
            for (let i = 0; i < 5; i++) {
                const cx = i * 110 + Math.floor(R() * 40), top = 60 + Math.floor(R() * 40);
                for (let y = top; y < h; y++) {
                    const hw = (y - top) * 1.1;
                    p.hl(cx - hw, y, hw * 2, '#7898c0');
                    p.hl(cx, y, hw, '#5a78a4');
                    if (y - top < 18) {
                        p.hl(cx - hw, y, hw * 2, '#e8f4ff');
                        p.hl(cx + 2, y, hw - 2, '#b8cce4');
                    }
                    else if (y - top < 22 && (y & 1))
                        p.hl(cx - hw, y, hw * 2, '#c8dcf0');
                }
            }
        },
        mid(p, w, h, R) {
            p.r(0, h - 50, w, 50, '#2a4668');
            for (let x = 0; x < w; x += 9 + Math.floor(R() * 8)) {
                const th = 30 + Math.floor(R() * 30), base = h - 40;
                for (let y = 0; y < th; y++) {
                    const hw = Math.floor(y / 2.4) + 1;
                    p.hl(x - hw, base - th + y, hw * 2, '#1c3452');
                }
                p.px(x, base - th, '#e8f4ff');
                p.hl(x - 2, base - th + 6, 4, '#c8dcf0');
            }
        },
    },
    elec: {
        sky: ['#06060e', '#0c0e1c', '#121a2e', '#1a2440', '#223050', '#2c3c5e'],
        spike: ['#6a7488', '#fff060', '#12161c'],
        terrain: {
            wall: panelOf({ base: '#262c36', light: '#3e4654', dark: '#1a1e26', seam: '#0c0f14', bolt: '#7a8494', vent: '#0e1116', trace: '#30c8f0', traceD: '#0c3040', lamp: '#ff4040', speck: '#2c323e' }),
            top: (x, y, ly) => {
                if (ly === 0)
                    return '#f0e070';
                if (ly <= 3)
                    return ((x + ly) & 7) < 4 ? '#e0c020' : '#1a1a1a';
                return ly === 4 ? '#0c0f14' : ly === 5 ? '#3e4654' : null;
            },
            alt: (x, y, lx, ly) => {
                if (ly === 0 || lx === 0)
                    return '#9aa4b8';
                if (ly === 15 || lx === 15)
                    return '#14181e';
                if (ly === 1 || lx === 1 || ly === 14 || lx === 14)
                    return '#5a6272';
                return lx % 3 === 0 ? '#2a303c' : lx % 3 === 1 ? '#6a7282' : '#4a5262';
            },
        },
        far(p, w, h, R) {
            for (let i = 0; i < 9; i++)
                bgCloud(p, Math.floor(R() * w), 18 + Math.floor(R() * 70), 10 + R() * 10, ['#141c30', '#1e2a44', '#2e3e60'], R);
            for (let x = 20; x < w; x += 128) {
                const b = h - 30;
                for (let y = 0; y < 110; y++) {
                    const hw = 2 + Math.floor(y / 8);
                    p.hl(x - hw, b - 110 + y, 2, '#0e121e');
                    p.hl(x + hw - 2, b - 110 + y, 2, '#0e121e');
                    if (y % 12 === 6)
                        p.hl(x - hw, b - 110 + y, hw * 2, '#0e121e');
                }
                p.r(x - 18, b - 96, 36, 3, '#0e121e');
                p.r(x - 12, b - 80, 24, 2, '#0e121e');
                p.px(x - 18, b - 97, '#ff3030');
                p.px(x + 17, b - 97, '#ff3030');
                for (let k = -17; k < 18; k += 3)
                    p.px(x + k, b - 93 + Math.round(Math.abs(k) * 0.15), '#1a2236');
            }
        },
        mid(p, w, h, R) {
            for (let x = 0; x < w;) {
                const bw = 24 + Math.floor(R() * 40), bh = 30 + Math.floor(R() * 50), top = h - bh;
                p.r(x, top, bw, bh, '#0a0e16');
                p.hl(x, top, bw, '#161c2a');
                if (R() < 0.5) { // tesla coil
                    const cx = x + 9;
                    p.r(cx - 3, top - 16, 6, 16, '#0a0e16');
                    for (let k = 0; k < 4; k++)
                        p.hl(cx - 3, top - 14 + k * 4, 6, '#1a2436');
                    bgEll(p, cx, top - 19, 5, 3, '#0a0e16');
                    p.px(cx, top - 22, '#40e0ff');
                    p.px(cx - 1, top - 21, '#1880a0');
                    p.px(cx + 1, top - 21, '#1880a0');
                }
                for (let wy = top + 6; wy < h; wy += 8)
                    if (R() < 0.4) {
                        p.r(x + 4, wy, bw - 8, 1, '#123a48');
                        if (R() < 0.3)
                            p.px(x + 4 + Math.floor(R() * (bw - 8)), wy, '#40e0ff');
                    }
                x += bw + Math.floor(R() * 24);
            }
        },
    },
    fortress: {
        sky: ['#040208', '#08040e', '#0e0618', '#160a24', '#1e0e30'],
        spike: ['#a0a0c0', '#ffffff', '#1c1030'],
        terrain: {
            wall: panelOf({ base: '#34204e', light: '#503674', dark: '#26163a', seam: '#140a22', bolt: '#9a80c0', vent: '#1a0e2a', trace: '#40e088', traceD: '#1c4a38', lamp: '#ff40a0', speck: '#3a2656' }),
            top: (x, y, ly) => {
                if (ly === 0)
                    return '#e0d0f8';
                if (ly === 1)
                    return '#9a88c0';
                if (ly === 2)
                    return (x % 24) < 16 ? '#50ff98' : '#2a8a58';
                if (ly === 3)
                    return '#6a58a0';
                return ly === 4 ? '#1c1030' : null;
            },
            alt: (x, y, lx, ly) => {
                if (ly === 0 || lx === 0)
                    return '#b0b0cc';
                if (ly === 15 || lx === 15)
                    return '#1a1a26';
                if (ly === 1 || lx === 1)
                    return '#7a7a98';
                if (ly === 14 || lx === 14)
                    return '#2a2a3a';
                if (lx >= 5 && lx <= 10 && ly >= 5 && ly <= 10)
                    return (lx === 5 || ly === 5) ? '#1a1a26' : (lx >= 7 && lx <= 8 && ly >= 7 && ly <= 8) ? '#50ff98' : '#2a2a3a';
                return '#4a4a64';
            },
        },
        far(p, w, h, R) {
            for (let i = 0; i < 6; i++)
                bgEll(p, R() * w, 30 + R() * 100, 40 + R() * 40, 12 + R() * 14, i & 1 ? '#2a0e3e' : '#1e0a30', 0.5);
            for (let i = 0; i < 4; i++)
                bgEll(p, R() * w, 40 + R() * 80, 20 + R() * 20, 6 + R() * 6, '#4a1a5a', 0.25);
            for (let i = 0; i < 160; i++)
                p.px(Math.floor(R() * w), Math.floor(R() * h * 0.8), R() < 0.2 ? '#ffffff' : '#6a5a9a');
            // ringed planet
            bgEll(p, 120, 60, 58, 9, '#3a2a6a', 0.5);
            p.circ(120, 60, 30, '#3a1a5a');
            p.circ(114, 55, 26, '#5a2a80');
            p.circ(110, 51, 14, '#7a4aa0');
            p.circ(106, 47, 5, '#9a6ac0');
            for (let x = 64; x < 177; x++) {
                const y = Math.round(60 + (x - 120) * 0.06);
                if (Math.abs(x - 120) > 26 || y > 62)
                    p.px(x, y, '#8a6ac8');
            }
            for (let x = 0; x < w; x += 40 + Math.floor(R() * 40)) {
                const th = 60 + Math.floor(R() * 80);
                p.r(x, h - th, 14, th, '#140a24');
                p.r(x - 3, h - th, 20, 4, '#140a24');
                p.px(x + 6, h - th - 2, '#ff40a0');
                for (let y = h - th + 10; y < h; y += 12)
                    p.r(x + 5, y, 4, 2, R() < 0.5 ? '#50ff98' : '#241440');
            }
        },
        mid(p, w, h, R) {
            for (let x = 0; x < w; x += 96) {
                p.r(x + 10, 0, 20, h, '#0e0818');
                p.r(x + 8, 40, 24, 6, '#1c1030');
                p.r(x + 8, 140, 24, 6, '#1c1030');
                p.r(x + 18, 0, 3, h, '#1a0e2c');
                p.px(x + 19, 60 + Math.floor(R() * 60), '#50ff98');
            }
            p.r(0, h - 40, w, 40, '#0c0616');
            for (let x = 0; x < w; x += 16)
                p.r(x, h - 40, 10, 3, '#1c1030');
        },
    },
};
function buildTheme(name) {
    const th = THEMES[name];
    if (th.built)
        return th;
    th.tiles = {
        spike: paint(16, 16, p => spikes(p, ...th.spike), null),
        spikeD: paint(16, 16, p => spikes(p, ...th.spike, true), null),
    };
    th.skyC = paint(W, H, p => bandFill(p.g, th.sky, 0, H, W), null);
    th.farC = paint(512, H, p => th.far(p, 512, H, srng(name.length * 977 + 1)), null);
    th.midC = paint(512, H, p => th.mid(p, 512, H, srng(name.length * 131 + 7)), null);
    th.built = true;
    return th;
}
// ---------- Stage maps (14 rows per chunk; chunks concatenated left→right) ----------
const E10 = '..........';
const BOSS_ROOM = [
    '################', '################',
    '#..............#', '#..............#', '#..............#', '#..............#', '#..............#', '#..............#',
    'D..............#', 'D..............#', 'D..........B...#',
    '################', '################', '################',
];
const col = (n) => '.'.repeat(n);
const flat = (w, row10, extra = {}) => Array.from({ length: 14 }, (_, y) => y >= 11 ? '#'.repeat(w) : y === 10 ? row10.padEnd(w, '.') : (extra[y] || '').padEnd(w, '.'));
const DOOR_APPROACH = (a, b) => [
    '....' + col(10) + '######', '....' + col(10) + '######', '....' + col(10) + '######', '####' + col(10) + '######',
    '####' + col(10) + '######', '####' + col(10) + '######', '####' + col(10) + '######', '####' + col(10) + '######',
    '####' + col(16), '####' + (a || '').padEnd(16, '.'), '####' + (b || '').padEnd(16, '.'),
    '####################', '####################', '####################',
];
// Each authored traversal screen starts with a recovery floor; rectangles and
// marker tuples are local tile coordinates, never generated encounter choices.
function authoredScreen(terrain, markers) {
    const rows = Array.from({ length: 14 }, (_, y) => Array(16).fill(y >= 11 ? '#' : '.'));
    for (const [x, y, w, h, tile] of terrain)
        for (let yy = y; yy < y + h; yy++)
            for (let xx = x; xx < x + w; xx++)
                rows[yy][xx] = tile;
    for (const [x, y, marker] of markers)
        rows[y][x] = marker;
    return rows.map(row => row.join(''));
}
function authoredGrid(width, height) { return Array.from({ length: height }, () => Array(width).fill('.')); }
function stampRects(grid, rects) {
    for (const [x, y, w, h, tile] of rects)
        for (let yy = y; yy < y + h; yy++)
            for (let xx = x; xx < x + w; xx++)
                grid[yy][xx] = tile;
}
function stampMarkers(grid, markers) { for (const [x, y, key] of markers)
    grid[y][x] = key; }
function copyChunk(grid, chunk, x0, y0 = 0) {
    for (let y = 0; y < chunk.length; y++)
        for (let x = 0; x < chunk[y].length; x++)
            if (chunk[y][x] !== '.')
                grid[y0 + y][x0 + x] = chunk[y][x];
}
// Magma Foundry is carved from a solid 304x28 mass. Rectangles are global
// tiles [col,row,w,h,char], applied in order; markers are stamped last.
// Floors: roof/bridge row 11 (y176), interior floor row 25 (y400), press line row 23 (y368).
const foundryRects = [
    [0, 0, 304, 28, '#'], // foundry mass; every room below is carved out of it
    // 1 Roof Intake (cols 0..39): open sky over the floor-11 roof
    [0, 0, 40, 11, '.'],
    [9, 9, 2, 2, '='], // crate hop
    [30, 9, 4, 2, '#'], // vent housing (32px step)
    // 2 Drop Shaft (cols 40..51): safe fall from the roof edge to floor 25
    [40, 0, 12, 25, '.'],
    [40, 16, 4, 1, '='], // first landing under the roof edge
    [47, 20, 5, 1, '='], // second landing
    // Heart cellar under the roof, entered by turning back at the shaft foot
    [38, 22, 2, 3, '.'], // low doorway in the shaft wall
    [4, 17, 34, 8, '.'], // cellar hall, floor 25
    [18, 25, 6, 1, '.'], // 96px slag pit (walk jump falls short; dash jump clears)
    [18, 26, 6, 2, '~'],
    // 3 Ladle Floor (cols 52..115): interior, ceiling y272
    [52, 17, 64, 8, '.'],
    [74, 25, 3, 1, '.'], // first lava hop (48px)
    [74, 26, 3, 2, '~'],
    [82, 25, 24, 1, '.'], // ladle lake, two carriers via island 91..94
    [82, 26, 24, 2, '~'],
    [91, 25, 4, 3, '#'],
    // 4 Press Line (cols 116..167): floor row 23, crushers from the y272 ceiling
    [116, 17, 52, 6, '.'],
    [133, 21, 4, 2, '#'], // refuge block between the belts
    [134, 9, 2, 8, '.'], // chimney above the refuge (wall-kick climb)
    [136, 17, 1, 2, '#'], // hood: the chimney's right wall reaches down toward the refuge
    [127, 4, 15, 5, '.'], // hidden service room, floor row 9
    // 5 Furnace Hall (cols 168..191): two chained lifts climb floor 25 -> 13 -> 11
    [168, 5, 24, 20, '.'],
    [174, 19, 5, 1, '='], // ledge between lifts (y304)
    [182, 13, 6, 1, '='], // upper ledge (y208)
    [188, 11, 4, 14, '#'], // exit step to floor 11
    // 6 Slag Bridge (cols 192..287) and approach (288..303): outdoor, floor 11 over a lava gorge
    [192, 0, 112, 11, '.'],
    [200, 11, 3, 15, '.'], [200, 26, 3, 2, '~'], // gap 1
    [227, 11, 3, 15, '.'], [227, 26, 3, 2, '~'], // gap 2 at the end of the forward belt
    [233, 9, 5, 2, '#'], // turret block: land on its west end...
    [237, 8, 1, 1, '#'], // ...and shoot the turret on its one-step perch
    [242, 11, 8, 15, '.'], [242, 26, 8, 2, '~'], // carrier gorge
    [253, 3, 10, 2, '#'], // press gantry
    [266, 11, 3, 15, '.'], [266, 26, 3, 2, '~'], // gap 4
    [279, 9, 4, 2, '#'], // last rise
];
const foundryMarkers = [
    [2, 10, '@'], [13, 10, 'w'], [25, 10, 'h'], [32, 8, 'e'], // roof
    [47, 11, 'f'], [41, 15, 'p'], [53, 24, 'C'], // shaft
    [30, 24, 'h'], [6, 24, 'E'], // cellar
    [70, 24, 'w'], [100, 20, 'f'], [108, 24, 'e'], [112, 24, 'C'], // ladle floor
    [135, 20, 'p'], [152, 22, 'h'], [162, 22, 'w'], [139, 8, 'E'], // press line / service room
    [176, 9, 'f'], [184, 24, 'w'], [187, 12, 'w'], // furnace hall
    [193, 10, 'C'], [197, 10, 'e'], // bridge checkpoint
    [207, 10, 'h'], [237, 7, 't'], [240, 10, 'r'], [246, 6, 'f'], [264, 10, 'r'], [276, 10, 'w'],
    [295, 10, 'E'], [298, 10, 'P'],
];
function foundryVerticalChunks() {
    const grid = authoredGrid(320, 28);
    stampRects(grid, foundryRects);
    stampMarkers(grid, foundryMarkers);
    stampRects(grid, [[304, 14, 16, 14, '#']]);
    for (let y = 0; y < BOSS_ROOM.length; y++)
        for (let x = 0; x < 16; x++)
            grid[y][304 + x] = BOSS_ROOM[y][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 28 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
const LEVEL_DATA = {
    intro: {
        name: 'HIGHWAY RUINS', theme: 'city', music: 'intro', boss: 'goliath',
        campaign: { category: 'intro', clearField: 'intro', rewardWeapon: null, nextStage: null },
        gimmicks: [{ id: 'highway-lift', kind: 'platform', centerX0: 3688, topY0: 160, centerX1: 3688, topY1: 64, width: 32, height: 8 }],
        chunks: [
            authoredScreen([], [[2, 10, '@'], [13, 10, 'w']]), // 1: first clear approach
            authoredScreen([[11, 9, 3, 2, '=']], [[6, 10, 'w']]), // 2: jumpable crate
            authoredScreen([[6, 11, 3, 3, '.']], [[13, 10, 'e']]), // 3: first road break
            authoredScreen([[4, 9, 3, 2, '#'], [7, 7, 3, 4, '#']], [[12, 5, 'f']]), // 4: two steps
            authoredScreen([[4, 11, 3, 3, '.'], [11, 11, 3, 3, '.']], []), // 5: paired gaps
            authoredScreen([], [[10, 10, 'h'], [14, 10, 'e']]), // 6: Hopper approach
            authoredScreen([], [[0, 10, 'C'], [10, 10, 'w']]), // 7: sanctuary
            authoredScreen([[4, 9, 4, 2, '#'], [10, 9, 4, 2, '#']], [[12, 8, 't']]), // 8: shelf fight
            authoredScreen([[4, 9, 4, 2, '#']], [[12, 10, 'r']]), // 9: Roller refuge
            authoredScreen([[3, 6, 10, 1, '=']], [[11, 10, 'w'], [14, 10, 'E']]), // 10: overpass
            authoredScreen([[5, 9, 4, 2, '#'], [10, 7, 4, 1, '=']], [[12, 6, 'P']]), // 11: optional supply
            authoredScreen([], [[5, 3, 'I'], [12, 3, 'I']]), // 12: two timed Icicles
            authoredScreen([[4, 11, 3, 3, '.'], [7, 9, 6, 2, '#']], [[12, 5, 'f']]), // 13: raised arrival
            authoredScreen([], [[0, 10, 'C'], [3, 10, 'e'], [12, 10, 'h']]), // 14: sanctuary
            authoredScreen([[10, 6, 4, 1, '=']], []), // 15: shared-clock lift and recovery road
            authoredScreen([[4, 9, 4, 2, '#'], [8, 8, 4, 3, '#']], [[10, 7, 't']]), // 16: short rises
            authoredScreen([[2, 9, 4, 2, '#']], [[7, 10, 'r']]), // 17: early refuge
            authoredScreen([], [[5, 10, 'w'], [12, 10, 'h']]), // 18: separated fights
            authoredScreen([], [[6, 10, 'E'], [10, 10, 'P']]), // 19: preparation
            BOSS_ROOM, // 20: shutter304, boss315
        ],
    },
    fire: {
        name: 'MAGMA FOUNDRY', theme: 'fire', music: 'fire', boss: 'mantis',
        campaign: { category: 'master', clearField: 'mantis', rewardWeapon: 1, nextStage: null },
        permanents: [
            { id: 'heart-fire', kind: 'heart', col: 9, floorRow: 25 },
            { id: 'armor-arms', kind: 'arms', col: 129, floorRow: 9 },
        ],
        gimmicks: [
            { id: 'foundry-roof-belt', kind: 'conveyor', rect: [256, 176, 192, 16], direction: 1, delay: 0 },
            { id: 'foundry-steam-lesson', kind: 'force', dir: [0, -1], scald: true, rect: [1024, 304, 32, 96], delay: 0 },
            { id: 'foundry-ladle-carrier-1', kind: 'platform', centerX0: 1336, topY0: 400, centerX1: 1432, topY1: 400, width: 32, height: 8, delay: 0 },
            { id: 'foundry-ladle-carrier-2', kind: 'platform', centerX0: 1544, topY0: 400, centerX1: 1672, topY1: 400, width: 32, height: 8, delay: 120 },
            { id: 'foundry-press-1', kind: 'crusher', rect: [1920, 272, 32, 96], delay: 0 },
            { id: 'foundry-press-belt-1', kind: 'conveyor', rect: [1984, 368, 128, 16], direction: -1, delay: 0 },
            { id: 'foundry-press-2', kind: 'crusher', rect: [2032, 272, 32, 96], delay: 60 },
            // Plain floor between presses 3 and 4 is the pair's refuge; belts feed only the press lanes.
            { id: 'foundry-press-belt-2', kind: 'conveyor', rect: [2192, 368, 96, 16], direction: -1, delay: 0 },
            { id: 'foundry-press-3', kind: 'crusher', rect: [2256, 272, 32, 96], delay: 120 },
            { id: 'foundry-press-belt-3', kind: 'conveyor', rect: [2336, 368, 48, 16], direction: -1, delay: 0 },
            { id: 'foundry-press-4', kind: 'crusher', rect: [2336, 272, 32, 96], delay: 30 },
            { id: 'foundry-hall-lift-1', kind: 'platform', centerX0: 2760, topY0: 400, centerX1: 2760, topY1: 304, width: 32, height: 8, delay: 0 },
            { id: 'foundry-hall-lift-2', kind: 'platform', centerX0: 2888, topY0: 304, centerX1: 2888, topY1: 208, width: 32, height: 8, delay: 120 },
            { id: 'foundry-bridge-belt', kind: 'conveyor', rect: [3408, 176, 192, 16], direction: 1, delay: 0 },
            { id: 'foundry-bridge-steam', kind: 'force', dir: [0, -1], scald: true, rect: [3472, 96, 32, 80], delay: 0 },
            { id: 'foundry-gorge-carrier', kind: 'platform', centerX0: 3896, topY0: 176, centerX1: 3976, topY1: 176, width: 32, height: 8, delay: 0 },
            { id: 'foundry-gantry-press-1', kind: 'crusher', rect: [4064, 80, 32, 96], delay: 0 },
            { id: 'foundry-gantry-press-2', kind: 'crusher', rect: [4144, 80, 32, 96], delay: 90 },
        ],
        chunks: foundryVerticalChunks(),
    },
    ice: {
        name: 'GLACIER BASE', theme: 'ice', music: 'ice', boss: 'tortoise',
        campaign: { category: 'master', clearField: 'tortoise', rewardWeapon: 2, nextStage: null },
        gates: [{ id: 'heart-ice-gate', weapon: 1, rect: [181, 4, 1, 2], style: 'frozen-valve' }],
        permanents: [
            { id: 'heart-ice', kind: 'heart', col: 185, floorRow: 6, gateId: 'heart-ice-gate', clueRect: [181, 4, 1, 2] },
            { id: 'tank-health-1', kind: 'healthTank', col: 150, floorRow: 11, clueRect: [146, 9, 1, 2] },
        ],
        gimmicks: [{ id: 'glacier-carrier', kind: 'platform', centerX0: 3144, topY0: 160, centerX1: 3272, topY1: 160, width: 32, height: 8 }],
        chunks: [
            authoredScreen([[9, 11, 4, 1, 'i']], [[2, 10, '@'], [13, 10, 'w']]), // 1: first stopping pad
            authoredScreen([[2, 11, 7, 1, 'i']], [[12, 10, 'h']]), // 2: normal combat pad
            authoredScreen([[6, 11, 3, 3, '.']], []), // 3: dry three-tile road break
            authoredScreen([[4, 9, 3, 2, '#'], [4, 9, 3, 1, 'i'], [7, 7, 5, 4, '#'], [7, 7, 5, 1, 'i']], [[12, 5, 'f'], [3, 10, 'e']]), // 4: ice loading shelves
            authoredScreen([], [[5, 3, 'I'], [12, 3, 'I']]), // 5: safe pads outside triggers
            authoredScreen([[3, 6, 10, 1, '#'], [10, 9, 4, 2, '#']], [[12, 8, 't']]), // 6: refrigeration ceiling
            authoredScreen([[8, 11, 6, 1, 'i']], [[0, 10, 'C'], [3, 10, 'E']]), // 7: sanctuary
            authoredScreen([[4, 11, 8, 1, 'i'], [2, 9, 4, 2, '#']], [[13, 10, 'r']]), // 8: normal refuge
            authoredScreen([[4, 9, 3, 2, '#'], [7, 7, 4, 4, '#'], [14, 9, 2, 2, '#']], [[12, 10, 'w']]), // 9: raised supply seam
            authoredScreen([[0, 9, 2, 2, '#'], [5, 8, 7, 1, '=']], []), // 10: shaft146..148 and32px tank tunnel
            authoredScreen([[11, 8, 3, 1, '='], [14, 7, 2, 1, '=']], [[4, 10, 'p']]), // 11: floating heart approach
            authoredScreen([[0, 7, 1, 1, '='], [1, 6, 12, 1, '='], [5, 3, 8, 1, '#'], [12, 4, 1, 2, '#']], [[13, 10, 'h']]), // 12: sealed heart/recovery road
            authoredScreen([[5, 11, 8, 3, '.']], []), // 13: world-clock carrier
            authoredScreen([], [[0, 10, 'C'], [3, 10, 'e'], [12, 10, 'w']]), // 14: sanctuary
            authoredScreen([[2, 11, 2, 1, 'i']], [[5, 3, 'I'], [12, 3, 'I']]), // 15: sheltered Icicle approach
            authoredScreen([[6, 11, 3, 3, '.'], [12, 9, 4, 2, '#']], [[14, 8, 't']]), // 16: stable gap launch
            authoredScreen([[4, 9, 4, 2, '#'], [4, 9, 4, 1, 'i'], [8, 7, 4, 4, '#'], [8, 7, 4, 1, 'i']], [[12, 5, 'f'], [3, 10, 'p']]), // 17: ice steps above recovery
            authoredScreen([[9, 9, 3, 2, '#']], [[5, 10, 'h'], [13, 10, 'r']]), // 18: dry split encounters
            authoredScreen([], [[6, 10, 'E'], [10, 10, 'P']]), // 19: dry preparation
            BOSS_ROOM,
        ],
    },
    elec: {
        name: 'STORM REACTOR', theme: 'elec', music: 'elec', boss: 'serpent',
        campaign: { category: 'master', clearField: 'serpent', rewardWeapon: 3, nextStage: null },
        chunks: [
            flat(20, '..@...........w.....'),
            ['', '', '', '', '', '', '', '', '', '............f',
                '..w', '#######.m.........######', '#######...........######', '#######...........######'],
            ['', '', '', '', '', '..........f', '', '', '', '......==....==',
                '..................t', '####^^^^^^^^^^^^########', '########################', '########################'],
            ['', '', '', '', '...............#########', '...............#########', '...............#########', '...............#########', '...............#########', '...............#########',
                '.C........M....#########', '#######.........########', '#######.........########', '#######.........########'],
            ['', '', '', '......w.........f.....E', '##########....##########', '##########....##########', '##########....##########', '##########....##########', '##########^^^^##########', '########################',
                '########################', '########################', '########################', '########################'],
            ['..............######', '..............######', '..............######', '..............######', '####..........######', '####..........######', '####..........######', '####..........######', '####', '####...f',
                '####......t', '####################', '####################', '####################'],
            BOSS_ROOM,
        ],
    },
    final: {
        name: 'ZENITH CITADEL', theme: 'fortress', music: 'final', boss: 'zenith',
        campaign: { category: 'fortress', clearField: 'final', rewardWeapon: null, nextStage: null, compatibilityFinal: true },
        chunks: [
            flat(20, '..@..........w......'),
            ['', '', '', '', '', '', '', '', '', '..........f',
                '..h', '######.m..........######', '######^^^^^^^^^^^^######', '########################'],
            ['', '', '...............P', '.........#....##########', '.........#....##########', '.........#....##########', '.........#....##########', '.........#....##########', '.........#....##########', '....t....#....##########',
                '.........#....##########', '##########^^^^##########', '##########^^^^##########', '########################'],
            ['', '', '.....h', '##########', '##########', '##########', '##########', '##########', '##########', '##########',
                '##########.....C....r...', '########################', '########################', '########################'],
            ['', '', '', '.................#######', '.................#######', '.................#######', '.................#######', '.................#######', '.................#######', '.............M...#######',
                '.....w....==.....#######', '########.........#######', '########^^^^^^^^^#######', '########################'],
            ['', '', '', '######', '######..........f', '######', '######....==......==', '######........==', '######', '######',
                '######.................E', '######^^^^^^^^^^^^^^####', '########################', '########################'],
            DOOR_APPROACH('..........t', '....w.....h'),
            BOSS_ROOM,
        ],
    },
};
// Campaign identity is available before maps arrive; only entries with chunks can launch.
Object.assign(LEVEL_DATA, {
    wind: { name: 'SKY TURBINE', theme: 'wind', music: 'wind', boss: 'raptor', campaign: { category: 'master', clearField: 'raptor', rewardWeapon: 4, nextStage: null } },
    earth: { name: 'SEISMIC QUARRY', theme: 'earth', music: 'earth', boss: 'rhino', campaign: { category: 'master', clearField: 'rhino', rewardWeapon: 5, nextStage: null } },
    water: { name: 'TIDAL AQUEDUCT', theme: 'water', music: 'water', boss: 'manta', campaign: { category: 'master', clearField: 'manta', rewardWeapon: 6, nextStage: null } },
    nature: { name: 'OVERGROWN BIOFORGE', theme: 'nature', music: 'nature', boss: 'hornet', campaign: { category: 'master', clearField: 'hornet', rewardWeapon: 7, nextStage: null } },
    gravity: { name: 'ORBITAL ARRAY', theme: 'gravity', music: 'gravity', boss: 'beetle', campaign: { category: 'master', clearField: 'beetle', rewardWeapon: 8, nextStage: null } },
    fortress1: { name: 'CITADEL RAMPARTS', theme: 'fortress', music: 'fortress1', boss: 'warden', campaign: { category: 'fortress', clearField: 'fortress1', rewardWeapon: null, nextStage: 'fortress2' } },
    fortress2: { name: 'CORE WORKS', theme: 'fortress', music: 'fortress2', boss: 'architect', campaign: { category: 'fortress', clearField: 'fortress2', rewardWeapon: null, nextStage: 'final' } },
});
// ---------- Loading & prerender ----------
function loadLevel(id) {
    const def = LEVEL_DATA[id];
    if (!def || !Array.isArray(def.chunks))
        throw new Error('Stage map is not available: ' + id);
    const LH = Math.max(14, ...def.chunks.map(ch => ch.length));
    if (!Number.isInteger(LH) || LH < 14)
        throw new Error('Invalid stage map height: ' + id);
    const rows = Array.from({ length: LH }, () => '');
    for (const ch of def.chunks) {
        const w = Math.max(...ch.map(r => r.length));
        for (let y = 0; y < LH; y++)
            rows[y] += (ch[y] || '').padEnd(w, '.');
    }
    const LW = rows[0].length;
    const t = new Uint8Array(LW * LH);
    const L = { id, def, theme: def.theme, w: LW, h: LH, t, spawns: [], checkpoints: [], lava: [], door: null, start: { x: 32, y: 160 } };
    for (let y = 0; y < LH; y++)
        for (let x = 0; x < LW; x++) {
            const c = rows[y][x];
            if (TILE_CHARS[c]) {
                t[y * LW + x] = TILE_CHARS[c];
                if (c === '~')
                    L.lava.push([x, y]);
                if (c === 'D') {
                    if (!L.door)
                        L.door = { col: x, top: y, bot: y, h: 48, state: 'closed' };
                    L.door.bot = y;
                }
            }
            else if (c === '@')
                L.start = { x: x * 16 + 8, y: (y + 1) * 16 };
            else if (c === 'C')
                L.checkpoints.push({ x: x * 16 + 8, y: (y + 1) * 16, on: false });
            else if (c !== '.')
                L.spawns.push({ k: c, x: x * 16 + 8, y: (y + 1) * 16, ent: null, seen: false, gone: false });
        }
    L.bossRoomX = L.door ? L.door.col * 16 : LW * 16 - W;
    L.bossRoomY = L.door ? (L.door.bot + 1) * 16 - 176 : (def.bossRoomY === undefined ? 0 : def.bossRoomY);
    if (!Number.isInteger(L.bossRoomY) || L.bossRoomY < 0 || L.bossRoomY + H > LH * 16)
        throw new Error('Invalid boss arena view: ' + id);
    installWorldMetadata(L, rows);
    // prerender static tiles: per-pixel autotiling (caps on exposed tops, lit/shaded sides, rounded corners)
    const th = buildTheme(def.theme), T = th.terrain;
    L.theme = def.theme;
    L.th = th;
    const PW = LW * 16, PH = LH * 16;
    L.canvas = makeCanvas(PW, PH);
    const g = L.canvas.getContext('2d');
    const img = g.createImageData(PW, PH), px = new Uint32Array(img.data.buffer);
    const cache = new Map();
    const C = (hex, f = 1) => {
        const k = f === 1 ? hex : hex + f;
        let v = cache.get(k);
        if (v === undefined) {
            const n = parseInt((f === 1 ? hex : shade(hex, f)).slice(1), 16);
            v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
            cache.set(k, v);
        }
        return v;
    };
    const isS = (x, y) => { const v = tileAt2(L, x, y); return v === 1 || v === 2 || v === 6 || v === 7; };
    for (let ty = 0; ty < LH; ty++)
        for (let tx = 0; tx < LW; tx++) {
            const v = t[ty * LW + tx];
            if (v !== 1 && v !== 2 && v !== 6)
                continue;
            const up = ty > 0 && !isS(tx, ty - 1), dn = ty < LH - 1 && !isS(tx, ty + 1), lf = !isS(tx - 1, ty), rt = !isS(tx + 1, ty);
            const kind = v === 2 ? 'alt' : v === 6 && T.ice ? 'ice' : 'wall';
            for (let ly = 0; ly < 16; ly++)
                for (let lx = 0; lx < 16; lx++) {
                    const X = tx * 16 + lx, Y = ty * 16 + ly;
                    let col = null;
                    if (kind === 'alt')
                        col = T.alt(X, Y, lx, ly);
                    else if (kind === 'ice')
                        col = T.ice(X, Y, lx, ly);
                    else {
                        if (up)
                            col = T.top(X, Y, ly);
                        if (!col)
                            col = T.wall(X, Y);
                    }
                    let f = 1;
                    if (lf && lx === 0 && !(up && ly < 6))
                        f = 1.22;
                    if (rt && lx === 15)
                        f = 0.68;
                    if (dn && ly >= 14)
                        f = ly === 15 ? 0.52 : 0.74;
                    px[Y * PW + X] = C(col, f);
                }
            const cut = (x, y) => { px[(ty * 16 + y) * PW + tx * 16 + x] = 0; };
            if (up && lf && !isS(tx - 1, ty - 1)) {
                cut(0, 0);
                cut(1, 0);
                cut(0, 1);
            }
            if (up && rt && !isS(tx + 1, ty - 1)) {
                cut(15, 0);
                cut(14, 0);
                cut(15, 1);
            }
            if (dn && lf && !isS(tx - 1, ty + 1)) {
                cut(0, 15);
                cut(1, 15);
                cut(0, 14);
            }
            if (dn && rt && !isS(tx + 1, ty + 1)) {
                cut(15, 15);
                cut(14, 15);
                cut(15, 14);
            }
            // icicles hanging under exposed ice-stage ledges
            if (def.theme === 'ice' && dn && tileAt2(L, tx, ty + 1) === T_EMPTY) {
                for (let lx = 2; lx < 14; lx++) {
                    const X = tx * 16 + lx, r = hash2(X, ty * 3 + 1);
                    if (r > 0.2)
                        continue;
                    const len = 2 + Math.floor(r * 22);
                    for (let k = 0; k < len; k++)
                        px[(ty * 16 + 16 + k) * PW + X] = C(k === 0 ? '#e8f8ff' : k < len - 1 ? '#a8d8f8' : '#6aa8e0');
                }
            }
        }
    g.putImageData(img, 0, 0);
    for (let ty = 0; ty < LH; ty++)
        for (let tx = 0; tx < LW; tx++) {
            const v = t[ty * LW + tx];
            if (v === T_SPIKE)
                g.drawImage(th.tiles.spike, tx * 16, ty * 16);
            if (v === T_SPIKED)
                g.drawImage(th.tiles.spikeD, tx * 16, ty * 16);
        }
    if (id === 'intro')
        paintHighwayDetails(g, L);
    if (id === 'fire')
        paintFoundryDetails(g, L);
    if (id === 'ice')
        paintGlacierDetails(g, L);
    return L;
}
// Rear guardrails are decoration, not support. Broken spans point toward road
// gaps; cracks sit below the support top so the landing edge remains readable.
function paintHighwayDetails(g, L) {
    const art = highwaySprites();
    for (let screen = 0; screen < 19; screen++) {
        const base = screen * 256;
        for (const c of [1, 8, 14]) {
            const gap = tileAt2(L, screen * 16 + c, 11) === T_EMPTY;
            g.drawImage((gap ? art.brokenRail : art.rail).c, base + c * 16 - 8, 156);
        }
    }
    for (let x = 1; x < 304; x++) {
        if (!isSolidT(tileAt2(L, x, 11)))
            continue;
        const left = tileAt2(L, x - 1, 11) === T_EMPTY, right = tileAt2(L, x + 1, 11) === T_EMPTY;
        if (left || right)
            g.drawImage((left ? art.edge.f : art.edge.c), x * 16, 176);
    }
    // Actual lift center/top anchors are 3688/160 and3688/64.
    for (const x of [3667, 3708]) {
        g.fillStyle = '#374650';
        g.fillRect(x, 64, 2, 106);
        for (let y = 68; y < 168; y += 12) {
            g.fillStyle = '#b89c70';
            g.fillRect(x, y, 2, 3);
        }
    }
}
// Interior air cells (below the roof, inside the furnace mass) get a dark rear
// wall so carved rooms read as indoors; outdoor roof/bridge keeps the sky.
const foundryInterior = (col, row) => col < 192 && (row >= 13 || col >= 52);
function paintFoundryBackWall(g, L) {
    const art = foundryWallArt(), C = FOUNDRY_WALL;
    const solid = (col, row) => isSolidT(tileAt2(L, col, row));
    const dither = (x, y, w, h, col, step = 2) => {
        g.fillStyle = col;
        for (let j = 0; j < h; j++)
            for (let i = (j & 1) * (step >> 1); i < w; i += step)
                g.fillRect(x + i, y + j, 1, 1);
    };
    const air = (col, row) => tileAt2(L, col, row) === T_EMPTY && foundryInterior(col, row);
    // Structural frame: columns every 12 tiles, beams every 6 rows; panels fill between and
    // furnace ports/gauges keep the same rhythm instead of scattering at random.
    for (let row = 0; row < L.h; row++)
        for (let col = 0; col < 304; col++) {
            if (!air(col, row))
                continue;
            const x = col * 16, y = row * 16, column = col % 12 === 0, bay = col % 12;
            const ceiling = solid(col, row - 1) && solid(col, row - 2), floor = solid(col, row + 1);
            g.drawImage(art.panels[foundryPanelVariant(col, row)], (col & 1) * 16, (row & 1) * 16, 16, 16, x, y, 16, 16);
            if (row % 6 === 3 && !ceiling)
                g.drawImage(art.beam, x, y);
            if (column)
                g.drawImage(art.lattice, x, y);
            else if (ceiling)
                g.drawImage(art.pipes, x, y);
            else if (bay === 6 && row % 6 === 1 && !floor)
                g.drawImage(art.grate, x, y);
            else if ((bay === 3 || bay === 9) && row % 6 === 5 && !floor && hash2(col, row) < 0.5)
                g.drawImage(art.gauge, x + 4, y + 2);
            if (floor)
                g.drawImage(art.skirt, x, y);
            // terrain and columns cast a short dithered shadow down and to the right
            if (solid(col, row - 1))
                dither(x, y, 16, 3, C.k);
            if (solid(col - 1, row))
                dither(x, y, 2, 16, C.k);
            if (bay === 1)
                dither(x, y, 1, 16, C.k);
        }
    // Lava lights the wall above it by remapping wall colours to warm counterparts
    // (a palette swap, not alpha), in two tiers with dithered boundaries.
    const PW = L.w * 16, tier = new Uint8Array(PW * L.h * 16), cells = new Set();
    for (const [col, row] of L.lava) {
        if (tileAt2(L, col, row - 1) === T_LAVA)
            continue;
        for (const dc of [-1, 0, 1])
            for (let k = 1; k <= 3; k++) {
                const c = col + dc, r = row - k;
                if (!air(c, r))
                    break;
                cells.add(r * L.w + c);
                for (let y = 0; y < 16; y++)
                    for (let x = 0; x < 16; x++) {
                        const d = row * 16 - (r * 16 + y) + (dc ? 12 : 0), ch = (x + y) & 1;
                        const t = d < 12 ? 2 : d < 20 ? (ch ? 2 : 1) : d < 32 ? 1 : d < 40 && ch ? 1 : 0;
                        const i = (r * 16 + y) * PW + c * 16 + x;
                        if (t > tier[i])
                            tier[i] = t;
                    }
            }
    }
    const warm = [FOUNDRY_WALL_WARM1, FOUNDRY_WALL_WARM2].map(m => new Map(Object.entries(m).map(([k, v]) => [hexRGB(C[k]), hexRGB(v)])));
    for (const cell of cells) {
        const c = cell % L.w, r = (cell - c) / L.w, img = g.getImageData(c * 16, r * 16, 16, 16), d = img.data;
        for (let y = 0; y < 16; y++)
            for (let x = 0; x < 16; x++) {
                const t = tier[(r * 16 + y) * PW + c * 16 + x];
                if (!t)
                    continue;
                const o = (y * 16 + x) * 4, to = warm[t - 1].get((d[o] << 16) | (d[o + 1] << 8) | d[o + 2]);
                if (to !== undefined) {
                    d[o] = to >> 16;
                    d[o + 1] = (to >> 8) & 255;
                    d[o + 2] = to & 255;
                }
            }
        g.putImageData(img, c * 16, r * 16);
    }
}
function paintFoundryDetails(g, L) {
    paintFoundryBackWall(g, L);
    paintFoundryShelves(g, L);
    for (const station of L.gimmicks) {
        if (station.kind === 'crusher')
            paintFoundryPress(g, L, station.rect);
        if (station.kind === 'force')
            paintFoundrySteam(g, station.rect);
    }
    // Dry rehearsal and lava test share the same carrier markings.
    const art = foundrySprites();
    const rail = (x, y, w) => {
        g.fillStyle = '#342f3e';
        g.fillRect(x, y, w, 2);
        g.fillStyle = '#a96542';
        g.fillRect(x, y + 2, w, 1);
        for (let bolt = x + 8; bolt < x + w; bolt += 16) {
            g.fillStyle = '#ffca78';
            g.fillRect(bolt, y - 1, 2, 3);
        }
    };
    // Service rails frame vertical lifts without adding collision.
    for (const lift of L.gimmicks.filter((item) => item.kind === 'platform' && item.topY0 !== item.topY1)) {
        const left = lift.centerX0 - 20, right = lift.centerX0 + 18;
        const top = Math.min(lift.topY0, lift.topY1), bottom = Math.max(lift.topY0, lift.topY1) + lift.height;
        for (const x of [left, right]) {
            g.fillStyle = '#343447';
            g.fillRect(x, top, 2, bottom - top);
            g.fillStyle = '#b58bcf';
            for (let y = top + 4; y < bottom; y += 12)
                g.fillRect(x, y, 2, 3);
        }
        rail(lift.centerX0 - 16, lift.topY0 - 4, 32);
    }
    // Route rails retain dry carrier guidance and endpoint lamps.
    for (const carrier of L.gimmicks.filter((item) => item.kind === 'platform' && item.topY0 === item.topY1)) {
        const start = carrier.centerX0, travel = carrier.centerX1 - start;
        const railY = carrier.topY0 + carrier.height - 1;
        g.fillStyle = '#522d2c';
        g.fillRect(start - 24, railY, travel + 48, 2);
        for (let x = start - 8; x <= start + travel + 8; x += 16) {
            g.fillStyle = '#a96542';
            g.fillRect(x, railY + 2, 1, 3);
        }
        for (const x of [start - 20, start + travel + 20]) {
            g.fillStyle = '#382b32';
            g.fillRect(x - 3, carrier.topY0 - 24, 6, 8);
            g.fillStyle = '#ffca78';
            g.fillRect(x - 1, carrier.topY0 - 23, 2, 3);
            g.fillStyle = '#a96542';
            g.fillRect(x - 4, carrier.topY0 - 16, 8, 2);
        }
    }
}
// Rear machinery is deliberately open and darker than the collision surfaces.
// All mounting feet and feed manifolds terminate inside existing solid terrain.
function paintFoundryPress(g, L, rect) {
    const [x, y, w, h] = rect, floor = y + h;
    for (const X of [x - 8, x + w + 5]) {
        let support = floor;
        while (support < L.h * 16 && !isSolidT(tileAt2(L, Math.floor(X / 16), Math.floor(support / 16))))
            support += 16;
        g.fillStyle = '#352b30';
        g.fillRect(X, y - 14, 3, support - y + 17);
        g.fillStyle = '#69443a';
        g.fillRect(X, y - 12, 1, support - y + 12);
        g.fillStyle = '#8e5b42';
        g.fillRect(X - 3, support + 1, 9, 3);
        for (let Y = y - 5; Y < support; Y += 12) {
            g.fillStyle = '#30252b';
            g.fillRect(X - 1, Y, 5, 3);
            g.fillStyle = '#9b694a';
            g.fillRect(X, Y, 1, 1);
        }
    }
    g.fillStyle = '#302830';
    g.fillRect(x - 8, y - 14, w + 16, 10);
    g.fillStyle = '#785040';
    g.fillRect(x - 7, y - 14, w + 14, 1);
    g.fillStyle = '#4c3433';
    g.fillRect(x - 6, y - 11, w + 12, 4);
    g.fillStyle = '#97674a';
    g.fillRect(x - 4, y - 9, w + 8, 1);
    g.fillStyle = '#51404a';
    g.fillRect(x + w / 2 - 6, y - 19, 12, 13);
    g.fillStyle = '#9b8070';
    g.fillRect(x + w / 2 - 4, y - 18, 8, 1);
    g.fillStyle = '#b4784b';
    g.fillRect(x - 5, y - 8, 3, 10);
    g.fillStyle = '#31272b';
    g.fillRect(x - 6, floor + 4, w + 12, 5);
    g.fillStyle = '#865541';
    g.fillRect(x - 4, floor + 4, w + 8, 1);
    for (let X = x; X < x + w; X += 8) {
        g.fillStyle = '#ad7849';
        g.fillRect(X, floor + 6, 3, 1);
    }
}
function paintFoundrySteam(g, rect) {
    const [x, y, w, h] = rect, floor = y + h;
    // A buried heat exchanger feeds the grate; its pressure line stays beside the jet.
    g.fillStyle = '#30272c';
    g.fillRect(x - 6, floor + 3, w + 12, 12);
    g.fillStyle = '#865540';
    g.fillRect(x - 5, floor + 4, w + 10, 2);
    for (let X = x - 2; X < x + w + 3; X += 6) {
        g.fillStyle = '#b37145';
        g.fillRect(X, floor + 7, 2, 5);
        g.fillStyle = '#4b3030';
        g.fillRect(X + 2, floor + 7, 2, 6);
    }
    g.fillStyle = '#382b30';
    g.fillRect(x - 16, floor - 23, 4, 34);
    g.fillRect(x - 16, floor + 8, 14, 4);
    g.fillStyle = '#8d5b43';
    g.fillRect(x - 15, floor - 21, 1, 31);
    g.fillRect(x - 14, floor + 8, 12, 1);
    for (const Y of [floor - 19, floor - 5]) {
        g.fillStyle = '#28242b';
        g.fillRect(x - 18, Y, 8, 3);
        g.fillStyle = '#b27d53';
        g.fillRect(x - 17, Y, 6, 1);
    }
    g.fillStyle = '#44353a';
    g.fillRect(x - 20, floor - 25, 12, 9);
    g.fillStyle = '#a78462';
    g.fillRect(x - 18, floor - 24, 8, 6);
    g.fillStyle = '#1f292c';
    g.fillRect(x - 17, floor - 23, 6, 4);
    g.fillStyle = '#96c2b5';
    g.fillRect(x - 14, floor - 22, 2, 1);
    g.fillStyle = '#64443a';
    g.fillRect(x - 3, floor - 2, 3, 5);
    g.fillRect(x + w, floor - 2, 3, 5);
}
function paintFoundryShelves(g, L) {
    for (let row = 1; row < L.h - 1; row++)
        for (let col = 1; col < 304; col++) {
            if (![T_SOLID, T_ALT].includes(tileAt2(L, col, row)) || tileAt2(L, col, row + 1) !== T_EMPTY)
                continue;
            const x = col * 16, y = (row + 1) * 16;
            // Narrow I-beam and recessed conduit connect vent panels without filling their underpass.
            g.fillStyle = '#29252c';
            g.fillRect(x, y - 5, 16, 4);
            g.fillStyle = '#79513e';
            g.fillRect(x, y - 5, 16, 1);
            g.fillStyle = '#533833';
            g.fillRect(x, y - 2, 16, 1);
            g.fillStyle = '#b17d54';
            g.fillRect(x + 2, y - 4, 2, 1);
            if (col % 2 === 0) {
                g.fillStyle = '#35292f';
                g.fillRect(x + 4, y, 7, 2);
                g.fillRect(x + 6, y + 2, 3, 3);
                g.fillStyle = '#75503e';
                g.fillRect(x + 5, y, 5, 1);
            }
        }
}
function paintGlacierDetails(g, L) {
    // Bright seams label slippery support without repainting its entire surface.
    for (let y = 0; y < 14; y++)
        for (let x = 1; x < 319; x++) {
            if (tileAt2(L, x, y) !== T_ICE)
                continue;
            for (const dir of [-1, 1])
                if (tileAt2(L, x + dir, y) !== T_ICE) {
                    g.fillStyle = '#ffffff';
                    g.fillRect(x * 16 + (dir < 0 ? 0 : 14), y * 16, 2, 3);
                    g.fillStyle = '#2c719d';
                    g.fillRect(x * 16 + (dir < 0 ? 0 : 15), y * 16 + 3, 1, 5);
                }
        }
    // The supply cable enters the open shaft, then follows the tunnel ceiling.
    g.fillStyle = '#344b69';
    g.fillRect(142 * 16, 139, 65, 2);
    g.fillRect(146 * 16 + 1, 140, 2, 23);
    g.fillRect(146 * 16 + 1, 162, 66, 2);
    g.fillStyle = '#c8faff';
    for (const x of [146 * 16 + 2, 149 * 16 + 4])
        g.fillRect(x, 160, 3, 2);
    g.fillStyle = '#3b6b93';
    g.fillRect(177 * 16 + 3, 69, 30, 4);
    g.fillRect(177 * 16 + 3, 69, 4, 23);
    g.fillStyle = '#d2f8ff';
    g.fillRect(177 * 16 + 4, 70, 27, 1);
    g.fillRect(177 * 16 + 4, 71, 1, 19);
    g.drawImage(SPR.wicon[1].c, 178 * 16 + 3, 78);
    for (const x of [3132, 3284]) {
        g.fillStyle = '#344b69';
        g.fillRect(x - 3, 155, 6, 10);
        g.fillStyle = '#c8faff';
        g.fillRect(x - 1, 156, 2, 3);
    }
}
function tileAt2(L, tx, ty) {
    if (tx < 0 || tx >= L.w)
        return 1;
    if (ty < 0 || ty >= L.h)
        return 0;
    return L.t[ty * L.w + tx];
}
// ---------- Collision helpers ----------
function tileAt(tx, ty) { return tileAt2(G.level, tx, ty); }
const isSolidT = (v) => v === 1 || v === 2 || v === 6 || v === 7 || v === T_GATE;
function solidAt(px, py) { return isSolidT(tileAt(Math.floor(px / 16), Math.floor(py / 16))); }
function boxTouches(x, y, w, h, pred) {
    const x0 = Math.floor(x / 16), x1 = Math.floor((x + w - 0.01) / 16);
    const y0 = Math.floor(y / 16), y1 = Math.floor((y + h - 0.01) / 16);
    for (let ty = y0; ty <= y1; ty++)
        for (let tx = x0; tx <= x1; tx++)
            if (pred(tileAt(tx, ty)))
                return true;
    return false;
}
function moveX(e, dx) {
    if (!dx)
        return false;
    e.x += dx;
    const y0 = Math.floor(e.y / 16), y1 = Math.floor((e.y + e.h - 0.01) / 16);
    if (dx > 0) {
        const tx = Math.floor((e.x + e.w - 0.01) / 16);
        for (let ty = y0; ty <= y1; ty++)
            if (isSolidT(tileAt(tx, ty))) {
                e.x = tx * 16 - e.w;
                return true;
            }
    }
    else {
        const tx = Math.floor(e.x / 16);
        for (let ty = y0; ty <= y1; ty++)
            if (isSolidT(tileAt(tx, ty))) {
                e.x = (tx + 1) * 16;
                return true;
            }
    }
    return false;
}
function moveY(e, dy) {
    if (!dy)
        return false;
    e.y += dy;
    const x0 = Math.floor(e.x / 16), x1 = Math.floor((e.x + e.w - 0.01) / 16);
    if (dy > 0) {
        const ty = Math.floor((e.y + e.h - 0.01) / 16);
        for (let tx = x0; tx <= x1; tx++)
            if (isSolidT(tileAt(tx, ty))) {
                e.y = ty * 16 - e.h;
                return true;
            }
    }
    else {
        const ty = Math.floor(e.y / 16);
        for (let tx = x0; tx <= x1; tx++)
            if (isSolidT(tileAt(tx, ty))) {
                e.y = (ty + 1) * 16;
                return true;
            }
    }
    return false;
}
const onGroundTile = (e) => solidAt(e.x + 1, e.y + e.h + 0.5) || solidAt(e.x + e.w - 1, e.y + e.h + 0.5);
const groundType = (e) => {
    const a = tileAt(Math.floor((e.x + 2) / 16), Math.floor((e.y + e.h + 0.5) / 16));
    const b = tileAt(Math.floor((e.x + e.w - 2) / 16), Math.floor((e.y + e.h + 0.5) / 16));
    return a === T_ICE || b === T_ICE ? T_ICE : isSolidT(a) ? a : b;
};
// ---------- Door ----------
function doorUpdate() {
    const d = G.level.door;
    if (!d)
        return;
    if (d.state === 'opening') {
        d.h -= 1.5;
        if (d.h <= 0) {
            d.h = 0;
            d.state = 'open';
            setDoorTiles(0);
        }
    }
    else if (d.state === 'closing') {
        d.h += 1.5;
        if (d.h >= 48) {
            d.h = 48;
            d.state = 'closed';
        }
    }
}
function setDoorTiles(v) {
    const d = G.level.door, L = G.level;
    for (let y = d.top; y <= d.bot; y++)
        L.t[y * L.w + d.col] = v;
}
// ---------- Draw ----------
function drawBackground() {
    const th = G.level.th, cx = G.camx;
    ctx.drawImage(th.skyC, 0, 0);
    const drawLayer = (c, f) => {
        const o = -Math.floor((cx * f) % 512);
        ctx.drawImage(c, o, 0);
        ctx.drawImage(c, o + 512, 0);
    };
    drawLayer(th.farC, 0.12);
    drawLayer(th.midC, 0.35);
}
function drawLevelTiles() {
    const L = G.level, cx = G.camx, cy = G.camy;
    const sx0 = clamp(cx, 0, Math.max(0, L.canvas.width - W));
    const sy0 = clamp(cy, 0, Math.max(0, L.canvas.height - H));
    const sw = Math.min(W, L.canvas.width - sx0), sh = Math.min(H, L.canvas.height - sy0);
    if (sw > 0 && sh > 0)
        ctx.drawImage(L.canvas, sx0, sy0, sw, sh, sx0 - cx, sy0 - cy, sw, sh);
    // animated lava: slow bright veins, dark crust drifting, wavy glowing surface with bubbles
    for (const [x, y] of L.lava) {
        const sx = x * 16 - cx, sy = y * 16 - cy;
        if (sx < -16 || sx > W || sy < -16 || sy > H)
            continue;
        const top = tileAt(x, y - 1) !== T_LAVA;
        ctx.fillStyle = '#b82a0c';
        ctx.fillRect(sx, sy, 16, 16);
        for (let i = 0; i < 16; i++) {
            const wx = x * 16 + i;
            const vy = 6 + Math.round((Math.sin((wx + G.t * 0.35) * 0.19 + y * 1.7) + Math.sin((wx - G.t * 0.2) * 0.07)) * 2.4);
            ctx.fillStyle = '#ff6a1c';
            ctx.fillRect(sx + i, sy + vy, 1, 2);
            if ((wx + (G.t >> 3)) % 5 === 0) {
                ctx.fillStyle = '#ffb040';
                ctx.fillRect(sx + i, sy + vy, 1, 1);
            }
            const c = Math.sin((wx + G.t * 0.12) * 0.13 + y * 2.3);
            if (c > 0.55) {
                ctx.fillStyle = '#801806';
                ctx.fillRect(sx + i, sy + 11 + Math.round(c * 2), 1, 2);
            }
        }
        if (top) {
            for (let i = 0; i < 16; i++) {
                const hh = 2 + Math.round(Math.sin((G.t * 0.12) + (x * 16 + i) * 0.4) * 1.5);
                ctx.fillStyle = '#ffd040';
                ctx.fillRect(sx + i, sy, 1, hh);
                ctx.fillStyle = '#ffa020';
                ctx.fillRect(sx + i, sy + hh, 1, 2);
                if (hh === 3 && ((x * 16 + i + (G.t >> 2)) & 7) === 0) {
                    ctx.fillStyle = '#fff4c0';
                    ctx.fillRect(sx + i, sy, 1, 1);
                }
            }
            const bt = (G.t + x * 37) % 90;
            if (bt < 24) {
                const bx = sx + 3 + ((x * 7) % 10), r = bt < 18 ? 1 + (bt >> 3) : 0;
                ctx.fillStyle = '#ffd040';
                ctx.fillRect(bx - r, sy - r - 1, r * 2 + 1, r + 1);
                ctx.fillStyle = '#fff4c0';
                ctx.fillRect(bx - r + 1, sy - r - 1, 1, 1);
                if (bt >= 18) {
                    ctx.fillStyle = '#ffb040';
                    ctx.fillRect(bx - 2, sy - 3 - (bt - 18), 1, 1);
                    ctx.fillRect(bx + 2, sy - 4 - (bt - 18), 1, 1);
                }
            }
        }
    }
    // door shutter
    const d = L.door;
    if (d && d.h > 0) {
        const sx = d.col * 16 - cx, sy = d.top * 16 - cy;
        ctx.fillStyle = '#2a2a3a';
        ctx.fillRect(sx, sy, 16, d.h);
        for (let y = 0; y < d.h; y += 6) {
            ctx.fillStyle = '#8a90a8';
            ctx.fillRect(sx + 1, sy + y, 14, 4);
            ctx.fillStyle = '#c8cce0';
            ctx.fillRect(sx + 1, sy + y, 14, 1);
            ctx.fillStyle = '#4a4e62';
            ctx.fillRect(sx + 1, sy + y + 4, 14, 1);
        }
        ctx.fillStyle = (G.t >> 3) & 1 ? '#ff4040' : '#ffa040';
        ctx.fillRect(sx + 6, sy + Math.max(0, d.h - 8), 4, 3);
    }
}
