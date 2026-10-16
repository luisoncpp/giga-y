'use strict';
// Gale Raptor behaviour checks over the real classic-script runtime: registry construction, entry, shuffled bag,
// every attack's warning/active clocks and damage rectangles, recovery lengths, weakness/stun cancellation,
// Buster and special damage, contact and projectile damage, the gust push, and real-input fights.
// Direct b.update() calls exercise the actor in isolation; the fights run the whole game through tick().
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { advance } = require('./stage-harness.cjs');

// Helpers live in the VM so each case reads like game code: T.stage() puts Giga in a boss room, T.make(hp) spawns a fighting Raptor.
const PRELUDE = `globalThis.T = (() => {
  const a = (ok, m) => { if (!ok) throw Error(m); };
  const stage = (id = 'intro') => {
    G.progress = defaultProgress(); G.lives = 3; startStage(id);
    G.camx = G.level.bossRoomX; G.camy = G.level.bossRoomY; G.phase = 'boss'; G.state = 'play';
    const R = ROOM(), P = G.player;
    P.state = 'normal'; P.inv = 0; P.hp = P.maxhp; P.weapon = 0; P.x = R.l + 12; P.y = R.floor - P.h; P.onGround = true;
    G.ents = []; G.eshots = []; G.pshots = []; Math.random = srng(2026);
    return R;
  };
  const make = (hp = 28, x) => {
    const R = ROOM(), b = new BOSS_TYPES.raptor(x === undefined ? R.mid : x);
    b.y = R.floor - 64 - b.h / 2; b.hp = hp; b.start(); b.initialIdle = false; G.boss = b; G.ents = [b]; G.eshots = [];
    return b;
  };
  const run = (b, n) => { for (let i = 0; i < n; i++) b.update(); };
  const toWarning = (b, attack) => { b.attackBag = [attack]; b.lastAttack = undefined; run(b, b.idleLength()); a(b.ai === 'warning' && b.attack === attack && b.warningT === 0, 'warning for ' + attack); };
  const toActive = (b, attack) => { toWarning(b, attack); run(b, 30); a(b.ai === attack && b.aiT === 0, attack + ' active'); };
  const rel = (b, R) => cy(b) - (R.floor - 176);
  return { a, stage, make, run, toWarning, toActive, rel };
})()`;

const game = createGame({ botTuning: true }); // boss values as authored; Giga's damage scale is checked in check-upgrades.cjs
const inVM = fn => game.run('(' + fn + ')()');
game.run(PRELUDE);

// Registry construction, entry and intro sequencing.
inVM(() => {
  const { a } = T, R = T.stage();
  a(BOSS_TYPES.raptor === Raptor && BOSS_DISPLAY.raptor.ctor === Raptor, 'registry holds the Raptor constructor');
  a(BOSS_DISPLAY.raptor.name === 'GALE RAPTOR' && BOSS_DISPLAY.raptor.theme === 'wind' && BOSS_DISPLAY.raptor.portraitY === 44 && BOSS_DISPLAY.raptor.introY === 76, 'display metadata and portrait offsets unchanged');
  a(bossSprite('raptor').w === 40 && bossSprite('raptor').h === 40, 'registered portrait sprite still works');
  const b = new BOSS_TYPES.raptor(R.r - 56);
  a(b.w === 30 && b.h === 28 && b.maxhp === 28 && b.dmg === 4 && b.hp === 0 && b.state === 'enter' && b.intangible, 'constructed 28 HP, 30x28 body, contact 4, intangible');
  a(b.bossKey === 'raptor' && b.weaknesses.join() === '3,8' && b.name === 'GALE RAPTOR', 'Spark Seeker and Gravity Anchor weaknesses');
  G.boss = b; G.ents = [b];
  const shot = { weapon: 0, kind: 'pellet', x: b.x, y: b.y, w: 8, h: 6 };
  let n = 0;
  while (b.state === 'enter' && n < 400) { a(b.hurt(shot) === 'deflect', 'untouchable while entering'); b.update(); n++; }
  a(b.state === 'pose' && n > 15 && n < 120, 'entry ends in pose: ' + n);
  a(Math.abs(cy(b) - (R.floor - 64)) < 1e-9, 'lands on the hover height');
  for (let i = 0; i < 46; i++) { a(b.hurt(shot) === 'deflect' && b.state !== 'fight', 'untouchable during pose'); b.update(); }
  a(b.state === 'ready' && b.intangible, 'pose then ready');
  b.hp = 28; b.start();
  a(b.state === 'fight' && !b.intangible && b.ai === 'idle', 'start() begins the fight');
  // The real game fills HP and starts the fight; draw() is silent and pure in every pose.
  b.update(); b.draw();
});
console.log('PASS raptor: registry construction, 28 HP / 30x28 / contact 4, entry, pose, ready and start');

