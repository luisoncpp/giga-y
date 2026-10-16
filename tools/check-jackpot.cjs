'use strict';
// Jackpot Orbit checks: authored map and records (structure beyond tools/check-stages.cjs; `--structure` stops there), then, through the real
// runtime and real input (routes in tools/jackpot-route.cjs): the wheel, card and bulb clock contract, the lessons (dish, ball trough, bumper
// B0, card shelf, lounge shelf), the whole route with and without enemies up to the shutter and the arena entry, every secret in and out
// (positioned fixtures for the coin chute, the suite lift and the crown), negative skip and rush checks, recovery and every checkpoint retry.
// Structure follows docs/plans/campaign-redesign/stages/09-jackpot-orbit-redesign.md (Terrain rectangles, Markers and permanents, Checkpoints
// door and arena, Secrets, Skip analysis and planned negative checks, Hazard and platform records).
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');

const game = createGame();
game.run("G.progress=defaultProgress();G.lives=3;G.checkpoint=null;startStage('gravity');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';G.player.inv=0;");

// JSON round trip: the harness returns objects from the game's VM realm, which deepStrictEqual rejects (different prototypes).
const map = JSON.parse(JSON.stringify(game.run(`(() => {const L=G.level;return {w:L.w,h:L.h,bossRoomY:L.bossRoomY,bossRoomX:L.bossRoomX,door:L.door,start:L.start,
  checkpoints:L.checkpoints.map(cp=>[Math.round((cp.x-8)/16),Math.round((cp.y-16)/16)]).sort((a,b)=>a[0]-b[0]),
  spawns:L.spawns.map(sp=>[sp.k,Math.round((sp.x-8)/16),Math.round((sp.y-16)/16)]),
  permanents:L.permanents.map(p=>({id:p.id,col:p.col,floorRow:p.floorRow,clueRect:p.clueRect})),
  fakeWalls:L.fakeWalls.length,
  tiles:Array.from({length:L.h},(_,y)=>Array.from({length:L.w},(_,x)=>tileAt2(L,x,y)))}})()`)));
const T = { empty: 0, solid: 1, alt: 2, spike: 3 };
const tileOf = (x, y) => map.tiles[y][x];
const solid = (x, y) => [T.solid, T.alt].includes(tileOf(x, y));

// Dimensions, start, door and arena (the door sits in rows 22-24 of col 304, so bossRoomY is 224 and the arena shows the map's bottom band).
assert.equal(map.w, 320, 'map is 320 tiles wide');
assert.equal(map.h, 28, 'map is 28 rows high');
assert.deepEqual(map.start, { x: 40, y: 112 }, 'start at col 2, feet on row 7 (the top deck)');
assert.equal(map.door.col, 304, 'door column');
assert.deepEqual([map.door.top, map.door.bot], [22, 24], 'door rows 22-24');
assert.equal(map.bossRoomY, 224, 'arena band at the bottom of the map');
assert.equal(map.bossRoomX, 304 * 16, 'arena column');
assert.deepEqual(map.checkpoints, [[58, 24], [70, 6], [120, 16], [178, 24]], 'checkpoints: CP3 (58,24), CP1 (70,6), CP2 (120,16), CP4 (178,24) by column');

// Permanents: both replace the registry's old coordinates; each stands on solid floor in open air, inside its sealed room.
const permanents = Object.fromEntries(map.permanents.map(p => [p.id, p]));
assert.deepEqual(Object.keys(permanents).sort(), ['heart-gravity', 'tank-ammo'], 'two permanents');
assert.deepEqual(permanents['heart-gravity'], { id: 'heart-gravity', col: 45, floorRow: 19, clueRect: [52, 7, 2, 1] }, 'heart: alcove floor, clue is the chute mouth');
assert.deepEqual(permanents['tank-ammo'], { id: 'tank-ammo', col: 281, floorRow: 19, clueRect: [276, 19, 2, 1] }, 'tank: suite floor, clue is the vault hatch');
for (const p of Object.values(permanents)) {
  assert.ok(solid(p.col, p.floorRow), `${p.id} stands on solid row ${p.floorRow}`);
  assert.equal(tileOf(p.col, p.floorRow - 1), T.empty, `${p.id} is in air`);
}
assert.equal(map.fakeWalls, 2, 'crown room and high-roller suite sit behind fake walls');

// Markers: twelve enemies (three Walkers, two Drones, three Turrets on perches, two Lancers, Roller, Hopper); every marker stands in air and grounded
// ones have support; every enemy at least 176 px (11 columns) from a checkpoint on its own floor.
const count = k => map.spawns.filter(([c]) => c === k).length;
assert.deepEqual(['w', 'f', 't', 'l', 'r', 'h'].map(count), [3, 2, 3, 2, 1, 1], 'enemy marker counts');
assert.deepEqual(['e', 'E', 'p', 'P', 'L'].map(count), [2, 2, 3, 1, 1], 'supply marker counts: two small health, two large health, three small energy, one large energy, one Extra Life');
for (const [k, col, row] of map.spawns) {
  if (k === 'B') continue;
  assert.equal(tileOf(col, row), T.empty, `marker ${k} at ${col},${row} is air`);
  if ('wtlrh'.includes(k)) assert.ok(solid(col, row + 1), `grounded marker ${k} at ${col},${row} has support`);
}
for (const [k, col, row] of map.spawns.filter(([c]) => 'wtlrhf'.includes(c))) {
  for (const [cc, cr] of map.checkpoints) if (cr === row) assert.ok(Math.abs(col - cc) >= 11, `enemy ${k} at ${col},${row} is at least 176 px from the checkpoint at ${cc},${cr}`);
}
for (const [col, row] of [[34, 6], [98, 24], [104, 6]]) {
  assert.ok(solid(col, row) && !solid(col - 1, row) && !solid(col + 1, row), `turret perch ${col},${row} is a one-tile perch`);
}

