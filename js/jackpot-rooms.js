'use strict';
// ---------- Jackpot Orbit interiors: back walls, rear props and the marquee sign (rules: docs/architecture/art-direction.md) ----------
// Back walls are a cool navy-indigo (unlike the burgundy terrain) with a diamond-trellis wallpaper, fluted pilasters with dim brass
// capitals every 8 columns, a dentil cornice under ceilings and a wainscot over floors. Each zone adds its own furniture: slot cabinets,
// drapes and chandeliers on the casino floor and in the arena, portholes and a back bar in the lounge, brass pin boards in the shafts,
// cashier cages and counting machines in the counting rooms, round vault doors in the vault. Chandelier light is a palette remap.
const JACKPOT_WALL = { k: '#06060f', d: '#0c0c1c', b: '#121428', m: '#181b34', l: '#212542', h: '#2e3354' };
// dim brass on the wall (capitals, dentils, rails, pins): darker than any terrain brass
const JACKPOT_WALL_BRASS = { g: '#2e2214', G: '#5e4624', Y: '#9a7a40' };
const JACKPOT_DRAPE = ['#16061a', '#260c26', '#381234', '#4c1a42'];
const JACKPOT_CAB = { k: '#07060e', d: '#121022', m: '#1c1a34', l: '#2a2748', h: '#433e6c', c: '#5a6080', reel: '#8a86a8', reelD: '#4a4868', red: '#8a1838', mag: '#7a2a6a', cyan: '#2a6a7a', grn: '#2a7a52' };
// wall keys under chandelier light, warmer and paler in two tiers
const JACKPOT_WALL_GLOW = { k: '#0e0a16', d: '#171226', b: '#201832', m: '#291f3e', l: '#34284e', h: '#463664' };
const JACKPOT_WALL_GLOW2 = { k: '#160f1a', d: '#21182c', b: '#2d2038', m: '#382946', l: '#473456', h: '#5c446c' };
let JACKPOT_WALL_ART = null;
function jackpotWallArt() {
    if (JACKPOT_WALL_ART)
        return JACKPOT_WALL_ART;
    const W = JACKPOT_WALL, Br = JACKPOT_WALL_BRASS, D = JACKPOT_DRAPE, C = JACKPOT_CAB;
    // 32x32 trellis wallpaper: 1 px diagonals every 16 px, a dim brass fleuron in each diamond
    const paper = paint(32, 32, p => {
        for (let y = 0; y < 32; y++)
            for (let x = 0; x < 32; x++)
                p.px(x, y, ((x + y) & 15) === 0 || ((x - y + 32) & 15) === 0 ? W.b : W.m);
        for (const [x, y] of [[8, 0], [24, 16], [8, 16], [24, 0]]) {
            const fy = (y + 8) & 31;
            p.px(x, fy - 1, Br.G);
            p.px(x - 1, fy, Br.g);
            p.px(x, fy, Br.Y);
            p.px(x + 1, fy, Br.g);
            p.px(x, fy + 1, Br.g);
        }
    }, null);
    // plainer pinstripe wallpaper for the counting rooms
    const plain = paint(32, 32, p => { for (let x = 0; x < 32; x++)
        p.vl(x, 0, 32, (x & 7) === 0 ? W.b : (x & 7) === 1 ? W.l : W.m); }, null);
    // riveted vault plating: 32x32 plates, lit top/left seam, shaded bottom/right, rivets along the top
    const plate = paint(32, 32, p => {
        p.r(0, 0, 32, 32, W.m);
        p.hl(0, 0, 32, W.k);
        p.vl(0, 0, 32, W.k);
        p.hl(1, 1, 31, W.h);
        p.vl(1, 1, 31, W.l);
        p.hl(1, 31, 31, W.d);
        p.vl(31, 1, 31, W.d);
        for (const x of [5, 13, 21, 27]) {
            p.px(x, 4, W.h);
            p.px(x + 1, 5, W.k);
        }
        for (let y = 8; y < 30; y += 6)
            p.hl(4, y, 24, W.b);
    }, null);
    // brass pin board (shafts and chute): staggered pins with a lit head and a dark shadow
    const pins = paint(16, 16, p => {
        p.r(0, 0, 16, 16, W.d);
        for (const [x, y] of [[3, 3], [11, 11]]) {
            p.px(x, y, Br.Y);
            p.px(x + 1, y, Br.G);
            p.px(x, y + 1, Br.G);
            p.px(x + 1, y + 1, Br.g);
            p.px(x + 2, y + 1, W.k);
            p.px(x + 1, y + 2, W.k);
            p.px(x + 2, y + 2, W.k);
        }
    }, null);
    // fluted pilaster on the cell's west side, with its own shadow on the wall
    const pier = paint(16, 16, p => {
        p.vl(0, 0, 16, W.k);
        p.vl(1, 0, 16, W.h);
        p.vl(2, 0, 16, W.l);
        p.r(3, 0, 6, 16, W.m);
        p.vl(4, 0, 16, W.b);
        p.vl(7, 0, 16, W.b);
        p.vl(9, 0, 16, W.d);
        p.vl(10, 0, 16, W.k);
        p.dith(11, 0, 2, 16, W.k);
    }, null);
    const capital = paint(16, 16, p => { p.r(0, 0, 13, 6, Br.g); p.hl(0, 0, 13, W.k); p.hl(1, 1, 11, Br.G); p.hl(0, 5, 13, W.k); p.r(1, 6, 9, 2, Br.g); p.hl(1, 6, 9, Br.G); p.hl(0, 8, 12, W.k); }, null);
    const base = paint(16, 16, p => { p.r(0, 10, 13, 6, W.k); p.hl(1, 11, 11, Br.g); p.r(1, 12, 11, 3, W.d); p.vl(1, 12, 3, W.b); }, null);
    // cornice under a ceiling: dark band, dim brass dentils, a shadow (no lit top: it sits against the ceiling)
    const cornice = paint(16, 16, p => { p.r(0, 0, 16, 3, W.d); p.hl(0, 1, 16, W.b); for (let x = 0; x < 16; x += 4) {
        p.r(x, 3, 2, 2, Br.g);
        p.px(x, 3, Br.G);
    } p.hl(0, 5, 16, W.k); p.dith(0, 6, 16, 2, W.k); }, null);
    // wainscot over a floor: the rail is dark above and paler below, so it never reads as a ledge
    const wainscot = paint(16, 16, p => {
        p.hl(0, 4, 16, W.k);
        p.hl(0, 5, 16, Br.g);
        p.hl(0, 6, 16, Br.G);
        p.hl(0, 7, 16, W.k);
        p.r(0, 8, 16, 7, W.d);
        p.r(2, 9, 12, 5, W.b);
        p.hl(2, 9, 12, W.k);
        p.vl(2, 9, 5, W.k);
        p.hl(3, 13, 11, W.l);
        p.vl(13, 10, 4, W.l);
        p.hl(0, 15, 16, W.k);
    }, null);
    // Counting-room bay modules (64x32), one per bay chosen by hash. A cashier window: a brass-framed grille over a counter ledge with a
    // pass-through slot. Safe-deposit boxes: a grid of small doors, each with a lit edge, a keyhole and a brass pull. Chip racks: three
    // shelves of stacked chip columns in red, black and brass.
    const cage = paint(64, 32, p => {
        p.r(0, 0, 64, 26, W.k);
        p.r(1, 1, 62, 24, Br.g);
        p.hl(1, 1, 62, Br.G);
        p.vl(1, 1, 24, Br.G);
        p.r(3, 3, 58, 20, W.k);
        for (let x = 4; x < 60; x += 4) {
            p.vl(x, 3, 20, C.c);
            p.vl(x + 1, 3, 20, C.d);
        }
        p.hl(3, 12, 58, C.d);
        p.hl(3, 11, 58, C.c);
        p.r(24, 17, 16, 6, W.k);
        p.hl(24, 17, 16, C.d); // the pass-through slot
        p.r(0, 25, 64, 5, W.k);
        p.hl(1, 26, 62, W.h);
        p.r(1, 27, 62, 2, W.l);
        p.hl(1, 29, 62, W.d);
        p.dith(2, 30, 62, 2, W.k);
    }, null);
    const boxes = paint(64, 32, p => {
        p.r(0, 0, 64, 32, W.k);
        for (let j = 0; j < 4; j++)
            for (let i = 0; i < 6; i++) {
                const x = 1 + i * 10 + (i > 2 ? 3 : 0), y = 1 + j * 8, wd = 9;
                p.r(x, y, wd, 7, W.l);
                p.r(x + 1, y + 1, wd - 1, 6, W.m);
                p.hl(x, y, wd, W.h);
                p.vl(x + wd - 1, y + 1, 6, W.b);
                p.hl(x + 1, y + 6, wd - 1, W.b);
                p.px(x + 2, y + 3, W.k);
                p.r(x + 5, y + 3, 2, 1, Br.G);
                p.px(x + 5, y + 3, Br.Y);
            }
    }, null);
    const racks = paint(64, 32, p => {
        p.r(0, 0, 64, 32, C.k);
        p.r(1, 1, 62, 30, C.d);
        const chip = [C.red, '#1c1626', Br.G, C.red, '#3a3a6a'];
        for (const sy of [9, 19, 29]) {
            p.hl(1, sy, 62, C.l);
            p.hl(1, sy + 1, 62, C.k);
            for (let x = 3, i = 0; x < 60; x += 4, i++) {
                const ht = 3 + Math.floor(hash2(x, sy) * 5), c = chip[Math.floor(hash2(x + 3, sy) * 5)];
                for (let j = 0; j < ht; j++) {
                    p.hl(x, sy - 1 - j, 3, j % 2 ? c : shade(c, 1.35));
                    p.px(x + 2, sy - 1 - j, C.k);
                }
                if (i % 4 === 3)
                    x += 1;
            }
        }
    }, null);
    // chandelier: a chain, two brass tiers with candle bulbs and crystal drops
    const chandelier = paint(24, 22, p => p.map([
        '...........kk...........', '...........Gk...........', '...........gk...........', '...........Gk...........', '..........kYGk..........',
        '..Y....Y..kGGgk..Y....Y.', '.kGk..kGk.kGgk..kGk..kGk', '..GGGGGGGGGGgggggggggg..', '...kgGGGGGGgggggggggk...', '....c..c..c..c..c..c....',
        '....C..C..cYYc..C..C....', '.......Y..kGGgk..Y......', '......kGkGGGggggkGk.....', '.......GGGGgggggggg.....', '........kgGGggggk.......',
        '.........c..c..c........', '.........C..C..C........', '..........c..c..........', '..........C..C..........', '...........cc...........', '...........C............', '........................',
    ], 0, 0, { k: W.k, g: Br.g, G: Br.G, Y: '#f0d890', c: '#8a84b8', C: '#c8c0e8' }), null);
    // velvet drape: vertical folds, a brass tie-back, flaring below it
    const drape = paint(14, 52, p => {
        for (let y = 0; y < 52; y++) {
            const tie = y > 27 && y <= 33, flare = y > 33 ? Math.min(3, (y - 33) >> 2) : 0, x0 = 2 - flare + (tie ? 1 : 0), x1 = 10 + flare - (tie ? 1 : 0);
            for (let x = x0; x <= x1; x++) {
                const f = ((x - x0) + (y > 30 ? (y - 30) >> 3 : 0)) % 4;
                p.px(x, y, x === x0 ? D[3] : f === 0 ? D[2] : f === 1 ? D[3] : f === 2 ? D[1] : D[0]);
            }
        }
        p.r(1, 0, 12, 3, W.k);
        p.hl(2, 1, 10, Br.g);
        p.r(2, 29, 9, 2, Br.G);
        p.hl(2, 29, 9, Br.Y);
    }, null);
    // slot cabinet standing on the floor: topper lamp, reel window, lever, coin tray
    const slot = paint(16, 28, p => p.map([
        '...kkkkkkkkk....', '...kMMMMMMMk....', '...kmmmmmmmk....', '..kkkkkkkkkkk...', '..khhhhhhhhhk...', '..klkkkkkkkdk...',
        '..klRrRrRrRdk.o.', '..klrxrwrxrdk.o.', '..klRrRrRrRdk.c.', '..klkkkkkkkdkkc.', '..klllllllldk.c.', '..klmmmmmmmdkkc.',
        '..klmccccmmdk...', '..klmmmmmmmdk...', '..kkkkkkkkkkk...', '..khhhhhhhhhk...', '..klmmmmmmmdk...', '..klmkkkkmmdk...',
        '..klmkddkmmdk...', '..klmkkkkmmdk...', '..klmmmmmmmdk...', '..klmmmmmmmdk...', '..klmmmmmmmdk...', '..klmmmmmmmdk...',
        '..klmmmmmmmdk...', '..kddddddddkk...', '..kkkkkkkkkkk...', '................',
    ], 0, 0, { k: C.k, d: C.d, m: C.m, l: C.l, h: C.h, c: C.c, M: C.mag, R: C.reelD, r: C.reel, x: C.red, w: '#c8a050', o: C.red }), null);
    // porthole: a riveted chrome ring onto stars and the curve of the Earth
    const porthole = paint(24, 24, p => {
        for (let y = 0; y < 24; y++)
            for (let x = 0; x < 24; x++) {
                const dx = x - 11.5, dy = y - 11.5, d = Math.sqrt(dx * dx + dy * dy);
                if (d > 11.6)
                    continue;
                if (d > 8.6) {
                    p.px(x, y, d > 10.8 ? W.k : dx + dy < -3 ? C.c : dx + dy > 3 ? W.d : W.l);
                    continue;
                }
                const limb = 15 + Math.round(dx * dx / 40);
                p.px(x, y, y < limb - 1 ? JACKPOT_SKY[1] : y === limb - 1 ? JACKPOT_EARTH.rim : y < limb + 3 ? JACKPOT_EARTH.o2 : JACKPOT_EARTH.o1);
            }
        for (const [x, y] of [[11, 1], [3, 7], [20, 7], [3, 16], [20, 16]])
            p.px(x, y, W.h);
        for (const [x, y] of [[8, 6], [15, 4], [12, 10]])
            p.px(x, y, JACKPOT_STAR[1]);
    }, null);
    // back bar: two shelves of bottles (dim glass with a highlight) on a dark cabinet
    const bar = paint(64, 30, p => {
        p.r(0, 0, 64, 30, C.k);
        p.r(1, 1, 62, 28, C.d);
        for (const sy of [12, 26]) {
            p.hl(1, sy, 62, C.l);
            p.hl(1, sy + 1, 62, C.k);
        }
        const glass = ['#2a5a3a', '#7a5420', '#6a1a2a', '#3a3a6a'];
        for (const sy of [12, 26])
            for (let x = 3; x < 60; x += 5) {
                const ht = 6 + Math.floor(hash2(x, sy) * 4), c = glass[Math.floor(hash2(x + 1, sy) * 4)];
                p.r(x, sy - ht, 3, ht, c);
                p.px(x + 1, sy - ht - 1, c);
                p.px(x + 1, sy - ht - 2, C.k);
                p.vl(x, sy - ht + 1, ht - 2, C.reel);
            }
    }, null);
    // counting machine on the floor: a boxy case, a green counter display, a coin tray
    const counter = paint(24, 18, p => p.map([
        '..kkkkkkkkkkkkkkkkkkkk..', '..khhhhhhhhhhhhhhhhhdk..', '..klmmmmmmmmmmmmmmmmdk..', '..klmkkkkkkkkkmmcmcmdk..', '..klmkGgGgGgGkmmmmmmdk..',
        '..klmkkkkkkkkkmmcmcmdk..', '..klmmmmmmmmmmmmmmmmdk..', 'kkkkkkkkkkkkkkkkkkkkkkkk', 'kllllllllllllllllllllldk', 'klmmmmmmmmmmmmmmmmmmmmdk',
        'klmkkkkkkkkkkkkkkkkkmmdk', 'klmkwwywwywwywwywwykmmdk', 'klmkkkkkkkkkkkkkkkkkmmdk', 'klmmmmmmmmmmmmmmmmmmmmdk', 'klmmmmmmmmmmmmmmmmmmmmdk',
        'kdddddddddddddddddddddddk'.slice(0, 24), 'kkkkkkkkkkkkkkkkkkkkkkkk', '........................',
    ], 0, 0, { k: C.k, d: C.d, m: C.m, l: C.l, h: C.h, c: C.c, G: C.grn, g: '#164a32', w: Br.G, y: Br.Y }), null);
    // vault door: a round brass-ringed door with locking bolts, a spoked handwheel and a hinge on the west side
    const vault = paint(48, 48, p => {
        for (let y = 0; y < 48; y++)
            for (let x = 0; x < 48; x++) {
                const dx = x - 23.5, dy = y - 23.5, d = Math.sqrt(dx * dx + dy * dy), lit = dx + dy < -6, shd = dx + dy > 6;
                if (d > 23.6)
                    continue;
                let c = d > 22.4 ? W.k : d > 19 ? (lit ? Br.G : shd ? Br.g : '#45341c') : d > 18 ? W.k : lit ? W.h : shd ? W.b : W.l;
                if (d < 18 && d > 15 && ((Math.round(Math.atan2(dy, dx) / (Math.PI / 6)) + 12) % 2 === 0) && d > 16)
                    c = lit ? Br.Y : Br.G; // bolt heads
                if (d < 7 && d > 5.5)
                    c = lit ? Br.Y : Br.G;
                if (d < 1.8)
                    c = Br.Y;
                p.px(x, y, c);
            }
        for (let a = 0; a < 4; a++)
            for (let r = 2; r < 6; r++) {
                const t = a * Math.PI / 2 + Math.PI / 4;
                p.px(Math.round(23.5 + Math.cos(t) * r), Math.round(23.5 + Math.sin(t) * r), Br.G);
            }
        for (const y of [12, 32]) {
            p.r(0, y, 4, 5, W.k);
            p.r(1, y + 1, 2, 3, Br.G);
        }
    }, null);
    const sconce = paint(8, 10, p => p.map(['..kk....', '.kYYk...', '.kGYk...', '..kGk...', '..kgk...', '.kGGGk..', '..kgk...', '...k....', '........', '........'], 0, 0, { k: W.k, g: Br.g, G: Br.G, Y: '#f0d890' }), null);
    JACKPOT_WALL_ART = { paper, plain, plate, pins, pier, capital, base, cornice, wainscot, cage, boxes, racks, chandelier, drape, slot, porthole, bar, counter, vault, sconce };
    return JACKPOT_WALL_ART;
}
// Interior rooms in tile rects (later rooms do not repaint cells already painted). Outdoor spaces (the Arrival Dock and the Exterior
// Marquee) keep the parallax; hidden cells are painted as ground by the loader and skipped here.
const jackpotInteriors = [
    [[52, 7, 2, 18], 'pins'], [[44, 16, 8, 3], 'pins'], [[120, 7, 4, 3], 'pins'], [[56, 17, 4, 3], 'pins'],
    [[28, 1, 96, 8], 'casino'], [[56, 10, 68, 9], 'lounge'],
    [[56, 20, 84, 6], 'counting'], [[126, 14, 32, 6], 'counting'], [[154, 20, 22, 6], 'counting'],
    [[183, 6, 3, 3], 'dark'], [[240, 19, 64, 7], 'vault'],
];
function paintJackpotWallCell(b, c, props, glows) {
    const A = jackpotWallArt(), x = c.col * 16, y = c.row * 16, bay = c.col & 7, sx = (c.col & 1) * 16, sy = (c.row & 1) * 16, s = c.style;
    if (s === 'dark') {
        b.fillStyle = JACKPOT_WALL.k;
        b.fillRect(x, y, 16, 16);
        return;
    }
    const tex = s === 'pins' ? A.pins : s === 'counting' ? A.plain : s === 'vault' ? A.plate : A.paper;
    if (tex === A.pins)
        b.drawImage(tex, x, y);
    else
        b.drawImage(tex, sx, sy, 16, 16, x, y, 16, 16);
    if (s === 'pins')
        return;
    if (c.ceiling)
        b.drawImage(A.cornice, x, y);
    if (c.floor && s !== 'vault')
        b.drawImage(A.wainscot, x, y);
    if (bay === 0) {
        b.drawImage(A.pier, x, y);
        if (c.ceiling)
            b.drawImage(A.capital, x, y);
        if (c.floor)
            b.drawImage(A.base, x, y);
    }
    const fy = y + 16;
    if ((s === 'casino' || s === 'arena') && c.ceiling && bay === 4) {
        glows.push([x + 8, y + 18]);
        props.push(() => b.drawImage(A.chandelier, x - 4, y + 6));
    }
    if ((s === 'casino' || s === 'arena') && c.ceiling && bay === 0 && ((c.col >> 3) & 1) === 0)
        props.push(() => { b.drawImage(A.drape, x + 10, y + 5); b.drawImage(flipCanvas(A.drape), x - 24, y + 5); });
    if (s === 'casino' && c.floor && bay >= 2 && bay <= 6 && bay !== 4)
        props.push(() => b.drawImage(A.slot, x, fy - 28));
    if (s === 'counting' && c.floor && (bay === 2 || bay === 6))
        props.push(() => b.drawImage(A.counter, x - 4, fy - 18));
    if (s === 'counting' && c.ceiling && bay === 2 && c.room[3] >= 5) { // one bay module per bay, hashed: window, deposit boxes or chip racks
        const pick = hash2(c.col >> 3, c.row * 3 + 1), mod = pick < 0.45 ? A.cage : pick < 0.75 ? A.boxes : A.racks;
        props.push(() => b.drawImage(mod, x - 4, y + 22));
    }
    if (s === 'vault' && c.floor && bay === 4)
        props.push(() => b.drawImage(A.vault, x - 16, fy - 50));
    if (s === 'lounge' && c.row === 12 && bay === 4 && (c.col < 89 || c.col > 98))
        props.push(() => b.drawImage(A.porthole, x - 4, y - 4));
}
// Chandelier light: wall keys near each chandelier remap to the warm tiers with a dithered edge (never alpha).
function jackpotChandelierLight(b, W, H, glows) {
    const base = JACKPOT_WALL;
    const tier = (T) => new Map(Object.entries(T).map(([k, v]) => [hexRGB(base[k]), hexRGB(v)]));
    const outer = tier(JACKPOT_WALL_GLOW), inner = tier(JACKPOT_WALL_GLOW2);
    for (const [cx, cy] of glows) {
        const x0 = Math.max(0, cx - 34), y0 = Math.max(0, cy - 20), w = Math.min(W - x0, 68), h = Math.min(H - y0, 46);
        const img = b.getImageData(x0, y0, w, h), d = img.data;
        for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
                const dx = x0 + i - cx, dy = (y0 + j - cy) * 1.3, r = Math.sqrt(dx * dx + dy * dy);
                if (r > 30 || (r > 23 && ((i + j) & 1)))
                    continue;
                const map = r < 13 || (r < 16 && !((i + j) & 1)) ? inner : outer, o = (j * w + i) * 4, to = map.get((d[o] << 16) | (d[o + 1] << 8) | d[o + 2]);
                if (to !== undefined && d[o + 3]) {
                    d[o] = to >> 16;
                    d[o + 1] = (to >> 8) & 255;
                    d[o + 2] = to & 255;
                }
            }
        b.putImageData(img, x0, y0);
    }
}
// The Exterior Marquee's crown (cols 176-185, rows 0-9) is the sign itself: a brass-framed board with a chasing bulb border, a neon
// spade and three diamonds. Bulbs are missing around the crown mouth on its east face, the dark gap that is the crown room's clue.
function paintJackpotSign(g, L) {
    const x0 = 176 * 16, y1 = 160, Gd = JACKPOT_GOLD, M = JACKPOT_MID_LIGHT, open = (col, row) => tileAt2(L, col, row) === T_EMPTY && !(col >= 177 && col <= 182 && row >= 6 && row <= 8);
    const px = (x, y, c) => { if (!open(x >> 4, y >> 4)) {
        g.fillStyle = c;
        g.fillRect(x, y, 1, 1);
    } };
    for (let y = 0; y < y1; y++)
        for (let x = x0 + 4; x < x0 + 160; x++) {
            const ex = x0 + 159 - x, ey = y1 - 1 - y, edge = Math.min(ex, ey);
            let c = edge < 1 ? Gd.k : edge < 3 ? (ey < ex ? Gd.d : Gd.l) : edge < 8 ? (edge === 3 ? Gd.h : edge === 7 ? Gd.k : Gd.m) : edge === 8 ? '#120f2a' : null;
            if (x === x0 + 4)
                c = Gd.k;
            if (c)
                px(x, y, c);
        }
    for (let y = 0; y < y1 - 8; y++)
        for (let x = x0 + 5; x < x0 + 151; x++)
            px(x, y, (x + y) % 11 === 0 ? '#1a1638' : '#120f2a');
    // bulbs along the frame's centre line, every third lit; none beside the crown mouth (rows 5-9 on the east side)
    const bulb = (x, y, i) => { const lit = i % 3 === 0; px(x, y, lit ? Gd.s : Gd.d); px(x + 1, y, lit ? Gd.h : Gd.k); px(x, y + 1, lit ? Gd.h : Gd.k); px(x + 1, y + 1, Gd.k); };
    for (let i = 0, x = x0 + 8; x < x0 + 154; x += 6, i++)
        bulb(x, y1 - 6, i);
    for (let i = 0, y = 2; y < y1 - 8; y += 6, i++)
        if (y < 84 || y > 150)
            bulb(x0 + 154, y, i);
    // neon: a spade outline over three diamonds, 1 px tubes with a dim glow core
    const spade = (u, v) => { const top = v < 30 ? Math.abs(u) <= v * 0.8 : v < 44 && (Math.hypot(u + 12, v - 34) < 13 || Math.hypot(u - 12, v - 34) < 13 || Math.abs(u) < 2); return top || (v >= 40 && v < 54 && Math.abs(u) <= (v - 40) * 0.6 + 1); };
    const cx = x0 + 80, cy = 22;
    for (let v = 0; v < 56; v++)
        for (let u = -26; u <= 26; u++) {
            if (!spade(u, v))
                continue;
            const edge = !spade(u - 1, v) || !spade(u + 1, v) || !spade(u, v - 1) || !spade(u, v + 1);
            px(cx + u, cy + v, edge ? M.mag : (u + v) % 4 === 0 ? M.magD : '#120f2a');
        }
    for (const dxc of [-40, 0, 40])
        for (let v = -8; v <= 8; v++)
            for (let u = -6; u <= 6; u++) {
                const d = Math.abs(u) / 6 + Math.abs(v) / 8;
                if (d > 1)
                    continue;
                px(cx + dxc + u, 106 + v, d > 0.8 ? M.cyan : d > 0.5 ? M.cyanD : '#120f2a');
            }
}
// The arena floor is the roulette table: below the brass nosing (left untouched, so the walkable top reads as everywhere else) a padded
// leather rail, then the green felt layout seen front-on: brass lines around a green zero box and rows of red and black number boxes,
// each with a pale pip, and the dozen bets along the bottom.
function paintJackpotTable(g, L) {
    if (!L.door)
        return;
    const x0 = (L.door.col + 1) * 16, x1 = (L.w - 1) * 16, top = L.bossRoomY + 11 * 16, F = JACKPOT_FELT, Lq = JACKPOT_LACQUER, Br = JACKPOT_BRASS;
    const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    // padded rail: a rounded leather roll lit on top, buttoned every 16 px
    fill(Lq.k, x0, top + 6, x1 - x0, 1);
    fill(Lq.h, x0, top + 7, x1 - x0, 1);
    fill(Lq.l, x0, top + 8, x1 - x0, 2);
    fill(Lq.m, x0, top + 10, x1 - x0, 1);
    fill(Lq.d, x0, top + 11, x1 - x0, 1);
    fill(Lq.k, x0, top + 12, x1 - x0, 1);
    for (let x = x0 + 8; x < x1; x += 16) {
        fill(Lq.b, x, top + 9, 2, 1);
        fill(Lq.s, x, top + 8, 1, 1);
    }
    const y0 = top + 13, y1 = top + 48;
    fill(F.m, x0, y0, x1 - x0, y1 - y0);
    fill(F.d, x0, y0, x1 - x0, 1);
    fill(F.l, x0, y0 + 1, x1 - x0, 1);
    // the layout: zero box at the west end, three rows of numbers, the dozens below
    const lx = x0 + 6, lw = x1 - x0 - 12, zero = 16, cols = Math.floor((lw - zero) / 12), cw = 12, rowsY = [y0 + 4, y0 + 12, y0 + 20], dz = y0 + 28;
    const line = (x, y, w, h) => fill(Br.m, x, y, w, h);
    line(lx, y0 + 3, zero + cols * cw + 1, 1);
    line(lx, dz, zero + cols * cw + 1, 1);
    line(lx, dz + 6, zero + cols * cw + 1, 1);
    line(lx, y0 + 3, 1, 32);
    for (let i = 0; i <= cols; i++)
        line(lx + zero + i * cw, y0 + 3, 1, i % 4 === 0 ? 32 : 25);
    for (const ry of [y0 + 11, y0 + 19])
        line(lx + zero, ry, cols * cw, 1);
    fill(F.h, lx + 3, y0 + 9, zero - 5, 14);
    fill(F.l, lx + 4, y0 + 10, zero - 7, 12);
    fill(JACKPOT_GOLD.l, lx + 7, y0 + 15, 2, 2); // zero
    for (let i = 0; i < cols; i++)
        for (let j = 0; j < 3; j++) {
            const bx = lx + zero + i * cw + 3, by = rowsY[j] + 2, red = (i + j) % 2 === 0;
            fill(red ? JACKPOT_POCKET.red : JACKPOT_POCKET.blk, bx, by, 6, 4);
            fill(red ? '#b42a52' : '#2e2840', bx, by, 6, 1);
            fill(JACKPOT_SPIKE.l, bx + 2, by + 2, 2, 1);
        }
    for (let i = 0; i < cols; i += 4)
        fill(F.l, lx + zero + i * cw + 6, dz + 2, cw * 4 - 11, 2); // dozen bets
    fill(F.d, x0, y1 - 1, x1 - x0, 1);
}
// Back walls go on a scratch layer drawn behind the terrain; the sign is painted over its terrain.
function paintJackpotDetails(g, L) {
    const hidden = (col, row) => jackpotHiddenCells.some(([x, y, w, h]) => col >= x && col < x + w && row >= y && row < y + h);
    const open = (col, row) => { const v = tileAt2(L, col, row); return (v === T_EMPTY || v === T_PULSE) && !hidden(col, row); };
    const solid = (col, row) => !open(col, row);
    const rooms = L.door ? [...jackpotInteriors, [[L.door.col + 1, L.bossRoomY / 16, L.w - L.door.col - 1, H / 16], 'arena']] : jackpotInteriors;
    const inRoom = (col, row) => rooms.some(([[x, y, w, h]]) => col >= x && col < x + w && row >= y && row < y + h);
    const back = makeCanvas(L.w * 16, L.h * 16), b = back.getContext('2d'), Wl = JACKPOT_WALL;
    const dither = (x, y, w, h, col) => { b.fillStyle = col; for (let j = 0; j < h; j++)
        for (let i = (j + x + y) & 1; i < w; i += 2)
            b.fillRect(x + i, y + j, 1, 1); };
    const done = new Set(), glows = [], props = [], edges = [];
    for (const [room, style] of rooms)
        for (let row = room[1]; row < room[1] + room[3]; row++)
            for (let col = room[0]; col < room[0] + room[2]; col++) {
                if (!open(col, row) || done.has(row * L.w + col))
                    continue;
                done.add(row * L.w + col);
                const ceiling = solid(col, row - 1), floor = solid(col, row + 1), x = col * 16, y = row * 16;
                paintJackpotWallCell(b, { col, row, style, ceiling, floor, room }, props, glows);
                edges.push(() => {
                    if (ceiling)
                        dither(x, y + 8, 16, 2, Wl.k);
                    if (solid(col - 1, row))
                        dither(x, y, 2, 16, Wl.k);
                    // openings to the outside end in a dark rim above and a pilaster at the sides
                    if (open(col, row - 1) && !inRoom(col, row - 1)) {
                        b.fillStyle = Wl.k;
                        b.fillRect(x, y, 16, 2);
                        b.fillStyle = Wl.d;
                        b.fillRect(x, y + 2, 16, 1);
                    }
                    if (open(col + 1, row) && !inRoom(col + 1, row))
                        b.drawImage(jackpotWallArt().pier, 0, 0, 11, 16, x + 5, y, 11, 16);
                    if (open(col - 1, row) && !inRoom(col - 1, row))
                        b.drawImage(jackpotWallArt().pier, 0, 0, 11, 16, x, y, 11, 16);
                });
            }
    jackpotChandelierLight(b, L.w * 16, L.h * 16, glows);
    b.drawImage(jackpotWallArt().bar, 90 * 16, 11 * 16 + 2); // the lounge's back bar behind the bar counter
    b.drawImage(jackpotWallArt().sconce, 46 * 16 + 4, 16 * 16 + 4); // the chute alcove's lamp
    for (const f of props)
        f();
    for (const f of edges)
        f();
    g.globalCompositeOperation = 'destination-over';
    g.drawImage(back, 0, 0);
    g.globalCompositeOperation = 'source-over';
    paintJackpotSign(g, L);
    paintJackpotTable(g, L);
}