// The shuffled bag, driven through the real fight clock.
inVM(() => {
  const { a } = T, R = T.stage();
  for (const seed of [1, 2, 3, 7, 2026]) {
    Math.random = srng(seed);
    const b = T.make(28), seen = [];
    for (let i = 0; i < 6000 && seen.length < 36; i++) {
      const was = b.ai; b.update();
      if (b.ai === 'warning' && was !== 'warning') seen.push(b.attack);
      G.eshots = [];
    }
    a(seen.length === 36, 'collected attacks for seed ' + seed);
    for (let i = 0; i < 36; i += 3) a(new Set(seen.slice(i, i + 3)).size === 3, 'bag of three has each attack once: ' + seen.join());
    for (let i = 3; i < 36; i += 3) a(seen[i] !== seen[i - 1], 'first of a bag never repeats the previous last: ' + seen.join());
    a(seen.every(x => ['fan', 'swoop', 'gust'].includes(x)), 'only the three attacks');
  }
});
console.log('PASS raptor: shuffled fan/swoop/gust bags (5 seeds, 36 real attacks each) never repeat across a bag boundary');

// Recovery and warning clocks at full, 14 and below-14 health.
inVM(() => {
  const { a } = T, R = T.stage();
  for (const hp of [28, 14, 13]) {
    const b = T.make(hp); b.initialIdle = true;
    T.run(b, 49); a(b.ai === 'idle', 'initial wait 49'); b.update(); a(b.ai === 'warning', 'initial wait ends at 50');
    const c = T.make(hp), len = hp < 14 ? 24 : 36;
    c.recover(); T.run(c, len - 1); a(c.ai === 'idle', 'recovery holds ' + (len - 1) + ' at ' + hp); c.update(); a(c.ai === 'warning', 'recovery ends at ' + len + ' at HP ' + hp);
    for (const attack of ['fan', 'swoop', 'gust']) {
      const d = T.make(hp); T.toWarning(d, attack);
      T.run(d, 29); a(d.ai === 'warning' && d.warningT === 29 && !G.eshots.length, attack + ' warning is 30 ticks at HP ' + hp + ' (no shots yet)');
      d.update(); a(d.ai === attack && d.aiT === 0, attack + ' becomes active on warning tick 30 at HP ' + hp);
    }
  }
  const low = T.make(13); low.recover(); low.update(); low.hp = 28; T.run(low, 34); a(low.ai === 'idle', 'recovery length is read live: raising HP restores 36');
});
console.log('PASS raptor: initial wait 50, recovery 36 (24 only below 14 HP), every warning 30 ticks at every health');

// Feather fan: warning aim lock, blade count/speed/life/size, active length, hover height.
inVM(() => {
  const { a } = T, R = T.stage();
  for (const hp of [28, 14, 13]) {
    const b = T.make(hp), P = G.player; P.x = R.l + 20; P.y = R.floor - P.h;
    T.toWarning(b, 'fan'); T.run(b, 29);
    a(Math.abs(T.rel(b, R) - 112) < 1e-9, 'fan warns at hover centre y 112');
    P.x = R.r - 40; P.y = R.floor - P.h - 40; // Giga's position when the aim is captured (warning tick 30)
    b.update(); const px = cx(P), py = cy(P), ox = cx(b), oy = cy(b), base = Math.atan2(py - oy, px - ox);
    a(Math.abs(b.aimA - base) < 1e-9 && !G.eshots.length, 'aim captured on warning tick 30');
    P.x = R.l + 8; P.y = R.floor - P.h; // later movement must not re-aim
    b.update();
    const n = hp < 14 ? 7 : 5, shots = G.eshots.slice();
    a(shots.length === n, n + ' blades at HP ' + hp);
    const angs = shots.map(s => Math.atan2(s.vy, s.vx)).sort((x, y) => x - y);
    a(Math.abs(angs[0] - (base - Math.PI / 6)) < 1e-9 && Math.abs(angs[n - 1] - (base + Math.PI / 6)) < 1e-9, 'fan spans +-30 degrees around the captured aim');
    a(shots.every(s => Math.abs(Math.hypot(s.vx, s.vy) - 2.2) < 1e-9 && s.dmg === 3 && s.w === 12 && s.h === 6 && s.life === 90 && Math.abs(cx(s) - ox) < 1e-9 && Math.abs(cy(s) - oy) < 1e-9), 'blades: 2.2 px/tick, 12x6, damage 3, life 90, from the boss centre');
    // blades ignore terrain and end at the arena bounds
    const sx = shots.map(s => cx(s));
    for (let i = 0; i < 130; i++) for (const s of shots) s.update();
    a(shots.every(s => s.dead), 'blades end by bounds or lifetime');
    // 45 active ticks, the body holds its hover centre throughout
    const c = T.make(hp); T.toActive(c, 'fan'); const before = c.y;
    for (let i = 0; i < 44; i++) { c.update(); a(c.ai === 'fan' && c.y === before, 'fan holds hover'); }
    c.update(); a(c.ai === 'idle' && c.aiT === 0, 'fan active lasts exactly 45 ticks');
  }
});
console.log('PASS raptor: fan aim captured at tick 30, 5/7 blades over +-30 deg at 2.2 px/tick, life 90, 12x6 damage 3, 45 active ticks at hover 112');

