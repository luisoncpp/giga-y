'use strict';
// Tidal Aqueduct checks: authored map and records (structure), water physics contracts, geyser/gate/raft timing, Tidal Manta
// behaviour over the real runtime, then real-input routes (tools/water-route.cjs): the whole stage with and without enemies through
// the door, boss and Tidal Burst reward, every secret in and out, negative skip checks, recovery and checkpoint retries.
// Structure follows docs/plans/campaign-redesign/stages/07-tidal-aqueduct-redesign.md.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { advance, startFresh } = require('./stage-harness.cjs');
const r = require('./water-route.cjs');

const game = createGame({ botTuning: true }); // boss values as authored; Giga's damage scale is checked in check-upgrades.cjs
const data = game.run(`(() => {const d=LEVEL_DATA.water;const rows=Array.from({length:28},()=> '');
  for(const c of d.chunks){for(let y=0;y<28;y++)rows[y]+=c[y];}
  return {rows,def:d,chunks:d.chunks.length,chunkShape:d.chunks.every(c=>c.length===28&&c.every(x=>x.length===16))}})()`);
const rows = data.rows;
const at = (col, row) => rows[row][col];
const solid = ch => ch === '#' || ch === '=';
assert.equal(data.chunks, 20); assert.equal(data.chunkShape, true, 'twenty 16x28 chunks');
assert.equal(rows[0].length, 320);
assert.equal(at(2, 10), '@'); assert.equal(at(315, 24), 'B');
assert.equal(data.def.bossRoomY, 224, 'arena at the bottom of the map');
for (const row of [22, 23, 24]) assert.equal(at(304, row), 'D', 'boss shutter rows 22-24');
assert.equal(rows.join('').split('D').length - 1, 3); assert.equal(rows.join('').split('@').length - 1, 1); assert.equal(rows.join('').split('B').length - 1, 1);
assert.equal(data.def.gates, undefined, 'no weapon gates'); assert.equal(data.def.controls, undefined, 'no weapon controls');
for (let y = 0; y < 14; y++) assert.equal(rows[y].slice(304, 320), '#'.repeat(16), 'rows 0-13 over the arena stay solid');

game.run("G.progress=defaultProgress();G.lives=3;startStage('water');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';G.player.inv=0;");
const level = JSON.parse(game.run(`JSON.stringify({w:G.level.w,h:G.level.h,bossRoomX:G.level.bossRoomX,bossRoomY:G.level.bossRoomY,door:G.level.door,start:G.level.start,
  checkpoints:G.level.checkpoints,gimmicks:G.level.gimmicks.map(g=>({id:g.id,kind:g.kind,rect:g.rect,skin:g.skin,delay:g.delay,always:g.always,dir:g.dir,direction:g.direction,mode:g.mode,
    c:[g.centerX0,g.topY0,g.centerX1,g.topY1],travel:g.travelTicks,dwell:g.dwellTicks})),
  materials:G.level.materials,permanents:G.level.permanents.map(p=>({id:p.id,col:p.col,floorRow:p.floorRow,gateId:p.gateId,clueRect:p.clueRect})),gates:G.level.gates.length,controls:G.level.controls.length})`));
assert.equal(level.w, 320); assert.equal(level.h, 28);
assert.deepEqual(level.start, { x: 40, y: 176 });
assert.equal(level.bossRoomX, 304 * 16); assert.equal(level.bossRoomY, 224, 'arena view at the bottom of the map');
assert.equal(level.gates + level.controls, 0);

// Checkpoints: safe floor and a clear sanctuary of three columns.
assert.deepEqual(level.checkpoints.map(c => Math.round((c.x - 8) / 16)).sort((a, b) => a - b), [92, 146, 202, 266]);
assert.deepEqual(level.checkpoints.map(c => c.y / 16 - 1).sort((a, b) => a - b), [10, 10, 16, 24]);
for (const c of level.checkpoints) {
  const col = Math.round((c.x - 8) / 16), row = c.y / 16 - 1;
  for (let x = col; x < col + 3; x++) {
    assert.ok(solid(at(x, row + 1)), `checkpoint floor at ${x},${row + 1}`);
    for (let y = row - 2; y <= row; y++) assert.ok('.C'.includes(at(x, y)), `checkpoint sanctuary at ${x},${y}`);
  }
}

// Markers: 4 Walkers, 3 Drones, 2 Turrets, 2 Hoppers (11 enemies; the design page's "three Walkers" miscounts its own table), no Rollers.
const counts = {};
for (let y = 0; y < 28; y++) for (let x = 0; x < 304; x++) {
  const ch = at(x, y);
  if (!'wftehrEpPLC'.includes(ch)) continue;
  counts[ch] = (counts[ch] || 0) + 1;
  if ('wtherEpPLC'.includes(ch) && ch !== 'f') assert.ok(solid(at(x, y + 1)), `marker ${ch} at ${x},${y} has support`);
}
assert.deepEqual(counts, { w: 4, f: 3, t: 2, h: 2, e: 3, p: 5, P: 2, E: 3, L: 1, C: 4 }, 'enemy and supply counts');
for (const [col, row] of [[138, 9], [230, 9]]) assert.equal(at(col, row + 1), '#', `turret perch under ${col},${row}`);
// No enemy in the geyser bridge, the culvert, the approach or the intake.
for (let y = 0; y < 28; y++) for (let x = 0; x < 304; x++) if ('wfth'.includes(at(x, y))) {
  const bad = (x >= 207 && x <= 217) || (x >= 264);
  assert.ok(!bad, `enemy ${at(x, y)} at ${x},${y} stays out of the geyser bridge, the intake and the approach`);
}
// Lethal surfaces: urchin grates only where the page puts them.
const lethal = [];
for (let y = 0; y < 28; y++) for (let x = 0; x < 320; x++) if ('^v'.includes(at(x, y))) lethal.push(at(x, y) + x + ',' + y);
const span = (ch, c0, w, row) => Array.from({ length: w }, (_, i) => ch + (c0 + i) + ',' + row);
assert.deepEqual(lethal.sort(), [...span('^', 207, 11, 12), ...span('^', 254, 3, 12), ...span('^', 174, 18, 22), ...span('^', 274, 2, 25), ...span('^', 283, 2, 25), ...span('v', 272, 6, 18), ...span('v', 281, 6, 18)].sort(), 'urchin grates');

// Records.
const byId = Object.fromEntries(level.gimmicks.map(g => [g.id, g]));
const kinds = k => level.gimmicks.filter(g => g.kind === k);
assert.equal(kinds('physics').length, 5); assert.equal(kinds('force').length, 5); assert.equal(kinds('conveyor').length, 4);
assert.equal(kinds('crusher').length, 6); assert.equal(kinds('platform').length, 2); assert.equal(level.gimmicks.length, 22);
const WATER = { 'aqueduct-cistern-water': [768, 272, 672, 128], 'aqueduct-sump-water': [448, 288, 320, 112], 'aqueduct-basin-1-water': [2400, 304, 288, 96],
  'aqueduct-basin-2-water': [2784, 304, 288, 48], 'aqueduct-intake-water': [4224, 272, 384, 128] };
