'use strict';
// ---------- Boss base + Goliath (intro), Cinder Mantis (fire), Glacier Tortoise (ice) ----------
const ROOM = () => { const x = G.level.bossRoomX; return { l: x + 16, r: x + 240, mid: x + 128, floor: 176, top: 32 }; };
SPR.boss = {};

class Boss {
  constructor(x, w, h, name) {
    this.boss = true; this.enemy = true; this.w = w; this.h = h;
    this.x = x - w / 2; this.y = G.camy - h - 16;
    this.hp = 0; this.maxhp = 28; this.state = 'enter'; this.t = 0; this.inv = 0; this.flash = 0;
    this.face = -1; this.dmg = 4; this.weak = -1; this.vx = 0; this.vy = 0; this.name = name;
    this.ai = 'idle'; this.aiT = 0; this.stun = 0; this.cool = 50; this.onGround = false; this.intangible = true;
  }
  hurt(s) {
    if (this.state === 'dying') return false;
    if (this.state !== 'fight' || this.inv > 0) return 'deflect';
    if (this.guard && this.guard(s)) return 'deflect';
    let d = s.weapon === 0 ? (s.kind === 'pellet' ? 1 : s.kind === 'charge1' ? 2 : 3) : (s.weapon === this.weak ? 4 : 1);
    if (this.dmgMod) d = this.dmgMod(s, d);
    this.hp -= d; this.flash = 6; this.inv = s.weapon === this.weak ? 30 : 12;
    SFX('bosshit'); spawnFx('hit', cx(s), cy(s));
    if (s.weapon === this.weak && this.onWeak) this.onWeak();
    if (this.hp <= 0) { this.hp = 0; this.onZero(); }
    return true;
  }
  onZero() { this.die(); }
  die() {
    this.state = 'dying'; this.t = 0; this.intangible = true;
    G.eshots = []; Music.stop(); SFX('bigexplode');
    if (this.onDie) this.onDie();
  }
  facePlayer() { this.face = cx(G.player) < cx(this) ? -1 : 1; }
  setAI(n) { this.ai = n; this.aiT = 0; }
  atWall() { const R = ROOM(); return (this.vx < 0 && this.x <= R.l + 1) || (this.vx > 0 && this.x + this.w >= R.r - 1); }
  physics() {
    this.vy = Math.min(this.vy + GRAV, 7);
    this.hitWall = moveX(this, this.vx);
    this.onGround = false;
    if (moveY(this, this.vy)) { if (this.vy > 0) this.onGround = true; this.vy = 0; }
  }
  start() { this.state = 'fight'; this.intangible = false; this.setAI('idle'); }
  update() {
    this.t++;
    if (this.flash > 0) this.flash--;
    if (this.inv > 0) this.inv--;
    if (this.state === 'enter') { this.enter(); return; }
    if (this.state === 'pose') { if (++this.aiT > 45) this.state = 'ready'; return; }
    if (this.state === 'ready') return;
    if (this.state === 'dying') {
      if (this.t % 4 === 0) spawnFx('boom', this.x + rnd(0, this.w), this.y + rnd(0, this.h));
      if (this.t % 10 === 0) SFX('explode');
      if (this.t === 100) {
        this.dead = true; SFX('bigexplode'); G.shake = 10;
        for (let i = 0; i < 16; i++) {
          const a = (i % 8) / 8 * Math.PI * 2, sp = i < 8 ? 1.3 : 2.6;
          G.fx.push(new DeathOrb(cx(this), cy(this), Math.cos(a) * sp, Math.sin(a) * sp, 1));
        }
        G.bossDefeated = true;
      }
      return;
    }
    if (this.stun > 0) { this.stun--; this.vx = 0; this.physics(); return; }
    this.fight();
  }
  enter() {
    const R = ROOM();
    this.vy = Math.min(this.vy + 0.3, 7); this.y += this.vy;
    if (this.y + this.h >= R.floor) {
      this.y = R.floor - this.h; this.vy = 0; this.onGround = true;
      this.state = 'pose'; this.aiT = 0; SFX('stomp'); G.shake = 6;
    }
  }
  fl() { return this.flash > 0 && (this.flash & 2) ? '#ffffff' : null; }
}

