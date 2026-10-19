'use strict';
// ===== VERDANT HORNET : nature stage (docs/plans/campaign-redesign/stages/08-overgrown-bioforge.md encounter, moved to the middle band) =====
// 24x28 body, contact damage 4, 28 HP, no gravity physics. Every height reads ROOM(): hover centre 64 px above the floor, grounded
// centre 14 px above it, seed pods at arena origin +64/+192 and 72 px above the floor (for bossRoomY 96: 208 / 258 / 200). A shuffled
// needle-fan / sting-dive / seed-pod bag; each attack warns for 30 ticks at every health, exposed recovery is 36 ticks (24 below 14 HP).
// Gravity Anchor and Gale Cutter are equal weaknesses (the Boss base deals 4 and a 30-tick stun). Art is in hornet-art.ts.
function hornetNeedleUpdate(s) { raptorBladeUpdate(s); }
// A pod shot falls straight down and ends on the arena floor.
function hornetSeedUpdate(s) {
    s.y += s.vy;
    if (s.y + s.h >= ROOM().floor) {
        s.dead = true;
        spawnFx('hit', cx(s), ROOM().floor - 2);
    }
}
function drawHornetNeedle(s) { drawW(hornetSprites().needle, cx(s), cy(s)); }
// A seed pod: an ordinary destructible enemy (2 HP, no drops, no boss progress) owned by the Hornet. The Hornet clock decides when it
// fires and when it expires; the pod itself only vanishes early if it is shot or its owner dies.
class HornetPod {
    constructor(owner, x, y) {
        this.owner = owner;
        this.w = 12;
        this.h = 12;
        this.x = x - 6;
        this.y = y - 6;
        this.hp = 2;
        this.dmg = 3;
        this.flash = 0;
        this.enemy = true;
        this.noHome = false;
        this.dead = false;
    }
    hurt(s) {
        this.hp -= s.dmg;
        this.flash = 4;
        spawnFx('hit', cx(s), cy(s));
        if (this.hp <= 0)
            this.remove(true);
        else
            SFX('enemyhit');
        return true;
    }
    remove(boom) { if (this.dead)
        return; this.dead = true; if (boom) {
        spawnFx('boom', cx(this), cy(this));
        SFX('explode');
    } }
    update() {
        if (this.flash > 0)
            this.flash--;
        if (this.owner.state === 'dying' || this.owner.dead)
            this.remove(false);
    }
    draw() {
        const o = this.owner, charged = o.ai === 'pods' && o.aiT >= 30 && o.aiT < 46 && !((G.t >> 1) & 1);
        drawW(hornetSprites().pod[charged ? 1 : 0], cx(this), cy(this), false, this.flash > 0 ? '#ffffff' : null);
    }
}
class Hornet extends Boss {
    constructor(x) {
        super(x, 24, 28, SCREEN_TEXT.bosses.hornet);
        setBossWeaknesses(this, 'hornet');
        this.S = hornetSprites();
        this.initialIdle = true;
        this.warningT = 0;
        this.attack = '';
        this.aimA = 0;
        this.stance = 'hover';
        this.pods = [];
        this.second = false;
        this.tx = 0;
        this.arrived = false;
    }
    stanceY() { return ROOM().floor - (this.stance === 'hover' ? 64 : 14); }
    glide(speed = 3) {
        const R = ROOM(), dy = this.stanceY() - cy(this);
        this.y += Math.abs(dy) <= speed ? dy : sign(dy) * speed;
        this.x = clamp(this.x, R.l, R.r - this.w);
    }
    physics() { this.glide(); }
    // At equal x the current facing is kept.
    facePlayer() { const d = sign(cx(G.player) - cx(this)); if (d)
        this.face = d; }
    enter() {
        const target = this.stanceY(), dy = target - cy(this);
        this.y += clamp(dy * 0.1, 0.8, 5);
        if (dy <= 1) {
            this.y = target - this.h / 2;
            this.state = 'pose';
            this.aiT = 0;
            SFX('stomp');
            G.shake = 4;
        }
    }
    onDie() { this.clearPods(); this.stance = 'ground'; this.vx = 0; }
    update() { const dying = this.state === 'dying'; super.update(); if (dying)
        this.glide(); }
    clearPods() { for (const p of this.pods)
        p.remove(false); this.pods = []; }
    // A weakness hit cancels the attack in progress and its owned pods (needles and pod shots already launched keep their bounded
    // lifetime), then resumes recovery; a diving body drops to the floor.
    onWeak() {
        this.stun = 30;
        this.initialIdle = false;
        this.clearPods();
        if (this.ai === 'dive')
            this.stance = 'ground';
        this.recover();
    }
    recover() { this.vx = 0; this.warningT = 0; this.attack = ''; this.second = false; this.arrived = false; this.clearPods(); this.setAI('idle'); }
    idleLength() { return this.initialIdle ? 50 : this.hp < 14 ? 24 : 36; }
    aimAngle() { return Math.atan2(cy(G.player) - cy(this), cx(G.player) - cx(this)); }
    needle(a, vx = Math.cos(a) * 2.8, vy = Math.sin(a) * 2.8) {
        G.eshots.push(new EShot('needle', cx(this), cy(this), vx, vy, { w: 8, h: 8, dmg: 3, life: 75, upd: hornetNeedleUpdate, drw: drawHornetNeedle }));
    }
    fan() { for (const d of [-1, 0, 1])
        this.needle(this.aimA + d * (25 * Math.PI / 180)); SFX('spark'); }
    podSites() { const o = ROOM().l - 16; return [o + 64, o + 192]; }
    spawnPods() {
        const y = ROOM().floor - 72;
        for (const x of this.podSites()) {
            const p = new HornetPod(this, x, y);
            G.ents.push(p);
            this.pods.push(p);
        }
        SFX('hive');
    }
    firePods() {
        for (const p of this.pods) {
            if (p.dead)
                continue;
            G.eshots.push(new EShot('seed', cx(p), cy(p), 0, 2.4, { w: 8, h: 8, dmg: 3, life: 60, upd: hornetSeedUpdate, drw: drawHornetNeedle }));
        }
        SFX('eshot');
    }
    chooseAttack() {
        const R = ROOM();
        this.attack = nextBossAttack(this, ['fan', 'dive', 'pods']);
        this.initialIdle = false;
        this.warningT = 0;
        this.arrived = false;
        this.second = false;
        this.stance = 'hover';
        this.facePlayer();
        if (this.attack === 'dive')
            this.tx = clamp(cx(G.player), R.l + 12, R.r - 12); // captured now: the marker never tracks Giga
        this.setAI('warning');
        SFX('gustwarn');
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
                } // the last update (tick 30) is the captured aim
                else if (this.attack === 'dive')
                    this.face = sign(this.tx - cx(this)) || this.face;
                else
                    this.facePlayer();
                if (++this.warningT === 30)
                    this.setAI(this.attack);
                return;
            case 'fan':
                this.glide();
                this.facePlayer();
                if (this.aiT === 0) {
                    this.second = this.hp < 14;
                    this.fan();
                }
                if (this.second && this.aiT === 15) {
                    this.needle(this.aimA);
                    SFX('spark');
                } // delayed centre needle on the captured aim
                if (++this.aiT >= 45)
                    this.recover();
                return;
            case 'dive':
                if (this.aiT === 0)
                    SFX('dash');
                if (!this.arrived) {
                    const ty = R.floor - 14, dx = this.tx - cx(this), dy = ty - cy(this), d = Math.hypot(dx, dy);
                    if (dx)
                        this.face = sign(dx);
                    if (d <= 3.2) {
                        this.x = this.tx - this.w / 2;
                        this.y = ty - this.h / 2;
                        this.arrived = true;
                        this.stance = 'ground';
                        SFX('stomp');
                        G.shake = Math.max(G.shake, 4);
                    }
                    else {
                        this.x += dx / d * 3.2;
                        this.y += dy / d * 3.2;
                    }
                    this.x = clamp(this.x, R.l, R.r - this.w);
                }
                if (++this.aiT >= 72) {
                    this.stance = 'ground';
                    this.recover();
                }
                return;
            case 'pods':
                this.glide();
                this.facePlayer();
                if (this.aiT === 0)
                    this.spawnPods();
                if (this.aiT === 45)
                    this.firePods();
                if (++this.aiT >= 90)
                    this.recover();
                return;
        }
    }
    currentSprite() {
        const S = this.S, flap = (this.t >> 2) & 1 ? S.hover1 : S.hover0;
        if (this.state === 'enter')
            return S.entry;
        if (this.state === 'dying')
            return S.death;
        if (this.stun > 0)
            return S.stun;
        if (this.state !== 'fight')
            return flap;
        switch (this.ai) {
            case 'warning': return this.attack === 'fan' ? S.warnFan : this.attack === 'dive' ? S.warnDive : S.warnPods;
            case 'fan': return this.aiT < 12 || (this.second && this.aiT >= 8 && this.aiT < 15) ? S.warnFan : S.fanFire; // a visible pulse before the delayed needle
            case 'dive': return this.arrived ? S.ground : S.dive;
            case 'pods': return S.pods;
        }
        return this.stance === 'ground' ? S.ground : flap;
    }
    draw() {
        const live = this.state === 'fight' && this.stun === 0, warn = live && this.ai === 'warning', blink = (G.t >> 1) & 1;
        if (warn && this.attack === 'fan' && this.warningT > 6)
            this.drawFanLanes(blink);
        if (live && this.ai === 'fan' && this.second && this.aiT >= 8 && this.aiT < 15)
            this.drawFanLanes(blink, [0]);
        if (live && this.attack === 'dive' && (warn || (this.ai === 'dive' && !this.arrived)))
            this.drawDiveMarker(blink);
        if (live && this.attack === 'pods' && (warn || (this.ai === 'pods' && this.aiT <= 45)))
            this.drawPodLanes(blink, warn);
        drawW(this.currentSprite(), cx(this), this.y + this.h + 1, this.face < 0, this.fl());
    }
    // Needle-fan wake: pollen motes stream outward along both edges of the 8 px strip each needle flies (3-pixel streaks, bright head),
    // a tracer runs down the centre line and a glint marks the lane mouth. Motion carries the direction without colour; the lanes read
    // this.aimA, so they follow Giga until the aim locks.
    drawFanLanes(blink, which = [-1, 0, 1]) {
        const R = ROOM(), x0 = cx(this), y0 = cy(this);
        for (const d of which) {
            const a = this.aimA + d * (25 * Math.PI / 180), ux = Math.cos(a), uy = Math.sin(a);
            let len = 20; // the strip ends at the first 4 px step outside the arena, at most 220 px out
            while (len < 220) {
                const x = x0 + ux * len, y = y0 + uy * len;
                if (x < R.l || x > R.r || y < R.top || y > R.floor)
                    break;
                len += 4;
            }
            const span = len - 20;
            if (span >= 8) {
                for (let k = 0; k < 20; k++) {
                    const e = k & 1 ? 4 : -4, r = 20 + Math.floor(G.t * 3 + (k >> 1) * span / 10 + (k & 1) * span / 20 + (d + 1) * 7) % span;
                    for (let i = 0; i < 3; i++) {
                        const q = r - i * 2;
                        if (q < 20)
                            break;
                        ctx.fillStyle = i === 0 ? (blink ? '#ffffff' : '#e4f59c') : i === 1 ? '#a4d64c' : '#408e38';
                        ctx.fillRect(Math.round(x0 + ux * q - uy * e - G.camx), Math.round(y0 + uy * q + ux * e - G.camy), 1, 1);
                    }
                }
                const tr = 20 + (G.t * 6 + (d + 1) * 23) % span;
                for (let i = 0; i < 6; i++) {
                    const q = tr - i;
                    if (q < 20)
                        break;
                    ctx.fillStyle = i < 2 ? '#ffffff' : i < 4 ? '#e4f59c' : '#a4d64c';
                    ctx.fillRect(Math.round(x0 + ux * q - G.camx), Math.round(y0 + uy * q - G.camy), 1, 1);
                }
            }
            ctx.fillStyle = blink ? '#ffffff' : '#ffc84a';
            ctx.fillRect(Math.round(x0 + ux * 16 - G.camx) - 1, Math.round(y0 + uy * 16 - G.camy) - 1, 2, 2);
        }
    }
    // The dive target: a landing shadow that grows to the body's width over the warning, the floor brackets round it, and amber chevrons
    // streaming from the body to the landing point (arrowheads point at the target).
    drawDiveMarker(blink) {
        const R = ROOM(), x = Math.round(this.tx - G.camx), fy = Math.round(R.floor - G.camy);
        const hw = this.ai === 'warning' ? 4 + ((this.warningT * 8 / 30) | 0) : 12;
        ctx.fillStyle = '#052b30';
        ctx.fillRect(x - hw, fy, hw * 2, 2);
        ctx.fillRect(x - hw + 3, fy - 1, hw * 2 - 6, 1);
        ctx.fillStyle = blink ? '#ffffff' : '#ffc84a';
        ctx.fillRect(x - 13, fy - 2, 4, 2);
        ctx.fillRect(x + 9, fy - 2, 4, 2);
        ctx.fillRect(x - 13, fy - 8, 1, 6);
        ctx.fillRect(x + 12, fy - 8, 1, 6);
        const x0 = cx(this), y0 = cy(this), dx = this.tx - x0, dy = R.floor - 14 - y0, L = Math.hypot(dx, dy), span = L - 14;
        if (span < 6)
            return;
        const ux = dx / L, uy = dy / L;
        for (let k = 0; k < 4; k++) {
            const s = 14 + Math.floor(G.t * 2 + k * span / 4) % span, tx = x0 + ux * s, ty = y0 + uy * s;
            ctx.fillStyle = blink ? '#ffffff' : '#ffe9a0';
            ctx.fillRect(Math.round(tx - G.camx) - 1, Math.round(ty - G.camy) - 1, 2, 2);
            ctx.fillStyle = '#ffc84a';
            for (const sd of [-1, 1]) {
                const bx = (-ux - uy * sd) * Math.SQRT1_2, by = (-uy + ux * sd) * Math.SQRT1_2;
                for (let j = 2; j <= 5; j++)
                    ctx.fillRect(Math.round(tx + bx * j - G.camx), Math.round(ty + by * j - G.camy), 1, 1);
            }
        }
    }
    // The two pod columns: spores fall down each 8 px lane from the pod site to the floor bracket. While warning, four pips orbit
    // the site and close in as the pod forms; from pods tick 30 (the charged pod frame) the spores fall faster and turn amber. A
    // column whose pod was shot is no longer drawn, because firePods() skips dead pods.
    drawPodLanes(blink, warn) {
        const R = ROOM(), sites = this.podSites(), hot = !warn && this.aiT >= 30, sp = hot ? 3 : 2, top = R.floor - 72, fy = Math.round(R.floor - G.camy);
        for (let i = 0; i < sites.length; i++) {
            if (!warn) {
                const p = this.pods[i];
                if (!p || p.dead)
                    continue;
            }
            const px = sites[i];
            for (let k = 0; k < 8; k++) {
                const x = Math.round(px - 4 + ((k * 3 + i * 5) % 8) - G.camx), y = Math.round(top + 8 + ((G.t * sp + k * 8) % 62) - G.camy);
                ctx.fillStyle = hot ? '#e0902e' : '#408e38';
                ctx.fillRect(x, y - 2, 1, 2);
                ctx.fillStyle = blink ? '#ffffff' : hot ? '#ffc84a' : '#e4f59c';
                ctx.fillRect(x, y, 1, 2);
            }
            const bx = Math.round(px - 6 - G.camx);
            ctx.fillStyle = blink ? '#ffffff' : '#ffc84a';
            ctx.fillRect(bx, fy - 2, 3, 2);
            ctx.fillRect(bx + 9, fy - 2, 3, 2);
            if (warn) {
                const r = Math.max(2, 9 - (this.warningT >> 2)), a0 = G.t * 0.2;
                ctx.fillStyle = blink ? '#ffffff' : '#e4f59c';
                for (let j = 0; j < 4; j++) {
                    const a = a0 + j * Math.PI / 2;
                    ctx.fillRect(Math.round(px + Math.cos(a) * r - G.camx) - 1, Math.round(top + Math.sin(a) * r - G.camy) - 1, 2, 2);
                }
            }
        }
    }
}