for (const [id, rect] of Object.entries(WATER)) { assert.deepEqual(byId[id].rect, rect, id); assert.equal(byId[id].skin, 'water', id); }
// Water surfaces: the sump is full to its ceiling, every other zone starts at its waterline over open air.
assert.equal(at(28, 17), '#'); assert.equal(rows[17].slice(28, 44), '#'.repeat(16), 'sump ceiling row 17');
const FORCE = { 'aqueduct-geyser-1': [[1408, 160, 32, 240], 'geyser', true, 0], 'aqueduct-geyser-2': [[3168, 160, 32, 112], 'geyser', false, 0],
  'aqueduct-geyser-a': [[3360, 112, 32, 80], 'geyser', false, 0], 'aqueduct-geyser-b': [[3424, 112, 32, 80], 'geyser', false, 45],
  'aqueduct-culvert-current': [[4320, 288, 288, 112], 'current', true, 0] };
for (const [id, [rect, skin, always, delay]] of Object.entries(FORCE)) {
  assert.deepEqual(byId[id].rect, rect, id); assert.equal(byId[id].skin, skin, id); assert.equal(!!byId[id].always, always, id); assert.equal(byId[id].delay || 0, delay, id);
}
assert.deepEqual(byId['aqueduct-geyser-1'].dir, [0, -1]); assert.deepEqual(byId['aqueduct-culvert-current'].dir, [1, 0]);
const BELTS = { 'aqueduct-head-current': [96, 176, 256, 16], 'aqueduct-gallery-current-1': [1792, 176, 128, 16], 'aqueduct-gallery-current-2': [1984, 176, 64, 16], 'aqueduct-spans-current': [3920, 176, 144, 16] };
for (const [id, rect] of Object.entries(BELTS)) {
  assert.deepEqual(byId[id].rect, rect, id); assert.equal(byId[id].direction, 1, id);
  for (let x = rect[0] / 16; x < (rect[0] + rect[2]) / 16; x++) assert.equal(at(x, 11), '#', id + ' runs on solid floor');
}
const GATES = [[1, 98, 0], [2, 106, 60], [3, 118, 0], [4, 124, 90], [5, 132, 30], [6, 250, 0]];
for (const [n, col, delay] of GATES) {
  const g = byId['aqueduct-gate-' + n];
  assert.deepEqual(g.rect, [col * 16, 48, 32, 128], g.id); assert.equal(g.delay || 0, delay, g.id + ' delay'); assert.equal(g.skin, 'sluice', g.id);
  // the roof slot (rows 3-5) holds the raised head; the floor under the lane is solid with 80 px of clear channel below the head
  for (const c of [col, col + 1]) { for (let y = 6; y <= 10; y++) assert.equal(at(c, y), '.', `${g.id} lane ${c},${y}`); assert.ok(solid(at(c, 11)), g.id + ' floor'); }
  if (n !== 6) for (const c of [col, col + 1]) for (let y = 3; y <= 5; y++) assert.equal(at(c, y), '.', `${g.id} slot ${c},${y}`);
  else for (const c of [col, col + 1]) for (let y = 0; y <= 2; y++) assert.equal(at(c, y), '#', 'gate 6 gantry reaches the map top');
}
for (const [id, rect] of [['aqueduct-raft-1', [2448, 296, 2672, 296]], ['aqueduct-raft-2', [2800, 296, 3056, 296]]]) {
  const g = byId[id]; assert.deepEqual(g.c, rect, id); assert.equal(g.skin, 'raft'); assert.equal(g.mode, 'shuttle'); assert.equal(g.dwell, 60); assert.equal(g.delay || 0, 0);
}
assert.equal(byId['aqueduct-raft-1'].travel, 140); assert.equal(byId['aqueduct-raft-2'].travel, 160);
// Rafts ride 8 px above the waterline (y304) so Giga on one is in air physics.
assert.ok(byId['aqueduct-raft-1'].c[1] + 8 === 304);
// Materials and permanents.
assert.deepEqual(level.materials.map(m => [m.id, m.kind, m.rect]), [['aqueduct-valve-door', 'cracked', [240, 9, 1, 2]], ['aqueduct-pipe-jet', 'jet', [225, 4, 1, 7]]]);
assert.deepEqual(level.permanents.map(p => [p.id, p.col, p.floorRow, p.gateId, p.clueRect.join()]), [['heart-water', 142, 5, undefined, '132,3,2,3'], ['tank-health-2', 34, 20, undefined, '44,23,4,2']]);
for (const p of level.permanents) { assert.ok(solid(at(p.col, p.floorRow))); assert.equal(at(p.col, p.floorRow - 1), '.'); assert.equal(at(p.col, p.floorRow - 2), '.'); }
// The hidden Heart tunnel is air painted as ground; the capsule at its mouth stays uncovered by the fake wall.
const fake = game.run('G.level.fakeWalls');
assert.equal(fake.some(([x, y, w, h]) => 134 * 16 >= x && 134 * 16 < x + w && 4 * 16 >= y && 4 * 16 < y + h), false, 'the clue capsule cell is not covered');
assert.equal(fake.some(([x, y, w, h]) => 142 * 16 >= x && 142 * 16 < x + w && 4 * 16 >= y && 4 * 16 < y + h), true, 'the Heart cell is covered');
// UPGRADE_DATA matches and the Heart is ungated.
assert.equal(game.run("UPGRADE_DATA['heart-water'].gateId"), undefined, 'heart-water has no weapon gate');
console.log('Tidal Aqueduct structure checks passed: 320x28 map, checkpoints, markers, lethal grates, 22 records, materials and permanents.');

if (process.argv.includes('--structure')) process.exit(0);

// ---- Water physics through real input (Settling Cistern: floor y400, surface y272, 128 px of water) ----
{
  const jump = (x, feet, ticks, hold, steer = []) => {
    const d = r.section(x, feet); d.step();
    let min = feet;
    for (let i = 0; i < ticks; i++) { d.step([...(i < hold ? ['jump'] : []), ...steer]); min = Math.min(min, d.state().feet); }
    return feet - min;
  };
  const full = jump(1000, 400, 100, 100), hop = jump(1000, 400, 60, 1);
  assert.ok(Math.abs(full - 87.5) < 0.2, 'a fully submerged full jump rises 87.5 px: ' + full);
  assert.ok(hop > 8 && hop < 11, 'a tap hop rises about 9-10 px: ' + hop);
  // 64 px is the main-route maximum (23.5 px margin): both the pillar and the weir are reachable by a held jump from the floor
  for (const x of [920, 1060]) { const d = r.section(x, 400); d.hop('right', 336, 'water jump onto a 64 px block'); }
  // in air the same 64 px block is out of reach of a plain jump (51.5 px)
  { const d = r.section(250, 176); d.step(); let min = 176; for (let i = 0; i < 80; i++) { d.step(['jump']); min = Math.min(min, d.state().feet); } assert.ok(176 - min < 52, 'dry jump rises 51.5 px: ' + (176 - min)); }
  // entering water clamps the fall at once: the first sinking tick after the surface is at most 2.5 px/tick
  { const d = r.section(872, 400); d.s.game.run('G.player.y=200;G.player.vy=5;G.player.onGround=false;'); d.step(); let max = 0; for (let i = 0; i < 60; i++) { d.step(); if (d.s.game.run('G.player.wet')) max = Math.max(max, d.s.game.run('G.player.vy')); } assert.ok(max > 2 && max <= 2.5 + 1e-9, 'a fall at 5 px/tick is clamped to 2.5 px/tick at the surface: ' + max); }
  // standing on a raft is air physics (centre above the surface), the basin floor is water physics
  { const d = r.section(2420, 304); assert.equal(d.s.game.run('worldWater(G.player)'), false, 'on the boat landing the centre is above y304'); const e = r.section(2560, 400); assert.equal(e.s.game.run('worldWater(G.player)'), true); }
  console.log('PASS water: 87.5 px full jump, 9 px hop, 64 px blocks by water jump only, fall clamp 2.5, raft deck is dry');
}

