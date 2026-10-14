'use strict';
// Core Works (fortress2) interior back walls. The whole stage is interior, so every carved cell gets a rear wall drawn behind the
// terrain (destination-over): Zenith atlas wall tiles over the full map, then coolant pipework and coolant columns, the valve pocket's
// lamp and its warm light, the fabrication line's fabricators and hoists, the riser hall's emitter rail, the gantry catwalk, the
// vessel's reactor shell and the deck's monitor consoles.
// Art installs no collision; the hidden rooms are painted as ground in loadLevel() and keep their own fake walls.
// Every prop is a cached module painted from the named ramps below (dark to light), lit from the top-left, and never alpha-blended:
// the pocket lamp lights the wall by remapping its colours in two warm tiers.
const WORKS_STEEL = ['#0a0f1c', '#1e2a40', '#33435e', '#52657f', '#7d91aa'];
const WORKS_SCREEN = ['#0a2226', '#14444a', '#2f8f92', '#7fe0dc', '#c8fff8'];
const WORKS_COOLANT = ['#1c3f5a', '#3f7fa6', '#7fc3e0', '#b9e6f0', '#e8fbff'];
const WORKS_AMBER = ['#4a2a10', '#8a5822', '#d99a3e', '#f2c46b', '#fff0c0'];
const WORKS_RED = ['#4a1420', '#c8444a'];
const WORKS_CACHE = {};
function worksModule(key, w, h, fn) {
    return WORKS_CACHE[key] || (WORKS_CACHE[key] = paint(w, h, fn, null));
}
// A bevelled steel box: dark outline, lit top/left, shaded bottom/right, flat face.
function worksBox(p, x, y, w, h, face = 2) {
    const S = WORKS_STEEL;
    p.r(x, y, w, h, S[0]);
    p.r(x + 1, y + 1, w - 2, h - 2, S[face]);
    p.hl(x + 1, y + 1, w - 2, S[face + 1]);
    p.vl(x + 1, y + 1, h - 2, S[face + 1]);
    p.hl(x + 1, y + h - 2, w - 2, S[face - 1]);
    p.vl(x + w - 2, y + 2, h - 3, S[face - 1]);
}
// Recessed status lamp in a 4x4 bezel: dark rim, lens, lit corner.
function worksLampBezel(p, x, y, R) {
    p.r(x, y, 4, 4, WORKS_STEEL[0]);
    p.r(x + 1, y + 1, 2, 2, R[2]);
    p.px(x + 1, y + 1, R[R.length - 1]);
}
// Caged wall lamp, 7x9: a mounting plate, a steel cage over a teal lens with a lit corner.
function worksCagedLamp() {
    return worksModule('lamp', 7, 9, p => {
        const S = WORKS_STEEL, T = WORKS_SCREEN;
        p.r(1, 0, 5, 2, S[3]);
        p.hl(1, 1, 5, S[1]);
        p.r(0, 2, 7, 7, S[0]);
        p.r(1, 3, 5, 5, T[2]);
        p.r(1, 3, 2, 2, T[4]);
        p.px(3, 4, T[3]);
        p.hl(1, 7, 5, T[1]);
        p.vl(3, 3, 5, S[3]);
        p.hl(1, 5, 5, S[2]); // cage bars
    });
}
// Coolant column, 40x56: a banded cylinder with a frosted dome, a sight glass showing the coolant level, a gauge, side pipe stubs
// with flanges and a plinth.
function worksCoolantColumn() {
    return worksModule('coolant', 40, 56, p => {
        const S = WORKS_STEEL, C = WORKS_COOLANT, x0 = 4, w = 32;
        const shade = (x) => { const u = x / (w - 1); return u < 0.1 ? 2 : u < 0.18 ? 3 : u < 0.28 ? 4 : u < 0.55 ? 3 : u < 0.82 ? 2 : 1; };
        for (let x = 0; x < w; x++) {
            const top = Math.round(6 - 6 * Math.sqrt(Math.max(0, 1 - ((x - 15.5) / 16) ** 2))); // dome profile
            p.vl(x0 + x, top, 50 - top, S[shade(x)]);
            p.px(x0 + x, top, S[0]);
            if (x > 1 && x < w - 2)
                p.px(x0 + x, top + 1, (x & 3) === 1 ? C[4] : C[3]); // frost rime along the dome
        }
        p.vl(x0, 6, 44, S[0]);
        p.vl(x0 + w - 1, 6, 44, S[0]);
        for (const by of [12, 30, 44]) {
            p.hl(x0 + 1, by, w - 2, S[0]);
            p.hl(x0 + 1, by + 1, w - 2, S[1]);
            p.hl(x0 + 1, by - 1, w - 2, S[4]);
        } // hoops
        // Sight glass: dark frame, coolant below the level line with a pale meniscus, frost crystals clinging above it.
        p.r(x0 + 6, 15, 6, 14, S[0]);
        for (let y = 16; y < 28; y++)
            for (let x = 1; x < 5; x++) {
                const c = y < 20 ? (y === 16 && x === 1 ? C[4] : C[0]) : y === 20 ? C[4] : x === 1 ? C[3] : x === 4 ? C[1] : C[2];
                p.px(x0 + 6 + x, y, c);
            }
        p.px(x0 + 8, 18, C[3]);
        p.px(x0 + 9, 17, C[3]);
        // Gauge: a dial with a needle and a lit rim.
        p.r(x0 + 19, 16, 8, 8, S[0]);
        p.r(x0 + 20, 17, 6, 6, C[4]);
        p.hl(x0 + 20, 17, 6, S[4]);
        p.px(x0 + 20, 22, S[2]);
        p.px(x0 + 25, 22, S[2]);
        p.px(x0 + 22, 20, S[0]);
        p.px(x0 + 23, 19, S[0]);
        p.px(x0 + 24, 18, WORKS_RED[1]);
        // Pipe stubs with flanges on both sides, and a valve wheel on the right.
        for (const [px, fx] of [[0, 3], [36, 36]]) {
            p.r(px, 34, 4, 6, S[2]);
            p.hl(px, 34, 4, S[4]);
            p.hl(px, 39, 4, S[1]);
            p.r(fx, 33, 1, 8, S[0]);
        }
        p.r(x0 + 22, 33, 7, 7, S[0]);
        p.r(x0 + 23, 34, 5, 5, S[3]);
        p.r(x0 + 24, 35, 3, 3, S[1]);
        p.px(x0 + 25, 36, S[4]);
        // Plinth.
        worksBox(p, 2, 50, 36, 6, 2);
    });
}
// Fabricator, 40x32: a cabinet with vent slats, a viewport showing a part on its jig, status lamps and an output chute.
function worksFabricator(variant) {
    return worksModule('fab:' + variant, 40, 32, p => {
        const S = WORKS_STEEL, T = WORKS_SCREEN;
        worksBox(p, 0, 0, 40, 30, 2);
        for (let x = 4; x < 24; x += 3) {
            p.vl(x, 3, 4, S[0]);
            p.vl(x + 1, 3, 4, S[3]);
        } // vent slats
        // Viewport: dark glass, a lit reflection, the part on its jig (a bracket or a gear by variant), a teal work light above it.
        p.r(3, 9, 22, 15, S[0]);
        p.r(4, 10, 20, 13, T[0]);
        p.hl(4, 10, 20, T[2]);
        p.hl(4, 11, 20, T[1]);
        p.hl(6, 20, 16, S[3]);
        p.hl(6, 21, 16, S[1]);
        p.r(13, 18, 2, 2, S[2]); // jig bed and clamp
        if (variant === 0) {
            p.r(9, 14, 10, 4, S[3]);
            p.hl(9, 14, 10, S[4]);
            p.r(11, 15, 2, 2, T[0]);
            p.r(15, 15, 2, 2, T[0]);
        }
        else {
            p.r(11, 13, 6, 6, S[3]);
            p.hl(11, 13, 6, S[4]);
            p.r(13, 15, 2, 2, T[0]);
            for (const [gx, gy] of [[10, 15], [17, 15], [13, 12], [13, 19]])
                p.r(gx, gy, gx === 13 ? 2 : 1, gx === 13 ? 1 : 2, S[3]);
        }
        p.px(5, 12, T[4]);
        p.px(6, 12, T[3]); // glare on the glass
        // Status column: two teal lamps and an amber one, then a small key pad.
        p.r(27, 3, 10, 21, S[1]);
        p.vl(27, 3, 21, S[0]);
        worksLampBezel(p, 30, 5, WORKS_SCREEN);
        worksLampBezel(p, 30, 10, WORKS_SCREEN);
        worksLampBezel(p, 30, 15, WORKS_AMBER);
        for (let k = 0; k < 3; k++)
            p.r(29 + k * 2, 21, 1, 1, S[4]);
        // Output chute and its tray.
        p.r(6, 26, 16, 6, S[0]);
        p.r(7, 27, 14, 3, S[1]);
        p.hl(7, 27, 14, S[3]);
        p.hl(4, 31, 20, S[0]);
    });
}
// Hoist trolley on the assembly rail, 12x22: a carriage on two wheels, a chain and a hook.
function worksHoist() {
    return worksModule('hoist', 12, 22, p => {
        const S = WORKS_STEEL;
        p.r(2, 0, 3, 3, S[0]);
        p.r(7, 0, 3, 3, S[0]);
        p.px(3, 1, S[4]);
        p.px(8, 1, S[4]); // wheels on the rail
        worksBox(p, 0, 3, 12, 6, 2);
        p.r(5, 5, 2, 2, WORKS_AMBER[2]);
        for (let y = 9; y < 18; y += 3) {
            p.r(5, y, 2, 2, S[3]);
            p.px(6, y + 1, S[1]);
            p.px(5, y + 2, S[0]);
        } // chain links
        p.r(4, 18, 4, 2, S[3]);
        p.px(4, 20, S[3]);
        p.px(7, 20, S[3]);
        p.px(7, 21, S[2]);
        p.px(4, 21, S[2]); // hook
    });
}
// Monitor console, 48x48: a wall-mounted bank on a bracket arm with a conduit, a bezelled screen (waveform, core schematic or a
// readout by variant) and a key strip below it.
function worksConsole(variant) {
    return worksModule('console:' + variant, 48, 48, p => {
        const S = WORKS_STEEL, T = WORKS_SCREEN;
        p.r(21, 0, 6, 8, S[0]);
        p.r(22, 0, 4, 8, S[2]);
        p.vl(22, 0, 8, S[3]); // bracket arm
        worksBox(p, 0, 8, 48, 40, 2);
        p.r(3, 11, 42, 24, S[0]);
        p.hl(3, 34, 42, S[3]);
        p.vl(44, 11, 24, S[3]); // recessed bezel (lit lower/right lip)
        const sx = 5, sy = 13, sw = 38, sh = 19;
        p.r(sx, sy, sw, sh, T[0]);
        for (let y = sy + 2; y < sy + sh; y += 4)
            for (let x = sx + 2; x < sx + sw; x += 4)
                p.px(x, y, T[1]); // grid dots
        if (variant === 0) { // waveform with a bar graph on the right
            let prev = 0;
            for (let x = 0; x < 26; x++) {
                const v = Math.round(5 * Math.sin(x * 0.55) + 2 * Math.sin(x * 1.7)), y = sy + 9 - v;
                p.px(sx + 2 + x, y, T[3]);
                if (x && Math.abs(v - prev) > 1)
                    p.vl(sx + 2 + x, Math.min(y, sy + 9 - prev), Math.abs(v - prev), T[2]);
                prev = v;
            }
            for (let b = 0; b < 4; b++) {
                const hgt = 4 + ((b * 5 + 3) % 11);
                p.r(sx + 30 + b * 2, sy + sh - 2 - hgt, 1, hgt, b === 2 ? WORKS_AMBER[3] : T[2]);
            }
        }
        else if (variant === 1) { // core schematic: rings around a lit core, a sweep line
            const cx = sx + 19, cy = sy + 9;
            for (let y = sy; y < sy + sh; y++)
                for (let x = sx; x < sx + sw; x++) {
                    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
                    if (Math.abs(d - 8) < 0.5)
                        p.px(x, y, T[2]);
                    else if (Math.abs(d - 4.5) < 0.5)
                        p.px(x, y, T[3]);
                    else if (d < 2)
                        p.px(x, y, T[4]);
                }
            for (let i = 2; i < 9; i++)
                p.px(cx + i, cy - (i >> 1), T[3]);
            p.r(sx + 2, sy + 2, 6, 1, WORKS_AMBER[3]);
            p.r(sx + 30, sy + 2, 6, 1, T[3]);
        }
        else { // readout: rows of figures with a highlighted line and a warning tag
            for (let r = 0; r < 4; r++)
                for (let x = 0; x < 30; x++)
                    if (hash2(x + r * 37, variant) > 0.35 && (x % 6) !== 5)
                        p.px(sx + 3 + x, sy + 3 + r * 4, r === 1 ? T[4] : T[2]);
            p.r(sx + 2, sy + 6, 32, 3, T[1]);
            for (let x = 0; x < 30; x++)
                if ((x % 6) !== 5 && hash2(x, 9) > 0.3)
                    p.px(sx + 3 + x, sy + 7, T[4]);
            p.r(sx + 34, sy + 13, 3, 3, WORKS_RED[1]);
        }
        p.px(sx, sy, T[2]);
        p.px(sx + 1, sy, T[2]);
        p.px(sx, sy + 1, T[2]); // glare in the top-left corner
        // Key strip: two rows of keys, mostly steel with a few lit ones, and a status lamp.
        for (let k = 0; k < 8; k++)
            for (let r = 0; r < 2; r++) {
                const lit = (k + r * 3 + variant) % 5 === 0;
                p.r(4 + k * 4, 37 + r * 4, 3, 2, lit ? (r ? WORKS_AMBER[3] : T[3]) : S[3]);
                p.hl(4 + k * 4, 38 + r * 4, 3, lit ? (r ? WORKS_AMBER[1] : T[1]) : S[1]);
            }
        worksLampBezel(p, 39, 38, variant === 2 ? WORKS_RED.concat(['#ff9a9a']) : WORKS_SCREEN);
    });
}
// Lamp fixture for the valve pocket, 24x10: a ceiling plate, a hood and an amber lens behind cage bars.
function worksPocketLamp() {
    return worksModule('pocketlamp', 24, 10, p => {
        const S = WORKS_STEEL, A = WORKS_AMBER;
        p.r(2, 0, 20, 2, S[0]);
        p.hl(3, 1, 18, S[3]);
        p.r(0, 2, 24, 4, S[0]);
        p.r(1, 2, 22, 3, S[2]);
        p.hl(1, 2, 22, S[4]);
        p.r(3, 6, 18, 4, S[0]);
        p.r(4, 6, 16, 3, A[2]);
        p.hl(4, 6, 16, A[4]);
        p.hl(4, 8, 16, A[1]);
        for (let x = 6; x < 20; x += 4)
            p.vl(x, 6, 3, S[1]); // cage bars
    });
}
// Warm palette remap of the rear canvas around a lamp: every colour in the inner tier maps to a brighter, warmer counterpart and
// every colour in the outer tier to a milder one, with a checker-dithered edge between tiers. No alpha: each pixel stays opaque.
function worksWarmLight(rg, cx, cy, r1, r2, box) {
    const [bx, by, bw, bh] = box, img = rg.getImageData(bx, by, bw, bh), d = img.data, A = [217, 154, 62];
    const warm = (i, k) => { for (let c = 0; c < 3; c++)
        d[i + c] = Math.min(255, Math.round(d[i + c] + (A[c] - d[i + c]) * k + 10 * k)); };
    for (let y = 0; y < bh; y++)
        for (let x = 0; x < bw; x++) {
            const dist = Math.hypot((bx + x - cx) * 0.7, by + y - cy), i = (y * bw + x) * 4, odd = (x + y) & 1;
            if (d[i + 3] === 0)
                continue;
            if (dist < r1 - 1 || (dist < r1 + 1 && odd))
                warm(i, 0.42);
            else if (dist < r2 - 1 || (dist < r2 + 1 && odd))
                warm(i, 0.22);
        }
    rg.putImageData(img, bx, by);
}
// Reactor shell for the lower vessel: plate courses on concentric rings (seam, lit inner edge, rivets every 8 px of arc) and radial
// seams every 15 degrees, shaded from the top-left.
function worksReactorShell(rg, cx, cy, R, clip) {
    const S = WORKS_STEEL, [x0, y0, w, h] = clip;
    for (let y = y0; y < y0 + h; y++)
        for (let x = x0; x < x0 + w; x++) {
            const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
            if (d > R || dy > 0)
                continue;
            const ring = d % 32, ang = Math.atan2(-dy, dx) * 180 / Math.PI, radial = Math.abs(((ang + 7.5) % 15) - 7.5) * Math.PI / 180 * d;
            let c = dx < -d * 0.55 ? S[2] : S[1]; // the west flank faces the light
            if (d > R - 2)
                c = S[0];
            else if (ring < 1)
                c = S[0]; // course seam
            else if (ring < 2)
                c = dx < -d * 0.3 ? S[3] : S[2]; // lit edge of the course below the seam
            else if (radial < 0.6 && ring > 3)
                c = S[0];
            else if (ring > 4 && ring < 5 && Math.round(d * ang / 57.3) % 8 === 0)
                c = S[4]; // rivet row
            rg.fillStyle = c;
            rg.fillRect(x, y, 1, 1);
        }
}
// Dressing zones in world pixels: [x, y, w, h, kind]. Later zones paint over earlier ones where they overlap.
const WORKS_ZONES = [
    [0, 240, 2896, 192, 'coolant'], // leg 1 corridor, the channel and the sump
    [1344, 112, 1344, 128, 'assembly'], // leg 2 fabrication line and the bay
    [1360, 208, 112, 48, 'pocket'], // valve pocket, a lit room seen from below
    [1056, 48, 416, 48, 'duct'], // frost duct (its visible part)
    [1472, 0, 1728, 80, 'gantry'], // leg 3 core gantry
    [2688, 112, 208, 224, 'hall'], // riser hall and its projector shaft
    [3200, 0, 480, 272, 'vessel'], // lower vessel and the reactor shell
    [3680, 0, 2208, 176, 'deck'], // control deck consoles
    [3744, 0, 352, 80, 'core'], // the containment core in the cap
];
function paintWorksBackWalls(g, L) {
    const rear = makeCanvas(L.w * 16, L.h * 16), rg = rear.getContext('2d', { willReadFrequently: true }), R = ZENITH_WALL, S = WORKS_STEEL;
    const rect = (c, x, y, w, h) => { rg.fillStyle = c; rg.fillRect(x, y, w, h); };
    for (let y = 0; y < L.h * 16; y += 32)
        for (let x = 0; x < L.w * 16; x += 32) {
            const cell = 12 + Math.floor(hash2(x / 32, y / 32) * 3);
            rg.drawImage(zenithAtlasCanvas(), (cell % 4) * 32, 96, 32, 32, x, y, 32, 32);
        }
    // Pipe run: a steel barrel with a highlight line, a dark underside and flanges every 96 px.
    const pipe = (x, y, w) => {
        rect(R[1], x, y, w, 6);
        rect(R[3], x, y, w, 1);
        rect(R[0], x, y + 5, w, 1);
        for (let fx = x + 48; fx < x + w; fx += 96) {
            rect(S[0], fx, y - 2, 6, 10);
            rect(R[2], fx + 1, y - 1, 4, 8);
            rect(R[3], fx + 1, y - 1, 1, 8);
        }
    };
    const lamp = (x, y) => rg.drawImage(worksCagedLamp(), x, y);
    const strut = (x, y, h) => { rect(R[2], x, y, 4, h); rect(R[3], x, y, 1, h); };
    const rail = (x, y, w) => { rect(R[3], x, y, w, 2); rect(R[1], x, y + 2, w, 1); };
    for (const [x0, y0, w, h, kind] of WORKS_ZONES) {
        rg.save();
        rg.beginPath();
        rg.rect(x0, y0, w, h);
        rg.clip();
        if (kind === 'coolant') {
            pipe(x0, y0 + 8, w);
            pipe(x0, y0 + 56, w);
            for (let x = x0 + 40; x < x0 + w; x += 96)
                strut(x, y0 + 14, h - 14);
            for (let x = x0 + 60; x < x0 + w; x += 128)
                lamp(x, y0 + 20);
            for (let x = x0 + 128; x < x0 + w; x += 256)
                rg.drawImage(worksCoolantColumn(), x, y0 + 98);
        }
        else if (kind === 'assembly') {
            rail(x0, y0 + 10, w);
            for (let x = x0 + 16; x < x0 + w; x += 64)
                strut(x, y0 + 12, h - 12);
            for (let x = x0 + 40, i = 0; x < x0 + w; x += 128, i++) {
                rg.drawImage(worksFabricator(i & 1), x, y0 + 36);
                rg.drawImage(worksHoist(), x + 58, y0 + 9);
            }
        }
        else if (kind === 'pocket') {
            rg.drawImage(worksPocketLamp(), x0 + 44, y0);
            rg.restore();
            rg.save();
            worksWarmLight(rg, x0 + 56, y0 + 8, 20, 36, [x0, y0, w, h]);
        }
        else if (kind === 'duct') {
            rect(WORKS_COOLANT[3], x0, y0, w, 1);
            rect(WORKS_COOLANT[1], x0, y0 + 1, w, 1);
            rect(R[3], x0, y0 + h - 2, w, 2);
        }
        else if (kind === 'gantry') {
            rect(R[1], x0, y0 + 16, w, 4);
            for (let x = x0 + 8; x < x0 + w; x += 24)
                rect(R[2], x, y0 + 20, 2, 6);
            rail(x0, y0 + 64, w);
            for (let x = x0 + 16; x < x0 + w; x += 32)
                strut(x, y0 + 48, 16);
        }
        else if (kind === 'hall') {
            for (let x = x0 + 60; x < x0 + w; x += 96)
                rect(R[2], x, y0, 3, h);
            for (let y = y0 + 16; y < y0 + h; y += 32)
                rect(R[1], x0, y, w, 1);
            rect(R[3], x0 + 96, y0, 3, h);
            lamp(x0 + 88, y0 + 40);
            lamp(x0 + 78, y0 + 80);
            lamp(x0 + 68, y0 + 120);
        }
        else if (kind === 'vessel') {
            worksReactorShell(rg, x0 + w / 2, y0 + h + 40, 240, [x0, y0, w, h]);
            for (let x = x0 + 24; x < x0 + w; x += 96) {
                rect(S[0], x - 1, y0 + 8, 4, h - 8);
                rect(R[3], x, y0 + 8, 2, h - 8);
            }
        }
        else if (kind === 'deck') {
            for (let x = x0 + 40, i = 0; x < x0 + w; x += 96, i++)
                rg.drawImage(worksConsole(i % 3), x, y0 + 96);
        }
        else if (kind === 'core') { // containment core: concentric opaque rings around a lit centre
            const cx = x0 + w / 2, cy = y0 + 40;
            for (let y = cy - 36; y < cy + 36; y++)
                for (let x = cx - 36; x < cx + 36; x++) {
                    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
                    const c = d < 10 ? WORKS_SCREEN[4] : d < 18 ? WORKS_SCREEN[3] : d < 20 ? S[0] : d < 26 ? WORKS_SCREEN[2] : d < 28 ? S[0] : d < 34 ? S[2] : d < 35 ? S[0] : '';
                    if (c)
                        rect(c, x, y, 1, 1);
                }
        }
        rg.restore();
    }
    g.save();
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(rear, 0, 0);
    g.restore();
}
