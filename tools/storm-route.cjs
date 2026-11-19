'use strict';
// Actual-input routes for the Storm Reactor layout. Pulse and arc timing is read from the
// shared world clock, as a player reads the tells; positions are only set for section fixtures.
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');
const { selectWeapon } = require('./glacier-route.cjs');

const phaseOf = id => `(()=>{const g=G.level.gimmicks.find(g=>g.id==='${id}');return ((G.level.playAge-worldGraceAge(g))%g.period+g.period)%g.period;})()`;
const carrierCycle = `(()=>{const g=G.level.gimmicks.find(g=>g.id==='reactor-roof-carrier');return (G.level.playAge-worldGraceAge(g))%290;})()`;
const arcCycle = id => `(()=>{const g=G.level.gimmicks.find(g=>g.id==='${id}');return ((G.level.playAge-worldGraceAge(g)+(g.phaseOffset||0))%g.period+g.period)%g.period;})()`;

function stormDriver(s, combat) {
  const d = driver(s, combat);
  // Stand still until a record reaches phase `t` (a player watching the tell).
  d.waitPhase = (id, t, limit = 420) => d.wait(`${phaseOf(id)}===${t}`, `${id} phase ${t}`, limit);
  // Take off within `span` ticks after phase `t` (cyclic), so a late landing still makes the hop.
  d.waitFrom = (id, t, span = 20) => d.wait(`(()=>{const g=G.level.gimmicks.find(g=>g.id==='${id}');return (${phaseOf(id)}-${t}+g.period)%g.period<${span};})()`, `${id} from ${t}`, 420);
  // Cross an arc beam right after its active window ends.
  d.passArc = (id, beyondX) => { d.wait(`${arcCycle(id)}===75`, id + ' rest', 400); d.go(beyondX); };
  // Held jump steered onto a target center; lands at `feet`.
  d.hopTo = (tx, feet, label, hold = 40) => {
    d.step();
    for (let i = 0; i < 140; i++) {
      const p = d.state(), b = [];
      if (i < hold) b.push('jump');
      if (tx - p.x > 1.5) b.push('right'); else if (tx - p.x < -1.5) b.push('left');
      d.step(b);
      if (i > 3 && d.state().ground) { d.landFeet(feet, label); return; }
    }
    throw Error(`no landing at ${label}: ${JSON.stringify(d.state())}`);
  };
  // Combat runs wait for flying enemies in [x0, x1] to come down and shoot them, jumping at
  // ones that hover above the shot line.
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
  // Combat runs jump-shoot an enemy standing at about head height in [x0, x1].
  d.jumpClear = (x0, x1, label, limit = 400) => {
    const alive = `G.ents.some(e=>e.enemy&&!e.dead&&cx(e)>=${x0}&&cx(e)<=${x1})`;
    for (let i = 0; i < limit && s.game.run(alive); i++) d.step(i % 40 < 14 ? ['jump', ...(i % 40 === 8 ? ['shoot'] : [])] : []);
    if (s.game.run(alive)) throw Error(label + ' not cleared: ' + JSON.stringify(d.state()));
  };
  d.combat = combat;
  // A pulse chain: [record, hop phase, target center, target feet, launch x?] per hop. The
  // optional launch x walks to the cell edge first (the low vault ceiling shortens hops).
  d.chain = (hops, label) => hops.forEach(([id, t, tx, feet, launch], i) => {
    if (launch !== undefined) d.go(launch, launch < d.state().x ? 'left' : 'right');
    if (t !== null) d.waitFrom(id, t);
    d.hopTo(tx, feet, `${label} hop ${i + 1}`);
  });
  return d;
}

