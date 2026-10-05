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
    const frame = g.kind === 'conveyor' && state === 'active' ? Math.floor(age / 2) % 8 : state === 'active' || state === 'warning' ? (Math.floor(age / 6) & 3) : 0;
    const key = `${g.kind}:${w}:${h}:${g.direction || 0}:${state}:${frame}`;
    if (WORLD_ART_CACHE[key])
        return WORLD_ART_CACHE[key];
    const c = paint(w, h, p => {
        const active = state === 'active', warning = state === 'warning', live = active || warning;
        const metal = '#8b9ba9', dim = '#434f61', color = active ? '#fff0c4' : warning ? '#ffc968' : metal;
        if (g.kind === 'conveyor') {
            p.r(0, 0, w, Math.min(7, h), '#161e2d');
            p.hl(0, 0, w, metal);
            p.hl(0, 5, w, dim);
            const phase = active ? (frame * g.direction % 8 + 8) % 8 : 0;
            for (let x = -8 + phase; x < w; x += 8) {
                p.r(x, 2, 4, 2, active ? '#c3eaca' : dim);
                p.px(x + 3, 4, metal);
            }
        }
        else if (g.kind === 'fan') {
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
        else if (g.kind === 'piston') {
            p.r(0, 0, w, Math.min(5, h), dim);
            p.hl(0, 0, w, metal);
            if (active) {
                p.r(w / 2 - 4, 4, 8, h - 11, metal);
                p.vl(w / 2 - 3, 4, h - 11, '#e5edf1');
                p.r(1, h - 10, w - 2, 9, '#857156');
                p.hl(1, h - 10, w - 2, color);
            }
            else if (warning) {
                p.dith(1, 5, w - 2, h - 6, '#2c2938');
                p.r(2, h - 4, w - 4, 3, '#5d4b45');
            }
        }
        else if (g.kind === 'steam') {
            p.r(0, h - 5, w, 5, dim);
            p.hl(1, h - 5, w - 2, metal);
            if (active)
                for (let y = 1; y < h - 5; y += 4) {
                    const shift = (Math.floor(y / 4) + frame) & 3;
                    p.hl(2 + shift, y, Math.max(1, w - 5 - shift), '#7296a3');
                    p.hl(4 + shift, y + 1, Math.max(1, w - 9 - shift), '#d8f8ef');
                }
            if (warning)
                for (let i = 0; i < 3; i++) {
                    const x = 4 + (i * 9) % Math.max(5, w - 8), y = h - 9 - ((frame * 3 + i * 5) % Math.min(18, h - 6));
                    p.hl(x, y, 3, '#b9ebee');
                    p.px(x - 1, y + 1, '#649ba5');
                    p.hl(x, y + 2, 3, '#649ba5');
                }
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
    const state = worldGimmickState(g, age), rect = [Math.round(g.rect[0] - G.camx), Math.round(g.rect[1] - G.camy), g.rect[2], g.rect[3]];
    const [x, y, w, h] = rect;
    drawSpr(worldGimmickSprite(g, age), x, y);
    if (state === 'warning' || (state === 'active' && g.kind !== 'conveyor'))
        worldOutline(rect, g.kind === 'fan' ? '#9aeeef' : state === 'warning' ? '#ffc968' : '#ffe9c0');
    if (['fan', 'conveyor'].includes(g.kind) && ['active', 'warning'].includes(state)) {
        for (let X = x + 16; X < x + w - 2; X += 24)
            worldArrow(X, y + (g.kind === 'conveyor' ? 3 : h / 2), { x: g.direction, y: 0 });
    }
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
