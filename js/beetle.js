'use strict';
// ===== GRAVITON BEETLE : gravity stage (JACKPOT ORBIT; docs/plans/campaign-redesign/stages/09-orbital-array.md encounter) =====
// 30x26 floor-supported body (centre floor - 13: y387 for bossRoomY 224), contact damage 4, 28 HP. Every height reads ROOM(). A shuffled
// shell roll / orbit bolts / gravity patch bag; each attack warns for 30 ticks at every health, the exposed recovery is 36 ticks (24 below
// 14 HP) and 48 after the roll. Quake Driver and Tidal Burst are equal weaknesses (the Boss base deals 4 and a 30-tick stun); the shell
// guards both only while it rolls. Art is in beetle-art.ts. Reward: Gravity Anchor (generic clear path).
const BEETLE_PATCH_R = 40;
// Bolt and patch shots are thrown chips: they ignore ordinary terrain and end at the arena bounds (or their life).
function beetleShotUpdate(s) {
    s.x += s.vx;
    s.y += s.vy;
    const R = ROOM();
    if (cx(s) < R.l || cx(s) > R.r || cy(s) < R.top || cy(s) > R.floor) {
        s.dead = true;
        spawnFx('hit', clamp(cx(s), R.l, R.r), clamp(cy(s), R.top, R.floor));
    }
}
function drawBeetleShot(s) { const B = beetleSprites(); drawW((s.kind === 'coin' ? B.coin : B.chip)[(s.t >> 2) & 3], cx(s), cy(s)); }
// Telegraph glyphs, drawn in screen pixels. A hollow 8x8 casino-chip outline with a 2x2 inlay, top-left at (px, py): the exact size of
// the chip shot, so a stream of them covers the 8 px strip it flies.
function beetleChipRing(px, py, rim, pip) {
    ctx.fillStyle = rim;
    ctx.fillRect(px + 2, py, 4, 1);
    ctx.fillRect(px + 2, py + 7, 4, 1);
    ctx.fillRect(px, py + 2, 1, 4);
    ctx.fillRect(px + 7, py + 2, 1, 4);
    ctx.fillRect(px + 1, py + 1, 1, 1);
    ctx.fillRect(px + 6, py + 1, 1, 1);
    ctx.fillRect(px + 1, py + 6, 1, 1);
    ctx.fillRect(px + 6, py + 6, 1, 1);
    ctx.fillStyle = pip;
    ctx.fillRect(px + 3, py + 3, 2, 2);
}
// A spinning coin outline 8 px tall on rows top..top+7 around column mx: face-on (half 4, with an inlay), tilted (half 3) or edge-on
// (half 1, a solid 2 px bar).
const BEETLE_COIN_SPIN = [4, 3, 1, 3];
function beetleCoinRing(mx, top, half, rim, pip) {
    ctx.fillStyle = rim;
    if (half < 2) {
        ctx.fillRect(mx - 1, top, 2, 8);
        return;
    }
    const l = mx - half, w = half * 2;
    ctx.fillRect(l + 1, top, w - 2, 1);
    ctx.fillRect(l + 1, top + 7, w - 2, 1);
    ctx.fillRect(l, top + 1, 1, 6);
    ctx.fillRect(l + w - 1, top + 1, 1, 6);
    if (half > 3) {
        ctx.fillStyle = pip;
        ctx.fillRect(mx - 1, top + 3, 2, 2);
    }
}
class Beetle extends Boss {
    constructor(x) {
        super(x, 30, 26, SCREEN_TEXT.bosses.beetle);
        setBossWeaknesses(this, 'beetle');
        this.S = beetleSprites();
        this.initialIdle = true;
        this.warningT = 0;
        this.attack = '';
        this.dir = -1;
        this.aimA = 0;
        this.patchX = 0;
        this.restOverride = 0;
        this.third = false;
        this.slowX = new Map();
        const R = ROOM();
        this.x = clamp(this.x, R.l, R.r - this.w);
    }
    // At equal x the current facing (and therefore a locked direction) is kept.
    facePlayer() { const d = sign(cx(G.player) - cx(this)); if (d)
        this.face = d; }
    // Guard comes first in Boss.hurt: the shell turns every hit away only while the body is actually rolling.
    guard() { return this.ai === 'roll'; }
    // A weakness hit cancels the attack in progress and the patch (chips already thrown keep their bounded life), then resumes recovery.
    onWeak() { this.stun = 30; this.initialIdle = false; this.recover(); }
    onDie() { this.clearField(); this.attack = ''; this.vx = 0; }
    clearField() { this.slowX.clear(); this.patchX = 0; }
    recover(rest = 0) { this.vx = 0; this.warningT = 0; this.attack = ''; this.restOverride = rest; this.third = false; this.clearField(); this.setAI('idle'); }
    restLength() { return this.initialIdle ? 50 : this.restOverride || (this.hp < 14 ? 24 : 36); }
    aimAngle() { return Math.atan2(cy(G.player) - cy(this), cx(G.player) - cx(this)); }
    // The patch halves Giga's commanded horizontal movement inside its circle. Bosses update before Giga, so the half is taken back at
    // the start of the next tick from that tick's displacement (it is resolved against walls); vertical movement is never touched.
    update() {
        this.settleSlow();
        const slowing = this.state === 'fight' && this.stun === 0 && this.ai === 'patch';
        super.update();
        this.markSlow(slowing);
    }
    markSlow(live) {
        this.slowX.clear();
        if (live)
            for (const P of players())
                if (P.state === 'normal' && Math.abs(cx(P) - this.patchX) <= BEETLE_PATCH_R)
                    this.slowX.set(P, P.x);
    }
    settleSlow() {
        for (const [P, x0] of this.slowX)
            if (P.state === 'normal' && !P.platformRiddenThisTick)
                moveX(P, (x0 - P.x) / 2);
        this.slowX.clear();
    }
    chooseAttack() {
        const R = ROOM();
        this.attack = nextBossAttack(this, ['roll', 'bolts', 'patch']);
        this.initialIdle = false;
        this.warningT = 0;
        this.third = false;
        this.facePlayer();
        this.dir = this.face; // the roll and the patch shots keep the direction locked now
        if (this.attack === 'patch')
            this.patchX = clamp(cx(G.player), R.l + BEETLE_PATCH_R, R.r - BEETLE_PATCH_R); // captured now: the circle never tracks Giga
        this.setAI('warning');
        SFX(this.attack === 'roll' ? 'gustwarn' : this.attack === 'bolts' ? 'arcwarn' : 'rumble');
    }
    fight() {
        switch (this.ai) {
            case 'idle':
                this.vx = 0;
                this.facePlayer();
                this.physics();
                if (++this.aiT >= this.restLength())
                    this.chooseAttack();
                return;
            case 'warning':
                this.vx = 0;
                this.physics();
                if (this.attack === 'bolts') {
                    this.facePlayer();
                    this.aimA = this.aimAngle();
                } // the lane follows Giga until a launch captures it
                else
                    this.face = this.dir;
                if (++this.warningT === 30)
                    this.setAI(this.attack);
                return;
            case 'roll':
                this.fightRoll();
                return;
            case 'bolts':
                this.fightBolts();
                return;
            case 'patch':
                this.fightPatch();
                return;
        }
    }
    // Shell roll: 70 active ticks at 3 px/tick in the locked direction, or until a bound; the 48-tick exposed recovery is the same at every HP.
    fightRoll() {
        const R = ROOM();
        if (this.aiT === 0)
            SFX('dash');
        this.face = this.dir;
        this.vx = this.dir * 3;
        this.physics();
        this.x = clamp(this.x, R.l, R.r - this.w);
        if (this.hitWall || this.atWall()) {
            SFX('stomp');
            G.shake = Math.max(G.shake, 4);
            this.recover(48);
            return;
        }
        if (++this.aiT >= 70)
            this.recover(48);
    }
    // Ticks (active clock) at which a bolt launches; below 14 HP, fixed when the attack starts, a third one is added.
    boltTicks() { return this.third ? [0, 20, 40] : [0, 20]; }
    // The 8 ticks before a later launch: the antenna pulses and the lane follows Giga until that launch captures its own aim.
    pulsing() { return this.ai === 'bolts' && this.boltTicks().some(s => s > 0 && this.aiT >= s - 8 && this.aiT < s); }
    fightBolts() {
        this.vx = 0;
        this.physics();
        this.facePlayer();
        if (this.aiT === 0)
            this.third = this.hp < 14;
        if (this.pulsing())
            this.aimA = this.aimAngle();
        if (this.boltTicks().includes(this.aiT))
            this.launchBolt();
        if (++this.aiT >= 60)
            this.recover();
    }
    launchBolt() {
        this.aimA = this.aimAngle(); // every launch captures its own aim
        G.eshots.push(new EShot('chip', cx(this), cy(this), Math.cos(this.aimA) * 2.3, Math.sin(this.aimA) * 2.3, { w: 8, h: 8, dmg: 3, life: 75, upd: beetleShotUpdate, drw: drawBeetleShot }));
        SFX('eshot');
    }
    // Gravity patch: 60 active ticks; two horizontal speed-2 shots at 15 and 35 along the direction locked at the warning start.
    fightPatch() {
        this.vx = 0;
        this.physics();
        this.face = this.dir;
        if (this.aiT === 0)
            SFX('gravity');
        if (this.aiT === 15 || this.aiT === 35) {
            G.eshots.push(new EShot('coin', cx(this), cy(this), this.dir * 2, 0, { w: 8, h: 8, dmg: 3, life: 60, upd: beetleShotUpdate, drw: drawBeetleShot }));
            SFX('eshot');
        }
        if (++this.aiT >= 60)
            this.recover();
    }
    currentSprite() {
        const S = this.S;
        if (this.state === 'enter')
            return S.entry;
        if (this.state === 'dying')
            return S.death;
        if (this.stun > 0)
            return S.stun;
        if (this.state !== 'fight')
            return S.idle0;
        switch (this.ai) {
            case 'warning': return this.attack === 'roll' ? S.warnRoll : this.attack === 'bolts' ? S.warnBolts : S.patch;
            case 'roll': return (this.aiT >> 1) & 1 ? S.roll1 : S.roll0;
            case 'bolts': return this.pulsing() ? S.warnBolts : this.boltTicks().some(s => this.aiT >= s && this.aiT < s + 8) ? S.bolt : S.idle0;
            case 'patch': return S.patch;
        }
        return this.restOverride ? S.rest : (this.t >> 5) & 1 ? S.idle1 : S.idle0;
    }
    draw() {
        const live = this.state === 'fight' && this.stun === 0, warn = live && this.ai === 'warning', blink = (G.t >> 1) & 1;
        if (live && this.attack === 'patch' && (warn || this.ai === 'patch'))
            this.drawPatch(!warn, blink);
        if (warn && this.attack === 'roll')
            this.drawRollLane(blink);
        if (warn && this.attack === 'patch')
            this.drawShotLane(blink);
        if (live && this.attack === 'bolts' && ((warn && this.warningT > 6) || this.pulsing()))
            this.drawBoltLane(blink);
        drawW(this.currentSprite(), cx(this), this.y + this.h + 1, this.face < 0, this.fl());
    }
    // Shell-roll tell over the swept rectangle from the body to where 70 ticks of rolling (or the wall) end, body-high on the floor:
    // a marquee light chaser on the lane floor runs toward the roll, phantom wheels (the roll sprite and two afterimages) race the route
    // twice, and a body-high bulb post with a magenta cap lamp stands where the roll stops.
    drawRollLane(blink) {
        const R = ROOM(), { Au, Mg } = BEETLE_RAMPS, d = this.dir, fy = Math.round(R.floor - G.camy), top = fy - this.h;
        const a = d > 0 ? this.x + this.w : Math.max(R.l, this.x - 210), b = d > 0 ? Math.min(R.r, this.x + this.w + 210) : this.x;
        // marquee light chaser: a 2x2 bulb every 6 px on the lane floor. One bulb in four is white-hot with a gold bulb trailing it and the
        // rest sit dark magenta; the lit pair steps one bulb toward the roll every 3 ticks.
        const step = Math.floor(G.t / 3), tail = d > 0 ? 3 : 1;
        for (let i = 0, x = Math.round(a) + 2; x + 2 <= b; i++, x += 6) {
            const sx = Math.round(x - G.camx), m = ((i - d * step) % 4 + 4) % 4;
            ctx.fillStyle = m === 0 ? Au[4] : m === tail ? Au[3] : Mg[1];
            ctx.fillRect(sx, fy - 2, 2, 2);
            ctx.fillStyle = m === 0 ? '#ffffff' : m === tail ? Au[4] : Mg[2];
            ctx.fillRect(sx, fy - 2, 1, 1);
            if (m === 0) {
                ctx.fillStyle = Au[2];
                ctx.fillRect(sx - 1, fy - 3, 4, 1);
                ctx.fillRect(sx - 1, fy - 2, 1, 2);
                ctx.fillRect(sx + 2, fy - 2, 1, 2);
            }
        }
        // phantom wheels from the body to the stop, 15 ticks a pass: the roll sprite at 55% with two afterimages at 30% and 15%
        const c0 = cx(this), c1 = d > 0 ? b - this.w / 2 : a + this.w / 2, p = (this.warningT % 15 + 1) / 15;
        for (let k = 2; k >= 0; k--) {
            const q = p - k * 0.12;
            if (q <= 0)
                continue;
            ctx.globalAlpha = k === 0 ? 0.55 : k === 1 ? 0.3 : 0.15;
            drawW(((this.warningT + k) >> 1) & 1 ? this.S.roll1 : this.S.roll0, Math.round(c0 + (c1 - c0) * q), R.floor + 1, d < 0);
        }
        ctx.globalAlpha = 1;
        // stop post: a 2 px brass rail as tall as the body with five bulbs lit alternately and a cap lamp on the lane's top row
        const px = Math.round((d > 0 ? b - 2 : a) - G.camx), alt = (G.t >> 2) & 1;
        ctx.fillStyle = Au[1];
        ctx.fillRect(px, top, 2, this.h);
        for (let j = 0; j < 5; j++) {
            ctx.fillStyle = (j + alt) & 1 ? Au[4] : Au[0];
            ctx.fillRect(px, top + 4 + j * 5, 2, 2);
        }
        ctx.fillStyle = blink ? '#ffffff' : Mg[2];
        ctx.fillRect(px - 1, top, 4, 2);
    }
    // Orbit-bolt tell along the aim (the 8 px strip the chip flies, 174 px or to the arena bound): hollow chip outlines the size of the
    // shot stream out of the Beetle at 2 px/tick (the chip flies 2.3) and a corner bracket marks where the strip ends. It follows Giga
    // until a launch captures the aim; in the 8 ticks before a launch the outlines flash white.
    drawBoltLane(blink) {
        const R = ROOM(), { Mg } = BEETLE_RAMPS, a = this.aimA, ca = Math.cos(a), sa = Math.sin(a), x0 = cx(this), y0 = cy(this);
        let end = 174;
        if (ca > 0)
            end = Math.min(end, (R.r - x0) / ca);
        else if (ca < 0)
            end = Math.min(end, (R.l - x0) / ca);
        if (sa > 0)
            end = Math.min(end, (R.floor - y0) / sa);
        else if (sa < 0)
            end = Math.min(end, (R.top - y0) / sa);
        const hot = this.ai === 'bolts' || this.warningT >= 22, rim = hot ? (blink ? '#ffffff' : Mg[3]) : Mg[2], pip = hot ? '#ffffff' : Mg[4];
        for (let s = 14 + (G.t * 2) % 16; s < end - 2; s += 16)
            beetleChipRing(Math.round(x0 + ca * s - G.camx) - 4, Math.round(y0 + sa * s - G.camy) - 4, rim, pip);
        const ex = Math.round(x0 + ca * end - G.camx), ey = Math.round(y0 + sa * end - G.camy), l = ex - 6, r = ex + 5, t = ey - 6, bt = ey + 5;
        ctx.fillStyle = blink ? '#ffffff' : Mg[3];
        ctx.fillRect(l, t, 3, 1);
        ctx.fillRect(l, t, 1, 3);
        ctx.fillRect(r - 2, t, 3, 1);
        ctx.fillRect(r, t, 1, 3);
        ctx.fillRect(l, bt, 3, 1);
        ctx.fillRect(l, bt - 2, 1, 3);
        ctx.fillRect(r - 2, bt, 3, 1);
        ctx.fillRect(r, bt - 2, 1, 3);
    }
    // Gravity-patch coin tell along the 8 px strip at body-centre height, 120 px from the centre (or to the bound) in the locked
    // direction: spinning coin outlines roll out at the coins' own 2 px/tick and a coin-slot glyph marks where the strip ends. The
    // outlines flash white in the last 8 warning ticks.
    drawShotLane(blink) {
        const R = ROOM(), { Au, Cy, Nv } = BEETLE_RAMPS, d = this.dir, top = Math.round(cy(this) - G.camy) - 4;
        const a = d > 0 ? this.x + this.w : Math.max(R.l, cx(this) - 120), b = d > 0 ? Math.min(R.r, cx(this) + 120) : this.x;
        const hot = this.warningT >= 22, rim = hot ? (blink ? '#ffffff' : Cy[3]) : Cy[2], pip = hot ? '#ffffff' : Cy[4];
        for (let s = 4 + (G.t * 2) % 20; s < b - a - 4; s += 20)
            beetleCoinRing(Math.round((d > 0 ? a + s : b - s) - G.camx), top, BEETLE_COIN_SPIN[(s >> 3) & 3], rim, pip);
        const ex = Math.round((d > 0 ? b - 3 : a) - G.camx);
        ctx.fillStyle = Au[1];
        ctx.fillRect(ex, top - 2, 3, 12);
        ctx.fillStyle = Au[3];
        ctx.fillRect(ex, top - 2, 3, 1);
        ctx.fillStyle = hot && blink ? '#ffffff' : Nv[0];
        ctx.fillRect(ex + 1, top, 1, 8);
    }
    // The roulette-wheel circle on the floor (radius 40, centre locked at the warning start): a rim with a ball rattling round it while it
    // warns; while it is active the pockets spin and the hub glows.
    drawPatch(live, blink) {
        const R = ROOM(), ry = 6, spin = G.t * 0.12, x0 = this.patchX;
        for (let dy = -ry; dy < ry; dy++) {
            const k = (dy + 0.5) / ry, half = Math.round(BEETLE_PATCH_R * Math.sqrt(1 - k * k)), y = Math.round(R.floor + dy - G.camy);
            let run = '', start = 0;
            for (let dx = -half; dx <= half; dx++) {
                const col = this.patchColor(dx + 0.5, (dy + 0.5) * (BEETLE_PATCH_R / ry), live, blink, spin);
                if (col !== run) {
                    if (run) {
                        ctx.fillStyle = run;
                        ctx.fillRect(Math.round(x0 - G.camx) + start, y, dx - start, 1);
                    }
                    run = col;
                    start = dx;
                }
            }
            if (run) {
                ctx.fillStyle = run;
                ctx.fillRect(Math.round(x0 - G.camx) + start, y, half + 1 - start, 1);
            }
        }
        const a = G.t * (live ? 0.1 : 0.35), bx = x0 + Math.cos(a) * 37, by = R.floor + Math.sin(a) * 37 * (ry / BEETLE_PATCH_R);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(bx - G.camx) - 1, Math.round(by - G.camy) - 1, 2, 2);
    }
    // One pixel of the wheel at (u, v) from its centre in circle units: gold rim, alternating magenta and navy pockets, gold hub with a cyan core.
    patchColor(u, v, live, blink, spin) {
        const r = Math.hypot(u, v) / BEETLE_PATCH_R;
        if (r > 0.9)
            return (!live && ((Math.atan2(v, u) * 6 / Math.PI + 12) | 0) % 2 === blink) ? '#ff3cb4' : '#f4c43c';
        if (!live)
            return r < 0.12 ? '#8cf4ff' : (r > 0.84 ? '#8a5214' : '#101a3c');
        if (r < 0.1)
            return '#8cf4ff';
        if (r < 0.2)
            return '#f4c43c';
        const pocket = Math.floor((Math.atan2(v, u) + spin) / (Math.PI / 6));
        return pocket & 1 ? '#ec38ac' : '#1d2f62';
    }
}
