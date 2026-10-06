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
    if (g.kind === 'conveyor') {
        drawWorldBelt(g, age);
        return;
    }
    if (g.kind === 'crusher') {
        drawWorldCrusherTell(g, age);
        return;
    }
    if (g.kind === 'force') {
        drawWorldSteam(g, age);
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
function worldPlatformSkin(g) { return g.skin || (G.level.theme === 'fire' ? 'ladle' : 'rail'); }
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
function worldPlatformSprite(disabled) {
    const key = 'platform:' + disabled;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(32, 8, p => {
        p.r(0, 0, 32, 8, '#101a2b');
        p.hl(1, 0, 30, '#d0e9e7');
        p.r(1, 2, 30, 4, '#647e8d');
        p.hl(3, 6, 26, '#344254');
        for (const x of [3, 26]) {
            p.r(x, 2, 3, 3, disabled ? '#475362' : '#87e5d7');
            p.px(x, 2, disabled ? '#939da7' : '#ffffff');
        }
        p.hl(10, 3, 12, '#283f54');
    }, null), 16, 0);
}
function drawWorldPlatform(actor) {
    const g = actor.meta, age = G.level.playAge, state = worldGimmickState(g, age);
    if (worldPlatformSkin(g) === 'ladle') {
        const vertical = g.topY0 !== g.topY1;
        if (vertical) {
            // Hoist cable from a pulley above the highest stop.
            const x = Math.round(actor.x + 16 - G.camx), top = Math.round(Math.min(g.topY0, g.topY1) - 30 - G.camy), y = Math.round(actor.y - G.camy);
            ctx.fillStyle = '#140d11';
            ctx.fillRect(x - 1, top, 3, y - top);
            ctx.fillStyle = '#8a7a72';
            ctx.fillRect(x, top, 1, y - top);
            for (let Y = y - 4 - ((age >> 1) & 3); Y > top; Y -= 4) {
                ctx.fillStyle = '#c9b8a8';
                ctx.fillRect(x, Y, 1, 1);
            }
            ctx.fillStyle = '#140d11';
            ctx.fillRect(x - 21, top - 7, 43, 5);
            ctx.fillStyle = '#5e4c4f';
            ctx.fillRect(x - 20, top - 6, 41, 3);
            ctx.fillStyle = '#a7897a';
            ctx.fillRect(x - 20, top - 6, 41, 1);
            worldDisc(x, top, 4, '#140d11');
            worldDisc(x, top, 3, '#6a5a5c');
            ctx.fillStyle = '#d9b48a';
            ctx.fillRect(x, top, 1, 1);
        }
        drawW(worldLadleSprite(g.disabled, !vertical), actor.x + 16, actor.y);
    }
    else
        drawW(worldPlatformSprite(g.disabled), actor.x + 16, actor.y);
    if (state === 'dwell0' || state === 'dwell1') {
        const next = state === 'dwell0' ? 1 : -1;
        worldArrow(Math.round(actor.x + 16 - G.camx), Math.round(actor.y - 6 - G.camy), { x: next * (g.centerX1 - g.centerX0), y: next * (g.topY1 - g.topY0), color: '#fff09c' });
    }
}
function drawWorldMechanics() {
    const L = G.level;
    if (!L)
        return;
    for (const gate of L.gates || [])
        drawW(worldGateSprite(gate), gate.rect[0] * 16, gate.rect[1] * 16);
    for (const control of L.controls || [])
        drawW(worldControlSprite(control, L.disabledGimmicks.has(control.controls)), (control.rect[0] + control.rect[2] / 2) * 16, (control.rect[1] + control.rect[3] / 2) * 16);
    for (const g of L.gimmicks || []) {
        if (g.kind !== 'platform') {
            drawWorldGimmick(g, L.playAge);
            continue;
        }
        if (worldPlatformSkin(g) === 'ladle')
            continue; // the Foundry paints its own rails and stops
        const state = worldGimmickState(g, L.playAge);
        for (const endpoint of [0, 1]) {
            const x = Math.round(g[('centerX' + endpoint)] - G.camx), y = Math.round(g[('topY' + endpoint)] - G.camy);
            ctx.fillStyle = '#28384d';
            ctx.fillRect(x - 18, y + 7, 36, 2);
            ctx.fillStyle = state === 'dwell' + endpoint ? '#fff09c' : g.disabled ? '#738091' : '#77b5bf';
            ctx.fillRect(x - 2, y + 8, 4, 2);
        }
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
// Crusher tell, shared by every skin: a floor shadow that darkens and widens,
// blinking footprint brackets, and grit shaken loose from the head.
function drawWorldCrusherTell(g, age) {
    const state = worldGimmickState(g, age);
    if (state !== 'warning' && state !== 'slam')
        return;
    const r = g.rect, x = Math.round(r[0] - G.camx), floor = Math.round(r[1] + r[3] - G.camy), w = r[2];
    const k = state === 'slam' ? 1 : worldCycle(g, age) / 45;
    const sw = Math.round(w * (0.55 + 0.45 * k)), sx = x + ((w - sw) >> 1);
    ctx.globalAlpha = 0.3 + 0.5 * k;
    ctx.fillStyle = '#0a0507';
    ctx.fillRect(sx, floor, sw, 3);
    ctx.fillRect(sx + 3, floor + 3, sw - 6, 2);
    ctx.globalAlpha = 0.25 + 0.6 * k;
    ctx.fillStyle = '#ff5a22';
    ctx.fillRect(sx + 1, floor - 1, sw - 2, 1);
    ctx.globalAlpha = 1;
    if ((age >> (k > 0.6 ? 1 : 2)) & 1) {
        ctx.fillStyle = '#ffb040';
        for (const X of [x - 1, x + w])
            ctx.fillRect(X, floor - 5, 1, 5);
        for (const X of [x - 1, x + w - 2])
            ctx.fillRect(X, floor - 1, 3, 1);
    }
    if (state === 'warning') {
        const head = Math.round(r[1] + CRUSHER_HEADROOM + CRUSHER_HEAD - G.camy), fall = floor - head;
        ctx.fillStyle = '#8a6a58';
        for (let i = 0; i < 4; i++) {
            const py = head + ((age * 2 + i * 13) % Math.max(1, fall));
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
// Steam updraft: a grate whose slits glow before and during a burst, sputters as
// the tell, then a rising column of puffs. The puffs move up; no arrows needed.
function worldGrateSprite(w, glow) {
    const key = `grate:${w}:${glow}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    return WORLD_ART_CACHE[key] = mkSpr(paint(w, 5, p => {
        p.r(0, 0, w, 5, '#140d11');
        p.hl(1, 0, w - 2, '#a07a62');
        p.hl(1, 4, w - 2, '#3a2a2a');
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