// Records: fourteen wheels (twelve timed with their delays, three always-on in the vault), one low-gravity bay, nine pulse records, three bumpers.
const gimmicks = JSON.parse(JSON.stringify(game.run(`G.level.gimmicks.map(g=>({id:g.id,kind:g.kind,skin:g.skin,hub:g.hub,r:g.r,pull:g.pull,grav:g.grav,delay:g.delay,always:g.always,rect:g.rect,gravity:g.gravity,maxFall:g.maxFall,period:g.period,
  cells:g.cells&&g.cells.map(c=>({rect:c.rect,windows:c.windows}))}))`)));
const byId = Object.fromEntries(gimmicks.map(g => [g.id, g]));
const WHEELS = { dish: [[368, 128], 56, 0.2, 0], trough: [[760, 144], 64, 0.2, 0], p1: [[1240, 128], 56, 0.2, 0], p2: [[1400, 128], 56, 0.2, 0], p3: [[1560, 128], 56, 0.2, 90],
  lounge: [[1312, 304], 64, 0.2, 0], q1: [[1112, 416], 56, 0.2, 0], cage: [[2064, 256], 112, 0.6, 0], q2: [[2600, 416], 56, 0.2, 0], x1: [[3672, 416], 56, 0.2, 0],
  v1: [[3984, 416], 48, 0.2, 0, true], v2: [[4112, 416], 48, 0.2, 0, true], v3: [[4240, 416], 48, 0.2, 0, true], suite: [[4432, 256], 112, 0.6, 30] };
assert.equal(gimmicks.filter(g => g.kind === 'physics' && g.skin === 'wheel').length, 14, 'fourteen wheels');
for (const [n, [hub, rad, grav, delay, always]] of Object.entries(WHEELS)) {
  const g = byId['jackpot-wheel-' + n];
  assert.ok(g && g.kind === 'physics' && g.skin === 'wheel', `wheel ${n} exists`);
  assert.deepEqual([g.hub, g.r, g.pull, g.grav, g.delay || 0, !!g.always], [hub, rad, 1, grav, delay, !!always], `wheel ${n} record`);
}
const bay = byId['jackpot-lounge'];
assert.ok(bay && bay.kind === 'physics' && bay.skin === 'lowgrav', 'low-gravity bay');
assert.deepEqual([bay.rect, bay.gravity, bay.maxFall], [[896, 160, 928, 112], 0.5, 3], 'bay rect (cols 56-113, rows 10-16), half gravity, fall capped at 3');
const PULSES = { 'cards-lesson': ['card', 120, [[38, 5]], [[0, 80]]], 'cards-trench-a': ['card', 180, [[60, 7], [61, 7]], [[0, 100]]], 'cards-trench-b': ['card', 180, [[64, 7], [65, 7]], [[50, 150]]],
  'cards-count-a': ['card', 180, [[86, 25], [87, 25]], [[0, 100]]], 'cards-count-b': ['card', 180, [[90, 25], [91, 25]], [[50, 150]]], 'cards-q2': ['card', 180, [[161, 24], [162, 24], [163, 24]], [[0, 90]]],
  'bulbs-a': ['bulb', 180, [[212, 25], [213, 25]], [[0, 100]]], 'bulbs-b': ['bulb', 180, [[216, 25], [217, 25]], [[40, 140]]], 'bulbs-c': ['bulb', 180, [[220, 25], [221, 25]], [[80, 180]]] };
assert.equal(gimmicks.filter(g => g.kind === 'pulse').length, 9, 'nine pulse records');
for (const [n, [skin, period, cells, windows]] of Object.entries(PULSES)) {
  const g = byId['jackpot-' + n];
  assert.ok(g && g.kind === 'pulse' && g.skin === skin && g.period === period, `pulse ${n} record`);
  assert.deepEqual(g.cells.map(c => [c.rect[0], c.rect[1]]), cells, `pulse ${n} cells`);
  for (const c of g.cells) {
    assert.deepEqual(c.windows, windows, `pulse ${n} window`);
    assert.equal(tileOf(c.rect[0], c.rect[1]), T.empty, `pulse ${n} cell ${c.rect[0]},${c.rect[1]} is air before it turns on`);
  }
}
const BUMPERS = { dock: [[128, 96, 32, 16], [[8, 6], [9, 6]]], hull: [[2928, 400, 32, 16], [[183, 25], [184, 25]]], walkway: [[2992, 288, 32, 16], [[187, 18], [188, 18]]] };
assert.equal(gimmicks.filter(g => g.kind === 'bounce').length, 3, 'three bumpers');
for (const [n, [rect, cells]] of Object.entries(BUMPERS)) {
  const g = byId['jackpot-bumper-' + n];
  assert.ok(g && g.kind === 'bounce' && g.skin === 'bumper', `bumper ${n}`);
  assert.deepEqual(g.rect, rect, `bumper ${n} rect`);
  for (const [x, y] of cells) assert.ok(solid(x, y), `bumper ${n} cell ${x},${y} is solid`);
}
assert.equal(gimmicks.length, 27, 'fourteen wheels, one bay, nine pulse records and three bumpers');
assert.equal(gimmicks.filter(g => ['platform', 'conveyor', 'crusher', 'force', 'strike', 'collapse', 'tremor', 'thorn', 'fan'].includes(g.kind)).length, 0, 'no unrelated hazard kinds');

