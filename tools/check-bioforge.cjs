'use strict';
// Overgrown Bioforge checks: authored map, markers, hazard records and checkpoint structure, then the runtime contracts that need no scripted route (`--structure` stops after the structure).
// Structure follows docs/plans/campaign-redesign/stages/08-overgrown-bioforge-redesign.md.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');

const game = createGame();
game.run("G.progress=defaultProgress();G.lives=3;G.checkpoint=null;startStage('nature');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';G.player.inv=0;");

// JSON round trip: the harness returns objects from the game's VM realm, which deepStrictEqual rejects (different prototypes).
const map = JSON.parse(JSON.stringify(game.run(`(() => {const L=G.level;const rows=Array.from({length:L.h},(_,y)=>Array.from({length:L.w},(_,x)=>x));return {w:L.w,h:L.h,bossRoomY:L.bossRoomY,bossRoomX:L.bossRoomX,door:L.door,start:L.start,
  checkpoints:L.checkpoints.map(cp=>[Math.round((cp.x-8)/16),Math.round((cp.y-16)/16)]).sort((a,b)=>a[0]-b[0]),
  spawns:L.spawns.map(sp=>[sp.k,Math.round((sp.x-8)/16),Math.round((sp.y-16)/16)]),
  permanents:L.permanents.map(p=>({id:p.id,col:p.col,floorRow:p.floorRow,clueRect:p.clueRect})),
  materials:L.materials.map(m=>({id:m.id,kind:m.kind,rect:m.rect})),
  fakeWalls:L.fakeWalls.length,
  tiles:Array.from({length:L.h},(_,y)=>Array.from({length:L.w},(_,x)=>tileAt2(L,x,y)))}})()`)));

// Map dimensions, start, door and arena (the door sits in rows 14-16 of col 304, so bossRoomY is 96).
assert.equal(map.w, 320, 'map is 320 tiles wide');
assert.equal(map.h, 28, 'map is 28 rows high');
assert.deepEqual(map.start, { x: 40, y: 272 }, 'start at col 2, feet on row 17');
assert.equal(map.door.col, 304, 'door column');
assert.deepEqual([map.door.top, map.door.bot], [14, 16], 'door rows 14-16');
assert.equal(map.bossRoomY, 96, 'middle-band arena view');
assert.equal(map.bossRoomX, 304 * 16, 'arena column');

// Checkpoints: CP1-4 at the plan's coordinates, each with three clear columns on permanent floor and no hazard in the two rows above.
assert.deepEqual(map.checkpoints, [[43, 16], [104, 6], [184, 24], [233, 18]], 'checkpoint columns and rows');
const T = { empty: 0, solid: 1, alt: 2, spike: 3, spiked: 4 };
const tileOf = (x, y) => map.tiles[y][x];
// Same window as tools/check-stages.cjs: the checkpoint column and the two to its right (CP 3 sits in the Plunge's west column).
for (const [col, row] of map.checkpoints) {
  for (let x = col; x <= col + 2; x++) {
    assert.ok([T.solid, T.alt].includes(tileOf(x, row + 1)), `checkpoint ${col},${row} floor is solid`);
    assert.equal(tileOf(x, row), T.empty, `checkpoint ${col},${row} stands in air`);
    for (let dy = 1; dy <= 2; dy++) assert.notEqual(tileOf(x, row - dy), T.spike, `no thorn two rows above checkpoint ${col},${row}`);
  }
}

// Start, permanents and markers. Every enemy marker stands on air; grounded enemies have solid support (the Hive Carrier flies).
const permanents = Object.fromEntries(map.permanents.map(p => [p.id, p]));
assert.equal(permanents['heart-nature'].col, 173, 'heart column');
assert.equal(permanents['heart-nature'].floorRow, 19, 'heart floor row');
assert.equal(tileOf(173, 19), T.solid, 'heart stands on solid row 19');
assert.equal(tileOf(173, 18), T.empty, 'heart is in air at row 18');
assert.equal(permanents['armor-helmet'].col, 15, 'helmet column');
assert.equal(permanents['armor-helmet'].floorRow, 5, 'helmet floor row');
assert.equal(tileOf(15, 5), T.solid, 'helmet stands on the crown floor');
assert.equal(tileOf(15, 4), T.empty, 'helmet in the crown air');
assert.deepEqual(permanents['heart-nature'].clueRect, [162, 17, 1, 2], 'heart clue rect is the bramble plug');
assert.deepEqual(permanents['armor-helmet'].clueRect, [21, 5, 4, 1], 'helmet clue rect is the funnel mouth');

