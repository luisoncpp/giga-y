'use strict';
// ---------- Player: Nova (run, dash, dash-jump, wall slide/kick, charge buster, special weapons) ----------
const WALK = 1.5, DASH = 3.5, JUMPV = -5.2, GRAV = 0.25, MAXFALL = 5.5, WALLSLIDE = 1.1, KICKV = -5.0;
const CH1 = 32, CH2 = 88;
const WPN = [
  { name: 'NOVA BUSTER', boss: null, cost: 0 },
  { name: 'BLAZE ARC', boss: 'mantis', cost: 2 },
  { name: 'CRYO SHIELD', boss: 'tortoise', cost: 3 },
  { name: 'SPARK SEEKER', boss: 'serpent', cost: 1 },
];
const hasWeapon = i => i === 0 || !!WPN[i] && !!G.progress[WPN[i].clearField || WPN[i].boss];
G.energy = [28, 28, 28, 28];

class Player {
  constructor(x, y) {
    this.w = 14; this.h = 26;
    this.x = x - 7; this.y = y - 26;
    this.vx = 0; this.vy = 0; this.face = 1;
    this.maxhp = maxPlayerHp(); this.hp = this.maxhp;
    this.state = 'warp'; this.beamY = G.camy - 40; this.stT = 0;
    this.onGround = false; this.dashT = 0; this.dashDir = 1; this.dashJump = false;
    this.airDashT = 0; this.airDashDir = 1; this.airDashUsed = false;
    this.kick = 0; this.wallDir = 0; this.sliding = false;
    this.charge = 0; this.charging = false; this.chargePending = false; this.shootT = 0;
    this.inv = 0; this.hurtT = 0; this.landT = 0; this.runA = 0;
    this.weapon = 0; this.ride = null; this.deadT = 0; this.fxT = 0;
    this.helmetT = 0; this.helmetOutline = 0; this.helmetTarget = null;
  }
  get ch1() { return hasCollectible('armor-arms') ? 24 : CH1; }
  get ch2() { return hasCollectible('armor-arms') ? 64 : CH2; }
  get pal() { return this.weapon; }
  update() {
    this.stT++;
    if (this.state === 'warp') {
      this.beamY += 8;
      if (this.beamY >= this.y + this.h) { this.beamY = this.y + this.h; this.state = 'warpland'; this.stT = 0; SFX('warpin'); }
      return;
    }
    if (this.state === 'warpland') { if (this.stT > 14) { this.state = 'normal'; } return; }
    if (this.state === 'warpout') {
      if (this.stT > 16) this.beamY -= 8;
      return;
    }
    if (this.state === 'dead') { this.deadT++; return; }
    if (this.airDashT > 0 && this.state !== 'normal') this.airDashT = 0;

    if (this.inv > 0) this.inv--;
    if (this.shootT > 0) this.shootT--;
    if (this.landT > 0) this.landT--;

    // ride moving platform
    if (this.ride) {
      const r = this.ride;
      if (!r.dead && this.x + this.w > r.x && this.x < r.x + r.w) { moveX(this, r.dx); this.y = r.y - this.h; }
      this.ride = null;
    }

    const ctl = this.state === 'normal';
    const auto = this.state === 'auto';
    const beganGrounded = this.onGround;
    let dir = ctl ? (btn('right') ? 1 : 0) - (btn('left') ? 1 : 0) : auto ? 1 : 0;
    const iceFloor = this.onGround && groundType(this) === T_ICE;
    let airDashing = this.airDashT > 0;

    if (this.state === 'hurt') {
      this.hurtT--;
      this.vx = -this.face * 0.6;
      if (this.hurtT <= 0) this.state = 'normal';
    } else if (this.kick > 0) {
      this.kick--;
    } else {
      if (dir) this.face = dir;
      if (this.onGround) {
        if (ctl && btnp('dash') && this.dashT === 0) {
          this.dashT = 32; this.dashDir = this.face; SFX('dash');
          spawnFx('dust', cx(this) - this.face * 8, this.y + this.h - 3);
        }
        if (this.dashT > 0) {
          this.dashT--;
          if (!btn('dash') || (dir && dir !== this.dashDir)) this.dashT = 0;
        }
        const target = this.dashT > 0 ? this.dashDir * DASH : dir * WALK;
        this.vx = iceFloor ? approach(this.vx, target, 0.06) : target;
      } else {
        this.vx = airDashing ? this.airDashDir * DASH : dir * (this.dashJump ? DASH : WALK);
      }
    }

    // wall contact
    this.wallDir = 0;
    if (!this.onGround) {
      const midY = this.y + 6, lowY = this.y + this.h - 6;
      if (solidAt(this.x - 2, midY) || solidAt(this.x - 2, lowY)) this.wallDir = -1;
      else if (solidAt(this.x + this.w + 1, midY) || solidAt(this.x + this.w + 1, lowY)) this.wallDir = 1;
    }
    this.sliding = ctl && this.wallDir !== 0 && dir === this.wallDir && this.vy > 0 && this.kick === 0;

    // jumping
    if (ctl && btnp('jump') && this.airDashT === 0) {
      if (this.onGround) {
        this.vy = JUMPV; this.dashJump = this.dashT > 0; this.dashT = 0; this.onGround = false;
        SFX('jump');
      } else if (this.wallDir) {
        this.vy = KICKV; this.kick = 7; this.dashJump = btn('dash');
        this.vx = -this.wallDir * (this.dashJump ? DASH : WALK) * 1.2;
        this.face = -this.wallDir;
        SFX('walljump');
        spawnFx('hit', this.wallDir > 0 ? this.x + this.w + 2 : this.x - 2, this.y + this.h - 6);
      }
    }
    if (ctl && !btn('jump') && this.vy < -1.2 && this.kick === 0) this.vy = -1.2;

    if (ctl && !beganGrounded && hasCollectible('armor-boots') && !this.airDashUsed && btnp('dash')) {
      this.airDashUsed = true; this.airDashT = 16; this.airDashDir = dir || this.face;
      this.kick = 0; this.dashJump = false; this.vy = 0; this.face = this.airDashDir; airDashing = true;
      SFX('dash'); spawnFx('dust', cx(this) - this.airDashDir * 8, this.y + this.h - 3);
    }
    if (airDashing) { this.face = this.airDashDir; this.vx = this.airDashDir * DASH; this.vy = 0; this.sliding = false; }

    // gravity
    if (!airDashing) this.vy += GRAV;
    if (this.sliding) {
      this.vy = Math.min(this.vy, WALLSLIDE); this.face = -this.wallDir; this.dashJump = false;
      if ((this.stT & 7) === 0) spawnFx('dust', this.wallDir > 0 ? this.x + this.w : this.x, this.y + this.h - 4);
    }
    if (this.vy > MAXFALL) this.vy = MAXFALL;

    // movement & collision
    const wasGround = this.onGround;
    const prevBottom = this.y + this.h;
    if (moveX(this, this.vx)) {
      if (this.dashT) this.dashT = 0;
      if (this.airDashT) this.airDashT = 0;
    }
    if (airDashing) this.vy = 0;
    const hit = moveY(this, this.vy);
    this.onGround = false;
    if (hit) {
      if (this.vy > 0) this.onGround = true;
      this.vy = 0;
    }
    // platforms
    if (this.vy >= 0) for (const p of G.ents) {
      if (!p.platform || p.dead) continue;
      if (this.x + this.w > p.x && this.x < p.x + p.w && prevBottom <= p.y + 2 && this.y + this.h >= p.y) {
        this.y = p.y - this.h; this.vy = 0; this.onGround = true; this.ride = p;
      }
    }
    if (this.onGround && !wasGround) {
      this.landT = 5; this.dashJump = false; this.kick = 0; this.airDashUsed = false; this.airDashT = 0; SFX('land');
    }
    if (!this.onGround && this.dashT > 0) this.dashT = 0;
    if (this.airDashT > 0) this.airDashT--;

    if (this.onGround && Math.abs(this.vx) > 0.2) this.runA += Math.abs(this.vx) / WALK; else this.runA = 0;
    if ((this.dashT > 0 || this.airDashT > 0) && (this.stT & 3) === 0) spawnFx('dust', cx(this) - (this.airDashT > 0 ? this.airDashDir : this.dashDir) * 8, this.y + this.h - 3);

    // weapons
    if (ctl || this.state === 'hurt') this.weapons(ctl);

    // hazards
    if (this.state !== 'auto' && G.phase !== 'door') {
      if (this.inv === 0 && boxTouches(this.x + 2, this.y + 4, this.w - 4, this.h - 3, v => v === T_SPIKE || v === T_SPIKED || v === T_LAVA)) this.die();
      else if (this.y > G.camy + H + 16) this.die();
    }
  }
  weapons(ctl) {
    if (ctl && (btnp('prev') || btnp('next'))) {
      const d = btnp('next') ? 1 : -1;
      let w = this.weapon;
      for (let i = 0; i < 4; i++) { w = (w + d + 4) % 4; if (hasWeapon(w)) break; }
      if (w !== this.weapon) { this.setWeapon(w); SFX('weapon'); }
    }
    if (ctl && this.chargePending) {
      this.fire(this.charge >= this.ch2 ? 2 : 1);
      this.stopCharge();
    }
    if (ctl && btnp('shoot')) {
      this.fire(0);
      if (this.weapon === 0) { this.charging = true; this.charge = 0; }
    }
    if (this.charging) {
      if (btn('shoot')) {
        this.charge++;
        if (this.charge === 16) Charge.start();
      } else {
        if (this.charge >= this.ch1) {
          if (ctl) { this.fire(this.charge >= this.ch2 ? 2 : 1); this.stopCharge(); }
          else { this.charging = false; this.chargePending = true; Charge.stop(); }
        } else this.stopCharge();
      }
    }
  }
  stopCharge() { this.charging = false; this.chargePending = false; this.charge = 0; Charge.stop(); }
  setWeapon(w) {
    this.weapon = w; this.stopCharge();
    for (const s of G.pshots) if (s.kind === 'ice' && s.orbit) s.dead = true;
  }
  gunPos() {
    const f = this.sliding ? -this.wallDir : this.face;
    // muzzle height follows the pose's body offset (see HERO_LAYOUT)
    const dy = this.dashT > 0 || this.airDashT > 0 ? 3 : this.onGround || this.sliding ? 0 : this.vy < 0 ? -3 : -2;
    return { x: cx(this) + f * 16, y: this.y + 10 + dy, f };
  }
  fire(level) {
    const g = this.gunPos();
    const w = this.weapon;
    if (w === 0) {
      if (level === 0 && G.pshots.filter(s => s.kind === 'pellet').length >= 3) return;
      const shot = new PShot(['pellet', 'charge1', 'charge2'][level], g.x, g.y, g.f);
      shot.chargeLevel = level; shot.arms = hasCollectible('armor-arms');
      if (level === 2 && shot.arms) shot.dmg = 6;
      G.pshots.push(shot);
      SFX(['shoot', 'shot1', 'shot2'][level]);
      if (level > 0) spawnFx('hit', g.x, g.y);
    } else {
      const cost = WPN[w].cost;
      if (w === 2) {
        const orbs = G.pshots.filter(s => s.kind === 'ice' && s.orbit);
        if (orbs.length) {
          orbs.forEach((s, i) => { s.orbit = false; s.vx = g.f * 5; s.vy = (i - 1.5) * 0.6; });
          SFX('ice'); this.shootT = 16; return;
        }
      } else if (G.pshots.filter(s => s.kind === (w === 1 ? 'fireball' : 'spark')).length >= (w === 3 ? 3 : 2)) return;
      if (G.energy[w] < cost) { SFX('ting'); return; }
      G.energy[w] -= cost;
      if (w === 1) { G.pshots.push(new PShot('fireball', g.x, g.y, g.f)); SFX('fire'); }
      if (w === 2) { for (let i = 0; i < 4; i++) { const s = new PShot('ice', g.x, g.y, g.f); s.ang = i * Math.PI / 2; G.pshots.push(s); } SFX('ice'); }
      if (w === 3) { G.pshots.push(new PShot('spark', g.x, g.y, g.f)); SFX('spark'); }
    }
    this.shootT = 16;
  }
  damage(n, srcX) {
    if (G.phase === 'door' || this.inv > 0 || this.state === 'dead' || this.state.startsWith('warp') || this.state === 'auto') return;
    this.hp -= hasCollectible('armor-body') ? Math.max(1, Math.round(n * 0.75)) : n;
    SFX('hurt'); G.shake = 4;
    if (this.hp <= 0) { this.hp = 0; this.die(); return; }
    this.state = 'hurt'; this.hurtT = 22; this.inv = 80;
    this.face = srcX > cx(this) ? 1 : -1;
    this.dashT = 0; this.airDashT = 0; this.dashJump = false; this.kick = 0;
    if (this.vy < 0) this.vy = 0;
    spawnFx('hit', cx(this), this.y + 10);
  }
  die() {
    if (this.state === 'dead') return;
    this.state = 'dead'; this.deadT = 0; this.hp = 0;
    G.healQueue = 0;
    this.stopCharge();
    for (const shot of G.pshots) shot.dead = true;
    SFX('die'); Music.stop();
    for (let i = 0; i < 16; i++) {
      const a = (i % 8) / 8 * Math.PI * 2, sp = i < 8 ? 1.2 : 2.4;
      G.fx.push(new DeathOrb(cx(this), cy(this), Math.cos(a) * sp, Math.sin(a) * sp, this.pal));
    }
  }
  heal(n) {
    if (this.hp < this.maxhp) G.healQueue = (G.healQueue || 0) + n;
  }
  draw() {
    const S = heroSprites(this.pal);
    const bx = cx(this), by = this.y + this.h;
    if (this.state === 'warp' || (this.state === 'warpout' && this.stT > 16)) { drawW(S.beam, bx, this.beamY); return; }
    if (this.state === 'warpland') { drawW(this.stT < 5 ? S.tp0 : this.stT < 10 ? S.tp1 : S.idle, bx, by, this.face < 0); return; }
    if (this.state === 'warpout') { drawW(this.stT < 6 ? S.idle : this.stT < 11 ? S.tp1 : S.tp0, bx, by, this.face < 0); return; }
    if (this.state === 'dead') return;
    if ((this.inv > 0 || G.phase === 'door') && this.state !== 'hurt' && (G.t & 2)) return;
    let pose, flip = this.face < 0;
    if (this.state === 'hurt') pose = 'hurt';
    else if (this.airDashT > 0) pose = 'airDash';
    else if (this.onGround) {
      if (this.dashT > 0) pose = 'dash';
      else if (this.landT > 0) pose = 'land';
      else if (this.runA > 0) pose = 'run' + (Math.floor(this.runA / 6) % 4);
      else pose = (G.t % 200) < 8 && this.shootT === 0 ? 'blink' : 'idle';
    } else if (this.sliding) { pose = 'wall'; flip = this.wallDir > 0; }
    else pose = this.vy < 0 ? 'jump' : 'fall';
    if (this.shootT > 0 && S[pose + 'S']) pose += 'S';
    let flash = null;
    if (this.charge >= this.ch1) {
      const lv2 = this.charge >= this.ch2;
      if ((G.t >> 1) % (lv2 ? 2 : 3) === 0) flash = lv2 ? ((G.t >> 2) & 1 ? '#a0f8ff' : '#ffffff') : HERO_PALS[0][1];
    }
    if (this.airDashT > 0) drawW(SPR.airDashTrail[(G.t >> 1) & 1], bx - this.airDashDir * 9, by - 2, flip);
    drawW(S[pose], bx, by, flip, flash);
    if (this.charge >= this.ch1) {
      const lv2 = this.charge >= this.ch2;
      ctx.fillStyle = lv2 ? ((G.t & 4) ? '#80f0ff' : '#ffffff') : '#ffe060';
      for (let i = 0; i < 6; i++) {
        const a = G.t * 0.21 + i * 1.047, r = 20 - ((G.t * 1.3 + i * 7) % 20);
        const px = bx + Math.cos(a) * r - G.camx, py = this.y + 11 + Math.sin(a) * r * 0.9 - G.camy;
        ctx.fillRect(Math.round(px) - 1, Math.round(py), 3, 1); ctx.fillRect(Math.round(px), Math.round(py) - 1, 1, 3);
      }
    }
  }
}