// ---- Geyser, gate and raft timing from the world clock ----
{
  const g = createGame();
  g.run("G.progress=defaultProgress();G.lives=3;startStage('water');");
  const st = (id, age) => g.run(`worldGimmickState(G.level.gimmicks.find(g=>g.id==='${id}'),${age})`);
  // geysers: grace 60 then warning 45, active 75, off 60; geyser B starts 45 ticks later; geyser 1 is always on after the grace
  assert.equal(st('aqueduct-geyser-2', 59), 'grace'); assert.equal(st('aqueduct-geyser-2', 60), 'warning'); assert.equal(st('aqueduct-geyser-2', 104), 'warning');
  assert.equal(st('aqueduct-geyser-2', 105), 'active'); assert.equal(st('aqueduct-geyser-2', 179), 'active'); assert.equal(st('aqueduct-geyser-2', 180), 'off'); assert.equal(st('aqueduct-geyser-2', 240), 'warning');
  assert.equal(st('aqueduct-geyser-a', 105), 'active'); assert.equal(st('aqueduct-geyser-b', 105), 'warning'); assert.equal(st('aqueduct-geyser-b', 150), 'active');
  // the two columns overlap by 30 active ticks (B 150..224, A 105..179 -> shared 150..179)
  assert.equal(st('aqueduct-geyser-1', 59), 'grace'); assert.equal(st('aqueduct-geyser-1', 60), 'active'); assert.equal(st('aqueduct-geyser-1', 9000), 'active');
  // gates: 45 warning, 8 slam, 30 hold, 60 rise, 37 rest; delays shift the cycle; the head is up for 82 consecutive ticks
  const cyc = (id, t) => st(id, 60 + (id === 'aqueduct-gate-2' ? 60 : id === 'aqueduct-gate-4' ? 90 : id === 'aqueduct-gate-5' ? 30 : 0) + t);
  for (const id of ['aqueduct-gate-1', 'aqueduct-gate-2', 'aqueduct-gate-3', 'aqueduct-gate-4', 'aqueduct-gate-5', 'aqueduct-gate-6']) {
    assert.deepEqual([cyc(id, 0), cyc(id, 44), cyc(id, 45), cyc(id, 52), cyc(id, 53), cyc(id, 82), cyc(id, 83), cyc(id, 142), cyc(id, 143), cyc(id, 179), cyc(id, 180)],
      ['warning', 'warning', 'slam', 'slam', 'hold', 'hold', 'rise', 'rise', 'rest', 'rest', 'warning'], id + ' 45/8/30/60/37 cycle');
  }
  // the raised head leaves 80 px clear under it; slammed it covers the 20 px above the floor
  assert.equal(g.run("worldCrusherBox(G.level.gimmicks.find(g=>g.id==='aqueduct-gate-1'),60).y"), 76);
  assert.equal(g.run("worldCrusherBox(G.level.gimmicks.find(g=>g.id==='aqueduct-gate-1'),60+60).y"), 156);
  // Gates 3 and 4 alternate: their raised windows (head up 82 ticks each) never overlap
  let both = 0, bothUp = 0;
  for (let t = 0; t < 360; t++) {
    const a = st('aqueduct-gate-3', 60 + t), b = st('aqueduct-gate-4', 60 + t), down = s => ['slam', 'hold', 'rise'].includes(s), up = s => ['rest', 'warning'].includes(s);
    if (down(a) && down(b)) both++; if (up(a) && up(b)) bothUp++;
  }
  assert.equal(bothUp, 0, 'the pair never has both heads up: Giga waits in the refuge between them');
  // rafts: dwell 60, travel 140/160, dwell 60, travel back
  assert.equal(st('aqueduct-raft-1', 60 + 59), 'dwell0'); assert.equal(st('aqueduct-raft-1', 60 + 60), 'travel01'); assert.equal(st('aqueduct-raft-1', 60 + 199), 'travel01');
  assert.equal(st('aqueduct-raft-1', 60 + 200), 'dwell1'); assert.equal(st('aqueduct-raft-1', 60 + 260), 'travel10'); assert.equal(st('aqueduct-raft-1', 60 + 400), 'dwell0');
  assert.equal(st('aqueduct-raft-2', 60 + 60 + 160), 'dwell1'); assert.equal(st('aqueduct-raft-2', 60 + 440), 'dwell0');
  console.log('PASS water: geyser 45/75/60 with B 45 ticks late and geyser 1 always on, gate 45/8/30/60/37 with delays 0/60/0/90/30/0, raft 60+140/160 dwell cycles');
}

// ---- Tidal Manta (arena at the bottom of the map: bossRoomY 224, so every position must read ROOM()) ----
const PRELUDE = `globalThis.T = (() => {
  const a = (ok, m) => { if (!ok) throw Error(m); };
  const stage = () => {
    G.progress = defaultProgress(); G.lives = 3; startStage('water');
    G.camx = G.level.bossRoomX; G.camy = G.level.bossRoomY; G.phase = 'boss'; G.state = 'play';
    const R = ROOM(), P = G.player;
    P.state = 'normal'; P.inv = 0; P.hp = P.maxhp; P.weapon = 0; P.x = R.l + 12; P.y = R.floor - P.h; P.onGround = true;
    G.ents = []; G.eshots = []; G.pshots = []; Math.random = srng(2026);
    return R;
  };
  const make = (hp = 28, x) => {
    const R = ROOM(), b = new BOSS_TYPES.manta(x === undefined ? R.mid : x);
    b.y = R.floor - 52 - b.h / 2; b.hp = hp; b.start(); b.initialIdle = false; G.boss = b; G.ents = [b]; G.eshots = [];
    for (let i = 0; i < 3; i++) b.update(); b.aiT = 0; b.t = 0;
    return b;
  };
  const run = (b, n) => { for (let i = 0; i < n; i++) b.update(); };
  const toWarning = (b, attack) => { b.attackBag = [attack]; b.lastAttack = undefined; run(b, b.idleLength()); a(b.ai === 'warning' && b.attack === attack && b.warningT === 0, 'warning for ' + attack); };
  const toActive = (b, attack) => { toWarning(b, attack); run(b, 30); a(b.ai === attack && b.aiT === 0, attack + ' active'); };
  return { a, stage, make, run, toWarning, toActive };
})()`;
const inVM = fn => game.run('(' + fn + ')()');
game.run(PRELUDE);

