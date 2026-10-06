'use strict';
// Map-owned gates, controls and traversal mechanics. This file loads after
// levels/enemies; loadLevel is called only after the full classic-script stack.
const T_GATE = 8;
const WORLD_GIMMICK_KINDS = new Set(['fan', 'conveyor', 'crusher', 'force', 'thorn', 'platform']);
const WORLD_GIMMICK_CYCLES = { fan: 150, crusher: 180, force: 180, thorn: 225 };
// A mechanic owns behavior; a skin owns only art and sound. Kinds listed here need
// a skin, taken from the record or the stage theme (hazards-rework.md).
const WORLD_SKINS = {
    crusher: { fire: 'forge' },
    force: { fire: 'steam' },
};
const CONVEYOR_SPEED = 0.8;
// Raised heads leave standing room above them (the top is a platform) and below them.
const CRUSHER_HEADROOM = 28, CRUSHER_HEAD = 20, CRUSHER_MIN_CLEARANCE = 28;
const FORCE_GROUND = 1.0, FORCE_AIR = 1.4, FORCE_LIFT = 0.6, FORCE_RISE_CAP = -2.8;
const HAZARD_PUSH = 4;
function worldSkin(g, theme) {
    const skins = WORLD_SKINS[g.kind];
    if (!skins)
        return g.skin;
    const skin = g.skin || skins[theme];
    return skin && Object.values(skins).includes(skin) ? skin : undefined;
}
function worldRect(rect, scale = 1) {
    return { x: rect[0] * scale, y: rect[1] * scale, w: rect[2] * scale, h: rect[3] * scale };
}
function worldRectValid(rect, maxX, maxY, label) {
    if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite) ||
        rect[0] < 0 || rect[1] < 0 || rect[2] <= 0 || rect[3] <= 0 ||
        rect[0] + rect[2] > maxX || rect[1] + rect[3] > maxY) {
        throw new Error('Invalid world rectangle: ' + label);
    }
}
function validateWorldMetadata(stageId, def, rows, width, height, bossCol) {
    const gates = def.gates || [], controls = def.controls || [], gimmicks = def.gimmicks || [];
    const permanents = (def.permanents || []); // authored entries are complete (model.d.ts types them Partial)
    const unique = (records, category) => {
        const ids = new Set();
        for (const r of records) {
            if (!r || typeof r.id !== 'string' || !r.id || ids.has(r.id))
                throw new Error('Duplicate or missing ' + category + ' id');
            ids.add(r.id);
        }
        return ids;
    };
    const gateIds = unique(gates, 'gate'), controlIds = unique(controls, 'control'), gimmickIds = unique(gimmicks, 'gimmick');
    const permanentIds = unique(permanents, 'permanent');
    const beforeArena = (col) => Number.isFinite(col) && col <= bossCol;
    const gateCells = new Set();
    for (const gate of gates) {
        worldRectValid(gate.rect, width, height, 'gate ' + gate.id);
        if (!gate.rect.every(Number.isInteger))
            throw new Error('Gate rectangle must use tile integers: ' + gate.id);
        if (!Number.isInteger(gate.weapon) || gate.weapon < 0 || gate.weapon >= WPN.length)
            throw new Error('Invalid gate weapon: ' + gate.id);
        if (!beforeArena(gate.rect[0] + gate.rect[2]))
            throw new Error('Gate reaches boss arena: ' + gate.id);
        for (let y = gate.rect[1]; y < gate.rect[1] + gate.rect[3]; y++)
            for (let x = gate.rect[0]; x < gate.rect[0] + gate.rect[2]; x++) {
                if (rows[y][x] !== '.')
                    throw new Error('Gate overlaps static map: ' + gate.id);
                const key = x + ',' + y;
                if (gateCells.has(key))
                    throw new Error('Gate rectangles overlap: ' + gate.id);
                gateCells.add(key);
            }
        if (gate.controls && !gimmickIds.has(gate.controls))
            throw new Error('Gate references missing gimmick: ' + gate.id);
    }
    for (const control of controls) {
        worldRectValid(control.rect, width, height, 'control ' + control.id);
        if (!control.rect.every(Number.isInteger))
            throw new Error('Control rectangle must use tile integers: ' + control.id);
        if (!Number.isInteger(control.weapon) || control.weapon < 0 || control.weapon >= WPN.length)
            throw new Error('Invalid control weapon: ' + control.id);
        if (!beforeArena(control.rect[0] + control.rect[2]))
            throw new Error('Control reaches boss arena: ' + control.id);
        if (typeof control.controls !== 'string' || !gimmickIds.has(control.controls))
            throw new Error('Control references missing gimmick: ' + control.id);
    }
    for (const g of gimmicks) {
        if (!WORLD_GIMMICK_KINDS.has(g.kind))
            throw new Error('Unsupported gimmick kind: ' + g.id);
        const delay = g.delay === undefined ? 0 : g.delay;
        if (!Number.isInteger(delay) || delay < 0)
            throw new Error('Invalid gimmick delay: ' + g.id);
        if (g.kind === 'platform') {
            const pg = g;
            const vals = [pg.centerX0, pg.topY0, pg.centerX1, pg.topY1, pg.width, pg.height];
            if (!vals.every(Number.isFinite) || pg.width !== 32 || pg.height !== 8 ||
                Math.abs(pg.centerX1 - pg.centerX0) > 128 || Math.abs(pg.topY1 - pg.topY0) > 96 ||
                Math.min(pg.centerX0, pg.centerX1) - 16 < 0 || Math.max(pg.centerX0, pg.centerX1) + 16 > width * 16 ||
                Math.min(pg.topY0, pg.topY1) < 0 || Math.max(pg.topY0, pg.topY1) + 8 > height * 16 ||
                !beforeArena((Math.max(pg.centerX0, pg.centerX1) + 16) / 16))
                throw new Error('Invalid platform anchors: ' + g.id);
        }
        else {
            if (!Array.isArray(g.rect) || g.rect.length !== 4 || !g.rect.every(Number.isFinite) || g.rect[0] < 0 || g.rect[1] < 0 ||
                g.rect[2] <= 0 || g.rect[3] <= 0 || g.rect[0] + g.rect[2] > width * 16 || g.rect[1] + g.rect[3] > height * 16 ||
                !beforeArena((g.rect[0] + g.rect[2]) / 16))
                throw new Error('Invalid gimmick rectangle: ' + g.id);
            if (g.kind === 'fan' && g.direction !== -1 && g.direction !== 1)
                throw new Error('Invalid fan direction: ' + g.id);
            if (WORLD_SKINS[g.kind] && !worldSkin(g, def.theme))
                throw new Error('Unknown ' + g.kind + ' skin: ' + g.id);
            if (g.kind === 'crusher' && (!g.rect.every(Number.isInteger) || g.rect[2] < 16 ||
                g.rect[3] < CRUSHER_HEADROOM + CRUSHER_HEAD + CRUSHER_MIN_CLEARANCE))
                throw new Error('Invalid crusher column: ' + g.id);
            if (g.kind === 'force' && (!Array.isArray(g.dir) || g.dir.length !== 2 || !g.dir.every(v => v === -1 || v === 0 || v === 1) ||
                (!g.dir[0] && !g.dir[1])))
                throw new Error('Invalid force direction: ' + g.id);
            if (g.kind === 'conveyor' && g.direction !== -1 && g.direction !== 1)
                throw new Error('Invalid conveyor direction: ' + g.id);
        }
    }
    for (const p of permanents) {
        const item = UPGRADE_DATA[p.id];
        if (!item || item.stage !== stageId || permanentIds.has(p.id) !== true || p.kind !== item.kind)
            throw new Error('Invalid permanent id/stage/kind: ' + p.id);
        if (!Number.isInteger(p.col) || !Number.isInteger(p.floorRow) || p.col !== item.col || p.floorRow !== item.floorRow || p.col < 0 || p.col >= width || p.floorRow < 1 || p.floorRow >= height || !beforeArena(p.col + 1))
            throw new Error('Invalid permanent anchor: ' + p.id);
        if (p.gateId && !gateIds.has(p.gateId))
            throw new Error('Permanent references missing gate: ' + p.id);
        if (p.gateId !== item.gateId)
            throw new Error('Permanent gate mismatch: ' + p.id);
        if (p.clueRect !== undefined) {
            worldRectValid(p.clueRect, width, height, 'permanent clue ' + p.id);
            if (!p.clueRect.every(Number.isInteger))
                throw new Error('Permanent clue must use tile integers: ' + p.id);
        }
        if (!p.gateId && p.clueRect && p.clueRect.join(',') !== item.clueRect.join(','))
            throw new Error('Permanent clue mismatch: ' + p.id);
        if (p.gateId) {
            const gate = gates.find(g => g.id === p.gateId);
            if (!gate || (p.clueRect && p.clueRect.join(',') !== gate.rect.join(',')))
                throw new Error('Permanent clue/gate mismatch: ' + p.id);
        }
    }
    return { gates, controls, gimmicks, permanents };
}
function installWorldMetadata(L, rows) {
    const m = validateWorldMetadata(L.id, L.def, rows, L.w, L.h, L.door ? L.door.col : L.w);
    L.gates = m.gates.map(g => ({ ...g, rect: g.rect.slice(), open: false }));
    L.controls = m.controls.map(c => ({ ...c, rect: c.rect.slice() }));
    L.gimmicks = m.gimmicks.map(g => ({ ...g, rect: g.rect && g.rect.slice(), skin: worldSkin(g, L.def.theme), state: 'grace', disabled: false }));
    L.permanents = m.permanents.map(p => ({ ...UPGRADE_DATA[p.id], ...p, clueRect: (p.clueRect || (p.gateId && L.gates.find(g => g.id === p.gateId)?.rect) || UPGRADE_DATA[p.id].clueRect).slice() }));
    L.disabledGimmicks = new Set();
    L.playAge = 0;
    for (const gate of L.gates)
        for (let y = gate.rect[1]; y < gate.rect[1] + gate.rect[3]; y++)
            for (let x = gate.rect[0]; x < gate.rect[0] + gate.rect[2]; x++)
                L.t[y * L.w + x] = T_GATE;
    L.weaponImpact = (shot, from, to) => worldWeaponImpact(L, shot, from, to);
}
function segmentRectTime(x0, y0, x1, y1, rect) {
    let lo = 0, hi = 1;
    for (const [p, q] of [[-(x1 - x0), x0 - rect.x], [x1 - x0, rect.x + rect.w - x0], [-(y1 - y0), y0 - rect.y], [y1 - y0, rect.y + rect.h - y0]]) {
        if (p === 0) {
            if (q < 0)
                return null;
            continue;
        }
        const t = q / p;
        if (p < 0)
            lo = Math.max(lo, t);
        else
            hi = Math.min(hi, t);
        if (lo > hi)
            return null;
    }
    return lo;
}
function circleRectDistanceSq(x, y, rect) {
    const nx = clamp(x, rect.x, rect.x + rect.w), ny = clamp(y, rect.y, rect.y + rect.h);
    return (x - nx) ** 2 + (y - ny) ** 2;
}
function sweptRectTime(from, to, target, shape) {
    if (shape === 'circle') {
        const dx = to.cx - from.cx, dy = to.cy - from.cy;
        const distanceAt = (t) => circleRectDistanceSq(from.cx + dx * t, from.cy + dy * t, target);
        let lo = 0, hi = 1;
        for (let i = 0; i < 48; i++) {
            const a = (2 * lo + hi) / 3, b = (lo + 2 * hi) / 3;
            if (distanceAt(a) <= distanceAt(b))
                hi = b;
            else
                lo = a;
        }
        const closest = (lo + hi) / 2, radiusSq = from.radius ** 2;
        if (distanceAt(closest) > radiusSq)
            return null;
        if (distanceAt(0) <= radiusSq)
            return 0;
        lo = 0;
        hi = closest;
        for (let i = 0; i < 48; i++) {
            const mid = (lo + hi) / 2;
            if (distanceAt(mid) <= radiusSq)
                hi = mid;
            else
                lo = mid;
        }
        return hi;
    }
    const w = Math.max(from.w || to.w || 1, to.w || 1), h = Math.max(from.h || to.h || 1, to.h || 1);
    const x0 = (from.x || 0) + w / 2, y0 = (from.y || 0) + h / 2;
    const x1 = (to.x || 0) + w / 2, y1 = (to.y || 0) + h / 2;
    return segmentRectTime(x0, y0, x1, y1, { x: target.x - w / 2, y: target.y - h / 2, w: target.w + w, h: target.h + h });
}
function worldWeaponImpact(L, shot, from, to) {
    if (!L || !shot || !Number.isInteger(shot.weapon) || !from || !to)
        return 'none';
    const contacts = [];
    for (const gate of L.gates || [])
        if (!gate.open) {
            const t = sweptRectTime(from, to, worldRect(gate.rect, 16), shot.kind === 'gravityField' ? 'circle' : 'box');
            if (t !== null)
                contacts.push({ t, type: 'gate', record: gate });
        }
    for (const control of L.controls || [])
        if (!L.disabledGimmicks.has(control.controls)) {
            const t = sweptRectTime(from, to, worldRect(control.rect, 16), shot.kind === 'gravityField' ? 'circle' : 'box');
            if (t !== null)
                contacts.push({ t, type: 'control', record: control });
        }
    for (const e of G.ents)
        if (e.crusher && !e.dead && e.meta && L.gimmicks.includes(e.meta)) {
            const t = sweptRectTime(from, to, e, shot.kind === 'gravityField' ? 'circle' : 'box');
            if (t !== null)
                contacts.push({ t, type: 'solid', record: e.meta });
        }
    contacts.sort((a, b) => a.t - b.t || (a.type === b.type ? a.record.id.localeCompare(b.record.id) : a.type === 'gate' ? -1 : 1));
    let passed = false;
    for (const hit of contacts) {
        if (hit.type === 'solid')
            return passed ? 'pass' : 'deflect';
        const record = hit.record;
        if (hit.type === 'gate') {
            if (record.weapon !== shot.weapon)
                return 'deflect';
            for (let y = record.rect[1]; y < record.rect[1] + record.rect[3]; y++)
                for (let x = record.rect[0]; x < record.rect[0] + record.rect[2]; x++)
                    L.t[y * L.w + x] = T_EMPTY;
            record.open = true;
            if (record.controls)
                disableWorldGimmick(L, record.controls, null);
            SFX('gate');
            return 'stop';
        }
        if (record.weapon === shot.weapon && disableWorldGimmick(L, record.controls, 'valve'))
            passed = true;
    }
    return passed ? 'pass' : 'none';
}
function disableWorldGimmick(L, id, sound = 'valve') {
    if (!L || !L.gimmicks.some(g => g.id === id) || L.disabledGimmicks.has(id))
        return false;
    L.disabledGimmicks.add(id);
    const g = L.gimmicks.find(item => item.id === id);
    g.disabled = true;
    g.state = 'disabled';
    if (sound)
        SFX(sound);
    return true;
}
function worldGraceAge(g) { return 60 + (g.delay || 0); }
function worldGimmickState(g, age) {
    if (g.disabled)
        return 'disabled';
    const elapsed = age - worldGraceAge(g);
    if (elapsed < 0)
        return 'grace';
    if (g.kind === 'conveyor')
        return 'active';
    if (g.kind === 'platform') {
        const cycle = elapsed % 240;
        return cycle < 45 ? 'dwell0' : cycle < 120 ? 'travel01' : cycle < 165 ? 'dwell1' : 'travel10';
    }
    if (g.kind === 'force' && g.always)
        return 'active';
    const cycle = elapsed % WORLD_GIMMICK_CYCLES[g.kind];
    if (g.kind === 'fan')
        return cycle < 30 ? 'off' : cycle < 60 ? 'warning' : 'active';
    // Crusher: 45 tell, 8-tick slam, 30 hold, 60 slow rise, 37 rest.
    if (g.kind === 'crusher')
        return cycle < 45 ? 'warning' : cycle < 53 ? 'slam' : cycle < 83 ? 'hold' : cycle < 143 ? 'rise' : 'rest';
    if (g.kind === 'force')
        return cycle < 45 ? 'warning' : cycle < 120 ? 'active' : 'off';
    if (g.kind === 'thorn')
        return cycle < 45 ? 'warning' : cycle < 105 ? 'active' : 'rest';
    return 'inactive';
}
function worldPlayerAlive(P) { return !!P && P.state !== 'dead' && P.hp > 0; }
function advanceWorldClock(P = G.player) {
    const L = G.level;
    if (!L || G.state !== 'play' || G.phase !== 'play' || !worldPlayerAlive(P) || !['normal', 'hurt'].includes(P.state))
        return false;
    L.playAge = (L.playAge || 0) + 1;
    for (const g of L.gimmicks || [])
        g.state = worldGimmickState(g, L.playAge);
    return true;
}
function resetWorldClock() {
    const L = G.level;
    if (!L)
        return;
    L.playAge = 0;
    L.worldPlatformsSpawned = false;
    for (const g of L.gimmicks || []) {
        g.state = g.disabled ? 'disabled' : 'grace';
        g.lastState = undefined;
    }
}
function worldPlatformPosition(g, age) {
    const elapsed = age - worldGraceAge(g);
    if (elapsed < 0)
        return [g.centerX0 - 16, g.topY0];
    const tick = elapsed % 240;
    let p;
    if (tick < 45)
        p = 0;
    else if (tick < 120)
        p = (tick - 44) / 75;
    else if (tick < 165)
        p = 1;
    else
        p = 1 - (tick - 164) / 75;
    return [g.centerX0 - 16 + (g.centerX1 - g.centerX0) * p, g.topY0 + (g.topY1 - g.topY0) * p];
}
class WorldPlatform {
    constructor(meta) {
        Object.assign(this, { platform: true, worldPlatform: true, w: 32, h: 8, dead: false, meta });
        [this.x, this.y] = worldPlatformPosition(meta, G.level.playAge);
        this.x0 = this.x;
        this.y0 = this.y;
        this.dx = 0;
        this.dy = 0;
    }
    update() {
        if (this.meta.disabled) {
            this.dx = 0;
            this.dy = 0;
            return;
        }
        const [x, y] = worldPlatformPosition(this.meta, G.level.playAge);
        this.dx = x - this.x;
        this.dy = y - this.y;
        this.x = x;
        this.y = y;
    }
    draw() { if (typeof drawWorldPlatform === 'function')
        drawWorldPlatform(this); }
}
// Head travel: 0 while raised, `travel` while slammed. The slam accelerates; the rise is slow.
function worldCrusherOffset(g, age) {
    const travel = g.rect[3] - CRUSHER_HEADROOM - CRUSHER_HEAD, elapsed = age - worldGraceAge(g);
    if (g.disabled || elapsed < 0)
        return 0;
    const t = elapsed % WORLD_GIMMICK_CYCLES.crusher;
    if (t < 45)
        return 0;
    if (t < 53)
        return travel * ((t - 44) / 8) ** 2;
    if (t < 83)
        return travel;
    if (t < 143)
        return travel * (1 - (t - 82) / 60);
    return 0;
}
function worldCrusherBox(g, age) {
    const r = g.rect;
    return { x: r[0], y: r[1] + CRUSHER_HEADROOM + worldCrusherOffset(g, age), w: r[2], h: CRUSHER_HEAD };
}
// The head is a solid moving block: its top carries riders like a platform, and
// resolveWorldSolids() owns its sides and underside.
class WorldCrusher {
    constructor(meta) {
        Object.assign(this, { platform: true, crusher: true, dead: false, meta, dx: 0, dy: 0 });
        Object.assign(this, worldCrusherBox(meta, G.level.playAge));
    }
    update() {
        const box = worldCrusherBox(this.meta, G.level.playAge);
        this.dx = 0;
        this.dy = box.y - this.y;
        this.y = box.y;
    }
    draw() { if (typeof drawWorldCrusher === 'function')
        drawWorldCrusher(this); }
}
function spawnWorldPlatforms(L = G.level) {
    if (!L || L.worldPlatformsSpawned)
        return;
    L.worldPlatformsSpawned = true;
    for (const g of L.gimmicks || []) {
        if (g.kind === 'platform')
            G.ents.push(new WorldPlatform(g));
        if (g.kind === 'crusher')
            G.ents.push(new WorldCrusher(g));
    }
}
// Called by Player.update after movement. Sides block and the underside bonks. A
// head that drives Nova into terrain kills when her center is under it; otherwise
// she is shoved out sideways (and hurt if it was slamming).
function resolveWorldSolids(P, prevX, prevY) {
    for (const e of G.ents) {
        if (!e.crusher || e.dead || P.ride === e || !overlap(P, e) || P.state === 'dead')
            continue;
        if (prevX + P.w <= e.x + 0.01) {
            P.x = e.x - P.w;
            P.dashT = 0;
            P.airDashT = 0;
            continue;
        }
        if (prevX >= e.x + e.w - 0.01) {
            P.x = e.x + e.w;
            P.dashT = 0;
            P.airDashT = 0;
            continue;
        }
        if (prevY + P.h <= e.y - (e.dy || 0) + 2) {
            P.y = e.y - P.h;
            P.vy = 0;
            P.onGround = true;
            P.ride = e;
            continue;
        }
        const below = e.y + e.h;
        if (!boxTouches(P.x, below, P.w, P.h, isSolidT)) {
            P.y = below;
            if (P.vy < 0)
                P.vy = 0;
            continue;
        }
        const center = cx(P);
        if (center >= e.x && center <= e.x + e.w) {
            P.die();
            return;
        }
        const out = center < e.x + e.w / 2 ? e.x - P.w - P.x : e.x + e.w - P.x;
        if (e.meta.state === 'slam')
            P.damage(3, e.x + e.w / 2);
        moveX(P, out);
        if (overlap(P, e)) {
            P.die();
            return;
        }
    }
}
// Damage hazards push Nova out on every tick she overlaps them, including while
// invulnerable, so a hit never buys a walk through.
function worldPushOut(P, box) {
    moveX(P, cx(P) < box.x + box.w / 2 ? -HAZARD_PUSH : HAZARD_PUSH);
    P.dashT = 0;
    P.airDashT = 0;
}
// A scalding force zone hurts only at its source: the bottom strip over the nozzle.
function worldScaldBox(g) {
    const r = g.rect;
    return { x: r[0] + 2, y: r[1] + r[3] - 8, w: r[2] - 4, h: 8 };
}
function updateWorldHazards(P = G.player) {
    if (!P || !G.level || G.state !== 'play' || G.phase !== 'play' || (P.state !== 'normal' && P.state !== 'hurt'))
        return;
    for (const g of G.level.gimmicks || []) {
        if (g.state !== 'active')
            continue;
        const box = g.kind === 'thorn' ? worldRect(g.rect) : g.kind === 'force' && g.scald ? worldScaldBox(g) : null;
        if (!box || !overlap(P, box))
            continue;
        P.damage(g.kind === 'thorn' ? 3 : 2, box.x + box.w / 2);
        if (P.state !== 'dead')
            worldPushOut(P, box);
    }
}
function worldOnScreen(r) {
    return r[0] + r[2] > G.camx - 16 && r[0] < G.camx + W + 16 && r[1] + r[3] > G.camy - 16 && r[1] < G.camy + H + 16;
}
// One-shot cues on state changes, then machine effects on other actors. Runs
// after ordinary entities update and before the player.
function updateWorldActors() {
    const L = G.level;
    if (!L)
        return;
    for (const g of L.gimmicks || []) {
        const was = g.lastState;
        g.lastState = g.state;
        if (was === undefined || was === g.state || !g.rect || !worldOnScreen(g.rect))
            continue;
        if (g.kind === 'crusher' && g.state === 'hold') {
            const r = g.rect, floor = r[1] + r[3];
            SFX('slam');
            G.shake = Math.max(G.shake, 5);
            for (const x of [r[0] - 3, r[0] + r[2] + 3])
                spawnFx('dust', x, floor - 3);
            spawnFx('hit', r[0] + 4, floor - 2);
            spawnFx('hit', r[0] + r[2] - 4, floor - 2);
        }
        if (g.kind === 'force' && g.state === 'active')
            SFX('steam');
    }
    const heads = G.ents.filter(e => e.crusher && !e.dead && (e.meta.state === 'slam' || e.meta.state === 'hold'));
    for (const e of G.ents) {
        if (e.dead || e.boss || e.platform || e.permanent)
            continue;
        if (e.enemy && heads.some(head => overlap(head, e))) {
            if (e.kill)
                e.kill();
            else
                e.dead = true;
            continue;
        }
        if (e.physicsTick !== G.t)
            continue;
        for (const g of L.gimmicks || []) {
            if (g.state !== 'active' || !g.rect)
                continue;
            const r = g.rect;
            if (g.kind === 'conveyor' && (e.onGround || e.item) && e.x + e.w > r[0] && e.x < r[0] + r[2] && Math.abs(e.y + e.h - r[1]) <= 1)
                moveX(e, g.direction * CONVEYOR_SPEED);
            if (g.kind === 'force' && overlap(e, worldRect(r))) {
                if (g.dir[0])
                    moveX(e, g.dir[0] * (e.onGround ? FORCE_GROUND : FORCE_AIR));
                if (g.dir[1] < 0) {
                    e.vy = Math.max((e.vy || 0) - FORCE_LIFT, FORCE_RISE_CAP);
                    if (e.onGround)
                        e.onGround = false;
                }
            }
        }
    }
}
function moveWorldForce(P, dx) {
    const hit = moveX(P, dx);
    if (hit) {
        P.dashT = 0;
        P.airDashT = 0;
    }
    return hit;
}
function applyWorldForces(P) {
    if (!P || !G.level || G.state !== 'play' || G.phase !== 'play' || P !== G.player || P.state !== 'normal')
        return;
    const L = G.level, active = (g, rect) => g.state === 'active' && overlap(P, rect);
    let wind = 0, push = 0;
    for (const g of L.gimmicks || [])
        if (g.kind === 'fan' && active(g, worldRect(g.rect)))
            wind += g.direction * 0.6;
    wind = clamp(wind, -0.6, 0.6);
    if (wind)
        moveWorldForce(P, wind);
    // Force zones push sideways and lift with a capped rise. Air dash ignores them.
    for (const g of L.gimmicks || []) {
        if (g.kind !== 'force' || P.airDashT > 0 || !active(g, worldRect(g.rect)))
            continue;
        push += g.dir[0] * (P.onGround ? FORCE_GROUND : FORCE_AIR);
        if (g.dir[1] < 0 && P.vy > FORCE_RISE_CAP) {
            P.vy = Math.max(P.vy - FORCE_LIFT, FORCE_RISE_CAP);
            P.onGround = false;
        }
        if (g.dir[1] > 0)
            P.vy = Math.min(P.vy + FORCE_LIFT / 2, MAXFALL);
    }
    push = clamp(push, -FORCE_AIR, FORCE_AIR);
    if (push)
        moveWorldForce(P, push);
    if (!P.onGround || P.platformRiddenThisTick || groundType(P) === T_ICE)
        return;
    const feet = P.y + P.h;
    if (!solidAt(P.x + 2, feet + 0.1) && !solidAt(P.x + P.w - 2, feet + 0.1))
        return;
    const belt = (L.gimmicks || []).find(g => g.kind === 'conveyor' && g.state === 'active' &&
        P.x + P.w > g.rect[0] && P.x < g.rect[0] + g.rect[2] &&
        Math.abs(feet - g.rect[1]) <= 1);
    if (belt)
        moveWorldForce(P, belt.direction * CONVEYOR_SPEED);
}