// Lethal beds (spikes are the only lethal surface besides the open void) and the sealed rooms.
const beds = [[76, 8, 3], [86, 8, 3], [96, 8, 3], [64, 18, 5], [68, 26, 3], [84, 26, 10], [160, 25, 5], [228, 26, 3], [248, 26, 2], [256, 26, 2], [264, 26, 2]];
for (const [col, row, w] of beds) for (let x = col; x < col + w; x++) assert.equal(tileOf(x, row), T.spike, `spike bed at ${x},${row}`);
for (let y = 7; y <= 24; y++) for (const x of [52, 53]) assert.equal(tileOf(x, y), T.empty, `coin chute cell ${x},${y} is open and has no spikes`);
for (let y = 16; y <= 18; y++) for (let x = 44; x <= 51; x++) assert.equal(tileOf(x, y), T.empty, `chute alcove cell ${x},${y}`);
for (let x = 43; x <= 51; x++) { assert.ok(solid(x, 15), `alcove roof at ${x},15`); assert.ok(solid(x, 19), `alcove floor at ${x},19`); }
for (let y = 15; y <= 19; y++) assert.ok(solid(43, y), `alcove west end at 43,${y}`);
for (const [x, y] of [[276, 19], [277, 19]]) assert.equal(tileOf(x, y), T.empty, `vault hatch cell ${x},${y}`);
for (let y = 6; y <= 8; y++) for (let x = 177; x <= 185; x++) assert.equal(tileOf(x, y), T.empty, `crown room and mouth cell ${x},${y}`);
assert.ok(solid(182, 5) && solid(185, 9) && solid(177, 9) && solid(176, 7), 'the sign closes the crown room except at its mouth');

console.log('Jackpot Orbit structure checks passed: 320x28 map, start, bottom-band arena, four checkpoints, twelve enemies on perches and floors, two permanents, fourteen wheels, the low-gravity bay, nine pulse records, three bumpers, spike beds and sealed rooms.');
if (process.argv.includes('--structure')) process.exit(0);

// Everything below drives the real runtime (tools/jackpot-route.cjs): the clock contract, the lessons, the whole stage with and without enemies,
// every secret in and out, negatives, recovery and checkpoint retries.
const { advance, startFresh } = require('./stage-harness.cjs');
const r = require('./jackpot-route.cjs');
const { attempt, kickPolicy, dashJump, walkJump, reached, edgeRunner, atPhase, atAge, noWheel, noBumper, noLowGrav, withoutCards, passed, place, wheelId, gone, jackpotDriver } = r;
const hasHeart = 'hasCollectible("heart-gravity")', hasTank = 'hasCollectible("tank-ammo")';
// Real hops without wall kicks: press jump on the ground, hold it while rising, never press it again in the air.
const hopper = dir => { let last = false; return p => { const j = p.ground ? !last : p.vy < 0; last = j; return [dir, ...(j ? ['jump'] : [])]; }; };
// Hop until Giga first stands on the rim (feet at or above `rim`), then walk on to `standX` and stand there (outside the wheel's circle).
const hopOut = (dir, rim, standX) => { const h = hopper(dir); let out = false; return p => { if (p.ground && p.feet <= rim) out = true; if (!out) return h(p); return (dir === 'right' ? p.x < standX : p.x > standX) ? [dir] : []; }; };

// ---- Clock contract: wheels (grace 60 + delay, warning 45, active 75, rest 60), always-on wheels, cards and bulbs ----
{
  const s = startFresh('gravity', { isolateEnemies: true }), g = s.game;
  const snap = () => g.run(`(()=>{const L=G.level,f=id=>L.gimmicks.find(q=>q.id===id),on=id=>f(id).cells.map(c=>!!c.active);return {age:L.playAge,dish:f('jackpot-wheel-dish').state,p3:f('jackpot-wheel-p3').state,
    v1:f('jackpot-wheel-v1').state,suite:f('jackpot-wheel-suite').state,lesson:on('jackpot-cards-lesson'),ca:on('jackpot-cards-trench-a'),cb:on('jackpot-cards-trench-b'),
    ta:on('jackpot-cards-count-a'),tb:on('jackpot-cards-count-b'),q2:on('jackpot-cards-q2'),ba:on('jackpot-bulbs-a'),bb:on('jackpot-bulbs-b'),bc:on('jackpot-bulbs-c')};})()`);
  const wheelAt = (age, delay) => { const t = age - 60 - delay; if (t < 0) return 'grace'; const p = t % 180; return p < 45 ? 'warning' : p < 120 ? 'active' : 'off'; };
  const cellAt = (age, period, [a, b]) => { const t = age - 60; if (t < 0) return false; const p = t % period; return p >= a && p < b; };
  const states = new Set();
  let ticks = 0;
  for (let age = 0; age < 60 + 90 + 360 + 5 && ticks < 1200; ticks++) {
    advance(s, [], 1);
    const v = snap(); age = v.age;
    if (age < 1) continue;
    assert.equal(v.dish, wheelAt(age, 0), `dish wheel at world age ${age}`);
    assert.equal(v.p3, wheelAt(age, 90), `pocket P3 wheel (delay 90) at world age ${age}`);
    assert.equal(v.suite, wheelAt(age, 30), `suite wheel (delay 30) at world age ${age}`);
    if (age >= 60) assert.equal(v.v1, 'active', `vault wheel is always on at world age ${age}`);
    states.add(v.dish);
    const cells = [[v.lesson, 120, [0, 80]], [v.ca, 180, [0, 100]], [v.cb, 180, [50, 150]], [v.ta, 180, [0, 100]], [v.tb, 180, [50, 150]], [v.q2, 180, [0, 90]], [v.ba, 180, [0, 100]], [v.bb, 180, [40, 140]], [v.bc, 180, [80, 180]]];
    for (const [actual, period, win] of cells) for (const on of actual) assert.equal(on, cellAt(age, period, win), `pulse cell with window ${win} at world age ${age}`);
  }
  assert.deepEqual([...states].sort(), ['active', 'grace', 'off', 'warning'], 'the dish wheel went through grace, warning, active and off');
  console.log('PASS Jackpot clock: timed wheels grace 60 + delay, warning 45, active 75, off 60 (dish, P3 delay 90, suite delay 30), vault wheels always active, every card and bulb pair follows its window; the Q2 cards flip face up with their wheel\'s warning');
}

