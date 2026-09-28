'use strict';
// ---------- Volt Serpent (elec) + Overlord Zenith (final, two phases) ----------

// ===== VOLT SERPENT : segmented flying serpent; only the head is vulnerable =====
function serpentSprites() {
  if (SPR.boss.serpent) return SPR.boss.serpent;
  const B = pal3('#2a4a8a'), Y = '#ffe040', YD = '#a08010', E = '#40ffff', D = '#0a1020';
  const head = (open) => mkSpr(paint(34, 30, p => {
    p.r(8, 0, 2, 6, Y); p.r(9, 0, 4, 2, Y); p.r(12, 2, 2, 5, Y); p.r(16, 1, 2, 6, Y); p.r(17, 1, 4, 2, Y);
    p.bev(3, 6, 22, 15, B); p.r(4, 7, 20, 2, B[1]);
    p.bev(22, 9, 9, 9, B);
    p.r(17, 9, 5, 4, D); p.r(18, 10, 3, 2, E); p.px(20, 10, '#ffffff');
    p.hl(5, 15, 16, Y); p.hl(5, 16, 16, YD);
    if (open) { p.r(20, 19, 12, 6, B[2]); p.r(21, 18, 10, 2, D); for (let i = 0; i < 4; i++) p.px(22 + i * 3, 18, '#ffffff'); p.r(24, 20, 6, 2, E); }
    else p.r(20, 19, 11, 3, B[2]);
  }), 15, 15);
  const seg = mkSpr(paint(18, 18, p => {
    p.circ(9, 9, 6, B[0]); p.circ(8, 7, 3, B[1]); p.r(3, 8, 12, 2, Y); p.px(9, 4, '#ffffff');
  }), 9, 9);
  const tail = mkSpr(paint(18, 14, p => {
    p.circ(10, 7, 4, B[0]); p.r(0, 6, 8, 2, Y); p.r(1, 4, 3, 6, YD);
  }), 10, 7);
  return SPR.boss.serpent = { head: head(false), open: head(true), seg, tail };
}
class SerpentSeg {
  constructor(b, i) { this.enemy = true; this.noHome = true; this.w = 12; this.h = 12; this.b = b; this.i = i; this.dmg = 3; this.x = b.x; this.y = b.y; this.dead = false; }
  hurt() { return this.b.state === 'fight' ? 'deflect' : false; }
  update() {}
  draw() {}
}
class Serpent extends Boss {
  constructor(x) {
    super(x, 22, 18, 'VOLT SERPENT'); this.weak = 1; this.S = serpentSprites();
    const R = ROOM();
    this.x = R.r + 30; this.y = 20; this.ph = 0; this.hist = [];
    for (let i = 0; i < 90; i++) this.hist.push([cx(this) + i * 2, cy(this) - i]);
    this.segs = [];
    for (let i = 0; i < 9; i++) this.segs.push(new SerpentSeg(this, i));
    this.bolts = [];
  }
  physics() {}
  onWeak() { this.stun = 24; }
  onDie() { for (const s of this.segs) { s.dead = true; spawnFx('boom', cx(s), cy(s)); } }
  enter() {
    const R = ROOM();
    this.moveTo(R.mid + 50, 80, 0.035);
    if (this.t > 110) { this.state = 'pose'; this.aiT = 0; SFX('thunder'); G.flash = 6; }
  }
  moveTo(tx, ty, k) {
    const nx = lerp(cx(this), tx, k), ny = lerp(cy(this), ty, k);
    this.vx = nx - cx(this); this.vy = ny - cy(this);
    this.x += this.vx; this.y += this.vy;
    if (Math.abs(this.vx) > 0.2) this.face = sign(this.vx);
  }
  update() {
    super.update();
    const h0 = this.hist[0];
    if (!h0 || Math.hypot(h0[0] - cx(this), h0[1] - cy(this)) > 1) this.hist.unshift([cx(this), cy(this)]);
    if (this.hist.length > 200) this.hist.pop();
    // place segments at fixed arc-length spacing along the head's trail
    let seg = 0, acc = 0, want = 14;
    for (let k = 1; k < this.hist.length && seg < this.segs.length; k++) {
      const a = this.hist[k - 1], b = this.hist[k];
      acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
      while (acc >= want && seg < this.segs.length) { this.segs[seg].x = b[0] - 6; this.segs[seg].y = b[1] - 6; seg++; want += 11; }
    }
    for (; seg < this.segs.length; seg++) { const l = this.hist[this.hist.length - 1]; this.segs[seg].x = l[0] - 6; this.segs[seg].y = l[1] - 6; }
  }
  fight() {
    const P = G.player, R = ROOM();
    const clampIn = () => { this.x = clamp(this.x, R.l + 2, R.r - this.w - 2); this.y = clamp(this.y, R.top + 2, R.floor - this.h - 2); };
    switch (this.ai) {
      case 'idle': case 'swim':
        this.ph += this.hp < 14 ? 0.028 : 0.022;
        this.moveTo(R.mid + Math.sin(this.ph * 0.9) * 92, 118 + Math.sin(this.ph * 1.7) * 40, 0.07);
        if (++this.aiT > (this.hp < 14 ? 80 : 120)) {
          const r = Math.random();
          this.setAI(r < 0.4 ? 'spread' : r < 0.7 ? 'bolt' : 'dive');
        }
        break;
      case 'spread':
        this.vx *= 0.9; this.vy *= 0.9; this.x += this.vx; this.y += this.vy;
        this.face = cx(P) < cx(this) ? -1 : 1;
        if (this.aiT === 22 || (this.hp < 14 && this.aiT === 46)) {
          const mx = cx(this) + this.face * 12, my = cy(this) + 4;
          const base = Math.atan2(cy(P) - my, cx(P) - mx);
          for (let i = -2; i <= 2; i++) G.eshots.push(new EShot('spark', mx, my, Math.cos(base + i * 0.3) * 2.4, Math.sin(base + i * 0.3) * 2.4, { w: 10, h: 10, dmg: 3 }));
          SFX('spark');
        }
        if (++this.aiT > 64) this.setAI('swim');
        break;
      case 'bolt':
        if (this.aiT < 30) this.moveTo(R.mid, R.top + 20, 0.08);
        if (this.aiT === 30) {
          const px = cx(P);
          this.bolts = [px, px - 56, px + 56].map(x => clamp(x, R.l + 8, R.r - 8));
          if (this.hp < 14) this.bolts.push(clamp(px + (Math.random() < 0.5 ? -112 : 112), R.l + 8, R.r - 8));
          SFX('charge' in SFX_DEFS ? 'spark' : 'spark');
        }
        if (this.aiT === 66) {
          for (const x of this.bolts) G.eshots.push(new EShot('bolt', x, (R.top + R.floor) / 2, 0, 0, { w: 12, h: R.floor - R.top, dmg: 4, life: 22, big: true, pierce: true, upd: () => {}, drw: drawBolt }));
          this.bolts = []; SFX('thunder'); G.flash = 4; G.shake = 6;
        }
        if (++this.aiT > 100) this.setAI('swim');
        break;
      case 'dive':
        if (this.aiT < 22) { this.x -= (cx(P) < cx(this) ? -1 : 1) * 0.6; }
        if (this.aiT === 22) { const [vx, vy] = aimAt(cx(this), cy(this), 4.6); this.dvx = vx; this.dvy = vy; SFX('dash'); }
        if (this.aiT > 22) { this.x += this.dvx; this.y += this.dvy; this.face = sign(this.dvx) || this.face; }
        if (++this.aiT > 56 || (this.aiT > 24 && (this.y + this.h >= R.floor - 3 || this.x <= R.l + 3 || this.x + this.w >= R.r - 3))) this.setAI('swim');
        break;
    }
    clampIn();
  }
  draw() {
    const fl = this.fl();
    for (let i = this.segs.length - 1; i >= 0; i--) {
      const s = this.segs[i];
      if (s.dead) continue;
      drawW(i === this.segs.length - 1 ? this.S.tail : this.S.seg, cx(s), cy(s), false, fl);
    }
    const open = (this.ai === 'spread' && this.aiT > 12) || (this.ai === 'bolt' && this.aiT > 30 && this.aiT < 70) || this.stun > 0;
    drawW(open ? this.S.open : this.S.head, cx(this), cy(this), this.face < 0, fl);
    // bolt warnings
    for (const x of this.bolts) {
      if ((G.t >> 1) & 1) continue;
      const sx = Math.round(x - G.camx);
      ctx.fillStyle = '#ffe040'; ctx.fillRect(sx - 6, ROOM().floor - 3, 12, 3);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 1, ROOM().top, 2, 6);
    }
  }
}
function drawBolt(s) {
  const x0 = Math.round(cx(s) - G.camx), y0 = Math.round(s.y), y1 = y0 + s.h;
  let x = x0;
  for (let y = y0; y < y1; y += 6) {
    const nx = x0 + rndi(-5, 5);
    ctx.fillStyle = '#806010'; ctx.fillRect(Math.min(x, nx) - 3, y, Math.abs(nx - x) + 7, 7);
    ctx.fillStyle = '#ffe040'; ctx.fillRect(Math.min(x, nx) - 2, y, Math.abs(nx - x) + 5, 6);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.min(x, nx), y, Math.abs(nx - x) + 1, 6);
    x = nx;
  }
}

