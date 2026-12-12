'use strict';
// Actual-input routes for the Sky Turbine layout. Wind and lift timing is read from the shared world
// clock, as a player reads the streaks and pennants; positions are only set for section fixtures.
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');
const { selectWeapon } = require('./glacier-route.cjs');
const { kickClimb } = require('./storm-route.cjs');

// Timed zones run 180 ticks after the 60-tick grace plus delay: warning 0-44, active 45-119, off 120-179.
const phaseOf = id => `(()=>{const g=G.level.gimmicks.find(g=>g.id==='${id}');return ((G.level.playAge-worldGraceAge(g))%180+180)%180;})()`;
const deckCycle = `(()=>{const g=G.level.gimmicks.find(g=>g.id==='dock-deck');return (G.level.playAge-worldGraceAge(g))%290;})()`;
// Giga can overhang a ledge by about 6 px before she falls; take-offs stand 3 px past the edge.
const OVERHANG = 3;

function windDriver(s, combat) {
  const d = driver(s, combat);
  d.waitPhase = (id, t, limit = 420) => d.wait(`${phaseOf(id)}===${t}`, `${id} phase ${t}`, limit);
  // Held jump steered onto a target centre; lands at `feet`.
  d.hopTo = (tx, feet, label, hold = 40, extra = []) => {
    d.step();
    for (let i = 0; i < 140; i++) {
      const p = d.state(), b = [...extra];
      if (i < hold) b.push('jump');
      if (tx - p.x > 1.5) b.push('right'); else if (tx - p.x < -1.5) b.push('left');
      d.step(b);
      if (i > 3 && d.state().ground) { d.landFeet(feet, label); return; }
    }
    throw Error(`no landing at ${label}: ${JSON.stringify(d.state())}`);
  };
  // Tailwind or headwind crossing: stand clear of the zone, wait until the wind phase `start` (the walk to the
  // edge takes the ticks in between), walk to the edge, then a held jump straight across. Lands at `feet`.
  d.cross = ({ id, wait, edge, start, feet, label, dir = 'right', extra = [] }) => {
    d.go(wait, dir);
    d.waitPhase(id, start);
    d.go(edge, dir);
    d.step();
    for (let i = 0; i < 140; i++) {
      d.step([dir, 'jump', ...extra]);
      if (i > 3 && d.state().ground) { d.landFeet(feet, label); return; }
    }
    throw Error(`no landing at ${label}: ${JSON.stringify(d.state())}`);
  };
  // Crossing inside a zone that covers the whole approach (the ballast tunnel): keep walking toward the edge,
  // stand off it while the wind blows, and take off only with the whole jump inside the calm window.
  d.lullCross = ({ id, edge, feet, label, dir = 'right', calmFrom = 120, calmTo = 45 }) => {
    const sign = dir === 'right' ? 1 : -1;
    for (let i = 0; i < 1500; i++) {
      const p = d.state(), ph = s.game.run(phaseOf(id));
      const dist = sign * (edge - p.x), calm = ph >= calmFrom || ph < calmTo;
      const left = ph >= calmFrom ? 180 - ph + calmTo : calmTo - ph;
      if (dist > 45) { d.step([dir]); continue; }
      if (calm && left >= dist / 1.5 + 50) {
        d.go(edge, dir);
        d.step();
        for (let k = 0; k < 140; k++) {
          d.step([dir, 'jump']);
          if (k > 3 && d.state().ground) { d.landFeet(feet, label); return; }
        }
        throw Error(`no landing at ${label}: ${JSON.stringify(d.state())}`);
      }
      d.step([]);
    }
    throw Error(`${label} never crossed: ${JSON.stringify(d.state())}`);
  };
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
  d.jumpClear = (x0, x1, label, limit = 400) => {
    const alive = `G.ents.some(e=>e.enemy&&!e.dead&&cx(e)>=${x0}&&cx(e)<=${x1})`;
    for (let i = 0; i < limit && s.game.run(alive); i++) d.step(i % 40 < 14 ? ['jump', ...(i % 40 === 8 ? ['shoot'] : [])] : []);
    if (s.game.run(alive)) throw Error(label + ' not cleared: ' + JSON.stringify(d.state()));
  };
  // Hop onto a spring vent pad centre `tx`; returns once the vent has launched Giga.
  d.hopOntoVent = (tx, label) => {
    d.step();
    for (let i = 0; i < 140; i++) {
      const p = d.state(), b = ['jump'];
      if (tx - p.x > 1.5) b.push('right'); else if (tx - p.x < -1.5) b.push('left');
      d.step(b);
      if (i > 3 && s.game.run('G.player.vy<-6.5')) return;
    }
    throw Error(`no vent launch at ${label}: ${JSON.stringify(d.state())}`);
  };
  // Keep bouncing on the vent (jump held) until a lift catches Giga; near the ceiling she steers off onto the lip.
  d.rideVentLift = (topFeet, label, limit = 1500) => {
    for (let i = 0; i < limit; i++) {
      const p = d.state();
      if (p.ground && Math.abs(p.feet - topFeet) <= 2) { d.step(); return; }
      d.step(['jump', ...(p.feet < topFeet + 14 && p.y < topFeet ? ['right'] : [])]);
    }
    throw Error(`${label}: ${JSON.stringify(d.state())}`);
  };
  d.combat = combat;
  return d;
}