// ---- Lessons: dish, ball trough, bumper B0 with the gantry, card shelf, lounge shelf ----
{
  // Dish W0 (16 px deep): Giga hops out against the pull from every clock phase tested.
  const phases = [0, 20, 40, 60, 80, 100, 120, 140, 160];
  for (const ph of phases) {
    const a = attempt(368, 128, atPhase(wheelId('dish'), ph), [[hopOut('right', 113, 424), 200]]);
    assert.equal(a.dead, false, `dish phase ${ph}: alive`);
    assert.ok(a.ground && Math.abs(a.feet - 112) <= 2 && a.x > 416, `dish phase ${ph}: hopped out onto the dock floor and walked clear of the circle ${JSON.stringify({ x: a.x, feet: a.feet })}`);
  }
  console.log(`PASS Jackpot dish: Giga hops out of the 16 px dish against the pull from ${phases.length} clock phases (warning, pulling and resting)`);

  // Ball trough W1, shipped behaviour. OPEN DESIGN QUESTION: the redesign page says a wheel that catches Giga inside the trough holds
  // her until it stops (at most 124 ticks). With the shipped pull (1.0 at r64 from a hub on the trough floor) that does not hold: the
  // pull falls to about 0.25 px/tick once she leaves the floor, so a jump taken as the wheel turns active clears the 32 px rim about
  // 18 ticks later. This check pins what the code does; if the user chooses a stronger hold, change this block with the design.
  const inTrough = p => p.feet >= 140 && p.x >= 736 && p.x <= 784;
  let n = 0, mid = null;
  const a = attempt(760, 144, atPhase(wheelId('trough'), 40), [[hopOut('right', 113, 815), 240]], { watch: p => { if (++n === 45) mid = p; return false; } });
  assert.equal(a.dead, false, 'trough: alive');
  assert.ok(mid && !inTrough(mid), 'shipped pull: Giga has jumped out of the trough 40 ticks after the wheel turns active: ' + JSON.stringify(mid));
  assert.ok(a.ground && Math.abs(a.feet - 112) <= 2 && a.x > 805, 'and she stands on the casino floor past the east rim: ' + JSON.stringify({ x: a.x, feet: a.feet }));
  console.log('PASS Jackpot trough (shipped pull): a jump taken as the trough wheel turns active clears the rim and lands on the casino floor; the redesign page\'s hold is an open question');

  // Bumper B0: a plain bounce steered east from the launch lands on the gantry; its small energy lies there. The redesign page's
  // "from 22 ticks after the launch" never reaches the gantry under the shipped physics: the ceiling clamps the apex and the drop
  // has passed the gantry's top by then. Steering from the launch, off the plinth approach at x 108, does.
  const d = r.section(100, 112);
  assert.equal(r.plinthRide(d, { steerAfter: 0 }), 32, 'a plain B0 bounce steered east from the launch lands on the gantry');
  d.go(216, d.state().x < 216 ? 'right' : 'left'); d.wait(gone('p', 13, 1), 'gantry supply', 90);
  console.log('PASS Jackpot bumper B0: a plain bounce off the dock plinth, steered east from the launch, lands on the gantry (small energy)');

  // Card lesson: the card flips face up under the shelf; card, then shelf (small health).
  const e = r.section(596, 112);
  e.waitFrom('jackpot-cards-lesson', 0, 6, 'lesson card face up');
  e.hopTo(616, 80, 'lesson card'); e.hopTo(640, 48, 'card shelf');
  e.wait(gone('e', 40, 2), 'card shelf supply', 60, ['right']);
  console.log('PASS Jackpot card lesson: floor, lesson card, card shelf (small health)');

  // Lounge shelf L1 (a one-tile slab, y208-224, x1696-1744): a low-gravity jump from the floor beside its west end lands on it (small energy).
  // The take-off is west of the slab (box right edge 1687) so the head never meets its underside; she is stopped by its face until she is above it.
  const f = r.section(1680, 272, { setup: passed(2) });
  f.hopTo(1720, 208, 'lounge shelf L1', { hold: 44 });
  f.wait(gone('p', 107, 12), 'shelf supply', 60, ['right']);
  console.log('PASS Jackpot lounge shelf: a low-gravity jump from the floor reaches L1 (small energy)');
}