// Low swoop: locked direction, lane, speed, clamp, settle, recovery.
inVM(() => {
  const { a } = T, R = T.stage();
  for (const dirWant of [1, -1]) {
    const b = T.make(28), P = G.player;
    P.x = dirWant > 0 ? R.r - 40 : R.l + 26; P.y = R.floor - P.h;
    T.toWarning(b, 'swoop');
    a(b.dir === dirWant && b.stance === 'swoop', 'swoop direction locked toward Giga at warning start');
    const x0 = b.x;
    for (let i = 0; i < 29; i++) { P.x = dirWant > 0 ? R.l + 20 : R.r - 40; b.update(); a(b.dir === dirWant, 'direction never re-aims'); }
    a(b.x === x0 && b.ai === 'warning', 'stationary horizontally while warning');
    a(Math.abs(T.rel(b, R) - 144) < 1e-9, 'warning descends to the lane centre y 144');
    const L = b.swoopLane();
    a(L.y === R.floor - 32 - 14 && L.h === 28 && (dirWant > 0 ? L.x === b.x && L.x + L.w === R.r : L.x === R.l && L.x + L.w === b.x + b.w), 'lane rectangle = body swept to the wall');
    b.update(); a(b.ai === 'swoop' && b.aiT === 0, 'active after 30');
    const start = b.x; let prev = b.x, speeds = [], walled = -1;
    for (let i = 0; i < 64; i++) {
      b.update(); speeds.push(b.x - prev); prev = b.x;
      a(b.x >= R.l && b.x + b.w <= R.r, 'clamped inside arena');
      if (walled < 0 && b.settled) walled = i;
      if (walled < 0) a(Math.abs(T.rel(b, R) - 144) < 1e-9, 'lane height held until the wall');
    }
    a(speeds.slice(0, 5).every(v => Math.abs(v - dirWant * 3.5) < 1e-9), 'swoops at 3.5 px/tick');
    a(walled > 0 && (dirWant > 0 ? b.x + b.w === R.r : b.x === R.l), 'stops against the wall');
    a(Math.abs(T.rel(b, R) - 162) < 1e-9 && cy(b) + b.h / 2 === R.floor, 'settles on the floor at centre y 162');
    a(b.ai === 'idle' && b.aiT === 0, 'recovers after exactly 64 active ticks');
    a(speeds.slice(walled + 1).every(v => v === 0), 'no drift while settling');
  }
  const b = T.make(28); T.toActive(b, 'swoop'); T.run(b, 63); a(b.ai === 'swoop', 'active 63'); b.update(); a(b.ai === 'idle', 'active 64');
});
console.log('PASS raptor: swoop direction locked, lane = swept body rectangle, 3.5 px/tick at centre y 144, wall clamp, floor settle at 162, 64 active ticks');

