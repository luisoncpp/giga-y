'use strict';
// ===== AEGIS WARDEN : citadel ramparts boss (docs/plans/campaign-redesign/stages/10-citadel-ramparts-redesign.md, "Aegis Warden") =====
// 28x40 bulwark knight: 32 HP, contact 4, shots and grilles 3, no elemental weakness. Buster damage follows the shared rule and every
// special weapon deals 2 (dmgMod, as Zenith). A shuffled three-attack bag (shield rush, battery fan, portcullis drop) with no repeat
// across bag boundaries. Warnings are harmless and never shortened. Recovery is 26 ticks (32 after the drop) and 8 shorter below
// 16 HP. Below 16 HP (the pinch) the rush rebounds off the wall once after a short shield-up brace and the fan adds a fourth
// volley. Attack timers count active ticks: the active clock restarts at zero when each warning ends. Every position comes from
// ROOM(). Art is in warden-art.ts.
const WARDEN_OPENING = 50; // rest before the first attack (the masters' opening; not in the spec)
const WARDEN_WARN = { rush: 30, fan: 24, plant: 45 };
const WARDEN_RECOVER = { rush: 26, fan: 26, plant: 32 };
const WARDEN_RUSH_SPEED = 3.8, WARDEN_RUSH_MAX = 70;
const WARDEN_BRACE = 16; // pinch only: shield-up pause at the wall before the rebound rush
const WARDEN_FAN_VOLLEYS = [24, 48, 72], WARDEN_FAN_PINCH = 96, WARDEN_FAN_END = 162; // the pinch adds the fourth volley
const WARDEN_PINCH = 16; // HP below which recovery shortens and the pinch moves start
const WARDEN_RECOIL = 18; // ticks the hurt pose holds after an accepted hit
const WARDEN_DROP = { fall: 8, hold: 20, lift: 8 }; // active ticks; 36 in all
const WARDEN_RAIL = 20; // the grille's rail, the only part that hurts
// Registered native fire pose: muzzle at frame (59,21), foot anchor (32,54), drawn at feet+1.
const WARDEN_MUZZLE = { x: 27, y: 8 };
class Warden extends Boss {
    constructor(x) {
        super(x, 28, 40, SCREEN_TEXT.bosses.warden);
        setBossWeaknesses(this, 'warden');
        this.S = wardenSprites();
        this.maxhp = 32; // the spec's 32 HP; the base class defaults to 28
        this.dmg = 4;
        this.attack = '';
        this.dir = -1;
        this.lanes = [];
        this.shots = [];
        this.grilles = [];
        this.restLen = 0;
        this.rebound = false;
        this.hitAt = -999;
    }
    dmgMod(s, d) { return s.weapon > 0 ? 2 : d; }
    // The shield turns Buster and special shots away only while it is raised for the rush: the warning, the charge and the brace.
    guard() { return this.ai === 'rush' || this.ai === 'brace' || (this.ai === 'warning' && this.attack === 'rush'); }
    // An accepted hit starts the recoil pose (base Boss.hurt keeps the 12-tick hit cooldown).
    hurt(s) {
        const r = super.hurt(s);
        if (r === true)
            this.hitAt = this.t;
        return r;
    }
    pinch() { return this.hp < WARDEN_PINCH; }
    onDie() { this.clearOwned(); this.vx = 0; this.attack = ''; }
    // Movement stays inside the arena bounds (never across the shutter); every call resolves against terrain first.
    physics() { super.physics(); const R = ROOM(); this.x = clamp(this.x, R.l, R.r - this.w); }
    // At equal x the current facing (and therefore a locked direction) is kept.
    facePlayer() { const d = sign(cx(G.player) - cx(this)); if (d)
        this.face = d; }
    chooseAttack() {
        this.attack = nextBossAttack(this, ['rush', 'fan', 'plant']);
        this.facePlayer();
        this.dir = this.face;
        this.rebound = false;
        if (this.attack === 'plant')
            this.lanes = this.dropLanes();
        this.setAI('warning');
        SFX(this.attack === 'rush' ? 'gustwarn' : this.attack === 'fan' ? 'arcwarn' : 'chain');
    }
    // Drop lanes are fixed at the warning start: one 32 px lane centred on Giga and one on her mirror image, both 24 px inside the room.
    dropLanes() {
        const R = ROOM(), c = cx(G.player), m = R.l + R.r - c;
        return [c, m].map(v => clamp(v - 16, R.l + 24, R.r - 24 - 32));
    }
    // Recovery is the only part that shortens below 16 HP; the next attack is drawn as soon as it ends.
    recover() { this.vx = 0; this.restLen = WARDEN_RECOVER[this.attack] - (this.pinch() ? 8 : 0); this.setAI('recover'); }
    fight() {
        switch (this.ai) {
            case 'idle':
                this.vx = 0;
                this.facePlayer();
                this.physics();
                if (++this.aiT >= WARDEN_OPENING)
                    this.chooseAttack();
                return;
            case 'warning':
                this.vx = 0;
                this.physics();
                if (this.attack === 'rush')
                    this.pushGiga(); // the shield vents its gust toward Giga for the whole warning
                if (++this.aiT >= WARDEN_WARN[this.attack])
                    this.setAI(this.attack);
                return;
            case 'rush':
                this.fightRush();
                return;
            case 'brace':
                this.vx = 0;
                this.physics();
                if (++this.aiT >= WARDEN_BRACE) {
                    this.rebound = true;
                    this.setAI('rush');
                }
                return;
            case 'fan':
                this.fightFan();
                return;
            case 'plant':
                this.fightPlant();
                return;
            case 'recover':
                this.vx = 0;
                this.physics();
                if (++this.aiT >= this.restLen)
                    this.chooseAttack();
                return;
        }
    }
    // Rush at 3.8 px/tick until a room wall or 70 active ticks; zero velocity on stop, then recovery with the shield down. In the
    // pinch a rush that reaches a wall braces there (shield still up) and rushes back once.
    fightRush() {
        if (this.aiT === 0)
            SFX('dash');
        this.face = this.dir;
        this.vx = this.dir * WARDEN_RUSH_SPEED;
        this.physics();
        const wall = this.hitWall || this.atWall();
        if (!wall && ++this.aiT < WARDEN_RUSH_MAX)
            return;
        // The brace turns to face the room at once, so its gust tell already points along the rebound.
        if (wall && this.pinch() && !this.rebound) {
            this.vx = 0;
            this.dir = -this.dir;
            this.face = this.dir;
            this.setAI('brace');
            SFX('gustwarn');
            return;
        }
        this.recover();
    }
    // Stationary and vulnerable. Volleys at active 24, 48 and 72 (and 96 in the pinch); surviving bolts are cleaned at 162 before
    // recovery. Each volley re-aims at Giga.
    fightFan() {
        if (this.aiT === WARDEN_FAN_END) {
            this.clearOwned();
            this.recover();
            return;
        }
        this.vx = 0;
        this.physics();
        if (this.fanVolleys().includes(this.aiT))
            this.volley();
        ++this.aiT;
    }
    // Stationary and vulnerable while the grilles fall. The grilles are big: they neither stop nor get intercepted by Cryo.
    fightPlant() {
        this.vx = 0;
        this.physics();
        if (this.aiT === 0)
            this.dropGrilles();
        this.placeGrilles();
        if (++this.aiT >= WARDEN_DROP.fall + WARDEN_DROP.hold + WARDEN_DROP.lift) {
            this.clearOwned();
            this.recover();
        }
    }
    fanVolleys() { return this.pinch() ? [...WARDEN_FAN_VOLLEYS, WARDEN_FAN_PINCH] : WARDEN_FAN_VOLLEYS; }
    // Three aimed bolts per volley: aim and the aim +-0.28 rad, from the cannon, at the speed and life of the spec.
    volley() {
        const P = G.player, mx = cx(this) + this.face * WARDEN_MUZZLE.x, my = this.y + WARDEN_MUZZLE.y;
        const a = Math.atan2(cy(P) - my, cx(P) - mx);
        for (const da of [-0.28, 0, 0.28]) {
            const s = new EShot('bolt', mx, my, Math.cos(a + da) * 2.6, Math.sin(a + da) * 2.6, { w: 8, h: 8, dmg: 3, life: 90, solid: true, drw: drawWardenBolt });
            G.eshots.push(s);
            this.shots.push(s);
        }
        SFX('eshot');
    }
    dropGrilles() {
        const R = ROOM();
        for (const l of this.lanes) {
            const s = new EShot('grille', l + 16, R.top + 10, 0, 0, { w: 32, h: WARDEN_RAIL, dmg: 3, life: 60, big: true, drw: drawWardenGrille });
            G.eshots.push(s);
            this.grilles.push(s);
        }
        SFX('slam');
    }
    placeGrilles() {
        const y = this.grilleY(this.aiT);
        for (const s of this.grilles)
            s.y = y;
        this.pushOutGiga();
    }
    // Rail top at active tick a: falls from the ceiling in 8 ticks, holds on the floor for 20, lifts back to the ceiling in 8.
    grilleY(a) {
        const R = ROOM(), rest = R.floor - WARDEN_RAIL, D = WARDEN_DROP;
        if (a < D.fall)
            return R.top + (rest - R.top) * (a + 1) / D.fall;
        if (a < D.fall + D.hold)
            return rest;
        return rest + (R.top - rest) * Math.min(1, (a - D.fall - D.hold + 1) / D.lift);
    }
    // Strike-zone push-out: on every tick Giga overlaps a grille she is shoved 4 px/tick away from its centre, invulnerable or not.
    pushOutGiga() {
        for (const P of players()) {
            if (P.state !== 'normal' && P.state !== 'hurt')
                continue;
            const hb = { x: P.x + 2, y: P.y + 3, w: P.w - 4, h: P.h - 3 };
            const s = this.grilles.find(g => overlap(hb, g));
            if (s)
                moveX(P, (sign(cx(P) - cx(s)) || 1) * 4);
        }
    }
    // The gust is Raptor's push: 1.0 px/tick grounded, 1.4 airborne, resolved against terrain; an air dash ignores it.
    pushGiga() {
        for (const P of players())
            if (P.state === 'normal' && P.airDashT <= 0)
                moveWorldForce(P, this.dir * (P.onGround ? FORCE_GROUND : FORCE_AIR));
    }
    clearOwned() {
        for (const s of this.shots)
            s.dead = true;
        for (const s of this.grilles)
            s.dead = true;
        this.shots = [];
        this.grilles = [];
    }
    currentSprite() {
        const S = this.S;
        if (this.state === 'dying')
            return S.hurt;
        if (this.state !== 'fight')
            return S.idle;
        // Telegraph poses (warnings, the brace) win over the recoil so a hit never hides the next attack's tell.
        if (this.ai === 'warning')
            return this.attack === 'rush' ? S.raise : this.attack === 'fan' ? S.fire : S.plant;
        if (this.ai === 'brace')
            return S.raise;
        if (this.t - this.hitAt < WARDEN_RECOIL)
            return S.hurt; // the recoil pose holds for 18 ticks after an accepted hit
        switch (this.ai) {
            case 'rush': return S.rush;
            case 'fan': return S.fire;
            case 'plant': return S.plant;
            case 'recover': return this.attack === 'plant' ? S.plant : S.idle;
        }
        return S.idle;
    }
    draw() {
        const warn = this.state === 'fight' && this.ai === 'warning';
        const mx = cx(this) + this.face * WARDEN_MUZZLE.x, my = this.y + WARDEN_MUZZLE.y;
        if ((warn && this.attack === 'rush') || (this.state === 'fight' && this.ai === 'brace'))
            this.drawGust();
        if (warn && this.attack === 'fan')
            this.drawCharge(mx, my);
        if (warn && this.attack === 'plant')
            this.drawDropTell();
        drawW(this.currentSprite(), cx(this), this.y + this.h + 1, this.face < 0, this.fl());
        if (this.state === 'fight' && this.ai === 'fan' && this.fanVolleys().some(v => this.aiT >= v && this.aiT < v + 4)) {
            ctx.fillStyle = '#fff4c0';
            ctx.fillRect(Math.round(mx - 3 - G.camx), Math.round(my - 3 - G.camy), 6, 6);
        }
    }
    // Gust streaks leave the shield toward Giga through the warning: sparse and slow, the same streak shape as the Raptor's gust.
    drawGust() {
        const R = ROOM(), ox = cx(this) + this.dir * 13, span = this.dir > 0 ? R.r - ox : ox - R.l, t = this.aiT;
        ctx.fillStyle = (G.t >> 2) & 1 ? '#9cffc4' : '#ffffff';
        for (let i = 0; i < 6; i++) {
            const row = R.top + 12 + ((i * 37) % (R.floor - R.top - 24)), len = 8 + (i % 3) * 4;
            const travel = Math.floor(t * 1.5 + i * 61) % Math.max(1, span - len);
            const x = this.dir > 0 ? ox + travel : ox - travel - len;
            ctx.fillRect(Math.round(x - G.camx), Math.round(row - G.camy), len, 1);
        }
    }
    // Four pips close in on the muzzle over the 24-tick charge and the ring blinks, so the telegraph reads by motion as well as glow.
    drawCharge(mx, my) {
        const r = Math.max(2, 12 - this.aiT / 2);
        ctx.fillStyle = (G.t >> 1) & 1 ? '#ffffff' : '#9cffc4';
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
            ctx.fillRect(Math.round(mx + ox * r - G.camx) - 1, Math.round(my + oy * r - G.camy) - 1, 2, 2);
    }
    // Crusher tell: the ceiling winch with its lamp blinking, a floor shadow with footprint brackets and dust falling down each lane.
    drawDropTell() {
        const R = ROOM(), blink = (G.t >> 2) & 1, fy = Math.round(R.floor - G.camy);
        for (const l of this.lanes) {
            const sx = Math.round(l - G.camx);
            drawSpr(wardenGrilleWinch(0, blink === 1), sx - 4, Math.round(R.top - G.camy));
            ctx.fillStyle = blink ? WARDEN_SLOT : '#3a2a4a';
            ctx.fillRect(sx, fy - 3, 32, 3);
            ctx.fillStyle = blink ? '#ffffff' : '#f2a92e';
            ctx.fillRect(sx - 2, fy - 6, 2, 6);
            ctx.fillRect(sx + 32, fy - 6, 2, 6);
            ctx.fillStyle = '#d8c4a0';
            for (let k = 0; k < 6; k++)
                ctx.fillRect(sx + 3 + k * 5, Math.round(R.top + 8 + ((G.t * 2 + k * 17) % (R.floor - R.top - 12)) - G.camy), 1, 2);
        }
    }
}
function drawWardenBolt(s) { drawW(wardenSprites().bolt, cx(s), cy(s)); }
// Portcullis (art in warden-art.ts): two hoist chains from the ceiling winch to the 32x20 head, which is the hurting rail. The tips
// are white-hot while it falls, amber on the floor and cool while it lifts; dust kicks out of both sides for the first 8 hold ticks.
// The winch is drawn last so the head retracts into it.
function drawWardenGrille(s) {
    const R = ROOM(), x = Math.round(s.x - G.camx), y = Math.round(s.y - G.camy), top = Math.round(R.top - G.camy);
    const rest = R.floor - WARDEN_RAIL, onFloor = s.y >= rest, falling = !onFloor && s.t <= WARDEN_DROP.fall;
    for (const c of WARDEN_GRILLE_CHAINS)
        drawWorldHoist(WARDEN_CHAIN, x + c, top + 11, y, 0);
    drawSpr(wardenGrilleHead(falling ? 2 : onFloor ? 1 : 0), x, y);
    const d = s.t - WARDEN_DROP.fall;
    if (onFloor && d >= 0 && d < 8)
        drawWardenDust(x, Math.round(R.floor - G.camy), d);
    drawSpr(wardenGrilleWinch(Math.floor((s.y - R.top) / 2) % 3, falling || onFloor), x - 4, top);
}
// Impact dust: three puffs per side drift out and up from the rail's foot, shrinking as they go.
function drawWardenDust(x, fy, d) {
    const size = d < 3 ? 3 : d < 6 ? 2 : 1;
    for (let k = 0; k < 3; k++) {
        const dx = 2 + d * (k + 1), dy = 2 + k * 2 + (d >> 1);
        for (const px of [x - dx - size, x + 32 + dx]) {
            ctx.fillStyle = '#5a4a5a';
            ctx.fillRect(px, fy - dy, size, size);
            ctx.fillStyle = '#d8c4a0';
            ctx.fillRect(px, fy - dy, Math.max(1, size - 1), Math.max(1, size - 1));
        }
    }
}