// ===== GOLIATH MK-II : heavy walker mech =====
function goliathSprites() {
  if (SPR.boss.goliath) return SPR.boss.goliath;
  const Y = pal3('#d8a020'), Gd = [GREY[2], GREY[0], '#2a2c38'], D = '#2a2a38';
  const art = (o) => mkSpr(paint(54, 50, p => {
    const c = o.crouch ? 4 : 0, lf = o.walk || 0;
    p.bev(13, 30 + c - (lf > 0 ? 2 : 0), 8, 12 - c, Gd); p.bev(9 - (lf > 0 ? 2 : 0), 41 - (lf > 0 ? 2 : 0), 14, 7, Gd);
    p.bev(26, 30 + c - (lf < 0 ? 2 : 0), 9, 12 - c, GREY); p.bev(24 + (lf < 0 ? 2 : 0), 41 - (lf < 0 ? 2 : 0), 16, 7, GREY);
    p.r(12, 28 + c, 26, 4, D);
    p.bev(5, 2 + c, 16, 10, GREY);
    for (let i = 0; i < 3; i++) { p.r(8 + i * 4, 4 + c, 3, 3, '#ff4040'); p.px(8 + i * 4, 4 + c, '#ffb0b0'); }
    p.bev(7, 10 + c, 32, 20, Y);
    for (let i = 0; i < 32; i += 4) p.r(7 + i, 25 + c, 2, 3, '#1a1a1a');
    p.hl(7, 24 + c, 32, Y[2]);
    p.r(10, 14 + c, 10, 1, Y[2]); p.r(10, 17 + c, 10, 1, Y[2]); p.r(10, 20 + c, 10, 1, Y[2]);
    p.bev(25, 12 + c, 12, 9, pal3('#3a90c8')); p.r(27, 13 + c, 4, 2, '#c0f0ff'); p.r(31, 16 + c, 4, 2, '#ff3030');
    p.bev(31, 15 + c, 9, 9, Y);
    p.bev(36, 19 + c, 14, 8, GREY); p.r(48, 20 + c, 2, 6, D); p.hl(38, 22 + c, 10, GREY[2]);
    if (o.shoot) p.r(50, 19 + c, 3, 8, '#ffe060');
  }), 26, 49);
  return SPR.boss.goliath = { idle: art({}), walk0: art({ walk: 1 }), walk1: art({ walk: -1 }), shoot: art({ shoot: 1 }), crouch: art({ crouch: 1 }) };
}
class Goliath extends Boss {
  constructor(x) { super(x, 34, 40, 'GOLIATH MK-II'); this.S = goliathSprites(); }
  fight() {
    const P = G.player;
    switch (this.ai) {
      case 'idle':
        this.vx = 0; this.facePlayer();
        if (++this.aiT > this.cool) {
          const r = Math.random();
          this.setAI(r < 0.28 ? 'walk' : r < 0.52 ? 'cannon' : r < 0.76 ? 'missile' : 'jump');
          this.cool = this.hp < 14 ? 26 : 44;
        }
        break;
      case 'walk':
        this.vx = this.face * 0.7;
        if (this.aiT % 24 === 0) { SFX('stomp'); G.shake = 2; }
        if (++this.aiT > 70 || this.atWall()) this.setAI('idle');
        break;
      case 'cannon':
        this.vx = 0;
        if (this.aiT % 22 === 12 && this.aiT < 70) {
          const mx = cx(this) + this.face * 24, my = this.y + 22;
          const base = Math.atan2(cy(P) - my, cx(P) - mx);
          for (const da of [-0.28, 0, 0.28]) G.eshots.push(new EShot('ball', mx, my, Math.cos(base + da) * 2.3, Math.sin(base + da) * 2.3, { w: 8, h: 8, dmg: 3 }));
          SFX('eshot');
        }
        if (++this.aiT > 80) this.setAI('idle');
        break;
      case 'missile':
        if (this.aiT === 10 || this.aiT === 34) {
          const s = new EShot('missile', cx(this) - this.face * 10, this.y + 4, this.face * 1.5, -3, { w: 10, h: 6, dmg: 3, life: 260, upd: homingMissile });
          G.eshots.push(s); SFX('missile');
        }
        if (++this.aiT > 70) this.setAI('idle');
        break;
      case 'jump':
        if (this.aiT === 0) { this.vy = -6.5; this.vx = clamp((cx(P) - cx(this)) / 52, -2.4, 2.4); }
        this.aiT++;
        if (this.onGround && this.aiT > 5) {
          SFX('stomp'); G.shake = 8; this.vx = 0;
          for (const d of [-1, 1]) G.eshots.push(new EShot('shock', cx(this) + d * 14, ROOM().floor - 7, d * 2.6, 0, { w: 12, h: 12, dmg: 3, life: 140, big: true, upd: groundWave }));
          this.setAI('idle');
        }
        break;
    }
    this.physics();
  }
  draw() {
    let s = this.S.idle;
    if (!this.onGround) s = this.S.crouch;
    else if (this.ai === 'walk') s = (this.aiT >> 3) & 1 ? this.S.walk0 : this.S.walk1;
    else if (this.ai === 'cannon' && this.aiT % 22 > 10 && this.aiT % 22 < 16) s = this.S.shoot;
    drawW(s, cx(this), this.y + this.h + 1, this.face < 0, this.fl());
  }
}
function homingMissile(s) {
  if (s.t < 22) { s.vy += 0.12; }
  else {
    const P = G.player, a = Math.atan2(cy(P) - cy(s), cx(P) - cx(s));
    let cur = Math.atan2(s.vy, s.vx), da = a - cur;
    while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    cur += clamp(da, -0.05, 0.05);
    s.vx = Math.cos(cur) * 2.3; s.vy = Math.sin(cur) * 2.3;
    if (s.t % 6 === 0) spawnFx('dust', cx(s) - s.vx * 3, cy(s));
  }
  s.x += s.vx; s.y += s.vy;
  if (solidAt(cx(s), cy(s)) && s.t > 10) { s.dead = true; spawnFx('boom', cx(s), cy(s)); }
}
function groundWave(s) {
  s.x += s.vx;
  if (solidAt(s.vx > 0 ? s.x + s.w : s.x, s.y + 4)) { s.dead = true; spawnFx('hit', cx(s), cy(s)); }
}