// Gust blade: direction lock, push numbers, wall resolution, blade timing and aim, push ends with the attack.
inVM(() => {
  const { a } = T, R = T.stage();
  const P = G.player;
  for (const [airborne, push] of [[false, 1.0], [true, 1.4]]) {
    const b = T.make(28); P.x = R.mid + 60; P.state = 'normal';
    T.toWarning(b, 'gust'); a(b.dir === 1, 'gust direction locked toward Giga at warning start');
    T.run(b, 15); const warnX = P.x; T.run(b, 14);
    a(P.x === warnX && !G.eshots.length, 'no push or shot during the intake warning');
    P.x = R.mid - 40; // moves to the other side: direction stays
    b.update(); a(b.ai === 'gust' && b.dir === 1, 'active; direction fixed');
    P.onGround = airborne ? false : true; P.y = airborne ? R.floor - P.h - 30 : R.floor - P.h;
    const xs = [];
    for (let i = 0; i < 60; i++) {
      P.onGround = !airborne; P.y = airborne ? R.floor - P.h - 30 : R.floor - P.h; P.airDashT = 0;
      const x = P.x; b.update(); xs.push(P.x - x);
      if (i === 29) a(!G.eshots.length, 'no blade before active tick 30');
      if (i === 30) {
        const s = G.eshots[0];
        a(G.eshots.length === 1 && s.w === 12 && s.h === 6 && s.dmg === 3 && s.life === 60 && Math.abs(Math.hypot(s.vx, s.vy) - 2.5) < 1e-9, 'one 12x6 blade, 2.5 px/tick, life 60 at active tick 30');
      }
    }
    a(xs.slice(0, 30).every(d => Math.abs(d - push) < 1e-9) && xs.slice(0, 59).every(d => Math.abs(d - push) < 1e-9), 'push is ' + push + ' px/tick ' + (airborne ? 'airborne' : 'grounded') + ' for the whole attack: ' + xs.slice(0, 5));
    const x = P.x; a(b.ai === 'idle', 'attack over'); T.run(b, 3); a(P.x === x, 'push ends with the attack');
    // the blade's aim was captured at active tick 30, not re-aimed
    G.eshots = [];
  }
  // collision-resolved: a wall stops the push
  const c = T.make(28); P.x = R.r - P.w; P.y = R.floor - P.h; P.onGround = true; T.toWarning(c, 'gust'); c.dir = 1; T.run(c, 30);
  const wallX = P.x; T.run(c, 10); a(P.x === wallX && P.x + P.w <= R.r, 'wall resolves the push');
  // an air dash ignores the wind, as it does for force zones
  const d = T.make(28); P.x = R.mid; T.toActive(d, 'gust'); d.dir = 1; P.airDashT = 5; const dx = P.x; d.update(); a(P.x === dx, 'air dash ignores the gust');
  // aim captured at tick 30
  const e = T.make(28); P.x = R.l + 30; P.y = R.floor - P.h; P.airDashT = 0; T.toActive(e, 'gust'); T.run(e, 30);
  P.x = R.r - 30; P.airDashT = 5; const aim = Math.atan2(cy(P) - cy(e), cx(P) - cx(e)); e.update(); // air dash: no push moves Giga this tick
  const s = G.eshots[0]; a(Math.abs(Math.atan2(s.vy, s.vx) - aim) < 1e-9, 'blade aim captured at active tick 30');
  P.x = R.l + 30; const vx = s.vx; s.update(); a(s.vx === vx, 'blade never re-aims');
});
console.log('PASS raptor: gust direction locked, push 1.0 grounded / 1.4 airborne via collision-resolved movement, air dash immune, blade at active tick 30, push ends with the attack');

