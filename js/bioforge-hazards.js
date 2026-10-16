'use strict';
// ===== OVERGROWN BIOFORGE hazard skins (stage `nature`) =====
// Snapper (strike, trigger), bramble (material), spore updraft (force) and fungus cap (bounce): art only. world-art.ts calls these from
// its four hook functions once per record per frame; nothing here advances state, and nothing draws while the record is offscreen.
// Palette: v3 leaf greens for plants, copper/gold for teeth, tips, buds and embers (amber means danger), earth for dark interiors.
const bioforgePx = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const bioforgeAnchors = new WeakMap();
function bioforgeSnapperAnchor(L, g) {
    const known = bioforgeAnchors.get(g);
    if (known)
        return known;
    const [x, y, w, h] = g.rect, c0 = x >> 4, c1 = (x + w) >> 4, r0 = y >> 4, r1 = (y + h) >> 4;
    const rowsL = [], rowsR = [], below = [], above = [];
    for (let c = c0; c < c1; c++) {
        below.push(isSolidT(tileAt2(L, c, r1)));
        above.push(isSolidT(tileAt2(L, c, r0 - 1)));
    }
    for (let r = r0; r < r1; r++) {
        rowsL.push(isSolidT(tileAt2(L, c0 - 1, r)));
        rowsR.push(isSolidT(tileAt2(L, c1, r)));
    }
    const frac = (a) => a.filter(Boolean).length / Math.max(1, a.length);
    const fl = frac(below), ce = frac(above), wl = frac(rowsL), wr = frac(rowsR);
    let side, stem;
    const mean = (a, len) => { const s = a.map((v, i) => v ? i : -1).filter(i => i >= 0); return s.length ? (s.reduce((p, q) => p + q, 0) / s.length + 0.5) * 16 : len / 2; };
    if (w > h && Math.max(wl, wr) >= 0.99) {
        side = wl >= wr ? 'left' : 'right';
        stem = mean(side === 'left' ? rowsL : rowsR, h);
    }
    else if (ce > 0 && ce >= fl) {
        side = 'ceiling';
        stem = mean(above, w);
    }
    else {
        side = 'floor';
        stem = mean(below, w);
    }
    const range = side === 'left' || side === 'right' ? h : w;
    const a = { side, stem: Math.max(4, Math.min(range - 5, Math.round(stem))) };
    bioforgeAnchors.set(g, a);
    return a;
}
// A 1 px outline in the given colour around everything opaque, drawn only into transparent pixels inside the canvas.
function bioforgeOutline(c, col) {
    const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, w = c.width, h = c.height, hit = [];
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++)
            if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)))
                hit.push(x, y);
    g.fillStyle = col;
    for (let i = 0; i < hit.length; i += 2)
        g.fillRect(hit[i], hit[i + 1], 1, 1);
    return c;
}
// The pod's stalk and leaf nubs, shared by every frame so the plant never changes under the opening jaws: a 3 px curved stalk from the
// pod base (row y0) bending to the root at `stem`, and two leaf nubs low on it.
function bioforgePodStalk(p, Wc, Lc, stem, hx, y0) {
    const l = BIOFORGE_LEAF;
    for (let y = y0; y < Lc; y++) {
        const t = (y - y0) / Math.max(1, Lc - 1 - y0), cx = Math.round(hx + (stem - hx) * t * t);
        p.px(cx - 1, y, l[2]);
        p.px(cx, y, l[1]);
        p.px(cx + 1, y, l[0]);
    }
    for (let i = 0; i < 2; i++)
        bioforgeLeafAt((x, y, c) => { if (x >= 0 && y >= 0 && x < Wc && y < Lc)
            p.px(x, y, c); }, l, Math.round(hx + (stem - hx) * 0.6), Lc - 3, i ? 0.5 : Math.PI - 0.5, 6, 1.8, i ? 1 : -1);
}
// Teardrop half-width at `u` (0 at the tip, 1 at the base): widest at 62% of the height, a point at the top.
const bioforgePodHalf = (W, u) => W / 2 * Math.pow(Math.sin(Math.PI * Math.pow(Math.max(0, Math.min(1, u)), 0.72)), 0.8) + (u > 0.9 ? 0.6 : 0);
// The closed pod (armed and rest): a curved stalk with leaf nubs carrying a teardrop bulb, lit on the left, shaded on the right, with
// a seam down the middle where the jaws meet and ribs either side; a copper thorn tip. Armed stands upright and fuller; rest droops smaller.
function bioforgePodCanon(Wc, Lc, stem, rest) {
    const b = BIOFORGE_BRONZE, l = BIOFORGE_LEAF, hx = Math.round((Wc - 1) / 2), podH = Math.max(10, Math.round((Lc - 4) * (rest ? 0.5 : 0.7))), podW = Math.max(6, Math.min(Wc - 4, Math.round(podH * (rest ? 0.62 : 0.7)))), top = Lc - 6 - podH;
    return bioforgeOutline(paint(Wc, Lc, p => {
        bioforgePodStalk(p, Wc, Lc, stem, hx, top + podH - 2);
        for (let y = 0; y < podH; y++) {
            const half = bioforgePodHalf(podW, y / (podH - 1)), x0 = Math.round(hx - half), x1 = Math.round(hx + half);
            for (let x = x0; x <= x1; x++) {
                const f = (x - x0) / Math.max(1, x1 - x0), rib = (x - hx) % 3 === 0 && Math.abs(x - hx) > 1;
                p.px(x, top + y, x === hx ? l[0] : f < 0.25 ? l[3] : f < 0.6 ? (rib ? l[1] : l[2]) : f < 0.85 ? l[1] : l[0]);
            }
        }
        p.px(hx, top, rest ? b[2] : b[4]);
        p.px(hx, top + 1, rest ? b[1] : b[3]);
        p.px(hx - Math.round(podW * 0.25), top + Math.round(podH * 0.45), l[3]);
        p.px(hx - Math.round(podW * 0.25), top + Math.round(podH * 0.45) + 1, l[3]);
    }, null), l[0]);
}
// Canonical plant, root at the bottom edge: Wc wide, Lc long (up = away from the root). state armed|rest|tell|active; k is the tell step
// 0..9 or the active frame 0..2; glow lights the lure.
// Tell and bite frames are the armed pod split along its seam into two valves hinged at the pod base, on the same stalk and leaf nubs.
// Through the tell the seam cracks gold, then the valves swing apart showing copper lips, pale gold teeth and a dark throat with an
// amber lure on a stamen; the pod also stretches a little. The bite lunges to the whole rect: wide open, half shut, then shut with the
// teeth interlocking down the seam.
function bioforgeSnapperCanon(Wc, Lc, stem, state, k, glow) {
    const b = BIOFORGE_BRONZE, l = BIOFORGE_LEAF;
    if (state === 'armed' || state === 'rest')
        return bioforgePodCanon(Wc, Lc, stem, state === 'rest');
    const hx = Math.round((Wc - 1) / 2), podH = Math.max(10, Math.round((Lc - 4) * 0.7)), podW0 = Math.max(6, Math.min(Wc - 4, Math.round(podH * 0.7))), hy = Lc - 7;
    const bite = state === 'active', s = bite ? 1 : k / 9;
    // Opening valves turn toward the viewer, so they foreshorten (narrow) as they spread; that lets them swing wider inside the rect.
    const ease = 1 - Math.pow(1 - s, 2), len = bite ? hy - 1 : (podH - 1) * (1 + 0.14 * s);
    const podW = bite ? (Wc - 4) * (k === 0 ? 0.6 : k === 1 ? 0.8 : 1) : podW0 * (1 - 0.38 * ease);
    // Widest spread at which both valves stay a pixel inside the canvas.
    const fits = (th) => {
        for (let t = 0; t <= len; t += 0.5) {
            const h = bioforgePodHalf(podW, 1 - t / len);
            if (t * Math.sin(th) + h * Math.cos(th) > hx - 1 || hy - (t * Math.cos(th) - h * Math.sin(th)) < 1)
                return false;
        }
        return true;
    };
    let thMax = 0;
    while (thMax < 0.6 && fits(thMax + 0.02))
        thMax += 0.02;
    const theta = bite ? (k === 0 ? thMax : k === 1 ? thMax * 0.5 : 0) : k === 0 ? 0 : thMax * (1 - Math.pow(1 - (k - 1) / 8, 2));
    const sinT = Math.sin(theta), cosT = Math.cos(theta), shut = bite && k === 2, open = theta > 0.03, period = bite ? 5 : 4;
    // Pixel (rx right, ry up from the hinge) in valve sv (-1 left, +1 right): t along the valve from the hinge, perp outward from its seam.
    const valve = (rx, ry, sv) => {
        const t = rx * sv * sinT + ry * cosT, perp = rx * sv * cosT - ry * sinT;
        if (t < -0.5 || t > len)
            return null;
        const half = bioforgePodHalf(podW, 1 - t / len), fr = ((t / period + (sv > 0 ? 0.5 : 0)) % 1 + 1) % 1;
        const room = shut ? 3.6 : open ? Math.max(0, t * sinT - 0.6) : 0, tooth = t > 3 && t < len - 3 ? Math.min(shut ? 3.6 : 2.6, room) * (1 - Math.abs(2 * fr - 1)) : 0;
        return { t, perp, half, tooth };
    };
    return bioforgeOutline(paint(Wc, Lc, p => {
        bioforgePodStalk(p, Wc, Lc, stem, hx, hy - 1);
        for (let y = 0; y <= hy + 1; y++)
            for (let x = 0; x < Wc; x++) {
                const rx = x - hx, ry = hy - y, both = [valve(rx, ry, -1), valve(rx, ry, 1)];
                let c = null;
                for (let i = 0; i < 2 && !c; i++) { // teeth win over either body so shut jaws interlock
                    const q = both[i];
                    if (!q || q.tooth <= 0 || q.perp >= 0.5 || q.perp < 0.5 - q.tooth)
                        continue;
                    c = q.perp < 1.5 - q.tooth ? b[5] : i ? b[3] : b[4];
                }
                for (let i = 0; i < 2 && !c; i++) {
                    const q = both[i], sv = i ? 1 : -1;
                    if (!q || q.perp < (open || shut ? 0.5 : -0.5) || q.perp > q.half)
                        continue;
                    const u = 1 - q.t / len, f = sv < 0 ? 0.5 - 0.5 * q.perp / Math.max(1, q.half) : 0.5 + 0.5 * q.perp / Math.max(1, q.half);
                    if (q.t > len - 2.2 && q.perp < 1.6)
                        c = q.t > len - 1.2 ? b[4] : b[3]; // a copper thorn tip on each valve
                    else if (q.perp < 0.5)
                        c = k === 0 && !bite && q.t > 3 && q.t < len - 3 ? ((Math.round(q.t) & 1) ? b[4] : b[2]) : l[0]; // seam: cracks gold on the first tell step
                    else if (q.perp < 1.5 && (open || shut))
                        c = sv < 0 ? b[3] : b[2]; // copper lip of the opened valve
                    else if (Math.round(q.perp) % 3 === 0 && q.perp > 1.5 && f > 0.25 && f < 0.6)
                        c = l[1];
                    else
                        c = f < 0.25 ? l[3] : f < 0.6 ? l[2] : f < 0.85 ? l[1] : l[0];
                    if (sv < 0 && u > 0.4 && u < 0.52 && Math.abs(q.perp - q.half * 0.5) < 0.6)
                        c = l[3];
                }
                if (!c && open && ry >= 0) { // throat between the valves, gums along its sides and floor
                    const side = Math.abs(rx) * cosT - ry * sinT;
                    if (ry <= len * 0.82 * cosT && side < 0.5)
                        c = side > -1 || ry < 3 ? b[1] : b[0];
                }
                if (c)
                    p.px(x, y, c);
            }
        if (open && !shut) { // the lure: a stamen up the throat carrying an amber bulb that pulses with the glow
            const top = Math.round(Math.min(len * 0.55 * cosT, len * 0.82 * cosT - 3));
            for (let ry = 1; ry < top; ry++)
                p.px(hx, hy - ry, b[2]);
            if (top >= 4) {
                const by = hy - top;
                p.r(hx - 1, by - 1, 3, 3, glow ? b[4] : b[3]);
                p.px(hx - 1, by - 1, glow ? b[5] : b[4]);
                p.px(hx + 1, by + 1, b[2]);
                if (top >= 8) {
                    const sy = hy - Math.round(top * 0.45);
                    p.px(hx - 1, sy, glow ? b[4] : b[3]);
                    p.px(hx + 1, sy + 1, glow ? b[4] : b[3]);
                }
            }
        }
    }, null), l[0]);
}
// Orient the canonical plant to its anchor: floor as drawn, ceiling flipped, walls transposed so the lit left edge stays on top.
function bioforgeSnapperSprite(w, h, a, state, k, glow) {
    const key = `snapper:${w}:${h}:${a.side}:${a.stem}:${state}:${k}:${glow}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const wall = a.side === 'left' || a.side === 'right', Wc = wall ? h : w, Lc = wall ? w : h, canon = bioforgeSnapperCanon(Wc, Lc, a.stem, state, k, glow);
    if (a.side === 'floor')
        return WORLD_ART_CACHE[key] = mkSpr(canon, 0, 0);
    const c = makeCanvas(w, h), g = c.getContext('2d');
    if (a.side === 'ceiling')
        g.setTransform(1, 0, 0, -1, 0, h);
    else if (a.side === 'left')
        g.setTransform(0, 1, -1, 0, Lc, 0);
    else
        g.setTransform(0, 1, 1, 0, 0, 0);
    g.drawImage(canon, 0, 0);
    return WORLD_ART_CACHE[key] = mkSpr(c, 0, 0);
}
function bioforgeDrawSnapper(L, g) {
    const r = g.rect;
    if (!worldOnScreen(r))
        return;
    const a = bioforgeSnapperAnchor(L, g), st = g.state === 'tell' || g.state === 'active' || g.state === 'rest' ? g.state : 'armed', t = g.snapT || 0;
    let k = 0, glow = false, jx = 0, jy = 0;
    if (st === 'tell') {
        k = Math.min(9, Math.floor(t * 10 / 12));
        glow = ((G.t >> 1) & 1) === 1;
        const j = t >= 6 ? ((G.t & 1) ? 1 : -1) : 0, wall = a.side === 'left' || a.side === 'right';
        if (wall)
            jy = j;
        else
            jx = j; // the rattle shakes the pod across its length axis
    }
    else if (st === 'active') {
        k = t < 3 ? 0 : t < 6 ? 1 : 2;
        glow = true;
    }
    const x = Math.round(r[0] - G.camx), y = Math.round(r[1] - G.camy);
    drawSpr(bioforgeSnapperSprite(r[2], r[3], a, st, k, glow), x + jx, y + jy);
    // Corner brackets mark the bite rect: they blink through the last third of the tell and stay lit while it bites.
    if (st === 'active' || (st === 'tell' && t >= 10 && ((G.t >> 1) & 1))) {
        const c = st === 'active' ? BIOFORGE_BRONZE[5] : BIOFORGE_BRONZE[4];
        for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + r[2] - 1, y, -1, 1], [x, y + r[3] - 1, 1, -1], [x + r[2] - 1, y + r[3] - 1, -1, -1]]) {
            bioforgePx(cx, cy, c, 1, 1);
            bioforgePx(cx + dx, cy, c, 1, 1);
            bioforgePx(cx + 2 * dx, cy, c, 1, 1);
            bioforgePx(cx, cy + dy, c, 1, 1);
            bioforgePx(cx, cy + 2 * dy, c, 1, 1);
        }
    }
}
// ---- Bramble: a dense thorny vine cell ----
// 16x16 cells of crossing green canes and woody vines with copper thorns, continuous between vertically stacked cells. Cells
// next to a removed cell fray: ragged cut ends with pale fibres. Burning cells blacken and glow with ember flames.
function bioforgeBrambleCell(variant, burn, fray) {
    const key = `bramble:${variant}:${burn}:${fray}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const b = BIOFORGE_BRONZE, l = BIOFORGE_LEAF;
    return WORLD_ART_CACHE[key] = mkSpr(paint(16, 16, p => {
        const char = burn > 0;
        p.r(0, 0, 16, 16, char ? b[0] : l[0]);
        for (let x = 0; x < 16; x++) { // two crossing canes and a woody vine, each 3 px thick: lit top, mid, shaded foot
            for (const [phase, wood] of [[variant * 2.1, false], [variant * 2.1 + 3.14, false]]) {
                const y = Math.round(8 + 5 * Math.sin((x + phase * 3) * 0.5));
                p.px(x, y - 1, char ? b[1] : wood ? b[2] : l[3]);
                p.px(x, y, char ? b[0] : l[2]);
                p.px(x, y + 1, char ? b[0] : l[1]);
            }
        }
        for (let y = 0; y < 16; y++) { // a woody vine winding down the cell, matching on the next cell
            const x = Math.round(7 + 2.4 * Math.sin(y * 0.55 + variant));
            p.px(x - 1, y, char ? b[1] : b[2]);
            p.px(x, y, char ? b[0] : b[1]);
            p.px(x + 1, y, b[0]);
        }
        for (const [tx, ty, d] of [[2, 3, -1], [12, 5, 1], [4, 12, 1], [13, 12, -1], [8, 1, 1]]) { // thorns: 2 px spikes with pale tips
            p.px(tx, ty, char ? b[1] : b[2]);
            p.px(tx + d, ty - 1, char ? b[1] : b[3]);
            p.px(tx + 2 * d, ty - 2, char ? b[2] : b[5]);
        }
        if (burn > 0) { // embers along the canes and flame tongues licking up
            for (const [ex, ey] of [[2, 6], [6, 9], [10, 7], [13, 10], [4, 13], [9, 12]])
                p.px(ex + (burn & 1), ey, burn > 1 ? b[4] : b[3]);
            for (const [fx, fh] of [[3, 7], [8, 9], [12, 6]])
                for (let i = 0; i < fh; i++) {
                    const w = i < fh * 0.5 ? 3 : i < fh * 0.8 ? 2 : 1, y = 10 - i + (burn & 1 ? 0 : 1);
                    p.r(fx - (w >> 1), y, w, 1, i > fh * 0.75 ? b[5] : i > fh * 0.4 ? b[4] : b[3]);
                }
        }
        // frayed ends where the neighbour is gone: broken rows, loose pale fibres
        for (let i = 0; i < 16; i++) {
            const jag = (n) => hash2(i + variant * 16, n) < 0.45;
            if (fray & 1 && jag(1)) {
                p.g.clearRect(i, 0, 1, 1 + (jag(5) ? 1 : 0));
                if (i % 4 === 1)
                    p.px(i, 2, b[4]);
            }
            if (fray & 2 && jag(2)) {
                p.g.clearRect(i, 15 - (jag(6) ? 1 : 0), 1, 1 + (jag(6) ? 1 : 0));
                if (i % 4 === 3)
                    p.px(i, 13, b[4]);
            }
            if (fray & 4 && jag(3)) {
                p.g.clearRect(0, i, 1 + (jag(7) ? 1 : 0), 1);
                if (i % 4 === 2)
                    p.px(2, i, b[4]);
            }
            if (fray & 8 && jag(4)) {
                p.g.clearRect(15 - (jag(8) ? 1 : 0), i, 1 + (jag(8) ? 1 : 0), 1);
                if (i % 4 === 0)
                    p.px(13, i, b[4]);
            }
        }
    }, null), 0, 0);
}
function bioforgeDrawBramble(L, m) {
    for (let cy = m.rect[1]; cy < m.rect[1] + m.rect[3]; cy++)
        for (let cx = m.rect[0]; cx < m.rect[0] + m.rect[2]; cx++) {
            if (brambleGone(m, cx, cy) || !worldOnScreen([cx * 16, cy * 16, 16, 16]))
                continue;
            const fire = (L.brambleBurn || []).find(q => q.col === cx && q.row === cy);
            const burn = fire ? 1 + ((G.t >> 1) & 1) : 0, gone = (c, r) => c >= m.rect[0] && c < m.rect[0] + m.rect[2] && r >= m.rect[1] && r < m.rect[1] + m.rect[3] && brambleGone(m, c, r);
            const fray = (gone(cx, cy - 1) ? 1 : 0) | (gone(cx, cy + 1) ? 2 : 0) | (gone(cx - 1, cy) ? 4 : 0) | (gone(cx + 1, cy) ? 8 : 0);
            drawW(bioforgeBrambleCell((cy + cx) & 3, burn, fray), cx * 16, cy * 16);
        }
}
// Debris from a removed bramble or brittle cell: vine segments with a pale cut end, or an earth clod.
function bioforgeChunk(size, v) {
    const b = BIOFORGE_BRONZE, l = BIOFORGE_LEAF, E = BIOFORGE_EARTH;
    return mkSpr(paint(size, size, p => {
        if (v & 1) { // earth clod: lit top-left, shaded foot
            p.r(1, 1, size - 2, size - 2, E.m);
            p.hl(1, 1, size - 2, E.h);
            p.vl(1, 1, size - 2, E.h);
            p.hl(1, size - 2, size - 2, E.d);
            p.vl(size - 2, 2, size - 3, E.d);
            p.g.clearRect(0, 0, 1, 1);
            p.g.clearRect(size - 1, size - 1, 1, 1);
            p.px(3, 3, E.l);
        }
        else { // vine segment: a bent cane with a cut end
            for (let i = 1; i < size - 1; i++) {
                const y = 2 + Math.round((size - 5) * i / size) + (i & 2 ? 1 : 0);
                p.px(i, y, l[3]);
                p.px(i, y + 1, l[2]);
                p.px(i, y + 2, l[1]);
            }
            p.px(1, 2, b[5]);
            p.px(1, 3, b[4]);
            p.px(size - 3, size - 2, b[3]);
        }
    }, null), size >> 1, size >> 1);
}
// ---- Spore updraft: puffballs at the foot, drifting spores, a dense column ----
const bioforgePuffCache = {};
function bioforgePuffball(r, swell, leak) {
    const key = `${r}:${swell}:${leak}`;
    if (bioforgePuffCache[key])
        return bioforgePuffCache[key];
    const f = BIOFORGE_FRAME, rr = r + swell, size = rr * 2 + 3;
    return bioforgePuffCache[key] = paint(size, size + 5, p => {
        const cx = rr + 1, cy = rr + 1;
        p.r(cx - 1, cy + rr - 1, 3, 5, f[1]);
        p.px(cx - 1, cy + rr - 1, f[2]); // stalk
        for (let y = -rr; y <= rr; y++)
            for (let x = -rr; x <= rr; x++) {
                const d = Math.sqrt(x * x + y * y);
                if (d > rr + 0.3)
                    continue;
                const lit = (-x - y) / (rr * 1.4);
                p.px(cx + x, cy + y, d > rr - 0.9 ? f[1] : lit > 0.45 ? f[4] : lit > 0.1 ? f[3] : lit > -0.35 ? f[2] : f[1]);
            }
        for (const [dx, dy] of [[1, 1], [-2, 2], [2, -1]])
            if (Math.abs(dx) < rr - 1 && Math.abs(dy) < rr - 1)
                p.px(cx + dx, cy + dy, f[0]); // pores
        if (leak) {
            p.px(cx - 1, cy - rr, f[0]);
            p.px(cx, cy - rr, f[0]);
            p.px(cx - 1, cy - rr - 1, f[4]);
        }
    }, null);
}
function bioforgeDrawSpore(g, age) {
    const r = g.rect;
    if (!worldOnScreen(r))
        return;
    const L = G.level, state = worldGimmickState(g, age), on = state === 'active', warn = state === 'warning';
    const x = Math.round(r[0] - G.camx), y = Math.round(r[1] - G.camy), w = r[2], h = r[3], foot = y + h;
    const f = BIOFORGE_FRAME, l = BIOFORGE_LEAF;
    const grounded = isSolidT(tileAt2(L, r[0] >> 4, (r[1] + h) >> 4)) || isSolidT(tileAt2(L, (r[0] + w - 1) >> 4, (r[1] + h) >> 4));
    const t = worldCycle(g, age);
    // Puffballs along the foot (or hanging in the roof of an open shaft): they swell through the warning and leak while it blows.
    const n = Math.max(1, Math.floor(w / 14)), swell = on ? 1 : warn ? Math.min(2, Math.floor(t / 15)) : 0;
    for (let i = 0; i < n; i++) {
        const rad = 3 + ((i * 7 + (r[0] >> 4)) % 3 === 0 ? 1 : 0), px = x + Math.round((i + 0.5) * w / n) - rad - swell - 1;
        const c = bioforgePuffball(rad, swell, on || (warn && t > 22));
        if (grounded)
            ctx.drawImage(c, px, foot - c.height + 1);
        else {
            ctx.save();
            ctx.translate(0, y + c.height - 1);
            ctx.scale(1, -1);
            ctx.drawImage(c, px, 0);
            ctx.restore();
        }
    }
    if (!on && !warn)
        return;
    const rise = Math.max(12, h - 6), dots = on ? Math.round(w * h / 70) : Math.max(3, Math.round(w * h / 400));
    if (on)
        for (const sxn of [0.18, 0.5, 0.82]) { // drift lines: dashes of paler air sliding up three lanes
            const lx = x + Math.round(w * sxn);
            for (let yy = 0; yy < rise; yy += 11) {
                const sy = grounded ? foot - 8 - ((yy + age * 1.2) % rise) : y + 6 + ((yy + age * 1.2) % rise);
                bioforgePx(Math.round(lx + Math.sin(sy * 0.1 + sxn * 9) * 2), Math.round(sy), f[2], 1, 4);
            }
        }
    for (let i = 0; i < dots; i++) { // spores drift up the column; while blowing the column is dense, while warning only a few leak
        const speed = on ? 1.4 + (i % 3) * 0.3 : 0.5, up = Math.floor((age * speed + i * 19) % rise), sway = Math.round(Math.sin(age * 0.07 + i * 1.9) * 2);
        const sx = x + 2 + Math.floor((w - 5) * (((i * 37) % 11) / 10)) + sway;
        const sy = grounded ? foot - 8 - up : y + 8 + up * 0.5;
        const big = i % 3 === 0;
        bioforgePx(sx, sy, big ? f[4] : l[3], big ? 2 : 1, big ? 2 : 1);
        if (on && i % 3 === 1)
            bioforgePx(sx + 1, sy + 3, f[3]);
    }
    // The crown funnel hangs open over the atrium: spores fall out of its mouth and drift to the floor.
    if (!grounded)
        for (let i = 0; i < 5; i++) {
            const fall = Math.floor((age * 0.8 + i * 33) % 150), sx = x + 8 + ((i * 29) % (w - 16)) - (fall >> 4) + Math.round(Math.sin(age * 0.05 + i) * 2);
            bioforgePx(sx, foot + fall, i & 1 ? f[4] : l[3]);
        }
}
// ---- Fungus cap: a spotted copper cap on a pale stalk ----
// The pad cells are ordinary solid terrain; the cap covers them with its flat-crowned dome as the walkable top. squash 0..3 flattens
// the dome for the launch frames.
function bioforgeFungusSprite(w, squash) {
    const key = `fungus:${w}:${squash}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const b = BIOFORGE_BRONZE, l = BIOFORGE_LEAF, top = squash, capH = 10 - squash;
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, 16, p => {
        const cx = (w - 1) / 2;
        // moss mound hiding the pad cells: a rounded green bump with a lit top-left and dark foot, roots at its edges
        for (let y = 11; y < 16; y++) {
            const half = Math.round((w / 2) * [0.5, 0.72, 0.88, 0.97, 1][y - 11]), x0 = Math.round(cx - half + 0.5), x1 = Math.round(cx + half - 0.5);
            for (let x = x0; x <= x1; x++)
                p.px(x, y, y === 11 ? l[3] : y === 15 ? l[0] : x - x0 < 2 ? l[2] : x1 - x < 3 ? l[0] : l[1]);
        }
        for (const dx of [-9, 4, 10])
            p.px(Math.round(cx + dx), 14, b[1]);
        // stalk: pale bone, lit left, shaded right, between cap and mound
        for (let y = top + capH; y < 12; y++)
            for (let i = 0; i < 12; i++)
                p.px(Math.round(cx - 6 + i), y, i < 2 ? b[5] : i < 8 ? b[4] : i < 11 ? b[3] : b[2]);
        // cap: a flat-crowned dome (so Giga stands on a broad top), rust body, lit top-left, shaded gills below the rim
        for (let y = 0; y < capH; y++) {
            const e = (capH - 1 - y) / (capH + 0.5), half = Math.round((w / 2 - 0.5) * Math.sqrt(Math.max(0, 1 - e * e * e))) + (squash ? 1 : 0), x0 = Math.round(cx - half), x1 = Math.round(cx + half);
            for (let x = x0; x <= x1; x++) {
                const lit = (x - x0) / Math.max(1, x1 - x0);
                p.px(x, top + y, y === 0 ? (lit < 0.5 ? b[5] : b[4]) : y === 1 ? (lit < 0.6 ? b[4] : b[3]) : y >= capH - 2 ? (y === capH - 1 ? b[0] : b[1]) : x === x0 || x === x1 ? b[1] : lit < 0.3 ? b[3] : lit < 0.75 ? b[2] : b[1]);
            }
        }
        for (const [sx, sy, sw2] of [[0.2, 3, 4], [0.5, 2, 5], [0.75, 4, 4], [0.38, 6, 3]]) { // cream spots with a shaded lower edge
            const x = Math.round(cx - w / 2 + 1 + sx * (w - 2));
            if (sy + 2 >= capH - 1)
                continue;
            p.r(x, top + sy, sw2, 2, b[5]);
            p.hl(x + 1, top + sy + 2, sw2 - 2, b[4]);
        }
    }, null), 0, 0);
}
function bioforgeDrawFungus(g, age) {
    const r = g.rect;
    if (!worldOnScreen(r))
        return;
    const sq = ventCompress(g), x = Math.round(r[0] - G.camx), y = Math.round(r[1] - G.camy), w = r[2];
    drawSpr(bioforgeFungusSprite(w, sq < 0 ? 0 : sq <= 1 ? 3 : 1), x, y);
    const f = BIOFORGE_FRAME, l = BIOFORGE_LEAF, d = g.launchAt === undefined ? 99 : G.t - g.launchAt;
    if (d >= 0 && d < 26)
        for (let i = 0; i < 9; i++) { // a puff of spores thrown up and out from the cap
            const dir = (i % 2 ? 1 : -1) * (1 + (i % 4) * 0.7), px = x + (w >> 1) + Math.round(dir * Math.sqrt(d) * 2.2), py = y - 2 - Math.round(d * (0.5 + (i % 3) * 0.25) - d * d * 0.012);
            if (d < 20 || i % 2)
                bioforgePx(px, py, i % 3 === 0 ? f[4] : l[3], i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
        }
    if (sq < 0 && ((age + (r[0] >> 4) * 23) % 160) < 40) { // an idle wisp now and then
        const k = (age + (r[0] >> 4) * 23) % 160;
        bioforgePx(x + (w >> 1) - 5 + ((k >> 3) & 7), y - 2 - (k >> 2), l[3]);
    }
}
