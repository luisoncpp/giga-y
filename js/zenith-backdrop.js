'use strict';
// Native background modules with wrap-safe placement and no image-decode races.
const zenithBackgroundModules = [];
function zenithBackgroundModule(id) {
    if (!zenithBackgroundModules[id])
        zenithBackgroundModules[id] = paint(64, 64, p => {
            for (let y = 0; y < 64; y++)
                for (let x = 0; x < 64; x++) {
                    const c = ZENITH_BACKGROUND_PALETTE[ZENITH_BACKGROUND_ROWS[(id >> 1) * 64 + y][(id % 2) * 64 + x]];
                    if (c)
                        p.px(x, y, c);
                }
        }, null);
    return zenithBackgroundModules[id];
}
function zenithBackdropStamp(p, id, pos) {
    // Draw both boundary copies; a strip can be sampled at any horizontal camera.
    for (const shift of [-512, 0, 512])
        p.g.drawImage(zenithBackgroundModule(id), pos[0] + shift, pos[1]);
}
function zenithSkyCanvas() {
    return paint(W, H, p => {
        bandFill(p.g, ZENITH_SKY, 0, H, W);
        for (let i = 0; i < 44; i++) {
            const x = Math.floor(hash2(i, 17) * W), y = Math.floor(hash2(i, 29) * 126);
            p.px(x, y, ZENITH_PLANET[i % 3]);
        }
        p.g.drawImage(zenithBackgroundModule(0), UI_OX + 66, 12);
        for (const [x, y] of [[-12, 60], [132, 20], [212, 92], [328, 44]])
            p.g.drawImage(zenithBackgroundModule(3), x, y);
    }, null);
}
// Wrap-safe painter: every rect is drawn at x and x±512 so modules crossing the seam tile.
function zenithWrap(p) {
    const r = (x, y, w, h, c) => { for (const s of [-512, 0, 512])
        p.r(x + s, y, w, h, c); };
    return { ...p, r, px: (x, y, c) => r(x, y, 1, 1, c), hl: (x, y, n, c) => r(x, y, n, 1, c), vl: (x, y, n, c) => r(x, y, 1, n, c) };
}
// Distant tiered spire in haze: a lit left edge, a narrower upper tier and an optional needle.
function zenithSpire(q, x, top, w, base) {
    const Z = ZENITH_HAZE, mid = x + (w >> 1);
    // Three setback tiers, each with a lit left face and lit ledge; a dark rib splits the shaft.
    for (const [inset, y0] of [[0, top + 20], [2, top + 8], [4, top]]) {
        if (w - 2 * inset < 3)
            continue;
        q.r(x + inset, y0, w - 2 * inset, base - y0, Z[1]);
        q.vl(x + inset, y0, base - y0, Z[2]);
        q.hl(x + inset, y0, w - 2 * inset, Z[2]);
    }
    q.vl(mid, top + 22, base - top - 22, Z[0]);
    q.vl(mid, top - 8, 16, Z[1]);
    q.px(mid, top - 8, Z[2]);
}
// Orbital haze bank: dithered crown, lit top rows and a solid body down to the next bank.
function zenithHazeBank(p, x, y, len, th) {
    const Z = ZENITH_HAZE;
    for (let j = 0; j < th; j++) {
        const t = (th - j) / th, hw = Math.round(len / 2 * Math.sqrt(1 - t * t * 0.85)), cx = x + len / 2;
        for (let i = -hw; i <= hw; i++) {
            const X = ((Math.round(cx + i) % 512) + 512) % 512, Y = y + j;
            if (j === 0 && ((X + Y) & 1))
                continue;
            p.px(X, Y, j < 2 || Math.abs(i) > hw - 2 ? Z[2] : Z[1]);
        }
    }
}
// Crenellated curtain wall, string course and buttressed lower terrace down to the strip bottom.
function zenithCurtain(q, top, h) {
    const R = ZENITH_FAR;
    for (let x = 0; x < 512; x += 8) {
        q.r(x, top - 4, 5, 4, R[0]);
        q.hl(x, top - 4, 5, R[1]);
        q.vl(x, top - 4, 4, R[1]);
    }
    q.r(0, top, 512, h - top, R[0]);
    q.hl(0, top, 512, R[1]);
    for (let x = 10; x < 512; x += 32) {
        q.r(x, top + 9, 2, 3, R[1]);
        q.r(x + 14, top + 9, 2, 3, R[1]);
    }
    q.hl(0, top + 24, 512, R[1]);
    q.hl(0, top + 25, 512, R[2]);
    for (let x = 4; x < 512; x += 32) {
        // Battered buttress: stepped lit cap, lit left face, dark body.
        q.r(x, top + 28, 10, h - top - 28, R[0]);
        q.vl(x, top + 28, h - top - 28, R[1]);
        q.hl(x, top + 26, 10, R[1]);
        q.hl(x + 2, top + 27, 8, R[1]);
    }
}
function zenithFar(p, h) {
    const R = ZENITH_FAR, Z = ZENITH_HAZE, q = zenithWrap(p), wall = 148;
    // Back row: clusters of distant haze spires fill the gaps between bastion groups.
    for (const [x0, n] of [[72, 3], [188, 5], [330, 3], [446, 4]])
        for (let i = 0; i < n; i++) {
            const w = 10 + ((i + x0) % 3) * 2;
            zenithSpire(q, x0 + i * 14, 100 + Math.floor(hash2(x0 + i, 41) * 36), w, wall);
        }
    zenithCurtain(q, wall, h);
    // Bastion groups at uneven spacing and heights; their foundations drop into the wall.
    for (const [x, y] of [[6, 76], [120, 90], [262, 70], [380, 84]]) {
        // Plinth: lit ledge and left face, dark slits on the module's column rhythm.
        q.r(x + 2, y + 60, 60, wall - y - 60 + 1, R[0]);
        q.hl(x + 2, y + 60, 60, R[1]);
        q.vl(x + 2, y + 60, wall - y - 60, R[1]);
        for (let u = x + 10; u < x + 58; u += 12)
            if (wall - y - 60 > 8)
                q.r(u, y + 65, 2, 4, R[1]);
        zenithBackdropStamp(p, 1, [x, y]);
    }
    // Orbital haze sea swallows the foundations: stratus crowns, then a dithered deep band.
    for (const [x, y, len, th] of [[-40, 190, 200, 10], [150, 198, 220, 10], [350, 188, 200, 12], [40, 208, 260, 12], [290, 214, 280, 12], [-60, 226, 300, 14], [220, 232, 320, 14]])
        zenithHazeBank(p, x, y, len, th);
    p.r(0, 240, 512, h - 240, Z[1]);
    for (let y = 244; y < h; y += 18) {
        p.dith(0, y, 512, 2, Z[0], y);
        p.r(0, y + 2, 512, Math.min(16, h - y - 2), Z[0]);
    }
}
// Lattice mast rising from the deck: lit/shaded rails, X bracing and a powered beacon cap.
function zenithMast(q, x, top, base) {
    const R = ZENITH_MID;
    q.vl(x, top, base - top, R[2]);
    q.vl(x + 6, top, base - top, R[0]);
    for (let y = top + 4; y < base; y += 8) {
        q.hl(x + 1, y, 5, R[1]);
        for (let t = 1; t < 6; t++) {
            q.px(x + t, y + t, R[1]);
            if (y + t < base)
                q.px(x + 6 - t, y + t, R[0]);
        }
    }
    q.r(x - 1, top - 3, 9, 3, R[1]);
    q.hl(x - 1, top - 3, 9, R[3]);
    q.vl(x + 3, top - 9, 6, R[2]);
    q.px(x + 3, top - 10, ZENITH_PORT[1]);
}
// Viaduct deck: lit edge, seamed fascia and a dark under-lip; a rail reads as a distant walkway.
function zenithDeck(q, y) {
    const R = ZENITH_MID;
    q.hl(0, y - 8, 512, R[1]);
    for (let x = 0; x < 512; x += 12)
        q.vl(x, y - 8, 8, R[1]);
    q.hl(0, y, 512, R[2]);
    q.r(0, y + 1, 512, 2, R[1]);
    q.hl(0, y + 2, 512, R[2]);
    q.r(0, y + 3, 512, 5, R[1]);
    q.hl(0, y + 8, 512, R[0]);
    for (let x = 0; x < 512; x += 16) {
        q.vl(x, y + 3, 5, R[0]);
        q.px(x + 3, y + 5, R[2]);
    }
}
// Warren girder under the deck: chords plus alternating diagonals; gaps stay transparent.
function zenithGirder(q, y, d) {
    const R = ZENITH_MID;
    q.r(0, y, 512, 2, R[1]);
    q.hl(0, y + d - 2, 512, R[2]);
    q.hl(0, y + d - 1, 512, R[0]);
    for (let x = 0; x < 512; x += d * 2) {
        q.r(x, y + 2, 2, d - 4, R[1]);
        q.vl(x, y + 2, d - 4, R[2]);
        for (let t = 0; t < d - 4; t++) {
            q.r(x + 2 + t, y + 2 + t, 2, 1, R[2]);
            q.r(x + 2 * d - t - 2, y + 2 + t, 2, 1, R[0]);
        }
    }
}
// Pier from girder to strip bottom with clamp bands and a sparse indicator.
function zenithPier(q, x, y0, h, lamp) {
    const R = ZENITH_MID;
    q.r(x, y0, 10, h - y0, R[1]);
    q.vl(x, y0, h - y0, R[2]);
    q.vl(x + 9, y0, h - y0, R[0]);
    for (let y = y0 + 12; y < h; y += 24) {
        q.r(x - 2, y, 14, 2, R[2]);
        q.r(x - 2, y + 2, 14, 2, R[0]);
    }
    if (lamp) {
        q.r(x + 3, y0 + 30, 4, 3, ZENITH_PORT[0]);
        q.r(x + 4, y0 + 30, 2, 1, ZENITH_PORT[1]);
    }
}
// Pressure tank housing: vertical ramp columns, banded courses and a stepped crown.
function zenithTank(q, x, top, w, base) {
    const R = ZENITH_MID, cols = [0, 2, 3, 2, 2, 1, 1, 1, 1, 0, 0];
    for (let i = 0; i < w; i++)
        q.vl(x + i, top, base - top, R[cols[Math.floor(i * cols.length / w)]]);
    q.r(x + 4, top - 4, w - 8, 4, R[1]);
    q.hl(x + 4, top - 4, w - 8, R[3]);
    q.r(x + w / 2 - 6, top - 8, 12, 4, R[2]);
    q.hl(x + w / 2 - 6, top - 8, 12, R[3]);
    for (let y = top + 10; y < base; y += 14) {
        q.hl(x, y, w, R[0]);
        q.hl(x + 2, y + 1, w - 6, R[2]);
    }
    q.r(x + 8, top + 18, 4, 3, ZENITH_PORT[0]);
    q.r(x + 9, top + 18, 2, 1, ZENITH_PORT[1]);
}
// Low pump house with louvres between the pylons.
function zenithPumpHouse(q, x, w, base) {
    const R = ZENITH_MID, top = base - 26;
    q.r(x, top, w, 26, R[1]);
    q.hl(x, top, w, R[3]);
    q.vl(x, top, 26, R[2]);
    q.vl(x + w - 1, top, 26, R[0]);
    for (let y = top + 6; y < base - 4; y += 4)
        q.hl(x + 6, y, w - 24, R[0]);
    q.r(x + w - 14, top + 6, 8, 14, R[0]);
    q.vl(x + w - 14, top + 6, 14, R[2]);
}
function zenithMid(p, h) {
    const R = ZENITH_MID, q = zenithWrap(p), deck = 176;
    zenithMast(q, 250, 26, deck - 8);
    zenithMast(q, 458, 58, deck - 8);
    // Lower service level: piers under the pylon legs and tank, a catwalk and hanging conduits.
    const piers = [37, 74, 178, 226, 309, 346, 430, 476];
    for (const [i, x] of piers.entries())
        zenithPier(q, x, deck + 30, h, i % 3 === 1);
    for (const [x0, x1] of [[84, 178], [236, 309], [356, 430]]) {
        q.hl(x0, deck + 74, x1 - x0, R[2]);
        q.r(x0, deck + 75, x1 - x0, 2, R[1]);
        q.hl(x0, deck + 77, x1 - x0, R[0]);
        for (let x = x0 + 4; x < x1; x += 10)
            q.vl(x, deck + 67, 7, R[1]);
        q.hl(x0, deck + 66, x1 - x0, R[1]);
    }
    zenithGirder(q, deck + 9, 21);
    zenithDeck(q, deck);
    zenithTank(q, 172, 126, 56, deck);
    zenithPumpHouse(q, 390, 62, deck);
    for (const x of [24, 296])
        zenithBackdropStamp(p, 2, [x, deck - 58]);
    // Conduit run from the east pylon into the pump house.
    q.r(358, 150, 34, 4, R[1]);
    q.hl(358, 150, 34, R[2]);
    q.hl(358, 153, 34, R[0]);
}
