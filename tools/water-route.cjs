'use strict';
// Actual-input routes for the Tidal Aqueduct layout. Gate, geyser and raft timing is read from the shared world clock, as a
// player reads the tells; positions are only set for section fixtures (the sump girder, the Gate 5 ride and the jet climb are
// secrets that need positioned fixtures because hazard strength or timing changes break them without any visible error).
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');

const clamp2 = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const gimmickState = id => `worldGimmickState(G.level.gimmicks.find(g=>g.id==='${id}'),G.level.playAge)`;
const gone = (k, col, row) => `G.level.spawns.find(s=>s.k==='${k}'&&s.x===${col * 16 + 8}&&s.y===${(row + 1) * 16}).gone`;
const cpActive = col => `Math.round((G.checkpoint.x-8)/16)===${col}`;
// Ticks into the gimmick's own cycle (negative during the grace and delay).
const cyclePhase = id => `(()=>{const g=G.level.gimmicks.find(g=>g.id==='${id}');return G.level.playAge-worldGraceAge(g);})()`;

function waterDriver(s, combat) {
  const d = driver(s, combat);
  // Held jump steered onto a target centre; lands at `feet`.
  d.hopTo = (tx, feet, label, hold = 90, steerAfter = 0, limit = 200) => {
    d.step();
    for (let i = 0; i < limit; i++) {
      const p = d.state(), b = [];
      if (i < hold) b.push('jump');
      if (i >= steerAfter) { if (tx - p.x > 1.5) b.push('right'); else if (tx - p.x < -1.5) b.push('left'); }
      d.step(b);
      if (i > 3 && d.state().ground) { d.landFeet(feet, label); return; }
    }
    throw Error(`no landing at ${label}: ${JSON.stringify(d.state())}`);
  };
  // Cross a sluice gate's lane: stand clear of it, wait until the head has risen and rests (at least 82 ticks of head-up
  // time follow), then walk on past it.
  d.passGate = (id, beyondX) => { d.wait(`${gimmickState(id)}==='rest'`, id + ' raised', 420); d.go(beyondX); };
  // Combat runs wait for flying enemies in [x0, x1] to come down and shoot them, jumping at ones that hover above the shot line.
  d.clearAir = (x0, x1, label, limit = 600) => {
    if (!combat) return;
    const near = `G.ents.find(e=>e.enemy&&!e.dead&&e.constructor.name==='Drone'&&cx(e)>=${x0}&&cx(e)<=${x1})`;
    for (let i = 0; i < limit && s.game.run('!!' + near); i++) {
      const e = s.game.run(`(()=>{const e=${near};return {dx:cx(e)-cx(G.player),dy:cy(e)-cy(G.player)};})()`);
      const b = []; if (Math.sign(e.dx) && Math.sign(e.dx) !== s.game.run('G.player.face')) b.push(e.dx < 0 ? 'left' : 'right');
      if (i % 6 === 0) b.push('shoot');
      if (e.dy < -20 && Math.abs(e.dx) < 90 && d.state().ground) b.push('jump');
      d.step(b);
    }
    if (s.game.run('!!' + near)) throw Error(label + ' not cleared: ' + JSON.stringify(d.state()));
  };
  d.combat = combat;
  return d;
}

const raftState = n => gimmickState('aqueduct-raft-' + n);

// Ride a raft: stand clear of its stop, wait for it to rest at stop 0 (the first ticks of its dwell leave time to hop on),
// step across, and ride to the far stop. The caller steps off at `exitX`.
function boardRaft(d, n, stepPast) {
  const id = 'aqueduct-raft-' + n;
  if (d.state().ride !== id) {
    d.wait(`${raftState(n)}==='dwell0'&&${cyclePhase(id)}%${n === 1 ? 400 : 440}>=2`, id + ' at stop 0', 1000);
    for (let i = 0; i < 60; i++) { d.step(stepPast(i)); if (d.state().ride === id) break; }
  }
  assert.equal(d.state().ride, id, id + ' boarded');
  d.wait(`${raftState(n)}==='dwell1'`, id + ' arrives', 400);
}
// Step off a raft that has reached its far stop onto the pier beside it (a held jump toward the pier, 24 px up).
function leaveRaft(d, feet, label) {
  for (let i = 0; i < 60; i++) { d.step(['right', 'jump']); const p = d.state(); if (i > 2 && p.ground && !p.ride) { d.landFeet(feet, label); return; } }
  throw Error(label + ': ' + JSON.stringify(d.state()));
}