// Weakness hits, stun cancellation, special and Buster damage.
inVM(() => {
  const { a } = T, R = T.stage(), P = G.player;
  const pose = (b, name) => {
    if (name === 'idle') return;
    if (name === 'fan-warning') { T.toWarning(b, 'fan'); T.run(b, 12); }
    else if (name === 'fan-active') { T.toActive(b, 'fan'); T.run(b, 6); }
    else if (name === 'swoop-warning') { T.toWarning(b, 'swoop'); T.run(b, 20); }
    else if (name === 'swoop-active') { T.toActive(b, 'swoop'); T.run(b, 12); }
    else if (name === 'gust-warning') { T.toWarning(b, 'gust'); T.run(b, 10); }
    else if (name === 'gust-active') { T.toActive(b, 'gust'); T.run(b, 33); }
  };
  for (const weapon of [3, 8]) for (const name of ['idle', 'fan-warning', 'fan-active', 'swoop-warning', 'swoop-active', 'gust-warning', 'gust-active']) {
    P.x = R.l + 20; P.y = R.floor - P.h; P.onGround = true;
    const b = T.make(28); pose(b, name);
    const owned = G.eshots.slice(), shot = new PShot(WPN[weapon].demo, cx(b), cy(b), 1);
    a(b.hurt(shot) === true && b.hp === 24 && b.inv === 30 && b.stun === 30, 'weapon ' + weapon + ' during ' + name + ' deals 4, stuns 30');
    a(b.ai === 'idle' && b.aiT === 0 && b.attack === '' && b.warningT === 0, 'attack cancelled during ' + name);
    a(owned.every(s => s.dead) && b.shots.length === 0, 'owned shots cleared during ' + name);
    a(b.stance !== 'swoop', 'no stale swoop stance');
    const px = P.x, shots = G.eshots.filter(s => !s.dead).length;
    for (let i = 0; i < 30; i++) { b.update(); a(G.eshots.filter(s => !s.dead).length === shots && P.x === px && b.ai === 'idle' && b.aiT === 0, 'stunned boss does nothing'); }
    a(b.stun === 0, 'stun ends after 30');
    const len = b.hp < 14 ? 24 : 36;
    T.run(b, len - 1); a(b.ai === 'idle', 'recovery resumes after stun'); b.update(); a(b.ai === 'warning', 'recovery ends after ' + len);
    if (name.startsWith('swoop')) a(cy(b) + b.h / 2 === R.floor, 'interrupted swoop lands on the floor');
    for (const s of G.eshots) s.dead = true;
  }
  // non-weak specials
  for (const weapon of [1, 2, 4, 5, 6, 7]) {
    const b = T.make(28), shot = new PShot(WPN[weapon].demo, cx(b), cy(b), 1);
    a(b.hurt(shot) === true && b.hp === 27 && b.inv === 12 && b.stun === 0, 'special ' + weapon + ' deals 1 without stun');
  }
  // Buster family
  const dmg = (o) => { const b = T.make(28); b.hurt(Object.assign({ x: b.x, y: b.y, w: 8, h: 8, weapon: 0 }, o)); return [28 - b.hp, b.inv, b.stun]; };
  a(dmg({ kind: 'pellet' }).join() === '1,12,0', 'pellet 1');
  a(dmg({ kind: 'charge1' }).join() === '2,12,0', 'first charge 2');
  a(dmg({ kind: 'charge2' }).join() === '3,12,0', 'full charge 3');
  a(dmg({ kind: 'charge2', arms: true }).join() === '4,12,0', 'Arms full charge 4');
  a(dmg({ kind: 'charge3' }).join() === '4,12,0', 'overcharge 4');
  // untouchable while invulnerable and while dying
  const c = T.make(28); c.hurt({ weapon: 0, kind: 'pellet', x: c.x, y: c.y, w: 8, h: 8 }); a(c.hurt({ weapon: 0, kind: 'pellet', x: c.x, y: c.y, w: 8, h: 8 }) === 'deflect' && c.hp === 27, 'invulnerability deflects');
  // no flight invulnerability: every attack state accepts hits
  for (const name of ['fan-warning', 'swoop-active', 'gust-active']) { const b = T.make(28); pose(b, name); a(b.hurt({ weapon: 0, kind: 'pellet', x: b.x, y: b.y, w: 8, h: 8 }) === true && !b.intangible, 'hittable during ' + name); }
});
console.log('PASS raptor: weakness (Spark Seeker, Gravity Anchor) deals 4, 30-tick stun cancels the attack and its shots in every phase; specials 1; Buster 1/2/3/Arms 4; hittable in every attack state');

// Contact damage, projectile damage, death and clean-up through the real game loop.
inVM(() => {
  const { a } = T;
  let R = T.stage(), P = G.player, b = T.make(28);
  P.x = cx(b) - 7; P.y = cy(b) - 13; P.onGround = false; P.vy = 0;
  const hp0 = P.hp; tick(); a(hp0 - P.hp === 4, 'contact damage 4: ' + (hp0 - P.hp));
  R = T.stage(); P = G.player; b = T.make(28);
  const s = new EShot('blade', cx(P), cy(P), 0, 0, { w: 12, h: 6, dmg: 3, life: 60, upd: raptorBladeUpdate, drw: drawRaptorBlade });
  G.eshots.push(s); b.shots.push(s); const hp1 = P.hp; tick(); a(hp1 - P.hp === 3 && s.dead, 'blade damage 3, blade consumed: ' + (hp1 - P.hp));
  // death clears every encounter-owned actor, then the shared death sequence raises the victory flag
  R = T.stage(); b = T.make(28); T.toActive(b, 'fan'); T.run(b, 3); a(G.eshots.length === 5, 'fan in flight');
  b.hp = 1; b.hurt({ weapon: 0, kind: 'pellet', x: b.x, y: b.y, w: 8, h: 8 });
  a(b.state === 'dying' && G.eshots.length === 0 && b.shots.length === 0, 'death clears blades and owned shots');
  let n = 0; while (!G.bossDefeated && n < 200) { b.update(); n++; }
  a(G.bossDefeated && n === 100, 'death sequence ends at tick 100: ' + n);
  a(cy(b) + b.h / 2 === R.floor, 'falls to the floor while exploding');
  // retry clears the actor with the rest of the encounter
  R = T.stage(); b = T.make(28); T.toActive(b, 'fan'); T.run(b, 3);
  G.player.die(); for (let i = 0; i < 175; i++) tick();
  a(G.boss === null && G.eshots.length === 0 && !G.ents.some(e => e.boss), 'retry after Giga dies clears the Raptor and its shots');
});
console.log('PASS raptor: contact 4 and blade 3 through tick(), death clears shots then victory flag, retry clears the encounter');

