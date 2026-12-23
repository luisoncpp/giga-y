'use strict';
// ---------- One: the saber character (three-hit combo, charged slash, double jump, elemental techniques) ----------
// One runs on Player's movement. The hooks used here are airJump, onLand, attackMotion, canCharge, sprites and attackPose.
// SHOOT always swings the saber. UP or DOWN held with SHOOT performs the technique of the selected weapon slot, which a cleared
// maverick unlocks exactly as it unlocks Giga's weapon: same slot index, energy pool and cost, so weaknesses and stage materials
// (world.ts) react to it. Boxes are [x0, y0, x1, y1] in px, x from One's centre toward his facing, y from the top of his 26 px box.
const ONE_CHARGE = 64; // ticks of held SHOOT for the charged slash
const ONE_AIR_JUMP = -4.7; // second jump, slightly weaker than the first
const ONE_BUFFER = 10; // ticks an early SHOOT press waits for the running swing's cancel point
const ONE_PLUNGE = MAXFALL; // fall speed of the two diving techniques
const ONE_SLAM_TICK = 8; // Quake Break tick on which the blade meets the ground
const ONE_ATTACKS = {
    slash1: { weapon: 0, len: 16, cancel: 9, hits: [[2, 9]], box: [-6, -12, 36, 28], dmg: 3, boss: 2, sound: 'saber' },
    slash2: { weapon: 0, len: 16, cancel: 9, hits: [[2, 9]], box: [-4, -8, 36, 28], dmg: 3, boss: 1, sound: 'saber' },
    slash3: { weapon: 0, len: 25, cancel: 20, hits: [[4, 13]], box: [-16, -22, 42, 28], dmg: 5, boss: 3, heavy: true, sound: 'saberheavy' },
    air: { weapon: 0, len: 18, cancel: 13, hits: [[2, 11]], box: [-12, -14, 36, 36], dmg: 3, boss: 2, sound: 'saber' },
    dash: { weapon: 0, len: 18, cancel: 14, hits: [[2, 13]], box: [-4, 0, 40, 26], dmg: 4, boss: 2, sound: 'saber' },
    wall: { weapon: 0, len: 16, cancel: 12, hits: [[2, 10]], box: [-2, -12, 34, 32], dmg: 3, boss: 2, sound: 'saber' },
    charged: { weapon: 0, len: 28, cancel: 22, hits: [[4, 15]], box: [-24, -30, 50, 30], dmg: 8, boss: 4, heavy: true, sound: 'saberheavy' },
    flame: { weapon: 1, len: 26, cancel: 22, hits: [[1, 18]], box: [-10, -28, 33, 24], dmg: 5, boss: 2, sound: 'fire' },
    ice: { weapon: 2, len: 150, cancel: 150, hits: [[1, 150]], box: [-9, 8, 9, 46], dmg: 5, boss: 2, sound: 'ice' },
    volt: { weapon: 3, len: 24, cancel: 18, hits: [[3, 14]], box: [4, 4, 54, 20], dmg: 5, boss: 2, sound: 'spark' },
    gale: { weapon: 4, len: 28, cancel: 24, hits: [[2, 12], [14, 25]], box: [-30, -8, 30, 32], dmg: 3, boss: 2, sound: 'gale' },
    quake: { weapon: 5, len: 32, cancel: 26, hits: [[1, 16]], box: [-6, -6, 38, 30], dmg: 6, boss: 2, sound: 'quake' },
    tide: { weapon: 6, len: 26, cancel: 22, hits: [[2, 19]], box: [-4, -2, 36, 27], dmg: 4, boss: 2, sound: 'tidal' },
    sting: { weapon: 7, len: 30, cancel: 26, hits: [[3, 8], [11, 16], [19, 24]], box: [6, 2, 46, 24], dmg: 2, boss: 1, sound: 'hive' },
    well: { weapon: 8, len: 32, cancel: 24, hits: [[4, 12]], box: [-10, -12, 26, 28], dmg: 3, boss: 2, sound: 'gravity' },
};
// Technique of each weapon slot; slot 0 has none (UP or DOWN then swings the plain saber).
const ONE_TECHNIQUES = [null, 'flame', 'ice', 'volt', 'gale', 'quake', 'tide', 'sting', 'well'];
const ONE_GROUND = ['slash1', 'slash2', 'slash3'];
// The blade: one PShot that follows One for the whole swing, so weaknesses, materials and hit rules use the ordinary shot path.
class SaberHit extends PShot {
    attack;
    rang;
    constructor(owner, attack) {
        const d = ONE_ATTACKS[attack.id];
        super('saber', cx(owner), cy(owner), attack.face, attack.cast);
        this.owner = owner;
        this.attack = attack;
        this.rang = false;
        this.saber = true;
        this.heavy = !!d.heavy;
        this.bossDmg = d.boss;
        this.dmg = d.dmg;
        this.weapon = this.cast.weapon = d.weapon;
        this.follow();
    }
    active() { return ONE_ATTACKS[this.attack.id].hits.some(([on, off]) => this.attack.t >= on && this.attack.t < off); }
    follow() {
        const P = this.owner, [x0, y0, x1, y1] = ONE_ATTACKS[this.attack.id].box, f = this.attack.face;
        this.x = f > 0 ? cx(P) + x0 : cx(P) - x1;
        this.y = P.y + y0;
        this.w = x1 - x0;
        this.h = y1 - y0;
        this.cast = this.attack.cast;
        this.hitSet = this.cast.hitSet;
    }
    update() {
        this.t++;
        if (this.owner.attack !== this.attack) {
            this.dead = true;
            return;
        }
        this.follow();
        if (!this.active())
            return;
        if (this.interact(this.x, this.y) === 'deflect')
            this.ring();
        // The blade cuts ordinary enemy shots; beams and other big shots pass.
        for (const e of G.eshots)
            if (!e.dead && !e.big && overlap(this, e)) {
                e.dead = true;
                spawnFx('hit', cx(e), cy(e));
            }
    }
    // One target of this swing. A boss in its hit cooldown is skipped and can still be hit later in the same swing.
    strike(e) {
        if (!this.active() || (e.boss && (e.inv || 0) > 0))
            return;
        // Targets read the hit side and height from the shot's centre, so report the point of the target nearest to One.
        const { x, y, w, h } = this, hx = clamp(cx(this.owner), e.x + 1, e.x + e.w - 1), hy = clamp(cy(this.owner), e.y + 1, e.y + e.h - 1);
        this.x = hx - 1;
        this.y = hy - 1;
        this.w = this.h = 2;
        const result = e.hurt(this);
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        if (result === 'deflect') {
            this.ring();
            return;
        }
        if (!result)
            return;
        this.hitSet.add(e);
        spawnWeaponImpact(this.weapon, hx, hy);
    }
    ring() { if (!this.rang) {
        this.rang = true;
        SFX('ting');
    } }
    deflect() { this.ring(); }
    draw() {
        const P = this.owner;
        drawOneBlade(this.attack.id, this.attack.t, cx(P) - G.camx, P.y + P.h - G.camy, this.attack.face < 0);
    }
}
class One extends Player {
    attack = null;
    /** Combo step the next grounded swing uses while `comboT` runs. */
    combo = 0;
    comboT = 0;
    /** A SHOOT press waiting for the cancel point, and whether it asked for the technique. */
    buffer = 0;
    bufferTech = false;
    airJumpUsed = false;
    /** The one floating or rushing technique allowed per airtime. */
    airTechUsed = false;
    get ch1() { return ONE_CHARGE; }
    get ch2() { return ONE_CHARGE; }
    get ch3() { return Infinity; }
    canCharge() { return true; }
    wears() { return false; } // no armor, whatever the save holds
    sprites() { return oneSprites(); }
    get pal() { return 1; } // red death orbs; the armor never changes colour with the slot
    update() {
        if (this.state !== 'normal')
            this.endAttack();
        super.update();
        this.trail();
        if (this.state !== 'normal')
            this.endAttack();
    }
    // Red afterimages behind a dash, a dash jump and the rushing techniques.
    trail() {
        const rushing = this.attack && (this.attack.id === 'tide' || this.attack.id === 'volt') && this.attack.t < 18;
        if (this.state !== 'normal' || this.stT % 3 || !(this.dashT > 0 || rushing || (this.dashJump && !this.onGround)))
            return;
        const { pose, flip } = this.currentPose();
        G.fx.push(new AfterImage(this.sprites()[pose], cx(this), this.y + this.h, flip, '#ff4a5a'));
    }
    weapons(ctl) {
        if (this.attack)
            this.stepAttack(this.attack);
        super.weapons(ctl);
        if (!ctl) {
            this.buffer = 0;
            return;
        }
        if (this.comboT > 0 && --this.comboT === 0)
            this.combo = 0;
        if (this.buffer > 0) {
            this.buffer--;
            if (this.canAct())
                this.act(this.bufferTech);
        }
    }
    // Player.weapons calls this on a press (0) and on releasing a full charge (2).
    fire(level) {
        if (level > 0) {
            this.begin('charged');
            return;
        }
        const tech = this.weapon > 0 && (btn('up') || btn('down'));
        if (this.canAct())
            this.act(tech);
        else {
            this.buffer = ONE_BUFFER;
            this.bufferTech = tech;
        }
    }
    canAct() { return !this.attack || this.attack.t >= ONE_ATTACKS[this.attack.id].cancel; }
    act(tech) {
        this.buffer = 0;
        if (tech && this.technique())
            return;
        if (this.sliding)
            this.begin('wall');
        else if (!this.onGround)
            this.begin('air');
        else if (this.dashT > 0)
            this.begin('dash');
        else {
            this.begin(ONE_GROUND[this.combo]);
            this.combo = (this.combo + 1) % 3;
            this.comboT = this.combo ? 30 : 0;
        }
    }
    // Performs the selected slot's technique; false when it cannot start, and the press then swings the saber.
    technique() {
        const id = ONE_TECHNIQUES[this.weapon], def = WPN[this.weapon];
        if (!id || !hasWeapon(this.weapon))
            return false;
        const airborne = !this.onGround, floats = id === 'volt' || id === 'gale' || id === 'tide';
        const blocked = airborne && (id === 'flame' ? this.airJumpUsed : floats && this.airTechUsed);
        const fieldUp = id === 'well' && activeWeaponCasts(8) > 0;
        if (blocked || fieldUp || G.energy[this.weapon] < def.cost) {
            SFX('ting');
            return false;
        }
        G.energy[this.weapon] -= def.cost;
        if (airborne && id === 'flame')
            this.airJumpUsed = true;
        if (airborne && floats)
            this.airTechUsed = true;
        if (this.sliding)
            this.face = -this.wallDir;
        this.dashT = 0;
        this.dashJump = false;
        this.kick = 0;
        this.ventLaunch = false;
        this.combo = 0;
        this.begin(id);
        this.attack.hop = !airborne;
        return true;
    }
    begin(id) {
        const d = ONE_ATTACKS[id], face = this.sliding ? -this.wallDir : this.face;
        this.attack = { id, t: 0, face, cast: createShotCast(d.weapon), hop: false };
        G.pshots.push(new SaberHit(this, this.attack));
        SFX(d.sound);
        this.shootT = 0;
    }
    endAttack() { this.attack = null; this.buffer = 0; }
    // Advances the swing and releases what the techniques leave behind.
    stepAttack(a) {
        const d = ONE_ATTACKS[a.id], f = a.face;
        a.t++;
        if (a.t >= d.len || (a.id === 'wall' && !this.sliding)) {
            this.attack = null;
            return;
        }
        if (a.t > 1 && d.hits.some(([on], i) => i > 0 && on === a.t))
            a.cast = createShotCast(d.weapon); // each stab or turn can hit again
        if (a.id === 'volt' && a.t === 6)
            this.release('spark', f * 40, 12, f, a.cast);
        if (a.id === 'tide' && a.t === 18)
            this.release('tidal', f * 24, 14, f, a.cast);
        if (a.id === 'sting' && d.hits.some(([on]) => on === a.t)) {
            this.release('hive', f * 34, 6 + d.hits.findIndex(([on]) => on === a.t) * 6, f, a.cast);
            if (a.t > 3)
                SFX('hive');
        }
        if (a.id === 'quake' && a.t === ONE_SLAM_TICK) {
            for (const dir of [f, -f])
                this.release('quakeWave', dir * 14, this.h - 6, dir, a.cast);
            SFX('slam');
            G.shake = Math.max(G.shake, 5);
        }
        if (a.id === 'well' && a.t === 10)
            this.release('gravityField', 0, this.h / 2, f, a.cast);
    }
    release(kind, dx, dy, dir, cast) {
        const shot = newWeaponShot(kind, cx(this) + dx, this.y + dy, dir, cast);
        G.pshots.push(shot);
        return shot;
    }
    attackMotion(ctl) {
        const a = this.attack;
        if (!a || !ctl)
            return false;
        if (ONE_GROUND.includes(a.id) && (!this.onGround || this.dashT > 0)) {
            this.endAttack();
            return false;
        } // jump and dash cancel the combo
        if (a.id !== 'wall')
            this.face = a.face;
        const stand = () => { if (this.onGround)
            this.vx = groundType(this) === T_ICE ? approach(this.vx, 0, 0.06) : 0; };
        switch (a.id) {
            case 'slash1':
            case 'slash2':
            case 'slash3':
            case 'charged':
            case 'sting':
            case 'well':
                if (this.dashT === 0)
                    stand();
                return false;
            case 'flame': return this.riseMotion(a);
            case 'ice': return this.diveMotion(a);
            case 'volt': return this.rushMotion(a, /*ticks=*/ 10, /*speed=*/ 4);
            case 'tide': return this.rushMotion(a, /*ticks=*/ 18, /*speed=*/ 4.5);
            case 'gale':
                if (!this.onGround)
                    this.vy = Math.min(this.vy, 0.3);
                return false;
            case 'quake':
                this.vx = 0;
                if (this.onGround || a.t >= ONE_SLAM_TICK)
                    return false;
                a.t = Math.min(a.t, ONE_SLAM_TICK - 2); // hold the blade down until the ground stops the fall
                this.vy = ONE_PLUNGE;
                this.sliding = false;
                return true;
            default: return false; // air, dash and wall swings keep ordinary movement
        }
    }
    // Flame Rise: a climbing uppercut. A ceiling ends the climb; brittle blocks give way to it as they do to the Helmet.
    riseMotion(a) {
        if (a.t > 1 && this.vy >= 0)
            a.t = Math.max(a.t, 14);
        if (a.t >= 14)
            return false;
        this.vx = a.face * 1.2;
        this.vy = -4.6;
        this.onGround = false;
        this.sliding = false;
        ramBrittleCeilings(this);
        return true;
    }
    // Ice Dive: a short hop when it starts on the ground, then a straight plunge until landing (onLand).
    diveMotion(a) {
        this.vx = 0;
        this.onGround = false;
        this.sliding = false;
        this.vy = a.hop && a.t < 10 ? -3.6 : ONE_PLUNGE;
        return true;
    }
    rushMotion(a, ticks, speed) {
        if (a.t >= ticks) {
            if (this.onGround)
                this.vx = 0;
            return false;
        }
        this.vx = a.face * speed;
        this.vy = 0;
        this.sliding = false;
        if ((a.t & 3) === 0)
            spawnFx('dust', cx(this) - a.face * 8, this.y + this.h - 3);
        return true;
    }
    airJump() {
        const a = this.attack, plunging = !!a && (a.id === 'ice' || a.id === 'quake');
        if (this.airJumpUsed || (a && a.id !== 'air' && !plunging && !this.canAct()))
            return;
        this.endAttack();
        this.airJumpUsed = true;
        this.ventLaunch = false;
        this.kick = 0;
        this.vy = ONE_AIR_JUMP;
        SFX('airjump');
        spawnFx('dust', cx(this) - 5, this.y + this.h);
        spawnFx('dust', cx(this) + 5, this.y + this.h);
    }
    // Landing and wall kicks both restore the air moves.
    onLand() {
        this.airJumpUsed = false;
        this.airTechUsed = false;
        const a = this.attack;
        if (!a)
            return;
        if (a.id === 'air')
            this.attack = null; // a buffered press still starts the ground combo
        if (a.id !== 'ice')
            return;
        if (this.onGround) {
            for (const dir of [1, -1]) {
                const s = this.release('ice', dir * 10, 14, dir, a.cast);
                s.orbit = false;
                s.vx = dir * 4;
            }
            SFX('icecrack');
            G.shake = Math.max(G.shake, 2);
        }
        this.endAttack();
    }
    attackPose() {
        const a = this.attack;
        return a ? onePose(a.id, a.t) : null;
    }
}