// ---- Main route: the whole stage with and without ordinary enemies, then the shutter and the arena ----
{
  const geometry = r.mainRoute({ isolateEnemies: true });
  assert.equal(geometry.state().hp, 28, 'the enemy-isolated route takes no damage');
  console.log('PASS Jackpot: enemy-isolated whole route with real input, run, jump and Buster only (bumper B0 and the dish, the ball trough, the coin chute hop, card chip trench, pockets P1-P3 read from outside their circles, shaft A, the low-gravity counter, lounge trough and chip pit, shaft B, pocket Q1, card trench T, the cage lift, shaft drop and Q2, bumpers B1 and B2, the bulb chase, pocket X1 and the three vault pockets) to the shutter without damage, no kick and no dash');
  const full = r.mainRoute();
  const kills = {}; for (const k of full.s.game.run('kills')) { const nm = k.split('@')[0]; kills[nm] = (kills[nm] || 0) + 1; }
  for (const [name, need] of Object.entries({ Walker: 3, Drone: 2, Turret: 3, Lancer: 2, Roller: 1, Hopper: 1 })) assert.ok((kills[name] || 0) >= need, `every ${name} met on the route was defeated: ` + JSON.stringify(kills));
  console.log('PASS Jackpot: actual-enemy seeded 2026 baseline Buster route to the shutter, enemies defeated ' + JSON.stringify(kills) + ', no deaths; HP=' + full.s.game.run('G.player.hp'));

  // The same session continues through the door into the arena: the Beetle's fill, the retry point and a retry that meets a fresh boss.
  const s = full.s, g = s.game;
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run('G.phase'), 'boss', 'reached the boss phase');
  assert.equal(g.run('G.boss.hp===G.boss.maxhp&&G.boss.maxhp===28&&G.camy===G.level.bossRoomY&&G.camy===224'), true, 'the Beetle has 28 HP and the camera shows the arena band');
  assert.deepEqual(JSON.parse(JSON.stringify(g.run('(()=>{const R=ROOM();return {l:R.l,r:R.r,floor:R.floor,top:R.top};})()'))), { l: 4880, r: 5104, floor: 400, top: 256 }, 'ROOM() for the bottom-band arena');
  g.run('G.player.die()');
  advance(s, [], 175, { assertAlive: false });
  assert.equal(g.run('G.lives'), 2, 'the death in the arena spent a life');
  assert.equal(g.run('G.boss===null&&G.eshots.length===0&&G.phase===\'ready\'&&G.level.playAge===0'), true, 'retry clears the encounter and restarts the world clock');
  assert.equal(g.run('Math.abs(G.player.x+7-4824)<1&&Math.abs(G.player.y+26-400)<1&&G.checkpoint.x===4824&&G.checkpoint.y===400'), true, 'returns to the pre-door point (x 4824, floor 400)');
  advance(s, [], 130, { assertAlive: false });
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run("G.phase==='boss'&&G.boss.hp===G.boss.maxhp"), true, 'a fresh Beetle on the second attempt');
  console.log('PASS Jackpot arena: the shutter opens onto the bottom-band arena (ROOM l 4880, r 5104, floor 400, top 256), the Beetle fills to 28 HP, a death there returns to x 4824, y 400 with the boss cleared and the clock restarted, and the second attempt meets a fresh Beetle');
}

// ---- Secrets, each in and out with real input from a positioned fixture ----
{
  // Coin chute: slide the west wall past the alcove's opening, take the heart, kick-climb out.
  const d = r.heartRoute(), g = d.s.game;
  assert.equal(g.run(hasHeart + '&&G.player.maxhp===30'), true, 'Heart collected');
  assert.equal(g.run('G.player.hp===G.player.maxhp'), true, 'the way in costs nothing');
  r.heartExit(d);
  assert.equal(g.run('G.player.hp===G.player.maxhp'), true, 'and the way out costs nothing');
  const rel = createGame({ storage: Object.fromEntries(g.store) });
  assert.equal(rel.run('loadGame()'), true); rel.run("startStage('gravity')");
  assert.equal(rel.run(hasHeart + "&&!G.ents.some(e=>e.permanent&&e.id==='heart-gravity')"), true, 'saved revisit: the capsule is gone');
  console.log('PASS Jackpot heart: coin chute - walk off the lip holding toward the west wall, slide past the alcove opening onto its floor, Heart, kick-climb the 2-wide chute back to the casino floor; saved revisit');
}
{
  // High-roller suite: the cage's lift again, hidden under the notch; the wheel is read from its rattle.
  const d = r.tankRoute(), g = d.s.game;
  assert.equal(g.run(hasTank), true, 'ammo tank collected');
  assert.equal(g.run('G.player.hp'), 28);
  r.tankExit(d);
  assert.equal(g.run('G.player.hp'), 28);
  const rel = createGame({ storage: Object.fromEntries(g.store) });
  assert.equal(rel.run('loadGame()'), true); rel.run("startStage('gravity')");
  assert.equal(rel.run(hasTank + "&&!G.ents.some(e=>e.permanent&&e.id==='tank-ammo')"), true, 'saved revisit: the tank is gone');
  console.log('PASS Jackpot tank: high-roller suite - a held jump under the vault notch while the suite wheel spins is lifted through, the ammo tank, back out through the notch when the wheel rests; saved revisit');
}
{
  // Marquee crown: held bounce on B2, steered west, Extra Life, out east.
  const d = r.crownRoute(), g = d.s.game;
  assert.equal(g.run('G.lives'), 4, 'Extra Life');
  r.crownExit(d);
  assert.equal(g.run('G.player.hp'), 28);
  console.log('PASS Jackpot crown: a held jump onto walkway bumper B2 bounces 157.5 px, steering west 32 ticks after the hop enters the sign\'s mouth, Extra Life, out of the mouth to the walkway or hull');
}