inVM(() => {
  const { a } = T, R = T.stage();
  a(R.l === 4880 && R.r === 5104 && R.floor === 400 && R.top === 256, 'translated arena bounds: ' + JSON.stringify(R));
  a(BOSS_TYPES.manta === Manta && BOSS_DISPLAY.manta.ctor === Manta, 'registry holds the Manta constructor');
  a(BOSS_DISPLAY.manta.name === 'TIDAL MANTA' && BOSS_DISPLAY.manta.theme === 'water' && BOSS_DISPLAY.manta.portraitY === 44 && BOSS_DISPLAY.manta.introY === 76, 'display metadata and portrait offsets unchanged');
  a(bossSprite('manta').w === 40 && bossSprite('manta').h === 40, 'registered portrait sprite still works');
  const b = new BOSS_TYPES.manta(R.r - 56);
  a(b.w === 28 && b.h === 22 && b.maxhp === 28 && b.dmg === 4 && b.hp === 0 && b.state === 'enter' && b.intangible, 'constructed 28 HP, 28x22 body, contact 4, intangible');
  a(b.bossKey === 'manta' && b.weaknesses.join() === '4,2' && b.name === 'TIDAL MANTA', 'Gale Cutter and Cryo Shield weaknesses');
  G.boss = b; G.ents = [b];
  const shot = { weapon: 0, kind: 'pellet', x: b.x, y: b.y, w: 8, h: 6 };
  let n = 0;
  while (b.state === 'enter' && n < 400) { a(b.hurt(shot) === 'deflect', 'untouchable while entering'); b.update(); n++; }
  a(b.state === 'pose' && n > 10 && n < 160, 'entry ends in pose: ' + n);
  a(Math.abs(cy(b) - (R.floor - 52)) < 1.01, 'hovers 52 px above the floor, centre y348: ' + cy(b));
  for (let i = 0; i < 46; i++) { a(b.hurt(shot) === 'deflect' && b.state !== 'fight', 'untouchable during pose'); b.update(); }
  a(b.state === 'ready' && b.intangible, 'pose then ready');
  b.hp = 28; b.start();
  a(b.state === 'fight' && !b.intangible && b.ai === 'idle', 'start() begins the fight');
  b.update(); b.draw();
});
console.log('PASS manta: registry construction, 28 HP / 28x22 / contact 4, entry to the translated hover height, pose, ready and start');

// The shuffled bag.
inVM(() => {
  const { a } = T; T.stage();
  for (const seed of [1, 2, 3, 7, 2026]) {
    Math.random = srng(seed);
    const b = T.make(28), seen = [];
    for (let i = 0; i < 9000 && seen.length < 36; i++) {
      const was = b.ai; b.update();
      if (b.ai === 'warning' && was !== 'warning') seen.push(b.attack);
      G.eshots = [];
    }
    a(seen.length === 36, 'collected attacks for seed ' + seed);
    for (let i = 0; i < 36; i += 3) a(new Set(seen.slice(i, i + 3)).size === 3, 'bag of three has each attack once: ' + seen.join());
    for (let i = 3; i < 36; i += 3) a(seen[i] !== seen[i - 1], 'first of a bag never repeats the previous last: ' + seen.join());
    a(seen.every(x => ['blades', 'sweep', 'fountain'].includes(x)), 'only the three attacks');
  }
});
console.log('PASS manta: shuffled blades/sweep/fountain bags (5 seeds, 36 real attacks each) never repeat across a bag boundary');

// Waits and warnings: initial 50, recovery 36 (24 below 14 HP), every warning 30 ticks at every health.
inVM(() => {
  const { a } = T; T.stage();
  for (const hp of [28, 14, 13]) {
    const b = T.make(hp); b.initialIdle = true; b.aiT = 0;
    T.run(b, 49); a(b.ai === 'idle', 'initial wait 49'); b.update(); a(b.ai === 'warning', 'initial wait ends at 50');
    const c = T.make(hp), len = hp < 14 ? 24 : 36;
    c.recover(); T.run(c, len - 1); a(c.ai === 'idle', 'recovery holds ' + (len - 1) + ' at ' + hp); c.update(); a(c.ai === 'warning', 'recovery ends at ' + len + ' at HP ' + hp);
    for (const attack of ['blades', 'sweep', 'fountain']) {
      const e = T.make(hp); T.toWarning(e, attack);
      T.run(e, 29); a(e.ai === 'warning' && e.warningT === 29 && !G.eshots.length, attack + ' warning is 30 ticks at HP ' + hp);
      e.update(); a(e.ai === attack && e.aiT === 0, attack + ' becomes active on warning tick 30 at HP ' + hp);
    }
  }
});
console.log('PASS manta: initial wait 50, recovery 36 (24 below 14 HP), warnings 30 ticks at every health');

// Pressure blades: aim captured at the warning's last tick, three blades +-20 degrees, 2.3 px/tick, 12x6, 3 damage, life 90, 45 active ticks;
// below 14 HP a second volley at tick 20 with a fresh aim after a visible fin pulse.
inVM(() => {
  const { a } = T, R = T.stage();
  for (const hp of [28, 14, 13]) {
    const b = T.make(hp), P = G.player; P.x = R.l + 40; P.y = R.floor - P.h;
    T.toWarning(b, 'blades');
    P.x = R.r - 40; T.run(b, 29); P.x = R.l + 40; b.update(); // the aim follows Giga until the last warning tick
    a(b.ai === 'blades' && b.aiT === 0 && G.eshots.length === 0, 'active after exactly 30 warning ticks');
    const aim = b.aimA; b.update();
    const shots = G.eshots.slice();
    a(shots.length === 3, 'three blades, got ' + shots.length);
    const angs = shots.map(s => Math.atan2(s.vy, s.vx)).sort((x, y) => x - y), d20 = 20 * Math.PI / 180;
    a(Math.abs(angs[1] - aim) < 1e-9 && Math.abs(angs[0] - (aim - d20)) < 1e-9 && Math.abs(angs[2] - (aim + d20)) < 1e-9, 'the fan is the captured aim +-20 degrees');
    a(Math.abs(aim - Math.atan2(cy(P) - cy(b), cx(P) - cx(b))) < 0.05, 'aimed at Giga where she stood on the last warning tick');
    a(shots.every(s => Math.abs(Math.hypot(s.vx, s.vy) - 2.3) < 1e-9 && s.dmg === 3 && s.w === 12 && s.h === 6 && s.life >= 89), 'blades: 2.3 px/tick, 12x6, damage 3, life 90');
    // blades ignore terrain and end at the arena bounds or their lifetime
    for (let i = 0; i < 100; i++) for (const s of G.eshots) s.update();
    a(shots.every(s => s.dead), 'blades end by bounds or lifetime');
    // active length and the second volley
    const c = T.make(hp); T.toActive(c, 'blades'); P.x = R.l + 40;
    const volleys = []; let last = 0;
    for (let i = 0; i < 45; i++) { c.update(); if (G.eshots.length > last) { volleys.push(i); last = G.eshots.length; } }
    a(c.ai === 'idle' && c.aiT === 0, 'the blade attack lasts exactly 45 ticks');
    a(volleys.join() === (hp < 14 ? '0,20' : '0'), 'volleys at ticks ' + (hp < 14 ? '0 and 20' : '0') + ': ' + volleys.join());
    a(G.eshots.length === (hp < 14 ? 6 : 3), 'blade count at HP ' + hp);
  }
  // the second volley takes a fresh aim: Giga moves during the pulse and the second fan follows her
  const b = T.make(13), P = G.player; P.x = R.l + 30; P.y = R.floor - P.h; T.toActive(b, 'blades'); b.update(); const aim1 = b.aimA;
  P.x = R.r - 30; T.run(b, 20); a(Math.abs(b.aimA - aim1) > 0.05, 'the second volley captures a new aim at tick 20');
});
console.log('PASS manta: blades — aim locked on warning tick 30, +-20 degrees, 2.3 px/tick, 12x6, damage 3, life 90, 45 active ticks, second volley at tick 20 below 14 HP');