function mainRoute(options = {}) {
  const s = startFresh('wind', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  const d = windDriver(s, !options.isolateEnemies);
  const checkpoint = col => assert.equal(s.game.run('G.checkpoint&&Math.round((G.checkpoint.x-8)/16)'), col, `checkpoint ${col}`);

  // 1 Mooring Field: pier Walker, cargo crate, breeze, gust over the dip, Hopper, tower doorway
  d.clear(150, 300, 'pier walker');
  d.go(126); d.hopTo(160, 592, 'cargo crate');
  d.go(190); d.wait('G.player.onGround&&G.player.y+26===624', 'off the crate', 40, ['right']);
  d.cross({ id: 'mooring-gust', wait: 400, edge: 416 + OVERHANG, start: 35, feet: 624, label: 'gust over the dip' });
  d.clear(540, 700, 'pier hopper');
  d.go(760);

  // 2 Intake Hall: updraft to the deck, vent hop, Walker and Drone, east doorway
  d.go(700); d.clear(740, 900, 'hall walker');
  d.go(848); d.wait('G.player.onGround&&G.player.y+26===512', 'updraft to the deck', 300, ['right']);
  d.clear(920, 1240, 'deck walker');
  d.go(1008); d.hopTo(1080, 512, 'over the intake vent');
  d.clearAir(1100, 1400, 'hall drone');
  d.go(1440); checkpoint(89);

  // 3 Gust Gallery: tailwind gap G1, headwind gap G2
  d.cross({ id: 'gallery-gust', wait: 1580, edge: 1600 + OVERHANG, start: 40, feet: 512, label: 'G1' });
  d.clear(1730, 1830, 'gallery walker');
  d.cross({ id: 'gallery-headwind', wait: 1825, edge: 1888 + OVERHANG, start: 125, feet: 512, label: 'G2' });
  d.clearAir(1950, 2250, 'gallery drone');
  d.go(2084); if (d.combat) d.jumpClear(2100, 2130, 'gallery turret');
  d.hopTo(2150, 512, 'over the turret perch');
  d.go(2310); checkpoint(143);

  // 4 Turbine Core: timed lift to girder L1, spring vent into the second lift, exit lip, corridor
  d.go(2420); d.waitPhase('core-lift-1', 40); d.go(2458);
  d.wait('G.player.y+26<=404', 'lift 1 rises', 120, ['jump']);
  d.wait('G.player.onGround&&G.player.y+26===400', 'lift 1 to girder L1', 80, ['right']);
  d.go(2516); d.hopOntoVent(2560, 'core vent');
  d.rideVentLift(176, 'core lift 2 to the exit lip');
  d.go(2830); d.wait('G.player.onGround&&G.player.y+26===288', 'drop to the docks', 120, ['right']);
  d.go(2870); checkpoint(178);

  // 5 Airship Docks: lethal tailwind T1, Mooring Well hop, perch, airship deck over the shredders, lethal headwind T3
  d.cross({ id: 'dock-gust', wait: 2870, edge: 2912 + OVERHANG, start: 25, feet: 288, label: 'T1' });
  d.clearAir(3000, 3300, 'dock drone');
  d.go(3086); d.clear(3180, 3205, 'dock turret');
  d.hopTo(3150, 288, 'over the Mooring Well');
  d.go(3162);
  d.hopTo(3209, 288, 'over the turret perch');
  d.wait(`${deckCycle}===5`, 'airship deck at the west stop', 300);
  d.go(3232); d.wait('G.player.ride&&G.player.ride.meta.id=="dock-deck"', 'airship boarding', 30);
  d.wait('G.player.ride&&worldGimmickState(G.player.ride.meta,G.level.playAge)==="dwell1"', 'airship arrival', 200);
  d.go(3430); d.landFeet(288, 'east of the airship deck');
  d.cross({ id: 'dock-headwind', wait: 3430, edge: 3472 + OVERHANG, start: 125, feet: 288, label: 'T3' }); d.go(3600);
  d.clear(3600, 3900, 'rest deck roller');
  d.go(3925); checkpoint(244);

  // 6 Crown: vent to girder G1, tailwind to G2, timed lift through the crown top
  d.go(3960); d.hopOntoVent(4000, 'crown vent');
  d.wait('G.player.onGround&&G.player.y+26===176', 'crown vent to girder G1', 140, ['right', 'jump']);
  d.cross({ id: 'crown-gust', wait: 4095, edge: 4128 + OVERHANG, start: 25, feet: 176, label: 'crown gust' });
  d.go(4326); d.waitPhase('crown-lift', 40); d.go(4344);
  d.wait('G.player.y+26<=76', 'crown lift rises through the gap', 160, ['jump']);
  d.wait('G.player.onGround&&G.player.y+26===80', 'crown lift to the top', 100, ['right']);
  d.go(4560); d.wait('G.player.onGround&&G.player.y+26===176', 'drop to the approach', 120, ['right']);

  // 7 Approach and shutter
  d.go(4848); for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door');
  assert.equal(s.game.run('G.lives'), 3, 'no deaths on route');
  assert.equal(s.game.run('G.player.weapon'), 0);
  return d;
}

// Section fixture: Giga is placed once (geometry fixture); everything after uses real ticks.
function section(x, feet, options = {}) {
  const s = startFresh('wind', { isolateEnemies: !options.combat });
  advance(s, [], 180);
  if (options.setup) s.game.run(options.setup);
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;G.camx=Math.max(0,${x}-128);G.camy=${Math.max(0, Math.min(448, feet - 176))};`);
  advance(s, [], 1);
  return windDriver(s, !!options.combat);
}
// Marks the checkpoints at or before `col` as passed (real runs pass them in order).
const passed = col => `for(const c of G.level.checkpoints)if(Math.round((c.x-8)/16)<=${col}){c.on=true;if(!G.checkpoint||c.x>G.checkpoint.x)G.checkpoint=c;}`;

// Fan roost: Spark Seeker fired on the balcony homes through the slab onto the coil, the fan starts,
// the grille lifts Giga to the roost; large energy and the Extra Life; drop back to the balcony.
function roostRoute() {
  const d = section(1780, 512, { setup: 'G.progress.serpent=true;' + passed(89) });
  selectWeapon(d, 3);
  d.go(1800); d.step(); d.step(['shoot']);
  d.wait("G.level.materials.find(m=>m.kind==='coil').powered", 'coil powered', 160);
  d.wait("!G.level.gimmicks.find(g=>g.id==='gallery-fan').unpowered", 'fan powered', 5);
  d.go(1808);
  d.wait('G.player.y+26<=252', 'fan lifts Giga above the roost', 220, ['jump']);
  d.wait('G.player.onGround&&G.player.y+26===256', 'step onto the roost', 100, ['right']);
  d.go(1880, 'right', 400);
  d.wait("G.lives===4&&G.level.spawns.find(sp=>sp.k==='P'&&sp.x>1800&&sp.x<1900).gone", 'roost supplies', 80, ['right']);
  d.go(1896); d.wait('G.player.onGround&&G.player.y+26===512', 'drop back to the balcony', 200, ['right']);
  return d;
}

// Kite island: from the crown top's west lip, a dash jump launched into the active westward gust.
function kiteRoute() {
  const d = section(4000, 80, { setup: passed(244) });
  d.go(4030);
  d.waitPhase('kite-gust', 22);
  d.step(); d.step(['left', 'dash']);
  for (let i = 0; i < 60 && d.state().x > 3924; i++) d.step(['left', 'dash']);
  for (let i = 0; i < 120; i++) {
    d.step(['left', 'jump', 'dash']);
    if (i > 3 && d.state().ground) break;
  }
  d.landFeet(96, 'kite island');
  d.wait("hasCollectible('heart-wind')", 'Heart collection', 80, ['left']);
  // Exit: drop off the island onto the dry rest deck.
  d.go(3640, 'left'); d.wait('G.player.onGround&&G.player.y+26===288', 'drop to the rest deck', 200, ['left']);
  return d;
}

// Kick-climb a two-tile shaft: hold toward one wall, kick off it, then toward the other, until Giga's feet clear `topFeet`.
function shaftClimb(d, topFeet, label, first = -1) {
  let target = first, lastJump = false;
  for (let i = 0; i < 700; i++) {
    const p = d.state();
    if (p.ground && Math.abs(p.feet - topFeet) <= 2) { d.step(); return; }
    if (i > 10 && p.ground && p.feet > topFeet + 40) throw Error(label + ' fell back: ' + JSON.stringify(p));
    const side = target < 0 ? 'left' : 'right', buttons = [side];
    if (p.wall === target && !lastJump) { buttons.push('jump'); lastJump = true; target = -target; }
    else lastJump = false;
    d.step(buttons);
  }
  throw Error(label + ': ' + JSON.stringify(d.state()));
}

// Mooring Well: drop in, slide into the tunnel mouth, cross two dips in the lulls to the Boots capsule, come back
// with the wind behind, and kick-climb the shaft to the deck.
function wellRoute() {
  const d = section(3070, 288, { setup: passed(178) });
  d.go(3106);
  d.wait('G.player.onGround&&G.player.y+26===448', 'slide into the tunnel mouth', 400, ['right']);
  d.lullCross({ id: 'ballast-headwind', edge: 3248 + OVERHANG, feet: 448, label: 'first dip' });
  d.lullCross({ id: 'ballast-headwind', edge: 3360 + OVERHANG, feet: 448, label: 'second dip' });
  d.go(3510, 'right', 900);
  d.wait("hasCollectible('armor-boots')", 'Boots capsule', 60, ['up']); // capsule reach: stand, then UP
  d.lullCross({ id: 'ballast-headwind', edge: 3408 - OVERHANG, feet: 448, label: 'second dip, west', dir: 'left', calmFrom: 0, calmTo: 180 });
  d.lullCross({ id: 'ballast-headwind', edge: 3296 - OVERHANG, feet: 448, label: 'first dip, west', dir: 'left', calmFrom: 0, calmTo: 180 });
  d.go(3118, 'left', 600);
  kickClimb(d, -1, 288, 'Mooring Well climb');
  return d;
}

// Raw input stepper for negative checks: Giga may die. Script items are [buttons, ticks] or
// [policy(state, tick) => buttons, ticks]. Returns the lowest feet, every landing and the outcome.
function attempt(x, feet, setup, script) {
  const s = startFresh('wind', { isolateEnemies: true });
  advance(s, [], 180);
  s.game.run(passed(300));
  if (setup) s.game.run(setup);
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;G.camx=Math.max(0,${x}-128);G.camy=${Math.max(0, Math.min(448, feet - 176))};`);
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
  return p => {
    if (release) { release = false; return [side]; }
    if (hold > 0) { hold--; return [side, 'jump']; }
    if (p.wall === dir || p.ground) { release = true; hold = p.ground ? 20 : 12; }
    return [side];
  };
}
const DJ = dir => [[[], 2], [[dir, 'dash'], 4], [[dir, 'dash', 'jump'], 40], [[dir, 'dash'], 80]];
const noGust = id => `disableWorldGimmick(G.level,'${id}',null);`;
const alwaysOn = id => `(()=>{const g=G.level.gimmicks.find(g=>g.id==='${id}');g.always=true;G.level.playAge=Math.max(G.level.playAge,600);})();`; // past the 60-tick grace plus delay
const dropVent = id => `G.level.gimmicks=G.level.gimmicks.filter(g=>g.id!=='${id}');`;
const noDeck = 'G.ents=G.ents.filter(e=>!e.worldPlatform);';
const reached = (a, feet, x0, x1 = Infinity) => a.landings.some(l => Math.abs(l.feet - feet) < 2 && l.x >= x0 && l.x <= x1);

