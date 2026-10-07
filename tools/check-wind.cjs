'use strict';
// Sky Turbine checks: authored map structure and records, then real-input routes (tools/wind-route.cjs).
// Structure follows docs/plans/campaign-redesign/stages/05-sky-turbine-redesign.md.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');

const game = createGame();
const data = game.run(`(() => {const d=LEVEL_DATA.wind;const rows=Array.from({length:42},()=> '');
  for(const c of d.chunks){for(let y=0;y<42;y++)rows[y]+=c[y];}
  return {rows,def:d,chunks:d.chunks.length,chunkShape:d.chunks.every(c=>c.length===42&&c.every(r=>r.length===16))}})()`);
const rows = data.rows;
const at = (col, row) => rows[row][col];
const solid = ch => ch === '#' || ch === '=';
assert.equal(data.chunks, 20); assert.equal(data.chunkShape, true, 'twenty 16x42 chunks');
assert.equal(rows[0].length, 320);
assert.equal(at(2, 38), '@'); assert.equal(at(315, 10), 'B');
assert.equal(data.def.bossRoomY, 0);
for (const row of [8, 9, 10]) assert.equal(at(304, row), 'D', 'boss shutter rows 8-10');
assert.equal(rows.join('').split('D').length - 1, 3);
assert.equal(rows.join('').split('@').length - 1, 1);
assert.equal(data.def.gates, undefined, 'no weapon gates'); assert.equal(data.def.controls, undefined, 'no weapon controls');

game.run("G.progress=defaultProgress();G.lives=3;startStage('wind');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';G.player.inv=0;");
const level = JSON.parse(game.run(`JSON.stringify({w:G.level.w,h:G.level.h,bossRoomX:G.level.bossRoomX,bossRoomY:G.level.bossRoomY,door:G.level.door,start:G.level.start,
  checkpoints:G.level.checkpoints,gimmicks:G.level.gimmicks.map(g=>({id:g.id,kind:g.kind,rect:g.rect,dir:g.dir,always:g.always,unpowered:g.unpowered,delay:g.delay,skin:g.skin,mode:g.mode,
  centerX0:g.centerX0,centerX1:g.centerX1,topY0:g.topY0,topY1:g.topY1,travelTicks:g.travelTicks,dwellTicks:g.dwellTicks})),
  materials:G.level.materials,permanents:G.level.permanents.map(p=>({id:p.id,col:p.col,floorRow:p.floorRow})),gates:G.level.gates.length,controls:G.level.controls.length})`));
assert.equal(level.w, 320); assert.equal(level.h, 42);
assert.deepEqual(level.start, { x: 40, y: 624 });
assert.equal(level.bossRoomX, 304 * 16); assert.equal(level.bossRoomY, 0, 'arena view at the top of the map');
assert.equal(level.gates + level.controls, 0);

// Checkpoints: safe floor, clear sanctuary, no wind.
const zones = level.gimmicks.filter(g => g.kind === 'force');
const inZone = (px, py, w = 16, h = 16) => zones.filter(z => px < z.rect[0] + z.rect[2] && px + w > z.rect[0] && py < z.rect[1] + z.rect[3] && py + h > z.rect[1]).map(z => z.id);
assert.deepEqual(level.checkpoints.map(c => Math.round((c.x - 8) / 16)).sort((a, b) => a - b), [89, 143, 178, 244]);
for (const c of level.checkpoints) {
  const col = Math.round((c.x - 8) / 16), row = c.y / 16 - 1;
  for (let x = col; x < col + 3; x++) {
    assert.ok(solid(at(x, row + 1)), `checkpoint floor at ${x},${row + 1}`);
    for (let y = row - 2; y <= row; y++) assert.ok('.C'.includes(at(x, y)), `checkpoint sanctuary at ${x},${y}`);
  }
  assert.deepEqual(inZone(col * 16, row * 16), [], `checkpoint ${col} is outside wind`);
}

// Markers: support under walkers, items and perched turrets; head room; items outside wind zones.
const SUPPORTED = new Set(['w', 't', 'h', 'r', 'e', 'E', 'p', 'P', 'L', 'C']);
const counts = {};
for (let y = 0; y < 42; y++) for (let x = 0; x < 304; x++) {
  const ch = at(x, y);
  if (!'wftehrEpPLC'.includes(ch)) continue;
  counts[ch] = (counts[ch] || 0) + 1;
  if (SUPPORTED.has(ch)) assert.ok(solid(at(x, y + 1)), `marker ${ch} at ${x},${y} has support`);
  if ('ePEpL'.includes(ch)) assert.deepEqual(inZone(x * 16, y * 16), [], `item ${ch} at ${x},${y} is outside wind`);
}
assert.deepEqual(counts, { w: 4, f: 6, t: 2, h: 2, r: 1, e: 4, p: 5, P: 2, E: 1, L: 1, C: 4 }, 'enemy and supply counts');
for (const [col, row] of [[132, 30], [199, 16]]) assert.equal(at(col, row + 1), '#', `turret perch under ${col},${row}`);