// Low sweep: direction locked at the warning start, centre 28 px above the floor, 3 px/tick for 74 ticks, clamps at the wall, rests on the floor.
inVM(() => {
  const { a } = T, R = T.stage();
  for (const side of [-1, 1]) {
    const b = T.make(28, side > 0 ? R.l + 30 : R.r - 30), P = G.player; P.x = side > 0 ? R.r - 40 : R.l + 30; P.y = R.floor - P.h;
    T.toWarning(b, 'sweep'); a(b.dir === side && b.face === side, 'direction locked toward Giga at the start of the warning');
    P.x = side > 0 ? R.l + 30 : R.r - 40;
    T.run(b, 29); a(b.face === side && b.vx === 0, 'faces the locked direction'); b.update(); a(b.ai === 'sweep' && b.aiT === 0);
    a(Math.abs(cy(b) - (R.floor - 28)) < 1e-9, 'the sweep line is 28 px above the floor, centre y372: ' + cy(b));
    const x0 = b.x; b.update(); b.update(); a(Math.abs(Math.abs(b.x - x0) - 6) < 1e-9 && Math.sign(b.x - x0) === side, 'sweeps at 3 px/tick in the locked direction');
    let n = 2; while (b.ai === 'sweep' && n < 200) { b.update(); n++; }
    a(n === 74 && b.ai === 'idle', 'active for 74 ticks then recovery: ' + n);
    a(side > 0 ? b.x + b.w <= R.r + 1 : b.x >= R.l - 1, 'stopped at the arena bound');
    T.run(b, 12); a(Math.abs(cy(b) - (R.floor - 11)) < 1e-9, 'rests on the floor afterwards, centre y389: ' + cy(b));
  }
  const c = T.make(28); T.toActive(c, 'sweep'); T.run(c, 10);
  c.hurt({ weapon: 4, kind: 'gale', x: c.x, y: c.y, w: 8, h: 8 });
  a(c.stun === 30 && c.ai === 'idle' && c.vx === 0 && c.stance === 'ground', 'a weakness hit cancels the sweep and drops the Manta to the floor');
});
console.log('PASS manta: low sweep — direction locked, centre y372, 3 px/tick, 74 ticks, wall clamp, floor recovery, weakness cancels it');

// Fountain burst: lanes captured at the warning start (centre clamped to the arena middle +-64, marks 48 px either side), 12 px wide,
// from the arena top to the floor, 3 damage, 36 ticks; no tracking; a weakness hit removes them.
inVM(() => {
  const { a } = T, R = T.stage();
  for (const px of [R.l + 10, R.mid, R.mid + 40, R.r - 10]) {
    const b = T.make(28), P = G.player; P.x = px - 7; P.y = R.floor - P.h;
    T.toWarning(b, 'fountain');
    const c = Math.max(R.mid - 64, Math.min(R.mid + 64, cx(P))), want = [c - 48, c, c + 48].map(v => Math.max(R.l + 6, Math.min(R.r - 6, v)));
    a(b.lanes.join() === want.join(), 'lanes ' + want.join() + ' got ' + b.lanes.join());
    P.x = R.mid; T.run(b, 29); a(b.lanes.join() === want.join() && !G.eshots.length, 'no tracking, nothing before the active tick');
    b.update(); a(b.ai === 'fountain' && !G.eshots.length, 'active state first, jets on its first tick'); b.update();
    const jets = G.eshots.slice();
    a(jets.length === 3 && jets.every((s, i) => s.w === 12 && s.h === R.floor - R.top && s.y === R.top && s.dmg === 3 && s.life === 36 && s.big && Math.abs(cx(s) - want[i]) < 1e-9), 'three 12 px jets from y' + R.top + ' to the floor, damage 3, 36 ticks ' + JSON.stringify(jets.map(s => [s.w, s.h, s.y, s.dmg, s.life, s.big, cx(s)])) + ' want ' + want.join());
    let n = 1; while (b.ai === 'fountain' && n < 100) { b.update(); for (const s of G.eshots) s.update(); n++; }
    a(n === 36 && b.ai === 'idle', 'active for 36 ticks: ' + n);
    for (let i = 0; i < 5; i++) for (const s of G.eshots) s.update();
    a(jets.every(s => s.dead), 'the jets expire');
  }
  const b = T.make(28); T.toActive(b, 'fountain'); b.update(); a(G.eshots.length === 3);
  b.hurt({ weapon: 2, kind: 'ice', x: b.x, y: b.y, w: 8, h: 8 });
  a(b.stun === 30 && b.ai === 'idle' && b.fountains.length === 0 && G.eshots.every(s => s.dead), 'a weakness hit cancels the fountain and removes its jets');
});
console.log('PASS manta: fountain — lanes captured at the warning (centre +-64, marks +-48), 12 px jets from arena top to floor, damage 3, 36 ticks, weakness removes them');