// ===== CINDER MANTIS : fire stage =====
function mantisSprites() {
  if (SPR.boss.mantis) return SPR.boss.mantis;
  const M = pal3('#c03020'), O = pal3('#e87a20'), B = '#ffd040', BL = '#fff4a0', E = '#80ff40', D = '#2a1010';
  const art = (pose) => mkSpr(paint(46, 46, p => {
    const air = pose === 'hop';
    p.dith(3, 11, 15, 9, '#ffb060'); p.hl(3, 11, 15, '#ffd0a0');
    if (air) { p.r(12, 30, 3, 6, M[2]); p.r(7, 34, 7, 3, M[2]); }
    else { p.r(13, 30, 3, 8, M[2]); p.r(11, 37, 3, 7, M[2]); p.r(9, 43, 7, 2, D); }
    p.bev(5, 24, 17, 9, M); p.vl(9, 25, 7, M[2]); p.vl(13, 25, 7, M[2]); p.vl(17, 25, 7, M[2]);
    p.bev(16, 14, 12, 15, M); p.r(18, 16, 8, 3, O[0]); p.r(19, 21, 6, 1, M[2]);
    if (air) { p.r(24, 29, 3, 6, M[0]); p.r(26, 33, 7, 3, M[0]); }
    else { p.r(24, 29, 3, 9, M[0]); p.r(26, 37, 3, 7, M[0]); p.r(25, 43, 8, 2, D); }
    p.bev(22, 4, 13, 11, O); p.r(29, 6, 6, 5, pose === 'hurt' ? '#ffffff' : E); p.px(33, 7, '#e0ffc0');
    p.r(33, 12, 4, 3, O[2]);
    for (let i = 0; i < 6; i++) { p.px(24 - i, 3 - (i >> 1), O[1]); p.px(28 - (i >> 1), 3 - (i >> 1), O[1]); }
    if (pose === 'slash') {
      p.r(26, 17, 8, 3, M[0]);
      p.r(33, 15, 11, 4, B); p.hl(34, 15, 10, BL); p.px(44, 16, B);
    } else if (pose === 'throw') {
      p.r(26, 8, 3, 10, M[0]); p.r(25, 0, 4, 9, B); p.vl(26, 0, 8, BL);
    } else {
      p.r(26, 16, 5, 3, M[0]); p.r(30, 11, 3, 7, M[0]);
      p.r(31, 9, 4, 2, B); p.r(34, 10, 4, 2, B); p.r(37, 11, 3, 4, B); p.r(38, 15, 3, 7, B); p.r(37, 22, 2, 2, B);
      p.vl(38, 12, 9, BL);
    }
  }), 22, 45);
  return SPR.boss.mantis = { idle: art('idle'), hop: art('hop'), slash: art('slash'), throw: art('throw'), hurt: art('hurt') };
}
class Mantis extends Boss {
  constructor(x) { super(x, 20, 34, 'CINDER MANTIS'); this.weak = 2; this.S = mantisSprites(); this.hops = 0; }
  onWeak() { this.stun = 32; this.setAI('idle'); }
  fight() {
    const P = G.player, R = ROOM();
    switch (this.ai) {
      case 'idle':
        this.vx = 0; this.facePlayer();
        if (++this.aiT > this.cool) {
          const r = Math.random();
          this.setAI(r < 0.25 ? 'hop' : r < 0.5 ? 'slash' : r < 0.78 ? 'crescent' : 'leap');
          this.hops = 0; this.cool = this.hp < 14 ? 18 : 34;
        }
        break;
      case 'hop':
        if (this.onGround && this.aiT > 2) {
          if (this.hops >= 2) { this.setAI('idle'); break; }
          this.facePlayer(); this.vy = -4.2; this.vx = this.face * 1.9; this.hops++;
        }
        this.aiT++;
        break;
      case 'slash':
        if (this.aiT < 18) { this.vx = 0; if (this.aiT === 0) this.facePlayer(); }
        else { if (this.aiT === 18) SFX('slash'); this.vx = this.face * 4.4; if (this.aiT % 3 === 0) spawnFx('dust', cx(this) - this.face * 8, this.y + this.h - 2); }
        if (++this.aiT > 80 || (this.aiT > 20 && this.atWall())) this.setAI('idle');
        break;
      case 'crescent':
        this.vx = 0;
        if (this.aiT === 16 || (this.hp < 14 && this.aiT === 34)) {
          G.eshots.push(new EShot('fire', cx(this) + this.face * 12, this.y + 4, this.face * 2.6, -3.4, { w: 10, h: 10, dmg: 3, upd: fireArc }));
          SFX('fire');
        }
        if (++this.aiT > 50) this.setAI('idle');
        break;
      case 'leap':
        if (this.aiT === 0) {
          const tx = cx(this) < R.mid ? R.r - 30 : R.l + 30;
          this.vy = -7; this.vx = (tx - cx(this)) / 56; this.face = sign(this.vx) || 1;
        }
        if (!this.onGround && (this.aiT === 18 || this.aiT === 28 || this.aiT === 38)) {
          const [vx, vy] = aimAt(cx(this), cy(this), 3);
          G.eshots.push(new EShot('fire', cx(this), cy(this), vx, vy, { w: 10, h: 10, dmg: 3 }));
          SFX('fire');
        }
        this.aiT++;
        if (this.onGround && this.aiT > 5) { this.vx = 0; this.setAI('idle'); }
        break;
    }
    this.physics();
  }
  draw() {
    let s = this.S.idle;
    if (this.stun > 0) s = this.S.hurt;
    else if (!this.onGround) s = this.ai === 'leap' ? this.S.throw : this.S.hop;
    else if (this.ai === 'slash') s = this.aiT < 18 && (this.aiT & 2) ? this.S.idle : this.S.slash;
    else if (this.ai === 'crescent' && this.aiT < 20) s = this.S.throw;
    drawW(s, cx(this), this.y + this.h + 1, this.face < 0, this.fl());
  }
}
function fireArc(s) {
  s.vy += 0.18; s.x += s.vx; s.y += s.vy;
  if (s.y + s.h >= ROOM().floor) {
    s.dead = true; SFX('fire');
    for (const d of [-1, 1]) G.eshots.push(new EShot('flame', cx(s), ROOM().floor - 7, d * 2.4, 0, { w: 10, h: 14, dmg: 3, life: 70, big: true, upd: groundWave }));
  }
}