function mainRoute(options = {}) {
  const s = startFresh('water', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  s.game.run("window.kills=[];{const k=Enemy.prototype.kill;Enemy.prototype.kill=function(){kills.push(this.constructor.name+'@'+Math.round(this.x));k.call(this);};}");
  advance(s, [], 180);
  const d = waterDriver(s, !options.isolateEnemies);

  // Spillway Head: channel current under a Walker, crate hop, Hopper, the lip
  d.clear(240, 420, 'channel Walker');
  d.go(380); d.hop('right', 144, 'crate top');
  d.go(430); d.wait('G.player.onGround&&G.player.y+26===176', 'off the crate', 60, ['right']);
  d.clear(520, 760, 'channel Hopper');
  d.go(740);
  d.wait('G.player.onGround&&G.player.y+26===400', 'sink into the Settling Cistern', 300, ['right']);

  // Settling Cistern: the pillar and the weir are both 64 px, so both are water jumps; the Drone patrols above the water
  d.go(920); d.hop('right', 336, 'pillar top');
  d.wait(gone('p', 60, 20), 'pillar supply', 30);
  d.go(1010); d.wait('G.player.onGround&&G.player.y+26===400', 'down off the pillar', 100, ['right']);
  d.go(1060); d.hop('right', 336, 'weir top');
  d.go(1135); d.wait('G.player.onGround&&G.player.y+26===400', 'down off the weir', 100, ['right']);
  d.clearAir(1100, 1400, 'cistern Drone'); d.clear(1200, 1400, 'cistern Walker');
  // Geyser 1 lifts straight up to the gallery
  d.go(1424);
  d.wait('G.player.onGround&&G.player.y+26===176', 'geyser 1 lift', 400, ['right']);
  d.go(1500); assert.equal(s.game.run(cpActive(92)), true, 'first checkpoint');

  // Sluice Gallery: every gate is crossed with its head raised; the current carries Giga (and the Walker) into the second pair
  d.go(1530); d.passGate('aqueduct-gate-1', 1640);
  d.go(1680); d.passGate('aqueduct-gate-2', 1760);
  d.go(1780); d.clear(1790, 1900, 'gallery Walker');
  d.passGate('aqueduct-gate-3', 1945);
  d.passGate('aqueduct-gate-4', 2060);
  d.clearAir(2000, 2300, 'gallery Drone');
  d.go(2090); d.passGate('aqueduct-gate-5', 2170);
  d.clear(2180, 2290, 'gallery Turret');
  d.go(2190); d.hop('right', 176, 'over the turret perch');
  d.go(2300);

  // Raft Reservoir: a blind 96 px drop to the quay (second checkpoint), then raft 1 over the safe basin
  d.wait('G.player.onGround&&G.player.y+26===272', 'drop to the quay', 100, ['right']);
  d.go(2352); assert.equal(s.game.run(cpActive(146)), true, 'second checkpoint');
  d.go(2392);
  for (let i = 0; i < 60; i++) { d.step(['right']); const p = d.state(); if (p.ground && p.feet >= 296 && p.feet <= 304) break; }
  boardRaft(d, 1, i => ['right', ...(i < 8 ? ['jump'] : [])]);
  leaveRaft(d, 272, 'pier 1');
  d.go(2766); d.wait(gone('e', 170, 16), 'pier 1 supply', 60);
  d.clearAir(2780, 3100, 'basin Drone');
  boardRaft(d, 2, () => ['right']);
  leaveRaft(d, 272, 'pier 2');
  d.go(3150); d.wait(gone('p', 194, 16), 'pier 2 supply', 60);
  d.go(3180);
  d.wait('G.player.onGround&&G.player.y+26===176', 'geyser 2 lift', 600, ['right']);
  d.go(3240); assert.equal(s.game.run(cpActive(202)), true, 'third checkpoint');

  // Broken Spans: the geyser bridge is crossed with a walking jump from the west edge during geyser A's warning and early active
  // window (cycle ticks 10 to 70), then the Hopper, the perched Turret, the valve house roof (a 48 px jump) and the gate over the
  // current before the small breach.
  d.go(3290); d.wait(gone('e', 205, 10), 'supply before the bridge', 40);
  d.go(3306);
  d.wait(`(((${cyclePhase('aqueduct-geyser-a')})%180)+180)%180===20`, 'geyser A warning', 600);
  d.step();
  for (let i = 0; i < 260; i++) { d.step(['right', 'jump']); const p = d.state(); if (i > 3 && p.ground) break; }
  d.landFeet(176, 'east side of breach 1');
  d.clear(3500, 3640, 'spans Hopper');
  d.clear(3600, 3720, 'spans Turret');
  d.go(3650); d.hop('right', 176, 'over the spans turret perch');
  d.go(3820); d.hop('right', 128, 'valve house roof');
  d.wait(gone('p', 242, 7), 'roof supply', 60, ['right']);
  d.go(3912); d.wait('G.player.onGround&&G.player.y+26===176', 'down off the roof', 100, ['right']);
  d.passGate('aqueduct-gate-6', 4056);
  d.step();
  for (let i = 0; i < 200; i++) { d.step(['right', 'jump']); const p = d.state(); if (i > 3 && p.ground) break; }
  d.landFeet(176, 'past breach 2');
  d.clear(4120, 4210, 'spans Walker');

  // Intake: a blind drop into the flooded shaft (fourth checkpoint), then the culvert: the current carries Giga east, so short
  // hops (a held jump of 6 to 14 ticks) clear each pair of floor urchins and stay under the ceiling urchins
  d.go(4200);
  d.wait('G.player.onGround&&G.player.y+26===400', 'sink into the intake', 300, ['right']);
  d.go(4270); assert.equal(s.game.run(cpActive(266)), true, 'fourth checkpoint');
  d.go(4350); culvertHop(d, 8, 'floor urchins 1');
  d.go(4494); culvertHop(d, 8, 'floor urchins 2');
  d.go(4640); d.wait(gone('E', 292, 24), 'approach supply', 120, ['right']);
  d.go(4760); d.wait(gone('P', 296, 24), 'approach energy', 60, ['right']);
  d.go(4848); for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door');
  assert.equal(s.game.run('G.lives'), 3, 'no deaths on route');
  assert.equal(s.game.run('G.progress.collectibles.length'), 0);
  assert.equal(s.game.run('G.player.weapon'), 0);
  return d;
}
// One culvert hop: a held jump of `hold` ticks while walking east, then ride the arc down onto the floor beyond the urchins.
function culvertHop(d, hold, label) {
  d.step();
  for (let i = 0; i < 90; i++) {
    d.step(['right', ...(i < hold ? ['jump'] : [])]);
    const p = d.state();
    if (i > 3 && p.ground) { d.landFeet(400, label); return; }
  }
  throw Error(label + ': ' + JSON.stringify(d.state()));
}

// ---- Secrets, each in and out with real input from a positioned fixture ----
const jetFrozen = "G.level.materials.find(m=>m.id==='aqueduct-pipe-jet').frozenAt!==undefined";
function selectCryo(d) { for (let i = 0; i < 10 && d.s.game.run('G.player.weapon') !== 2; i++) { d.step(['next']); d.step(); } assert.equal(d.s.game.run('G.player.weapon'), 2, 'Cryo Shield selected'); }
// Ride a sluice head up into its roof slot: hop on while it is down (hold) or rising, ride to the top.
function rideGateUp(d, id) {
  d.wait(`${gimmickState(id)}==='hold'`, id + ' head down', 420);
  d.step();
  for (let i = 0; i < 40; i++) { d.step(['right', 'jump']); if (i > 3 && d.state().ride === id) break; }
  assert.equal(d.state().ride, id, 'boarded ' + id);
  d.wait('G.player.ride&&G.player.y+26<=76.5', id + ' ride to the slot', 200);
}
// Sump girder (tank-health-2): from the cistern landing west through the culvert mouth into the sump, a full-hold water jump from
// 2.5 tiles west of the girder (steering right at once) lands on it; then back down and out through the mouth.
function girderRoute() {
  const d = section(872, 400);
  d.go(515, 'left');
  d.step();
  for (let i = 0; i < 200; i++) { const p = d.state(), b = ['jump']; if (p.x < 560) b.push('right'); d.step(b); if (i > 3 && d.state().ground) break; }
  d.landFeet(320, 'sump girder');
  d.wait('hasCollectible("tank-health-2")', 'the tank', 60);
  d.go(600); d.wait('G.player.onGround&&G.player.y+26===400', 'down off the girder', 200, ['right']);
  d.go(900); d.landFeet(400, 'back in the cistern');
  return d;
}
// Gate 5 tunnel (heart-water): ride the head up into the slot, walk the hidden tunnel to the Heart, come back and drop down the slot.
function heartRoute() {
  const d = section(2070, 176);
  rideGateUp(d, 'aqueduct-gate-5');
  for (let i = 0; i < 60; i++) d.step(['right']);
  d.landFeet(80, 'tunnel floor');
  d.go(2270); d.wait('hasCollectible("heart-water")', 'Heart', 100, ['right']);
  d.go(2150, 'left');
  // the head slams while Giga is in the tunnel; she drops down the slot onto it (or the floor) once it has come down
  d.wait(`${gimmickState('aqueduct-gate-5')}==='hold'`, 'gate 5 head down again', 420, ['left']);
  d.go(2136, 'left'); d.wait('G.player.onGround&&G.player.y+26>=150', 'down the slot', 100, ['left']);
  d.go(2060, 'left'); d.wait('G.player.onGround&&G.player.y+26===176', 'back on the gallery floor', 200, ['left']);
  return d;
}
// Gate 2 niche (small health): the same ride, one slot earlier.
function nicheRoute() {
  const d = section(1650, 176);
  rideGateUp(d, 'aqueduct-gate-2');
  for (let i = 0; i < 40; i++) d.step(['right']);
  d.landFeet(80, 'niche floor'); d.go(1752); d.wait(gone('e', 109, 4), 'niche supply', 60, ['right']);
  d.go(1738, 'left');
  d.wait(`${gimmickState('aqueduct-gate-2')}==='hold'`, 'gate 2 head down again', 420, ['left']);
  d.go(1722, 'left'); d.wait('G.player.onGround&&G.player.y+26>=150', 'down the slot', 100, ['left']);
  d.go(1650, 'left');
  return d;
}
// Intake alcove: drop into the shaft holding left, slide down the west face into the alcove, take both supplies, walk back out and
// drop to the shaft floor.
function alcoveRoute() {
  const d = section(4190, 176);
  d.go(4212);
  for (let i = 0; i < 30 && d.state().ground; i++) d.step(['right']);
  for (let i = 0; i < 160 && !d.state().ground; i++) d.step(['left']);
  d.landFeet(272, 'alcove floor');
  d.go(4090, 'left'); d.wait(gone('E', 254, 16), 'alcove health', 80, ['left']); d.wait(gone('P', 255, 16), 'alcove energy', 80, ['left']);
  d.go(4215); d.wait('G.player.onGround&&G.player.y+26===400', 'drop to the shaft floor', 200, ['right']);
  return d;
}
// Valve house (large health): a full Buster charge from the west shatters the cracked door; the cache holds the supply.
function cacheRoute() {
  const d = section(3800, 176);
  d.go(3825);
  for (let i = 0; i < 100; i++) d.step(['shoot']);
  d.step();
  d.wait('tileAt2(G.level,240,9)===T_EMPTY&&tileAt2(G.level,240,10)===T_EMPTY', 'door shatters', 60);
  d.go(3880); d.wait(gone('E', 241, 10), 'cache supply', 80, ['right']);
  d.go(3830, 'left');
  return d;
}
// Overhead pipe (Extra Life): Cryo Shield orbs freeze the jet, a kick climb up the ice and pipe-end face lands on the pipe, the
// Extra Life lies on its far end, then a drop to the channel.
function jetRoute() {
  const d = section(3640, 176, { setup: 'G.progress.tortoise=true;' });
  selectCryo(d);
  d.step(['left']); d.step(['shoot']);
  d.wait(jetFrozen, 'jet freezes', 60);
  for (let i = 0; i < 30 && d.state().wall !== -1; i++) d.step(['left']);
  let wasJump = false;
  for (let i = 0; i < 300; i++) {
    const p = d.state(), b = ['left'];
    if (p.ground && p.feet < 100) break;
    if (p.ground) { b.push('jump'); wasJump = true; } else if (p.wall === -1 && wasJump) wasJump = false; else if (p.wall === -1) { b.push('jump'); wasJump = true; } else if (wasJump) b.push('jump');
    d.step(b);
  }
  d.landFeet(48, 'pipe top');
  assert.equal(d.s.game.run(jetFrozen), true, 'the ice still holds');
  d.go(3545, 'left'); d.wait(gone('L', 221, 2), 'Extra Life', 80, ['left']);
  d.go(3508, 'left'); d.wait('G.player.onGround&&G.player.y+26===176', 'drop to the channel', 200); // straight down: drifting west would land in breach 1
  return d;
}
// Raft 1 fall: the basin under it is dry-floored and shallow, and three steps (water jumps) lead back to the quay.
function basinRecovery() {
  const d = section(2560, 400);
  d.go(2480, 'left');
  d.hop('left', 352, 'submerged step'); d.hop('left', 304, 'boat landing'); d.hop('left', 272, 'quay');
  return d;
}

// ---- Tidal Manta: a real-input bot ----
// Walks into the door, then keeps its distance, shoots (jump shots while the Manta hovers, standing shots while it rests on the
// floor), leaves the blades' predicted crossing of her height, jumps the low sweep and stands between the fountain marks.
const WPN_COST = [0, 2, 3, 1, 2, 3, 2, 1, 4];
function fightManta(s, { weapon = 0, limit = 12000, bait = false } = {}) {
  const g = s.game;
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run('G.phase'), 'boss', 'reached the boss phase');
  assert.equal(g.run("G.boss instanceof Manta&&G.boss.hp===28&&G.boss.maxhp===28&&G.boss.state==='fight'"), true);
  let jumpT = 0, ticks = 0, maxStun = 0, shootT = 0; const seen = new Set();
  for (; g.run("G.phase==='boss'") && ticks < limit; ticks++) {
    const keys = [];
    const v = g.run(`(()=>{const P=G.player,B=G.boss,R=ROOM();return {px:cx(P),py:cy(P),pg:P.onGround,pf:P.face,bx:cx(B),by:cy(B),ai:B.ai,att:B.attack,l:R.l,r:R.r,floor:R.floor,stun:B.stun,lanes:B.lanes,bdir:B.dir,hp:B.hp,
      blades:G.eshots.filter(s=>!s.dead&&s.kind==='blade').map(s=>({x:cx(s),y:cy(s),vx:s.vx,vy:s.vy})),wt:B.warningT,aiT:B.aiT,energy:G.energy[P.weapon],weapon:P.weapon}})()`);
    maxStun = Math.max(maxStun, v.stun); if (v.ai !== 'idle') seen.add(v.ai);
    const gap = Math.abs(v.px - v.bx), want = v.px < v.bx ? 1 : -1;
    const laneSafe = x => !(v.lanes || []).some(l => Math.abs(l - x) < 22);
    // Giga standing at x (hit box y floor-23..floor) against each blade's straight path over its remaining lifetime
    const bladeSafe = x => !v.blades.some(b => { for (let t = 0; t < 90; t += 2) { const bx = b.x + b.vx * t, by = b.y + b.vy * t; if (bx < x + 7 + 3 && bx + 12 > x - 7 + 2 && by - 3 < v.floor && by + 3 > v.floor - 23) return true; } return false; });
    let move = 0;
    if (v.ai === 'warning' && v.att === 'fountain' || v.ai === 'fountain') {
      // stand clear of every jet: the nearest x with 22 px to every lane
      if (!laneSafe(v.px)) { let best = v.px, bd = 1e9; for (let x = v.l + 10; x <= v.r - 10; x += 2) if (laneSafe(x) && Math.abs(x - v.px) < bd) { bd = Math.abs(x - v.px); best = x; } move = best > v.px ? 1 : -1; }
    } else if (v.blades.length && !bladeSafe(v.px) && jumpT === 0) {
      let best = null, bd = 1e9; for (let x = Math.max(v.l + 10, v.px - 70); x <= Math.min(v.r - 10, v.px + 70); x += 2) if (bladeSafe(x) && Math.abs(x - v.px) < bd) { bd = Math.abs(x - v.px); best = x; }
      if (best !== null) move = best > v.px ? 1 : -1;
    } else if (jumpT === 0) {
      // fight close, on the side of the Manta that Giga is already on: the blades are steep there and can be sidestepped
      const side = v.px >= v.bx ? 1 : -1;
      let home = clamp2(v.bx + side * 62, v.l + 12, v.r - 12);
      if (Math.abs(home - v.bx) < 44) home = clamp2(v.bx - side * 62, v.l + 12, v.r - 12);
      if (Math.abs(v.px - home) > 5) move = home > v.px ? 1 : -1; else if (v.pf !== want) move = want;
    }
    if (move) keys.push(move > 0 ? 'right' : 'left');
    if (jumpT > 0) { keys.push('jump'); jumpT--; }
    else if (v.pg) {
      const near = v.blades.some(b => Math.abs(b.x - v.px) < 46 && Math.abs(b.y - v.py) < 34 && (v.px - b.x) * b.vx > 0);
      const sweeping = v.ai === 'sweep' && Math.sign(v.px - v.bx) === v.bdir && gap < 70 && gap > 10;
      const hover = v.ai === 'idle' && v.by < v.floor - 30 && gap > 40 && v.aiT <= 3 && !v.blades.length;
      if (sweeping || near) { jumpT = sweeping ? 40 : 36; keys.push('jump'); } else if (hover) { jumpT = 26; keys.push('jump'); }
    }
    const spent = weapon && v.energy < WPN_COST[weapon] && v.weapon === weapon;
    if (v.weapon !== 0 && (!weapon || v.energy < WPN_COST[v.weapon])) { if (ticks % 2 === 0) keys.push('next'); } // out of energy: back to the Buster with the real next-weapon input
    else if (!weapon || v.weapon === 0) { if (ticks % 6 < 3) keys.push('shoot'); }
    else if (!spent) {
      // specials are spent only when the muzzle is level with the Manta's body and Giga faces it
      const aligned = Math.abs(v.py - 3 - (v.by - 13)) < 14 + (v.pg ? 0 : 6) && v.pf === want && gap > 40;
      if (aligned && ticks % 4 === 0) keys.push('shoot');
    }
    const hp0 = process.env.WATER_TRACE && g.run('G.player.hp');
    const pre = process.env.WATER_TRACE && g.run("G.eshots.map(s=>s.kind+':'+Math.round(s.x)+','+Math.round(s.y)+' v'+s.vx.toFixed(1)+','+s.vy.toFixed(1)).join(' ')");
    advance(s, keys, 1, { assertAlive: false });
    if (process.env.WATER_TRACE && g.run('G.player.hp') < hp0) console.log('damage', ticks, hp0, '->', g.run('G.player.hp'), JSON.stringify({ ai: v.ai, att: v.att, aiT: v.aiT, px: Math.round(v.px), py: Math.round(v.py), bx: Math.round(v.bx), by: Math.round(v.by), lanes: v.lanes, blades: v.blades.length }), 'PRE', pre, 'POST', g.run("G.eshots.map(s=>s.kind+':'+Math.round(s.x)+','+Math.round(s.y)).join(' ')"));
    if (g.run("G.player.state==='dead'")) break;
  }
  return { s, g, ticks, maxStun, seen, dead: g.run("G.player.state==='dead'"), phase: g.run('G.phase'), hp: g.run('G.player.hp'), bossHp: g.run('G.boss?G.boss.hp:0') };
}
// Giga stands 30 px before the shutter with the camera where the route would have it; ordinary enemies are isolated.
function doorFixture(seed, { ownSpecials = false, weapon = 0 } = {}) {
  const s = startFresh('water', { isolateEnemies: true }), g = s.game;
  if (ownSpecials) g.run('G.progress.mantis=true;G.progress.tortoise=true;G.progress.raptor=true;'); // Blaze Arc, Cryo Shield and Gale Cutter
  g.run(`(()=>{const L=G.level,d=L.door;G.state='play';G.phase='play';G.pt=120;const P=G.player;P.state='normal';P.inv=0;
    P.x=d.col*16-P.w-30;P.y=(d.bot+1)*16-P.h;P.onGround=true;P.vx=0;G.camx=Math.max(0,d.col*16+16-256);G.camy=L.bossRoomY;Math.random=srng(${seed});
    G.energy.fill(28);P.weapon=${weapon};})()`);
  return s;
}

