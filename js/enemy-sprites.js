'use strict';
// ---------- Enemy sprites (original six and expanded roster), themed per stage ----------
// Every enemy is built from three materials in the theme's colours — M main armor, T contrasting trim and S cool
// steel for frames and joints — plus dark glass, an eye/lamp glow (E) and thruster flame (F). Parts are cel-shaded
// shapes (hard light/shadow bands, light from the top-left) layered back to front so each outline separates them.
const ENEMY_PALS = {
    city: { m: '#e2701e', t: '#e2dccb', a: '#ff2a3a' },
    fire: { m: '#4c9638', t: '#eebc2c', a: '#ff3a1c' },
    ice: { m: '#c42a40', t: '#dfe8f2', a: '#ffbe1a' },
    elec: { m: '#e6b21e', t: '#4a5c8c', a: '#ff2e4c' },
    fortress: { m: '#bc2c6e', t: '#e6b63c', a: '#3cff8c' },
    earth: { m: '#8048d0', t: '#e4dccb', a: '#ff3a2a' },
    water: { m: '#d85a3c', t: '#f0e4be', a: '#ffd23a' }, // coral armour and cream trim read against the blue-teal sky, reservoir and cistern tiles
    nature: { m: '#a050d8', t: '#ece4a8', a: '#ff4a2a' }, // orchid violet stands apart from both the emerald glass and the copper plating
};
const ENEMY_STEEL = ['#262a42', '#4c5476', '#868fb0', '#c2c9de', '#f0f3ff'];
const ENEMY_GLASS = ['#0a0a16', '#181a30', '#2a3054', '#56689c', '#b4c6f0'];
const ENEMY_RUBBER = ['#121220', '#22223a', '#383956', '#5a5c80', '#8a8eb0'];
const ENEMY_FLAME = ['#c83010', '#ff8a1c', '#ffe27a'];
const backRamp = (R) => [shade(R[0], 0.7), R[0], R[1], R[2], R[3]];
const ENEMY_RAMPS = {};
function enemyRamps(theme) {
    if (ENEMY_RAMPS[theme])
        return ENEMY_RAMPS[theme];
    const D = ENEMY_PALS[theme] || ENEMY_PALS.city, M = hueRamp(D.m), T = hueRamp(D.t), S = ENEMY_STEEL;
    const E = [shade(D.a, 0.42), D.a, shade(D.a, 1.55), '#ffffff'];
    // Pixel-map keys: o outline, k/K dark mechanics, 1-5 main, 6-9 trim, a-e steel, q/r/R/w eye, x/y/z flame.
    const P = {
        o: OL, k: '#100f1c', K: '#2a2b40', q: E[0], r: E[1], R: E[2], w: E[3], x: ENEMY_FLAME[0], y: ENEMY_FLAME[1], z: ENEMY_FLAME[2],
    };
    M.forEach((c, i) => P[i + 1] = c);
    T.slice(0, 4).forEach((c, i) => P[i + 6] = c);
    S.forEach((c, i) => P['abcde'[i]] = c);
    return ENEMY_RAMPS[theme] = { M, T, S, Mb: backRamp(M), Tb: backRamp(T), Sb: backRamp(S), E, P };
}
const enemySpr = (w, h, ax, ay, fn) => mkSpr(selout(paint(w, h, fn, null)), ax, ay);
// Cel-shaded part; gloss adds a 2 px specular glint at the top-left of the part.
function cel(p, shape, R, gloss = false) { blob(p, shape, R, { cel: true, dith: 0, gloss: gloss ? R[4] : undefined }); }
// Glowing eye lens: dark socket, glow core and a white glint toward the light.
function eyeLens(p, R, x, y, w = 2) {
    p.hl(x, y, w, R.E[1]);
    p.px(x + w - 1, y, R.E[2]);
    p.hl(x, y + 1, w, R.E[0]);
    p.px(x, y - 1, R.E[3]);
}
const rivet = (p, x, y, R) => { p.px(x, y, R[4]); p.px(x + 1, y + 1, R[0]); };
// ===== Original six =====
function enemySprites(theme) {
    if (SPR.enemyCache[theme])
        return SPR.enemyCache[theme];
    const R = enemyRamps(theme), S = {};
    S.walker = [0, 1, 2].map(f => enemySpr(24, 24, 11, 23, p => walkerArt(p, R, f)));
    S.drone = [0, 1].map(f => enemySpr(22, 17, 11, 8, p => droneArt(p, R, f)));
    S.turret = [0, 1, 2].map(f => enemySpr(22, 17, 11, 16, p => turretArt(p, R, f)));
    S.hopper = [0, 1].map(f => enemySpr(20, 22, 10, 21, p => hopperArt(p, R, f)));
    S.roller = [0, 1].map(f => enemySpr(21, 21, 10, 18, p => rollerArt(p, R, f)));
    // hover platform: riveted steel slab with a light strip in the theme's trim and pulsing thrusters
    S.platform = [0, 1].map(f => mkSpr(selout(paint(36, 14, p => {
        for (const tx of [7, 25]) {
            cel(p, SH.rect(tx, 8, 4, 2), R.S);
            p.r(tx, 10, 4, f ? 4 : 3, ENEMY_FLAME[1]);
            p.r(tx + 1, 10, 2, f ? 3 : 2, ENEMY_FLAME[2]);
        }
        cel(p, SH.rect(2, 1, 32, 8, 3), R.S, true);
        p.r(5, 4, 26, 2, R.T[1]);
        p.hl(5, 4, 26, R.T[3]);
        p.r(4, 4, 2, 2, f ? R.E[1] : R.E[0]);
        p.r(30, 4, 2, 2, f ? R.E[0] : R.E[1]);
    }, null)), 18, 1));
    S.flyer = S.drone;
    return SPR.enemyCache[theme] = S;
}
// Walker: a hard-hatted gunner on two legs with a mono-eye visor and an arm cannon. 0 stand/fire, 1/2 walk.
function walkerArt(p, R, f) {
    // Feet [back, front] and foot lift: 0 planted stance, 1 full stride (body dips), 2 passing (back foot raised).
    const [bf, ff] = [[6, 15], [4, 17], [10, 12]][f], lift = f === 2 ? 2 : 0, bob = f === 1 ? 1 : 0;
    const leg = (hip, foot, back, up) => {
        cel(p, SH.cap(hip, 15 + bob, foot + 1, 19 - up, 1.9), back ? R.Sb : R.S);
        cel(p, SH.rect(foot - 2, 19 - up, 7, 4, 1), back ? R.Mb : R.M);
    };
    leg(9, bf, true, lift);
    p.vl(5, 1 + bob, 5, R.S[1]);
    p.r(4, 0 + bob, 3, 2, R.E[1]);
    p.px(4, 0 + bob, R.E[3]);
    cel(p, SH.rect(2, 7 + bob, 5, 7, 1), R.Tb);
    cel(p, SH.rect(6, 13 + bob, 10, 4, 1), R.S);
    cel(p, SH.and(SH.ell(11, 11 + bob, 7.6, 7.6), (_x, y) => y <= 11 + bob), R.M, true);
    cel(p, SH.rect(3, 10 + bob, 16, 3, 1), R.T);
    for (const x of [5, 9])
        rivet(p, x, 11 + bob, R.T);
    leg(14, ff, false, 0);
    cel(p, SH.rect(12, 5 + bob, 8, 5, 2), ENEMY_GLASS);
    eyeLens(p, R, 15, 7 + bob, 3);
    cel(p, SH.cap(13, 14 + bob, 19, 14 + bob, 2.2), R.S);
    cel(p, SH.ell(12, 14 + bob, 3.4, 3), R.T, true);
    cel(p, SH.rect(19, 12 + bob, 3, 5, 1), R.T);
    p.vl(21, 13 + bob, 3, '#100f1c');
}
// Drone: a rotor scout with a glass eye, trim belly plate, tail fin and an exhaust flame. Frames alternate the rotor.
function droneArt(p, R, f) {
    cel(p, SH.poly([[1, 3], [5, 7], [6, 10], [2, 9]]), R.Tb);
    cel(p, SH.rect(10, 2, 3, 3), R.S);
    if (f)
        cel(p, SH.rect(1, 0, 21, 2), R.S);
    else {
        cel(p, SH.rect(8, 0, 7, 2), R.S);
        p.px(3, 1, R.S[2]);
        p.px(19, 1, R.S[2]);
    }
    cel(p, SH.ell(11, 8, 7, 5.2), R.M, true);
    cel(p, SH.and(SH.ell(11, 8, 7, 5.2), (_x, y) => y >= 10), R.T);
    cel(p, SH.ell(14.5, 7.5, 3.2, 2.8), ENEMY_GLASS);
    eyeLens(p, R, 14, 7, 3);
    cel(p, SH.rect(9, 13, 5, 2), R.S);
    const fl = f ? 3 : 2;
    p.r(10, 15, 3, fl - 1, ENEMY_FLAME[1]);
    p.px(11, 15, ENEMY_FLAME[2]);
    p.px(11, 14 + fl, ENEMY_FLAME[0]);
}
// Turret: a domed gun emplacement on a riveted base; the barrel takes three elevations (0 level, 1 diagonal, 2 up).
function turretArt(p, R, f) {
    const [sx, sy, ex, ey] = [[14, 7, 19, 7], [13, 6, 18, 2], [11, 5, 11, 1]][f];
    cel(p, SH.and(SH.ell(11, 12, 7, 8), (_x, y) => y <= 11), R.M, true);
    cel(p, SH.rect(11, 8, 6, 3, 1), ENEMY_GLASS);
    eyeLens(p, R, 13, 9, 3);
    cel(p, SH.cap(sx, sy, ex, ey, 1.9), R.S);
    cel(p, SH.cap(sx + (ex - sx) * 0.8, sy + (ey - sy) * 0.8, ex, ey, 2.5), R.T);
    p.px(ex, ey, '#100f1c');
    cel(p, SH.ell(sx, sy, 2.4, 2.4), R.S, true);
    cel(p, SH.rect(3, 10, 16, 2), R.T);
    cel(p, SH.rect(1, 12, 20, 4, 1), R.S);
    for (let x = 4; x < 19; x += 4) {
        p.px(x, 14, '#100f1c');
        p.px(x, 13, R.S[4]);
    }
}
// Hopper: a spring-legged flea with a glass eye dome. 0 crouched (waiting), 1 legs extended (jumping).
function hopperArt(p, R, f) {
    const by = f ? 7 : 12, top = by + 4;
    for (const [x, back] of [[6, true], [14, false]]) {
        const S = back ? R.Sb : R.S;
        cel(p, SH.cap(x, top, x + (back ? -1 : 1), 18, 1.8), S);
        for (let y = top + 1; y < 18; y += 2)
            p.hl(x - 1 + (back ? -1 : 1) * (y > 16 ? 1 : 0), y, 3, S[1]);
        cel(p, SH.rect(x - 4 + (back ? -1 : 1), 18, 8, 3, 1), back ? R.Tb : R.T);
    }
    cel(p, SH.ell(10, by, 7.6, 5.4), R.M, true);
    cel(p, SH.and(SH.ell(10, by, 7.6, 5.4), (_x, y) => y >= by + 2), R.T);
    for (const x of [5, 9])
        rivet(p, x, by + 3, R.T);
    cel(p, SH.ell(13, by - 4, 3.6, 3), ENEMY_GLASS);
    eyeLens(p, R, 13, by - 4, 3);
}
// Roller: a spiked wheel with a rubber tread, trim ring and eye hub; frames rotate the spikes by 45 degrees.
function rollerArt(p, R, f) {
    const c = 10.5, off = f ? Math.PI / 4 : 0;
    for (let k = 0; k < 4; k++) {
        const a = off + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
        cel(p, SH.poly([[c + ca * 10.4, c + sa * 10.4], [c + ca * 5 - sa * 3.2, c + sa * 5 + ca * 3.2], [c + ca * 5 + sa * 3.2, c + sa * 5 - ca * 3.2]]), R.S, true);
    }
    cel(p, SH.ell(c, c, 7, 7), R.M, true);
    for (let k = 0; k < 8; k++) {
        const a = off + Math.PI / 8 + k * Math.PI / 4;
        p.px(Math.floor(c + Math.cos(a) * 6), Math.floor(c + Math.sin(a) * 6), R.M[0]);
    }
    cel(p, SH.ell(c, c, 4.6, 4.6), R.T, true);
    cel(p, SH.ell(c, c, 2.6, 2.6), ENEMY_GLASS);
    eyeLens(p, R, 10, 10, 2);
}
// ===== Expanded roster =====
// Exact quarter-turn (clockwise) and mirror copies of a square canvas, pixel by pixel.
function turnCanvas(c, quarters, mirror) {
    const n = c.width, src = c.getContext('2d').getImageData(0, 0, n, n), out = makeCanvas(n, n), g = out.getContext('2d');
    const dst = g.createImageData(n, n);
    for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
            let u = mirror ? n - 1 - x : x, v = y;
            for (let q = 0; q < quarters; q++)
                [u, v] = [n - 1 - v, u];
            const i = (y * n + x) * 4, j = (v * n + u) * 4;
            for (let k = 0; k < 4; k++)
                dst.data[j + k] = src.data[i + k];
        }
    g.putImageData(dst, 0, 0);
    return out;
}
function rosterSprites(theme) {
    const cache = (SPR.rosterCache ||= {});
    if (cache[theme])
        return cache[theme];
    const R = enemyRamps(theme), S = {};
    S.gnat = [0, 1].map(f => enemySpr(12, 10, 6, 5, p => gnatArt(p, R, f)));
    const crawl = [0, 1].map(f => paint(16, 16, p => crawlerArt(p, R, f), null));
    for (const mirror of [false, true]) {
        const set = [];
        for (let q = 0; q < 4; q++)
            for (const c of crawl)
                set.push(mkSpr(selout(turnCanvas(c, q, mirror)), 8, 8));
        S[mirror ? 'crawlerM' : 'crawler'] = set;
    }
    S.shell = [0, 1, 2].map(f => enemySpr(20, 24, 10, 23, p => shellArt(p, R, f)));
    S.lancer = [0, 1, 2, 3, 4].map(f => enemySpr(48, 36, 16, 35, p => lancerArt(p, R, f)));
    S.bomber = [0, 1, 2, 3].map(f => enemySpr(32, 24, 16, 11, p => bomberArt(p, R, f)));
    S.juggernaut = [0, 1, 2, 3, 4].map(f => enemySpr(48, 46, 24, 45, p => juggernautArt(p, R, f)));
    S.carrier = [0, 1, 2, 3].map(f => enemySpr(52, 32, 26, 15, p => carrierArt(p, R, f)));
    S.bomb = [0, 1].map(f => enemySpr(10, 12, 5, 6, p => bombArt(p, R, f, false)));
    S.shellShot = [0, 1].map(f => enemySpr(12, 10, 6, 5, p => bombArt(p, R, f, true)));
    S.wave = [0, 1].map(f => enemySpr(16, 14, 8, 8, p => waveArt(p, R, f)));
    return cache[theme] = S;
}
// Gnat: a 6 px wasp — striped trim abdomen, armored head with a glowing eye, and beating glass wings.
function gnatArt(p, R, f) {
    const wing = [R.S[2], R.S[3], R.S[4], R.S[4], '#ffffff'];
    if (f) {
        blob(p, SH.ell(4.5, 2.2, 2.8, 1.5, -0.5), wing, { flat: true, dith: 0 });
        blob(p, SH.ell(7.5, 2, 2.4, 1.4, 0.4), wing, { flat: true, dith: 0 });
    }
    else {
        blob(p, SH.ell(3.5, 4.8, 2.8, 1.3, 0.3), wing, { flat: true, dith: 0 });
        blob(p, SH.ell(8.5, 4.4, 2.4, 1.3, -0.3), wing, { flat: true, dith: 0 });
    }
    cel(p, SH.ell(4, 6.5, 3, 2.2), R.T);
    p.vl(3, 5, 3, '#100f1c');
    p.vl(5, 5, 3, '#100f1c');
    p.px(0, 8, '#100f1c');
    cel(p, SH.ell(8, 5.5, 2.6, 2.4), R.M, true);
    p.px(9, 5, R.E[2]);
    p.px(9, 6, R.E[1]);
}
// Crawler: an armored shell beetle with trim spines and six steel legs; drawn on a floor (feet at the bottom), faces right.
function crawlerArt(p, R, f) {
    for (let i = 0; i < 3; i++) {
        const x = 4 + i * 4 + (f ? (i & 1 ? 1 : -1) : 0);
        cel(p, SH.rect(x, 12, 2, 3), R.S);
    }
    cel(p, SH.rect(2, 11, 12, 2, 1), ENEMY_GLASS);
    for (const pts of [[[3, 7], [3, 3], [6, 6]], [[7, 6], [8, 1], [10, 6]], [[11, 6], [14, 3], [13, 8]]])
        cel(p, SH.poly(pts), R.T);
    const shellS = SH.and(SH.ell(8, 12, 6.6, 6.4), (_x, y) => y < 12);
    cel(p, shellS, R.M, true);
    p.hl(4, 9, 2, R.M[1]);
    p.hl(9, 8, 2, R.M[1]);
    cel(p, SH.rect(12, 9, 3, 3, 1), ENEMY_GLASS);
    p.px(13, 10, R.E[2]);
    p.px(14, 10, R.E[1]);
}
// Shellguard: a hard hat with a trim brim and crest over a steel gun body. 0 shut, 1 lifting, 2 open (eye and muzzle).
function shellArt(p, R, f) {
    const lift = [0, 4, 8][f], base = 23;
    if (f) {
        cel(p, SH.rect(4, base - 10, 12, 10, 2), R.S);
        cel(p, SH.rect(8, base - 8, 6, 5, 2), ENEMY_GLASS);
        if (f === 2)
            eyeLens(p, R, 10, base - 6, 2);
        else
            p.hl(10, base - 6, 2, R.E[0]);
        if (f === 2) {
            cel(p, SH.rect(15, base - 7, 4, 4, 1), R.T);
            p.vl(18, base - 6, 2, '#100f1c');
        }
        for (const x of [5, 12])
            cel(p, SH.rect(x, base - 2, 4, 2), R.Sb);
    }
    const top = base - 15 - lift;
    cel(p, SH.rect(8, top - 1, 4, 3, 1), R.T);
    cel(p, SH.and(SH.ell(10, top + 11, 9, 11), (_x, y) => y <= top + 10), R.M, true);
    p.vl(10, top + 2, 6, R.M[3]);
    p.vl(11, top + 2, 6, R.M[1]);
    cel(p, SH.rect(0, top + 10, 20, 4, 1), R.T);
    for (const x of [3, 9, 15])
        rivet(p, x, top + 11, R.T);
}
// Lancer: a knight with a crested helm, pauldrons, a trim tower shield and a steel lance.
// 0/1 walk, 2 wind-up, 3 lunge, 4 recover. Faces right.
function lancerArt(p, R, f) {
    const lean = f === 2 ? -2 : f === 3 ? 2 : 0, floor = 35;
    const legs = f === 0 ? [11, 18] : f === 1 ? [13, 16] : f === 3 ? [8, 21] : [11, 19];
    legs.forEach((x, i) => {
        cel(p, SH.rect(x, floor - 11, 5, 9, 1), i ? R.M : R.Mb);
        p.px(x + 1, floor - 8, (i ? R.T : R.Tb)[3]);
        cel(p, SH.rect(x - 1, floor - 3, 8, 3, 1), i ? R.S : R.Sb);
    });
    cel(p, SH.ell(12 + lean, 15, 4, 3.4), R.Tb);
    if (f !== 3)
        lancerShaft(p, R, f);
    cel(p, SH.poly([[9 + lean, 14], [23 + lean, 14], [21 + lean, 26], [11 + lean, 26]]), R.M, true);
    p.vl(16 + lean, 16, 8, R.M[1]);
    p.vl(17 + lean, 16, 8, R.M[3]);
    cel(p, SH.rect(10 + lean, 24, 12, 3, 1), R.T);
    rivet(p, 15 + lean, 25, R.T);
    cel(p, SH.rect(12 + lean, 11, 9, 4, 1), R.S);
    cel(p, SH.ell(16 + lean, 7.5, 5.4, 5.6), R.M, true);
    cel(p, SH.poly([[10 + lean, 6], [13 + lean, 0], [19 + lean, 0], [16 + lean, 4]]), R.T, true);
    cel(p, SH.rect(16 + lean, 6, 6, 3, 1), ENEMY_GLASS);
    eyeLens(p, R, 18 + lean, 7, 3);
    cel(p, SH.ell(20 + lean, 15, 3.6, 3), R.T, true);
    if (f === 3)
        lancerShaft(p, R, f);
    lancerShield(p, R, f, lean);
}
function lancerShaft(p, R, f) {
    if (f === 3) { // levelled forward through the lunge
        cel(p, SH.rect(14, 16, 28, 3), R.S);
        cel(p, SH.poly([[41, 13], [47, 17.5], [41, 22]]), R.S, true);
        cel(p, SH.rect(38, 15, 3, 5, 1), R.T);
        return;
    }
    const x = f === 2 ? 9 : f === 4 ? 25 : 23, top = f === 2 ? 6 : 1;
    cel(p, SH.rect(x - 1, top + 4, 3, 30 - top), R.S);
    cel(p, SH.poly([[x - 2.5, top + 5], [x + 0.5, top - 1], [x + 3.5, top + 5]]), R.S, true);
    cel(p, SH.rect(x - 2, top + 5, 5, 2, 1), R.T);
}
function lancerShield(p, R, f, lean) {
    if (f === 3) {
        cel(p, SH.rect(2, 16, 6, 16, 2), R.Tb);
        return;
    } // swung back
    const x = f === 4 ? 20 : 21 + lean, y = f === 4 ? 21 : 11, h = f === 4 ? 14 : 21;
    cel(p, SH.rect(x, y, 8, h, 2), R.S);
    cel(p, SH.rect(x + 1, y + 2, 6, h - 4, 1), R.T, true);
    const my = y + (h >> 1);
    cel(p, SH.poly([[x + 4, my - 4], [x + 6.5, my], [x + 4, my + 4], [x + 1.5, my]]), R.M);
}
// Bomber: a twin-rotor gunship with a glass canopy, trim stripe and tail, and a belly bay (frames 2/3 open).
function bomberArt(p, R, f) {
    const spin = f & 1, open = f >= 2;
    for (const x of [8, 22]) {
        cel(p, SH.rect(x, 3, 3, 4), R.S);
        if (spin)
            cel(p, SH.rect(x - 5, 1, 13, 2), R.S);
        else {
            cel(p, SH.rect(x - 1, 1, 5, 2), R.S);
            p.px(x - 4, 2, R.S[2]);
            p.px(x + 6, 2, R.S[2]);
        }
    }
    cel(p, SH.poly([[1, 4], [6, 6], [9, 11], [3, 12]]), R.Tb);
    const hull = SH.ell(16, 11, 11.5, 5.4);
    cel(p, hull, R.M, true);
    cel(p, SH.and(hull, (_x, y) => y >= 12 && y <= 13), R.T);
    cel(p, SH.ell(22.5, 9, 4.2, 3), ENEMY_GLASS);
    p.hl(21, 8, 2, ENEMY_GLASS[4]);
    eyeLens(p, R, 24, 9, 2);
    cel(p, SH.rect(11, 15, 10, 3, 1), R.S);
    if (open) {
        cel(p, SH.rect(10, 18, 2, 4), R.Sb);
        cel(p, SH.rect(20, 18, 2, 4), R.Sb);
        p.r(13, 17, 6, 3, '#100f1c');
        p.hl(14, 18, 4, R.E[0]);
        p.hl(15, 18, 2, R.E[1]);
    }
    else
        for (let x = 12; x < 20; x += 3)
            p.px(x, 16, '#100f1c');
}
// Juggernaut: a hunched heavy walker — steel legs with armored knees, a main-armor hull with a trim chest grille,
// a visored head and a shoulder mortar. 0/1 walk, 2 crouch, 3 airborne, 4 aim. Faces right.
function juggernautArt(p, R, f) {
    const floor = 45, dy = f === 2 ? 5 : f === 3 ? -2 : 0, stride = f === 1 ? 3 : f === 0 ? -1 : 0;
    const leg = (x, back, lift) => {
        const knee = floor - 13 + dy + lift;
        cel(p, SH.rect(x + 1, knee, 7, floor - 4 - knee), back ? R.Sb : R.S);
        cel(p, SH.rect(x - 1, knee - 2, 10, 6, 2), back ? R.Mb : R.M, !back);
        cel(p, SH.rect(x - 2, floor - 5 + lift, 13, 5, 2), back ? R.Tb : R.T);
    };
    leg(13 - stride, true, f === 3 ? -3 : 0);
    jugMortar(p, R, f === 4, dy);
    cel(p, SH.rect(8, 13 + dy, 28, 21, 6), R.M, true);
    p.vl(19, 16 + dy, 15, R.M[1]);
    p.vl(20, 16 + dy, 15, R.M[3]);
    for (const y of [17, 28])
        rivet(p, 11, y + dy, R.M);
    cel(p, SH.poly([[22, 22 + dy], [35, 22 + dy], [34, 32 + dy], [23, 32 + dy]]), R.T);
    for (let y = 24; y < 31; y += 2)
        p.hl(25, y + dy, 8, R.T[0]);
    cel(p, SH.rect(12, 32 + dy, 24, 4, 1), R.S);
    leg(27 + stride, false, 0);
    cel(p, SH.rect(29, 14 + dy, 12, 10, 3), R.S, true);
    cel(p, SH.rect(33, 17 + dy, 8, 4, 1), ENEMY_GLASS);
    eyeLens(p, R, 36, 18 + dy, 3);
    const fist = f === 3 ? [38, 14] : f === 2 ? [38, 36] : [38, 31], fy = fist[1] - 3 + (f === 2 ? 0 : dy);
    cel(p, SH.cap(30, 24 + dy, fist[0] - 1, fy, 3.4), R.S);
    cel(p, SH.ell(29, 22 + dy, 6.5, 5), R.M, true);
    p.hl(25, 25 + dy, 8, R.M[1]);
    cel(p, SH.rect(fist[0] - 4, fy, 9, 7, 2), R.T, true);
    p.vl(fist[0], fy + 2, 4, R.T[0]);
}
// Shoulder mortar on a mount block: raised behind the head, levelled forward to aim (the muzzle stays dark).
function jugMortar(p, R, aim, dy) {
    cel(p, SH.rect(10, 9 + dy, 10, 6, 2), R.Sb);
    const [x0, y0, x1, y1] = aim ? [15, 10 + dy, 31, 3 + dy] : [14, 10 + dy, 9, 0 + dy];
    cel(p, SH.cap(x0, y0, x1, y1, 3.8), R.S, true);
    cel(p, SH.cap(x0 + (x1 - x0) * 0.2, y0 + (y1 - y0) * 0.2, x0 + (x1 - x0) * 0.36, y0 + (y1 - y0) * 0.36, 4.4), R.T);
    cel(p, SH.ell(x1, y1, 4.2, 4.2), R.Sb);
    p.r(Math.round(x1) - 1, Math.round(y1) - 1, 3, 3, '#100f1c');
}
// Hive Carrier: a broad armored hull with a trim stripe, steel keel, glowing brood pods, a glass canopy, end thrusters
// and a belly hatch (frames 2/3 open).
function carrierArt(p, R, f) {
    const flick = f & 1, open = f >= 2, hull = SH.ell(26, 16, 20.5, 9.5);
    for (const x of [1, 44]) {
        cel(p, SH.rect(x, 11, 7, 9, 2), R.S);
        p.hl(x + 1, 14, 5, R.S[1]);
        p.r(x + 2, 20, 3, flick ? 4 : 3, ENEMY_FLAME[1]);
        p.hl(x + 3, 20, 1, ENEMY_FLAME[2]);
    }
    cel(p, hull, R.M, true);
    for (const x of [16, 36])
        for (let y = 8; y < 15; y++)
            if (hull(x, y) && hull(x, y - 1)) {
                p.px(x, y, R.M[1]);
                p.px(x + 1, y, R.M[3]);
            }
    cel(p, SH.and(hull, (_x, y) => y >= 15 && y <= 16), R.T);
    cel(p, SH.and(hull, (_x, y) => y >= 19), R.S);
    for (let x = 9; x < 44; x += 6)
        rivet(p, x, 20, R.S);
    for (const x of [10, 16, 34, 40]) {
        cel(p, SH.ell(x, 21.5, 2.6, 2), ENEMY_GLASS);
        p.px(x - 1, 21, R.E[1]);
        p.px(x, 21, R.E[2]);
    }
    cel(p, SH.ell(31, 8, 7, 4.4), R.S);
    cel(p, SH.ell(32, 7.5, 4.6, 2.8), ENEMY_GLASS);
    p.hl(30, 6, 3, ENEMY_GLASS[4]);
    eyeLens(p, R, 33, 7, 3);
    cel(p, SH.rect(19, 22, 14, 4, 1), R.T);
    if (open) {
        cel(p, SH.rect(18, 26, 3, 5), R.Sb);
        cel(p, SH.rect(31, 26, 3, 5), R.Sb);
        p.r(22, 24, 8, 3, '#100f1c');
        p.hl(23, 25, 6, R.E[0]);
        p.hl(24, 25, 4, R.E[1]);
    }
    else
        for (let x = 21; x < 31; x += 3)
            p.vl(x, 23, 2, R.T[0]);
}
// Bomb (round, trim band, lit fuse) and mortar shell (steel nose, trim fins).
function bombArt(p, R, f, finned) {
    if (finned) {
        cel(p, SH.poly([[0, 2], [4, 4], [4, 6], [0, 8]]), R.T);
        cel(p, SH.ell(6.5, 5, 4.4, 3), R.S, true);
        p.vl(5, 3, 5, R.T[2]);
        return;
    }
    cel(p, SH.ell(5, 7, 3.8, 3.8), ENEMY_RUBBER, true);
    p.hl(2, 7, 7, R.T[1]);
    cel(p, SH.rect(4, 2, 2, 2), R.S);
    p.px(4 + f, 1, f ? ENEMY_FLAME[2] : ENEMY_FLAME[1]);
}
// Floor shock wave: a jagged energy crest in the eye-glow colours with a white core.
function waveArt(p, R, f) {
    const pts = f ? [[1, 13], [4, 6], [6, 9], [8, 2], [10, 8], [12, 5], [15, 13]] : [[1, 13], [3, 7], [6, 10], [8, 3], [11, 9], [13, 6], [15, 13]];
    blob(p, SH.poly(pts), [R.E[0], R.E[1], R.E[1], R.E[2], R.E[3]], { cel: true, dith: 0 });
    p.hl(3, 12, 10, R.E[3]);
}
