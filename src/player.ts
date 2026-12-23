'use strict';
// ---------- Player: Giga (run, dash, dash-jump, wall slide/kick, charge buster, special weapons) ----------
const WALK = 1.5, DASH = 3.5, JUMPV = -5.2, GRAV = 0.25, MAXFALL = 5.5, WALLSLIDE = 1.1, KICKV = -5.0;
const CH1 = 32, CH2 = 88, CH3 = 120;
const DASH_TICKS = 32;
const DASH_TAP_WINDOW = 14; // ticks after one tap of left or right in which a second tap of the same direction starts a dash
// Difficulty: every hit on Giga is doubled from the authored values (2 ordinary enemy, 3 boss shot, 4 boss contact), so a
// baseline 28 HP Giga survives seven enemy hits. Hearts (+16 HP), Body (a quarter off, at least 1) and tanks bring it back down.
const GIGA_DAMAGE_SCALE = 2;
const GIGA_HURT_INV = 60; // invulnerability ticks after an accepted hit
// Scripted route checks restore the pre-retune tuning (scale 1, 80 ticks) because their bots facetank; the game never changes these.
let gigaDamageScale = GIGA_DAMAGE_SCALE, gigaHurtInv = GIGA_HURT_INV;
// Scripted route bots alternate left/right taps while holding position, so they turn this off; the game never does.
let dashTapEnabled = true;
function gigaHitDamage(n: number, body: boolean): number {
  const d = n * gigaDamageScale;
  return body ? d - Math.max(1, Math.floor(d / 4)) : d;
}
const WPN: WeaponDef[] = [
  { index: 0, name: SCREEN_TEXT.weapons[0], boss: null, cost: 0, cap: 3, fire: 'buster', icon: 0, palette: 0, sound: 'shoot', demo: 'pellet' },
  { index: 1, name: SCREEN_TEXT.weapons[1], boss: 'mantis', cost: 2, cap: 2, fire: 'fireball', icon: 1, palette: 1, sound: 'fire', demo: 'fireball' },
  { index: 2, name: SCREEN_TEXT.weapons[2], boss: 'tortoise', cost: 3, cap: 1, fire: 'cryo', icon: 2, palette: 2, sound: 'ice', demo: 'ice' },
  { index: 3, name: SCREEN_TEXT.weapons[3], boss: 'serpent', cost: 1, cap: 3, fire: 'spark', icon: 3, palette: 3, sound: 'spark', demo: 'spark' },
  { index: 4, name: SCREEN_TEXT.weapons[4], boss: 'raptor', cost: 2, cap: 2, fire: 'gale', icon: 4, palette: 4, sound: 'gale', demo: 'gale' },
  { index: 5, name: SCREEN_TEXT.weapons[5], boss: 'rhino', cost: 3, cap: 1, fire: 'quake', icon: 5, palette: 5, sound: 'quake', demo: 'quakePod' },
  { index: 6, name: SCREEN_TEXT.weapons[6], boss: 'manta', cost: 2, cap: 2, fire: 'tidal', icon: 6, palette: 6, sound: 'tidal', demo: 'tidal' },
  { index: 7, name: SCREEN_TEXT.weapons[7], boss: 'hornet', cost: 1, cap: 3, fire: 'hive', icon: 7, palette: 7, sound: 'hive', demo: 'hive' },
  { index: 8, name: SCREEN_TEXT.weapons[8], boss: 'beetle', cost: 4, cap: 1, fire: 'gravity', icon: 8, palette: 8, sound: 'gravity', demo: 'gravityOrb' },
];
// The character of whoever is seated: the campaign's own for player 1, the other one for player 2 (coop.ts). One (one.ts) shares the registry's slots, unlocks and energy, but fires techniques instead of shots.
const isOne = (): boolean => (G.progress.character === 'one') !== (coopSeat === 1);
const weaponName = (i: number): string => isOne() ? SCREEN_TEXT.techniques[i] : WPN[i].name;
const createPlayer = (x: number, y: number): Player => isOne() ? new One(x, y) : new Player(x, y);
/** Attacks as strong as a full charge: they shatter cracked blocks and boulders and break a Lancer's guard. */
const isHeavyShot = (s: PShot): boolean => s.kind === 'charge2' || s.kind === 'charge3' || !!s.heavy;
const hasWeapon = (i: number): boolean => i === 0 || !!WPN[i] && !!G.progress[(WPN[i].clearField || WPN[i].boss)!];
G.energy = Array(WPN.length).fill(28);
let nextShotCastId = 1;
function createShotCast(weapon: number, hitSet?: Set<Entity>): ShotCast { return { id: nextShotCastId++, weapon, hitSet: hitSet || new Set() }; }
function newWeaponShot(kind: PShotKind, x: number, y: number, dir: number, cast?: ShotCast): PShot { return new PShot(kind, x, y, dir, cast); }
// Shot limits, Cryo orbits and shot lifetimes belong to each player.
const ownShot = (s: PShot): boolean => !G.partner || s.owner === G.player;
function activeWeaponCasts(weapon: number): number {
  const shots = G.pshots.filter(s => !s.dead && s.weapon === weapon && ownShot(s));
  if (weapon === 0) return shots.filter(s => s.kind === 'pellet').length;
  if (weapon === 1) return shots.filter(s => s.kind === 'fireball').length;
  if (weapon === 2) return shots.some(s => s.kind === 'ice' && s.orbit) ? 1 : 0;
  return new Set(shots.map(s => s.cast.id)).size;
}
function tryWeaponWorldInteraction(shot: PShot, from: ShotRect, to: ShotRect): WeaponImpactResult {
  const handler = G.level && G.level.weaponImpact;
  if (typeof handler !== 'function') return 'none';
  return (handler(shot, from, to) as WeaponImpactResult) || 'none';
}

