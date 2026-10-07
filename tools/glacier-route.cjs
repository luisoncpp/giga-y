'use strict';
// Actual-input routes for the Glacier Base layout. Section starts are explicit
// geometry fixtures; after placement, movement and machinery use normal ticks.
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');

// Walk across a row of thin ice without stopping; Nova must stay at `feet`.
function walkAcross(d, x, feet, label) {
  d.go(x);
  d.wait('G.player.onGround', label + ' landing', 30, ['right']);
  d.landFeet(feet, label);
}

function mainRoute(options = {}) {
  const s = startFresh('ice', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  const d = driver(s, !options.isolateEnemies);

  // Snowfield: ice sheet, step, snow bank over the ice-block cache, pond
  d.clear(150, 260, 'first walker');
  d.clear(400, 520, 'snowfield hopper');
  d.go(530); d.hop('right', 144, 'snow step');
  d.go(566); d.hop('right', 112, 'snow bank');
  d.fight(560, 1000, 'bank drone and pond carrier', { approach: 712, min: 620, max: 720 });
  d.go(740); d.wait('G.player.onGround&&G.player.y+26===176', 'off the bank', 60, ['right']);
  d.go(812); d.wait('G.player.onGround&&G.player.y+26===208', 'pond ice gives way', 90, ['right']);
  d.go(856); d.hop('right', 176, 'out of the pond');

  // Crevasse drop and checkpoint
  d.go(1030); d.wait('G.player.onGround&&G.player.y+26===288', 'crevasse floor', 120, ['right']);
  d.go(1084); d.landFeet(288, 'first checkpoint');
  assert.equal(s.game.run('G.checkpoint&&G.checkpoint.x'), 1080);

  // Ice caves: icicle galleries, ice hole, thin floor over the grotto, icy gallery
  d.clear(1100, 1300, 'cave walker');
  d.go(1440);
  d.go(1512);
  // The cave drone wakes as Nova crosses the ice hole and hovers above the shot line over the thin ice:
  // shoot it from the descent of the hop, while the muzzle passes its height.
  d.step();
  for (let i = 0, shot = 0; i < 120; i++) {
    const p = d.state(), line = p.y + 8;
    const fire = d.combat && !p.ground && shot < 2 && i % 2 === 0 && line >= 236 && line <= 256;
    if (fire) shot++;
    d.step(fire ? ['right', 'jump', 'shoot'] : ['right', 'jump']);
    if (i > 3 && d.state().ground) break;
  }
  d.landFeet(288, 'ice hole');
  walkAcross(d, 1700, 288, 'thin cave floor');
  d.clear(1700, 1900, 'hall walker');
  d.go(2040); d.wait('G.player.onGround&&G.player.y+26===400', 'lake shore', 120, ['right']);
  d.go(2220); d.landFeet(400, 'second checkpoint');
  assert.equal(s.game.run('G.checkpoint.x'), 2216);

  // Frozen lake: floe, thin bridge under icicles, floe
  d.rideHorizontal('glacier-lake-floe-1', 2290, 2490);
  walkAcross(d, 2700, 400, 'thin bridge');
  d.rideHorizontal('glacier-lake-floe-2', 2706, 2900);
  d.fight(2950, 3200, 'shore walker and lancer', { approach: 3020, min: 2960 });
  d.go(3244); d.landFeet(400, 'third checkpoint');
  assert.equal(s.game.run('G.checkpoint.x'), 3240);
  d.fight(3150, 3420, 'plant gnats', { approach: 0, min: 3230, max: 3270 });

  // Refrigeration plant climb
  d.go(3282); d.hop('right', 368, 'iced step');
  d.hop('right', 336, 'thin step');
  d.hop('right', 304, 'iced ledge');
  d.hop('right', 288, 'exit lip');
  d.clear(3480, 3640, 'tunnel turret');
  d.go(3596); d.hop('right', 272, 'turret perch');
  d.go(3640); d.wait('G.player.onGround&&G.player.y+26===288', 'off the perch', 60, ['right']);

  // Ridge: thin ice under the serac, perch, floe over spikes
  d.clear(3700, 3820, 'ridge walker');
  walkAcross(d, 3960, 288, 'serac thin ice');
  d.clear(3960, 4060, 'ridge hopper');
  d.go(4064); d.hop('right', 288, 'over the ridge perch');
  d.rideHorizontal('glacier-ridge-floe', 4170, 4340);
  d.clear(4340, 4500, 'last walker');
  d.go(4620); d.wait('G.player.onGround&&G.player.y+26===400', 'lair shaft', 120, ['right']);
  d.go(4848); for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door');
  assert.equal(s.game.run('G.lives'), 3, 'no deaths on route');
  assert.equal(s.game.run('G.progress.collectibles.length'), 0);
  assert.equal(s.game.run('G.player.weapon'), 0);
  return d;
}

function section(x, feet, options = {}) {
  const s = startFresh('ice', { isolateEnemies: !options.combat });
  advance(s, [], 180);
  if (options.setup) s.game.run(options.setup);
  const cy = Math.max(0, Math.min(224, feet - 176));
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.camx=Math.max(0,${x}-128);G.camy=${cy};`);
  advance(s, [], 1);
  return driver(s, !!options.combat);
}
const plugOpen = (col, row) => `tileAt2(G.level,${col},${row})===T_EMPTY&&tileAt2(G.level,${col},${row + 1})===T_EMPTY`;
// Blaze Arc: select it with the real next-weapon input, then fire `shots` while holding `buttons`.
function selectWeapon(d, index) {
  for (let i = 0; i < 10 && d.s.game.run('G.player.weapon') !== index; i++) { d.step(['next']); d.step(); }
  assert.equal(d.s.game.run('G.player.weapon'), index, 'weapon selected');
}
// Repeated full hops toward `direction` until Nova stands at `feet` past `x`.
function hopUntil(d, direction, feet, x, label) {
  const done = () => { const p = d.state(); return p.ground && Math.abs(p.feet - feet) <= 1 && (direction === 'left' ? p.x <= x : p.x >= x); };
  for (let n = 0; n < 6 && !done(); n++) {
    d.step();
    for (let i = 0; i < 120; i++) { d.step([direction, 'jump']); if (i > 3 && d.state().ground) break; }
    d.step();
  }
  if (!done()) throw Error(label + ': ' + JSON.stringify(d.state()));
}
// Ice-block cache on the snowfield: melt the block with Blaze, take the supply.
function cacheRoute() {
  const d = section(588, 176, { setup: 'G.progress.mantis=true;' });
  selectWeapon(d, 1);
  d.step(['right']); d.step(['shoot']);
  d.wait(plugOpen(38, 9), 'cache block melts', 60);
  d.go(645); d.wait("G.level.spawns.find(s=>s.k==='P'&&s.x===648).gone", 'cache supply', 60, ['right']);
  d.go(600, 'left'); d.hop('left', 144, 'back onto the step');
  return d;
}
const heartIceOpen = `tileAt2(G.level,159,13)===T_EMPTY&&tileAt2(G.level,160,13)===T_EMPTY`;
// Overhang notch: from the island's east edge jump straight up to grab the overhang face
// (its bottom is above the bridge), then kick up into the notch.
function climbToNotch(d) {
  d.go(2520); d.step(); for (let i = 0; i < 16; i++) d.step(['jump']);
  assert.equal(d.state().wall, 1, 'face contact near the apex');
  let hold = 0;
  for (let i = 0; i < 400 && d.state().feet > 254; i++) {
    const p = d.state();
    if (i > 8 && p.ground) throw Error('notch climb fell: ' + JSON.stringify(p));
    if (hold === 0 && p.wall === 1) { d.step(['right']); hold = 12; }
    const b = ['right']; if (hold > 0) { b.push('jump'); hold--; }
    d.step(b);
  }
  for (let i = 0; i < 60 && !d.state().ground; i++) d.step(['right']);
  d.landFeet(256, 'overhang notch');
}
// Heart: climb into the notch, fire Blaze from its mouth so the fireball's rising arc melts the
// ice ceiling, hop up into the room, then drop back to the island.
function heartRoute() {
  const d = section(2500, 400, { setup: 'G.progress.mantis=true;' });
  climbToNotch(d);
  selectWeapon(d, 1);
  d.go(2536); d.step(['right']); d.step(['shoot']);
  d.wait(heartIceOpen, 'notch ice ceiling melts', 60);
  d.go(2552); d.step();
  for (let i = 0; i < 80; i++) { d.step(i < 14 ? ['jump'] : ['right', 'jump']); if (i > 4 && d.state().ground) break; }
  d.landFeet(224, 'Heart room');
  d.go(2610); d.wait('hasCollectible("heart-ice")', 'Heart collection', 60, ['right']);
  d.go(2518, 'left'); d.wait('G.player.onGround&&G.player.y+26===400', 'drop back to the island', 120);
  assert.ok(d.state().x >= 2464 && d.state().x <= 2528, 'landed on the island');
  return d;
}
// Tank: stand still on the thin cave floor, fall into the grotto, follow the tunnel east,
// then climb back out through the ice hole.
function tankRoute() {
  const d = section(1600, 288);
  d.wait('G.player.onGround&&G.player.y+26===368', 'thin ice drops Nova into the grotto', 120);
  d.go(1912); d.wait('hasCollectible("tank-health-1")', 'tank', 60);
  d.go(1590, 'left');
  hopUntil(d, 'left', 288, 1525, 'climb out of the grotto');
  return d;
}
// Serac extra life: from the ridge, kick up the plant mass face above the tunnel mouth to the
// map top, then dash-kick east onto the serac.
function seracRoute() {
  const d = section(3720, 288);
  d.step(); for (let i = 0; i < 16; i++) d.step(['jump']);
  d.wait('G.player.wallDir===-1', 'face contact near the apex', 20);
  let hold = 0;
  for (let i = 0; i < 600 && d.state().y > 4; i++) {
    const p = d.state();
    if (i > 8 && p.ground) throw Error('serac climb fell: ' + JSON.stringify(p));
    if (hold === 0 && p.wall === -1) { d.step(['left']); hold = 12; }
    const b = ['left']; if (hold > 0) { b.push('jump'); hold--; }
    d.step(b);
  }
  d.wait('G.player.wallDir===-1', 'on the face at the top', 60, ['left']);
  d.step(['right']);
  for (let i = 0; i < 200 && !(i > 4 && d.state().ground); i++) d.step(i < 20 ? ['right', 'jump', 'dash'] : ['right', 'dash']);
  d.landFeet(128, 'serac top');
  d.go(3888); d.wait("G.level.spawns.find(s=>s.k==='L').gone", 'serac extra life', 60, ['right']);
  return d;
}
module.exports = { seracRoute, mainRoute, section, walkAcross, selectWeapon, hopUntil, plugOpen, heartIceOpen, climbToNotch, cacheRoute, heartRoute, tankRoute };

if (require.main === module) {
  const d = mainRoute({ isolateEnemies: process.argv.includes('--isolate') });
  console.log('PASS Glacier main route', d.state(), 'actions', d.actions.length);
}