for (const [k, col, row] of map.spawns) {
  if (k === 'B' || k === 'e' || k === 'E' || k === 'P' || k === 'L' || k === 'p' || k === 'C' || k === '@') continue;
  assert.equal(tileOf(col, row), T.empty, `marker ${k} at ${col},${row} is air`);
  if (k !== 'H' && k !== 'f' && k !== 'b') assert.ok([T.solid, T.alt].includes(tileOf(col, row + 1)) || (k === 't'), `grounded marker ${k} at ${col},${row} has support`);
}
const enemyCount = map.spawns.filter(([k]) => 'wftHhclbt'.includes(k)).length;
assert.equal(enemyCount, 11, 'eleven enemies: two Walkers, two Drones, one Hive Carrier, two Turrets, Crawler, Lancer, Hopper, Bomber');

// Materials: the doorway hedge, the heart plug and the brittle ceiling are air in the authored map, so the bramble removal is
// the only way their cells change.
const bramble = Object.fromEntries(map.materials.map(m => [m.id, m]));
assert.equal(bramble['bioforge-hedge'].kind, 'bramble', 'doorway hedge is bramble');
assert.deepEqual(bramble['bioforge-hedge'].rect, [40, 14, 1, 3], 'hedge rect');
assert.equal(bramble['bioforge-well-plug'].kind, 'bramble', 'heart plug is bramble');
assert.deepEqual(bramble['bioforge-well-plug'].rect, [162, 17, 1, 2], 'plug rect');
assert.equal(bramble['bioforge-crown-brittle-1'].kind, 'brittle', 'crown brittle cell');
assert.equal(bramble['bioforge-crown-brittle-2'].kind, 'brittle', 'second crown brittle cell');
// The loader claims material cells as cracked-block tiles (T_CRACK, 10 in src/world.ts), so a material cell reads as that claim or air.
const T_CRACK = 10;
for (const m of map.materials) for (let y = m.rect[1]; y < m.rect[1] + m.rect[3]; y++) for (let x = m.rect[0]; x < m.rect[0] + m.rect[2]; x++) {
  assert.ok([T.empty, T_CRACK].includes(tileOf(x, y)), `material ${m.id} cell ${x},${y} is air or its claimed block`);
}
assert.equal(map.fakeWalls, 3, 'crown room, loft and brittle cells sit behind fake walls');

// Records: snappers bite over air and their trigger zones are air, caps stand on solid cells, updrafts and fungus pads are fixed.
const gimmicks = JSON.parse(JSON.stringify(game.run(`G.level.gimmicks.map(g=>({id:g.id,kind:g.kind,skin:g.skin,rect:g.rect,trigger:g.trigger,tell:g.tell,active:g.active,rest:g.rest,delay:g.delay,always:g.always,dir:g.dir}))`)));
const cells = (rect) => { const out = []; for (let y = rect[1] / 16; y < (rect[1] + rect[3]) / 16; y++) for (let x = rect[0] / 16; x < (rect[0] + rect[2]) / 16; x++) out.push([x, y]); return out; };
const snappers = gimmicks.filter(g => g.kind === 'strike' && g.skin === 'snapper');
assert.equal(snappers.length, 11, 'eleven thorn snappers');
for (const s of snappers) {
  assert.equal(s.tell, 18, `${s.id} tell 18`); assert.equal(s.active, 10, `${s.id} active 10`); assert.equal(s.rest, 72, `${s.id} rest 72`);
  for (const [x, y] of cells(s.trigger)) assert.notEqual(tileOf(x, y), T.solid, `${s.id} trigger zone is not solid`);
}
const caps = gimmicks.filter(g => g.kind === 'bounce' && g.skin === 'fungus');
assert.equal(caps.length, 4, 'four fungus caps');
for (const c of caps) for (const [x, y] of cells(c.rect)) assert.ok([T.solid, T.alt].includes(tileOf(x, y)), `${c.id} cell ${x},${y} is solid`);
const updrafts = gimmicks.filter(g => g.kind === 'force' && g.skin === 'spore');
assert.equal(updrafts.length, 3, 'three spore updrafts');
assert.deepEqual(updrafts.map(u => u.id).sort(), ['bioforge-spore-crown', 'bioforge-spore-hall', 'bioforge-spore-scaffold'], 'updraft ids');
assert.equal(updrafts.find(u => u.id === 'bioforge-spore-scaffold').always, true, 'scaffold updraft is always on');
assert.equal(updrafts.find(u => u.id === 'bioforge-spore-hall').delay, 0, 'root hall updraft is timed');