class Player {
  declare x: number; declare y: number; declare w: number; declare h: number;
  declare vx: number; declare vy: number; declare face: number;
  declare maxhp: number; declare hp: number;
  declare state: PlayerState; declare beamY: number; declare stT: number;
  declare onGround: boolean; declare dashT: number; declare dashDir: number; declare dashJump: boolean;
  /** A dash started by double-tapping left or right runs its full length without the dash button held. */
  declare dashTap: boolean; declare tapDir: number; declare tapT: number;
  declare airDashT: number; declare airDashDir: number; declare airDashUsed: boolean;
  declare kick: number; declare wallDir: number; declare sliding: boolean;
  declare charge: number; declare charging: boolean; declare chargePending: boolean; declare shootT: number;
  declare inv: number; declare hurtT: number; declare landT: number; declare runA: number;
  declare weapon: number; declare ride: Entity | null; declare platformRiddenThisTick: boolean; declare deadT: number; declare fxT: number;
  declare dead?: boolean;
  /** Set by a spring-vent launch (world.ts); suppresses the jump-release cut until the rise ends. */
  declare ventLaunch: boolean;
  /** Centre point inside a water zone on the last tick (undefined before the first one, so a spawn in water makes no splash). */
  declare wet: boolean | undefined;
  /** Co-op beam-in (coop.ts): the player to land beside, the landing spot once known, ticks out of view and the last floor stood on. */
  declare warpTo: Player | null; declare warpAt: { x: number; y: number } | null; declare offT: number; declare standAt: { x: number; y: number } | null;
  constructor(x: number, y: number) {
    this.w = 14; this.h = 26;
    this.x = x - 7; this.y = y - 26;
    this.vx = 0; this.vy = 0; this.face = 1;
    this.maxhp = maxPlayerHp(); this.hp = this.maxhp;
    this.state = 'warp'; this.beamY = G.camy - 40; this.stT = 0;
    this.onGround = false; this.dashT = 0; this.dashDir = 1; this.dashJump = false;
    this.dashTap = false; this.tapDir = 0; this.tapT = 0;
    this.airDashT = 0; this.airDashDir = 1; this.airDashUsed = false;
    this.kick = 0; this.wallDir = 0; this.sliding = false;
    this.charge = 0; this.charging = false; this.chargePending = false; this.shootT = 0;
    this.inv = 0; this.hurtT = 0; this.landT = 0; this.runA = 0;
    this.weapon = 0; this.ride = null; this.platformRiddenThisTick = false; this.deadT = 0; this.fxT = 0;
    this.ventLaunch = false;
    this.warpTo = null; this.warpAt = null; this.offT = 0; this.standAt = null;
  }
  /** Is this armor part owned and worn? One overrides it: armor parts are only Giga's. */
  wears(id: CollectibleId): boolean { return hasCollectible(id); }
  get ch1(): number { return this.wears('armor-arms') ? 24 : CH1; }
  get ch2(): number { return this.wears('armor-arms') ? 64 : CH2; }
  get ch3(): number { return this.wears('armor-arms') ? CH3 : Infinity; }
  get pal() { return this.weapon; }
  // Hooks for One: Giga has no air jump, never moves by attacking and charges only the Buster.
  airJump(): void {}
  onLand(): void {}
  /** Runs once movement input is resolved; may override vx/vy. Returns true to suspend gravity for this tick. */
  attackMotion(_ctl: boolean): boolean { return false; }
  canCharge(): boolean { return this.weapon === 0; }
  update() {
    this.stT++;
    if (this.state === 'warp') {
      if (this.warpTo && !aimBeam(this)) return;
      this.beamY += 8;
      if (this.beamY >= this.y + this.h) { this.beamY = this.y + this.h; this.state = 'warpland'; this.stT = 0; SFX('warpin'); }
      return;
    }
    if (this.state === 'warpland') {
      if (this.stT <= 14) return;
      this.state = 'normal';
      if (this.warpTo) { this.warpTo = this.warpAt = null; this.inv = BEAM_IN_INV; if (G.phase === 'door') this.state = 'frozen'; }
      return;
    }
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
    this.platformRiddenThisTick = false;
    if (this.ride) {
      const r = this.ride;
      if (!r.dead && this.x + this.w > r.x && this.x < r.x + r.w) { moveX(this, r.dx as number); this.y = r.y - this.h; this.platformRiddenThisTick = true; if (r.crusher) nudgeRiderFromWalls(this, r); }
      this.ride = null;
    }

    const ctl = this.state === 'normal';
    const auto = this.state === 'auto';
    const beganGrounded = this.onGround;
    let dir = ctl ? (btn('right') ? 1 : 0) - (btn('left') ? 1 : 0) : auto ? 1 : 0;
    const iceFloor = this.onGround && groundType(this) === T_ICE;
    let airDashing = this.airDashT > 0;

    // double-tap left or right: the second press of the same direction within the window asks for a ground dash
    if (this.tapT > 0) this.tapT--;
    const tapPress = ctl && dashTapEnabled ? (btnp('right') ? 1 : 0) - (btnp('left') ? 1 : 0) : 0;
    let tapDash = 0;
    if (tapPress) {
      if (tapPress === this.tapDir && this.tapT > 0) { tapDash = tapPress; this.tapDir = 0; this.tapT = 0; }
      else { this.tapDir = tapPress; this.tapT = DASH_TAP_WINDOW; }
    }

    if (this.state === 'hurt') {
      this.hurtT--;
      this.vx = -this.face * 0.6;
      if (this.hurtT <= 0) this.state = 'normal';
    } else if (this.kick > 0) {
      this.kick--;
    } else {
      if (dir) this.face = dir;
      if (this.onGround) {
        const dashPress = btnp('dash');
        if (ctl && (dashPress || tapDash) && this.dashT === 0) {
          this.dashTap = !dashPress;
          this.dashDir = tapDash || this.face; this.face = this.dashDir;
          this.dashT = DASH_TICKS; SFX('dash');
          spawnFx('dust', cx(this) - this.face * 8, this.y + this.h - 3);
        }
        if (this.dashT > 0) {
          this.dashT--;
          if ((!this.dashTap && !btn('dash')) || (dir && dir !== this.dashDir)) this.dashT = 0;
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
      if (this.onGround || this.wallDir) this.ventLaunch = false;
      if (this.onGround) {
        this.vy = JUMPV; this.dashJump = this.dashT > 0; this.dashT = 0; this.onGround = false;
        SFX('jump');
      } else if (this.wallDir) {
        this.vy = KICKV; this.kick = 7; this.dashJump = btn('dash');
        this.vx = -this.wallDir * (this.dashJump ? DASH : WALK) * 1.2;
        this.face = -this.wallDir;
        SFX('walljump');
        spawnFx('hit', this.wallDir > 0 ? this.x + this.w + 2 : this.x - 2, this.y + this.h - 6);
        this.onLand();
      } else this.airJump();
    }
    if (this.ventLaunch && this.vy >= 0) this.ventLaunch = false;
    if (ctl && !btn('jump') && this.vy < -1.2 && this.kick === 0 && !this.ventLaunch) this.vy = -1.2;

    if (ctl && !beganGrounded && this.wears('armor-boots') && !this.airDashUsed && btnp('dash')) {
      this.airDashUsed = true; this.airDashT = 16; this.airDashDir = dir || this.face;
      this.kick = 0; this.dashJump = false; this.vy = 0; this.face = this.airDashDir; airDashing = true;
      SFX('dash'); spawnFx('dust', cx(this) - this.airDashDir * 8, this.y + this.h - 3);
    }
    if (airDashing) { this.face = this.airDashDir; this.vx = this.airDashDir * DASH; this.vy = 0; this.sliding = false; }

    // physics zone (world.ts): water or low gravity scales gravity, caps the fall and scales horizontal speed (per record, skin defaults)
    // while her centre is inside; only water splashes
    const zone = typeof worldPhysics === 'function' ? worldPhysics(this) : undefined;
    const wet = !!zone && zone.water;
    if (this.wet !== undefined && this.wet !== wet && typeof worldSplash === 'function') worldSplash(this, wet);
    this.wet = wet;
    const maxFall = zone ? zone.maxFall : MAXFALL;

    // gravity
    const held = this.attackMotion(ctl);
    if (!airDashing && !held) this.vy += zone ? GRAV * zone.gravity : GRAV;
    if (this.sliding) {
      this.vy = Math.min(this.vy, WALLSLIDE); this.face = -this.wallDir; this.dashJump = false;
      if ((this.stT & 7) === 0) spawnFx('dust', this.wallDir > 0 ? this.x + this.w : this.x, this.y + this.h - 4);
    }
    if (this.vy > maxFall) this.vy = maxFall;

    // movement & collision
    const wasGround = this.onGround;
    const prevX = this.x, prevY = this.y, prevBottom = this.y + this.h;
    if (moveX(this, zone ? this.vx * zone.drag : this.vx)) {
      if (this.dashT) this.dashT = 0;
      if (this.airDashT) this.airDashT = 0;
    }
    if (ctl && typeof applyWorldForces === 'function') applyWorldForces(this);
    if (airDashing) this.vy = 0;
    if (this.vy < 0 && this.wears('armor-helmet')) ramBrittleCeilings(this);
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
    if (typeof resolveWorldSolids === 'function') resolveWorldSolids(this, prevX, prevY);
    if ((this.state as PlayerState) === 'dead') return;
    if (this.onGround && !wasGround) {
      this.landT = 5; this.dashJump = false; this.kick = 0; this.airDashUsed = false; this.airDashT = 0; SFX('land'); this.onLand();
    }
    if (this.onGround && typeof launchPlayerFromVent === 'function') launchPlayerFromVent(this);
    if (!this.onGround && this.dashT > 0) this.dashT = 0;
    if (this.airDashT > 0) this.airDashT--;

    if (this.onGround && Math.abs(this.vx) > 0.2) this.runA += Math.abs(this.vx) / WALK; else this.runA = 0;
    if ((this.dashT > 0 || this.airDashT > 0) && (this.stT & 3) === 0) spawnFx('dust', cx(this) - (this.airDashT > 0 ? this.airDashDir : this.dashDir) * 8, this.y + this.h - 3);

    // weapons
    if (ctl || this.state === 'hurt') this.weapons(ctl);

    // hazards
    if (this.state !== 'auto' && G.phase !== 'door') {
      if (this.inv === 0 && boxTouches(this.x + 2, this.y + 4, this.w - 4, this.h - 3, (v: number) => v === T_SPIKE || v === T_SPIKED || v === T_LAVA)) this.die();
      else if (this.y > G.level.h * 16 + 16) this.die();
    }
  }
  weapons(ctl: boolean) {
    if (G.state === 'hub') return; // no firing, charging or weapon switching in the Vanguard Base
    if (ctl && (btnp('prev') || btnp('next'))) {
      const d = btnp('next') ? 1 : -1;
      let w = this.weapon;
      for (let i = 0; i < WPN.length; i++) { w = (w + d + WPN.length) % WPN.length; if (hasWeapon(w)) break; }
      if (w !== this.weapon) { this.setWeapon(w); SFX('weapon'); }
    }
    if (ctl && this.chargePending) {
      this.fire(this.charge >= this.ch3 ? 3 : this.charge >= this.ch2 ? 2 : 1);
      this.stopCharge();
    }
    if (ctl && btnp('shoot')) {
      this.fire(0);
      if (this.canCharge()) { this.charging = true; this.charge = 0; }
    }
    if (this.charging) {
      if (btn('shoot')) {
        this.charge++;
        if (this.charge === 16) Charge.start();
      } else {
        if (this.charge >= this.ch1) {
          if (ctl) { this.fire(this.charge >= this.ch3 ? 3 : this.charge >= this.ch2 ? 2 : 1); this.stopCharge(); }
          else { this.charging = false; this.chargePending = true; Charge.stop(); }
        } else this.stopCharge();
      }
    }
  }
  stopCharge() {
    this.charging = false; this.chargePending = false; this.charge = 0;
    if (!players().some(p => p !== this && p.charging && p.charge >= 16)) Charge.stop(); // one hum serves both players
  }
  setWeapon(w: number) {
    this.weapon = w; this.stopCharge();
    for (const s of G.pshots) if (s.kind === 'ice' && s.orbit && ownShot(s)) s.dead = true;
  }
  gunPos() {
    const f = this.sliding ? -this.wallDir : this.face;
    // muzzle height follows the pose's body offset (see HERO_LAYOUT)
    const dy = this.dashT > 0 || this.airDashT > 0 ? 3 : this.onGround || this.sliding ? 0 : this.vy < 0 ? -3 : -2;
    return { x: cx(this) + f * 16, y: this.y + 10 + dy, f };
  }
  fire(level: number) {
    const g = this.gunPos();
    const w = this.weapon;
    const def = WPN[w];
    if (!def || !hasWeapon(w)) return;
    if (def.fire === 'buster') {
      if (level === 0 && activeWeaponCasts(0) >= def.cap) { SFX('ting'); return; }
      const shot = newWeaponShot((['pellet', 'charge1', 'charge2', 'charge3'] as PShotKind[])[level], g.x, g.y, g.f, createShotCast(0));
      shot.chargeLevel = level; shot.arms = this.wears('armor-arms');
      if (level === 3) shot.dmg = 6;
      G.pshots.push(shot);
      SFX(['shoot', 'shot1', 'shot2', 'breaker'][level]);
      if (level > 0) spawnFx('hit', g.x, g.y);
    } else {
      if (def.fire === 'cryo') {
        const orbs = G.pshots.filter(s => s.kind === 'ice' && s.orbit && ownShot(s));
        if (orbs.length) {
          orbs.forEach((s, i) => { s.orbit = false; s.vx = g.f * 5; s.vy = (i - 1.5) * 0.6; });
          SFX(def.sound); this.shootT = 16; return;
        }
      } else if (activeWeaponCasts(w) >= def.cap) { SFX('ting'); return; }
      if (G.energy[w] < def.cost) { SFX('ting'); return; }
      const cast = createShotCast(w);
      G.energy[w] -= def.cost;
      if (def.fire === 'fireball') G.pshots.push(newWeaponShot('fireball', g.x, g.y, g.f, cast));
      if (def.fire === 'cryo') for (let i = 0; i < 4; i++) { const s = newWeaponShot('ice', g.x, g.y, g.f, cast); s.ang = i * Math.PI / 2; G.pshots.push(s); }
      if (def.fire === 'spark') G.pshots.push(newWeaponShot('spark', g.x, g.y, g.f, cast));
      if (def.fire === 'gale') G.pshots.push(newWeaponShot('gale', g.x, g.y, g.f, cast));
      if (def.fire === 'quake') G.pshots.push(newWeaponShot('quakePod', g.x, g.y, g.f, cast));
      if (def.fire === 'tidal') G.pshots.push(newWeaponShot('tidal', g.x, g.y, g.f, cast));
      if (def.fire === 'hive') G.pshots.push(newWeaponShot('hive', g.x, g.y, g.f, cast));
      if (def.fire === 'gravity') G.pshots.push(newWeaponShot('gravityOrb', g.x, g.y, g.f, cast));
      SFX(def.sound);
    }
    this.shootT = 16;
  }
  damage(n: number, srcX: number) {
    if (G.phase === 'door' || this.inv > 0 || this.state === 'dead' || this.state.startsWith('warp') || this.state === 'auto') return;
    const body = this.wears('armor-body');
    this.hp -= gigaHitDamage(n, body);
    SFX('hurt'); G.shake = 4;
    if (this.hp <= 0) { this.hp = 0; this.die(); return; }
    if (body && n <= 2) { this.inv = gigaHurtInv; return; } // Body: light (ordinary-enemy) hits cause no knockback
    this.state = 'hurt'; this.hurtT = 22; this.inv = gigaHurtInv;
    this.face = srcX > cx(this) ? 1 : -1;
    this.dashT = 0; this.airDashT = 0; this.dashJump = false; this.kick = 0;
    if (this.vy < 0) this.vy = 0;
    spawnFx('hit', cx(this), this.y + 10);
  }
  die() {
    if (this.state === 'dead') return;
    this.state = 'dead'; this.deadT = 0; this.hp = 0;
    if (this === G.partner) G.partnerHeal = 0; else G.healQueue = 0;
    this.stopCharge();
    for (const shot of G.pshots) if (!G.partner || shot.owner === this) shot.dead = true;
    SFX('die'); if (!players().some(p => p !== this && p.state !== 'dead')) Music.stop();
    for (let i = 0; i < 16; i++) {
      const a = (i % 8) / 8 * Math.PI * 2, sp = i < 8 ? 1.2 : 2.4;
      G.fx.push(new DeathOrb(cx(this), cy(this), Math.cos(a) * sp, Math.sin(a) * sp, this.pal));
    }
  }
  heal(n: number) {
    if (this.hp < this.maxhp) G.healQueue = (G.healQueue || 0) + n;
  }
  sprites(): Record<string, Sprite> { return heroSprites(this.pal); }
  /** Pose name that replaces the movement pose while One attacks. */
  attackPose(): string | null { return null; }
  /** Pose and mirroring for the current movement state. */
  currentPose(): { pose: string; flip: boolean } {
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
    return { pose: this.attackPose() || pose, flip };
  }
  draw() {
    const S = this.sprites();
    const bx = cx(this), by = this.y + this.h;
    if (this.state === 'warp' || (this.state === 'warpout' && this.stT > 16)) { drawW(S.beam, bx, this.beamY); return; }
    if (this.state === 'warpland') { drawW(this.stT < 5 ? S.tp0 : this.stT < 10 ? S.tp1 : S.idle, bx, by, this.face < 0); return; }
    if (this.state === 'warpout') { drawW(this.stT < 6 ? S.idle : this.stT < 11 ? S.tp1 : S.tp0, bx, by, this.face < 0); return; }
    if (this.state === 'dead') return;
    if ((this.inv > 0 || G.phase === 'door') && this.state !== 'hurt' && (G.t & 2)) return;
    let { pose, flip } = this.currentPose();
    if (this.shootT > 0 && S[pose + 'S']) pose += 'S';
    let flash = null;
    if (this.charge >= this.ch1) {
      const lv2 = this.charge >= this.ch2, lv3 = this.charge >= this.ch3;
      if ((G.t >> 1) % (lv2 ? 2 : 3) === 0) flash = lv3 ? ((G.t >> 2) & 1 ? '#ffb040' : '#ffffff') : lv2 ? ((G.t >> 2) & 1 ? '#a0f8ff' : '#ffffff') : HERO_PALS[0][1];
    }
    if (this.airDashT > 0) drawW((SPR as SprTable).airDashTrail[(G.t >> 1) & 1], bx - this.airDashDir * 9, by - 2, flip);
    drawW(S[pose], bx, by, flip, flash);
    if (this.charge >= this.ch1) {
      const lv2 = this.charge >= this.ch2, lv3 = this.charge >= this.ch3;
      ctx.fillStyle = lv3 ? ((G.t & 4) ? '#ffb040' : '#ffffff') : lv2 ? ((G.t & 4) ? '#80f0ff' : '#ffffff') : '#ffe060';
      for (let i = 0; i < 6; i++) {
        const a = G.t * 0.21 + i * 1.047, r = 20 - ((G.t * 1.3 + i * 7) % 20);
        const px = bx + Math.cos(a) * r - G.camx, py = this.y + 11 + Math.sin(a) * r * 0.9 - G.camy;
        ctx.fillRect(Math.round(px) - 1, Math.round(py), 3, 1); ctx.fillRect(Math.round(px), Math.round(py) - 1, 1, 3);
      }
    }
  }
}

// ---------- Player projectiles ----------
const PSHOT_DEF: Record<PShotKind, PShotDef> = {
  pellet: { w: 8, h: 6, spd: 6, dmg: 1, weapon: 0 },
  charge1: { w: 14, h: 10, spd: 6.5, dmg: 2, weapon: 0 },
  charge2: { w: 24, h: 16, spd: 7, dmg: 4, pierce: true, weapon: 0 },
  charge3: { w: 30, h: 20, spd: 4.5, dmg: 6, pierce: true, weapon: 0 },
  fireball: { w: 10, h: 10, spd: 3, dmg: 3, weapon: 1 },
  flame: { w: 10, h: 14, spd: 2.6, dmg: 2, pierce: true, weapon: 1 },
  ice: { w: 10, h: 10, spd: 0, dmg: 2, weapon: 2 },
  spark: { w: 12, h: 12, spd: 3.6, dmg: 2, weapon: 3 },
  gale: { w: 14, h: 10, spd: 4, dmg: 2, weapon: 4 },
  quakePod: { w: 12, h: 12, spd: 3, dmg: 3, pierce: true, weapon: 5 },
  quakeWave: { w: 16, h: 12, spd: 3, dmg: 3, pierce: true, weapon: 5 },
  tidal: { w: 20, h: 12, spd: 3, dmg: 2, pierce: true, weapon: 6 },
  hive: { w: 12, h: 4, spd: 7, dmg: 2, weapon: 7 },
  gravityOrb: { w: 12, h: 12, spd: 3, dmg: 0, weapon: 8 },
  gravityField: { w: 80, h: 80, spd: 0, dmg: 3, weapon: 8 },
  saber: { w: 8, h: 8, spd: 0, dmg: 3, pierce: true, weapon: 0 }, // One's blade; SaberHit (one.ts) sets its box and power
};
class PShot {
  declare x: number; declare y: number; declare w: number; declare h: number;
  declare vx: number; declare vy: number;
  declare kind: PShotKind; declare dmg: number; declare pierce: boolean; declare dir: number; declare t: number;
  declare dead: boolean; declare deflected: boolean;
  declare cast: ShotCast; declare weapon: number; declare hitSet: Set<Entity>;
  declare orbit?: boolean; declare ang: number; declare life: number;
  declare flight: 'out' | 'return'; declare outT: number; declare field?: boolean;
  declare sweepBox?: Box | null; declare chargeLevel?: number; declare arms?: boolean;
  declare bounced?: boolean;
  /** Who fired it. The shot updates with that player seated (updatePlayerShots). */
  declare owner: Player;
  /** One's blade: persists through targets. `heavy` counts as a full charge; `bossDmg` is what a boss takes from it. */
  declare saber?: boolean; declare heavy?: boolean; declare bossDmg?: number;
  constructor(kind: PShotKind, x: number, y: number, dir: number, cast?: ShotCast) {
    const d = PSHOT_DEF[kind];
    this.owner = G.player;
    this.kind = kind; this.w = d.w; this.h = d.h; this.dmg = d.dmg; this.pierce = !!d.pierce;
    this.x = x - d.w / 2; this.y = y - d.h / 2; this.dir = dir;
    this.vx = d.spd * dir; this.vy = 0; this.t = 0; this.dead = false; this.deflected = false;
    this.cast = cast || createShotCast(d.weapon); this.cast.weapon = d.weapon;
    this.weapon = d.weapon; this.hitSet = kind === 'ice' ? new Set() : this.cast.hitSet;
    this.bounced = false;
    if (kind === 'fireball') this.vy = -2.6;
    if (kind === 'ice') { this.orbit = true; this.ang = 0; this.life = 600; }
    if (kind === 'spark') { this.ang = dir > 0 ? 0 : Math.PI; }
    if (kind === 'gale') { this.flight = 'out'; this.outT = 0; this.pierce = true; }
    if (kind === 'quakePod') { this.vy = -1.5; this.life = 90; }
    if (kind === 'quakeWave') this.life = 80;
    if (kind === 'tidal') this.life = 90;
    if (kind === 'hive') this.life = 60;
    if (kind === 'gravityOrb') this.life = 30;
    if (kind === 'gravityField') { this.life = 90; this.field = true; this.pierce = true; }
  }
  update() {
    this.t++;
    const P = G.player;
    if (this.deflected) { this.x += this.vx; this.y += this.vy; if (this.t > 40) this.dead = true; this.cull(); return; }
    switch (this.kind) {
      case 'fireball':
        this.vy += 0.2;
        if (this.resolveWorldResult(this.interact(this.x + this.vx, this.y + this.vy))) break;
        this.x += this.vx;
        if (moveY(this, this.vy)) {
          this.dead = true;
          const fx = this.x + 5, fy = this.y + this.h;
          for (const d of [-1, 1]) G.pshots.push(new PShot('flame', fx, fy - 7, d));
          SFX('fire');
        }
        break;
      case 'flame':
        if (this.resolveWorldResult(this.interact(this.x + this.vx, this.y))) break;
        if (moveX(this, this.vx) || this.t > 50) this.dead = true;
        this.vy += 0.3; if (moveY(this, this.vy)) this.vy = 0;
        break;
      case 'ice':
        if (this.orbit) {
          this.ang += 0.13; this.life--;
          const nx = cx(P) + Math.cos(this.ang) * 20 - 5, ny = P.y + 12 + Math.sin(this.ang) * 20 - 5;
          if (this.resolveWorldResult(this.interact(nx, ny))) break;
          this.x = nx; this.y = ny;
          if (this.life <= 0 || P.state === 'dead') this.dead = true;
          for (const e of G.eshots) if (!e.dead && !e.big && overlap(this, e)) { e.dead = true; spawnFx('hit', cx(e), cy(e)); }
        } else {
          const result = this.interact(this.x + this.vx, this.y + this.vy);
          if (!this.resolveWorldResult(result)) { this.x += this.vx; this.y += this.vy; }
        }
        break;
      case 'spark': {
        let best = null, bd = 220 * 220;
        for (const e of G.ents) {
          if (!e.enemy || e.dead || e.intangible || e.noHome) continue;
          const dx = cx(e) - cx(this), dy = cy(e) - cy(this), d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = e; }
        }
        for (const m of G.level.materials || []) if (m.kind === 'coil' && !m.powered) {
          const target = { x: m.rect[0] * 16, y: m.rect[1] * 16, w: 16, h: 16 } as Entity;
          const dx = cx(target) - cx(this), dy = cy(target) - cy(this), d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = target; }
        }
        if (best && this.t > 6) {
          const ta = Math.atan2(cy(best) - cy(this), cx(best) - cx(this));
          let da = ta - this.ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          this.ang += clamp(da, -0.12, 0.12);
        }
        const nx = this.x + Math.cos(this.ang) * 3.6, ny = this.y + Math.sin(this.ang) * 3.6;
        if (!this.resolveWorldResult(this.interact(nx, ny))) { this.x = nx; this.y = ny; }
        if (this.t > 150) this.dead = true;
        break;
      }
      case 'gale': this.updateGale(); break;
      case 'quakePod': this.updateQuakePod(); break;
      case 'quakeWave': this.updateQuakeWave(); break;
      case 'tidal': this.updateLinear(true); break;
      case 'hive': this.updateLinear(false, true); break;
      case 'gravityOrb': this.updateGravityOrb(); break;
      case 'gravityField': this.updateGravityField(); break;
      default:
        if (!this.resolveWorldResult(this.interact(this.x + this.vx, this.y))) {
          if (this.kind !== 'charge3') this.x += this.vx;
          else if (moveX(this, this.vx)) {
            if (!this.bounced) { this.bounced = true; this.vx = -this.vx; this.dir = -this.dir; spawnFx('hit', this.x + (this.vx > 0 ? this.w : 0), cy(this)); }
            else this.dead = true;
          }
        }
    }
    this.cull();
  }
  cull() {
    if (this.x < G.camx - 32 || this.x > G.camx + activeViewW() + 32 || this.y > G.camy + H + 32 || this.y < G.camy - 64) this.dead = true;
  }
  interact(nx: number, ny: number): WeaponImpactResult {
    const rect = (x: number, y: number): ShotRect => this.kind === 'gravityField'
      ? { x, y, w: this.w, h: this.h, circle: true, cx: x + 40, cy: y + 40, radius: 40 }
      : { x, y, w: this.w, h: this.h };
    return tryWeaponWorldInteraction(this, rect(this.x, this.y), rect(nx, ny));
  }
  resolveWorldResult(result: WeaponImpactResult): boolean {
    if (result === 'deflect') {
      if (this.kind === 'charge3') {
        if (this.bounced) this.dead = true;
        else { this.bounced = true; this.vx = -this.vx; this.dir = -this.dir; SFX('crack'); }
      } else this.deflect();
      return true;
    }
    if (result === 'stop') { this.dead = true; return true; }
    return false;
  }
  updateLinear(terrain = true, swept = false) {
    const nx = this.x + this.vx, result = this.interact(nx, this.y);
    if (this.resolveWorldResult(result)) return;
    if (swept && moveX(this, this.vx)) { this.dead = true; return; }
    else if (terrain && moveX(this, this.vx)) { this.dead = true; return; }
    else if (!terrain) this.x = nx;
    if (swept) this.sweepBox = { x: Math.min(this.x - this.vx, this.x), y: this.y, w: this.w + Math.abs(this.vx), h: this.h };
    this.life--;
    if (this.life <= 0 || this.t > (this.kind === 'tidal' ? 90 : 60)) this.dead = true;
  }
  updateGale() {
    if (this.flight === 'out') {
      const nx = this.x + this.vx, result = this.interact(nx, this.y);
      if (this.resolveWorldResult(result)) return;
      if (moveX(this, this.vx)) this.flight = 'return';
      else if (++this.outT >= 24) this.flight = 'return';
      return;
    }
    const P = G.player, dx = cx(P) - cx(this), dy = cy(P) - cy(this), d = Math.hypot(dx, dy);
    if (d <= 12) { this.dead = true; return; }
    this.vx = dx / d * 5; this.vy = dy / d * 5;
    const nx = this.x + this.vx, ny = this.y + this.vy;
    if (this.resolveWorldResult(this.interact(nx, ny))) return;
    this.x = nx; this.y = ny;
    if (this.t >= 90) this.dead = true;
  }
  updateQuakePod() {
    const nx = this.x + this.vx, result = this.interact(nx, this.y);
    if (this.resolveWorldResult(result)) return;
    if (moveX(this, this.vx)) { this.dead = true; return; }
    this.vy = Math.min(this.vy + 0.25, 5.5);
    if (this.resolveWorldResult(this.interact(this.x, this.y + this.vy))) return;
    const predicted = { x: this.x, y: this.y + this.vy, w: this.w, h: this.h };
    const probe = { x: this.x, y: this.y, w: this.w, h: this.h };
    const landed = moveY(probe, this.vy);
    const transformed = landed && this.vy > 0;
    if (transformed) {
      processShotTargets(this, predicted);
      if (this.dead || this.deflected) return;
      this.kind = 'quakeWave'; this.w = 16; this.h = 12; this.dmg = 3; this.pierce = true;
      this.x -= 2; this.y = probe.y; this.vx = this.dir * 3; this.vy = 0; this.t = 0; this.life = 80;
      return;
    }
    this.y = probe.y;
    this.life--;
    if (this.life <= 0) this.dead = true;
  }
  updateQuakeWave() {
    const nx = this.x + this.vx, result = this.interact(nx, this.y);
    if (this.resolveWorldResult(result)) return;
    const probe = { x: this.x, y: this.y, w: this.w, h: this.h };
    if (moveX(probe, this.vx)) { this.dead = true; return; }
    let drop = 0;
    while (drop <= 16 && !solidAt(cx(probe), probe.y + probe.h + drop)) drop++;
    if (drop > 16) { this.dead = true; return; }
    this.x = probe.x; this.y += drop; this.life--;
    if (this.life <= 0) this.dead = true;
  }
  updateGravityOrb() {
    const nx = this.x + this.vx, result = this.interact(nx, this.y);
    if (this.resolveWorldResult(result)) return;
    const wall = moveX(this, this.vx);
    if (!wall && solidAt(cx(this), this.y + this.h)) this.makeGravityField();
    else if (wall || this.t >= 30) this.makeGravityField();
  }
  makeGravityField() {
    const x = cx(this), y = cy(this);
    this.kind = 'gravityField'; this.field = true; this.w = 80; this.h = 80;
    this.x = x - 40; this.y = y - 40; this.vx = 0; this.vy = 0; this.life = 90; this.t = 0; this.dmg = 3; this.pierce = true;
  }
  updateGravityField() {
    if (this.life <= 0) { this.dead = true; return; }
    const result = this.interact(this.x, this.y);
    if (this.resolveWorldResult(result)) return;
    this.life--;
    for (const s of G.eshots) if (!s.dead && !s.big && circleRectOverlap(cx(this), cy(this), 40, s)) { s.dead = true; spawnFx('hit', cx(s), cy(s)); }
    if (this.life <= 0) this.dead = true;
  }
  deflect() {
    if (this.kind === 'quakeWave' || this.kind === 'gravityField') { this.dead = true; SFX('ting'); return; }
    this.deflected = true; this.vx = -this.vx * 0.6 || -this.dir * 3; this.vy = -3.5; this.t = 0; SFX('ting');
    if (this.kind === 'ice') this.orbit = false;
  }
  draw() {
    drawProjectile(this, cx(this) - G.camx, cy(this) - G.camy);
  }
}

