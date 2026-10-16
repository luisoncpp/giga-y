'use strict';
// Actual-input routes for the Highway Ruins layout. Section starts are explicit
// geometry fixtures; after placement, movement and machinery use normal ticks.
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');

// Ride a ride-mode lift from its lower stop: walk on, stand until it arrives.
function rideUp(d, id, centerX, endFeet) {
  d.go(centerX);
  d.wait(`G.player.ride&&G.player.ride.meta.id==='${id}'`, id + ' boarding', 60);
  d.wait(`G.player.ride&&Math.abs(G.player.y+G.player.h-${endFeet})<1`, id + ' arrival', 200);
  d.step(); d.landFeet(endFeet, id + ' top');
}
// Walk across a row of slabs without stopping; Giga must stay at `feet`.
function walkAcross(d, x, feet, label) {
  d.go(x);
  d.wait('G.player.onGround', label + ' landing', 30, ['right']);
  d.landFeet(feet, label);
}

function mainRoute(options = {}) {
  const s = startFresh('intro', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  const d = driver(s, !options.isolateEnemies);

  // Deck intro: crate, pothole slab, open joint, give-way drop
  d.clear(200, 300, 'first walker');
  d.go(300); d.hop('right', 144, 'crate');
  d.go(400); d.wait('G.player.onGround&&G.player.y+26===208', 'pothole slab drops Giga', 90, ['right']);
  d.hop('right', 176, 'out of the pothole');
  d.fight(480, 800, 'deck hopper and bomber'); d.go(640);
  d.go(812); d.hop('right', 176, 'open joint');
  d.go(980); d.wait('G.player.onGround&&G.player.y+26===368', 'give-way drop', 160, ['right']);
  d.fight(1000, 1220, 'underpass shellguard');
  d.go(1230); d.landFeet(368, 'first checkpoint');
  assert.equal(s.game.run('G.checkpoint&&G.checkpoint.x'), 1224);

  // Underpass: ride lift, fallen deck, ruin, sinkholes, Roller, slab bridge
  d.clear(1240, 1420, 'underpass walker');
  rideUp(d, 'highway-ramp-lift', 1456, 288);
  d.clear(1480, 1690, 'deck section hopper');
  d.go(1720); d.wait('G.player.onGround&&G.player.y+26===368', 'drop off fallen deck', 60, ['right']);
  d.go(1745); d.hop('right', 336, 'crate');
  d.go(1786); d.hop('right', 304, 'ruin top');
  d.go(1940); d.wait('G.player.onGround&&G.player.y+26===368', 'drop off ruin', 60, ['right']);
  d.go(1972); d.hop('right', 368, 'first sinkhole');
  d.go(2068); d.hop('right', 336, 'refuge');
  d.fight(2100, 2330, 'Roller, drone and gnats', { approach: 0 });
  d.go(2150); d.wait('G.player.onGround&&G.player.y+26===368', 'off the refuge', 60, ['right']);
  walkAcross(d, 2450, 368, 'slab bridge');
  d.go(2476); d.landFeet(368, 'second checkpoint');
  assert.equal(s.game.run('G.checkpoint.x'), 2472);

  // Climb: ride lift, two crumbling steps, deck
  rideUp(d, 'highway-climb-lift', 2512, 272);
  d.hop('right', 240, 'climb step 1');
  d.hop('right', 208, 'climb step 2');
  d.hop('right', 176, 'deck');

  // Finale: rebar craters, gantry debris, turret perch, service slabs, combined crater
  d.fight(2680, 2900, 'finale walker and crawler');
  d.go(2898); d.hop('right', 176, 'first rebar crater');
  walkAcross(d, 3150, 176, 'gantry debris');
  walkAcross(d, 3320, 176, 'slab crater');
  d.go(3372); d.landFeet(176, 'third checkpoint');
  assert.equal(s.game.run('G.checkpoint.x'), 3368);
  d.clear(3400, 3600, 'perched turret');
  d.go(3500); d.step();
  for (let i = 0; i < 60 && !(i > 3 && d.state().ground); i++) d.step(['right', 'jump']);
  d.go(3600); d.wait('G.player.onGround&&G.player.y+26===176', 'past the turret perch', 30, ['right']);
  walkAcross(d, 3720, 176, 'service slabs');
  d.clear(3720, 4000, 'hopper and drone');
  walkAcross(d, 4180, 176, 'gantry crater');
  d.clear(4180, 4400, 'last walker');
  d.go(4402); d.hop('right', 144, 'last rise');
  d.go(4500); d.fight(4480, 4850, 'gate lancer');
  d.go(4848); for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door');
  assert.ok(s.game.run('G.lives') >= 3, 'no deaths on route');
  assert.equal(s.game.run('G.progress.collectibles.length'), 0);
  assert.equal(s.game.run('G.player.weapon'), 0);
  return d;
}

function section(x, feet, options = {}) {
  const s = startFresh('intro', { isolateEnemies: true });
  advance(s, [], 180);
  const cy = Math.max(0, Math.min(224, feet - 176));
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.camx=Math.max(0,${x}-128);G.camy=${cy};`);
  advance(s, [], 1);
  return driver(s, !!options.combat);
}
// Pier alcove: drop into the open joint and slide down the pier face holding left.
function pierSlideRoute() {
  const d = section(820, 176);
  d.go(842);
  d.wait('G.player.onGround', 'pier alcove landing', 200, ['left']);
  d.landFeet(288, 'pier alcove');
  d.go(806, 'left'); d.wait("G.level.spawns.find(s=>s.k==='L'&&s.x===808).gone", 'alcove extra life', 60);
  d.go(860); d.wait('G.player.onGround&&G.player.y+26===368', 'drop to the street', 120, ['right']);
  return d;
}
// Pier alcove from the street: wall-kick up the pier face.
function pierClimbRoute() {
  const d = section(845, 368);
  d.climbWall('left', 288, 'left', 'pier face');
  d.go(806, 'left'); d.wait("G.level.spawns.find(s=>s.k==='L'&&s.x===808).gone", 'alcove extra life', 60);
  return d;
}
// Service room: stop on the slab patch, fall in, take the extra life, jump out.
function serviceRoomRoute() {
  const d = section(3620, 176);
  d.go(3660);
  d.wait('G.player.onGround&&G.player.y+26>=224', 'service room landing', 90);
  d.go(3740); d.wait("G.level.spawns.find(s=>s.k==='L'&&s.x===3736).gone", 'service room extra life', 60);
  d.go(3676, 'left'); d.hop('left', 224, 'crate'); d.hop('left', 176, 'out of the service room');
  return d;
}
// Cut-off deck: from the climb lift's top, jump and wall-kick off the deck end, then run back west.
function cutoffDeckRoute() {
  const d = section(2470, 368);
  rideUp(d, 'highway-climb-lift', 2512, 272);
  d.go(2500, 'left'); d.step();
  let kicked = false, release = 0;
  for (let i = 0; i < 120 && !(i > 5 && d.state().ground); i++) {
    const p = d.state();
    if (!kicked && p.wall === -1) { kicked = true; release = 1; }
    d.step(release === 1 ? ['left'] : i < 24 || kicked ? ['left', 'dash', 'jump'] : ['left', 'dash']);
    if (release === 1) release = 2;
  }
  d.landFeet(176, 'dash jump and kick onto the cut-off deck');
  d.go(1256, 'left'); d.wait("G.level.spawns.find(s=>s.k==='L'&&s.x===1256).gone", 'cut-off deck extra life', 60);
  return d;
}
module.exports = { cutoffDeckRoute, mainRoute, section, rideUp, pierSlideRoute, pierClimbRoute, serviceRoomRoute };

if (require.main === module) {
  const d = mainRoute({ isolateEnemies: process.argv.includes('--isolate') });
  console.log('PASS Highway main route', d.state(), 'actions', d.actions.length);
}
