'use strict';
// ---------- Volt Serpent (elec) + Overlord Zenith (final, two phases) ----------
// ===== VOLT SERPENT : segmented flying serpent; only the head is vulnerable =====
function serpentSprites() {
    if (SPR.boss.serpent)
        return SPR.boss.serpent;
    const B = rampOf('#3864b9', 0.34, 1.65), Bd = rampOf('#243553', 0.4, 1.5), Y = rampOf('#ffe04c', 0.38, 1.6), E = '#66fff0';
    const head = (open) => mkSpr(selout(paint(36, 30, p => {
        armorPlate(p, [[5, 10], [4, 2], [8, 5], [9, 0], [13, 8]], Y);
        armorPlate(p, [[14, 8], [16, 0], [18, 3], [18, 7], [22, 10]], Y);
        armorPlate(p, open ? [[14, 20], [24, 22], [33, 24], [31, 28], [17, 26]] : [[14, 18], [31, 18], [33, 22], [26, 24], [14, 22]], Bd);
        if (open) {
            p.r(19, 18, 14, 5, OL);
            p.hl(22, 21, 9, E);
            for (const x of [21, 26, 31]) {
                p.vl(x, 18, 2, '#f0fcff');
                p.px(x, 24, '#f0fcff');
            }
        }
        armorPlate(p, [[3, 12], [9, 7], [18, 6], [24, 9], [31, 9], [34, 13], [32, 19], [19, 20], [9, 22], [3, 18]], B);
        armorPlate(p, [[6, 10], [12, 8], [19, 8], [23, 11], [14, 13], [5, 14]], rampOf('#6898e3', 0.4, 1.6));
        armorPlate(p, [[19, 10], [28, 10], [29, 14], [21, 15], [17, 13]], Bd);
        p.hl(22, 12, 6, E);
        p.px(27, 12, '#ffffff');
        armorPlate(p, [[8, 16], [18, 17], [31, 16], [31, 19], [18, 20], [8, 19]], Y);
        p.hl(30, 13, 3, OL);
        p.hl(7, 17, 3, Bd[0]);
    }, null)), 15, 15);
    const seg = mkSpr(selout(paint(18, 18, p => {
        armorPlate(p, [[6, 5], [9, 0], [12, 5]], Y);
        armorPlate(p, [[3, 6], [7, 3], [12, 4], [16, 8], [15, 13], [11, 16], [5, 15], [2, 10]], Bd);
        armorPlate(p, [[4, 6], [8, 4], [13, 6], [14, 10], [11, 14], [5, 12]], B);
        armorPlate(p, [[3, 9], [7, 10], [14, 9], [14, 12], [7, 13], [3, 11]], Y);
        p.hl(7, 6, 4, B[4]);
    }, null)), 9, 9);
    const tail = mkSpr(selout(paint(20, 14, p => {
        armorPlate(p, [[1, 7], [6, 2], [6, 5], [11, 4], [8, 10], [4, 11], [4, 8]], Y);
        armorPlate(p, [[9, 5], [14, 2], [18, 5], [18, 9], [13, 12], [8, 9]], B);
        p.hl(12, 5, 4, B[4]);
        p.hl(10, 8, 6, Y[2]);
    }, null)), 12, 7);
    return SPR.boss.serpent = { head: head(false), open: head(true), seg, tail };
}
class SerpentSeg {
    constructor(b, i) { this.enemy = true; this.noHome = true; this.w = 12; this.h = 12; this.b = b; this.i = i; this.dmg = 3; this.x = b.x; this.y = b.y; this.dead = false; }
    hurt() { return this.b.state === 'fight' ? 'deflect' : false; }
    update() { }
    draw() { }
}
class Serpent extends Boss {
    constructor(x) {
        super(x, 22, 18, 'VOLT SERPENT');
        setBossWeaknesses(this, 'serpent');
        this.S = serpentSprites();
        const R = ROOM();
        this.x = R.r + 30;
        this.y = R.top - 12;
        this.ph = 0;
        this.hist = [];
        for (let i = 0; i < 90; i++)
            this.hist.push([cx(this) + i * 2, cy(this) - i]);
        this.segs = [];
        for (let i = 0; i < 9; i++)
            this.segs.push(new SerpentSeg(this, i));
        this.bolts = [];
        this.launchX = this.launchY = this.targetX = this.targetY = 0;
    }
    physics() { }
    onDie() { for (const s of this.segs) {
        s.dead = true;
        spawnFx('boom', cx(s), cy(s));
    } }
    onWeak() { this.stun = 30; this.vx = 0; this.vy = 0; this.bolts = []; this.setAI('idle'); }
    enter() {
        const R = ROOM();
        this.moveTo(R.mid + 50, R.top + 48, 0.035);
        if (this.t > 110) {
            this.state = 'pose';
            this.aiT = 0;
            SFX('thunder');
            G.flash = 6;
        }
    }
    moveTo(tx, ty, k) {
        const nx = lerp(cx(this), tx, k), ny = lerp(cy(this), ty, k);
        this.vx = nx - cx(this);
        this.vy = ny - cy(this);
        this.x += this.vx;
        this.y += this.vy;
        if (Math.abs(this.vx) > 0.2)
            this.face = sign(this.vx);
    }
    update() {
        super.update();
        const h0 = this.hist[0];
        if (!h0 || Math.hypot(h0[0] - cx(this), h0[1] - cy(this)) > 1)
            this.hist.unshift([cx(this), cy(this)]);
        if (this.hist.length > 200)
            this.hist.pop();
        // place segments at fixed arc-length spacing along the head's trail
        let seg = 0, acc = 0, want = 14;
        for (let k = 1; k < this.hist.length && seg < this.segs.length; k++) {
            const a = this.hist[k - 1], b = this.hist[k];
            acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
            while (acc >= want && seg < this.segs.length) {
                this.segs[seg].x = b[0] - 6;
                this.segs[seg].y = b[1] - 6;
                seg++;
                want += 11;
            }
        }
        for (; seg < this.segs.length; seg++) {
            const l = this.hist[this.hist.length - 1];
            this.segs[seg].x = l[0] - 6;
            this.segs[seg].y = l[1] - 6;
        }
        for (const s of this.segs)
            s.dmg = this.state === 'fight' ? 3 : 0;
    }
    fight() {
        const P = G.player, R = ROOM();
        const clampIn = () => { this.x = clamp(this.x, R.l + 2, R.r - this.w - 2); this.y = clamp(this.y, R.top + 2, R.floor - this.h - 2); };
        switch (this.ai) {
            case 'idle':
            case 'swim':
                this.ph += this.hp < 14 ? 0.028 : 0.022;
                this.moveTo(R.mid + Math.sin(this.ph * 0.9) * 92, R.top + 86 + Math.sin(this.ph * 1.7) * 40, 0.07);
                if (++this.aiT > (this.hp < 14 ? 80 : 120)) {
                    this.setAI(nextBossAttack(this, ['spread', 'bolt', 'dive']));
                }
                break;
            case 'spread':
                this.vx *= 0.9;
                this.vy *= 0.9;
                this.x += this.vx;
                this.y += this.vy;
                this.face = cx(P) < cx(this) ? -1 : 1;
                if (this.aiT === 22 || this.aiT === 24 || (this.hp < 14 && (this.aiT === 46 || this.aiT === 48))) {
                    const mx = cx(this) + this.face * 12, my = cy(this) + 4;
                    const base = Math.atan2(cy(P) - my, cx(P) - mx);
                    for (let i = -2; i <= 2; i++)
                        G.eshots.push(new EShot('spark', mx, my, Math.cos(base + i * 0.3) * 2.4, Math.sin(base + i * 0.3) * 2.4, { w: 10, h: 10, dmg: 3 }));
                    SFX('spark');
                }
                if (++this.aiT > 66)
                    this.setAI('swim');
                break;
            case 'bolt':
                if (this.aiT < 30)
                    this.moveTo(R.mid, R.top + 20, 0.08);
                if (this.aiT === 30) {
                    const px = cx(P);
                    const choices = [px, px - 56, px + 56];
                    if (this.hp < 14)
                        choices.push(px + (Math.random() < 0.5 ? -112 : 112));
                    this.bolts = [...new Set(choices.map(x => Math.round(clamp(x, R.l + 8, R.r - 8))))]
                        .filter(x => Math.abs(x - px) >= 40).slice(0, this.hp < 14 ? 4 : 3);
                    SFX('spark');
                }
                if (this.aiT === 66) {
                    for (const x of this.bolts)
                        G.eshots.push(new EShot('bolt', x, (R.top + R.floor) / 2, 0, 0, { w: 12, h: R.floor - R.top, dmg: 4, life: 22, big: true, pierce: true, upd: () => { }, drw: drawBolt }));
                    this.bolts = [];
                    SFX('thunder');
                    G.flash = 4;
                    G.shake = 6;
                }
                if (++this.aiT > 100)
                    this.setAI('swim');
                break;
            case 'dive':
                if (this.aiT === 0) {
                    this.launchX = cx(this);
                    this.launchY = cy(this);
                    this.targetX = clamp(cx(P), Math.max(R.l + 12, this.launchX - 64), Math.min(R.r - 12, this.launchX + 64));
                    this.targetY = R.floor - this.h / 2 - 3;
                    this.vx = 0;
                    this.vy = 0;
                }
                if (this.aiT < 24) {
                    this.x = this.launchX - this.w / 2;
                    this.y = this.launchY - this.h / 2;
                }
                if (this.aiT === 24) {
                    const dx = this.targetX - this.launchX, dy = this.targetY - this.launchY, len = Math.hypot(dx, dy) || 1;
                    this.dvx = dx / len * 4.6;
                    this.dvy = dy / len * 4.6;
                    SFX('dash');
                }
                if (this.aiT >= 24) {
                    this.x += this.dvx;
                    this.y += this.dvy;
                    this.face = sign(this.dvx) || this.face;
                }
                if (++this.aiT > 58 || (this.aiT > 26 && (this.y + this.h >= R.floor - 3 || this.x <= R.l + 3 || this.x + this.w >= R.r - 3)))
                    this.setAI('swim');
                break;
        }
        clampIn();
    }
    draw() {
        const fl = this.fl();
        for (let i = this.segs.length - 1; i >= 0; i--) {
            const s = this.segs[i];
            if (s.dead)
                continue;
            drawW(i === this.segs.length - 1 ? this.S.tail : this.S.seg, cx(s), cy(s), false, fl);
        }
        const open = (this.ai === 'spread' && this.aiT > 12) || (this.ai === 'bolt' && this.aiT > 30 && this.aiT < 70) || this.stun > 0;
        drawW(open ? this.S.open : this.S.head, cx(this), cy(this), this.face < 0, fl);
        // bolt warnings
        for (const x of this.bolts) {
            if ((G.t >> 1) & 1)
                continue;
            const sx = Math.round(x - G.camx);
            ctx.fillStyle = '#ffe040';
            ctx.fillRect(sx - 6, ROOM().floor - 3 - G.camy, 12, 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx - 1, ROOM().top - G.camy, 2, 6);
        }
        if (this.ai === 'dive' && this.aiT < 24 && this.state === 'fight') {
            const x = Math.round(this.targetX - G.camx), y = Math.round(this.targetY - G.camy);
            ctx.fillStyle = '#ffe040';
            ctx.fillRect(x - 8, y - 1, 17, 2);
            ctx.fillRect(x - 1, y - 8, 2, 17);
            ctx.strokeStyle = '#fff3a0';
            ctx.strokeRect(x - 5, y - 5, 10, 10);
        }
    }
}
function drawBolt(s) {
    const x0 = Math.round(cx(s) - G.camx), y0 = Math.round(s.y - G.camy), y1 = y0 + s.h;
    let x = x0;
    for (let y = y0; y < y1; y += 6) {
        const nx = x0 + rndi(-5, 5);
        ctx.fillStyle = '#806010';
        ctx.fillRect(Math.min(x, nx) - 3, y, Math.abs(nx - x) + 7, 7);
        ctx.fillStyle = '#ffe040';
        ctx.fillRect(Math.min(x, nx) - 2, y, Math.abs(nx - x) + 5, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.min(x, nx), y, Math.abs(nx - x) + 1, 6);
        x = nx;
    }
}
// ===== OVERLORD ZENITH : final boss =====
function zenithSprites() {
    if (SPR.boss.zenith)
        return SPR.boss.zenith;
    const A = rampOf('#7348be', 0.32, 1.7), Ad = rampOf('#352649', 0.38, 1.5), Gd = rampOf('#edc15b', 0.35, 1.6), C = rampOf('#b53051', 0.34, 1.5);
    const art = (pose) => mkSpr(selout(paint(46, 56, p => {
        const flow = pose === 'float' || pose === 'dash';
        armorPlate(p, [[13, 16], [22, 18], [18, 32], [17, 48], [flow ? 5 : 8, 52], [flow ? 0 : 4, 44], [7, 30]], C);
        armorPlate(p, [[11, 22], [13, 35], [flow ? 2 : 6, 47], [9, 48], [16, 32]], rampOf('#661d3c', 0.4, 1.5));
        // Far limbs sit behind the narrow side-on torso.
        blob(p, SH.cap(21, 20, 23, 31, 2.5), Ad, { flat: true, dith: 0 });
        armorPlate(p, [[20, 29], [25, 29], [26, 34], [20, 34]], Gd);
        if (pose === 'float') {
            armorPlate(p, [[21, 32], [26, 33], [23, 43], [24, 49], [17, 49], [17, 45]], Ad);
            armorPlate(p, [[18, 43], [23, 43], [27, 49], [26, 52], [17, 51]], Gd);
        }
        else {
            armorPlate(p, [[19, 32], [24, 32], [23, 44], [26, 49], [18, 50], [16, 44]], Ad);
            armorPlate(p, [[18, 45], [24, 45], [29, 49], [28, 52], [15, 52], [15, 49]], Gd);
            armorPlate(p, [[14, 32], [20, 32], [19, 41], [22, 47], [17, 49], [12, 43]], A);
            armorPlate(p, [[13, 43], [19, 44], [21, 49], [26, 50], [26, 53], [12, 53], [10, 49]], Gd);
            p.hl(13, 46, 5, Gd[4]);
            p.hl(12, 52, 13, Ad[0]);
        }
        armorPlate(p, [[15, 17], [22, 16], [28, 20], [27, 27], [22, 33], [14, 31], [12, 24]], A);
        armorPlate(p, [[22, 18], [27, 21], [26, 26], [22, 29], [20, 25]], Gd);
        p.r(24, 22, 2, 3, '#65ffb5');
        p.px(25, 22, '#ffffff');
        armorPlate(p, [[14, 30], [23, 30], [26, 32], [24, 35], [14, 34]], Gd);
        p.r(22, 31, 2, 2, '#65ffb5');
        armorPlate(p, [[19, 17], [22, 12], [26, 14], [28, 19], [22, 21]], Ad);
        // Profile helmet: one temple plate, forward brow, eye and chin.
        armorPlate(p, [[17, 8], [14, 1], [16, 0], [21, 6]], Gd);
        armorPlate(p, [[23, 7], [24, 1], [26, 0], [27, 8]], Gd);
        armorPlate(p, [[14, 8], [19, 4], [24, 5], [28, 9], [29, 12], [25, 17], [18, 16], [14, 12]], A);
        armorPlate(p, [[15, 8], [19, 6], [22, 8], [21, 13], [17, 14], [14, 11]], Gd);
        p.hl(17, 9, 3, Gd[4]);
        p.r(23, 9, 6, 3, Ad[0]);
        p.hl(25, 10, 4, pose === 'hurt' ? '#ffffff' : '#ff557d');
        p.px(28, 10, '#ffe0dc');
        armorPlate(p, [[23, 12], [29, 12], [30, 14], [27, 17], [23, 16]], Gd);
        p.hl(27, 14, 3, Ad[0]);
        // Near shoulder overlaps the torso instead of forming a frontal pair.
        const arm = pose === 'cast' ? [[17, 20], [26, 23], [38, 22]] : pose === 'dash' ? [[17, 20], [23, 27], [34, 29]] : [[17, 20], [16, 28], [19, 34]];
        for (let i = 1; i < arm.length; i++)
            blob(p, SH.cap(...arm[i - 1], ...arm[i], 2.6), A, { flat: true, dith: 0 });
        armorPlate(p, [[12, 17], [14, 10], [18, 14], [22, 18], [21, 23], [15, 24], [11, 21]], Gd);
        p.hl(14, 18, 5, Gd[4]);
        const [gx, gy] = arm[2];
        armorPlate(p, [[gx - 3, gy - 3], [gx + 2, gy - 3], [gx + 4, gy], [gx + 2, gy + 4], [gx - 3, gy + 3]], Gd);
        if (pose === 'cast')
            blob(p, SH.ell(43.5, 22, 2.2, 2.2), ['#a01040', '#ff2060', '#ff80b0', '#ffe0f0', '#ffffff'], { ol: null });
    }, null)), 21, 53);
    return SPR.boss.zenith = { idle: art('idle'), cast: art('cast'), dash: art('dash'), float: art('float'), hurt: art('hurt') };
}
class Zenith extends Boss {
    constructor(x) { super(x, 20, 42, 'OVERLORD ZENITH'); this.S = zenithSprites(); this.phase = 1; this.vis = true; this.orbs = []; }
    dmgMod(s, d) { return s.weapon > 0 ? 2 : d; }
    onWeak() { }
    enter() {
        const R = ROOM();
        this.y = R.floor - this.h;
        this.vis = this.t > 40 || ((this.t >> 1) & 1) === 0 && this.t > 10;
        if (this.t === 10)
            SFX('warpin');
        if (this.t > 50) {
            this.vis = true;
            this.state = 'pose';
            this.aiT = 0;
            this.onGround = true;
        }
    }
    onZero() {
        if (this.phase === 1) {
            this.phase = 2;
            this.state = 'transform';
            this.aiT = 0;
            this.intangible = true;
            G.eshots = [];
            G.flash = 10;
            SFX('bigexplode');
            this.vx = 0;
            this.vy = 0;
            return;
        }
        this.die();
    }
    physics() {
        if (this.phase === 2) {
            this.x += this.vx;
            this.y += this.vy;
            const R = ROOM();
            this.x = clamp(this.x, R.l + 2, R.r - this.w - 2);
            this.y = clamp(this.y, R.top + 2, R.floor - this.h);
            return;
        }
        super.physics();
    }
    update() {
        if (this.state === 'transform') {
            this.t++;
            this.aiT++;
            if (this.aiT % 8 === 0)
                spawnFx('boom', this.x + rnd(0, this.w), this.y + rnd(0, this.h));
            if (this.aiT > 40) {
                this.y -= 0.6;
                if (this.aiT % 3 === 0 && this.hp < this.maxhp) {
                    this.hp++;
                    SFX('bosshp');
                }
            }
            if (this.aiT > 40 && this.hp >= this.maxhp) {
                this.state = 'fight';
                this.intangible = false;
                this.setAI('float');
            }
            return;
        }
        super.update();
    }
    fight() {
        const P = G.player, R = ROOM();
        if (this.phase === 1)
            this.fight1(P, R);
        else
            this.fight2(P, R);
        this.physics();
    }
    fight1(P, R) {
        switch (this.ai) {
            case 'idle':
                this.vx = 0;
                this.facePlayer();
                if (++this.aiT > 30) {
                    const r = Math.random();
                    this.setAI(r < 0.3 ? 'spread' : r < 0.55 ? 'dash' : r < 0.8 ? 'orbs' : 'warp');
                }
                break;
            case 'spread':
                this.vx = 0;
                this.facePlayer();
                if (this.aiT === 15 || this.aiT === 38) {
                    const mx = cx(this) + this.face * 20, my = this.y + 22, base = Math.atan2(cy(P) - my, cx(P) - mx);
                    for (let i = -2; i <= 2; i++)
                        G.eshots.push(new EShot('ball', mx, my, Math.cos(base + i * 0.25) * 2.7, Math.sin(base + i * 0.25) * 2.7, { w: 8, h: 8, dmg: 3 }));
                    SFX('laser');
                }
                if (++this.aiT > 58)
                    this.setAI('idle');
                break;
            case 'dash':
                if (this.aiT < 16) {
                    this.vx = 0;
                    if (this.aiT === 0)
                        this.facePlayer();
                }
                else {
                    if (this.aiT === 16)
                        SFX('dash');
                    this.vx = this.face * 5;
                    if (this.aiT % 2 === 0)
                        G.fx.push(new AfterImage(this.S.dash, cx(this), this.y + this.h + 1, this.face < 0));
                }
                if (++this.aiT > 70 || (this.aiT > 18 && this.atWall())) {
                    this.vx = 0;
                    this.setAI('idle');
                }
                break;
            case 'orbs':
                this.vx = 0;
                if (this.aiT === 5) {
                    this.orbs = [];
                    for (let i = 0; i < 4; i++) {
                        const s = new EShot('ball', cx(this), cy(this), 0, 0, { w: 8, h: 8, dmg: 3, life: 300, upd: orbitOrb });
                        s.o.boss = this;
                        s.o.a = i * Math.PI / 2;
                        s.o.launch = 50 + i * 10;
                        G.eshots.push(s);
                    }
                    SFX('spark');
                }
                if (++this.aiT > 100)
                    this.setAI('idle');
                break;
            case 'warp':
                this.intangible = true;
                this.vis = (this.aiT >> 1) & 1;
                if (this.aiT === 16) {
                    const side = cx(P) < R.mid ? 1 : -1;
                    this.x = clamp(cx(P) + side * 72, R.l + 10, R.r - 30) - this.w / 2;
                    this.y = R.floor - this.h;
                    SFX('warpin');
                }
                if (++this.aiT > 30) {
                    this.vis = true;
                    this.intangible = false;
                    this.setAI('spread');
                }
                break;
        }
    }
    fight2(P, R) {
        switch (this.ai) {
            case 'idle':
            case 'float': {
                const tx = R.mid + Math.sin(this.t * 0.02) * 80, ty = R.top + 38 + Math.sin(this.t * 0.05) * 16;
                this.vx = (tx - cx(this)) * 0.05;
                this.vy = (ty - cy(this)) * 0.05;
                this.facePlayer();
                if (++this.aiT > 70) {
                    const r = Math.random();
                    this.setAI(r < 0.3 ? 'laser' : r < 0.55 ? 'rain' : r < 0.8 ? 'spiral' : 'dive');
                }
                break;
            }
            case 'laser': {
                if (this.aiT === 0)
                    this.side = cx(P) < R.mid ? 1 : -1;
                const tx = this.side > 0 ? R.r - 24 : R.l + 24, ty = R.floor - 10 - this.h / 2 - 4;
                this.face = -this.side;
                if (this.aiT < 40) {
                    this.vx = (tx - cx(this)) * 0.1;
                    this.vy = (ty - cy(this)) * 0.1;
                }
                else {
                    this.vx = 0;
                    this.vy = 0;
                }
                if (this.aiT === 40)
                    SFX('charge' in SFX_DEFS ? 'warpout' : 'warpout');
                if (this.aiT === 70) {
                    const y = this.y + 24, x0 = this.face > 0 ? cx(this) + 16 : R.l, x1 = this.face > 0 ? R.r : cx(this) - 16;
                    G.eshots.push(new EShot('laser', (x0 + x1) / 2, y, 0, 0, { w: x1 - x0, h: 10, dmg: 5, life: 44, big: true, pierce: true, upd: () => { }, drw: drawLaser }));
                    SFX('laser');
                    G.shake = 4;
                }
                if (++this.aiT > 124)
                    this.setAI('float');
                break;
            }
            case 'rain':
                this.vx = (R.mid - cx(this)) * 0.06;
                this.vy = (R.top + 24 - cy(this)) * 0.06;
                if (this.aiT > 20 && this.aiT < 120 && this.aiT % 7 === 0) {
                    G.eshots.push(new EShot('ball', rnd(R.l + 8, R.r - 8), R.top + 4, 0, 1.6, { w: 8, h: 8, dmg: 3, grav: 0.04 }));
                    if (this.aiT % 21 === 0)
                        SFX('eshot');
                }
                if (++this.aiT > 130)
                    this.setAI('float');
                break;
            case 'spiral':
                this.vx *= 0.9;
                this.vy *= 0.9;
                if (this.aiT > 15 && this.aiT < 100 && this.aiT % 5 === 0) {
                    const a = this.aiT * 0.3;
                    for (const o of [0, Math.PI])
                        G.eshots.push(new EShot('bullet', cx(this), cy(this), Math.cos(a + o) * 2.1, Math.sin(a + o) * 2.1, { dmg: 3 }));
                    SFX('eshot');
                }
                if (++this.aiT > 110)
                    this.setAI('float');
                break;
            case 'dive':
                if (this.aiT < 20) {
                    this.vx *= 0.8;
                    this.vy *= 0.8;
                }
                if (this.aiT === 20) {
                    const [vx, vy] = aimAt(cx(this), cy(this), 4.8);
                    this.vx = vx;
                    this.vy = vy;
                    SFX('dash');
                }
                if (this.aiT > 20 && this.aiT % 2 === 0)
                    G.fx.push(new AfterImage(this.S.float, cx(this), this.y + this.h + 1, this.face < 0));
                if (++this.aiT > 52 || (this.aiT > 22 && this.y + this.h >= R.floor - 1)) {
                    this.vy = -2;
                    this.setAI('float');
                }
                break;
        }
    }
    draw() {
        if (!this.vis)
            return;
        let s = this.S.idle;
        if (this.state === 'transform')
            s = (this.t >> 2) & 1 ? this.S.hurt : this.S.float;
        else if (this.phase === 2)
            s = this.ai === 'laser' && this.aiT > 40 ? this.S.cast : this.S.float;
        else if (this.ai === 'dash' && this.aiT >= 16)
            s = this.S.dash;
        else if ((this.ai === 'spread' || this.ai === 'orbs') && this.aiT > 8)
            s = this.S.cast;
        if (this.phase === 2 || this.state === 'transform') {
            const r = 20 + ((G.t >> 1) % 6);
            ctx.fillStyle = (G.t & 4) ? '#ff2060' : '#a040ff';
            for (let i = 0; i < 10; i++) {
                const a = G.t * 0.05 + i * 0.628;
                ctx.fillRect(Math.round(cx(this) + Math.cos(a) * r - G.camx), Math.round(cy(this) + Math.sin(a) * r * 1.2 - G.camy), 2, 2);
            }
        }
        if (this.phase === 2 && this.ai === 'laser' && this.aiT > 40 && this.aiT < 70) {
            const gx = cx(this) + this.face * 20 - G.camx, gy = this.y + 24 - G.camy, rr = (70 - this.aiT) / 3;
            ctx.fillStyle = (G.t & 2) ? '#ffffff' : '#ff60a0';
            ctx.fillRect(Math.round(gx - rr / 2), Math.round(gy - rr / 2), Math.ceil(rr), Math.ceil(rr));
        }
        drawW(s, cx(this), this.y + this.h + 1, this.face < 0, this.fl());
    }
}
class AfterImage {
    constructor(s, x, y, flip) { this.s = s; this.x = x; this.y = y; this.flip = flip; this.t = 0; this.dead = false; }
    update() { if (++this.t > 10)
        this.dead = true; }
    draw() { if (this.t & 1)
        return; ctx.globalAlpha = 0.5 - this.t * 0.04; drawW(this.s, this.x, this.y, this.flip, '#c060ff'); ctx.globalAlpha = 1; }
}
function orbitOrb(s) {
    const o = s.o, b = o.boss;
    if (s.t < o.launch) {
        o.a += 0.1;
        s.x = cx(b) + Math.cos(o.a) * 26 - 4;
        s.y = cy(b) + Math.sin(o.a) * 26 - 4;
        if (b.dead || b.state !== 'fight')
            s.dead = true;
    }
    else {
        if (s.t === o.launch) {
            [s.vx, s.vy] = aimAt(cx(s), cy(s), 3);
            SFX('eshot');
        }
        s.x += s.vx;
        s.y += s.vy;
    }
}
function drawLaser(s) {
    const x = Math.round(s.x - G.camx), y = Math.round(s.y - G.camy), f = G.t & 2;
    const shrink = s.life < 8 ? (8 - s.life) >> 1 : 0;
    ctx.fillStyle = '#801040';
    ctx.fillRect(x, y - 2 + shrink, s.w, s.h + 4 - shrink * 2);
    ctx.fillStyle = f ? '#ff3080' : '#ff60a0';
    ctx.fillRect(x, y + shrink, s.w, s.h - shrink * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y + 3 + shrink, s.w, Math.max(0, 4 - shrink * 2));
}
let RAPTOR_SPRITES = null;
function raptorSprites() {
    if (RAPTOR_SPRITES)
        return RAPTOR_SPRITES;
    const H = rampOf('#77bacb', 0.34, 1.7), Hd = rampOf('#3e7186', 0.4, 1.5), Br = rampOf('#c1a466', 0.34, 1.6);
    const Wn = rampOf('#d4f3f9', 0.5, 1.25), Wf = rampOf('#6fa5ba', 0.45, 1.4), D = rampOf('#1b2234', 0.5, 2.2);
    const SX = 36, SY = 38;
    // Five feather capsules fan out from the shoulder: wing = [leading-edge angle in degrees, length, spread to the trailing edge].
    const feathers = (p, sx, sy, w, R, tip) => {
        const [a, len, spread] = w;
        for (let i = 0; i < 5; i++) {
            const k = i / 4, ang = (a + (k - 1) * spread) * Math.PI / 180, l = len * (0.62 + 0.38 * k);
            const x2 = sx + Math.cos(ang) * l, y2 = sy + Math.sin(ang) * l;
            blob(p, SH.cap(sx, sy, x2, y2, 3.1, 1.2), R, { flat: true, dith: 0 });
            p.r(Math.round(x2) - 1, Math.round(y2) - 1, 2, 2, tip);
        }
        const ang = a * Math.PI / 180;
        blob(p, SH.cap(sx, sy, sx + Math.cos(ang) * len * 0.5, sy + Math.sin(ang) * len * 0.5, 2.2, 1.6), Wn, { flat: true, dith: 0 });
        p.r(Math.round(sx + Math.cos(ang) * len * 0.5) - 1, Math.round(sy + Math.sin(ang) * len * 0.5) - 1, 3, 3, tip);
    };
    const art = (o) => mkSpr(selout(paint(76, 72, p => {
        p.g.translate(0, 8); // headroom above the body for raised wings
        const dy = o.dy || 0, hd = o.head || 0, hx = 47, hy = 33 + dy + hd, tail = o.tail || 0, eye = o.eye || '#ffcc78';
        if (o.far)
            feathers(p, SX - 2, SY + dy, o.far, Wf, Br[1]);
        for (const k of [-1, 0, 1])
            blob(p, SH.cap(27, 43 + dy, 12, 42 + dy + k * 4 + tail, 2.6, 1.6), k === 0 ? H : Hd, { flat: true, dith: 0 });
        p.r(11, 40 + dy + tail, 2, 2, Br[3]);
        p.r(11, 46 + dy + tail, 2, 2, Br[3]);
        for (const lx of [32, 41]) {
            const hang = o.legs !== 'tuck';
            blob(p, SH.cap(lx, 49 + dy, lx - 1, hang ? 54 : 51 + dy, 1.7), Br, { flat: true, dith: 0 });
            if (hang) {
                p.hl(lx - 4, 56, 5, Br[3]);
                p.px(lx - 4, 55, Br[1]);
            }
        }
        blob(p, SH.ell(36, 43 + dy, 13, 9, -0.1 + hd * 0.04), H, { flat: true, dith: 0 });
        armorPlate(p, [[26, 47 + dy], [40, 48 + dy], [46, 44 + dy], [42, 52 + dy], [30, 52 + dy]], Br);
        p.hl(30, 49 + dy, 11, Br[4]);
        armorPlate(p, [[30, 36 + dy], [38, 35 + dy], [41, 39 + dy], [34, 41 + dy], [29, 40 + dy]], Br);
        p.px(34, 38 + dy, Br[4]);
        p.hl(26, 44 + dy, 8, Hd[1]);
        // neck and head: swept crest, dark visor with an amber eye, hooked beak over a lower mandible
        blob(p, SH.cap(42, 40 + dy, 47, hy, 4.2, 3.6), H, { flat: true, dith: 0 });
        armorPlate(p, [[hx - 5, hy - 4], [hx + 1, hy - 7], [hx + 7, hy - 4], [hx + 9, hy], [hx + 8, hy + 3], [hx, hy + 5], [hx - 5, hy + 3]], H);
        armorPlate(p, [[hx - 5, hy - 4], [hx - 10, hy - 9], [hx - 3, hy - 7], [hx + 1, hy - 7]], Br);
        p.r(hx + 1, hy - 3, 8, 4, D[0]);
        p.hl(hx + 4, hy - 2, 4, eye);
        p.hl(hx + 5, hy - 1, 3, o.eye || '#fff0be');
        const op = o.open || 0;
        armorPlate(p, [[hx + 6, hy - 2 - op], [hx + 12, hy - 1 - op], [hx + 16, hy + 2 - op], [hx + 13, hy + 3 - op], [hx + 14, hy + 6 - op], [hx + 10, hy + 4 - op], [hx + 6, hy + 3 - op]], Br);
        armorPlate(p, [[hx + 6, hy + 4 + op], [hx + 12, hy + 4 + op], [hx + 9, hy + 7 + op], [hx + 5, hy + 6 + op]], Br);
        if (op)
            p.r(hx + 7, hy + 2 - op + 1, 5, op + 2, '#bff6ff');
        feathers(p, SX, SY + dy, o.wing, Wn, Br[3]);
        if (o.fx)
            o.fx(p);
    }, null)), 38, 65);
    const hover = (a) => ({ wing: [a, 34, 22], far: [a - 22, 30, 20] });
    const S = {
        entry: art({ dy: 1, head: 6, tail: -4, legs: 'tuck', wing: [-165, 34, 14], far: [-150, 30, 12] }),
        hover0: art(hover(-104)),
        hover1: art({ wing: [138, 34, -22], far: [122, 30, -20] }),
        warnFan: art({ head: -2, wing: [-84, 38, 34], far: [-108, 34, 30] }),
        fanFire: art({ head: 1, open: 1, wing: [-20, 36, 26], far: [-46, 32, 22], fx: p => { p.hl(58, 36, 8, '#ffffff'); p.hl(60, 32, 7, '#bff6ff'); p.hl(60, 40, 7, '#bff6ff'); } }),
        intake: art({ head: -1, open: 4, wing: [-176, 36, -20], far: [-160, 32, -18], fx: p => { for (let i = 0; i < 3; i++) {
                p.hl(62 - i * 2, 28 + i * 6, 8, '#bff6ff');
                p.hl(66, 30 + i * 6, 3, '#ffffff');
            } } }),
        warnSwoop: art({ dy: 3, head: 5, tail: -2, wing: [172, 36, -22], far: [158, 32, -18], fx: p => { p.hl(55, 56, 8, '#ffe6ac'); p.hl(18, 57, 6, '#ffe6ac'); } }),
        swoop: art({ dy: 1, head: 4, tail: -5, legs: 'tuck', wing: [178, 40, -14], far: [168, 36, -12], fx: p => { p.hl(8, 48, 6, '#bff6ff'); p.hl(2, 40, 7, '#bff6ff'); } }),
        landed: art({ dy: 4, head: -1, tail: 2, wing: [146, 26, -16], far: [136, 22, -14] }),
        stun: art({ dy: 1, head: 7, tail: 3, eye: '#ffffff', wing: [112, 30, -30], far: [96, 26, -26], fx: p => { p.px(52, 20, '#ffffff'); p.px(28, 18, '#bff6ff'); p.px(56, 26, '#bff6ff'); } }),
        death: art({ dy: 4, head: 8, tail: 4, eye: '#1b2234', legs: 'tuck', wing: [118, 28, -34], far: [102, 24, -30] }),
        blade: [],
    };
    // 12x6 feather blades: flat, falling and rising slants share the damage rectangle's size.
    const blade = (rows) => mkSpr(paint(12, 6, p => p.map(rows, 0, 0, { w: '#ffffff', c: '#bff6ff', m: '#77bacb', b: '#c1a466', x: OL }), null), 6, 3);
    S.blade = [
        blade(['............', '.xxxxxxxxxx.', 'bcwwwwwwwwwx', 'bmmcccccccwx', '.xxxxxxxxxx.', '............']),
        blade(['.xx.........', 'xcmxxx......', '.bcwwwwxx...', '..xmcwwwwwx.', '...xxxmcccwx', '......xxxxx.']),
        blade(['......xxxxx.', '...xxxmcccwx', '..xmcwwwwwx.', '.bcwwwwxx...', 'xcmxxx......', '.xx.........']),
    ];
    return RAPTOR_SPRITES = S;
}
// Blades ignore ordinary terrain and end at the arena bounds (or their lifetime).
function raptorBladeUpdate(s) {
    s.x += s.vx;
    s.y += s.vy;
    const R = ROOM();
    if (cx(s) < R.l || cx(s) > R.r || cy(s) < R.top || cy(s) > R.floor) {
        s.dead = true;
        spawnFx('hit', clamp(cx(s), R.l, R.r), clamp(cy(s), R.top, R.floor));
    }
}
function drawRaptorBlade(s) {
    const slope = s.vy / (Math.abs(s.vx) || 0.01), B = raptorSprites().blade;
    drawW(slope > 0.45 ? B[1] : slope < -0.45 ? B[2] : B[0], cx(s), cy(s), s.vx < 0);
}
// Gale Raptor: 30x28 body. Hover centre is 64 px above the floor, the swoop lane 32 px and the grounded recovery 14 px
// (room-relative 112 / 144 / 162 for a 176 px floor). A shuffled fan/swoop/gust bag; every attack has a 30-tick warning.
class Raptor extends Boss {
    constructor(x) {
        super(x, 30, 28, 'GALE RAPTOR');
        setBossWeaknesses(this, 'raptor');
        this.S = raptorSprites();
        this.initialIdle = true;
        this.warningT = 0;
        this.attack = '';
        this.dir = -1;
        this.aimA = 0;
        this.stance = 'hover';
        this.shots = [];
        this.settled = false;
        this.landedFx = false;
    }
    stanceY() { const f = ROOM().floor; return this.stance === 'hover' ? f - 64 : this.stance === 'swoop' ? f - 32 : f - 14; }
    glide(speed = 3) {
        const R = ROOM(), dy = this.stanceY() - cy(this);
        this.y += Math.abs(dy) <= speed ? dy : sign(dy) * speed;
        this.x = clamp(this.x, R.l, R.r - this.w);
    }
    physics() { this.glide(); }
    // At equal x the current facing (and therefore a locked direction) is kept.
    facePlayer() { const d = sign(cx(G.player) - cx(this)); if (d)
        this.face = d; }
    enter() {
        const target = this.stanceY(), dy = target - cy(this);
        this.y += clamp(dy * 0.1, 0.8, 5);
        if (dy <= 1) {
            this.y = target - this.h / 2;
            this.state = 'pose';
            this.aiT = 0;
            SFX('gust');
            G.shake = 4;
        }
    }
    onDie() { this.clearShots(); this.stance = 'ground'; this.vx = 0; }
    update() { const dying = this.state === 'dying'; super.update(); if (dying)
        this.glide(); }
    clearShots() { for (const s of this.shots)
        s.dead = true; this.shots = []; }
    // A weakness hit cancels the attack in progress and the shots it launched, then resumes recovery (on the floor after a swoop).
    onWeak() {
        this.stun = 30;
        this.initialIdle = false;
        this.clearShots();
        if (this.ai === 'swoop' || this.stance === 'swoop')
            this.stance = 'ground';
        this.recover();
    }
    recover() { this.vx = 0; this.warningT = 0; this.attack = ''; this.settled = false; this.setAI('idle'); }
    idleLength() { return this.initialIdle ? 50 : this.hp < 14 ? 24 : 36; }
    aimAngle() { return Math.atan2(cy(G.player) - cy(this), cx(G.player) - cx(this)); }
    launch(a, speed, life) {
        const s = new EShot('blade', cx(this), cy(this), Math.cos(a) * speed, Math.sin(a) * speed, { w: 12, h: 6, dmg: 3, life, upd: raptorBladeUpdate, drw: drawRaptorBlade });
        G.eshots.push(s);
        this.shots = this.shots.filter(e => !e.dead);
        this.shots.push(s);
    }
    chooseAttack() {
        this.attack = nextBossAttack(this, ['fan', 'swoop', 'gust']);
        this.initialIdle = false;
        this.warningT = 0;
        this.settled = false;
        this.landedFx = false;
        this.facePlayer();
        if (this.attack !== 'fan')
            this.dir = this.face;
        this.stance = this.attack === 'swoop' ? 'swoop' : 'hover';
        this.setAI('warning');
        SFX('gustwarn');
    }
    // Fan width stays +-30 degrees; low health only adds blades.
    fireFan() {
        const n = this.hp < 14 ? 7 : 5;
        for (let i = 0; i < n; i++)
            this.launch(this.aimA + (i / (n - 1) - 0.5) * (Math.PI / 3), 2.2, 90);
        SFX('gale');
    }
    // Same push as a wind force zone: 1.0 px/tick on the ground, 1.4 in the air, resolved against terrain; an air dash ignores it.
    pushNova() {
        const P = G.player;
        if (P.state !== 'normal' || P.airDashT > 0)
            return;
        moveWorldForce(P, this.dir * (P.onGround ? FORCE_GROUND : FORCE_AIR));
    }
    fight() {
        const R = ROOM();
        switch (this.ai) {
            case 'idle':
                this.facePlayer();
                this.glide();
                if (++this.aiT >= this.idleLength())
                    this.chooseAttack();
                return;
            case 'warning':
                this.glide();
                if (this.attack === 'fan') {
                    this.facePlayer();
                    this.aimA = this.aimAngle();
                } // last update (tick 30) is the captured aim
                else
                    this.face = this.dir;
                if (++this.warningT === 30)
                    this.setAI(this.attack);
                return;
            case 'fan':
                this.glide();
                if (this.aiT === 0)
                    this.fireFan();
                if (++this.aiT >= 45)
                    this.recover();
                return;
            case 'swoop':
                if (this.aiT === 0)
                    SFX('dash');
                if (!this.settled) {
                    this.x += this.dir * 3.5;
                    if (this.x <= R.l) {
                        this.x = R.l;
                        this.settled = true;
                    }
                    else if (this.x + this.w >= R.r) {
                        this.x = R.r - this.w;
                        this.settled = true;
                    }
                    if (this.settled)
                        this.stance = 'ground';
                }
                this.face = this.dir;
                this.glide(2.5);
                if (this.settled && !this.landedFx && cy(this) >= this.stanceY()) {
                    this.landedFx = true;
                    SFX('stomp');
                    G.shake = 4;
                }
                if (++this.aiT >= 64)
                    this.recover();
                return;
            case 'gust':
                this.glide();
                if (this.aiT === 0)
                    SFX('gust');
                this.pushNova();
                if (this.aiT === 30) {
                    this.launch(this.aimAngle(), 2.5, 60);
                    SFX('gale');
                }
                if (++this.aiT >= 60)
                    this.recover();
                return;
        }
    }
    swoopLane() {
        const R = ROOM(), y = R.floor - 32 - 14;
        return this.dir > 0 ? { x: this.x, y, w: R.r - this.x, h: 28 } : { x: R.l, y, w: this.x + this.w - R.l, h: 28 };
    }
    currentSprite() {
        const S = this.S, grounded = cy(this) >= ROOM().floor - 15, flap = (this.t >> 3) & 1 ? S.hover1 : S.hover0;
        if (this.state === 'enter')
            return S.entry;
        if (this.state === 'dying')
            return S.death;
        if (this.stun > 0)
            return S.stun;
        if (this.state !== 'fight')
            return flap;
        switch (this.ai) {
            case 'warning': return this.attack === 'fan' ? S.warnFan : this.attack === 'swoop' ? S.warnSwoop : S.intake;
            case 'fan': return this.aiT < 12 ? S.fanFire : flap;
            case 'swoop': return this.settled && grounded ? S.landed : S.swoop;
            case 'gust': return S.intake;
        }
        return grounded ? S.landed : flap;
    }
    draw() {
        const live = this.state === 'fight' && this.stun === 0, warn = live && this.ai === 'warning', blink = (G.t >> 1) & 1;
        if (warn && this.attack === 'fan' && this.warningT > 6)
            this.drawFanLanes(blink);
        if (warn && this.attack === 'swoop')
            this.drawSwoopLane(blink);
        if (live && this.attack === 'gust' && (warn || this.ai === 'gust'))
            this.drawGust(warn);
        drawW(this.currentSprite(), cx(this), this.y + this.h + 1, this.face < 0, this.fl());
    }
    // Dotted lanes follow Nova until the aim locks at warning tick 30; each is the 6 px wide strip a blade then flies.
    drawFanLanes(blink) {
        const n = this.hp < 14 ? 7 : 5, R = ROOM();
        ctx.fillStyle = blink ? '#ffffff' : '#9fe8ff';
        for (let i = 0; i < n; i++) {
            const a = this.aimA + (i / (n - 1) - 0.5) * (Math.PI / 3);
            for (let d = 22; d < 198; d += 4) {
                const x = cx(this) + Math.cos(a) * d, y = cy(this) + Math.sin(a) * d;
                if (x < R.l || x > R.r || y < R.top || y > R.floor)
                    break;
                // two dotted edges 6 px apart: the blade's 12x6 rectangle sweeps between them
                for (const e of [-3, 3])
                    ctx.fillRect(Math.round(x - Math.sin(a) * e - G.camx), Math.round(y + Math.cos(a) * e - G.camy), 1, 1);
            }
        }
    }
    // The lane is the body's swept rectangle from the Raptor to the wall in the locked direction.
    drawSwoopLane(blink) {
        const L = this.swoopLane(), x0 = Math.round(L.x - G.camx), y0 = Math.round(L.y - G.camy), w = Math.round(L.w), mid = y0 + (L.h >> 1);
        ctx.fillStyle = blink ? '#ffffff' : '#ffcc78';
        for (let x = 0; x < w; x += 6) {
            ctx.fillRect(x0 + x, y0, 3, 1);
            ctx.fillRect(x0 + x, y0 + L.h - 1, 3, 1);
        }
        ctx.fillStyle = blink ? '#9fe8ff' : '#ffffff';
        for (let x = 18; x < w - 6; x += 24) {
            const px = x0 + (this.dir > 0 ? x : w - x);
            for (let k = 0; k < 3; k++) {
                ctx.fillRect(px - this.dir * k, mid - 2 + k, 1, 1);
                ctx.fillRect(px - this.dir * k, mid + 2 - k, 1, 1);
            }
        }
    }
    // Streaks flow in the locked push direction across the whole arena: sparse and slow in the warning, dense while it blows.
    drawGust(warn) {
        const R = ROOM(), span = R.r - R.l, n = warn ? 6 : 12, t = warn ? this.warningT : this.aiT + 30;
        ctx.fillStyle = warn && ((G.t >> 2) & 1) ? '#9fe8ff' : '#ffffff';
        for (let i = 0; i < n; i++) {
            const row = R.top + 10 + ((i * 37) % (R.floor - R.top - 18)), len = 8 + (i % 3) * 4, speed = (warn ? 1.5 : 3.5) + (i % 3) * 0.6;
            const travel = Math.floor(t * speed + i * 61) % span, x = this.dir > 0 ? R.l + travel : R.r - travel - len;
            ctx.fillRect(Math.round(x - G.camx), Math.round(row - G.camy), len, 1);
        }
    }
}