// ===== GLACIER TORTOISE : ice stage =====
function tortoiseSprites() {
  if (SPR.boss.tortoise) return SPR.boss.tortoise;
  const S = pal3('#a8d4f0'), C = '#e8f8ff', Cd = '#4a90d0', B = pal3('#3a5a8a'), E = '#ff4040', D = '#18203a';
  const art = (pose) => mkSpr(paint(54, 44, p => {
    if (pose === 'shell0' || pose === 'shell1') {
      const f = pose === 'shell1';
      for (let y = 0; y < 22; y++) {
        const hw = Math.round(18 * Math.sqrt(Math.max(0, 1 - ((y - 10.5) / 11.2) ** 2)));
        p.hl(26 - hw, 20 + y, hw * 2, y < 4 ? S[1] : y > 17 ? S[2] : S[0]);
      }
      for (let i = 0; i < 4; i++) { const x = 10 + ((i * 9 + (f ? 4 : 0)) % 32); p.r(x, 22, 3, 18, Cd); p.px(x, 22, C); }
      return;
    }
    const lift = pose === 'stomp' ? 2 : 0, lw = pose === 'walk' ? 2 : 0;
    p.bev(9 - lw, 31, 9, 9, B); p.r(7 - lw, 39, 12, 3, D);
    p.bev(31 + lw, 31, 9, 9, B); p.r(30 + lw, 39, 13, 3, D);
    for (let y = 0; y < 24; y++) {
      const hw = Math.round(21 * Math.sqrt(Math.max(0, 1 - ((23 - y) / 24) ** 2)));
      p.hl(24 - hw, 9 + y, hw * 2, y < 3 ? S[1] : S[0]);
    }
    p.r(3, 31, 42, 3, S[2]);
    p.hl(7, 22, 34, Cd); p.vl(15, 13, 9, Cd); p.vl(33, 13, 9, Cd); p.vl(24, 22, 9, Cd); p.hl(12, 12, 24, Cd);
    for (const [x, hgt] of [[12, 7], [24, 10], [36, 7]]) {
      for (let r = 0; r < hgt; r++) { const w = Math.max(1, Math.round((hgt - r) / 1.6)); p.hl(x - (w >> 1), 12 - r + (x === 24 ? -2 : 0), w, r > hgt - 3 ? '#ffffff' : C); }
    }
    p.bev(40, 18 - lift, 12, 11, B); p.r(41, 16 - lift, 9, 2, C);
    p.r(47, 20 - lift, 3, 3, E); p.px(48, 20 - lift, '#ffc0c0');
    if (pose === 'shoot') { p.r(44, 27 - lift, 8, 4, D); p.px(46, 27 - lift, C); p.px(49, 27 - lift, C); }
    else p.r(43, 26 - lift, 9, 2, B[2]);
  }), 26, 43);
  return SPR.boss.tortoise = { idle: art('idle'), walk: art('walk'), shoot: art('shoot'), stomp: art('stomp'), shell0: art('shell0'), shell1: art('shell1') };
}
class Tortoise extends Boss {
  constructor(x) { super(x, 32, 28, 'GLACIER TORTOISE'); this.weak = 3; this.S = tortoiseSprites(); this.bounces = 0; this.shell = false; this.landed = false; }
  guard() { return this.shell; }
  onWeak() { if (!this.shell) this.stun = 30; }
  setShell(on) {
    if (on === this.shell) return;
    this.shell = on;
    if (on) { this.y += 8; this.h = 20; } else { this.y -= 8; this.h = 28; }
  }
  fight() {
    const P = G.player, R = ROOM();
    switch (this.ai) {
      case 'idle':
        this.vx = 0; this.facePlayer();
        if (++this.aiT > this.cool) {
          const r = Math.random();
          this.setAI(r < 0.36 ? 'spikes' : r < 0.7 ? 'spin' : 'stomp');
          this.cool = this.hp < 14 ? 22 : 40; this.bounces = 0; this.landed = false;
        }
        break;
      case 'spikes':
        if (this.aiT === 14 || this.aiT === 34 || this.aiT === 54) {
          const oy = [-2, 10, -14][Math.floor(this.aiT / 20)];
          G.eshots.push(new EShot('spike', cx(this) + this.face * 24, this.y + 12 + oy, this.face * 3.1, 0, { w: 10, h: 6, dmg: 3 }));
          SFX('ice');
        }
        if (++this.aiT > 72) this.setAI('idle');
        break;
      case 'spin':
        if (this.aiT < 20) { this.vx = 0; if (this.aiT === 6) this.setShell(true); }
        else {
          if (this.aiT === 20) { this.facePlayer(); SFX('dash'); }
          this.vx = this.face * (this.hp < 14 ? 4.2 : 3.5);
          if (this.hitWall || this.atWall()) {
            this.face = -this.face; this.bounces++; SFX('stomp'); G.shake = 3;
            if (this.bounces >= 3) { this.vx = 0; this.setShell(false); this.setAI('idle'); }
          }
        }
        this.aiT++;
        break;
      case 'stomp':
        if (this.aiT === 0) { this.vy = -6.2; this.vx = 0; }
        this.aiT++;
        if (this.onGround && this.aiT > 5 && !this.landed) {
          this.landed = true; SFX('stomp'); G.shake = 10;
          const xs = [cx(P), R.l + rnd(10, 70), R.mid + rnd(-30, 30), R.r - rnd(10, 70)];
          if (this.hp < 14) xs.push(cx(P) + rndi(0, 1) * 64 - 32);
          xs.forEach((x, i) => G.eshots.push(new EShot('icicle', x, R.top + 8, 0, 0, { w: 8, h: 16, dmg: 3, big: true, delay: 10 + i * 8, upd: fallingIcicle })));
        }
        if (this.aiT > 80) this.setAI('idle');
        break;
    }
    this.physics();
  }
  draw() {
    let s = this.S.idle;
    if (this.shell) s = (this.t >> 2) & 1 ? this.S.shell0 : this.S.shell1;
    else if (!this.onGround) s = this.S.stomp;
    else if (this.ai === 'spikes' && this.aiT % 20 > 10) s = this.S.shoot;
    drawW(s, cx(this), this.y + this.h + (this.shell ? 2 : 1), this.face < 0, this.fl());
  }
}
function fallingIcicle(s) {
  if (s.t < s.o.delay) { s.x += (s.t & 2) ? 0.5 : -0.5; return; }
  s.vy = Math.min(s.vy + 0.3, 6); s.y += s.vy;
  if (s.y + s.h >= ROOM().floor) { s.dead = true; spawnFx('hit', cx(s), s.y + s.h); SFX('ice'); }
}
