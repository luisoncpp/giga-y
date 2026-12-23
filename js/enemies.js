'use strict';
// ---------- Enemies, enemy shots, items, platforms, FX, spawning ----------
class Fx {
    constructor(kind, x, y) {
        this.kind = kind;
        this.x = x;
        this.y = y;
        this.t = 0;
        this.dead = false;
        this.rate = kind === 'boom' ? 3 : kind === 'hit' ? 2 : 4;
        this.frames = kind === 'boom' ? SPR.boom : kind === 'hit' ? SPR.hit : SPR.dust;
    }
    update() { this.t++; if (this.kind === 'dust')
        this.y -= 0.3; if (this.t >= this.frames.length * this.rate)
        this.dead = true; }
    draw() { drawW(this.frames[Math.min(this.frames.length - 1, Math.floor(this.t / this.rate))], this.x, this.y); }
}
function spawnFx(kind, x, y) { G.fx.push(new Fx(kind, x, y)); }
class DeathOrb {
    constructor(x, y, vx, vy, pal) { this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.pal = pal; this.t = 0; this.dead = false; }
    update() { this.t++; this.x += this.vx; this.y += this.vy; if (this.t > 220)
        this.dead = true; }
    draw() { if ((this.t >> 2) & 1)
        drawW(SPR.orb[this.pal], this.x, this.y);
    else
        drawW(SPR.orbFlash[this.pal], this.x, this.y); }
}
// ---------- Enemy projectiles ----------
class EShot {
    constructor(kind, x, y, vx, vy, o = {}) {
        this.kind = kind;
        this.w = o.w || 6;
        this.h = o.h || 6;
        this.x = x - this.w / 2;
        this.y = y - this.h / 2;
        this.vx = vx;
        this.vy = vy;
        this.dmg = o.dmg || 2;
        this.grav = o.grav || 0;
        this.life = o.life || 400;
        this.solid = !!o.solid;
        this.big = !!o.big;
        this.upd = o.upd || null;
        this.drw = o.drw || null;
        this.t = 0;
        this.dead = false;
        this.pierce = !!o.pierce;
        this.o = o;
    }
    update() {
        this.t++;
        const prevX = this.x, prevY = this.y;
        if (this.upd)
            this.upd(this);
        else {
            this.vy += this.grav;
            this.x += this.vx;
            this.y += this.vy;
            if (this.solid && solidAt(cx(this), cy(this))) {
                this.dead = true;
                spawnFx('hit', cx(this), cy(this));
            }
        }
        if (!this.dead && shotTouchesDoor(prevX, prevY, this.x, this.y, this.w, this.h)) {
            this.dead = true;
            spawnFx('hit', cx(this), cy(this));
        }
        if (--this.life <= 0)
            this.dead = true;
        if (this.x < G.camx - 64 || this.x > G.camx + activeViewW() + 64 || this.y > G.camy + H + 48 || this.y < G.camy - 120)
            this.dead = true;
    }
    draw() {
        if (this.drw)
            return this.drw(this);
        const x = cx(this), y = cy(this), f = (G.t >> 2) & 1;
        switch (this.kind) {
            case 'bullet':
                drawW(SPR.ebullet, x, y);
                break;
            case 'ball':
                drawW(SPR.eball[f], x, y);
                break;
            case 'missile':
                drawW(SPR.missile[f], x, y, this.vx < 0);
                break;
            case 'shock':
                drawW(SPR.shock[f], x, this.y + this.h, this.vx < 0);
                break;
            case 'icicle':
                drawW(SPR.icicle, x, this.y);
                break;
            case 'spike':
                drawW(SPR.iceSpike, x, y, this.vx < 0);
                break;
            case 'fire':
                drawW(SPR.fireball[f], x, y, this.vx < 0);
                break;
            case 'flame':
                drawW(SPR.flame[f], x, this.y + this.h);
                break;
            case 'spark':
                drawW(SPR.spark[f], x, y);
                break;
            case 'ice':
                drawW(SPR.iceOrb, x, y);
                break;
        }
    }
}
function shotTouchesDoor(x0, y0, x1, y1, w, h) {
    const d = G.level.door;
    if (!d)
        return false;
    const left = d.col * 16 - w / 2, right = (d.col + 1) * 16 + w / 2;
    const top = d.top * 16 - h / 2, bottom = (d.bot + 1) * 16 + h / 2;
    const cx0 = x0 + w / 2, cy0 = y0 + h / 2, dx = x1 - x0, dy = y1 - y0;
    const interval = (start, delta, min, max) => {
        if (delta === 0)
            return start < min || start > max ? null : [0, 1];
        const a = (min - start) / delta, b = (max - start) / delta;
        return [Math.min(a, b), Math.max(a, b)];
    };
    const ix = interval(cx0, dx, left, right), iy = interval(cy0, dy, top, bottom);
    if (!ix || !iy)
        return false;
    return Math.max(0, ix[0], iy[0]) <= Math.min(1, ix[1], iy[1]);
}
function aimAt(fromX, fromY, spd) {
    const P = G.player, dx = cx(P) - fromX, dy = cy(P) - fromY, d = Math.hypot(dx, dy) || 1;
    return [dx / d * spd, dy / d * spd];
}
// ---------- Enemy base ----------
class Enemy {
    constructor(x, y, w, h, hp) {
        this.w = w;
        this.h = h;
        this.x = x - w / 2;
        this.y = y - h;
        this.hp = hp;
        this.enemy = true;
        this.dmg = 2;
        this.flash = 0;
        this.t = 0;
        this.face = -1;
        this.loot = 1;
        this.vx = 0;
        this.vy = 0;
        this.dead = false;
        this.onGround = false;
        this.S = enemySprites(G.level.theme);
    }
    hurt(s) {
        this.hp -= s.dmg;
        this.flash = 4;
        spawnFx('hit', cx(s), cy(s));
        if (this.hp <= 0)
            this.kill();
        else
            SFX('enemyhit');
        return true;
    }
    kill() {
        this.dead = true;
        spawnFx('boom', cx(this), cy(this));
        SFX('explode');
        if (this.spawn)
            this.spawn.ent = null;
        // Larger enemies roll `loot` times; extra drops spread sideways.
        for (let i = 0; i < this.loot; i++) {
            const r = Math.random();
            let k = null;
            // Health drops are scarce (8% small, 2% large); weapon energy 8%/3%, extra life 1%.
            if (r < 0.08)
                k = 'hpS';
            else if (r < 0.16)
                k = 'wpS';
            else if (r < 0.18)
                k = 'hpB';
            else if (r < 0.21)
                k = 'wpB';
            else if (r < 0.22)
                k = 'L';
            if (k && !G.rematch)
                G.ents.push(new Item(k, cx(this) + (i ? (i & 1 ? -1 : 1) * 10 * Math.ceil(i / 2) : 0), this.y + this.h, true));
        }
    }
    facePlayer() { this.face = cx(G.player) < cx(this) ? -1 : 1; }
    distP() { return Math.abs(cx(G.player) - cx(this)); }
    physics() {
        this.physicsTick = G.t;
        this.vy = Math.min(this.vy + GRAV, MAXFALL);
        if (moveX(this, this.vx)) {
            this.hitWall = true;
        }
        else
            this.hitWall = false;
        this.onGround = false;
        if (moveY(this, this.vy)) {
            if (this.vy > 0)
                this.onGround = true;
            this.vy = 0;
        }
        if (this.y > G.level.h * 16 + 32) {
            this.dead = true;
            if (this.spawn)
                this.spawn.ent = null;
        }
    }
    update() { this.t++; if (this.flash > 0)
        this.flash--; this.think(); }
    think() { }
    fl() { return this.flash > 0 ? '#ffffff' : null; }
}
class Walker extends Enemy {
    constructor(x, y) { super(x, y, 16, 20, 3); this.timer = 60; this.shooting = 0; }
    think() {
        if (this.shooting > 0) {
            this.shooting--;
            this.vx = 0;
            if (this.shooting === 12) {
                const [vx, vy] = aimAt(cx(this) + this.face * 10, this.y + 11, 2.4);
                G.eshots.push(new EShot('bullet', cx(this) + this.face * 10, this.y + 11, vx, clamp(vy, -1, 1), { solid: G.level.h > 14 }));
                SFX('eshot', this);
            }
        }
        else {
            if (this.distP() < 170) {
                if (--this.timer <= 0) {
                    this.facePlayer();
                    this.shooting = 24;
                    this.timer = 100 + rndi(0, 40);
                }
                this.vx = this.face * 0.5;
                const fx = this.face > 0 ? this.x + this.w + 1 : this.x - 1;
                if (this.onGround && !solidAt(fx, this.y + this.h + 4))
                    this.face = -this.face;
            }
            else
                this.vx = 0;
        }
        this.physics();
        if (this.hitWall)
            this.face = -this.face;
    }
    draw() {
        const f = this.shooting > 0 ? 0 : 1 + ((this.t >> 3) & 1);
        drawW(this.S.walker[this.vx === 0 && !this.shooting ? 0 : f], cx(this), this.y + this.h, this.face < 0, this.fl());
    }
}
class Drone extends Enemy {
    constructor(x, y) { super(x, y - 8, 14, 10, 1); this.baseY = this.y; this.mode = 0; }
    think() {
        const P = G.player;
        if (this.mode === 0) {
            this.y = this.baseY + Math.sin(this.t * 0.06) * 6;
            this.facePlayer();
            if (this.distP() < 110) {
                this.mode = 1;
            }
        }
        else {
            const [ax, ay] = aimAt(cx(this), cy(this), 0.09);
            this.vx = clamp(this.vx + ax, -1.6, 1.6);
            this.vy = clamp(this.vy + ay, -1.3, 1.3);
            this.x += this.vx;
            this.y += this.vy;
            this.face = this.vx < 0 ? -1 : 1;
        }
    }
    draw() { drawW(this.S.drone[(this.t >> 2) & 1], cx(this), cy(this) + 1, this.face < 0, this.fl()); }
}
class Turret extends Enemy {
    constructor(x, y) { super(x, y, 14, 12, 4); this.timer = 50; this.frame = 0; }
    think() {
        const P = G.player;
        this.facePlayer();
        const dx = Math.abs(cx(P) - cx(this)), dy = (this.y + 4) - cy(P);
        const ang = Math.atan2(Math.max(0, dy), dx);
        this.frame = ang > 1.1 ? 2 : ang > 0.4 ? 1 : 0;
        if (this.distP() < 180 && --this.timer <= 0) {
            this.timer = 90;
            const mx = cx(this) + (this.frame === 2 ? 0 : this.face * 8), my = this.y + (this.frame === 0 ? 3 : this.frame === 1 ? -2 : -6);
            const [vx, vy] = aimAt(mx, my, 1.9);
            G.eshots.push(new EShot('ball', mx, my, vx, vy, { w: 8, h: 8, solid: G.level.h > 14 }));
            SFX('eshot', this);
        }
    }
    draw() { drawW(this.S.turret[this.frame], cx(this), this.y + this.h + 1, this.face < 0, this.fl()); }
}
class Hopper extends Enemy {
    constructor(x, y) { super(x, y, 16, 16, 3); this.wait = 40; }
    think() {
        if (this.onGround) {
            this.vx = 0;
            if (this.distP() < 150 && --this.wait <= 0) {
                this.facePlayer();
                this.vy = -4.6;
                this.vx = this.face * 1.4;
                this.wait = 50;
            }
        }
        this.physics();
    }
    draw() { drawW(this.S.hopper[this.onGround && this.wait > 8 ? 0 : 1], cx(this), this.y + this.h, this.face < 0, this.fl()); }
}
class Roller extends Enemy {
    constructor(x, y) { super(x, y, 14, 14, 3); this.started = false; }
    think() {
        if (!this.started && this.distP() < 150) {
            this.started = true;
            this.facePlayer();
        }
        if (this.started)
            this.vx = approach(this.vx, this.face * 1.8, 0.05);
        this.physics();
        if (this.hitWall) {
            this.face = -this.face;
            this.vx = -this.vx * 0.5;
        }
    }
    draw() { drawW(this.S.roller[(Math.floor(this.x / 5)) & 1], cx(this), this.y + this.h + 1, false, this.fl()); }
}
// Icicle states: 0 hanging, 1 shaking, 2 falling, 3 regrowing (only on stages whose def sets `icicleRegrow`).
// A regrowing icicle is the same entity back at its anchor with `enemy` cleared: the contact check in game.ts,
// player shot targeting and Spark homing all skip non-enemies, so it is harmless and cannot be hit or block a shot.
class Icicle extends Enemy {
    constructor(x, y) {
        super(x, y - 16, 8, 16, 1);
        this.y = y - 16;
        this.state = 0;
        this.dmg = 3;
        this.anchorY = this.y;
        this.regrow = G.level.def.icicleRegrow || 0;
        this.regrowT = 0;
    }
    think() {
        if (this.state === 3) {
            if (++this.regrowT >= this.regrow) {
                this.state = 0;
                this.enemy = true;
                this.t = 0;
            }
            return;
        }
        if (this.state === 0 && Math.abs(cx(G.player) - cx(this)) < 28 && G.player.y > this.y) {
            this.state = 1;
            this.t = 0;
        }
        if (this.state === 1 && this.t > 18)
            this.state = 2;
        if (this.state === 2) {
            const P = G.player, head = { x: P.x + 2, y: P.y - 2, w: P.w - 4, h: 8 };
            if (hasCollectible('armor-helmet') && overlap(head, this)) {
                spawnFx('hit', cx(this), cy(this));
                this.skinSound();
                this.vanish();
                return;
            }
            this.vy = Math.min(this.vy + 0.3, 6);
            if (moveY(this, this.vy)) {
                spawnFx('hit', cx(this), this.y + this.h);
                this.skinSound();
                this.vanish();
            }
        }
    }
    kill() { spawnFx('hit', cx(this), cy(this)); this.skinSound(); this.vanish(); }
    // One-shot icicles are removed; regrowing ones return to the anchor and grow back harmlessly.
    vanish() {
        if (!this.regrow) {
            this.dead = true;
            if (this.spawn)
                this.spawn.ent = null;
            return;
        }
        this.state = 3;
        this.regrowT = 0;
        this.y = this.anchorY;
        this.vy = 0;
        this.hp = 1;
        this.flash = 0;
        this.enemy = false;
    }
    // The stage theme picks the skin (loose concrete on the city stage, ice elsewhere); behavior never changes.
    skinSound() { SFX(G.level.theme === 'city' ? 'crumble' : 'ice', this); }
    draw() {
        const art = G.level.theme === 'city' ? worldDebrisSprite() : SPR.icicle;
        if (this.state === 3) {
            this.drawRegrow(art);
            return;
        }
        drawW(art, cx(this) + (this.state === 1 ? ((this.t >> 1) & 1) * 2 - 1 : 0), this.y - 1, false, this.fl());
    }
    // Grows from the ceiling: the top rows of the sprite appear first and the tip lengthens; a drip falls from the tip.
    drawRegrow(art) {
        const k = Math.min(1, this.regrowT / this.regrow), rows = Math.max(1, Math.ceil(art.h * k));
        const x = Math.round(cx(this) - G.camx - art.ax), y = Math.round(this.y - 1 - G.camy - art.ay);
        ctx.drawImage(art.c, 0, 0, art.w, rows, x, y, art.w, rows);
        if (rows >= art.h)
            return;
        ctx.fillStyle = G.level.theme === 'city' ? '#8c8698' : '#d8f4ff';
        const fall = (this.regrowT % 28) >> 1;
        if (fall < 10)
            ctx.fillRect(Math.round(cx(this) - G.camx), y + rows + 1 + fall, 1, fall > 7 ? 1 : 2);
    }
}
class FallingArmorDebris {
    x;
    y;
    w = 8;
    h = 8;
    vy = 0;
    t = 0;
    dead = false;
    constructor(x, y) { this.x = x - 4; this.y = y - 4; }
    update() {
        this.t++;
        this.vy = Math.min(this.vy + 0.25, 5.5);
        const prev = this.y;
        if (moveY(this, this.vy) && this.vy > 0) {
            this.dead = true;
            return;
        }
        for (const e of G.ents)
            if (e.enemy && !e.dead && !e.boss && overlap(this, e)) {
                e.hurt({ dmg: 2, weapon: 0, kind: 'charge1' });
                this.dead = true;
                spawnFx('hit', this.x + 4, prev + 4);
                return;
            }
        if (this.t > 90 || this.y > G.level.h * 16)
            this.dead = true;
    }
    draw() {
        const x = Math.round(this.x - G.camx), y = Math.round(this.y - G.camy);
        ctx.fillStyle = '#201b2a';
        ctx.fillRect(x, y, this.w, this.h);
        ctx.fillStyle = '#b4aec4';
        ctx.fillRect(x + 1, y + 1, 5, 2);
        ctx.fillStyle = '#625c74';
        ctx.fillRect(x + 2, y + 4, 5, 3);
    }
}
// ---------- Moving platforms ----------
class Platform {
    constructor(x, y, vertical) {
        this.platform = true;
        this.w = 32;
        this.h = 8;
        this.x = x - 16;
        this.y = y - 16;
        this.x0 = this.x;
        this.y0 = this.y;
        this.vertical = vertical;
        this.t = 0;
        this.dx = 0;
        this.dy = 0;
        this.dead = false;
    }
    update() {
        this.t++;
        const ph = (1 - Math.cos(this.t * 0.012)) / 2;
        const nx = this.vertical ? this.x0 : this.x0 + ph * 128;
        const ny = this.vertical ? this.y0 - ph * 96 : this.y0;
        this.dx = nx - this.x;
        this.dy = ny - this.y;
        this.x = nx;
        this.y = ny;
    }
    draw() { drawW(enemySprites(G.level.theme).platform[(G.t >> 3) & 1], this.x + 16, this.y); }
}
// ---------- Items ----------
class Item {
    constructor(kind, x, y, drop) {
        this.item = true;
        this.kind = kind;
        this.drop = drop;
        const s = kind === 'hpB' || kind === 'wpB' ? 12 : kind === 'L' ? 12 : 8;
        this.w = s;
        this.h = s;
        this.x = x - s / 2;
        this.y = y - s - (drop ? 4 : 0);
        this.vy = drop ? -2 : 0;
        this.t = 0;
        this.dead = false;
    }
    update() {
        this.t++;
        this.physicsTick = G.t;
        this.vy = Math.min(this.vy + 0.2, 4);
        if (moveY(this, this.vy))
            this.vy = 0;
        if (this.drop && this.t > 420)
            this.dead = true;
    }
    draw() {
        if (this.drop && this.t > 330 && (G.t & 2))
            return;
        const S = SPR, frames = { hpS: S.hpS, hpB: S.hpB, wpS: S.wpS, wpB: S.wpB, L: isOne() ? oneIconSprites().up : S.oneUp }[this.kind];
        drawW(pickupFrame(frames, this.t), cx(this), this.y + this.h + 1);
    }
    collect(P) {
        this.dead = true;
        if (this.spawn)
            this.spawn.gone = true;
        if (this.kind === 'hpS')
            allocateHealthPickup(2);
        if (this.kind === 'hpB')
            allocateHealthPickup(8);
        if (this.kind === 'wpS' || this.kind === 'wpB') {
            allocateAmmoPickup(this.kind === 'wpS' ? 3 : 10);
            SFX('pickup');
        }
        if (this.kind === 'L') {
            G.lives = Math.min(9, G.lives + 1);
            SFX('oneup');
        }
        if (this.kind[0] === 'h')
            SFX('pickup');
    }
}
// ---------- Spawning ----------
function spawnEntity(sp) {
    switch (sp.k) {
        case 'w': return new Walker(sp.x, sp.y);
        case 'f': return new Drone(sp.x, sp.y);
        case 't': return new Turret(sp.x, sp.y);
        case 'h': return new Hopper(sp.x, sp.y);
        case 'r': return new Roller(sp.x, sp.y);
        case 'I': return new Icicle(sp.x, sp.y);
        case 'm': return new Platform(sp.x, sp.y, false);
        case 'M': return new Platform(sp.x, sp.y, true);
        case 'e': return new Item('hpS', sp.x, sp.y, false);
        case 'E': return new Item('hpB', sp.x, sp.y, false);
        case 'p': return new Item('wpS', sp.x, sp.y, false);
        case 'P': return new Item('wpB', sp.x, sp.y, false);
        case 'L': return new Item('L', sp.x, sp.y, false);
    }
    return spawnRosterEnemy(sp.k, sp.x, sp.y);
}
function updateSpawns() {
    const L = G.level, left = G.camx - 8, right = G.camx + W + 8;
    const tall = L.h > 14, top = G.camy - 48, bottom = G.camy + H + 48;
    for (const sp of L.spawns) {
        if (sp.gone || sp.k === 'B')
            continue;
        const inView = sp.x > left && sp.x < right && (!tall || (sp.y >= top && sp.y <= bottom));
        if (inView && !sp.seen && !sp.ent) {
            const e = spawnEntity(sp);
            if (e) {
                e.spawn = sp;
                sp.ent = e;
                G.ents.push(e);
            }
        }
        sp.seen = inView;
    }
    // despawn far-away entities (they respawn when their spawn point re-enters view)
    for (const e of G.ents) {
        if (!e.spawn || e.dead || e.boss)
            continue;
        const ex = e.platform ? e.x0 + 16 : cx(e);
        const ey = e.platform ? e.y0 : cy(e);
        const outsideX = ex < G.camx - 80 || ex > G.camx + W + 80;
        const outsideY = tall && (ey < G.camy - 120 || ey > G.camy + H + 120);
        if (outsideX || outsideY) {
            e.dead = true;
            e.spawn.ent = null;
        }
    }
}
function resetSpawns() {
    for (const sp of G.level.spawns) {
        sp.ent = null;
        sp.seen = false;
    }
}