// Damage: Buster by charge, every special, equal weaknesses (Gale Cutter, Cryo Shield) 4 + 30-tick stun, contact 4, Body armor, cleanup.
inVM(() => {
  const { a } = T; T.stage();
  const dmg = (weapon, kind, extra = {}) => { const b = T.make(28); b.inv = 0; b.hurt({ weapon, kind, x: b.x, y: b.y, w: 8, h: 8, ...extra }); return 28 - b.hp; };
  a(dmg(0, 'pellet') === 1 && dmg(0, 'charge1') === 2 && dmg(0, 'charge2') === 3 && dmg(0, 'charge3') === 4, 'Buster 1/2/3/4');
  a(dmg(0, 'charge3', { arms: true }) === 4 && dmg(0, 'charge2', { arms: true }) === 4, 'the Arms breaker keeps a full charge at 4');
  for (const [w, k] of [[4, 'gale'], [2, 'ice']]) {
    const b = T.make(28); T.toActive(b, 'blades'); b.inv = 0; b.hurt({ weapon: w, kind: k, x: b.x, y: b.y, w: 8, h: 8 });
    a(28 - b.hp === 4 && b.stun === 30 && b.inv === 30 && b.ai === 'idle', 'weapon ' + w + ': 4 damage, 30-tick stun and invulnerability, attack cancelled');
  }
  a(dmg(1, 'fireball') === 1 && dmg(3, 'spark') === 1 && dmg(5, 'quakePod') === 1 && dmg(6, 'tidal') === 1, 'non-weak specials deal 1 (Tidal Burst does not hurt its own boss more)');
  const b = T.make(28), P = G.player; P.inv = 0; P.hp = P.maxhp; P.damage(b.dmg, cx(b)); a(P.hp === P.maxhp - 4, 'contact deals 4');
  P.inv = 0; P.hp = P.maxhp; G.progress.collectibles = ['armor-body']; P.damage(4, 0); a(P.hp === P.maxhp - 3, 'Anchor Plating takes a quarter off contact 4 (authored scale)');
  P.inv = 0; P.hp = P.maxhp; P.damage(3, 0); a(P.hp === P.maxhp - 2, 'and blades or jets from 3 to 2'); G.progress.collectibles = [];
  // a weakness hit leaves blades already launched; death clears every shot
  const c = T.make(28); T.toActive(c, 'blades'); T.run(c, 3); const n = G.eshots.length; a(n === 3);
  c.inv = 0; c.hurt({ weapon: 4, kind: 'gale', x: c.x, y: c.y, w: 8, h: 8 }); a(G.eshots.length === n && !G.eshots.some(s => s.dead), 'launched blades keep their bounded lifetime');
  c.hp = 1; c.inv = 0; c.hurt({ weapon: 0, kind: 'pellet', x: c.x, y: c.y, w: 8, h: 8 }); a(c.state === 'dying' && G.eshots.length === 0, 'defeat clears every shot');
});
console.log('PASS manta: Buster/Arms/special damage, equal Gale Cutter and Cryo Shield weakness with 30-tick stun, contact 4, Body armor halving, cleanup');

// draw() is pure and silent in every pose; every pose shares one cached anchor.
inVM(() => {
  const { a } = T; T.stage();
  let sounds = 0; const old = SFX; SFX = () => { sounds++; };
  try {
    for (const attack of ['blades', 'sweep', 'fountain']) for (const hp of [28, 13]) {
      const b = T.make(hp); T.toWarning(b, attack);
      const key = () => JSON.stringify(b, (k, v) => k === 'S' ? undefined : v);
      for (const phase of ['warning', 'active', 'recovery']) {
        if (phase === 'active') T.run(b, 30);
        if (phase === 'recovery') { T.run(b, 20); b.recover(); }
        const before = key(); sounds = 0; for (let i = 0; i < 6; i++) { G.t++; b.draw(); }
        a(before === key() && sounds === 0, 'draw mutated the actor or played audio in ' + attack + ' ' + phase);
      }
    }
    sounds = 0;
    for (const state of ['enter', 'pose', 'ready', 'dying']) { const b = T.make(28); b.state = state; b.draw(); }
    const b = T.make(28); b.stun = 10; b.draw();
    a(sounds === 0, 'draw is silent in every state');
  } finally { SFX = old; }
  const S = mantaSprites();
  for (const k of ['entry', 'hover0', 'hover1', 'warnBlades', 'blades', 'warnSweep', 'sweep', 'warnFountain', 'fountain', 'ground', 'stun', 'death']) a(S[k].w === 80 && S[k].h === 56 && S[k].ax === 54 && S[k].ay === 52 && mantaSprites()[k] === S[k], 'shared anchor and cached pose ' + k); // the reworked pixel poses (manta-art.ts)
});
console.log('PASS manta: draw() is pure and silent in every pose; twelve poses share one cached anchor');

// ---- Real-input boss fights (reuses the door fixture and the Manta bot from water-route.cjs) ----
const survives = (res, label) => { assert.equal(res.dead, false, 'Giga survived ' + label); assert.equal(res.phase, 'victory', label + ' ends in victory'); return res; };
for (const seed of [1, 2, 2026]) {
  const res = survives(r.fightManta(r.doorFixture(seed)), 'Buster-only seed ' + seed);
  assert.equal(res.g.run('G.lives'), 3);
  console.log(`PASS manta: real-input Buster-only fight in the bottom arena, seed ${seed}: door, intro fill and victory in ${res.ticks} ticks, Giga HP ${res.hp}, attacks seen ${[...res.seen].join('/')}`);
}
for (const [weapon, label] of [[4, 'Gale Cutter'], [2, 'Cryo Shield']]) {
  const res = survives(r.fightManta(r.doorFixture(2026, { ownSpecials: true, weapon }), { weapon }), label);
  assert.equal(res.maxStun, 30);
  console.log(`PASS manta: real-input ${label} fight, weakness stun seen, victory in ${res.ticks} ticks, Giga HP ${res.hp}`);
}
// Giga dying mid-fight: retry clears the Manta and its shots, returns to the door checkpoint with a fresh 28 HP boss.
{
  const s = r.doorFixture(5), g = s.game;
  for (let i = 0; i < 600 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run('G.phase'), 'boss');
  for (let i = 0; i < 4000 && g.run("G.player.state!=='dead'"); i++) advance(s, [], 1, { assertAlive: false });
  assert.equal(g.run('G.player.state'), 'dead', 'a passive Giga is killed');
  advance(s, [], 175, { assertAlive: false });
  assert.equal(g.run('G.boss===null&&G.eshots.length===0&&!G.ents.some(e=>e.boss)&&G.player.hp===G.player.maxhp&&G.player.state!=="dead"'), true, 'retry clears the encounter');
  assert.equal(g.run('Math.abs(G.checkpoint.y-(G.level.door.bot+1)*16)<1&&G.checkpoint.x<G.level.door.col*16&&G.camy===224'), true, 'returns to the door checkpoint on the bottom band');
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run("G.phase==='boss'&&G.boss.hp===28&&G.boss.ai==='idle'&&G.eshots.length===0"), true, 'a fresh Manta on the second attempt');
  console.log('PASS manta: death mid-fight clears the Manta and shots; retry returns to the door and meets a fresh 28 HP Manta');
}