// Valid take-off windows (zone phase at take-off, measured by scanning every phase of the 180-tick cycle).
const WINDOWS = { 'mooring-gust': [32, 93], 'gallery-gust': [32, 94], 'dock-gust': [35, 91], 'crown-gust': [32, 93] };
const CROSSINGS = {
  'mooring-gust': { x0: 400, feet: 624, edge: 416 + OVERHANG, landX: 520 },
  'gallery-gust': { x0: 1580, feet: 512, edge: 1600 + OVERHANG, landX: 1712 },
  'dock-gust': { x0: 2870, feet: 288, edge: 2912 + OVERHANG, landX: 3024 },
  'crown-gust': { x0: 4095, feet: 176, edge: 4128 + OVERHANG, landX: 4240 },
  'gallery-headwind': { x0: 1825, feet: 512, edge: 1888 + OVERHANG, landX: 1945 },
  'dock-headwind': { x0: 3430, feet: 288, edge: 3472 + OVERHANG, landX: 3530 },
};
// One crossing attempt with the zone's phase set directly (a fixture) so the take-off phase is exact.
function crossingAt(id, phase) {
  const c = CROSSINGS[id], d = section(c.x0, c.feet, { setup: passed(300) }), g = d.s.game;
  const walk = Math.ceil((c.edge - c.x0) / 1.5) + 1;
  g.run(`(()=>{const gm=G.level.gimmicks.find(g=>g.id==='${id}');G.level.playAge=worldGraceAge(gm)+540+((${phase}-${walk})%180+180)%180;})()`);
  let dead = false, landing = null;
  for (let i = 0; i < 150 && !dead && !landing; i++) {
    const p = d.state();
    advance(d.s, i > walk + 2 || p.x >= c.edge ? ['right', 'jump'] : ['right'], 1, { assertAlive: false });
    const q = d.state(); dead = q.state === 'dead';
    if (i > walk + 4 && q.ground) landing = { x: q.x, feet: q.feet };
  }
  return { dead, landing, ok: !!landing && landing.feet === c.feet && landing.x >= c.landX };
}

