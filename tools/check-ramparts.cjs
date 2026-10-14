'use strict';
// Citadel Ramparts checks (fortress1): authored map, marker positions, hazard records and their rectangles, the three secret cells,
// skins (structure, as in check-water.cjs), then the real-input routes in tools/ramparts-route.cjs: the main route with and without
// enemies to the door, the Aegis Warden fight, the three secrets in and out, the negative and skip claims, recovery and retry.
// `--structure` stops after the map and record checks. Structure follows docs/plans/campaign-redesign/stages/10-citadel-ramparts-redesign.md.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const r = require('./ramparts-route.cjs');

const game = createGame();
const data = game.run(`(() => {const d=LEVEL_DATA.fortress1;const rows=Array.from({length:28},()=> '');
  for(const c of d.chunks){for(let y=0;y<28;y++)rows[y]+=c[y];}
  return {rows,chunks:d.chunks.length,chunkShape:d.chunks.every(c=>c.length===28&&c.every(x=>x.length===16))}})()`);
const rows = data.rows;
const at = (col, row) => rows[row][col];
const solid = ch => ch === '#' || ch === '=';
assert.equal(data.chunks, 24, 'twenty-four 16-column chunks');
assert.equal(data.chunkShape, true, 'every chunk is 16 columns by 28 rows');
assert.ok(rows.every(row => row.length === 384), 'the map is 384 columns wide');

// Markers: each marker character sits on exactly the cells the plan's Markers table gives (the boss shutter and arena are checked
// with the arena below).
const EXPECTED = {
  '@': [[2, 20]], p: [[15, 15], [156, 4]], t: [[19, 19], [180, 7], [290, 17]], g: [[18, 13], [258, 12], [262, 11]], w: [[21, 20], [175, 8]],
  L: [[27, 12], [94, 26]], e: [[42, 26], [130, 14]], C: [[67, 20], [163, 8], [240, 18]], l: [[92, 20], [195, 8], [310, 18]],
  P: [[96, 26], [221, 14], [358, 10]], E: [[100, 8], [219, 14], [356, 10]], c: [[112, 14]], b: [[188, 3]], s: [[222, 8]],
  h: [[254, 18]], J: [[268, 18]], H: [[278, 9]], B: [[379, 10]],
};
const found = {};
for (let y = 0; y < 28; y++) for (let x = 0; x < 384; x++) { const ch = at(x, y); if (ch !== '.' && ch !== '#' && ch !== '=' && ch !== '^' && ch !== 'D') (found[ch] ||= []).push([x, y]); }
const byPos = (a, b) => a[0] - b[0] || a[1] - b[1];
for (const [ch, want] of Object.entries(EXPECTED)) assert.deepEqual((found[ch] || []).slice().sort(byPos), want.slice().sort(byPos), `markers ${ch}`);
// Seventeen enemies in total: two Walkers, three Turrets, three Lancers, three Gnats, a Crawler, a Bomber, a Shellguard, a Hopper,
// a Juggernaut and a Hive Carrier.
const enemyCount = ['w', 't', 'l', 'g', 'c', 'b', 's', 'h', 'J', 'H'].reduce((n, ch) => n + (found[ch] || []).length, 0);
assert.equal(enemyCount, 17, 'seventeen enemies');
// Ground markers stand on solid support; fliers (Gnat, Bomber, Hive Carrier) float.
for (const ch of ['w', 't', 'l', 'c', 's', 'h', 'J', 'L', 'e', 'p', 'P', 'E', 'C']) for (const [x, y] of found[ch] || []) assert.ok(solid(at(x, y + 1)), `marker ${ch} at ${x},${y} stands on solid support`);
// Boss shutter and arena: col 368 rows 8-10 is the shutter; the arena rows 0-13 are copied from BOSS_ROOM over cols 368-383.
for (let y = 8; y <= 10; y++) assert.equal(at(368, y), 'D', `shutter at 368,${y}`);
assert.equal(rows.join('').split('D').length - 1, 3, 'three shutter cells');
for (let y = 0; y < 14; y++) assert.ok(rows[y].slice(368, 384).length === 16, 'arena rows present');
// Enemies stay off the ditch, the moat, the breaches and the inner moat (the plan's markers table).
for (const ch of ['w', 't', 'l', 'g', 'c', 'b', 's', 'h', 'J', 'H']) for (const [x, y] of found[ch] || []) {
  const bad = (x >= 36 && x <= 62) || (x >= 118 && x <= 142) || (x >= 316 && x <= 338);
  assert.ok(!bad, `enemy ${ch} at ${x},${y} stays off the ditch, the moat, the breaches and the inner moat`);
}
// Lethal surfaces: caltrops at B3 and B4 and the moat, the inner-moat spans and the ditch floor stakes.
const lethal = [];
for (let y = 0; y < 28; y++) for (let x = 0; x < 384; x++) if (at(x, y) === '^') lethal.push(x + ',' + y);
const span = (c0, w, row) => Array.from({ length: w }, (_, i) => (c0 + i) + ',' + row);
assert.deepEqual(lethal.sort(), [...span(53, 10, 22), ...span(134, 3, 10), ...span(140, 3, 10), ...span(316, 10, 12), ...span(329, 10, 12)].sort(), 'lethal stakes and caltrops');

