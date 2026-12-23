'use strict';
// ---------- One: pixel-map parts, pose layouts and saber effects ----------
// One shares Giga's leg and arm silhouettes, recoloured (crimson armor over a dark suit, white gloves and soles), with his own
// helmet, chest and long hair. Sprites are 60x48 with the feet anchor at (30,47): hair and reach need more room than Giga's 36x36.
// Layout coordinates stay in Giga's 36x36 space (body centre x18, feet row 35); ONE_OX/ONE_OY shift them onto the larger canvas.
const ONE_W = 60, ONE_H = 48, ONE_OX = 12, ONE_OY = 12;
// Digits of the given rows become suit joints or white plates, so shared limbs read as One's.
const oneRecolor = (rows, at, keys) => rows.map((row, i) => at.includes(i) ? row.replace(/[1-5]/g, d => keys[+d - 1]) : row);
const ONE_SUIT = 'jjJJK', ONE_WHITE = 'aabcd';
const oneArm = (part, suit, glove) => oneRecolor(oneRecolor(HERO_ART[part], suit, ONE_SUIT), glove, ONE_WHITE);
const oneLeg = (part) => { const rows = HERO_ART[part]; return oneRecolor(rows, [rows.length - 2], ONE_WHITE); };
const ONE_ART = {
    // Helmet with a white blade crest over a blue gem; the hair leaves it at the nape.
    head: [
        '.........oo....',
        '........odco...',
        '.......odcbo...',
        '....oooodcbo...',
        '..oo3445ocbo...',
        '.o234455ocboo..',
        'o2344554oVv42o.',
        'o2234443ovr322o',
        'o22333322oooo2o',
        'o2ddb32tssssk2o',
        'oaccba2ssskk2o.',
        'ooabba2ssseiso.',
        '.o12ao2ssseiso.',
        '.o1112otssssto.',
        '..oooo.oottoo..',
    ],
    headHurt: [
        '.........oo....',
        '........odco...',
        '.......odcbo...',
        '....oooodcbo...',
        '..oo3445ocbo...',
        '.o234455ocboo..',
        'o2344554oVv42o.',
        'o2234443ovr322o',
        'o22333322oooo2o',
        'o2ddb32tssssk2o',
        'oaccba2sssks2o.',
        'ooabba2sskkssso',
        '.o12ao2ssssss..',
        '.o1112otskrsto.',
        '..oooo.oottoo..',
    ],
    headS: [
        '......odo..',
        '...ooodco..',
        '.oo345cbo..',
        'o23454Vvoo.',
        'o2dc3oooo2o',
        'oacb2skks2o',
        'yo1b2ssei1o',
        'yyo11tsst..',
        'zyyoooooo..',
    ],
    torso: [
        '..ooooo..',
        '.oddcbao.',
        'o54cb443o',
        'o4vV3vV3o',
        'o44r33r3o',
        '.o33332o.',
        '..oJJjo..',
        '.obcddbo.',
        'oJJJJjjo.',
        '.ooooooo.',
    ],
    arm: oneArm('arm', [4, 5], [8, 9]),
    armBack: oneArm('armBack', [4], [7, 8]),
    armUp: oneArm('armUp', [4, 5], [1, 2]),
    armFwd: [
        '.oooo......',
        'o2343o.....',
        'o23332o....',
        '.ojJKooooo.',
        '..ojJ345cdo',
        '..ojJ233bco',
        '...ooo22abo',
        '.....ooooo.',
    ],
    armOut: [
        '.....oooo.',
        '.oooo2343o',
        'oddc4o332o',
        'ocbb33Jjo.',
        'oaba2ooo..',
        '.oooo.....',
    ],
    hairHang: [
        '....oooo',
        '...oyyzo',
        '..oyYyzo',
        '.oyYyyzo',
        '.oYyyyzo',
        'oyYyyzo.',
        'oYyyyzo.',
        'oYyyzzo.',
        'oyYyyzo.',
        'oyYyzo..',
        'oyyyzo..',
        '.oyYyzo.',
        '.oyyyzo.',
        '.oyyzo..',
        '..oyzo..',
        '..oyzo..',
        '...ozo..',
        '....o...',
    ],
    hairRun: [
        '..........oooo',
        '........ooyyzo',
        '.....ooyyYyyzo',
        '...ooyyYYyyzo.',
        '..oyyYYyyyzo..',
        '.oyYYyyyzzo...',
        'oyYyyyzzoo....',
        'oyyyzzoo......',
        'oyyzoo........',
        '.oyzo.........',
        '..oo..........',
    ],
    hairRunB: [
        '..........oooo',
        '.......oooyyzo',
        '...ooooyyYyyzo',
        '.ooyyyyYYyyzo.',
        'oyyYYYyyyyzo..',
        'oyyyyyyyzzo...',
        '.oozzyyzoo....',
        '...ooyyzo.....',
        '.....ooo......',
    ],
    hairStream: [
        '.............ooooo',
        '......oooooooyyyzo',
        '..ooooyyYYYYyyyzzo',
        'ooyyYYYYyyyyyyzzo.',
        '.ozzyyyyyyzzzzoo..',
        '..oooozzzzoooo....',
        '......oooo........',
    ],
    hairLift: [
        '..oo........',
        '.oyyo.......',
        '.oYyyo......',
        '..oYyyo.....',
        '..oyYyyo....',
        '...oyYyyo...',
        '...oyyYyyo..',
        '....oyyYyyo.',
        '.....oyyyyzo',
        '......oyyzzo',
        '.......oozo.',
        '.........o..',
    ],
};
for (const part of Object.keys(HERO_ART))
    if (part.startsWith('leg'))
        ONE_ART[part] = oneLeg(part);