// No other stage hazards on this map: no conveyors, crushers, platforms or pulse blocks.
assert.equal(gimmicks.filter(g => ['conveyor', 'crusher', 'platform', 'pulse', 'collapse', 'tremor', 'physics'].includes(g.kind)).length, 0, 'no unrelated hazard kinds');

console.log('Overgrown Bioforge structure checks passed: 320x28 map, start, middle-band arena, four checkpoints, eleven enemies, permanents, materials, eleven snappers, four caps and three updrafts.');

if (process.argv.includes('--structure')) process.exit(0);

// Everything below drives the real runtime: the triggered snapper contract, then the checks that need no scripted route.
const { advance, startFresh } = require('./stage-harness.cjs');
const snapExpr = id => `(()=>{const q=G.level.gimmicks.find(q=>q.id==='bioforge-snap-${id}');return q.state+':'+q.snapT})()`;
const hedgeGone = "(()=>{const m=G.level.materials.find(m=>m.id==='bioforge-hedge');return m.gone?m.gone.join():'none'})()";

// ---- Triggered snapper: clock, bite, push-out and what it chews, through real ticks ----
{
  // Clock: tell 18, active 10, rest 72, one armed tick, then it re-triggers for as long as Giga stays inside the trigger zone.
  const s = startFresh('nature', { isolateEnemies: true }), g = s.game;
  advance(s, [], 180);
  g.run('G.player.x=150-7;G.player.y=272-26;G.player.onGround=true;G.player.vy=0;G.camx=22;G.camy=96;');
  const seq = [];
  for (let t = 0; t < 230; t++) { advance(s, [], 1); seq.push(g.run(snapExpr('a')).split(':')[0]); }
  const rle = []; for (const name of seq) { if (rle.length && rle[rle.length - 1][0] === name) rle[rle.length - 1][1]++; else rle.push([name, 1]); }
  assert.equal(JSON.stringify(rle.slice(0, 7)), JSON.stringify([['tell', 18], ['active', 10], ['rest', 72], ['armed', 1], ['tell', 18], ['active', 10], ['rest', 72]]), 'snapper clock: ' + JSON.stringify(rle));

  // Leaving the trigger zone: the snap in progress still happens, then it stays armed and harmless until Giga enters again.
  const t = startFresh('nature', { isolateEnemies: true }), h = t.game;
  advance(t, [], 180);
  h.run('G.player.x=150-7;G.player.y=272-26;G.player.onGround=true;G.player.vy=0;G.camx=22;G.camy=96;');
  for (let i = 0; i < 12; i++) advance(t, [], 1);
  assert.equal(h.run(snapExpr('a')).split(':')[0], 'tell', 'tell has begun');
  h.run('G.player.x=60-7;G.player.vx=0;');
  const after = []; for (let i = 0; i < 200; i++) { advance(t, [], 1); after.push(h.run(snapExpr('a')).split(':')[0]); }
  assert.equal(JSON.stringify(after.slice(0, 7)), JSON.stringify(['tell', 'tell', 'tell', 'tell', 'tell', 'tell', 'active']), 'the tell runs its last 6 ticks after Giga left, then bites');
  assert.equal(after.filter(n => n === 'active').length, 10, 'one bite of 10 ticks');
  assert.equal(after.filter(n => n === 'rest').length, 72, 'one rest of 72 ticks');
  assert.equal(after.slice(-60).every(n => n === 'armed'), true, 'then armed and idle while Giga stays out');
  h.run('G.player.x=150-7;G.player.vx=0;'); advance(t, [], 1);
  assert.equal(h.run(snapExpr('a')).split(':')[0], 'tell', 'entering the zone again starts a new tell');

  // Bite: 3 damage to Giga once, a push of 4 px per tick on every overlapping tick (also while invulnerable), the hedge chewed on the
  // first active tick and not before.
  const u = startFresh('nature', { isolateEnemies: true }), k = u.game;
  advance(u, [], 180);
  k.run('G.player.x=600-7;G.player.y=272-26;G.player.onGround=true;G.player.vy=0;G.camx=472;G.camy=96;');
  let guard = 0;
  while (!k.run(snapExpr('b')).startsWith('active') && guard++ < 40) {
    assert.equal(k.run('tileAt2(G.level,40,15)'), k.run('T_CRACK'), 'hedge stays solid through the tell');
    advance(u, [], 1);
  }
  assert.equal(k.run(snapExpr('b')), 'active:0', 'bite begins');
  assert.equal(k.run('tileAt2(G.level,40,15)===T_EMPTY&&tileAt2(G.level,40,14)===T_EMPTY&&tileAt2(G.level,40,16)===T_EMPTY'), true, 'the first active tick chews every hedge cell');
  assert.equal(k.run('G.player.hp'), 28, 'Giga stood outside the bite');
  k.run('G.player.x=630-7;G.player.vx=0;');
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const b = k.run('({x:G.player.x,hp:G.player.hp,inv:G.player.inv})'); advance(u, [], 1); const a = k.run('({x:G.player.x,hp:G.player.hp,inv:G.player.inv})');
    rows.push({ dx: a.x - b.x, dhp: a.hp - b.hp, inv: a.inv, overlapped: b.x + 14 > 624 });
  }
  assert.equal(rows[0].dhp, -3, 'the bite deals 3');
  assert.equal(rows[0].inv, 80, 'Giga is then invulnerable');
  assert.equal(rows.slice(1).every(row => row.dhp === 0), true, 'one bite hurts once');
  const pushed = rows.filter(row => row.overlapped);
  assert.ok(pushed.length >= 3 && pushed.every(row => row.dx <= -4 + 1e-9), 'every overlapping tick pushes Giga out at 4 px or more, invulnerable or not: ' + JSON.stringify(rows));
  assert.equal(rows.filter(row => !row.overlapped).every(row => Math.abs(row.dx) < 1), true, 'the push stops once she is clear');

  // Ordinary enemies in the bite take 3 once: a Walker (3 HP) dies, a Turret (4 HP) is left with 1 and is not bitten again.
  const v = startFresh('nature', { isolateEnemies: true }), m = v.game;
  advance(v, [], 180);
  m.run('G.player.x=150-7;G.player.y=272-26;G.player.onGround=true;G.player.vy=0;G.camx=22;G.camy=96;window.T1=new Turret(176,272);window.W1=new Walker(184,272);G.ents.push(T1,W1);');
  for (let i = 0; i < 18; i++) advance(v, [], 1);
  assert.equal(m.run('T1.hp===4&&W1.hp===3&&!W1.dead'), true, 'nothing is hurt during the tell');
  for (let i = 0; i < 10; i++) advance(v, [], 1);
  assert.equal(m.run('T1.hp===1&&!T1.dead&&W1.dead'), true, 'the bite kills a Walker and leaves a Turret at 1 HP, once');
  console.log('PASS snapper: tell 18 / bite 10 / rest 72 clock, runs on after Giga leaves and stays armed until she returns, 3 damage once, 4 px push on every overlapping tick (also invulnerable), the hedge chewed on the first active tick, ordinary enemies bitten for 3 once');
}
