'use strict';
// Jackpot Orbit checks: authored map, markers, hazard records and checkpoint structure, then the runtime contracts that need no scripted route (`--structure` stops after the structure).
// Structure follows docs/plans/campaign-redesign/stages/09-jackpot-orbit-redesign.md.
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
const beds = [[76, 8, 3], [86, 8, 3], [96, 8, 3], [64, 18, 5], [68, 26, 3], [84, 26, 10], [160, 26, 5], [228, 26, 3], [248, 26, 2], [256, 26, 2], [264, 26, 2]];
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

// Everything below drives the real runtime: the clock contract, then the checks that need no scripted route.
const { advance, startFresh } = require('./stage-harness.cjs');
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
