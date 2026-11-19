'use strict';
// ---------- Tilesets, parallax backgrounds, stage maps, tile collision ----------
function srng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}
const T_EMPTY = 0, T_SOLID = 1, T_ALT = 2, T_SPIKE = 3, T_SPIKED = 4, T_LAVA = 5, T_ICE = 6, T_DOOR = 7;
const TILE_CHARS = { '#': 1, '=': 2, '^': 3, 'v': 4, '~': 5, 'i': 6, 'D': 7 };
// ----- spike tiles (16x16) -----
function spikes(p, base, tip, dark, down) {
    const lt = shade(base, 1.35), dk = shade(base, 0.7), Y = (y) => down ? 15 - y : y;
    for (let i = 0; i < 4; i++)
        for (let y = 1; y < 12; y++) {
            const w = y < 4 ? 1 : y < 8 ? 2 : 3, x = i * 4 + (w === 3 ? 0 : 1);
            p.hl(x, Y(y), w, base);
            p.px(x, Y(y), y === 1 ? tip : lt);
            if (w > 1)
                p.px(x + w - 1, Y(y), dk);
        }
    for (let y = 12; y < 16; y++)
        p.hl(0, Y(y), 16, y === 12 ? lt : y === 13 ? base : y === 14 ? dk : dark);
    for (let x = 2; x < 16; x += 8)
        p.px(x, Y(13), tip);
}
// ----- terrain texturing (per world pixel, so patterns span tile boundaries) -----
const hash2 = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// running-bond blocks with bevels, speckle, per-block tone and optional cracks
function blockPx(x, y, o) {
    const ch = o.ch, bw = o.bw, row = Math.floor(y / ch), by = y - row * ch;
    const off = (row * o.step) % bw, bid = Math.floor((x + off) / bw), bx = x + off - bid * bw;
    const h = hash2(bid * 7 + 3, row * 13 + 1);
    if (by === ch - 1 || bx === bw - 1)
        return o.mortar;
    if (by === 0 || bx === 0)
        return o.light;
    if (by === ch - 2 || bx === bw - 2)
        return o.dark;
    if (o.crack && h < o.crackP) {
        // short jagged crack: walks right from a random start, stepping up/down
        const x0 = 2 + Math.floor(h / o.crackP * (bw - 10));
        if (bx >= x0 && bx < x0 + 6) {
            let cy = 2 + Math.floor(hash2(bid, row) * (ch - 4));
            for (let k = x0 + 1; k <= bx; k++)
                cy += hash2(k + bid * 31, row) < 0.5 ? (cy > 1 ? -1 : 1) : (cy < ch - 3 ? 1 : 0);
            if (by === cy)
                return o.crack2 && (bx + row) % 3 === 0 ? o.crack2 : o.crack;
        }
    }
    const n = hash2(x, y);
    if (n < 0.07)
        return o.speck1;
    if (n > 0.94)
        return o.speck2;
    return h > 0.78 && o.tone ? o.tone : o.base;
}
// 32px machine panels: bevelled seams, corner bolts, vents, glowing traces and indicator lights
function panelPx(x, y, o) {
    const s = 32, px = x & 31, py = y & 31, h = hash2(x >> 5, y >> 5);
    if (px === 31 || py === 31)
        return o.seam;
    if (px === 0 || py === 0)
        return o.light;
    if (px === 30 || py === 30)
        return o.dark;
    if ((px === 3 || px === 27) && (py === 3 || py === 27))
        return o.bolt;
    if ((px === 4 || px === 28) && (py === 4 || py === 28))
        return o.dark;
    if (h < 0.28 && px >= 7 && px <= 24 && py >= 10 && py <= 21)
        return py % 3 === 0 ? o.vent : py % 3 === 1 ? o.dark : o.base;
    if (h >= 0.28 && h < 0.56) {
        const ty = 8 + Math.floor(hash2(x >> 5, (y >> 5) + 9) * 12), tx = 10 + Math.floor(h * 40) % 14;
        // circuit trace: enters from the left seam, turns down to the bottom seam, with a solder node at the bend
        if (Math.abs(px - tx) <= 1 && Math.abs(py - ty) <= 1)
            return px === tx && py === ty ? '#ffffff' : o.trace;
        const onH = py === ty && px >= 1 && px <= tx, onV = px === tx && py >= ty && py <= 30;
        if (onH || onV)
            return o.trace;
        if ((Math.abs(py - ty) === 1 && px >= 1 && px <= tx + 1) || (Math.abs(px - tx) === 1 && py >= ty - 1 && py <= 30))
            return o.traceD;
    }
    if (h > 0.84 && px >= 22 && px <= 25 && py >= 5 && py <= 6)
        return o.lamp;
    const n = hash2(x, y);
    return n < 0.05 ? o.speck : o.base;
}
const blockOf = (o) => (x, y) => blockPx(x, y, o);
const panelOf = (o) => (x, y) => panelPx(x, y, o);
// ----- background helpers (layers are 512px wide and wrap horizontally) -----
// filled ellipse; d = 1 solid, 0.5 checker dither, 0.25 sparse dither
function bgEll(p, cx, cy, rx, ry, col, d = 1, w = 512) {
    p.g.fillStyle = col;
    for (const ox of [0, -w, w]) {
        if (cx + ox + rx < 0 || cx + ox - rx > w)
            continue;
        for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
            const t = (y - cy) / ry, hw = rx * Math.sqrt(Math.max(0, 1 - t * t));
            for (let x = Math.round(cx + ox - hw); x <= Math.round(cx + ox + hw); x++) {
                if (d === 0.5 && ((x + y) & 1))
                    continue;
                if (d === 0.25 && ((x & 1) || (y & 1)))
                    continue;
                p.g.fillRect(x, y, 1, 1);
            }
        }
    }
}
// cloud = cluster of ellipses with a lit top and darker underside
function bgCloud(p, cx, cy, sz, cols, R) {
    const parts = Array.from({ length: 5 }, (_, i) => [cx + (i - 2) * sz * 0.8 + (R() - 0.5) * sz * 0.5, cy + (R() - 0.5) * sz * 0.3, sz * (0.7 + R() * 0.5)]);
    for (const [x, y, r] of parts)
        bgEll(p, x, y + r * 0.25, r, r * 0.45, cols[0]);
    for (const [x, y, r] of parts)
        bgEll(p, x, y, r * 0.95, r * 0.42, cols[1]);
    for (const [x, y, r] of parts)
        bgEll(p, x - r * 0.15, y - r * 0.12, r * 0.7, r * 0.26, cols[2], 0.5);
}
const THEMES = {
    city: {
        sky: HIGHWAY_SKY,
        spike: ['#b8c0d0', '#ffffff', '#3a3e50'],
        spikeArt: highwaySpikes,
        // Precast concrete, asphalt road and galvanised gantry trusses live in stage-art.ts.
        terrain: { wall: highwayWall, top: highwayTop, alt: highwayAlt, openAlt: true },
        // Dusk skyline, ruined blocks and the broken viaduct live in stage-art.ts.
        far: (p, w, h) => highwayFar(p, w, h),
        mid: (p, w, h) => highwayMid(p, w, h),
    },
    fire: {
        sky: FOUNDRY_SKY,
        spike: ['#8a4030', '#ffb040', '#2a0e08'],
        spikeArt: foundrySpikes,
        // Gunmetal plating and brass girders live in stage-art.ts.
        terrain: { wall: foundryWall, top: foundryTop, alt: foundryAlt, openAlt: true },
        // Foundry skyline and plant structures live in stage-art.ts.
        far: (p, w, h) => foundryFar(p, w, h),
        mid: (p, w, h) => foundryMid(p, w, h),
    },
    ice: {
        sky: GLACIER_SKY,
        spike: ['#90d0f8', '#ffffff', '#1a4478'],
        spikeArt: glacierSpikes,
        // Glacial ice blocks, packed snow, clear sheet ice and steel trusses live in stage-art.ts.
        terrain: { wall: glacierWall, top: glacierTop, ice: glacierIce, alt: glacierAlt, openAlt: true },
        // Aurora, mountain ranges, seracs and the research station live in stage-art.ts.
        far: (p, w, h) => glacierFar(p, w, h),
        mid: (p, w, h) => glacierMid(p, w, h),
    },
    elec: {
        sky: STORM_SKY,
        spike: ['#6a7488', '#fff060', '#12161c'],
        // Charged electrode prongs on a busbar rail (stage-art.ts).
        spikeArt: stormSpikes,
        // Switchgear-green plating, a grating deck and zinc trusses live in stage-art.ts.
        terrain: { wall: stormWall, top: stormTop, alt: stormAlt, openAlt: true },
        // Thunderheads, the transmission line, the reactor complex and the substation yard live in stage-art.ts.
        far: (p, w, h) => stormFar(p, w, h),
        mid: (p, w, h) => stormMid(p, w, h),
    },
    fortress: {
        sky: ZENITH_SKY,
        spike: ['#a0a0c0', '#ffffff', '#1c1030'],
        spikeArt: citadelSpikes,
        terrain: {
            wall: zenithMaterialPx, top: zenithDeckPx, alt: zenithGirderPx, openAlt: true,
        },
        // 304 px strips: the escalade stages scroll them vertically (see drawBackground).
        bgH: 304, far: (p, w, h) => zenithFar(p, h), mid: (p, w, h) => zenithMid(p, h),
    },
};
function buildTheme(name) {
    const th = THEMES[name];
    if (th.built)
        return th;
    if (name === 'wind') {
        loadWindArt();
        buildWindNearFrames();
        th.nearC = windNearFrames[0];
        th.nearFrames = windNearFrames;
    }
    th.tiles = {
        spike: paint(16, 16, p => th.spikeArt ? th.spikeArt(p, false) : spikes(p, ...th.spike), null),
        spikeD: paint(16, 16, p => th.spikeArt ? th.spikeArt(p, true) : spikes(p, ...th.spike, true), null),
    };
    th.skyC = name === 'wind' ? windSkyCanvas() : name === 'fortress' ? zenithSkyCanvas() : paint(W, H, p => bandFill(p.g, th.sky, 0, H, W), null);
    const bgH = th.bgH ?? H;
    th.farC = paint(512, bgH, p => th.far(p, 512, bgH, srng(name.length * 977 + 1)), null);
    th.midC = paint(512, bgH, p => th.mid(p, 512, bgH, srng(name.length * 131 + 7)), null);
    th.built = true;
    return th;
}
// ---------- Stage maps (14 rows per chunk; chunks concatenated left→right) ----------
const E10 = '..........';
const BOSS_ROOM = [
    '################', '################',
    '#..............#', '#..............#', '#..............#', '#..............#', '#..............#', '#..............#',
    'D..............#', 'D..............#', 'D..........B...#',
    '################', '################', '################',
];
const col = (n) => '.'.repeat(n);
const flat = (w, row10, extra = {}) => Array.from({ length: 14 }, (_, y) => y >= 11 ? '#'.repeat(w) : y === 10 ? row10.padEnd(w, '.') : (extra[y] || '').padEnd(w, '.'));
const DOOR_APPROACH = (a, b) => [
    '....' + col(10) + '######', '....' + col(10) + '######', '....' + col(10) + '######', '####' + col(10) + '######',
    '####' + col(10) + '######', '####' + col(10) + '######', '####' + col(10) + '######', '####' + col(10) + '######',
    '####' + col(16), '####' + (a || '').padEnd(16, '.'), '####' + (b || '').padEnd(16, '.'),
    '####################', '####################', '####################',
];
function authoredGrid(width, height) { return Array.from({ length: height }, () => Array(width).fill('.')); }
function stampRects(grid, rects) {
    for (const [x, y, w, h, tile] of rects)
        for (let yy = y; yy < y + h; yy++)
            for (let xx = x; xx < x + w; xx++)
                grid[yy][xx] = tile;
}
function stampMarkers(grid, markers) { for (const [x, y, key] of markers)
    grid[y][x] = key; }