// Same tuple format as HERO_LAYOUT. Hair is drawn first, so it falls behind every limb.
const ONE_LAYOUT = {
    idle: [['hairHang', 6, 13], ['legStand', 10, 25, 'b'], ['arm', 20, 16, 'bx'], ['legStand', 17, 25], ['torso', 14, 16], ['head', 11, 2], ['arm', 8, 16]],
    run0: [['hairRun', 1, 13], ['armFwd', 17, 18, 'b'], ['legBack', 8, 25, 'b'], ['legFwd', 14, 25], ['torso', 14, 16], ['head', 13, 2], ['armBack', 10, 17]],
    run1: [['hairRunB', 1, 12], ['armFwd', 16, 17, 'b'], ['legTuck', 11, 24, 'b'], ['legPass', 15, 24], ['torso', 14, 15], ['head', 13, 1], ['armBack', 11, 16]],
    run2: [['hairRun', 1, 13], ['armBack', 12, 18, 'b'], ['legBack', 9, 25], ['legFwd', 13, 25, 'b'], ['torso', 14, 16], ['head', 13, 2], ['armFwd', 14, 17]],
    run3: [['hairRunB', 1, 12], ['armBack', 12, 17, 'b'], ['legPass', 15, 24, 'b'], ['legTuck', 11, 24], ['torso', 14, 15], ['head', 13, 1], ['armFwd', 14, 16]],
    jump: [['hairHang', 6, 11], ['armFwd', 17, 15, 'b'], ['legHang', 12, 22, 'b'], ['legKnee', 15, 22], ['torso', 14, 13], ['head', 12, -1], ['armUp', 6, 7]],
    fall: [['hairLift', 2, 1], ['armUp', 19, 7, 'bx'], ['legTuck', 10, 23, 'b'], ['legHang', 15, 23], ['torso', 14, 14], ['head', 12, 0], ['armOut', 5, 15]],
    dash: [['hairStream', -4, 14], ['armFwd', 18, 21, 'b'], ['legDashB', 2, 27, 'b'], ['legDashF', 16, 28], ['torso', 15, 19], ['head', 14, 5], ['armBack', 11, 20]],
    wall: [['hairLift', 2, 4], ['armFwd', 8, 17, 'bx'], ['legTuck', 9, 25, 'b'], ['legHang', 16, 25], ['torso', 14, 16], ['head', 11, 2], ['arm', 19, 16, 'x']],
    land: [['hairLift', 2, 5], ['legCrouch', 10, 26, 'b'], ['arm', 20, 18, 'bx'], ['legCrouch', 17, 26], ['torso', 14, 18], ['head', 11, 4], ['arm', 8, 18]],
    hurt: [['hairRunB', -1, 11], ['arm', 19, 15, 'bx'], ['legKnee', 9, 24, 'b'], ['legStand', 16, 25], ['torso', 13, 16], ['headHurt', 10, 2], ['armUp', 4, 8]],
    // attacks
    windup: [['hairHang', 5, 14], ['armFwd', 17, 17, 'b'], ['legBack', 9, 25, 'b'], ['legStand', 17, 25], ['torso', 14, 16], ['head', 11, 2], ['armUp', 6, 9]],
    swing: [['hairRunB', 0, 12], ['armBack', 9, 17, 'b'], ['legBack', 7, 25, 'b'], ['legFwd', 14, 25], ['torso', 15, 16], ['head', 14, 2], ['armFwd', 19, 17]],
    cross: [['hairRun', 1, 13], ['armFwd', 18, 18, 'b'], ['legBack', 7, 25, 'b'], ['legFwd', 14, 25], ['torso', 15, 16], ['head', 13, 2], ['armOut', 18, 15, 'x']],
    chop: [['hairLift', 3, 5], ['armBack', 9, 20, 'b'], ['legDashB', 2, 27, 'b'], ['legCrouch', 17, 26], ['torso', 15, 18], ['head', 14, 5], ['armFwd', 19, 21]],
    airSwing: [['hairLift', 2, 1], ['armBack', 9, 15, 'b'], ['legTuck', 9, 23, 'b'], ['legKnee', 15, 23], ['torso', 15, 14], ['head', 13, 0], ['armFwd', 19, 15]],
    dashSwing: [['hairStream', -4, 14], ['armBack', 10, 20, 'b'], ['legDashB', 2, 27, 'b'], ['legDashF', 16, 28], ['torso', 15, 19], ['head', 14, 5], ['armFwd', 20, 20]],
    wallSwing: [['hairLift', 2, 4], ['armFwd', 8, 17, 'bx'], ['legTuck', 9, 25, 'b'], ['legHang', 16, 25], ['torso', 14, 16], ['head', 11, 2], ['armFwd', 19, 17]],
    rise: [['hairHang', 6, 13], ['armBack', 9, 16, 'b'], ['legHang', 11, 23, 'b'], ['legKnee', 15, 22], ['torso', 14, 14], ['head', 12, 1], ['armUp', 19, 5, 'x']],
    dive: [['hairLift', 2, 0], ['arm', 14, 17, 'b'], ['legTuck', 9, 22, 'b'], ['legTuck', 14, 21], ['torso', 14, 13], ['head', 13, 0], ['arm', 17, 17, 'x']],
    spin: [['hairStream', -4, 11], ['armOut', 5, 15, 'b'], ['legTuck', 11, 24, 'b'], ['legKnee', 14, 23], ['torso', 14, 14], ['head', 12, 0], ['armOut', 20, 15, 'x']],
};
ONE_LAYOUT.blink = ONE_LAYOUT.idle;
ONE_LAYOUT.airDash = ONE_LAYOUT.dash;
// Pose of each attack by its tick.
function onePose(id, t) {
    switch (id) {
        case 'slash1': return t < 2 ? 'windup' : 'swing';
        case 'slash2': return t < 2 ? 'swing' : 'cross';
        case 'slash3': return t < 4 ? 'windup' : 'chop';
        case 'charged': return t < 4 ? 'windup' : 'swing';
        case 'air': return 'airSwing';
        case 'dash':
        case 'volt':
        case 'tide': return 'dashSwing';
        case 'wall': return 'wallSwing';
        case 'flame': return t < 16 ? 'rise' : 'fall';
        case 'ice': return 'dive';
        case 'gale': return (t >> 2) & 1 ? 'spin' : 'airSwing';
        case 'quake': return t < 7 ? 'dive' : 'chop';
        case 'sting': return (t & 7) < 3 ? 'windup' : 'swing';
        case 'well': return t < 4 ? 'windup' : 'chop';
    }
}
function onePal(back, mood) {
    const P = {
        o: OL, 1: '#560c1e', 2: '#8e1426', 3: '#cc2632', 4: '#f2584a', 5: '#ffa88c',
        L: '#5c6280', M: '#363a56', H: '#8a92b0', j: '#23253c', J: '#454a68', K: '#6c7494',
        a: '#5a6282', b: '#98a2c0', c: '#d6deee', d: '#ffffff', k: '#0a0e1e', v: '#2a8cf0', V: '#b4ecff', r: '#174a9c',
        y: '#f0c458', Y: '#fff2b4', z: '#a86c24', s: '#ffd5ab', t: '#be805c', e: '#ffffff', i: '#2f6fd8',
    };
    if (back)
        Object.assign(P, { 5: P[4], 4: P[3], 3: P[2], 2: P[1], 1: '#360814', L: P.M, M: P.j, H: P.L, d: P.c, c: P.b, b: P.a, a: '#3c4260', J: '#30344e', j: '#191a2c' });
    if (mood === 'blink')
        Object.assign(P, { e: P.s, i: P.t });
    return P;
}
// One keeps a single palette: the slot's element colours his blade, never his armor.
function oneSprites() {
    const cached = SPR.heroCache.one;
    if (cached)
        return cached;
    const set = {};
    for (const k in ONE_LAYOUT) {
        const mood = k === 'blink' ? k : null, near = onePal(false, mood), far = onePal(true, mood);
        set[k] = mkSpr(selout(paint(ONE_W, ONE_H, p => {
            for (const [part, x, y, fl = ''] of ONE_LAYOUT[k])
                p.map(ONE_ART[part], x + ONE_OX, y + ONE_OY, fl.includes('b') ? far : near, fl.includes('x'));
        }, null)), 18 + ONE_OX, 35 + ONE_OY);
    }
    set.beam = mkSpr(paint(10, 36, p => {
        const cols = [OL, '#8e1426', '#cc2632', '#ffa88c', '#ffffff', '#ffffff', '#ffa88c', '#cc2632', '#8e1426', OL];
        for (let y = 0; y < 36; y++) {
            const pinch = Math.max(0, y - 30);
            for (let x = pinch; x < 10 - pinch; x++)
                p.px(x, y, x === pinch || x === 9 - pinch ? OL : cols[x]);
        }
    }, null), 5, 35);
    const squash = (k) => {
        const c = makeCanvas(ONE_W, ONE_H), h = Math.round(ONE_H * k);
        c.getContext('2d').drawImage(set.idle.c, 0, 0, ONE_W, ONE_H, 0, ONE_H - h, ONE_W, h);
        return mkSpr(c, 18 + ONE_OX, 35 + ONE_OY);
    };
    set.tp0 = squash(0.42);
    set.tp1 = squash(0.72);
    return SPR.heroCache.one = set;
}
// Sprites, life icon and extra-life pickup of the campaign's character.
const characterSprites = (palette, who = G.progress.character) => who === 'one' ? oneSprites() : heroSprites(palette);
let oneIcons = null;
function oneIconSprites() {
    if (oneIcons)
        return oneIcons;
    const pal = onePal(false, null), S = ONE_BLADES[0];
    return oneIcons = {
        life: mkSpr(selout(paint(11, 9, p => p.map(ONE_ART.headS, 0, 0, pal), null)), 5, 4),
        up: oneUpFrames(ONE_ART.headS, pal),
        saber: mkSpr(paint(12, 12, p => {
            for (let i = 0; i < 8; i++) {
                p.r(3 + i, 8 - i, 2, 2, S[2]);
                p.px(3 + i, 8 - i, S[4]);
            }
            p.r(1, 9, 3, 2, '#98a2c0');
            p.px(1, 10, '#5a6282');
            p.px(3, 9, '#ffffff');
        }, OL), 6, 6),
    };
}
// Loops One performing a slot's attack in place: the plain combo for slot 0, otherwise that slot's technique.
function drawOneDemo(weapon, t, x, y, scale) {
    const list = weapon ? [ONE_TECHNIQUES[weapon]] : [...ONE_GROUND];
    const spans = list.map(id => weapon ? Math.min(ONE_ATTACKS[id].len, 34) : ONE_ATTACKS[id].cancel + 3);
    let k = t % (spans.reduce((a, b) => a + b, 0) + 30), i = 0;
    while (i < list.length && k >= spans[i])
        k -= spans[i++];
    const id = list[i], S = oneSprites();
    drawScaled(S[id ? onePose(id, k) : 'idle'], x, y, scale);
    if (id)
        drawOneBlade(id, k, x, y, false, scale);
}
// ---------- blade effects ----------
// Ramps [rim, dark, body, light, core], indexed by weapon slot.
const ONE_BLADES = [
    ['#08402c', '#12a05c', '#3cec8c', '#b8ffd4', '#ffffff'], // saber
    ['#5a0c00', '#e03810', '#ff7a20', '#ffc040', '#fff6c8'], // flame
    ['#1a4a90', '#4a98e0', '#90d0ff', '#d8f4ff', '#ffffff'], // ice
    ['#705000', '#d8a010', '#ffe040', '#fff8a0', '#ffffff'], // volt
    ['#183743', '#437e89', '#83e6ee', '#dcffff', '#ffffff'], // gale
    ['#362413', '#93632a', '#dca43d', '#ffdc88', '#fff5ca'], // quake
    ['#103145', '#216e88', '#43c9d4', '#b5faff', '#ffffff'], // tide
    ['#18331d', '#4a792a', '#a8df4c', '#e6ffad', '#ffffff'], // sting
    ['#281541', '#70408a', '#ba86e8', '#f1dbff', '#fff4d5'], // well
];
const BLADE_W = 128, BLADE_H = 112, BLADE_X = 64, BLADE_Y = 74; // canvas; the anchor is One's feet centre
// Swing geometry: centre (px from the anchor), radii, and the arc the edge travels, in degrees (0 forward, 90 up).
const ONE_ARCS = {
    slash1: { x: 2, y: -15, rx: 35, ry: 26, from: 120, to: -40, thick: 13 },
    slash2: { x: 2, y: -14, rx: 35, ry: 22, from: -55, to: 75, thick: 12 },
    slash3: { x: 2, y: -16, rx: 41, ry: 36, from: 160, to: -50, thick: 18 },
    air: { x: 0, y: -14, rx: 36, ry: 30, from: 130, to: -65, thick: 14 },
    dash: { x: 2, y: -11, rx: 38, ry: 18, from: 70, to: -50, thick: 14 },
    wall: { x: 0, y: -15, rx: 34, ry: 28, from: 110, to: -55, thick: 13 },
    charged: { x: 2, y: -17, rx: 49, ry: 42, from: 175, to: -60, thick: 25 },
    flame: { x: 0, y: -18, rx: 35, ry: 37, from: -70, to: 115, thick: 17 },
    quake: { x: 2, y: -16, rx: 39, ry: 36, from: 150, to: -55, thick: 20 },
};
const bladeCache = {};
function bladeSprite(key, fn) {
    return bladeCache[key] ||= mkSpr(paint(BLADE_W, BLADE_H, fn, null), BLADE_X, BLADE_Y);
}
// Crescent swept from `tail` to `lead` degrees: widest and brightest behind the leading edge, thinning and breaking up toward the tail.
function paintCrescent(p, a, lead, tail, R, fade, licks = 0) {
    const ccw = a.to > a.from, span = Math.abs(lead - tail) || 1;
    for (let y = 0; y < BLADE_H; y++)
        for (let x = 0; x < BLADE_W; x++) {
            const dx = (x + 0.5 - BLADE_X - a.x) / a.rx, dy = -(y + 0.5 - BLADE_Y - a.y) / a.ry;
            let ang = Math.atan2(dy, dx) * 180 / Math.PI;
            // Flames leave the edge in tongues that lean back along the swing.
            const lick = licks ? 0.17 * Math.pow(((ang + 360 - Math.hypot(dx, dy) * 40 + licks * 11) % 24) / 24, 1.5) : 0;
            const r = Math.hypot(dx, dy) * (1 + lick);
            if (r > 1 || r < 0.2)
                continue;
            if (ang < -100)
                ang += 360;
            const k = (ccw ? ang - tail : tail - ang) / span; // 0 at the tail, 1 at the leading edge
            if (k < 0 || k > 1)
                continue;
            const width = a.thick / Math.min(a.rx, a.ry) * Math.pow(k, 0.7) * (1 - fade * 0.65), depth = (1 - r) / Math.max(0.01, width);
            if (depth > 1)
                continue;
            if (k < 0.35 + fade * 0.3 && ((x + y) & 1))
                continue; // dithered tail
            const v = depth < 0.1 ? 2 : depth < 0.34 ? 4 : depth < 0.56 ? 3 : depth < 0.82 ? 2 : 1;
            p.px(x, y, R[Math.max(0, v - (k < 0.45 ? 1 : 0) - (fade > 0.5 ? 1 : 0))]);
        }
}
// The straight blade in the hand, from the grip to the tip.
function paintBeam(p, x0, y0, x1, y1, R, w = 1.8) {
    const X = BLADE_X, Y = BLADE_Y;
    tint(p, SH.cap(X + x0, Y + y0, X + x1, Y + y1, w + 1, w * 0.5), () => R[1]);
    tint(p, SH.cap(X + x0, Y + y0, X + x1, Y + y1, w, w * 0.4), () => R[2]);
    tint(p, SH.cap(X + x0, Y + y0, X + x1, Y + y1, w * 0.5, 0.4), () => R[4]);
}
function drawOneBlade(id, t, x, y, flip, scale = 1) {
    const d = ONE_ATTACKS[id], R = ONE_BLADES[d.weapon], arc = ONE_ARCS[id];
    let s = null;
    if (arc && !(id === 'quake' && t < ONE_SLAM_TICK - 2))
        s = arcFrame(id, arc, R, id === 'quake' ? t - (ONE_SLAM_TICK - 2) : t);
    else if (id === 'quake' || id === 'ice')
        s = plungeFrame(id, R, (t >> 2) & 1);
    else if (id === 'volt' && t >= 2 && t < 18)
        s = voltFrame(R, t < 14 ? (t >> 1) & 1 : 2);
    else if (id === 'gale' && t < 26)
        s = galeFrame(R, (t >> 1) % 6);
    else if (id === 'tide' && t < 22)
        s = tideFrame(R, t < 3 ? 2 : (t >> 2) & 1);
    else if (id === 'sting') {
        const i = d.hits.findIndex(([on, off]) => t >= on && t < off + 1);
        if (i >= 0)
            s = stingFrame(R, i);
    }
    else if (id === 'well')
        s = wellFrame(R, (t >> 2) & 1);
    if (!s)
        return;
    if (scale === 1)
        drawSpr(s, x, y, flip);
    else
        drawScaled(s, x, y, scale, flip);
}
function arcFrame(id, a, R, t) {
    const on = id === 'quake' ? 0 : ONE_ATTACKS[id].hits[0][0], u = Math.floor((t - on) / 2);
    if (u < 0 || u > 7)
        return null;
    const sweep = clamp((u + 1) / 3, 0, 1), fade = clamp((u - 2) / 5, 0, 1);
    return bladeSprite(id + u, p => {
        const lead = lerp(a.from, a.to, sweep), tail = lerp(a.from, a.to, Math.max(0, fade * 0.8));
        paintCrescent(p, a, lead, tail, R, fade, id === 'flame' ? u + 1 : 0);
        const rad = lead * Math.PI / 180, reach = 0.86;
        if (fade < 0.8)
            paintBeam(p, a.x + Math.cos(rad) * 11, a.y - Math.sin(rad) * 9, a.x + Math.cos(rad) * a.rx * reach, a.y - Math.sin(rad) * a.ry * reach, R);
    });
}
function plungeFrame(id, R, f) {
    return bladeSprite(id + 'fall' + f, p => {
        const X = BLADE_X, Y = BLADE_Y;
        blob(p, SH.poly([[X - 7, Y - 12], [X + 7, Y - 12], [X + 5, Y + 6], [X, Y + 20], [X - 5, Y + 6]]), R, { ol: R[0], flat: true });
        p.vl(X - 1, Y - 10, 24, R[4]);
        p.vl(X, Y - 10, 26, R[3]);
        for (const s of [-1, 1])
            for (let i = 0; i < 3; i++)
                p.vl(X + s * (9 + i * 3), Y - 22 + i * 5 + f * 3, 8 - i * 2, R[2 + (i & 1)]); // fall streaks
    });
}
function voltFrame(R, f) {
    return bladeSprite('volt' + f, p => {
        const X = BLADE_X, Y = BLADE_Y - 13;
        if (f === 2) {
            for (let i = 0; i < 5; i++)
                p.hl(X + 16 + i * 8, Y - 2 + (i * 3) % 5, 4, R[3]);
            return;
        }
        paintBeam(p, 14, -13, 52, -13, R, 2.6);
        zap(p, X + 14, Y - 5, X + 50, Y - 4 + f * 3, [R[0], R[2], R[3]]);
        zap(p, X + 14, Y + 5, X + 50, Y + 4 - f * 3, [R[0], R[2], R[3]]);
        glow(p, X + 50, Y, 4 + f, 4 + f, R.slice(1), 0, null);
    });
}
function galeFrame(R, f) {
    return bladeSprite('gale' + f, p => {
        const X = BLADE_X, Y = BLADE_Y - 14;
        for (let i = 0; i < 2; i++)
            for (let k = 0; k < 90; k++) { // two trailing arms around a tilted ring
                const a = (f * 60 + i * 180 + k * 1.6) * Math.PI / 180, w = k / 90;
                for (let r = 0; r < 1 + w * 7; r++) {
                    if (w < 0.4 && ((k + r) & 1))
                        continue;
                    p.px(Math.round(X + Math.cos(a) * (29 - r)), Math.round(Y + Math.sin(a) * (18 - r * 0.6)), R[r < 1 ? 2 : w > 0.6 && r < 4 ? 4 : r < 5 ? 3 : 1]);
                }
            }
    });
}
function tideFrame(R, f) {
    return bladeSprite('tide' + f, p => {
        const X = BLADE_X, Y = BLADE_Y, s = f === 2 ? 0.6 : 1, b = f === 1 ? 2 : 0;
        blob(p, SH.and(SH.ell(X + 12, Y - 12, 24 * s, 15 * s), SH.not(SH.ell(X + 2, Y - 12, 22 * s, 13 * s))), R, { ol: R[0], flat: true });
        blob(p, SH.poly([[X - 14, Y - 1], [X + 8, Y - 6 - b], [X + 30 * s, Y - 5], [X + 34 * s, Y - 1]]), R, { ol: R[0], flat: true });
        p.hl(X - 6, Y - 3, 28, R[4]);
        for (let i = 0; i < 5; i++)
            p.r(X + 20 + (i * 5 + b * 3) % 17, Y - 28 + (i * 7) % 12 + b, 2, 2, R[3 + (i & 1)]);
    });
}
function stingFrame(R, i) {
    return bladeSprite('sting' + i, p => {
        const y = [-20, -13, -6][i];
        paintBeam(p, 14, -13, 46, y, R, 2.2);
        for (let k = 0; k < 3; k++)
            p.hl(BLADE_X + 18 + k * 8, BLADE_Y + Math.round(lerp(-13, y, k / 3)) + (k & 1 ? 5 : -5), 7, R[3]);
    });
}
function wellFrame(R, f) {
    return bladeSprite('well' + f, p => {
        paintBeam(p, 15, -26, 15, -1, R, 2.4);
        const X = BLADE_X + 15, Y = BLADE_Y - 27;
        glow(p, X, Y, 6 + f, 6 + f, R, 0);
    });
}