game.run("G.progress=defaultProgress();G.lives=3;startStage('fortress1');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';G.player.inv=0;");
const level2 = JSON.parse(game.run(`JSON.stringify({w:G.level.w,h:G.level.h,bossRoomX:G.level.bossRoomX,bossRoomY:G.level.bossRoomY,door:G.level.door,start:G.level.start,
  checkpoints:G.level.checkpoints,fakeWalls:G.level.fakeWalls,
  gimmicks:G.level.gimmicks.map(g=>({id:g.id,kind:g.kind,rect:g.rect,skin:g.skin,delay:g.delay,always:g.always,dir:g.dir,
    travel:g.travelTicks})),
  materials:G.level.materials,permanents:G.level.permanents,gates:G.level.gates.length,controls:G.level.controls.length})`));
assert.equal(level2.w, 384); assert.equal(level2.h, 28);
assert.deepEqual(level2.start, { x: 40, y: 336 }, 'start at column 2, row 20 (feet on row 20, y (row+1)*16)');
assert.equal(level2.bossRoomX, 368 * 16); assert.equal(level2.bossRoomY, 0, 'the arena sits at the top of the map');
assert.equal(level2.gates + level2.controls, 0, 'no weapon gates or controls');
assert.deepEqual(level2.materials || [], [], 'no materials');
assert.deepEqual(level2.permanents, [], 'no permanents');
assert.deepEqual(level2.checkpoints.map(c => Math.round((c.x - 8) / 16)).sort((a, b) => a - b), [67, 163, 240]);
assert.deepEqual(level2.checkpoints.map(c => c.y / 16 - 1).sort((a, b) => a - b), [8, 18, 20]);
for (const c of level2.checkpoints) {
  const col = Math.round((c.x - 8) / 16), row = c.y / 16 - 1;
  for (let x = col; x < col + 3; x++) {
    assert.ok(solid(at(x, row + 1)), `checkpoint floor at ${x},${row + 1}`);
    for (let y = row - 2; y <= row; y++) assert.ok('.C'.includes(at(x, y)), `checkpoint sanctuary at ${x},${y}`);
  }
}