// The same attacks in a translated arena (Glacier's lair sits 224 px lower): everything is room-relative.
inVM(() => {
  const { a } = T, R = T.stage('ice'), P = G.player;
  a(G.level.bossRoomY === 224 && R.floor === 400, 'translated arena');
  const b = T.make(28); T.toActive(b, 'fan'); b.update();
  a(Math.abs(cy(b) - (R.floor - 64)) < 1e-9 && G.eshots.length === 5, 'fan at the translated hover height');
  const c = T.make(28); P.x = R.r - 40; P.y = R.floor - P.h; T.toActive(c, 'swoop'); T.run(c, 64);
  a(c.x + c.w === R.r && Math.abs(cy(c) - (R.floor - 14)) < 1e-9 && c.ai === 'idle', 'swoop clamps and settles on the translated floor');
  const d = T.make(28); T.toWarning(d, 'gust'); T.run(d, 30); const x = P.x; T.run(d, 5);
  a(P.x !== x, 'gust pushes in the translated arena');
});
console.log('PASS raptor: fan, swoop and gust are room-relative in a translated boss arena (Glacier lair, bossRoomY 224)');

// Draw is silent and pure in every pose.
inVM(() => {
  const { a } = T, R = T.stage();
  const names = [['idle'], ['fan', 'warning'], ['fan', 'active'], ['swoop', 'warning'], ['swoop', 'active'], ['gust', 'warning'], ['gust', 'active']];
  let sounds = 0; const old = SFX; SFX = () => sounds++;
  try {
    for (const [attack, phase] of names) {
      const b = T.make(13); if (attack !== 'idle') { phase === 'warning' ? T.toWarning(b, attack) : T.toActive(b, attack); T.run(b, 7); }
      const key = () => JSON.stringify(b, (k, v) => k === 'S' || k === 'shots' ? undefined : v);
      const before = key(); sounds = 0; for (let i = 0; i < 6; i++) { G.t++; b.draw(); }
      a(before === key() && sounds === 0, 'draw mutated the actor or played audio in ' + attack + ' ' + phase);
    }
    sounds = 0;
    for (const state of ['enter', 'pose', 'ready', 'dying']) { const b = T.make(28); b.state = state; b.draw(); }
    const b = T.make(28); b.stun = 10; b.draw();
    a(sounds === 0, 'draw is silent in every state');
  } finally { SFX = old; }
  const S = raptorSprites();
  for (const k of ['entry', 'hover0', 'hover1', 'warnFan', 'fanFire', 'intake', 'warnSwoop', 'swoop', 'landed', 'stun', 'death']) a(S[k].w === 76 && S[k].h === 72 && S[k].ax === 38 && S[k].ay === 65 && raptorSprites()[k] === S[k], 'shared anchor and cached pose ' + k);
});
console.log('PASS raptor: draw() is pure and silent in every pose; eleven poses share one cached anchor');