// Lethal floor: shredder grates only under the three dock trenches.
const spikes = [];
for (let y = 0; y < 42; y++) for (let x = 0; x < 320; x++) if (at(x, y) === '^') spikes.push([x, y]);
const grate = (c0, w) => Array.from({ length: w }, (_, i) => [c0 + i, 19]);
assert.deepEqual(spikes, [...grate(182, 7), ...grate(201, 12), ...grate(217, 4)], 'spikes only in trenches T1, T2 and T3');
for (const [c0, w] of [[182, 7], [201, 12], [217, 4]]) {
  assert.ok(solid(at(c0 - 1, 18)) && solid(at(c0 + w, 18)), `trench ${c0} edges`);
  for (let i = 0; i < w; i++) assert.equal(at(c0 + i, 18), '.', `trench ${c0} open`);
}
// Gap widths: gust dip, gallery G1 and G2, crown gust.
const run = (row, c0) => { let n = 0; while (at(c0 + n, row) === '.') n++; return n; };
assert.equal(run(39, 26), 6, 'mooring dip'); assert.equal(run(32, 100), 7, 'G1 gap'); assert.equal(run(32, 118), 4, 'G2 gap');
assert.equal(run(11, 258), 7, 'crown gust gap'); assert.equal(run(18, 201), 12, 'T2 trench'); assert.equal(run(18, 217), 4, 'T3 trench');

// Wind records: skin, directions, no wind over decks, checkpoints or items.
const byId = Object.fromEntries(level.gimmicks.map(g => [g.id, g]));
assert.equal(zones.length, 15);
for (const z of zones) assert.equal(z.skin, 'wind', z.id);
const timed = zones.filter(z => !z.always && !z.unpowered);
assert.deepEqual(timed.map(z => z.id).sort(), ['ballast-headwind', 'core-lift-1', 'core-lift-2', 'crown-gust', 'crown-lift', 'dock-gust', 'dock-headwind', 'gallery-gust', 'gallery-headwind', 'kite-gust', 'mooring-gust'].sort());
assert.deepEqual(zones.filter(z => z.always).map(z => z.id).sort(), ['gallery-return', 'intake-updraft', 'mooring-breeze']);
assert.equal(byId['gallery-fan'].unpowered, true);
for (const id of ['mooring-gust', 'gallery-gust', 'dock-gust', 'crown-gust']) assert.deepEqual(byId[id].dir, [1, 0], id + ' is a tailwind');
for (const id of ['gallery-headwind', 'dock-headwind', 'ballast-headwind', 'kite-gust']) assert.deepEqual(byId[id].dir, [-1, 0], id + ' is a headwind');
for (const id of ['intake-updraft', 'gallery-return', 'gallery-fan', 'core-lift-1', 'core-lift-2', 'crown-lift']) assert.deepEqual(byId[id].dir, [0, -1], id + ' is an updraft');
// Tailwinds start on the gap's first column, never over the take-off floor.
for (const [id, col] of [['mooring-gust', 26], ['gallery-gust', 100], ['dock-gust', 182], ['crown-gust', 258]]) assert.equal(byId[id].rect[0], col * 16, id + ' starts at the gap');
// Every updraft reaches at least a tile above the surface Nova steps onto.
for (const [id, surfaceRow] of [['intake-updraft', 32], ['gallery-return', 32], ['core-lift-1', 25], ['core-lift-2', 11]]) assert.ok(byId[id].rect[1] <= (surfaceRow - 1) * 16, id + ' extends above its surface');
// Airship deck: flush with the dock floor, inside the T2 trench span, never under wind.
const deck = byId['dock-deck'];
assert.equal(deck.kind, 'platform'); assert.equal(deck.mode, 'shuttle'); assert.equal(deck.topY0, 18 * 16);
assert.equal(deck.centerX0 - 16, 201 * 16); assert.equal(deck.centerX1 + 16, 213 * 16);
assert.deepEqual(inZone(deck.centerX0 - 16, deck.topY0, deck.centerX1 - deck.centerX0 + 32, 8), [], 'no wind over the airship deck');

// Spring vents: two ordinary solid cells, one tile above their floor, headroom above.
const vents = level.gimmicks.filter(g => g.kind === 'bounce');
assert.deepEqual(vents.map(v => v.id).sort(), ['core-vent', 'crown-vent', 'intake-vent']);
for (const v of vents) {
  const col = v.rect[0] / 16, row = v.rect[1] / 16;
  assert.deepEqual(v.rect.slice(2), [32, 16], v.id + ' size'); assert.equal(v.skin, 'vent', v.id + ' skin');
  for (const x of [col, col + 1]) { assert.equal(at(x, row), '#', `${v.id} pad cell ${x}`); assert.ok(solid(at(x, row + 1)), `${v.id} stands on its floor`); assert.equal(at(x, row - 1), '.', `${v.id} headroom`); }
}

// Coil and fan: the coil is a nonsolid cell under the balcony slab and powers the gallery fan.
assert.deepEqual(level.materials.map(m => [m.id, m.kind, m.rect, m.powers]), [['gallery-fan-coil', 'coil', [113, 33, 1, 1], 'gallery-fan']]);
assert.equal(at(113, 33), '.'); assert.equal(at(113, 32), '#', 'coil sits under the balcony slab');

// Permanents sit on supported cells with head room, outside wind.
assert.deepEqual(level.permanents.map(p => [p.id, p.col, p.floorRow]), [['heart-wind', 230, 6], ['armor-boots', 219, 28]]);
for (const p of level.permanents) {
  assert.ok(solid(at(p.col, p.floorRow)), p.id + ' support'); assert.equal(at(p.col, p.floorRow - 1), '.'); assert.equal(at(p.col, p.floorRow - 2), '.');
}
assert.deepEqual(inZone(219 * 16, 27 * 16), [], 'the Boots capsule is outside the tunnel wind');
assert.deepEqual(inZone(230 * 16, 5 * 16), [], 'the Heart is outside the kite gust');
console.log('Sky Turbine structure checks passed: 320x42 map, checkpoints, markers, trenches, zones, vents, deck, coil and permanents.');

if (process.argv.includes('--structure')) process.exit(0);
// Real-input routes (tools/wind-route.cjs).
require('./wind-route.cjs').runChecks();
