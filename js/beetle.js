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
class Beetle extends Boss {
    constructor(x) {
        super(x, 30, 26, 'GRAVITON BEETLE');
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
        this.slowX = null;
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
    clearField() { this.slowX = null; this.patchX = 0; }
    recover(rest = 0) { this.vx = 0; this.warningT = 0; this.attack = ''; this.restOverride = rest; this.third = false; this.clearField(); this.setAI('idle'); }
    restLength() { return this.initialIdle ? 50 : this.restOverride || (this.hp < 14 ? 24 : 36); }
    aimAngle() { return Math.atan2(cy(G.player) - cy(this), cx(G.player) - cx(this)); }
    // The patch halves Nova's commanded horizontal movement inside its circle. Bosses update before Nova, so the half is taken back at
    // the start of the next tick from that tick's displacement (it is resolved against walls); vertical movement is never touched.
    update() {
        this.settleSlow();
        const slowing = this.state === 'fight' && this.stun === 0 && this.ai === 'patch';
        super.update();
        this.markSlow(slowing);
    }
    markSlow(live) {
        const P = G.player;
        this.slowX = live && P.state === 'normal' && Math.abs(cx(P) - this.patchX) <= BEETLE_PATCH_R ? P.x : null;
    }
    settleSlow() {
        const P = G.player, x0 = this.slowX;
        this.slowX = null;
        if (x0 === null || P.state !== 'normal' || P.platformRiddenThisTick)
            return;
        moveX(P, (x0 - P.x) / 2);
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
            this.patchX = clamp(cx(G.player), R.l + BEETLE_PATCH_R, R.r - BEETLE_PATCH_R); // captured now: the circle never tracks Nova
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
                } // the lane follows Nova until a launch captures it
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
    // The 8 ticks before a later launch: the antenna pulses and the lane follows Nova until that launch captures its own aim.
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
    // The roll lane is the body's swept rectangle from the Beetle to where 70 ticks of rolling (or the wall) end.
    drawRollLane(blink) {
        const R = ROOM(), top = Math.round(R.floor - this.h - G.camy), bot = top + this.h - 1;
        const a = this.dir > 0 ? this.x + this.w : Math.max(R.l, this.x - 210), b = this.dir > 0 ? Math.min(R.r, this.x + this.w + 210) : this.x;
        ctx.fillStyle = blink ? '#ffffff' : '#ffd25a';
        for (let x = Math.round(a); x < b; x += 6) {
            ctx.fillRect(Math.round(x - G.camx), top, 3, 1);
            ctx.fillRect(Math.round(x - G.camx), bot, 3, 1);
        }
        ctx.fillStyle = blink ? '#ffd25a' : '#ffffff';
        const mid = Math.round((top + bot) / 2);
        for (let x = Math.round(a) + 12; x < b - 6; x += 24) {
            const px = Math.round(x - G.camx);
            for (let k = 0; k < 3; k++) {
                ctx.fillRect(px - this.dir * k, mid - 2 + k, 1, 1);
                ctx.fillRect(px - this.dir * k, mid + 2 - k, 1, 1);
            }
        }
    }
    // Dotted lane of the chip about to launch (the 8 px strip it flies); it follows Nova until the launch captures the aim.
    drawBoltLane(blink) {
        const R = ROOM(), a = this.aimA;
        ctx.fillStyle = blink ? '#ffffff' : '#ff8ad8';
        for (let d = 14; d < 174; d += 4) {
            const x = cx(this) + Math.cos(a) * d, y = cy(this) + Math.sin(a) * d;
            if (x < R.l || x > R.r || y < R.top || y > R.floor)
                break;
            for (const e of [-4, 4])
                ctx.fillRect(Math.round(x - Math.sin(a) * e - G.camx), Math.round(y + Math.cos(a) * e - G.camy), 1, 1);
        }
    }
    // The two coins of the patch fly along this 8 px strip, 120 px at most, from the body in the locked direction.
    drawShotLane(blink) {
        const R = ROOM(), y = Math.round(cy(this) - G.camy);
        const a = this.dir > 0 ? this.x + this.w : Math.max(R.l, cx(this) - 120), b = this.dir > 0 ? Math.min(R.r, cx(this) + 120) : this.x;
        ctx.fillStyle = blink ? '#ffffff' : '#62e6f4';
        for (let x = Math.round(a); x < b; x += 4) {
            ctx.fillRect(Math.round(x - G.camx), y - 4, 1, 1);
            ctx.fillRect(Math.round(x - G.camx), y + 3, 1, 1);
        }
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