// ---- Real-input routes ----
{
  const geometry = r.mainRoute({ isolateEnemies: true });
  assert.equal(geometry.state().hp, 28);
  console.log('PASS Aqueduct: enemy-isolated whole route with real input, base jumps only (channel current, crate, cistern sink, pillar and weir by water jumps, geyser lift, five gates, quay drop, two rafts, timed geyser, geyser bridge, valve house roof, gate and breach, intake, culvert) to the shutter without damage');
  const full = r.mainRoute();
  const kills = {}; for (const k of full.s.game.run('kills')) { const n = k.split('@')[0]; kills[n] = (kills[n] || 0) + 1; }
  assert.equal(kills.Walker, 4); assert.equal(kills.Drone, 3); assert.equal(kills.Turret, 2); assert.ok(kills.Hopper >= 1, 'enemies met on the route were defeated: ' + JSON.stringify(kills));
  console.log('PASS Aqueduct: actual-enemy seeded 2026 baseline Buster route to the shutter, enemies defeated ' + JSON.stringify(kills) + ', no deaths; HP=' + full.s.game.run('G.player.hp'));

  // The same session continues through the door: boss, reward, save, reload, selection.
  const fight = survives(r.fightManta(full.s), 'whole-stage run');
  const g = fight.g, s = fight.s;
  assert.equal(g.run('G.progress.manta'), false, 'not cleared before the victory sequence ends');
  assert.equal(g.run('G.lives'), 3, 'no deaths on the whole run');
  advance(s, [], 329, { assertAlive: false }); assert.equal(g.run('G.state'), 'play');
  advance(s, [], 1, { assertAlive: false });
  assert.equal(g.run("G.state==='weaponget'&&G.wg===6&&G.progress.manta===true&&hasWeapon(6)&&WPN[6].name==='TIDAL BURST'"), true, 'clear flag, weapon reward and Tidal Burst');
  const saved = JSON.parse(g.store.get(g.run('SAVE_KEY')));
  assert.equal(saved.manta, true, 'manta clear is written to the save');
  const reload = createGame({ storage: Object.fromEntries(g.store) });
  assert.equal(reload.run('loadGame()&&G.progress.manta===true&&hasWeapon(6)'), true, 'reload keeps Tidal Burst');
  advance(s, [], 91, { assertAlive: false }); advance(s, ['jump'], 1, { assertAlive: false });
  assert.equal(g.run('G.state'), 'hub');
  console.log(`PASS Aqueduct: whole stage with actual enemies, baseline Buster Giga (no dash, no upgrades), door, Tidal Manta defeated in ${fight.ticks} ticks -> clear flag 'manta' -> Tidal Burst reward -> save -> reload -> select`);

  // Optional routes, each in and out.
  const girder = r.girderRoute(); assert.equal(girder.s.game.run("hasCollectible('tank-health-2')"), true);
  const rel0 = createGame({ storage: Object.fromEntries(girder.s.game.store) });
  assert.equal(rel0.run('loadGame()'), true); rel0.run("startStage('water')");
  assert.equal(rel0.run("hasCollectible('tank-health-2')&&!G.ents.some(e=>e.permanent&&e.id==='tank-health-2')"), true);
  console.log('PASS Aqueduct: sump girder — west through the culvert mouth, full-hold water jump onto the girder, health tank, back out; saved revisit');
  const heart = r.heartRoute();
  assert.equal(heart.s.game.run("hasCollectible('heart-water')&&G.player.maxhp===30"), true);
  const rel = createGame({ storage: Object.fromEntries(heart.s.game.store) });
  assert.equal(rel.run('loadGame()'), true); rel.run("startStage('water')");
  assert.equal(rel.run("hasCollectible('heart-water')&&!G.ents.some(e=>e.permanent&&e.id==='heart-water')"), true);
  console.log('PASS Aqueduct: Gate 5 — hop onto the slammed head, ride it into the slot, hidden tunnel to the Heart, back and down the slot; saved revisit');
  r.nicheRoute(); console.log('PASS Aqueduct: Gate 2 niche — ride the head up, supply, back down the slot');
  r.alcoveRoute(); console.log('PASS Aqueduct: intake alcove — drop holding left, slide into the alcove, both supplies, back to the shaft floor');
  r.cacheRoute(); console.log('PASS Aqueduct: valve house — a full Buster charge shatters the cracked door, large health, back out');
  const jet = r.jetRoute(); assert.equal(jet.s.game.run('G.lives'), 4);
  console.log('PASS Aqueduct: Cryo orbs freeze the jet, kick climb up the ice onto the pipe, Extra Life, straight down to the channel');
  r.basinRecovery(); console.log('PASS Aqueduct: a fall into the safe basin under raft 1 climbs the submerged step, the landing and the quay');
}

