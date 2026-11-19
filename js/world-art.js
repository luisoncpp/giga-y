'use strict';
// Generated world fixtures. All animation reads loaded-map age; drawing never updates records.
const WORLD_GATE_STYLES = {
    coolant: ['#246280', '#a8faff'], 'frozen-valve': ['#456eaa', '#e0f8ff'],
    magnet: ['#654487', '#e4bcff'], leaf: ['#487e52', '#d5f298'],
    sediment: ['#867347', '#d2efcf'], drain: ['#80613b', '#ffd793'],
    thorn: ['#5b733c', '#ffc08d'], socket: ['#736432', '#fff085'],
    mesh: ['#566c44', '#d5ff9b'], vent: ['#536b78', '#ace6d9'],
};
const WORLD_GATE_DEFAULTS = ['vent', 'thorn', 'frozen-valve', 'socket', 'leaf', 'drain', 'sediment', 'mesh', 'magnet'];
const WORLD_ART_CACHE = Object.create(null);
function worldGateSprite(record) {
    const style = WORLD_GATE_STYLES[record.style] ? record.style : WORLD_GATE_DEFAULTS[record.weapon];
    const w = record.rect[2] * 16, h = record.rect[3] * 16, key = `${style}:${record.weapon}:${w}:${h}:${!!record.open}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const [base, light] = WORLD_GATE_STYLES[style];
    const c = paint(w, h, p => {
        if (record.open)
            return;
        p.r(0, 0, w, h, '#101626');
        p.r(1, 1, w - 2, h - 2, base);
        p.hl(1, 1, w - 2, light);
        p.vl(1, 1, h - 2, light);
        p.vl(w - 2, 1, h - 2, shade(base, .5));
        if (['vent', 'coolant', 'frozen-valve'].includes(style)) {
            for (let y = 4; y < h - 2; y += 5) {
                p.hl(3, y, w - 6, '#152539');
                p.hl(3, y + 1, w - 6, light);
            }
            if (style === 'coolant')
                for (let y = 2; y < h; y += 8)
                    p.r(w - 4, y, 2, 3, '#ffffff');
            if (style === 'frozen-valve')
                for (let y = 3; y < h; y += 8)
                    p.vl(4 + (y % 3), y, 5, '#ffffff');
        }
        else if (style === 'mesh') {
            for (let y = 3; y < h - 2; y++)
                for (let x = 3; x < w - 2; x++)
                    if ((x + y) % 5 === 0 || (x - y + h) % 5 === 0)
                        p.px(x, y, light);
        }
        else if (style === 'leaf' || style === 'thorn') {
            for (let y = 3; y < h - 2; y += 6) {
                p.r(3, y, w - 6, 2, light);
                p.px(4, y - 1, '#ffffff');
                p.px(w - 5, y + 2, '#243828');
            }
            p.vl(w >> 1, 2, h - 4, '#263728');
            if (style === 'thorn')
                for (let y = 3; y < h - 2; y += 6) {
                    p.r(2, y, 2, 3, '#ffc08d');
                    p.r(w - 4, y - 1, 2, 3, '#ffc08d');
                }
        }
        else if (style === 'magnet' || style === 'socket') {
            p.vl(4, 3, h - 6, light);
            p.vl(w - 5, 3, h - 6, light);
            for (let y = 4; y < h - 3; y += 8) {
                p.hl(5, y, w - 10, '#18172e');
                p.r(w - 5, y, 2, 3, '#ffffff');
            }
        }
        else {
            for (let y = 3; y < h - 2; y += 5) {
                p.hl(3, y, w - 6, shade(base, .55));
                p.hl(4, y + 1, w - 7, light);
            }
            if (style === 'drain')
                p.vl(w >> 1, 2, h - 4, '#242631');
        }
        const icon = weaponIcon(record.weapon);
        p.r((w - 14) >> 1, (h - 14) >> 1, 14, 14, '#101626');
        p.g.drawImage(icon.c, (w - 12) >> 1, (h - 12) >> 1);
        p.r(2, 2, 2, 2, '#ffffff');
        p.r(w - 4, h - 4, 2, 2, light);
    }, null);
    return WORLD_ART_CACHE[key] = mkSpr(c, 0, 0);
}
function worldControlSprite(record, disabled) {
    const key = `control:${record.weapon}:${disabled}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(18, 18, p => {
        const color = disabled ? '#778293' : HERO_PALS[record.weapon][1];
        // An open circular mount signals a nonblocking control, unlike a filled passage barrier.
        blob(p, SH.and(SH.ell(9, 9, 8, 8), SH.not(SH.ell(9, 9, 6, 6))), ['#15182a', '#34404e', color, color, '#ffffff'], { flat: true });
        p.g.drawImage(weaponIcon(record.weapon).c, 3, 3);
        if (disabled) {
            p.r(2, 8, 14, 3, '#15182a');
            p.hl(3, 9, 12, '#b3bac8');
        }
        else {
            p.px(8, 1, '#ffffff');
            p.px(9, 17, color);
        }
    }, null), 9, 9);
}
function worldArrow(x, y, direction) {
    const dx = Math.sign(direction.x), dy = Math.sign(direction.y);
    if (!dx && !dy)
        return;
    ctx.fillStyle = direction.color || '#c6f7ff';
    for (let t = -2; t <= 2; t++)
        ctx.fillRect(Math.round(x + dx * t), Math.round(y + dy * t), 1, 1);
    for (const side of [-1, 1])
        for (let t = 1; t <= 2; t++) {
            const px = x + dx * (2 - t) - dy * side * t, py = y + dy * (2 - t) + dx * side * t;
            ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
        }
}
function worldOutline(rect, color) {
    const [x, y, w, h] = rect;
    ctx.fillStyle = '#11182a';
    ctx.fillRect(x - 1, y - 1, w + 2, 1);
    ctx.fillRect(x - 1, y + h, w + 2, 1);
    ctx.fillRect(x - 1, y, 1, h);
    ctx.fillRect(x + w, y, 1, h);
    ctx.fillStyle = color;
    for (let i = 0; i < w; i += 4) {
        ctx.fillRect(x + i, y, Math.min(2, w - i), 1);
        ctx.fillRect(x + i, y + h - 1, Math.min(2, w - i), 1);
    }
    for (let i = 0; i < h; i += 4) {
        ctx.fillRect(x, y + i, 1, Math.min(2, h - i));
        ctx.fillRect(x + w - 1, y + i, 1, Math.min(2, h - i));
    }
    for (const X of [x, x + w - 3])
        for (const Y of [y, y + h - 3])
            ctx.fillRect(X, Y, 3, 3);
}
function worldGimmickSprite(gimmick, age) {
    const g = gimmick;
    const state = worldGimmickState(g, age), [, , w, h] = g.rect;
    const frame = state === 'active' || state === 'warning' ? (Math.floor(age / 6) & 3) : 0;
    const key = `${g.kind}:${w}:${h}:${g.direction || 0}:${state}:${frame}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const c = paint(w, h, p => {
        const active = state === 'active', warning = state === 'warning', live = active || warning;
        const metal = '#8b9ba9', dim = '#434f61', color = active ? '#fff0c4' : warning ? '#ffc968' : metal;
        if (g.kind === 'fan') {
            const x = g.direction < 0 ? w - 8 : 0;
            p.r(x, 0, 8, h, '#162238');
            p.vl(x, 0, h, metal);
            p.vl(x + 7, 0, h, metal);
            for (let y = 6; y < h; y += 14) {
                p.hl(x + 2, y, 4, live ? '#91e5ee' : dim);
                p.vl(x + 3 + (live ? frame & 1 : 0), y - 2, 5, metal);
            }
            if (active)
                for (let y = 5; y < h; y += 12)
                    for (let x = 10 + frame * 2; x < w - 9; x += 24)
                        p.hl(x, y, 10, '#377e93');
        }
        else if (g.kind === 'thorn') {
            p.r(0, h - 4, w, 4, '#354e39');
            p.hl(0, h - 4, w, '#8fac64');
            for (let x = 4; x < w; x += 8) {
                if (active)
                    for (let y = 1; y < h - 4; y++) {
                        p.hl(x - Math.min(3, y >> 2), y, Math.min(7, 1 + (y >> 1)), '#9bc571');
                        p.px(x, y, '#f0e6aa');
                    }
                else {
                    p.r(x - 2, h - 8, 4, 4, warning ? '#ffd078' : '#678352');
                    if (warning)
                        p.px(x, h - 9 - (frame & 1), '#fff4c9');
                }
            }
        }
        if (state === 'disabled') {
            p.r(w / 2 - 3, h - 5, 6, 4, '#172335');
            p.hl(w / 2 - 2, h - 3, 4, '#9aa6b4');
        }
    }, null);
    return WORLD_ART_CACHE[key] = mkSpr(c, 0, 0);
}
function drawWorldGimmick(gimmick, age) {
    const g = gimmick;
    if (g.kind === 'pulse' || g.kind === 'strike' || g.kind === 'physics')
        return; // water is drawn over the actors by drawWorldWater()
    if (g.kind === 'conveyor') {
        if (G.level.theme === 'water')
            drawWorldChannel(g, age);
        else
            drawWorldBelt(g, age);
        return;
    }
    if (g.kind === 'crusher') {
        drawWorldCrusherTell(g, age);
        return;
    }
    if (g.kind === 'force') {
        if (g.skin === 'spore')
            drawWorldSpore(g, age);
        else if (g.skin === 'wind')
            drawWorldWind(g, age);
        else if (g.skin === 'blower')
            drawWorldBlower(g, age);
        else if (g.skin === 'geyser')
            drawWorldGeyser(g, age);
        else if (g.skin === 'current')
            drawWorldCurrent(g, age);
        else
            drawWorldSteam(g, age);
        return;
    }
    if (g.kind === 'bounce') {
        if (g.skin === 'fungus')
            drawWorldFungus(g, age);
        else if (g.skin === 'bumper')
            drawWorldBumper(g, age);
        else
            drawWorldVent(g, age);
        return;
    }
    const state = worldGimmickState(g, age), rect = [Math.round(g.rect[0] - G.camx), Math.round(g.rect[1] - G.camy), g.rect[2], g.rect[3]];
    const [x, y, w, h] = rect;
    drawSpr(worldGimmickSprite(g, age), x, y);
    if (state === 'warning' || (state === 'active' && g.kind !== 'conveyor'))
        worldOutline(rect, g.kind === 'fan' ? '#9aeeef' : state === 'warning' ? '#ffc968' : '#ffe9c0');
    if (g.kind === 'fan' && ['active', 'warning'].includes(state)) {
        for (let X = x + 16; X < x + w - 2; X += 24)
            worldArrow(X, y + h / 2, { x: g.direction, y: 0 });
    }
}
function worldPlatformSkin(g) { return g.skin || (G.level.theme === 'fire' ? 'ladle' : G.level.theme === 'ice' ? 'floe' : G.level.theme === 'wind' ? 'airship' : G.level.theme === 'water' ? 'raft' : 'rail'); }
// Ladle carrier: riveted deck over a glowing slag trough; carriers roll on wheels, lifts hang from a hoist.
function worldLadleSprite(disabled, wheels) {
    const key = `ladle:${disabled}:${wheels}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(32, 12, p => {
        p.r(0, 0, 32, 8, '#140d11');
        p.r(1, 1, 30, 6, '#5a4648');
        p.hl(1, 1, 30, '#d3a97c');
        p.hl(2, 2, 28, '#8a6a5c');
        p.hl(1, 6, 30, '#2e2328');
        p.r(6, 3, 20, 3, '#24161a');
        p.hl(7, 4, 18, disabled ? '#4a3a36' : '#ff9a3a');
        p.hl(8, 5, 16, disabled ? '#3a2a2a' : '#b8401a');
        for (const x of [2, 28]) {
            p.r(x, 3, 2, 2, disabled ? '#5a4a4a' : '#ffd36a');
            p.px(x, 3, '#fff4c8');
        }
        if (wheels)
            for (const x of [5, 23]) {
                p.r(x, 7, 4, 5, '#140d11');
                p.r(x + 1, 8, 2, 3, '#7a5a48');
                p.px(x + 1, 8, '#d9b48a');
            }
        else {
            p.r(13, 7, 6, 3, '#140d11');
            p.hl(14, 8, 4, '#8a6a5c');
        }
    }, null), 16, 0);
}
// Ice floe: packed-snow top over a slab of glacial ice with a ragged underside and small hanging icicles. The
// 32x8 deck is the collision box; the icy underside hangs a few px below it. Lamps sit in dark recesses so the
// ride (amber) and shuttle (teal) cues stay readable on blue ice.
const WORLD_FLOE = {
    k: '#173a78', d: '#2f6cb8', b: '#4a8cd0', m: '#5aa8dc', l: '#78c4ec', h: '#9cd8f4', g: '#d8f4ff',
    snow: '#ffffff', snowM: '#f4faff', snowS: '#c4daee', snowD: '#8aa8c8',
};
const FLOE_ICICLES = [[3, 5], [8, 3], [13, 6], [19, 4], [24, 5], [28, 3]]; // [centre x, length]
function worldFloeSprite(disabled, ride = false) {
    const key = 'floe:' + disabled + (ride ? ':ride' : '');
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(32, 14, p => {
        const F = WORLD_FLOE, lamp = ride ? '#ffb040' : '#87e5d7', spec = ride ? '#fff0b0' : '#ffffff';
        const snowDepth = (x) => 2 + (hash2(x, 3) < 0.35 ? 1 : 0);
        const bottom = (x) => 7 + (hash2(x + 9, 4) < 0.3 ? 1 : 0);
        const ice = {}; // hanging icicle per column: [length below row 7, offset from its centre]
        for (const [cx0, len] of FLOE_ICICLES)
            for (const dx of [-1, 0, 1])
                ice[cx0 + dx] = [dx ? len - 2 : len, dx];
        for (let x = 0; x < 32; x++) {
            const hang = ice[x], last = Math.max(bottom(x), hang ? 7 + hang[0] : 0), sd = snowDepth(x);
            for (let y = 0; y <= last; y++) {
                let c;
                if (y < sd)
                    c = y === 0 ? (hash2(x, 8) < 0.15 ? F.snowM : F.snow) : y === 1 ? F.snowM : F.snowS;
                else if (y === last)
                    c = F.k;
                else if (y > 7)
                    c = hang[1] < 0 ? F.h : hang[1] > 0 ? F.d : F.l;
                else
                    c = y <= sd ? F.h : y <= 4 ? F.l : y <= 5 ? F.m : y === 6 ? F.b : F.d;
                if (y >= sd && y <= 7 && y < last && ((x + y * 2) % 11 === 3))
                    c = F.g; // glint
                p.px(x, y, c);
            }
        }
        for (const x of [0, 31])
            for (let y = 2; y <= 7; y++)
                p.px(x, y, F.k);
        p.px(1, 7, F.k);
        p.px(30, 7, F.k);
        for (const x of [3, 26]) {
            p.r(x - 1, 3, 5, 4, '#0f2a58');
            p.r(x, 3, 3, 3, disabled ? '#475362' : lamp);
            p.px(x, 3, disabled ? '#939da7' : spec);
        }
        p.hl(11, 5, 10, F.b);
        p.hl(13, 5, 6, F.h);
    }, null), 16, 0);
}
function worldPlatformSprite(disabled, ride = false) {
    const key = 'platform:' + disabled + (ride ? ':ride' : '');
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(32, 8, p => {
        // Ride lifts wear amber lamps (the "step on" colour) where timed shuttles show teal.
        const lamp = ride ? '#ffb040' : '#87e5d7', spec = ride ? '#fff0b0' : '#ffffff';
        p.r(0, 0, 32, 8, '#101a2b');
        p.hl(1, 0, 30, '#d0e9e7');
        p.r(1, 2, 30, 4, '#647e8d');
        p.hl(3, 6, 26, '#344254');
        for (const x of [3, 26]) {
            p.r(x, 2, 3, 3, disabled ? '#475362' : lamp);
            p.px(x, 2, disabled ? '#939da7' : spec);
        }
        p.hl(10, 3, 12, '#283f54');
    }, null), 16, 0);
}
// Ride lift cue: an amber arrow bobbing over the deck says "step on" at stop 0; lamps flash during the
// start tell; direction arrows show travel. A timed shuttle never shows the amber arrow.
function drawWorldRideCue(actor, g, state) {
    const x = Math.round(actor.x + 16 - G.camx), y = Math.round(actor.y - G.camy);
    if (state === 'idle0' || state === 'tell')
        worldArrow(x, y - 7 + ((G.t >> 3) & 1), { x: 0, y: 1, color: '#ffb040' });
    if (state === 'tell' && (G.t >> 1) & 1) {
        ctx.fillStyle = '#fff0b0';
        for (const X of [x - 13, x + 10])
            ctx.fillRect(X, y + 2, 3, 3);
    }
    if (state === 'travel01' || state === 'travel10') {
        const dir = state === 'travel01' ? 1 : -1;
        worldArrow(x, y - 6, { x: dir * (g.centerX1 - g.centerX0), y: dir * (g.topY1 - g.topY0), color: '#c6f7ff' });
    }
}
function drawWorldPlatform(actor) {
    const g = actor.meta, age = G.level.playAge, state = worldGimmickState(g, age), ride = g.mode === 'ride';
    if (worldPlatformSkin(g) === 'ladle') {
        const vertical = g.topY0 !== g.topY1;
        if (vertical) {
            // Hoist cable from a pulley above the highest stop.
            const R = FOUNDRY_RIG, x = Math.round(actor.x + 16 - G.camx), top = Math.round(Math.min(g.topY0, g.topY1) - 30 - G.camy), y = Math.round(actor.y - G.camy);
            ctx.fillStyle = R.k;
            ctx.fillRect(x - 1, top, 3, y - top);
            ctx.fillStyle = R.l;
            ctx.fillRect(x, top, 1, y - top);
            for (let Y = y - 4 - ((age >> 1) & 3); Y > top; Y -= 4) {
                ctx.fillStyle = R.h;
                ctx.fillRect(x, Y, 1, 1);
            }
            ctx.fillStyle = R.k;
            ctx.fillRect(x - 21, top - 7, 43, 5);
            ctx.fillStyle = R.m;
            ctx.fillRect(x - 20, top - 6, 41, 3);
            ctx.fillStyle = R.h;
            ctx.fillRect(x - 20, top - 6, 41, 1);
            worldDisc(x, top, 4, R.k);
            worldDisc(x, top, 3, R.l);
            ctx.fillStyle = R.s;
            ctx.fillRect(x, top, 1, 1);
        }
        drawW(worldLadleSprite(!!(g.disabled || g.unpowered), !vertical), actor.x + 16, actor.y);
    }
    else if (worldPlatformSkin(g) === 'floe')
        drawW(worldFloeSprite(!!(g.disabled || g.unpowered), ride), actor.x + 16, actor.y);
    else if (worldPlatformSkin(g) === 'raft') {
        drawRaftWake(actor, state, age);
        drawW(worldRaftSprite(!!(g.disabled || g.unpowered), ride), actor.x + 16, actor.y);
    }
    else if (worldPlatformSkin(g) === 'airship') {
        drawW(worldAirshipSprite(!!(g.disabled || g.unpowered), ride), actor.x + 16, actor.y);
        drawAirshipWash(actor, g, state, age);
    }
    else
        drawW(worldPlatformSprite(!!(g.disabled || g.unpowered), ride), actor.x + 16, actor.y);
    if (ride) {
        if (!g.disabled && !g.unpowered)
            drawWorldRideCue(actor, g, state);
        return;
    }
    if (state === 'dwell0' || state === 'dwell1') {
        const next = state === 'dwell0' ? 1 : -1;
        worldArrow(Math.round(actor.x + 16 - G.camx), Math.round(actor.y - 6 - G.camy), { x: next * (g.centerX1 - g.centerX0), y: next * (g.topY1 - g.topY0), color: '#fff09c' });
    }
}
// Floe endpoint stop mark: a frost bar of pale dashes under the stop, in place of the steel rail mark.
function drawWorldFrostMark(x, y) {
    ctx.fillStyle = '#4a8cd0';
    ctx.fillRect(x - 18, y + 7, 36, 1);
    ctx.fillStyle = '#d8f4ff';
    for (let i = -18; i < 18; i += 4)
        ctx.fillRect(x + i, y + 7, 2, 1);
    ctx.fillStyle = '#2f6cb8';
    ctx.fillRect(x - 17, y + 8, 34, 1);
}
function worldCoilSprite(powered) {
    const key = 'storm-coil:' + powered;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(16, 16, p => {
        p.r(2, 2, 12, 12, '#111b2b');
        p.hl(3, 3, 10, '#6b8098');
        p.r(4, 5, 8, 7, '#24364d');
        p.vl(6, 5, 7, powered ? '#69fff0' : '#71839a');
        p.vl(9, 5, 7, powered ? '#d9ffff' : '#39495e');
        p.hl(5, 12, 6, powered ? '#7dfff0' : '#45556b');
        if (powered) {
            p.px(7, 1, '#ffffff');
            p.px(8, 0, '#9afff4');
        }
        else {
            p.px(7, 1, '#ffce69');
            p.px(8, 0, '#ffedb1');
        }
    }, null), 0, 0);
}
// ---- Hard-light skin (pulse, skin hardlight): a projected cyan panel that joins its lit neighbours into one bridge ----
// A near-white walkable top over a pale lip, a cyan body with dark scan rows every third row, a glassy diagonal sheen that repeats every
// 16 px (so it runs on across joined cells) and a dark underside. Only an end with no lit neighbour gets a frame column and a projector
// clamp, so a travelling bridge reads as one span that grows, not a row of tiles. The blink frame is the same panel one ramp tier
// brighter (a palette remap, never a flat block). The warning tell (drawWorldPulseTell) is opaque corner brackets that brighten in
// three tiers as the cell's on time nears, plus a dashed top edge over the last ten ticks.
const WORLD_HARDLIGHT = { k: '#0b3552', d: '#0f5c84', m: '#1f9cc8', l: '#7feeff', h: '#d4fbff', w: '#ffffff' };
function worldHardLightSprite(blink, joinL = false, joinR = false) {
    const key = `hardlight:${blink}:${joinL}:${joinR}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const H = WORLD_HARDLIGHT, up = blink ? { [H.k]: H.d, [H.d]: H.m, [H.m]: H.l, [H.l]: H.h, [H.h]: H.w, [H.w]: H.w } : {};
    const c = (col) => up[col] || col;
    return WORLD_ART_CACHE[key] = mkSpr(paint(16, 16, p => {
        for (let y = 0; y < 16; y++)
            for (let x = 0; x < 16; x++) {
                let col = y === 0 ? H.w : y === 1 ? H.h : y === 2 ? H.l : y >= 14 ? H.k : y === 13 ? H.d : y % 3 === 2 ? H.d : H.m;
                const sheen = (x + y) & 15; // one two-pixel glassy streak per cell, unbroken by the scan rows, continuous across joined cells
                if (y > 2 && y < 13 && (sheen === 6 || sheen === 7))
                    col = col === H.d ? H.m : H.l;
                if ((x === 0 && !joinL) || (x === 15 && !joinR))
                    col = y === 0 ? H.h : y >= 14 ? H.k : x === 0 ? H.l : H.d; // lit left frame, shaded right
                p.px(x, y, c(col));
            }
        for (const [x, open] of [[0, !joinL], [14, !joinR]])
            if (open) { // projector clamp mid-height on an open end
                p.r(x, 6, 2, 4, c(H.d));
                p.px(x, 6, c(H.w));
                p.px(x + 1, 7, c(H.h));
                p.px(x, 9, c(H.k));
            }
        if (!joinL)
            p.g.clearRect(0, 15, 1, 1);
        if (!joinR)
            p.g.clearRect(15, 15, 1, 1);
    }, null), 0, 0);
}
// Warning tell before a cell turns on: four 3 px corner brackets in the cell (tiers d, m, l by ticks left), and from 10 ticks a
// dashed top edge where the walkable top will appear.
function drawWorldPulseTell(x, y, ticks) {
    const H = WORLD_HARDLIGHT;
    ctx.fillStyle = ticks > 20 ? H.d : ticks > 10 ? H.m : H.l;
    for (const [cx, cy, dx, dy] of [[0, 0, 1, 1], [15, 0, -1, 1], [0, 15, 1, -1], [15, 15, -1, -1]]) {
        ctx.fillRect(x + cx + (dx < 0 ? -2 : 0), y + cy, 3, 1);
        ctx.fillRect(x + cx, y + cy + (dy < 0 ? -2 : 0), 1, 3);
    }
    if (ticks <= 10) {
        ctx.fillStyle = H.h;
        for (let i = 4; i < 12; i += 3)
            ctx.fillRect(x + i, y, 2, 1);
    }
}
function drawWorldPulse(g, age) {
    const elapsed = age - 60 - (g.delay || 0), period = g.period || 1;
    const phase = ((elapsed % period) + period) % period, lit = new Set();
    if (g.skin === 'hardlight' && elapsed >= 0)
        for (const cell of g.cells || [])
            if (pulseCellActive(cell, phase))
                lit.add(cell.rect[1] * 4096 + cell.rect[0]);
    for (const cell of g.cells || []) {
        const [col, row] = cell.rect;
        const active = elapsed >= 0 && pulseCellActive(cell, phase);
        const warningIn = elapsed >= 0 ? pulseTicksToOn(cell, period, phase) : Infinity, warningOut = active ? pulseTicksToOff(cell, period, phase) : Infinity;
        const x = col * 16 - G.camx, y = row * 16 - G.camy;
        if (g.skin === 'card' || g.skin === 'bulb') {
            drawWorldHoloCell(g.skin, col, row, x, y, active, warningIn, warningOut);
            continue;
        }
        if (active) {
            const blink = warningOut <= 20 && warningOut > 0 && (G.t >> 1) % 2 === 0;
            if (g.skin === 'hardlight')
                drawSpr(worldHardLightSprite(blink, lit.has(row * 4096 + col - 1), lit.has(row * 4096 + col + 1)), Math.round(x), Math.round(y));
            else {
                ctx.fillStyle = blink ? '#6b7594' : '#243953';
                ctx.fillRect(x, y, 16, 16);
                ctx.fillStyle = blink ? '#d8e7ff' : '#55e9ff';
                ctx.fillRect(x + 1, y + 1, 14, 2);
                ctx.fillStyle = '#87f7ff';
                ctx.fillRect(x + 2, y + 4, 12, 1);
                ctx.fillRect(x + 2, y + 11, 12, 1);
                ctx.fillStyle = '#243953';
                ctx.fillRect(x + 3, y + 6, 10, 4);
            }
        }
        else if (warningIn > 0 && warningIn <= 30 && g.skin === 'hardlight')
            drawWorldPulseTell(Math.round(x), Math.round(y), warningIn);
        else if (warningIn > 0 && warningIn <= 30) {
            const a = Math.max(0.12, (30 - warningIn) / 30);
            ctx.globalAlpha = a;
            ctx.strokeStyle = '#8df8ff';
            ctx.strokeRect(Math.round(x) + 1.5, Math.round(y) + 1.5, 13, 13);
            ctx.globalAlpha = 1;
        }
    }
}
// Laser beam (strike, skin laser; Zenith Citadel): an emitter at the rect top (a ceiling housing, or a halo drone when the rect starts at
// y0) and a receiver plate at the bottom. Warning charges the lens in three steps over the 45-tick warning, with a dashed guide line; the
// active beam is a white core between magenta edges with green inner lines and sparks at the plate. Dark, it is only emitter and plate.
const LASER_ART = { plate: '#2b1d3f', housing: '#5a3a86', lit: '#b28cda', core: '#fff6ff', mag: '#ff4fd8', grn: '#50ff98', dim: '#5a2f66', mid: '#a24a9a' };
function drawWorldLaser(g, age) {
    const rect = g.rect, x = Math.round(rect[0] - G.camx), y = Math.round(rect[1] - G.camy), w = rect[2], h = rect[3];
    const elapsed = age - 60 - (g.delay || 0), period = g.period || 1;
    const phase = ((elapsed + (g.phaseOffset || 0)) % period + period) % period;
    const warning = elapsed >= 0 && phase < (g.warning || 0), active = elapsed >= 0 && phase >= (g.warning || 0) && phase < (g.warning || 0) + (g.active || 0);
    const cx = x + (w >> 1), A = LASER_ART;
    ctx.fillStyle = rect[1] === 0 ? A.lit : A.housing; // a halo drone on the Crown, a ceiling housing elsewhere
    ctx.fillRect(cx - 6, y, 12, 4);
    ctx.fillStyle = A.plate;
    ctx.fillRect(cx - 6, y + h - 3, 12, 3);
    if (active) {
        ctx.fillStyle = A.grn;
        ctx.fillRect(cx - 5, y + h - 3, 10, 1);
    }
    if (warning) {
        const step = 1 + Math.floor(phase / 15);
        ctx.fillStyle = step === 3 ? A.mag : step === 2 ? A.mid : A.dim;
        ctx.fillRect(cx - step, y + 4, 2 * step, 2);
        ctx.fillStyle = A.mag;
        for (let py = y + 7; py < y + h - 4; py += 6)
            if (((py >> 1) + G.t) & 2)
                ctx.fillRect(cx - 1, py, 2, 3);
        return;
    }
    if (active) {
        ctx.fillStyle = A.core;
        ctx.fillRect(cx - 2, y + 4, 4, 2);
        ctx.fillStyle = A.mag;
        ctx.fillRect(x, y, 1, h);
        ctx.fillRect(x + w - 1, y, 1, h);
        ctx.fillStyle = A.grn;
        ctx.fillRect(x + 1, y, 1, h);
        ctx.fillRect(x + w - 2, y, 1, h);
        ctx.fillStyle = A.core;
        ctx.fillRect(x + 2, y, w - 4, h);
        ctx.fillStyle = A.grn;
        for (let i = 0; i < 3; i++)
            ctx.fillRect(cx - 5 + ((G.t * 3 + i * 4) % 10), y + h - 5 - ((G.t + i * 3) & 3), 1, 1);
    }
}
function drawWorldStrike(g, age) {
    if (g.skin === 'laser') {
        drawWorldLaser(g, age);
        return;
    }
    const rect = g.rect, x = Math.round(rect[0] - G.camx), y = Math.round(rect[1] - G.camy), w = rect[2], h = rect[3];
    const elapsed = age - 60 - (g.delay || 0), period = g.period || 1;
    const phase = ((elapsed + (g.phaseOffset || 0)) % period + period) % period;
    const warning = elapsed >= 0 && phase < (g.warning || 0), active = elapsed >= 0 && phase >= (g.warning || 0) && phase < (g.warning || 0) + (g.active || 0);
    const blink = (G.t >> 1) & 1;
    for (const nx of [x - 5, x + w - 3]) {
        ctx.fillStyle = active ? '#f4ffff' : warning && blink ? '#ffd66b' : '#768ba6';
        ctx.fillRect(nx, y, 8, 7);
        ctx.fillStyle = active ? '#83faff' : '#26394e';
        ctx.fillRect(nx + 2, y + 2, 4, 3);
    }
    if (warning) {
        ctx.fillStyle = blink ? '#ffe68b' : '#7395b7';
        for (let py = y + 8; py < y + h - 3; py += 8)
            ctx.fillRect(x + 3, py, 2, 3);
    }
    else if (active) {
        ctx.fillStyle = '#dfffff';
        ctx.fillRect(x + 1, y, 6, h);
        ctx.fillStyle = '#54dfff';
        ctx.fillRect(x, y, 1, h);
        ctx.fillRect(x + 7, y, 1, h);
    }
}
// ---- Overgrown Bioforge hook functions ----
// Each is called once per record per frame with world state already resolved; the art lives in bioforge-hazards.ts. They keep the
// camera/onscreen contract of the other world draws (nothing is drawn when the record is offscreen) and never advance state.
// Snapper: `g.state` is armed|tell|active|rest and `g.snapT` the ticks spent in it; the bite is `g.rect`, the trigger zone `g.trigger`.
function drawWorldSnapper(g) { bioforgeDrawSnapper(G.level, g); }
// Bramble: draws the cells of `m` that have not been removed; `L.brambleBurn` lists cells about to catch fire.
function drawWorldBramble(L, m) { bioforgeDrawBramble(L, m); }
// Spore updraft (force, skin spore): warning|active|off timing from the world clock; puffballs at the foot, spores rise while active.
function drawWorldSpore(g, age) { bioforgeDrawSpore(g, age); }
// Fungus cap (bounce, skin fungus): a cap over the pad cells (`g.rect`, 32 x 16); ventCompress() squashes it after each launch.
function drawWorldFungus(g, age) { bioforgeDrawFungus(g, age); }
function drawWorldMechanics() {
    const L = G.level;
    if (!L)
        return;
    if (L.theme === 'water')
        drawWorldWaterBack(L);
    for (const gate of L.gates || [])
        drawW(worldGateSprite(gate), gate.rect[0] * 16, gate.rect[1] * 16);
    for (const control of L.controls || [])
        drawW(worldControlSprite(control, L.disabledGimmicks.has(control.controls)), (control.rect[0] + control.rect[2] / 2) * 16, (control.rect[1] + control.rect[3] / 2) * 16);
    for (const m of L.materials || [])
        if (!m.shattered) {
            if (m.kind === 'coil')
                drawW(worldCoilSprite(!!m.powered), m.rect[0] * 16, m.rect[1] * 16);
            else if (m.kind === 'jet')
                drawWorldJet(m);
            else if (m.kind === 'bramble')
                drawWorldBramble(L, m);
            else {
                const x = m.rect[0] * 16, y = m.rect[1] * 16, w = m.rect[2] * 16, h = m.rect[3] * 16;
                drawW(m.kind === 'ice' ? worldIceBlockSprite(w, h) : worldCrackedSprite(w, h), x, y);
                drawArmorMaterialDetails(m.kind, x, y, w, h);
            }
        }
    for (const g of L.gimmicks || []) {
        if (g.kind === 'pulse') {
            drawWorldPulse(g, L.playAge);
            continue;
        }
        if (g.kind === 'strike') {
            if (g.mode === 'trigger')
                drawWorldSnapper(g);
            else
                drawWorldStrike(g, L.playAge);
            continue;
        }
        if (g.kind === 'collapse') {
            drawWorldSlab(g);
            continue;
        }
        if (g.kind === 'tremor') {
            drawWorldTremor(g);
            continue;
        }
        if (g.kind === 'physics') { // water is drawn over the actors by drawWorldWater(); the wells and the low-gravity bay draw here
            if (worldIsWell(g)) {
                if (g.skin === 'flux')
                    drawWorldFlux(g, L.playAge);
                else
                    drawWorldWheel(g, L.playAge);
            }
            else if (g.skin === 'lowgrav')
                drawWorldLowGrav(g, L.playAge);
            continue;
        }
        if (g.kind !== 'platform') {
            drawWorldGimmick(g, L.playAge);
            continue;
        }
        if (worldPlatformSkin(g) === 'ladle')
            continue; // the Foundry paints its own rails and stops
        const state = worldGimmickState(g, L.playAge);
        for (const endpoint of [0, 1]) {
            const x = Math.round(g[('centerX' + endpoint)] - G.camx), y = Math.round(g[('topY' + endpoint)] - G.camy);
            const lit = !g.unpowered && (g.mode === 'ride' ? (endpoint === 0 ? state === 'idle0' || state === 'tell' : state === 'dwell1') : state === 'dwell' + endpoint);
            if (worldPlatformSkin(g) === 'raft')
                continue; // rafts ride the waterline; their stops need no rail mark
            if (worldPlatformSkin(g) === 'floe') {
                drawWorldFrostMark(x, y);
                ctx.fillStyle = lit ? '#fff09c' : g.disabled ? '#738091' : '#d8f4ff';
                ctx.fillRect(x - 2, y + 8, 4, 2);
                continue;
            }
            if (worldPlatformSkin(g) === 'airship') {
                drawWorldAirshipMark(x, y, lit, !!(g.disabled || g.unpowered));
                continue;
            }
            ctx.fillStyle = '#28384d';
            ctx.fillRect(x - 18, y + 7, 36, 2);
            ctx.fillStyle = lit ? '#fff09c' : g.disabled || g.unpowered ? '#738091' : '#77b5bf';
            ctx.fillRect(x - 2, y + 8, 4, 2);
        }
    }
    drawWorldRubble(L);
    drawWorldDebris(L);
}
function drawArmorMaterialDetails(kind, wx, wy, w, h) {
    if (kind !== 'reinforced' && kind !== 'brittle')
        return;
    const x = Math.round(wx - G.camx), y = Math.round(wy - G.camy);
    if (kind === 'reinforced') {
        ctx.fillStyle = '#d4e0e8';
        ctx.fillRect(x + 2, y + 2, w - 4, 2);
        ctx.fillRect(x + 2, y + h - 4, w - 4, 2);
        ctx.fillStyle = '#42576b';
        ctx.fillRect(x + 3, y + 6, w - 6, 2);
        for (let px = x + 5; px < x + w - 2; px += 12) {
            ctx.fillStyle = '#effff8';
            ctx.fillRect(px, y + 3, 2, 2);
        }
        return;
    }
    ctx.fillStyle = '#e8e0c8';
    for (let px = x + 5; px < x + w - 3; px += 13) {
        ctx.fillRect(px, y + 3, 1, 5);
        ctx.fillRect(px - 2, y + 7, 3, 1);
        ctx.fillRect(px + 1, y + 8, 1, 4);
    }
}
// ---- Mechanic art (hazards-rework.md): the tell belongs to the mechanic, the look to the skin ----
// Screen-space filled pixel disc for procedural puffs.
function worldDisc(x, y, r, color) {
    ctx.fillStyle = color;
    for (let dy = -r; dy <= r; dy++) {
        const hw = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.6));
        ctx.fillRect(Math.round(x) - hw, Math.round(y) + dy, hw * 2 + 1, 1);
    }
}
function worldCycle(g, age) {
    return Math.max(0, age - worldGraceAge(g)) % (WORLD_GIMMICK_CYCLES[g.kind] || 1);
}
// Belt: cleats travel at the belt's real speed; rail lamps march the same way.
function worldBeltSprite(w, dir, frame) {
    const key = `belt:${w}:${dir}:${frame}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, 9, p => {
        p.r(0, 0, w, 9, '#151017');
        p.r(1, 1, w - 2, 4, '#2b2630');
        p.hl(1, 0, w - 2, '#9095a0');
        const off = ((frame * dir) % 8 + 8) % 8;
        for (let x = -8 + off; x < w; x += 8) {
            p.r(x + 1, 1, 3, 4, '#5a5c68');
            p.hl(x + 1, 1, 3, '#b3b7c2');
            p.px(x + 3, 4, '#3a3a46');
        }
        p.hl(1, 5, w - 2, '#3c3440');
        p.r(1, 6, w - 2, 3, '#4a3634');
        p.hl(1, 6, w - 2, '#7a5240');
        for (let x = 8, i = 0; x < w - 8; x += 8, i++) {
            const lit = ((i - dir * (frame >> 1)) % 4 + 4) % 4 === 0;
            p.r(x, 7, 2, 1, lit ? '#ffc04a' : '#5a3a2a');
        }
        for (const X of [0, w - 7]) {
            p.r(X, 0, 7, 9, '#151017');
            p.r(X + 1, 1, 5, 7, '#6d6f79');
            p.hl(X + 2, 1, 3, '#b3b7c2');
            const spoke = [[2, 2], [4, 2], [4, 5], [2, 5]][(frame * dir % 4 + 4) % 4];
            p.r(X + 3, 4, 1, 1, '#151017');
            p.px(X + spoke[0], spoke[1] + 1, '#2b2630');
        }
    }, null), 0, 0);
}
function drawWorldBelt(g, age) {
    const live = g.state === 'active' || worldGimmickState(g, age) === 'active';
    const frame = live ? Math.floor(age * CONVEYOR_SPEED) % 8 : 0;
    drawSpr(worldBeltSprite(g.rect[2], g.direction, frame), Math.round(g.rect[0] - G.camx), Math.round(g.rect[1] - G.camy));
}
// The floor under a crusher column: the first solid cell at or below its bottom edge. A jammed gate (the barbican) stops above its
// floor, so its shadow falls on the floor below the slammed head. A column that already rests on a floor gets its bottom back.
function worldCrusherFloorY(g) {
    const L = G.level, r = g.rect, col = Math.floor((r[0] + r[2] / 2) / 16);
    for (let row = Math.floor((r[1] + r[3]) / 16); row < L.h; row++)
        if (isSolidT(tileAt2(L, col, row)))
            return row * 16;
    return r[1] + r[3];
}
// Crusher tell, shared by every skin: a floor shadow that darkens and widens,
// blinking footprint brackets, and grit shaken loose from the head.
// A trapdoor is itself the floor that drops: its brackets blink at the trap's edges on the floor it is flush with, and it casts no
// shadow, since its landing is the floor of a room below that the player cannot see (a shadow there would show through the cover).
function drawWorldCrusherTell(g, age) {
    const state = worldGimmickState(g, age);
    if (state !== 'warning' && state !== 'slam')
        return;
    const trap = g.skin === 'trapdoor', ramparts = trap || g.skin === 'portcullis';
    const r = g.rect, x = Math.round(r[0] - G.camx), w = r[2];
    const floor = Math.round((trap ? r[1] + CRUSHER_HEADROOM : worldCrusherFloorY(g)) - G.camy);
    const k = state === 'slam' ? 1 : worldCycle(g, age) / 45;
    const sw = Math.round(w * (0.55 + 0.45 * k)), sx = x + ((w - sw) >> 1);
    if (!trap) {
        ctx.globalAlpha = 0.3 + 0.5 * k;
        ctx.fillStyle = '#0a0507';
        ctx.fillRect(sx, floor, sw, 3);
        ctx.fillRect(sx + 3, floor + 3, sw - 6, 2);
        ctx.globalAlpha = 0.25 + 0.6 * k;
        ctx.fillStyle = '#ff5a22';
        ctx.fillRect(sx + 1, floor - 1, sw - 2, 1);
        ctx.globalAlpha = 1;
    }
    if ((age >> (k > 0.6 ? 1 : 2)) & 1) {
        ctx.fillStyle = '#ffb040';
        for (const X of [x - 1, x + w])
            ctx.fillRect(X, floor - 5, 1, 5);
        for (const X of [x - 1, x + w - 2])
            ctx.fillRect(X, floor - 1, 3, 1);
    }
    if (state === 'warning') {
        // a sluice leaf sheds water; a Ramparts grille sheds pale violet masonry grit (from the trap, down its slot)
        const head = Math.round(r[1] + CRUSHER_HEADROOM + CRUSHER_HEAD - G.camy);
        const fall = (trap ? Math.round(r[1] + r[3] - G.camy) : floor) - head;
        for (let i = 0; i < 4; i++) {
            const py = head + ((age * 2 + i * 13) % Math.max(1, fall));
            ctx.fillStyle = g.skin === 'sluice' ? '#70c8c2' : ramparts ? RAMPARTS_ARMOR[i & 1 ? 4 : 5] : '#8a6a58';
            ctx.fillRect(x + 3 + ((i * 11) % (w - 6)), py, 1, 2);
        }
    }
}
// Forge press head: riveted cap, hazard band, ribbed body and a die face that heats up.
function worldForgeHeadSprite(w, heat) {
    const key = `forge:${w}:${heat}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, CRUSHER_HEAD, p => {
        p.r(0, 0, w, CRUSHER_HEAD, '#140d11');
        p.r(1, 1, w - 2, 4, '#5e4c4f');
        p.hl(1, 1, w - 2, '#b0927f');
        p.hl(1, 4, w - 2, '#3e3036');
        for (const x of [3, w - 5]) {
            p.r(x, 2, 2, 2, '#e0bc90');
            p.px(x + 1, 3, '#6d4d3c');
        }
        for (let y = 5; y < 10; y++)
            for (let x = 1; x < w - 1; x++)
                p.px(x, y, ((x + y) >> 2) & 1 ? '#2a1d1f' : '#e9a72f');
        p.hl(1, 5, w - 2, '#140d11');
        p.hl(1, 10, w - 2, '#140d11');
        p.r(1, 11, w - 2, 5, '#4b3c42');
        p.vl(1, 11, 5, '#7b6460');
        p.vl(w - 2, 11, 5, '#2d2328');
        for (let x = 6; x < w - 4; x += 6) {
            p.vl(x, 11, 5, '#3a2e34');
            p.vl(x + 1, 11, 5, '#5c4a4f');
        }
        const [base, glow] = [['#3a2a2c', '#4e3534'], ['#5c2a1e', '#a8401c'], ['#8a3416', '#ff7a2a'], ['#c8541a', '#ffd36a']][heat];
        p.r(1, 16, w - 2, 3, base);
        p.hl(2, 18, w - 4, glow);
        for (let x = 3; x < w - 3; x += 4)
            p.px(x, 17, '#140d11');
    }, null), 0, 0);
}
function drawWorldCrusher(e) {
    if (e.meta.skin === 'ram') {
        drawWorldRam(e);
        return;
    }
    if (e.meta.skin === 'sluice') {
        drawWorldSluice(e);
        return;
    }
    if (e.meta.skin === 'portcullis' || e.meta.skin === 'trapdoor') {
        drawWorldGrille(e);
        return;
    }
    const g = e.meta, age = G.level.playAge, state = worldGimmickState(g, age), t = worldCycle(g, age);
    const heat = state === 'warning' ? Math.min(3, Math.floor(t / 12)) : state === 'slam' || state === 'hold' ? 3 :
        state === 'rise' ? Math.max(0, 3 - Math.floor((t - 83) / 10)) : 0;
    const jitter = state === 'warning' && t > 20 ? ((age >> 1) & 1 ? 1 : -1) : 0;
    const x = Math.round(e.x - G.camx) + jitter, y = Math.round(e.y - G.camy), top = Math.round(g.rect[1] - G.camy), w = e.w;
    // Cylinder collar and polished ram; grime bands ride with the ram so travel reads clearly.
    const mid = x + (w >> 1);
    ctx.fillStyle = '#140d11';
    ctx.fillRect(mid - 8, top, 16, 9);
    ctx.fillStyle = '#5e4c4f';
    ctx.fillRect(mid - 7, top, 14, 8);
    ctx.fillStyle = '#a7897a';
    ctx.fillRect(mid - 7, top + 6, 14, 1);
    ctx.fillStyle = '#3a2e34';
    ctx.fillRect(mid - 7, top + 2, 14, 1);
    const rod = y - top - 8;
    if (rod > 0) {
        ctx.fillStyle = '#140d11';
        ctx.fillRect(mid - 4, top + 8, 8, rod);
        ctx.fillStyle = '#9aa1ab';
        ctx.fillRect(mid - 3, top + 8, 6, rod);
        ctx.fillStyle = '#e8edf2';
        ctx.fillRect(mid - 2, top + 8, 1, rod);
        ctx.fillStyle = '#5d6370';
        ctx.fillRect(mid + 2, top + 8, 1, rod);
        ctx.fillStyle = '#6f7580';
        for (let Y = y - 5; Y > top + 9; Y -= 7)
            ctx.fillRect(mid - 3, Y, 6, 1);
    }
    drawSpr(worldForgeHeadSprite(w, heat), x, y);
}
// ---- Citadel Ramparts crusher skins: `portcullis` (a violet-steel grille) and `trapdoor` (the same grille set flush in the floor) ----
// Colours come from the approved Ramparts ramps (stage-art.ts): violet armor for the grille, bronze for winches and chains, rear navy
// for the dark slot. The amber lamp and the heated spear tips are the shared crusher tell cues.
// The 20 px head is the grille's bottom rail with spear-tipped bars below it and nothing above it, so a lowered gate never reads as a
// solid grille: below the winch only the rail, its bars and the chains show. The rail's top two rows repeat the walkway cap, because
// riders stand on it. The winch is an open frame (a beam carrying a drum, on posts where the lane is open beside it), so the room
// behind it stays visible and it never looks like a block in the air.
const RAMPARTS_CHAIN = { ...CITADEL_RIG, k: RAMPARTS_BRONZE[0], m: RAMPARTS_BRONZE[1], l: RAMPARTS_BRONZE[2], h: RAMPARTS_BRONZE[3] };
// `lugs`: x of each bronze lifting lug on the rail (where a hoist chain meets it).
function worldPortcullisHeadSprite(w, heat, lugs) {
    const key = `portcullis:${w}:${heat}:${lugs}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const A = RAMPARTS_ARMOR, B = RAMPARTS_BRONZE, R = CITADEL_RIG;
    // spear tips, light and dark: cold steel at rest, then amber to white heat through the warning (the shared heat ramp)
    const [tipL, tipD] = [[A[5], A[3]], [R.haz, R.hazD], [R.lamp, R.haz], [R.lampH, R.lamp]][heat];
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, CRUSHER_HEAD, p => {
        // rail: the walkway cap, a violet beam lit at its west end and shaded at its east end, a black seam under it
        p.hl(0, 0, w, A[6]);
        p.hl(0, 1, w, A[4]);
        p.r(0, 2, w, 2, A[3]);
        p.hl(0, 4, w, A[2]);
        p.hl(0, 5, w, A[1]);
        p.hl(0, 6, w, A[0]);
        p.vl(0, 1, 5, A[5]);
        p.vl(w - 1, 1, 5, A[1]);
        // bars every 7 px, each with a bronze collar and a spear point; a rivet over each bar
        for (let bx = 0; bx + 3 <= w; bx += 7) {
            p.vl(bx, 7, 9, A[5]);
            p.vl(bx + 1, 7, 9, A[4]);
            p.vl(bx + 2, 7, 9, A[2]);
            p.px(bx, 12, B[3]);
            p.px(bx + 1, 12, B[2]);
            p.px(bx + 2, 12, B[1]);
            p.px(bx, 16, tipL);
            p.px(bx + 1, 16, tipL);
            p.px(bx + 2, 16, tipD);
            p.px(bx + 1, 17, tipL);
            p.px(bx + 1, 18, tipL);
            p.px(bx + 1, 19, tipD);
            p.px(bx + 1, 3, A[5]);
        }
        for (const lx of lugs) {
            p.vl(lx - 1, 2, 4, B[3]);
            p.vl(lx, 2, 4, B[2]);
            p.vl(lx + 1, 2, 4, B[1]);
            p.px(lx, 3, B[4]);
        }
    }, null), 0, 0);
}
// The gate winch over a lane (w + 4 wide, CRUSHER_HEADROOM tall, transparent below the drum): a bronze beam, dark on top because it
// is not a ledge, with bearing hangers carrying a violet-steel drum. Its two chain wraps sit over the hoist chains (x + 6, x + w - 7);
// `phase` (0..2) moves the drum's ribs and links, so the drum turns while the head travels.
function worldPortcullisWinchSprite(w, phase) {
    const key = `portcullis-winch:${w}:${phase}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const B = RAMPARTS_BRONZE, hw = w + 4, mid = hw >> 1;
    return WORLD_ART_CACHE[key] = mkSpr(paint(hw, CRUSHER_HEADROOM, p => {
        p.r(0, 0, hw, 5, B[0]);
        p.r(1, 1, hw - 2, 2, B[2]);
        p.hl(1, 3, hw - 2, B[1]);
        p.vl(1, 1, 3, B[3]);
        for (const x of [3, hw - 4])
            p.px(x, 2, B[4]);
        p.r(mid - 2, 1, 4, 4, B[0]); // lamp socket; the lamp is drawn live
        worldWinchDrum(p, 5, hw - 6, 5, phase, [8, hw - 9]);
        for (const x of [1, hw - 5]) {
            p.r(x, 4, 4, 11, B[0]);
            p.vl(x + 1, 5, 9, B[3]);
            p.vl(x + 2, 5, 9, B[2]);
            p.px(x + 1, 9, B[4]);
        }
    }, null), 0, 0);
}
// A drum lying along x from x0 to x1 under a beam (rows y0..y0 + 9): bronze flanges, a cylinder-shaded violet barrel with ribs that
// roll with `phase`, and a bronze chain wrap over each hoist chain at `wraps`.
function worldWinchDrum(p, x0, x1, y0, phase, wraps) {
    const A = RAMPARTS_ARMOR, B = RAMPARTS_BRONZE, shades = [5, 4, 4, 3, 2, 1];
    p.r(x0, y0 + 1, x1 - x0 + 1, 8, A[0]);
    shades.forEach((s, i) => p.hl(x0 + 1, y0 + 2 + i, x1 - x0 - 1, A[(i + phase) % 3 === 0 ? s - 1 : s]));
    for (const cx of wraps)
        for (let i = 0; i < 6; i++)
            p.hl(cx - 1, y0 + 2 + i, 3, (i + phase) & 1 ? B[3] : i > 3 ? B[1] : B[2]);
    for (const x of [x0, x1]) {
        p.vl(x, y0, 10, B[0]);
    }
    p.vl(x0 + 1, y0 + 1, 8, B[3]);
    p.vl(x1 - 1, y0 + 1, 8, B[1]);
}
// The trapdoor's low winch frame (w + 8 wide, 20 tall, from 8 px under the column top down to the floor it is flush with): a post on
// each side of the trap, a beam across, and one small drum over the trap's single chain.
function worldTrapdoorFrameSprite(w, phase) {
    const key = `trapdoor-frame:${w}:${phase}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const B = RAMPARTS_BRONZE, fw = w + 8, fh = CRUSHER_HEADROOM - 8, mid = fw >> 1;
    return WORLD_ART_CACHE[key] = mkSpr(paint(fw, fh, p => {
        for (const x of [0, fw - 4]) {
            p.r(x, 0, 4, fh, B[0]);
            p.vl(x + 1, 1, fh - 3, B[3]);
            p.vl(x + 2, 1, fh - 3, B[2]);
            p.hl(x + 1, fh - 2, 2, B[1]);
        }
        p.r(0, 0, fw, 5, B[0]);
        p.r(1, 1, fw - 2, 2, B[2]);
        p.hl(1, 3, fw - 2, B[1]);
        p.vl(1, 1, 3, B[3]);
        for (const x of [6, fw - 7])
            p.px(x, 2, B[4]);
        worldWinchDrum(p, mid - 6, mid + 5, 3, phase, [mid]);
    }, null), 0, 0);
}
// A hoist chain from a drum down to a head: links flash, and the chain rattles sideways while the tell runs (jitter).
function drawWorldHoist(R, cxp, yTop, yBottom, jitter) {
    for (let Y = yTop; Y < yBottom; Y++) {
        const k = (yBottom - Y) % 6, jx = jitter && ((Y >> 2) & 1) ? jitter : 0;
        if (k < 3) {
            ctx.fillStyle = R.k;
            ctx.fillRect(cxp - 1 + jx, Y, 3, 1);
            ctx.fillStyle = k === 1 ? R.l : R.h;
            ctx.fillRect(cxp + jx, Y, 1, 1);
        }
        else {
            ctx.fillStyle = k === 4 ? R.h : R.m;
            ctx.fillRect(cxp + jx, Y, 1, 1);
            ctx.fillStyle = R.k;
            ctx.fillRect(cxp + 1 + jx, Y, 1, 1);
        }
    }
}
// The slot a column runs in: each cell of its path that is open between solid cells on both sides gets a rear-navy shaft with a lit
// west-facing jamb, so a raised or lowered gate shows a recess in the masonry instead of the sky through the wall or floor.
function drawWorldGateSlot(L, r) {
    const Q = RAMPARTS_REAR, c0 = Math.floor(r[0] / 16), c1 = Math.floor((r[0] + r[2] - 1) / 16), x = Math.round(r[0] - G.camx), w = r[2];
    const solid = (c, row) => isSolidT(tileAt2(L, c, row));
    for (let row = Math.floor(r[1] / 16); row * 16 < r[1] + r[3]; row++) {
        if (!solid(c0 - 1, row) || !solid(c1 + 1, row))
            continue;
        let open = true;
        for (let c = c0; c <= c1; c++)
            if (solid(c, row))
                open = false;
        if (!open)
            continue;
        const y0 = Math.max(r[1], row * 16), y = Math.round(y0 - G.camy), h = Math.min(r[1] + r[3], row * 16 + 16) - y0;
        ctx.fillStyle = Q[0];
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = Q[1];
        ctx.fillRect(x + 1, y, 1, h);
        ctx.fillRect(x + 2, Math.round(row * 16 + 8 - G.camy), w - 4, 1);
        ctx.fillStyle = Q[2];
        ctx.fillRect(x + w - 3, y, 2, h);
    }
}
// Winch posts: one beside the lane wherever the cells next to the winch are open, standing on the first floor below it (up to three
// rows down). Where the lane runs through masonry the beam is socketed into the wall instead.
function drawPortcullisPosts(L, r, top) {
    const B = RAMPARTS_BRONZE, row0 = Math.floor((r[1] + 8) / 16);
    for (const wx of [r[0] - 4, r[0] + r[2]]) {
        const col = Math.floor((wx + 2) / 16);
        if (isSolidT(tileAt2(L, col, row0)))
            continue;
        let floor = -1;
        for (let row = row0; row <= row0 + 3 && floor < 0; row++)
            if (isSolidT(tileAt2(L, col, row)))
                floor = row * 16;
        if (floor < 0)
            continue;
        const x = Math.round(wx - G.camx), sf = Math.round(floor - G.camy), h = sf - top + 1;
        ctx.fillStyle = B[0];
        ctx.fillRect(x, top - 1, 4, h);
        ctx.fillStyle = B[3];
        ctx.fillRect(x + 1, top, 1, h - 3);
        ctx.fillStyle = B[2];
        ctx.fillRect(x + 2, top, 1, h - 3);
        ctx.fillStyle = B[1];
        ctx.fillRect(x + 1, sf - 2, 2, 1);
    }
}
// The same heat ramp and rattle as the other crushers; the winch drums turn with the head's travel.
function drawWorldGrille(e) {
    const g = e.meta, L = G.level, age = L.playAge, state = worldGimmickState(g, age), t = worldCycle(g, age), R = CITADEL_RIG;
    const trap = g.skin === 'trapdoor', lit = state === 'warning' ? ((age >> 2) & 1) === 1 : state === 'slam' || state === 'hold';
    const heat = state === 'warning' ? Math.min(3, Math.floor(t / 12)) : state === 'slam' || state === 'hold' ? 3 : state === 'rise' ? Math.max(0, 3 - Math.floor((t - 83) / 10)) : 0;
    const jitter = state === 'warning' && t > 20 ? ((age >> 1) & 1 ? 1 : -1) : 0;
    const x = Math.round(e.x - G.camx), y = Math.round(e.y - G.camy), top = Math.round(g.rect[1] - G.camy), w = e.w;
    const phase = Math.floor(Math.max(0, e.y - g.rect[1] - CRUSHER_HEADROOM) / 2) % 3;
    drawWorldGateSlot(L, g.rect);
    if (trap) {
        drawWorldHoist(RAMPARTS_CHAIN, x + (w >> 1), top + 20, y, jitter);
        drawSpr(worldTrapdoorFrameSprite(w, phase), x - 4, top + 8);
    }
    else {
        for (const cxp of [x + 6, x + w - 7])
            drawWorldHoist(RAMPARTS_CHAIN, cxp, top + 14, y, jitter);
        drawPortcullisPosts(L, g.rect, top);
        drawSpr(worldPortcullisWinchSprite(w, phase), x - 2, top);
        ctx.fillStyle = lit ? R.lamp : RAMPARTS_BRONZE[1];
        ctx.fillRect(x + (w >> 1) - 1, top + 2, 2, 2);
        if (lit) {
            ctx.fillStyle = R.lampH;
            ctx.fillRect(x + (w >> 1) - 1, top + 2, 1, 1);
        }
    }
    drawSpr(worldPortcullisHeadSprite(w, heat, trap ? [w >> 1] : [6, w - 7]), x + jitter, y);
}
// Steam updraft: a grate whose slits glow before and during a burst, sputters as
// the tell, then a rising column of puffs. The puffs move up; no arrows needed.
function worldGrateSprite(w, glow) {
    const key = `grate:${w}:${glow}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, 5, p => {
        p.r(0, 0, w, 5, FOUNDRY_RIG.k);
        p.hl(1, 0, w - 2, FOUNDRY_RIG.h);
        p.hl(1, 4, w - 2, FOUNDRY_RIG.d);
        for (let x = 2; x < w - 2; x += 3)
            p.r(x, 1, 2, 3, ['#3a2622', '#c0502a', '#ffb860'][glow]);
    }, null), 0, 0);
}
function drawWorldSteam(g, age) {
    const state = worldGimmickState(g, age), t = worldCycle(g, age);
    const r = g.rect, x = Math.round(r[0] - G.camx), y = Math.round(r[1] - G.camy), w = r[2], h = r[3], floor = y + h, mid = x + w / 2;
    if (state === 'active') {
        const n = Math.ceil(h / 6) + 2, ramp = Math.min(1, (t - 45) / 12);
        // Back to front: shadow lobes, then bodies, then highlights, so puffs merge into one plume.
        const puffs = [];
        for (let i = 0; i < n; i++) {
            const f = ((age * 1.8 + i * (h / n)) % h) / h;
            if (f > ramp || (f > 0.8 && ((age + i) & 1)))
                continue;
            const size = 1.5 + 5 * Math.sin(Math.PI * Math.min(1, f * 1.15)) + (i % 3) * 0.7;
            const rad = Math.max(1, Math.min((w >> 1) - 3, Math.floor(size)));
            const side = (i & 1 ? 1 : -1) * (1 + f * 4), py = floor - 5 - f * (h - 8);
            puffs.push([mid + side + Math.sin(age * 0.08 + i * 2.3) * 2, py, rad, f]);
        }
        for (const [px, py, rad] of puffs)
            worldDisc(px + 1, py + 1, rad + 1, '#6f7b82');
        for (const [px, py, rad, f] of puffs)
            worldDisc(px, py, rad, f < 0.6 ? '#e9e6df' : '#bfcacd');
        for (const [px, py, rad, f] of puffs)
            if (rad > 2 && f < 0.75)
                worldDisc(px - 1, py - 1, rad - 2, '#ffffff');
        ctx.fillStyle = '#ffffff';
        for (const sx of [x + 2, x + w - 3])
            for (let k = 0; k < 3; k++)
                ctx.fillRect(sx, floor - 8 - ((age * 3 + k * 23 + sx) % Math.max(1, h - 10)), 1, 4);
    }
    else if (state === 'warning') {
        for (let i = 0; i < 3; i++) {
            if ((((t >> 2) + i) % 3) === 0)
                continue;
            const k = (t * 1.5 + i * 11) % 24, rad = 1 + (k > 12 ? 1 : 0);
            worldDisc(mid - 6 + i * 6 + 1, floor - 6 - k + 1, rad, '#6f7b80');
            worldDisc(mid - 6 + i * 6, floor - 6 - k, rad, '#d9dee0');
        }
    }
    else {
        const k = (age >> 1) % 20;
        ctx.fillStyle = '#6a6f72';
        ctx.fillRect(Math.round(mid + Math.sin(age * 0.05) * 3), floor - 6 - k, 1, 2);
    }
    const glow = state === 'active' ? 2 : state === 'warning' ? ((age >> 3) & 1 ? 2 : 1) : 0;
    drawSpr(worldGrateSprite(w, glow), x, floor - 4);
}
// ---- Sky Turbine skins: wind force zones, spring vents and airship decks ----
// Sky Turbine's gameplay skins share the stage's slate-steel and copper ramps (`WIND_STEEL`, `WIND_COPPER`, wind-art.ts), so
// they read as the same material as the terrain. Cyan lamps and white/amber air streaks are the only added cue colours.
// Every pixel is opaque; there is no alpha blending and no anti-aliasing, so the streaks stay readable over sky and walls.
const WORLD_WIND = {
    k: WIND_STEEL[0], d: WIND_STEEL[2], m: WIND_STEEL[3], b: WIND_STEEL[4], l: WIND_STEEL[5], h: '#c4d0d6', w: '#ffffff', hole: '#070a10',
    brassD: WIND_COPPER[2], brass: WIND_COPPER[4], brassL: WIND_COPPER[5], amber: '#ffb040', amberL: '#fff0b0',
    lampD: '#1f3a4a', lamp: '#4fc4d4', lampL: '#aef6f6', air: '#a9dbe2', airSh: '#3f7088',
};
// Fill a world-space rect with one colour, skipping every cell of solid terrain so air effects never paint over walls.
function worldClearFill(L, x, y, w, h, color) {
    ctx.fillStyle = color;
    const camx = Math.round(G.camx), camy = Math.round(G.camy);
    for (let r = Math.floor(y / 16); r <= Math.floor((y + h - 1) / 16); r++)
        for (let c = Math.floor(x / 16); c <= Math.floor((x + w - 1) / 16); c++) {
            if (isSolidT(tileAt2(L, c, r)))
                continue;
            const x0 = Math.max(x, c * 16), x1 = Math.min(x + w, c * 16 + 16), y0 = Math.max(y, r * 16), y1 = Math.min(y + h, r * 16 + 16);
            ctx.fillRect(x0 - camx, y0 - camy, x1 - x0, y1 - y0);
        }
}
// One streak along the zone's push axis: pale tail, bright body, white head (amber while flashing a warning), plus a
// dotted dark line beside it so it keeps contrast on pale sky. `lane` is the perpendicular world coordinate.
function drawWindStreak(L, g, lane, a0, len, thick, head, faint) {
    const W = WORLD_WIND, r = g.rect, horiz = g.dir[0] !== 0, sign = horiz ? g.dir[0] : g.dir[1];
    const lo = horiz ? r[0] : r[1], hi = lo + (horiz ? r[2] : r[3]);
    const seg = (s, e, color, off = 0) => {
        s = Math.max(s, lo);
        e = Math.min(e, hi);
        if (e <= s)
            return;
        if (horiz)
            worldClearFill(L, s, lane + off, e - s, thick, color);
        else
            worldClearFill(L, lane + off, s, thick, e - s, color);
    };
    if (faint) {
        seg(a0, a0 + len, W.air);
        return;
    }
    const tail = Math.max(2, Math.floor(len * 0.4));
    if (sign > 0) {
        seg(a0, a0 + tail, W.air);
        seg(a0 + tail, a0 + len - 2, W.h);
        seg(a0 + len - 2, a0 + len, head);
    }
    else {
        seg(a0, a0 + 2, head);
        seg(a0 + 2, a0 + len - tail, W.h);
        seg(a0 + len - tail, a0 + len, W.air);
    }
    for (let a = a0 + 3; a < a0 + len - 2; a += 2)
        seg(a, a + 1, W.airSh, thick);
}
// Streak field of one zone. Active/always: dense and long; warning: short, thick, flashing; off: a few faint drifters.
function drawWindStreaks(L, g, state, age) {
    const r = g.rect, horiz = g.dir[0] !== 0, sign = horiz ? g.dir[0] : g.dir[1];
    const span = horiz ? r[2] : r[3], across = horiz ? r[3] : r[2], origin = horiz ? r[1] : r[0];
    const live = state === 'active', warning = state === 'warning';
    const speed = live ? 3 : warning ? 1.4 : 0.6, thick = warning ? 2 : 1, flash = warning && ((age >> 2) & 1) === 1;
    let lane = 0;
    for (let off = horiz ? 3 : 4; off < across - 1; off += 6, lane++) {
        if (!live && !warning && lane % 3 !== 0)
            continue;
        const phase = hash2(lane * 7 + r[0], 31 + r[1]);
        const len = warning ? 5 + Math.floor(phase * 4) : live ? 12 + Math.floor(phase * 10) : 4 + Math.floor(phase * 3);
        const count = Math.max(1, Math.round(span / (live ? 72 : 96))), period = span + len + 8;
        for (let q = 0; q < count; q++) {
            if (warning && ((lane + q + (age >> 3)) & 1))
                continue; // alternate lanes blink during the warning
            const s = Math.floor(age * speed + phase * period + q * period / count) % period;
            const a0 = sign > 0 ? (horiz ? r[0] : r[1]) - len + s : (horiz ? r[0] + r[2] : r[1] + r[3]) - s;
            drawWindStreak(L, g, origin + off, a0, len, thick, flash ? WORLD_WIND.amber : WORLD_WIND.w, !live && !warning);
        }
    }
}
// Where the zone's wind sock stands: a mast on the floor beside the upwind edge (inside the rect, else just outside), or
// a free brass node at the zone's edge when no floor is within three tiles.
function worldWindMast(L, g) {
    const r = g.rect, dx = g.dir[0], row = Math.floor((r[1] + r[3] - 1) / 16);
    const xs = dx ? (dx > 0 ? [r[0] + 4, r[0] - 5] : [r[0] + r[2] - 5, r[0] + r[2] + 4]) : [r[0] + 3, r[0] + r[2] + 3];
    let best = null; // the highest floor wins (a dip or pit beside the edge is skipped)
    for (const x of xs)
        for (let rr = row; rr <= row + 3; rr++)
            if (isSolidT(tileAt2(L, Math.floor(x / 16), rr))) {
                if (!best || rr * 16 < best.base)
                    best = { x, base: rr * 16, y: rr * 16 };
                break;
            }
    return best || { x: xs[1], base: null, y: r[1] + (r[3] >> 1) };
}
// Wind sock: four striped segments hanging limp, lifting toward the wind as the gust approaches, flying flat while it blows.
function drawWindSock(L, g, state, age) {
    const W = WORLD_WIND, [dx, dy] = g.dir, mast = worldWindMast(L, g);
    const lift = state === 'active' ? 1 : state === 'warning' ? 0.25 + 0.65 * Math.min(1, worldCycle(g, age) / 44) : 0;
    const camx = Math.round(G.camx), camy = Math.round(G.camy);
    let ax = mast.x - camx, ay = mast.y - camy - 2;
    if (mast.base !== null) {
        const top = mast.base - camy - 14;
        ctx.fillStyle = W.k;
        ctx.fillRect(ax - 1, top - 1, 4, 15);
        ctx.fillStyle = W.b;
        ctx.fillRect(ax, top, 1, 14);
        ctx.fillStyle = W.d;
        ctx.fillRect(ax + 1, top, 1, 14);
        ctx.fillStyle = W.brass;
        ctx.fillRect(ax, top - 1, 2, 2);
        ctx.fillStyle = W.brassL;
        ctx.fillRect(ax, top - 1, 1, 1);
        ay = top + 2;
        ax += 1;
    }
    else {
        ctx.fillStyle = W.k;
        ctx.fillRect(ax - 2, ay - 2, 5, 5);
        ctx.fillStyle = W.brass;
        ctx.fillRect(ax - 1, ay - 1, 3, 3);
        ctx.fillStyle = W.brassL;
        ctx.fillRect(ax - 1, ay - 1, 1, 1);
    }
    // The sock's angle swings from hanging down toward the wind as it lifts (an updraft swings it up through the side).
    const aim = Math.PI / 2 + (Math.atan2(dx ? 0 : dy, dx) - Math.PI / 2) * lift, vx = Math.cos(aim), vy = Math.sin(aim);
    const flap = lift > 0.9, cells = [];
    for (let i = 0; i < 4; i++) {
        const size = i < 2 ? 4 : 3, d = 2 + i * 3, wob = flap ? ((((age >> 2) + i) & 1) - 0.5) : 0;
        cells.push([Math.round(ax + vx * d - size / 2 - vy * wob), Math.round(ay + vy * d - size / 2 + vx * wob), size, i]);
    }
    ctx.fillStyle = W.k;
    for (const [x, y, s] of cells)
        ctx.fillRect(x - 1, y - 1, s + 2, s + 2);
    const flash = state === 'warning' && ((age >> 2) & 1) === 1;
    for (const [x, y, s, i] of cells) {
        ctx.fillStyle = (i + (flash ? 1 : 0)) & 1 ? W.amber : W.w;
        ctx.fillRect(x, y, s, s);
    }
}
// Square 16x16 fan housing: bevelled steel frame, two lamps in the top corners, brass bolts and a blade recess. A powered
// fan spins (frames 0..3, lamps lit); an unpowered one stands still (frame -1) behind dark lamps.
function worldFanSprite(frame, lit) {
    const key = `fan:${frame}:${lit}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const W = WORLD_WIND;
    return WORLD_ART_CACHE[key] = mkSpr(paint(16, 16, p => {
        p.r(0, 0, 16, 16, W.k);
        p.r(1, 1, 14, 14, W.m);
        p.hl(1, 1, 14, W.l);
        p.vl(1, 1, 14, W.b);
        p.hl(1, 14, 14, W.d);
        p.vl(14, 1, 14, W.d);
        // Round intake: dark bore with a lit upper-left lip, rotor blades turned a quarter-step per frame.
        p.circ(8, 8, 6, W.k);
        p.circ(8, 8, 5, W.hole);
        const rot = (frame < 0 ? 0 : frame) * Math.PI / 8 + Math.PI / 16;
        for (let y = 0; y < 16; y++)
            for (let x = 0; x < 16; x++) {
                const dx = x - 7.5, dy = y - 7.5, r = Math.hypot(dx, dy);
                if (r > 4.6 || r < 1.8)
                    continue;
                const th = ((Math.atan2(dy, dx) - rot) % (Math.PI / 2) + Math.PI / 2) % (Math.PI / 2);
                if (th < Math.PI * 0.2 + (r - 2) * 0.05)
                    p.px(x, y, frame < 0 ? W.b : dx + dy < 0 ? W.h : W.l);
            }
        p.r(7, 7, 2, 2, W.brass);
        p.px(7, 7, W.brassL);
        for (const x of [2, 12]) {
            p.r(x, 2, 2, 2, lit ? W.lamp : W.lampD);
            if (lit)
                p.px(x, 2, W.lampL);
        }
        for (const [x, y] of [[2, 12], [13, 12]]) {
            p.px(x, y, W.brass);
        }
    }, null), 0, 0);
}
// Fan base on the floor edge of the zone: one housing per 16 px column. Powered fans spin.
function drawWindFans(g, state, age) {
    const r = g.rect, powered = state !== 'unpowered', y = Math.round(r[1] + r[3] - 16 - G.camy);
    const frame = powered ? (age >> 1) & 3 : -1;
    for (let x = 0; x < r[2]; x += 16)
        drawSpr(worldFanSprite(frame, powered), Math.round(r[0] + x - G.camx), y);
}
// Force zone, `wind` skin. State comes from the mechanic (worldGimmickState); the skin only draws it.
function drawWorldWind(g, age) {
    const L = G.level, state = worldGimmickState(g, age);
    if (!worldOnScreen(g.rect))
        return;
    if (g.powered || state === 'unpowered')
        drawWindFans(g, state, age);
    if (state === 'unpowered')
        return;
    drawWindStreaks(L, g, state, age);
    drawWindSock(L, g, state, age);
}
// ---- Citadel Ramparts blower (force skin `blower`) ----
// A bronze fan cowl at the zone's upwind edge, fixed to the masonry: standing on a floor, hung under a lintel, or bolted to the face of
// a pit wall; a pure updraft gets a louvred grate on the floor across the zone instead. Spots inside a crusher column are skipped, so a
// cowl never sits in a gate's lane. The cowl is round, darker than any walkway and has no lit top, so it never reads as a crate or a
// block to stand on. Its louvres are shut while the gust is off and open over an amber glow (blinking through the warning). Streaks run
// along any `dir`, and gold pennants on a pole (on a rod under a hung cowl) hang limp, lift through the warning and fly along the gust.
// Colours are the Ramparts bronze, armor and rear ramps; white streak heads and the amber glow are the cue colours.
// Every pixel of air skips solid cells, so the gusts never paint over walls.
const RAMPARTS_AIR = { head: WORLD_WIND.w, body: RAMPARTS_ARMOR[6], tail: RAMPARTS_ARMOR[5], shade: RAMPARTS_ARMOR[1], warn: CITADEL_RIG.lamp };
// `louvre`: 0 shut, 1 open and dark, 2 open over the glow. `mount` picks the fixing: a plinth, a hanger plate or a wall bracket.
function worldBlowerSprite(mount, louvre) {
    const key = `blower:${mount}:${louvre}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const B = RAMPARTS_BRONZE, Q = RAMPARTS_REAR, R = CITADEL_RIG;
    return WORLD_ART_CACHE[key] = mkSpr(paint(16, 16, p => {
        if (mount === 'ceiling') {
            p.r(2, 0, 12, 4, B[0]);
            p.hl(3, 1, 10, B[1]);
            p.hl(3, 2, 10, B[2]);
        }
        else if (mount === 'left') {
            p.r(0, 2, 4, 12, B[0]);
            p.vl(1, 3, 10, B[2]);
            p.vl(2, 3, 10, B[1]);
        }
        else if (mount === 'right') {
            p.r(12, 2, 4, 12, B[0]);
            p.vl(13, 3, 10, B[2]);
            p.vl(14, 3, 10, B[1]);
        }
        else {
            p.r(2, 12, 12, 4, B[0]);
            p.hl(3, 13, 10, B[2]);
            p.hl(3, 14, 10, B[1]);
        }
        for (let y = 0; y < 16; y++)
            for (let x = 0; x < 16; x++) {
                const dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy);
                if (d > 7.2)
                    continue;
                let c = B[0];
                if (d <= 6.2 && d > 4.3)
                    c = dx + dy < -2.5 ? B[3] : dx + dy > 2.5 ? B[1] : B[2];
                else if (d <= 3.4)
                    c = louvre === 0 ? ((y & 1) ? B[1] : B[2]) : (y & 1) ? (louvre === 2 ? R.lamp : Q[0]) : B[3];
                p.px(x, y, c);
            }
        p.px(4, 3, B[4]);
    }, null), 0, 0);
}
// Updraft grate, w x 5, standing on the floor under the zone: a bronze frame with a row of louvre slots.
function worldBlowerGrateSprite(w, louvre) {
    const key = `blower-grate:${w}:${louvre}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const B = RAMPARTS_BRONZE, Q = RAMPARTS_REAR, R = CITADEL_RIG;
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, 5, p => {
        p.r(0, 0, w, 5, B[0]);
        p.hl(1, 1, w - 2, B[2]);
        p.r(1, 2, w - 2, 2, B[2]);
        p.hl(1, 4, w - 2, B[1]);
        p.vl(1, 1, 3, B[3]);
        for (let x = 3; x < w - 3; x += 3) {
            p.r(x, 2, 2, 2, louvre === 0 ? B[1] : louvre === 2 ? R.lamp : Q[0]);
            if (louvre === 2)
                p.px(x, 2, R.lampH);
        }
    }, null), 0, 0);
}
// Where the cowl goes (see above). Falls back to the zone's upwind corner when no masonry is near.
function worldBlowerBox(g) {
    const L = G.level, r = g.rect, [dx, dy] = g.dir, bottom = r[1] + r[3];
    const solid = (x, y) => isSolidT(tileAt2(L, Math.floor(x / 16), Math.floor(y / 16)));
    const clear = (x, y) => !(L.gimmicks || []).some(m => m.kind === 'crusher' && !!m.rect &&
        x < m.rect[0] + m.rect[2] && x + 16 > m.rect[0] && y < m.rect[1] + m.rect[3] && y + 16 > m.rect[1]);
    if (dy < 0 && !dx && solid(r[0] + (r[2] >> 1), bottom))
        return { x: r[0], y: bottom - 5, w: r[2], h: 5, mount: 'grate' };
    if (dy < 0) {
        const x = dx > 0 ? r[0] : r[0] + r[2] - 16, y = bottom - 16;
        if (solid(x + 8, bottom))
            return { x, y, w: 16, h: 16, mount: 'floor' };
        if (dx > 0 && solid(r[0] - 1, bottom - 8))
            return { x, y, w: 16, h: 16, mount: 'left' };
        if (dx < 0 && solid(r[0] + r[2], bottom - 8))
            return { x, y, w: 16, h: 16, mount: 'right' };
    }
    else if (!dy && dx) {
        const edge = dx > 0 ? r[0] : r[0] + r[2] - 16; // the upwind column, then the one just outside it, then one further in
        for (const x of [edge, edge - dx * 16, edge + dx * 16]) {
            if (solid(x + 8, r[1] - 1) && clear(x, r[1]))
                return { x, y: r[1], w: 16, h: 16, mount: 'ceiling' };
            if (solid(x + 8, bottom) && clear(x, bottom - 16))
                return { x, y: bottom - 16, w: 16, h: 16, mount: 'floor' };
        }
    }
    return { x: dx > 0 ? r[0] : dx < 0 ? r[0] + r[2] - 16 : r[0] + ((r[2] - 16) >> 1), y: dy > 0 ? r[1] : dy < 0 ? bottom - 16 : r[1] + ((r[3] - 16) >> 1), w: 16, h: 16, mount: 'free' };
}
// One pixel of blower air: skipped outside the zone and inside solid cells.
function blowerDot(L, r, x, y, color) {
    const px = Math.floor(x), py = Math.floor(y);
    if (px < r[0] || px >= r[0] + r[2] || py < r[1] || py >= r[1] + r[3] || isSolidT(tileAt2(L, px >> 4, py >> 4)))
        return;
    ctx.fillStyle = color;
    ctx.fillRect(px - Math.round(G.camx), py - Math.round(G.camy), 1, 1);
}
// Streaks for any push axis: each lane runs parallel to `dir` across the zone's rotated bounds, one pixel per step, so a diagonal zone
// gets diagonal streaks. Active: dense and long; warning: short, thick and flashing (alternate lanes blink); off: a few faint drifters.
function drawBlowerStreaks(L, g, state, age) {
    const A = RAMPARTS_AIR, r = g.rect, [dx, dy] = g.dir, norm = Math.hypot(dx, dy), ux = dx / norm, uy = dy / norm, nx = -uy, ny = ux;
    let s0 = Infinity, s1 = -Infinity, p0 = Infinity, p1 = -Infinity;
    for (const [x, y] of [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0], r[1] + r[3]], [r[0] + r[2], r[1] + r[3]]]) {
        const s = x * ux + y * uy, p = x * nx + y * ny;
        s0 = Math.min(s0, s);
        s1 = Math.max(s1, s);
        p0 = Math.min(p0, p);
        p1 = Math.max(p1, p);
    }
    const live = state === 'active', warning = state === 'warning', flash = warning && ((age >> 2) & 1) === 1;
    const speed = live ? 3 : warning ? 1.4 : 0.6, span = s1 - s0;
    let lane = 0;
    for (let p = p0 + 3; p < p1 - 1; p += 6, lane++) {
        if (!live && !warning && lane % 3 !== 0)
            continue;
        const phase = hash2(lane * 7 + r[0], 31 + r[1]);
        const len = warning ? 5 + Math.floor(phase * 4) : live ? 12 + Math.floor(phase * 10) : 4 + Math.floor(phase * 3);
        const count = Math.max(1, Math.round(span / (live ? 72 : 96))), period = span + len + 8;
        for (let q = 0; q < count; q++) {
            if (warning && ((lane + q + (age >> 3)) & 1))
                continue;
            const head = s0 - len + ((age * speed + phase * period + q * period / count) % period);
            for (let s = Math.max(s0, head - len); s <= Math.min(s1, head); s++) {
                const x = s * ux + p * nx, y = s * uy + p * ny, k = (head - s) / len; // k: 0 at the head, 1 at the tail
                const color = !live && !warning ? A.tail : k < 2 / len ? (flash ? A.warn : A.head) : k < 0.6 ? A.body : A.tail;
                blowerDot(L, r, x, y, color);
                if (warning)
                    blowerDot(L, r, x + nx, y + ny, A.body); // a second row while warned
                else if (live && Math.floor(s) % 3 === 0)
                    blowerDot(L, r, x + nx, y + ny, A.shade); // dark dots beside the body keep it readable on the pale planet
            }
        }
    }
}
// A gold pennant tapering from a 5 px hoist to its point (k outline, G lit, H and D shaded), drawn from the hoist at `x`, `y` (the
// middle of the hoist edge). Near-horizontal aims shear the flag up or down by whole pixels per column, so it stays pixel-clean at any
// angle; straight up it streams up the pole. Limp, it is a narrow fold hanging beside the pole (a hanging triangle read as a down
// arrow). `flutter` lifts the tail by a pixel.
const BLOWER_PENNANT = ['kkk......', 'kGGkkk...', 'kGGGHHkkk', 'kDDkkk...', 'kkk......'];
const BLOWER_PENNANT_LIMP = ['kGk', 'kGk', 'kHk', 'kHk', 'kDk', '.k.'];
function blowerPennant(x, y, aim, flutter) {
    const B = RAMPARTS_BRONZE, pal = { k: B[0], G: B[4], H: B[3], D: B[2] };
    const c = Math.cos(aim), s = Math.sin(aim), dir = c >= 0 ? 1 : -1;
    const slope = Math.max(-1, Math.min(1, s / Math.max(0.2, Math.abs(c))));
    const put = (ch, px, py) => { if (ch !== '.') {
        ctx.fillStyle = pal[ch];
        ctx.fillRect(px, py, 1, 1);
    } };
    if (s > 0.8) {
        BLOWER_PENNANT_LIMP.forEach((row, j) => { for (let i = 0; i < 3; i++)
            put(row[i], x + 1 + i, y - 2 + j); });
        return;
    }
    BLOWER_PENNANT.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) {
            if (s < -0.8)
                put(row[i], x + j - 2, y - i);
            else
                put(row[i], x + dir * i, y + j - 2 + Math.round(i * slope) - (flutter && i >= 6 ? 1 : 0));
        }
    });
}
// Battlement pennants: limp while the gust is off, lifted toward `dir` through the 45-tick warning and flying along it while the gust
// blows. They fly from a pole standing on the cowl (beside a wall-mounted cowl or a grate, on the floor next to it), or from a short
// rod hanging under a cowl hung from a lintel.
function drawBlowerPennants(g, state, age) {
    const B = RAMPARTS_BRONZE, b = worldBlowerBox(g), [dx, dy] = g.dir, down = Math.PI / 2;
    const lift = state === 'warning' ? Math.min(1, worldCycle(g, age) / 44) : state === 'active' ? 1 : 0;
    const aim = down + (Math.atan2(dy, dx) - down) * lift, flutter = state === 'active' ? (age >> 2) & 1 : 0;
    const camx = Math.round(G.camx), camy = Math.round(G.camy);
    if (b.mount === 'ceiling') {
        const px = b.x + 7 - camx, top = b.y + 16 - camy;
        ctx.fillStyle = B[0];
        ctx.fillRect(px, top, 2, 10);
        ctx.fillStyle = B[3];
        ctx.fillRect(px, top, 1, 9);
        ctx.fillStyle = B[4];
        ctx.fillRect(px, top + 9, 1, 1);
        blowerPennant(px, top + 2, aim, flutter);
        blowerPennant(px, top + 8, aim, flutter);
        return;
    }
    const px = (b.mount === 'grate' ? b.x - 4 : b.mount === 'left' ? b.x - 5 : b.mount === 'right' ? b.x + 20 : b.x + 7) - camx;
    const base = (b.mount === 'grate' ? b.y + b.h : b.y) - camy, top = base - 20;
    ctx.fillStyle = B[0];
    ctx.fillRect(px, top - 2, 2, base - top + 2);
    ctx.fillStyle = B[3];
    ctx.fillRect(px, top, 1, base - top);
    ctx.fillStyle = B[4];
    ctx.fillRect(px, top - 1, 1, 1);
    blowerPennant(px, top + 1, aim, flutter);
    blowerPennant(px, top + 8, aim, flutter);
}
// Force zone, `blower` skin. State comes from the mechanic (worldGimmickState); the skin only draws it. Same cues as `wind`.
function drawWorldBlower(g, age) {
    const L = G.level, state = worldGimmickState(g, age);
    if (!worldOnScreen(g.rect))
        return;
    drawBlowerStreaks(L, g, state, age);
    drawBlowerPennants(g, state, age);
    const b = worldBlowerBox(g), louvre = state === 'active' ? 2 : state === 'warning' ? 1 + ((age >> 2) & 1) : 0;
    const x = Math.round(b.x - G.camx), y = Math.round(b.y - G.camy);
    drawSpr(b.mount === 'grate' ? worldBlowerGrateSprite(b.w, louvre) : worldBlowerSprite(b.mount, louvre), x, y);
}
// Spring vent: a 4 px cap over louvred cyan steel with brass bolts. The cells are ordinary solid terrain; this art covers them.
// glow 0..2 lights the louver slits (pulses while idle); squash 0..2 presses the cap into a dark recess for the launch frames.
function worldVentSprite(w, h, glow, squash) {
    const key = `vent:${w}:${h}:${glow}:${squash}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const W = WORLD_WIND, s = squash, slit = [W.lampD, W.lamp, W.lampL][glow];
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, h, p => {
        p.r(0, 0, w, h, W.k);
        p.r(1, s + 5, w - 2, h - s - 6, W.m);
        p.hl(1, s + 5, w - 2, W.b);
        p.vl(1, s + 5, h - s - 6, W.l);
        p.vl(w - 2, s + 5, h - s - 6, W.d);
        p.hl(1, s, w - 2, W.h);
        p.hl(1, s + 1, w - 2, W.l);
        p.hl(1, s + 2, w - 2, W.b);
        p.hl(1, s + 3, w - 2, W.brass);
        p.hl(2, s + 3, 3, W.brassL);
        p.hl(w - 5, s + 3, 3, W.brassL);
        for (let x = 16; x < w; x += 16)
            p.vl(x, s + 5, h - s - 6, W.k);
        for (let y = s + 7; y + 1 <= h - 3; y += 3) {
            p.hl(4, y, w - 8, W.k);
            p.hl(4, y + 1, w - 8, slit);
        }
        for (const x of [2, w - 4]) {
            p.r(x, s + 5, 2, 2, W.brass);
            p.px(x, s + 5, W.brassL);
        }
    }, null), 0, 0);
}
function drawWorldVent(g, age) {
    const r = g.rect;
    if (!worldOnScreen(r))
        return;
    const L = G.level, sq = ventCompress(g), x = Math.round(r[0] - G.camx), y = Math.round(r[1] - G.camy);
    const glow = sq >= 0 ? 2 : ((age >> 4) & 3) === 3 ? 2 : (age >> 3) & 1;
    drawSpr(worldVentSprite(r[2], r[3], glow, sq < 0 ? 0 : sq === 1 || sq === 2 ? 2 : 1), x, y);
    // Rising air above the pad: three faint columns idle, a burst of six right after a launch.
    const cols = sq >= 0 ? 6 : 3, rise = sq >= 0 ? 36 : 26;
    for (let i = 0; i < cols; i++) {
        const wx = r[0] + 4 + Math.floor((r[2] - 8) * (i + 0.5) / cols), up = Math.floor((age * (sq >= 0 ? 2.4 : 0.8) + i * 11) % rise);
        worldClearFill(L, wx, r[1] - 3 - up, 1, 1, WORLD_WIND.w);
        worldClearFill(L, wx, r[1] - 2 - up, 1, 2, i & 1 ? WORLD_WIND.h : WORLD_WIND.air);
    }
}
// Airship deck: a 32x8 gondola deck (the collision box) under a gas bag held up by ropes. The bag floats well above the
// deck and is decoration only; the hull underside hangs below the box. Palette: pale cyan steel with brass bands and lamps.
const AIRSHIP_ROPE = 28; // rows between the sprite top and the deck top
function worldAirshipSprite(disabled, ride) {
    const key = 'airship:' + disabled + ride;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const W = WORLD_WIND, y0 = AIRSHIP_ROPE;
    return WORLD_ART_CACHE[key] = mkSpr(paint(32, y0 + 11, p => {
        const lamp = ride ? W.amber : W.lamp, spec = ride ? W.amberL : W.lampL;
        // ropes (drawn first, the bag overlaps their tops): two vertical, two slanting in to the deck
        for (let y = 6; y < y0; y++) {
            p.px(4, y, y & 3 ? W.d : W.b);
            p.px(27, y, y & 3 ? W.d : W.b);
            const t = (y - 6) / (y0 - 6);
            p.px(Math.round(11 - 3 * t), y, W.d);
            p.px(Math.round(20 + 3 * t), y, W.d);
        }
        // bag: lit from the upper left, outlined, two brass bands
        const cxb = 15.5, cyb = 5.5, inside = (x, y) => ((x - cxb) / 15.2) ** 2 + ((y - cyb) / 6.2) ** 2 <= 1;
        for (let y = 0; y < 12; y++)
            for (let x = 0; x < 32; x++) {
                if (!inside(x, y))
                    continue;
                const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
                const nx = (x - cxb) / 15.2, ny = (y - cyb) / 6.2, lit = -(nx * 0.35 + ny * 0.75);
                const tier = lit > 0.45 ? 4 : lit > 0.15 ? 3 : lit > -0.2 ? 2 : lit > -0.55 ? 1 : 0, shade = [W.d, W.m, W.b, W.l, W.h];
                let c = shade[x % 6 === 3 && x > 2 && x < 29 && tier > 0 ? tier - 1 : tier]; // envelope gore seams
                if ((x === 8 || x === 9 || x === 22 || x === 23) && !edge)
                    c = x & 1 ? W.brass : W.brassL;
                p.px(x, y, edge ? W.k : c);
            }
        // deck: lit top, steel body with rivets and lamp recesses, brass sill, tapered dark underside
        p.r(0, y0, 32, 8, W.k);
        p.hl(1, y0, 30, W.h);
        p.hl(1, y0 + 1, 30, W.l);
        p.r(1, y0 + 2, 30, 4, W.m);
        p.hl(1, y0 + 6, 30, W.brass);
        p.hl(3, y0 + 6, 4, W.brassL);
        p.hl(25, y0 + 6, 4, W.brassL);
        for (const x of [3, 26]) {
            p.r(x - 1, y0 + 2, 5, 4, W.k);
            p.r(x, y0 + 2, 3, 3, disabled ? W.d : lamp);
            p.px(x, y0 + 2, disabled ? W.b : spec);
        }
        p.hl(10, y0 + 3, 12, W.d);
        p.hl(10, y0 + 4, 12, W.k);
        for (const x of [8, 23])
            p.px(x, y0 + 2, W.l);
        p.hl(3, y0 + 8, 26, W.d);
        p.hl(6, y0 + 9, 20, W.d);
        p.hl(10, y0 + 10, 12, W.k);
    }, null), 16, y0);
}
// Propellers at both ends of the gondola and a short wash behind the end that trails the motion; both stand still when
// the deck is disabled or unpowered. Pure art: the collision box stays the 32x8 deck.
function drawAirshipWash(actor, g, state, age) {
    const W = WORLD_WIND, L = G.level, stopped = !!(g.disabled || g.unpowered);
    const x = Math.round(actor.x - G.camx), y = Math.round(actor.y - G.camy), blur = (age >> 1) & 1;
    for (const end of [-1, 1]) {
        const px = end < 0 ? x - 2 : x + 33;
        ctx.fillStyle = W.k;
        ctx.fillRect(px - 1, y + 1, 3, 7);
        ctx.fillStyle = stopped ? W.d : W.b;
        ctx.fillRect(px, y + 2 + (stopped ? 0 : blur), 1, stopped ? 5 : 5 - blur * 2);
        ctx.fillStyle = W.brass;
        ctx.fillRect(px, y + 4, 1, 1);
    }
    if (stopped)
        return;
    const leg = Math.sign(g.centerX1 - g.centerX0), dir = state === 'travel01' ? leg : state === 'travel10' ? -leg : 0, moving = dir !== 0;
    for (const end of moving ? [-dir] : [-1, 1]) {
        for (let i = 0; i < (moving ? 4 : 2); i++) {
            const k = Math.floor((age * (moving ? 1.6 : 0.8) + i * 5) % (moving ? 16 : 7)), row = (i * 3 + (age >> 3)) % 5;
            worldClearFill(L, end < 0 ? actor.x - 4 - k : actor.x + 34 + k, actor.y + 3 + row, moving && k < 8 ? 2 : 1, 1, i & 1 ? W.air : W.w);
        }
    }
}
// Mooring marker for airship stops: a dashed pale cable with a brass pip under each stop.
function drawWorldAirshipMark(x, y, lit, off) {
    const W = WORLD_WIND;
    ctx.fillStyle = W.d;
    ctx.fillRect(x - 18, y + 9, 36, 1);
    ctx.fillStyle = W.air;
    for (let i = -18; i < 18; i += 4)
        ctx.fillRect(x + i, y + 9, 2, 1);
    ctx.fillStyle = W.k;
    ctx.fillRect(x - 3, y + 10, 6, 4);
    ctx.fillStyle = lit ? W.amberL : off ? W.d : W.brass;
    ctx.fillRect(x - 2, y + 11, 4, 2);
}
// ---- Road skin: collapsing slabs, falling debris and cracked blocks (city) ----
// Named ramps: asphalt/concrete reuse the Highway terrain ramps (stage-art.ts) so slabs read as the same
// road; crack and rebar are the "breakable" cues, so they read the same on every stage that uses these mechanics.
const WORLD_ROAD = {
    k: HIGHWAY_CONC.k, d: HIGHWAY_CONC.d, m: HIGHWAY_CONC.m, b: HIGHWAY_CONC.b, l: HIGHWAY_CONC.l, top: HIGHWAY_ROAD.c, hi: HIGHWAY_CONC.h,
    asph: HIGHWAY_ROAD.b, asphD: HIGHWAY_ROAD.a, paint: HIGHWAY_ROAD.paint, crack: '#1c1a2a', hot: '#e6e0ff',
    rustD: '#6a3a28', rust: '#b8683a', rustL: '#f0a860',
};
// Cracked block concrete: paler and warmer than the brick wall so it never reads as terrain.
const WORLD_CRACKED = { k: '#14121e', d: '#625c74', b: '#8c8698', l: '#b4aec4', fracture: '#fff6d8', fractureD: '#2a2236' };
// Deterministic crack through one 16 px cell column: enters the top row, drifts down and out the bottom.
function worldCrackPath(cell, h) {
    const pts = [];
    let x = 4 + Math.floor(hash2(cell, 7) * 8);
    for (let y = 0; y < h; y++) {
        pts.push([x, y]);
        const r = hash2(cell * 31 + y, 3);
        if (r < 0.28)
            x = Math.max(2, x - 1);
        else if (r > 0.72)
            x = Math.min(13, x + 1);
        if (y % 5 === 4)
            pts.push([x + (hash2(cell, y) < 0.5 ? -1 : 1), y]);
    }
    return pts;
}
const SLAB_MARGIN = 3; // rebar ends stick out this far on each side (decoration only)
function worldSlabSprite(w, h, hot) {
    const key = `slab:${w}:${h}:${hot}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const R = WORLD_ROAD, M = SLAB_MARGIN;
    return WORLD_ART_CACHE[key] = mkSpr(paint(w + M * 2, h, p => {
        const at = (x, y, c) => p.px(M + x, y, c);
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
                // same layers as the road top (kerb, asphalt with a lane dash, slab lip), then plain concrete
                let c;
                if (y === 0)
                    c = R.hi;
                else if (y === 1)
                    c = R.top;
                else if (y === 2)
                    c = (x & 7) === 3 ? R.top : R.asph;
                else if (y === 3)
                    c = (x & 15) >= 4 && (x & 15) < 12 ? R.paint : R.asph;
                else if (y === 4)
                    c = R.asphD;
                else if (y === 5)
                    c = R.k;
                else if (y === 6)
                    c = R.l;
                else if (y === 7)
                    c = R.d;
                else
                    c = y < 10 ? R.m : y === 10 ? ((x + y) & 1 ? R.m : R.b) : R.b;
                if (x === 0 || x === w - 1)
                    c = R.k;
                else if (y === h - 1)
                    c = R.k;
                else if (y === h - 2)
                    c = R.d;
                else if (x === 1 && y > 4)
                    c = R.l;
                else if (x === w - 2 && y > 4)
                    c = R.d;
                at(x, y, c);
            }
        // Chipped corners and underside.
        for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1], [1, h - 1], [w - 2, h - 1]])
            p.g.clearRect(M + x, y, 1, 1);
        for (let x = 4; x < w - 4; x++)
            if (hash2(x, h) < 0.22 && hash2(x + 5, h) < 0.7)
                p.g.clearRect(M + x, h - 1, 1, 1);
        // Crack network: one fissure per 16 px cell, dark when idle and pale while shaking.
        const crack = hot ? R.hot : R.crack;
        for (let cell = 0; cell < w / 16; cell++)
            for (const [x, y] of worldCrackPath(cell, h)) {
                const X = cell * 16 + x;
                if (X > 1 && X < w - 2)
                    at(X, y, y < 2 && !hot ? R.k : crack);
            }
        // Broken rebar ends: bent stubs on both sides, one bright pixel each.
        for (let y = 9; y < h - 3; y += 8) {
            for (const [side, dir] of [[0, -1], [w - 1, 1]]) {
                const yy = y + (side ? 2 : 0);
                for (let i = 1; i <= 2; i++)
                    p.px(M + side + dir * i, yy, R.rust);
                p.px(M + side + dir * 3, yy - 1, R.rustL);
                p.px(M + side + dir * 2, yy + 1, R.rustD);
            }
        }
    }, null), M, 0);
}
// ---- Frost skin: collapsing slabs in the Core Works coolant (fortress) ----
// A sheet of frozen coolant on a steel grate. The ice is solid, opaque ramp colour: a near-white walkable top over a pale rim, a
// pale-blue body in which the grate's cross bars every 8 px and its middle rail show as darker ice (the steel seen through it), and a
// glassy diagonal streak every 32 px. Below the ice the grate's rail is bare steel (lit top, bolts every 16 px) over a dark underside,
// framed by steel end posts (lit left, shaded right). `level` 0..3 is how far the frost has built up during the shake: frost stars
// gather on the surface from level 1, dark hairline cracks open from level 2, and at level 3 the cracks gain a white lit side and the
// ice pales one tier (a palette remap). drawWorldSlab picks the level; the fall and the reform are the thin ice's.
const WORLD_FROST = {
    k: '#0d1a26', steelD: '#26384a', steel: '#3c4f62', steelL: '#7b93a8', steelH: '#b9cad8',
    iceD: '#4f86ad', ice: '#7fb8d8', iceL: '#b4e0f2', iceH: '#e4f8ff', w: '#ffffff', crack: '#2a4f70', dust: '#e8f8ff',
};
function worldFrostSlabSprite(w, h, level) {
    const key = `frost:${w}:${h}:${level}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const F = WORLD_FROST, pale = level === 3 ? { [F.iceD]: F.ice, [F.ice]: F.iceL } : {};
    const iceBottom = h - 6; // rows 0..iceBottom-1 are ice, then the bare grate rail and the underside
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, h, p => {
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
                let c;
                if (y === 0)
                    c = F.iceH;
                else if (y === 1)
                    c = F.iceL;
                else if (y < iceBottom - 1) {
                    const bar = (x & 7) === 3 || (x & 7) === 4, rail = y === (iceBottom >> 1) + 1, streak = ((x - y) & 31);
                    c = bar || rail ? F.iceD : F.ice;
                    if (!bar && !rail && (streak === 10 || streak === 11))
                        c = F.iceL; // glassy streak
                    if (y === 2 && !bar)
                        c = F.iceL; // the lit rim catches the top of the body
                }
                else if (y === iceBottom - 1)
                    c = F.iceD; // the ice's shaded lower edge
                else if (y === iceBottom)
                    c = F.steelH; // bare grate rail: lit top
                else if (y < h - 2)
                    c = (x & 15) === 7 && y === iceBottom + 2 ? F.steelH : F.steel; // bolts every 16 px
                else
                    c = y === h - 2 ? F.steelD : F.k;
                if (x === 0)
                    c = y === 0 ? F.steelH : y >= h - 1 ? F.k : F.steelL;
                else if (x === w - 1)
                    c = y >= h - 2 ? F.k : F.steelD;
                p.px(x, y, pale[c] || c);
            }
        p.g.clearRect(0, h - 1, 1, 1);
        p.g.clearRect(w - 1, h - 1, 1, 1);
        // Frost stars: one per 16 px column at most, plus-shaped with a white heart, more of them at higher levels.
        if (level >= 1)
            for (let cell = 0; cell * 16 < w; cell++)
                for (let k = 0; k < level; k++) {
                    if (hash2(cell * 3 + k, w + 7) > 0.35 + 0.2 * level)
                        continue;
                    const sx = cell * 16 + 3 + Math.floor(hash2(cell + 11, k + 5) * 10), sy = 2 + Math.floor(hash2(cell + 4, k + 9) * (iceBottom - 5));
                    if (sx < 2 || sx > w - 3)
                        continue;
                    p.px(sx - 1, sy, F.iceH);
                    p.px(sx + 1, sy, F.iceH);
                    p.px(sx, sy - 1, F.iceH);
                    p.px(sx, sy + 1, F.iceH);
                    p.px(sx, sy, F.w);
                }
        // Hairline cracks through the ice from level 2: dark while they open, white on their lit side at level 3.
        if (level >= 2)
            for (let cell = 0; cell < w / 16; cell++)
                for (const [x, y] of worldCrackPath(cell + 3, iceBottom - 1)) {
                    const X = cell * 16 + x;
                    if (X <= 1 || X >= w - 2 || y < 1 || y >= iceBottom - 1)
                        continue;
                    p.px(X, y, F.crack);
                    if (level === 3 && X + 1 < w - 2)
                        p.px(X + 1, y, F.w);
                }
    }, null), 0, 0);
}
// Shake tell: +-1 px jitter, brighter cracks, dust specks drifting from the underside; the reform tell blinks.
function drawWorldSlab(g) {
    const phase = g.phase || 'intact';
    if (phase === 'fallen')
        return;
    const [rx, ry, w, h] = g.rect, shaking = phase === 'shake', t = g.phaseT || 0;
    if (!shaking && g.reformT && ((g.reformT >> 1) & 1))
        return;
    const jitter = shaking ? ((t >> 1) & 1 ? 1 : -1) : 0;
    const x = Math.round(rx - G.camx) + jitter, y = Math.round(ry - G.camy);
    const thin = g.skin === 'thin', ledge = g.skin === 'ledge', frost = g.skin === 'frost', hot = shaking || !!g.reformT;
    const frostLevel = shaking ? Math.min(3, Math.floor(4 * t / (g.shake || COLLAPSE_SHAKE))) : g.reformT ? 3 : 0;
    if (thin)
        drawSpr(worldThinIceSprite(w, h, hot), x, y);
    else if (frost)
        drawSpr(worldFrostSlabSprite(w, h, frostLevel), x, y);
    else if (ledge)
        drawSpr(worldLedgeSprite(w, h, hot), x, y);
    else
        drawSpr(worldSlabSprite(w, h, hot), x - SLAB_MARGIN, y);
    if (!shaking)
        return;
    ctx.fillStyle = thin ? WORLD_THIN.dust : frost ? WORLD_FROST.dust : ledge ? WORLD_ROCK.dust : WORLD_ROAD.l;
    for (let i = 0; i < 4; i++) {
        const fall = (t * 1.2 + i * 5) % 16, px = x + 3 + Math.floor(hash2(i, w) * (w - 6));
        if (fall < 14)
            ctx.fillRect(px, y + h + Math.floor(fall), 1, 1 + (i & 1));
    }
}
// ---- Thin-ice skin: collapsing slabs on the ice theme ----
// Pale, frosted sheet ice (every pixel is an opaque ramp colour; "translucent" comes from dithered light/mid bands),
// deliberately paler and less saturated than the blue slippery-ice terrain and the cobalt ice block.
const WORLD_THIN = {
    k: '#27487a', d: '#6f9ccb', s: '#9cc4e6', m: '#c4e2f6', l: '#e2f4fd', h: '#f8fdff', w: '#ffffff', snowD: '#d4e6f4',
    crack: '#7aa6d0', crackHot: '#ffffff', crackSh: '#2f5488', dust: '#e8f8ff',
};
function worldThinIceSprite(w, h, hot) {
    const key = `thin:${w}:${h}:${hot}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, h, p => {
        const T = WORLD_THIN;
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
                let c;
                if (y === 0)
                    c = hash2(x, h) < 0.62 ? T.w : T.h; // snow dusting over the lit edge
                else if (y === 1)
                    c = hash2(x + 7, h) < 0.3 ? T.w : T.h;
                else if (y === 2)
                    c = hash2(x + 3, h + 1) < 0.18 ? T.snowD : T.l;
                else if (y === h - 1)
                    c = T.k;
                else if (y === h - 2)
                    c = T.d;
                else if (y === h - 3)
                    c = (x + y) & 1 ? T.d : T.s;
                else if (y === h - 4)
                    c = T.s;
                else if (y === h - 5)
                    c = (x + y) & 1 ? T.s : T.m;
                else if (y < 5)
                    c = T.l;
                else if (y === 5)
                    c = (x + y) & 1 ? T.l : T.m;
                else
                    c = T.m;
                if (y > 3 && y < h - 5 && (x * 2 + y * 3) % 19 === 0)
                    c = T.h; // glints
                if (y > 3 && y < h - 5 && (x * 2 + y * 3) % 19 === 1)
                    c = T.l;
                if (x === 0 || x === w - 1)
                    c = y > 1 ? T.k : c;
                else if (x === 1 && y > 2 && y < h - 2)
                    c = T.h;
                else if (x === w - 2 && y > 2 && y < h - 2)
                    c = T.s;
                p.px(x, y, c);
            }
        // Chipped corners and a ragged underside.
        for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]])
            p.g.clearRect(x, y, 1, 1);
        for (let x = 2; x < w - 2; x++)
            if (hash2(x, h + 3) < 0.25) {
                p.g.clearRect(x, h - 1, 1, 1);
                p.px(x, h - 2, T.k);
            }
        // Hairline cracks from the top edge; white with a dark shadow while shaking or reforming.
        for (let cell = 0; cell < w / 16; cell++)
            for (const [x, y] of worldCrackPath(cell + 5, h - 3)) {
                const X = cell * 16 + x;
                if (X <= 1 || X >= w - 2 || y < (hot ? 2 : 3))
                    continue;
                if (hot) {
                    p.px(X, y, T.crackSh);
                    if (X + 1 < w - 2)
                        p.px(X + 1, y, T.crackHot);
                }
                else
                    p.px(X, y, T.crack);
            }
    }, null), 0, 0);
}
const WORLD_CHUNK_ART = Object.create(null);
function worldChunkSprite(kind, size, v) {
    if (kind === 'crack' && G.level?.theme === 'nature') {
        const nk = `chunk:nature:${size}:${v}`;
        return WORLD_CHUNK_ART[nk] ||= bioforgeChunk(size, v);
    } // vine segments and earth clods
    const key = `chunk:${kind}:${size}:${v}`;
    if (WORLD_CHUNK_ART[key])
        return WORLD_CHUNK_ART[key];
    if (kind === 'ice')
        return WORLD_CHUNK_ART[key] = worldIceShard(size, v);
    if (kind === 'drip')
        return WORLD_CHUNK_ART[key] = worldDrip();
    if (kind === 'rock')
        return WORLD_CHUNK_ART[key] = worldRockChip(size, v);
    if (kind === 'splash')
        return WORLD_CHUNK_ART[key] = worldSplashSprite(v);
    const R = WORLD_ROAD, C = WORLD_CRACKED, road = kind === 'road';
    return WORLD_CHUNK_ART[key] = mkSpr(paint(size, size, p => {
        p.r(0, 0, size, size, road ? R.k : C.k);
        p.r(1, 1, size - 2, size - 2, road ? R.b : C.b);
        if (road) {
            p.hl(1, 1, size - 2, R.hi);
            p.hl(1, 2, size - 2, R.asph);
        }
        else {
            p.hl(1, 1, size - 2, C.l);
            p.vl(1, 1, size - 2, C.l);
        }
        p.hl(1, size - 2, size - 2, road ? R.d : C.d);
        p.g.clearRect(0, 0, 1, 1);
        p.g.clearRect(v & 1 ? size - 1 : 0, size - 1, 1, 1);
        p.px(2 + (v & 1), 3 + (v >> 1), road ? R.crack : C.d);
        if (!road && v > 1)
            p.px(size - 2, 2, R.rustL);
    }, null), size >> 1, size >> 1);
}
// Ice shard: a wedge (tip down) or a skewed sliver, lit from the top-left, outlined in the ramp's dark.
function worldIceShard(size, v) {
    const T = WORLD_THIN, B = WORLD_ICEBLOCK, keep = (x, y) => {
        if (x < 0 || y < 0 || x >= size || y >= size)
            return false;
        if (v & 1) {
            const half = (size - 1 - y) * 0.55 + 0.5;
            return Math.abs(x - (size - 1) / 2) <= half;
        }
        const lo = y * 0.45;
        return x >= lo && x <= lo + size * 0.6;
    };
    return mkSpr(paint(size, size, p => {
        for (let y = 0; y < size; y++)
            for (let x = 0; x < size; x++) {
                if (!keep(x, y))
                    continue;
                const edge = !keep(x - 1, y) || !keep(x + 1, y) || !keep(x, y + 1);
                p.px(x, y, edge ? B.k : !keep(x, y - 1) || !keep(x - 1, y) ? T.h : x + y > size ? T.s : v > 1 ? T.l : T.m);
            }
    }, null), size >> 1, size >> 1);
}
// Water droplet from a melting block.
function worldDrip() {
    return mkSpr(paint(3, 4, p => p.map(['.g.', '.b.', 'bmb', '.d.'], 0, 0, { g: '#d8f4ff', b: '#4a98e0', m: '#8cd0ff', d: '#2f6cb8' }), null), 1, 2);
}
function drawWorldDebris(L) {
    for (const d of L.debris || []) {
        if (d.t > d.life - 8 && (d.t & 1))
            continue; // blink out over the last 8 ticks
        drawW(worldChunkSprite(d.kind, d.size, d.v), d.x, d.y);
    }
}
// Cracked block: pale cracked concrete with a bright fracture line and exposed rebar. Reads as "breakable".
function worldCrackedSprite(w, h) {
    // Storm Reactor: a fractured switchgear seal plate in the stage's ramps (stage-art.ts).
    if (G.level?.theme === 'elec') {
        const key = `cracked-storm:${w}:${h}`;
        return WORLD_ART_CACHE[key] || (WORLD_ART_CACHE[key] = mkSpr(paint(w, h, p => paintStormSeal(p, w, h), null), 0, 0));
    }
    if (G.level?.theme === 'earth') {
        const key = `cracked-quarry:${w}:${h}`;
        return WORLD_ART_CACHE[key] || (WORLD_ART_CACHE[key] = mkSpr(paint(w, h, p => paintQuarrySeal(p, w, h), null), 0, 0));
    }
    if (G.level?.theme === 'water') {
        const key = `cracked-aqueduct:${w}:${h}`;
        return WORLD_ART_CACHE[key] || (WORLD_ART_CACHE[key] = mkSpr(paint(w, h, p => paintAqueductSeal(p, w, h), null), 0, 0));
    }
    const key = `cracked:${w}:${h}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const C = WORLD_CRACKED, R = WORLD_ROAD;
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, h, p => {
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
                let c = hash2(x, y + 99) < 0.08 ? C.d : hash2(x + 3, y + 5) > 0.93 ? C.l : C.b;
                if (x === 0 || y === 0)
                    c = C.l;
                else if (x === w - 1 || y === h - 1)
                    c = C.d;
                p.px(x, y, c);
            }
        p.g.clearRect(0, 0, 1, 1);
        p.g.clearRect(w - 1, 0, 1, 1);
        p.g.clearRect(0, h - 1, 1, 1);
        p.g.clearRect(w - 1, h - 1, 1, 1);
        // One bright fracture per 16 px column, with a shadow line beside it and rebar poking out at the break.
        for (let cell = 0; cell < w / 16; cell++) {
            let x = 3 + Math.floor(hash2(cell, h) * 8);
            for (let y = 0; y < h; y++) {
                const r = hash2(cell * 17 + y, 11);
                p.px(cell * 16 + x + 1, y, C.fractureD);
                p.px(cell * 16 + x, y, C.fracture);
                if (r < 0.3)
                    x = Math.max(2, x - 1);
                else if (r > 0.7)
                    x = Math.min(12, x + 1);
                if (y % 8 === 5) {
                    p.hl(cell * 16 + x - 2, y, 2, R.rustL);
                    p.px(cell * 16 + x - 3, y + 1, R.rust);
                    p.px(cell * 16 + x + 2, y, R.rustD);
                }
            }
        }
    }, null), 0, 0);
}
// Ice block: a frozen plug. Cobalt glass with internal fracture planes (bright edge plus dark lee side), a frost rim
// and trapped bubbles, so it reads as solid, breakable ice and not as slippery terrain or thin ice.
const WORLD_ICEBLOCK = {
    k: '#102c64', r: ['#244e9c', '#3470c8', '#4a90e4', '#7cc0fa', '#b8e6ff'], h: '#f0fbff', w: '#ffffff', frost: '#d8f0ff',
};
function worldIceBlockSprite(w, h) {
    const key = `iceblock:${w}:${h}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const I = WORLD_ICEBLOCK, R = I.r;
    // Fracture planes: wide diagonal bands (one direction across the block). A pixel on a band boundary is a plane edge.
    const band = (x, y) => Math.floor((x * 3 + y * 2) / 21);
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, h, p => {
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
                const lit = (x + y) / (w + h), b = band(x, y);
                let idx = lit < 0.22 ? 3 : lit < 0.5 ? 2 : lit < 0.78 ? 1 : 0;
                if (Math.abs(lit - 0.22) < 0.03 || Math.abs(lit - 0.5) < 0.03 || Math.abs(lit - 0.78) < 0.03)
                    idx += (x + y) & 1 ? 0 : -1;
                idx += b % 3 === 0 ? 1 : b % 3 === 1 ? 0 : -1;
                let c = R[clamp(idx, 0, 4)];
                if (x > 0 && band(x - 1, y) !== b)
                    c = I.h; // lit fracture edge
                else if (y > 0 && band(x, y - 1) !== b)
                    c = I.h;
                else if (x < w - 1 && band(x + 1, y) !== b)
                    c = R[0]; // lee-side shadow
                if (x === 0 || y === 0 || x === w - 1 || y === h - 1)
                    c = I.k;
                else if (x === 1 || y === 1)
                    c = I.w; // frost rim, lit edges
                else if (x === w - 2 || y === h - 2)
                    c = R[0];
                else if ((x === 2 || y === 2) && hash2(x, y + 41) < 0.4)
                    c = I.frost;
                p.px(x, y, c);
            }
        // One internal hairline fracture per 16 px column, pale with a dark lee pixel.
        for (let cell = 0; cell < w / 16; cell++)
            for (const [x, y] of worldCrackPath(cell + 11, h - 4)) {
                const X = cell * 16 + x;
                if (X < 3 || X > w - 4 || y < 3 || y % 3 === 2)
                    continue;
                p.px(X, y + 1, I.frost);
                p.px(X + 1, y + 1, R[0]);
            }
        for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]])
            p.g.clearRect(x, y, 1, 1);
        for (let cy = 0; cy < h / 16; cy++)
            for (let cx = 0; cx < w / 16; cx++) {
                const bx = cx * 16 + 4 + Math.floor(hash2(cx, cy + 13) * 8), by = cy * 16 + 4 + Math.floor(hash2(cx + 9, cy) * 8);
                p.px(bx, by, R[4]);
                p.px(bx + 1, by, R[3]);
                p.px(bx, by + 1, R[1]);
            }
    }, null), 0, 0);
}
// Hanging concrete debris: the city skin of the Icicle (same 12x21 footprint, anchor at the ceiling).
function worldDebrisSprite() {
    const key = 'debris-hanging';
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const R = WORLD_ROAD;
    const rows = [
        'kkkkkkkkkkkk', 'khhllbbbbbbk', 'klbbbbmbbbdk', 'klbbbcbbbbdk', 'kbbbbcbbbddk', 'kbbbbbcbbdkk',
        'klbbbbcbbdk.', 'klbbbbbbddk.', 'kbbbbmbbdkk.', '.kbbkkbbdk..', '.kbk..kbdk..', '.kk...kdk...',
        '.R....R.....', '.r....r.....', '.r....Rr....', '......rr....', '......R.....', '.......r....',
    ];
    return WORLD_ART_CACHE[key] = mkSpr(paint(12, 21, p => {
        p.map(rows, 0, 0, { k: R.k, d: R.d, m: R.m, b: R.b, l: R.l, h: R.hi, c: R.crack, r: R.rust, R: R.rustL, s: R.rustD });
    }, null), 6, 1);
}
// ---- Seismic Quarry skins: tremor rockfall, rubble, crumbling ledges, boulder rams and the sandstone seal ----
// Built from the stage's sandstone, gravel-cap, timber and steel ramps (stage-art.ts), so stones, rubble and ledges read as
// the same rock as the terrain, while dark outlines, open cracks and the amber/hazard cues keep hazards and breakables apart.
const WORLD_ROCK = {
    k: '#1a100c', d: '#4a3020', b: '#6c4a2e', m: '#8a6840', l: '#ae8c56', h: '#d2b47a', s: '#f0dcae', crack: '#24160f',
    dust: '#d8c4a0', dustD: '#8c7458', amber: '#ffb040',
};
// Cel-shaded rock: hard diagonal bands lit from the top-left, a brighter upper-left rim, a shaded lower-right rim and a dark
// outline; `band` adds a sandstone bedding line (a lit lip over a shaded run) across the stone.
function qRockFill(p, pts, band = -1, R = WORLD_ROCK) {
    const f = SH.poly(pts), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), tones = [R.d, R.b, R.m, R.l, R.h];
    const x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0 - 1; y <= y1 + 1; y++)
        for (let x = x0 - 1; x <= x1 + 1; x++) {
            if (!f(x, y)) {
                if (f(x - 1, y) || f(x + 1, y) || f(x, y - 1) || f(x, y + 1))
                    p.px(x, y, R.k);
                continue;
            }
            const t = (x - x0) / (x1 - x0 + 1) * 0.5 + (y - y0) / (y1 - y0 + 1) * 0.5;
            let v = t < 0.3 ? 3 : t < 0.52 ? 2 : t < 0.74 ? 1 : 0;
            if (!f(x - 1, y) || !f(x, y - 1))
                v = Math.min(4, v + 1);
            if (!f(x + 1, y) || !f(x, y + 1))
                v = Math.max(0, v - 1);
            if (y === band)
                v = Math.max(0, v - 2);
            else if (y === band - 1 && v < 4)
                v++;
            p.px(x, y, tones[v]);
        }
}
// Hanging and falling stones: a rock is 12x12, a boulder 16x16 (the collision boxes), centred in their tile.
function worldStoneSprite(kind) {
    const key = 'stone:' + kind;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const size = kind === 'boulder' ? 16 : 12, R = WORLD_ROCK;
    return WORLD_ART_CACHE[key] = mkSpr(paint(size, size, p => {
        if (kind === 'boulder') {
            qRockFill(p, [[1, 5], [4.5, 1], [11, 1], [15, 4.5], [15, 11], [11.5, 15], [4, 15], [1, 11]], 9);
            for (const [x, y] of [[9, 3], [9, 4], [10, 5], [10, 6], [11, 7]])
                p.px(x, y, R.crack);
            p.px(4, 3, R.s);
            p.px(5, 12, R.k);
            p.px(6, 12, R.k);
            p.px(7, 13, R.k);
        }
        else {
            qRockFill(p, [[1, 4], [4, 1], [8.5, 1], [11, 3.5], [11, 8], [8, 11], [3.5, 11], [1, 8]], 7);
            for (const [x, y] of [[7, 2], [7, 3], [8, 4]])
                p.px(x, y, R.crack);
            p.px(3, 3, R.s);
        }
    }, null), size >> 1, size >> 1);
}
function drawWorldStone(e) {
    drawW(worldStoneSprite(e.stone), cx(e), cy(e), false, e.flash > 0 ? '#ffffff' : null);
}
// A dust lane under a hanging stone: twin streams of grit run from the stone to the floor it will hit, a small puff kicks
// up where they land, and amber brackets blink on that floor while the tell runs, so the whole affected area shows first.
function drawTremorLane(L, d, t) {
    const w = d.kind === 'boulder' ? 16 : 12, x0 = d.col * 16 + ((16 - w) >> 1), top = d.row * 16 + 16;
    let r = d.row + 1;
    while (r < L.h && !isSolidT(tileAt2(L, d.col, r)))
        r++;
    const floor = r * 16, len = floor - top;
    if (len <= 0)
        return;
    const camx = Math.round(G.camx), camy = Math.round(G.camy), R = WORLD_ROCK;
    for (const [sx, ph] of [[x0 + 3, 0], [x0 + w - 4, 5]])
        for (let i = 0; i < Math.ceil(len / 7); i++) {
            const py = top + ((t * 3 + i * 7 + ph) % len), jig = (i + ph) % 3 === 0 ? 1 : 0;
            ctx.fillStyle = i % 3 === 0 ? R.dust : R.dustD;
            ctx.fillRect(sx + jig - camx, py - camy, 1, 2);
        }
    const puff = (t >> 2) & 3;
    ctx.fillStyle = R.dustD;
    ctx.fillRect(x0 + (w >> 1) - 1 - puff - camx, floor - 2 - camy, 2 + puff * 2, 1);
    ctx.fillStyle = R.dust;
    ctx.fillRect(x0 + (w >> 1) - camx - (puff >> 1), floor - 3 - camy, 1 + puff, 1);
    if ((t >> 2) & 1) {
        ctx.fillStyle = R.amber;
        ctx.fillRect(x0 - camx, floor - 1 - camy, 2, 1);
        ctx.fillRect(x0 + w - 2 - camx, floor - 1 - camy, 2, 1);
        ctx.fillRect(x0 - camx, floor - 3 - camy, 1, 2);
        ctx.fillRect(x0 + w - 1 - camx, floor - 3 - camy, 1, 2);
    }
}
// Screen-shake dust: while the tell runs, grit sifts from every ceiling cell over the trigger zone (three rows up at most).
function drawTremorGrit(L, g, t) {
    const [zx, zy, zw] = g.rect, camx = Math.round(G.camx), camy = Math.round(G.camy), R = WORLD_ROCK;
    for (let x = zx + 5; x < zx + zw; x += 11) {
        const col = x >> 4;
        let row = zy >> 4, k = 0;
        while (k < 4 && !isSolidT(tileAt2(L, col, row))) {
            row--;
            k++;
        }
        if (k >= 4 || row < 0)
            continue;
        const ceil = (row + 1) * 16, h = hash2(x, zy), fall = (t * 2 + Math.floor(h * 40)) % 44;
        if (fall > 34)
            continue;
        ctx.fillStyle = h < 0.7 ? R.dustD : R.dust;
        ctx.fillRect(x - camx, ceil + fall - camy, 1, fall < 20 ? 2 : 1);
    }
}
// Hanging stones wobble during the tell and grow back (rows appear from the top) while the record regrows. Each hangs from
// a pair of chock stones in a short crack in the ceiling, so it reads as wedged loose rock, not a pickup.
function drawWorldTremor(g) {
    const L = G.level, st = g.tremor;
    if (!st || !g.drops || !worldOnScreen(g.rect))
        return;
    if (st.phase === 'tell')
        drawTremorGrit(L, g, st.t);
    const R = WORLD_ROCK;
    g.drops.forEach((d, i) => {
        const released = st.released[i], regrow = st.phase === 'regrow';
        if (released && !regrow)
            return;
        const spr = worldStoneSprite(d.kind), x0 = d.col * 16 + ((16 - spr.w) >> 1), y0 = d.row * 16 + ((16 - spr.h) >> 1);
        if (!released && (st.phase === 'tell' || st.phase === 'fall'))
            drawTremorLane(L, d, st.t);
        const wobble = !released && st.phase !== 'armed' ? ((G.t >> 1) & 1 ? 1 : -1) : 0;
        const rows = regrow ? Math.max(1, Math.ceil(spr.h * st.regrowT / TREMOR_REGROW)) : spr.h;
        const sx = Math.round(x0 - G.camx), sy = Math.round(y0 - G.camy), top = Math.round(d.row * 16 - G.camy);
        // ceiling crack and chocks (only where the cell above is solid rock)
        if (isSolidT(tileAt2(L, d.col, d.row - 1))) {
            const mx = sx + (spr.w >> 1);
            ctx.fillStyle = R.k;
            ctx.fillRect(mx, top - 3, 1, 3);
            ctx.fillRect(mx - 1, top - 5, 1, 2);
            ctx.fillRect(sx + 1, top, spr.w - 2, 1);
            for (const cxk of [sx, sx + spr.w - 3]) {
                ctx.fillStyle = R.k;
                ctx.fillRect(cxk, top, 3, 2);
                ctx.fillStyle = R.b;
                ctx.fillRect(cxk + 1, top, 1, 1);
            }
        }
        ctx.drawImage(spr.c, 0, 0, spr.w, rows, sx + wobble, sy, spr.w, rows);
    });
}
// Rubble: a settled boulder packed into one solid 16x16 cell, three stones under a gravel cap that reads as a walkable top.
// Over its last 60 ticks hairline cracks open (stage 1), then widen with bright chipped edges and lost corners (stage 2).
function worldRubbleSprite(stage) {
    const key = 'rubble:' + stage;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const R = WORLD_ROCK, C = QUARRY_CAP;
    return WORLD_ART_CACHE[key] = mkSpr(paint(16, 16, p => {
        p.r(0, 0, 16, 16, R.k);
        qRockFill(p, [[1, 3], [3, 1], [9, 1], [10, 5], [8.5, 9], [1, 9]], 6);
        qRockFill(p, [[10, 2], [15, 2], [15, 10], [11, 11], [9, 7]], 7);
        qRockFill(p, [[1, 10], [7, 9], [12, 11], [15, 11], [15, 15], [1, 15]], 13);
        for (let x = 0; x < 16; x++) {
            p.px(x, 0, (x & 7) === 5 ? C.s : C.h);
            p.px(x, 1, (x % 5) === 2 ? C.d : C.l);
            p.px(x, 2, (x & 3) === 1 ? C.k : C.m);
        }
        p.vl(15, 1, 15, R.k);
        p.hl(0, 15, 16, R.k);
        if (stage >= 1)
            for (const [x, y] of worldCrackPath(3, 16))
                if (y > 2)
                    p.px(x, y, R.crack);
        if (stage >= 2) {
            for (const [x, y] of worldCrackPath(9, 16))
                if (y > 1) {
                    p.px(x, y, R.crack);
                    p.px(x + 1, y, R.h);
                }
            for (const [x, y] of [[0, 0], [1, 0], [0, 1], [15, 0], [14, 0], [15, 1], [0, 15], [15, 15]])
                p.g.clearRect(x, y, 1, 1);
        }
    }, null), 0, 0);
}
function drawWorldRubble(L) {
    for (const cell of L.rubble || []) {
        if (!worldOnScreen([cell.col * 16, cell.row * 16, 16, 16]))
            continue;
        const left = RUBBLE_LIFE - cell.age, stage = left > RUBBLE_CRACK ? 0 : left > RUBBLE_CRACK / 2 ? 1 : 2;
        const jitter = stage ? ((cell.age >> 1) & 1 ? 1 : -1) : 0;
        drawSpr(worldRubbleSprite(stage), Math.round(cell.col * 16 - G.camx) + jitter, Math.round(cell.row * 16 - G.camy));
        if (stage && (cell.age & 3) === 0) {
            ctx.fillStyle = WORLD_ROCK.dust;
            ctx.fillRect(Math.round(cell.col * 16 + 3 + (cell.age * 5) % 10 - G.camx), Math.round(cell.row * 16 + 16 - G.camy), 1, 2);
        }
    }
}
// Crumbling ledge: a sandstone slab under the same gravel cap as the bench tops, with a bedding line, a ragged underside
// over the drop and open fractures always showing; while it shakes or reforms the fractures widen and their lips brighten.
function worldLedgeSprite(w, h, hot) {
    const key = `ledge:${w}:${h}:${hot}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const R = QUARRY_SAND, C = WORLD_ROCK;
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, h, p => {
        for (let x = 0; x < w; x++) {
            const under = h - 1 - (hash2(x >> 2, w) < 0.45 ? 2 : hash2(x >> 2, w + 1) < 0.5 ? 1 : 0);
            for (let y = 0; y <= under; y++) {
                let c = quarryTop(x + 37, 0, y) || (y === under ? R.k : y === under - 1 ? R.d : y === 9 ? R.b : y === 8 ? R.h : y < 8 ? R.l : y < under - 2 ? R.m : R.b);
                if (x === 0 || x === w - 1)
                    c = R.k;
                else if (x === 1 && y > 1)
                    c = R.l;
                else if (x === w - 2 && y > 1)
                    c = R.d;
                p.px(x, y, c);
            }
        }
        for (const [x, y] of [[0, 0], [w - 1, 0]])
            p.g.clearRect(x, y, 1, 1);
        for (let cell = 0; cell < w / 16; cell++)
            for (const [x, y] of worldCrackPath(cell + 21, h)) {
                const X = cell * 16 + x;
                if (X < 3 || X > w - 4 || y < 1 || y > h - 3)
                    continue;
                if (hot) {
                    p.px(X - 1, y, R.d);
                    p.px(X, y, C.k);
                    p.px(X + 1, y, C.s);
                }
                else {
                    p.px(X, y, R.d);
                    p.px(X + 1, y, R.h);
                }
            }
    }, null), 0, 0);
}
function worldRockChip(size, v) {
    const s = size - 1;
    return mkSpr(paint(size, size, p => qRockFill(p, v & 1 ? [[1, 2], [s - 2, 1], [s - 1, s - 2], [2, s - 1]] : [[2, 1], [s - 1, 2], [s - 2, s - 1], [1, s - 2]], (v & 2) ? size >> 1 : -1), null), size >> 1, size >> 1);
}
// Cracked sandstone seal: a pale dressed block (two courses with chisel marks) packed into the ore bin's west face, split by
// an open fracture (dark gap, lit lip) with branches and chipped corners, and two iron staples snapped across it.
function paintQuarrySeal(p, w, h) {
    const C = QUARRY_CAP, R = WORLD_ROCK, S = QUARRY_STEEL;
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const cy = y % 16;
            let c = cy === 0 ? C.s : cy === 15 ? C.k : cy === 14 ? C.d : x === 0 ? C.h : x === w - 1 ? C.k : x === w - 2 ? C.d : cy < 4 ? C.h : C.l;
            if (c === C.l && ((x * 3 + cy * 2 + (y >> 4)) % 7 === 0))
                c = C.m; // chisel marks
            p.px(x, y, c);
        }
    for (let cell = 0; cell < w / 16; cell++) {
        let x = 6 + Math.floor(hash2(cell + 41, h) * 3);
        for (let y = 0; y < h; y++) {
            const r = hash2(cell * 23 + y, 29);
            p.px(cell * 16 + x - 1, y, C.s);
            p.px(cell * 16 + x, y, R.k);
            p.px(cell * 16 + x + 1, y, R.k);
            p.px(cell * 16 + x + 2, y, C.d);
            if (y % 9 === 4) {
                const d = r < 0.5 ? -1 : 1;
                for (let k = 1; k < 4; k++)
                    p.px(cell * 16 + x + (d < 0 ? -1 : 2) + d * k, y + k, C.d);
            }
            if (r < 0.3)
                x = Math.max(4, x - 1);
            else if (r > 0.7)
                x = Math.min(10, x + 1);
        }
        for (const sy of [5, h - 10]) {
            p.r(cell * 16 + 2, sy, 4, 2, S.k);
            p.hl(cell * 16 + 2, sy, 3, S.l);
            p.r(cell * 16 + 11, sy + 1, 3, 2, S.k);
            p.hl(cell * 16 + 11, sy + 1, 2, S.m);
        }
    }
    for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1], [1, 0], [0, 1]])
        p.g.clearRect(x, y, 1, 1);
}
// Boulder ram head, w x 20: an iron cap plate (a walkable lit top), a dressed sandstone boulder bound by two iron straps with
// warning lamps that light through the tell, and an iron shoe whose hazard band marks the crush face.
function worldRamHeadSprite(w, heat) {
    const key = `ram:${w}:${heat}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const S = QUARRY_STEEL, R = WORLD_ROCK, Rg = QUARRY_RIG;
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, CRUSHER_HEAD, p => {
        p.r(0, 0, w, CRUSHER_HEAD, R.k);
        qRockFill(p, [[1, 7], [4, 3], [w - 5, 3], [w - 1, 7], [w - 1, 12], [w - 4, 15], [4, 15], [1, 12]], 9);
        p.hl(0, 0, w, S.k);
        p.hl(1, 1, w - 2, S.h);
        p.hl(1, 2, w - 2, S.m);
        p.hl(1, 3, w - 2, S.k);
        for (let x = 3; x < w - 3; x += 6)
            p.px(x, 2, S.s);
        for (const x of [5, w - 8]) {
            p.r(x, 3, 3, 12, S.k);
            p.vl(x, 4, 10, S.l);
            p.vl(x + 1, 4, 10, S.m);
            p.px(x + 1, 7, [S.d, Rg.hazD, R.amber, Rg.lampH][heat]);
        }
        p.hl(0, 15, w, R.k);
        for (let x = 1; x < w - 1; x++) {
            p.px(x, 16, ((x >> 1) & 3) < 2 ? Rg.haz : Rg.k);
            p.px(x, 17, ((x + 1 >> 1) & 3) < 2 ? Rg.haz : Rg.k);
        }
        p.hl(1, 18, w - 2, S.d);
        p.hl(0, 19, w, S.k);
    }, null), 0, 0);
}
// The ram's guide frame (art only: the solid head is the world crusher entity and the rect top is never terrain): two
// timber posts with iron straps, a head beam with a sheave block and the hoist chain down to the head.
function drawWorldRam(e) {
    const g = e.meta, age = G.level.playAge, state = worldGimmickState(g, age), t = worldCycle(g, age);
    const T = QUARRY_TIMBER, Rg = QUARRY_RIG;
    const heat = state === 'warning' ? Math.min(3, Math.floor(t / 12)) : state === 'slam' || state === 'hold' ? 3 : state === 'rise' ? Math.max(0, 3 - Math.floor((t - 83) / 10)) : 0;
    const jitter = state === 'warning' && t > 20 ? ((age >> 1) & 1 ? 1 : -1) : 0;
    const x = Math.round(e.x - G.camx) + jitter, y = Math.round(e.y - G.camy), top = Math.round(g.rect[1] - G.camy), w = e.w, floor = Math.round(g.rect[1] + g.rect[3] - G.camy);
    const fill = (c, X, Y, W, H) => { ctx.fillStyle = c; ctx.fillRect(X, Y, W, H); };
    const px0 = Math.round(e.x - G.camx);
    for (const px of [px0 - 5, px0 + w]) {
        fill(T.k, px, top + 4, 5, floor - top - 4);
        fill(T.l, px + 1, top + 4, 1, floor - top - 4);
        fill(T.m, px + 2, top + 4, 1, floor - top - 4);
        fill(T.d, px + 3, top + 4, 1, floor - top - 4);
        for (let Y = top + 14; Y < floor - 4; Y += 24) {
            fill(Rg.k, px, Y, 5, 2);
            fill(Rg.l, px, Y, 4, 1);
        }
    }
    fill(T.k, px0 - 8, top, w + 16, 7);
    fill(T.h, px0 - 7, top + 1, w + 14, 1);
    fill(T.m, px0 - 7, top + 2, w + 14, 3);
    fill(T.d, px0 - 7, top + 5, w + 14, 1);
    const mid = px0 + (w >> 1);
    fill(Rg.k, mid - 4, top + 5, 8, 6);
    fill(Rg.l, mid - 3, top + 6, 6, 1);
    fill(Rg.m, mid - 3, top + 7, 6, 3);
    fill(Rg.s, mid - 1, top + 8, 2, 1);
    for (let Y = top + 11; Y < y; Y++) {
        fill(Rg.k, mid - 1, Y, 3, 1);
        fill((Y & 3) < 2 ? Rg.h : Rg.d, mid + ((Y >> 1) & 1 ? 0 : 1) - 0, Y, 1, 1);
    }
    drawSpr(worldRamHeadSprite(w, heat), x, y);
}
// ---- Tidal Aqueduct skins: water, geysers, currents, sluice gates, rafts and the water jet ----
// Every skin shares one water ramp (teal to foam white) and the stage's rig steel (AQUEDUCT_RIG, stage-art.ts); warm lamps and
// red tell lamps are the cue colours. Everything reads the world clock or `G.t`; drawing never updates records.
// Water is the one material drawn with alpha: a body of water is translucent, so its tint (three depth tiers with checker
// seams) is composited over the room and the actors in it; every other pixel here is an opaque ramp colour.
const WORLD_TIDE = {
    k: '#0a1c26', d: '#164656', m: '#226e7e', b: '#3898a2', l: '#70c8c2', h: '#bcefe4', w: '#ffffff', foam: '#e6fbf4',
    tint: ['#1d7f98', '#15647e', '#0e4a66'], alpha: [0.18, 0.23, 0.27],
    lamp: '#ffb440', lampL: '#fff0c0', red: '#d8402a', redL: '#ffc8b0', redD: '#4a1812',
};
const WORLD_TIDE_WOOD = { k: '#1a110b', d: '#3c2a1c', b: '#54402a', m: '#6e5638', l: '#8e744e', h: '#b49a6c', rope: '#c4ae80', ropeD: '#7a6644' };
// The y of the open surface of a water zone in tile column c (null where the zone runs up to a ceiling or is covered).
function tideSurface(L, g, c) {
    const [, ry] = g.rect, r = ry >> 4;
    return !isSolidT(tileAt2(L, c, r)) && !isSolidT(tileAt2(L, c, r - 1)) ? ry : null;
}
function tideZoneAt(L, x, y) {
    return (L.gimmicks || []).find(g => worldIsWaterZone(g) && x >= g.rect[0] && x < g.rect[0] + g.rect[2] && y >= g.rect[1] && y < g.rect[1] + g.rect[3]);
}
// A 3x3 bubble: a pale rim lit on the upper left, open in the middle, at screen (x, y).
function tideBubble(x, y, big) {
    const T = WORLD_TIDE;
    ctx.fillStyle = T.l;
    ctx.fillRect(x, y + 1, 1, 1);
    ctx.fillRect(x + 1, y + 2, 1, 1);
    ctx.fillStyle = T.h;
    ctx.fillRect(x + 1, y, 1, 1);
    if (big) {
        ctx.fillStyle = T.l;
        ctx.fillRect(x + 2, y + 1, 1, 1);
        ctx.fillStyle = T.w;
        ctx.fillRect(x, y, 1, 1);
    }
}
// Behind the actors (called from drawWorldMechanics): rising bubbles, caustic glints under each open surface, and the sump-mouth
// clue: bubbles drift east out of the culvert mouth beside the cistern landing and rise up the drop shaft.
function drawWorldWaterBack(L) {
    const T = WORLD_TIDE, camx = Math.round(G.camx), camy = Math.round(G.camy), t = G.t;
    for (const g of L.gimmicks || []) {
        if (!worldIsWaterZone(g) || !worldOnScreen(g.rect))
            continue;
        const [rx, ry, rw, rh] = g.rect;
        for (let c = Math.max(rx >> 4, camx >> 4); c < Math.min((rx + rw) >> 4, (camx + W) >> 4) + 1; c++) {
            const s = tideSurface(L, g, c), h = hash2(c * 3 + 1, ry);
            if (s !== null)
                for (const sx of [2, 9]) { // caustics: short pale glints that wink in and out just under the surface
                    const k = hash2(c * 16 + sx, ry + 7);
                    if (((t >> 3) + Math.floor(k * 9)) % 4)
                        continue;
                    const gy = s + 4 + Math.floor(k * 12) + ((t >> 4) & 1);
                    worldClearFill(L, c * 16 + sx + ((t >> 3) & 1), gy, 2 + Math.floor(k * 3), 1, T.l);
                }
            if (h > 0.42)
                continue;
            const span = rh - 8, rise = (t * (0.3 + h * 0.6) + h * 997) % span, by = ry + rh - 4 - rise, bx = c * 16 + 3 + (Math.floor(h * 20) % 10) + (((t + c * 7) >> 4) & 1);
            if ((s !== null && by < s + 4) || isSolidT(tileAt2(L, bx >> 4, by >> 4)) || isSolidT(tileAt2(L, (bx + 2) >> 4, (by + 2) >> 4)))
                continue;
            tideBubble(bx - camx, Math.round(by - camy), h < 0.15);
        }
    }
    if (!worldOnScreen([680, 260, 120, 150]))
        return;
    for (let i = 0; i < 5; i++) {
        const ph = (t * 0.45 + i * 37) % 170, wob = ((t >> 3) + i) & 1;
        const x = ph < 72 ? 700 + ph : 772 + (ph - 72) * 0.12 + wob, y = ph < 72 ? 388 - (i % 3) * 5 - wob : 386 - (i % 3) * 5 - (ph - 72) * 1.15;
        if (y < 278)
            continue;
        tideBubble(Math.round(x - camx), Math.round(y - camy), i === 2);
    }
}
// In front of the actors: the translucent tint (shallow, mid and deep tiers with checker seams), the animated surface (a foam
// crest over a pale line, crests drifting), and the urchin grates drawn again on top so the tint never hides a hazard.
function drawWorldWater() {
    const L = G.level;
    if (!L)
        return;
    const T = WORLD_TIDE, camx = Math.round(G.camx), camy = Math.round(G.camy), age = G.t;
    for (const g of L.gimmicks || []) {
        if (!worldIsWaterZone(g) || !worldOnScreen(g.rect))
            continue;
        const [rx, ry, rw, rh] = g.rect;
        const c0 = Math.max(rx >> 4, camx >> 4), c1 = Math.min(((rx + rw) >> 4) - 1, (camx + W - 1) >> 4);
        const r0 = Math.max(ry >> 4, camy >> 4), r1 = Math.min(((ry + rh) >> 4) - 1, (camy + H - 1) >> 4);
        const rBot = (ry + rh) >> 4, showBot = rBot >= (camy >> 4) && rBot <= ((camy + H - 1) >> 4);
        const tierOf = (r) => { const d = r * 16 - ry; return d < 32 ? 0 : d < 80 ? 1 : 2; };
        for (let r = r0; r <= r1; r++) {
            const k = tierOf(r), seam = r > ry >> 4 && tierOf(r - 1) !== k;
            for (let c = c0; c <= c1; c++) {
                if (isSolidT(tileAt2(L, c, r)))
                    continue;
                const x = c * 16 - camx, y = r * 16 - camy;
                ctx.globalAlpha = T.alpha[k];
                ctx.fillStyle = T.tint[k];
                if (!seam) {
                    ctx.fillRect(x, y, 16, 16);
                    continue;
                }
                ctx.fillRect(x, y + 2, 16, 14);
                for (let j = 0; j < 2; j++)
                    for (let i = 0; i < 16; i++) {
                        const prev = ((i + j) & 1) === 0;
                        ctx.globalAlpha = T.alpha[prev ? k - 1 : k];
                        ctx.fillStyle = T.tint[prev ? k - 1 : k];
                        ctx.fillRect(x + i, y + j, 1, 1);
                    }
            }
        }
        if (showBot) {
            const k = tierOf(rBot);
            ctx.globalAlpha = T.alpha[k];
            ctx.fillStyle = T.tint[k];
            for (let c = c0; c <= c1; c++)
                if (tileAt2(L, c, rBot) === T_SPIKE)
                    ctx.fillRect(c * 16 - camx, rBot * 16 - camy, 16, 16);
        }
        ctx.globalAlpha = 1;
        for (let c = c0; c <= c1; c++) {
            const s = tideSurface(L, g, c);
            if (s === null || (s >> 4) < r0 || (s >> 4) > r1)
                continue;
            for (let i = 0; i < 16; i++) {
                const wx = c * 16 + i, crest = Math.sin((wx + age * 0.6) * 0.3) + 0.5 * Math.sin((wx - age * 0.9) * 0.13), off = crest > 0.7 ? -1 : crest < -0.8 ? 1 : 0;
                const X = wx - camx, Y = s - camy + off;
                ctx.fillStyle = crest > 1.1 ? T.w : T.foam;
                ctx.fillRect(X, Y, 1, 1);
                ctx.fillStyle = T.l;
                ctx.fillRect(X, Y + 1, 1, 1);
                if (crest > 0.2) {
                    ctx.fillStyle = T.b;
                    ctx.fillRect(X, Y + 2, 1, 1);
                }
            }
        }
        for (let r = r0; r <= r1; r++)
            for (let c = c0; c <= c1; c++) {
                const v = tileAt2(L, c, r);
                if (v === T_SPIKE)
                    ctx.drawImage(L.th.tiles.spike, c * 16 - camx, r * 16 - camy);
                else if (v === T_SPIKED)
                    ctx.drawImage(L.th.tiles.spikeD, c * 16 - camx, r * 16 - camy);
            }
        if (showBot)
            for (let c = c0; c <= c1; c++)
                if (tileAt2(L, c, rBot) === T_SPIKE)
                    ctx.drawImage(L.th.tiles.spike, c * 16 - camx, rBot * 16 - camy);
    }
}
// Splash droplets thrown up when Giga crosses a surface (debris kind 'splash'): four droplet shapes, lit top-left.
function worldSplashSprite(v) {
    const T = WORLD_TIDE, rows = [['.w.', 'whl', 'lbb', '.d.'], ['.ww.', 'whhl', '.lb.', '..d.'], ['w.', 'hl', 'bd'], ['.h..', 'whl.', '.lbl', '..dd']][v & 3];
    return mkSpr(paint(rows[0].length, rows.length, p => p.map(rows, 0, 0, { w: T.w, h: T.h, l: T.l, b: T.b, d: T.d }), null), rows[0].length >> 1, rows.length >> 1);
}
// Cracked valve-house door: a bricked-up doorway of small pale sandstone blocks (8 px courses, paler than the ashlar so it
// reads as infill) under a teal concrete lintel, split by an open fracture (dark gap, lit lip) with branches and chipped corners.
function paintAqueductSeal(p, w, h) {
    const S = AQUEDUCT_SAND, C = AQUEDUCT_CONC, K = WORLD_CRACKED;
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const cy = (y - 4) & 7, off = ((y - 4) >> 3) & 1 ? 4 : 0, bx = (x + off) & 7;
            let c = y < 4 ? (y === 0 ? C.h : y === 3 ? C.k : C.m) : cy === 7 || bx === 7 ? S.b : cy === 0 || bx === 0 ? S.s : cy === 6 ? S.l : S.h;
            if (x === 0)
                c = y < 4 ? C.l : S.s;
            else if (x === w - 1)
                c = S.d;
            p.px(x, y, c);
        }
    for (let cell = 0; cell < w / 16; cell++) {
        let x = 6 + Math.floor(hash2(cell + 53, h) * 3);
        for (let y = 2; y < h; y++) {
            const r = hash2(cell * 31 + y, 17);
            p.px(cell * 16 + x - 1, y, K.fracture);
            p.px(cell * 16 + x, y, K.fractureD);
            p.px(cell * 16 + x + 1, y, S.d);
            if (y % 10 === 6) {
                const d = r < 0.5 ? -1 : 1;
                for (let k = 1; k < 4; k++)
                    p.px(cell * 16 + x + (d < 0 ? -1 : 1) + d * k, y + k, S.d);
            }
            if (r < 0.3)
                x = Math.max(3, x - 1);
            else if (r > 0.7)
                x = Math.min(12, x + 1);
        }
    }
    for (const [x, y] of [[0, h - 1], [w - 1, h - 1], [w - 1, 4], [1, h - 1]])
        p.g.clearRect(x, y, 1, 1);
}
// Geyser grate: an iron grille whose slots show the glow (0 dark, 1 teal, 2 white).
function worldGeyserGrate(w, glow) {
    const key = `geyser-grate:${w}:${glow}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const R = AQUEDUCT_RIG, T = WORLD_TIDE;
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, 6, p => {
        p.r(0, 0, w, 6, R.k);
        p.hl(1, 0, w - 2, R.h);
        p.hl(1, 1, w - 2, R.m);
        p.hl(1, 5, w - 2, R.d);
        for (let x = 2; x < w - 3; x += 4) {
            p.r(x, 2, 2, 3, [R.k, T.b, T.foam][glow]);
            p.px(x, 2, [R.d, T.l, T.w][glow]);
        }
    }, null), 0, 0);
}
// Geyser: bubbles and a growing foam mound over a blinking grate through the 45-tick warning; while active, a bubble column under
// water and above it a spout of braided strands (a foam core between broken side sprays) that climbs, capped by a churning crown.
function drawWorldGeyser(g, age) {
    const L = G.level, state = worldGimmickState(g, age), t = worldCycle(g, age), T = WORLD_TIDE;
    const r = g.rect, x = Math.round(r[0] - G.camx), y = Math.round(r[1] - G.camy), w = r[2], h = r[3], floor = y + h, mid = x + (w >> 1);
    const live = state === 'active', warning = state === 'warning' || (!!g.always && state === 'grace');
    const zone = tideZoneAt(L, r[0] + (w >> 1), r[1] + h - 2), surf = zone ? Math.round(zone.rect[1] - G.camy) : floor;
    const spiked = [T_SPIKE, T_SPIKED].includes(tileAt2(L, r[0] >> 4, (r[1] + h) >> 4));
    const px = (X, Y, c) => { ctx.fillStyle = c; ctx.fillRect(X, Y, 1, 1); };
    if (live) {
        if (surf < floor) { // under water: an upwelling of dashed streams and a dense column of bubbles
            for (let Y = surf + 2; Y < floor - 4; Y++)
                for (const [dx, k] of [[-4, 0], [3, 5], [-1, 9]])
                    if (((Y + age * 3 + k) % 10) < 5)
                        px(mid + dx, Y, k === 9 ? T.h : T.l);
            for (let i = 0; i < 20; i++) {
                const span = floor - surf - 6, by = floor - 6 - ((age * 2.2 + i * 23) % span), bx = mid - 8 + ((i * 5) % 14) + (((age >> 2) + i) & 1);
                tideBubble(bx, Math.round(by), (i & 3) === 0);
            }
        }
        const top = y + 6 + ((age >> 2) & 1);
        for (let Y = top; Y < Math.min(surf, floor - 2); Y++) {
            const ph = Y + age * 3;
            for (let i = 0; i < 8; i++)
                px(mid - 4 + i, Y, i === 0 || i === 7 ? T.l : (ph + i * 3) % 9 < 6 ? T.foam : i === 2 ? T.w : T.h);
            for (const side of [-1, 1]) {
                if ((ph + (side > 0 ? 5 : 0)) % 11 < 6)
                    for (let k = 5; k < 8; k++)
                        px(mid + (side > 0 ? k - 1 : -k), Y, k === 7 ? T.b : T.l);
                if (hash2((ph >> 1) + side * 77, r[0]) < 0.1)
                    px(mid + side * (9 + ((ph >> 2) & 1)), Y, T.h);
            }
        }
        for (let i = 0; i < 7; i++) { // crown: churning foam lobes and spray falling off its shoulders
            const a = age * 0.25 + i * 0.9, ox = Math.round(Math.cos(a) * (3 + (i & 3))), oy = Math.round(Math.abs(Math.sin(a)) * 3);
            worldDisc(mid + ox - (i < 3 ? 3 : -3) * (i & 1), top - 2 - oy, i & 1 ? 2 : 3, i === 3 ? T.w : T.foam);
        }
        for (const side of [-1, 1])
            for (let k = 0; k < 3; k++) {
                const f = (age * 0.7 + k * 9) % 20;
                px(Math.round(mid + side * (8 + f * 0.4)), Math.round(top + f * 0.6 - 2 + ((f * f) / 40)), k ? T.h : T.l);
            }
        if (surf < floor)
            for (let i = 0; i < 12; i++)
                px(mid - 6 + i, surf - 1 - ((i + (age >> 1)) % 3 === 0 ? 1 : 0), T.foam); // boil at the surface
    }
    else if (warning) {
        const tt = state === 'warning' ? t : 30, hh = 6 + Math.round(tt * 0.7);
        for (let i = 0; i < 6; i++)
            tideBubble(mid - 7 + ((i * 7) % 13), Math.round(floor - 8 - ((age * 1.3 + i * 11) % hh)), i === 1);
        const mound = 2 + Math.min(4, tt >> 3);
        for (let j = 0; j < mound; j++)
            for (let i = -9 + j * 2; i <= 9 - j * 2; i++)
                if (((i + j + (age >> 1)) & 3) !== 0)
                    px(mid + i, floor - 5 - j, j === mound - 1 ? T.w : T.foam);
    }
    else if (((age >> 4) + (r[0] >> 4)) % 3 === 0) {
        tideBubble(Math.round(mid + Math.sin(age * 0.07) * 4), floor - 9 - ((age >> 1) % 14), false);
    }
    if (!spiked)
        drawSpr(worldGeyserGrate(w, live ? 2 : warning ? ((age >> 3) & 1 ? 2 : 1) : 0), x, floor - 4);
}
// Culvert current: streaks (a white head, a pale body and a dithered teal tail) and carried bubbles flow along the push
// direction through open water only.
function drawWorldCurrent(g, age) {
    const L = G.level, r = g.rect, T = WORLD_TIDE, dir = g.dir[0] || 1;
    if (!worldOnScreen(r))
        return;
    const lanes = Math.floor(r[3] / 9);
    for (let i = 0; i < lanes; i++) {
        const len = 10 + (i * 5) % 12, speed = 1.6 + (i % 3) * 0.5, span = r[2] + len + 8;
        for (let k = 0; k < 3; k++) {
            const travel = (age * speed + i * 53 + k * (span / 3)) % span, head = dir > 0 ? r[0] + travel - 4 : r[0] + r[2] - travel + 4;
            const y = r[1] + 5 + i * 9 + (k & 1) * 3;
            const seg = (a, b, c) => { const lo = Math.max(r[0], Math.min(a, b)), hi = Math.min(r[0] + r[2], Math.max(a, b)); if (hi > lo)
                worldClearFill(L, lo, y, hi - lo, 1, c); };
            seg(head, head - dir * 2, T.w);
            seg(head - dir * 2, head - dir * len * 0.6, T.h);
            seg(head - dir * len * 0.6, head - dir * len, T.l);
            if (k === 1) {
                const bx = head - dir * (len + 6);
                if (bx > r[0] && bx < r[0] + r[2] && !isSolidT(tileAt2(L, bx >> 4, (y - 3) >> 4)))
                    tideBubble(Math.round(bx - G.camx), Math.round(y - 3 - G.camy), false);
            }
        }
    }
}
// Channel current (conveyor on the water theme): a 3 px sheet of water over the bed whose crests and ripples slide the belt's
// way at its real speed, with a foam lip where it pours on at the upstream end.
function drawWorldChannel(g, age) {
    const T = WORLD_TIDE, r = g.rect, x = Math.round(r[0] - G.camx), y = Math.round(r[1] - G.camy), w = r[2], dir = g.direction || 1;
    if (x + w < 0 || x > W)
        return;
    const live = g.state === 'active' || worldGimmickState(g, age) === 'active', off = live ? Math.floor(age * CONVEYOR_SPEED * dir) : 0;
    ctx.fillStyle = T.b;
    ctx.fillRect(x, y - 2, w, 2);
    ctx.fillStyle = T.l;
    ctx.fillRect(x, y - 3, w, 1);
    for (let X = 0; X < w; X++) {
        const u = ((X - off) % 14 + 14) % 14;
        if (u < 4) {
            ctx.fillStyle = u === (dir > 0 ? 3 : 0) ? T.w : T.foam;
            ctx.fillRect(x + X, y - 3, 1, 1);
        }
        if (u === 7 || u === 8) {
            ctx.fillStyle = T.m;
            ctx.fillRect(x + X, y - 1, 1, 1);
        }
    }
    const lip = dir > 0 ? x : x + w - 3;
    ctx.fillStyle = T.foam;
    ctx.fillRect(lip, y - 4 - ((age >> 3) & 1), 3, 2);
}
// Sluice gate leaf, w x 20: a lit top plate (it carries riders), a teal-painted riveted frame with stiffener ribs and two red tell
// lamps (dark, glowing, lit, white), a brass lifting eye for the chains, then a rubber seal over the hazard-banded crush face.
function worldSluiceHeadSprite(w, heat) {
    const key = `sluice:${w}:${heat}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const R = AQUEDUCT_RIG, T = WORLD_TIDE;
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, CRUSHER_HEAD, p => {
        p.r(0, 0, w, CRUSHER_HEAD, R.k);
        p.hl(1, 0, w - 2, R.s);
        p.hl(1, 1, w - 2, R.h);
        p.hl(1, 2, w - 2, R.k);
        p.r(1, 3, w - 2, 10, R.m);
        p.vl(1, 3, 10, R.l);
        p.vl(w - 2, 3, 10, R.d);
        p.hl(1, 12, w - 2, R.d);
        for (let x = 7; x < w - 6; x += 6) {
            p.vl(x, 4, 8, R.k);
            p.vl(x + 1, 4, 8, R.l);
        }
        for (const x of [3, w - 4])
            for (const y of [4, 11])
                p.px(x, y, R.s);
        const mid = w >> 1;
        p.r(mid - 2, 3, 4, 3, R.k);
        p.px(mid - 1, 3, AQUEDUCT_RIG.lamp);
        p.px(mid, 3, AQUEDUCT_RIG.lampH);
        p.px(mid - 1, 4, '#7a5410'); // lifting eye
        for (const x of [4, w - 7]) {
            p.r(x, 7, 3, 3, R.k);
            p.px(x + 1, 8, [T.redD, '#8a2a1a', T.red, T.redL][heat]);
            if (heat === 3)
                p.px(x + 1, 7, T.w);
        }
        p.hl(0, 13, w, R.k);
        p.hl(1, 14, w - 2, '#20262a');
        for (let x = 1; x < w - 1; x++) {
            p.px(x, 15, ((x >> 1) & 3) < 2 ? R.haz : R.k);
            p.px(x, 16, ((x + 1 >> 1) & 3) < 2 ? R.haz : R.k);
        }
        p.hl(1, 17, w - 2, R.hazD);
        p.hl(1, 18, w - 2, R.d);
        p.hl(0, 19, w, R.k);
    }, null), 0, 0);
}
// The sluice housing at the top of the column: a steel box frame around a glass window onto the brass winch drum, a red tell lamp
// (blinking through the warning, lit while down) and, on Gate 5 only, a small amber service lamp that blinks slowly (the clue).
function worldSluiceHousingSprite(w, clue) {
    const key = `sluice-housing:${w}:${clue}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const R = AQUEDUCT_RIG, hw = w + 4, hh = CRUSHER_HEADROOM;
    return WORLD_ART_CACHE[key] = mkSpr(paint(hw, hh, p => {
        p.r(0, 0, hw, hh, R.k);
        p.r(1, 1, hw - 2, hh - 3, R.m);
        p.hl(1, 1, hw - 2, R.h);
        p.vl(1, 1, hh - 3, R.l);
        p.vl(hw - 2, 1, hh - 3, R.d);
        p.r(4, 4, hw - 8, 15, R.k); // window frame
        p.r(5, 5, hw - 10, 13, '#0e2a30');
        for (let i = 0; i < hw - 10; i++)
            for (let j = 0; j < 13; j++)
                if (((i - j) & 15) < 2)
                    p.px(5 + i, 5 + j, '#2a5258'); // glass glint
        p.r(7, 9, hw - 14, 6, '#7a5a22');
        p.hl(7, 9, hw - 14, '#e8c070');
        p.hl(7, 10, hw - 14, '#c89a4a'); // brass drum behind the glass
        for (let x = 9; x < hw - 8; x += 3)
            p.vl(x, 11, 3, '#4a3410');
        for (const x of [3, hw - 4])
            for (const y of [3, hh - 5])
                p.px(x, y, R.s);
        p.hl(0, hh - 3, hw, R.k);
        p.hl(1, hh - 2, hw - 2, R.d);
        p.hl(0, hh - 1, hw, R.k);
        if (clue) {
            p.r(1, 21, 5, 4, R.k);
            p.r(2, 22, 3, 2, '#7a5410');
        }
    }, null), 0, 0);
}
function drawWorldSluice(e) {
    const g = e.meta, age = G.level.playAge, state = worldGimmickState(g, age), t = worldCycle(g, age), T = WORLD_TIDE, R = AQUEDUCT_RIG;
    const heat = state === 'warning' ? Math.min(3, Math.floor(t / 12)) : state === 'slam' || state === 'hold' ? 3 : state === 'rise' ? Math.max(0, 3 - Math.floor((t - 83) / 10)) : 0;
    const jitter = state === 'warning' && t > 20 ? ((age >> 1) & 1 ? 1 : -1) : 0;
    const x = Math.round(e.x - G.camx), y = Math.round(e.y - G.camy), top = Math.round(g.rect[1] - G.camy), w = e.w, clue = g.id === 'aqueduct-gate-5';
    const fill = (c, X, Y, W2, H2) => { ctx.fillStyle = c; ctx.fillRect(X, Y, W2, H2); };
    // two chains from the drum to the lifting eye; the links are anchored to the head, so they travel with it, and rattle in the tell
    for (const cxp of [x + (w >> 1) - 5, x + (w >> 1) + 3]) {
        for (let Y = y - 1; Y > top + CRUSHER_HEADROOM - 3; Y--) {
            const k = (y - Y) % 6, jx = jitter && ((Y >> 2) & 1) ? jitter : 0;
            if (k < 3) {
                fill(R.k, cxp - 1 + jx, Y, 3, 1);
                fill(k === 1 ? R.l : R.h, cxp + jx, Y, 1, 1);
            }
            else {
                fill(k === 4 ? R.h : R.m, cxp + jx, Y, 1, 1);
                fill(R.k, cxp + 1 + jx, Y, 1, 1);
            }
        }
    }
    drawSpr(worldSluiceHousingSprite(w, clue), x - jitter - 2, top);
    const lit = state === 'warning' ? (age >> 2) & 1 : state === 'slam' || state === 'hold';
    fill(R.k, x + w - 6 - jitter, top + 21, 5, 4);
    fill(lit ? T.redL : T.redD, x + w - 5 - jitter, top + 22, 3, 2);
    if (lit)
        fill(T.w, x + w - 5 - jitter, top + 22, 1, 1);
    if (clue && ((age >> 5) & 1)) {
        fill(R.lamp, x - jitter, top + 22, 3, 2);
        fill(R.lampH, x - jitter, top + 22, 1, 1);
    }
    drawSpr(worldSluiceHeadSprite(w, heat), x, y);
    // water drips off the raised leaf through the tell and the hold, into the shared floor shadow
    if (state === 'warning' || state === 'hold' || state === 'rise') {
        const floor = Math.round(g.rect[1] + g.rect[3] - G.camy), fall = floor - (y + CRUSHER_HEAD);
        if (fall > 6)
            for (let i = 0; i < 3; i++) {
                const dy = (age * 3 + i * 23) % fall, dx = x + 5 + ((i * 11) % (w - 10));
                fill(dy < 3 ? T.h : T.l, dx, y + CRUSHER_HEAD + dy, 1, 2);
            }
    }
}
// Raft: a plank deck (the 32x8 collision box) lashed across two log floats that hang below it, with a lantern on a crooked
// post at the stern. Lantern glass: warm while it runs, dark when disabled; a ride raft would show the amber cue instead.
function worldRaftSprite(disabled, ride) {
    const key = `raft:${disabled}:${ride}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const T = WORLD_TIDE_WOOD, R = AQUEDUCT_RIG, top = 12;
    return WORLD_ART_CACHE[key] = mkSpr(paint(32, top + 14, p => {
        for (const fy of [top + 8, top + 10]) {
            p.r(1, fy, 30, 3, T.k);
            p.hl(2, fy, 28, fy === top + 8 ? T.l : T.m);
            p.hl(2, fy + 1, 28, T.d);
        }
        for (const fx of [1, 29]) {
            p.r(fx, top + 8, 2, 5, T.k);
            p.px(fx, top + 9, T.b);
        }
        p.r(0, top, 32, 8, T.k);
        for (let x = 1; x < 31; x++) {
            const pl = (x - 1) % 6, edge = pl === 5;
            p.px(x, top + 1, edge ? T.k : T.h);
            p.vl(x, top + 2, 4, edge ? T.k : pl === 0 ? T.l : (x * 7) % 11 === 0 ? T.b : T.m);
            p.px(x, top + 6, edge ? T.k : T.d);
        }
        for (const lx of [6, 24]) {
            p.vl(lx, top + 1, 6, T.rope);
            p.vl(lx + 1, top + 1, 6, T.ropeD);
        }
        // lantern on a post at the stern
        p.vl(3, 2, top - 1, T.k);
        p.vl(4, 2, top - 1, T.m);
        p.hl(3, 1, 5, T.k);
        p.hl(4, 1, 3, T.l);
        const glass = disabled ? ['#2a3236', '#4a5458'] : ride ? [R.lamp, R.lampH] : ['#e8b860', '#fff4cc'];
        p.r(5, 2, 5, 7, R.k);
        p.r(6, 3, 3, 4, glass[0]);
        p.px(6, 3, glass[1]);
        p.hl(5, 8, 5, R.m);
        p.hl(6, 1, 3, R.m);
    }, null), 16, top);
}
// Wake: while a raft travels, ripples peel off its trailing end along the waterline (8 px below the deck top).
function drawRaftWake(actor, state, age) {
    if (state !== 'travel01' && state !== 'travel10')
        return;
    const T = WORLD_TIDE, dir = state === 'travel01' ? 1 : -1, wy = Math.round(actor.y + 8 - G.camy), tail = Math.round(actor.x + (dir > 0 ? -2 : 34) - G.camx);
    for (let i = 0; i < 3; i++) {
        const d = ((age >> 2) + i * 3) % 9, X = tail - dir * d * 2;
        ctx.fillStyle = i ? T.l : T.foam;
        ctx.fillRect(Math.min(X, X - dir * 3), wy - (d < 3 ? 1 : 0), 3, 1);
    }
}
// Frozen jet: a column of clear blue ice the width of the jet, frozen mid-pour: braided strands (lit west, shaded east), cracks
// with a lit lip, a frost rim and drips under the nozzle. `flash` is a paler remap of the same pixels (shown while it melts).
const WORLD_JET_ICE = { k: '#0e2c5a', d: '#1e4f92', b: '#2e6cb8', m: '#4a8fd6', l: '#86c4f2', h: '#c4ecff', w: '#ffffff' };
const WORLD_JET_ICE_FLASH = { k: '#4a7ab0', d: '#86b4e0', b: '#a4cdf0', m: '#c4e2fa', l: '#e0f4ff', h: '#f4fcff', w: '#ffffff' };
function worldJetIceSprite(h, flash) {
    const key = `jet-ice:${h}:${flash}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const I = flash ? WORLD_JET_ICE_FLASH : WORLD_JET_ICE;
    return WORLD_ART_CACHE[key] = mkSpr(paint(16, h, p => {
        for (let y = 0; y < h; y++)
            for (let x = 0; x < 16; x++) {
                const strand = (x + Math.round(Math.sin(y * 0.18) * 1.2) + 16) % 5;
                let c = x === 0 || x === 15 ? I.k : x === 1 ? I.h : x === 14 ? I.d : x === 13 ? I.b : strand === 0 ? I.l : strand === 4 ? I.b : x < 7 ? I.m : (x + y) & 1 && x < 10 ? I.m : I.b;
                if (y === 0 || y === h - 1)
                    c = I.k;
                else if (y === 1 || y === h - 2)
                    c = x > 0 && x < 15 ? I.h : c;
                p.px(x, y, c);
            }
        for (let cell = 0; cell < h / 16; cell++)
            for (const [cx2, cy2] of worldCrackPath(cell + 31, 16)) {
                const Y = cell * 16 + cy2;
                if (cx2 < 3 || cx2 > 12 || Y < 3 || Y > h - 4)
                    continue;
                p.px(cx2, Y, I.k);
                p.px(cx2 - 1, Y, I.w);
            }
        for (const [x, y] of [[4, 9], [10, 37], [5, 64], [9, 90]])
            if (y < h - 4) {
                p.px(x, y, I.w);
                p.px(x + 1, y + 1, I.h);
            }
        for (const [x, y] of [[0, 0], [15, 0], [0, h - 1], [15, h - 1]])
            p.g.clearRect(x, y, 1, 1);
    }, null), 0, 0);
}
// The water jet: a braided stream (foam core between pale strands and teal edges, sliding down) from the pipe nozzle into the
// drain grate, with a splash crown on the grate; or, once frozen by Cryo Shield, the ice column, flashing paler through its
// last JET_ICE_FLASH ticks before it melts.
function drawWorldJet(m) {
    const L = G.level, T = WORLD_TIDE, [c, r, w, h] = m.rect, x = Math.round(c * 16 - G.camx), y = Math.round(r * 16 - G.camy);
    if (x + w * 16 < 0 || x > W || y + h * 16 < -8 || y > H)
        return;
    if (m.frozenAt !== undefined) {
        const age = jetIceAge(L, m), flash = age >= JET_ICE_LIFE - JET_ICE_FLASH && ((age >> 2) & 1) === 1;
        drawSpr(worldJetIceSprite(h * 16, flash), x, y);
        return;
    }
    const age = G.t, mid = x + w * 8, hh = h * 16;
    const px = (X, Y, col) => { ctx.fillStyle = col; ctx.fillRect(X, Y, 1, 1); };
    for (let Y = 0; Y < hh - 2; Y++) {
        const ph = Y - age * 3, wob = Y > 8 ? Math.round(Math.sin((Y + age) * 0.21) * 0.6) : 0;
        for (let i = -3; i <= 2; i++) {
            const col = i === -3 || i === 2 ? T.b : ((ph + i * 4) % 10 + 10) % 10 < 4 ? T.foam : i === -1 ? T.w : T.l;
            px(mid + i + wob, y + Y, col);
        }
        if (Y > 12 && hash2((ph >> 1) + 9, c) < 0.07)
            px(mid + (((ph >> 3) & 1) ? 4 : -5) + wob, y + Y, T.h);
    }
    for (let i = 0; i < 5; i++) {
        const a = age * 0.22 + i * 1.3, ox = Math.cos(a) * (4 + i), oy = Math.abs(Math.sin(a)) * (3 + (i & 1) * 2);
        worldDisc(mid + ox, y + hh - 3 - oy, 1 + (i & 1), i === 2 ? T.w : T.foam);
    }
}
// ---- Jackpot Orbit skins: gravity well (wheel), low-gravity bay, hologram cards, marquee bulbs and pinball bumpers ----
// The casino ramps of the `gravity` theme: navy space, magenta and cyan neon, gold trim, felt green, crimson. Neon keeps to its own
// colours; every pixel is opaque except the ghost frames of a card or bulb about to appear. Timelines read the world clock (`age`: the
// wheel's state and spin, the cells' windows) and cosmetic drift reads `G.t`; drawing never updates a record. Colours come from the
// stage's named ramps in jackpot-art.ts (gold, chrome, the roulette pockets, the bumper crimson and the hologram ramp).
const WORLD_CASINO = {
    k: JACKPOT_HOLO.k, navy: JACKPOT_HOLO.navy, navyL: JACKPOT_HOLO.navyL, ink: JACKPOT_HOLO.ink,
    gold: JACKPOT_GOLD.l, goldL: JACKPOT_GOLD.h, goldD: JACKPOT_GOLD.m, red: JACKPOT_BUMPER.m, redL: JACKPOT_BUMPER.h, redD: JACKPOT_BUMPER.d,
    felt: JACKPOT_FELT.l, feltL: JACKPOT_FELT.h, cyan: JACKPOT_HOLO.cyan, cyanL: JACKPOT_HOLO.cyanL, cyanD: JACKPOT_HOLO.cyanD,
    scan: JACKPOT_HOLO.scan, edge: JACKPOT_HOLO.edge, mag: JACKPOT_HOLO.mag, magL: JACKPOT_HOLO.magL, magD: JACKPOT_HOLO.magD,
    w: JACKPOT_SPIKE.s, chrome: JACKPOT_SPIKE.l, chromeD: JACKPOT_SPIKE.d, glass: JACKPOT_GOLD.s,
};
// ---- Roulette wheel (physics, skin wheel) ----
// A hub set in solid terrain or a spike bed is a floor wheel; a hub in open air hangs from the ceiling above it, upside down.
function worldWheelHangs(L, g) {
    const v = tileAt2(L, g.hub[0] >> 4, g.hub[1] >> 4);
    return !(isSolidT(v) || v === T_SPIKE || v === T_SPIKED);
}
// Wheel turn in pockets (one pocket = a twelfth of a turn): creeping through the warning, whirling while active, slowing to a stop over
// the first 40 ticks of the off stretch and still until the next warning. An `always` wheel never stops.
const WHEEL_SPIN_CYCLE = 49.75; // 2.25 (warning) + 37.5 (active) + 10 (slow-down)
function worldWheelSpin(g, age) {
    if (g.always)
        return age * 0.5;
    const e = age - worldGraceAge(g);
    if (e < 0)
        return 0;
    const t = e % WHEEL_CYCLE, u = Math.min(Math.max(t - WHEEL_ACTIVE_END, 0), 40);
    const local = t < WHEEL_WARNING ? t * 0.05 : t < WHEEL_ACTIVE_END ? 2.25 + (t - WHEEL_WARNING) * 0.5 : 39.75 + 0.5 * (u - u * u / 80);
    return Math.floor(e / WHEEL_CYCLE) * WHEEL_SPIN_CYCLE + local;
}
// The wheel seen at a slant, a 32x12 ellipse centred on the hub over a 2 px lacquered bowl side: a brass bowl rim (lit on its far
// edge), a chrome ball track, twelve red and black pockets (one felt-green zero) between brass frets, a brass cone and a chrome turret
// whose four arms turn with the pockets. `frame` turns by whole pockets; a hanging wheel is mirrored so its bowl side shows above.
function worldWheelSprite(frame, hang) {
    const key = `wheel:${frame}:${hang}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const Lq = JACKPOT_LACQUER, Ch = JACKPOT_SPIKE, Gd = JACKPOT_GOLD, P = JACKPOT_POCKET, F = JACKPOT_FELT;
    return WORLD_ART_CACHE[key] = mkSpr(paint(32, 14, p => {
        for (let y = 0; y < 14; y++)
            for (let x = 0; x < 32; x++) {
                const yy = hang ? 13 - y : y, nx = (x + 0.5 - 16) / 15.5, ny = (yy + 0.5 - 6) / 5.5, rho = Math.sqrt(nx * nx + ny * ny);
                if (rho > 1) { // the bowl's side under the rim (above it when hanging)
                    const side = yy > 6 && nx * nx + Math.pow((yy + 0.5 - 8) / 5.5, 2) <= 1;
                    if (side)
                        p.px(x, y, yy === 13 || Math.abs(nx) > 0.9 ? Lq.k : nx < -0.5 ? Lq.m : Lq.d);
                    continue;
                }
                const turn = (Math.atan2(ny, nx) / (2 * Math.PI) + 1) % 1, far = ny < 0, lit = nx + ny < -0.3;
                let c;
                if (rho > 0.93)
                    c = Lq.k;
                else if (rho > 0.82)
                    c = far ? (lit ? Gd.h : Gd.l) : lit ? Gd.l : Gd.m;
                else if (rho > 0.71)
                    c = far ? Ch.d : lit ? Ch.l : Ch.m;
                else if (rho > 0.44) {
                    const u = turn * 12 + frame, s = Math.floor(u) % 12, fret = u - Math.floor(u) < 0.12;
                    c = fret ? (far ? Gd.d : Gd.m) : s === 0 ? (far ? F.l : F.h) : s & 1 ? (far ? P.redD : P.red) : far ? P.blkD : P.blk;
                }
                else if (rho > 0.2) {
                    const arm = Math.abs(((turn * 4 + frame / 3) % 1) - 0.5) > 0.42;
                    c = arm ? (lit ? Ch.h : Ch.l) : lit ? Gd.h : far ? Gd.l : Gd.m;
                }
                else
                    c = lit ? Ch.s : Ch.l;
                p.px(x, y, c);
            }
    }, null), 16, hang ? 8 : 6);
}
// State comes from the mechanic (worldGimmickState); the skin only draws it. Behind the actors: the ring of rim lights tracing the circle
// of pull (amber chase while it warns, a faster magenta and cyan chase while it pulls, nothing while it rests), the hanging rod, the wheel,
// spike cells drawn again over it, chips streaming in to the hub while active, and the ball (rattling round the rim during the warning,
// then resting in a pocket that turns with the wheel).
function drawWorldWheel(g, age) {
    if (!worldOnScreen(worldWheelBounds(g)))
        return;
    const L = G.level, C = WORLD_CASINO, hx = g.hub[0], hy = g.hub[1], r = g.r, camx = Math.round(G.camx), camy = Math.round(G.camy);
    const state = worldGimmickState(g, age), warning = state === 'warning', active = state === 'active', hang = worldWheelHangs(L, g);
    const e = age - worldGraceAge(g), t = g.always || e < 0 ? 0 : e % WHEEL_CYCLE;
    if (warning || active) {
        const n = Math.max(24, Math.round(Math.PI * 2 * r / 9)), chase = G.t >> 1;
        for (let k = 0; k < n; k++) {
            const a = k * Math.PI * 2 / n, x = Math.round(hx + Math.cos(a) * r) - 1, y = Math.round(hy + Math.sin(a) * r) - 1;
            if (x + 2 < camx || x > camx + W || y + 2 < camy || y > camy + H)
                continue;
            const col = active ? ((k + chase) % 3 === 0 ? C.w : k & 1 ? C.mag : C.cyan)
                : t >= WHEEL_WARNING - 12 ? ((G.t >> 1) & 1 ? C.goldL : C.gold) : (k + chase) % 4 === 0 ? C.goldL : C.gold;
            worldClearFill(L, x, y, 2, 2, col);
        }
    }
    if (hang) { // the rod up to the ceiling
        let row = (hy >> 4) - 1;
        while (row >= 0 && !isSolidT(tileAt2(L, hx >> 4, row)))
            row--;
        const top = (row + 1) * 16, len = hy - 6 - top;
        if (len > 0) {
            ctx.fillStyle = C.k;
            ctx.fillRect(hx - 2 - camx, top - camy, 4, len);
            ctx.fillStyle = C.chromeD;
            ctx.fillRect(hx - 1 - camx, top - camy, 2, len);
            ctx.fillStyle = C.chrome;
            ctx.fillRect(hx - 1 - camx, top - camy, 1, len);
        }
    }
    const spin = worldWheelSpin(g, age);
    drawSpr(worldWheelSprite(((Math.floor(spin) % 12) + 12) % 12, hang), hx - camx, hy - camy);
    for (let rr = (hy - 6) >> 4; rr <= (hy + 6) >> 4; rr++)
        for (let cc = (hx - 16) >> 4; cc <= (hx + 16) >> 4; cc++) {
            const v = tileAt2(L, cc, rr); // a spike bed under the hub stays lethal-looking: its spikes are drawn over the wheel
            if (v === T_SPIKE)
                ctx.drawImage(L.th.tiles.spike, cc * 16 - camx, rr * 16 - camy);
            else if (v === T_SPIKED)
                ctx.drawImage(L.th.tiles.spikeD, cc * 16 - camx, rr * 16 - camy);
        }
    if (active) {
        const chips = [C.gold, C.red, C.goldL, C.redL], n = Math.min(14, Math.max(6, Math.round(r / 7)));
        for (let i = 0; i < n; i++) { // chips run in along the circle of pull, curling toward the hub
            const f = ((G.t * 1.5 + i * 41) % 54) / 54, rho = r * (1 - f), a = i * 2.399 + f * 1.3;
            if (rho < 6)
                continue;
            const x = Math.round(hx + Math.cos(a) * rho), y = Math.round(hy + Math.sin(a) * rho);
            worldClearFill(L, x, y, 2, 2, chips[i & 3]);
            if ((i & 3) === 0)
                worldClearFill(L, x, y, 1, 1, C.goldL);
        }
    }
    const ang = warning ? t * 0.9 : (3.5 - spin) * Math.PI / 6, sy = hang ? -1 : 1;
    const bx = Math.round(hx + Math.cos(ang) * 13) + (warning ? G.t & 1 : 0), by = Math.round(hy + sy * Math.sin(ang) * 4.6) - (warning ? (G.t >> 1) & 1 : 0);
    ctx.fillStyle = C.w;
    ctx.fillRect(bx - 1 - camx, by - 1 - camy, 2, 2);
    ctx.fillStyle = C.chrome;
    ctx.fillRect(bx - camx, by - camy, 1, 1);
}
// ---- Flux well (physics, skin flux; Core Works) ----
// The same circle and clock as the wheel, drawn as a containment coil set in a steel housing: a 2 px steel collar (lit on its top-left,
// shaded on its bottom-right, four bolts on the diagonals) around a dark port, a coil ring inside it split into twelve segments whose
// lit segments chase round while the well warns or pulls, and a shaded core (lit top-left, a white specular when pulling). The housing
// is sized from the well's radius, so the 56 px dish, the 112 px lift and the 150 px float well each read at their own scale. A ring of
// rim lights traces the circle of pull (dim while it warns, a faster white and cyan chase while it pulls), and filings and frost motes
// stream toward the hub while it is active. Spike cells are drawn again over it.
const WORLD_FLUX = { k: '#08121e', port: '#0c2236', d: '#0f4d78', m: '#2b93c4', l: '#7feeff', h: '#d4fbff', w: '#ffffff', fil: '#c5d4e0',
    steelD: '#2b3a4c', steel: '#4c6178', steelL: '#8aa2b8' };