// ===== OVERLORD ZENITH : final boss =====
function zenithSprites() {
  if (SPR.boss.zenith) return SPR.boss.zenith;
  const A = pal3('#5a2a8a'), Gd = pal3('#e0b030'), C = pal3('#9a1838'), V = '#ff2060', D = '#1a0a2a';
  const art = (pose) => mkSpr(paint(46, 56, p => {
    const flow = pose === 'float' || pose === 'dash' ? 5 : 0;
    for (let y = 14; y < 50; y++) {
      const sp = Math.floor((y - 14) / 3), wv = y > 28 ? Math.round(Math.sin(y * 0.5) * (flow ? 1 : 0)) - Math.floor(flow * (y - 28) / 22) : 0;
      const x0 = 10 - sp + wv;
      p.hl(x0, y, 14 + sp, C[0]); p.px(x0, y, C[2]); if (y % 7 === 0) p.hl(x0 + 2, y, 6 + sp, C[2]);
    }
    p.bev(9, 22, 4, 10, [A[2], A[0], D]);
    if (pose === 'float') { p.bev(16, 34, 10, 12, A); p.bev(15, 44, 12, 4, Gd); }
    else { p.bev(14, 34, 6, 13, A); p.bev(22, 34, 6, 13, A); p.bev(13, 45, 8, 4, Gd); p.bev(21, 45, 9, 4, Gd); }
    p.bev(12, 18, 18, 16, A); p.bev(17, 20, 8, 7, Gd); p.r(20, 22, 2, 3, '#40ffa0');
    p.r(12, 31, 18, 3, Gd[2]); p.r(19, 31, 4, 3, Gd[0]);
    p.bev(7, 15, 9, 8, Gd); p.bev(26, 15, 9, 8, Gd); p.px(8, 14, Gd[1]); p.px(33, 14, Gd[1]);
    p.bev(15, 5, 13, 12, A); p.r(14, 0, 3, 7, Gd[0]); p.r(26, 0, 3, 7, Gd[0]); p.px(14, 0, Gd[1]); p.px(28, 0, Gd[1]);
    p.r(17, 4, 9, 2, Gd[0]); p.r(20, 8, 8, 6, D);
    p.r(21, 9, 7, 2, pose === 'hurt' ? '#ffffff' : V); p.px(26, 9, '#ffc0d0');
    if (pose === 'cast') { p.bev(28, 20, 12, 5, A); p.r(39, 19, 3, 7, Gd[0]); p.px(41, 21, '#ffffff'); }
    else if (pose === 'dash') { p.bev(28, 25, 11, 5, A); p.r(38, 25, 3, 5, Gd[0]); }
    else { p.bev(29, 22, 5, 11, A); p.r(29, 33, 5, 3, Gd[0]); }
  }), 21, 53);
  return SPR.boss.zenith = { idle: art('idle'), cast: art('cast'), dash: art('dash'), float: art('float'), hurt: art('hurt') };
}
class Zenith extends Boss {
  constructor(x) { super(x, 20, 42, 'OVERLORD ZENITH'); this.S = zenithSprites(); this.phase = 1; this.vis = true; this.orbs = []; }
  dmgMod(s, d) { return s.weapon > 0 ? 2 : d; }
  onWeak() {}
  enter() {
    const R = ROOM();
    this.y = R.floor - this.h; this.vis = this.t > 40 || ((this.t >> 1) & 1) === 0 && this.t > 10;
    if (this.t === 10) SFX('warpin');
    if (this.t > 50) { this.vis = true; this.state = 'pose'; this.aiT = 0; this.onGround = true; }
  }
  onZero() {
    if (this.phase === 1) {
      this.phase = 2; this.state = 'transform'; this.aiT = 0; this.intangible = true;
      G.eshots = []; G.flash = 10; SFX('bigexplode'); this.vx = 0; this.vy = 0;
      return;
    }
    this.die();
  }
  physics() {
    if (this.phase === 2) { this.x += this.vx; this.y += this.vy; const R = ROOM(); this.x = clamp(this.x, R.l + 2, R.r - this.w - 2); this.y = clamp(this.y, R.top + 2, R.floor - this.h); return; }
    super.physics();
  }
  update() {
    if (this.state === 'transform') {
      this.t++; this.aiT++;
      if (this.aiT % 8 === 0) spawnFx('boom', this.x + rnd(0, this.w), this.y + rnd(0, this.h));
      if (this.aiT > 40) { this.y -= 0.6; if (this.aiT % 3 === 0 && this.hp < this.maxhp) { this.hp++; SFX('bosshp'); } }
      if (this.aiT > 40 && this.hp >= this.maxhp) { this.state = 'fight'; this.intangible = false; this.setAI('float'); }
      return;
    }
    super.update();
  }
  fight() {
    const P = G.player, R = ROOM();
    if (this.phase === 1) this.fight1(P, R); else this.fight2(P, R);
    this.physics();
  }
  fight1(P, R) {
    switch (this.ai) {
      case 'idle':
        this.vx = 0; this.facePlayer();
        if (++this.aiT > 30) { const r = Math.random(); this.setAI(r < 0.3 ? 'spread' : r < 0.55 ? 'dash' : r < 0.8 ? 'orbs' : 'warp'); }
        break;
      case 'spread':
        this.vx = 0; this.facePlayer();
        if (this.aiT === 15 || this.aiT === 38) {
          const mx = cx(this) + this.face * 20, my = this.y + 22, base = Math.atan2(cy(P) - my, cx(P) - mx);
          for (let i = -2; i <= 2; i++) G.eshots.push(new EShot('ball', mx, my, Math.cos(base + i * 0.25) * 2.7, Math.sin(base + i * 0.25) * 2.7, { w: 8, h: 8, dmg: 3 }));
          SFX('laser');
        }
        if (++this.aiT > 58) this.setAI('idle');
        break;
      case 'dash':
        if (this.aiT < 16) { this.vx = 0; if (this.aiT === 0) this.facePlayer(); }
        else { if (this.aiT === 16) SFX('dash'); this.vx = this.face * 5; if (this.aiT % 2 === 0) G.fx.push(new AfterImage(this.S.dash, cx(this), this.y + this.h + 1, this.face < 0)); }
        if (++this.aiT > 70 || (this.aiT > 18 && this.atWall())) { this.vx = 0; this.setAI('idle'); }
        break;
      case 'orbs':
        this.vx = 0;
        if (this.aiT === 5) {
          this.orbs = [];
          for (let i = 0; i < 4; i++) {
            const s = new EShot('ball', cx(this), cy(this), 0, 0, { w: 8, h: 8, dmg: 3, life: 300, upd: orbitOrb });
            s.o.boss = this; s.o.a = i * Math.PI / 2; s.o.launch = 50 + i * 10; G.eshots.push(s);
          }
          SFX('spark');
        }
        if (++this.aiT > 100) this.setAI('idle');
        break;
      case 'warp':
        this.intangible = true; this.vis = (this.aiT >> 1) & 1;
        if (this.aiT === 16) {
          const side = cx(P) < R.mid ? 1 : -1;
          this.x = clamp(cx(P) + side * 72, R.l + 10, R.r - 30) - this.w / 2; this.y = R.floor - this.h;
          SFX('warpin');
        }
        if (++this.aiT > 30) { this.vis = true; this.intangible = false; this.setAI('spread'); }
        break;
    }
  }
  fight2(P, R) {
    switch (this.ai) {
      case 'idle': case 'float': {
        const tx = R.mid + Math.sin(this.t * 0.02) * 80, ty = 70 + Math.sin(this.t * 0.05) * 16;
        this.vx = (tx - cx(this)) * 0.05; this.vy = (ty - cy(this)) * 0.05; this.facePlayer();
        if (++this.aiT > 70) { const r = Math.random(); this.setAI(r < 0.3 ? 'laser' : r < 0.55 ? 'rain' : r < 0.8 ? 'spiral' : 'dive'); }
        break;
      }
      case 'laser': {
        if (this.aiT === 0) this.side = cx(P) < R.mid ? 1 : -1;
        const tx = this.side > 0 ? R.r - 24 : R.l + 24, ty = R.floor - 10 - this.h / 2 - 4;
        this.face = -this.side;
        if (this.aiT < 40) { this.vx = (tx - cx(this)) * 0.1; this.vy = (ty - cy(this)) * 0.1; }
        else { this.vx = 0; this.vy = 0; }
        if (this.aiT === 40) SFX('charge' in SFX_DEFS ? 'warpout' : 'warpout');
        if (this.aiT === 70) {
          const y = this.y + 24, x0 = this.face > 0 ? cx(this) + 16 : R.l, x1 = this.face > 0 ? R.r : cx(this) - 16;
          G.eshots.push(new EShot('laser', (x0 + x1) / 2, y, 0, 0, { w: x1 - x0, h: 10, dmg: 5, life: 44, big: true, pierce: true, upd: () => {}, drw: drawLaser }));
          SFX('laser'); G.shake = 4;
        }
        if (++this.aiT > 124) this.setAI('float');
        break;
      }
      case 'rain':
        this.vx = (R.mid - cx(this)) * 0.06; this.vy = (R.top + 24 - cy(this)) * 0.06;
        if (this.aiT > 20 && this.aiT < 120 && this.aiT % 7 === 0) {
          G.eshots.push(new EShot('ball', rnd(R.l + 8, R.r - 8), R.top + 4, 0, 1.6, { w: 8, h: 8, dmg: 3, grav: 0.04 }));
          if (this.aiT % 21 === 0) SFX('eshot');
        }
        if (++this.aiT > 130) this.setAI('float');
        break;
      case 'spiral':
        this.vx *= 0.9; this.vy *= 0.9;
        if (this.aiT > 15 && this.aiT < 100 && this.aiT % 5 === 0) {
          const a = this.aiT * 0.3;
          for (const o of [0, Math.PI]) G.eshots.push(new EShot('bullet', cx(this), cy(this), Math.cos(a + o) * 2.1, Math.sin(a + o) * 2.1, { dmg: 3 }));
          SFX('eshot');
        }
        if (++this.aiT > 110) this.setAI('float');
        break;
      case 'dive':
        if (this.aiT < 20) { this.vx *= 0.8; this.vy *= 0.8; }
        if (this.aiT === 20) { const [vx, vy] = aimAt(cx(this), cy(this), 4.8); this.vx = vx; this.vy = vy; SFX('dash'); }
        if (this.aiT > 20 && this.aiT % 2 === 0) G.fx.push(new AfterImage(this.S.float, cx(this), this.y + this.h + 1, this.face < 0));
        if (++this.aiT > 52 || (this.aiT > 22 && this.y + this.h >= R.floor - 1)) { this.vy = -2; this.setAI('float'); }
        break;
    }
  }
  draw() {
    if (!this.vis) return;
    let s = this.S.idle;
    if (this.state === 'transform') s = (this.t >> 2) & 1 ? this.S.hurt : this.S.float;
    else if (this.phase === 2) s = this.ai === 'laser' && this.aiT > 40 ? this.S.cast : this.S.float;
    else if (this.ai === 'dash' && this.aiT >= 16) s = this.S.dash;
    else if ((this.ai === 'spread' || this.ai === 'orbs') && this.aiT > 8) s = this.S.cast;
    if (this.phase === 2 || this.state === 'transform') {
      const r = 20 + ((G.t >> 1) % 6);
      ctx.fillStyle = (G.t & 4) ? '#ff2060' : '#a040ff';
      for (let i = 0; i < 10; i++) {
        const a = G.t * 0.05 + i * 0.628;
        ctx.fillRect(Math.round(cx(this) + Math.cos(a) * r - G.camx), Math.round(cy(this) + Math.sin(a) * r * 1.2 - G.camy), 2, 2);
      }
    }
    if (this.phase === 2 && this.ai === 'laser' && this.aiT > 40 && this.aiT < 70) {
      const gx = cx(this) + this.face * 20 - G.camx, gy = this.y + 24 - G.camy, rr = (70 - this.aiT) / 3;
      ctx.fillStyle = (G.t & 2) ? '#ffffff' : '#ff60a0';
      ctx.fillRect(Math.round(gx - rr / 2), Math.round(gy - rr / 2), Math.ceil(rr), Math.ceil(rr));
    }
    drawW(s, cx(this), this.y + this.h + 1, this.face < 0, this.fl());
  }
}
class AfterImage {
  constructor(s, x, y, flip) { this.s = s; this.x = x; this.y = y; this.flip = flip; this.t = 0; this.dead = false; }
  update() { if (++this.t > 10) this.dead = true; }
  draw() { if (this.t & 1) return; ctx.globalAlpha = 0.5 - this.t * 0.04; drawW(this.s, this.x, this.y, this.flip, '#c060ff'); ctx.globalAlpha = 1; }
}
function orbitOrb(s) {
  const b = s.o.boss;
  if (s.t < s.o.launch) {
    s.o.a += 0.1;
    s.x = cx(b) + Math.cos(s.o.a) * 26 - 4; s.y = cy(b) + Math.sin(s.o.a) * 26 - 4;
    if (b.dead || b.state !== 'fight') s.dead = true;
  } else {
    if (s.t === s.o.launch) { [s.vx, s.vy] = aimAt(cx(s), cy(s), 3); SFX('eshot'); }
    s.x += s.vx; s.y += s.vy;
  }
}
function drawLaser(s) {
  const x = Math.round(s.x - G.camx), y = Math.round(s.y - G.camy), f = G.t & 2;
  const shrink = s.life < 8 ? (8 - s.life) >> 1 : 0;
  ctx.fillStyle = '#801040'; ctx.fillRect(x, y - 2 + shrink, s.w, s.h + 4 - shrink * 2);
  ctx.fillStyle = f ? '#ff3080' : '#ff60a0'; ctx.fillRect(x, y + shrink, s.w, s.h - shrink * 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y + 3 + shrink, s.w, Math.max(0, 4 - shrink * 2));
}

const BOSS_TYPES = { goliath: Goliath, mantis: Mantis, tortoise: Tortoise, serpent: Serpent, zenith: Zenith };