const HALL = [['reactor-hall', 160, 1408, 336], ['reactor-hall', 25, 1456, 304], ['reactor-hall', 70, 1504, 272], ['reactor-hall', 115, 1552, 240], ['reactor-hall', null, 1616, 240]];
const GALLERY = [['reactor-gallery', 130, 1992, 240], ['reactor-gallery', 30, 2056, 240], ['reactor-gallery', 80, 2120, 240], ['reactor-gallery', null, 2160, 240]];
const CORE = [['reactor-core', 180, 4128, 400], ['reactor-core', 20, 4192, 400], ['reactor-core', 60, 4256, 400], ['reactor-core', 100, 4320, 400], ['reactor-core', 140, 4384, 400], ['reactor-core', null, 4440, 400]];

function mainRoute(options = {}) {
  const s = startFresh('elec', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  const d = stormDriver(s, !options.isolateEnemies);

  // Substation Yard: crate, transformer, Roller, facade door
  d.clear(150, 300, 'yard walker');
  d.go(128); d.hopTo(160, 368, 'crate');
  d.go(200); d.wait('G.player.onGround&&G.player.y+26===400', 'off the crate', 40, ['right']);
  d.go(290); d.hopTo(330, 368, 'transformer');
  d.go(380); d.wait('G.player.onGround&&G.player.y+26===400', 'off the transformer', 40, ['right']);
  d.fight(420, 820, 'yard roller and bomber', { max: 790 });

  // Switch Corridor: lone beam, dead lift, alternating pair with a pocket
  d.go(840); d.passArc('corr-arc-1', 900);
  d.go(1050); d.passArc('corr-arc-2', 1110); d.passArc('corr-arc-3', 1180);
  d.clearAir(1100, 1500, 'corridor drone');
  d.go(1292); assert.equal(s.game.run('G.checkpoint&&Math.round((G.checkpoint.x-8)/16)'), 80, 'first checkpoint');

  // Pulse Hall: crate step, then the rolling climb to the exit ledge
  d.go(1320); d.hopTo(1360, 368, 'hall crate');
  d.chain(HALL, 'hall climb');
  d.go(1880); d.clear(1880, 1960, 'gallery walker');

  // Relay Gallery: lethal hop chain, cabinet step, turret, arc pair, stairs to the roof
  d.go(1940); d.chain(GALLERY, 'gallery trench');
  d.go(2165); d.hopTo(2184, 224, 'cabinet step'); d.hopTo(2240, 192, 'cabinet top');
  d.clearAir(2150, 2500, 'gallery drone');
  if (d.combat) { d.go(2296); d.wait('G.player.onGround', 'into the gap before the turret', 40, ['right']); d.jumpClear(2300, 2330, 'gallery turret'); d.hopTo(2340, 240, 'over the turret perch'); }
  else { d.go(2340); d.wait('G.player.onGround&&G.player.y+26===240', 'off the cabinet and perch', 60, ['right']); }
  d.passArc('gal-arc-1', 2400); d.passArc('gal-arc-2', 2436);
  d.hopTo(2470, 224, 'stair 1'); d.hopTo(2510, 208, 'stair 2'); d.hopTo(2580, 176, 'roof');
  d.go(2600); assert.equal(s.game.run('Math.round((G.checkpoint.x-8)/16)'), 161, 'roof checkpoint');

  // Storm Roof: walk with the rolling bridge, hop the Cooling Well, rod field, carrier
  d.fight(2600, 2800, 'roof hopper and shellguard', { approach: 2640, max: 2780 });
  d.go(2805); d.waitPhase('reactor-roof-wave', 5); d.go(3030);
  d.landFeet(176, 'rolling bridge');
  d.clear(3030, 3250, 'roof drone');
  d.go(3168); d.hopTo(3240, 176, 'over the Cooling Well');
  d.go(3250); d.passArc('rod-arc-1', 3300); d.passArc('rod-arc-2', 3400);
  d.clear(3400, 3500, 'roof turret');
  d.go(3440); d.hopTo(3510, 176, 'over the turret perch');
  d.go(3576); d.wait(`${carrierCycle}===0`, 'carrier at the west pad', 300);
  d.go(3600); d.wait('G.player.ride&&G.player.ride.meta&&G.player.ride.meta.id==="reactor-roof-carrier"', 'carrier boarding', 20);
  d.wait(`${carrierCycle}===150`, 'carrier at the east pad', 200);
  d.go(3800); d.landFeet(176, 'east of the carrier');

  // Core Elevator: ride down to the generator core
  d.go(3856); d.wait('G.player.onGround&&G.player.y+26===400', 'elevator descent', 260);
  d.go(4010); assert.equal(s.game.run('Math.round((G.checkpoint.x-8)/16)'), 250, 'core checkpoint');

  // Capacitor Bank: pulse chain struck by arcs late in its windows
  d.clear(4010, 4090, 'core walker');
  d.go(4086); d.chain(CORE, 'capacitor pit');

  // Approach and shutter
  d.fight(4400, 4800, 'approach carrier and crawler', { min: 4440 });
  d.go(4848); for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door');
  assert.equal(s.game.run('G.lives'), 3, 'no deaths on route');
  assert.equal(s.game.run('G.player.weapon'), 0);
  return d;
}

function section(x, feet, options = {}) {
  const s = startFresh('elec', { isolateEnemies: !options.combat });
  advance(s, [], 180);
  if (options.setup) s.game.run(options.setup);
  const cy = Math.max(0, Math.min(224, feet - 176));
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.camx=Math.max(0,${x}-128);G.camy=${cy};`);
  advance(s, [], 1);
  return stormDriver(s, !!options.combat);
}

// Kick-climb the face on `dir`'s side until Giga's feet clear `topFeet`, then step onto the top.
function kickClimb(d, dir, topFeet, label) {
  const side = dir > 0 ? 'right' : 'left';
  d.step(); for (let i = 0; i < 16; i++) d.step(['jump', side]);
  let hold = 0;
  for (let i = 0; i < 900 && !(d.state().ground && d.state().feet <= topFeet); i++) {
    const p = d.state();
    if (i > 8 && p.ground && p.feet > topFeet) throw Error(label + ' fell: ' + JSON.stringify(p));
    if (hold === 0 && p.wall === dir) { d.step([side]); hold = 12; }
    const b = [side]; if (hold > 0) { b.push('jump'); hold--; }
    d.step(b);
  }
  d.landFeet(topFeet, label);
}

// Capacitor Vault: drop into the Cooling Well, ride the wave west to the Heart, ride the
// returning wave east, climb the east wall back to the roof.
const VAULT_OUT = [['reactor-vault', 220, 3120, 384], ['reactor-vault', 20, 3056, 368], ['reactor-vault', 60, 2992, 352], ['reactor-vault', 100, 2928, 336]];
const VAULT_BACK = [['reactor-vault', 160, 2992, 352, 2938], ['reactor-vault', 188, 3056, 368], ['reactor-vault', 230, 3120, 384], ['reactor-vault', null, 3192, 400]];
function vaultRoute() {
  const d = section(3170, 176);
  d.go(3200); d.wait('G.player.onGround', 'slide into the vault', 200, ['right']);
  d.landFeet(400, 'vault pad');
  d.go(3170, 'left');
  d.chain(VAULT_OUT, 'vault wave west');
  d.go(2918, 'left'); d.hopTo(2884, 336, 'Heart island');
  d.wait('hasCollectible("heart-elec")', 'Heart collection', 60, ['left']);
  // The wave returns: wait on the island for the last cell to relight, then ride it back east.
  d.go(2890); d.waitFrom('reactor-vault', 125); d.hopTo(2924, 336, 'return onto the turnaround cell');
  d.chain(VAULT_BACK, 'vault wave east');
  d.go(3205);
  kickClimb(d, 1, 176, 'vault exit climb');
  return d;
}
// Battery room: Spark the coil, ride the powered lift up, collect, drop back to the corridor.
function batteryRoute() {
  const d = section(905, 400, { setup: 'G.progress.serpent=true;' });
  selectWeapon(d, 3);
  d.step(['right']); d.step(['shoot']);
  d.wait("G.level.materials.find(m=>m.kind==='coil').powered", 'coil powered', 90);
  d.go(960); d.wait('G.player.onGround&&G.player.y+26===224', 'battery lift ascent', 200);
  d.go(918, 'left'); d.wait("G.level.spawns.find(s=>s.k==='P'&&s.y<240).gone", 'battery energy', 40, ['left']);
  d.go(890, 'left'); d.wait("G.level.spawns.find(s=>s.k==='L').gone", 'battery Extra Life', 40, ['left']);
  // The empty lift returns to the corridor; follow it down the shaft.
  d.wait("G.level.gimmicks.find(g=>g.id==='reactor-battery-lift').rideStep===0", 'lift returns', 300);
  d.go(950); d.wait('G.player.onGround&&G.player.y+26===400', 'drop back to the corridor', 200, ['right']);
  return d;
}
// Relay cabinet: a full Buster charge shatters the seal; the cache supply sits behind it.
function cabinetRoute() {
  const d = section(2150, 240);
  d.step(['right']);
  for (let i = 0; i < 100; i++) d.step(['shoot']);
  d.step();
  d.wait('tileAt2(G.level,138,13)===T_EMPTY&&tileAt2(G.level,138,14)===T_EMPTY', 'seal shatters', 60);
  d.hopTo(2184, 224, 'cabinet step');
  d.go(2250); d.wait("G.level.spawns.find(s=>s.k==='P'&&s.x>2200&&s.x<2300).gone", 'cabinet supply', 40, ['right']);
  d.go(2200, 'left'); d.hopTo(2184, 224, 'back onto the step');
  return d;
}
// Yard shelf: transformer, then the lesson cell, then the shelf.
function yardShelfRoute() {
  const d = section(340, 368);
  d.waitPhase('reactor-yard', 100); d.hopTo(400, 336, 'yard cell');
  d.hopTo(456, 304, 'supply shelf');
  d.wait("G.level.spawns.find(s=>s.k==='e'&&s.x<500).gone", 'shelf supply', 40, ['right']);
  return d;
}

// Raw input stepper for negative checks: Giga may die. Script items are [buttons, ticks] or
// [policy(state, tick) => buttons, ticks]. Returns the lowest feet, every landing and the outcome.
function attempt(x, feet, setup, script) {
  const s = startFresh('elec', { isolateEnemies: true });
  advance(s, [], 180);
  if (setup) s.game.run(setup);
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;`);
  const look = () => s.game.run('({x:cx(G.player),feet:G.player.y+G.player.h,ground:G.player.onGround,wall:G.player.wallDir,state:G.player.state})');
  let minFeet = feet, p = look(), was = true;
  const landings = [];
  for (const [action, ticks] of script) for (let i = 0; i < ticks; i++) {
    advance(s, typeof action === 'function' ? action(p, i) : action, 1, { assertAlive: false });
    p = look(); minFeet = Math.min(minFeet, p.feet);
    if (p.ground && !was) landings.push({ x: p.x, feet: p.feet });
    was = p.ground;
    if (p.state === 'dead') return { dead: true, minFeet, landings, s };
  }
  return { dead: false, minFeet, landings, s, ...p };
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
// Removes a pulse record's cells so a negative check proves the gap without them.
const withoutPulse = (id, keep = () => false) => `(()=>{const L=G.level,g=L.gimmicks.find(g=>g.id==='${id}');g.cells=g.cells.filter(c=>{const k=(${keep})(c);if(!k)L.t[c.rect[1]*L.w+c.rect[0]]=T_EMPTY;return k;});})()`;

module.exports = { mainRoute, section, vaultRoute, batteryRoute, cabinetRoute, yardShelfRoute, kickClimb, attempt, kickPolicy, withoutPulse, phaseOf, arcCycle, carrierCycle };

if (require.main === module) {
  const d = mainRoute({ isolateEnemies: process.argv.includes('--isolate') });
  console.log('PASS Storm main route', d.state(), 'actions', d.actions.length);
}
