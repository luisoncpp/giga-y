'use strict';
// ---------- Boss base + Goliath (intro), Cinder Mantis (fire), Glacier Tortoise (ice) ----------
const ROOM = () => { const x = G.level.bossRoomX, y = G.level.bossRoomY || 0; return { l: x + 16, r: x + 240, mid: x + 128, floor: y + 176, top: y + 32 }; };
SPR.boss = {};
const BOSS_WEAKNESS_LOOPS = Object.freeze({
    mantis: [2, 7], tortoise: [7, 3], serpent: [1, 5], raptor: [3, 8],
    manta: [4, 2], rhino: [6, 1], hornet: [8, 4], beetle: [5, 6],
});
function setBossWeaknesses(boss, key) {
    boss.bossKey = key;
    boss.weaknesses = (BOSS_WEAKNESS_LOOPS[key] || []).slice();
    boss.weak = boss.weaknesses[0] ?? -1;
}
class Boss {
    constructor(x, w, h, name) {
        this.boss = true;
        this.enemy = true;
        this.w = w;
        this.h = h;
        this.x = x - w / 2;
        this.y = G.camy - h - 16;
        this.hp = 0;
        this.maxhp = 28;
        this.state = 'enter';
        this.t = 0;
        this.inv = 0;
        this.flash = 0;
        this.face = -1;
        this.dmg = 4;
        this.weak = -1;
        this.weaknesses = [];
        this.vx = 0;
        this.vy = 0;
        this.name = name;
        this.ai = 'idle';
        this.aiT = 0;
        this.stun = 0;
        this.cool = 50;
        this.onGround = false;
        this.intangible = true;
    }
    hurt(s) {
        if (this.state === 'dying')
            return false;
        if (this.state !== 'fight' || this.inv > 0)
            return 'deflect';
        if (this.guard && this.guard(s))
            return 'deflect';
        const weak = s.weapon > 0 && this.weaknesses.includes(s.weapon);
        let d = s.weapon === 0 ? (s.kind === 'pellet' ? 1 : s.kind === 'charge1' ? 2 : s.kind === 'charge2' && s.arms ? 4 : 3) : (weak ? 4 : 1);
        if (this.dmgMod)
            d = this.dmgMod(s, d);
        this.hp -= d;
        this.flash = 6;
        this.inv = weak ? 30 : 12;
        SFX('bosshit');
        spawnFx('hit', cx(s), cy(s));
        if (weak && this.onWeak)
            this.onWeak();
        if (this.hp <= 0) {
            this.hp = 0;
            this.onZero();
        }
        return true;
    }
    onZero() { this.die(); }
    onWeak() { this.stun = 30; this.setAI('idle'); if (this.bolts)
        this.bolts = []; }
    die() {
        this.state = 'dying';
        this.t = 0;
        this.intangible = true;
        G.eshots = [];
        Music.stop();
        SFX('bigexplode');
        if (this.onDie)
            this.onDie();
    }
    facePlayer() { this.face = cx(G.player) < cx(this) ? -1 : 1; }
    setAI(n) { this.ai = n; this.aiT = 0; }
    atWall() { const R = ROOM(); return (this.vx < 0 && this.x <= R.l + 1) || (this.vx > 0 && this.x + this.w >= R.r - 1); }
    physics() {
        this.vy = Math.min(this.vy + GRAV, 7);
        this.hitWall = moveX(this, this.vx);
        this.onGround = false;
        if (moveY(this, this.vy)) {
            if (this.vy > 0)
                this.onGround = true;
            this.vy = 0;
        }
    }
    start() { this.state = 'fight'; this.intangible = false; this.setAI('idle'); }
    update() {
        this.t++;
        if (this.flash > 0)
            this.flash--;
        if (this.inv > 0)
            this.inv--;
        if (this.state === 'enter') {
            this.enter();
            return;
        }
        if (this.state === 'pose') {
            if (++this.aiT > 45)
                this.state = 'ready';
            return;
        }
        if (this.state === 'ready')
            return;
        if (this.state === 'dying') {
            if (this.t % 4 === 0)
                spawnFx('boom', this.x + rnd(0, this.w), this.y + rnd(0, this.h));
            if (this.t % 10 === 0)
                SFX('explode');
            if (this.t === 100) {
                this.dead = true;
                SFX('bigexplode');
                G.shake = 10;
                for (let i = 0; i < 16; i++) {
                    const a = (i % 8) / 8 * Math.PI * 2, sp = i < 8 ? 1.3 : 2.6;
                    G.fx.push(new DeathOrb(cx(this), cy(this), Math.cos(a) * sp, Math.sin(a) * sp, 1));
                }
                G.bossDefeated = true;
            }
            return;
        }
        if (this.stun > 0) {
            this.stun--;
            this.vx = 0;
            this.physics();
            return;
        }
        this.fight();
    }
    enter() {
        const R = ROOM();
        this.vy = Math.min(this.vy + 0.3, 7);
        this.y += this.vy;
        if (this.y + this.h >= R.floor) {
            this.y = R.floor - this.h;
            this.vy = 0;
            this.onGround = true;
            this.state = 'pose';
            this.aiT = 0;
            SFX('stomp');
            G.shake = 6;
        }
    }
    fl() { return this.flash > 0 && (this.flash & 2) ? '#ffffff' : null; }
}
// ===== GOLIATH MK-II : heavy walker mech =====
function goliathSprites() {
    if (SPR.boss.goliath)
        return SPR.boss.goliath;
    const Y = rampOf('#d8a020', 0.34, 1.65), GR = rampOf('#8c9bb4', 0.34, 1.6), GD = rampOf('#46526d', 0.4, 1.5);
    const art = (o) => mkSpr(selout(paint(54, 50, p => {
        const c = o.crouch ? 4 : 0, lb = o.brace ? 4 : (o.walk ?? 0) > 0 ? 3 : 0, lf = o.brace ? 2 : (o.walk ?? 0) < 0 ? 3 : 0;
        const plate = (pts, R) => armorPlate(p, pts.map(([x, y]) => [x, y + c]), R);
        // Offset far leg and backpack establish a right-facing silhouette.
        blob(p, SH.cap(20, 29 + c, 17 - lb, 38 - lb, 3), GD, { flat: true, dith: 0 });
        armorPlate(p, [[13 - lb, 36 - lb], [21 - lb, 36 - lb], [24 - lb, 46 - lb], [9 - lb, 46 - lb], [9 - lb, 43 - lb]], GD);
        plate([[5, 3], [18, 3], [23, 7], [21, 14], [4, 14], [3, 8]], GD);
        plate([[7, 4], [18, 4], [21, 7], [19, 10], [6, 10]], GR);
        for (const y of [6, 10]) {
            p.r(7, y + c, 9, 2, OL);
            p.hl(8, y + c, 7, '#ff6648');
        }
        // Sloped hull, side vents and a projecting cockpit brow.
        plate([[10, 12], [23, 9], [34, 13], [39, 20], [34, 31], [12, 31], [7, 23]], Y);
        plate([[11, 13], [24, 11], [30, 14], [25, 18], [10, 21]], rampOf('#f3c746', 0.45, 1.5));
        plate([[11, 24], [31, 24], [35, 28], [30, 32], [13, 30]], GD);
        for (const x of [12, 16, 20]) {
            p.vl(x, 25 + c, 3, OL);
            p.px(x + 1, 25 + c, GR[3]);
        }
        plate([[28, 13], [38, 14], [43, 18], [39, 22], [29, 21], [26, 17]], GD);
        plate([[31, 15], [39, 16], [41, 18], [34, 18]], rampOf('#30c9e0', 0.4, 1.6));
        p.hl(35, 19 + c, 6, '#ff5240');
        p.px(39, 19 + c, '#fff4c0');
        // Visible knee, flared shin and forward-pointing boot.
        blob(p, SH.cap(29, 29 + c, 32 + lf, 36 - lf, 3.5), GD, { flat: true, dith: 0 });
        armorPlate(p, [[28 + lf, 34 - lf], [36 + lf, 35 - lf], [37 + lf, 43 - lf], [43 + lf, 44 - lf], [43 + lf, 47 - lf], [24 + lf, 47 - lf], [25 + lf, 41 - lf]], GR);
        p.r(29 + lf, 36 - lf, 4, 2, Y[3]);
        p.hl(26 + lf, 46 - lf, 15, GD[0]);
        plate([[38, 19], [49, 18], [52, 21], [52, 26], [39, 26]], GR);
        for (const x of [44, 48])
            p.vl(x, 20 + c, 5, GD[1]);
        p.r(50, 20 + c, 2, 5, OL);
        plate([[31, 18], [37, 17], [41, 21], [39, 27], [33, 28], [29, 23]], Y);
        p.hl(32, 20 + c, 5, Y[4]);
        if (o.shoot) {
            p.r(52, 20 + c, 2, 5, '#ffe060');
            p.r(52, 21 + c, 2, 2, '#ffffff');
        }
        if (o.warn === 'walk') {
            p.hl(24, 42, 18, '#fff0a8');
            p.hl(8, 39, 10, '#fff0a8');
            p.r(20, 29, 3, 6, '#bf6336');
        }
        if (o.warn === 'cannon') {
            p.r(44, 19, 8, 7, '#ed8a3a');
            p.r(48, 20, 5, 5, '#ffe48b');
            p.r(50, 21, 3, 3, '#ffffff');
        }
        if (o.warn === 'missile') {
            for (const x of [6, 12]) {
                p.r(x, 0, 4, 10, '#1b2739');
                p.r(x + 1, 0, 2, 7, '#e1d3b1');
                p.px(x + 1, 0, '#ff9862');
            }
            p.hl(5, 11, 13, '#fff0a8');
        }
        if (o.warn === 'jump') {
            p.hl(11, 47, 31, '#fff0a8');
            p.r(25, 34, 3, 5, '#fa9b57');
            p.r(35, 38, 3, 4, '#fa9b57');
        }
    }, null)), 26, 49);
    return SPR.boss.goliath = { idle: art({}), walk0: art({ walk: 1 }), walk1: art({ walk: -1 }), shoot: art({ shoot: 1 }), crouch: art({ crouch: 1 }), warnWalk: art({ brace: 1, warn: 'walk' }), warnCannon: art({ warn: 'cannon' }), warnMissile: art({ warn: 'missile' }), warnJump: art({ crouch: 1, warn: 'jump' }) };
}
// Every attack appears once per bag; adjacent bags cannot repeat at their seam.
function nextBossAttack(boss, choices) {
    if (!boss.attackBag || !boss.attackBag.length) {
        boss.attackBag = choices.slice();
        for (let i = boss.attackBag.length - 1; i > 0; i--) {
            const j = rndi(0, i);
            [boss.attackBag[i], boss.attackBag[j]] = [boss.attackBag[j], boss.attackBag[i]];
        }
        if (boss.attackBag[0] === boss.lastAttack)
            [boss.attackBag[0], boss.attackBag[1]] = [boss.attackBag[1], boss.attackBag[0]];
    }
    return boss.lastAttack = boss.attackBag.shift();
}
class Goliath extends Boss {
    constructor(x) { super(x, 34, 40, 'GOLIATH MK-II'); this.S = goliathSprites(); this.initialIdle = true; this.warningT = 0; }
    warn(attack) { this.attack = attack; this.warningT = 0; this.vx = 0; this.setAI('warning'); }
    recover() { this.vx = 0; this.cool = this.hp < 14 ? 26 : 44; this.setAI('idle'); }
    cannonVolley() {
        const mx = cx(this) + this.face * 24, my = this.y + 22;
        const base = Math.atan2(cy(G.player) - my, cx(G.player) - mx);
        for (const da of [-0.28, 0, 0.28])
            G.eshots.push(new EShot('ball', mx, my, Math.cos(base + da) * 2.3, Math.sin(base + da) * 2.3, { w: 8, h: 8, dmg: 3 }));
        SFX('eshot');
    }
    fight() {
        switch (this.ai) {
            case 'idle':
                this.vx = 0;
                this.facePlayer();
                this.cool = this.initialIdle ? 50 : this.hp < 14 ? 26 : 44;
                if (++this.aiT >= this.cool) {
                    this.initialIdle = false;
                    this.warn(nextBossAttack(this, ['walk', 'cannon', 'missile', 'jump']));
                }
                break;
            case 'warning':
                this.vx = 0;
                if (++this.warningT === 24)
                    this.setAI(this.attack);
                break;
            case 'walk':
                this.vx = this.face * 0.7;
                if (++this.aiT % 24 === 0) {
                    SFX('stomp');
                    G.shake = 2;
                }
                this.physics();
                if (this.aiT >= 70 || this.hitWall || this.atWall())
                    this.recover();
                return;
            case 'cannon':
                if (this.aiT === 12 || this.aiT === 34)
                    this.cannonVolley();
                if (++this.aiT >= 58)
                    this.recover();
                break;
            case 'missile':
                if (this.aiT === 10 || this.aiT === 34) {
                    G.eshots.push(new EShot('missile', cx(this) - this.face * 10, this.y + 4, this.face * 1.5, -3, { w: 10, h: 6, dmg: 3, life: 260, upd: homingMissile }));
                    SFX('missile');
                }
                if (++this.aiT >= 70)
                    this.recover();
                break;
            case 'jump':
                if (this.aiT === 0) {
                    this.vy = -6.5;
                    this.vx = clamp((cx(G.player) - cx(this)) / 52, -2.4, 2.4);
                }
                this.aiT++;
                this.physics();
                if (this.onGround && this.aiT > 5) {
                    SFX('stomp');
                    G.shake = 8;
                    for (const d of [-1, 1])
                        G.eshots.push(new EShot('shock', cx(this) + d * 14, ROOM().floor - 7, d * 2.6, 0, { w: 12, h: 12, dmg: 3, life: 140, big: true, upd: groundWave }));
                    this.recover();
                }
                return;
        }
        this.physics();
    }
    draw() {
        let s = this.S.idle;
        if (this.ai === 'warning')
            s = this.S[('warn' + this.attack[0].toUpperCase() + this.attack.slice(1))];
        else if (!this.onGround)
            s = this.S.crouch;
        else if (this.ai === 'walk')
            s = (this.aiT >> 3) & 1 ? this.S.walk0 : this.S.walk1;
        else if (this.ai === 'cannon' && ((this.aiT >= 12 && this.aiT < 17) || (this.aiT >= 34 && this.aiT < 39)))
            s = this.S.shoot;
        drawW(s, cx(this), this.y + this.h + 1, this.face < 0, this.fl());
    }
}
function homingMissile(s) {
    if (s.t < 22) {
        s.vy += 0.12;
    }
    else {
        const P = G.player, a = Math.atan2(cy(P) - cy(s), cx(P) - cx(s));
        let cur = Math.atan2(s.vy, s.vx), da = a - cur;
        while (da > Math.PI)
            da -= Math.PI * 2;
        while (da < -Math.PI)
            da += Math.PI * 2;
        cur += clamp(da, -0.05, 0.05);
        s.vx = Math.cos(cur) * 2.3;
        s.vy = Math.sin(cur) * 2.3;
        if (s.t % 6 === 0)
            spawnFx('dust', cx(s) - s.vx * 3, cy(s));
    }
    s.x += s.vx;
    s.y += s.vy;
    if (solidAt(cx(s), cy(s)) && s.t > 10) {
        s.dead = true;
        spawnFx('boom', cx(s), cy(s));
    }
}
function groundWave(s) {
    s.x += s.vx;
    if (solidAt(s.vx > 0 ? s.x + s.w : s.x, s.y + 4)) {
        s.dead = true;
        spawnFx('hit', cx(s), cy(s));
    }
}
// ===== CINDER MANTIS : fire stage =====
function mantisSprites() {
    if (SPR.boss.mantis)
        return SPR.boss.mantis;
    const M = rampOf('#d33828', 0.34, 1.7), Md = rampOf('#6e202c', 0.4, 1.5), O = rampOf('#f59332', 0.4, 1.6);
    const B = rampOf('#ffd563', 0.35, 1.65), J = rampOf('#34415b', 0.4, 1.5);
    const art = (pose) => mkSpr(selout(paint(46, 46, p => {
        const air = pose === 'hop' || pose === 'warnHop' || pose === 'warnLeap';
        const limb = (pts, R) => { for (let i = 1; i < pts.length; i++)
            blob(p, SH.cap(...pts[i - 1], ...pts[i], 1.5), R, { flat: true, dith: 0 }); };
        const blade = (far) => {
            const dx = far ? -5 : 0, R = far ? Md : M;
            const pts = pose === 'slash' || pose === 'warnSlash' ? [[23, 19], [30, 21], [36, 18]] : pose === 'throw' || pose === 'warnCrescent' ? [[23, 19], [29, 12], [32, 7]] : [[23, 19], [30, 16], [32, 26]];
            limb(pts.map(([x, y]) => [x + dx, y]), R);
            const edge = pose === 'slash' || pose === 'warnSlash' ? [[33, 18], [43, 12], [45, 13], [42, 19], [36, 22]] : pose === 'throw' || pose === 'warnCrescent' ? [[32, 7], [39, 2], [40, 4], [36, 12], [32, 14]] : [[32, 23], [39, 19], [40, 21], [35, 33], [31, 34]];
            armorPlate(p, edge.map(([x, y]) => [x + dx, y]), far ? O : B);
        };
        limb(air ? [[19, 30], [15, 34], [10, 36]] : [[19, 30], [12, 37], [10, 43]], Md);
        limb(air ? [[22, 30], [27, 33], [30, 36]] : [[22, 30], [25, 37], [24, 43]], Md);
        if (pose !== 'throw' && pose !== 'warnCrescent')
            blade(true);
        armorPlate(p, [[2, 25], [9, 19], [19, 21], [23, 27], [18, 33], [6, 32], [1, 28]], Md);
        armorPlate(p, [[3, 22], [10, 16], [22, 17], [20, 23], [8, 26]], O);
        p.hl(8, 20, 10, B[3]);
        p.hl(7, 23, 9, Md[1]);
        armorPlate(p, [[18, 15], [25, 13], [29, 18], [26, 29], [22, 33], [17, 28]], M);
        armorPlate(p, [[22, 17], [26, 17], [26, 22], [22, 25], [20, 21]], O);
        limb(air ? [[20, 31], [16, 35], [12, 39]] : [[20, 31], [16, 37], [15, 43]], J);
        limb(air ? [[23, 31], [29, 35], [34, 37]] : [[23, 31], [30, 36], [31, 43]], J);
        armorPlate(p, air ? [[10, 35], [15, 35], [16, 39], [10, 40], [8, 39]] : [[13, 39], [17, 39], [18, 44], [11, 44]], M);
        armorPlate(p, air ? [[29, 34], [33, 34], [37, 38], [30, 39]] : [[29, 39], [33, 38], [36, 44], [29, 44]], M);
        // One visible eye under an angular brow, with a forward mandible.
        armorPlate(p, [[23, 7], [23, 1], [25, 2], [27, 7]], O);
        armorPlate(p, [[29, 6], [31, 1], [33, 0], [32, 7]], B);
        armorPlate(p, [[23, 7], [28, 4], [33, 7], [36, 11], [32, 15], [25, 13], [22, 10]], O);
        armorPlate(p, [[26, 7], [33, 8], [34, 10], [28, 11]], J);
        p.hl(29, 9, 4, pose === 'hurt' ? '#ffffff' : '#91ff64');
        p.px(32, 9, '#ffffff');
        armorPlate(p, [[31, 12], [38, 13], [35, 16], [30, 15]], M);
        p.hl(34, 14, 3, J[0]);
        blade(false);
        if (pose === 'warnHop') {
            p.hl(9, 39, 10, '#ffe6ac');
            p.hl(28, 39, 10, '#ffe6ac');
            p.r(18, 32, 7, 3, '#ff8b4f');
        }
        if (pose === 'warnSlash') {
            p.hl(33, 12, 10, '#fff1bb');
            p.hl(36, 13, 8, '#fa9756');
            p.hl(34, 15, 7, '#ffda79');
        }
        if (pose === 'warnCrescent') {
            p.circ(34, 6, 6, '#833b36');
            p.circ(34, 6, 4, '#ffbc61');
            p.circ(35, 5, 2, '#fff6c7');
            p.hl(26, 20, 8, '#fff1bb');
        }
        if (pose === 'warnLeap') {
            p.r(15, 30, 15, 3, '#632c31');
            p.hl(14, 32, 18, '#ffe6ac');
            p.hl(5, 37, 6, '#ffaf65');
            p.hl(36, 37, 7, '#ffaf65');
        }
    }, null)), 22, 46);
    return SPR.boss.mantis = { idle: art('idle'), hop: art('hop'), slash: art('slash'), throw: art('throw'), hurt: art('hurt'), warnHop: art('warnHop'), warnSlash: art('warnSlash'), warnCrescent: art('warnCrescent'), warnLeap: art('warnLeap') };
}
class Mantis extends Boss {
    constructor(x) { super(x, 20, 34, 'CINDER MANTIS'); setBossWeaknesses(this, 'mantis'); this.S = mantisSprites(); this.hops = 0; this.initialIdle = true; this.warningT = 0; this.warningAttack = null; }
    recover() { this.vx = 0; this.hops = 0; this.warningAttack = null; this.warningT = 0; this.cool = this.hp < 14 ? 18 : 34; this.setAI('idle'); }
    onWeak() { this.stun = 30; this.initialIdle = false; this.recover(); }
    chooseAttack() {
        const attack = nextBossAttack(this, ['hop', 'slash', 'crescent', 'leap']);
        this.initialIdle = false;
        this.hops = 0;
        if (attack === 'hop' || attack === 'leap') {
            this.warningAttack = attack;
            this.warningT = 0;
            this.setAI('warning');
        }
        else
            this.setAI(attack);
    }
    fight() {
        const R = ROOM();
        switch (this.ai) {
            case 'idle':
                this.vx = 0;
                this.facePlayer();
                this.cool = this.initialIdle ? 50 : this.hp < 14 ? 18 : 34;
                if (++this.aiT >= this.cool)
                    this.chooseAttack();
                break;
            case 'warning':
                this.vx = 0;
                if (++this.warningT === 24) {
                    const attack = this.warningAttack;
                    this.warningAttack = null;
                    this.setAI(attack);
                }
                break;
            case 'hop':
                if (this.onGround) {
                    this.facePlayer();
                    this.vy = -4.2;
                    this.vx = this.face * 1.9;
                    this.hops++;
                }
                this.aiT++;
                this.physics();
                if (this.onGround && this.hops === 2)
                    this.recover();
                return;
            case 'slash':
                if (this.aiT < 24) {
                    this.vx = 0;
                    if (this.aiT === 0)
                        this.facePlayer();
                }
                else {
                    if (this.aiT === 24)
                        SFX('slash');
                    this.vx = this.face * 4.4;
                    if (this.aiT % 3 === 0)
                        spawnFx('dust', cx(this) - this.face * 8, this.y + this.h - 2);
                }
                this.aiT++;
                this.physics();
                if (this.aiT >= 86 || (this.aiT > 24 && (this.hitWall || this.atWall())))
                    this.recover();
                return;
            case 'crescent':
                this.vx = 0;
                if (this.aiT === 24 || (this.hp < 14 && this.aiT === 42)) {
                    G.eshots.push(new EShot('fire', cx(this) + this.face * 12, this.y + 4, this.face * 2.6, -3.4, { w: 10, h: 10, dmg: 3, upd: fireArc }));
                    SFX('fire');
                }
                if (++this.aiT >= 58)
                    this.recover();
                break;
            case 'leap':
                if (this.aiT === 0) {
                    const tx = cx(this) < R.mid ? R.r - 30 : R.l + 30;
                    this.vy = -7;
                    this.vx = (tx - cx(this)) / 56;
                    this.face = sign(this.vx) || 1;
                }
                if (!this.onGround && (this.aiT === 18 || this.aiT === 28 || this.aiT === 38)) {
                    const [vx, vy] = aimAt(cx(this), cy(this), 3);
                    G.eshots.push(new EShot('fire', cx(this), cy(this), vx, vy, { w: 10, h: 10, dmg: 3 }));
                    SFX('fire');
                }
                this.aiT++;
                this.physics();
                if (this.onGround && this.aiT > 5)
                    this.recover();
                return;
        }
        this.physics();
    }
    draw() {
        let s = this.S.idle;
        if (this.stun > 0)
            s = this.S.hurt;
        else if (this.ai === 'warning')
            s = this.S[this.warningAttack === 'hop' ? 'warnHop' : 'warnLeap'];
        else if (this.ai === 'slash' && this.aiT < 24)
            s = this.S.warnSlash;
        else if (this.ai === 'crescent' && this.aiT < 24)
            s = this.S.warnCrescent;
        else if (!this.onGround)
            s = this.ai === 'leap' ? this.S.throw : this.S.hop;
        else if (this.ai === 'slash')
            s = this.S.slash;
        else if (this.ai === 'crescent' && this.aiT < 28)
            s = this.S.throw;
        drawW(s, cx(this), this.y + this.h + 1, this.face < 0, this.fl());
    }
}
function fireArc(s) {
    s.vy += 0.18;
    s.x += s.vx;
    s.y += s.vy;
    if (s.y + s.h >= ROOM().floor) {
        s.dead = true;
        SFX('fire');
        for (const d of [-1, 1])
            G.eshots.push(new EShot('flame', cx(s), ROOM().floor - 7, d * 2.4, 0, { w: 10, h: 14, dmg: 3, life: 70, big: true, upd: groundWave }));
    }
}
// ===== GLACIER TORTOISE : ice stage =====
function tortoiseSprites() {
    if (SPR.boss.tortoise)
        return SPR.boss.tortoise;
    const S = rampOf('#98d5ef', 0.36, 1.55), B = rampOf('#426dba', 0.34, 1.65), Bd = rampOf('#25375d', 0.4, 1.5), C = rampOf('#d0f5ff', 0.4, 1.4);
    const art = (pose) => mkSpr(selout(paint(54, 44, p => {
        const shellPose = pose === 'shell0' || pose === 'shell1' || pose === 'warnSpin';
        const shell = shellPose ? [[7, 26], [15, 21], [34, 21], [44, 27], [44, 36], [38, 41], [12, 41], [6, 36]] : [[3, 29], [7, 19], [15, 12], [30, 10], [39, 17], [44, 30]];
        if (!shellPose) {
            const lift = pose === 'stomp' ? 2 : pose === 'warnStomp' ? -3 : 0, lw = pose === 'walk' ? 2 : 0;
            armorPlate(p, [[13 + lw, 31], [20 + lw, 31], [21 + lw, 41], [12 + lw, 41]], Bd);
            armorPlate(p, [[33 - lw, 31], [39 - lw, 31], [41 - lw, 40], [32 - lw, 40]], Bd);
            armorPlate(p, [[0, 29], [8, 27], [9, 32], [3, 32]], B);
            armorPlate(p, [[37, 25 - lift], [44, 19 - lift], [49, 18 - lift], [53, 22 - lift], [52, 28 - lift], [42, 29 - lift]], B);
            armorPlate(p, [[43, 19 - lift], [48, 17 - lift], [52, 19 - lift], [53, 22 - lift], [45, 22 - lift]], S);
            p.hl(47, 21 - lift, 5, OL);
            p.hl(48, 21 - lift, 3, '#ff6058');
            p.px(50, 21 - lift, '#fff0c0');
            p.hl(46, 26 - lift, 7, OL);
            if (pose === 'shoot' || pose === 'warnSpikes') {
                p.r(47, 25 - lift, 6, 4, OL);
                p.hl(48, 27 - lift, 4, '#68f4ff');
            }
            if (pose === 'warnSpikes') {
                p.hl(48, 23 - lift, 5, '#ffffff');
                p.r(50, 29 - lift, 3, 2, '#4baaff');
            }
            if (pose === 'warnSpinOpen') {
                p.hl(6, 34, 35, '#60dfff');
                p.hl(13, 14, 8, '#ffffff');
            }
        }
        armorPlate(p, shell, S);
        // Large interlocking plates replace the soft, mottled shell shading.
        if (shellPose) {
            const f = pose === 'shell1' ? 3 : 0;
            armorPlate(p, [[12 + f, 25], [23 + f, 23], [28 + f, 29], [22 + f, 36], [11 + f, 33]], B);
            armorPlate(p, [[30 + f, 25], [39, 28], [40, 34], [31 + f, 38], [25 + f, 32]], S);
            armorPlate(p, [[11, 37], [39, 37], [38, 41], [12, 41]], Bd);
            if (pose === 'warnSpin') {
                p.hl(13, 24, 23, '#ffffff');
                p.hl(8, 33, 8, '#60dfff');
                p.hl(34, 33, 8, '#60dfff');
            }
            return;
        }
        armorPlate(p, [[8, 20], [16, 14], [22, 17], [20, 26], [10, 28]], S);
        armorPlate(p, [[23, 15], [30, 12], [36, 18], [34, 27], [23, 26]], S);
        armorPlate(p, [[3, 29], [42, 29], [46, 32], [43, 35], [4, 35], [2, 33]], Bd);
        p.hl(5, 30, 35, S[3]);
        for (const [x, h, y] of [[13, 8, 15], [25, 10, 11], [35, 7, 17]]) {
            armorPlate(p, [[x - 3, y], [x, y - h], [x + 1, y - h + 1], [x + 4, y]], C);
            p.vl(x, y - h + 2, h - 2, '#ffffff');
        }
        const lw = pose === 'walk' ? 2 : 0;
        for (const x of [7 - lw, 31 + lw]) {
            armorPlate(p, [[x, 33], [x + 7, 32], [x + 10, 37], [x + 10, 42], [x - 2, 42], [x - 1, 37]], B);
            p.hl(x + 1, 35, 5, S[3]);
            p.hl(x, 40, 9, Bd[1]);
            for (const dx of [3, 6, 9])
                p.hl(x + dx, 41, 2, C[4]);
        }
        if (pose === 'warnStomp') {
            p.r(10, 38, 9, 3, Bd[0]);
            p.r(32, 38, 9, 3, Bd[0]);
            p.hl(7, 42, 15, '#b6faff');
            p.hl(30, 42, 15, '#b6faff');
        }
    }, null)), 26, 43);
    return SPR.boss.tortoise = { idle: art('idle'), walk: art('walk'), shoot: art('shoot'), stomp: art('stomp'), shell0: art('shell0'), shell1: art('shell1'), warnSpikes: art('warnSpikes'), warnSpinOpen: art('warnSpinOpen'), warnSpin: art('warnSpin'), warnStomp: art('warnStomp') };
}
class Tortoise extends Boss {
    constructor(x) { super(x, 32, 28, 'GLACIER TORTOISE'); setBossWeaknesses(this, 'tortoise'); this.S = tortoiseSprites(); this.bounces = 0; this.shell = false; this.landed = false; this.initialIdle = true; this.warningT = 0; this.stompLane = null; }
    guard() { return this.shell; }
    setShell(on) { if (on === this.shell)
        return; this.shell = on; if (on) {
        this.y += 8;
        this.h = 20;
    }
    else {
        this.y -= 8;
        this.h = 28;
    } }
    recover() { this.vx = 0; this.setShell(false); this.warningT = 0; this.landed = false; this.stompLane = null; this.cool = this.hp < 14 ? 22 : 40; this.setAI('idle'); }
    onWeak() { this.stun = 30; this.initialIdle = false; this.recover(); }
    chooseAttack() { const attack = nextBossAttack(this, ['spikes', 'spin', 'stomp']); this.initialIdle = false; this.bounces = 0; this.landed = false; this.stompLane = null; this.warningT = 0; this.setAI(attack === 'stomp' ? 'warning' : attack); }
    markStomp() {
        const R = ROOM(), px = cx(G.player), left = px >= R.mid;
        this.stompLane = { x: left ? R.l : R.r - 40, y: R.floor, w: 40, h: 1 };
        const lane = this.stompLane, xs = [], wanted = this.hp < 14 ? 5 : 4;
        const candidates = [px, R.l + rnd(10, 70), R.mid + rnd(-30, 30), R.r - rnd(10, 70)];
        if (this.hp < 14)
            candidates.push(px + (rndi(0, 1) ? 32 : -32));
        candidates.push(R.l + 12, R.l + 52, R.mid, R.r - 52, R.r - 12);
        for (const candidate of candidates) {
            const x = clamp(Math.round(candidate), R.l + 6, R.r - 6);
            // Four-pixel half-width plus delayed jitter fits outside the full safe lane.
            if ((x + 6 > lane.x && x - 6 < lane.x + 40) || xs.some(old => Math.abs(old - x) < 12))
                continue;
            xs.push(x);
            if (xs.length === wanted)
                break;
        }
        xs.forEach((x, i) => G.eshots.push(new EShot('icicle', x, R.top + 8, 0, 0, { w: 8, h: 16, dmg: 3, big: true, delay: 24 + i * 8, markX: x, upd: fallingIcicle, drw: drawFallingIcicle })));
    }
    fight() {
        switch (this.ai) {
            case 'idle':
                this.vx = 0;
                this.facePlayer();
                this.cool = this.initialIdle ? 50 : this.hp < 14 ? 22 : 40;
                if (++this.aiT >= this.cool)
                    this.chooseAttack();
                break;
            case 'spikes':
                if ([24, 44, 64].includes(this.aiT)) {
                    const oy = [-2, 10, -14][(this.aiT - 24) / 20];
                    G.eshots.push(new EShot('spike', cx(this) + this.face * 24, this.y + 12 + oy, this.face * 3.1, 0, { w: 10, h: 6, dmg: 3 }));
                    SFX('ice');
                }
                if (++this.aiT >= 82)
                    this.recover();
                break;
            case 'spin':
                if (this.aiT < 24) {
                    this.vx = 0;
                    if (this.aiT === 6)
                        this.setShell(true);
                }
                else {
                    if (this.aiT === 24) {
                        this.facePlayer();
                        SFX('dash');
                    }
                    this.vx = this.face * (this.hp < 14 ? 4.2 : 3.5);
                    if (this.hitWall || this.atWall()) {
                        this.face = -this.face;
                        this.bounces++;
                        SFX('stomp');
                        G.shake = 3;
                        if (this.bounces === 3) {
                            this.vx = 0;
                            this.setShell(false);
                            this.setAI('recovery');
                            this.physics();
                            return;
                        }
                    }
                }
                this.aiT++;
                break;
            case 'recovery':
                this.vx = 0;
                if (++this.aiT >= 30)
                    this.recover();
                break;
            case 'warning':
                this.vx = 0;
                if (++this.warningT === 24)
                    this.setAI('stomp');
                break;
            case 'stomp':
                if (this.aiT === 0) {
                    this.vy = -6.2;
                    this.vx = 0;
                }
                this.aiT++;
                this.physics();
                if (this.onGround && this.aiT > 5 && !this.landed) {
                    this.landed = true;
                    SFX('stomp');
                    G.shake = 10;
                    this.markStomp();
                }
                if (this.aiT >= 80)
                    this.recover();
                return;
        }
        this.physics();
    }
    draw() {
        let s = this.S.idle;
        if (this.ai === 'warning')
            s = this.S.warnStomp;
        else if (this.ai === 'spin' && this.aiT < 24)
            s = this.shell ? this.S.warnSpin : this.S.warnSpinOpen;
        else if (this.shell)
            s = (this.t >> 2) & 1 ? this.S.shell0 : this.S.shell1;
        else if (!this.onGround)
            s = this.S.stomp;
        else if (this.ai === 'spikes')
            s = this.aiT < 24 ? this.S.warnSpikes : this.S.shoot;
        drawW(s, cx(this), this.y + this.h + (this.shell ? 2 : 1), this.face < 0, this.fl());
        if (this.stompLane) {
            ctx.fillStyle = '#8eefff';
            const x = this.stompLane.x - G.camx, y = ROOM().floor - 3 - G.camy;
            ctx.fillRect(x, y, 40, 1);
            ctx.fillRect(x, y - 4, 2, 4);
            ctx.fillRect(x + 38, y - 4, 2, 4);
        }
    }
}
function drawFallingIcicle(s) {
    drawW(SPR.icicle, cx(s), s.y);
    if (s.t >= s.o.delay)
        return;
    const x = s.o.markX - G.camx;
    ctx.fillStyle = '#638bb8';
    ctx.fillRect(x - 6, ROOM().floor - 2 - G.camy, 12, 2);
    ctx.fillStyle = '#e8fbff';
    ctx.fillRect(x - 1, ROOM().floor - 6 - G.camy, 2, 3);
}
function fallingIcicle(s) {
    if (s.t < s.o.delay) {
        s.x += (s.t & 2) ? 0.5 : -0.5;
        return;
    }
    s.vy = Math.min(s.vy + 0.3, 6);
    s.y += s.vy;
    if (s.y + s.h >= ROOM().floor) {
        s.dead = true;
        spawnFx('hit', cx(s), s.y + s.h);
        SFX('ice');
    }
}