// ---- Negatives: no skip, no rush, no shortcut ----
{
  // Trench T: without the cards every approach dies.
  const noT = withoutCards('jackpot-cards-count-a', 'jackpot-cards-count-b');
  for (const x of [1280, 1338]) for (const [label, script] of [['walking', [[['right'], 240]]], ['a walking jump', walkJump('right')], ['a dash jump', dashJump('right')], ['kicks', [[kickPolicy(1), 300]]]]) {
    assert.equal(attempt(x, 400, noT, script).dead, true, `trench T without cards: ${label} from ${x} dies`);
  }
  // Q2: without the cards every crossing dies, under every wheel phase; with the cards, a take-off at phase 60 (the wheel pulls from 45) does not cross, phase 2 does.
  const noQ2 = withoutCards('jackpot-cards-q2');
  for (const ph of [0, 60, 130]) for (const [label, script] of [['a walking jump', walkJump('right', 24, 120)], ['a dash jump', dashJump('right')], ['kicks', [[kickPolicy(1), 300]]]]) {
    assert.equal(attempt(2551, 400, noQ2 + atPhase(wheelId('q2'), ph), script).dead, true, `Q2 without cards: ${label} at wheel phase ${ph} dies`);
  }
  assert.equal(attempt(2500, 400, noQ2, dashJump('right')).dead, true, 'Q2 without cards: a dash jump with a run-up dies');
  // With the cards: a take-off at the lip (cx 2553) at wheel phase 0-36 crosses (the page's window; measured 0-40), from phase 44 the wheel drags her into the bed.
  for (const ph of [0, 12, 24, 36]) {
    const a = attempt(r.Q2.lip, 400, atPhase(wheelId('q2'), ph), [[r.q2Policy(), 160]]);
    assert.ok(!a.dead && reached(a, 400, 2640), `Q2: a take-off at wheel phase ${ph} crosses: ` + JSON.stringify(a.landings));
  }
  for (const ph of [44, 60, 76]) {
    const a = attempt(r.Q2.lip, 400, atPhase(wheelId('q2'), ph), [[r.q2Policy(), 160]]);
    assert.ok(!reached(a, 400, 2640), `Q2: a take-off at wheel phase ${ph} does not cross (the wheel drags her into the bed): ` + JSON.stringify(a.landings));
  }
  // Marquee bulbs: with the bulbs off every approach to the void dies.
  const noBulbs = withoutCards('jackpot-bulbs-a', 'jackpot-bulbs-b', 'jackpot-bulbs-c');
  for (const [label, script] of [['walking', [[['right'], 120]]], ['a walking jump', walkJump('right')], ['a dash jump', dashJump('right')], ['kicks', [[kickPolicy(1), 300]]], ['an edge runner', [[edgeRunner(), 200]]]]) {
    assert.equal(attempt(3356, 400, noBulbs, script).dead, true, `marquee void without bulbs: ${label} dies`);
  }
  const bulbsLate = attempt(3356, 400, atPhase('jackpot-bulbs-a', 100), [[edgeRunner({ hold: 24 }), 200]]);
  assert.equal(bulbsLate.dead, true, 'marquee void: a hop at the end of pair A\'s window (A off, B and C not yet in reach) dies');
  console.log('PASS Jackpot negatives (cards and bulbs): trench T, Q2 and the marquee void kill every approach without their cards and bulbs; a Q2 take-off at wheel phase 44 or later does not cross while ones at phase 0-36 do');

  // Cage: no wheel, no lift; a tap jump or a jump in the off window does nothing.
  for (const x of [2050, 2064, 2078]) {
    const a = attempt(x, 400, noWheel('cage'), [[['jump'], 40], [[], 100]]);
    assert.ok(a.minFeet > 340 && !reached(a, 304), `cage without its wheel: a held jump at ${x} stays under the ceiling (lowest feet ${a.minFeet})`);
  }
  const tap = attempt(2064, 400, atPhase(wheelId('cage'), 50), [[['jump'], 1], [[], 160]]);
  assert.ok(tap.minFeet > 385 && !reached(tap, 304), `cage: a tap jump under the hatch while it spins does nothing (lowest feet ${tap.minFeet})`);
  const off = attempt(2064, 400, atPhase(wheelId('cage'), 130), [[['jump'], 40], [[], 60]]);
  assert.ok(off.minFeet > 340 && !reached(off, 304), `cage: a held jump while the wheel rests does nothing (lowest feet ${off.minFeet})`);
  // Suite: the same three, and the notch cannot be climbed.
  for (const x of [4420, 4432, 4444]) {
    const a = attempt(x, 400, noWheel('suite') + passed(4), [[['jump'], 40], [[], 100]]);
    assert.ok(a.minFeet > 340 && !reached(a, 304), `suite without its wheel: a held jump at ${x} never enters (lowest feet ${a.minFeet})`);
  }
  const sTap = attempt(4432, 400, atPhase(wheelId('suite'), 55) + passed(4), [[['jump'], 1], [[], 160]]);
  assert.ok(sTap.minFeet > 385 && !reached(sTap, 304), `suite: a tap jump under the notch while it spins does nothing (lowest feet ${sTap.minFeet})`);
  const sOff = attempt(4432, 400, atPhase(wheelId('suite'), 135) + passed(4), [[['jump'], 40], [[], 60]]);
  assert.ok(sOff.minFeet > 340 && !reached(sOff, 304), `suite: a held jump while the wheel rests does not enter (lowest feet ${sOff.minFeet})`);
  for (const [label, script] of [['a dash jump', dashJump('right')], ['kicks', [[kickPolicy(1), 300]]]]) {
    const a = attempt(4400, 400, noWheel('suite') + passed(4), script);
    assert.ok(a.minFeet > 340 && !reached(a, 304), `suite without its wheel: ${label} never enters (lowest feet ${a.minFeet})`);
  }
  console.log('PASS Jackpot negatives (ceiling wheels): without the cage or suite wheel a held jump stays under the ceiling (2.5 px short), a tap jump while it spins does nothing, and neither does a held jump while it rests; dash jumps and kicks never enter the suite');

  // Bumper B1: without it the walkway is unreachable from the hull.
  for (const x of [2900, 3000, 3030]) for (const [label, script] of [['walking', [[['right'], 200]]], ['a walking jump', walkJump('right')], ['a dash jump', dashJump('right')], ['kicks', [[kickPolicy(1), 400]]]]) {
    const a = attempt(x, 400, noBumper('hull') + passed(4), script);
    assert.ok(!reached(a, 304, 2976, 3216) && a.minFeet > 320 && a.maxX <= 3041, `without B1 ${label} from ${x} never reaches the walkway (lowest feet ${a.minFeet}, furthest x ${a.maxX})`);
  }
  console.log('PASS Jackpot negatives (B1): without bumper B1 no walk, jump, dash jump or kick climb from the hull reaches the walkway; the post closes the hull');

  // Timed pockets: standing near the lip while the wheel pulls drags Giga in; walking away escapes; a jump while it pulls dies; the same jump during the rest crosses.
  const p1 = atPhase(wheelId('p1'), 60);
  for (const x of [1197, 1205, 1212]) assert.equal(attempt(x, 112, p1, [[[], 200]]).dead, true, `P1: standing at ${x} (inside the circle, within a tile and a half of the lip) while it pulls is dragged into the spikes`);
  assert.equal(attempt(1165, 112, p1, [[[], 160]]).dead, false, 'P1: standing outside the circle is safe');
  { const a = attempt(1205, 112, p1, [[['left'], 100]]); assert.ok(!a.dead && a.x < 1185, 'P1: walking away from the lip while it pulls always escapes: ' + a.x); }
  // A jump from 1-2 tiles back is pulled into the spikes; a jump from the lip itself (x 1212+) is hauled east over the gap instead.
  for (const x of [1196, 1200, 1208]) assert.equal(attempt(x, 112, p1, walkJump('right', 24, 60)).dead, true, `P1: a walking jump from ${x} while it pulls dies`);
  for (const x of [1212, 1219]) { const a = attempt(x, 112, p1, walkJump('right', 24, 60)); assert.ok(!a.dead && reached(a, 112, 1248), `P1: a walking jump from the lip at ${x} while it pulls crosses (${a.dead ? 'dead' : 'landed'})`); }
  assert.equal(attempt(1190, 112, p1, dashJump('right')).dead, true, 'P1: a dash jump while it pulls dies');
  { const a = attempt(1219, 112, atPhase(wheelId('p1'), 125), walkJump('right', 24, 24)); assert.ok(!a.dead && reached(a, 112, 1264), 'P1: the same jump during the rest crosses'); }
  assert.equal(attempt(1075, 400, atPhase(wheelId('q1'), 60), [[[], 160]]).dead, true, 'Q1: standing near the lip while it pulls is dragged in');
  console.log('PASS Jackpot negatives (timed pockets): a Giga standing near a pocket lip while its wheel pulls is dragged into the spikes, walking away escapes, a walking or dash jump while it pulls dies and the same jump during the rest crosses');

  // Vault pockets (always on): a jump from within 24 px of the lip clears, from 30 px or more is dragged in.
  // The runtime cut lies between 32 and 36 px (the redesign page estimated 30); the 33-35 px band is not asserted.
  for (const d of [4, 12, 20, 24]) { const a = attempt(3968 - d, 400, atAge(300), walkJump('right', 24, 24)); assert.ok(!a.dead && reached(a, 400, 4000), `V1: a walking jump taken ${d} px from the lip clears it`); }
  for (const d of [36, 40, 48]) assert.equal(attempt(3968 - d, 400, atAge(300), walkJump('right', 24, 60)).dead, true, `V1: a walking jump taken ${d} px from the lip is dragged into the spikes`);
  console.log('PASS Jackpot negatives (vault): always-on pocket V1 is cleared by a jump taken within 24 px of its lip and swallows one taken from 36 px or more');

  // Low gravity: the 80 px chip pit needs the floaty jump, the 64 px counter cannot be climbed with a plain jump.
  assert.equal(attempt(1101, 272, noLowGrav() + passed(2), walkJump('left', 44, 120)).dead, true, 'chip pit: a normal-gravity walking jump falls into the spikes');
  { const a = attempt(1101, 272, passed(2), walkJump('left', 44, 60)); assert.ok(!a.dead && reached(a, 272, 960, 1024), 'chip pit: the low-gravity walking jump clears it'); }
  { const a = attempt(1550, 272, noLowGrav() + passed(2), walkJump('left', 44, 120)); assert.ok(!reached(a, 208), 'bar counter: a normal-gravity jump cannot land on its 64 px top'); }
  console.log('PASS Jackpot negatives (low gravity): the chip pit kills a normal-gravity jump and is cleared by the low-gravity one; the counter is out of reach of a normal jump');

  // Crown: plain bounces never enter with any steering; the held bounce enters only in its steering window.
  const watch = p => p.x < 2976 && p.feet <= 150;
  const crown = (held, steerAt) => attempt(2982, 304, passed(4), [[(p, t) => { const b = [t >= steerAt ? 'left' : 'right']; if (held || t < 8) b.push('jump'); return b; }, 200]], { watch });
  for (let steerAt = 0; steerAt <= 96; steerAt += 8) assert.equal(crown(false, steerAt).watched, false, `a plain B2 bounce steered west from tick ${steerAt} never enters the crown`);
  assert.equal(crown(false, 999).watched, false, 'a plain B2 bounce with no steering never enters');
  for (const steerAt of [28, 32, 36]) assert.equal(crown(true, steerAt).watched, true, `the held B2 bounce steered west from tick ${steerAt} enters the crown`);
  for (const steerAt of [0, 8, 20, 24, 40, 56, 84, 999]) assert.equal(crown(true, steerAt).watched, false, `the held B2 bounce steered west from tick ${steerAt} (too early or too late) does not enter`);
  console.log('PASS Jackpot negatives (crown): plain B2 bounces never enter whatever the steering; the held bounce enters when steered west 28-36 ticks after the hop and not at once or 40+ ticks later');

  // Coin chute: a straight drop lands on the chute floor; walking in without steering does too; the chute has no other exit.
  { const a = attempt(841, 112, '', [[[], 240]]); assert.ok(a.landings.length && Math.abs(a.landings.at(-1).feet - 400) <= 2 && !a.dead, 'a straight fall into the chute lands on its floor'); }
  { const a = attempt(836, 112, '', [[['right'], 60], [[], 200]]); assert.ok(!a.dead && Math.abs(a.feet - 400) <= 2 && a.x > 832, 'walking in without steering lands on the chute floor, not in the alcove: ' + JSON.stringify({ x: a.x, feet: a.feet })); }
  { const a = attempt(848, 400, '', [[['left'], 90], [['right'], 90]]); assert.ok(a.minX >= 832 && a.maxX <= 864 && Math.abs(a.feet - 400) <= 2, `the chute floor has no other exit: x ${a.minX}..${a.maxX}`); }
  console.log('PASS Jackpot negatives (chute): a straight drop or an unsteered walk lands on the chute floor, and the chute\'s floor has no exit but up');
}

