'use strict';
// Tidal Aqueduct checks: authored map, markers, hazard records and checkpoint structure, then the runtime contracts that need no scripted route (`--structure` stops after the structure).
// Structure follows docs/plans/campaign-redesign/stages/07-tidal-aqueduct-redesign.md.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { advance, startFresh } = require('./stage-harness.cjs');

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
  a(BOSS_DISPLAY.manta.theme === 'water' && BOSS_DISPLAY.manta.portraitY === 44 && BOSS_DISPLAY.manta.introY === 76, 'display theme and portrait offsets unchanged');
  a(bossSprite('manta').w === 40 && bossSprite('manta').h === 40, 'registered portrait sprite still works');
  const b = new BOSS_TYPES.manta(R.r - 56);
  a(b.w === 28 && b.h === 22 && b.maxhp === 28 && b.dmg === 4 && b.hp === 0 && b.state === 'enter' && b.intangible, 'constructed 28 HP, 28x22 body, contact 4, intangible');
  a(b.bossKey === 'manta' && b.weaknesses.join() === '4,2', 'Gale Cutter and Cryo Shield weaknesses');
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
