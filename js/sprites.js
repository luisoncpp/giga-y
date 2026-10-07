'use strict';
// ---------- Sprite generation: pixel-map parts (hero, enemies) + shaded shapes (bosses, shots, items, FX) ----------
function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (f < 1) {
        r *= f;
        g *= f;
        b *= f;
    }
    else {
        r += (255 - r) * (f - 1);
        g += (255 - g) * (f - 1);
        b += (255 - b) * (f - 1);
    }
    return '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
}
// 5-step ramp from a base colour: keys 1 (darkest) .. 5 (highlight)
const ramp5 = (c, lo = 0.36, hi = 1.75) => ({ 1: shade(c, lo), 2: shade(c, (lo + 1) / 2 + 0.06), 3: c, 4: shade(c, (hi + 1) / 2), 5: shade(c, hi) });
// Selective outline: outline pixels that sit inside the silhouette take a dark tint of their neighbours
function selout(c, ol = '#0e0c1a', k = 0.42) {
    const g = c.getContext('2d'), w = c.width, h = c.height;
    const id = g.getImageData(0, 0, w, h), d = id.data;
    const or = parseInt(ol.slice(1, 3), 16), og = parseInt(ol.slice(3, 5), 16), ob = parseInt(ol.slice(5, 7), 16);
    const isOl = (i) => d[i * 4 + 3] && d[i * 4] === or && d[i * 4 + 1] === og && d[i * 4 + 2] === ob;
    const out = new Uint8ClampedArray(d);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (!isOl(i))
                continue;
            let edge = false, r = 0, gg = 0, b = 0, n = 0;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const X = x + dx, Y = y + dy;
                if (X < 0 || Y < 0 || X >= w || Y >= h) {
                    edge = true;
                    continue;
                }
                const j = Y * w + X;
                if (!d[j * 4 + 3]) {
                    edge = true;
                    continue;
                }
                if (!isOl(j)) {
                    r += d[j * 4];
                    gg += d[j * 4 + 1];
                    b += d[j * 4 + 2];
                    n++;
                }
            }
            if (edge || !n)
                continue;
            out[i * 4] = r / n * k;
            out[i * 4 + 1] = gg / n * k;
            out[i * 4 + 2] = b / n * k;
        }
    id.data.set(out);
    g.putImageData(id, 0, 0);
    return c;
}
const HERO_PALS = [
    ['#1fa88e', '#6ff0cc', '#0b5e52'], // Nova buster
    ['#d8541c', '#ff9c5c', '#7a200c'], // Blaze Arc
    ['#3c8ce8', '#9cd4ff', '#1a4498'], // Cryo Shield
    ['#d4b418', '#fff278', '#806808'], // Spark Seeker
    ['#63b8bb', '#dcffff', '#776235'], // Gale
    ['#b68028', '#ffd578', '#61431a'], // Quake
    ['#259fbd', '#edffff', '#155271'], // Tidal
    ['#46943a', '#ceff79', '#23542b'], // Hive
    ['#9360cd', '#ffefcf', '#4a2778'], // Gravity
];
const VISOR = '#ff8a1c';
const OL = '#0e0c1a';
const SILVER = ['#3a4060', '#5a6282', '#98a2c0', '#d6deee', '#ffffff'];
const SILVER_BACK = ['#2a2e48', '#454c68', '#6c7494', '#98a2c0', '#c4ccde'];
function heroPal(M, back, mood, plated = false) {
    const R = ramp5(M[0], 0.34, 1.9);
    const P = {
        o: OL, 1: R[1], 2: M[2], 3: M[0], 4: M[1], 5: R[5], H: R[5], L: M[1], M: M[0],
        a: '#5a6282', b: '#98a2c0', c: '#d6deee', d: '#ffffff',
        k: '#0a0e1e', K: '#26324e', v: VISOR, V: '#ffd27a', g: '#ff7a18', G: '#ffe08a', r: '#a8380c',
        j: '#262840', J: '#44476a',
        s: '#ffd5ab', t: '#be805c', w: '#50e8f0', e: '#ffffff', i: '#2a9cf0',
    };
    if (back)
        Object.assign(P, { 5: M[1], 4: M[0], 3: M[2], 2: R[1], 1: shade(M[2], 0.45), H: M[1], L: M[0], M: M[2], d: '#c4ccde', c: '#98a2c0', b: '#6c7494', a: '#454c68', J: '#34365a', j: '#1c1e32' });
    // Owned armor: silver plates keep the weapon-colored shadow edges, and white trim takes the weapon ramp.
    if (plated) {
        const S = back ? SILVER_BACK : SILVER;
        Object.assign(P, { a: P[2], b: P[3], c: P[4], d: P[5] });
        Object.assign(P, { 5: S[4], 4: S[3], 3: S[2], '+': OL, '=': S[3], '-': S[2], '*': VISOR, '!': '#ffd27a' });
    }
    else
        Object.assign(P, { '*': P[4], '!': P[5] });
    if (mood === 'blink')
        Object.assign(P, { e: P.s, i: P.t });
    if (mood === 'hurt')
        Object.assign(P, { v: '#ffffff', V: '#ffffff' });
    return P;
}
// Armor bit that plates each part (playerArmorMask): Boots=1, Arms=2, Body=4, Helmet=8.
const heroRegion = (part) => part.startsWith('leg') ? 1 : part.startsWith('arm') || part === 'buster' ? 2
    : part === 'torso' ? 4 : part.startsWith('head') ? 8 : 0;