// ---- Lethality, negatives and recovery ----
{
  const { attempt, kickPolicy, dashJump, noGates, noRafts, noGeysers, reached } = r;
  const atCycle0 = 'G.level.playAge=60;'; // start the world clock at the end of the grace: every cycle at tick 0
  // Standing under a sluice head at its slam kills; standing idle on a channel current is carried into the lane and crushed.
  assert.equal(attempt(1584, 176, atCycle0, [[[], 200]]).dead, true, 'standing under gate 1 at its slam is lethal');
  assert.equal(attempt(1860, 176, atCycle0, [[[], 300]]).dead, true, 'idling on the gallery current is carried under gate 3 and crushed');
  assert.equal(attempt(3960, 176, atCycle0, [[[], 300]]).dead, true, 'idling on the spans current is carried under gate 6 or into breach 2');
  assert.equal(attempt(4350, 400, '', [[[], 300]]).dead, true, 'standing still in the culvert drifts into the floor urchins');
  // Water jumps teach, they do not skip: the weir is not walked through.
  { const a = attempt(1070, 400, '', [[['right'], 160]]); assert.ok(a.minFeet >= 399 && !reached(a, 336), 'walking into the weir without jumping stays on the floor'); }
  // Culvert hold sweep: a tap or a short hold lands on the urchins, 19 ticks or more reaches the ceiling urchins, the window between survives.
  for (const h of [1, 2, 3]) assert.equal(attempt(4350, 400, '', [[['right', 'jump'], h], [['right'], 40]]).dead, true, `a ${h}-tick hold lands on the floor urchins`);
  for (const h of [5, 6, 10, 16, 18]) assert.equal(attempt(4350, 400, '', [[['right', 'jump'], h], [['right'], 40]]).dead, false, `a ${h}-tick hold clears the urchins`);
  for (const h of [19, 20, 40]) assert.equal(attempt(4350, 400, '', [[['right', 'jump'], h], [['right'], 40]]).dead, true, `a ${h}-tick hold reaches the ceiling urchins`);
  // Raft 2: no dash jump or kick chain crosses Basin 2 without it.
  assert.equal(attempt(2776, 272, noRafts, dashJump('right')).dead, true, 'dash jump from pier 1 dies on the urchins');
  assert.equal(attempt(2776, 272, noRafts, [[kickPolicy(1), 300]]).dead, true, 'kicks from pier 1 die on the urchins');
  // Geyser bridge: only the timed geysers carry a walking jump across; a dash jump, a late take-off or a bridge without geysers dies.
  const takeoff = (cycle, ids) => attempt(3307, 176, `G.level.playAge=${60 + cycle - 1};` + (ids ? noGeysers(ids) : ''), [[['right', 'jump'], 260]]);
  for (const c of [10, 20, 40, 70]) assert.equal(reached(takeoff(c), 176, 3488), true, `a walking jump at geyser A cycle tick ${c} crosses`);
  for (const c of [100, 130, 160]) assert.equal(takeoff(c).dead, true, `a late take-off (cycle tick ${c}) dies`);
  assert.equal(takeoff(20, ['aqueduct-geyser-a', 'aqueduct-geyser-b']).dead, true, 'without the geysers the same jump dies');
  assert.equal(attempt(3307, 176, '', dashJump('right')).dead, true, 'a dash jump from col 206 dies');
  assert.equal(attempt(3307, 176, noGeysers(['aqueduct-geyser-a', 'aqueduct-geyser-b']), dashJump('right')).dead, true, 'a dash jump over a geyserless breach dies');
  // Roof slots: with every head removed, no jump, dash jump or kick chain from the gallery floor enters a slot or the niche.
  for (const x of [2090, 2128, 2170, 1680, 1712, 1760]) for (const sc of [[[kickPolicy(1), 300]], [[kickPolicy(-1), 300]], dashJump('right'), dashJump('left')]) {
    const a = attempt(x, 176, noGates, sc); assert.ok(a.minFeet > 118, `from the gallery floor at ${x} nobody rises above feet y118 (reached ${a.minFeet})`);
  }
  { const a = attempt(2296, 176, '', [[kickPolicy(1), 300]]); assert.ok(a.minFeet > 118, 'nothing reaches the gallery roof east face from the exit'); }
  // Sump girder: a short jump falls short and kicks on the sump walls never land on it.
  { const a = attempt(515, 400, '', [[['jump', 'right'], 6], [['right'], 150]]); assert.equal(reached(a, 320), false, 'a jump released early does not reach the girder'); }
  for (const [x, d] of [[455, -1], [455, 1], [600, 1], [600, -1], [690, 1], [690, -1]]) assert.equal(reached(attempt(x, 400, '', [[kickPolicy(d), 400]]), 320, 530, 590), false, `kicks on the sump walls from ${x} never land on the girder`);
  // Pipe: without Cryo Shield nothing reaches it from the channel, the perch or the valve house roof.
  for (const x of [3560, 3590, 3640, 3670]) for (const sc of [[[kickPolicy(-1), 300]], [[kickPolicy(1), 300]], dashJump('left'), dashJump('right')]) assert.equal(reached(attempt(x, 176, '', sc), 48), false, `the pipe is out of reach from the channel at ${x}`);
  assert.equal(reached(attempt(3860, 128, '', dashJump('left')), 48), false, 'a dash jump off the valve house roof does not reach the pipe');
  assert.equal(reached(attempt(3850, 128, '', [[kickPolicy(-1), 300]]), 48), false, 'kicks off the valve house roof do not reach the pipe');
  assert.equal(reached(attempt(3688, 160, '', dashJump('left')), 48), false, 'nor from the turret perch');
  // Valve house: pellets and level-1 charges chip the cracked door; only a full charge opens it.
  for (const ticks of [8, 70]) {
    const d = r.section(3800, 176); d.go(3825);
    if (ticks === 8) { for (let i = 0; i < 20; i++) { d.step(['shoot']); d.step(); } } else { for (let i = 0; i < ticks; i++) d.step(['shoot']); d.step(); d.step(); d.step(); }
    assert.equal(d.s.game.run('tileAt2(G.level,240,9)===T_CRACK&&tileAt2(G.level,240,10)===T_CRACK'), true, 'pellets and a level-1 charge leave the cracked door shut');
  }
  console.log('PASS Aqueduct: negatives — gates and currents kill the idle, the culvert window is 5 to 18 ticks, Basin 2 needs raft 2, the bridge needs the geysers and their timing, no slot, niche or roof is entered from the floor, the girder and the pipe resist walls, kicks and dash jumps, the cracked door needs a full charge');
}

// Every checkpoint retry, plus what a retry keeps and resets.
{
  const retry = (label, x, feet, cpCol, setup, script, expectCp) => {
    const s = startFresh('water', { isolateEnemies: true }), g = s.game;
    advance(s, [], 180);
    g.run(`for(const c of G.level.checkpoints)if(Math.round((c.x-8)/16)<=${cpCol})c.on=true;G.checkpoint=G.level.checkpoints.find(c=>Math.round((c.x-8)/16)===${cpCol})||null;`);
    if (setup) g.run(setup);
    g.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;`);
    for (const [buttons, ticks] of script) for (let i = 0; i < ticks && g.run("G.player.state!=='dead'"); i++) advance(s, buttons, 1, { assertAlive: false });
    assert.equal(g.run('G.player.state'), 'dead', label + ': Giga dies');
    advance(s, [], 175, { assertAlive: false });
    assert.equal(g.run('G.lives'), 2, label + ': one life spent');
    assert.equal(g.run(`Math.round((G.checkpoint.x-8)/16)===${expectCp}&&Math.abs(G.player.x+7-G.checkpoint.x)<1&&Math.abs(G.player.y+26-G.checkpoint.y)<1`), true, label + ': respawns at checkpoint ' + expectCp);
    assert.equal(g.run("G.phase==='ready'&&G.level.playAge===0&&G.level.materials.every(m=>m.kind!=='jet'||m.frozenAt===undefined)"), true, label + ': world clock reset, jet thawed');
    advance(s, [], 130, { assertAlive: false });
    assert.equal(g.run("G.phase==='play'&&G.player.state==='normal'&&G.player.hp===G.player.maxhp"), true, label + ': play resumes at full health');
    return s;
  };
  retry('gate 1 pin', 1584, 176, 92, 'G.level.playAge=60;', [[[], 200]], 92);
  const c2 = retry('basin 2 urchins', 2900, 340, 146, '', [[[], 200]], 146);
  const c3 = retry('geyser bridge fall', 3400, 176, 202, `(()=>{const m=G.level.materials.find(m=>m.id==='aqueduct-pipe-jet');freezeJet(G.level,m);shatterMaterial(G.level,G.level.materials.find(m=>m.id==='aqueduct-valve-door'));G.level.spawns.find(s=>s.k==='E'&&s.x===${241 * 16 + 8}&&s.y===${11 * 16}).gone=true;})()`, [[[], 200]], 202);
  assert.equal(c3.game.run("G.level.materials.find(m=>m.id==='aqueduct-valve-door').shattered&&tileAt2(G.level,240,9)===T_EMPTY&&G.level.spawns.find(s=>s.k==='E'&&s.x===3864).gone"), true, 'a retry keeps the opened valve door and the collected supply');
  const c4 = retry('culvert urchins', 4350, 400, 266, '', [[[], 300]], 266);
  assert.equal(c4.game.run('G.player.wet===true'), true, 'respawning at checkpoint 4 uses water physics from the first tick');
  console.log('PASS Aqueduct: every checkpoint retry (gallery, quay, Channel C, flooded intake) respawns at its checkpoint with the clock reset and the jet thawed; the opened door and collected supplies stay; checkpoint 4 starts underwater');
}
console.log('Tidal Aqueduct checks passed.');
