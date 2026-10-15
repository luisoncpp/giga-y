'use strict';
// Actual-input routes for the Seismic Quarry layout. Ram, ledge and tremor timing is read from the shared
// world clock, as a player reads the tells; positions are only set for section fixtures.
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');
const { selectWeapon } = require('./glacier-route.cjs');

const gimmickState = id => `worldGimmickState(G.level.gimmicks.find(g=>g.id==='${id}'),G.level.playAge)`;
const tremorPhase = id => `G.level.gimmicks.find(g=>g.id==='${id}').tremor.phase`;
const gone = (k, col, row) => `G.level.spawns.find(s=>s.k==='${k}'&&s.x===${col * 16 + 8}&&s.y===${(row + 1) * 16}).gone`;
const cpActive = col => `Math.round((G.checkpoint.x-8)/16)===${col}`;

function quarryDriver(s, combat) {
  const d = driver(s, combat);
  // Held jump steered onto a target center; lands at `feet`.
  d.hopTo = (tx, feet, label, hold = 40, steerAfter = 0) => {
    d.step();
    for (let i = 0; i < 140; i++) {
      const p = d.state(), b = [];
      if (i < hold) b.push('jump');
      if (i >= steerAfter) { if (tx - p.x > 1.5) b.push('right'); else if (tx - p.x < -1.5) b.push('left'); }
      d.step(b);
      if (i > 3 && d.state().ground) { d.landFeet(feet, label); return; }
    }
    throw Error(`no landing at ${label}: ${JSON.stringify(d.state())}`);
  };
  // Crossing a boulder ram on foot: stand clear of its side, wait until the head has risen and rested (the slam is at least 82
  // ticks away), then walk past it.
  d.passRam = (id, beyondX) => { d.wait(`${gimmickState(id)}==='rest'`, id + ' at rest', 420); d.go(beyondX); };
  // Ride a ram head up: hop on while it is down, ride it to the top, walk off onto the lip.
  d.rideRam = (id, x, lipX, lipFeet) => {
    d.go(x);
    d.wait(`${gimmickState(id)}==='hold'`, id + ' head down', 420);
    d.step(); for (let k = 0; k < 40; k++) { d.step(['right', 'jump']); if (k > 3 && d.state().ground) break; }
    d.wait(`G.player.ride&&G.player.ride.meta.id===${JSON.stringify(id)}`, id + ' boarded', 30);
    d.wait(`${gimmickState(id)}==='rest'`, id + ' raised', 200);
    d.go(lipX); d.wait(`G.player.onGround&&Math.abs(G.player.y+26-${lipFeet})<1`, id + ' lip', 60, ['right']);
    d.landFeet(lipFeet, id + ' lip');
  };
  // Stand still while a tremor shakes and drops, until every stone has landed.
  d.waitTremor = id => {
    d.wait(`${tremorPhase(id)}!=='armed'`, id + ' starts', 300, ['right']);
    d.wait(`${tremorPhase(id)}==='spent'&&!G.ents.some(e=>e.faller&&!e.dead)`, id + ' finishes', 400);
  };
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

function mainRoute(options = {}) {
  const s = startFresh('earth', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  s.game.run("window.kills=[];{const k=Enemy.prototype.kill;Enemy.prototype.kill=function(){kills.push(this.constructor.name+'@'+Math.round(this.x));k.call(this);};}");
  advance(s, [], 180);
  const d = quarryDriver(s, !options.isolateEnemies);

  // Quarry Rim: the dip ledge drops Nova 32 px; the tremor lesson leaves a rubble pillar on the road; the Fault is a hop.
  d.clear(150, 330, 'rim walker');
  d.go(130);
  d.wait('G.player.onGround&&G.player.y+26===208', 'ledge drops Nova into the dip', 90, ['right']);
  d.hop('right', 176, 'out of the dip');
  d.go(430); d.hop('right', 176, 'over the rubble pillar');
  d.clear(540, 690, 'rim hopper');
  d.go(660); d.hop('right', 224, 'over the Fault');

  // Benches: three drops, a Walker, a Drone, a Hopper and a perched Turret
  d.clear(780, 900, 'bench 1 walker');
  d.go(920); d.wait('G.player.onGround&&G.player.y+26===272', 'bench 2', 90, ['right']);
  d.clearAir(960, 1200, 'bench 2 drone');
  d.clear(1040, 1180, 'bench 2 hopper');
  d.go(1176); d.wait('G.player.onGround&&G.player.y+26===320', 'bench 3', 90, ['right']);
  d.clear(1240, 1330, 'bench 3 turret');
  d.go(1240); d.hop('right', 320, 'over the turret perch');

  // Gully bridge: a 32 px gap, five crumbling ledges walked without stopping, a 16 px step to the east lip
  d.go(1332); d.hop('right', 320, 'over the gap onto ledge 1');
  d.go(1522); d.hop('right', 304, 'east lip');
  d.go(1660); d.wait('G.player.onGround&&G.player.y+26===368', 'pit floor', 90, ['right']);
  d.go(1704); assert.equal(s.game.run(cpActive(106)), true, 'first checkpoint');

  // Pit floor: ram A is walked under at rest
  d.clearAir(1800, 2040, 'pit drone');
  d.go(1780); d.passRam('quarry-ram-a', 1860);
  d.go(2040); d.wait('G.player.onGround&&G.player.y+26===400', 'adit', 90, ['right']);

  // Mine: stop at the drift shake, cache gallery with its crate and bin roof, then the winze
  d.waitTremor('quarry-drift-tremor');
  d.go(2300);
  d.clear(2310, 2400, 'mine walker');
  d.go(2370); d.hopTo(2392, 384, 'ore crate'); d.hopTo(2448, 352, 'ore bin roof');
  d.go(2490); d.wait('G.player.onGround&&G.player.y+26===400', 'off the bin', 90, ['right']);
  d.clear(2380, 2640, 'mine hopper');
  d.go(2600);
  d.go(2870); d.wait('G.player.onGround&&G.player.y+26===400', 'across the winze', 60, ['right']);
  d.go(2892); assert.equal(s.game.run(cpActive(180)), true, 'second checkpoint');

  // Ram gallery: the pair with its refuge, then the Deep Cut
  d.go(2920); d.passRam('quarry-ram-b', 2990);
  d.passRam('quarry-ram-c', 3090);
  d.go(3150);

  // Deep Cut: two lift rams carry Nova to the far rim
  d.rideRam('quarry-lift-ram-1', 3236, 3330, 304);
  d.go(3380); d.clear(3400, 3500, 'tier 1 hopper'); d.clearAir(3380, 3560, 'tier 1 drone');
  d.rideRam('quarry-lift-ram-2', 3490, 3570, 208);
  d.go(3700); d.hop('right', 176, 'far rim');

  // Far rim: checkpoint, Walker, perched Turret, crater A under the crag, the ram row, crater B
  d.go(3800); assert.equal(s.game.run(cpActive(236)), true, 'third checkpoint');
  d.clear(3830, 3900, 'far rim walker');
  d.clear(3890, 3990, 'far rim turret');
  d.go(3880); d.hop('right', 176, 'over the finale perch');
  d.go(3945); d.go(4215); d.wait('G.player.onGround&&G.player.x>4200', 'across crater A', 60, ['right']);
  d.go(4235); d.passRam('quarry-gantry-ram-1', 4300); d.passRam('quarry-gantry-ram-2', 4365); d.passRam('quarry-gantry-ram-3', 4430);
  d.go(4672); d.wait('G.player.onGround&&G.player.x>4660', 'across crater B', 60, ['right']);
  d.clearAir(4600, 4860, 'crater B drone');
  d.go(4848); for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door');
  assert.equal(s.game.run('G.lives'), 3, 'no deaths on route');
  assert.equal(s.game.run('G.progress.collectibles.length'), 0);
  assert.equal(s.game.run('G.player.weapon'), 0);
  if (d.combat) {
    const kills = {}; for (const k of s.game.run('kills')) { const n = k.split('@')[0]; kills[n] = (kills[n] || 0) + 1; }
    assert.deepEqual(kills, { Walker: 4, Drone: 4, Turret: 2, Hopper: 4 }, 'every ordinary enemy met and defeated on the route');
  }
  return d;
}

// Positioned fixture: Nova stands at (x, feet) with the camera where the route would have it. Enemies are isolated unless `combat`.
function section(x, feet, options = {}) {
  const s = startFresh('earth', { isolateEnemies: !options.combat });
  advance(s, [], 180);
  if (options.setup) s.game.run(options.setup);
  const cy = Math.max(0, Math.min(224, feet - 176));
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.camx=Math.max(0,${x}-128);G.camy=${cy};`);
  advance(s, [], 1);
  return quarryDriver(s, !!options.combat);
}
// Climb a shaft between two walls: a held jump toward a wall, a kick at every contact (jump released for one tick first), then
// steering toward the opposite wall. Stops once Nova stands at `topFeet` or higher.
function shaftClimb(d, topFeet, label, first = 'left', limit = 700) {
  let wasJump = false, toward = first;
  d.step();
  for (let i = 0; i < limit; i++) {
    const p = d.state();
    if (i > 8 && p.ground && p.feet <= topFeet) return;
    if (p.wall) toward = p.wall > 0 ? 'left' : 'right';
    const b = [toward];
    if (p.ground) { b.push('jump'); wasJump = true; }
    else if (p.wall && wasJump) wasJump = false;
    else { b.push('jump'); wasJump = true; }
    d.step(b);
  }
  throw Error(label + ': ' + JSON.stringify(d.state()));
}
// Kick-climb a single face on `dir`'s side: hold toward it, kick at every contact.
function faceClimb(d, dir, topFeet, label, opening = null, limit = 500) {
  const side = dir > 0 ? 'right' : 'left'; let wasJump = false;
  for (let i = 0; i < limit; i++) {
    const p = d.state();
    if (p.ground && p.feet <= topFeet) return;
    const b = [side];
    // At the opening (feet within 6 px above the floor beyond) just step in; too high, slide down the face until it fits.
    if (opening && p.feet <= opening[1] + 6) { if (p.feet >= opening[0]) { d.step(b); continue; } wasJump = false; d.step(b); continue; }
    if (p.wall === dir && !wasJump) { b.push('jump'); wasJump = true; } else if (p.wall === dir) wasJump = false; else if (wasJump) b.push('jump');
    d.step(b);
  }
  throw Error(label + ': ' + JSON.stringify(d.state()));
}
const rubbleCells = id => `G.level.rubble.filter(c=>c.id==='${id}').length`;

// Quarry Rim: the tremor builds a two-boulder pillar. Standing on it, a hop reaches the crag shelf and its supply.
function cragRoute() {
  const d = section(300, 176);
  d.waitTremor('quarry-rim-tremor');
  d.go(430); d.wait(`${rubbleCells('quarry-rim-tremor')}===2`, 'both boulders settled', 120);
  d.go(440); d.hopTo(456, 144, 'pillar top');
  d.hopTo(496, 112, 'crag shelf');
  d.wait(gone('p', 30, 6), 'shelf supply', 40, ['right']);
  d.go(520); d.wait('G.player.onGround&&G.player.y+26===176', 'drop back to the road', 120, ['right']);
  return d;
}
// Rim dip: the 64 px ledge drops Nova into the dip; the supply under it, then a hop out.
function dipRoute() {
  const d = section(120, 176);
  d.go(150); d.wait('G.player.onGround&&G.player.y+26===208', 'dip', 90, ['right']);
  d.go(172, 'left'); d.wait(gone('e', 10, 12), 'dip supply', 40, ['left']);
  d.go(190); d.hop('right', 176, 'out of the dip');
  return d;
}
// Heart: drop into the Fault, wait out the chamber tremor east of the chimney lane, climb the pillar and the chimney, walk to
// the Heart; then back down the chimney and up the Fault.
function heartRoute() {
  const d = section(650, 176);
  d.go(680); d.wait('G.player.onGround', 'crack floor', 200);
  d.landFeet(400, 'crack floor');
  d.go(620, 'left');
  d.wait(`${tremorPhase('quarry-chimney-tremor')}!=='armed'`, 'tremor trigger', 200, ['left']);
  d.go(560, 'left');
  d.wait(`${tremorPhase('quarry-chimney-tremor')}==='spent'&&!G.ents.some(e=>e.faller&&!e.dead)`, 'stack', 300);
  assert.equal(d.s.game.run(rubbleCells('quarry-chimney-tremor')), 3, 'three boulders stack');
  d.go(505, 'left');
  d.hopTo(489, 352, 'pillar top', 40, 14);
  chimneyClimb(d);
  d.go(220, 'left'); d.wait('hasCollectible("heart-earth")', 'Heart', 120, ['left']);
  d.go(470, 'right'); d.wait('G.player.onGround&&G.player.y+26>=352', 'drop down the chimney', 200, ['right']);
  d.go(688, 'right');
  shaftClimb(d, 224, 'Fault climb');
  return d;
}
// From a standing start inside the chimney lane: one nudge to touch the left wall, a full jump, a kick at the apex, then a drift
// back left onto the gallery floor.
function chimneyClimb(d) {
  d.step();
  for (let i = 0; i < 120; i++) {
    const p = d.state();
    if (p.ground && p.feet <= 256 && i > 5) return;
    const b = [];
    if (i === 0) b.push('left');
    if (i < 24 || (i >= 25 && i < 52)) b.push('jump');
    if (i >= 25) b.push('left');
    d.step(b);
  }
  throw Error('chimney climb: ' + JSON.stringify(d.state()));
}
// Body armor: ride lift ram 1, dash-jump west from the raised head onto the mountain face, kick up to the lamp cave.
function armorRoute() {
  const d = section(3150, 400);
  d.rideRam('quarry-lift-ram-1', 3236, 3300, 304);
  d.go(3285, 'left'); d.step();
  for (let i = 0; i < 80; i++) {
    const p = d.state(), b = ['left'];
    if (i < 3 || p.x > 3262) b.push('dash');
    if (p.x <= 3268 && !p.wall) b.push('jump', 'dash');
    d.step(b);
    if (i > 5 && d.state().wall) break;
  }
  assert.equal(d.state().wall, -1, 'caught the mountain face');
  faceClimb(d, -1, 144, 'face climb', [138, 144]);
  d.go(3010, 'left'); d.wait('hasCollectible("armor-body")', 'Anchor Plating', 120, ['up']); // capsule reach: stand, then UP
  d.go(3150, 'right'); d.wait('G.player.onGround&&G.player.y+26===400', 'drop to the Deep Cut floor', 200, ['right']);
  return d;
}
// Extra Life: from the refuge ride the tall gantry ram up, hop onto the ledge, take the life, step off onto the head and ride down.
function lifeRoute() {
  const d = section(4240, 176);
  d.passRam('quarry-gantry-ram-1', 4300);
  d.wait(`${gimmickState('quarry-gantry-ram-2')}==='hold'`, 'ram 2 head down', 420);
  d.step(); for (let k = 0; k < 40; k++) { d.step(['right', 'jump']); if (k > 3 && d.state().ground) break; }
  d.wait('G.player.ride&&G.player.ride.meta.id==="quarry-gantry-ram-2"', 'boarded', 30);
  d.wait(`${gimmickState('quarry-gantry-ram-2')}==='rest'`, 'raised', 200);
  d.hopTo(4370, 32, 'gantry ledge');
  d.go(4376); d.wait(gone('L', 273, 1), 'Extra Life', 40, ['right']);
  d.go(4340, 'left'); d.wait('G.player.ride', 'back on the head', 200, ['left']);
  d.wait(`${gimmickState('quarry-gantry-ram-2')}==='hold'`, 'head down', 300);
  d.go(4300, 'left'); d.wait('G.player.onGround&&G.player.y+26===176&&!G.player.ride', 'refuge', 100, ['left']);
  return d;
}
// Ore bin: a full Buster charge from the slot between the crate and the bin shatters the seal; the cache holds the supply.
function binRoute() {
  const d = section(2360, 400);
  d.hopTo(2392, 384, 'ore crate');
  d.go(2408); d.wait('G.player.onGround&&G.player.y+26===400', 'drop into the slot', 40, ['right']);
  d.step(['right']);
  for (let i = 0; i < 100; i++) d.step(['shoot']);
  d.step();
  d.wait('tileAt2(G.level,151,23)===T_EMPTY&&tileAt2(G.level,151,24)===T_EMPTY', 'seal shatters', 60);
  d.go(2440); d.wait(gone('P', 152, 24), 'cache supply', 60, ['right']);
  d.go(2410, 'left'); d.hopTo(2392, 384, 'back onto the crate');
  return d;
}
// Ram A lip: ride the lesson ram to its supply lip.
function ramLipRoute() {
  const d = section(1780, 368);
  d.rideRam('quarry-ram-a', 1790, 1850, 272);
  d.go(1864); d.wait(gone('p', 116, 16), 'lip supply', 60, ['right']);
  d.go(1900); d.wait('G.player.onGround&&G.player.y+26===368', 'drop to the pit floor', 200, ['right']);
  return d;
}
// Gully walk-back: standing on the first ledge drops Nova; she walks back west and climbs the two steps to bench 3.
function gullyRecovery() {
  const d = section(1392, 320);
  d.wait('G.player.y+26>=400', 'ledge falls', 120);
  d.wait('G.player.onGround', 'gully floor', 60);
  d.landFeet(400, 'gully floor');
  d.go(1385, 'left');
  d.hop('left', 352, 'recovery steps'); d.hop('left', 320, 'bench 3');
  return d;
}

// ---- Negative checks: raw input for attempts that must fail ----
// Raw input stepper: Nova may die. Script items are [buttons, ticks] or [policy(state, tick) => buttons, ticks]. Returns the lowest
// feet, every landing and the outcome.
function attempt(x, feet, setup, script) {
  const s = startFresh('earth', { isolateEnemies: true });
  advance(s, [], 180);
  if (setup) s.game.run(setup);
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;`);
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
// Alternating shaft policy (see shaftClimb), as a function for attempt().
function shaftPolicy(first = 'left') {
  let wasJump = false, toward = first;
  return (p) => {
    if (p.wall) toward = p.wall > 0 ? 'left' : 'right';
    const b = [toward];
    if (p.ground) { b.push('jump'); wasJump = true; } else if (p.wall && wasJump) wasJump = false; else { b.push('jump'); wasJump = true; }
    return b;
  };
}
// The chimney policy (see chimneyClimb): a nudge, a full jump, a kick at the apex, a drift left.
function chimneyPolicy() {
  return (p, i) => {
    const b = [];
    if (i === 0) b.push('left');
    if (i < 24 || (i >= 25 && i < 52)) b.push('jump');
    if (i >= 25) b.push('left');
    return b;
  };
}
// Dash jump toward `dir`: a short dash run, a held dash jump, then dash on.
const dashJump = dir => [[[], 2], [[dir, 'dash'], 4], [[dir, 'dash', 'jump'], 40], [[dir, 'dash'], 80]];
// Setups for attempts. Ledges: every record of a family is already fallen and stays fallen. Rams: every crusher head is removed.
const noLedges = family => `(()=>{const L=G.level;for(const g of L.gimmicks)if(g.kind==='collapse'&&g.id.startsWith('quarry-${family}-ledge')){setSlabCells(L,g,T_EMPTY);g.phase='fallen';g.respawn=false;}})()`;
const noRams = 'for(const e of G.ents)if(e.crusher)e.dead=true;';
// N rubble cells already stacked in the chimney lane (age 0), and the chimney tremor spent so it cannot add more.
const rubbleStack = n => `(()=>{const L=G.level,g=L.gimmicks.find(g=>g.id==='quarry-chimney-tremor');g.tremor.phase='spent';g.tremor.released=g.drops.map(()=>true);for(let i=0;i<${n};i++){L.t[(24-i)*L.w+30]=T_RUBBLE;L.rubble.push({col:30,row:24-i,age:0,id:g.id});}})()`;
const reached = (a, feet, x0 = -Infinity, x1 = Infinity) => a.landings.some(l => Math.abs(l.feet - feet) < 2 && l.x >= x0 && l.x <= x1);

module.exports = { attempt, kickPolicy, shaftPolicy, chimneyPolicy, dashJump, noLedges, noRams, rubbleStack, reached, quarryDriver, mainRoute, section, shaftClimb, faceClimb, chimneyClimb, cragRoute, dipRoute, heartRoute, armorRoute, lifeRoute, binRoute, ramLipRoute, gullyRecovery, gimmickState, tremorPhase, gone, cpActive, rubbleCells };

if (require.main === module) {
  const d = mainRoute({ isolateEnemies: process.argv.includes('--isolate') });
  console.log('PASS Quarry main route', d.state(), 'actions', d.actions.length);
}