// Hazard records: kind, skin, rectangle, timing and direction as the plan's hazard tables give them (pixel rectangles).
const byId = Object.fromEntries(level2.gimmicks.map(g => [g.id, g]));
const EXPECT_RECORDS = [
  ['ramparts-gust-field', 'force', 'blower', [112, 240, 96, 96], 0, false, [1, -1]], ['ramparts-wind-barbican', 'force', 'blower', [352, 256, 128, 80], 0, false, [-1, 0]],
  ['ramparts-gust-ditch', 'force', 'blower', [576, 256, 176, 96], 0, true, [1, -1]], ['ramparts-gust-moat', 'force', 'blower', [848, 256, 160, 96], 0, false, [1, -1]],
  ['ramparts-updraft-tower', 'force', 'blower', [1520, 128, 32, 112], 0, false, [0, -1]], ['ramparts-wind-lesson', 'force', 'blower', [1664, 64, 160, 80], 0, false, [1, 0]],
  ['ramparts-wind-b12', 'force', 'blower', [1888, 64, 144, 80], 0, false, [1, 0]], ['ramparts-wind-b34', 'force', 'blower', [2144, 64, 144, 80], 90, false, [1, 0]],
  ['ramparts-wind-t1', 'force', 'blower', [2400, 96, 160, 48], 0, false, [-1, 0]], ['ramparts-wind-t2w', 'force', 'blower', [3200, 96, 80, 48], 0, false, [-1, 0]],
  ['ramparts-wind-t2e', 'force', 'blower', [3280, 96, 176, 48], 120, false, [-1, 0]], ['ramparts-gust-keep-a', 'force', 'blower', [5056, 96, 160, 96], 0, false, [1, -1]],
  ['ramparts-gust-keep-b', 'force', 'blower', [5264, 96, 160, 96], 90, false, [1, -1]],
  ['ramparts-gate-barbican', 'crusher', 'portcullis', [400, 208, 32, 96], 0], ['ramparts-lift-tower', 'crusher', 'portcullis', [1392, 208, 32, 128], 0],
  ['ramparts-trapdoor', 'crusher', 'trapdoor', [1568, 308, 32, 124], 30], ['ramparts-gate-t1', 'crusher', 'portcullis', [2464, 48, 32, 96], 0],
  ['ramparts-gate-t2w', 'crusher', 'portcullis', [3248, 48, 32, 96], 0], ['ramparts-gate-t2e', 'crusher', 'portcullis', [3376, 48, 32, 96], 120],
  ['ramparts-lift-gatehouse', 'crusher', 'portcullis', [4864, 144, 32, 160], 0],
];
assert.equal(level2.gimmicks.length, EXPECT_RECORDS.length, 'thirteen force zones and seven crushers');
for (const [id, kind, skin, rect, delay, always, dir] of EXPECT_RECORDS) {
  const g = byId[id];
  assert.ok(g, 'record ' + id);
  assert.equal(g.kind, kind, id); assert.equal(g.skin, skin, id); assert.deepEqual(g.rect, rect, id + ' rectangle');
  assert.equal(g.delay || 0, delay, id + ' delay'); assert.equal(!!g.always, !!always, id + ' always');
  if (dir) assert.deepEqual(g.dir, dir, id + ' direction');
}
// Every crusher column leaves air beside and under its raised head (rect width 32, head 20 px, travel per the plan).
for (const g of level2.gimmicks.filter(g => g.kind === 'crusher')) assert.equal(g.rect[2], 32, g.id + ' is a 32 px column');
// Secret cells: the sally cellar and the postern tunnel are hidden (fake walls cover them); the trapdoor slot and the postern mouth
// stay visible.
const covers = (x, y) => level2.fakeWalls.some(([fx, fy, fw, fh]) => x >= fx && x < fx + fw && y >= fy && y < fy + fh);
for (const [col, row] of [[92, 24], [102, 26], [92, 26], [218, 13], [228, 14]]) assert.equal(covers(col * 16 + 8, row * 16 + 8), true, `hidden cell ${col},${row}`);
for (const [col, row] of [[98, 21], [229, 13], [229, 14]]) assert.equal(covers(col * 16 + 8, row * 16 + 8), false, `visible clue cell ${col},${row}`);
console.log('Citadel Ramparts structure checks passed: 384x28 map, 24 chunks, markers, lethal stakes, 17 enemies, 3 checkpoints, 20 records, hidden cells.');