// ---------- Player projectiles ----------
const PSHOT_DEF = {
  pellet: { w: 8, h: 6, spd: 6, dmg: 1 },
  charge1: { w: 14, h: 10, spd: 6.5, dmg: 2 },
  charge2: { w: 24, h: 16, spd: 7, dmg: 4, pierce: true },
  fireball: { w: 10, h: 10, spd: 3, dmg: 3 },
  flame: { w: 10, h: 14, spd: 2.6, dmg: 2, pierce: true },
  ice: { w: 10, h: 10, spd: 0, dmg: 2 },
  spark: { w: 12, h: 12, spd: 3.6, dmg: 2 },
};
class PShot {
  constructor(kind, x, y, dir) {
    const d = PSHOT_DEF[kind];
    this.kind = kind; this.w = d.w; this.h = d.h; this.dmg = d.dmg; this.pierce = !!d.pierce;
    this.x = x - d.w / 2; this.y = y - d.h / 2; this.dir = dir;
    this.vx = d.spd * dir; this.vy = 0; this.t = 0; this.dead = false; this.deflected = false; this.hitSet = new Set();
    this.weapon = kind === 'fireball' || kind === 'flame' ? 1 : kind === 'ice' ? 2 : kind === 'spark' ? 3 : 0;
    if (kind === 'fireball') this.vy = -2.6;
    if (kind === 'ice') { this.orbit = true; this.ang = 0; this.life = 600; }
    if (kind === 'spark') { this.ang = dir > 0 ? 0 : Math.PI; }
  }
  update() {
    this.t++;
    const P = G.player;
    if (this.deflected) { this.x += this.vx; this.y += this.vy; if (this.t > 40) this.dead = true; return; }
    switch (this.kind) {
      case 'fireball':
        this.vy += 0.2; this.x += this.vx;
        if (moveY(this, this.vy)) {
          this.dead = true;
          const fx = this.x + 5, fy = this.y + this.h;
          for (const d of [-1, 1]) { const f = new PShot('flame', fx, fy - 7, d); G.pshots.push(f); }
          SFX('fire');
        }
        break;
      case 'flame':
        if (moveX(this, this.vx) || this.t > 50) this.dead = true;
        this.vy += 0.3; if (moveY(this, this.vy)) this.vy = 0;
        break;
      case 'ice':
        if (this.orbit) {
          this.ang += 0.13; this.life--;
          this.x = cx(P) + Math.cos(this.ang) * 20 - 5; this.y = P.y + 12 + Math.sin(this.ang) * 20 - 5;
          if (this.life <= 0 || P.state === 'dead') this.dead = true;
          for (const e of G.eshots) if (!e.dead && !e.big && overlap(this, e)) { e.dead = true; spawnFx('hit', cx(e), cy(e)); }
        } else { this.x += this.vx; this.y += this.vy; }
        break;
      case 'spark': {
        let best = null, bd = 220 * 220;
        for (const e of G.ents) {
          if (!e.enemy || e.dead || e.intangible || e.noHome) continue;
          const dx = cx(e) - cx(this), dy = cy(e) - cy(this), d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = e; }
        }
        if (best && this.t > 6) {
          const ta = Math.atan2(cy(best) - cy(this), cx(best) - cx(this));
          let da = ta - this.ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          this.ang += clamp(da, -0.12, 0.12);
        }
        this.x += Math.cos(this.ang) * 3.6; this.y += Math.sin(this.ang) * 3.6;
        if (this.t > 150) this.dead = true;
        break;
      }
      default:
        this.x += this.vx;
    }
    if (this.x < G.camx - 32 || this.x > G.camx + W + 32 || this.y > G.camy + H + 32 || this.y < G.camy - 64) this.dead = true;
  }
  deflect() {
    this.deflected = true; this.vx = -this.vx * 0.6 || -this.dir * 3; this.vy = -3.5; this.t = 0; SFX('ting');
  }
  draw() {
    const x = cx(this), y = cy(this), f = (G.t >> 2) & 1, fl = this.vx < 0;
    switch (this.kind) {
      case 'pellet': drawW(SPR.pellet, x, y, fl); break;
      case 'charge1': drawW(SPR.charge1[f], x, y, fl); break;
      case 'charge2': drawW(SPR.charge2[f], x, y, fl); break;
      case 'fireball': drawW(SPR.fireball[f], x, y, fl); break;
      case 'flame': drawW(SPR.flame[f], x, this.y + this.h, false); break;
      case 'ice': drawW(SPR.iceOrb, x, y); break;
      case 'spark': drawW(SPR.spark[f], x, y); break;
    }
  }
}

function updatePlayerShots() {
  for (const s of G.pshots) {
    s.update();
    if (s.dead || s.deflected || (s.kind === 'ice' && false)) continue;
    for (const e of G.ents) {
      if (!e.enemy || e.dead || e.intangible || s.hitSet.has(e) || !overlap(s, e)) continue;
      const r = e.hurt(s);
      if (r === 'deflect') { s.deflect(); break; }
      if (r) {
        s.hitSet.add(e);
        if (!s.pierce || (!e.dead && s.kind !== 'flame')) { s.dead = true; break; }
      }
    }
  }
  G.pshots = G.pshots.filter(s => !s.dead);
}