// Real-input fights through the real door, intro, boss and victory phases. The bot walks into the door, then moves,
// jumps and shoots with ordinary key presses; nothing grants health, damage or invulnerability.
function bossFight(stageId, { seed, weapon = 0, ownSpecials = false }) {
  const { startFresh } = require('./stage-harness.cjs');
  const s = startFresh(stageId, { isolateEnemies: true }), g = s.game;
  if (ownSpecials) g.run('G.progress.serpent=true;G.progress.beetle=true;'); // Spark Seeker and Gravity Anchor
  g.run(`(()=>{const L=G.level,d=L.door;${stageId === 'wind' ? '' : "L.def.boss='raptor';"}G.state='play';G.phase='play';G.pt=120;const P=G.player;P.state='normal';P.inv=0;
    P.x=d.col*16-P.w-30;P.y=(d.bot+1)*16-P.h;P.onGround=true;P.vx=0;G.camx=Math.max(0,d.col*16+16-256);G.camy=Math.max(0,Math.min(L.h*16-224,P.y+P.h-176));Math.random=srng(${seed});
    G.energy.fill(28);P.weapon=${weapon};})()`);
  // walk into the door; the game takes over for the door, entry, boss intro and the HP fill
  for (let i = 0; i < 600 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run("G.phase"), 'boss', 'reached the boss phase');
  assert.equal(g.run("G.boss instanceof Raptor&&G.boss.hp===28&&G.boss.maxhp===28&&G.boss.state==='fight'"), true);
  let jumpT = 0, ticks = 0, maxStun = 0;
  for (; g.run("G.phase==='boss'") && ticks < 7000; ticks++) {
    const keys = [];
    const v = g.run(`(()=>{const P=G.player,B=G.boss,R=ROOM();return {px:cx(P),pg:P.onGround,py:P.y+P.h,pf:P.face,bx:cx(B),by:cy(B),ai:B.ai,att:B.attack,floor:R.floor,l:R.l,r:R.r,stun:B.stun,
      blade:G.eshots.some(s=>!s.dead&&Math.abs(cx(s)-cx(P))<46&&Math.abs(cy(s)-cy(P))<34&&((cx(P)-cx(s))*s.vx>0))}})()`);
    maxStun = Math.max(maxStun, v.stun);
    const grounded = v.by > v.floor - 20, aligned = Math.abs(v.by - (v.py - 16)) < 12;
    const gap = Math.abs(v.px - v.bx), want = v.px < v.bx ? 1 : -1, lane = v.ai === 'swoop' || (v.ai === 'warning' && v.att === 'swoop');
    if (jumpT === 0 && !lane) {
      if (v.pf !== want) keys.push(want > 0 ? 'right' : 'left');
      else if (gap < 70) keys.push(want > 0 ? 'left' : 'right');
      else if (gap > 130) keys.push(want > 0 ? 'right' : 'left');
      if (v.px < v.l + 20) keys.push('right'); if (v.px > v.r - 20) keys.push('left');
    }
    // jump straight up so the apex coincides with the swoop passing under (the lane needs 46 of the jump's 54 px)
    if (jumpT > 0) { keys.push('jump'); jumpT--; }
    else if (v.pg && (v.blade || (v.ai === 'swoop' && gap <= 76 && gap > 50) || (!lane && !grounded && !aligned && ticks % 90 === 0))) { jumpT = 36; keys.push('jump'); }
    if (weapon ? ticks % 4 === 0 : ticks % 34 !== 33) keys.push('shoot');
    advance(s, keys, 1, { assertAlive: false });
    if (g.run("G.player.state==='dead'")) break;
  }
  return { s, g, ticks, maxStun, dead: g.run("G.player.state==='dead'"), phase: g.run('G.phase'), hp: g.run('G.player.hp'), bossHp: g.run('G.boss?G.boss.hp:0') };
}
const fight = (stage, opts) => { const r = bossFight(stage, opts); assert.equal(r.dead, false, `Giga survived (${stage}, seed ${opts.seed}, weapon ${opts.weapon || 0})`); assert.equal(r.phase, 'victory'); return r; };
for (const seed of [1, 2, 2026]) {
  const r = fight('intro', { seed });
  assert.equal(r.g.run('G.lives'), 3);
  console.log(`PASS raptor: real-input Buster-only fight on the flat arena, seed ${seed}: door, intro fill and victory in ${r.ticks} ticks, Giga HP ${r.hp}`);
}
{
  const r = fight('intro', { seed: 2026, weapon: 3, ownSpecials: true });
  assert.equal(r.maxStun, 30);
  console.log(`PASS raptor: real-input Spark Seeker fight, weakness stun seen, victory in ${r.ticks} ticks, Giga HP ${r.hp}`);
}
// Sky Turbine's own boss room, then the reward lifecycle: clear flag -> Gale Cutter -> saved -> reload -> select.
{
  const r = fight('wind', { seed: 2026 }), g = r.g, s = r.s;
  assert.equal(g.run("G.stageId==='wind'&&LEVEL_DATA.wind.boss==='raptor'&&G.boss.bossKey==='raptor'"), true);
  assert.equal(g.run("G.progress.raptor"), false, 'not cleared before the victory sequence ends');
  advance(s, [], 329, { assertAlive: false }); assert.equal(g.run("G.state"), 'play');
  advance(s, [], 1, { assertAlive: false });
  assert.equal(g.run("G.state==='weaponget'&&G.wg===4&&G.progress.raptor===true&&hasWeapon(4)&&WPN[4].name==='GALE CUTTER'"), true, 'clear flag, weapon reward and Gale Cutter');
  const saved = JSON.parse(g.store.get(g.run('SAVE_KEY')));
  assert.equal(saved.raptor, true, 'raptor clear is written to the save');
  const reload = createGame({ storage: Object.fromEntries(g.store) });
  assert.equal(reload.run("loadGame()&&G.progress.raptor===true&&hasWeapon(4)"), true, 'reload keeps Gale Cutter');
  advance(s, [], 91, { assertAlive: false }); advance(s, ['jump'], 1, { assertAlive: false });
  assert.equal(g.run('G.state'), 'hub');
  console.log(`PASS raptor: Sky Turbine boss room fight (${r.ticks} ticks) -> clear flag 'raptor' -> Gale Cutter reward -> save -> reload -> select`);
}
// Giga dying mid-fight: retry clears the Raptor and its shots and returns to the door checkpoint with a fresh 28 HP boss.
{
  const { startFresh } = require('./stage-harness.cjs');
  const s = startFresh('wind', { isolateEnemies: true }), g = s.game;
  g.run(`(()=>{const L=G.level,d=L.door;G.state='play';G.phase='play';G.pt=120;const P=G.player;P.state='normal';P.inv=0;P.x=d.col*16-P.w-30;P.y=(d.bot+1)*16-P.h;P.onGround=true;P.vx=0;G.camx=d.col*16+16-256;G.camy=0;Math.random=srng(5);})()`);
  for (let i = 0; i < 600 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run("G.phase"), 'boss');
  for (let i = 0; i < 3000 && g.run("G.player.state!=='dead'"); i++) advance(s, [], 1, { assertAlive: false });
  assert.equal(g.run("G.player.state"), 'dead', 'a passive Giga is killed');
  advance(s, [], 175, { assertAlive: false });
  assert.equal(g.run("G.boss===null&&G.eshots.length===0&&!G.ents.some(e=>e.boss)&&G.player.hp===G.player.maxhp&&G.player.state!=='dead'"), true, 'retry clears the encounter');
  assert.equal(g.run("Math.abs((G.checkpoint.y)-(G.level.door.bot+1)*16)<1&&G.checkpoint.x<G.level.door.col*16"), true, 'returns to the door checkpoint');
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run("G.phase==='boss'&&G.boss.hp===28&&G.boss.ai==='idle'&&G.eshots.length===0"), true, 'a fresh Raptor on the second attempt');
  console.log('PASS raptor: death mid-fight clears the Raptor and shots; retry returns to the door and meets a fresh 28 HP Raptor');
}
// Reach: from the floor a held jump puts Buster, Spark Seeker and Gravity Anchor shots on the hovering body (no platform, no boots).
for (const [weapon, label, expected] of [[0, 'Buster pellet', 27], [3, 'Spark Seeker', 24], [8, 'Gravity Anchor', 24]]) {
  const { startFresh } = require('./stage-harness.cjs');
  const s = startFresh('intro', { isolateEnemies: true }), g = s.game;
  g.run(`G.progress.serpent=true;G.progress.beetle=true;G.camx=G.level.bossRoomX;G.camy=G.level.bossRoomY;G.phase='boss';G.energy.fill(28);
    const R=ROOM(),P=G.player;P.state='normal';P.x=R.mid-67;P.y=R.floor-P.h;P.onGround=true;P.weapon=${weapon};
    const b=new Raptor(R.mid+100);b.y=R.floor-64-14;b.hp=28;b.start();b.aiT=-100000;G.boss=b;G.ents=[b];G.eshots=[];`);
  for (let i = 0; i < 120; i++) advance(s, [...(i < 24 ? ['jump'] : []), ...(i === 20 ? ['shoot'] : [])], 1, { assertAlive: false });
  assert.equal(g.run('G.boss.hp'), expected, label + ' reaches the hovering Raptor from a full jump');
}
console.log('PASS raptor: a full-jump Buster pellet, Spark Seeker and Gravity Anchor cast each reach the hover body (1 / 4 / 4 damage)');
