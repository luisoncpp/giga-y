'use strict';
// ===== NULL ARCHITECT : core works boss (docs/plans/campaign-redesign/stages/11-core-works-redesign.md, "Null Architect") =====
// 24x34 floating drafting construct: 32 HP, contact 4, orbs 3, beam and strip 4, no elemental weakness. Buster damage follows the shared
// rule and every special weapon deals 2 (dmgMod, as Zenith and Warden). A shuffled three-attack bag (scan beam, blink volley, floor wipe)
// with no repeat across bag boundaries. Warnings are harmless and never shortened; below 16 HP only recovery shortens (by 8 ticks).
// Every owned shot, slab and field is cleared before the next warning, on defeat and on death retry or stage exit (the entity lists
// are reset there). Every position comes from ROOM(), so the class works in any translated arena. Art and telegraphs are in architect-art.ts.
const ARCH_OPENING = 50; // rest before the first attack (the Warden's opening)
const ARCH_WARN = { scan: 32, blink: 30, wipe: 45 };
const ARCH_RECOVER = { scan: 36, blink: 42, wipe: 36 };
const ARCH_SCAN = { low: -12, high: -48, active: 18, h: 8 }; // band centres from the floor (jump low, stand under high); beam ticks; band height
const ARCH_BLINK = { phased: 18, orbs: [18, 30, 42], end: 132 }; // ticks after the teleport: intangible window, orb releases, field end (local 48/60/72, 162)
const ARCH_WIPE = { strip: 48, blink: 12, h: 10 }; // strip ticks; the slabs blink 12 more, then vanish
const ARCH_PULL = 0.6; // flux field pull toward the Architect's x, px/tick
// Floor-wipe slab: a boss-owned one-way platform (32x8, platform: true, dx/dy 0) on the Player.update platform loop. It is not a map cell,
// so the arena never mutates collision. It is solid only while `platform` is set (from the strip to the end of its blink).
class ArchSlab {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.w = 32;
        this.h = 8;
        this.platform = false;
        this.dx = 0;
        this.dy = 0;
        this.dead = false;
        this.mode = 'fade';
        this.fade = 0;
        this.t = 0;
    }
    update() { this.t++; }
    draw() { drawArchSlab(this); }
}
class Architect extends Boss {
    constructor(x) {
        super(x, 24, 34, SCREEN_TEXT.bosses.architect);
        setBossWeaknesses(this, 'architect');
        this.S = architectSprites();
        this.maxhp = 32;
        this.dmg = 4;
        this.attack = '';
        this.shots = [];
        this.slabs = [];
        this.hazard = null;
        this.restLen = 0;
        this.scans = 0;
        this.scanLow = true;
        this.field = false;
        this.dest = x;
    }
    dmgMod(s, d) { return s.weapon > 0 ? 2 : d; }
    onDie() { this.clearOwned(); this.attack = ''; }
    // No gravity: the body moves by its own velocity and stays inside ROOM().
    physics() {
        const R = ROOM();
        this.onGround = false;
        this.x = clamp(this.x + this.vx, R.l, R.r - this.w);
        this.y = clamp(this.y + this.vy, R.top, R.floor - this.h);
    }
    // The body glides down from the top of the screen to the float band's middle (centre floor - 80), then poses.
    enter() {
        const R = ROOM(), hover = R.floor - 80 - this.h / 2;
        this.y = Math.min(hover, this.y + 2);
        if (this.y >= hover) {
            this.state = 'pose';
            this.aiT = 0;
            SFX('warpin');
            G.shake = 6;
        }
    }
    fight() {
        switch (this.ai) {
            case 'idle':
                this.float();
                if (++this.aiT >= ARCH_OPENING)
                    this.chooseAttack();
                return;
            case 'warning':
                this.warn();
                if (++this.aiT >= ARCH_WARN[this.attack])
                    this.setAI(this.attack);
                return;
            case 'scan':
                this.fightScan();
                return;
            case 'blink':
                this.fightBlink();
                return;
            case 'wipe':
                this.fightWipe();
                return;
            case 'recover':
                this.float();
                if (++this.aiT >= this.restLen)
                    this.chooseAttack();
                return;
        }
    }
    chooseAttack() {
        this.attack = nextBossAttack(this, ['scan', 'blink', 'wipe']);
        this.facePlayer();
        if (this.attack === 'scan')
            this.scanLow = this.scans++ % 2 === 0; // successive scans alternate low and high
        if (this.attack === 'blink')
            this.dest = this.blinkDest();
        if (this.attack === 'wipe')
            this.raiseSlabs();
        this.setAI('warning');
        SFX(this.attack === 'scan' ? 'arcwarn' : this.attack === 'blink' ? 'warpout' : 'chain');
    }
    // Recovery is the only part that shortens below 16 HP; the next attack is drawn as soon as it ends.
    recover() {
        this.vx = 0;
        this.vy = 0;
        this.state = 'fight';
        this.intangible = false;
        this.restLen = ARCH_RECOVER[this.attack] - (this.hp < 16 ? 8 : 0);
        this.setAI('recover');
    }
    // Ordinary float: the body eases to the side away from Giga and bobs inside the band (centre floor - 96 .. floor - 64).
    float() { this.ease(this.farSide(), ROOM().floor - 80 + Math.sin(this.t * 0.03) * 10); }
    // Moves at most 1.2 px/tick toward a centre point; the move resolves through physics() (room bounds only).
    ease(tx, ty) {
        this.vx = clamp((tx - cx(this)) * 0.05, -1.2, 1.2);
        this.vy = clamp((ty - cy(this)) * 0.1, -1.2, 1.2);
        this.physics();
    }
    // The centre x on the side of the room away from Giga.
    farSide() { const R = ROOM(); return cx(G.player) < R.mid ? R.r - 40 : R.l + 40; }
    warn() {
        if (this.attack === 'scan')
            this.ease(this.farSide(), ROOM().floor - 80);
        else if (this.attack === 'wipe') {
            this.hoverMid();
            for (const s of this.slabs)
                s.fade = this.aiT / ARCH_WARN.wipe;
        }
        else
            this.float();
    }
    // Hovers at the room's centre height on the far side (the wipe's vulnerable pose).
    hoverMid() { this.ease(this.farSide(), (ROOM().top + ROOM().floor) / 2); }
    // Scan beam: the first active tick fires one stationary beam across the room; it pushes Giga out of its band while it lives.
    fightScan() {
        if (this.aiT === 0)
            this.fireBeam();
        this.pushOutGiga();
        this.ease(this.farSide(), ROOM().floor - 80);
        if (++this.aiT >= ARCH_SCAN.active) {
            this.clearOwned();
            this.recover();
        }
    }
    // The beam is 1 px inside each wall: a shot centred on the room would touch the arena door's box (shotTouchesDoor) and drop at once.
    fireBeam() {
        const R = ROOM(), w = R.r - R.l - 2, band = R.floor + (this.scanLow ? ARCH_SCAN.low : ARCH_SCAN.high);
        this.hazard = this.own(new EShot('beam', R.l + 1 + w / 2, band, 0, 0, { w, h: ARCH_SCAN.h, dmg: 4, life: ARCH_SCAN.active, big: true, pierce: true, drw: drawArchBeam }));
        SFX('laser');
    }
    // Strike-zone push: while the beam is live, Giga overlapping its band is shoved 4 px/tick toward the side she is nearer to.
    pushOutGiga() {
        const b = this.hazard;
        if (!b || b.dead)
            return;
        for (const P of players()) {
            if (P.state !== 'normal' && P.state !== 'hurt')
                continue;
            const hb = { x: P.x + 2, y: P.y + 3, w: P.w - 4, h: P.h - 3 };
            if (overlap(hb, b))
                moveY(P, (sign(cy(P) - cy(b)) || -1) * 4);
        }
    }
    // Blink volley: the outline shows at the far-side destination during the warning; the teleport starts 18 intangible ticks
    // (no hit, no contact), then three aimed orbs release at 18/30/42, and the flux field pulls Giga until the end at 132.
    fightBlink() {
        if (this.aiT === 0)
            this.teleport();
        this.vx = 0;
        this.vy = 0;
        this.physics();
        const phased = this.aiT < ARCH_BLINK.phased;
        this.state = phased ? 'phased' : 'fight'; // any state other than 'fight' is not hittable and deals no contact damage
        this.intangible = phased;
        if (ARCH_BLINK.orbs.includes(this.aiT))
            this.fireOrb();
        if (this.aiT < ARCH_BLINK.end)
            this.pullGiga();
        if (++this.aiT >= ARCH_BLINK.end) {
            this.clearOwned();
            this.recover();
        }
    }
    teleport() { this.x = this.dest - this.w / 2; this.field = true; SFX('warpin'); }
    // The far side of the room from Giga's snapshot, at least 64 px from it; the centre bounds keep the body inside the walls.
    blinkDest() {
        const R = ROOM(), c = cx(G.player), m = R.l + R.r - c, lo = R.l + 12, hi = R.r - 12;
        if (Math.abs(m - c) >= 64)
            return clamp(m, lo, hi);
        return clamp(c + (c < R.mid ? 64 : -64), lo, hi);
    }
    fireOrb() {
        const P = G.player, mx = cx(this), my = cy(this), a = Math.atan2(cy(P) - my, cx(P) - mx);
        this.own(new EShot('orb', mx, my, Math.cos(a) * 2.8, Math.sin(a) * 2.8, { w: 8, h: 8, dmg: 3, life: 90, solid: true, drw: drawArchOrb }));
        SFX('eshot');
    }
    // Flux field: while Giga is in normal state she is pulled toward the Architect's x through collision. An air dash ignores it.
    pullGiga() {
        for (const P of players())
            if (P.state === 'normal' && P.airDashT <= 0)
                moveWorldForce(P, clamp(cx(this) - cx(P), -ARCH_PULL, ARCH_PULL));
    }
    // Floor wipe: a 45-tick warning (the slabs fade in), then the strip burns for 48 ticks while the slabs carry Giga, then the slabs blink
    // for 12 ticks and vanish. The Architect hovers vulnerable at the room's centre height.
    fightWipe() {
        if (this.aiT === 0) {
            this.dropStrip();
            for (const s of this.slabs) {
                s.platform = true;
                s.mode = 'live';
            }
        }
        if (this.aiT === ARCH_WIPE.strip) {
            if (this.hazard)
                this.hazard.dead = true;
            this.hazard = null;
            for (const s of this.slabs)
                s.mode = 'blink';
        }
        this.hoverMid();
        if (++this.aiT >= ARCH_WIPE.strip + ARCH_WIPE.blink) {
            this.clearOwned();
            this.recover();
        }
    }
    // Slab left edges: one under Giga's x and its mirror, at least 64 px apart; both centres keep the slab 24 px inside the room.
    slabXs() {
        const R = ROOM(), c = cx(G.player), lo = R.l + 40, hi = R.r - 40;
        const near = clamp(c, lo, hi);
        let far = clamp(R.l + R.r - c, lo, hi);
        if (Math.abs(far - near) < 64)
            far = clamp(near + (near < R.mid ? 64 : -64), lo, hi);
        return [near - 16, far - 16];
    }
    raiseSlabs() {
        for (const x of this.slabXs()) {
            const s = new ArchSlab(x, ROOM().floor - 32);
            G.ents.push(s);
            this.slabs.push(s);
        }
    }
    // The strip spans the room's width less the 1 px wall inset (see fireBeam) and the floor's last 10 px.
    dropStrip() {
        const R = ROOM(), w = R.r - R.l - 2;
        this.hazard = this.own(new EShot('strip', R.l + 1 + w / 2, R.floor - ARCH_WIPE.h / 2, 0, 0, { w, h: ARCH_WIPE.h, dmg: 4, life: ARCH_WIPE.strip, big: true, pierce: true, drw: drawArchStrip }));
        SFX('slam');
    }
    // Adds an owned shot to the world and to this boss's list, so clearOwned() can drop it.
    own(s) { G.eshots.push(s); this.shots.push(s); return s; }
    clearOwned() {
        for (const s of this.shots)
            s.dead = true;
        for (const s of this.slabs)
            s.dead = true;
        this.shots = [];
        this.slabs = [];
        this.hazard = null;
        this.field = false;
    }
    currentSprite() {
        const S = this.S;
        if (this.state === 'dying')
            return S.hurt;
        if (this.state === 'phased')
            return S.blink;
        if (this.state !== 'fight')
            return S.idle;
        if (this.inv > 8)
            return S.hurt; // a short recoil on each accepted hit
        switch (this.ai) {
            case 'warning': return this.attack === 'scan' ? S.scan : this.attack === 'wipe' ? S.wipe : S.idle;
            case 'scan': return S.scan;
            case 'wipe': return S.wipe;
            case 'blink': return S.field;
        }
        return S.idle;
    }
    draw() {
        const warn = this.state === 'fight' && this.ai === 'warning';
        if (warn && this.attack === 'scan')
            drawArchScanWarn(this);
        if (warn && this.attack === 'wipe')
            drawArchWipeWarn(this);
        if (warn && this.attack === 'blink')
            drawArchBlinkOutline(this);
        drawW(this.currentSprite(), cx(this), cy(this), this.face < 0, this.fl());
        if (this.field)
            drawArchField(this);
    }
}
