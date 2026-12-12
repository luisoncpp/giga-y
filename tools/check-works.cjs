'use strict';
// Core Works checks (fortress2): authored map, markers, hazard records and checkpoint structure only.
// Structure follows docs/plans/campaign-redesign/stages/11-core-works-redesign.md.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');

const game = createGame({ botTuning: true }); // scripted fights; see game-harness.cjs
const data = game.run(`(() => {const d=LEVEL_DATA.fortress2;const rows=Array.from({length:28},()=> '');
  for(const c of d.chunks){for(let y=0;y<28;y++)rows[y]+=c[y];}
  return {rows,chunks:d.chunks.length,chunkShape:d.chunks.every(c=>c.length===28&&c.every(x=>x.length===16)),
    gimmicks:d.gimmicks,permanents:d.permanents||[],bossRoomY:d.bossRoomY===undefined?0:d.bossRoomY}})()`);
const rows = data.rows;
const at = (col, row) => rows[row][col];
const solid = ch => ch === '#' || ch === '=';
assert.equal(data.chunks, 24, 'twenty-four 16-column chunks');
assert.equal(data.chunkShape, true, 'every chunk is 16 columns by 28 rows');
assert.ok(rows.every(row => row.length === 384), 'the map is 384 columns wide');
assert.equal(data.permanents.length, 0, 'Core Works has no permanent collectibles');

// Markers: each marker character sits on exactly the cells the plan's Markers table gives.
const EXPECTED = {
  '@': [[2, 20]], w: [[20, 20], [102, 11], [304, 10]], t: [[130, 3], [342, 9]], l: [[132, 11], [274, 10]], g: [[142, 1], [150, 2], [172, 10], [218, 13]],
  h: [[160, 20]], c: [[74, 20]], s: [[92, 20], [190, 4], [318, 10]], b: [[166, 1]], J: [[178, 4], [330, 10]], H: [[290, 6]],
  C: [[62, 20], [162, 11], [204, 16]], e: [[35, 21], [106, 26]], E: [[85, 15], [108, 4], [356, 10]], P: [[88, 15], [214, 10], [358, 10]],
  L: [[68, 5], [189, 9]], B: [[379, 10]],
};
const found = {};
for (let y = 0; y < 28; y++) for (let x = 0; x < 384; x++) { const ch = at(x, y); if (!'.#^vD'.includes(ch)) (found[ch] ||= []).push([x, y]); }
const byPos = (a, b) => a[0] - b[0] || a[1] - b[1];
for (const [ch, want] of Object.entries(EXPECTED)) assert.deepEqual((found[ch] || []).slice().sort(byPos), want.slice().sort(byPos), `markers ${ch}`);
// Twenty enemies: three Walkers, two Turrets, two Lancers, four Gnats, a Crawler, three Shellguards, a Hopper, a Bomber,
// two Juggernauts and a Hive Carrier.
const ENEMY_CHARS = ['w', 't', 'l', 'g', 'c', 's', 'h', 'b', 'J', 'H'];
const enemyCount = ENEMY_CHARS.reduce((n, ch) => n + (found[ch] || []).length, 0);
assert.equal(enemyCount, 20, 'twenty enemies');
// Ground markers stand on solid support; fliers (Gnat, Bomber, Hive Carrier) float.
for (const ch of ['w', 't', 'l', 'c', 's', 'h', 'J', 'L', 'e', 'P', 'E', 'C']) for (const [x, y] of found[ch] || []) assert.ok(solid(at(x, y + 1)), `marker ${ch} at ${x},${y} stands on solid support`);
// Every enemy marker is at least 176 px (11 columns) from the checkpoint on its own floor (the same row).
const checkpoints = [[62, 20], [162, 11], [204, 16]];
for (const ch of ENEMY_CHARS) for (const [x, y] of found[ch] || []) {
  for (const [cx, cy] of checkpoints) if (cy === y && Math.abs(cx - x) < 11) assert.fail(`enemy ${ch} at ${x},${y} is within 176 px of checkpoint ${cx},${cy}`);
}
// Boss shutter and arena: col 368 rows 8-10 is the shutter; the arena rows 0-13 are copied from BOSS_ROOM over cols 368-383.
for (let y = 8; y <= 10; y++) assert.equal(at(368, y), 'D', `shutter at 368,${y}`);
assert.equal(rows.join('').split('D').length - 1, 3, 'three shutter cells');
assert.equal(data.bossRoomY, 0, 'the arena sits at the top of the map');