// ---- Recovery ----
{
  // A late cage jump is lifted part way and drops back onto the Counting Room floor unharmed; a late suite jump likewise.
  for (const [x, wheel, cp] of [[2064, 'cage', ''], [4432, 'suite', passed(4)]]) {
    const a = attempt(x, 400, atPhase(wheelId(wheel), 100) + cp, [[['jump'], 40], [[], 260]]);
    assert.ok(!a.dead && a.ground && Math.abs(a.feet - 400) <= 2 && a.minHp === 28, `${wheel}: a jump 100 ticks into the cycle drops back to the floor unharmed`);
  }
  console.log('PASS Jackpot recovery: a late cage or suite jump is lifted part way and drops back onto the floor unharmed');

  // A fall from the chip trench (both card pairs resting) costs a 32 px climb, not health.
  const d = r.section(921, 112), g = d.s.game;
  d.waitFrom('jackpot-cards-trench-a', 152, 8, 'both card pairs resting');
  d.go(940);
  d.wait('G.player.onGround&&G.player.y+26===144', 'trench floor', 80, []);
  d.hopAny('left', [112], 'out of the chip trench');
  assert.equal(g.run('G.player.hp'), 28, 'the fall costs no health');
  assert.ok(d.state().x < 928, 'and she climbs out of the west wall');
  console.log('PASS Jackpot recovery: a fall into the chip trench while both card pairs rest costs no health; she hops out of the 32 px wall');
}