function runChecks() {
  const log = m => console.log('PASS Wind: ' + m);
  const { createGame } = require('./game-harness.cjs');
  const geometry = mainRoute({ isolateEnemies: true });
  assert.equal(geometry.state().hp, 28);
  log('enemy-isolated whole route with real input, walking jumps only (no dash, kicks, special weapons or armor), to the shutter without damage');
  const full = mainRoute();
  log('actual-enemy seeded 2026 baseline Buster route to the shutter, no deaths; HP=' + full.s.game.run('G.player.hp'));
  for (const seed of [7, 99]) assert.equal(mainRoute({ seed }).s.game.run('G.lives'), 3);
  log('seeds 7 and 99 also clear the actual-enemy route without a death');

  const roost = roostRoute();
  assert.equal(roost.s.game.run('G.lives'), 4);
  log('Spark through the balcony slab powers the gallery fan; the grille lifts Giga to the roost; large energy and the Extra Life; drop back');
  const kite = kiteRoute();
  assert.equal(kite.s.game.run("hasCollectible('heart-wind')&&G.player.maxhp===30"), true);
  log('dash jump into the kite gust reaches the island Heart; dry drop back to the rest deck');
  const well = wellRoute();
  assert.equal(well.s.game.run("hasCollectible('armor-boots')"), true);
  log('Mooring Well slide, ballast tunnel dips crossed in the lulls, Boots capsule, return with the wind and a wall-kick climb out of the shaft');
  for (const [route, id] of [[kite, 'heart-wind'], [well, 'armor-boots']]) {
    const reload = createGame({ storage: Object.fromEntries(route.s.game.store) });
    assert.equal(reload.run('loadGame()'), true); reload.run("startStage('wind')");
    assert.equal(reload.run(`hasCollectible('${id}')&&!G.ents.some(e=>e.permanent&&e.id==='${id}')`), true);
  }
  log('Heart and Boots persist: a fresh load spawns neither capsule');

  // Tailwind crossings: valid at the earliest and latest take-off, wrong outside the window.
  for (const [id, [lo, hi]] of Object.entries(WINDOWS)) {
    for (const ph of [lo + 8, Math.round((lo + hi) / 2), hi - 8]) assert.equal(crossingAt(id, ph).ok, true, `${id} crossing at take-off phase ${ph}`);
    for (const ph of [lo - 14, hi + 14]) assert.equal(crossingAt(id, ph).ok, false, `${id} must not cross at take-off phase ${ph}`);
  }
  assert.equal(crossingAt('dock-gust', 5).dead, true, 'T1 without the gust is lethal');
  log('tailwind jumps (Mooring dip, G1, T1, crown) succeed across their whole take-off window and fail outside it; T1 outside it is lethal');
  for (const id of ['gallery-headwind', 'dock-headwind']) {
    for (const ph of [150, 170, 3]) assert.equal(crossingAt(id, ph).ok, true, `${id} crossing in the lull at ${ph}`);
    assert.equal(crossingAt(id, 70).ok, false, `${id} must not cross in the headwind`);
  }
  log('headwind jumps (G2, T3) succeed in the lull and fail while the wind blows');

  // Standing in a trench: the shredder grate kills.
  for (const x of [2915, 3475]) assert.equal(attempt(x, 288, noGust('dock-gust') + noGust('dock-headwind'), [[['right'], 60]]).dead, true, 'trench grate kills');
  // Negatives. Scripted attempts (dash jumps, kick policies), not a search; see the reachability audit in the plan.
  const walkOnly = dir => [[[], 2], [[dir, 'jump'], 40], [[dir], 80]];
  const none = (a, feet, x0, label, x1) => assert.equal(reached(a, feet, x0, x1), false, label);
  none(attempt(1603, 512, noGust('gallery-gust'), walkOnly('right')), 512, 1712, 'G1 walking jump needs its gust');
  none(attempt(1603, 512, noGust('gallery-gust'), [[kickPolicy(1), 400]]), 512, 1712, 'G1 kicks off the slab edges do not cross without the gust');
  none(attempt(1891, 512, alwaysOn('gallery-headwind'), walkOnly('right')), 512, 1952, 'G2 cannot be crossed in the headwind');
  none(attempt(1891, 512, alwaysOn('gallery-headwind'), [[kickPolicy(1), 400]]), 512, 1952, 'G2 kicks cannot cross in the headwind');
  assert.equal(reached(attempt(1540, 512, noGust('gallery-gust'), [[[], 2], [['right', 'dash'], 16], [['right', 'dash', 'jump'], 40], [['right', 'dash'], 40]]), 512, 1712), true, 'control: a dash jump crosses G1 without the gust (accepted expert alternative)');
  assert.equal(attempt(2915, 288, noGust('dock-gust'), walkOnly('right')).dead, true, 'T1 walking jump without the gust is lethal');
  none(attempt(2915, 288, noGust('dock-gust'), [[kickPolicy(1), 400]]), 288, 3024, 'T1 kicks cannot cross without the gust');
  assert.equal(attempt(3222, 288, noDeck, DJ('right')).dead, true, 'T2 dash jump without the deck is lethal');
  none(attempt(3475, 288, alwaysOn('dock-headwind'), walkOnly('right')), 288, 3536, 'T3 cannot be crossed in the headwind');
  none(attempt(4131, 176, noGust('crown-gust'), walkOnly('right')), 176, 4240, 'crown gap needs its gust');
  none(attempt(4131, 176, noGust('crown-gust'), [[kickPolicy(1), 400]]), 176, 4240, 'crown gap kicks do not cross without the gust');
  log('negatives: G1, T1 and the crown gap need their tailwind, G2 and T3 cannot be crossed in the headwind, T2 needs the deck, kicks off the slab and trench edges do not help');

  none(attempt(2400, 512, noGust('core-lift-1') + noGust('core-lift-2') + dropVent('core-vent'), [...DJ('right'), [kickPolicy(1), 500]]), 400, 2480, 'floor to girder L1 needs lift 1 or the vent');
  none(attempt(2530, 400, noGust('core-lift-2') + dropVent('core-vent'), [...DJ('right'), [kickPolicy(1), 500]]), 176, 2576, 'girder L1 to the exit lip needs the vent and lift 2');
  none(attempt(2530, 400, noGust('core-lift-2'), [[kickPolicy(1), 900]]), 176, 2576, 'the vent alone cannot reach the exit lip');
  none(attempt(4000, 288, dropVent('crown-vent') + noGust('crown-gust') + noGust('crown-lift'), [...DJ('right'), [kickPolicy(1), 400]]), 176, 4032, 'crown deck to girder G1 needs the vent');
  none(attempt(4330, 176, noGust('crown-lift'), [...DJ('right'), [kickPolicy(1), 400]]), 80, 4368, 'crown top needs the lift');
  none(attempt(1800, 512, '', [...DJ('right'), [kickPolicy(1), 400]]), 256, 1824, 'fan roost needs the powered fan');
  none(attempt(4000, 80, noGust('kite-gust'), DJ('left')), 96, 3600, 'kite island needs the gust (dash jump alone)');
  none(attempt(4000, 80, '', [[[], 2], [['left', 'jump'], 60], [['left'], 80]]), 96, 3600, 'kite island is out of walking-jump reach');
  none(attempt(3920, 288, '', [...DJ('left'), [kickPolicy(-1), 400]]), 96, 3600, 'kite island cannot be reached from the docks');
  log('negatives: core and crown need their lifts and vents, the roost needs the fan, the kite island needs a dash jump into the gust');

  // Checkpoint retry, fan power across retry and a fresh load, GameOver/Continue.
  const retry = section(2330, 512, { setup: passed(143) });
  retry.step(); const cp = retry.s.game.run('G.checkpoint.x');
  retry.s.game.run('G.player.die()'); advance(retry.s, [], 170, { assertAlive: false }); advance(retry.s, [], 180);
  assert.equal(retry.state().x, cp); assert.equal(retry.state().hp, 28); assert.equal(retry.state().feet, 512);
  log('checkpoint retry returns to a safe full-health standing start');
  const power = section(1800, 512, { setup: 'G.progress.serpent=true;' + passed(89) });
  selectWeapon(power, 3); power.go(1800); power.step(); power.step(['shoot']);
  power.wait("G.level.materials.find(m=>m.kind==='coil').powered", 'coil powered', 160);
  power.s.game.run('G.player.die()'); advance(power.s, [], 170, { assertAlive: false }); advance(power.s, [], 180);
  assert.equal(power.s.game.run("!G.level.gimmicks.find(g=>g.id==='gallery-fan').unpowered&&G.level.gimmicks.find(g=>g.id==='gallery-fan').state"), 'active', 'fan stays powered after retry');
  power.s.game.run("startStage('wind');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';");
  assert.equal(power.s.game.run("G.level.gimmicks.find(g=>g.id==='gallery-fan').unpowered"), true, 'a fresh load resets the fan');
  log('Spark power survives an ordinary retry and resets on a fresh stage load');
  const over = section(2330, 512, { setup: passed(143) });
  over.s.game.run("G.progress.serpent=true;G.progress.collectibles=['armor-body'];G.lives=0;G.player.die()");
  advance(over.s, [], 170, { assertAlive: false });
  assert.equal(over.s.game.run('G.state'), 'gameover');
  advance(over.s, [], 40, { assertAlive: false }); advance(over.s, ['jump'], 1, { assertAlive: false });
  advance(over.s, [], 31, { assertAlive: false }); advance(over.s, ['jump'], 1); advance(over.s, [], 180);
  assert.equal(over.s.game.run('G.state'), 'play');
  assert.equal(over.s.game.run("G.checkpoint===null&&G.player.hp===G.player.maxhp&&cx(G.player)===40&&hasCollectible('armor-body')"), true);
  log('GameOver/Continue reloads the stage from the start and keeps earned equipment');
}

module.exports = { crossingAt, windDriver, mainRoute, section, passed, roostRoute, kiteRoute, wellRoute, shaftClimb, attempt, kickPolicy, phaseOf, deckCycle, OVERHANG, runChecks };

if (require.main === module) {
  const d = mainRoute({ isolateEnemies: process.argv.includes('--isolate') });
  console.log('Wind main route', d.state(), 'actions', d.actions.length);
}