function drawProjectile(shot: PShot, x: number, y: number) {
  const art = (SPR as SprTable).projectile[shot.kind];
  if (!art) return;
  const age = art.localAge ? shot.t : G.t, frame = (age >> 2) % art.frames.length;
  drawSpr(art.frames[frame], x, y + (art.bottom ? shot.h / 2 : 0), art.flip && shot.vx < 0);
}
function spawnWeaponImpact(weapon: number, x: number, y: number) {
  const frames = (SPR as SprTable).weaponImpact[weapon];
  if (!frames) return;
  const fx = new Fx('hit', x, y); fx.frames = frames; fx.rate = 3; G.fx.push(fx);
}

function circleRectOverlap(x: number, y: number, r: number, box: Box): boolean {
  const px = clamp(x, box.x, box.x + box.w), py = clamp(y, box.y, box.y + box.h);
  return (x - px) ** 2 + (y - py) ** 2 <= r * r;
}
function shotTouchesTarget(s: Box & { kind?: string }, e: Box): boolean {
  return s.kind === 'gravityField' ? circleRectOverlap(cx(s), cy(s), 40, e) : overlap(s, e);
}
function processShotTargets(s: PShot, box: Box) {
  if (s.dead || s.deflected || s.kind === 'gravityOrb') return;
  for (const e of G.ents) {
    if (!e.enemy || e.dead || e.intangible || (s.kind === 'spark' && e.noHome) || s.hitSet.has(e) || !shotTouchesTarget(box, e)) continue;
    if (s.saber) { (s as SaberHit).strike(e); continue; }
    const result = e.hurt!(s);
    if (result === 'deflect') { s.deflect(); break; }
    if (!result) continue;
    s.hitSet.add(e);
    spawnWeaponImpact(s.weapon, cx(e), cy(e));
    const alive = !e.dead && e.state !== 'dying' && !!e.enemy; // a regrowing Icicle clears `enemy` when hit, so piercing shots pass through it
    if (!s.pierce || (alive && s.kind !== 'flame' && s.kind !== 'gale' && s.kind !== 'gravityField')) { s.dead = true; break; }
  }
}
function updatePlayerShots() {
  for (const s of G.pshots) asPlayer(s.owner, () => {
    s.update();
    processShotTargets(s, s.sweepBox || s);
    s.sweepBox = null;
  });
  G.pshots = G.pshots.filter(s => !s.dead);
}
