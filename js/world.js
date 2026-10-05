'use strict';
// Map-owned gates, controls and traversal mechanics. This file loads after
// levels/enemies; loadLevel is called only after the full classic-script stack.
const T_GATE = 8;
const WORLD_GIMMICK_KINDS = new Set(['fan', 'conveyor', 'piston', 'steam', 'thorn', 'platform']);
const WORLD_GIMMICK_CYCLES = { fan: 150, piston: 180, steam: 180, thorn: 225 };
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
    L.gimmicks = m.gimmicks.map(g => ({ ...g, rect: g.rect && g.rect.slice(), state: 'grace', disabled: false }));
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
    contacts.sort((a, b) => a.t - b.t || (a.type === b.type ? a.record.id.localeCompare(b.record.id) : a.type === 'gate' ? -1 : 1));
    let passed = false;
    for (const hit of contacts) {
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
    const cycle = elapsed % WORLD_GIMMICK_CYCLES[g.kind];
    if (g.kind === 'fan')
        return cycle < 30 ? 'off' : cycle < 60 ? 'warning' : 'active';
    if (g.kind === 'piston' || g.kind === 'steam')
        return cycle < 45 ? 'warning' : cycle < 90 ? 'active' : 'rest';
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
    for (const g of L.gimmicks || [])
        g.state = g.disabled ? 'disabled' : 'grace';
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
function spawnWorldPlatforms(L = G.level) {
    if (!L || L.worldPlatformsSpawned)
        return;
    L.worldPlatformsSpawned = true;
    for (const g of L.gimmicks || [])
        if (g.kind === 'platform')
            G.ents.push(new WorldPlatform(g));
}
function updateWorldHazards(P = G.player) {
    if (!P || !G.level || G.state !== 'play' || G.phase !== 'play' || (P.state !== 'normal' && P.state !== 'hurt'))
        return;
    for (const g of G.level.gimmicks || []) {
        if (!['piston', 'steam', 'thorn'].includes(g.kind) || g.state !== 'active')
            continue;
        const r = g.rect;
        if (overlap(P, { x: r[0], y: r[1], w: r[2], h: r[3] }))
            P.damage(3, r[0] + r[2] / 2);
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
    let wind = 0;
    for (const g of L.gimmicks || [])
        if (g.kind === 'fan' && active(g, worldRect(g.rect)))
            wind += g.direction * 0.6;
    wind = clamp(wind, -0.6, 0.6);
    if (wind)
        moveWorldForce(P, wind);
    if (!P.onGround || P.platformRiddenThisTick || groundType(P) === T_ICE)
        return;
    const feet = P.y + P.h;
    if (!solidAt(P.x + 2, feet + 0.1) && !solidAt(P.x + P.w - 2, feet + 0.1))
        return;
    const belt = (L.gimmicks || []).find(g => g.kind === 'conveyor' && g.state === 'active' &&
        P.x + P.w > g.rect[0] && P.x < g.rect[0] + g.rect[2] &&
        Math.abs(feet - g.rect[1]) <= 1);
    if (belt)
        moveWorldForce(P, belt.direction * 0.5);
}