// Lethal surfaces: floor spikes '^' at the C2 runway and pocket, the H2 and relay spans, the relay's east spike bed, the core span,
// and the core cap's ceiling blades 'v' along row 5.
const lethal = [];
for (let y = 0; y < 28; y++) for (let x = 0; x < 384; x++) if (at(x, y) === '^') lethal.push(x + ',' + y);
const span = (c0, w, row) => Array.from({ length: w }, (_, i) => (c0 + i) + ',' + row);
const floorSpikes = [...span(142, 8, 22), ...span(150, 3, 22), ...span(140, 10, 13), ...span(106, 20, 13), ...span(238, 12, 12)];
assert.deepEqual(lethal.slice().sort(), floorSpikes.slice().sort(), 'lethal floor spikes');
const ceiling = [];
for (let y = 0; y < 28; y++) for (let x = 0; x < 384; x++) if (at(x, y) === 'v') ceiling.push(x + ',' + y);
assert.deepEqual(ceiling.sort(), span(236, 18, 5).sort(), 'core cap ceiling blades');

// Hazard records: counts and placement inside the authored map. Hard-light and frost cells are air in the authored grid.
const gimmicks = data.gimmicks;
const byKind = k => gimmicks.filter(g => g.kind === k);
assert.equal(byKind('pulse').length, 8, 'eight hard-light records');
assert.equal(byKind('collapse').length, 21, 'twenty-one frost records');
assert.equal(byKind('physics').length, 7, 'seven flux wells');
assert.equal(gimmicks.length, 36, 'thirty-six hazard records and no other kinds');
const pulseCells = byKind('pulse').flatMap(g => g.cells);
assert.equal(pulseCells.length, 57, 'fifty-five hard-light cells and the two overbuilt steps (S1)');
for (const cell of pulseCells) assert.equal(at(cell.rect[0], cell.rect[1]), '.', `hard-light cell ${cell.rect} is authored air`);
const frost = byKind('collapse');
for (const g of frost) {
  assert.ok(g.rect.every(v => v % 16 === 0), `${g.id} uses 16 px multiples`);
  assert.equal(g.shake, g.id === 'works-frost-runway-0' || g.id === 'works-frost-runway-1' ? 30 : 40, `${g.id} shake`);
}
const frostCells = frost.reduce((n, g) => n + (g.rect[2] / 16) * (g.rect[3] / 16), 0);
assert.equal(frostCells, 46, 'forty-six frost cells');
for (const g of frost) for (let c = g.rect[0] / 16; c < (g.rect[0] + g.rect[2]) / 16; c++) assert.equal(at(c, g.rect[1] / 16), '.', `${g.id} frost cell ${c} is authored air`);
for (const g of byKind('physics')) {
  assert.equal(g.rect, undefined, `${g.id} is a circle, not a rectangle`);
  assert.equal(g.skin, 'flux', `${g.id} skin`);
  // No well circle covers a checkpoint's standing centre point.
  for (const [col, row] of checkpoints) {
    const px = col * 16 + 8, py = (row + 1) * 16 - 13;
    assert.ok(Math.hypot(px - g.hub[0], py - g.hub[1]) > g.r, `${g.id} does not cover checkpoint ${col},${row}`);
  }
  assert.ok(g.hub[0] + g.r < 368 * 16, `${g.id} reaches no further than the arena door`);
}
// Checkpoint sanctuaries: three clear floor columns, no hard-light or frost cell under them, no well circle over them.
for (const [col, row] of checkpoints) {
  for (let x = col; x < col + 3; x++) {
    assert.ok(solid(at(x, row + 1)), `checkpoint ${col},${row} stands on solid floor at ${x}`);
    assert.ok(!pulseCells.some(c => c.rect[0] === x && c.rect[1] === row + 1), `no hard-light cell under checkpoint ${col},${row}`);
    assert.ok(!frost.some(g => x >= g.rect[0] / 16 && x < (g.rect[0] + g.rect[2]) / 16 && g.rect[1] / 16 === row + 1), `no frost under checkpoint ${col},${row}`);
  }
}
// Hidden cells: the overflow duct and the frost duct's far end are air painted as ground.
assert.deepEqual(JSON.parse(game.run('JSON.stringify(worksHiddenCells)')).map(r => r.slice(0, 4)), [[183, 8, 10, 2], [66, 3, 14, 3]], 'hidden rectangles');

console.log('PASS works: authored map, markers, enemies, lethal surfaces, hazard records and checkpoint sanctuaries');
