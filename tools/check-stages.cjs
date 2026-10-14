'use strict';
// Structural checks are conditional: legacy maps remain bootable while each
// campaign map is expanded. No authored route or map content is generated here.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { startFresh, advance, drive } = require('./stage-harness.cjs');
const TARGETS = ['intro', 'fire', 'ice', 'elec', 'wind', 'earth', 'water', 'nature', 'gravity', 'fortress1', 'fortress2', 'final'];
const SAFE = new Set(['.', '@', 'C', '#', '=', 'i']);
const fail = (id, message) => { throw new Error(`${id}: ${message}`); };
const TALL = { nature: [[43, 16], [104, 6], [184, 24], [233, 18]], fire: [[53, 24], [112, 24], [193, 10]], intro: [[76, 22], [154, 22], [210, 10]], ice: [[67, 17], [138, 24], [202, 24]], elec: [[80, 24], [161, 10], [250, 24]], wind: [[89, 31], [143, 31], [178, 17], [244, 17]], earth: [[106, 22], [180, 24], [236, 10]], water: [[92, 10], [146, 16], [202, 10], [266, 24]], gravity: [[70, 6], [120, 16], [58, 24], [178, 24]], fortress1: [[67, 20], [163, 8], [240, 18]], fortress2: [[62, 20], [162, 11], [204, 16]], final: [[93, 15], [147, 23], [42, 6], [118, 6], [202, 6]] };
// Map height in rows for the tall stages (the rest use 28).
const MAP_ROWS = { wind: 42 };
// Rows the boss room is shifted down by (the Glacier lair sits at the bottom of the map).
const ARENA_ROW = { ice: 14, elec: 14, water: 14, nature: 6, gravity: 14 };
function verifyExpanded(game, id, layout = TALL[id]) {
  const expectedHeight = layout ? MAP_ROWS[id] || 28 : 14;
  const { rows, width, loaded, themeOk, musicOk, bossOk, chunksOk } = game.run(`(() => {const d=LEVEL_DATA[${JSON.stringify(id)}];const h=Math.max(14,...d.chunks.map(ch=>ch.length));const r=Array.from({length:h},()=> '');let chunksOk=h===${expectedHeight}&&d.chunks.every(ch=>ch.length===h&&ch.every(x=>typeof x==='string'&&x.length===16));for(const ch of d.chunks){for(let y=0;y<h;y++)r[y]+=ch[y];}startStage(${JSON.stringify(id)});return {rows:r,width:G.level.w,loaded:{width:G.level.w,height:G.level.h,id:G.level.id},chunksOk,themeOk:!!d.theme&&!!THEMES[d.theme],musicOk:!!d.music&&!!SONGS[d.music],bossOk:!!d.boss&&typeof BOSS_TYPES[d.boss]==='function'}})()`);
  const expectedWidth = ['fortress1', 'fortress2', 'final'].includes(id) ? 384 : 320;
  if (width !== expectedWidth) fail(id, `expanded width ${width}, expected ${expectedWidth}`);
  if (!chunksOk) fail(id, `map must use 16x${expectedHeight} chunks`);
  const starts = rows.join('').split('@').length - 1, bosses = rows.join('').split('B').length - 1;
  if (starts !== 1) fail(id, `expected one start marker, found ${starts}`);
  if (bosses !== 1) fail(id, `expected one boss marker, found ${bosses}`);
  const startRow = id === 'elec' ? 24 : id === 'wind' ? 38 : id === 'nature' ? 16 : id === 'gravity' ? 6 : (id === 'fortress1' || id === 'fortress2') ? 20 : id === 'final' ? 15 : 10;
  const startCol = id === 'final' ? 50 : 2;
  if (rows[startRow][startCol] !== '@') fail(id, `start marker must be at column ${startCol}, row ${startRow}`);
  const doorCol = width - 16 === 304 ? 304 : 368, bossCol = doorCol + 11, arena = (layout && ARENA_ROW[id]) || 0;
  if (rows.join('').split('D').length - 1 !== 3) fail(id, 'expected exactly three shutter cells');
  for (const row of [8, 9, 10]) if (rows[arena + row][doorCol] !== 'D') fail(id, `shutter missing at ${doorCol},${arena + row}`);
  if (rows[arena + 10][bossCol] !== 'B') fail(id, `boss marker missing at ${bossCol},${arena + 10}`);
  const checkpoints = layout || (width === 320 ? [[96, 10], [208, 10]] : [[80, 10], [176, 10], [272, 10]]);
  for (const [col, row] of checkpoints) {
    if (rows[row][col] !== 'C') fail(id, `checkpoint missing at ${col},${row}`);
    for (let x = col; x < col + 3; x++) {
      if (!['#', '=', 'i'].includes(rows[row + 1][x])) fail(id, `checkpoint lacks safe floor at ${x},${row + 1}`);
      if (!SAFE.has(rows[row][x]) || rows[row][x] === 'D') fail(id, `checkpoint sanctuary occupied at ${x},${row}`);
      if (rows.slice(Math.max(0, row - 2), row + 1).some(line => !SAFE.has(line[x]) || ['^', 'v', '~'].includes(line[x]))) fail(id, `checkpoint sanctuary occupied or hazardous at ${x}`);
    }
  }
  if (loaded.width !== width || loaded.height !== expectedHeight || loaded.id !== id) fail(id, 'loadLevel metadata does not match authored map');
  if (!themeOk) fail(id, 'unknown theme reference');
  if (!musicOk) fail(id, 'unknown song reference');
  if (!bossOk) fail(id, 'unknown boss constructor reference');
  return true;
}
function verifyExpandedFixture() {
  const game = createGame();
  const rows = Array.from({ length: 14 }, () => Array(320).fill('.'));
  rows[10][2] = '@'; rows[10][96] = 'C'; rows[10][208] = 'C'; rows[11].fill('#');
  for (const y of [8, 9, 10]) rows[y][304] = 'D';
  rows[10][315] = 'B';
  const chunks = Array.from({ length: 20 }, (_, c) => rows.map(row => row.slice(c * 16, (c + 1) * 16).join('')));
  game.run(`LEVEL_DATA.intro.chunks=${JSON.stringify(chunks)};LEVEL_DATA.intro.gimmicks=[];LEVEL_DATA.intro.materials=[];`);
  verifyExpanded(game, 'intro', null);
  game.run("G.progress=defaultProgress();G.lives=3;startStage('intro');for(let i=0;i<180;i++)tick();");
  assert.equal(game.run("G.state==='play'&&G.phase==='play'&&G.player.state==='normal'&&G.player.hp===G.player.maxhp&&G.player.weapon===0"), true, 'temporary expanded map actual-runtime boot');
  console.log('PASS stages: isolated expanded-map structure and actual boot fixture');
}
// Harness fixtures: one-tick jump must be a real rising edge; sustained input
// must not retrigger it. A lethal tile and an out-of-map placement exercise
// the driver's failure reporting without health or invincibility overrides.
function verifyDriver() {
  const session = startFresh('intro');
  advance(session, ['jump'], 1);
  assert.equal(session.game.run("btnp('jump')"), true, 'jump press edge');
  advance(session, ['jump'], 1);
  assert.equal(session.game.run("btnp('jump')"), false, 'held jump has no repeated press edge');
  const lethal = startFresh('intro');
  lethal.game.run(`G.state='play';G.phase='play';G.pt=100;G.player.state='normal';const P=G.player;const tx=Math.floor((P.x+7)/16),ty=Math.floor((P.y+P.h-2)/16);G.level.t[ty*G.level.w+tx]=T_SPIKE;`);
  assert.throws(() => advance(lethal, [], 1), /Player died/, 'driver catches actual lethal tile death');
  const bounds = startFresh('intro');
  bounds.game.run('G.player.x=G.level.w*16+1');
  assert.throws(() => advance(bounds, [], 1), /horizontal map bounds/, 'driver catches end-bound violations');
}
verifyDriver();
console.log('PASS stages: real input edges, death detection, and horizontal bounds');
verifyExpandedFixture();
const game = createGame();
for (const id of TARGETS) {
  const hasMap = game.run(`!!(LEVEL_DATA[${JSON.stringify(id)}]&&Array.isArray(LEVEL_DATA[${JSON.stringify(id)}].chunks))`);
  if (!hasMap) { console.log('PENDING stages:', id, 'map unavailable'); continue; }
  const width = game.run(`(() => {const d=LEVEL_DATA[${JSON.stringify(id)}];return d.chunks.reduce((n,c)=>n+Math.max(...c.map(r=>r.length)),0)})()`);
  if (![320, 384].includes(width)) { console.log('PENDING stages:', id, `current width ${width}; expanded map not available`); continue; }
  verifyExpanded(game, id);
  const session = startFresh(id, { isolateEnemies: true });
  // Arrival uses the runtime warp and fixed tick flow. Enemy isolation affects
  // only ordinary enemy spawn records; platforms, tiles, hazards and clocks run.
  drive(session, [{ buttons: [], ticks: 180 }], { maxTotalTicks: 180 });
  const s = session.game.run('({phase:G.phase,state:G.state,player:G.player.state,hp:G.player.hp,maxhp:G.player.maxhp,weapon:G.player.weapon})');
  assert.equal(s.state, 'play'); assert.equal(s.phase, 'play'); assert.equal(s.player, 'normal');
  assert.equal(s.hp, s.maxhp); assert.equal(s.weapon, 0);
  console.log('PASS stages: expanded map structure and actual baseline boot', id, `${width}x${TALL[id] ? MAP_ROWS[id] || 28 : 14}`);
}
