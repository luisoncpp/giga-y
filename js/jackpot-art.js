'use strict';
// ---------- Jackpot Orbit (theme gravity): terrain, spikes, sky and parallax (rules: docs/architecture/art-direction.md) ----------
// An orbital casino resort: burgundy lacquered hull panels between brass art-deco courses, polished brass nosing on every walkable
// top, chrome trusses as the safe-platform material and chrome spikes in roulette pockets. Outside, deep space over a dim Earth,
// a distant casino station, then strip towers and bulb-lit marquee pylons on the station deck. Light comes from the top-left.
// terrain: burgundy lacquer (shadows lean plum, highlights rose) and a darker tier for deep masses
const JACKPOT_LACQUER = { k: '#1a0812', d: '#3a0e22', b: '#521530', m: '#6c1e3a', l: '#8c2e4a', h: '#b44a62', s: '#e8909c' };
const JACKPOT_LACQUER_DEEP = { k: '#14060e', d: '#300b1c', b: '#441128', m: '#5a1932', l: '#742640', h: '#943a52', s: '#b44a62' };
// brass for the deco courses, studs and plates; the polished nosing on walkable tops uses the brighter gold ramp
const JACKPOT_BRASS = { k: '#1c0e06', d: '#4a2c0e', b: '#62400f', m: '#7a5418', l: '#a87a26', h: '#d0a440', s: '#f2d27a' };
const JACKPOT_BRASS_DEEP = { k: '#160b05', d: '#3e240b', b: '#52340d', m: '#664614', l: '#8a6420', h: '#a87a26', s: '#d0a440' };
const JACKPOT_GOLD = { k: '#2a1606', d: '#6a4212', m: '#a87020', l: '#d8a838', h: '#f4d470', s: '#fff4c8' };
// chrome: alternate-tile trusses (safe platforms), spike points and the boss shutter
const JACKPOT_CHROME = { k: '#0e1020', d: '#3a4058', b: '#525a78', m: '#717a98', l: '#a0a8c4', h: '#dce2f4' };
const JACKPOT_SPIKE = { k: '#141626', d: '#4a5068', m: '#7a829c', l: '#b0b8cc', h: '#e2e8f4', s: '#ffffff' };
const JACKPOT_POCKET = { red: '#8a1838', redD: '#560c22', blk: '#1c1626', blkD: '#100c18' };
// mechanic skins (world-art.ts): the bumper crimson, roulette felt and the hologram ramp of the cards and wheel lights
const JACKPOT_BUMPER = { k: '#2a0614', d: '#701430', m: '#b0203e', l: '#d8385a', h: '#ff7a92', s: '#fff0f2' };
const JACKPOT_FELT = { k: '#06190f', d: '#0c2c1a', m: '#124026', l: '#1a5634', h: '#2a7448' };
const JACKPOT_HOLO = {
    k: '#0b0a1c', navy: '#1a1840', navyL: '#2e2a66', ink: '#14123a', cyan: '#58e6ff', cyanL: '#d4faff', cyanD: '#1f7c9c', scan: '#b4e8f6', edge: '#9cc8e0',
    mag: '#ff4fd0', magL: '#ffc4f0', magD: '#8a2a78',
};
const JACKPOT_RIG = { k: '#0c0c1a', d: '#262840', b: '#323652', m: '#444a68', l: '#646c8c', h: '#9aa2c0', s: '#d8def0', haz: '#d8a020', hazD: '#7a5410', lamp: '#ffca78', lampH: '#fff4c8' };
SHUTTER_RAMPS.gravity = JACKPOT_RIG;
// sky: black-navy zenith to a violet-indigo floor (screen-fixed, dithered bands)
const JACKPOT_SKY = ['#05040c', '#070611', '#090816', '#0c0a1c', '#100d22', '#140f29', '#191230', '#1e1537', '#24183e', '#2b1b45'];
const JACKPOT_STAR = ['#2a2848', '#4a4878', '#9a98c8'];
// far: a dim Earth (ocean, cloud streaks, dark land) under an atmosphere rim, and a distant casino station in a 3-shade ramp
const JACKPOT_EARTH = { haze: '#18204a', rim: '#3e5a96', o3: '#1e3466', o2: '#182a56', o1: '#13224a', o0: '#0f1a3c', cloud: '#2e416e', cloudL: '#465c8e', land: '#16262e', landL: '#203632' };
const JACKPOT_FAR = { k: '#0a0818', body: '#120e24', face: '#18132e', lit: '#221a3c', rim: '#3a2c60', win: '#5e4a2c', neonM: '#6a2660', neonC: '#22566e' };
// mid: strip towers, marquee pylons and the station deck; neon and bulbs stay small and below playfield brightness
const JACKPOT_MID = ['#08060f', '#0e0b19', '#151124', '#1d1830', '#27203e', '#352a50'];
const JACKPOT_MID_LIGHT = { win: '#5a4626', winL: '#7e6434', mag: '#8a2e7c', magD: '#4e1a48', cyan: '#2a7690', cyanD: '#164456', bulb: '#c8a050', bulbD: '#4e3c22' };
// ----- foreground terrain -----
// Every 64 px: an 8 px brass course with stepped art-deco pyramids and a stud every 32 px, then two rows of 32x28 lacquered panels
// staggered by 16 px. Each panel has a lit top/left bevel and a shaded bottom/right edge around an inset: a recessed lozenge with a
// brass stud, button tufting, a louvre, a brass rosette or a coin-slot plate (hashed per panel). One shade darker at depth 3.
function jackpotWall(X, Y, depth = 1) {
    const cy = Y & 63, deep = depth >= 3;
    if (cy < 8)
        return jackpotCourse(X, cy, deep ? JACKPOT_BRASS_DEEP : JACKPOT_BRASS);
    const R = deep ? JACKPOT_LACQUER_DEEP : JACKPOT_LACQUER, B = deep ? JACKPOT_BRASS_DEEP : JACKPOT_BRASS;
    const py = cy - 8, r = (py / 28) | 0, ly = py % 28, ci = (Y >> 6) * 2 + r;
    const sx = X + (r ? 16 : 0), bx = sx & 31, id = hash2(sx >> 5, ci * 7 + 3);
    if (ly === 27 || bx === 31)
        return R.k;
    if (ly === 0)
        return bx === 30 ? R.l : R.h;
    if (bx === 0)
        return ly === 26 ? R.b : R.l;
    if (ly === 26 || bx === 30)
        return R.d;
    if (ly === 1 && bx < 29)
        return R.l;
    return jackpotPanelWhole(sx - bx - (r ? 16 : 0), Y - cy + 8 + r * 28) ? jackpotPanelInset(bx, ly, id, R, B) : R.m;
}
// Panels cut by a terrain edge (or by a girder or spike cell) keep their bevel but drop their inset, so no lozenge, louvre or plate is
// ever sliced in half. The loader installs the current map's wall-cell predicate before prerendering (`jackpotPanelMask`).
let JACKPOT_PANEL_SOLID = null;
const JACKPOT_PANEL_WHOLE = new Map();
function jackpotPanelMask(solid) { JACKPOT_PANEL_SOLID = solid; JACKPOT_PANEL_WHOLE.clear(); }
function jackpotPanelWhole(x0, y0) {
    if (!JACKPOT_PANEL_SOLID)
        return true;
    const key = x0 * 4096 + y0;
    let v = JACKPOT_PANEL_WHOLE.get(key);
    if (v === undefined) {
        v = true;
        for (let ty = y0 >> 4; ty <= (y0 + 27) >> 4 && v; ty++)
            for (let tx = x0 >> 4; tx <= (x0 + 31) >> 4 && v; tx++)
                if (!JACKPOT_PANEL_SOLID(tx, ty))
                    v = false;
        JACKPOT_PANEL_WHOLE.set(key, v);
    }
    return v;
}
function jackpotCourse(X, cy, B) {
    if (cy === 0 || cy === 7)
        return B.k;
    if (cy === 1)
        return B.l;
    if (cy === 6)
        return B.d;
    const x8 = X & 7, sx = X & 31;
    if ((sx === 15 || sx === 16) && (cy === 3 || cy === 4))
        return sx === 15 && cy === 3 ? B.s : B.k; // stud
    const half = x8 < 4 ? x8 : 7 - x8, step = cy - 2; // stepped pyramid: one row narrower per step
    if (half === 3 - step)
        return step === 0 ? B.h : B.l;
    if (half > 3 - step)
        return x8 < 4 ? B.l : B.m;
    return half === 2 - step ? B.d : B.b;
}
function jackpotPanelInset(bx, ly, id, R, B) {
    if (id < 0.42) { // a recessed lozenge: shaded upper-left edge, lit lower-right edge, a brass stud in the middle
        const dx = bx - 15.5, dy = ly - 13.5, d = Math.abs(dx) + Math.abs(dy * 1.1);
        if (d < 1.6)
            return dx < 0 && dy < 0 ? B.h : B.m;
        if (d < 8)
            return R.b;
        if (d < 9.2)
            return dx + dy < 0 ? R.d : R.l;
        return R.m;
    }
    if (id < 0.66) { // button tufting: diagonal creases, a button at each crossing, a lit lip on the upper side of each crease
        if (bx < 3 || bx > 28 || ly < 3 || ly > 24)
            return bx === 3 || ly === 3 ? R.d : R.m;
        const u = (bx + ly + 2) % 10, v = (bx - ly + 62) % 10;
        if (u === 0 && v === 0)
            return R.k;
        if ((u === 9 && v === 9) || (u === 9 && v === 0) || (u === 0 && v === 9))
            return R.l; // lit rim above each button
        return u === 0 || v === 0 ? R.b : R.m;
    }
    if (id < 0.8) { // louvre: a recessed frame with lit slats over dark slots
        if (bx < 6 || bx > 25 || ly < 5 || ly > 22)
            return R.m;
        if (bx === 6 || ly === 5)
            return R.d;
        if (bx === 25 || ly === 22)
            return R.l;
        const s = (ly - 6) & 3;
        return s === 0 ? R.h : s === 3 ? R.b : R.k;
    }
    if (id < 0.9) { // brass rosette with four corner rivets
        for (const [rx, ry] of [[5, 5], [26, 5], [5, 22], [26, 22]])
            if (bx === rx && ly === ry)
                return R.k;
            else if (bx === rx - 1 && ly === ry - 1)
                return R.h;
        const dx = bx - 15.5, dy = ly - 13.5, d = dx * dx + dy * dy;
        if (d > 30)
            return R.m;
        if (d > 20)
            return dx + dy < -2 ? B.d : R.k; // the rosette sits in a shaded recess
        if (d < 3)
            return B.k;
        const a = Math.atan2(dy, dx), petal = (Math.round(a / (Math.PI / 4)) & 1) === 0;
        return dx + dy < -2 ? (petal ? B.s : B.h) : dx + dy > 2 ? (petal ? B.m : B.d) : petal ? B.h : B.l;
    }
    // coin-slot plate: a raised brass plate with a dark vertical slot
    if (bx < 11 || bx > 20 || ly < 6 || ly > 21)
        return bx === 21 && ly >= 7 && ly <= 22 || ly === 22 && bx >= 12 && bx <= 21 ? R.d : R.m;
    if (bx === 11 || ly === 6)
        return B.h;
    if (bx === 20 || ly === 21)
        return B.d;
    if (bx >= 15 && bx <= 16 && ly >= 9 && ly <= 17)
        return bx === 15 ? B.k : B.b;
    return ly === 7 ? B.l : B.m;
}
// Walkable tops: a polished brass stair nosing with a near-white lip, tread grooves, joints every 32 px and a dark shadow under it.
function jackpotTop(X, _Y, ly) {
    const G = JACKPOT_GOLD, jx = X & 31;
    if (ly === 0)
        return jx === 31 ? G.h : G.s;
    if (ly === 5)
        return JACKPOT_LACQUER.k;
    if (ly > 5)
        return null;
    if (jx === 31)
        return G.k;
    if (jx === 0)
        return G.h;
    if (ly === 1)
        return G.h;
    if (ly === 2)
        return G.l;
    if (ly === 3)
        return (X & 3) === 1 ? G.d : G.m;
    return G.d;
}
const jackpotAlt = (_X, _Y, lx, ly) => trussPx(JACKPOT_CHROME, lx, ly);
// Spike tile: three chrome points (lit left, shaded right, white tips) set in a roulette pocket bed of red and black pads between brass
// frets. The points taper from 4 px to 1 px and leave a gap at each tile edge, so neighbouring tiles never fuse.
function jackpotSpikes(p, down = false) {
    const S = JACKPOT_SPIKE, B = JACKPOT_BRASS, P = JACKPOT_POCKET, Y = (y) => down ? 15 - y : y;
    for (let x = 0; x < 16; x++) {
        p.px(x, Y(12), B.l);
        p.px(x, Y(15), B.k);
        const red = ((x >> 2) & 1) === 0;
        for (const y of [13, 14])
            p.px(x, Y(y), (x & 3) === 0 ? (y === 13 ? B.m : B.d) : red ? (y === 13 ? P.red : P.redD) : (y === 13 ? P.blk : P.blkD));
    }
    for (const [cx, tip] of [[2.5, 2], [7.5, 1], [12.5, 2]])
        for (let y = tip; y < 12; y++) {
            const hw = 0.5 + 1.55 * (y - tip) / (11 - tip);
            for (let x = 0; x < 16; x++) {
                const dx = x + 0.5 - cx;
                if (Math.abs(dx) > hw + 0.01)
                    continue;
                p.px(x, Y(y), y === tip ? S.s : y === tip + 1 ? S.h : dx < -0.6 ? S.h : dx < 0.2 ? S.l : dx < 1 ? S.m : S.d);
            }
        }
}
// ----- far layer: stars, the Earth below and a distant casino station -----
const jpLimb = (x) => 152 + Math.round((x - 256) * (x - 256) / 3200);
function jpStars(p, w, maxY, seed, count) {
    for (let i = 0; i < count; i++) {
        const x = Math.floor(hash2(i, seed) * w), y = Math.floor(hash2(i, seed + 1) * maxY), q = hash2(i, seed + 2);
        if (y >= jpLimb(x) - 3)
            continue;
        if (q > 0.97) { // a rare cross-shaped bright star
            p.px(x, y, JACKPOT_STAR[2]);
            for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]])
                stPx(p, x + dx, y + dy, JACKPOT_STAR[1], w);
        }
        else
            p.px(x, y, JACKPOT_STAR[q > 0.82 ? 1 : 0]);
    }
}
// Earth: banded ocean darkening with depth under a two-row atmosphere rim, dark land masses and cloud streaks that follow the curve.
function jpEarth(p, w, h) {
    const E = JACKPOT_EARTH;
    for (let x = 0; x < w; x++) {
        const t = jpLimb(x);
        if ((x + t) & 1)
            p.px(x, t - 2, E.haze);
        p.px(x, t - 1, E.haze);
        p.px(x, t, E.rim);
        for (let y = t + 1; y < h; y++) {
            const d = y - t, chk = (x + y) & 1;
            let c = d < 3 ? E.o3 : d < 4 ? (chk ? E.o3 : E.o2) : d < 13 ? E.o2 : d < 14 ? (chk ? E.o2 : E.o1) : d < 30 ? E.o1 : d < 31 ? (chk ? E.o1 : E.o0) : E.o0;
            const land = qWave(x, w, [[1, 3, 0.5], [0.55, 7, 1.9], [0.3, 13, 0.4]]) + 0.4 * Math.sin(d / 9 + x / 40);
            if (d > 8 && land > 0.95)
                c = land > 1.12 && d < 40 ? E.landL : E.land;
            p.px(x, y, c);
        }
    }
    for (const [d0, k] of [[6, 1], [17, 2], [29, 3], [44, 4], [60, 5]])
        for (let x = 0; x < w; x++) {
            const seg = x >> 4, on = hash2(seg, k * 17) < 0.45 || (hash2(seg + 1, k * 17) < 0.45 && (x & 15) > 9);
            if (!on)
                continue;
            const y = jpLimb(x) + d0 + Math.round(Math.sin(x / 23 + k) * 1.5), th = 1 + (hash2(seg, k * 5) < 0.5 ? 1 : 0);
            p.px(x, y, E.cloudL);
            for (let j = 1; j <= th; j++)
                p.px(x, y + j, E.cloud);
        }
}
// A distant hotel tower on the station: stepped crown and antenna, lit west edge, shaded east edge, window runs on some floors.
function jpFarTower(p, x, wd, top, bottom, seed, w) {
    const F = JACKPOT_FAR;
    for (let y = top; y < bottom; y++) {
        const inset = y < top + 4 ? 3 : y < top + 8 ? 1 : 0;
        for (let i = inset; i < wd - inset; i++) {
            const fl = (y - top - 10) % 5, win = y > top + 10 && fl === 2 && hash2(seed * 13 + ((y - top) / 5 | 0), 3) < 0.55 && i > 1 && i < wd - 2 && (i % 3) !== 0;
            stPx(p, x + i, y, i === inset ? F.rim : i === wd - inset - 1 ? F.k : win ? F.win : i < wd * 0.35 ? F.lit : F.face, w);
        }
    }
    for (let j = 1; j < 9; j++)
        stPx(p, x + (wd >> 1), top - j, j === 8 ? F.neonM : F.body, w);
    for (let i = 4; i < wd - 4; i++)
        stPx(p, x + i, top + 6, i & 1 ? F.neonC : F.k, w); // a neon band under the crown
}
function jpFarPod(p, x, wd, top, ht, w) {
    const F = JACKPOT_FAR;
    for (let j = 0; j < ht; j++) {
        const inset = j > ht - 5 ? j - (ht - 5) : 0;
        for (let i = inset; i < wd - inset; i++)
            stPx(p, x + i, top + j, i === inset ? F.rim : i === wd - inset - 1 ? F.k : j % 6 === 3 ? F.body : i < wd * 0.4 ? F.lit : F.face, w);
    }
}
function jackpotFar(p, w, h) {
    jpStars(p, w, 150, 41, 120);
    jpEarth(p, w, h);
    const F = JACKPOT_FAR, spine = 128;
    // the station spine: a long truss across the strip with lit chords and a dark web
    for (let x = 0; x < w; x++) {
        p.px(x, spine, F.rim);
        p.px(x, spine + 1, F.face);
        p.px(x, spine + 5, F.lit);
        p.px(x, spine + 6, F.k);
        for (let y = spine + 2; y < spine + 5; y++)
            p.px(x, y, ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) ? F.lit : F.k);
    }
    for (const [x, wd, top, seed] of [[60, 16, 86, 1], [80, 12, 100, 2], [210, 20, 70, 3], [234, 12, 94, 4], [330, 14, 92, 5], [400, 18, 78, 6], [422, 10, 104, 7]])
        jpFarTower(p, x, wd, top, spine, seed, w);
    for (const [x, wd, ht] of [[120, 14, 18], [280, 18, 24], [450, 12, 14]])
        jpFarPod(p, x, wd, spine + 7, ht, w);
    // the docking hub hangs across the strip seam, covering where the limb curve wraps
    jpFarPod(p, 488, 48, spine + 7, 60, w);
    jpFarTower(p, 494, 36, 60, spine, 9, w);
    for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
            stPx(p, 494 + 6 + i * 8, spine + 20 + j * 12, F.win, w);
}
// ----- mid layer: the station deck, strip towers and marquee pylons with bulb borders -----
const JP_DECK = 186;
function jpMidTower(p, x, wd, top, seed, neon, w) {
    const M = JACKPOT_MID, L = JACKPOT_MID_LIGHT;
    for (let y = top; y < JP_DECK; y++) {
        const s = y - top, inset = s < 6 ? 6 : s < 12 ? 3 : 0, fl = (s - 22) % 7;
        const lit = hash2(seed * 31 + ((s - 22) / 7 | 0), 9) < 0.5;
        for (let i = inset; i < wd - inset; i++) {
            let c = i === inset ? M[5] : i === wd - inset - 1 ? M[0] : i < inset + 3 ? M[4] : i > wd - inset - 5 ? M[2] : M[3];
            if (s >= 22 && i > inset + 2 && i < wd - inset - 3) {
                if (fl === 6)
                    c = M[2]; // floor slab
                else if (fl >= 2 && fl <= 4 && (i - inset) % 4 !== 0)
                    c = lit ? (fl === 2 ? L.winL : L.win) : M[1];
            }
            if (s >= 12 && s < 20 && i > inset && i < wd - inset - 1) { // neon sign box under the crown
                const edge = s === 12 || s === 19 || i === inset + 1 || i === wd - inset - 2;
                c = edge ? (neon === 'mag' ? L.mag : L.cyan) : s === 15 || s === 16 ? (i % 3 ? (neon === 'mag' ? L.magD : L.cyanD) : M[0]) : M[0];
            }
            stPx(p, x + i, y, c, w);
        }
    }
    for (let j = 1; j < 14; j++)
        stPx(p, x + (wd >> 1), top - j, j > 11 ? L.bulb : M[3], w); // antenna with a beacon
}
// A marquee pylon: a braced post carrying a diamond board framed by bulbs (every third lit, frozen mid-chase) with a neon suit.
function jpPylon(p, cx, top, rw, suit, w) {
    const M = JACKPOT_MID, L = JACKPOT_MID_LIGHT, rh = Math.round(rw * 0.75), cy = top + rh;
    for (let y = cy; y < JP_DECK; y++)
        for (let i = -3; i <= 3; i++)
            stPx(p, cx + i, y, i === -3 ? M[5] : i === 3 ? M[0] : (y - cy) % 10 === 0 ? M[1] : i < 0 ? M[4] : M[2], w);
    for (let y = -rh; y <= rh; y++)
        for (let x = -rw; x <= rw; x++) {
            const d = Math.abs(x) / rw + Math.abs(y) / rh;
            if (d > 1)
                continue;
            stPx(p, cx + x, cy + y, d > 0.9 ? M[0] : d > 0.82 ? (x + y < 0 ? M[3] : M[2]) : M[1], w);
        }
    // bulbs every 3 px along the frame, every third one lit (the chase frozen in place)
    for (let x = -rw + 2, i = 0; x <= rw - 2; x += 3, i++)
        for (const sgn of [-1, 1]) {
            const y = Math.round(sgn * (rh - 2) * (1 - Math.abs(x) / rw)), lit = (i + (sgn > 0 ? 1 : 0)) % 3 === 0;
            stPx(p, cx + x, cy + y, lit ? L.bulb : L.bulbD, w);
            stPx(p, cx + x + 1, cy + y, lit ? L.bulbD : M[0], w);
        }
    const art = JP_SUITS[suit];
    for (let j = 0; j < art.length; j++)
        for (let i = 0; i < art[j].length; i++) {
            const ch = art[j][i];
            if (ch === '.')
                continue;
            stPx(p, cx - 4 + i, cy - 4 + j, ch === '#' ? (suit & 1 ? L.mag : L.cyan) : suit & 1 ? L.magD : L.cyanD, w);
        }
}
// Neon suit outlines, 9x9: '#' the tube, '+' its dim glow fill.
const JP_SUITS = [
    ['....#....', '...#+#...', '..#+++#..', '.#+++++#.', '#+++++++#', '#+++++++#', '.##+#+##.', '...#+#...', '..#####..'],
    ['.##...##.', '#++#.#++#', '#+++#+++#', '#+++++++#', '.#+++++#.', '..#+++#..', '...#+#...', '....#....', '.........'],
    ['....#....', '...#+#...', '..#+++#..', '.#+++++#.', '#+++++++#', '.#+++++#.', '..#+++#..', '...#+#...', '....#....'],
];
function jpDeck(p, w, h) {
    const M = JACKPOT_MID;
    for (let x = 0; x < w; x++)
        for (let y = JP_DECK; y < h; y++) {
            const s = y - JP_DECK, xr = x & 31;
            let c = s === 0 ? M[4] : s === 1 ? M[3] : s < 7 ? ((x + y) % 8 === 0 || (x - y + 512) % 8 === 0 ? M[3] : M[1]) : s === 7 ? M[2] : M[1];
            if (s > 7 && (xr === 0 || xr === 1))
                c = xr === 0 ? M[3] : M[0]; // hull ribs
            if (s > 7 && s % 12 === 5)
                c = M[0];
            p.px(x, y, c);
        }
}
function jackpotMid(p, w, h) {
    jpDeck(p, w, h);
    // sky bridges between towers: a lit chord over a dark web
    for (const [x0, x1, y] of [[60, 160, 120], [300, 380, 104]])
        for (let x = x0; x < x1; x++) {
            stPx(p, x, y, JACKPOT_MID[4], w);
            stPx(p, x, y + 4, JACKPOT_MID[2], w);
            for (let j = 1; j < 4; j++)
                stPx(p, x, y + j, (x + j) % 5 === 0 || (x - j) % 5 === 0 ? JACKPOT_MID[3] : JACKPOT_MID[0], w);
        }
    for (const [x, wd, top, seed, neon] of [[20, 48, 64, 1, 'mag'], [140, 34, 98, 2, 'cyan'], [296, 56, 46, 3, 'cyan'], [430, 40, 82, 4, 'mag']])
        jpMidTower(p, x, wd, top, seed, neon, w);
    for (const [cx, top, rw, suit] of [[104, 112, 18, 0], [250, 96, 22, 1], [392, 124, 16, 2], [500, 108, 20, 1]])
        jpPylon(p, cx, top, rw, suit, w);
}