// ---- Every checkpoint retry: one life, the clock and every wheel, card and bulb restarted, the next hazard crossed with real input ----
{
  const timedWheels = "G.level.gimmicks.filter(q=>q.kind==='physics'&&q.skin==='wheel'&&!q.always)";
  const die = (s, buttons, limit) => { for (let i = 0; i < limit && s.game.run("G.player.state!=='dead'"); i++) advance(s, typeof buttons === 'function' ? buttons(i) : buttons, 1, { assertAlive: false }); assert.equal(s.game.run('G.player.state'), 'dead', 'Giga dies'); };
  // The retry itself: one life spent, back at the checkpoint, the world clock reset (every timed wheel, card and bulb in its grace, no pulse cell up), play resumes at full health.
  const afterDeath = (s, label, expectCol) => {
    const g = s.game;
    advance(s, [], 175, { assertAlive: false });
    assert.equal(g.run('G.lives'), 2, label + ': one life spent');
    assert.equal(g.run(`Math.round((G.checkpoint.x-8)/16)===${expectCol}&&Math.abs(G.player.x+7-G.checkpoint.x)<1&&Math.abs(G.player.y+26-G.checkpoint.y)<1`), true, label + ': respawns at checkpoint ' + expectCol);
    assert.equal(g.run("G.phase==='ready'&&G.level.playAge===0"), true, label + ': world clock reset');
    assert.equal(g.run(timedWheels + ".every(q=>worldGimmickState(q,G.level.playAge)==='grace')"), true, label + ': every timed wheel restarts in its grace');
    assert.equal(g.run("G.level.gimmicks.filter(q=>q.kind==='pulse').every(q=>worldGimmickState(q,G.level.playAge)==='grace'&&q.cells.every(c=>!c.active&&tileAt2(G.level,c.rect[0],c.rect[1])===T_EMPTY))"), true, label + ': every card and bulb restarts down');
    advance(s, [], 130, { assertAlive: false });
    assert.equal(g.run("G.phase==='play'&&G.player.state==='normal'&&G.player.hp===G.player.maxhp"), true, label + ': play resumes at full health');
    return s;
  };
  const fresh = (cps, x, feet) => { const s = startFresh('gravity', { isolateEnemies: true }); advance(s, [], 180); s.game.run(passed(cps) + place(x, feet)); return s; };

  // CP1: Giga stands one tile from P1's lip and the wheel drags her in; from the checkpoint the whole pocket is crossed the way the route does it.
  {
    const s = fresh(1, 1200, 112);
    die(s, [], 500);
    afterDeath(s, 'P1 dragged in', 70);
    const d = jackpotDriver(s, false);
    d.crossGap('p1', { gap: [1216, 1264], feet: 112, land: 1276, label: 'pocket P1 after the retry' });
    d.go(1330);
  }
  // CP2: Giga walks into the 80 px chip pit instead of hopping; from the checkpoint the low-gravity counter hop still works.
  {
    const s = fresh(2, 1101, 272);
    die(s, ['left'], 300);
    afterDeath(s, 'chip pit', 120);
    const d = jackpotDriver(s, false);
    d.go(1548, 'left'); d.hopTo(1504, 208, 'bar counter after the retry', { hold: 44 });
  }
  // CP3: Giga walks into trench T (the cards only help whoever hops); from the checkpoint pocket Q1 is crossed.
  {
    const s = fresh(3, 1338, 400);
    die(s, ['right'], 400);
    afterDeath(s, 'trench T', 58);
    const d = jackpotDriver(s, false);
    d.crossGap('q1', { gap: [1088, 1136], feet: 400, land: 1148, label: 'pocket Q1 after the retry' });
  }
  // CP4: Giga walks off the hull into the void; from the checkpoint bumper B1 lifts her onto the walkway.
  {
    const s = fresh(4, 3356, 400);
    die(s, ['right'], 300);
    afterDeath(s, 'marquee void', 178);
    const d = jackpotDriver(s, false);
    d.go(2900); d.wait('G.player.onGround&&G.player.y+26===304', 'bumper B1 onto the walkway after the retry', 200, ['right']);
  }
  console.log('PASS Jackpot: every checkpoint retry (P1 dragged in, the chip pit, trench T, the marquee void, the boss door) respawns at its checkpoint with the clock reset, every timed wheel, card and bulb restarted, and the next hazard (pocket P1, the counter hop, pocket Q1, bumper B1) is crossed with real input');
}

console.log('Jackpot Orbit checks passed.');