// Positioned fixture: Giga stands at (x, feet) with the camera where the route would have it. Enemies are isolated unless `combat`.
function section(x, feet, options = {}) {
  const s = startFresh('water', { isolateEnemies: !options.combat });
  advance(s, [], 180);
  if (options.setup) s.game.run(options.setup);
  const camy = Math.max(0, Math.min(224, feet - 176));
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;G.camx=Math.max(0,${x}-128);G.camy=${camy};`);
  advance(s, [], 1);
  return waterDriver(s, !!options.combat);
}

// ---- Negative checks: raw input for attempts that must fail ----
// Raw input stepper: Giga may die. Script items are [buttons, ticks] or [policy(state, tick) => buttons, ticks]. Returns the lowest
// feet, every landing and the outcome.
function attempt(x, feet, setup, script) {
  const s = startFresh('water', { isolateEnemies: true });
  advance(s, [], 180);
  if (setup) s.game.run(setup);
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;G.camx=Math.max(0,${x}-128);G.camy=${Math.max(0, Math.min(224, feet - 176))};`);
  const look = () => s.game.run('({x:cx(G.player),feet:G.player.y+G.player.h,ground:G.player.onGround,wall:G.player.wallDir,state:G.player.state,hp:G.player.hp})');
  let minFeet = feet, minX = x, maxX = x, p = look(), was = true;
  const landings = [], wallHits = [];
  for (const [action, ticks] of script) for (let i = 0; i < ticks; i++) {
    advance(s, typeof action === 'function' ? action(p, i) : action, 1, { assertAlive: false });
    p = look(); minFeet = Math.min(minFeet, p.feet); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    if (p.wall) wallHits.push({ x: p.x, feet: p.feet, wall: p.wall });
    if (p.ground && !was) landings.push({ x: p.x, feet: p.feet });
    was = p.ground;
    if (p.state === 'dead') return { dead: true, minFeet, minX, maxX, landings, wallHits, s };
  }
  return { dead: false, minFeet, minX, maxX, landings, wallHits, s, ...p };
}
// Wall-kick policy toward `dir`: jump from the ground, kick whenever touching that wall.
function kickPolicy(dir) {
  const side = dir > 0 ? 'right' : 'left'; let hold = 0, release = false;
  return (p) => {
    if (release) { release = false; return [side]; }
    if (hold > 0) { hold--; return [side, 'jump']; }
    if (p.wall === dir || p.ground) { release = true; hold = p.ground ? 20 : 12; }
    return [side];
  };
}
// Alternating shaft policy: kick off whichever wall is touched, steering toward the opposite one.
function shaftPolicy(first = 'left') {
  let wasJump = false, toward = first;
  return (p) => {
    if (p.wall) toward = p.wall > 0 ? 'left' : 'right';
    const b = [toward];
    if (p.ground) { b.push('jump'); wasJump = true; } else if (p.wall && wasJump) wasJump = false; else { b.push('jump'); wasJump = true; }
    return b;
  };
}
// Dash jump toward `dir`: a short dash run, a held dash jump, then dash on.
const dashJump = dir => [[[], 2], [[dir, 'dash'], 4], [[dir, 'dash', 'jump'], 40], [[dir, 'dash'], 80]];
// Setups for attempts: every sluice head removed, every raft removed, the named geysers switched off for good.
const noGates = 'for(const e of G.ents)if(e.crusher)e.dead=true;';
const noRafts = 'for(const e of G.ents)if(e.worldPlatform)e.dead=true;';
const noGeysers = ids => `for(const g of G.level.gimmicks)if(${JSON.stringify(ids)}.includes(g.id)){g.disabled=true;g.state='disabled';}`;
const reached = (a, feet, x0 = -Infinity, x1 = Infinity) => a.landings.some(l => Math.abs(l.feet - feet) < 2 && l.x >= x0 && l.x <= x1);

module.exports = { attempt, kickPolicy, shaftPolicy, dashJump, noGates, noRafts, noGeysers, reached, girderRoute, heartRoute, nicheRoute, alcoveRoute, cacheRoute, jetRoute, basinRecovery, selectCryo, rideGateUp, jetFrozen, gimmickState, gone, cpActive, cyclePhase, waterDriver, section, boardRaft, mainRoute, fightManta, doorFixture };

if (require.main === module) {
  const d = mainRoute({ isolateEnemies: process.argv.includes('--isolate') });
  console.log('PASS Aqueduct main route', d.state(), 'actions', d.actions.length);
}
