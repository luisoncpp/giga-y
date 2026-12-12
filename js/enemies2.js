'use strict';
// ---------- Expanded roster: Gnat g, Crawler c, Shellguard s, Lancer l, Bomber b, Juggernaut J, Hive Carrier H ----------
// Sizes run from a 6 px Gnat to a 40 px Carrier. Art lives in enemy-sprites.ts (rosterSprites).
// Actors created by other actors have no spawn marker, so they remove themselves once well outside the view.
function farOffCamera(e, margin) {
    return e.x + e.w < G.camx - margin || e.x > G.camx + activeViewW() + margin || e.y + e.h < G.camy - margin || e.y > G.camy + H + margin;
}
// Ground-following wave (Juggernaut stomp): runs along the floor, drops down steps of up to 16 px, dies at walls or ledges.
function groundWaveUpdate(s) {
    const probe = { x: s.x, y: s.y, w: s.w, h: s.h };
    if (moveX(probe, s.vx)) {
        s.dead = true;
        spawnFx('dust', cx(s), s.y + s.h);
        return;
    }
    let drop = 0;
    while (drop <= 16 && !solidAt(cx(probe), probe.y + probe.h + drop))
        drop++;
    if (drop > 16) {
        s.dead = true;
        return;
    }
    s.x = probe.x;
    s.y += drop;
}
// Falling explosive (Bomber bomb, Juggernaut shell): bursts into a short blast where it lands.
function explosiveUpdate(s) {
    s.vy = Math.min(s.vy + s.grav, 5);
    s.x += s.vx;
    s.y += s.vy;
    if (!solidAt(cx(s), s.y + s.h) && !solidAt(cx(s), cy(s)))
        return;
    s.dead = true;
    spawnFx('boom', cx(s), s.y + s.h - 6);
    SFX('explode', s);
    G.eshots.push(new EShot('blast', cx(s), s.y + s.h - 8, 0, 0, { w: 22, h: 16, dmg: 3, life: 10, big: true, pierce: true, upd: () => { }, drw: () => { } }));
}
function rosterShotDraw(name, frames) {
    return (s) => {
        const set = rosterSprites(G.level.theme)[name];
        drawW(set[frames > 1 ? (s.t >> 2) % frames : 0], cx(s), cy(s), s.vx < 0);
    };
}
// ---- Gnat (6×6): hovers beside Giga, shivers, then darts in a straight line. It is leashed to a home (its marker,
// or the Hive Carrier that released it) and flies back when Giga leaves; a released Gnat whose Carrier dies flies off.
class Gnat extends Enemy {
    constructor(x, y, hive = null) {
        super(x, y - 5, 6, 6, 1);
        this.dmg = 1;
        this.mode = hive ? 'hover' : 'idle';
        this.timer = 40 + rndi(0, 30);
        this.side = Math.random() < 0.5 ? -1 : 1;
        this.homeX = x;
        this.homeY = this.y;
        this.hive = hive;
        this.vy = hive ? 1.2 : 0;
    }
    think() {
        if (!this.spawn && farOffCamera(this, 96)) {
            this.dead = true;
            return;
        }
        if (this.hive) {
            if (this.hive.dead) {
                this.hive = null;
                this.mode = 'leave';
            }
            else {
                this.homeX = cx(this.hive);
                this.homeY = this.hive.y + this.hive.h + 4;
            }
        }
        const P = G.player;
        if (this.mode === 'leave') {
            this.vy = Math.max(this.vy - 0.08, -2);
            this.vx *= 0.96;
        }
        else if (this.mode === 'idle') {
            this.x += clamp(this.homeX - cx(this), -1, 1);
            this.y = this.homeY + Math.sin(this.t * 0.11) * 3;
            if (this.distP() < 150 && Math.abs(cx(P) - this.homeX) < 190)
                this.mode = 'hover';
            return;
        }
        else if (this.mode === 'home') {
            const dx = this.homeX - cx(this), dy = this.homeY - this.y, d = Math.hypot(dx, dy);
            if (d < 3) {
                this.mode = 'idle';
                this.vx = this.vy = 0;
                return;
            }
            this.vx = dx / d * 1.3;
            this.vy = dy / d * 1.3;
        }
        else if (Math.abs(cx(P) - this.homeX) > 200)
            this.mode = 'home';
        else if (this.mode === 'hover')
            this.hover(P);
        else if (this.mode === 'tell') {
            this.vx = this.vy = 0;
            if (--this.timer <= 0) {
                [this.vx, this.vy] = aimAt(cx(this), cy(this), 2.6);
                this.mode = 'dart';
                this.timer = 28;
                SFX('hive', this);
            }
        }
        else if (--this.timer <= 0) {
            this.mode = 'hover';
            this.timer = 50 + rndi(0, 30);
            this.side = -this.side;
        }
        this.x += this.vx;
        this.y += this.vy;
        if (this.vx)
            this.face = this.vx < 0 ? -1 : 1;
    }
    hover(P) {
        const tx = cx(P) + this.side * 34, ty = P.y - 20 + Math.sin(this.t * 0.09) * 6;
        this.vx = clamp(this.vx + Math.sign(tx - cx(this)) * 0.06, -1.1, 1.1);
        this.vy = clamp(this.vy + Math.sign(ty - cy(this)) * 0.06, -1, 1);
        if (--this.timer <= 0) {
            this.mode = 'tell';
            this.timer = 14;
        }
    }
    draw() {
        const S = rosterSprites(G.level.theme).gnat, jx = this.mode === 'tell' ? ((this.t & 1) * 2 - 1) : 0;
        drawW(S[(this.t >> 1) & 1], cx(this) + jx, cy(this), this.face < 0, this.fl());
    }
}
// ---- Crawler (10×10): walks around block perimeters (floors, walls, ceilings). Its centre keeps 8 px from the surface,
// so on a floor a standing Buster shot passes over it; dash shots, charge shots and ground weapons hit.
class Crawler extends Enemy {
    constructor(x, y) {
        super(x, y, 10, 10, 2);
        this.sx = x;
        this.sy = y - 8;
        this.u = 0;
        this.corner = false;
        this.falling = false;
        const c = Math.floor(this.sx / 16), r = Math.floor(this.sy / 16);
        const normal = [[0, 1], [0, -1], [-1, 0], [1, 0]].find(([a, b]) => this.solid(c + a, r + b));
        if (normal)
            [this.nx, this.ny] = normal;
        else {
            this.nx = 0;
            this.ny = 1;
            this.falling = true;
        }
        const tx = -this.ny, ty = this.nx, toward = (cx(G.player) - this.sx) * tx + (cy(G.player) - this.sy) * ty;
        this.dx = toward >= 0 ? tx : -tx;
        this.dy = toward >= 0 ? ty : -ty;
        this.place(this.sx, this.sy);
    }
    solid(c, r) { return solidAt(c * 16 + 8, r * 16 + 8); }
    place(px, py) { this.x = px - this.w / 2; this.y = py - this.h / 2; }
    think() {
        if (this.falling) {
            this.fall();
            return;
        }
        if (this.distP() > 200)
            return;
        this.u += 0.7;
        const len = this.corner ? 16 + 4 * Math.PI : 16;
        if (this.u >= len) {
            this.arrive();
            this.u = 0;
        }
        this.place(...this.pathPoint());
    }
    // Position along the current move: a 16 px straight, or 8 px + a radius-8 quarter arc around the corner + 8 px.
    pathPoint() {
        const { sx, sy, dx, dy, nx, ny, u } = this;
        if (!this.corner || u <= 8)
            return [sx + dx * u, sy + dy * u];
        const kx = sx + dx * 8 + nx * 8, ky = sy + dy * 8 + ny * 8, arc = 4 * Math.PI;
        if (u < 8 + arc) {
            const a = (u - 8) / 8;
            return [kx - nx * 8 * Math.cos(a) + dx * 8 * Math.sin(a), ky - ny * 8 * Math.cos(a) + dy * 8 * Math.sin(a)];
        }
        const e = u - 8 - arc;
        return [kx + dx * 8 + nx * e, ky + dy * 8 + ny * e];
    }
    // At a cell centre: commit the finished move, then pick the next one (inner corners turn in place).
    arrive() {
        if (this.corner) {
            this.sx += this.dx * 16 + this.nx * 16;
            this.sy += this.dy * 16 + this.ny * 16;
            const [ox, oy] = [this.dx, this.dy];
            this.dx = this.nx;
            this.dy = this.ny;
            this.nx = -ox;
            this.ny = -oy;
        }
        else {
            this.sx += this.dx * 16;
            this.sy += this.dy * 16;
        }
        this.corner = false;
        const c = Math.floor(this.sx / 16), r = Math.floor(this.sy / 16);
        if (!this.solid(c + this.nx, r + this.ny)) {
            this.falling = true;
            this.nx = 0;
            this.ny = 1;
            return;
        }
        for (let i = 0; i < 3 && this.solid(c + this.dx, r + this.dy); i++) {
            const [ox, oy] = [this.nx, this.ny];
            this.nx = this.dx;
            this.ny = this.dy;
            this.dx = -ox;
            this.dy = -oy;
        }
        if (!this.solid(c + this.dx + this.nx, r + this.dy + this.ny))
            this.corner = true;
    }
    fall() {
        this.vy = Math.min(this.vy + GRAV, MAXFALL);
        if (moveY(this, this.vy) && this.vy > 0) {
            this.falling = false;
            this.vy = 0;
            this.u = 0;
            this.nx = 0;
            this.ny = 1;
            if (this.dy) {
                this.dx = this.face;
                this.dy = 0;
            }
            this.sx = Math.floor(cx(this) / 16) * 16 + 8;
            this.sy = Math.floor((this.y + this.h) / 16) * 16 - 8;
            this.place(this.sx, this.sy);
        }
        if (this.y > G.level.h * 16 + 32) {
            this.dead = true;
            if (this.spawn)
                this.spawn.ent = null;
        }
    }
    // Rotation index: 0 floor, 1 right wall... follows the surface normal; the arc switches pose halfway round.
    pose() {
        let nx = this.nx, ny = this.ny, dx = this.dx, dy = this.dy;
        if (this.corner && this.u > 8 + 2 * Math.PI) {
            [nx, ny, dx, dy] = [-dx, -dy, nx, ny];
        }
        const rot = ny > 0 ? 0 : nx < 0 ? 1 : ny < 0 ? 2 : 3;
        const fwd = [[1, 0], [0, 1], [-1, 0], [0, -1]][rot];
        return { rot, mirror: fwd[0] !== dx || fwd[1] !== dy };
    }
    draw() {
        const { rot, mirror } = this.pose(), S = rosterSprites(G.level.theme);
        const set = mirror ? S.crawlerM : S.crawler;
        drawW(set[rot * 2 + ((this.t >> 3) & 1)], cx(this), cy(this), false, this.fl());
    }
}
// ---- Shellguard (16×15): shut armor deflects every shot; it opens near Giga to fire a three-way spread.
class Shellguard extends Enemy {
    constructor(x, y) { super(x, y, 16, 15, 3); this.mode = 0; this.timer = 70; }
    hurt(s) { return this.mode === 2 ? super.hurt(s) : 'deflect'; }
    think() {
        this.physics();
        if (this.mode === 0) {
            if (this.distP() < 140 && --this.timer <= 0) {
                this.mode = 1;
                this.timer = 12;
                this.facePlayer();
            }
            return;
        }
        if (--this.timer > 0) {
            if (this.mode === 2 && this.timer === 34)
                this.fire();
            return;
        }
        if (this.mode === 1) {
            this.mode = 2;
            this.timer = 48;
        }
        else if (this.mode === 2) {
            this.mode = 3;
            this.timer = 8;
        }
        else {
            this.mode = 0;
            this.timer = 80 + rndi(0, 30);
        }
    }
    fire() {
        const mx = cx(this) + this.face * 6, my = this.y + 6;
        for (const a of [-0.38, 0, 0.38]) {
            G.eshots.push(new EShot('bullet', mx, my, Math.cos(a) * 2 * this.face, -Math.sin(a) * 2 - 0.1, { solid: G.level.h > 14 }));
        }
        SFX('eshot', this);
    }
    draw() {
        const f = this.mode === 0 ? 0 : this.mode === 2 ? 2 : 1;
        drawW(rosterSprites(G.level.theme).shell[f], cx(this), this.y + this.h, this.face < 0, this.fl());
    }
}
// ---- Lancer (18×30): a tower shield covers its front below the helmet; it turns slowly, so jump over it or hit the
// helmet with a jumping shot. Close in front it rears back, lunges with its lance and is open while it recovers.
class Lancer extends Enemy {
    constructor(x, y) { super(x, y, 18, 30, 6); this.dmg = 3; this.mode = 'walk'; this.timer = 0; this.behind = 0; this.cool = 40; this.loot = 2; this.facePlayer(); }
    guarding() { return this.mode === 'walk' || this.mode === 'windup'; }
    // A full charge (or stronger) knocks the shield aside instead of hurting: the Lancer staggers open.
    hurt(s) {
        const front = (cx(s) - cx(this)) * this.face > 0, helmet = cy(s) < this.y + 9;
        if (!this.guarding() || !front || helmet)
            return super.hurt(s);
        if (s.kind !== 'charge2' && s.kind !== 'charge3')
            return 'deflect';
        this.mode = 'recover';
        this.timer = 48;
        this.vx = 0;
        this.flash = 4;
        this.x -= this.face * 4;
        spawnFx('hit', cx(s), cy(s));
        SFX('crack');
        return true;
    }
    think() {
        const ahead = (cx(G.player) - cx(this)) * this.face > 0;
        if (this.cool > 0)
            this.cool--;
        if (this.mode === 'walk')
            this.walk(ahead);
        else if (--this.timer <= 0)
            this.advance();
        this.physics();
        if (this.mode === 'lunge' && (this.hitWall || this.atEdge()))
            this.vx = 0;
    }
    atEdge() { return this.onGround && !solidAt(this.face > 0 ? this.x + this.w + 1 : this.x - 1, this.y + this.h + 4); }
    walk(ahead) {
        this.vx = 0;
        if (this.distP() > 190)
            return;
        this.behind = ahead ? 0 : this.behind + 1;
        if (this.behind > 34) {
            this.face = -this.face;
            this.behind = 0;
        }
        const dy = Math.abs(cy(G.player) - cy(this));
        if (ahead && this.cool <= 0 && this.distP() < 76 && dy < 28) {
            this.mode = 'windup';
            this.timer = 22;
            return;
        }
        if (ahead && this.distP() > 30 && !this.atEdge())
            this.vx = this.face * 0.45;
    }
    advance() {
        if (this.mode === 'windup') {
            this.mode = 'lunge';
            this.timer = 16;
            this.vx = this.face * 3.2;
            this.thrust();
            SFX('slash', this);
        }
        else if (this.mode === 'lunge') {
            this.mode = 'recover';
            this.timer = 34;
            this.vx = 0;
        }
        else {
            this.mode = 'walk';
            this.cool = 70;
        }
    }
    // The lance is a piercing hitbox that rides the Lancer's front for the lunge (drawn by the Lancer itself).
    thrust() {
        const self = this;
        G.eshots.push(new EShot('lance', 0, 0, 0, 0, {
            w: 16, h: 6, dmg: 3, life: 17, big: true, pierce: true, drw: () => { },
            upd: s => { if (self.dead || self.mode !== 'lunge') {
                s.dead = true;
                return;
            } s.x = self.face > 0 ? self.x + self.w : self.x - 16; s.y = self.y + 14; },
        }));
    }
    draw() {
        const S = rosterSprites(G.level.theme).lancer;
        const f = this.mode === 'windup' ? 2 : this.mode === 'lunge' ? 3 : this.mode === 'recover' ? 4 : this.vx ? (this.t >> 3) & 1 : 0;
        drawW(S[f], cx(this), this.y + this.h, this.face < 0, this.fl());
    }
}
// ---- Bomber (24×14): patrols at its marker height and drops bombs when it passes over Giga.
class Bomber extends Enemy {
    constructor(x, y) { super(x, y - 4, 24, 14, 4); this.baseY = this.y; this.x0 = x; this.cool = 50; this.bay = 0; }
    think() {
        const P = G.player, dx = cx(P) - cx(this);
        this.y = this.baseY + Math.sin(this.t * 0.07) * 3;
        if (this.distP() > 210) {
            this.vx = 0;
            return;
        }
        if (Math.abs(dx) > 18)
            this.face = dx < 0 ? -1 : 1;
        this.vx = approach(this.vx, this.face * 1.05, 0.04);
        const nx = cx(this) + this.vx;
        if (Math.abs(nx - this.x0) > 120 || solidAt(nx + this.face * 14, cy(this)))
            this.vx = 0;
        this.x += this.vx;
        if (this.cool > 0)
            this.cool--;
        if (this.bay > 0 && --this.bay === 6)
            this.drop();
        if (!this.bay && !this.cool && Math.abs(dx - this.vx * 18) < 14 && P.y > this.y + this.h)
            this.bay = 16;
    }
    drop() {
        G.eshots.push(new EShot('bomb', cx(this), this.y + this.h + 2, this.vx * 0.6, 0.6, { w: 8, h: 8, grav: 0.14, upd: explosiveUpdate, drw: rosterShotDraw('bomb', 2) }));
        this.cool = 70;
        SFX('missile', this);
    }
    draw() {
        const S = rosterSprites(G.level.theme).bomber;
        drawW(S[(this.bay > 0 ? 2 : 0) + ((this.t >> 2) & 1)], cx(this), cy(this), this.face < 0, this.fl());
    }
}
// ---- Juggernaut (30×34): slow heavy walker. Alternates a stomp (crouch tell, hop, two floor waves to jump over)
// with a lobbed mortar shell. Contact hurts 4; worth several loot rolls.
class Juggernaut extends Enemy {
    constructor(x, y) { super(x, y, 30, 34, 16); this.dmg = 4; this.mode = 'idle'; this.timer = 70; this.next = 0; this.loot = 3; }
    think() {
        if (this.mode === 'idle') {
            this.vx = 0;
            if (this.distP() < 200) {
                this.mode = 'walk';
                this.facePlayer();
            }
        }
        else if (this.mode === 'walk')
            this.walk();
        else if (this.mode === 'air') {
            if (this.onGround && this.vy >= 0)
                this.land();
        }
        else if (--this.timer <= 0)
            this.advance();
        this.physics();
    }
    walk() {
        if (this.t % 60 === 0)
            this.facePlayer();
        const edge = this.onGround && !solidAt(this.face > 0 ? this.x + this.w + 1 : this.x - 1, this.y + this.h + 4);
        this.vx = edge ? 0 : this.face * 0.35;
        if (this.hitWall)
            this.face = -this.face;
        if (--this.timer > 0)
            return;
        this.vx = 0;
        this.facePlayer();
        if (this.next === 0) {
            this.mode = 'crouch';
            this.timer = 26;
        }
        else {
            this.mode = 'aim';
            this.timer = 22;
        }
        this.next ^= 1;
    }
    advance() {
        if (this.mode === 'crouch') {
            this.mode = 'air';
            this.vy = -4.4;
            this.vx = this.face * 0.7;
            this.onGround = false;
            SFX('jump', this);
        }
        else if (this.mode === 'aim') {
            this.mode = 'fire';
            this.timer = 18;
            this.lob();
        }
        else {
            this.mode = 'walk';
            this.timer = 110 + rndi(0, 40);
        }
    }
    land() {
        this.mode = 'land';
        this.timer = 22;
        this.vx = 0;
        SFX('stomp', this);
        if (!farOffCamera(this, 0))
            G.shake = 10;
        for (const d of [-1, 1]) {
            G.eshots.push(new EShot('wave', cx(this) + d * 14, this.y + this.h - 5, d * 2.3, 0, { w: 12, h: 10, dmg: 3, life: 80, big: true, pierce: true, upd: groundWaveUpdate, drw: rosterShotDraw('wave', 2) }));
        }
    }
    lob() {
        const mx = cx(this) + this.face * 6, my = this.y + 2, dx = cx(G.player) - mx;
        const vx = clamp(dx / 64, -2.4, 2.4) || this.face * 0.5;
        G.eshots.push(new EShot('shell', mx, my, vx, -3.9, { w: 8, h: 8, grav: 0.12, upd: explosiveUpdate, drw: rosterShotDraw('shellShot', 2) }));
        SFX('missile', this);
    }
    kill() { super.kill(); bigEnemyDeath(this); }
    draw() {
        const S = rosterSprites(G.level.theme).juggernaut, m = this.mode;
        const f = m === 'crouch' || m === 'land' ? 2 : m === 'air' ? 3 : m === 'aim' || m === 'fire' ? 4 : this.vx ? (this.t >> 4) & 1 : 0;
        drawW(S[f], cx(this), this.y + this.h, this.face < 0, this.fl());
    }
}
function bigEnemyDeath(e) {
    for (let i = 0; i < 4; i++)
        spawnFx('boom', e.x + rnd(0, e.w), e.y + rnd(0, e.h));
    if (!farOffCamera(e, 0))
        G.shake = 8;
    SFX('bigexplode');
}
// ---- Hive Carrier (40×22): drifts above the route toward Giga and releases Gnats, keeping up to three alive.
class HiveCarrier extends Enemy {
    constructor(x, y) {
        super(x, y - 4, 40, 22, 12);
        this.dmg = 3;
        this.baseY = this.y;
        this.x0 = x;
        this.timer = 60;
        this.bay = 0;
        this.brood = [];
        this.loot = 3;
    }
    think() {
        this.y = this.baseY + Math.sin(this.t * 0.03) * 6;
        if (this.distP() > 230)
            return;
        const dx = cx(G.player) - cx(this);
        this.face = dx < 0 ? -1 : 1;
        this.vx = approach(this.vx, Math.abs(dx) > 40 ? this.face * 0.4 : 0, 0.02);
        if (Math.abs(cx(this) + this.vx - this.x0) > 128)
            this.vx = 0;
        this.x += this.vx;
        this.brood = this.brood.filter(g => !g.dead);
        if (this.bay > 0) {
            if (--this.bay === 8)
                this.release();
            return;
        }
        if (--this.timer <= 0) {
            this.timer = 120;
            if (this.brood.length < 3)
                this.bay = 22;
        }
    }
    release() {
        const g = new Gnat(cx(this), this.y + this.h + 8, this);
        this.brood.push(g);
        G.ents.push(g);
        SFX('hive', this);
    }
    kill() { super.kill(); bigEnemyDeath(this); }
    draw() {
        const S = rosterSprites(G.level.theme).carrier;
        drawW(S[(this.bay > 0 ? 2 : 0) + ((this.t >> 3) & 1)], cx(this), cy(this), this.face < 0, this.fl());
    }
}
function spawnRosterEnemy(k, x, y) {
    switch (k) {
        case 'g': return new Gnat(x, y);
        case 'c': return new Crawler(x, y);
        case 's': return new Shellguard(x, y);
        case 'l': return new Lancer(x, y);
        case 'b': return new Bomber(x, y);
        case 'J': return new Juggernaut(x, y);
        case 'H': return new HiveCarrier(x, y);
    }
    return null;
}