function composeHero(p, M, layout, shoot, mood, mask = 0) {
    const pals = {};
    for (const [part, x, y, fl = ''] of layout) {
        if (fl.includes(shoot ? 'n' : 's'))
            continue;
        const back = fl.includes('b'), plated = (mask & heroRegion(part)) !== 0;
        const pal = pals[back + ':' + plated] ||= heroPal(M, back, mood, plated);
        p.map(HERO_ART[part], x, y, pal, fl.includes('x'));
    }
}
const SPR = {};
const playerArmorMask = () => ARMOR_IDS.reduce((mask, id, bit) => mask | (hasCollectible(id) ? 1 << bit : 0), 0);
const EQUIPMENT_ICONS = {
    boots: ['............', '............', '..oooo......', '..occco.....', '..obVco.....', '..obVco.....', '..obccooo...', '..obccccco..', '..ooooooo...', '............', '............', '............'],
    arms: ['............', '............', '............', '.ooooooo....', '.occccccoo..', '.obbbccccko.', '.oaaabbbbko.', '..oooooooo..', '............', '............', '............', '............'],
    body: ['............', '...oooooo...', '..occcccco..', '.ocbbbbbbco.', '.oboocooobo.', '..obcVcbbo..', '..obcccbo...', '...obcbo....', '...obbo.....', '....oo......', '............', '............'],
    helmet: ['............', '.....oo.....', '....ocdo....', '..ooccccoo..', '.occcccccco.', '.ocboooobco.', '.obowwwwobo.', '..oboooobo..', '...oooooo...', '............', '............', '............'],
};
function equipmentSprite(kind, owned = true, amount = 0, capacity = 28) {
    const tank = kind === 'healthTank' || kind === 'ammoTank';
    // Nonzero partial tanks never appear empty or full; these are content levels, not ownership colors.
    const fill = !amount ? 0 : amount >= capacity ? 8 : clamp(Math.ceil(amount / capacity * 8), 1, 7);
    const key = kind + ':' + Number(owned) + ':' + (tank ? fill : 0);
    if (SPR.equipmentCache[key])
        return SPR.equipmentCache[key];
    const P = heroPal(HERO_PALS[0]);
    if (!owned)
        for (const color in P)
            if (color !== 'o')
                P[color] = '#55566d';
    const sprite = mkSpr(paint(12, tank ? 16 : 12, p => {
        if (!tank)
            p.map(EQUIPMENT_ICONS[kind], 0, 0, P);
        else {
            p.r(3, 0, 6, 2, OL);
            p.hl(4, 1, 4, P.c);
            p.r(1, 2, 10, 13, OL);
            p.r(2, 3, 8, 11, P.a);
            p.hl(3, 3, 6, P.d);
            p.r(3, 5, 6, 8, '#1c263a');
            if (owned && fill) {
                p.r(4, 13 - fill, 4, fill, kind === 'ammoTank' ? '#ffe070' : '#6ff0cc');
                p.vl(4, 13 - fill, fill, '#ffffff');
            }
            if (kind === 'healthTank') {
                p.hl(4, 4, 4, P.d);
                p.vl(5, 3, 3, P.d);
            }
            else {
                p.px(7, 3, P.d);
                p.hl(5, 4, 3, P.d);
                p.px(5, 5, P.d);
            }
            p.hl(3, 15, 6, OL);
        }
        if (!owned) {
            const y = tank ? 9 : 6;
            p.hl(3, y, 6, '#0e0c1a');
            p.hl(4, y + 1, 4, '#9294ab');
        }
    }, null), 6, tank ? 16 : 12);
    return SPR.equipmentCache[key] = sprite;
}
// ---- pickups ----
// Named pickup ramps, [darkest .. highlight]. Health is warm red, ammo cool blue, tanks match their pause-menu fill.
const PICKUP_RAMPS = {
    steel: SILVER,
    health: ['#5a0c22', '#c41e3e', '#ff5a5a', '#ffaa8c', '#fff4e0'],
    ammo: ['#0c2466', '#1c66d6', '#40b4ff', '#a8ecff', '#ffffff'],
    glass: ['#101634', '#1e2a5c', '#34509a', '#6a9ad8', '#c8e8ff'],
    heart: ['#7a1238', '#d42a5c', '#ff5a82', '#ffc4d4', '#ffffff'],
    heal: ['#0b4a40', '#16907a', '#3ccfaa', '#9cf8dc', '#f0fff8'],
    amber: ['#5a3a08', '#b07a10', '#f0b820', '#ffe070', '#fffbe0'],
};
// Animation cadence shared by every pickup: frame index from an actor age in ticks.
const PICKUP_FRAME_TICKS = 5;
const pickupFrame = (frames, age) => frames[Math.floor(age / PICKUP_FRAME_TICKS) % frames.length];
// Four-point glint painted after outlining so it never gains a dark rim.
function pickupGlint(c, x, y, size) {
    const g = c.getContext('2d'), tip = PICKUP_RAMPS.ammo[3];
    g.fillStyle = '#ffffff';
    g.fillRect(x, y, 1, 1);
    for (let i = 1; i <= size; i++) {
        g.fillStyle = i === size && size > 1 ? tip : '#ffffff';
        g.fillRect(x - i, y, 1, 1);
        g.fillRect(x + i, y, 1, 1);
        g.fillRect(x, y - i, 1, 1);
        g.fillRect(x, y + i, 1, 1);
    }
    return c;
}
// Horizontal energy capsule: steel end caps, dark seams and an emissive core that brightens on odd frames.
function energyCapsule(w, h, core, frame) {
    const S = PICKUP_RAMPS.steel, capW = h <= 6 ? 3 : 4, body = SH.rect(1, 1, w, h, h <= 6 ? 2 : 3);
    const sprite = paint(w + 2, h + 2, p => tint(p, body, (x, y) => {
        const lx = x - 1, ly = y - 1;
        if (lx === capW - 1 || lx === w - capW)
            return ly === 0 ? S[1] : S[0];
        if (lx < capW - 1 || lx > w - capW) {
            if (lx === 1 && ly === 1)
                return S[4];
            return S[clamp(Math.round(3.6 - 3.6 * ly / (h - 1)) - (lx === w - 1 ? 1 : 0), 0, 4)];
        }
        if (ly === 1 && lx <= capW + 1)
            return core[4];
        const d = Math.abs(ly - (h - 1) * 0.4) / (h / 2), v = 3 - Math.round(d * 2) - (ly === h - 1 ? 1 : 0);
        return core[clamp(v + (frame & 1 && v >= 3 ? 1 : 0), 0, 4)];
    }), OL);
    return mkSpr(sprite, (w + 2) >> 1, h + 2);
}
// Extra life: Nova's head with a periodic glint above the helmet.
function oneUpFrames() {
    return [0, 0, 0, 0, 0, 1, 2, 0].map(size => {
        const c = selout(paint(15, 13, p => p.map(HERO_ART.headS, 0, 4, heroPal(HERO_PALS[0])), null));
        return mkSpr(size ? pickupGlint(c, 11, 2, size) : c, 5, 13);
    });
}
const HEART_ART = [
    '............', '.oooo..oooo.', 'oWddcoocccbo', 'oWdccccccbbo', 'odcccccccbbo', 'odccccccbbao',
    'occcccccbbao', '.occcccbbao.', '..occcbbao..', '...occbao...', '....obao....', '.....oo.....',
];
// Heart: faceted gem whose shadow facets light up on the beat, then a glint.
function heartFrames() {
    const R = PICKUP_RAMPS.heart;
    return [1, 1, 0, 0, 0, 0, 0, 0].map((beat, frame) => {
        const pal = { o: OL, W: R[4], d: R[3 + beat], c: R[2], b: R[1 + beat], a: R[beat] };
        const c = paint(12, 12, p => p.map(HEART_ART, 0, 0, pal), null);
        return mkSpr(frame === 4 ? pickupGlint(c, 3, 3, 1) : frame === 5 ? pickupGlint(c, 3, 3, 2) : c, 6, 12);
    });
}
// Armor capsule: steel dome and pedestal, lit glass with a scan band, and the part floating inside.
function armorCapsuleFrames(kind) {
    const S = PICKUP_RAMPS.steel, Gl = PICKUP_RAMPS.glass, A = PICKUP_RAMPS.amber, icon = heroPal(HERO_PALS[0]);
    const bob = [0, 0, -1, -1, -1, -1, 0, 0];
    return bob.map((dy, frame) => {
        const c = paint(20, 28, p => {
            p.hl(6, 1, 8, S[3]);
            p.hl(4, 2, 12, S[3]);
            p.px(5, 2, S[4]);
            p.hl(3, 3, 14, S[2]);
            p.hl(2, 4, 16, S[1]);
            p.r(9, 1, 2, 2, frame < 4 ? Gl[4] : Gl[2]);
            p.vl(1, 4, 18, S[3]);
            p.vl(2, 4, 18, S[2]);
            p.vl(17, 4, 18, S[1]);
            p.vl(18, 4, 18, S[0]);
            p.r(3, 5, 14, 17, Gl[1]);
            p.vl(3, 5, 17, Gl[3]);
            p.vl(4, 5, 17, Gl[2]);
            p.vl(16, 5, 17, Gl[0]);
            p.dith(5, 18, 11, 2, Gl[2], 0);
            p.r(5, 20, 11, 2, Gl[2]);
            p.hl(5, 6 + ((frame * 2) % 12), 11, Gl[2]);
            p.map(EQUIPMENT_ICONS[kind], 4, 8 + dy, icon);
            p.hl(1, 22, 18, frame & 2 ? Gl[4] : Gl[3]);
            p.hl(1, 23, 18, S[3]);
            p.hl(1, 24, 18, S[2]);
            p.hl(1, 25, 18, S[1]);
            p.hl(2, 26, 16, S[0]);
            p.px(4, 24, A[3]);
            p.px(15, 24, A[3]);
        }, OL);
        return mkSpr(frame === 6 ? pickupGlint(c, 15, 6, 2) : c, 10, 28);
    });
}
// Tank pickup: colored cylinder with steel neck and bands, and its glowing symbol in a glass window.
const TANK_SYMBOLS = {
    healthTank: ['.##.', '.##.', '####', '####', '.##.', '.##.'],
    ammoTank: ['..##', '.##.', '####', '.##.', '##..'],
};
function tankPickupFrames(kind) {
    const S = PICKUP_RAMPS.steel, Gl = PICKUP_RAMPS.glass, R = kind === 'ammoTank' ? PICKUP_RAMPS.amber : PICKUP_RAMPS.heal;
    const shades = [R[2], R[3], R[2], R[2], R[2], R[1], R[1], R[0]];
    return [0, 0, 0, 0, 1, 1, 0, 0].map((dim, frame) => {
        const c = paint(12, 16, p => {
            p.hl(4, 1, 4, S[3]);
            p.hl(4, 2, 4, S[2]);
            p.px(4, 1, S[4]);
            for (let x = 0; x < 8; x++)
                p.vl(2 + x, 3, 12, shades[x]);
            p.hl(2, 4, 8, S[2]);
            p.px(3, 4, S[3]);
            p.hl(2, 13, 8, S[1]);
            p.hl(2, 14, 8, R[0]);
            p.r(4, 6, 4, 6, Gl[0]);
            p.vl(4, 6, 6, Gl[1]);
            const sym = TANK_SYMBOLS[kind];
            p.map(sym, 4, 6 + Math.floor((6 - sym.length) / 2), { '#': R[4 - dim] });
        }, OL);
        return mkSpr(frame === 7 ? pickupGlint(c, 9, 3, 1) : c, 6, 16);
    });
}
function buildEquipmentSprites() {
    SPR.equipmentCache = Object.create(null);
    SPR.permanent = {};
    SPR.permanent.heart = heartFrames();
    for (const kind of ARMOR_IDS.map(id => UPGRADE_DATA[id].kind))
        SPR.permanent[kind] = armorCapsuleFrames(kind);
    SPR.permanent.healthTank = tankPickupFrames('healthTank');
    SPR.permanent.ammoTank = tankPickupFrames('ammoTank');
    SPR.airDashTrail = [0, 1].map(frame => mkSpr(paint(27, 16, p => {
        for (let i = 0; i < 3; i++) {
            const y = 2 + i * 5 + ((frame + i) & 1), x = 2 + ((i + frame) % 3) * 4;
            p.hl(x, y, 25 - x, '#18657c');
            p.hl(x + 4, y + 1, 21 - x, '#63dfef');
            p.hl(19, y + 1, 6, '#e2ffff');
        }
    }, null), 27, 16));
}
function heroSprites(palette, mask = playerArmorMask()) {
    const key = palette + ':' + (mask & 15);
    if (SPR.heroCache[key])
        return SPR.heroCache[key];
    const M = HERO_PALS[palette] || HERO_PALS[0];
    const set = {};
    for (const k in HERO_LAYOUT) {
        const mood = k === 'blink' ? 'blink' : k === 'hurt' ? 'hurt' : null;
        set[k] = mkSpr(selout(paint(36, 36, p => composeHero(p, M, HERO_LAYOUT[k], false, mood, mask), null)), 18, 35);
        if (k !== 'hurt' && k !== 'blink')
            set[k + 'S'] = mkSpr(selout(paint(36, 36, p => composeHero(p, M, HERO_LAYOUT[k], true, mood, mask), null)), 18, 35);
    }
    // teleport beam: layered column with a pointed tip
    const R = ramp5(M[0], 0.34, 1.9);
    set.beam = mkSpr(paint(10, 36, p => {
        const cols = [OL, M[2], M[0], M[1], '#ffffff', '#ffffff', M[1], M[0], M[2], OL];
        for (let y = 0; y < 36; y++) {
            const pinch = Math.max(0, y - 30);
            for (let x = pinch; x < 10 - pinch; x++)
                p.px(x, y, x === pinch || x === 9 - pinch ? OL : cols[x]);
        }
        for (let y = 2; y < 30; y += 7) {
            p.px(4, y, R[5]);
            p.px(5, y + 3, R[5]);
        }
        // Materialisation bands carry equipment identity while the narrow beam hides the body.
        [27, 20, 16, 8].forEach((y, bit) => { if (mask & 1 << bit) {
            p.hl(2, y, 6, '#d6deee');
            p.hl(3, y + 1, 4, '#ffffff');
        } });
    }, null), 5, 35);
    // materialising: squashed copy of the idle frame
    const squash = (k) => { const c = makeCanvas(36, 36), g = c.getContext('2d'); const h = Math.round(36 * k); g.drawImage(set.idle.c, 0, 0, 36, 36, 0, 36 - h, 36, h); return mkSpr(c, 18, 35); };
    set.tp0 = squash(0.42);
    set.tp1 = squash(0.72);
    SPR.heroCache[key] = set;
    return set;
}
function buildSprites() {
    SPR.heroCache = Object.create(null);
    // Compatibility palette access stays lazy, including menu and reward callers.
    SPR.hero = HERO_PALS.map((_, palette) => null);
    HERO_PALS.forEach((_, palette) => Object.defineProperty(SPR.hero, palette, { get: () => heroSprites(palette) }));
    buildEquipmentSprites();
    const head = selout(paint(11, 9, p => p.map(HERO_ART.headS, 0, 0, heroPal(HERO_PALS[0])), null));
    SPR.lifeIcon = mkSpr(head, 5, 4);
    SPR.oneUp = oneUpFrames();
    // ---- player shots ----
    const GOLD = ['#6a2400', '#ff9a10', '#ffd848', '#fff6c0', '#ffffff'];
    const CYAN = ['#062a50', '#1a80d0', '#40c8ff', '#b8f4ff', '#ffffff'];
    const FIRE = ['#5a0c00', '#e03810', '#ff7a20', '#ffc040', '#fff6c8'];
    const ICE = ['#1a4a90', '#4a98e0', '#90d0ff', '#d8f4ff', '#ffffff'];
    const PINK = ['#500020', '#ff3a80', '#ff90b8', '#ffd8e8', '#ffffff'];
    SPR.pellet = mkSpr(paint(10, 8, p => glow(p, 5, 4, 4.4, 3.2, GOLD, 0.5), null), 5, 4);
    SPR.charge1 = [0, 1].map(f => mkSpr(paint(20, 14, p => {
        for (let i = 0; i < 3; i++) {
            const y = 3 + i * 4 - f + (i === 1 ? f * 2 : 0);
            p.hl(2 + ((i + f) & 1) * 2, y, 6, GOLD[1]);
            p.hl(4 + ((i + f) & 1) * 2, y, 3, GOLD[2]);
        }
        glow(p, 12, 7, 6.5, 5.5, GOLD, 0.6);
    }, null), 12, 7));
    SPR.charge2 = [0, 1].map(f => mkSpr(paint(34, 24, p => {
        for (let i = 0; i < 5; i++) {
            const y = 4 + i * 4 + ((i + f) & 1), len = 10 + ((i * 7 + f * 5) % 7);
            p.r(15 - len, y, len, 3, CYAN[0]);
            p.hl(16 - len, y + 1, len - 1, i % 2 ? CYAN[1] : CYAN[2]);
        }
        glow(p, 23, 12, 10, 9, CYAN, 0.8);
    }, null), 24, 12));
    SPR.fireball = [0, 1].map(f => mkSpr(paint(16, 14, p => {
        const tail = SH.poly([[1, 7 + (f ? -2 : 2)], [8, 3], [8, 11]]);
        tint(p, tail, () => FIRE[1]);
        tint(p, SH.and(tail, (x, y) => x > 4), () => FIRE[2]);
        glow(p, 9, 7, 5.5, 5.5, FIRE, 0.5);
    }, null), 9, 7));
    SPR.flame = [0, 1].map(f => mkSpr(paint(14, 20, p => flame(p, 7, 19, 5.5, f ? 18 : 15, FIRE, f), null), 7, 19));
    SPR.iceOrb = mkSpr(paint(14, 14, p => {
        const cr = SH.poly([[7, 0.5], [12.5, 4], [12.5, 10], [7, 13.5], [1.5, 10], [1.5, 4]]);
        blob(p, cr, ICE, { ol: '#123a80', flat: true });
        tint(p, cr, (x, y) => x < 7 && y < 7 ? ICE[3] : x >= 7 && y >= 7 ? ICE[1] : null);
        p.vl(7, 2, 10, '#ffffff');
        p.px(4, 4, '#ffffff');
    }, null), 7, 7);
    SPR.spark = [0, 1].map(f => mkSpr(paint(18, 18, p => {
        const Y = ['#705000', '#ffe040', '#fff8a0', '#ffffff'];
        const rays = f ? [[9, 0], [9, 17], [0, 9], [17, 9]] : [[2, 2], [15, 2], [2, 15], [15, 15]];
        for (const [x, y] of rays)
            zap(p, 9, 9, x, y, Y);
        glow(p, 9, 9, 4.5, 4.5, Y);
    }, null), 9, 9));
    // ---- enemy shots ----
    SPR.ebullet = mkSpr(paint(8, 8, p => glow(p, 4, 4, 3, 3, PINK), null), 4, 4);
    SPR.eball = [0, 1].map(f => mkSpr(paint(14, 14, p => glow(p, 7, 7, 5.2 + f * 0.6, 5.2 + f * 0.6, PINK), null), 7, 7));
    SPR.missile = [0, 1].map(f => mkSpr(selout(paint(18, 10, p => {
        const GR = rampOf('#8890a0', 0.36, 1.55), RD = rampOf('#e03030', 0.4, 1.7);
        glow(p, 3, 5, f ? 3 : 2.2, f ? 2.2 : 1.6, ['#ff5010', '#ffa020', '#ffe070', '#ffffff'], 0, null);
        blob(p, SH.poly([[4, 1], [8, 3], [8, 7], [4, 9]]), GR, { flat: true });
        blob(p, SH.rect(5, 3, 9, 4, 2), GR);
        blob(p, SH.poly([[13, 3], [17, 5], [13, 7]]), RD, { flat: true });
    }, null)), 9, 5));
    SPR.shock = [0, 1].map(f => mkSpr(paint(18, 18, p => {
        flame(p, 9, 17, 7, f ? 16 : 13, ['#5a2000', '#ff8a20', '#ffc040', '#fff0a0', '#ffffff'], f);
    }, null), 9, 17));
    SPR.icicle = mkSpr(paint(12, 21, p => {
        const sh = SH.poly([[1, 0], [11, 0], [6.5, 20]]);
        blob(p, sh, ICE, { ol: '#1a4a90', flat: true });
        tint(p, sh, (x, y) => x < 6 ? ICE[3] : x > 6 ? ICE[1] : '#ffffff');
        p.hl(2, 0, 8, '#ffffff');
    }, null), 6, 1);
    SPR.iceSpike = mkSpr(paint(15, 11, p => {
        const sh = SH.poly([[0, 0.5], [14.5, 5.5], [0, 10.5]]);
        blob(p, sh, ICE, { ol: '#1a4a90', flat: true });
        tint(p, sh, (x, y) => y < 5 ? ICE[3] : y > 5 ? ICE[1] : '#ffffff');
    }, null), 7, 5);
    // ---- items ----
    const capsuleFrames = (w, h, core) => [0, 1].map(frame => energyCapsule(w, h, core, frame));
    SPR.hpS = capsuleFrames(10, 6, PICKUP_RAMPS.health);
    SPR.hpB = capsuleFrames(14, 10, PICKUP_RAMPS.health);
    SPR.wpS = capsuleFrames(10, 6, PICKUP_RAMPS.ammo);
    SPR.wpB = capsuleFrames(14, 10, PICKUP_RAMPS.ammo);
    SPR.checkpoint = [0, 1].map(on => mkSpr(selout(paint(12, 31, p => {
        const GR = rampOf('#8890a0', 0.36, 1.55);
        blob(p, SH.rect(4, 9, 4, 18), GR);
        blob(p, SH.rect(1, 26, 10, 4, 1), GR, { gloss: GR[4] });
        blob(p, SH.rect(1, 2, 10, 8, 3), rampOf('#4a5064', 0.4, 1.5));
        glow(p, 6, 6, 3, 2.6, on ? ['#083a18', '#20c050', '#60ff90', '#d0ffe0'] : ['#3a0808', '#c02020', '#ff5050', '#ffc8c8'], 0, null);
    }, null)), 6, 31));
    // ---- FX ----
    const bumpy = (cx, cy, r, amp, seed) => (x, y) => { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, a = Math.atan2(dy, dx); return Math.hypot(dx, dy) <= r + Math.sin(a * 5 + seed) * amp + Math.sin(a * 3 - seed * 2) * amp * 0.6; };
    const cut = (p, sh) => { p.g.globalCompositeOperation = 'destination-out'; tint(p, sh, () => '#000'); p.g.globalCompositeOperation = 'source-over'; };
    SPR.boom = [0, 1, 2, 3, 4].map(i => mkSpr(paint(30, 30, p => {
        const c = 15;
        if (i === 0) {
            tint(p, SH.ell(c, c, 5, 5), () => '#ffe070');
            tint(p, SH.ell(c, c, 3.5, 3.5), () => '#ffffff');
        }
        if (i === 1) {
            tint(p, bumpy(c, c, 9, 1, 1), () => '#ff9a20');
            tint(p, bumpy(c, c, 7, 1, 2), () => '#ffe070');
            tint(p, SH.ell(c, c, 4.5, 4.5), () => '#ffffff');
        }
        if (i === 2) {
            tint(p, bumpy(c, c, 12, 1.4, 3), () => '#d84818');
            tint(p, bumpy(c - 1, c - 1, 9.5, 1.3, 4), () => '#ff9a20');
            tint(p, bumpy(c - 1, c - 1, 6.5, 1, 5), () => '#ffe070');
            tint(p, SH.ell(c - 1, c - 1, 3, 3), () => '#fff8e0');
        }
        if (i === 3) {
            tint(p, bumpy(c, c, 13, 1.6, 6), () => '#8a2a14');
            tint(p, bumpy(c - 1, c - 1, 11, 1.5, 7), () => '#e05a18');
            tint(p, bumpy(c - 1, c - 1, 8, 1.4, 8), (x, y) => ((x + y) & 1) ? '#ffb030' : '#e05a18');
            cut(p, SH.ell(c, c, 4.5, 4.5));
        }
        if (i === 4) {
            for (const [x, y, r, k] of [[c - 6, c - 4, 5, 1], [c + 5, c + 3, 5.5, 2], [c + 2, c - 7, 4.5, 3], [c - 4, c + 6, 4, 4]]) {
                tint(p, bumpy(x, y, r, 0.8, k), () => '#4a2a2a');
                tint(p, bumpy(x - 1, y - 1, r - 1.8, 0.6, k + 1), () => '#6a4038');
            }
        }
    }, null), 15, 15));
    SPR.hit = [0, 1, 2].map(i => mkSpr(paint(15, 15, p => {
        const r = 2.5 + i * 2.2, C = i === 2 ? '#ffb040' : '#ffffff';
        const star = (rr, rot) => SH.poly(Array.from({ length: 8 }, (_, k) => { const a = k * Math.PI / 4 + rot, d = k & 1 ? rr * 0.35 : rr; return [7.5 + Math.cos(a) * d, 7.5 + Math.sin(a) * d]; }));
        tint(p, star(r + 1, i * 0.4), () => i === 2 ? '#ff7020' : '#ffe070');
        tint(p, star(r, i * 0.4), () => C);
        if (i < 2)
            tint(p, SH.ell(7.5, 7.5, 1.6, 1.6), () => '#ffffff');
    }, null), 7, 7));
    SPR.dust = [0, 1, 2].map(i => mkSpr(paint(12, 12, p => {
        const c = ['#e8e8f0', '#b0b0c0', '#787888'][i], d = ['#a8a8b8', '#787888', '#50505e'][i];
        tint(p, SH.ell(6, 6.5, 2 + i * 1.3, 2 + i * 1.2), () => d);
        tint(p, SH.ell(5.4, 5.8, 1.4 + i * 1.1, 1.4 + i), () => c);
        if (i === 2)
            cut(p, SH.ell(6, 6.5, 2.2, 2.2));
    }, null), 6, 6));
    SPR.orb = HERO_PALS.map(M => mkSpr(paint(14, 14, p => glow(p, 7, 7, 5.5, 5.5, [M[2], M[0], M[1], '#ffffff'], 0, null), null), 7, 7));
    // ---- weapon icons ----
    SPR.wicon = [
        paint(12, 12, p => glow(p, 6, 6, 5, 5, [OL, HERO_PALS[0][2], HERO_PALS[0][0], HERO_PALS[0][1], '#ffffff']), null),
        paint(12, 12, p => flame(p, 6, 11.5, 4.5, 11.5, FIRE, 0), null),
        paint(12, 12, p => {
            const cr = SH.poly([[6, 0], [10.5, 3], [10.5, 9], [6, 12], [1.5, 9], [1.5, 3]]);
            blob(p, cr, ICE, { ol: '#123a80', flat: true });
            tint(p, cr, (x, y) => x < 6 && y < 6 ? ICE[3] : x >= 6 && y >= 6 ? ICE[1] : null);
            p.vl(6, 2, 8, '#ffffff');
        }, null),
        paint(12, 12, p => { const b = SH.poly([[7, 0], [2, 7], [5.5, 7], [4, 12], [10, 4.5], [6.5, 4.5], [8.5, 0]]); blob(p, b, ['#806010', '#c09018', '#ffe040', '#fff290', '#ffffff'], { ol: '#3a2800', flat: true }); }, null),
    ].map(c => mkSpr(c, 6, 6));
    buildWeaponSprites();
    SPR.enemyCache = {};
}
// Projectile art metadata is shared by gameplay shots and screen-local reward demonstrations.
function buildWeaponSprites() {
    const framePair = (w, h, fn, ax = w / 2, ay = h / 2) => [0, 1].map(f => mkSpr(paint(w, h, p => fn(p, f), null), ax, ay));
    const GALE = ['#183743', '#437e89', '#83e6ee', '#dcffff', '#ffffff'];
    const QUAKE = ['#362413', '#93632a', '#dca43d', '#ffdc88', '#fff5ca'];
    const TIDAL = ['#103145', '#216e88', '#43c9d4', '#b5faff', '#ffffff'];
    const HIVE = ['#18331d', '#4a792a', '#a8df4c', '#e6ffad', '#ffffff'];
    const GRAVITY = ['#281541', '#70408a', '#ba86e8', '#f1dbff', '#fff4d5'];
    SPR.gale = framePair(18, 14, (p, f) => {
        const blade = SH.or(SH.poly([[1, 2 + f], [11, 1], [17, 6], [10, 5], [5, 7]]), SH.poly([[1, 11 - f], [11, 12], [17, 7], [10, 8], [5, 6]]));
        blob(p, blade, GALE, { flat: true });
        p.hl(5, 3 + f, 8, GALE[3]);
        p.hl(5, 10 - f, 8, GALE[3]);
        p.r(8, 5, 3, 3, '#b49852');
        p.px(9, 5, '#fff4c0');
    });
    SPR.quakePod = framePair(14, 14, (p, f) => {
        blob(p, SH.poly([[4, 1], [10, 1], [13, 5], [11, 11], [7, 13], [2, 10], [1, 4]]), QUAKE, { flat: true });
        p.r(4, 3, 7, 5, QUAKE[1]);
        p.hl(4, 3, 7, QUAKE[3]);
        p.vl(6 + f, 5, 6, QUAKE[4]);
        p.hl(2, 10, 8, QUAKE[2]);
    });
    SPR.quakeWave = framePair(20, 15, (p, f) => {
        blob(p, SH.poly([[1, 14], [4, 8], [7, 11], [11, 2 + f], [14, 7], [17, 4], [19, 14]]), QUAKE, { flat: true });
        p.hl(1, 13, 17, QUAKE[3]);
        p.vl(10, 7 + f, 5, QUAKE[4]);
        p.px(4 + f, 5, QUAKE[3]);
    }, 10, 15);
    SPR.tidal = framePair(24, 16, (p, f) => {
        blob(p, SH.poly([[1, 4 + f], [11, 2], [19, 1], [23, 6], [22, 13], [15, 15], [5, 11], [1, 10 - f]]), TIDAL, { flat: true });
        p.hl(4, 6 + f, 14, TIDAL[2]);
        p.hl(7, 10 - f, 11, TIDAL[3]);
        p.vl(20, 5, 6, TIDAL[4]);
        p.r(16, 3 + f, 4, 2, TIDAL[4]);
    });
    SPR.hive = framePair(18, 8, (p, f) => {
        blob(p, SH.poly([[1, 1], [6, 3], [13, 1 + f], [17, 4], [13, 6 - f], [6, 5], [1, 7], [3, 4]]), HIVE, { flat: true });
        p.hl(6, 3, 9, HIVE[3]);
        p.hl(9, 4, 7, HIVE[4]);
    });
    SPR.gravityOrb = framePair(16, 16, (p, f) => {
        blob(p, SH.ell(8, 8, 6.5, 6.5), GRAVITY, { flat: true });
        tint(p, SH.and(SH.ell(8, 8, 4.8, 4.8), SH.not(SH.ell(8, 8, 2.8, 2.8))), () => GRAVITY[3]);
        p.r(7, 6, 2, 4, GRAVITY[0]);
        p.hl(2 + f * 9, 7, 3, GRAVITY[4]);
    });
    // Radius40 border is exact at the cardinal edges; an open interior keeps enemies/platforms visible.
    SPR.gravityField = framePair(81, 81, (p, f) => {
        const ring = SH.and(SH.ell(40, 40, 40, 40), SH.not(SH.ell(40, 40, 37.7, 37.7)));
        tint(p, ring, () => GRAVITY[0]);
        for (let y = 0; y <= 80; y++)
            for (let x = 0; x <= 80; x++) {
                const r = Math.hypot(x - 40, y - 40);
                if (r >= 38.6 && r <= 40 && ((x + y + f * 3) % 10 < 7))
                    p.px(x, y, GRAVITY[3]);
            }
        const r = f ? 20 : 14;
        tint(p, SH.and(SH.ell(40, 40, r, r), SH.not(SH.ell(40, 40, r - 1.3, r - 1.3))), () => GRAVITY[1]);
        p.hl(35, 40, 11, GRAVITY[2]);
        p.vl(40, 35, 11, GRAVITY[2]);
        p.r(39, 39, 3, 3, GRAVITY[4]);
    }, 40, 40);
    SPR.projectile = {};
    const legacy = { pellet: [SPR.pellet], charge1: SPR.charge1, charge2: SPR.charge2, fireball: SPR.fireball, flame: SPR.flame, ice: [SPR.iceOrb], spark: SPR.spark };
    for (const [kind, frames] of Object.entries(legacy))
        SPR.projectile[kind] = { frames, bottom: kind === 'flame', flip: ['pellet', 'charge1', 'charge2', 'fireball'].includes(kind) };
    for (const kind of ['gale', 'quakePod', 'quakeWave', 'tidal', 'hive', 'gravityOrb', 'gravityField'])
        SPR.projectile[kind] = { frames: SPR[kind], bottom: kind === 'quakeWave', flip: kind !== 'gravityField', localAge: true };
    SPR.weaponImpact = {};
    [GALE, QUAKE, TIDAL, HIVE, GRAVITY].forEach((ramp, i) => {
        SPR.weaponImpact[i + 4] = framePair(22, 22, (p, f) => {
            const radius = f ? 9 : 5;
            tint(p, SH.and(SH.ell(11, 11, radius, radius), SH.not(SH.ell(11, 11, radius - 1.5, radius - 1.5))), () => ramp[2]);
            for (let k = 0; k < 8; k++) {
                const a = k * Math.PI / 4;
                p.r(Math.round(10 + Math.cos(a) * radius), Math.round(10 + Math.sin(a) * radius), 2, 2, ramp[4]);
            }
            if (!f)
                p.r(9, 9, 4, 4, ramp[3]);
        });
    });
    const iconShapes = [
        SH.or(SH.poly([[0, 2], [8, 1], [11, 5], [6, 4], [3, 6]]), SH.poly([[0, 9], [8, 10], [11, 6], [6, 7], [3, 5]])),
        SH.poly([[1, 10], [1, 4], [5, 1], [10, 3], [11, 8], [7, 11]]),
        SH.poly([[0, 3], [7, 1], [11, 4], [10, 10], [5, 11], [1, 8], [6, 8], [8, 5], [6, 4]]),
        SH.poly([[0, 1], [4, 4], [9, 2], [12, 6], [9, 9], [4, 7], [0, 11], [2, 6]]),
        SH.and(SH.ell(6, 6, 5.4, 5.4), SH.not(SH.ell(6, 6, 2.5, 2.5))),
    ];
    [GALE, QUAKE, TIDAL, HIVE, GRAVITY].forEach((ramp, i) => SPR.wicon.push(mkSpr(paint(12, 12, p => {
        blob(p, iconShapes[i], ramp, { flat: true });
        if (i === 1) {
            p.hl(3, 4, 6, ramp[3]);
            p.vl(6, 5, 5, ramp[4]);
        }
        if (i === 4)
            p.r(5, 5, 2, 2, ramp[4]);
    }, null), 6, 6)));
}
// ---------- Enemy sprites (themed palette) ----------
const ENEMY_PALS = {
    city: { m: '#5870b0', a: '#ff3040' },
    fire: { m: '#8c8478', a: '#ffcc00' },
    ice: { m: '#d8e4f0', a: '#2080ff' },
    elec: { m: '#50606c', a: '#ffe040' },
    fortress: { m: '#7040a0', a: '#40ff90' },
};
function enemyPal(E, back) {
    const R = ramp5(E.m, 0.34, 1.6), A = E.a;
    const P = { o: OL, ...R, a: '#4a5068', b: '#8a92aa', c: '#c6ccda', d: '#f2f5fa', k: '#0c0c16', K: '#20243a', r: A, R: shade(A, 1.55), w: '#ffffff' };
    if (back)
        Object.assign(P, { 5: R[4], 4: R[3], 3: R[2], 2: R[1], 1: shade(R[1], 0.6), d: '#c6ccda', c: '#8a92aa', b: '#5c6480', a: '#353a50' });
    return P;
}
const transpose = (m) => m[0].split('').map((_, i) => m.map(r => r[i]).join(''));
const mirror = (m) => m.map(r => r.split('').reverse().join(''));
const SPIKE = { n: ['.o.', 'odo', 'oco'], s: ['oao', 'obo', '.o.'], ne: ['.oo', 'odo', 'oo.'], se: ['oo.', 'obo', '.oo'] };
SPIKE.w = transpose(SPIKE.n);
SPIKE.e = mirror(SPIKE.w);
SPIKE.nw = mirror(SPIKE.ne);
SPIKE.sw = mirror(SPIKE.se);
function enemySprites(theme) {
    if (SPR.enemyCache[theme])
        return SPR.enemyCache[theme];
    const E = ENEMY_PALS[theme] || ENEMY_PALS.city;
    const P = enemyPal(E), Pb = enemyPal(E, true), A = ENEMY_ART;
    const S = {};
    const spr = (w, h, ax, ay, fn) => mkSpr(selout(paint(w, h, fn, null)), ax, ay);
    S.walker = [0, 1, 2].map(f => spr(24, 24, 11, 23, p => {
        p.map(A.wLeg, 8 + (f === 1 ? 2 : 0), 17 - (f === 1 ? 2 : 0), Pb);
        p.map(A.antenna, 6, 1, P);
        p.map(A.wBody, 3, 5, P);
        p.map(A.wLeg, 11, 17 - (f === 2 ? 2 : 0), P);
        p.map(A.wGun, f === 0 ? 15 : 14, 10, P);
    }));
    S.drone = [0, 1].map(f => spr(22, 17, 11, 8, p => {
        // Far rotor sits behind the hull; the near rotor is visible on its flank.
        for (const x of [2, 10]) {
            p.r(x + 1, 4, 4, 3, OL);
            p.hl(x + 1, 5, 4, P.b);
            p.r(x + 2, 1, 2, 4, OL);
            p.vl(x + 2, 2, 2, P.c);
            if (f) {
                p.r(x - 1, 0, 8, 2, OL);
                p.hl(x, 0, 6, P.d);
                p.hl(x, 1, 6, P.b);
            }
            else {
                p.r(x + 1, 0, 4, 2, OL);
                p.hl(x + 2, 0, 2, P.d);
                p.px(x - 1, 1, P.b);
                p.px(x + 6, 1, P.b);
            }
        }
        p.map(A.dBody, 4, 2, P);
        const fl = f ? 3 : 2;
        p.r(9, 13, 4, fl, OL);
        p.r(10, 13, 2, fl, '#ffd060');
        p.px(10, 13 + fl - 1, '#ff8020');
        p.px(11, 13 + fl - 1, '#ff8020');
    }));
    S.turret = [0, 1, 2].map(f => spr(22, 16, 11, 16, p => {
        if (f === 0)
            p.map(A.tBarH, 15, 6, P);
        if (f === 1)
            p.map(A.tBarD, 14, 0, P);
        if (f === 2)
            p.map(A.tBarV, 10, 0, P);
        p.map(A.tDome, 5, 4, P);
        p.map(A.tBase, 2, 11, P);
    }));
    S.hopper = [0, 1].map(f => spr(20, 22, 10, 21, p => {
        const bt = f ? 4 : 10;
        for (const x of [5, 12]) {
            for (let y = bt + 7; y < 20; y++) {
                const o = (y >> 1) & 1;
                p.px(x - 1 + o, y, OL);
                p.px(x + 3 + o, y, OL);
                p.hl(x + o, y, 3, (y & 1) ? P.c : P.a);
            }
        }
        p.map(A.hFoot, 5, 19, Pb);
        p.map(A.hFoot, 11, 19, P);
        p.map(A.hBody, 3, bt, P);
        p.map(A.hEye, 11, bt - 4, P);
    }));
    S.roller = [0, 1].map(f => spr(19, 19, 9, 17, p => {
        const sp = f ? [['ne', 14, 2], ['nw', 2, 2], ['se', 14, 14], ['sw', 2, 14]] : [['n', 8, 0], ['s', 8, 16], ['w', 0, 8], ['e', 16, 8]];
        for (const [k, x, y] of sp)
            p.map(SPIKE[k], x, y, P);
        p.map(A.rBall, 3, 3, P);
    }));
    // hover platform: rounded slab with a theme-coloured light strip and pulsing thrusters
    S.platform = [0, 1].map(f => mkSpr(selout(paint(36, 14, p => {
        const GR = rampOf('#8890a0', 0.36, 1.55);
        for (const tx of [7, 25]) {
            p.r(tx, 8, 4, 2, OL);
            p.hl(tx + 1, 8, 2, GR[1]);
            p.r(tx, 10, 4, f ? 4 : 3, '#ff8a20');
            p.r(tx + 1, 10, 2, f ? 3 : 2, '#ffe070');
        }
        blob(p, SH.rect(2, 1, 32, 8, 3), GR, { gloss: GR[4] });
        p.r(5, 4, 26, 2, P[2]);
        p.hl(5, 4, 26, P[4]);
        p.r(4, 4, 2, 2, f ? E.a : '#303040');
        p.r(30, 4, 2, 2, f ? '#303040' : E.a);
    }, null)), 18, 1));
    S.flyer = S.drone;
    return SPR.enemyCache[theme] = S;
}
// ---------- Shaded-shape rasteriser (used for the large boss sprites) ----------
// Shapes are predicates in canvas coords; blob() fills one with a 5-step ramp lit from the top-left,
// with rim light/shadow, ordered dithering between tones and a 1px outline.
const SH = {
    ell: (cx, cy, rx, ry, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return (x, y) => { const dx = x + 0.5 - cx, dy = y + 0.5 - cy, u = dx * c + dy * s, v = -dx * s + dy * c; return (u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1; }; },
    rect: (x0, y0, w, h, r = 0) => (x, y) => {
        if (x < x0 || y < y0 || x >= x0 + w || y >= y0 + h)
            return false;
        const qx = Math.max(x0 + r - x - 0.5, x + 0.5 - (x0 + w - r), 0), qy = Math.max(y0 + r - y - 0.5, y + 0.5 - (y0 + h - r), 0);
        return qx * qx + qy * qy <= r * r + 0.2;
    },
    cap: (x1, y1, x2, y2, r, r2 = r) => (x, y) => {
        const px = x + 0.5 - x1, py = y + 0.5 - y1, dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1;
        const t = clamp((px * dx + py * dy) / L, 0, 1), ex = px - t * dx, ey = py - t * dy, rr = r + (r2 - r) * t;
        return ex * ex + ey * ey <= rr * rr;
    },
    poly: (pts) => (x, y) => {
        const X = x + 0.5, Y = y + 0.5;
        let ins = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const [xi, yi] = pts[i], [xj, yj] = pts[j];
            if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi)
                ins = !ins;
        }
        return ins;
    },
    or: (...f) => (x, y) => f.some(g => g(x, y)),
    and: (...f) => (x, y) => f.every(g => g(x, y)),
    not: (f) => (x, y) => !f(x, y),
};
const BAYER = [[0, 2], [3, 1]];
// R: [darkest, dark, base, light, highlight]; o: { ol: outline colour|null, flat: no gradient, gloss: specular spot }
function blob(p, shape, R, o = {}) {
    const W = p.g.canvas.width, Hh = p.g.canvas.height, g = p.g;
    let x0 = W, y0 = Hh, x1 = -1, y1 = -1;
    const m = new Uint8Array(W * Hh);
    for (let y = 0; y < Hh; y++)
        for (let x = 0; x < W; x++)
            if (shape(x, y)) {
                m[y * W + x] = 1;
                x0 = Math.min(x0, x);
                y0 = Math.min(y0, y);
                x1 = Math.max(x1, x);
                y1 = Math.max(y1, y);
            }
    if (x1 < 0)
        return;
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < Hh && m[y * W + x] === 1;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, ol = o.ol === undefined ? OL : o.ol;
    for (let y = Math.max(0, y0 - 1); y <= Math.min(Hh - 1, y1 + 1); y++)
        for (let x = Math.max(0, x0 - 1); x <= Math.min(W - 1, x1 + 1); x++) {
            if (!at(x, y)) {
                if (ol && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) {
                    g.fillStyle = ol;
                    g.fillRect(x, y, 1, 1);
                }
                continue;
            }
            let dl = 0;
            while (dl < 3 && at(x - dl - 1, y - dl - 1))
                dl++;
            let dd = 0;
            while (dd < 3 && at(x + dd + 1, y + dd + 1))
                dd++;
            const gr = o.flat ? 0 : 0.75 - 1.5 * (((x - x0) / bw) * 0.45 + ((y - y0) / bh) * 0.55);
            let v = 2 + gr + (dl === 0 ? 1.3 : dl === 1 ? 0.45 : 0) - (dd === 0 ? 1.25 : dd === 1 ? 0.4 : 0);
            v += (BAYER[y & 1][x & 1] - 1.5) * (o.dith === undefined ? 0.2 : o.dith);
            g.fillStyle = R[clamp(Math.round(v), 0, 4)];
            g.fillRect(x, y, 1, 1);
        }
    if (o.gloss) {
        const gx = Math.round(x0 + bw * 0.28), gy = Math.round(y0 + bh * 0.22);
        if (at(gx, gy)) {
            g.fillStyle = o.gloss;
            g.fillRect(gx, gy, 2, 1);
            g.fillRect(gx, gy + 1, 1, 1);
        }
    }
}
const rampOf = (c, lo = 0.34, hi = 1.7) => { const r = ramp5(c, lo, hi); return [r[1], r[2], r[3], r[4], r[5]]; };
// Angular armor with clean color clusters, shared by the character redesigns.
function armorPlate(p, points, colors) {
    blob(p, SH.poly(points), colors, { flat: true, dith: 0 });
}
// paint over pixels inside a shape: fn(x, y) -> colour | null
function tint(p, shape, fn) {
    const W = p.g.canvas.width, Hh = p.g.canvas.height;
    for (let y = 0; y < Hh; y++)
        for (let x = 0; x < W; x++)
            if (shape(x, y)) {
                const c = fn(x, y);
                if (c)
                    p.px(x, y, c);
            }
}
// concentric glow ellipses (outer -> inner); inner layers drift forward by `lead` px; ol === null skips the dark rim
function glow(p, cx, cy, rx, ry, cols, lead = 0, ol) {
    const n = cols.length, first = ol === null ? 1 : 0;
    for (let i = first; i < n; i++) {
        const k = i / Math.max(1, n - 1), f = SH.ell(cx + lead * i, cy - (i ? 0.3 : 0), Math.max(0.7, rx * (1 - k * 0.78)), Math.max(0.7, ry * (1 - k * 0.78)));
        tint(p, f, () => cols[i]);
    }
}
// layered flame tongue standing on `base`
function flame(p, cx, base, w, h, cols, f = 0) {
    const n = cols.length;
    for (let i = 0; i < n; i++) {
        const k = 1 - i / n, ww = w * k + 0.6, hh = h * (0.35 + 0.65 * k), lean = (f ? 1 : -1) * (1 - k) * 1.5;
        const sh = SH.or(SH.ell(cx, base - ww, ww, ww), SH.poly([[cx - ww, base - ww], [cx + lean + (f ? 0.8 : -0.8) * k, base - hh], [cx + ww, base - ww]]));
        tint(p, sh, () => cols[i]);
    }
}
// jagged lightning ray from (x0,y0) to (x1,y1)
function zap(p, x0, y0, x1, y1, Y) {
    const n = 5;
    let px = x0, py = y0;
    for (let i = 1; i <= n; i++) {
        const t = i / n, j = i < n ? (i & 1 ? 1 : -1) : 0;
        const nx = x0 + (x1 - x0) * t + j * (y1 - y0) / (n * 3), ny = y0 + (y1 - y0) * t - j * (x1 - x0) / (n * 3);
        tint(p, SH.cap(px, py, nx, ny, 1.4), () => Y[0]);
        tint(p, SH.cap(px, py, nx, ny, 0.7), () => Y[2]);
        px = nx;
        py = ny;
    }
}
// Highway rear hardware and fractured road lips; no collision is generated.
function highwaySprites() {
    if (SPR.highway)
        return SPR.highway;
    const R = HIGHWAY_RIG, C = HIGHWAY_CONC, A = HIGHWAY_ROAD;
    // W-beam guardrail on two posts (rig steel), with amber reflectors; the broken span is torn and bent.
    const rail = (broken) => mkSpr(paint(32, 20, p => {
        for (const x of [3, 26]) {
            p.r(x, 5, 3, 15, R.k);
            p.vl(x, 5, 14, R.l);
            p.vl(x + 1, 5, 14, R.m);
        }
        const beam = (x, y, w) => { p.hl(x, y, w, R.h); p.hl(x, y + 1, w, R.l); p.hl(x, y + 2, w, R.d); p.hl(x, y + 3, w, R.k); };
        if (broken) {
            beam(1, 4, 10);
            p.hl(11, 5, 2, R.l);
            p.px(13, 6, R.d);
            beam(21, 9, 10);
            p.hl(18, 8, 3, R.l);
            p.px(17, 7, R.d);
        }
        else {
            beam(1, 4, 30);
            p.hl(1, 9, 30, R.d);
        }
        for (const x of [4, 27])
            p.px(x, broken && x > 20 ? 11 : 6, R.lamp);
    }, null), 0, 0);
    // Fractured road lip at deck edges over gaps: torn asphalt and a dark break line.
    const edge = mkSpr(paint(16, 16, p => {
        p.hl(7, 0, 8, C.s);
        p.hl(12, 1, 3, A.paint);
        for (const [x, y, w] of [[12, 3, 4], [10, 4, 3], [9, 5, 2], [10, 6, 2], [8, 7, 3], [7, 8, 2], [9, 9, 3], [10, 10, 3]])
            p.hl(x, y, w, C.k);
    }, null), 0, 0);
    return SPR.highway = { rail: rail(false), brokenRail: rail(true), edge };
}
function foundrySprites() {
    if (SPR.foundry)
        return SPR.foundry;
    const coolant = mkSpr(paint(26, 24, p => {
        p.r(2, 3, 4, 21, '#223548');
        p.r(2, 3, 22, 4, '#223548');
        p.hl(3, 3, 20, '#b5e3eb');
        p.vl(3, 4, 19, '#7fb5d5');
        p.r(9, 1, 8, 8, '#1a3244');
        p.hl(11, 4, 4, '#ebfaff');
        p.vl(13, 2, 6, '#ebfaff');
        p.px(11, 2, '#bde8fc');
        p.px(15, 6, '#bde8fc');
        p.hl(8, 14, 13, '#81bfda');
        p.hl(15, 13, 6, '#d3f6ff');
        p.px(22, 15, '#d3f6ff');
    }, null), 0, 0);
    const coil = mkSpr(paint(26, 24, p => {
        p.r(3, 1, 4, 18, '#2a253c');
        p.r(19, 1, 4, 18, '#2a253c');
        p.hl(3, 18, 20, '#78608d');
        for (const y of [3, 7, 11, 15]) {
            p.hl(2, y, 6, '#c394ec');
            p.hl(18, y, 6, '#c394ec');
        }
        p.hl(9, 9, 8, '#ead4fb');
        p.vl(13, 5, 8, '#ead4fb');
        p.px(10, 6, '#ead4fb');
        p.px(16, 12, '#ead4fb');
    }, null), 0, 0);
    return SPR.foundry = { coolant, coil };
}
