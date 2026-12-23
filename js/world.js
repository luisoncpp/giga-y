'use strict';
// Map-owned gates, controls and traversal mechanics. This file loads after
// levels/enemies; loadLevel is called only after the full classic-script stack.
const T_GATE = 8, T_SLAB = 9, T_CRACK = 10, T_PULSE = 11, T_RUBBLE = 12, T_FROZEN = 13; // metadata-installed solids, painted dynamically (not in the terrain prerender)
const WORLD_GIMMICK_KINDS = new Set(['fan', 'conveyor', 'crusher', 'force', 'thorn', 'platform', 'collapse', 'pulse', 'strike', 'bounce', 'tremor', 'physics']);
const WORLD_GIMMICK_CYCLES = { fan: 150, crusher: 180, force: 180, thorn: 225 };
// A mechanic owns behavior; a skin owns only art and sound. Kinds listed here need
// a skin, taken from the record or the stage theme (hazards-rework.md). `pulse` is the exception: a record may omit its skin
// (Storm Reactor names `energy`), so it is validated only when it names one.
const WORLD_SKINS = {
    crusher: { fire: 'forge', earth: 'ram', water: 'sluice', fortress: 'portcullis' },
    force: { fire: 'steam', wind: 'wind', water: 'geyser', nature: 'spore', fortress: 'blower' },
    collapse: { city: 'road', ice: 'thin', earth: 'ledge', fortress: 'frost' },
    bounce: { wind: 'vent', nature: 'fungus', gravity: 'bumper' },
    tremor: { earth: 'rockfall' },
    physics: { water: 'water' },
    pulse: { gravity: 'card', fortress: 'hardlight' },
};
// Skins a record may name that no theme defaults to (the Aqueduct's culvert current is a `force` zone that is not a geyser; the
// Jackpot Orbit gravity well and low-gravity bay are `physics` skins a record must name, since a theme cannot pick between them;
// Storm Reactor's pulse blocks name `energy`, the Jackpot marquee bulbs name `bulb`; the Citadel Ramparts sally trapdoor names `trapdoor`;
// the Core Works flux well is the gravity well's twin and names `flux`).
const WORLD_EXTRA_SKINS = { crusher: ['trapdoor'], force: ['current'], physics: ['wheel', 'flux', 'lowgrav'], pulse: ['energy', 'bulb'] };
const CONVEYOR_SPEED = 0.8;
// Raised heads leave standing room above them (the top is a platform) and below them.
const CRUSHER_HEADROOM = 28, CRUSHER_HEAD = 20, CRUSHER_MIN_CLEARANCE = 28;
const FORCE_GROUND = 1.0, FORCE_AIR = 1.4, FORCE_LIFT = 0.6, FORCE_RISE_CAP = -2.8;
const HAZARD_PUSH = 4;
// Spring vent launch speeds (px/tick, up is negative): plain, and with the jump button held on the contact tick.
const VENT_PLAIN = -7.5, VENT_HELD = -9.0, VENT_COMPRESS = 4;
// Collapsing floor (ticks): shake before the fall, fallen time before it reforms. Ride lift: start tell,
// travel time per leg, and empty ticks at stop 1 before it returns.
const COLLAPSE_SHAKE = 24, COLLAPSE_RESPAWN = 180, COLLAPSE_REFORM_TELL = 12;
const RIDE_TELL = 12, RIDE_TRAVEL = 75, RIDE_RETURN_WAIT = 45;
// Tremor (hazards-rework.md, falling object): ticks of shaking before the first drop, ticks the stones take to grow back,
// rubble lifetime and the final cracking stretch, and the fall (the Icicle's: +0.3 px/tick^2, capped at 6).
const TREMOR_TELL = 24, TREMOR_REGROW = 90, RUBBLE_LIFE = 360, RUBBLE_CRACK = 60;
const STONE_GRAV = 0.3, STONE_FALL_CAP = 6, STONE_DMG = 3;
// Water (hazards-rework.md, physics zone): while Giga's centre point is inside a `physics` rect her gravity is scaled, her fall
// capped and her horizontal speed scaled. Jump, kick and wall-slide speeds are unchanged. Nothing else is affected. The three
// numbers are the `water` skin's defaults: a record may set its own `gravity`, `maxFall` and `drag`. The `lowgrav` skin (Jackpot
// Orbit's Zero-G Lounge) is the same zone with its own defaults and no drag, and it never splashes.
const WATER_GRAV = 0.6, WATER_MAXFALL = 2.5, WATER_DRAG = 0.75, WATER_SPLASH_GAP = 10;
const LOWGRAV_GRAV = 0.5, LOWGRAV_MAXFALL = 3.0, LOWGRAV_DRAG = 1.0;
// Gravity well (physics zone, skin `wheel` or `flux`): the timed cycle is a force zone's (after the 60-tick grace plus `delay`: warning 0-45,
// active 45-120, off 120-180); `always` skips it. Defaults for a record's `pull` (px/tick shifted toward the hub) and `grav`
// (px/tick² added to vertical speed toward it).
const WHEEL_WARNING = 45, WHEEL_ACTIVE_END = 120, WHEEL_CYCLE = 180, WHEEL_PULL = 1.0, WHEEL_GRAV = 0.2;
// One behaviour for both well skins: `flux` differs from `wheel` only in its art, so every check asks this helper.
function worldIsWell(g) { return g.kind === 'physics' && (g.skin === 'wheel' || g.skin === 'flux'); }
// Frozen jet (material kind `jet`): ticks of solid ice, of which the last stretch flashes before it melts back into a jet.
const JET_ICE_LIFE = 240, JET_ICE_FLASH = 60;
function worldSkin(g, theme) {
    const skins = WORLD_SKINS[g.kind];
    if (!skins)
        return g.skin;
    const skin = g.skin || skins[theme];
    return skin && (Object.values(skins).includes(skin) || (WORLD_EXTRA_SKINS[g.kind] || []).includes(skin)) ? skin : undefined;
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
    if (def.icicleRegrow !== undefined && (!Number.isInteger(def.icicleRegrow) || def.icicleRegrow < 1))
        throw new Error('Invalid icicle regrow time');
    const gateIds = unique(gates, 'gate'), controlIds = unique(controls, 'control'), gimmickIds = unique(gimmicks, 'gimmick');
    const permanentIds = unique(permanents, 'permanent');
    const beforeArena = (col) => Number.isFinite(col) && col <= bossCol;
    const gateCells = new Set(); // every metadata-installed solid cell (gates, slabs, materials) has one owner
    const claimCells = (x0, y0, w, h, label) => {
        for (let y = y0; y < y0 + h; y++)
            for (let x = x0; x < x0 + w; x++) {
                if (rows[y][x] !== '.')
                    throw new Error(label + ' overlaps static map');
                const key = x + ',' + y;
                if (gateCells.has(key))
                    throw new Error(label + ' overlaps another record');
                gateCells.add(key);
            }
    };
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
    const materials = def.materials || [];
    unique(materials, 'material');
    for (const m of materials) {
        if (!['cracked', 'ice', 'coil', 'reinforced', 'brittle', 'jet', 'bramble'].includes(m.kind))
            throw new Error('Unsupported material kind: ' + m.id);
        worldRectValid(m.rect, width, height, 'material ' + m.id);
        if (!m.rect.every(Number.isInteger))
            throw new Error('Material rectangle must use tile integers: ' + m.id);
        if (!beforeArena(m.rect[0] + m.rect[2]))
            throw new Error('Material reaches boss arena: ' + m.id);
        if (m.kind === 'coil') {
            if (m.rect[2] !== 1 || m.rect[3] !== 1 || rows[m.rect[1]][m.rect[0]] !== '.')
                throw new Error('Coil must occupy one empty cell: ' + m.id);
            const target = typeof m.powers === 'string' ? gimmicks.find(g => g.id === m.powers) : undefined;
            if (!target || (target.kind !== 'platform' && target.kind !== 'force'))
                throw new Error('Coil must power an existing platform or force gimmick: ' + m.id);
        }
        else
            claimCells(m.rect[0], m.rect[1], m.rect[2], m.rect[3], m.kind === 'jet' ? 'Jet ' + m.id : 'Material ' + m.id); // a jet is nonsolid until frozen, but its cells turn solid then, so they are exclusive
    }
    for (const g of gimmicks) {
        if (!WORLD_GIMMICK_KINDS.has(g.kind))
            throw new Error('Unsupported gimmick kind: ' + g.id);
        const delay = g.delay === undefined ? 0 : g.delay;
        if (!Number.isInteger(delay) || delay < 0)
            throw new Error('Invalid gimmick delay: ' + g.id);
        if (g.kind === 'platform') {
            if (g.mode !== undefined && g.mode !== 'shuttle' && g.mode !== 'ride')
                throw new Error('Invalid platform mode: ' + g.id);
            const pg = g;
            const vals = [pg.centerX0, pg.topY0, pg.centerX1, pg.topY1, pg.width, pg.height];
            if (!vals.every(Number.isFinite) || pg.width !== 32 || pg.height !== 8 ||
                Math.abs(pg.centerX1 - pg.centerX0) > 256 || Math.abs(pg.topY1 - pg.topY0) > 256 ||
                Math.min(pg.centerX0, pg.centerX1) - 16 < 0 || Math.max(pg.centerX0, pg.centerX1) + 16 > width * 16 ||
                Math.min(pg.topY0, pg.topY1) < 0 || Math.max(pg.topY0, pg.topY1) + 8 > height * 16 ||
                !beforeArena((Math.max(pg.centerX0, pg.centerX1) + 16) / 16))
                throw new Error('Invalid platform anchors: ' + g.id);
            if (pg.travelTicks !== undefined && (!Number.isInteger(pg.travelTicks) || pg.travelTicks < 1))
                throw new Error('Invalid platform travel time: ' + g.id);
            if (pg.dwellTicks !== undefined && (!Number.isInteger(pg.dwellTicks) || pg.dwellTicks < 1))
                throw new Error('Invalid platform dwell time: ' + g.id);
        }
        else if (g.kind === 'pulse') {
            if (g.skin !== undefined && !worldSkin(g, def.theme))
                throw new Error('Unknown pulse skin: ' + g.id);
            if (!Number.isInteger(g.period) || g.period < 1 || !g.cells?.length)
                throw new Error('Invalid pulse timing/cells: ' + g.id);
            for (const cell of g.cells) {
                worldRectValid(cell.rect, width, height, 'pulse cell ' + g.id);
                if (cell.rect[2] !== 1 || cell.rect[3] !== 1)
                    throw new Error('Invalid pulse window: ' + g.id);
                if (cell.windows !== undefined && (cell.on !== undefined || cell.off !== undefined || !Array.isArray(cell.windows) || !cell.windows.length))
                    throw new Error('Invalid pulse window: ' + g.id);
                let prevOff = 0;
                for (const w of pulseCellWindows(cell)) {
                    if (!Array.isArray(w) || w.length !== 2 || !Number.isInteger(w[0]) || !Number.isInteger(w[1]) || w[0] < prevOff || w[0] >= w[1] || w[1] > g.period)
                        throw new Error('Invalid pulse window: ' + g.id);
                    prevOff = w[1];
                }
                claimCells(cell.rect[0], cell.rect[1], 1, 1, 'Pulse ' + g.id);
            }
        }
        else if (g.kind === 'strike' && g.mode === 'trigger') {
            // Snapper: `rect` is the bite, `trigger` the zone Giga's box must overlap; tell/active/rest are tick counts.
            const bad = (what) => { throw new Error('Invalid snapper ' + what + ': ' + g.id); };
            try {
                worldRectValid(g.rect, width * 16, height * 16, 'snapper bite ' + g.id);
            }
            catch {
                bad('bite rectangle');
            }
            try {
                worldRectValid(g.trigger, width * 16, height * 16, 'snapper trigger ' + g.id);
            }
            catch {
                bad('trigger rectangle');
            }
            if (!beforeArena((g.rect[0] + g.rect[2]) / 16) || !beforeArena((g.trigger[0] + g.trigger[2]) / 16))
                bad('zone (reaches boss arena)');
            for (const key of ['tell', 'active', 'rest'])
                if (!Number.isInteger(g[key]) || g[key] < 1)
                    bad(key + ' time');
            if (g.pushDir !== undefined && g.pushDir !== -1 && g.pushDir !== 1)
                bad('pushDir');
            if (g.skin !== 'snapper')
                bad('skin');
        }
        else if (g.kind === 'strike') {
            if (g.mode !== undefined)
                throw new Error('Invalid strike mode: ' + g.id);
            if (g.skin !== undefined && g.skin !== 'laser')
                throw new Error('Unknown strike skin: ' + g.id); // laser is look only; Zenith Citadel's beams
            if (!Array.isArray(g.rect) || g.rect.length !== 4 || !g.rect.every(Number.isFinite) || g.rect[0] < 0 || g.rect[1] < 0 || g.rect[2] <= 0 || g.rect[3] <= 0 || g.rect[0] + g.rect[2] > width * 16 || g.rect[1] + g.rect[3] > height * 16 || !beforeArena((g.rect[0] + g.rect[2]) / 16) || !Number.isInteger(g.period) || !Number.isInteger(g.warning) || !Number.isInteger(g.active) || g.period <= g.warning + g.active || (g.phaseOffset !== undefined && (!Number.isInteger(g.phaseOffset) || g.phaseOffset < 0 || g.phaseOffset >= g.period)))
                throw new Error('Invalid strike zone: ' + g.id);
        }
        else if (worldIsWell(g)) {
            // Gravity well: a circle (`hub`, `r`) instead of a rectangle. The whole circle of pull stays out of the boss arena like any zone.
            const hub = g.hub;
            if (g.rect !== undefined)
                throw new Error('A wheel takes hub and r, not a rectangle: ' + g.id);
            if (!Array.isArray(hub) || hub.length !== 2 || !hub.every(Number.isFinite) || hub[0] < 0 || hub[1] < 0 || hub[0] > width * 16 || hub[1] > height * 16)
                throw new Error('Invalid wheel hub: ' + g.id);
            if (!Number.isFinite(g.r) || g.r <= 0 || !beforeArena((hub[0] + g.r) / 16))
                throw new Error('Invalid wheel radius: ' + g.id);
            for (const key of ['pull', 'grav'])
                if (g[key] !== undefined && (!Number.isFinite(g[key]) || g[key] < 0))
                    throw new Error('Invalid wheel ' + key + ': ' + g.id);
            if (g.always !== undefined && typeof g.always !== 'boolean')
                throw new Error('Invalid wheel always flag: ' + g.id);
        }
        else {
            if (!Array.isArray(g.rect) || g.rect.length !== 4 || !g.rect.every(Number.isFinite) || g.rect[0] < 0 || g.rect[1] < 0 ||
                g.rect[2] <= 0 || g.rect[3] <= 0 || g.rect[0] + g.rect[2] > width * 16 || g.rect[1] + g.rect[3] > height * 16 ||
                !beforeArena((g.rect[0] + g.rect[2]) / 16))
                throw new Error('Invalid gimmick rectangle: ' + g.id);
            if (g.kind === 'physics') {
                // A rect zone (water, lowgrav): the skin supplies the numbers a record leaves out.
                if (g.gravity !== undefined && (!Number.isFinite(g.gravity) || g.gravity < 0))
                    throw new Error('Invalid physics gravity: ' + g.id);
                if (g.maxFall !== undefined && (!Number.isFinite(g.maxFall) || g.maxFall <= 0))
                    throw new Error('Invalid physics maxFall: ' + g.id);
                if (g.drag !== undefined && (!Number.isFinite(g.drag) || g.drag <= 0))
                    throw new Error('Invalid physics drag: ' + g.id);
            }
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
            if (g.kind === 'force' && g.unpowered !== undefined && typeof g.unpowered !== 'boolean')
                throw new Error('Invalid force unpowered flag: ' + g.id);
            if (g.kind === 'conveyor' && g.direction !== -1 && g.direction !== 1)
                throw new Error('Invalid conveyor direction: ' + g.id);
            if (g.kind === 'bounce') {
                // The record only marks the pad; its cells are ordinary solid map tiles that Giga stands on.
                if (!g.rect.every(v => Number.isInteger(v) && v % 16 === 0))
                    throw new Error('Bounce rectangle must use 16 px multiples: ' + g.id);
                for (let y = g.rect[1] / 16; y < (g.rect[1] + g.rect[3]) / 16; y++)
                    for (let x = g.rect[0] / 16; x < (g.rect[0] + g.rect[2]) / 16; x++) {
                        if (rows[y][x] !== '#' && rows[y][x] !== '=')
                            throw new Error('Bounce pad must stand on solid map cells: ' + g.id);
                    }
            }
            if (g.kind === 'tremor') {
                const tell = g.tell === undefined ? TREMOR_TELL : g.tell;
                if (!Number.isInteger(tell) || tell < 1)
                    throw new Error('Invalid tremor tell: ' + g.id);
                if (!Array.isArray(g.drops) || !g.drops.length)
                    throw new Error('Tremor needs at least one drop: ' + g.id);
                for (const d of g.drops) {
                    if (!d || (d.kind !== 'rock' && d.kind !== 'boulder') || !Number.isInteger(d.col) || !Number.isInteger(d.row) || !Number.isInteger(d.at) || d.at < 0)
                        throw new Error('Invalid tremor drop: ' + g.id);
                    if (d.col < 0 || d.col >= width || d.row < 0 || d.row >= height || !beforeArena(d.col + 1))
                        throw new Error('Tremor drop outside the map or inside the arena: ' + g.id);
                    if (rows[d.row][d.col] !== '.')
                        throw new Error('Tremor drop must hang in an empty cell: ' + g.id);
                }
            }
            if (g.kind === 'collapse') {
                if (!g.rect.every(v => Number.isInteger(v) && v % 16 === 0))
                    throw new Error('Collapse rectangle must use 16 px multiples: ' + g.id);
                if (g.shake !== undefined && (!Number.isInteger(g.shake) || g.shake < 1))
                    throw new Error('Invalid collapse shake: ' + g.id);
                if (g.respawn !== undefined && typeof g.respawn !== 'boolean')
                    throw new Error('Invalid collapse respawn: ' + g.id);
                claimCells(g.rect[0] / 16, g.rect[1] / 16, g.rect[2] / 16, g.rect[3] / 16, 'Collapse ' + g.id);
            }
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
    return { gates, controls, gimmicks, permanents, materials };
}
function installWorldMetadata(L, rows) {
    const m = validateWorldMetadata(L.id, L.def, rows, L.w, L.h, L.door ? L.door.col : L.w);
    L.gates = m.gates.map(g => ({ ...g, rect: g.rect.slice(), open: false }));
    L.controls = m.controls.map(c => ({ ...c, rect: c.rect.slice() }));
    L.gimmicks = m.gimmicks.map(g => ({ ...g, rect: g.rect && g.rect.slice(), hub: g.hub && g.hub.slice(), cells: g.cells?.map(cell => ({ ...cell, rect: cell.rect.slice(), active: false })), skin: worldSkin(g, L.def.theme), state: 'grace', disabled: false }));
    L.materials = m.materials.map(mat => ({ ...mat, rect: mat.rect.slice(), shattered: false }));
    L.debris = [];
    L.rubble = [];
    L.brambleBurn = [];
    L.permanents = m.permanents.map(p => ({ ...UPGRADE_DATA[p.id], ...p, clueRect: (p.clueRect || (p.gateId && L.gates.find(g => g.id === p.gateId)?.rect) || UPGRADE_DATA[p.id].clueRect).slice() }));
    L.disabledGimmicks = new Set();
    L.playAge = 0;
    for (const gate of L.gates)
        setTileRect(L, gate.rect, T_GATE);
    for (const mat of L.materials)
        if (mat.kind !== 'coil' && mat.kind !== 'jet')
            setTileRect(L, mat.rect, T_CRACK); // coils and liquid jets are nonsolid shot targets
    for (const g of L.gimmicks)
        resetWorldGimmick(L, g);
    L.weaponImpact = (shot, from, to) => worldWeaponImpact(L, shot, from, to);
}
function setTileRect(L, rect, tile) {
    for (let y = rect[1]; y < rect[1] + rect[3]; y++)
        for (let x = rect[0]; x < rect[0] + rect[2]; x++)
            L.t[y * L.w + x] = tile;
}
// Collapse records hold pixel rects (multiples of 16); the cells follow the phase.
function setSlabCells(L, g, tile) {
    const r = g.rect;
    setTileRect(L, [r[0] / 16, r[1] / 16, r[2] / 16, r[3] / 16], tile);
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
    for (const mat of L.materials || [])
        if (!mat.shattered) {
            if (mat.kind === 'bramble') { // solid cell by cell: removed cells no longer catch shots
                for (let y = mat.rect[1]; y < mat.rect[1] + mat.rect[3]; y++)
                    for (let x = mat.rect[0]; x < mat.rect[0] + mat.rect[2]; x++) {
                        if (brambleGone(mat, x, y))
                            continue;
                        const t = sweptRectTime(from, to, { x: x * 16, y: y * 16, w: 16, h: 16 }, shot.kind === 'gravityField' ? 'circle' : 'box');
                        if (t !== null)
                            contacts.push({ t, type: 'material', record: mat, cell: [x, y] });
                    }
                continue;
            }
            if (mat.kind === 'jet' && mat.frozenAt === undefined && shot.weapon !== 2)
                continue; // a running jet only reacts to Cryo Shield; every other shot flies through
            const t = sweptRectTime(from, to, worldRect(mat.rect, 16), shot.kind === 'gravityField' ? 'circle' : 'box');
            if (t !== null)
                contacts.push({ t, type: 'material', record: mat });
        }
    for (const cell of L.rubble || []) {
        const t = sweptRectTime(from, to, { x: cell.col * 16, y: cell.row * 16, w: 16, h: 16 }, shot.kind === 'gravityField' ? 'circle' : 'box');
        if (t !== null)
            contacts.push({ t, type: 'rubble', record: cell });
    }
    for (const e of G.ents)
        if (e.crusher && !e.dead && e.meta && L.gimmicks.includes(e.meta)) {
            const t = sweptRectTime(from, to, e, shot.kind === 'gravityField' ? 'circle' : 'box');
            if (t !== null)
                contacts.push({ t, type: 'solid', record: e.meta });
        }
    const order = { gate: 0, material: 1, rubble: 1, control: 2, solid: 3 };
    contacts.sort((a, b) => a.t - b.t || (a.type === b.type ? a.record.id.localeCompare(b.record.id) : order[a.type] - order[b.type]));
    let passed = false;
    for (const hit of contacts) {
        if (hit.type === 'solid')
            return passed ? 'pass' : 'deflect';
        if (hit.type === 'material')
            return impactMaterial(L, hit.record, shot, from, to, hit.t, hit.cell);
        if (hit.type === 'rubble')
            return impactRubble(L, hit.record, shot, from, to, hit.t);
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
// Cracked block: a level-two-or-higher Buster blast or any Quake Driver shot shatters every cell of the
// record; everything else chips and bounces off. Ice block: Blaze Arc (fireball and its floor
// flame, weapon 1) melts it, Quake Driver (weapon 5) shatters it, everything else, including
// the charged Buster, chips and bounces off.
function materialBreaks(m, shot) {
    if (m.kind === 'ice')
        return shot.weapon === 1 || shot.weapon === 5;
    if (m.kind === 'reinforced')
        return shot.kind === 'charge3' && !!shot.arms || shot.weapon === 5;
    if (m.kind === 'brittle' || m.kind === 'bramble')
        return false;
    return (shot.weapon === 0 && isHeavyShot(shot)) || shot.weapon === 5;
}
function impactMaterial(L, m, shot, from, to, t, cell) {
    if (m.kind === 'bramble')
        return impactBramble(L, m, cell, shot, from, to, t);
    if (m.kind === 'jet')
        return impactJet(L, m, shot, from, to, t);
    if (m.kind === 'coil') {
        if (shot.weapon !== 3)
            return 'deflect';
        if (m.powered && shot.saber)
            return 'none'; // a lingering blade powers a coil once
        m.powered = true;
        const target = L.gimmicks.find(g => g.id === m.powers);
        if (target)
            powerWorldGimmick(target);
        SFX(target && target.kind === 'force' ? 'fanstart' : 'upgrade');
        return 'stop';
    }
    if (materialBreaks(m, shot)) {
        if (m.kind === 'ice' && shot.weapon === 1)
            meltMaterial(L, m);
        else
            shatterMaterial(L, m);
        return m.kind === 'reinforced' && shot.kind === 'charge3' ? 'pass' : 'stop';
    }
    const lerp = (a, b) => (a || 0) + ((b || 0) - (a || 0)) * t;
    const hx = lerp(from.x, to.x) + (from.w || 0) / 2, hy = lerp(from.y, to.y) + (from.h || 0) / 2;
    spawnFx('hit', hx, hy);
    if (m.kind === 'ice')
        spawnWorldChips(L, hx, hy, 'ice', 2, 4);
    return 'deflect';
}
// Water jet: a Cryo Shield orb (orbiting or released) that touches the running column freezes all of it into solid ice, unless
// Giga (or any enemy) overlaps it: then the orb only fizzles with frost chips. Orbs pass through the ice; other shots chip on it.
function impactJet(L, m, shot, from, to, t) {
    const lerp = (a, b) => (a || 0) + ((b || 0) - (a || 0)) * t;
    const hx = lerp(from.x, to.x) + (from.w || 0) / 2, hy = lerp(from.y, to.y) + (from.h || 0) / 2;
    if (m.frozenAt === undefined) {
        if (!freezeJet(L, m))
            spawnWorldChips(L, hx, hy, 'ice', 2, 4);
        return 'none';
    }
    if (shot.weapon === 2)
        return 'none';
    spawnFx('hit', hx, hy);
    spawnWorldChips(L, hx, hy, 'ice', 2, 4);
    return 'deflect';
}
function jetBlocked(m) {
    const box = worldRect(m.rect, 16);
    return (!!G.player && players().some(P => overlap(P, box))) || G.ents.some(e => e.enemy && !e.dead && overlap(e, box));
}
// Freezes the whole column at once; refused while Giga or an enemy is in it, so the ice can never close over an actor.
function freezeJet(L, m) {
    if (m.frozenAt !== undefined || jetBlocked(m))
        return false;
    setTileRect(L, m.rect, T_FROZEN);
    m.frozenAt = L.playAge;
    const [c, r, w, h] = m.rect;
    spawnWorldChips(L, c * 16 + w * 8, r * 16 + h * 8, 'ice', 4 + h, w * 16);
    SFX('jetfreeze');
    return true;
}
function meltJet(L, m) {
    if (m.frozenAt === undefined)
        return;
    setTileRect(L, m.rect, T_EMPTY);
    m.frozenAt = undefined;
    const [c, r, w, h] = m.rect;
    spawnWorldChips(L, c * 16 + w * 8, r * 16 + h * 8, 'drip', 2 + h * 2, w * 16);
    if (worldOnScreen([c * 16, r * 16, w * 16, h * 16]))
        SFX('melt', [c * 16, r * 16, w * 16, h * 16]);
}
// Frozen age in world-clock ticks (0 while running); the last JET_ICE_FLASH ticks flash.
function jetIceAge(L, m) { return m.frozenAt === undefined ? 0 : Math.max(0, L.playAge - m.frozenAt); }
function stepJets(L) {
    for (const m of L.materials || [])
        if (m.kind === 'jet' && m.frozenAt !== undefined && jetIceAge(L, m) >= JET_ICE_LIFE)
            meltJet(L, m);
}
// Rubble breaks like a cracked block: a level-two-or-higher Buster blast or any Quake Driver shot; everything else chips and bounces off.
function impactRubble(L, cell, shot, from, to, t) {
    if (materialBreaks({ kind: 'cracked' }, shot)) {
        removeRubble(L, cell, /*burst=*/ true);
        return 'stop';
    }
    const lerp = (a, b) => (a || 0) + ((b || 0) - (a || 0)) * t;
    spawnFx('hit', lerp(from.x, to.x) + (from.w || 0) / 2, lerp(from.y, to.y) + (from.h || 0) / 2);
    return 'deflect';
}
function shatterMaterial(L, m) {
    setTileRect(L, m.rect, T_EMPTY);
    m.shattered = true;
    const [c, r, w, h] = m.rect, ice = m.kind === 'ice';
    spawnWorldDebris(L, c * 16, r * 16, w * 16, h * 16, ice ? 'ice' : 'crack', 3, /*burst=*/ true);
    if (m.kind === 'brittle')
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++)
                G.ents.push(new FallingArmorDebris((c + x) * 16 + 8, (r + y) * 16 + 8));
    SFX(ice ? 'icecrack' : 'crack');
    if (worldOnScreen([c * 16, r * 16, w * 16, h * 16]))
        G.shake = Math.max(G.shake, 3);
}
// ---- Bramble (material kind `bramble`) ----
// Solid thorny vine cells (T_CRACK) removed one cell at a time: Blaze Arc (fireball or its floor flame) burns the hit cell and the fire
// spreads to touching bramble cells every BRAMBLE_SPREAD ticks; a Gale Cutter cuts one cell per leg (out, return); a snapper's bite chews
// every cell it overlaps. Every other shot deflects. Removal lives on the loaded map: retry keeps it, a fresh load rebuilds the records.
const BRAMBLE_SPREAD = 6;
// Gale legs already used for a cut, so a blade removes at most one cell per leg.
const galeCutLeg = new WeakMap();
function brambleGone(m, x, y) {
    return !!m.gone && !!m.gone[(y - m.rect[1]) * m.rect[2] + (x - m.rect[0])];
}
function brambleAt(L, x, y) {
    return (L.materials || []).find(m => m.kind === 'bramble' && !m.shattered && x >= m.rect[0] && x < m.rect[0] + m.rect[2] && y >= m.rect[1] && y < m.rect[1] + m.rect[3] && !brambleGone(m, x, y));
}
function removeBrambleCell(L, m, x, y, cue) {
    if (brambleGone(m, x, y))
        return false;
    if (!m.gone)
        m.gone = new Array(m.rect[2] * m.rect[3]).fill(false);
    m.gone[(y - m.rect[1]) * m.rect[2] + (x - m.rect[0])] = true;
    if (L.t[y * L.w + x] === T_CRACK)
        L.t[y * L.w + x] = T_EMPTY;
    if (m.gone.every(Boolean))
        m.shattered = true;
    spawnWorldDebris(L, x * 16, y * 16, 16, 16, 'crack', 2, /*burst=*/ true);
    if (worldOnScreen([x * 16, y * 16, 16, 16]))
        SFX(cue, [x * 16, y * 16, 16, 16]);
    return true;
}
// Removes every bramble cell overlapping a pixel rectangle (a snapper's bite). Returns how many went.
function removeBrambleInRect(L, r) {
    let n = 0;
    for (let y = Math.floor(r[1] / 16); y < Math.ceil((r[1] + r[3]) / 16); y++)
        for (let x = Math.floor(r[0] / 16); x < Math.ceil((r[0] + r[2]) / 16); x++) {
            const m = brambleAt(L, x, y);
            if (m && removeBrambleCell(L, m, x, y, 'bramblechew'))
                n++;
        }
    return n;
}
// Burns a cell now and queues each touching bramble cell to catch BRAMBLE_SPREAD ticks later.
function burnBrambleCell(L, m, x, y) {
    if (!removeBrambleCell(L, m, x, y, 'brambleburn'))
        return;
    if (!L.brambleBurn)
        L.brambleBurn = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = brambleAt(L, x + dx, y + dy);
        if (n && !L.brambleBurn.some(b => b.col === x + dx && b.row === y + dy))
            L.brambleBurn.push({ id: n.id, col: x + dx, row: y + dy, at: L.playAge + BRAMBLE_SPREAD });
    }
}
function stepBrambleBurn(L) {
    if (!L.brambleBurn || !L.brambleBurn.length)
        return;
    const due = L.brambleBurn.filter(b => b.at <= L.playAge);
    if (!due.length)
        return;
    L.brambleBurn = L.brambleBurn.filter(b => b.at > L.playAge);
    for (const b of due) {
        const m = brambleAt(L, b.col, b.row);
        if (m)
            burnBrambleCell(L, m, b.col, b.row);
    }
}
function impactBramble(L, m, cell, shot, from, to, t) {
    if (shot.weapon === 1 && (shot.kind === 'fireball' || shot.kind === 'flame' || shot.saber)) {
        burnBrambleCell(L, m, cell[0], cell[1]);
        return 'stop';
    }
    if (shot.weapon === 4 && (shot.kind === 'gale' || shot.saber)) {
        const leg = shot.saber ? 'spin' + (shot.t >> 3) : shot.flight; // One's spin cuts a cell every eight ticks
        if (galeCutLeg.get(shot) === leg)
            return 'none'; // this leg has cut already: the next cell stops the outbound blade, the return leg flies on
        galeCutLeg.set(shot, leg);
        removeBrambleCell(L, m, cell[0], cell[1], 'bramblecut');
        return 'pass';
    }
    const lerp = (a, b) => (a || 0) + ((b || 0) - (a || 0)) * t;
    spawnFx('hit', lerp(from.x, to.x) + (from.w || 0) / 2, lerp(from.y, to.y) + (from.h || 0) / 2);
    return 'deflect';
}
// ---- Snapper (kind 'strike', mode 'trigger', skin 'snapper') ----
// armed -> tell -> active -> rest -> armed, advanced by the world clock (stepSnapper) so it freezes outside normal traversal. `snapT` counts
// ticks already spent in the current state; the tick that enters a state counts as its first. Damage is applied in updateWorldHazards.
const snapperHit = new WeakMap(); // enemies already bitten in this bite
function snapperBite(g) { return worldRect(g.rect); }
function stepSnapper(L, PS, g) {
    if (g.disabled)
        return;
    if (!worldOnScreen(g.rect) && !worldOnScreen(g.trigger)) {
        g.state = 'armed';
        g.snapT = 0;
        snapperHit.delete(g);
        return;
    }
    if (g.state === 'armed' || g.state === 'grace') {
        g.state = 'armed';
        g.snapT = 0;
        if (PS.some(P => overlap(P, worldRect(g.trigger)))) {
            g.state = 'tell';
            g.snapT = 0;
        }
        return;
    }
    g.snapT = (g.snapT || 0) + 1;
    if (g.state === 'tell' && g.snapT >= g.tell) {
        g.state = 'active';
        g.snapT = 0;
        snapperHit.set(g, new Set());
        removeBrambleInRect(L, g.rect);
    }
    else if (g.state === 'active' && g.snapT >= g.active) {
        g.state = 'rest';
        g.snapT = 0;
    }
    else if (g.state === 'rest' && g.snapT >= g.rest) {
        g.state = 'armed';
        g.snapT = 0;
    }
}
function ramBrittleCeilings(P) {
    if (P.vy >= 0)
        return;
    const oldTop = P.y, nextTop = P.y + P.vy, left = P.x + 1, right = P.x + P.w - 1;
    const hits = (G.level.materials || []).filter(m => m.kind === 'brittle' && !m.shattered &&
        oldTop >= (m.rect[1] + m.rect[3]) * 16 && nextTop < (m.rect[1] + m.rect[3]) * 16 &&
        left < (m.rect[0] + m.rect[2]) * 16 && right > m.rect[0] * 16);
    if (!hits.length)
        return;
    for (const m of hits)
        shatterMaterial(G.level, m);
    P.vy = Math.min(-0.5, P.vy + 1.2 * hits.reduce((n, m) => n + m.rect[2] * m.rect[3], 0));
}
// Melting only removes the cells; the puffs and droplets are cosmetic and never touch collision.
function meltMaterial(L, m) {
    setTileRect(L, m.rect, T_EMPTY);
    m.shattered = true;
    const [c, r, w, h] = m.rect;
    spawnWorldChips(L, c * 16 + w * 8, r * 16 + h * 8, 'drip', 2 + w * h * 2, w * 16);
    for (let i = 0; i < w; i++)
        spawnFx('dust', c * 16 + i * 16 + 8, r * 16 + 4 + (i & 1) * 3);
    SFX('melt');
}
// A coil powers the platform or force zone it names. A powered zone runs as `always` for the loaded map
// (ordinary retry keeps it, a fresh load rebuilds the record unpowered). Returns false if nothing changed.
function powerWorldGimmick(g) {
    if (!g.unpowered)
        return false;
    g.unpowered = false;
    if (g.kind === 'force') {
        g.always = true;
        g.powered = true;
        g.state = 'active';
    }
    return true;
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
function platformTravel(g) { return g.travelTicks || (g.mode === 'ride' ? RIDE_TRAVEL : 75); }
function platformDwell(g) { return g.dwellTicks || 45; }
// A physics zone (water, lowgrav) is always on, even through the grace. A well runs a force zone's cycle after the grace plus
// `delay` (grace, then warning 45, active 75, off 60, repeating) unless it is `always`.
function worldPhysicsState(g, age) {
    if (!worldIsWell(g) || g.always)
        return 'active';
    const elapsed = age - worldGraceAge(g);
    if (elapsed < 0)
        return 'grace';
    const cycle = elapsed % WHEEL_CYCLE;
    return cycle < WHEEL_WARNING ? 'warning' : cycle < WHEEL_ACTIVE_END ? 'active' : 'off';
}
function worldGimmickState(g, age) {
    if (g.disabled)
        return 'disabled';
    if (g.kind === 'bounce')
        return 'active';
    if (g.kind === 'physics')
        return worldPhysicsState(g, age);
    if (g.kind === 'tremor')
        return g.tremor ? g.tremor.phase : 'armed';
    if (g.kind === 'force' && g.unpowered)
        return 'unpowered';
    if (g.kind === 'force' && g.powered)
        return 'active'; // a powered fan skips the grace period
    if (g.kind === 'collapse')
        return g.phase || 'intact';
    if (g.kind === 'platform' && g.mode === 'ride')
        return worldRideState(g);
    if (g.kind === 'pulse')
        return age < worldGraceAge(g) ? 'grace' : 'active';
    if (g.kind === 'strike' && g.mode === 'trigger')
        return g.state; // armed/tell/active/rest is advanced by stepSnapper, not by age
    if (g.kind === 'strike') {
        const cycle = ((age - worldGraceAge(g) + (g.phaseOffset || 0)) % g.period + g.period) % g.period;
        return age < worldGraceAge(g) ? 'grace' : cycle < g.warning ? 'warning' : cycle < g.warning + g.active ? 'active' : 'rest';
    }
    const elapsed = age - worldGraceAge(g);
    if (elapsed < 0)
        return 'grace';
    if (g.kind === 'conveyor')
        return 'active';
    if (g.kind === 'platform') {
        const travel = platformTravel(g), dwell = platformDwell(g), cycle = elapsed % (travel * 2 + dwell * 2);
        return cycle < dwell ? 'dwell0' : cycle < dwell + travel ? 'travel01' : cycle < dwell * 2 + travel ? 'dwell1' : 'travel10';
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
// ---- Physics zones (kind 'physics', skins 'water' and 'lowgrav'; the `wheel` and `flux` skins are circles, see applyWorldWheels) ----
// Giga is in a zone while her centre point (x + 7, y + 13) is inside a record's rect (half-open, so abutting records share no seam);
// the first matching record wins. A record's own `gravity`, `maxFall` and `drag` beat its skin's defaults. Enemies, items and
// shots never ask: only Player.update does.
function worldPhysicsZone(L, x, y) {
    return L ? (L.gimmicks || []).find(g => g.kind === 'physics' && !g.disabled && g.rect &&
        x >= g.rect[0] && x < g.rect[0] + g.rect[2] && y >= g.rect[1] && y < g.rect[1] + g.rect[3]) : undefined;
}
// A physics rect zone is water unless its skin says `lowgrav`.
function worldIsWaterZone(g) { return g.kind === 'physics' && !!g.rect && g.skin !== 'lowgrav'; }
// The numbers Player.update uses while Giga's centre is in a zone (undefined outside every zone). `water` marks the zones that splash.
function worldPhysics(P) {
    const g = worldPhysicsZone(G.level, P.x + 7, P.y + 13);
    if (!g)
        return undefined;
    const low = g.skin === 'lowgrav';
    return {
        gravity: g.gravity ?? (low ? LOWGRAV_GRAV : WATER_GRAV),
        maxFall: g.maxFall ?? (low ? LOWGRAV_MAXFALL : WATER_MAXFALL),
        drag: g.drag ?? (low ? LOWGRAV_DRAG : WATER_DRAG),
        water: !low,
    };
}
function worldWater(P) { const zone = worldPhysics(P); return !!zone && zone.water; }
// Entering or leaving the water: droplets and a splash cue, at most one per WATER_SPLASH_GAP ticks so surface bobbing stays quiet.
let lastSplashAt = -1000;
function worldSplash(P, entering) {
    const L = G.level;
    if (!L || G.t - lastSplashAt < WATER_SPLASH_GAP || G.phase !== 'play')
        return;
    lastSplashAt = G.t;
    spawnWorldChips(L, cx(P), P.y + 13, 'splash', entering ? 6 : 4, 20);
    SFX(entering ? 'splash' : 'splashout');
}
function advanceWorldClock(P = G.player) {
    const L = G.level;
    if (!L || G.state !== 'play' || G.phase !== 'play' || !mechanismPlayers(P).some(p => worldPlayerAlive(p) && inControl(p)))
        return false;
    L.playAge = (L.playAge || 0) + 1;
    stepWorldMechanics(L, P);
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
    L.debris = [];
    for (const cell of L.rubble || [])
        if (L.t[cell.row * L.w + cell.col] === T_RUBBLE)
            L.t[cell.row * L.w + cell.col] = T_EMPTY;
    L.rubble = [];
    L.brambleBurn = []; // a retry cancels fires still spreading; cells already gone stay gone
    for (const m of L.materials || [])
        if (m.kind === 'jet' && m.frozenAt !== undefined) {
            setTileRect(L, m.rect, T_EMPTY);
            m.frozenAt = undefined;
        } // a retry thaws silently
    for (const g of L.gimmicks || [])
        resetWorldGimmick(L, g);
}
// Ordinary retry and fresh load both start from the authored state: slabs solid, lifts at stop 0. A force zone
// powered by a coil keeps its power through retry (only a fresh load, which rebuilds the records, clears it).
function worldRestState(g) {
    if (g.kind === 'bounce')
        return 'active';
    if (g.kind === 'physics')
        return worldPhysicsState(g, 0); // water and lowgrav are always on; a timed wheel restarts in the grace, an `always` wheel is on
    if (g.kind === 'force')
        return g.unpowered ? 'unpowered' : g.powered ? 'active' : 'grace';
    if (g.kind === 'strike' && g.mode === 'trigger')
        return 'armed';
    return 'grace';
}
function resetWorldGimmick(L, g) {
    g.state = g.disabled ? 'disabled' : worldRestState(g);
    g.lastState = undefined;
    g.launchAt = undefined;
    if (g.kind === 'pulse')
        for (const cell of g.cells || []) {
            cell.active = false;
            L.t[cell.rect[1] * L.w + cell.rect[0]] = T_EMPTY;
        }
    if (g.kind === 'collapse') {
        g.phase = 'intact';
        g.phaseT = 0;
        g.reformT = 0;
        setSlabCells(L, g, T_SLAB);
    }
    if (g.kind === 'platform' && g.mode === 'ride') {
        g.rideStep = 0;
        g.rideDir = 0;
        g.rideTell = 0;
        g.rideEmpty = 0;
    }
    if (g.kind === 'tremor')
        resetTremor(L, g);
    if (g.kind === 'strike' && g.mode === 'trigger') {
        g.snapT = 0;
        snapperHit.delete(g);
    }
}
// In co-op either player triggers a mechanism: each step reads `PS`, everyone in control (coop.ts), or just `P` alone.
function stepWorldMechanics(L, P) {
    const PS = mechanismPlayers(P);
    stepRubble(L);
    stepJets(L);
    for (const g of L.gimmicks || []) {
        if (g.kind === 'tremor')
            stepTremor(L, PS, g);
        if (g.kind === 'pulse')
            stepPulseCells(L, PS, g);
        if (g.kind === 'collapse')
            stepCollapse(L, PS, g);
        if (g.kind === 'platform' && g.mode === 'ride')
            stepRidePlatform(L, PS, g);
        if (g.kind === 'strike' && g.mode === 'trigger')
            stepSnapper(L, PS, g);
    }
    stepBrambleBurn(L);
}
function pulseCellWindows(cell) {
    return cell.windows ? cell.windows : [[cell.on, cell.off]];
}
function pulseCellActive(cell, phase) {
    return pulseCellWindows(cell).some(w => phase >= w[0] && phase < w[1]);
}
// Ticks from `phase` to the next real rising edge (1..period), Infinity if the cell never turns on or is always solid.
function pulseTicksToOn(cell, period, phase) {
    const ws = pulseCellWindows(cell);
    let best = Infinity;
    ws.forEach((w, i) => {
        const prevOff = i > 0 ? ws[i - 1][1] : (ws[ws.length - 1][1] === period ? 0 : -1);
        if (w[0] === prevOff)
            return;
        best = Math.min(best, ((w[0] - phase) % period + period) % period || period);
    });
    return best;
}
// Ticks from `phase` to the next real falling edge (1..period), Infinity if never.
function pulseTicksToOff(cell, period, phase) {
    const ws = pulseCellWindows(cell);
    let best = Infinity;
    ws.forEach((w, i) => {
        const nextOn = i < ws.length - 1 ? ws[i + 1][0] : (ws[0][0] === 0 ? period : -1);
        if (w[1] === nextOn)
            return;
        best = Math.min(best, ((w[1] - phase) % period + period) % period || period);
    });
    return best;
}
// Cue for a pulse cell turning on or off: a card flips and a bulb buzzes on; the off cue and the other skins' on cue are the shared pair.
function pulseCue(g, on) {
    return !on ? 'pulseoff' : g.skin === 'card' ? 'cardflip' : g.skin === 'bulb' ? 'bulbbuzz' : 'pulse';
}
function stepPulseCells(L, PS, g) {
    const elapsed = L.playAge - worldGraceAge(g), period = g.period;
    const rang = new Set(); // the cells of one card or bulb record ring once per tick, not once each
    for (const cell of g.cells || []) {
        const phase = elapsed < 0 ? -1 : ((elapsed % period) + period) % period;
        const active = phase >= 0 && pulseCellActive(cell, phase);
        if (active === !!cell.active)
            continue;
        const [x, y] = cell.rect, box = { x: x * 16, y: y * 16, w: 16, h: 16 };
        if (active)
            for (const P of PS)
                if (overlap(P, box)) {
                    if (P.y + P.h <= box.y + 8) {
                        P.y = box.y - P.h;
                        P.vy = 0;
                        P.onGround = true;
                    }
                    else {
                        P.x = cx(P) < box.x + 8 ? box.x - P.w : box.x + 16;
                        P.dashT = 0;
                        P.airDashT = 0;
                    }
                }
        L.t[y * L.w + x] = active ? T_PULSE : T_EMPTY;
        cell.active = active;
        if (worldOnScreen([x * 16, y * 16, 16, 16])) {
            const cue = pulseCue(g, active);
            if (!rang.has(cue) || (g.skin !== 'card' && g.skin !== 'bulb'))
                SFX(cue, [x * 16, y * 16, 16, 16]);
            rang.add(cue);
        }
    }
}
// ---- Collapsing floor ----
// Support test: either foot sample (the groundType points) rests on a cell of this record.
function slabSupports(L, P, g) {
    if (!P.onGround)
        return false;
    const r = g.rect, fy = P.y + P.h + 0.5;
    return [P.x + 2, P.x + P.w - 2].some(x => x >= r[0] && x < r[0] + r[2] && fy >= r[1] && fy < r[1] + r[3] &&
        tileAt2(L, Math.floor(x / 16), Math.floor(fy / 16)) === T_SLAB);
}
// The skin picks only the debris and the sound; shake, fall and reform timing never depend on it.
function dropSlab(L, g) {
    const r = g.rect, icy = g.skin === 'thin' || g.skin === 'frost', ledge = g.skin === 'ledge';
    setSlabCells(L, g, T_EMPTY);
    g.phase = 'fallen';
    g.phaseT = 0;
    spawnWorldDebris(L, r[0], r[1], r[2], r[3], icy ? 'ice' : ledge ? 'rock' : 'road', 2);
    SFX(icy ? 'icecrack' : ledge ? 'ledgefall' : 'crumble', r);
}
function restoreSlab(L, g, tell) {
    setSlabCells(L, g, T_SLAB);
    g.phase = 'intact';
    g.phaseT = 0;
    g.reformT = tell ? COLLAPSE_REFORM_TELL : 0;
}
function stepCollapse(L, PS, g) {
    const r = g.rect, phase = g.phase || 'intact';
    if (g.reformT)
        g.reformT--;
    const touching = PS.some(P => overlap(P, worldRect(r)));
    if (phase === 'intact') {
        if (PS.some(P => slabSupports(L, P, g))) {
            g.phase = 'shake';
            g.phaseT = 0;
        }
        return;
    }
    const away = !touching && !worldOnScreen(r);
    if (phase === 'shake') {
        if (away) {
            restoreSlab(L, g, false);
            return;
        }
        if (++g.phaseT >= (g.shake || COLLAPSE_SHAKE))
            dropSlab(L, g);
        return;
    }
    g.phaseT = (g.phaseT || 0) + 1;
    if (g.respawn === false || touching)
        return;
    if (g.phaseT >= COLLAPSE_RESPAWN || away)
        restoreSlab(L, g, !away);
}
// ---- Ride lift ----
function worldRideState(g) {
    const step = g.rideStep || 0;
    const travel = platformTravel(g);
    if (g.rideDir)
        return g.rideDir > 0 ? 'travel01' : 'travel10';
    if (step >= travel)
        return 'dwell1';
    return g.rideTell ? 'tell' : 'idle0';
}
function worldRideRidden(P, g) {
    return !!P.ride && P.ride.meta === g;
}
function worldPlatformBounds(g) {
    const x = Math.min(g.centerX0, g.centerX1) - 16, y = Math.min(g.topY0, g.topY1);
    return [x, y, Math.abs(g.centerX1 - g.centerX0) + 32, Math.abs(g.topY1 - g.topY0) + 8];
}
function stepRidePlatform(L, PS, g) {
    if (g.disabled || g.unpowered)
        return;
    const ridden = PS.some(P => worldRideRidden(P, g)), step = g.rideStep || 0;
    const travel = platformTravel(g);
    if (g.rideDir) {
        g.rideStep = step + g.rideDir;
        if (g.rideStep >= travel) {
            g.rideStep = travel;
            g.rideDir = 0;
            g.rideEmpty = 0;
        }
        else if (g.rideStep <= 0) {
            g.rideStep = 0;
            g.rideDir = 0;
            g.rideTell = 0;
        }
        return;
    }
    if (!ridden && step > 0 && !worldOnScreen(worldPlatformBounds(g))) {
        g.rideStep = 0;
        g.rideTell = 0;
        return;
    }
    if (step === 0) {
        g.rideTell = ridden ? (g.rideTell || 0) + 1 : 0;
        if (g.rideTell > RIDE_TELL) {
            g.rideDir = 1;
            g.rideTell = 0;
            g.rideStep = 1;
        }
        return;
    }
    g.rideEmpty = ridden ? 0 : (g.rideEmpty || 0) + 1;
    if (g.rideEmpty > RIDE_RETURN_WAIT) {
        g.rideDir = -1;
        g.rideEmpty = 0;
        g.rideStep = step - 1;
    }
}
// ---- Tremor rockfall (hazards-rework.md, falling object) ----
// A tremor record owns a trigger zone (`rect`), a tell and a list of hanging stones. Giga entering an armed zone starts
// it: the screen shakes for `tell` ticks, then each stone is released `tell + at` ticks after the trigger and falls like
// an Icicle. Rocks shatter on landing; a boulder that lands on empty ground with no actor in its cell settles into a
// solid T_RUBBLE cell that crumbles after RUBBLE_LIFE ticks. Hanging stones are harmless scenery.
function resetTremor(L, g) {
    for (const e of G.ents || [])
        if (e.faller && e.gid === g.id)
            e.dead = true;
    for (const cell of (L.rubble || []).filter(c => c.id === g.id))
        removeRubble(L, cell, /*burst=*/ false, /*quiet=*/ true);
    g.tremor = { phase: 'armed', t: 0, released: (g.drops || []).map(() => false), regrowT: 0 };
}
function tremorStonesInFlight(g) { return G.ents.some(e => e.faller && !e.dead && e.gid === g.id); }
function stepTremor(L, PS, g) {
    const st = g.tremor, drops = g.drops, tell = g.tell || TREMOR_TELL, inside = PS.some(P => overlap(P, worldRect(g.rect)));
    const onScreen = worldOnScreen(g.rect);
    if (st.phase === 'armed') {
        if (!inside)
            return;
        st.phase = 'tell';
        st.t = 0;
        if (onScreen) {
            SFX('rumble');
            G.shake = Math.max(G.shake, 2);
        }
        return;
    }
    // Retry and checkpoint respawn rebuild the record; so does the zone leaving the screen (like a collapsing floor).
    if (!inside && !onScreen) {
        resetTremor(L, g);
        return;
    }
    if (st.phase === 'regrow') {
        if (++st.regrowT >= TREMOR_REGROW) {
            st.phase = 'armed';
            st.t = 0;
            st.released = drops.map(() => false);
        }
        return;
    }
    st.t++;
    if (st.t < tell) {
        st.phase = 'tell';
        if (onScreen)
            G.shake = Math.max(G.shake, 2);
    }
    else if (st.phase === 'tell')
        st.phase = 'fall';
    drops.forEach((d, i) => {
        if (st.released[i] || st.t < tell + d.at)
            return;
        st.released[i] = true;
        G.ents.push(new TremorStone(d.kind, d.col, d.row, g.id));
    });
    if (st.phase === 'fall' && st.released.every(Boolean))
        st.phase = 'spent';
    if (st.phase === 'spent' && !inside && !tremorStonesInFlight(g) && !L.rubble.some(c => c.id === g.id)) {
        st.phase = 'regrow';
        st.regrowT = 0;
    }
}
function removeRubble(L, cell, burst, quiet = false) {
    const i = L.rubble.indexOf(cell);
    if (i >= 0)
        L.rubble.splice(i, 1);
    if (L.t[cell.row * L.w + cell.col] === T_RUBBLE)
        L.t[cell.row * L.w + cell.col] = T_EMPTY;
    if (quiet)
        return;
    spawnWorldDebris(L, cell.col * 16, cell.row * 16, 16, 16, 'rock', 3, /*burst=*/ true);
    if (!worldOnScreen([cell.col * 16, cell.row * 16, 16, 16]))
        return;
    spawnFx('dust', cell.col * 16 + 8, cell.row * 16 + 10);
    SFX(burst ? 'crack' : 'rubble', burst ? undefined : [cell.col * 16, cell.row * 16, 16, 16]); // a shot's burst is Giga's own feedback
    if (burst)
        G.shake = Math.max(G.shake, 3);
}
function stepRubble(L) {
    for (const cell of (L.rubble || []).slice())
        if (++cell.age >= RUBBLE_LIFE)
            removeRubble(L, cell, /*burst=*/ false);
}
// A boulder settles only into an empty cell that holds no actor (Giga or an enemy): rubble must never form over one.
function settleBoulder(L, col, row, id) {
    if (tileAt2(L, col, row) !== T_EMPTY)
        return false;
    const cell = { x: col * 16, y: row * 16, w: 16, h: 16 };
    if (G.player && players().some(P => overlap(P, cell)))
        return false;
    if (G.ents.some(e => e.enemy && !e.dead && !e.faller && overlap(e, cell)))
        return false;
    L.t[row * L.w + col] = T_RUBBLE;
    L.rubble.push({ col, row, age: 0, id });
    return true;
}
class TremorStone {
    constructor(kind, col, row, gid) {
        const size = kind === 'boulder' ? 16 : 12, off = (16 - size) / 2;
        Object.assign(this, { x: col * 16 + off, y: row * 16 + off, w: size, h: size, vy: 0, t: 0, dead: false, enemy: true, faller: true, noHome: true, dmg: STONE_DMG, flash: 0, stone: kind, gid });
    }
    // Any shot breaks a rock. A boulder shrugs off pellets and small charges; a level-two-or-higher Buster blast or Quake Driver shatters it.
    hurt(s) {
        if (this.dead)
            return false;
        if (this.stone === 'boulder' && !materialBreaks({ kind: 'cracked' }, s))
            return 'deflect';
        this.flash = 4;
        this.shatter();
        return true;
    }
    kill() { this.shatter(); }
    shatter() {
        if (this.dead)
            return;
        this.dead = true;
        spawnWorldDebris(G.level, this.x, this.y, this.w, this.h, 'rock', 2, /*burst=*/ true);
        spawnFx('hit', cx(this), cy(this));
        SFX('rockhit', this);
    }
    update() {
        if (this.dead)
            return;
        this.t++;
        if (this.flash > 0)
            this.flash--;
        const L = G.level, PS = players().filter(inControl);
        if (PS.some(P => P.wears('armor-helmet') && overlap({ x: P.x + 2, y: P.y - 2, w: P.w - 4, h: 8 }, this))) {
            this.shatter();
            return;
        }
        this.vy = Math.min(this.vy + STONE_GRAV, STONE_FALL_CAP);
        const landed = moveY(this, this.vy);
        const struck = PS.find(P => overlap({ x: P.x + 2, y: P.y + 3, w: P.w - 4, h: P.h - 3 }, this));
        if (struck) {
            struck.damage(STONE_DMG, cx(this));
            this.shatter();
            return;
        }
        for (const e of G.ents)
            if (e.enemy && !e.boss && !e.faller && !e.dead && overlap(e, this)) {
                if (e.hurt)
                    e.hurt({ dmg: STONE_DMG, weapon: 0, kind: 'charge1', x: this.x, y: this.y, w: this.w, h: this.h });
                this.shatter();
                return;
            }
        if (!landed) {
            if (this.y > L.h * 16 + 32)
                this.dead = true;
            return;
        }
        if (this.stone === 'boulder' && settleBoulder(L, Math.round(this.x / 16), Math.floor((this.y + 8) / 16), this.gid)) {
            this.dead = true;
            spawnFx('dust', cx(this), this.y + this.h - 2);
            SFX('settle', this);
            G.shake = Math.max(G.shake, 2);
            return;
        }
        this.shatter();
    }
    draw() { if (typeof drawWorldStone === 'function')
        drawWorldStone(this); }
}
// ---- Debris (cosmetic) ----
// Falling chunks: `road` and `ice` (thin-ice shards) slabs drop and blink out over 20 ticks; `crack` blocks and
// shattered ice blocks (burst) burst upward and drop.
function spawnWorldDebris(L, x, y, w, h, kind, perCell, burst = kind === 'crack') {
    if (!L.debris)
        L.debris = [];
    for (let cy = 0; cy < h; cy += 16)
        for (let cx = 0; cx < w; cx += 16)
            for (let i = 0; i < perCell; i++) {
                const v = Math.floor(hash2(x + cx + i * 7, y + cy + i * 13) * 4), side = (i & 1) * 8;
                L.debris.push({
                    x: x + cx + side + 4 + (v & 1), y: y + cy + (i >> 1) * 6 + 4, vx: burst ? (v - 1.5) * 0.7 : (v - 1.5) * 0.15,
                    vy: burst ? -1.6 + (v >> 1) * 0.5 : 0, t: 0, life: burst ? 26 : 20, size: 6 + (v & 1) * 2, kind, v,
                });
            }
}
// A few small chips or droplets around a point (ice-block chip sparks, melt drips).
function spawnWorldChips(L, x, y, kind, n, spread) {
    if (!L.debris)
        L.debris = [];
    for (let i = 0; i < n; i++) {
        const v = Math.floor(hash2(x + i * 5, y + i * 11) * 4), off = (v - 1.5) / 1.5 * spread * 0.5;
        L.debris.push({ x: x + off, y: y + (i & 1) * 2, vx: kind === 'drip' ? off * 0.01 : (v - 1.5) * 0.5, vy: kind === 'drip' ? 0 : -1.2 - (v >> 1) * 0.4, t: 0, life: kind === 'drip' ? 22 + (v << 1) : 16, size: kind === 'drip' ? 3 : 4, kind, v });
    }
}
function stepWorldDebris(L) {
    if (!L.debris || !L.debris.length)
        return;
    for (const d of L.debris) {
        d.t++;
        d.vy = Math.min(d.vy + 0.3, 6);
        d.x += d.vx;
        d.y += d.vy;
    }
    L.debris = L.debris.filter(d => d.t < d.life);
}
function worldPlatformPosition(g, age) {
    if (g.unpowered)
        return [g.centerX0 - 16, g.topY0];
    if (g.mode === 'ride') {
        const p = (g.rideStep || 0) / platformTravel(g);
        return [g.centerX0 - 16 + (g.centerX1 - g.centerX0) * p, g.topY0 + (g.topY1 - g.topY0) * p];
    }
    const elapsed = age - worldGraceAge(g);
    if (elapsed < 0)
        return [g.centerX0 - 16, g.topY0];
    const travel = platformTravel(g), dwell = platformDwell(g), cycle = dwell * 2 + travel * 2, tick = elapsed % cycle;
    let p;
    if (tick < dwell)
        p = 0;
    else if (tick < dwell + travel)
        p = (tick - dwell + 1) / travel;
    else if (tick < dwell * 2 + travel)
        p = 1;
    else
        p = 1 - (tick - dwell * 2 - travel + 1) / travel;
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
// A sluice head rides up a slot exactly as wide as itself. A rider standing at its very edge would be lifted into the slot wall, so
// the carry slides her toward the head's centre until her box is clear of solid cells.
function nudgeRiderFromWalls(P, head) {
    for (let i = 0; i < 16 && boxTouches(P.x, P.y, P.w, P.h, isSolidT); i++)
        P.x += cx(P) < head.x + head.w / 2 ? 1 : -1;
}
// Called by Player.update after movement. Sides block and the underside bonks. A
// head that drives Giga into terrain kills when her center is under it; otherwise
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
// Damage hazards push Giga out on every tick she overlaps them, including while
// invulnerable, so a hit never buys a walk through.
function worldPushOut(P, box, direction) {
    moveX(P, direction ? direction * HAZARD_PUSH : cx(P) < box.x + box.w / 2 ? -HAZARD_PUSH : HAZARD_PUSH);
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
        if (g.kind === 'strike' && g.mode === 'trigger') {
            if (g.state !== 'active')
                continue;
            const bite = snapperBite(g), hit = snapperHit.get(g) || new Set();
            snapperHit.set(g, hit);
            for (const e of G.ents)
                if (e.enemy && !e.boss && !e.dead && !hit.has(e) && overlap(e, bite) && e.hurt) {
                    hit.add(e);
                    e.hurt({ dmg: 3, weapon: 0, kind: 'charge1' });
                }
            if (overlap(P, bite)) {
                P.damage(3, bite.x + bite.w / 2);
                if (P.state !== 'dead')
                    worldPushOut(P, bite, g.pushDir);
            }
            continue;
        }
        if (g.kind === 'strike') {
            const phase = ((G.level.playAge - worldGraceAge(g) + (g.phaseOffset || 0)) % g.period + g.period) % g.period;
            if (G.level.playAge < worldGraceAge(g) || phase < g.warning || phase >= g.warning + g.active)
                continue;
            const beam = { x: g.rect[0], y: g.rect[1], w: 8, h: g.rect[3] };
            for (const e of G.ents)
                if (e.enemy && !e.boss && !e.dead && overlap(e, beam) && e.hurt)
                    e.hurt({ dmg: 3, weapon: 0, kind: 'charge1' });
            if (overlap(P, beam)) {
                P.damage(3, beam.x + beam.w / 2);
                if (P.state !== 'dead')
                    worldPushOut(P, beam, g.pushDir);
            }
            continue;
        }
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
    return r[0] + r[2] > G.camx - 16 && r[0] < G.camx + activeViewW() + 16 && r[1] + r[3] > G.camy - 16 && r[1] < G.camy + H + 16;
}
// One-shot cues on state changes, then machine effects on other actors. Runs
// after ordinary entities update and before the player.
// Gravity well cues (the circle of pull is the audible area): a rattle as the warning starts, the spin whirr as it turns active and
// again every WHEEL_SPIN_GAP ticks while it stays active (a loop of short whirrs; an `always` wheel's loop is staggered by its hub
// column so neighbours do not click in unison), the slow-down when it goes off.
const WHEEL_SPIN_GAP = 30;
function worldWheelBounds(g) { return [g.hub[0] - g.r, g.hub[1] - g.r, g.r * 2, g.r * 2]; }
function stepWheelCues(L, g, was) {
    const at = worldWheelBounds(g);
    if (g.state === 'disabled' || !worldOnScreen(at))
        return;
    if (was !== undefined && was !== g.state) {
        if (g.state === 'warning')
            SFX('wheelrattle', at);
        else if (g.state === 'active')
            SFX('wheelspin', at);
        else if (g.state === 'off')
            SFX('wheelslow', at);
    }
    else if (g.state === 'active') {
        const e = L.playAge - worldGraceAge(g), since = g.always ? e + (g.hub[0] >> 4) : e % WHEEL_CYCLE - WHEEL_WARNING; // ticks into the pull
        if (since > 0 && since % WHEEL_SPIN_GAP === 0)
            SFX('wheelspin', at);
    }
}
// Low-gravity landing: the dust Giga kicks up drifts instead of settling (the dust sprite already rises). updateWorldActors runs before
// Player.update, so the tick after a landing sees `landT` at its starting value of 5. Cosmetic only.
function stepLowgravDust(L) {
    if (!G.player || G.state !== 'play' || G.phase !== 'play')
        return;
    for (const P of players()) {
        if (P.state !== 'normal' || P.landT !== 5 || !P.onGround)
            continue;
        const zone = worldPhysicsZone(L, P.x + 7, P.y + 13);
        if (!zone || zone.skin !== 'lowgrav')
            continue;
        for (const [dx, dy] of [[-6, 0], [0, -3], [6, 0]])
            spawnFx('dust', cx(P) + dx, P.y + P.h + dy - 2);
    }
}
function updateWorldActors() {
    const L = G.level;
    if (!L)
        return;
    stepWorldDebris(L);
    stepLowgravDust(L);
    for (const g of L.gimmicks || []) {
        const was = g.lastState;
        g.lastState = g.state;
        // A raft's travel legs creak (platforms carry no rect; their path bounds decide whether Giga can hear it).
        if (g.kind === 'platform' && g.skin === 'raft' && was !== undefined && was !== g.state && (g.state === 'travel01' || g.state === 'travel10') && worldOnScreen(worldPlatformBounds(g)))
            SFX('creak', worldPlatformBounds(g));
        if (worldIsWell(g)) {
            stepWheelCues(L, g, was);
            continue;
        } // a well has a hub, not a rect
        if (was === undefined || was === g.state || !g.rect || !worldOnScreen(g.rect))
            continue;
        const at = g.rect; // machine cues fade with distance from Giga
        if (g.kind === 'crusher' && (g.skin === 'sluice' || g.skin === 'portcullis' || g.skin === 'trapdoor') && g.state === 'warning')
            SFX('chain', at);
        if (g.kind === 'strike' && g.mode === 'trigger') {
            if (g.state === 'tell')
                SFX('snaprattle', at);
            else if (g.state === 'active') {
                SFX('snap', at);
                G.shake = Math.max(G.shake, 2);
            }
        }
        else {
            if (g.kind === 'strike' && g.state === 'warning')
                SFX('arcwarn', at);
            if (g.kind === 'strike' && g.state === 'active') {
                SFX('arcstrike', at);
                G.shake = Math.max(G.shake, 2);
            }
        }
        if (g.kind === 'crusher' && g.state === 'hold') {
            const r = g.rect, floor = r[1] + r[3];
            SFX('slam', at);
            G.shake = Math.max(G.shake, 5);
            for (const x of [r[0] - 3, r[0] + r[2] + 3])
                spawnFx('dust', x, floor - 3);
            spawnFx('hit', r[0] + 4, floor - 2);
            spawnFx('hit', r[0] + r[2] - 4, floor - 2);
        }
        if (g.kind === 'force' && (g.skin === 'wind' || g.skin === 'blower')) {
            if (g.state === 'warning')
                SFX('gustwarn', at);
            else if (g.state === 'active' && was !== 'unpowered' && !g.always)
                SFX('gust', at); // powering a fan has its own sound
        }
        else if (g.kind === 'force' && g.skin === 'geyser') {
            if (g.state === 'warning')
                SFX('geyserhiss', at);
            else if (g.state === 'active')
                SFX('steam', at);
        }
        else if (g.kind === 'force' && g.skin === 'spore') {
            if (g.state === 'warning' || g.state === 'active')
                SFX('sporepuff', at);
        }
        else if (g.kind === 'force' && g.skin !== 'current' && g.state === 'active')
            SFX('steam', at);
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
        if (e.enemy && e.onGround)
            launchEnemyFromVent(L, e);
    }
}
// ---- Spring vent (kind 'bounce') ----
// A pad is solid map cells; the record marks its top. Whoever rests on that top is launched on the contact tick.
function ventUnder(L, box) {
    const feet = box.y + box.h;
    return (L.gimmicks || []).find(g => g.kind === 'bounce' && !g.disabled && g.rect && Math.abs(feet - g.rect[1]) <= 1 &&
        box.x + box.w > g.rect[0] && box.x < g.rect[0] + g.rect[2]);
}
// The launch cue: a pinball bumper rings its bell over the usual `bounce` thump; every other pad is the plain `bounce`.
function ventCue(pad) { return pad.skin === 'bumper' ? 'bumperding' : 'bounce'; }
// Enemies that ran physics this tick (the caller checks) and rest on a pad leave at the plain speed. Items are not launched.
function launchEnemyFromVent(L, e) {
    const pad = ventUnder(L, e);
    if (!pad)
        return;
    e.vy = VENT_PLAIN;
    e.onGround = false;
    pad.launchAt = G.t;
    if (worldOnScreen(pad.rect))
        SFX(ventCue(pad), e);
}
// Called by Player.update after landing resolution. Horizontal speed is untouched; a dash into the pad becomes a dash
// jump like an ordinary jump from a dash. `ventLaunch` suppresses the jump-release cut until the rise ends.
function launchPlayerFromVent(P) {
    const L = G.level;
    if (!L || !P.onGround || P !== G.player || G.state !== 'play' || G.phase !== 'play' || (P.state !== 'normal' && P.state !== 'hurt'))
        return;
    const pad = ventUnder(L, P);
    if (!pad)
        return;
    P.vy = P.state === 'normal' && btn('jump') ? VENT_HELD : VENT_PLAIN;
    P.dashJump = P.dashT > 0;
    P.onGround = false;
    P.ventLaunch = true;
    pad.launchAt = G.t;
    SFX(ventCue(pad));
    spawnFx('dust', cx(P), pad.rect[1] - 2);
}
// 0..VENT_COMPRESS-1 while the pad squashes after a launch, otherwise -1. Reads only; drawing never advances it.
function ventCompress(g) {
    const d = g.launchAt === undefined ? -1 : G.t - g.launchAt;
    return d >= 0 && d < VENT_COMPRESS ? d : -1;
}
function moveWorldForce(P, dx) {
    const hit = moveX(P, dx);
    if (hit) {
        P.dashT = 0;
        P.airDashT = 0;
    }
    return hit;
}
// ---- Gravity well (kind 'physics', skin 'wheel' or 'flux') ----
// While a well is active and Giga's centre point (x + 7, y + 13) is within `r` of its hub she is shifted `pull` px toward the hub
// through ordinary collision (after her own move, like a force-zone push), and `grav` px/tick² is added to her vertical speed toward
// it. The upward part follows the updraft rules (it stops at FORCE_RISE_CAP and clears onGround); the downward part never takes her past
// her fall cap (the zone's `maxFall` inside a physics zone, MAXFALL otherwise). Wheels sum when their circles overlap. Air dash ignores
// them. Enemies, items and shots never ask. A step never carries her past the hub (that matters only within `pull` px of it).
function applyWorldWheels(P) {
    if (P.airDashT > 0)
        return;
    for (const g of G.level.gimmicks || []) {
        if (!worldIsWell(g) || g.state !== 'active' || !g.hub)
            continue;
        const dx = g.hub[0] - (P.x + 7), dy = g.hub[1] - (P.y + 13), d = Math.hypot(dx, dy);
        if (d > g.r || d < 0.01)
            continue;
        const pull = g.pull === undefined ? WHEEL_PULL : g.pull, grav = g.grav === undefined ? WHEEL_GRAV : g.grav;
        if (pull)
            moveWorldForce(P, Math.min(pull, d) * dx / d);
        const gy = grav * dy / d;
        if (gy < 0) {
            if (P.vy > FORCE_RISE_CAP) {
                P.vy = Math.max(P.vy + gy, FORCE_RISE_CAP);
                if (P.vy < 0)
                    P.onGround = false;
            }
        }
        else if (gy > 0) {
            const zone = worldPhysics(P), cap = zone ? zone.maxFall : MAXFALL;
            P.vy = Math.min(P.vy + gy, Math.max(P.vy, cap));
        }
    }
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
    applyWorldWheels(P);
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