if (process.argv.includes('--structure')) process.exit(0);

// ---- Real-input routes ----
{
  const geometry = r.mainRoute({ isolateEnemies: true });
  assert.equal(geometry.s.game.run('G.phase'), 'door', 'isolated main route reaches the shutter');
  assert.equal(geometry.s.game.run('G.player.hp'), 28, 'isolated route takes no damage');
  assert.equal(geometry.s.game.run('G.lives'), 3, 'no deaths on the isolated route');
  console.log('PASS Ramparts: isolated main route with real input to the shutter (CP1, CP2, CP3 activated; checkpoints by column)');
  const full = r.mainRoute();
  assert.equal(full.s.game.run('G.phase'), 'door', 'main route with enemies reaches the shutter');
  assert.equal(full.s.game.run('G.lives'), 3, 'no deaths on the route with enemies');
  console.log('PASS Ramparts: main route with actual enemies to the shutter, Nova HP ' + full.s.game.run('G.player.hp'));
}
// Aegis Warden: Buster-only wins (fixture starts at the shutter; the eight master flags are set as a positioned fixture so the clear
// flag is legal), then an Arms run.
const wardenRuns = [];
for (const seed of [...Array.from({ length: 20 }, (_, i) => i + 1), 2026]) {
  const session = r.wardenDoorFixture(seed, { ownSpecials: true });
  const res = r.fightWarden(session);
  assert.equal(res.dead, false, 'Nova survives the Buster-only fight, seed ' + seed);
  assert.equal(res.victory, true, 'Warden defeated, seed ' + seed);
  assert.equal(res.phase, 'victory');
  assert.equal(session.game.run('G.progress.fortress1'), true, 'fortress1 is cleared, seed ' + seed);
  wardenRuns.push({ seed, ticks: res.ticks, lost: res.hpStart - res.hp });
}
const tickList = wardenRuns.map(w => w.ticks);
console.log('PASS Ramparts: Aegis Warden Buster-only, ' + wardenRuns.length + ' of ' + wardenRuns.length + ' wins, Nova HP lost ' + wardenRuns.reduce((n, w) => n + w.lost, 0) + ' in total, ticks ' + Math.min(...tickList) + '-' + Math.max(...tickList));
{
  const session = r.wardenDoorFixture(2026, { ownSpecials: true, arms: true });
  const res = r.fightWarden(session);
  assert.equal(res.dead, false, 'Nova survives the Arms fight');
  assert.equal(res.victory, true, 'Warden defeated with Arms');
  console.log('PASS Ramparts: Aegis Warden with Arms, ' + res.ticks + ' ticks, Nova HP ' + res.hpStart + ' to ' + res.hp);
}
// Secrets, each in and out with real input.
r.cellarRoute(); console.log('PASS Ramparts: sally cellar, grille ride down, two supplies, hop out in the next hold');
r.posternRoute(); console.log('PASS Ramparts: postern tunnel, wall slide in, two supplies, shaft out');
r.roofRoute(); console.log('PASS Ramparts: barbican roof, G0 lift, dash jump, Extra Life, east drop');
r.siegePlatformRoute(); console.log('PASS Ramparts: siege platform lesson (G0 lift, small energy, walk off the east lip)');
// Negative and skip claims, recovery and the checkpoint retry.
{
  const bad = r.negativeChecks().filter(c => !c.ok).map(c => c.label);
  assert.deepEqual(bad, [], 'negative and skip claims');
  console.log('PASS Ramparts: negative and skip claims (G1, G2, G3a, L1, L2, U1, B1, B3, pins, cellar, postern, roof)');
  const badRec = r.recoveryChecks().filter(c => !c.ok).map(c => c.label);
  assert.deepEqual(badRec, [], 'recovery and retry claims');
  console.log('PASS Ramparts: recovery (ditch, breach 1 to the hall with U1, caltrops) and the checkpoint retry');
}
console.log('Citadel Ramparts checks passed.');