// Coil light by mechanic state: 0 off or in the grace, 1 warning, 2 pulling. `ring` is the unlit segment, `chase` the lit one.
const WORLD_FLUX_LIGHT = [
    { ring: WORLD_FLUX.d, chase: WORLD_FLUX.d, core: [WORLD_FLUX.d, WORLD_FLUX.m, WORLD_FLUX.m] },
    { ring: WORLD_FLUX.d, chase: WORLD_FLUX.m, core: [WORLD_FLUX.m, WORLD_FLUX.l, WORLD_FLUX.h] },
    { ring: WORLD_FLUX.m, chase: WORLD_FLUX.h, core: [WORLD_FLUX.l, WORLD_FLUX.h, WORLD_FLUX.w] },
];
// Housing radius in px: 6 at the smallest, 14 at the largest (a 112 px lift and anything larger share it).
function worldFluxCoreSize(r) { return Math.min(14, Math.max(6, Math.round(r / 8))); }
function worldFluxCoreSprite(s, level, frame) {
    const key = `flux:${s}:${level}:${frame}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const N = 2 * s + 2, c = N / 2, L = WORLD_FLUX_LIGHT[level], F = WORLD_FLUX, coil = Math.max(3, Math.round(s * 0.62)), thick = s >= 10 ? 1.6 : 0.6, core = Math.max(2, Math.round(s * 0.24));
    return WORLD_ART_CACHE[key] = mkSpr(paint(N, N, p => {
        for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++) {
                const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy), lit = dx + dy < 0;
                let col = null;
                if (d > s + 0.5)
                    continue;
                if (d > s - 0.5)
                    col = F.k; // outline
                else if (d > s - 2.5) { // steel collar, light from the top-left
                    col = d > s - 1.5 ? (lit ? F.steelL : F.steelD) : F.steel;
                    const diag = Math.abs(Math.abs(dx) - Math.abs(dy)) < 1 && d > s - 2;
                    if (diag && s >= 8)
                        col = dx < 0 && dy < 0 ? F.w : F.steelL; // bolts on the diagonals
                }
                else if (d > coil + 0.5)
                    col = F.port; // the dark port inside the collar
                else if (d > coil - thick) { // coil ring: twelve segments, every third lit and turning with `frame`
                    const seg = Math.floor(((Math.atan2(dy, dx) / (Math.PI * 2) + 1) * 12 + frame * 2)) % 12;
                    col = level && seg % 3 === 0 ? L.chase : L.ring;
                }
                else if (d > core + 0.5)
                    col = F.port;
                else
                    col = dx + dy < -core * 0.6 ? L.core[2] : dx + dy > core * 0.6 ? L.core[0] : L.core[1]; // shaded core
                p.px(x, y, col);
            }
        if (level === 2)
            p.px(Math.floor(c - core * 0.5), Math.floor(c - core * 0.5), F.w); // specular while pulling
    }, null), c, c);
}
function drawWorldFlux(g, age) {
    if (!worldOnScreen(worldWheelBounds(g)))
        return;
    const L = G.level, F = WORLD_FLUX, hx = g.hub[0], hy = g.hub[1], r = g.r, camx = Math.round(G.camx), camy = Math.round(G.camy);
    const state = worldGimmickState(g, age), warning = state === 'warning', active = state === 'active';
    const e = age - worldGraceAge(g), t = g.always || e < 0 ? 0 : e % WHEEL_CYCLE;
    if (warning || active) { // rim lights around the circle of pull
        const n = Math.max(24, Math.round(Math.PI * 2 * r / 9)), chase = G.t >> 1;
        for (let k = 0; k < n; k++) {
            const a = k * Math.PI * 2 / n, x = Math.round(hx + Math.cos(a) * r) - 1, y = Math.round(hy + Math.sin(a) * r) - 1;
            if (x + 2 < camx || x > camx + W || y + 2 < camy || y > camy + H)
                continue;
            const col = active ? ((k + chase) % 3 === 0 ? F.w : k & 1 ? F.m : F.l)
                : t >= WHEEL_WARNING - 12 ? ((G.t >> 1) & 1 ? F.l : F.m) : (k + chase) % 4 === 0 ? F.m : F.d;
            worldClearFill(L, x, y, 2, 2, col);
        }
    }
    const s = worldFluxCoreSize(r), frame = warning || active ? Math.floor(G.t / 4) % 6 : 0;
    drawSpr(worldFluxCoreSprite(s, warning ? 1 : active ? 2 : 0, frame), hx - camx, hy - camy);
    for (let rr = (hy - s - 2) >> 4; rr <= (hy + s + 2) >> 4; rr++)
        for (let cc = (hx - s - 2) >> 4; cc <= (hx + s + 2) >> 4; cc++) {
            const v = tileAt2(L, cc, rr); // a spike bed under the core stays lethal-looking: its spikes are drawn over the core
            if (v === T_SPIKE)
                ctx.drawImage(L.th.tiles.spike, cc * 16 - camx, rr * 16 - camy);
            else if (v === T_SPIKED)
                ctx.drawImage(L.th.tiles.spikeD, cc * 16 - camx, rr * 16 - camy);
        }
    if (active) { // filings and frost motes stream in along the circle of pull, curling toward the hub, and vanish at the core's edge
        const n = Math.min(16, Math.max(6, Math.round(r / 6)));
        for (let i = 0; i < n; i++) {
            const f = ((G.t * 1.5 + i * 41) % 54) / 54, rho = r * (1 - f), a = i * 2.399 + f * 1.3;
            if (rho < s + 2)
                continue;
            const x = Math.round(hx + Math.cos(a) * rho), y = Math.round(hy + Math.sin(a) * rho);
            if (i % 3 === 0)
                worldClearFill(L, x, y, 1, 1, F.w);
            else
                worldClearFill(L, x, y, 2, 2, i & 1 ? F.fil : F.l);
        }
    }
}
// ---- Low-gravity bay (physics, skin lowgrav) ----
// Chips and cards drift slowly upward through the bay, each tile column carrying two (hash-placed, slightly swaying), skipping solid cells.
// Giga's landing dust floats up from the world clock's actor pass (stepLowgravDust in world.ts).
function drawWorldLowGrav(g, age) {
    const r = g.rect;
    if (!worldOnScreen(r))
        return;
    const L = G.level, C = WORLD_CASINO, camx = Math.round(G.camx), span = r[3] + 12;
    for (let c = Math.max(r[0] >> 4, (camx >> 4) - 1); c <= Math.min((r[0] + r[2] - 1) >> 4, (camx + W) >> 4); c++)
        for (let i = 0; i < 2; i++) {
            const q = hash2(c * 5 + 3 + i * 31, r[1] + i * 7), rise = (G.t * (0.1 + q * 0.16) + q * 997) % span;
            const x = c * 16 + 2 + Math.floor(q * 10) + Math.round(Math.sin(G.t * 0.03 + q * 40) * 2), y = Math.round(r[1] + r[3] - rise);
            if (q < 0.55) { // a chip: gold disc with a lit corner
                worldClearFill(L, x, y, 3, 3, C.goldD);
                worldClearFill(L, x, y, 2, 2, C.gold);
                worldClearFill(L, x, y, 1, 1, C.goldL);
            }
            else { // a card tumbling: face (white with a pip), edge on, back (navy)
                const turn = ((G.t >> 3) + c + i) & 3, wd = turn & 1 ? 2 : 4;
                worldClearFill(L, x, y, wd, 6, turn < 2 ? C.w : C.navyL);
                if (turn === 0)
                    worldClearFill(L, x + 1, y + 2, 2, 2, q < 0.8 ? C.red : C.ink);
            }
        }
}
// ---- Hologram cards and marquee bulbs (pulse, skins card and bulb) ----
// Card suit symbols, 7x7; spades and clubs print in ink, hearts and diamonds in crimson.
const WORLD_SUITS = [
    ['...#...', '..###..', '.#####.', '#######', '#######', '...#...', '..###..'],
    ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
    ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'],
    ['..###..', '..###..', '###.###', '#######', '###.###', '...#...', '..###..'],
];
// A 16x16 hologram card: the face (a cyan-white body with a neon rim, scanlines, the suit in the middle and corner pips) or the back
// (a navy lattice). Anchored at its top-left corner.
function worldCardSprite(suit, face) {
    const key = `card:${face ? suit : 'back'}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const C = WORLD_CASINO;
    return WORLD_ART_CACHE[key] = mkSpr(paint(16, 16, p => {
        p.r(0, 0, 16, 16, C.k);
        if (face) {
            const ink = suit === 1 || suit === 2 ? C.red : C.ink;
            p.r(1, 1, 14, 14, C.cyan);
            p.r(2, 2, 12, 12, C.cyanL);
            for (let y = 3; y < 14; y += 4)
                p.hl(2, y, 12, C.scan);
            p.hl(2, 2, 12, C.w);
            p.vl(2, 2, 12, C.w);
            p.vl(13, 3, 11, C.edge);
            p.map(WORLD_SUITS[suit], 4, 4, { '#': ink });
            p.r(3, 3, 2, 2, ink);
            p.r(11, 11, 2, 2, ink);
        }
        else {
            p.r(1, 1, 14, 14, C.cyanD);
            p.r(2, 2, 12, 12, C.navy);
            for (let y = 2; y < 14; y++)
                for (let x = 2; x < 14; x++)
                    if (((x + y) & 3) === 0 || ((x - y + 16) & 3) === 0)
                        p.px(x, y, C.navyL);
            p.r(6, 6, 4, 4, C.cyanD);
            p.r(7, 7, 2, 2, C.cyan);
        }
        for (const [x, y] of [[0, 0], [15, 0], [0, 15], [15, 15]])
            p.g.clearRect(x, y, 1, 1);
    }, null), 0, 0);
}
// A 16x16 marquee bulb panel: gold frame, navy plate, a glass bulb on a chrome socket. lit 0 is dark glass, 1 a glowing filament (the
// tell), 2 the lit bulb.
function worldBulbSprite(lit) {
    const key = `bulb:${lit}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const C = WORLD_CASINO;
    return WORLD_ART_CACHE[key] = mkSpr(paint(16, 16, p => {
        p.r(0, 0, 16, 16, C.k);
        p.r(1, 1, 14, 14, C.goldD);
        p.hl(1, 1, 14, C.gold);
        p.vl(1, 1, 14, C.gold);
        p.r(2, 2, 12, 12, C.navy);
        for (const [x, y] of [[2, 2], [12, 2], [2, 12], [12, 12]]) {
            p.r(x, y, 2, 2, C.gold);
            p.px(x, y, C.goldL);
        }
        p.circ(8, 7, 5, lit === 2 ? C.goldD : C.navyL);
        p.circ(8, 7, 4, lit === 2 ? C.glass : lit === 1 ? C.goldD : C.navyL);
        if (lit === 2)
            p.circ(8, 7, 2, C.w);
        const fil = lit === 2 ? C.gold : lit === 1 ? C.goldL : C.goldD;
        for (const [x, y] of [[6, 7], [7, 6], [8, 7], [9, 6], [10, 7]])
            p.px(x, y, fil);
        p.r(6, 11, 4, 3, C.chromeD);
        p.hl(6, 11, 4, C.chrome);
        p.hl(6, 13, 4, C.k);
        for (const [x, y] of [[0, 0], [15, 0], [0, 15], [15, 15]])
            p.g.clearRect(x, y, 1, 1);
    }, null), 0, 0);
}
// One pulse cell at screen (x, y). Off it is air and draws only its tell: for the 30 ticks before it turns on a ghost fades in (a card
// shows its back, then turns over to its face during the last 10; a bulb's filament glows). On it is the solid face or lit bulb; for
// the last 20 ticks before it goes off it flickers between that and a dim frame (a faint card, a dark bulb).
function drawWorldHoloCell(skin, col, row, x, y, active, warningIn, warningOut) {
    if (x < -16 || x > W || y < -16 || y > H)
        return;
    const ix = Math.round(x), iy = Math.round(y), suit = (col * 3 + row) & 3, card = skin === 'card';
    if (active) {
        const flicker = warningOut > 0 && warningOut <= 20 && (G.t >> 1) % 2 === 0;
        if (card) {
            if (flicker)
                ctx.globalAlpha = 0.45;
            drawSpr(worldCardSprite(suit, true), ix, iy);
            ctx.globalAlpha = 1;
        }
        else {
            drawSpr(worldBulbSprite(flicker ? 0 : 2), ix, iy);
            if (!flicker) {
                ctx.fillStyle = WORLD_CASINO.goldL;
                for (const [dx, dy] of [[-1, 7], [16, 7], [8, -1], [8, 16]])
                    ctx.fillRect(ix + dx, iy + dy, 1, 1);
            }
        }
        return;
    }
    if (warningIn <= 0 || warningIn > 30)
        return;
    const p = (30 - warningIn) / 30;
    if (card) {
        const u = warningIn > 10 ? 0 : (10 - warningIn) / 10, wd = Math.max(2, Math.round(16 * Math.abs(Math.cos(u * Math.PI)))); // the flip: edge on at u = 0.5
        ctx.globalAlpha = 0.2 + 0.45 * p;
        ctx.drawImage(worldCardSprite(suit, u >= 0.5).c, 0, 0, 16, 16, ix + ((16 - wd) >> 1), iy, wd, 16);
        ctx.globalAlpha = 1;
    }
    else {
        ctx.globalAlpha = 0.3 + 0.5 * p;
        drawSpr(worldBulbSprite(1), ix, iy);
        ctx.globalAlpha = 1;
        if (warningIn <= 10 && (G.t >> 1) % 2 === 0) {
            ctx.fillStyle = WORLD_CASINO.goldL;
            for (const [dx, dy] of [[0, 0], [15, 0], [0, 15], [15, 15]])
                ctx.fillRect(ix + dx, iy + dy, 1, 1);
        }
    }
}
// ---- Pinball bumper (bounce, skin bumper) ----
// A 32x16 pad of solid map cells under a crimson cap (its top row is the pad top), a navy lamp band and a chrome skirt. `squash` 0..2
// presses the cap into the band for the launch frames. The lamps are drawn live: a cyan chase while idle, a white and magenta flash and
// a few gold glints thrown up after a launch (the "ding").
// The cap is a crimson dome (rounded ends, a lit crown and a pale star decal), the band a navy lamp channel, the skirt chrome with brass
// studs over a brass foot that sits on the floor like the terrain's nosing.
function worldBumperSprite(w, squash) {
    const key = `bumper:${w}:${squash}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const C = WORLD_CASINO, B = JACKPOT_BUMPER, Ch = JACKPOT_SPIKE, Gd = JACKPOT_GOLD, s = squash;
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, 16, p => {
        p.r(0, 0, w, 16, C.k);
        p.r(1, 9, w - 2, 5, Ch.m);
        p.hl(1, 9, w - 2, Ch.h);
        p.hl(1, 10, w - 2, Ch.l);
        p.hl(1, 13, w - 2, Ch.d);
        p.vl(1, 10, 3, Ch.h);
        p.vl(w - 2, 10, 3, Ch.d);
        for (let x = 4; x < w - 4; x += 8) {
            p.r(x, 11, 2, 2, Gd.m);
            p.px(x, 11, Gd.h);
        }
        p.hl(1, 14, w - 2, Gd.l);
        p.hl(1, 15, w - 2, Gd.d);
        p.r(1, s + 5, w - 2, 4, C.navy);
        p.hl(1, s + 5, w - 2, C.k);
        for (let j = 0; j < 5; j++) { // the dome: the top rows inset at the ends, lit toward the top-left
            const inset = j === 0 ? 3 : j === 1 ? 1 : 0;
            for (let x = 1 + inset; x < w - 1 - inset; x++)
                p.px(x, s + j, j === 0 ? (x < w / 2 ? B.h : B.l) : j === 4 ? B.d : x < 3 + inset ? B.h : x > w - 4 - inset ? B.d : j === 1 ? B.l : B.m);
            if (inset) {
                p.px(inset, s + j, C.k);
                p.px(w - 1 - inset, s + j, C.k);
            }
        }
        p.hl(5, s + 1, 6, B.s); // specular on the crown
        const sx = (w >> 1) - 2; // a small star decal on the cap
        for (const [dx, dy] of [[2, 1], [1, 2], [2, 2], [3, 2], [2, 3], [0, 2], [4, 2]])
            p.px(sx + dx, s + dy, dx === 0 || dx === 4 ? B.h : B.s);
        p.g.clearRect(0, 0, 3, 1);
        p.g.clearRect(w - 3, 0, 3, 1);
        p.g.clearRect(0, 1, 1, 1);
        p.g.clearRect(w - 1, 1, 1, 1);
    }, null), 0, 0);
}
function drawWorldBumper(g, age) {
    const r = g.rect;
    if (!worldOnScreen(r))
        return;
    const C = WORLD_CASINO, sq = ventCompress(g), x = Math.round(r[0] - G.camx), y = Math.round(r[1] - G.camy), w = r[2];
    const s = sq < 0 ? 0 : sq === 1 || sq === 2 ? 2 : 1, d = g.launchAt === undefined ? 99 : G.t - g.launchAt;
    drawSpr(worldBumperSprite(w, s), x, y);
    for (let i = 0, lamp = 3; lamp + 2 <= w - 3; i++, lamp += 4) {
        const col = d >= 0 && d < 8 ? (((G.t >> 1) + i) & 1 ? C.w : C.mag) : d >= 0 && d < 16 ? C.cyanL : (i + (age >> 3)) % 4 === 0 ? C.cyan : C.cyanD;
        ctx.fillStyle = col;
        ctx.fillRect(x + lamp, y + s + 6, 2, 2);
    }
    if (d >= 0 && d < 16)
        for (let i = 0; i < 4; i++) { // the ding: gold glints thrown up off the cap
            const gx = x + 4 + Math.floor((w - 8) * (i + 0.5) / 4), gy = y - 3 - Math.floor(d * (0.5 + (i & 1) * 0.3));
            ctx.fillStyle = i & 1 ? C.goldL : C.w;
            ctx.fillRect(gx, gy, 1, 1);
            if (d < 9) {
                ctx.fillRect(gx - 1, gy, 1, 1);
                ctx.fillRect(gx + 1, gy, 1, 1);
                ctx.fillRect(gx, gy - 1, 1, 1);
                ctx.fillRect(gx, gy + 1, 1, 1);
            }
        }
}
