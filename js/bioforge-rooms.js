'use strict';
// ===== OVERGROWN BIOFORGE rear walls, dressing and the one-time level finish (stage `nature`) =====
// The carved spaces get a rear wall by kind: glasshouse bays (clear panes that show the dawn backdrop, or opaque emerald glazing),
// earthen cob walls with root pillars, and the Pollination Engine's honeycomb panels. Terrain is prerendered by levels.ts; this file
// then snaps its edge-shaded pixels back onto the ramps, paints the rear layers behind it and the growth in front of it, once per level.
// ---- Glasshouse bays: authored navy frames around open panes ----
// Clear bay (64 x 104): a rail with rivets on top, a 4 px post down the left side and a sill below (a dark top edge, so it never reads
// as a ledge). The pane is open, so the sky, far and mid layers scroll behind it; two emerald glints are the only glass. Grow wall:
// dark teal corrugated panels between navy posts, for the sealed grow chamber, the thorn pits and the arena.
const BIOFORGE_CLEAR_H = 104;
let bioforgeBayCanvas = null;
function bioforgeBay() {
    return bioforgeBayCanvas ||= paint(64, BIOFORGE_CLEAR_H, p => {
        const W = BIOFORGE_WALL, G = BIOFORGE_GLASS, H = BIOFORGE_CLEAR_H;
        p.r(0, 0, 64, 9, W[1]);
        p.hl(0, 0, 64, W[2]);
        p.hl(0, 1, 64, W[1]);
        p.hl(0, 7, 64, W[0]);
        p.hl(0, 8, 64, W[0]);
        for (let x = 8; x < 64; x += 16) {
            p.r(x, 3, 2, 2, W[0]);
            p.px(x, 3, W[2]);
        }
        p.r(0, 9, 4, H - 9, W[1]);
        p.vl(0, 9, H - 9, W[2]);
        p.vl(3, 9, H - 9, W[0]);
        p.r(0, H - 14, 64, 14, W[1]);
        p.hl(0, H - 14, 64, W[0]);
        p.hl(0, H - 13, 64, W[1]);
        p.hl(0, H - 3, 64, W[0]);
        p.hl(0, H - 2, 64, W[0]);
        p.hl(0, H - 1, 64, W[0]);
        for (let x = 8; x < 64; x += 16) {
            p.r(x, H - 9, 2, 2, W[0]);
            p.px(x, H - 9, W[2]);
        }
        for (const [gx, gy] of [[12, 22], [44, 44]])
            for (let k = 0; k < 6; k++)
                p.px(gx + k, gy - k, k < 2 ? G[2] : G[3]);
        p.px(4, 9, W[0]);
        p.px(4, H - 15, W[0]);
    }, null);
}
function bioforgePaintBays(g, x0, y0, w, h) {
    g.save();
    g.beginPath();
    g.rect(x0, y0, w, h);
    g.clip();
    for (let j = 0; j * BIOFORGE_CLEAR_H < h; j++)
        for (let i = 0; i * 64 < w; i++)
            g.drawImage(bioforgeBay(), x0 + i * 64, y0 + j * BIOFORGE_CLEAR_H);
    g.restore();
}
function bioforgePaintGrow(g, x0, y0, w, h) {
    const W = BIOFORGE_WALL, G = BIOFORGE_GLASS;
    g.save();
    g.beginPath();
    g.rect(x0, y0, w, h);
    g.clip();
    bioforgeFill(g, G[0], x0, y0, w, h);
    // 32 px corrugated panels: a lit rib on each left edge, a shaded one on the right, with a pressed inset.
    for (let x = x0; x < x0 + w; x += 32) {
        bioforgeFill(g, G[1], x, y0, 2, h);
        bioforgeFill(g, W[0], x + 30, y0, 2, h);
        for (let y = y0 + 12; y < y0 + h - 8; y += 40) {
            bioforgeFill(g, W[0], x + 6, y, 20, 1);
            bioforgeFill(g, G[1], x + 6, y + 14, 20, 1);
        }
    }
    // Navy posts every 128 px with rivets, a rail under the ceiling and one midway on tall zones.
    for (let x = x0; x < x0 + w; x += 128) {
        bioforgeFill(g, W[1], x + 6, y0, 8, h);
        bioforgeFill(g, W[2], x + 6, y0, 1, h);
        bioforgeFill(g, W[0], x + 13, y0, 1, h);
        for (let y = y0 + 10; y < y0 + h - 4; y += 24)
            bioforgeBolt(g, x + 8, y, W[0], W[2], W[1]);
    }
    bioforgeFill(g, W[1], x0, y0, w, 7);
    bioforgeFill(g, W[2], x0, y0, w, 1);
    bioforgeFill(g, W[0], x0, y0 + 6, w, 1);
    // Hanging planters' vines from the rail on a regular rhythm.
    if (w >= 96)
        for (let x = x0 + 40; x < x0 + w - 20; x += 64)
            if (hash2(x >> 6, y0 >> 4) < 0.6)
                bioforgeVine(g, x, y0 + 7, Math.min(h - 20, 26 + Math.floor(hash2(x, y0) * 40)), x * 0.13);
    g.restore();
}
// ---- Foliage (whole plants from bioforge-art.ts) ----
// A hanging vine from (x, y), len rows long.
function bioforgeVine(g, x, y, len, seed) {
    bioforgeDrawPlant(g, bioforgeHangPlant(bioforgeRoomRamps(), 'room', len, 14, Math.floor(seed * 1000) + x), x, y);
}
// A small leafy tuft sitting on a rail.
function bioforgeTuft(g, x, y) {
    bioforgeDrawPlant(g, bioforgeBushPlant(bioforgeRoomRamps(), 'room', 13, (x * 31 + y) % 97), x + 3, y);
}
// ---- Earth: cob courses, root pillars and hanging roots ----
let bioforgeEarthSet = null;
function bioforgeEarthTiles() {
    if (bioforgeEarthSet)
        return bioforgeEarthSet;
    const E = BIOFORGE_EARTH;
    const stones = [[[5, 4], [22, 9], [12, 21]], [[9, 6], [26, 5], [20, 25]], [[3, 10], [17, 7], [27, 22]], [[14, 4], [7, 22], [24, 19]]];
    return bioforgeEarthSet = stones.map(list => paint(32, 32, p => {
        // Two staggered 16 px cob courses: a lit lip, a shaded foot and one joint per 32 px (half a tile out of step on the second course).
        for (let course = 0; course < 2; course++) {
            const y = course * 16, jx = course ? 16 : 0;
            p.r(0, y, 32, 16, E.b);
            p.hl(0, y, 32, E.m);
            p.hl(0, y + 14, 32, E.d);
            p.hl(0, y + 15, 32, E.k);
            p.vl(jx, y + 1, 13, E.d);
            p.vl((jx + 1) % 32, y + 1, 13, E.m);
        }
        for (const [sx, sy] of list) {
            p.r(sx, sy, 3, 2, E.l);
            p.px(sx, sy, E.h);
            p.px(sx + 2, sy + 1, E.d);
        }
    }, null));
}
// A root pillar: a knotted trunk with a lit left edge, a shaded right side, bark grooves and flared ends.
function bioforgePillar(g, x, y, h) {
    const E = BIOFORGE_EARTH, F = (c, a, b, w, hh) => bioforgeFill(g, c, a, b, w, hh);
    F(E.d, x, y, 14, h);
    F(E.l, x + 1, y, 12, h);
    F(E.h, x + 1, y, 2, h);
    F(E.m, x + 3, y, 2, h);
    F(E.d, x + 10, y, 3, h);
    F(E.k, x + 13, y, 1, h);
    for (let yy = y + 6; yy < y + h - 8; yy += 13) {
        F(E.d, x + 6, yy, 1, 7);
        F(E.d, x + 8, yy + 4, 1, 6);
    }
    for (let yy = y + 18; yy < y + h - 16; yy += 37) {
        F(E.k, x + 5, yy, 4, 4);
        F(E.d, x + 6, yy + 1, 2, 2);
        F(E.h, x + 5, yy - 1, 3, 1);
    }
    for (let i = 0; i < 8; i++) { // flared ends: the trunk spreads into ceiling and floor
        F(E.l, x - i / 2 | 0, y + i, 14 + i, 1);
        F(E.d, x + 13 + (i >> 1), y + i, 1, 1);
        F(E.l, x - ((7 - i) / 2 | 0), y + h - 8 + i, 14 + 7 - i, 1);
        F(E.d, x + 13 + ((7 - i) >> 1), y + h - 8 + i, 1, 1);
    }
}
// A hanging root: 3 px wide tapering to 1, lit on the left, swaying; the last rows are fine hairs.
function bioforgeHangRoot(g, x, y, len, seed) {
    const E = BIOFORGE_EARTH;
    for (let i = 0; i < len; i++) {
        const sx = x + Math.round(Math.sin(i * 0.3 + seed) * 1.5), w = i < len * 0.45 ? 3 : i < len * 0.8 ? 2 : 1;
        if (w === 3) {
            bioforgeFill(g, E.h, sx, y + i, 1, 1);
            bioforgeFill(g, E.l, sx + 1, y + i, 1, 1);
            bioforgeFill(g, E.d, sx + 2, y + i, 1, 1);
        }
        else if (w === 2) {
            bioforgeFill(g, E.l, sx, y + i, 1, 1);
            bioforgeFill(g, E.d, sx + 1, y + i, 1, 1);
        }
        else
            bioforgeFill(g, E.l, sx, y + i, 1, 1);
    }
}
function bioforgeDither(g, x, y, w, h, c) {
    g.fillStyle = c;
    for (let j = 0; j < h; j++)
        for (let i = j & 1; i < w; i += 2)
            g.fillRect(x + i, y + j, 1, 1);
}
// A root lintel where an earthen shaft opens to the glasshouse above: a knotted root beam with a lit top edge and moss tufts, so the
// wall ends in a structural member instead of a flat cut.
function bioforgeRootBeam(g, x, y, w) {
    const E = BIOFORGE_EARTH;
    bioforgeFill(g, E.d, x, y, w, 7);
    bioforgeFill(g, E.l, x, y + 1, w, 4);
    bioforgeFill(g, E.h, x, y + 1, w, 1);
    bioforgeFill(g, E.m, x, y + 2, w, 1);
    bioforgeFill(g, E.k, x, y + 6, w, 1);
    for (let xx = x + 3 + (x % 5); xx < x + w - 2; xx += 11) {
        bioforgeFill(g, E.d, xx, y + 2, 2, 3);
        bioforgeFill(g, E.h, xx, y + 2, 1, 1);
    }
    if (hash2(x >> 4, y >> 4) < 0.5)
        bioforgeTuft(g, x + 4, y);
}
// An amber seed pod: a 3x3 copper bead with a pale glint, ringed by rust. The only warm light in the Root Well.
function bioforgeSeed(g, x, y) {
    const b = BIOFORGE_BRONZE;
    bioforgeFill(g, b[1], x - 1, y - 1, 5, 5);
    bioforgeFill(g, b[2], x, y - 1, 3, 1);
    bioforgeFill(g, b[3], x, y, 3, 3);
    bioforgeFill(g, b[4], x, y, 2, 1);
    bioforgeFill(g, b[5], x, y, 1, 1);
    bioforgeFill(g, BIOFORGE_EARTH.l, x - 1, y - 1, 1, 1);
    bioforgeFill(g, BIOFORGE_EARTH.l, x + 3, y + 3, 1, 1);
}
// ---- Engine: honeycomb panels between dim copper rig columns ----
// Dim honeycomb in the earth ramp; a few cells carry an amber ember (the machine's only warm light).
function bioforgeHoneyPanel(g, x, y, w, h, seed) {
    const E = BIOFORGE_EARTH, warm = hash2(seed, 21) < 0.4, hex = warm ? bioforgeWarmHoneyTile() : bioforgeHoneyTile();
    bioforgeFill(g, E.k, x, y, w, h);
    for (let ty = 0; ty < h - 4; ty += 14)
        for (let tx = 0; tx < w - 4; tx += 16)
            g.drawImage(hex, 0, 0, Math.min(16, w - 4 - tx), Math.min(14, h - 4 - ty), x + 2 + tx, y + 2 + ty, Math.min(16, w - 4 - tx), Math.min(14, h - 4 - ty));
    bioforgeFill(g, E.d, x, y, w, 2);
    bioforgeFill(g, E.d, x, y, 2, h);
    bioforgeFill(g, E.l, x, y + h - 1, w, 1);
    bioforgeFill(g, E.l, x + w - 1, y, 1, h);
    const n = Math.floor(hash2(seed, 5) * 3);
    for (let i = 0; i < n; i++) {
        const cx = x + 6 + Math.floor(hash2(seed, 9 + i) * (w - 16)), cy = y + 5 + Math.floor(hash2(seed, 17 + i) * (h - 14));
        bioforgeFill(g, BIOFORGE_BRONZE[2], cx, cy, 3, 2);
        bioforgeFill(g, BIOFORGE_BRONZE[3], cx, cy, 2, 1);
    }
}
// Warm panels: the same cells outlined in the copper ramp, so some of the engine's honeycomb reads as amber (still darker than terrain).
let bioforgeWarmSet = null;
function bioforgeWarmHoneyTile() {
    const E = BIOFORGE_EARTH, b = BIOFORGE_BRONZE;
    return bioforgeWarmSet ||= bioforgeHexTile([E.k, E.m, b[1], b[2], b[3]]);
}
let bioforgeHoneySet = null;
function bioforgeHoneyTile() {
    const E = BIOFORGE_EARTH;
    return bioforgeHoneySet ||= bioforgeHexTile([E.k, E.b, E.m, E.l, E.h]);
}
function bioforgeRigColumn(g, x, y, h) {
    const E = BIOFORGE_EARTH;
    bioforgeFill(g, E.d, x, y, 10, h);
    bioforgeFill(g, E.l, x + 1, y, 8, h);
    bioforgeFill(g, E.h, x + 1, y, 1, h);
    bioforgeFill(g, E.d, x + 7, y, 3, h);
    for (let yy = y + 8; yy < y + h - 4; yy += 16)
        bioforgeBolt(g, x + 3, yy, E.k, E.h, E.m);
}
function bioforgeRigBeam(g, x, y, w) {
    const E = BIOFORGE_EARTH;
    bioforgeFill(g, E.d, x, y, w, 8);
    bioforgeFill(g, E.l, x, y + 1, w, 5);
    bioforgeFill(g, E.h, x, y + 1, w, 1);
    bioforgeFill(g, E.m, x, y + 2, w, 1);
    bioforgeFill(g, E.k, x, y + 7, w, 1);
    for (let xx = x + 6; xx < x + w - 4; xx += 16)
        bioforgeBolt(g, xx, y + 2, E.k, E.h, E.m);
}
const BIOFORGE_ZONES = [
    ['clear', 0, 6, 38, 11], // Greenhouse Atrium
    ['clear', 38, 14, 4, 3], // glasshouse doorway
    ['clear', 42, 2, 12, 15], // Vine Scaffold
    ['clear', 54, 2, 134, 6], // Canopy Walk and Thorn Canopy air, down to the walkway row
    ['glazed', 54, 8, 58, 9], // grow chamber under the canopy
    ['glazed', 118, 7, 3, 3], ['glazed', 130, 7, 3, 3], ['glazed', 144, 7, 3, 3], // thorn pits (dark glass behind the thorns)
    ['earth', 21, 3, 4, 3], // spore funnel in the atrium ceiling
    ['earth', 160, 7, 2, 12], // Root Well
    ['earth', 162, 17, 13, 2], // heart tunnel
    ['earth', 184, 7, 4, 18], // the Plunge
    ['earth', 188, 21, 20, 4], // root tunnel
    ['earth', 208, 13, 22, 12], // Root Hall
    ['engine', 230, 9, 42, 10], // Pollination Engine hall
    ['engine', 245, 19, 9, 3], // engine thorn pit
    ['clear', 272, 9, 32, 8], // approach
    ['glazed', 304, 8, 15, 9], // arena (behind the boss shutter too)
];
function bioforgePaintZone(g, L, [kind, c0, r0, cw, rh]) {
    const x0 = c0 * 16, y0 = r0 * 16, w = cw * 16, h = rh * 16, E = BIOFORGE_EARTH;
    const solid = (c, r) => isSolidT(tileAt2(L, c, r));
    if (kind === 'clear' || kind === 'glazed') {
        if (kind === 'glazed') {
            bioforgePaintGrow(g, x0, y0, w, h);
            return;
        }
        bioforgePaintBays(g, x0, y0, w, h);
        {
            // Moss on the rails and a vine hanging from some bays' top rails, on a regular bay rhythm.
            for (let j = 0; j * BIOFORGE_CLEAR_H < h; j++)
                for (let i = 0; i * 64 < w; i++) {
                    const bx = x0 + i * 64, by = y0 + j * BIOFORGE_CLEAR_H, r = hash2(bx >> 6, by >> 6);
                    if (r < 0.5 && by + 10 < y0 + h)
                        bioforgeVine(g, bx + 6 + Math.floor(hash2(bx, by + 1) * 48), by + 10, 8 + Math.floor(hash2(bx, by + 2) * 40), r * 20);
                    if (r > 0.3 && r < 0.8 && by + 90 < y0 + h)
                        bioforgeTuft(g, bx + 8 + Math.floor(hash2(bx, by + 3) * 44), by + 90);
                }
        }
        return;
    }
    g.save();
    g.beginPath();
    g.rect(x0, y0, w, h);
    g.clip();
    if (kind === 'earth') {
        const tiles = bioforgeEarthTiles();
        for (let ty = Math.floor(y0 / 32) * 32; ty < y0 + h; ty += 32)
            for (let tx = Math.floor(x0 / 32) * 32; tx < x0 + w; tx += 32)
                g.drawImage(tiles[Math.floor(hash2(tx >> 5, ty >> 5) * 4)], tx, ty);
        // Surface roots crawling across the wall on a 64 px grid: a 2 px tendril that tapers, lit on top, with a short side hair.
        if (w >= 64)
            for (let by = y0 + 16; by < y0 + h - 24; by += 64)
                for (let bx = x0; bx < x0 + w - 48; bx += 64) {
                    if (hash2(bx >> 6, (by >> 6) + 9) > 0.22)
                        continue;
                    const len = 36 + Math.floor(hash2(bx, by) * 20), dir = hash2(bx + 1, by) < 0.5 ? 1 : -1, sx = dir > 0 ? bx + 6 : bx + 58;
                    for (let i = 0; i < len; i++) {
                        const x = sx + dir * i, y = by + Math.round(5 * Math.sin(i * 0.17 + bx)) + (i >> 4), thick = i < len * 0.7 ? 2 : 1;
                        bioforgeFill(g, E.h, x, y, 1, 1);
                        if (thick === 2)
                            bioforgeFill(g, E.l, x, y + 1, 1, 1);
                        if (i % 13 === 7)
                            bioforgeFill(g, E.l, x, y + 2, 1, 3 + (i % 3));
                    }
                }
        if (w >= 96 && h >= 96)
            for (let x = x0 + 24; x < x0 + w - 16; x += 128)
                bioforgePillar(g, x, y0, h);
    }
    else {
        bioforgeFill(g, E.b, x0, y0, w, h);
        const bay = 64, beams = h >= 128;
        for (let j = 0; j * bay < h; j++)
            for (let i = 0; i * bay < w; i++) {
                const bx = x0 + i * bay, by = y0 + j * bay, seed = (bx >> 6) * 31 + (by >> 6);
                const pick = hash2(seed, 3);
                if (pick < 0.5)
                    bioforgeHoneyPanel(g, bx + 8, by + 12, 48, 40, seed);
                else if (pick < 0.75) { // vent slats: a recessed grille of dim copper rails
                    bioforgeFill(g, E.k, bx + 8, by + 12, 48, 40);
                    for (let yy = by + 15; yy < by + 50; yy += 5) {
                        bioforgeFill(g, E.l, bx + 10, yy, 44, 1);
                        bioforgeFill(g, E.d, bx + 10, yy + 1, 44, 2);
                    }
                    bioforgeFill(g, E.d, bx + 8, by + 12, 48, 2);
                    bioforgeFill(g, E.l, bx + 8, by + 51, 48, 1);
                }
                else { // plain panel with a conduit run
                    bioforgeFill(g, E.m, bx + 8, by + 12, 48, 40);
                    bioforgeFill(g, E.l, bx + 8, by + 12, 48, 1);
                    bioforgeFill(g, E.d, bx + 8, by + 51, 48, 1);
                    bioforgeFill(g, E.d, bx + 8, by + 30, 48, 5);
                    bioforgeFill(g, E.h, bx + 8, by + 30, 48, 1);
                    bioforgeFill(g, E.l, bx + 8, by + 31, 48, 2);
                }
            }
        for (let x = x0; x < x0 + w; x += 128)
            bioforgeRigColumn(g, x, y0, h);
        if (beams)
            for (let y = y0 + 96; y < y0 + h - 16; y += 96)
                bioforgeRigBeam(g, x0, y, w);
    }
    // Ceilings: a dithered root-shadow and hanging roots; floors: a dark skirting (never a lit top, so it cannot look walkable).
    for (let r = r0; r < r0 + rh; r++)
        for (let c = c0; c < c0 + cw; c++) {
            const x = c * 16, y = r * 16;
            if (solid(c, r - 1) && r === r0) {
                bioforgeDither(g, x, y, 16, 3, E.k);
                if (kind === 'earth' && hash2(c, r) < 0.4)
                    bioforgeHangRoot(g, x + 3 + Math.floor(hash2(c, r + 1) * 9), y + 2, 9 + Math.floor(hash2(c, r + 2) * 26), c * 0.7);
                if (kind === 'engine')
                    bioforgeRigBeam(g, x, y, 16);
            }
            if (kind === 'earth' && r === r0 && !solid(c, r - 1))
                bioforgeRootBeam(g, x, y, 16);
            if (solid(c - 1, r) && c === c0)
                bioforgeDither(g, x, y, 2, 16, E.k);
            if (solid(c, r + 1) && r === r0 + rh - 1) {
                bioforgeFill(g, E.k, x, y + 11, 16, 5);
                bioforgeFill(g, E.d, x, y + 9, 16, 2);
            }
        }
    g.restore();
}
// ---- Level finish ----
// levels.ts prerenders terrain with per-edge brightness factors; snap those pixels back onto the ramps so every terrain colour is a
// named shade (the same step the approved v3 review used).
function bioforgeLockColors(c, ramps) {
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
    const pal = ramps.flat().map(h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; });
    const cache = new Map();
    for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3])
            continue;
        const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        let v = cache.get(key);
        if (!v) {
            let best = Infinity;
            for (const q of pal) {
                const e = (q[0] - d[i]) ** 2 + (q[1] - d[i + 1]) ** 2 + (q[2] - d[i + 2]) ** 2;
                if (e < best) {
                    best = e;
                    v = q;
                }
            }
            cache.set(key, v);
        }
        d[i] = v[0];
        d[i + 1] = v[1];
        d[i + 2] = v[2];
        d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
}
// Growth on terrain faces: the recovered root-and-leaves module sits just under a floor top (row of the floor tile).
const BIOFORGE_GROWTH = [[12, 17], [31, 17], [51, 17], [58, 7], [80, 7], [98, 7], [136, 7], [152, 7], [166, 7], [282, 17], [298, 17]];
const bioforgeFinished = new WeakSet();
/** Paints the rear walls, girder webs, dressing and growth into the prerendered level canvas, once. True when it just did. */
function bioforgeFinishLevel(L) {
    if (bioforgeFinished.has(L))
        return false;
    bioforgeFinished.add(L);
    if (L.w !== 320 || L.h !== 28)
        return false; // the zones below describe the production map; review fixtures keep their own rooms
    const g = L.canvas.getContext('2d'), solid = (c, r) => isSolidT(tileAt2(L, c, r));
    bioforgeLockColors(L.canvas, [BIOFORGE_BRONZE, BIOFORGE_BRONZE_DEEP, BIOFORGE_FRAME, BIOFORGE_LEAF]);
    const rear = makeCanvas(L.w * 16, L.h * 16), rg = rear.getContext('2d');
    for (const zone of BIOFORGE_ZONES)
        bioforgePaintZone(rg, L, zone);
    // Root Well: vines down both walls with amber seeds, the first three inside the 48 px the camera shows below a walker at the canopy edge; the Plunge is a vine shaft.
    for (const [x, y0, n] of [[2563, 7 * 16 + 4, 188], [2584, 7 * 16 + 10, 170]])
        bioforgeVine(rg, x, y0, n, x * 0.3);
    for (const [x, y] of [[2566, 130], [2583, 143], [2569, 156], [2584, 196], [2567, 238], [2582, 264], [2570, 288]])
        bioforgeSeed(rg, x, y); // the first three show from the canopy edge
    for (const [x, y0, n, s] of [[2948, 120, 250, 1], [2962, 132, 232, 2], [2984, 112, 262, 3], [3000, 140, 220, 4]])
        bioforgeVine(rg, x, y0, n, s);
    // Girder webs: braced spans under every alternate-tile run, with legs down to a floor within 96 px.
    for (let row = 0; row < L.h; row++)
        for (let col = 0; col < L.w; col++) {
            if (tileAt2(L, col, row) !== T_ALT || tileAt2(L, col - 1, row) === T_ALT)
                continue;
            let end = col + 1;
            while (tileAt2(L, end, row) === T_ALT)
                end++;
            const x = col * 16, y = row * 16, w = (end - col) * 16, f = BIOFORGE_FRAME;
            rg.drawImage(bioforgeGirder(w), x, y);
            for (const postX of [x + 3, x + w - 7]) {
                let floor = y + 32;
                while (floor < L.h * 16 && !solid(Math.floor(postX / 16), Math.floor(floor / 16)))
                    floor += 16;
                if (floor - y > 128)
                    continue;
                bioforgeFill(rg, f[0], postX, y + 32, 4, floor - y - 32);
                bioforgeFill(rg, f[1], postX + 1, y + 32, 2, floor - y - 32);
                for (let yy = y + 36; yy < floor; yy += 16)
                    bioforgeFill(rg, f[2], postX, yy, 4, 2);
            }
        }
    g.save();
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(rear, 0, 0);
    g.restore();
    // Growth in front of terrain faces, never over a thorn bed.
    for (const [col, row] of BIOFORGE_GROWTH) {
        if (!solid(col, row))
            continue;
        let ok = true;
        for (let c = col; c < col + 4; c++)
            for (let r = row; r < row + 4; r++) {
                const v = tileAt2(L, c, r);
                if (v === T_SPIKE || v === T_SPIKED)
                    ok = false;
            }
        if (ok)
            bioforgeDrawPlant(g, bioforgeGrowth(col * 7 + row), col * 16 + 8, row * 16 + 8);
    }
    bioforgeHangingRoot(g);
    return true;
}
// The 1x1 solid root hanging beside the funnel mouth (col 20, row 6): bark over the whole collision cell, hairs below it.
function bioforgeHangingRoot(g) {
    const E = BIOFORGE_EARTH, b = BIOFORGE_BRONZE, x = 20 * 16, y = 6 * 16;
    bioforgeFill(g, E.d, x, y, 16, 16);
    bioforgeFill(g, b[1], x + 1, y, 13, 16);
    bioforgeFill(g, b[2], x + 1, y, 3, 16);
    bioforgeFill(g, E.d, x + 11, y, 4, 16);
    for (const [dx, dy] of [[5, 3], [8, 9], [6, 13]]) {
        bioforgeFill(g, E.d, x + dx, y + dy, 1, 4);
        bioforgeFill(g, b[2], x + dx + 1, y + dy, 1, 2);
    }
    bioforgeFill(g, BIOFORGE_LEAF[1], x + 2, y, 12, 2);
    bioforgeFill(g, BIOFORGE_LEAF[2], x + 2, y, 5, 1);
    bioforgeHangRoot(g, x + 6, y + 16, 12, 0.4);
    bioforgeHangRoot(g, x + 11, y + 16, 7, 1.7);
}