function copyChunk(grid, chunk, x0, y0 = 0) {
    for (let y = 0; y < chunk.length; y++)
        for (let x = 0; x < chunk[y].length; x++)
            if (chunk[y][x] !== '.')
                grid[y0 + y][x0 + x] = chunk[y][x];
}
// Magma Foundry is carved from a solid 304x28 mass. Rectangles are global
// tiles [col,row,w,h,char], applied in order; markers are stamped last.
// Floors: roof/bridge row 11 (y176), interior floor row 25 (y400), press line row 23 (y368).
const foundryRects = [
    [0, 0, 304, 28, '#'], // foundry mass; every room below is carved out of it
    // 1 Roof Intake (cols 0..39): open sky over the floor-11 roof
    [0, 0, 40, 11, '.'],
    [9, 9, 2, 2, '='], // crate hop
    [30, 9, 4, 2, '#'], // vent housing (32px step)
    // 2 Drop Shaft (cols 40..51): safe fall from the roof edge to floor 25
    [40, 0, 12, 25, '.'],
    [40, 16, 4, 1, '='], // first landing under the roof edge
    [47, 20, 5, 1, '='], // second landing
    // Heart cellar under the roof, entered by turning back at the shaft foot
    [38, 22, 2, 3, '.'], // low doorway in the shaft wall
    [4, 17, 34, 8, '.'], // cellar hall, floor 25
    [18, 25, 6, 1, '.'], // 96px slag pit (walk jump falls short; dash jump clears)
    [18, 26, 6, 2, '~'],
    // 3 Ladle Floor (cols 52..115): interior, ceiling y272
    [52, 17, 64, 8, '.'],
    [74, 25, 3, 1, '.'], // first lava hop (48px)
    [74, 26, 3, 2, '~'],
    [82, 25, 24, 1, '.'], // ladle lake, two carriers via island 91..94
    [82, 26, 24, 2, '~'],
    [91, 25, 4, 3, '#'],
    // 4 Press Line (cols 116..167): floor row 23, crushers from the y272 ceiling
    [116, 17, 52, 6, '.'],
    [133, 21, 4, 2, '#'], // refuge block between the belts
    [134, 9, 2, 8, '.'], // chimney above the refuge (wall-kick climb)
    [136, 17, 1, 2, '#'], // hood: the chimney's right wall reaches down toward the refuge
    [127, 4, 15, 5, '.'], // hidden service room, floor row 9
    // 5 Furnace Hall (cols 168..191): two chained lifts climb floor 25 -> 13 -> 11
    [168, 5, 24, 20, '.'],
    [174, 19, 5, 1, '='], // ledge between lifts (y304)
    [182, 13, 6, 1, '='], // upper ledge (y208)
    [188, 11, 4, 14, '#'], // exit step to floor 11
    // 6 Slag Bridge (cols 192..287) and approach (288..303): outdoor, floor 11 over a lava gorge
    [192, 0, 112, 11, '.'],
    [200, 11, 3, 15, '.'], [200, 26, 3, 2, '~'], // gap 1
    [227, 11, 3, 15, '.'], [227, 26, 3, 2, '~'], // gap 2 at the end of the forward belt
    [233, 9, 5, 2, '#'], // turret block: land on its west end...
    [237, 8, 1, 1, '#'], // ...and shoot the turret on its one-step perch
    [242, 11, 8, 15, '.'], [242, 26, 8, 2, '~'], // carrier gorge
    [253, 3, 10, 2, '#'], // press gantry
    [266, 11, 3, 15, '.'], [266, 26, 3, 2, '~'], // gap 4
    [279, 9, 4, 2, '#'], // last rise
];
const foundryMarkers = [
    [2, 10, '@'], [13, 10, 'w'], [25, 10, 'h'], [32, 8, 'e'], // roof
    [47, 11, 'f'], [41, 15, 'p'], [53, 24, 'C'], // shaft
    [30, 24, 'h'], [6, 24, 'E'], // cellar
    [70, 24, 'w'], [100, 20, 'f'], [108, 24, 'e'], [112, 24, 'C'], // ladle floor
    [135, 20, 'p'], [152, 22, 'h'], [162, 22, 'w'], [139, 8, 'E'], // press line / service room
    [176, 9, 'f'], [184, 24, 'w'], [187, 12, 'w'], // furnace hall
    [193, 10, 'C'], [197, 10, 'e'], // bridge checkpoint
    [207, 10, 'h'], [237, 7, 't'], [240, 10, 'r'], [246, 6, 'f'], [264, 10, 'r'], [276, 10, 'w'],
    [295, 10, 'E'], [298, 10, 'P'],
    [60, 24, 'c'], [198, 10, 's'], [290, 10, 'J'], // expanded roster: ladle Crawler, bridge Shellguard, gate Juggernaut
];
function foundryVerticalChunks() {
    const grid = authoredGrid(320, 28);
    stampRects(grid, foundryRects);
    stampMarkers(grid, foundryMarkers);
    stampRects(grid, [[304, 14, 16, 14, '#']]);
    for (let y = 0; y < BOSS_ROOM.length; y++)
        for (let x = 0; x < 16; x++)
            grid[y][304 + x] = BOSS_ROOM[y][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 28 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
// Highway Ruins is a 320x28 map in two layers: the elevated deck (row 11, y176) and
// the street underneath (row 23, y368). Global tile rects [col,row,w,h,char] apply in
// order on an empty sky; crumbling slabs and the cracked block are metadata cells.
const highwayRects = [
    [0, 11, 40, 17, '#'], // on-ramp embankment
    [40, 23, 264, 5, '#'], // street
    [40, 11, 112, 2, '#'], // elevated deck over the underpass
    [165, 11, 139, 17, '#'], // finale embankment
    // 1 Deck intro (cols 0..61)
    [20, 9, 2, 2, '='], // crate hop
    [26, 11, 3, 2, '.'], // pothole under the first slab (32px deep, dry)
    [48, 13, 4, 10, '#'], // service pier
    [49, 15, 3, 3, '.'], // alcove in the pier's east face (secret)
    [52, 11, 2, 2, '.'], // open deck joint beside the pier
    [62, 11, 12, 2, '.'], // give-way slabs
    [74, 0, 3, 11, '#'], // collapsed upper deck blocks the road
    [100, 11, 2, 2, '.'], [120, 11, 2, 2, '.'], // slabs on the cut-off deck (drop to the underpass)
    // 2 Underpass (cols 62..151), street row 23
    [92, 18, 14, 5, '#'], // fallen deck section, reached by ride lift
    [110, 21, 2, 2, '='], // crate before the ruin
    [114, 19, 6, 4, '#'], // ruin...
    [115, 21, 3, 2, '.'], // ...with a cache room
    [114, 21, 1, 2, '.'], // cracked wall cells (material)
    [124, 23, 3, 5, '.'], // sinkhole (walking jump)
    [130, 21, 4, 2, '#'], // Roller refuge
    [146, 23, 6, 5, '.'], // sinkhole under three slabs
    // 3 Climb (cols 152..164): ride lift and two crumbling steps, open sky
    [165, 13, 6, 10, '.'], // recess under the deck lip: the face cannot be wall-kicked from the street
    // 4 Finale (cols 165..303), deck on the embankment
    [182, 11, 3, 1, '.'], [182, 12, 3, 1, '^'], // rebar crater
    [188, 4, 8, 1, '='], // sign gantry
    [200, 11, 6, 1, '.'], [200, 12, 6, 1, '^'], // rebar crater under slabs
    [220, 10, 2, 1, '#'], // turret perch
    [228, 11, 2, 1, '.'], [228, 12, 2, 2, '.'], // slab patch over a shaft...
    [228, 14, 7, 2, '.'], [228, 14, 1, 2, '='], // ...into a service room below the view, crate to climb out
    [252, 4, 10, 1, '='], // second gantry
    [254, 11, 6, 1, '.'], [254, 12, 6, 1, '^'], // rebar crater under slabs and debris
    [276, 9, 4, 2, '#'], // last rise
];
const highwayMarkers = [
    [2, 10, '@'], [14, 10, 'w'], [27, 10, 'e'], [34, 10, 'h'], [44, 6, 'f'], [50, 17, 'L'],
    [76, 22, 'C'], [84, 22, 'w'], [100, 17, 'h'], [116, 22, 'E'], [128, 17, 'f'], [142, 22, 'r'],
    [152, 22, 'e'], [154, 22, 'C'],
    [178, 10, 'w'], [190, 5, 'I'], [193, 5, 'I'], [210, 10, 'C'], [213, 10, 'e'], [221, 9, 't'],
    [233, 15, 'L'], [78, 10, 'L'], [112, 10, 'w'], [150, 10, 'e'], [240, 10, 'h'], [246, 6, 'f'], [257, 5, 'I'], [270, 10, 'w'],
    [294, 10, 'E'], [298, 10, 'P'],
    // Expanded roster: Bomber over the deck, Shellguard under the give-way, Gnats in the underpass, Crawler on the
    // finale deck, Lancer guarding the gate.
    [40, 7, 'b'], [72, 22, 's'], [134, 18, 'g'], [138, 16, 'g'], [176, 10, 'c'], [292, 10, 'l'],
];
// Air cells painted as solid ground: the service room stays hidden until its slabs fall.
// The crate inside (col 228) keeps its girder art with ground behind its open gaps.
const highwayHiddenCells = [[228, 12, 2, 2, '.'], [228, 14, 7, 2, '.']];
function highwayChunks() {
    const grid = authoredGrid(320, 28);
    stampRects(grid, highwayRects);
    stampMarkers(grid, highwayMarkers);
    stampRects(grid, [[304, 14, 16, 14, '#']]);
    for (let y = 0; y < BOSS_ROOM.length; y++)
        for (let x = 0; x < 16; x++)
            grid[y][304 + x] = BOSS_ROOM[y][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 28 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
const highwayGimmicks = [
    { id: 'highway-pothole', kind: 'collapse', rect: [416, 176, 48, 16] },
    { id: 'highway-giveway-1', kind: 'collapse', rect: [992, 176, 64, 32] },
    { id: 'highway-giveway-2', kind: 'collapse', rect: [1056, 176, 64, 32] },
    { id: 'highway-giveway-3', kind: 'collapse', rect: [1120, 176, 64, 32] },
    { id: 'highway-cutoff-slab-1', kind: 'collapse', rect: [1600, 176, 32, 32] },
    { id: 'highway-cutoff-slab-2', kind: 'collapse', rect: [1920, 176, 32, 32] },
    { id: 'highway-ramp-lift', kind: 'platform', mode: 'ride', centerX0: 1456, topY0: 368, centerX1: 1456, topY1: 288, width: 32, height: 8 },
    { id: 'highway-sinkhole-slab-1', kind: 'collapse', rect: [2336, 368, 32, 16] },
    { id: 'highway-sinkhole-slab-2', kind: 'collapse', rect: [2368, 368, 32, 16] },
    { id: 'highway-sinkhole-slab-3', kind: 'collapse', rect: [2400, 368, 32, 16] },
    { id: 'highway-climb-lift', kind: 'platform', mode: 'ride', centerX0: 2512, topY0: 368, centerX1: 2512, topY1: 272, width: 32, height: 8 },
    { id: 'highway-climb-step-1', kind: 'collapse', rect: [2544, 240, 32, 16], shake: 36 },
    { id: 'highway-climb-step-2', kind: 'collapse', rect: [2592, 208, 32, 16], shake: 36 },
    { id: 'highway-crater-slab-1', kind: 'collapse', rect: [3200, 176, 32, 16] },
    { id: 'highway-crater-slab-2', kind: 'collapse', rect: [3232, 176, 32, 16] },
    { id: 'highway-crater-slab-3', kind: 'collapse', rect: [3264, 176, 32, 16] },
    // One tile each: a walker crosses before they fall, and the hole they leave stays open.
    { id: 'highway-service-slab-1', kind: 'collapse', rect: [3648, 176, 16, 16], respawn: false },
    { id: 'highway-service-slab-2', kind: 'collapse', rect: [3664, 176, 16, 16], respawn: false },
    { id: 'highway-gantry-slab-1', kind: 'collapse', rect: [4064, 176, 32, 16] },
    { id: 'highway-gantry-slab-2', kind: 'collapse', rect: [4096, 176, 32, 16] },
    { id: 'highway-gantry-slab-3', kind: 'collapse', rect: [4128, 176, 32, 16] },
];
// Glacier Base descends through the ice: surface row 11 (y176), caves and ridge row 18 (y288),
// lake, plant floor and the Tortoise lair row 25 (y400). Carved from a solid 320x28 mass with
// global tile rects [col,row,w,h,char]; thin ice, ice plugs and floes are metadata.
const glacierRects = [
    [0, 0, 320, 28, '#'], // glacier mass
    // 1 Snowfield (cols 0..49): outdoor surface
    [0, 0, 64, 11, '.'],
    [16, 11, 8, 1, 'i'], // first ice sheet on flat ground
    [34, 9, 2, 2, '#'], // snow step
    [38, 7, 8, 4, '#'], // snow bank (64px) ...
    [38, 9, 1, 2, '.'], // ...ice block cell (material)...
    [39, 9, 2, 2, '.'], // ...sealing a supply niche
    // 2 Pond (cols 50..63): thin ice over a 32px dry dip with a capsule visible underneath
    [50, 11, 4, 2, '.'],
    // 3 Crevasse (cols 64..72): open drop from the surface to row 18
    [64, 0, 9, 18, '.'],
    // 4 Ice caves (cols 73..127), floor row 18, ceiling row 12
    [73, 13, 55, 5, '.'],
    [82, 13, 12, 1, '#'], // low gallery (icicles fall 48px)
    [95, 18, 3, 1, '.'], // ice hole into the grotto
    [98, 18, 8, 1, '.'], // thin ice floor cells (four 32px records)
    [94, 19, 16, 4, '.'], // grotto under the thin ice, floor row 23
    [95, 20, 1, 3, '#'], [96, 21, 2, 2, '#'], // steps back up through the hole
    [110, 21, 11, 2, '.'], // tank tunnel, hidden below the cave floor
    [116, 13, 10, 1, '#'], [116, 18, 10, 1, 'i'], // second low gallery over an ice floor
    // 5 Frozen lake (cols 128..199): cavern rows 8..24, shore row 25, bottomless chasm
    [128, 8, 72, 17, '.'],
    [144, 25, 36, 3, '.'],
    [154, 25, 4, 3, '#'], [166, 25, 4, 3, '#'], // islands
    [158, 8, 8, 13, '#'], // ice overhang above the thin bridge (64px headroom)
    [158, 14, 3, 2, '.'], // notch high in the overhang's west face, reached by wall kicks from the island
    [159, 13, 2, 1, '.'], // ice ceiling of the notch (material): only Blaze's rising arc reaches it
    [159, 11, 5, 2, '.'], [161, 13, 3, 1, '.'], // Heart room above the notch, floor row 14 (32px up)
    // 6 Refrigeration plant (cols 200..231): climb from row 25 to row 18
    [201, 10, 19, 15, '.'],
    [200, 22, 1, 3, '.'], // door from the shore
    [206, 23, 3, 2, '#'], [206, 23, 3, 1, 'i'], // iced step (feet 368)
    [214, 19, 2, 1, 'i'], // iced ledge (feet 304) after the thin step
    [217, 18, 3, 1, '#'], // exit lip over a recess: the east wall cannot be kicked to skip the climb
    [220, 14, 12, 4, '.'], // exit tunnel
    [226, 17, 1, 1, '#'], // turret perch
    // 7 Ridge (cols 232..287): outdoor, floor row 18
    [232, 0, 56, 18, '.'],
    [240, 18, 6, 1, '.'], [240, 19, 6, 1, '^'], // thin ice over ice spikes...
    [239, 8, 8, 2, '#'], // ...under a serac with icicles; an extra life on top
    [255, 17, 1, 1, '#'], // turret perch
    [262, 18, 8, 1, '.'], [262, 19, 8, 1, '^'], // floe over ice spikes
    [264, 9, 4, 2, '#'], // serac over the floe path
    // 8 Lair (cols 288..303): shaft down to row 25, approach to the shutter
    [288, 0, 4, 25, '.'],
    [292, 22, 12, 3, '.'],
];
const glacierMarkers = [
    [2, 10, '@'], [12, 10, 'w'], [28, 10, 'h'], [40, 10, 'P'], [47, 6, 'f'], [51, 12, 'e'], // snowfield, pond
    [67, 17, 'C'], // crevasse
    [79, 13, 'I'], [76, 17, 'w'], [84, 14, 'I'], [88, 14, 'I'], [92, 14, 'I'], // caves
    [104, 15, 'f'], [113, 17, 'w'], [118, 14, 'I'], [121, 14, 'I'], [124, 14, 'I'],
    [138, 24, 'C'], [158, 15, 'p'], [160, 21, 'I'], [163, 21, 'I'], [174, 20, 'f'], [190, 24, 'w'], [195, 24, 'e'], // lake
    [202, 24, 'C'], [211, 14, 'f'], [226, 16, 't'], // plant
    [236, 17, 'w'], [243, 7, 'L'], [241, 10, 'I'], [244, 10, 'I'], [250, 17, 'h'], [255, 16, 't'], [265, 11, 'I'], [278, 17, 'w'],
    [296, 24, 'E'], [299, 24, 'P'],
    [52, 6, 'H'], [192, 24, 'l'], [206, 20, 'g'], [209, 21, 'g'], // expanded roster: pond Carrier, shore Lancer, plant Gnats
];
// The arena sits at the bottom of the map: door rows 22..24, floor row 25.
function glacierChunks() {
    const grid = authoredGrid(320, 28);
    stampRects(grid, glacierRects);
    stampMarkers(grid, glacierMarkers);
    for (let y = 14; y < 28; y++)
        for (let x = 0; x < 16; x++)
            grid[y][304 + x] = BOSS_ROOM[y - 14][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 28 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
// Thin ice shakes for 40 ticks: a walking Giga crosses 32px records safely, while a 64px pond
// sheet always drops her. Floes chain like the Foundry carriers; waiting is always on solid ice.
const thinIce = (id, col, row, cols = 2) => ({ id, kind: 'collapse', rect: [col * 16, row * 16, cols * 16, 16], shake: 40 });
const glacierGimmicks = [
    thinIce('glacier-pond', 50, 11, 4),
    thinIce('glacier-cave-ice-1', 98, 18), thinIce('glacier-cave-ice-2', 100, 18),
    thinIce('glacier-cave-ice-3', 102, 18), thinIce('glacier-cave-ice-4', 104, 18),
    { id: 'glacier-lake-floe-1', kind: 'platform', centerX0: 2320, topY0: 400, centerX1: 2448, topY1: 400, width: 32, height: 8, delay: 0 },
    thinIce('glacier-bridge-1', 158, 25), thinIce('glacier-bridge-2', 160, 25),
    thinIce('glacier-bridge-3', 162, 25), thinIce('glacier-bridge-4', 164, 25),
    { id: 'glacier-lake-floe-2', kind: 'platform', centerX0: 2736, topY0: 400, centerX1: 2864, topY1: 400, width: 32, height: 8, delay: 0 },
    thinIce('glacier-plant-step', 210, 21, 3),
    thinIce('glacier-serac-ice-1', 240, 18), thinIce('glacier-serac-ice-2', 242, 18), thinIce('glacier-serac-ice-3', 244, 18),
    { id: 'glacier-ridge-floe', kind: 'platform', centerX0: 4208, topY0: 288, centerX1: 4304, topY1: 288, width: 32, height: 8, delay: 0 },
];
// Storm Reactor follows the low-high-low route in docs/plans/campaign-redesign/stages/
// 04-storm-reactor-redesign.md; rectangles and markers mirror its tables in order.
const stormRects = [
    [0, 0, 320, 28, '#'],
    [0, 0, 47, 25, '.'], [9, 23, 2, 2, '='], [19, 23, 4, 2, '#'], [27, 19, 4, 1, '='], // yard, crate, transformer, shelf
    [47, 21, 2, 4, '.'], [49, 18, 31, 7, '.'], // facade doorway, switch corridor
    [59, 14, 2, 4, '.'], [55, 11, 6, 3, '.'], // battery shaft and room (shaft at its east end)
    [80, 7, 32, 18, '.'], [84, 23, 2, 2, '='], [100, 15, 12, 2, '#'], // pulse hall, crate step, exit lip
    [112, 9, 44, 6, '.'], [122, 15, 12, 1, '.'], [122, 16, 12, 1, '^'], // relay gallery and trench
    [136, 14, 1, 1, '#'], [138, 12, 5, 3, '#'], [139, 13, 3, 2, '.'], [138, 13, 1, 2, '.'], // cabinet step, relay cabinet, cache, seal cells
    [144, 14, 1, 1, '#'], [153, 14, 3, 1, '#'], // turret perch, stair 1
    [156, 0, 84, 11, '.'], [156, 11, 4, 2, '.'], [156, 13, 4, 2, '#'], // storm roof sky, stair 2
    [176, 11, 12, 1, '.'], [176, 12, 12, 1, '^'], // rolling-bridge trench
    [199, 11, 2, 6, '.'], [177, 17, 24, 8, '.'], [177, 25, 20, 1, '^'], [177, 21, 4, 1, '='], // cooling well and vault
    [203, 2, 3, 1, '='], [209, 2, 3, 1, '='], [217, 10, 1, 1, '#'], // rod crossbars, roof turret perch
    [224, 11, 12, 1, '.'], [224, 12, 12, 1, '^'], // carrier trench
    [240, 0, 8, 25, '.'], [248, 18, 56, 7, '.'], // core elevator shaft, capacitor bank
    [256, 25, 20, 1, '.'], [256, 26, 20, 1, '^'], // capacitor pit
];
const stormMarkers = [
    [2, 24, '@'], [14, 24, 'w'], [29, 18, 'e'], [36, 24, 'r'], // yard
    [57, 24, 'p'], [57, 13, 'P'], [55, 13, 'L'], [77, 20, 'f'], // corridor, battery room
    [80, 24, 'C'], [103, 14, 'e'], // hall
    [118, 14, 'w'], [140, 14, 'P'], [141, 11, 'e'], [142, 10, 'f'], [144, 13, 't'], // gallery
    [161, 10, 'C'], [165, 10, 'p'], [171, 10, 'h'], [193, 6, 'f'], [217, 9, 't'], [220, 10, 'e'], [229, 5, 'f'], // roof
    [244, 14, 'f'], [250, 24, 'C'], [253, 24, 'w'], [292, 24, 'E'], [296, 24, 'P'], // core, approach
    [315, 24, 'B'],
    [42, 21, 'b'], [168, 10, 's'], [282, 20, 'H'], [288, 24, 'c'], // expanded roster
];
function stormChunks() {
    const grid = authoredGrid(320, 28);
    stampRects(grid, stormRects);
    stampMarkers(grid, stormMarkers);
    for (let y = 14; y < 28; y++)
        for (let x = 0; x < 16; x++)
            grid[y][304 + x] = BOSS_ROOM[y - 14][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 28 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
const pulseLine = (id, period, blocks) => ({
    id, kind: 'pulse', period, skin: 'energy',
    cells: blocks.flatMap(([col, row, w, windows]) => Array.from({ length: w }, (_, i) => ({ rect: [col + i, row, 1, 1], windows }))),
});
// Arc beams: the plan gives the active window start; warning is the 45 ticks before it.
const stormArc = (id, rect, period, activeAt, pushDir) => ({ id, kind: 'strike', rect, period, warning: 45, active: 30, phaseOffset: ((45 - activeAt) % period + period) % period, ...(pushDir ? { pushDir } : {}) });
const stormGimmicks = [
    pulseLine('reactor-yard', 120, [[24, 21, 2, [[0, 70]]]]),
    { id: 'reactor-battery-lift', kind: 'platform', mode: 'ride', centerX0: 960, topY0: 400, centerX1: 960, topY1: 224, width: 32, height: 8, unpowered: true, travelTicks: 90 },
    stormArc('corr-arc-1', [868, 288, 8, 112], 150, 45),
    stormArc('corr-arc-2', [1076, 288, 8, 112], 150, 45),
    stormArc('corr-arc-3', [1156, 288, 8, 112], 150, 120),
    pulseLine('reactor-hall', 180, [[87, 21, 2, [[0, 90]]], [90, 19, 2, [[45, 135]]], [93, 17, 2, [[90, 180]]], [96, 15, 2, [[0, 45], [135, 180]]]]),
    pulseLine('reactor-gallery', 150, [[124, 15, 2, [[0, 75]]], [128, 15, 2, [[50, 125]]], [132, 15, 2, [[0, 25], [100, 150]]]]),
    stormArc('gal-arc-1', [2372, 144, 8, 96], 150, 45),
    stormArc('gal-arc-2', [2436, 144, 8, 96], 150, 120),
    pulseLine('reactor-roof-wave', 180, [0, 1, 2, 3, 4, 5].map(k => [176 + 2 * k, 11, 2, [[20 * k, 20 * k + 70]]])),
    pulseLine('reactor-vault', 240, [[194, 24, 2, [[0, 60]]], [190, 23, 2, [[0, 20], [40, 100], [200, 240]]], [186, 22, 2, [[80, 140], [160, 220]]], [182, 21, 2, [[120, 180]]]]),
    stormArc('rod-arc-1', [3268, 48, 8, 128], 150, 45),
    stormArc('rod-arc-2', [3364, 48, 8, 128], 150, 100),
    { id: 'reactor-roof-carrier', kind: 'platform', mode: 'shuttle', centerX0: 3600, topY0: 176, centerX1: 3760, topY1: 176, width: 32, height: 8, travelTicks: 100, dwellTicks: 45 },
    { id: 'reactor-core-elevator', kind: 'platform', mode: 'ride', centerX0: 3856, topY0: 176, centerX1: 3856, topY1: 400, width: 32, height: 8, travelTicks: 120 },
    pulseLine('reactor-core', 200, [[257, 25, 2, [[0, 70]]], [261, 25, 2, [[40, 110]]], [265, 25, 2, [[80, 150]]], [269, 25, 2, [[120, 190]]], [273, 25, 2, [[0, 30], [160, 200]]]]),
    stormArc('core-arc-1', [4188, 288, 8, 112], 200, 85, 1),
    stormArc('core-arc-2', [4316, 288, 8, 112], 200, 165, 1),
];
// Sky Turbine follows docs/plans/campaign-redesign/stages/05-sky-turbine-redesign.md: a 320x42 ascending
// map carved from a solid mass. Rectangles, markers and records mirror its tables in order.
const windRects = [
    [0, 0, 320, 42, '#'],
    [0, 0, 44, 39, '.'], [9, 37, 2, 2, '='], [26, 39, 6, 2, '.'], [44, 35, 2, 4, '.'], // Mooring Field, crate, gust dip, tower doorway
    [46, 26, 40, 13, '.'], [60, 18, 10, 8, '.'], [54, 32, 32, 7, '#'], // Intake Hall, stack, upper deck
    [64, 31, 2, 1, '#'], [67, 26, 3, 1, '='], [60, 23, 2, 1, '='], [86, 28, 2, 4, '.'], // intake vent, shelf, stack ledge, east doorway
    [88, 0, 52, 32, '.'], [88, 33, 52, 6, '.'], [92, 32, 2, 1, '.'], // Gust Gallery sky, terrace, return-lift opening
    [100, 32, 7, 1, '.'], [118, 32, 4, 1, '.'], [114, 16, 5, 1, '='], [132, 31, 1, 1, '#'], // G1 gap, G2 gap, fan roost, turret perch
    [140, 28, 2, 4, '.'], [142, 23, 7, 9, '.'], [149, 20, 25, 12, '.'], [149, 7, 20, 13, '.'], // core doorway, west bay, chamber, neck
    [169, 7, 7, 4, '.'], [161, 11, 8, 1, '#'], [155, 25, 6, 1, '='], [159, 24, 2, 1, '#'], // exit corridor, exit lip, girder L1, core vent
    [176, 0, 112, 18, '.'], [182, 18, 7, 1, '.'], [182, 19, 7, 1, '^'], // docks and crown sky, trench T1
    [194, 18, 2, 18, '.'], [196, 23, 26, 5, '.'], [203, 28, 3, 2, '.'], [210, 28, 3, 2, '.'], // Mooring Well, ballast tunnel, tunnel dips
    [199, 17, 1, 1, '#'], [201, 18, 12, 1, '.'], [201, 19, 12, 1, '^'], // dock turret perch, trench T2
    [217, 18, 4, 1, '.'], [217, 19, 4, 1, '^'], [228, 6, 5, 1, '='], // trench T3, kite island
    [249, 17, 2, 1, '#'], [252, 11, 6, 1, '='], [265, 11, 6, 1, '='], // crown vent, girders G1 and G2
    [245, 5, 26, 1, '='], [273, 5, 10, 1, '='], // crown top spans
    [288, 0, 16, 11, '.'], [283, 11, 21, 1, '#'], // approach sky and floor
];
const windMarkers = [
    [2, 38, '@'], [14, 38, 'w'], [28, 40, 'p'], [37, 38, 'h'], // Mooring Field
    [49, 38, 'w'], [68, 25, 'e'], [60, 22, 'p'], [72, 31, 'w'], [76, 28, 'f'], // Intake Hall
    [89, 31, 'C'], [110, 31, 'w'], [126, 27, 'f'], [132, 30, 't'], [136, 31, 'e'], [128, 38, 'p'], [115, 15, 'P'], [117, 15, 'L'], // Gust Gallery
    [143, 31, 'C'], [166, 26, 'f'], [172, 10, 'e'], // Turbine Core
    [178, 17, 'C'], [191, 13, 'f'], [194, 35, 'p'], [199, 16, 't'], [207, 13, 'f'], [214, 17, 'e'], [232, 17, 'r'], // Airship Docks
    [244, 17, 'C'], [253, 4, 'p'], [261, 8, 'f'], [261, 17, 'h'], // Crown
    [292, 10, 'E'], [296, 10, 'P'], // Approach
];
function windChunks() {
    const grid = authoredGrid(320, 42);
    stampRects(grid, windRects);
    stampMarkers(grid, windMarkers);
    for (let y = 0; y < 14; y++)
        for (let x = 0; x < 16; x++)
            grid[y][304 + x] = BOSS_ROOM[y][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 42 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
// Wind zones are authored in tiles; timed zones run the shared 180-tick cycle (warning 0-44, active 45-119, off 120-179).
const windZone = (id, [c, r, w, h], dir, opts = {}) => ({ id, kind: 'force', skin: 'wind', dir, rect: [c * 16, r * 16, w * 16, h * 16], delay: opts.delay || 0, ...(opts.always ? { always: true } : {}), ...(opts.unpowered ? { unpowered: true } : {}) });
const windVent = (id, col, row) => ({ id, kind: 'bounce', skin: 'vent', rect: [col * 16, row * 16, 32, 16] });
const E_ = [1, 0], W_ = [-1, 0], UP = [0, -1];
const windGimmicks = [
    windZone('mooring-breeze', [16, 34, 6, 5], E_, { always: true }),
    windZone('mooring-gust', [26, 33, 8, 6], E_),
    windZone('intake-updraft', [52, 30, 2, 9], UP, { always: true }),
    windVent('intake-vent', 64, 31),
    windZone('gallery-return', [92, 29, 2, 10], UP, { always: true }),
    windZone('gallery-gust', [100, 26, 9, 6], E_),
    windZone('gallery-fan', [112, 13, 2, 19], UP, { unpowered: true }),
    windZone('gallery-headwind', [115, 26, 8, 6], W_, { delay: 90 }),
    windZone('core-lift-1', [153, 24, 2, 8], UP),
    windVent('core-vent', 159, 24),
    windZone('core-lift-2', [159, 7, 2, 12], UP),
    windZone('dock-gust', [182, 12, 9, 6], E_),
    windZone('ballast-headwind', [198, 23, 20, 5], W_),
    windZone('dock-headwind', [215, 12, 7, 6], W_, { delay: 90 }),
    { id: 'dock-deck', kind: 'platform', mode: 'shuttle', skin: 'airship', centerX0: 3232, topY0: 288, centerX1: 3392, topY1: 288, width: 32, height: 8, travelTicks: 100, dwellTicks: 45, delay: 0 },
    windVent('crown-vent', 249, 17),
    windZone('crown-gust', [258, 6, 9, 5], E_),
    windZone('crown-lift', [271, 3, 2, 7], UP, { delay: 135 }),
    windZone('kite-gust', [233, 0, 14, 6], W_),
];
// Seismic Quarry follows docs/plans/campaign-redesign/stages/06-seismic-quarry-redesign.md: a 320x28 valley carved from a
// solid mass (rim, three benches, gully, open pit, mine, climb out up the far wall, far rim and arena at the top of the
// map). Rectangles, markers and records mirror its tables in order. Crumbling ledge cells, the cracked seal and hanging
// stones are metadata over air cells.
const quarryRects = [
    [0, 0, 320, 28, '#'],
    [0, 0, 42, 11, '.'], [9, 11, 4, 2, '.'], [20, 0, 12, 5, '#'], [30, 7, 2, 1, '='], // 1 Rim: sky, dip, crag, shelf
    [42, 0, 2, 25, '.'], [38, 23, 4, 2, '.'], [24, 19, 14, 6, '.'], [30, 16, 2, 3, '.'], [12, 14, 20, 2, '.'], // the Fault, drift, chamber, chimney, heart gallery
    [44, 0, 14, 14, '.'], [58, 0, 16, 17, '.'], [74, 0, 30, 19, '.'], [74, 19, 10, 1, '.'], [79, 19, 1, 1, '#'], // 2 Benches
    [84, 19, 12, 6, '.'], [84, 22, 1, 3, '#'], [85, 23, 1, 2, '#'], [96, 20, 6, 5, '.'], // gully, recovery steps, recess
    [104, 0, 24, 23, '.'], [115, 17, 3, 1, '='], // 3 Pit floor, ram A lip
    [128, 21, 50, 4, '.'], [164, 25, 14, 3, '.'], [146, 19, 18, 2, '.'], // 4 Mine drift, winze, cache headroom
    [149, 24, 1, 1, '='], [151, 22, 4, 3, '#'], [152, 23, 2, 2, '.'], [151, 23, 1, 2, '.'], // ore crate, bin, cache room, seal cells
    [178, 19, 18, 6, '.'], [187, 7, 9, 2, '.'], // 5 Ram gallery, lamp cave
    [196, 0, 10, 25, '.'], [206, 0, 16, 19, '.'], [206, 20, 6, 5, '.'], [222, 0, 11, 13, '.'], [222, 14, 6, 5, '.'], // 6 Deep Cut: floor, tier 1, recess, tier 2, recess
    [233, 0, 71, 11, '.'], [246, 0, 18, 5, '#'], [248, 11, 14, 1, '.'], [248, 12, 14, 1, '^'], // 7 Far rim, finale crag, crater A
    [243, 10, 1, 1, '#'], [272, 2, 2, 1, '='], [278, 11, 14, 1, '.'], [278, 12, 14, 1, '^'], // perch, gantry ledge, crater B
];
const quarryMarkers = [
    [2, 10, '@'], [10, 12, 'e'], [15, 10, 'w'], [30, 6, 'p'], [36, 10, 'h'], // Rim
    [51, 13, 'w'], [64, 12, 'f'], [68, 16, 'h'], [79, 18, 't'], [99, 24, 'e'], // Benches, gully recess
    [106, 22, 'C'], [116, 16, 'p'], [122, 16, 'f'], // Pit floor
    [147, 24, 'w'], [152, 24, 'P'], [153, 21, 'e'], [157, 24, 'h'], // Mine
    [180, 24, 'C'], [183, 24, 'e'], // Ram gallery
    [209, 24, 'e'], [215, 18, 'h'], [217, 12, 'f'], [225, 18, 'p'], // Deep Cut
    [236, 10, 'C'], [240, 10, 'w'], [243, 9, 't'], [273, 1, 'L'], [285, 6, 'f'], [295, 10, 'E'], [299, 10, 'P'], // Far rim, approach
];
function quarryChunks() {
    const grid = authoredGrid(320, 28);
    stampRects(grid, quarryRects);
    stampMarkers(grid, quarryMarkers);
    for (let y = 0; y < BOSS_ROOM.length; y++)
        for (let x = 0; x < 16; x++)
            grid[y][304 + x] = BOSS_ROOM[y][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 28 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
// Crumbling ledges shake for 30 ticks: records are 32 px wide (a walking Giga is handed on before one falls), except the
// 64 px rim dip ledge, which always drops a walker 32 px into a dry dip.
const quarryLedge = (id, col, row, cols = 2) => ({ id, kind: 'collapse', rect: [col * 16, row * 16, cols * 16, 16], shake: 30 });
const quarryLedges = (name, col, row, n) => Array.from({ length: n }, (_, i) => quarryLedge(`quarry-${name}-ledge-${i + 1}`, col + 2 * i, row));
const quarryRam = (id, rect, delay = 0) => ({ id, kind: 'crusher', rect, delay });
// Tremor drops are [kind, col, row, ticks after the tell]. The winze and crag `at` values are the design page's plus 10: the
// design timed a walker from the zone's west edge, but the trigger fires as her box first touches the zone, about 9 ticks
// earlier, and a steady walker must clear each lane 8 ticks before its rock lands.
const quarryTremor = (id, rect, drops) => ({ id, kind: 'tremor', rect, tell: 24, drops: drops.map(([kind, col, row, at]) => ({ kind, col, row, at })) });
const quarryGimmicks = [
    quarryLedge('quarry-dip-ledge', 9, 11, 4),
    quarryTremor('quarry-rim-tremor', [272, 80, 240, 96], [['rock', 23, 5, 0], ['rock', 25, 5, 8], ['boulder', 28, 5, 16], ['boulder', 28, 5, 40]]),
    quarryTremor('quarry-chimney-tremor', [384, 304, 224, 96], [['boulder', 30, 18, 0], ['boulder', 30, 17, 30], ['boulder', 30, 16, 60]]),
    ...quarryLedges('gully', 86, 20, 5),
    quarryRam('quarry-ram-a', [1808, 244, 32, 124]),
    quarryTremor('quarry-drift-tremor', [2080, 336, 256, 64], [['rock', 133, 21, 0], ['rock', 136, 21, 16], ['rock', 139, 21, 32], ['rock', 142, 21, 48], ['rock', 145, 21, 64]]),
    ...quarryLedges('winze', 164, 25, 7),
    quarryTremor('quarry-winze-tremor', [2608, 336, 240, 64], [['rock', 167, 21, 28], ['rock', 170, 21, 60], ['rock', 173, 21, 92], ['rock', 176, 21, 124]]),
    quarryRam('quarry-ram-b', [2944, 304, 32, 96]), quarryRam('quarry-ram-c', [3040, 304, 32, 96], 90),
    quarryRam('quarry-lift-ram-1', [3264, 276, 32, 124]), quarryRam('quarry-lift-ram-2', [3520, 180, 32, 124], 90),
    ...quarryLedges('crater-a', 248, 11, 7),
    quarryTremor('quarry-crag-tremor', [3936, 80, 288, 96], [['rock', 251, 5, 33], ['rock', 254, 5, 65], ['rock', 257, 5, 97], ['rock', 260, 5, 129]]),
    quarryRam('quarry-gantry-ram-1', [4256, 80, 32, 96]), quarryRam('quarry-gantry-ram-2', [4320, 32, 32, 144], 60), quarryRam('quarry-gantry-ram-3', [4384, 80, 32, 96], 120),
    ...quarryLedges('crater-b', 278, 11, 7),
];
// Tidal Aqueduct follows docs/plans/campaign-redesign/stages/07-tidal-aqueduct-redesign.md: a 320x28 sawtooth route carved from a
// solid mass (Channel A, the Settling Cistern, the Sluice Gallery, the Raft Reservoir, Channel C on broken spans, the intake and the
// arena at the bottom of the map). Rectangles, markers and records mirror its tables in order. Water, geysers, currents, sluice gates,
// rafts, the cracked valve door and the water jet are metadata over air cells (aqueductGimmicks below).
const aqueductRects = [
    [0, 0, 320, 28, '#'], // 1 Aqueduct mass; every space below is carved from it
    [0, 0, 48, 11, '.'], // 2 Spillway Head sky over Channel A (floor row 11, y176)
    [25, 9, 2, 2, '='], // 3 Crate hop (32 px)
    [48, 0, 6, 25, '.'], // 4 Spillway drop shaft, open to the sky
    [54, 14, 36, 11, '.'], // 5 Settling Cistern hall (ceiling row 13, y224; floor row 25, y400)
    [60, 21, 2, 4, '#'], // 6 Lesson pillar (top y336, 64 px above the floor)
    [68, 21, 2, 4, '#'], // 7 Weir (top y336, 64 px; forced water jump)
    [44, 23, 4, 2, '.'], // 8 Sump culvert mouth (2 rows, underwater)
    [28, 18, 16, 7, '.'], // 9 Sump room (fully flooded, ceiling row 17, y288)
    [34, 20, 2, 1, '='], // 10 Sump girder (top y320, 80 px above the sump floor)
    [88, 11, 2, 3, '.'], // 11 Geyser 1 shaft through the gallery floor
    [88, 6, 56, 5, '.'], // 12 Sluice Gallery (ceiling row 5, y96; floor row 11, y176)
    [98, 3, 2, 3, '.'], // 13 Gate 1 roof slot
    [106, 3, 2, 3, '.'], // 14 Gate 2 roof slot
    [108, 3, 2, 2, '.'], // 15 Gate 2 roof niche (floor row 5, y80), visible
    [118, 3, 2, 3, '.'], // 16 Gate 3 roof slot
    [124, 3, 2, 3, '.'], // 17 Gate 4 roof slot
    [132, 3, 2, 3, '.'], // 18 Gate 5 roof slot
    [134, 3, 9, 2, '.'], // 19 Heart tunnel (floor row 5, y80), painted as ground
    [138, 10, 1, 1, '#'], // 20 Gallery turret perch
    [144, 0, 56, 17, '.'], // 21 Reservoir sky (quay and piers top row 17, y272)
    [150, 17, 18, 8, '.'], // 22 Basin 1 (safe: dry floor row 25 under water)
    [150, 19, 2, 6, '#'], // 23 Boat landing (top y304, at the waterline)
    [152, 22, 2, 3, '#'], // 24 Submerged step (top y352)
    [174, 17, 18, 8, '.'], // 25 Basin 2
    [174, 22, 18, 1, '^'], // 26 Basin 2 urchin bed (spikes row 22, y352)
    [174, 23, 18, 2, '#'], // 27 Basin 2 bed footing
    [200, 0, 64, 11, '.'], // 28 Broken Spans sky over Channel C (floor row 11, y176)
    [207, 11, 11, 1, '.'], // 29 Breach 1 (176 px)
    [207, 12, 11, 1, '^'], // 30 Breach 1 spike grate
    [230, 10, 1, 1, '#'], // 31 Spans turret perch
    [220, 3, 6, 1, '='], // 32 Overhead pipe (floating, top y48)
    [240, 8, 4, 3, '#'], // 33 Valve house (top y128)
    [240, 9, 3, 2, '.'], // 34 Valve-house cache; col 240 rows 9-10 are the cracked door
    [250, 0, 2, 3, '#'], // 35 Gate 6 gantry (reaches the map top)
    [254, 11, 3, 1, '.'], // 36 Breach 2 (48 px)
    [254, 12, 3, 1, '^'], // 37 Breach 2 spike grate
    [253, 15, 11, 2, '.'], // 38 Intake alcove (floor row 17, y272), pit-wall secret
    [264, 0, 6, 25, '.'], // 39 Intake shaft, open to the sky
    [270, 18, 18, 7, '.'], // 40 Intake culvert (ceiling row 17, y288)
    [274, 25, 2, 1, '^'], // 41 Culvert urchins 1 (floor)
    [283, 25, 2, 1, '^'], // 42 Culvert urchins 2 (floor)
    [272, 18, 6, 1, 'v'], // 43 Culvert ceiling urchins 1
    [281, 18, 6, 1, 'v'], // 44 Culvert ceiling urchins 2
    [288, 18, 16, 7, '.'], // 45 Dry approach (ceiling row 17, floor row 25)
];
const aqueductMarkers = [
    [2, 10, '@'], // Start
    [15, 10, 'w'], // Channel A Walker
    [34, 10, 'h'], // Channel A Hopper (after the crate)
    [60, 20, 'p'], // Pillar top: water-jump lesson reward
    [46, 24, 'p'], // Sump mouth: pickup trail (clue)
    [74, 15, 'f'], // Cistern Drone above the water, after the weir
    [80, 24, 'w'], // Cistern Walker on the flooded floor
    [92, 10, 'C'], // CP 1, gallery entry after Geyser 1
    [109, 4, 'e'], // Gate 2 niche (ride lesson reward)
    [112, 10, 'w'], // Gallery Walker (the current carries it into Gate 3)
    [128, 7, 'f'], // Gallery Drone after the gate pair
    [134, 4, 'p'], // Heart tunnel mouth (clue, seen beside Gate 5 slot)
    [138, 9, 't'], // Gallery Turret on its perch
    [146, 16, 'C'], // CP 2, quay
    [170, 16, 'e'], // Pier 1
    [182, 13, 'f'], // Drone over Basin 2
    [194, 16, 'p'], // Pier 2
    [202, 10, 'C'], // CP 3, Channel C
    [205, 10, 'e'], // Before the geyser bridge (design page col 204: moved one column so the checkpoint keeps three clear columns)
    [221, 10, 'h'], // Spans Hopper
    [230, 9, 't'], // Spans Turret on its perch
    [221, 2, 'L'], // Extra Life on the pipe (Cryo jet climb)
    [241, 10, 'E'], // Valve-house cache (cracked door)
    [242, 7, 'p'], // Valve-house roof
    [258, 10, 'w'], // Walker after Breach 2
    [254, 16, 'E'], // Intake alcove
    [255, 16, 'P'], // Intake alcove
    [266, 24, 'C'], // CP 4, intake shaft floor (underwater)
    [292, 24, 'E'], // Approach
    [296, 24, 'P'], // Approach
    [315, 24, 'B'], // From BOSS_ROOM
];
function aqueductChunks() {
    const grid = authoredGrid(320, 28);
    stampRects(grid, aqueductRects);
    stampMarkers(grid, aqueductMarkers);
    // The arena sits at the bottom of the map: door rows 22..24, floor row 25, bossRoomY 224.
    for (let y = 14; y < 28; y++)
        for (let x = 0; x < 16; x++)
            grid[y][304 + x] = BOSS_ROOM[y - 14][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 28 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
// Water zones (physics, skin water), geysers and the culvert current (force, skins geyser and current), channel currents
// (conveyors), sluice gates (crushers, skin sluice, each a 32 x 128 column whose roof slot holds the raised head) and rafts
// (shuttle platforms, skin raft). Rects are world pixels; the page's tables give the delays and timings.
const aqueductWater = (id, rect) => ({ id: `aqueduct-${id}-water`, kind: 'physics', skin: 'water', rect });
const aqueductGeyser = (id, rect, extra) => ({ id: `aqueduct-geyser-${id}`, kind: 'force', skin: 'geyser', dir: [0, -1], rect, ...extra });
const aqueductBelt = (id, rect) => ({ id: `aqueduct-${id}`, kind: 'conveyor', rect, direction: 1, delay: 0 });
const aqueductGate = (n, col, delay) => ({ id: `aqueduct-gate-${n}`, kind: 'crusher', rect: [col * 16, 48, 32, 128], delay });
const aqueductRaft = (n, x0, x1, travelTicks) => ({ id: `aqueduct-raft-${n}`, kind: 'platform', mode: 'shuttle', skin: 'raft', centerX0: x0, topY0: 296, centerX1: x1, topY1: 296, width: 32, height: 8, travelTicks, dwellTicks: 60, delay: 0 });
const aqueductGimmicks = [
    aqueductWater('cistern', [768, 272, 672, 128]), aqueductWater('sump', [448, 288, 320, 112]),
    aqueductWater('basin-1', [2400, 304, 288, 96]), aqueductWater('basin-2', [2784, 304, 288, 48]),
    aqueductWater('intake', [4224, 272, 384, 128]),
    aqueductBelt('head-current', [96, 176, 256, 16]),
    aqueductGeyser('1', [1408, 160, 32, 240], { always: true }),
    aqueductBelt('gallery-current-1', [1792, 176, 128, 16]), aqueductBelt('gallery-current-2', [1984, 176, 64, 16]),
    aqueductGate(1, 98, 0), aqueductGate(2, 106, 60), aqueductGate(3, 118, 0), aqueductGate(4, 124, 90), aqueductGate(5, 132, 30),
    aqueductRaft(1, 2448, 2672, 140), aqueductRaft(2, 2800, 3056, 160),
    aqueductGeyser('2', [3168, 160, 32, 112], { delay: 0 }),
    aqueductGeyser('a', [3360, 112, 32, 80], { delay: 0 }), aqueductGeyser('b', [3424, 112, 32, 80], { delay: 45 }),
    aqueductBelt('spans-current', [3920, 176, 144, 16]), aqueductGate(6, 250, 0),
    { id: 'aqueduct-culvert-current', kind: 'force', skin: 'current', dir: [1, 0], rect: [4320, 288, 288, 112], always: true },
];
// Cache of the cracked valve door and the pipe jet, in global tile rects.
const aqueductMaterials = [
    { id: 'aqueduct-valve-door', kind: 'cracked', rect: [240, 9, 1, 2] },
    { id: 'aqueduct-pipe-jet', kind: 'jet', rect: [225, 4, 1, 7] },
];
// Overgrown Bioforge follows docs/plans/campaign-redesign/stages/08-overgrown-bioforge-redesign.md: a 320x28 swing carved from a
// solid mass (atrium and scaffold in the middle band, the canopy at the top, the root cellar at the bottom, then the engine and
// the arena back in the middle band). Rectangles and markers mirror the plan's tables in order. Snappers, brambles, caps, updrafts
// and brittle cells are metadata records (bioforgeGimmicks and bioforgeMaterials below); the plan's grid overlays are plain air.
const natureRects = [
    [0, 0, 320, 28, '#'], // 1 Bioforge mass; every space below is carved from it
    [0, 6, 38, 11, '.'], // 2 Greenhouse Atrium (ceiling row 5, floor row 17)
    [21, 3, 4, 3, '.'], // 3 Spore funnel in the atrium ceiling (visible)
    [8, 3, 13, 2, '.'], // 4 Crown room (hidden)
    [7, 0, 6, 2, '.'], // 5 Crown loft (hidden)
    [9, 2, 2, 1, '.'], // 6 Brittle cells (materials)
    [25, 16, 2, 1, '#'], // 7 Stump under cap C0
    [29, 12, 5, 1, '='], // 8 Planter shelf
    [38, 14, 4, 3, '.'], // 9 Glasshouse doorway (the bramble hedge sits in col 40)
    [42, 2, 12, 15, '.'], // 10 Vine Scaffold hall
    [49, 13, 5, 1, '='], // 11 Floating ledge L1
    [46, 5, 4, 1, '='], // 12 Held-bounce shelf
    [54, 2, 134, 5, '.'], // 13 Canopy air
    [54, 8, 58, 9, '.'], // 14 Grow chamber under the canopy
    [62, 7, 3, 1, '.'], // 15 Canopy gap G1
    [74, 7, 3, 1, '.'], // 16 Canopy gap G2, snapper C
    [86, 7, 3, 1, '.'], // 17 Canopy gap G3
    [118, 7, 3, 2, '.'], // 18 Thorn gap TG1
    [118, 9, 3, 1, '^'], // 19 TG1 thorn bed
    [130, 7, 3, 2, '.'], // 20 Thorn gap TG2, snapper D
    [130, 9, 3, 1, '^'], // 21 TG2 thorn bed
    [144, 7, 3, 2, '.'], // 22 Thorn gap TG3, snappers D2 and D3
    [144, 9, 3, 1, '^'], // 23 TG3 thorn bed
    [124, 6, 1, 1, '#'], // 24 Canopy turret perch
    [160, 7, 2, 12, '.'], // 25 Root Well shaft (floor row 19)
    [162, 17, 13, 2, '.'], // 26 Heart tunnel (col 162 is the bramble plug)
    [184, 7, 4, 18, '.'], // 27 The Plunge (floor row 25)
    [188, 21, 20, 4, '.'], // 28 Root tunnel T1
    [208, 13, 22, 12, '.'], // 29 Root Hall
    [230, 9, 42, 10, '.'], // 30 Pollination Engine hall (floor W at row 19, cols 230-244)
    [245, 19, 9, 2, '.'], // 31 Thorn pit
    [245, 21, 9, 1, '^'], // 32 Thorn pit bed
    [246, 19, 2, 3, '#'], // 33 Cap island in the pit
    [250, 13, 4, 1, '='], // 34 Overhang catwalk E
    [254, 13, 18, 6, '#'], // 35 Engine block
    [272, 9, 32, 8, '.'], // 36 Approach
    [268, 12, 1, 1, '#'], // 37 Engine turret perch on the catwalk
    [20, 6, 1, 1, '#'], // 38 Hanging root beside the funnel mouth
];
const natureMarkers = [
    [2, 16, '@'], [17, 16, 'w'], [31, 11, 'e'], [43, 16, 'C'], [47, 4, 'p'], [55, 4, 'f'], [68, 6, 'w'], [81, 4, 'f'],
    [92, 3, 'H'], [104, 6, 'C'], [108, 6, 'E'], [124, 5, 't'], [138, 6, 'p'], [161, 18, 'p'], [12, 1, 'L'], [184, 24, 'C'],
    [187, 24, 'E'], [197, 24, 'c'], [214, 24, 'l'], [222, 24, 'h'], [225, 24, 'p'], [233, 18, 'C'], [258, 10, 'b'], [268, 11, 't'],
    [290, 16, 'E'], [294, 16, 'P'], [315, 16, 'B'],
];
// Crown room and loft: air painted as ground behind fake walls (the same fake-wall rule as the Highway hidden cells).
const natureHiddenCells = [[7, 0, 6, 2, '.'], [9, 2, 2, 1, '.'], [8, 3, 13, 2, '.']];
function natureChunks() {
    const grid = authoredGrid(320, 28);
    stampRects(grid, natureRects);
    stampMarkers(grid, natureMarkers);
    // BOSS_ROOM copied at rows 6-19: its door is rows 14-16, which makes bossRoomY 96 through the loader.
    for (let y = 0; y < BOSS_ROOM.length; y++)
        for (let x = 0; x < 16; x++)
            grid[6 + y][304 + x] = BOSS_ROOM[y][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 28 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
// Thorn snapper (strike, trigger mode; skin snapper): the trigger zone starts an 18-tick tell, the 10-tick bite covers the whole
// rect and the rest is 72 ticks. pushDir -1 pushes Giga back toward the trigger; omitted pushes away from the rect's centre.
const bioSnapper = (id, rect, trigger, pushDir) => ({ id: `bioforge-snap-${id}`, kind: 'strike', mode: 'trigger', skin: 'snapper', rect, trigger, tell: 18, active: 10, rest: 72, ...(pushDir ? { pushDir } : {}) });
// Spore updraft (force, skin spore, rising): timed zones use the usual 60-tick grace and delay; always-on lifts the scaffold rider.
const bioUpdraft = (id, rect, extra) => ({ id: `bioforge-spore-${id}`, kind: 'force', skin: 'spore', dir: [0, -1], rect, ...extra });
// Fungus cap (bounce, skin fungus): a 32 x 16 pad of solid cells; its top launches Giga.
const bioCap = (id, rect) => ({ id: `bioforge-cap-${id}`, kind: 'bounce', skin: 'fungus', rect });
const bioforgeGimmicks = [
    bioSnapper('a', [160, 224, 32, 48], [112, 224, 48, 48]),
    bioSnapper('b', [624, 224, 32, 48], [592, 224, 64, 48], -1),
    bioSnapper('c', [1232, 64, 32, 48], [1136, 64, 48, 48], -1),
    bioSnapper('d', [2080, 48, 64, 64], [2064, 48, 16, 64], -1),
    bioSnapper('d2', [2304, 48, 64, 64], [2288, 48, 16, 64], -1),
    bioSnapper('d3', [2400, 64, 48, 48], [2352, 64, 96, 48], -1),
    bioSnapper('well', [2560, 272, 48, 32], [2560, 272, 32, 32], -1),
    bioSnapper('tunnel', [2720, 272, 32, 32], [2688, 272, 64, 32], -1),
    bioSnapper('e', [3088, 336, 32, 48], [3056, 336, 64, 64]),
    bioSnapper('f', [3216, 352, 32, 48], [3184, 336, 64, 64]),
    bioSnapper('g', [4192, 160, 32, 48], [4160, 160, 64, 48]),
    bioUpdraft('crown', [336, 48, 64, 48], { delay: 0 }),
    bioUpdraft('scaffold', [752, 192, 32, 80], { always: true }),
    bioUpdraft('hall', [3648, 272, 32, 128], { delay: 0 }),
    bioCap('atrium', [400, 256, 32, 16]), bioCap('scaffold', [832, 208, 32, 16]),
    bioCap('crown', [144, 80, 32, 16]), bioCap('engine', [3936, 304, 32, 16]),
];
// Bramble (kind bramble): the doorway hedge and the heart's plug, both chewed by a snapper's bite. Brittle cells are the crown ceiling.
const bioforgeMaterials = [
    { id: 'bioforge-hedge', kind: 'bramble', rect: [40, 14, 1, 3] },
    { id: 'bioforge-well-plug', kind: 'bramble', rect: [162, 17, 1, 2] },
    { id: 'bioforge-crown-brittle-1', kind: 'brittle', rect: [9, 2, 1, 1] },
    { id: 'bioforge-crown-brittle-2', kind: 'brittle', rect: [10, 2, 1, 1] },
];
// Jackpot Orbit (stage gravity): a 320x28 switchback descent. Terrain and markers transcribe the redesign page's tables
// (docs/plans/campaign-redesign/stages/09-jackpot-orbit-redesign.md); later rects overwrite earlier ones, markers come last.
const jackpotRects = [
    [0, 0, 320, 28, '#'], // 1 Station mass; every space below is carved from it
    [0, 0, 28, 7, '.'], // 2 Arrival Dock, open to space
    [8, 6, 2, 1, '#'], // 3 Plinth under bumper B0
    [12, 2, 3, 1, '='], // 4 Dock gantry: bumper lesson reward
    [22, 7, 2, 1, '.'], // 5 Dish under wheel W0
    [29, 1, 95, 6, '.'], // 6 Casino Floor hall
    [28, 4, 1, 3, '.'], // 7 Casino doorway
    [34, 6, 1, 1, '#'], // 8 Slot turret perch 1
    [39, 3, 3, 1, '='], // 9 Card shelf: card lesson reward
    [46, 7, 3, 2, '.'], // 10 Ball trough under wheel W1
    [58, 7, 10, 2, '.'], // 11 Chip trench (cards A and B)
    [76, 7, 3, 1, '.'], // 12 Pocket P1
    [76, 8, 3, 1, '^'], // 13 Pocket P1 spikes
    [86, 7, 3, 1, '.'], // 14 Pocket P2
    [86, 8, 3, 1, '^'], // 15 Pocket P2 spikes
    [96, 7, 3, 1, '.'], // 16 Pocket P3
    [96, 8, 3, 1, '^'], // 17 Pocket P3 spikes
    [104, 6, 1, 1, '#'], // 18 Slot turret perch 2
    [120, 7, 4, 10, '.'], // 19 Pachinko shaft A (160 px drop into the lounge)
    [56, 10, 68, 7, '.'], // 20 Zero-G Lounge
    [106, 13, 3, 1, '='], // 21 Lounge shelf L1: low-gravity lesson reward
    [92, 13, 4, 4, '#'], // 22 Bar counter (64 px)
    [80, 17, 4, 2, '.'], // 23 Lounge trough under wheel W4
    [64, 17, 5, 1, '.'], // 24 Chip pit (80 px)
    [64, 18, 5, 1, '^'], // 25 Chip pit spikes
    [56, 17, 4, 3, '.'], // 26 Pachinko shaft B (128 px drop)
    [56, 20, 84, 5, '.'], // 27 Counting Room west
    [68, 25, 3, 1, '.'], // 28 Pocket Q1
    [68, 26, 3, 1, '^'], // 29 Pocket Q1 spikes
    [84, 25, 10, 1, '.'], // 30 Card trench T (160 px)
    [84, 26, 10, 1, '^'], // 31 Trench T spikes
    [98, 24, 1, 1, '#'], // 32 Counting turret perch
    [128, 19, 2, 1, '.'], // 33 Cage hatch in the Counting Room ceiling
    [126, 14, 28, 5, '.'], // 34 Cashier gallery over the cage wall
    [154, 14, 4, 6, '.'], // 35 Gallery drop (96 px)
    [154, 20, 22, 5, '.'], // 36 Counting Room east
    [158, 20, 9, 1, '#'], // 37 Counting-machine hood over Q2 (64 px headroom)
    [160, 25, 5, 1, '.'], [160, 26, 5, 1, '^'], // 38 Q2 spike bed, one tile below the floor (row 26, y416)
    [52, 7, 2, 18, '.'], // 39 Coin chute (288 px deep)
    [44, 16, 8, 3, '.'], // 40 Chute alcove (heart)
    [176, 0, 64, 25, '.'], // 41 Exterior Marquee, open to space
    [176, 0, 10, 10, '#'], // 42 Marquee crown: the sign against the west wall
    [177, 6, 6, 3, '.'], // 43 Crown room (hidden)
    [183, 6, 3, 3, '.'], // 44 Crown mouth, open on the sign's east face
    [186, 19, 16, 1, '='], // 45 Marquee walkway
    [187, 18, 2, 1, '#'], // 46 Chip stack under bumper B2
    [190, 20, 2, 5, '#'], // 47 Marquee post: closes the hull, so B1 is the way on
    [210, 25, 14, 3, '.'], // 48 Void V (224 px), open to the map bottom
    [228, 25, 3, 1, '.'], // 49 Pocket X1
    [228, 26, 3, 1, '^'], // 50 Pocket X1 spikes
    [240, 20, 64, 5, '.'], // 51 High-roller Vault
    [248, 25, 2, 1, '.'], // 52 Pocket V1
    [248, 26, 2, 1, '^'], // 53 Pocket V1 spikes
    [256, 25, 2, 1, '.'], // 54 Pocket V2
    [256, 26, 2, 1, '^'], // 55 Pocket V2 spikes
    [264, 25, 2, 1, '.'], // 56 Pocket V3
    [264, 26, 2, 1, '^'], // 57 Pocket V3 spikes
    [276, 19, 2, 1, '.'], // 58 Vault hatch, a gold-lit notch in the vault ceiling
    [270, 15, 14, 4, '.'], // 59 High-roller suite (hidden)
];
const jackpotMarkers = [
    [2, 6, '@'], [13, 1, 'p'], [17, 6, 'w'], [34, 5, 't'], [40, 2, 'e'], [53, 24, 'e'], [58, 24, 'C'], [70, 6, 'C'],
    [78, 24, 'r'], [82, 3, 'f'], [88, 12, 'f'], [98, 23, 't'], [100, 16, 'w'], [104, 5, 't'], [107, 12, 'p'], [108, 6, 'l'],
    [110, 24, 'l'], [120, 16, 'C'], [144, 18, 'h'], [172, 24, 'E'], [178, 8, 'L'], [178, 24, 'C'], [198, 18, 'p'], [205, 24, 'w'],
    [290, 24, 'E'], [294, 24, 'P'], [315, 24, 'B'],
];
// Crown room and high-roller suite: air painted as ground behind fake walls (the Highway and Bioforge hidden-cell rule).
const jackpotHiddenCells = [[177, 6, 6, 3, '.'], [270, 15, 14, 4, '.']];
function jackpotChunks() {
    const grid = authoredGrid(320, 28);
    stampRects(grid, jackpotRects);
    stampMarkers(grid, jackpotMarkers);
    // BOSS_ROOM copied at rows 14-27: its door is rows 22-24, which makes bossRoomY 224 through the loader.
    for (let y = 0; y < BOSS_ROOM.length; y++)
        for (let x = 0; x < 16; x++)
            grid[14 + y][304 + x] = BOSS_ROOM[y][x];
    return Array.from({ length: 20 }, (_, i) => Array.from({ length: 28 }, (_, y) => grid[y].slice(i * 16, i * 16 + 16).join('')));
}
// Roulette wheels (kind physics, skin wheel): a gravity well centred on `hub` (world px) with pull radius `r`. Timed wheels follow the
// force-zone cycle after the 60-tick grace plus `delay`; `always` wheels run at full strength (the vault pockets).
const jackpotWheel = (id, hub, r, grav, extra = {}) => ({ id: `jackpot-wheel-${id}`, kind: 'physics', skin: 'wheel', hub, r, pull: 1, grav, ...extra });
// Hologram cards and marquee bulbs (kind pulse): one-tile cells with windows in the shared world clock. Cards use skin card, bulbs bulb.
const jackpotPulse = (id, skin, period, cells, windows) => ({ id: `jackpot-${id}`, kind: 'pulse', skin, period, cells: cells.map(([col, row]) => ({ rect: [col, row, 1, 1], windows })) });
// Pinball bumper (kind bounce, skin bumper): a 32 x 16 pad of solid map cells; its top launches Giga.
const jackpotBumper = (id, rect) => ({ id: `jackpot-bumper-${id}`, kind: 'bounce', skin: 'bumper', rect });
const jackpotGimmicks = [
    jackpotBumper('dock', [128, 96, 32, 16]), jackpotBumper('hull', [2928, 400, 32, 16]), jackpotBumper('walkway', [2992, 288, 32, 16]),
    jackpotWheel('dish', [368, 128], 56, 0.2), jackpotWheel('trough', [760, 144], 64, 0.2), jackpotWheel('p1', [1240, 128], 56, 0.2),
    jackpotWheel('p2', [1400, 128], 56, 0.2), jackpotWheel('p3', [1560, 128], 56, 0.2, { delay: 90 }),
    jackpotWheel('lounge', [1312, 304], 64, 0.2), jackpotWheel('q1', [1112, 416], 56, 0.2), jackpotWheel('cage', [2064, 256], 112, 0.6),
    jackpotWheel('q2', [2600, 416], 56, 0.2), jackpotWheel('x1', [3672, 416], 56, 0.2),
    jackpotWheel('v1', [3984, 416], 48, 0.2, { always: true }), jackpotWheel('v2', [4112, 416], 48, 0.2, { always: true }),
    jackpotWheel('v3', [4240, 416], 48, 0.2, { always: true }), jackpotWheel('suite', [4432, 256], 112, 0.6, { delay: 30 }),
    // Zero-G Lounge: always-on low-gravity bay (kind physics, skin lowgrav), cols 56-113, rows 10-16.
    { id: 'jackpot-lounge', kind: 'physics', skin: 'lowgrav', rect: [896, 160, 928, 112], gravity: 0.5, maxFall: 3 },
    jackpotPulse('cards-lesson', 'card', 120, [[38, 5]], [[0, 80]]),
    jackpotPulse('cards-trench-a', 'card', 180, [[60, 7], [61, 7]], [[0, 100]]),
    jackpotPulse('cards-trench-b', 'card', 180, [[64, 7], [65, 7]], [[50, 150]]),
    jackpotPulse('cards-count-a', 'card', 180, [[86, 25], [87, 25]], [[0, 100]]),
    jackpotPulse('cards-count-b', 'card', 180, [[90, 25], [91, 25]], [[50, 150]]),
    jackpotPulse('cards-q2', 'card', 180, [[161, 24], [162, 24], [163, 24]], [[0, 90]]),
    jackpotPulse('bulbs-a', 'bulb', 180, [[212, 25], [213, 25]], [[0, 100]]),
    jackpotPulse('bulbs-b', 'bulb', 180, [[216, 25], [217, 25]], [[40, 140]]),
    jackpotPulse('bulbs-c', 'bulb', 180, [[220, 25], [221, 25]], [[80, 180]]),
];
const LEVEL_DATA = {
    intro: {
        name: SCREEN_TEXT.stages.intro, theme: 'city', music: 'intro', boss: 'goliath',
        campaign: { category: 'intro', clearField: 'intro', rewardWeapon: null, nextStage: null },
        gimmicks: highwayGimmicks,
        materials: [{ id: 'highway-cache-wall', kind: 'cracked', rect: [114, 21, 1, 2] }],
        chunks: highwayChunks(),
    },
    fire: {
        name: SCREEN_TEXT.stages.fire, theme: 'fire', music: 'fire', boss: 'mantis',
        campaign: { category: 'master', clearField: 'mantis', rewardWeapon: 1, nextStage: null },
        permanents: [
            { id: 'heart-fire', kind: 'heart', col: 9, floorRow: 25 },
            { id: 'armor-arms', kind: 'arms', col: 129, floorRow: 9 },
        ],
        gimmicks: [
            { id: 'foundry-roof-belt', kind: 'conveyor', rect: [256, 176, 192, 16], direction: 1, delay: 0 },
            { id: 'foundry-steam-lesson', kind: 'force', dir: [0, -1], scald: true, rect: [1024, 304, 32, 96], delay: 0 },
            { id: 'foundry-ladle-carrier-1', kind: 'platform', centerX0: 1336, topY0: 400, centerX1: 1432, topY1: 400, width: 32, height: 8, delay: 0 },
            { id: 'foundry-ladle-carrier-2', kind: 'platform', centerX0: 1544, topY0: 400, centerX1: 1672, topY1: 400, width: 32, height: 8, delay: 120 },
            { id: 'foundry-press-1', kind: 'crusher', rect: [1920, 272, 32, 96], delay: 0 },
            { id: 'foundry-press-belt-1', kind: 'conveyor', rect: [1984, 368, 128, 16], direction: -1, delay: 0 },
            { id: 'foundry-press-2', kind: 'crusher', rect: [2032, 272, 32, 96], delay: 60 },
            // Plain floor between presses 3 and 4 is the pair's refuge; belts feed only the press lanes.
            { id: 'foundry-press-belt-2', kind: 'conveyor', rect: [2192, 368, 96, 16], direction: -1, delay: 0 },
            { id: 'foundry-press-3', kind: 'crusher', rect: [2256, 272, 32, 96], delay: 120 },
            { id: 'foundry-press-belt-3', kind: 'conveyor', rect: [2336, 368, 48, 16], direction: -1, delay: 0 },
            { id: 'foundry-press-4', kind: 'crusher', rect: [2336, 272, 32, 96], delay: 30 },
            { id: 'foundry-hall-lift-1', kind: 'platform', centerX0: 2760, topY0: 400, centerX1: 2760, topY1: 304, width: 32, height: 8, delay: 0 },
            { id: 'foundry-hall-lift-2', kind: 'platform', centerX0: 2888, topY0: 304, centerX1: 2888, topY1: 208, width: 32, height: 8, delay: 120 },
            { id: 'foundry-bridge-belt', kind: 'conveyor', rect: [3408, 176, 192, 16], direction: 1, delay: 0 },
            { id: 'foundry-bridge-steam', kind: 'force', dir: [0, -1], scald: true, rect: [3472, 96, 32, 80], delay: 0 },
            { id: 'foundry-gorge-carrier', kind: 'platform', centerX0: 3896, topY0: 176, centerX1: 3976, topY1: 176, width: 32, height: 8, delay: 0 },
            { id: 'foundry-gantry-press-1', kind: 'crusher', rect: [4064, 80, 32, 96], delay: 0 },
            { id: 'foundry-gantry-press-2', kind: 'crusher', rect: [4144, 80, 32, 96], delay: 90 },
        ],
        chunks: foundryVerticalChunks(),
    },
    ice: {
        name: SCREEN_TEXT.stages.ice, theme: 'ice', music: 'ice', boss: 'tortoise',
        campaign: { category: 'master', clearField: 'tortoise', rewardWeapon: 2, nextStage: null },
        permanents: [
            { id: 'heart-ice', kind: 'heart', col: 163, floorRow: 14 },
            { id: 'tank-health-1', kind: 'healthTank', col: 119, floorRow: 23 },
        ],
        gimmicks: glacierGimmicks,
        materials: [
            { id: 'glacier-cache-ice', kind: 'ice', rect: [38, 9, 1, 2] },
            { id: 'glacier-heart-ice', kind: 'ice', rect: [159, 13, 2, 1] },
        ],
        icicleRegrow: 150,
        chunks: glacierChunks(),
    },
    elec: {
        name: SCREEN_TEXT.stages.elec, theme: 'elec', music: 'elec', boss: 'serpent',
        campaign: { category: 'master', clearField: 'serpent', rewardWeapon: 3, nextStage: null },
        chunks: [
            flat(20, '..@...........w.....'),
            ['', '', '', '', '', '', '', '', '', '............f',
                '..w', '#######.m.........######', '#######...........######', '#######...........######'],
            ['', '', '', '', '', '..........f', '', '', '', '......==....==',
                '..................t', '####^^^^^^^^^^^^########', '########################', '########################'],
            ['', '', '', '', '...............#########', '...............#########', '...............#########', '...............#########', '...............#########', '...............#########',
                '.C........M....#########', '#######.........########', '#######.........########', '#######.........########'],
            ['', '', '', '......w.........f.....E', '##########....##########', '##########....##########', '##########....##########', '##########....##########', '##########^^^^##########', '########################',
                '########################', '########################', '########################', '########################'],
            ['..............######', '..............######', '..............######', '..............######', '####..........######', '####..........######', '####..........######', '####..........######', '####', '####...f',
                '####......t', '####################', '####################', '####################'],
            BOSS_ROOM,
        ],
    },
};
Object.assign(LEVEL_DATA.elec, {
    permanents: [{ id: 'heart-elec', stage: 'elec', kind: 'heart', col: 178, floorRow: 21, clueRect: [199, 11, 2, 3] }],
    gimmicks: stormGimmicks,
    materials: [
        { id: 'reactor-cabinet-seal', kind: 'cracked', rect: [138, 13, 1, 2] },
        { id: 'reactor-battery-coil', kind: 'coil', rect: [58, 23, 1, 1], powers: 'reactor-battery-lift' },
    ],
    chunks: stormChunks(), bossRoomY: 224,
});
// Campaign identity is available before maps arrive; only entries with chunks can launch.
Object.assign(LEVEL_DATA, {
    wind: { name: SCREEN_TEXT.stages.wind, theme: 'wind', music: 'wind', boss: 'raptor', campaign: { category: 'master', clearField: 'raptor', rewardWeapon: 4, nextStage: null } },
    earth: { name: SCREEN_TEXT.stages.earth, theme: 'earth', music: 'earth', boss: 'rhino', campaign: { category: 'master', clearField: 'rhino', rewardWeapon: 5, nextStage: null } },
    water: { name: SCREEN_TEXT.stages.water, theme: 'water', music: 'water', boss: 'manta', campaign: { category: 'master', clearField: 'manta', rewardWeapon: 6, nextStage: null } },
    nature: { name: SCREEN_TEXT.stages.nature, theme: 'nature', music: 'nature', boss: 'hornet', campaign: { category: 'master', clearField: 'hornet', rewardWeapon: 7, nextStage: null } },
    gravity: { name: SCREEN_TEXT.stages.gravity, theme: 'gravity', music: 'gravity', boss: 'beetle', campaign: { category: 'master', clearField: 'beetle', rewardWeapon: 8, nextStage: null } },
    fortress1: { name: SCREEN_TEXT.stages.fortress1, theme: 'fortress', music: 'fortress1', boss: 'warden', campaign: { category: 'fortress', clearField: 'fortress1', rewardWeapon: null, nextStage: 'fortress2' } },
    fortress2: { name: SCREEN_TEXT.stages.fortress2, theme: 'fortress', music: 'fortress2', boss: 'architect', campaign: { category: 'fortress', clearField: 'fortress2', rewardWeapon: null, nextStage: 'final' } },
    final: { name: SCREEN_TEXT.stages.final, theme: 'fortress', music: 'final', boss: 'zenith', campaign: { category: 'fortress', clearField: 'final', rewardWeapon: null, nextStage: null, compatibilityFinal: true } },
});
Object.assign(LEVEL_DATA.earth, {
    permanents: [
        { id: 'heart-earth', stage: 'earth', kind: 'heart', col: 13, floorRow: 16, clueRect: [30, 16, 2, 3] },
        { id: 'armor-body', stage: 'earth', kind: 'body', col: 188, floorRow: 9, clueRect: [195, 7, 1, 2] },
    ],
    gimmicks: quarryGimmicks,
    materials: [{ id: 'quarry-bin-seal', kind: 'cracked', rect: [151, 23, 1, 2] }],
    chunks: quarryChunks(), bossRoomY: 0,
});
Object.assign(LEVEL_DATA.water, {
    permanents: [
        { id: 'heart-water', stage: 'water', kind: 'heart', col: 142, floorRow: 5, clueRect: [132, 3, 2, 3] },
        { id: 'tank-health-2', stage: 'water', kind: 'healthTank', col: 34, floorRow: 20, clueRect: [44, 23, 4, 2] },
    ],
    gimmicks: aqueductGimmicks,
    materials: aqueductMaterials,
    chunks: aqueductChunks(), bossRoomY: 224,
});
Object.assign(LEVEL_DATA.nature, {
    permanents: [
        { id: 'heart-nature', stage: 'nature', kind: 'heart', col: 173, floorRow: 19, clueRect: [162, 17, 1, 2] },
        { id: 'armor-helmet', stage: 'nature', kind: 'helmet', col: 15, floorRow: 5, clueRect: [21, 5, 4, 1] },
    ],
    gimmicks: bioforgeGimmicks,
    materials: bioforgeMaterials,
    chunks: natureChunks(),
});
Object.assign(LEVEL_DATA.gravity, {
    permanents: [
        { id: 'heart-gravity', stage: 'gravity', kind: 'heart', col: 45, floorRow: 19, clueRect: [52, 7, 2, 1] },
        { id: 'tank-ammo', stage: 'gravity', kind: 'ammoTank', col: 281, floorRow: 19, clueRect: [276, 19, 2, 1] },
    ],
    gimmicks: jackpotGimmicks,
    chunks: jackpotChunks(), bossRoomY: 224,
});
Object.assign(LEVEL_DATA.wind, {
    permanents: [
        { id: 'heart-wind', kind: 'heart', col: 230, floorRow: 6 },
        { id: 'armor-boots', kind: 'boots', col: 219, floorRow: 28 },
    ],
    gimmicks: windGimmicks,
    materials: [{ id: 'gallery-fan-coil', kind: 'coil', rect: [113, 33, 1, 1], powers: 'gallery-fan' }],
    chunks: windChunks(), bossRoomY: 0,
});
// ---------- Citadel Ramparts (fortress1): 384x28 escalade ----------
// The authored grid from docs/plans/campaign-redesign/stages/10-citadel-ramparts-redesign.md, with its metadata overlays removed: '#' solid, '=' siege platform, '^' caltrops,
// '.' air, 'D' shutter. Rows are 64-column bands (the last ends at column 367), cut into 16-column screen chunks. The arena copies
// BOSS_ROOM and gives its lower 14 rows solid cells, because a short chunk row would pad with air.
function rampartsChunks() {
    const bands = [
        // band 0: cols 0-63
        [
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '...........................L....................................',
            '..................g...###..###..................................',
            '......................###..###..................................',
            '...............p......###..###..................................',
            '..............===...............................................',
            '................................................................',
            '................................................................',
            '...................t............................................',
            '..@................#.w..........................................',
            '####################################...........######..........#',
            '####################################................#^^^^^^^^^^#',
            '#####################################...............############',
            '#####################################...............############',
            '######################################..............############',
            '######################################....e.........############',
            '################################################################',
        ],
        // band 1: cols 64-127
        [
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '....................................E...........................',
            '..............#################..#####################...###...#',
            '..............###...............................................',
            '................#...............................................',
            '................#...............................................',
            '................#...............................................',
            '................#...............................c...............',
            '................#######..#######################################',
            '................#......................#########################',
            '................#......................#########################',
            '.......................................#########################',
            '.......................................#########################',
            '...C........................l..........#########################',
            '##################################..############################',
            '##################################..############################',
            '##################################..############################',
            '############################...........#########################',
            '############################...........#########################',
            '############################..L.P......#########################',
            '################################################################',
        ],
        // band 2: cols 128-191
        [
            '......................##########................................',
            '......................##########................................',
            '......................##########................................',
            '......................####....##............................b...',
            '......................####..p.##................................',
            '......................####..####................................',
            '................................................................',
            '....................................................t...........',
            '...................................C...........w....#...........',
            '######...###...#################################################',
            '....##^^^###^^^#################################################',
            '....############################################################',
            '....############################################################',
            '....############################################################',
            '..e.############################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
        // band 3: cols 192-255
        [
            '........################................####....................',
            '........################................####....................',
            '........################................####....................',
            '........###..######..###................####....................',
            '........###..######..###................####....................',
            '........###..######..###................####....................',
            '........................................####....................',
            '........................................####....................',
            '...l..........................s.........####....................',
            '######################################..####....................',
            '######################################..####....................',
            '######################################..####....................',
            '######################################..####....................',
            '##########################..............####....................',
            '##########################.E.P..........####....................',
            '######################################..####....................',
            '######################################..........................',
            '######################################..........................',
            '######################################..........C.............h.',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
        // band 4: cols 256-319
        [
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '......................H.........................................',
            '................................................................',
            '......g.............................############..##########....',
            '..g....................................#########..##########^^^^',
            '.......................................#########..##############',
            '.......................................#..................######',
            '.......................................#..................######',
            '..........................................................######',
            '..................................t.......................######',
            '............J.....................#...................l...######',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
        // band 5: cols 320-367
        [
            '................................................',
            '................................................',
            '................................................',
            '................................................',
            '................................................',
            '................................................',
            '................................................',
            '................................................',
            '................................................',
            '................................................',
            '....................................E.P.........',
            '......###..........#############################',
            '^^^^^^###^^^^^^^^^^#############################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
            '################################################',
        ],
    ];
    const rows = Array.from({ length: 28 }, (_, y) => bands.map(b => b[y]).join(''));
    const chunks = [];
    for (let c = 0; c < rows[0].length; c += 16)
        chunks.push(rows.map(r => r.slice(c, c + 16)));
    chunks.push([...BOSS_ROOM, ...Array.from({ length: 14 }, () => '################')]);
    return chunks;
}
// Sally cellar and postern tunnel: air painted as ground behind fake walls (see the stage plan's Secrets section).
const rampartsHiddenCells = [[92, 24, 11, 3, '.'], [218, 13, 11, 2, '.']];
// Gusts (force, blower) and portcullis gates (crusher, portcullis) plus the sally trapdoor. Rects are world pixels; a crusher's head
// travels rect height minus 48 px. Timings are extra ticks after the 60-tick traversal grace.
const rampartsGimmicks = [
    { id: 'ramparts-gust-field', kind: 'force', skin: 'blower', dir: [1, -1], rect: [112, 240, 96, 96], delay: 0 },
    { id: 'ramparts-wind-barbican', kind: 'force', skin: 'blower', dir: [-1, 0], rect: [352, 256, 128, 80], delay: 0 },
    { id: 'ramparts-gust-ditch', kind: 'force', skin: 'blower', dir: [1, -1], rect: [576, 256, 176, 96], delay: 0, always: true },
    { id: 'ramparts-gust-moat', kind: 'force', skin: 'blower', dir: [1, -1], rect: [848, 256, 160, 96], delay: 0 },
    { id: 'ramparts-updraft-tower', kind: 'force', skin: 'blower', dir: [0, -1], rect: [1520, 128, 32, 112], delay: 0 },
    { id: 'ramparts-wind-lesson', kind: 'force', skin: 'blower', dir: [1, 0], rect: [1664, 64, 160, 80], delay: 0 },
    { id: 'ramparts-wind-b12', kind: 'force', skin: 'blower', dir: [1, 0], rect: [1888, 64, 144, 80], delay: 0 },
    { id: 'ramparts-wind-b34', kind: 'force', skin: 'blower', dir: [1, 0], rect: [2144, 64, 144, 80], delay: 90 },
    { id: 'ramparts-wind-t1', kind: 'force', skin: 'blower', dir: [-1, 0], rect: [2400, 96, 160, 48], delay: 0 },
    { id: 'ramparts-wind-t2w', kind: 'force', skin: 'blower', dir: [-1, 0], rect: [3200, 96, 80, 48], delay: 0 },
    { id: 'ramparts-wind-t2e', kind: 'force', skin: 'blower', dir: [-1, 0], rect: [3280, 96, 176, 48], delay: 120 },
    { id: 'ramparts-gust-keep-a', kind: 'force', skin: 'blower', dir: [1, -1], rect: [5056, 96, 160, 96], delay: 0 },
    { id: 'ramparts-gust-keep-b', kind: 'force', skin: 'blower', dir: [1, -1], rect: [5264, 96, 160, 96], delay: 90 },
    { id: 'ramparts-gate-barbican', kind: 'crusher', skin: 'portcullis', rect: [400, 208, 32, 96], delay: 0 },
    { id: 'ramparts-lift-tower', kind: 'crusher', skin: 'portcullis', rect: [1392, 208, 32, 128], delay: 0 },
    { id: 'ramparts-trapdoor', kind: 'crusher', skin: 'trapdoor', rect: [1568, 308, 32, 124], delay: 30 },
    { id: 'ramparts-gate-t1', kind: 'crusher', skin: 'portcullis', rect: [2464, 48, 32, 96], delay: 0 },
    { id: 'ramparts-gate-t2w', kind: 'crusher', skin: 'portcullis', rect: [3248, 48, 32, 96], delay: 0 },
    { id: 'ramparts-gate-t2e', kind: 'crusher', skin: 'portcullis', rect: [3376, 48, 32, 96], delay: 120 },
    { id: 'ramparts-lift-gatehouse', kind: 'crusher', skin: 'portcullis', rect: [4864, 144, 32, 160], delay: 0 },
];
Object.assign(LEVEL_DATA.fortress1, { gimmicks: rampartsGimmicks, chunks: rampartsChunks() });
// ---------- Core Works (fortress2): 384x28 ascending switchback ----------
// The authored grid from docs/plans/campaign-redesign/stages/11-core-works-redesign.md ("Full layout grid"), with the metadata overlays
// removed: '+' hard-light, 'x' overbuilt steps, '_' frost, 'O' flux hub and ';' hidden air. Their records are in worksGimmicks below.
// Rows are 64-column bands cut into 16-column screen chunks. The arena copies BOSS_ROOM and gives its lower 14 rows solid cells.
function worksChunks() {
    const bands = [
        // band 0: cols 0-63
        [
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '..@.................w.........................................C.',
            '############.....#########......#..e..######..........##########',
            '##########################......############...............#####',
            '#############################################..............#####',
            '#############################################..............#####',
            '##############################################.............#####',
            '##############################################.............#####',
            '################################################################',
        ],
        // band 1: cols 64-127
        [
            '############################....................................',
            '############################....................................',
            '############################....................................',
            '##..............................................................',
            '##..........................................E...................',
            '##..L.......................######..############################',
            '####################........######..############################',
            '####################............................................',
            '####################............................................',
            '####################............................................',
            '####################............................................',
            '####################..................w.........................',
            '#########################..###############....................##',
            '#####################.......##############^^^^^^^^^^^^^^^^^^^^##',
            '#####################.......####################################',
            '....................#E..P##.###.................................',
            '....................##..#######.................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '..........c.................s...................................',
            '################################..............########..........',
            '################################...................###..........',
            '#################################..................#############',
            '#################################..................#############',
            '##################################.................#############',
            '##################################........e........#############',
            '################################################################',
        ],
        // band 2: cols 128-191
        [
            '................................................................',
            '..............g.......................b.........................',
            '......................g.........................................',
            '..t.............................................................',
            '..#...............................................J...........s.',
            '################################################################',
            '################################################################',
            '.......................................................#########',
            '................................................................',
            '.............................................................L..',
            '............................................g........###########',
            '....l.............................C..................###########',
            '############..........##################.............###########',
            '############^^^^^^^^^^##################.............###########',
            '########################################.............###########',
            '.....................................................###########',
            '.....................................................###########',
            '.....................................................###########',
            '.....................................................###########',
            '.....................................................###########',
            '................................h....................###########',
            '.#############...........#######################################',
            '.#############^^^^^^^^^^^#######################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
        // band 3: cols 192-255
        [
            '..........................................######################',
            '..........................................######################',
            '..........................................######################',
            '..........................................######################',
            '..........................................######################',
            '########....................................vvvvvvvvvvvvvvvvvv..',
            '########........................................................',
            '########........................................................',
            '.#######........................................................',
            '.#######........................................................',
            '########..............P.........................................',
            '########.............###..............########............######',
            '########.................................#####^^^^^^^^^^^^######',
            '########..................g..............#######################',
            '########.................................#######################',
            '########.................................#######################',
            '########....C............................#######################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
        // band 4: cols 256-319
        [
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '..................................H.............................',
            '................................................................',
            '................................................................',
            '................................................................',
            '..................l.............................w.............s.',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
        // band 5: cols 320-383
        [
            '................................................################',
            '................................................################',
            '................................................#..............#',
            '................................................#..............#',
            '................................................#..............#',
            '................................................#..............#',
            '................................................#..............#',
            '................................................#..............#',
            '................................................D..............#',
            '......................t.........................D..............#',
            '..........J...........#.............E.P.........D..........B...#',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
    ];
    const rows = Array.from({ length: 28 }, (_, y) => bands.map(b => b[y]).join(''));
    const chunks = [];
    for (let c = 0; c < 368; c += 16)
        chunks.push(rows.map(r => r.slice(c, c + 16)));
    chunks.push([...BOSS_ROOM, ...Array.from({ length: 14 }, () => '################')]);
    return chunks;
}
// Overflow duct and frost duct far end: air painted as ground behind fake walls (see the stage plan's Secrets section).
const worksHiddenCells = [[183, 8, 10, 2, '.'], [66, 3, 14, 3, '.']];
// Core Works (fortress2) hazard records, generated from the stage plan tables: 8 hard-light (pulse), 21 frost (collapse) and 7 flux wells (physics).
const worksGimmicks = [
    { id: 'works-light-h0', kind: 'pulse', skin: 'hardlight', period: 180, delay: 0, cells: [
            { rect: [12, 21, 1, 1], on: 0, off: 100 },
            { rect: [13, 21, 1, 1], on: 8, off: 108 },
            { rect: [14, 21, 1, 1], on: 16, off: 116 },
            { rect: [15, 21, 1, 1], on: 24, off: 124 },
            { rect: [16, 21, 1, 1], on: 32, off: 132 },
        ] },
    { id: 'works-light-h1', kind: 'pulse', skin: 'hardlight', period: 200, delay: 0, cells: [
            { rect: [44, 21, 1, 1], on: 0, off: 110 },
            { rect: [45, 21, 1, 1], on: 8, off: 118 },
            { rect: [46, 21, 1, 1], on: 16, off: 126 },
            { rect: [47, 21, 1, 1], on: 24, off: 134 },
            { rect: [48, 21, 1, 1], on: 32, off: 142 },
            { rect: [49, 21, 1, 1], on: 40, off: 150 },
            { rect: [50, 21, 1, 1], on: 48, off: 158 },
            { rect: [51, 21, 1, 1], on: 56, off: 166 },
            { rect: [52, 21, 1, 1], on: 64, off: 174 },
            { rect: [53, 21, 1, 1], on: 72, off: 182 },
        ] },
    { id: 'works-light-stair', kind: 'pulse', skin: 'hardlight', period: 240, delay: 0, cells: [
            { rect: [176, 19, 1, 1], on: 0, off: 120 },
            { rect: [178, 17, 1, 1], on: 30, off: 150 },
            { rect: [174, 15, 1, 1], on: 60, off: 180 },
            { rect: [171, 13, 1, 1], on: 90, off: 210 },
        ] },
    { id: 'works-light-overflow', kind: 'pulse', skin: 'hardlight', period: 240, delay: 0, cells: [
            { rect: [175, 11, 1, 1], on: 130, off: 230 },
            { rect: [178, 10, 1, 1], windows: [[0, 40], [150, 240]] },
        ] },
    { id: 'works-light-h2', kind: 'pulse', skin: 'hardlight', period: 200, delay: 0, cells: [
            { rect: [149, 12, 1, 1], on: 0, off: 110 },
            { rect: [148, 12, 1, 1], on: 8, off: 118 },
            { rect: [147, 12, 1, 1], on: 16, off: 126 },
            { rect: [146, 12, 1, 1], on: 24, off: 134 },
            { rect: [145, 12, 1, 1], on: 32, off: 142 },
            { rect: [144, 12, 1, 1], on: 40, off: 150 },
            { rect: [143, 12, 1, 1], on: 48, off: 158 },
            { rect: [142, 12, 1, 1], on: 56, off: 166 },
            { rect: [141, 12, 1, 1], on: 64, off: 174 },
            { rect: [140, 12, 1, 1], on: 72, off: 182 },
        ] },
    { id: 'works-light-relay-a', kind: 'pulse', skin: 'hardlight', period: 280, delay: 0, cells: [
            { rect: [125, 12, 1, 1], on: 0, off: 100 },
            { rect: [124, 12, 1, 1], on: 8, off: 108 },
            { rect: [123, 12, 1, 1], on: 16, off: 116 },
            { rect: [122, 12, 1, 1], on: 24, off: 124 },
            { rect: [121, 12, 1, 1], on: 32, off: 132 },
            { rect: [120, 12, 1, 1], on: 40, off: 140 },
        ] },
    { id: 'works-light-core', kind: 'pulse', skin: 'hardlight', period: 180, delay: 0, cells: [
            { rect: [238, 11, 1, 1], on: 20, off: 150 },
            { rect: [239, 11, 1, 1], on: 20, off: 150 },
            { rect: [240, 11, 1, 1], on: 20, off: 150 },
            { rect: [241, 11, 1, 1], on: 20, off: 150 },
            { rect: [242, 11, 1, 1], on: 20, off: 150 },
            { rect: [243, 11, 1, 1], on: 20, off: 150 },
            { rect: [244, 11, 1, 1], on: 20, off: 150 },
            { rect: [245, 11, 1, 1], on: 20, off: 150 },
            { rect: [248, 11, 1, 1], on: 20, off: 179 },
            { rect: [249, 11, 1, 1], on: 20, off: 179 },
        ] },
    { id: 'works-light-relay-b', kind: 'pulse', skin: 'hardlight', period: 280, delay: 0, cells: [
            { rect: [115, 12, 1, 1], on: 80, off: 190 },
            { rect: [114, 12, 1, 1], on: 88, off: 198 },
            { rect: [113, 12, 1, 1], on: 96, off: 206 },
            { rect: [112, 12, 1, 1], on: 104, off: 214 },
            { rect: [111, 12, 1, 1], on: 112, off: 222 },
            { rect: [110, 12, 1, 1], on: 120, off: 230 },
            { rect: [109, 12, 1, 1], on: 128, off: 238 },
            { rect: [108, 12, 1, 1], on: 136, off: 246 },
            { rect: [107, 12, 1, 1], on: 144, off: 254 },
            { rect: [106, 12, 1, 1], on: 152, off: 262 },
        ] },
    { id: 'works-frost-i0-0', kind: 'collapse', skin: 'frost', rect: [416, 336, 32, 16], shake: 40 },
    { id: 'works-frost-i0-1', kind: 'collapse', skin: 'frost', rect: [448, 336, 32, 16], shake: 40 },
    { id: 'works-frost-i0-2', kind: 'collapse', skin: 'frost', rect: [480, 336, 32, 16], shake: 40 },
    { id: 'works-frost-i1-0', kind: 'collapse', skin: 'frost', rect: [1568, 336, 32, 16], shake: 40 },
    { id: 'works-frost-i1-1', kind: 'collapse', skin: 'frost', rect: [1600, 336, 32, 16], shake: 40 },
    { id: 'works-frost-i1-2', kind: 'collapse', skin: 'frost', rect: [1632, 336, 32, 16], shake: 40 },
    { id: 'works-frost-i1-3', kind: 'collapse', skin: 'frost', rect: [1664, 336, 32, 16], shake: 40 },
    { id: 'works-frost-i1-4', kind: 'collapse', skin: 'frost', rect: [1696, 336, 32, 16], shake: 40 },
    { id: 'works-frost-i1-5', kind: 'collapse', skin: 'frost', rect: [1728, 336, 32, 16], shake: 40 },
    { id: 'works-frost-c1-0', kind: 'collapse', skin: 'frost', rect: [1888, 336, 32, 16], shake: 40 },
    { id: 'works-frost-c1-1', kind: 'collapse', skin: 'frost', rect: [1920, 336, 32, 16], shake: 40 },
    { id: 'works-frost-c1-2', kind: 'collapse', skin: 'frost', rect: [1952, 336, 32, 16], shake: 40 },
    { id: 'works-frost-c1-3', kind: 'collapse', skin: 'frost', rect: [1984, 336, 32, 16], shake: 40 },
    { id: 'works-frost-c2-0', kind: 'collapse', skin: 'frost', rect: [2272, 336, 32, 16], shake: 40 },
    { id: 'works-frost-c2-1', kind: 'collapse', skin: 'frost', rect: [2304, 336, 32, 16], shake: 40 },
    { id: 'works-frost-c2-2', kind: 'collapse', skin: 'frost', rect: [2336, 336, 32, 16], shake: 40 },
    { id: 'works-frost-c2-3', kind: 'collapse', skin: 'frost', rect: [2368, 336, 32, 16], shake: 40 },
    { id: 'works-frost-relay-0', kind: 'collapse', skin: 'frost', rect: [1856, 192, 32, 16], shake: 40 },
    { id: 'works-frost-relay-1', kind: 'collapse', skin: 'frost', rect: [1888, 192, 32, 16], shake: 40 },
    { id: 'works-frost-runway-0', kind: 'collapse', skin: 'frost', rect: [1344, 96, 64, 16], shake: 30 },
    { id: 'works-frost-runway-1', kind: 'collapse', skin: 'frost', rect: [1408, 96, 64, 16], shake: 30 },
    { id: 'works-well-w0', kind: 'physics', skin: 'flux', hub: [568, 352], r: 56, pull: 1.0, grav: 0.2, delay: 0 },
    { id: 'works-well-c1', kind: 'physics', skin: 'flux', hub: [2040, 368], r: 64, pull: 1.0, grav: 0.2, delay: 0 },
    { id: 'works-well-c2', kind: 'physics', skin: 'flux', hub: [2424, 352], r: 64, pull: 1.0, grav: 0.2, delay: 0 },
    { id: 'works-well-lift', kind: 'physics', skin: 'flux', hub: [1584, 48], r: 112, pull: 1.0, grav: 0.6, delay: 0 },
    { id: 'works-well-f1', kind: 'physics', skin: 'flux', hub: [3400, 150], r: 100, pull: 1.0, grav: 0.2, delay: 0 },
    { id: 'works-well-f2', kind: 'physics', skin: 'flux', hub: [3672, 150], r: 100, pull: 1.0, grav: 0.2, delay: 0 },
    { id: 'works-well-f3', kind: 'physics', skin: 'flux', hub: [3952, 40], r: 150, pull: 1.0, grav: 0.2, delay: 30 },
];
Object.assign(LEVEL_DATA.fortress2, { gimmicks: worksGimmicks, chunks: worksChunks() });
// ---------- Zenith Citadel (final, fortress): 384x28 loop ----------
// The authored grid from docs/plans/campaign-redesign/stages/12-zenith-citadel-redesign.md ("Full layout grid"), with the metadata overlays
// removed ('+' hard-light, '_' frost, '|' laser, '/<>A' gusts and updraft, 'H' gate heads, 'O' well hub, ';' hidden air). Their records are
// in zenithGimmicks below. Six 64-column bands are cut into 16-column screen chunks; the arena copies BOSS_ROOM over solid rows.
function zenithChunks() {
    const bands = [
        // band 0: cols 0-63
        [
            '##################################..............................',
            '##############################..................................',
            '##############################.PE...............................',
            '##################################..............................',
            '##################################..............................',
            '##################################..............................',
            '##################################........C.....................',
            '######################################..################....e...',
            '########################....................####################',
            '########################....................####################',
            '########################....................####################',
            '########################....................##..................',
            '########################....................##..................',
            '################################..###....#####..................',
            '########################....................##..................',
            '########################.................g..##....@..........w..',
            '########################....................####################',
            '########################....................####################',
            '########################....................####################',
            '##################################..##########..................',
            '########################........................................',
            '########################........................................',
            '########################........................................',
            '########################............................s...........',
            '########################....................####################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
        // band 1: cols 64-127
        [
            '................................................................',
            '................................................................',
            '................................................................',
            '............................b...................................',
            '................................................................',
            '....................................t...........................',
            '....................................#.....w...........C.........',
            '..######............############################################',
            '########^^^^^^^^^^^^############################################',
            '################################################################',
            '################################################################',
            '............##..###.............................................',
            '............##..###.............................................',
            '................................................................',
            '................................................................',
            '..........s.......c..........C..................l...............',
            '##################################........############..........',
            '##################################...e....############^^^^^^^^^^',
            '################################################################',
            '................................................................',
            'g...............................................................',
            '................................................................',
            '................................................................',
            '..........J.............................w.............h.........',
            '######################..............############..############..',
            '######################^^^^^^^^^^^^^^####..........############..',
            '########################################.E.L.....###############',
            '################################################################',
        ],
        // band 2: cols 128-191
        [
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '......................l.........................................',
            '..........############################..........................',
            '^^^^^^^^^^############################..........................',
            '######################################.........g................',
            '######################################..........................',
            '..................................####..........................',
            '.................g................####................J.........',
            '..................................##############################',
            '..........t.......................##############################',
            '..........#.......................##############################',
            '######################....................######################',
            '######################..................L.######################',
            '######################............##############################',
            '..................................##############################',
            '..................................##############################',
            '..................................##############################',
            '..................................##############################',
            '...................C...........p..##############################',
            '..........######################################################',
            '...p......######################################################',
            '################################################################',
            '################################################################',
        ],
        // band 3: cols 192-255
        [
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '................................................................',
            '..........C...........................................E.P.......',
            '....################..........###..................#############',
            '.......#############^^^^^^^^^^###^^^^^^^^^^^^^^^^^^#############',
            '.......#########################################################',
            '.......#########################################################',
            '.......#########################################################',
            '.......#########################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
        // band 4: cols 256-319
        [
            '............................................................####',
            '............................................................####',
            '............H...............................b...............##..',
            '............................................................##..',
            '................................................................',
            '........................t.......................................',
            '........................#...........s.............l.............',
            '############################################################....',
            '############################################################^^^^',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
        // band 5: cols 320-383
        [
            '###.............................................################',
            '###.............................................################',
            '###.............................................#..............#',
            '###.............................................#..............#',
            '................................................#..............#',
            '................................................#..............#',
            '................................................#..............#',
            '...#######################......................#..............#',
            '^^^#######################......................D..............#',
            '#############################...................D..............#',
            '#############################.......E.P.........D..........B...#',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
            '################################################################',
        ],
    ];
    const rows = Array.from({ length: 28 }, (_, y) => bands.map(b => b[y]).join(''));
    const chunks = [];
    for (let c = 0; c < 368; c += 16)
        chunks.push(rows.map(r => r.slice(c, c + 16)));
    chunks.push([...BOSS_ROOM, ...Array.from({ length: 14 }, () => '################')]);
    return chunks;
}
// Hidden air painted as ground behind fake walls: the beam-well cellar, the gallery's far part and the lantern loft (see the plan's secrets).
const zenithHiddenCells = [[104, 25, 8, 2, '.'], [164, 16, 6, 2, '.'], [30, 1, 4, 2, '.']];
// Every record's cycle is 180 ticks on the shared clock. Beams are active while (clock + phaseOffset) mod 180 is in [45, 75); pulse windows
// are [from, to) ticks. Gates, the lift and the wells keep the Ramparts and Core Works numbers.
const zenithGimmicks = [
    { id: 'zenith-laser-l0', kind: 'strike', skin: 'laser', rect: [916, 176, 8, 80], period: 180, warning: 45, active: 30, phaseOffset: 0, delay: 0 },
    { id: 'zenith-laser-l1a', kind: 'strike', skin: 'laser', rect: [1012, 176, 8, 80], period: 180, warning: 45, active: 30, phaseOffset: 0, delay: 0 },
    { id: 'zenith-laser-l1b', kind: 'strike', skin: 'laser', rect: [1060, 176, 8, 80], period: 180, warning: 45, active: 30, phaseOffset: 156, delay: 0 },
    { id: 'zenith-laser-l1c', kind: 'strike', skin: 'laser', rect: [1108, 176, 8, 80], period: 180, warning: 45, active: 30, phaseOffset: 132, delay: 0 },
    { id: 'zenith-laser-l2', kind: 'strike', skin: 'laser', rect: [1364, 176, 8, 80], period: 180, warning: 45, active: 30, phaseOffset: 45, delay: 0 },
    { id: 'zenith-laser-l3', kind: 'strike', skin: 'laser', rect: [1700, 176, 8, 80], period: 180, warning: 45, active: 30, phaseOffset: 0, delay: 0 },
    { id: 'zenith-laser-l4a', kind: 'strike', skin: 'laser', rect: [1956, 176, 8, 80], period: 180, warning: 45, active: 30, phaseOffset: 0, delay: 0 },
    { id: 'zenith-laser-l4b', kind: 'strike', skin: 'laser', rect: [2052, 176, 8, 80], period: 180, warning: 45, active: 30, phaseOffset: 21, delay: 0 },
    { id: 'zenith-laser-b1-0', kind: 'strike', skin: 'laser', rect: [2164, 304, 8, 112], period: 180, warning: 45, active: 30, phaseOffset: 145, delay: 0 },
    { id: 'zenith-laser-b1-1', kind: 'strike', skin: 'laser', rect: [2116, 304, 8, 112], period: 180, warning: 45, active: 30, phaseOffset: 113, delay: 0 },
    { id: 'zenith-laser-b1-2', kind: 'strike', skin: 'laser', rect: [2068, 304, 8, 112], period: 180, warning: 45, active: 30, phaseOffset: 81, delay: 0 },
    { id: 'zenith-laser-b1-3', kind: 'strike', skin: 'laser', rect: [2020, 304, 8, 112], period: 180, warning: 45, active: 30, phaseOffset: 49, delay: 0 },
    { id: 'zenith-laser-well', kind: 'strike', skin: 'laser', rect: [1796, 304, 8, 128], period: 180, warning: 45, active: 30, phaseOffset: 0, delay: 0 },
    { id: 'zenith-laser-b2-0', kind: 'strike', skin: 'laser', rect: [1556, 304, 8, 96], period: 180, warning: 45, active: 30, phaseOffset: 155, delay: 0 },
    { id: 'zenith-laser-b2-1', kind: 'strike', skin: 'laser', rect: [1508, 304, 8, 96], period: 180, warning: 45, active: 30, phaseOffset: 123, delay: 0 },
    { id: 'zenith-laser-b2-2', kind: 'strike', skin: 'laser', rect: [1460, 304, 8, 96], period: 180, warning: 45, active: 30, phaseOffset: 91, delay: 0 },
    { id: 'zenith-laser-b2-3', kind: 'strike', skin: 'laser', rect: [1412, 304, 8, 96], period: 180, warning: 45, active: 30, phaseOffset: 59, delay: 0 },
    { id: 'zenith-laser-a1', kind: 'strike', skin: 'laser', rect: [1076, 0, 8, 112], period: 180, warning: 45, active: 30, phaseOffset: 95, delay: 0 },
    { id: 'zenith-laser-a2', kind: 'strike', skin: 'laser', rect: [1252, 0, 8, 128], period: 180, warning: 45, active: 30, phaseOffset: 130, delay: 0 },
    { id: 'zenith-laser-court', kind: 'strike', skin: 'laser', rect: [3140, 0, 8, 112], period: 180, warning: 45, active: 30, phaseOffset: 155, delay: 0 },
    { id: 'zenith-laser-ga', kind: 'strike', skin: 'laser', rect: [3492, 0, 8, 128], period: 180, warning: 45, active: 30, phaseOffset: 115, delay: 0 },
    { id: 'zenith-laser-lift', kind: 'strike', skin: 'laser', rect: [556, 304, 8, 76], period: 180, warning: 45, active: 30, phaseOffset: 0, delay: 0 },
    { id: 'zenith-light-b1', kind: 'pulse', skin: 'hardlight', period: 180, delay: 0, cells: [
            { rect: [137, 24, 1, 1], windows: [[0, 110]] },
            { rect: [136, 24, 1, 1], windows: [[8, 118]] },
            { rect: [135, 24, 1, 1], windows: [[16, 126]] },
            { rect: [134, 24, 1, 1], windows: [[24, 134]] },
            { rect: [133, 24, 1, 1], windows: [[32, 142]] },
            { rect: [132, 24, 1, 1], windows: [[40, 150]] },
            { rect: [131, 24, 1, 1], windows: [[48, 158]] },
            { rect: [130, 24, 1, 1], windows: [[56, 166]] },
            { rect: [129, 24, 1, 1], windows: [[64, 174]] },
            { rect: [128, 24, 1, 1], windows: [[0, 2], [72, 180]] },
            { rect: [127, 24, 1, 1], windows: [[0, 10], [80, 180]] },
            { rect: [126, 24, 1, 1], windows: [[0, 18], [88, 180]] },
        ] },
    { id: 'zenith-light-b2', kind: 'pulse', skin: 'hardlight', period: 180, delay: 0, cells: [
            { rect: [99, 24, 1, 1], windows: [[0, 110]] },
            { rect: [98, 24, 1, 1], windows: [[8, 118]] },
            { rect: [97, 24, 1, 1], windows: [[16, 126]] },
            { rect: [96, 24, 1, 1], windows: [[24, 134]] },
            { rect: [95, 24, 1, 1], windows: [[32, 142]] },
            { rect: [94, 24, 1, 1], windows: [[40, 150]] },
            { rect: [93, 24, 1, 1], windows: [[48, 158]] },
            { rect: [92, 24, 1, 1], windows: [[56, 166]] },
            { rect: [91, 24, 1, 1], windows: [[64, 174]] },
            { rect: [90, 24, 1, 1], windows: [[0, 2], [72, 180]] },
            { rect: [89, 24, 1, 1], windows: [[0, 10], [80, 180]] },
            { rect: [88, 24, 1, 1], windows: [[0, 18], [88, 180]] },
            { rect: [87, 24, 1, 1], windows: [[0, 26], [96, 180]] },
            { rect: [86, 24, 1, 1], windows: [[0, 34], [104, 180]] },
        ] },
    { id: 'zenith-light-h1', kind: 'pulse', skin: 'hardlight', period: 180, delay: 120, cells: [
            { rect: [128, 7, 1, 1], windows: [[0, 110]] },
            { rect: [129, 7, 1, 1], windows: [[8, 118]] },
            { rect: [130, 7, 1, 1], windows: [[16, 126]] },
            { rect: [131, 7, 1, 1], windows: [[24, 134]] },
            { rect: [132, 7, 1, 1], windows: [[32, 142]] },
            { rect: [133, 7, 1, 1], windows: [[40, 150]] },
            { rect: [134, 7, 1, 1], windows: [[48, 158]] },
            { rect: [135, 7, 1, 1], windows: [[56, 166]] },
            { rect: [136, 7, 1, 1], windows: [[64, 174]] },
            { rect: [137, 7, 1, 1], windows: [[0, 2], [72, 180]] },
        ] },
    { id: 'zenith-light-ga', kind: 'pulse', skin: 'hardlight', period: 180, delay: 0, cells: [
            { rect: [212, 7, 1, 1], windows: [[0, 90]] },
            { rect: [215, 7, 1, 1], windows: [[30, 120]] },
            { rect: [218, 7, 1, 1], windows: [[60, 150]] },
            { rect: [221, 7, 1, 1], windows: [[90, 180]] },
        ] },
    { id: 'zenith-light-gb', kind: 'pulse', skin: 'hardlight', period: 180, delay: 0, cells: [
            { rect: [225, 7, 1, 1], windows: [[0, 110]] },
            { rect: [226, 7, 1, 1], windows: [[8, 118]] },
            { rect: [227, 7, 1, 1], windows: [[16, 126]] },
            { rect: [228, 7, 1, 1], windows: [[24, 134]] },
            { rect: [229, 7, 1, 1], windows: [[32, 142]] },
            { rect: [230, 7, 1, 1], windows: [[40, 150]] },
            { rect: [231, 7, 1, 1], windows: [[48, 158]] },
            { rect: [232, 7, 1, 1], windows: [[56, 166]] },
        ] },
    { id: 'zenith-light-gate', kind: 'pulse', skin: 'hardlight', period: 180, delay: 0, cells: [
            { rect: [316, 7, 1, 1], windows: [[0, 50], [110, 180]] },
            { rect: [317, 7, 1, 1], windows: [[0, 50], [110, 180]] },
            { rect: [318, 7, 1, 1], windows: [[0, 50], [110, 180]] },
            { rect: [319, 7, 1, 1], windows: [[0, 50], [110, 180]] },
            { rect: [320, 7, 1, 1], windows: [[0, 50], [110, 180]] },
            { rect: [321, 7, 1, 1], windows: [[0, 50], [110, 180]] },
            { rect: [322, 7, 1, 1], windows: [[0, 50], [110, 180]] },
        ] },
    { id: 'zenith-light-stair', kind: 'pulse', skin: 'hardlight', period: 180, delay: 150, cells: [
            { rect: [31, 17, 1, 1], windows: [[0, 110]] },
            { rect: [32, 16, 1, 1], windows: [[30, 150]] },
        ] },
    { id: 'zenith-frost-f1-0', kind: 'collapse', skin: 'frost', rect: [1568, 256, 32, 16], shake: 40 },
    { id: 'zenith-frost-f1-1', kind: 'collapse', skin: 'frost', rect: [1600, 256, 32, 16], shake: 40 },
    { id: 'zenith-frost-f1-2', kind: 'collapse', skin: 'frost', rect: [1632, 256, 32, 16], shake: 40 },
    { id: 'zenith-frost-f1-3', kind: 'collapse', skin: 'frost', rect: [1664, 256, 32, 16], shake: 40 },
    { id: 'zenith-frost-f2-0', kind: 'collapse', skin: 'frost', rect: [1888, 256, 32, 16], shake: 40 },
    { id: 'zenith-frost-f2-1', kind: 'collapse', skin: 'frost', rect: [1920, 256, 32, 16], shake: 40 },
    { id: 'zenith-frost-f2-2', kind: 'collapse', skin: 'frost', rect: [1952, 256, 32, 16], shake: 40 },
    { id: 'zenith-frost-f2-3', kind: 'collapse', skin: 'frost', rect: [1984, 256, 32, 16], shake: 40 },
    { id: 'zenith-frost-f2-4', kind: 'collapse', skin: 'frost', rect: [2016, 256, 32, 16], shake: 40 },
    { id: 'zenith-frost-updraft-0', kind: 'collapse', skin: 'frost', rect: [592, 208, 32, 16], shake: 40 },
    { id: 'zenith-frost-updraft-1', kind: 'collapse', skin: 'frost', rect: [624, 208, 32, 16], shake: 40 },
    { id: 'zenith-gust-hall', kind: 'force', skin: 'blower', dir: [1, 0], rect: [2400, 176, 192, 96], delay: 0 },
    { id: 'zenith-updraft-spire', kind: 'force', skin: 'blower', dir: [0, -1], rect: [608, 96, 32, 112], delay: 0 },
    { id: 'zenith-gust-g1', kind: 'force', skin: 'blower', dir: [1, -1], rect: [896, 32, 160, 96], delay: 0 },
    { id: 'zenith-gust-g2', kind: 'force', skin: 'blower', dir: [1, -1], rect: [1152, 32, 192, 96], delay: 0 },
    { id: 'zenith-wind-h1', kind: 'force', skin: 'blower', dir: [-1, 0], rect: [2032, 48, 192, 64], delay: 0 },
    { id: 'zenith-gust-gc', kind: 'force', skin: 'blower', dir: [1, -1], rect: [3728, 32, 160, 96], delay: 31 },
    { id: 'zenith-gate-p1', kind: 'crusher', skin: 'portcullis', rect: [1248, 160, 32, 96], delay: 0 },
    { id: 'zenith-lift-spire', kind: 'crusher', skin: 'portcullis', rect: [544, 272, 32, 128], delay: 0 },
    { id: 'zenith-gate-last', kind: 'crusher', skin: 'portcullis', rect: [5088, 16, 32, 96], delay: 0 },
    { id: 'zenith-well-lantern', kind: 'physics', skin: 'flux', hub: [536, 30], r: 44, pull: 1.0, grav: 0.2, delay: 0 },
    { id: 'zenith-well-court', kind: 'physics', skin: 'flux', hub: [3128, 86], r: 100, pull: 1.0, grav: 0.2, delay: 0 },
];
Object.assign(LEVEL_DATA.final, { gimmicks: zenithGimmicks, chunks: zenithChunks() });
// ---------- Loading & prerender ----------
function loadLevel(id) {
    const def = LEVEL_DATA[id];
    if (!def || !Array.isArray(def.chunks))
        throw new Error('Stage map is not available: ' + id);
    const LH = Math.max(14, ...def.chunks.map(ch => ch.length));
    if (!Number.isInteger(LH) || LH < 14)
        throw new Error('Invalid stage map height: ' + id);
    const rows = Array.from({ length: LH }, () => '');
    for (const ch of def.chunks) {
        const w = Math.max(...ch.map(r => r.length));
        for (let y = 0; y < LH; y++)
            rows[y] += (ch[y] || '').padEnd(w, '.');
    }
    const LW = rows[0].length;
    const t = new Uint8Array(LW * LH);
    const L = { id, def, theme: def.theme, w: LW, h: LH, t, spawns: [], checkpoints: [], lava: [], door: null, start: { x: 32, y: 160 } };
    for (let y = 0; y < LH; y++)
        for (let x = 0; x < LW; x++) {
            const c = rows[y][x];
            if (TILE_CHARS[c]) {
                t[y * LW + x] = TILE_CHARS[c];
                if (c === '~')
                    L.lava.push([x, y]);
                if (c === 'D') {
                    if (!L.door)
                        L.door = { col: x, top: y, bot: y, h: 48, state: 'closed' };
                    L.door.bot = y;
                }
            }
            else if (c === '@')
                L.start = { x: x * 16 + 8, y: (y + 1) * 16 };
            else if (c === 'C')
                L.checkpoints.push({ x: x * 16 + 8, y: (y + 1) * 16, on: false });
            else if (c !== '.')
                L.spawns.push({ k: c, x: x * 16 + 8, y: (y + 1) * 16, ent: null, seen: false, gone: false });
        }
    L.bossRoomX = L.door ? L.door.col * 16 : LW * 16 - BOSS_W;
    L.bossRoomY = L.door ? (L.door.bot + 1) * 16 - 176 : (def.bossRoomY === undefined ? 0 : def.bossRoomY);
    if (!Number.isInteger(L.bossRoomY) || L.bossRoomY < 0 || L.bossRoomY + H > LH * 16)
        throw new Error('Invalid boss arena view: ' + id);
    installWorldMetadata(L, rows);
    // prerender static tiles: per-pixel autotiling (caps on exposed tops, lit/shaded sides, rounded corners)
    const th = buildTheme(def.theme), T = id === 'fortress1' ? RAMPARTS_TERRAIN : th.terrain;
    L.theme = def.theme;
    L.th = th;
    const PW = LW * 16, PH = LH * 16;
    L.canvas = makeCanvas(PW, PH);
    const g = L.canvas.getContext('2d');
    const img = g.createImageData(PW, PH), px = new Uint32Array(img.data.buffer);
    const cache = new Map();
    const C = (hex, f = 1) => {
        const k = f === 1 ? hex : hex + f;
        let v = cache.get(k);
        if (v === undefined) {
            const shaded = f === 1 ? hex : shade(hex, f);
            const n = parseInt((id === 'fortress1' && f !== 1 ? rampartsNearestTerrainColor(shaded) : id === 'hub' && def.theme === 'base' && f !== 1 ? baseTerrainColor(shaded) : shaded).slice(1), 16);
            v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
            cache.set(k, v);
        }
        return v;
    };
    // Hidden rooms are air painted as ground: they count as solid mass for exposure and depth,
    // so no cap, edge or shading change outlines them before their slabs fall.
    const hiddenRects = id === 'intro' ? highwayHiddenCells : id === 'elec' ? stormHiddenCells : id === 'earth' ? quarryHiddenCells : id === 'water' ? aqueductHiddenCells : id === 'nature' ? natureHiddenCells : id === 'gravity' ? jackpotHiddenCells : id === 'fortress1' ? rampartsHiddenCells : id === 'fortress2' ? worksHiddenCells : id === 'final' ? zenithHiddenCells : [];
    const hidden = (x, y) => hiddenRects.some(([hx, hy, hw, hh]) => x >= hx && x < hx + hw && y >= hy && y < hy + hh);
    L.fakeWalls = [
        ...(id === 'water' ? aqueductFakeCells : hiddenRects).map(([x, y, w, h]) => [x * 16, y * 16, w * 16, h * 16]),
        ...(def.fakeWalls || []),
    ];
    const isS = (x, y) => { const v = tileAt2(L, x, y); return v === 1 || v === 2 || v === 6 || v === 7 || hidden(x, y); };
    if (id === 'fortress1')
        prepareRampartsTerrain(L, (x, y) => tileAt2(L, x, y) === T_SOLID || hidden(x, y));
    if (id === 'gravity')
        jackpotPanelMask((x, y) => isS(x, y) && (tileAt2(L, x, y) !== T_ALT || hidden(x, y)));
    // 4-neighbour tile distance to open air, capped at 3 (map edges count as solid).
    const depth = new Uint8Array(LW * LH);
    // Alternate tiles may be open girders, so they count as air here (not for exposed tops);
    // intact slabs and cracked blocks look like solid road and wall, so they count as mass.
    for (let i = 0; i < depth.length; i++) {
        const x = i % LW, y = Math.floor(i / LW);
        depth[i] = (isS(x, y) && (t[i] !== T_ALT || hidden(x, y))) || t[i] === T_SLAB || t[i] === T_CRACK ? 3 : 0;
    }
    for (let pass = 1; pass < 3; pass++)
        for (let ty = 0; ty < LH; ty++)
            for (let tx = 0; tx < LW; tx++) {
                const i = ty * LW + tx;
                if (!depth[i])
                    continue;
                let m = 3;
                for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                    const x = tx + dx, y = ty + dy;
                    if (x >= 0 && y >= 0 && x < LW && y < LH)
                        m = Math.min(m, depth[y * LW + x]);
                }
                depth[i] = Math.min(depth[i], m + 1);
            }
    for (let ty = 0; ty < LH; ty++)
        for (let tx = 0; tx < LW; tx++) {
            const v = t[ty * LW + tx], masked = hidden(tx, ty);
            if (v !== 1 && v !== 2 && v !== 6 && !(masked && v === T_EMPTY))
                continue;
            const exposed = (x, y) => !masked && !isS(x, y);
            const up = ty > 0 && exposed(tx, ty - 1), dn = ty < LH - 1 && exposed(tx, ty + 1), lf = exposed(tx - 1, ty), rt = exposed(tx + 1, ty);
            const kind = v === 2 ? 'alt' : v === 6 && T.ice ? 'ice' : 'wall';
            const cap = up || (!!T.openAlt && ty > 0 && t[(ty - 1) * LW + tx] === T_ALT && !hidden(tx, ty - 1));
            for (let ly = 0; ly < 16; ly++)
                for (let lx = 0; lx < 16; lx++) {
                    const X = tx * 16 + lx, Y = ty * 16 + ly;
                    let col = null;
                    if (kind === 'alt')
                        col = T.alt(X, Y, lx, ly) || (masked ? T.wall(X, Y, depth[ty * LW + tx]) : null);
                    else if (kind === 'ice')
                        col = T.ice(X, Y, lx, ly);
                    else {
                        if (cap)
                            col = T.top(X, Y, ly);
                        if (!col)
                            col = T.wall(X, Y, depth[ty * LW + tx]);
                    }
                    if (!col)
                        continue;
                    let f = 1;
                    if (lf && lx === 0 && !(cap && ly < 6))
                        f = 1.22;
                    if (rt && lx === 15)
                        f = 0.68;
                    if (dn && ly >= 14)
                        f = ly === 15 ? 0.52 : 0.74;
                    px[Y * PW + X] = C(col, f);
                }
            const cut = (x, y) => { px[(ty * 16 + y) * PW + tx * 16 + x] = 0; };
            if (up && lf && !isS(tx - 1, ty - 1)) {
                cut(0, 0);
                cut(1, 0);
                cut(0, 1);
            }
            if (up && rt && !isS(tx + 1, ty - 1)) {
                cut(15, 0);
                cut(14, 0);
                cut(15, 1);
            }
            if (dn && lf && !isS(tx - 1, ty + 1)) {
                cut(0, 15);
                cut(1, 15);
                cut(0, 14);
            }
            if (dn && rt && !isS(tx + 1, ty + 1)) {
                cut(15, 15);
                cut(14, 15);
                cut(15, 14);
            }
            // icicles hanging under exposed ice-stage ledges
            if (def.theme === 'ice' && dn && tileAt2(L, tx, ty + 1) === T_EMPTY) {
                // tapered icicles on a 5 px rhythm, hashed per slot for presence and length
                for (const lx of [2, 7, 12]) {
                    const X = tx * 16 + lx, r = hash2(X, ty * 3 + 1);
                    if (r > 0.55)
                        continue;
                    const len = 4 + Math.floor(hash2(X, ty) * 6) * 2;
                    for (let k = 0; k < len; k++)
                        for (let dx = 0; dx < 3; dx++) {
                            const c = glacierIciclePx(dx, k, len);
                            if (c)
                                px[(ty * 16 + 16 + k) * PW + X + dx] = C(c);
                        }
                }
            }
        }
    g.putImageData(img, 0, 0);
    for (let ty = 0; ty < LH; ty++)
        for (let tx = 0; tx < LW; tx++) {
            const v = t[ty * LW + tx];
            if (v === T_SPIKE)
                g.drawImage(th.tiles.spike, tx * 16, ty * 16);
            if (v === T_SPIKED)
                g.drawImage(th.tiles.spikeD, tx * 16, ty * 16);
        }
    if (id === 'intro')
        paintHighwayRuins(g, L);
    if (id === 'fire')
        paintFoundryDetails(g, L);
    if (id === 'ice')
        paintGlacierDetails(g, L);
    if (id === 'elec')
        paintStormDetails(g, L);
    if (id === 'wind')
        paintWindDetails(g, L);
    if (id === 'earth')
        paintQuarryDetails(g, L);
    if (id === 'water')
        paintAqueductDetails(g, L);
    if (id === 'final')
        paintZenithBackWalls(g, L);
    if (id === 'fortress1')
        paintRampartsBackWalls(g, L);
    if (id === 'fortress2')
        paintWorksBackWalls(g, L);
    if (id === 'hub' && def.theme === 'base')
        paintBaseBackWalls(g, L);
    if (id === 'nature')
        bioforgeFinishLevel(L);
    if (id === 'gravity')
        paintJackpotDetails(g, L);
    return L;
}
// Highway Ruins static details; modules and ramps live in stage-art.ts. Back walls are painted
// first; piers, girders and gantry posts go behind terrain (destination-over fills only air
// pixels); rails, edges and fittings go in front.
const highwayInteriors = [[49, 15, 3, 3], [115, 21, 3, 2], [165, 13, 6, 10]];
function paintHighwayRuins(g, L) {
    const art = highwaySprites(), R = HIGHWAY_RIG;
    const fill = (col, x, y, w, h) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const empty = (col, row) => tileAt2(L, col, row) === T_EMPTY;
    const solid = (col, row) => isSolidT(tileAt2(L, col, row));
    paintHighwayBackWall(g, L);
    // Rear structures are painted normally on their own layer, then composited behind the terrain.
    const back = makeCanvas(L.w * 16, L.h * 16), b = back.getContext('2d');
    // Underpass: girders under the remaining deck, round piers every 12 columns.
    for (let col = 40; col < 152; col++)
        if (solid(col, 12) && empty(col, 13))
            paintHighwayGirder(b, col * 16, col * 16 + 16, 208);
    for (let col = 44; col < 152; col += 12)
        paintHighwayPier(b, col * 16 + 4, 208, 368);
    // Sign gantry lattice posts stand under both ends of each beam.
    for (const [col, w] of [[188, 8], [252, 10]])
        for (const x of [col * 16 + 2, (col + w) * 16 - 10])
            paintHighwayGantryPost(b, x, 66, 176);
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(back, 0, 0);
    g.globalCompositeOperation = 'source-over';
    // Guardrails on the deck; broken spans point at the open joints and gaps.
    for (let col = 1; col < 303; col += 6) {
        if (!isSolidT(tileAt2(L, col, 11)) || !empty(col, 10) || !empty(col + 1, 10))
            continue;
        const broken = !isSolidT(tileAt2(L, col + 2, 11)) || !isSolidT(tileAt2(L, col - 1, 11));
        g.drawImage((broken ? art.brokenRail : art.rail).c, col * 16 - 8, 156);
    }
    for (const row of [11, 23])
        for (let x = 1; x < 304; x++) {
            if (tileAt2(L, x, row) !== T_SOLID || !empty(x, row - 1))
                continue;
            const left = empty(x - 1, row), right = empty(x + 1, row);
            if (left || right)
                g.drawImage((left ? art.edge.f : art.edge.c), x * 16, row * 16);
        }
    // Maintenance rungs and a lamp on the pier face, visible through the open joint.
    for (let y = 210; y < 238; y += 6) {
        fill(R.k, 822, y + 1, 8, 1);
        fill(R.l, 822, y, 8, 1);
        fill(R.h, 822, y, 1, 1);
    }
    rigLamp(g, 826, 199, R);
    // Free-standing ride lift guide rails from the upper stop down to the street, capped, with buffers.
    for (const lift of L.gimmicks.filter((item) => item.kind === 'platform')) {
        const top = Math.min(lift.topY0, lift.topY1) - 24, bottom = Math.max(lift.topY0, lift.topY1);
        const left = lift.centerX0 - 22, right = lift.centerX0 + 18;
        rigRod(g, left, top, bottom, 4, R);
        rigRod(g, right, top, bottom, 4, R);
        for (const x of [left - 1, right - 1])
            rigHazard(g, x, bottom - 6, 6, 6, R);
        for (const x of [left - 2, right - 2]) {
            fill(R.k, x, top - 3, 8, 3);
            fill(R.l, x, top - 3, 8, 1);
        }
    }
}
// Interiors carved into the deck and embankment read as indoors: tiled back wall, a lintel under
// ceilings, a kerb over floors, dithered terrain shadows and a jamb where the room opens outside.
function paintHighwayBackWall(g, L) {
    const art = highwayWallArt(), C = HIGHWAY_WALL;
    const solid = (col, row) => isSolidT(tileAt2(L, col, row));
    const inside = (col, row) => highwayInteriors.some(([x, y, w, h]) => col >= x && col < x + w && row >= y && row < y + h);
    const dither = (x, y, w, h) => {
        g.fillStyle = C.k;
        for (let j = 0; j < h; j++)
            for (let i = j & 1; i < w; i += 2)
                g.fillRect(x + i, y + j, 1, 1);
    };
    for (const [x0, y0, w, h] of highwayInteriors)
        for (let row = y0; row < y0 + h; row++)
            for (let col = x0; col < x0 + w; col++) {
                if (tileAt2(L, col, row) !== T_EMPTY)
                    continue;
                const x = col * 16, y = row * 16, variant = Math.floor(hash2(col >> 1, row >> 1) * 4);
                g.drawImage(art.panels[variant], (col & 1) * 16, (row & 1) * 16, 16, 16, x, y, 16, 16);
                if (solid(col, row - 1))
                    g.drawImage(art.lintel, x, y);
                if (solid(col, row + 1))
                    g.drawImage(art.kerb, x, y);
                if (solid(col, row - 1))
                    dither(x, y + 11, 16, 2);
                if (solid(col - 1, row))
                    dither(x, y, 2, 16);
                // jambs where the room opens to the outside
                if (!solid(col + 1, row) && !inside(col + 1, row)) {
                    g.fillStyle = C.l;
                    g.fillRect(x + 13, y, 1, 16);
                    g.fillStyle = C.k;
                    g.fillRect(x + 14, y, 2, 16);
                }
                if (!solid(col - 1, row) && !inside(col - 1, row)) {
                    g.fillStyle = C.k;
                    g.fillRect(x, y, 2, 16);
                    g.fillStyle = C.h;
                    g.fillRect(x + 2, y, 1, 16);
                }
            }
    // one caged lamp under each ceiling, and a junction box in the deck recess
    for (const [x0, y0, w] of highwayInteriors)
        g.drawImage(art.lamp, (x0 + (w >> 1)) * 16 + 4, y0 * 16 + 10);
    g.drawImage(art.box, 168 * 16 + 3, 18 * 16 + 4);
}
// Interior air cells (below the roof, inside the furnace mass) get a dark rear
// wall so carved rooms read as indoors; outdoor roof/bridge keeps the sky.
const foundryInterior = (col, row) => col < 192 && (row >= 13 || col >= 52);
function paintFoundryBackWall(g, L) {
    const art = foundryWallArt(), C = FOUNDRY_WALL;
    const solid = (col, row) => isSolidT(tileAt2(L, col, row));
    const dither = (x, y, w, h, col, step = 2) => {
        g.fillStyle = col;
        for (let j = 0; j < h; j++)
            for (let i = (j & 1) * (step >> 1); i < w; i += step)
                g.fillRect(x + i, y + j, 1, 1);
    };
    const air = (col, row) => tileAt2(L, col, row) === T_EMPTY && foundryInterior(col, row);
    // Wall gauges stay clear of steam stations, which carry their own pressure gauge.
    const nearStation = (x, y) => L.gimmicks.some(s => s.kind === 'force' && !!s.rect && x > s.rect[0] - 48 && x < s.rect[0] + s.rect[2] + 16 && y > s.rect[1] + s.rect[3] - 48 && y < s.rect[1] + s.rect[3] + 16);
    // Structural frame: columns every 12 tiles, beams every 6 rows; panels fill between and
    // furnace ports/gauges keep the same rhythm instead of scattering at random.
    for (let row = 0; row < L.h; row++)
        for (let col = 0; col < 304; col++) {
            if (tileAt2(L, col, row) === T_ALT && foundryInterior(col, row)) {
                // open girders: panel and column drawn behind the truss pixels already in place
                g.globalCompositeOperation = 'destination-over';
                if (col % 12 === 0)
                    g.drawImage(art.lattice, col * 16, row * 16);
                g.drawImage(art.panels[foundryPanelVariant(col, row)], (col & 1) * 16, (row & 1) * 16, 16, 16, col * 16, row * 16, 16, 16);
                g.globalCompositeOperation = 'source-over';
                continue;
            }
            if (!air(col, row))
                continue;
            const x = col * 16, y = row * 16, column = col % 12 === 0, bay = col % 12;
            const ceiling = solid(col, row - 1) && solid(col, row - 2), floor = solid(col, row + 1);
            g.drawImage(art.panels[foundryPanelVariant(col, row)], (col & 1) * 16, (row & 1) * 16, 16, 16, x, y, 16, 16);
            if ((row % 6 === 3 && !ceiling) || air(col, row) && tileAt2(L, col, row - 1) === T_EMPTY && !foundryInterior(col, row - 1))
                g.drawImage(art.beam, x, y);
            if (column)
                g.drawImage(art.lattice, x, y);
            else if (ceiling)
                g.drawImage(art.pipes, x, y);
            else if (bay === 6 && row % 6 === 1 && !floor)
                g.drawImage(art.grate, x, y);
            else if ((bay === 3 || bay === 9) && row % 6 === 5 && !floor && hash2(col, row) < 0.5 && !nearStation(x, y))
                g.drawImage(art.gauge, x + 4, y + 2);
            if (floor)
                g.drawImage(art.skirt, x, y);
            // terrain and columns cast a short dithered shadow down and to the right
            if (solid(col, row - 1))
                dither(x, y, 16, 3, C.k);
            if (solid(col - 1, row))
                dither(x, y, 2, 16, C.k);
            if (bay === 1)
                dither(x, y, 1, 16, C.k);
        }
    // Lava lights the wall above it by remapping wall colours to warm counterparts
    // (a palette swap, not alpha), in two tiers with dithered boundaries.
    const PW = L.w * 16, tier = new Uint8Array(PW * L.h * 16), cells = new Set();
    for (const [col, row] of L.lava) {
        if (tileAt2(L, col, row - 1) === T_LAVA)
            continue;
        for (const dc of [-1, 0, 1])
            for (let k = 1; k <= 3; k++) {
                const c = col + dc, r = row - k;
                if (!air(c, r))
                    break;
                cells.add(r * L.w + c);
                for (let y = 0; y < 16; y++)
                    for (let x = 0; x < 16; x++) {
                        const d = row * 16 - (r * 16 + y) + (dc ? 12 : 0), ch = (x + y) & 1;
                        const t = d < 12 ? 2 : d < 20 ? (ch ? 2 : 1) : d < 32 ? 1 : d < 40 && ch ? 1 : 0;
                        const i = (r * 16 + y) * PW + c * 16 + x;
                        if (t > tier[i])
                            tier[i] = t;
                    }
            }
    }
    const warm = [FOUNDRY_WALL_WARM1, FOUNDRY_WALL_WARM2].map(m => new Map(Object.entries(m).map(([k, v]) => [hexRGB(C[k]), hexRGB(v)])));
    for (const cell of cells) {
        const c = cell % L.w, r = (cell - c) / L.w, img = g.getImageData(c * 16, r * 16, 16, 16), d = img.data;
        for (let y = 0; y < 16; y++)
            for (let x = 0; x < 16; x++) {
                const t = tier[(r * 16 + y) * PW + c * 16 + x];
                if (!t)
                    continue;
                const o = (y * 16 + x) * 4, to = warm[t - 1].get((d[o] << 16) | (d[o + 1] << 8) | d[o + 2]);
                if (to !== undefined) {
                    d[o] = to >> 16;
                    d[o + 1] = (to >> 8) & 255;
                    d[o + 2] = to & 255;
                }
            }
        g.putImageData(img, c * 16, r * 16);
    }
}
function paintFoundryDetails(g, L) {
    paintFoundryBackWall(g, L);
    paintFoundryShelves(g, L);
    for (const station of L.gimmicks) {
        if (station.kind === 'crusher')
            paintFoundryPress(g, L, station.rect);
        if (station.kind === 'force')
            paintFoundrySteam(g, station.rect);
    }
    const R = FOUNDRY_RIG;
    // Lift guide rails rise from the bottom stop to the hoist beam drawn above the top stop
    // (world-art.ts), with wall brackets on a 32 px rhythm, buffers and amber landing lamps.
    for (const lift of L.gimmicks.filter((item) => item.kind === 'platform' && item.topY0 !== item.topY1)) {
        const top = Math.min(lift.topY0, lift.topY1) - 34, bottom = Math.max(lift.topY0, lift.topY1) + lift.height + 4;
        const left = lift.centerX0 - 22, right = lift.centerX0 + 18;
        rigRod(g, left, top, bottom);
        rigRod(g, right, top, bottom);
        for (let y = Math.ceil(top / 32) * 32 + 8; y < bottom - 6; y += 32) {
            rigBracket(g, left - 5, y, 6);
            rigBracket(g, right + 3, y, 6);
        }
        for (const x of [left - 1, right - 1]) {
            rigHazard(g, x, bottom - 6, 6, 6);
            rigFill(g, R.k, x, bottom, 6, 1);
        }
        for (const stop of [lift.topY0, lift.topY1]) {
            rigLamp(g, left - 5, stop - 10);
            rigLamp(g, right + 9, stop - 10);
        }
    }
    // Ladle carriers ride a track beam under the deck, with end buffers and lamp posts.
    for (const carrier of L.gimmicks.filter((item) => item.kind === 'platform' && item.topY0 === item.topY1)) {
        const start = carrier.centerX0, travel = carrier.centerX1 - start;
        const y = carrier.topY0 + carrier.height + 3, x0 = start - 24, w = travel + 48;
        rigFill(g, R.k, x0, y - 1, w, 6);
        rigFill(g, R.h, x0, y, w, 1);
        rigFill(g, R.l, x0, y + 1, w, 1);
        rigFill(g, R.m, x0, y + 2, w, 1);
        rigFill(g, R.d, x0, y + 3, w, 1);
        for (let x = x0 + 6; x < x0 + w - 4; x += 16) {
            rigFill(g, R.s, x, y + 2, 1, 1);
            rigFill(g, R.k, x + 1, y + 3, 1, 1);
        }
        for (const x of [x0 - 4, x0 + w])
            rigHazard(g, x, y - 3, 4, 8);
        for (const x of [start - 20, start + travel + 20]) {
            rigRod(g, x - 1, carrier.topY0 - 18, y - 1, 3);
            rigLamp(g, x, carrier.topY0 - 24);
        }
    }
}
// Rear machinery is open and sits between the back wall and terrain in contrast.
// A riveted crown mounts each press to the ceiling; polished guide columns reach the
// nearest support below; a hazard-striped die plate marks the crush zone in the floor.
function paintFoundryPress(g, L, rect) {
    const [x, y, w, h] = rect, floor = y + h, R = FOUNDRY_RIG;
    for (const X of [x - 9, x + w + 5]) {
        let support = floor;
        while (support < L.h * 16 && !isSolidT(tileAt2(L, Math.floor(X / 16), Math.floor(support / 16))))
            support += 16;
        rigRod(g, X, y, support);
        for (let Y = y + 14; Y < support - 6; Y += 24) {
            rigFill(g, R.k, X - 1, Y, 6, 3);
            rigFill(g, R.l, X - 1, Y, 6, 1);
            rigFill(g, R.m, X, Y + 1, 4, 1);
        }
        rigFill(g, R.k, X - 2, support - 3, 8, 3);
        rigFill(g, R.l, X - 2, support - 3, 8, 1);
    }
    // crown housing over the ram, bolted into the ceiling
    const cx0 = x - 12, cw = w + 24;
    rigFill(g, R.k, cx0, y - 12, cw, 14);
    rigFill(g, R.b, cx0 + 1, y - 11, cw - 2, 8);
    rigFill(g, R.l, cx0 + 1, y - 11, cw - 2, 1);
    rigFill(g, R.m, cx0 + 1, y - 10, cw - 2, 1);
    rigFill(g, R.d, cx0 + 1, y - 4, cw - 2, 1);
    for (let X = cx0 + 3; X < cx0 + cw - 3; X += 8) {
        rigFill(g, R.h, X, y - 8, 1, 1);
        rigFill(g, R.k, X + 1, y - 7, 1, 1);
    }
    rigHazard(g, cx0 + 1, y - 3, cw - 2, 4);
    // die plate set into the floor below the tread
    rigFill(g, R.k, x - 4, floor + 5, w + 8, 6);
    rigHazard(g, x - 3, floor + 6, w + 6, 4);
}
function paintFoundrySteam(g, rect) {
    const [x, y, w, h] = rect, floor = y + h, R = FOUNDRY_RIG;
    // A buried finned heat exchanger feeds the grate; its pressure line and gauge stand beside the jet.
    rigFill(g, R.k, x - 6, floor + 3, w + 12, 12);
    rigFill(g, R.b, x - 5, floor + 4, w + 10, 10);
    rigFill(g, R.h, x - 5, floor + 4, w + 10, 1);
    rigFill(g, R.m, x - 5, floor + 5, w + 10, 1);
    for (let X = x - 3; X < x + w + 3; X += 4) {
        rigFill(g, R.l, X, floor + 7, 1, 6);
        rigFill(g, R.k, X + 2, floor + 7, 1, 6);
    }
    for (const X of [x - 4, x + w + 2]) {
        rigFill(g, R.s, X, floor + 5, 1, 1);
        rigFill(g, R.k, X + 1, floor + 6, 1, 1);
    }
    // pressure line: riser, elbow and feed into the exchanger
    rigRod(g, x - 16, floor - 18, floor + 12);
    rigFill(g, R.k, x - 16, floor + 7, 12, 5);
    rigFill(g, R.h, x - 15, floor + 8, 11, 1);
    rigFill(g, R.m, x - 15, floor + 9, 11, 1);
    rigFill(g, R.d, x - 15, floor + 10, 11, 1);
    for (const Y of [floor - 12, floor - 2])
        rigBracket(g, x - 18, Y, 8);
    // round pressure gauge: light face, dark needle, red limit mark
    const gx = x - 14, gy = floor - 23;
    for (let j = -4; j <= 4; j++)
        for (let i = -4; i <= 4; i++) {
            const d = i * i + j * j;
            if (d > 20)
                continue;
            rigFill(g, d > 12 ? R.k : d > 9 ? (i + j < 0 ? R.h : R.d) : R.s, gx + i, gy + j, 1, 1);
        }
    rigFill(g, R.k, gx, gy - 1, 1, 2);
    rigFill(g, R.k, gx + 1, gy - 2, 1, 1);
    rigFill(g, '#c03020', gx + 2, gy - 2, 1, 1);
    rigFill(g, R.k, gx - 1, gy + 1, 3, 1);
    // grate mounting lugs
    for (const X of [x - 3, x + w]) {
        rigFill(g, R.k, X, floor - 2, 3, 5);
        rigFill(g, R.l, X, floor - 2, 2, 1);
    }
}
// Ceiling trim: a riveted lip under every exposed underside, with hanger clips every 32 px.
function paintFoundryShelves(g, L) {
    const R = FOUNDRY_RIG;
    for (let row = 1; row < L.h - 1; row++)
        for (let col = 1; col < 304; col++) {
            if (tileAt2(L, col, row) !== T_SOLID || tileAt2(L, col, row + 1) !== T_EMPTY)
                continue;
            const x = col * 16, y = (row + 1) * 16;
            rigFill(g, R.k, x, y - 5, 16, 1);
            rigFill(g, R.m, x, y - 4, 16, 1);
            rigFill(g, R.d, x, y - 3, 16, 1);
            rigFill(g, R.k, x, y - 2, 16, 1);
            for (const X of [x + 3, x + 11])
                rigFill(g, R.l, X, y - 4, 1, 1);
            if (col % 2 === 0) {
                rigFill(g, R.k, x + 5, y, 6, 3);
                rigFill(g, R.m, x + 6, y, 4, 1);
                rigFill(g, R.d, x + 6, y + 1, 4, 1);
            }
        }
}
// The relay cabinet's cache is air painted as cabinet until its seal is shot open.
const stormHiddenCells = [[139, 13, 3, 2, '.']];
// Carved interiors paint a back wall; the yard, roof and the shaft above the roof show the storm sky.
const stormInteriors = [
    [47, 21, 2, 4], [49, 18, 31, 7], [59, 14, 2, 4], [55, 11, 6, 3], // doorway, corridor, battery shaft and room
    [80, 7, 32, 18], [112, 9, 44, 7], // hall, gallery and trench
    [199, 12, 2, 5], [177, 17, 24, 9], // cooling well below the roof, vault
    [240, 11, 8, 14], [248, 18, 56, 8], // elevator shaft, capacitor bank and pit
];
// Ceiling-mounted arc emitters as [x, ceiling y]; roof rods use their crossbars instead.
const stormEmitters = [[868, 288], [1076, 288], [1156, 288], [2372, 144], [2436, 144], [4188, 288], [4316, 288]];
const stormWithin = ([x, y, w, h], col, row) => col >= x && col < x + w && row >= y && row < y + h;
// Indoor rects: the carved interiors plus the arena behind the boss door.
function stormRooms(L) {
    return L.door ? [...stormInteriors, [L.door.col + 1, L.bossRoomY / 16, L.w - L.door.col - 1, H / 16]] : stormInteriors;
}
// Rain falls only outdoors: never over terrain, interiors, the arena or the hidden cabinet.
function stormSheltered(L, x, y) {
    const col = Math.floor(x / 16), row = Math.floor(y / 16), v = tileAt2(L, col, row);
    if (v !== T_EMPTY && v !== T_SPIKE && v !== T_SPIKED)
        return true;
    return stormRooms(L).some(r => stormWithin(r, col, row)) || stormHiddenCells.some(r => stormWithin(r, col, row));
}
// From this column east (capacitor bank and arena) the back wall carries capacitor cans.
const stormCoreCol = 248;
// Back walls, rod masts and lift rails are painted on a scratch layer and drawn behind the terrain
// once; emitter sockets and ground terminals then go in front. Modules and ramps live in stage-art.ts.
function paintStormDetails(g, L) {
    const open = (col, row) => { const v = tileAt2(L, col, row); return v === T_EMPTY || v === T_CRACK; };
    const solid = (col, row) => !open(col, row) && isSolidT(tileAt2(L, col, row));
    const within = stormWithin, rooms = stormRooms(L);
    const outside = (col, row) => open(col, row) && !rooms.some(r => within(r, col, row));
    const back = makeCanvas(L.w * 16, L.h * 16), b = back.getContext('2d'), C = STORM_WALL;
    const fill = (col, x, y, w, h) => { b.fillStyle = col; b.fillRect(x, y, w, h); };
    const dither = (x, y, w, h, col) => {
        b.fillStyle = col;
        for (let j = 0; j < h; j++)
            for (let i = j & 1; i < w; i += 2)
                b.fillRect(x + i, y + j, 1, 1);
    };
    const done = new Set(), glows = [];
    for (const [x0, y0, w, h] of rooms)
        for (let row = y0; row < y0 + h; row++)
            for (let col = x0; col < x0 + w; col++) {
                if (!open(col, row) || done.has(row * L.w + col) || stormHiddenCells.some(r => within(r, col, row)))
                    continue;
                done.add(row * L.w + col);
                const x = col * 16, y = row * 16, ceiling = solid(col, row - 1), floor = solid(col, row + 1);
                paintStormWallCell(b, col, row, ceiling, floor, col >= stormCoreCol, glows);
                // terrain casts a short dithered shadow down and to the right
                if (ceiling)
                    dither(x, y, 16, 3, C.k);
                if (solid(col - 1, row))
                    dither(x, y, 2, 16, C.k);
                // where a room opens to the outside it ends in a member: a beam above, jambs at the sides
                if (outside(col, row - 1))
                    b.drawImage(stormWallArt().beam, x, y);
                if (outside(col + 1, row)) {
                    fill(C.l, x + 13, y, 1, 16);
                    fill(C.k, x + 14, y, 2, 16);
                }
                if (outside(col - 1, row)) {
                    fill(C.k, x, y, 2, 16);
                    fill(C.h, x + 2, y, 1, 16);
                }
            }
    stormCapacitorLight(b, L.w * 16, L.h * 16, glows);
    for (const gm of L.gimmicks) {
        // roof lightning rods: lattice legs under each alternate-tile crossbar
        if (gm.kind === 'strike' && gm.rect && tileAt2(L, gm.rect[0] >> 4, (gm.rect[1] >> 4) - 1) === T_ALT) {
            const row = (gm.rect[1] >> 4) - 1;
            let c0 = gm.rect[0] >> 4, c1 = c0;
            while (tileAt2(L, c0 - 1, row) === T_ALT)
                c0--;
            while (tileAt2(L, c1 + 1, row) === T_ALT)
                c1++;
            paintStormRodMast(b, c0 * 16 + 2, (c1 + 1) * 16 - 2, gm.rect[1], gm.rect[1] + gm.rect[3]);
        }
        // vertical ride lifts run between guide rails
        if (gm.kind === 'platform' && gm.centerX0 === gm.centerX1 && gm.topY0 !== gm.topY1) {
            paintStormLiftRails(b, gm.centerX0, Math.min(gm.topY0, gm.topY1) - 8, Math.max(gm.topY0, gm.topY1) + 8);
        }
    }
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(back, 0, 0);
    g.globalCompositeOperation = 'source-over';
    for (const [x, ceiling] of stormEmitters)
        paintStormEmitter(g, x, 8, ceiling);
    // ground terminals where a beam lands on dry floor
    for (const gm of L.gimmicks)
        if (gm.kind === 'strike' && gm.rect) {
            const [x, y, w, h] = gm.rect;
            if (tileAt2(L, x >> 4, (y + h) >> 4) === T_SOLID && tileAt2(L, (x + w - 1) >> 4, (y + h) >> 4) === T_SOLID)
                paintStormTerminal(g, x, w, y + h);
        }
}
// The heart gallery is air painted as ground until Giga walks into it, like the Highway service room.
const quarryHiddenCells = [[12, 14, 18, 2, '.']];
// Carved interiors and their back walls: `rock` pockets (the Fault below the rim's view, the drift, boulder chamber and
// chimney up to the painted-over gallery, the lip recesses and the lamp cave) are natural rock; `mine` rooms (the mine drift, cache headroom, winze, ram
// gallery and the arena) add timber sets, track and lamps; the ore bin is plank-lined. The rim, benches, pit, Deep Cut and
// far rim show the sky.
const quarryInteriors = [
    [[38, 23, 4, 2], 'rock'], [[24, 19, 14, 6], 'rock'], [[30, 14, 2, 5], 'rock'], [[42, 14, 2, 11], 'rock'],
    [[128, 21, 50, 4], 'mine'], [[146, 19, 18, 2], 'mine'], [[164, 25, 14, 3], 'mine'], [[151, 23, 4, 2], 'bin'],
    [[178, 19, 18, 6], 'mine'], [[187, 7, 9, 2], 'rock'], [[96, 20, 6, 5], 'rock'], [[206, 20, 6, 5], 'rock'], [[222, 14, 6, 5], 'rock'],
];
// Clue dressing (design page, Secrets): maintenance rungs down the Fault's west face with an amber lamp at row 13, and a
// mine cable down the mountain face above the ram gallery portal ending in an amber lamp.
const quarryFault = { x: 42 * 16, top: 11 * 16 + 6, bottom: 25 * 16, lampY: 13 * 16 + 2 };
const quarryCable = { x: 196 * 16 + 2, top: 9 * 16, lampY: 15 * 16 };
// Back walls, the gantry frame and the cable go on a scratch layer drawn behind the terrain once; the rungs, the ore bin
// and lamp fittings are painted in front. Modules and ramps live in stage-art.ts.
function paintQuarryDetails(g, L) {
    const hidden = (col, row) => quarryHiddenCells.some(([x, y, w, h]) => col >= x && col < x + w && row >= y && row < y + h);
    // crumbling ledges and the cracked seal are metadata over air: the wall is painted behind them for when they are gone
    const open = (col, row) => { const v = tileAt2(L, col, row); return (v === T_EMPTY || v === T_SLAB || v === T_CRACK) && !hidden(col, row); };
    const solid = (col, row) => !open(col, row) && (isSolidT(tileAt2(L, col, row)) || hidden(col, row));
    const rooms = L.door ? [...quarryInteriors, [[L.door.col + 1, L.bossRoomY / 16, L.w - L.door.col - 1, H / 16], 'mine']] : quarryInteriors;
    const inRoom = (col, row) => rooms.some(([[x, y, w, h]]) => col >= x && col < x + w && row >= y && row < y + h);
    const outside = (col, row) => open(col, row) && !inRoom(col, row);
    const back = makeCanvas(L.w * 16, L.h * 16), b = back.getContext('2d'), C = QUARRY_MINE, art = quarryMineArt();
    const fill = (col, x, y, w, h) => { b.fillStyle = col; b.fillRect(x, y, w, h); };
    const dither = (x, y, w, h, col) => { b.fillStyle = col; for (let j = 0; j < h; j++)
        for (let i = j & 1; i < w; i += 2)
            b.fillRect(x + i, y + j, 1, 1); };
    const done = new Set(), glows = [[quarryFault.x + 10, quarryFault.lampY + 4]];
    for (const [[x0, y0, w, h], style] of rooms)
        for (let row = y0; row < y0 + h; row++)
            for (let col = x0; col < x0 + w; col++) {
                if (!open(col, row) || done.has(row * L.w + col))
                    continue;
                done.add(row * L.w + col);
                const x = col * 16, y = row * 16, ceiling = solid(col, row - 1), floor = solid(col, row + 1), mine = style !== 'rock';
                if (style === 'bin') {
                    b.drawImage(art.planks, x, y);
                    if (ceiling)
                        dither(x, y, 16, 3, C.k);
                    continue;
                }
                paintQuarryWallCell(b, col, row, { mine, ceiling, floor, capAbove: open(col, row - 1) && solid(col, row - 2) }, glows);
                // terrain casts a short dithered shadow down and to the right
                if (ceiling && !mine)
                    dither(x, y, 16, 3, C.k);
                if (solid(col - 1, row))
                    dither(x, y, 2, 16, C.k);
                // where a room opens to the outside it ends in a member: a timber cap or rock lintel above, posts or rock jambs at the sides
                // (natural rock instead breaks off in a ragged edge with a dark rim, so it recedes rather than ending in a flat cut)
                const ragged = (i) => 1 + Math.floor(hash2(col * 16 + i, row * 7 + 3) * 4);
                if (outside(col, row - 1)) {
                    if (mine)
                        b.drawImage(art.cap, 0, 4, 16, 10, x, y, 16, 10);
                    else
                        for (let i = 0; i < 16; i++) {
                            const r = ragged(i >> 1);
                            b.clearRect(x + i, y, 1, r);
                            fill(C.k, x + i, y + r, 1, 1);
                        }
                }
                if (outside(col + 1, row)) {
                    if (mine)
                        b.drawImage(art.post, 3, 0, 10, 16, x + 6, y, 10, 16);
                    else
                        for (let j = 0; j < 16; j++) {
                            const r = ragged(16 + (j >> 1));
                            b.clearRect(x + 16 - r, y + j, r, 1);
                            fill(C.k, x + 15 - r, y + j, 1, 1);
                        }
                }
                if (outside(col - 1, row)) {
                    if (mine)
                        b.drawImage(art.post, 3, 0, 10, 16, x, y, 10, 16);
                    else
                        for (let j = 0; j < 16; j++) {
                            const r = ragged(32 + (j >> 1));
                            b.clearRect(x, y + j, r, 1);
                            fill(C.h, x + r, y + j, 1, 1);
                        }
                }
            }
    quarryLampLight(b, L.w * 16, L.h * 16, glows);
    paintQuarryGantry(b, L);
    // the mine cable: clamped to the mountain face every 24 px, sagging a pixel between clamps, down to the lamp
    const K = quarryCable, R = QUARRY_RIG;
    for (let y = K.top; y < K.lampY; y++) {
        const sag = ((y - K.top) % 24) > 6 && ((y - K.top) % 24) < 18 ? 1 : 0;
        fill(R.k, K.x + sag, y, 2, 1);
        fill(R.l, K.x + sag, y, 1, 1);
    }
    for (let y = K.top + 2; y < K.lampY; y += 24) {
        fill(R.k, K.x - 2, y, 6, 3);
        fill(R.m, K.x - 2, y, 5, 1);
    }
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(back, 0, 0);
    g.globalCompositeOperation = 'source-over';
    rigLamp(g, K.x + 1, K.lampY, R);
    // the Fault: iron staple rungs down the west face every 10 px and the amber lamp on its bracket
    const F = quarryFault;
    for (let y = F.top; y < F.bottom - 4; y += 10) {
        rigFill(g, R.k, F.x, y, 7, 3);
        rigFill(g, R.h, F.x, y, 6, 1);
        rigFill(g, R.m, F.x + 5, y + 1, 1, 2);
        rigFill(g, R.d, F.x, y + 1, 5, 1);
    }
    rigFill(g, R.k, F.x, F.lampY - 3, 12, 2);
    rigFill(g, R.l, F.x, F.lampY - 3, 11, 1);
    rigLamp(g, F.x + 10, F.lampY, R);
    paintQuarryOreBin(g);
    // a strike plate set into the floor under each boulder ram: an iron sill with a hazard band (the crush zone)
    for (const gm of L.gimmicks)
        if (gm.kind === 'crusher' && gm.rect) {
            const [x, y, w, h] = gm.rect, fy = y + h;
            rigFill(g, R.k, x - 2, fy, w + 4, 5);
            rigFill(g, R.h, x - 2, fy, w + 4, 1);
            rigHazard(g, x, fy + 1, w, 3, R);
        }
}
// The ore bin: a planked timber box with an iron-strapped lid (walkable, so its top edge is lit) around the cracked
// sandstone seal at col 151; the crate step west of it is the alternate-tile trestle.
function paintQuarryOreBin(g) {
    const T = QUARRY_TIMBER, S = QUARRY_STEEL, x0 = 151 * 16, y0 = 22 * 16, w = 64;
    rigFill(g, T.k, x0, y0, w, 16);
    for (let i = 0; i < 4; i++) {
        const y = y0 + 4 + i * 3;
        rigFill(g, i & 1 ? T.b : T.m, x0 + 1, y, w - 2, 2);
        rigFill(g, T.k, x0 + 1, y + 2, w - 2, 1);
    }
    rigFill(g, T.h, x0, y0, w, 1);
    rigFill(g, T.l, x0, y0 + 1, w, 2);
    rigFill(g, T.d, x0, y0 + 3, w, 1);
    for (const x of [x0 + 2, x0 + 28, x0 + w - 6]) {
        rigFill(g, S.k, x, y0 + 3, 4, 13);
        rigFill(g, S.m, x, y0 + 4, 3, 11);
        rigFill(g, S.l, x, y0 + 4, 1, 11);
        rigFill(g, S.h, x + 1, y0 + 6, 1, 1);
        rigFill(g, S.h, x + 1, y0 + 12, 1, 1);
    }
    // east wall: a corner post and vertical planks down to the floor
    const ex = x0 + 48, ey = y0 + 16;
    rigFill(g, T.k, ex, ey, 16, 32);
    for (let x = ex + 1; x < ex + 15; x += 4) {
        rigFill(g, T.m, x, ey, 3, 32);
        rigFill(g, T.l, x, ey, 1, 32);
    }
    rigFill(g, T.l, ex + 12, ey, 3, 32);
    rigFill(g, T.h, ex + 12, ey, 1, 32);
    rigFill(g, T.d, ex + 14, ey, 1, 32);
    for (const y of [ey + 6, ey + 24]) {
        rigFill(g, S.k, ex, y, 16, 3);
        rigFill(g, S.m, ex, y, 15, 1);
        rigFill(g, S.h, ex + 13, y, 1, 1);
    }
}
// The gantry frame over the far rim ram row: two braced timber legs and a head beam that carries the ram frames and the
// ledge; its top edge stays darker than terrain caps so it never reads as walkable.
function paintQuarryGantry(b, L) {
    const T = QUARRY_PROP, R = QUARRY_RIG, rams = L.gimmicks.filter(gm => gm.id && gm.id.startsWith('quarry-gantry-ram'));
    if (!rams.length)
        return;
    const fill = (col, x, y, w, h) => { b.fillStyle = col; b.fillRect(x, y, w, h); };
    // legs stand on the solid rest floor and refuge either side of the row, never on a crater ledge
    const x0 = Math.min(...rams.map(r => r.rect[0])) - 24, x1 = Math.max(...rams.map(r => r.rect[0] + r.rect[2])) + 32, top = 16, floor = 176;
    for (const x of [x0, x1 - 8]) {
        fill(T.k, x, top, 8, floor - top);
        fill(T.h, x + 1, top, 1, floor - top);
        fill(T.l, x + 2, top, 1, floor - top);
        fill(T.m, x + 3, top, 3, floor - top);
        fill(T.d, x + 6, top, 1, floor - top);
        for (let y = top + 24; y < floor - 8; y += 40) {
            fill(R.k, x, y, 8, 3);
            fill(R.l, x, y, 7, 1);
        }
        fill(T.k, x - 3, floor - 5, 14, 5);
        fill(T.l, x - 3, floor - 5, 14, 1);
    }
    // head beam with blocking and two knee braces
    fill(T.k, x0 - 4, top, x1 - x0 + 8, 9);
    fill(T.l, x0 - 4, top + 1, x1 - x0 + 8, 1);
    fill(T.m, x0 - 4, top + 2, x1 - x0 + 8, 5);
    fill(T.d, x0 - 4, top + 7, x1 - x0 + 8, 1);
    for (let x = x0 + 8; x < x1 - 8; x += 24) {
        fill(R.k, x, top + 2, 4, 5);
        fill(R.m, x + 1, top + 3, 2, 1);
    }
    for (let t = 0; t < 22; t++) {
        fill(T.l, x0 + 8 + t, top + 30 - t, 1, 1);
        fill(T.k, x0 + 8 + t, top + 31 - t, 1, 2);
        fill(T.l, x1 - 9 - t, top + 30 - t, 1, 1);
        fill(T.k, x1 - 9 - t, top + 31 - t, 1, 2);
    }
    // hanger rods from the head beam down to each ram frame's top beam
    for (const r of rams)
        if (r.rect[1] > top + 9)
            for (const x of [r.rect[0] - 4, r.rect[0] + r.rect[2] + 2]) {
                fill(R.k, x, top + 9, 2, r.rect[1] - top - 9);
                fill(R.l, x, top + 9, 1, r.rect[1] - top - 9);
            }
}
// ---- Tidal Aqueduct static details: cistern back walls, shaft clues, gate rails and sills, the gantry, the pipe and the valve house ----
// The Heart tunnel is air painted as ground. The camera must show only the capsule glinting at its mouth (134,4), so the fake wall that
// conceals actors inside it leaves that one cell out.
const aqueductHiddenCells = [[134, 3, 9, 2, '.']];
const aqueductFakeCells = [[134, 3, 9, 1, '.'], [135, 4, 8, 1, '.']];
const aqueductInteriors = [
    [[48, 11, 6, 14], 272, 'tiles'], [[54, 14, 36, 11], 272, 'tiles'], [[44, 23, 4, 2], 0, 'culvert'], [[28, 18, 16, 7], 0, 'culvert'],
    [[88, 11, 2, 3], 272, 'tiles'], [[88, 6, 56, 5], Infinity, 'gallery'],
    [[98, 3, 2, 3], Infinity, 'tiles'], [[106, 3, 2, 3], Infinity, 'tiles'], [[108, 3, 2, 2], Infinity, 'tiles'], [[118, 3, 2, 3], Infinity, 'tiles'],
    [[124, 3, 2, 3], Infinity, 'tiles'], [[132, 3, 2, 3], Infinity, 'tiles'],
    [[150, 17, 18, 8], 304, 'tiles'], [[174, 17, 18, 8], 304, 'tiles'], [[240, 9, 3, 2], Infinity, 'dark'], [[253, 15, 11, 2], Infinity, 'dark'],
    [[264, 11, 6, 14], 272, 'tiles'], [[270, 18, 18, 8], 0, 'culvert'], [[288, 18, 16, 7], Infinity, 'tiles'],
];
// Clue dressing (design page, Secrets): staple rungs down the west face of both shafts in rows 12-13 with an amber lamp at
// the lip; Gate 5's housing lamp is drawn with the gate (world-art.ts) and the sump-mouth bubbles with the water.
const aqueductShaftClues = [48 * 16, 264 * 16];
// Back walls, gate guide rails and the Gate 6 gantry legs go on a scratch layer drawn behind the terrain once; the rungs,
// lamps, gate sills, the overhead pipe, the gantry beam and the valve fittings are painted in front. Modules live in stage-art.ts.
function paintAqueductDetails(g, L) {
    const hidden = (col, row) => aqueductHiddenCells.some(([x, y, w, h]) => col >= x && col < x + w && row >= y && row < y + h);
    const open = (col, row) => { const v = tileAt2(L, col, row); return (v === T_EMPTY || v === T_CRACK || v === T_SPIKE || v === T_SPIKED) && !hidden(col, row); };
    const solid = (col, row) => !open(col, row) && (isSolidT(tileAt2(L, col, row)) || hidden(col, row));
    const rooms = L.door ? [...aqueductInteriors, [[L.door.col + 1, L.bossRoomY / 16, L.w - L.door.col - 1, H / 16], 288, 'arena']] : aqueductInteriors;
    const inRoom = (col, row) => rooms.some(([[x, y, w, h]]) => col >= x && col < x + w && row >= y && row < y + h);
    const back = makeCanvas(L.w * 16, L.h * 16), b = back.getContext('2d'), C = AQUEDUCT_TILE, P = AQUEDUCT_PIER, R = AQUEDUCT_RIG;
    const fill = (col, x, y, w, h) => { b.fillStyle = col; b.fillRect(x, y, w, h); };
    const dither = (x, y, w, h, col) => { b.fillStyle = col; for (let j = 0; j < h; j++)
        for (let i = j & 1; i < w; i += 2)
            b.fillRect(x + i, y + j, 1, 1); };
    const done = new Set(), glows = [];
    for (const [[x0, y0, w, h], waterY, style] of rooms)
        for (let row = y0; row < y0 + h; row++)
            for (let col = x0; col < x0 + w; col++) {
                if (!open(col, row) || done.has(row * L.w + col))
                    continue;
                done.add(row * L.w + col);
                const x = col * 16, y = row * 16, ceiling = solid(col, row - 1), floor = solid(col, row + 1);
                paintAqueductWallCell(b, col, row, { waterY, ceiling, floor, pipesRow: style === 'gallery' ? 8 : -1, grates: style === 'arena', culvert: style === 'culvert', lamps: style !== 'dark' && w > 2 }, glows);
                // terrain casts a short dithered shadow down and to the right
                if (ceiling)
                    dither(x, y + 7, 16, 2, C.k);
                if (solid(col - 1, row))
                    dither(x, y, 2, 16, C.k);
                // where a room opens to the outside it ends in a member: a dark coping rim above (never a lit, walkable-looking top),
                // a pilaster at the sides
                if (open(col, row - 1) && !inRoom(col, row - 1)) {
                    fill(P.k, x, y, 16, 2);
                    fill(P.d, x, y + 2, 16, 1);
                }
                if (open(col + 1, row) && !inRoom(col + 1, row))
                    b.drawImage(aqueductWallArt().pier, 0, 0, 13, 16, x + 3, y, 13, 16);
                if (open(col - 1, row) && !inRoom(col - 1, row))
                    b.drawImage(aqueductWallArt().pier, 0, 0, 13, 16, x, y, 13, 16);
            }
    // the sump mouth recedes into darkness westward
    for (let col = 44; col < 48; col++)
        for (let row = 23; row < 25; row++) {
            dither(col * 16, row * 16, 16, 16, C.k);
            if (col < 46)
                dither(col * 16 + 1, row * 16, 15, 16, C.k);
        }
    aqueductLampLight(b, L.w * 16, L.h * 16, glows);
    // gate guide channels on the wall beside each lane, from the slot (or gantry) down to the floor
    const gates = L.gimmicks.filter(gm => gm.kind === 'crusher' && gm.rect);
    for (const gm of gates) {
        const [x, y, w, h] = gm.rect, top = y + CRUSHER_HEADROOM + CRUSHER_HEAD, floor = y + h, outdoor = !inRoom(x >> 4, top >> 4);
        for (const gx of [x - 4, x + w]) {
            fill(R.k, gx, top, 4, floor - top);
            fill(R.l, gx + 1, top, 1, floor - top);
            fill(R.m, gx + 2, top, 1, floor - top);
            for (let yy = top + 6; yy < floor - 4; yy += 16) {
                fill(R.k, gx - 1, yy, 6, 3);
                fill(R.h, gx, yy, 4, 1);
            }
        }
        if (outdoor)
            for (const gx of [x - 4, x + w]) {
                fill(R.k, gx, y, 4, top - y);
                fill(R.l, gx + 1, y, 1, top - y);
                fill(R.m, gx + 2, y, 1, top - y);
            }
    }
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(back, 0, 0);
    g.globalCompositeOperation = 'source-over';
    // the shaft clues: iron staple rungs down the west face every 8 px through rows 12-13, and an amber lamp on a bracket at the lip
    for (const sx of aqueductShaftClues) {
        for (let y = 12 * 16 + 2; y < 14 * 16 - 2; y += 8) {
            rigFill(g, R.k, sx, y, 7, 3);
            rigFill(g, R.h, sx, y, 6, 1);
            rigFill(g, R.m, sx + 5, y + 1, 1, 2);
            rigFill(g, R.d, sx, y + 1, 5, 1);
        }
        rigFill(g, R.k, sx, 12 * 16 - 4, 12, 2);
        rigFill(g, R.l, sx, 12 * 16 - 4, 11, 1);
        rigLamp(g, sx + 10, 12 * 16 - 2, R);
    }
    // a sill set into the floor under every gate: an iron plate with a hazard band (the crush zone)
    for (const gm of gates) {
        const [x, y, w, h] = gm.rect, fy = y + h;
        rigFill(g, R.k, x - 2, fy, w + 4, 5);
        rigFill(g, R.h, x - 2, fy, w + 4, 1);
        rigHazard(g, x, fy + 1, w, 3, R);
    }
    paintAqueductGantry(g, L);
    paintAqueductPipe(g);
    paintAqueductValveHouse(g);
}
// Gate 6's gantry: the roof cells over its lane are a riveted steel box girder (its underside is where the housing hangs).
function paintAqueductGantry(g, L) {
    const R = AQUEDUCT_RIG, gate = L.gimmicks.find(gm => gm.id === 'aqueduct-gate-6');
    if (!gate || !gate.rect)
        return;
    const [x, y, w] = gate.rect;
    rigFill(g, R.k, x, 0, w, y);
    rigFill(g, R.m, x + 1, 0, w - 2, y - 4);
    rigFill(g, R.l, x + 1, 0, 1, y - 4);
    rigFill(g, R.d, x + w - 2, 0, 1, y - 4);
    for (let yy = 8; yy < y - 4; yy += 16) {
        rigFill(g, R.k, x + 1, yy, w - 2, 1);
        rigFill(g, R.h, x + 1, yy + 1, w - 2, 1);
        for (const rx of [x + 4, x + w - 6])
            rigFill(g, R.s, rx, yy + 4, 1, 1);
    }
    rigFill(g, R.h, x - 3, y - 4, w + 6, 1);
    rigFill(g, R.m, x - 3, y - 3, w + 6, 2);
    rigFill(g, R.k, x - 3, y - 1, w + 6, 1); // bottom flange
}
// The overhead pipe (alternate tiles 220-225, row 3): a riveted steel main with a lit, walkable crown, flanges every 32 px, a
// blind flange at the west end, an elbow nozzle at the east end where the jet pours, and two hanger cables up out of view.
function paintAqueductPipe(g) {
    const R = AQUEDUCT_RIG, x0 = 220 * 16, x1 = 226 * 16, y0 = 3 * 16, ramp = [R.k, R.d, R.m, R.l, R.h, R.s];
    for (let y = 0; y < 16; y++) {
        const c = y === 0 ? R.s : y === 1 ? R.h : bdCylinder(y / 15, ramp);
        rigFill(g, c, x0, y0 + y, x1 - x0, 1);
    }
    for (let x = x0 + 30; x < x1 - 8; x += 32) {
        rigFill(g, R.k, x, y0, 4, 16);
        rigFill(g, R.l, x + 1, y0 + 1, 1, 14);
        rigFill(g, R.b, x + 2, y0 + 1, 1, 14);
        for (const yy of [y0 + 4, y0 + 11])
            rigFill(g, R.s, x + 1, yy, 1, 1);
    }
    rigFill(g, R.k, x0, y0, 3, 16);
    rigFill(g, R.l, x0 + 1, y0 + 1, 1, 14); // blind flange
    rigFill(g, R.k, x1 - 3, y0, 3, 16);
    rigFill(g, R.d, x1 - 2, y0 + 1, 1, 14);
    rigFill(g, R.k, x1 - 12, y0 + 15, 8, 4);
    rigFill(g, R.l, x1 - 11, y0 + 15, 1, 3);
    rigFill(g, R.m, x1 - 10, y0 + 15, 4, 3); // nozzle
    for (const cx of [x0 + 18, x1 - 30]) {
        rigFill(g, R.k, cx, 0, 1, y0);
        rigFill(g, R.k, cx - 2, y0 - 2, 5, 2);
        rigFill(g, R.l, cx - 2, y0 - 2, 5, 1);
    }
    // the drain grate set into the channel coping where the jet lands
    const gx = x1 - 14, gy = 11 * 16;
    rigFill(g, R.k, gx, gy, 12, 4);
    rigFill(g, R.h, gx, gy, 12, 1);
    for (let x = gx + 2; x < gx + 11; x += 3)
        rigFill(g, '#04080a', x, gy + 1, 2, 2);
}
// The valve house: a pipe from its east wall dives into the channel bed, with a handwheel on the riser.
function paintAqueductValveHouse(g) {
    const R = AQUEDUCT_RIG, x = 244 * 16, y = 9 * 16 + 4;
    rigFill(g, R.k, x, y, 8, 6);
    rigFill(g, R.l, x, y + 1, 7, 1);
    rigFill(g, R.m, x, y + 2, 7, 3);
    rigFill(g, R.k, x + 4, y, 6, 176 - y);
    rigFill(g, R.l, x + 5, y + 5, 1, 176 - y - 5);
    rigFill(g, R.m, x + 6, y + 5, 2, 176 - y - 5);
    const cx = x + 7, cy = y + 18;
    for (let a = 0; a < 16; a++) {
        const t = a * Math.PI / 8;
        rigFill(g, a < 8 ? R.h : R.d, Math.round(cx + Math.cos(t) * 4), Math.round(cy + Math.sin(t) * 4), 1, 1);
    }
    rigFill(g, R.m, cx - 3, cy, 7, 1);
    rigFill(g, R.m, cx, cy - 3, 1, 7);
    rigFill(g, R.s, cx, cy, 1, 1);
}
// Interiors carved into the glacier read as indoors. Ice caves, the plant and the lair each paint
// a back wall into air and metadata cells (thin ice and plugs leave cave wall behind when gone).
const glacierInteriors = [
    [[38, 9, 3, 2], 'cave'], [[50, 12, 4, 1], 'cave'],
    [[73, 13, 55, 11], 'cave'], // caves, hole, grotto and tank tunnel
    [[128, 8, 72, 20], 'cave'], // frozen lake cavern and chasm
    [[200, 10, 20, 15], 'plant'], [[220, 14, 12, 4], 'plant'],
    [[288, 18, 4, 7], 'lair'], [[292, 22, 12, 3], 'lair'], [[305, 16, 14, 9], 'lair'],
];
function paintGlacierDetails(g, L) {
    paintGlacierBackWall(g, L);
    // Bright seams label slippery support without repainting its entire surface.
    const C = GLACIER_CLEAR;
    for (let y = 0; y < L.h; y++)
        for (let x = 1; x < L.w - 1; x++) {
            if (tileAt2(L, x, y) !== T_ICE)
                continue;
            for (const dir of [-1, 1])
                if (tileAt2(L, x + dir, y) !== T_ICE) {
                    g.fillStyle = C.s;
                    g.fillRect(x * 16 + (dir < 0 ? 0 : 14), y * 16, 2, 3);
                    g.fillStyle = C.d;
                    g.fillRect(x * 16 + (dir < 0 ? 0 : 15), y * 16 + 3, 1, 5);
                }
        }
}
// Back walls are painted on a scratch layer and drawn behind the terrain once, so icicles and cut
// corners already in the level canvas stay in front. Structure first (pillars or lattice columns
// every 12 tiles, strata or beams every 6 rows), then fringes, drifts and the sparse lamps/crystals.
function paintGlacierBackWall(g, L) {
    const open = (col, row) => { const v = tileAt2(L, col, row); return v === T_EMPTY || v === T_SLAB || v === T_CRACK; };
    const solid = (col, row) => !open(col, row) && isSolidT(tileAt2(L, col, row));
    const kindAt = (col, row) => glacierInteriors.find(([[x, y, w, h]]) => col >= x && col < x + w && row >= y && row < y + h)?.[1];
    const outside = (col, row) => open(col, row) && !kindAt(col, row);
    const back = makeCanvas(L.w * 16, L.h * 16), b = back.getContext('2d');
    const fill = (col, x, y, w, h) => { b.fillStyle = col; b.fillRect(x, y, w, h); };
    const dither = (x, y, w, h, col) => {
        b.fillStyle = col;
        for (let j = 0; j < h; j++)
            for (let i = j & 1; i < w; i += 2)
                b.fillRect(x + i, y + j, 1, 1);
    };
    const done = new Set(), glows = [];
    for (const [[x0, y0, w, h], kind] of glacierInteriors)
        for (let row = y0; row < y0 + h; row++)
            for (let col = x0; col < x0 + w; col++) {
                if (!open(col, row) || done.has(row * L.w + col))
                    continue;
                done.add(row * L.w + col);
                const x = col * 16, y = row * 16, ceiling = solid(col, row - 1), floor = solid(col, row + 1);
                const R = kind === 'cave' ? GLACIER_CAVE : kind === 'plant' ? GLACIER_PLANT : GLACIER_LAIR;
                if (kind !== 'cave')
                    paintGlacierSteelCell(b, kind, col, row, ceiling, floor);
                else {
                    paintGlacierCaveCell(b, col, row, ceiling, floor);
                    if (floor && col % 12 === 9)
                        glows.push([x + 8, y + 12]);
                }
                // terrain casts a short dithered shadow down and to the right
                if (ceiling)
                    dither(x, y, 16, 3, R.k);
                if (solid(col - 1, row))
                    dither(x, y, 2, 16, R.k);
                // where a room opens to the outside it ends in a member: a cap above, jambs at the sides
                if (outside(col, row - 1)) {
                    if (kind === 'cave')
                        b.drawImage(glacierCaveArt().strata, x, y - 4);
                    else
                        b.drawImage(glacierSteelArt(kind).beam, x, y);
                }
                if (outside(col + 1, row)) {
                    fill(R.l, x + 13, y, 1, 16);
                    fill(R.k, x + 14, y, 2, 16);
                }
                if (outside(col - 1, row)) {
                    fill(R.k, x, y, 2, 16);
                    fill(R.h, x + 2, y, 1, 16);
                }
            }
    glacierCrystalLight(b, L, glows);
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(back, 0, 0);
    g.globalCompositeOperation = 'source-over';
}
// Crystals light the cave wall around them by remapping cave colours to a teal tier with a
// checker-dithered edge (a palette swap, not alpha).
function glacierCrystalLight(b, L, glows) {
    const C = GLACIER_CAVE;
    const map = new Map(Object.entries(GLACIER_CAVE_GLOW).map(([k, v]) => [hexRGB(C[k]), hexRGB(v)]));
    for (const [cx, cy] of glows) {
        const x0 = Math.max(0, cx - 24), y0 = Math.max(0, cy - 22), w = Math.min(L.w * 16 - x0, 48), h = Math.min(L.h * 16 - y0, 30);
        const img = b.getImageData(x0, y0, w, h), d = img.data;
        for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
                const dx = x0 + i - cx, dy = (y0 + j - cy) * 1.4, r = Math.sqrt(dx * dx + dy * dy);
                if (r > 22 || (r > 15 && ((i + j) & 1)))
                    continue;
                const o = (j * w + i) * 4, to = map.get((d[o] << 16) | (d[o + 1] << 8) | d[o + 2]);
                if (to !== undefined && d[o + 3]) {
                    d[o] = to >> 16;
                    d[o + 1] = (to >> 8) & 255;
                    d[o + 2] = to & 255;
                }
            }
        b.putImageData(img, x0, y0);
    }
}
// Ice cave: flowstone flutes, fused ice pillars every 12 columns (flared into ceilings and floors),
// darker strata every 6 rows, stalactite fringes under ceilings, drifts over floors, sparse bubble
// pockets, and a crystal cluster on the drift once per bay.
function paintGlacierCaveCell(b, col, row, ceiling, floor) {
    const art = glacierCaveArt(), x = col * 16, y = row * 16, bay = col % 12;
    b.drawImage(art.flows[Math.floor(hash2((col >> 1) * 31 + 7, 3) * 4)], (col & 1) * 16, (row & 1) * 16, 16, 16, x, y, 16, 16);
    if (row % 6 === 3 && !ceiling && !floor)
        b.drawImage(art.strata, x, y);
    else if (!ceiling && !floor && bay !== 4 && hash2(col * 5 + 1, row * 3) < 0.08)
        b.drawImage(art.bubbles, x, y);
    if (bay === 4)
        b.drawImage(art.pillars[ceiling ? 1 : floor ? 2 : 0], x, y);
    else if (ceiling)
        b.drawImage(art.fringe, x, y);
    if (floor && bay !== 4)
        b.drawImage(art.drift, x, y);
    if (floor && bay === 9)
        b.drawImage(art.crystal, x, y);
}
// Refrigeration plant and lair: frosted panels between lattice columns, beams, ceiling pipe runs,
// skirting over floors, and a status lamp or thermometer on the bay rhythm.
function paintGlacierSteelCell(b, kind, col, row, ceiling, floor) {
    const art = glacierSteelArt(kind), x = col * 16, y = row * 16, bay = col % 12;
    b.drawImage(art.panels[foundryPanelVariant(col, row)], (col & 1) * 16, (row & 1) * 16, 16, 16, x, y, 16, 16);
    if (row % 6 === 3 && !ceiling)
        b.drawImage(art.beam, x, y);
    if (bay === 0)
        b.drawImage(art.lattice, x, y);
    else if (ceiling)
        b.drawImage(art.pipes, x, y);
    else if (bay === 6 && row % 6 === 1 && !floor)
        b.drawImage(art.lamp, x + 4, y + 5);
    else if ((bay === 3 || bay === 9) && row % 6 === 5 && !floor && hash2(col, row) < 0.6)
        b.drawImage(art.gauge, x + 5, y + 1);
    if (floor)
        b.drawImage(art.skirt, x, y);
}
// Beyond the side edges and above the top is solid (no climbing off-screen); below is open, so falls kill.
function tileAt2(L, tx, ty) {
    if (tx < 0 || tx >= L.w || ty < 0)
        return 1;
    if (ty >= L.h)
        return 0;
    return L.t[ty * L.w + tx];
}
// ---------- Collision helpers ----------
function tileAt(tx, ty) { return tileAt2(G.level, tx, ty); }
const isSolidT = (v) => v === 1 || v === 2 || v === 6 || v === 7 || v === T_GATE || v === T_SLAB || v === T_CRACK || v === T_PULSE || v === T_RUBBLE || v === T_FROZEN;
function solidAt(px, py) { return isSolidT(tileAt(Math.floor(px / 16), Math.floor(py / 16))); }
function boxTouches(x, y, w, h, pred) {
    const x0 = Math.floor(x / 16), x1 = Math.floor((x + w - 0.01) / 16);
    const y0 = Math.floor(y / 16), y1 = Math.floor((y + h - 0.01) / 16);
    for (let ty = y0; ty <= y1; ty++)
        for (let tx = x0; tx <= x1; tx++)
            if (pred(tileAt(tx, ty)))
                return true;
    return false;
}
function moveX(e, dx) {
    if (!dx)
        return false;
    e.x += dx;
    const y0 = Math.floor(e.y / 16), y1 = Math.floor((e.y + e.h - 0.01) / 16);
    if (dx > 0) {
        const tx = Math.floor((e.x + e.w - 0.01) / 16);
        for (let ty = y0; ty <= y1; ty++)
            if (isSolidT(tileAt(tx, ty))) {
                e.x = tx * 16 - e.w;
                return true;
            }
    }
    else {
        const tx = Math.floor(e.x / 16);
        for (let ty = y0; ty <= y1; ty++)
            if (isSolidT(tileAt(tx, ty))) {
                e.x = (tx + 1) * 16;
                return true;
            }
    }
    return false;
}
function moveY(e, dy) {
    if (!dy)
        return false;
    e.y += dy;
    const x0 = Math.floor(e.x / 16), x1 = Math.floor((e.x + e.w - 0.01) / 16);
    if (dy > 0) {
        const ty = Math.floor((e.y + e.h - 0.01) / 16);
        for (let tx = x0; tx <= x1; tx++)
            if (isSolidT(tileAt(tx, ty))) {
                e.y = ty * 16 - e.h;
                return true;
            }
    }
    else {
        const ty = Math.floor(e.y / 16);
        for (let tx = x0; tx <= x1; tx++)
            if (isSolidT(tileAt(tx, ty))) {
                e.y = (ty + 1) * 16;
                return true;
            }
    }
    return false;
}
const onGroundTile = (e) => solidAt(e.x + 1, e.y + e.h + 0.5) || solidAt(e.x + e.w - 1, e.y + e.h + 0.5);
const groundType = (e) => {
    const a = tileAt(Math.floor((e.x + 2) / 16), Math.floor((e.y + e.h + 0.5) / 16));
    const b = tileAt(Math.floor((e.x + e.w - 2) / 16), Math.floor((e.y + e.h + 0.5) / 16));
    return a === T_ICE || b === T_ICE ? T_ICE : isSolidT(a) ? a : b;
};
// ---------- Door ----------
function doorUpdate() {
    const d = G.level.door;
    if (!d)
        return;
    if (d.state === 'opening') {
        d.h -= 1.5;
        if (d.h <= 0) {
            d.h = 0;
            d.state = 'open';
            setDoorTiles(0);
        }
    }
    else if (d.state === 'closing') {
        d.h += 1.5;
        if (d.h >= 48) {
            d.h = 48;
            d.state = 'closed';
        }
    }
}
function setDoorTiles(v) {
    const d = G.level.door, L = G.level;
    for (let y = d.top; y <= d.bot; y++)
        L.t[y * L.w + d.col] = v;
}
// ---------- Draw ----------
function drawBackground() {
    const th = G.level.th, cx = G.camx;
    if (G.level.theme === 'base') {
        drawBaseHangarBackground(th);
        return;
    }
    ctx.drawImage(th.skyC, 0, 0);
    const drawLayer = (c, f) => {
        const o = -Math.floor((cx * f) % 512);
        // Taller strips (bgH) rise with the camera; the clamp keeps their bottom edge on screen.
        const y = -Math.min(Math.round(Math.max(0, G.camy) * f), c.height - H);
        ctx.drawImage(c, o, y);
        ctx.drawImage(c, o + 512, y);
    };
    drawLayer(th.farC, 0.12);
    drawLayer(th.midC, 0.35);
    if (th.nearC)
        drawLayer(th.nearFrames?.[(G.level.playAge >> 3) % th.nearFrames.length] || th.nearC, 0.65);
}
function drawLevelTiles() {
    const L = G.level, cx = G.camx, cy = G.camy, vw = activeViewW();
    const pad = L.id === 'hub' && typeof hubRoomView === 'function' ? (hubRoomView()?.pad ?? 0) : 0;
    const sx0 = clamp(cx - pad, 0, Math.max(0, L.canvas.width - vw));
    const sy0 = clamp(cy, 0, Math.max(0, L.canvas.height - H));
    const sw = Math.min(vw, L.canvas.width - sx0), sh = Math.min(H, L.canvas.height - sy0);
    if (sw > 0 && sh > 0)
        ctx.drawImage(L.canvas, sx0, sy0, sw, sh, sx0 - cx, sy0 - cy, sw, sh);
    // animated lava: slow bright veins, dark crust drifting, wavy glowing surface with bubbles
    for (const [x, y] of L.lava) {
        const sx = x * 16 - cx, sy = y * 16 - cy;
        if (sx < -16 || sx > vw || sy < -16 || sy > H)
            continue;
        const top = tileAt(x, y - 1) !== T_LAVA;
        ctx.fillStyle = '#b82a0c';
        ctx.fillRect(sx, sy, 16, 16);
        for (let i = 0; i < 16; i++) {
            const wx = x * 16 + i;
            const vy = 6 + Math.round((Math.sin((wx + G.t * 0.35) * 0.19 + y * 1.7) + Math.sin((wx - G.t * 0.2) * 0.07)) * 2.4);
            ctx.fillStyle = '#ff6a1c';
            ctx.fillRect(sx + i, sy + vy, 1, 2);
            if ((wx + (G.t >> 3)) % 5 === 0) {
                ctx.fillStyle = '#ffb040';
                ctx.fillRect(sx + i, sy + vy, 1, 1);
            }
            const c = Math.sin((wx + G.t * 0.12) * 0.13 + y * 2.3);
            if (c > 0.55) {
                ctx.fillStyle = '#801806';
                ctx.fillRect(sx + i, sy + 11 + Math.round(c * 2), 1, 2);
            }
        }
        if (top) {
            for (let i = 0; i < 16; i++) {
                const hh = 2 + Math.round(Math.sin((G.t * 0.12) + (x * 16 + i) * 0.4) * 1.5);
                ctx.fillStyle = '#ffd040';
                ctx.fillRect(sx + i, sy, 1, hh);
                ctx.fillStyle = '#ffa020';
                ctx.fillRect(sx + i, sy + hh, 1, 2);
                if (hh === 3 && ((x * 16 + i + (G.t >> 2)) & 7) === 0) {
                    ctx.fillStyle = '#fff4c0';
                    ctx.fillRect(sx + i, sy, 1, 1);
                }
            }
            const bt = (G.t + x * 37) % 90;
            if (bt < 24) {
                const bx = sx + 3 + ((x * 7) % 10), r = bt < 18 ? 1 + (bt >> 3) : 0;
                ctx.fillStyle = '#ffd040';
                ctx.fillRect(bx - r, sy - r - 1, r * 2 + 1, r + 1);
                ctx.fillStyle = '#fff4c0';
                ctx.fillRect(bx - r + 1, sy - r - 1, 1, 1);
                if (bt >= 18) {
                    ctx.fillStyle = '#ffb040';
                    ctx.fillRect(bx - 2, sy - 3 - (bt - 18), 1, 1);
                    ctx.fillRect(bx + 2, sy - 4 - (bt - 18), 1, 1);
                }
            }
        }
    }
    // door shutter
    const d = L.door;
    if (d && d.h > 0) {
        const sx = d.col * 16 - cx, sy = d.top * 16 - cy;
        const art = stageShutterArt(L.theme, 48);
        // Crop the bottom rows so the slats and closing edge travel together into the ceiling.
        ctx.drawImage(art, 0, 48 - d.h, 16, d.h, sx, sy, 16, d.h);
        ctx.fillStyle = (G.t >> 3) & 1 ? '#ff4040' : '#ffa040';
        if (d.h >= 10)
            ctx.fillRect(sx + 6, sy + d.h - 9, 4, 3);
    }
}
