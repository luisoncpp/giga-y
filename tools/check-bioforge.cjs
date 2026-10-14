'use strict';
// Overgrown Bioforge checks: authored map and records (structure; `--structure` stops there), then, through the real runtime and real
// input (routes in tools/bioforge-route.cjs): the triggered snapper and bramble contracts, the Verdant Hornet fights, the whole route
// with and without enemies through the door, boss and Hive Needle reward, every secret in and out (positioned fixtures for the crown
// funnel, the crown loft and the Root Well), negative skip and rush checks, recovery and every checkpoint retry (about half a minute).
// Structure follows docs/plans/campaign-redesign/stages/08-overgrown-bioforge-redesign.md (Terrain rectangles, Markers and
// permanents, Checkpoints, door and arena, Materials, Hazard and platform records).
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

// Everything below drives the real runtime (tools/bioforge-route.cjs): hazard contracts, the whole stage with and without enemies,
// the Verdant Hornet and its reward, every secret in and out, negatives, recovery and checkpoint retries.
const { advance, startFresh } = require('./stage-harness.cjs');
const r = require('./bioforge-route.cjs');
const snapExpr = id => `(()=>{const q=G.level.gimmicks.find(q=>q.id==='bioforge-snap-${id}');return q.state+':'+q.snapT})()`;
const hedgeGone = "(()=>{const m=G.level.materials.find(m=>m.id==='bioforge-hedge');return m.gone?m.gone.join():'none'})()";

// ---- Triggered snapper: clock, bite, push-out and what it chews, through real ticks ----
{
  // Clock: tell 18, active 10, rest 72, one armed tick, then it re-triggers for as long as Nova stays inside the trigger zone.
  const s = startFresh('nature', { isolateEnemies: true }), g = s.game;
  advance(s, [], 180);
  g.run('G.player.x=150-7;G.player.y=272-26;G.player.onGround=true;G.player.vy=0;G.camx=22;G.camy=96;');
  const seq = [];
  for (let t = 0; t < 230; t++) { advance(s, [], 1); seq.push(g.run(snapExpr('a')).split(':')[0]); }
  const rle = []; for (const name of seq) { if (rle.length && rle[rle.length - 1][0] === name) rle[rle.length - 1][1]++; else rle.push([name, 1]); }
  assert.equal(JSON.stringify(rle.slice(0, 7)), JSON.stringify([['tell', 18], ['active', 10], ['rest', 72], ['armed', 1], ['tell', 18], ['active', 10], ['rest', 72]]), 'snapper clock: ' + JSON.stringify(rle));

  // Leaving the trigger zone: the snap in progress still happens, then it stays armed and harmless until Nova enters again.
  const t = startFresh('nature', { isolateEnemies: true }), h = t.game;
  advance(t, [], 180);
  h.run('G.player.x=150-7;G.player.y=272-26;G.player.onGround=true;G.player.vy=0;G.camx=22;G.camy=96;');
  for (let i = 0; i < 12; i++) advance(t, [], 1);
  assert.equal(h.run(snapExpr('a')).split(':')[0], 'tell', 'tell has begun');
  h.run('G.player.x=60-7;G.player.vx=0;');
  const after = []; for (let i = 0; i < 200; i++) { advance(t, [], 1); after.push(h.run(snapExpr('a')).split(':')[0]); }
  assert.equal(JSON.stringify(after.slice(0, 7)), JSON.stringify(['tell', 'tell', 'tell', 'tell', 'tell', 'tell', 'active']), 'the tell runs its last 6 ticks after Nova left, then bites');
  assert.equal(after.filter(n => n === 'active').length, 10, 'one bite of 10 ticks');
  assert.equal(after.filter(n => n === 'rest').length, 72, 'one rest of 72 ticks');
  assert.equal(after.slice(-60).every(n => n === 'armed'), true, 'then armed and idle while Nova stays out');
  h.run('G.player.x=150-7;G.player.vx=0;'); advance(t, [], 1);
  assert.equal(h.run(snapExpr('a')).split(':')[0], 'tell', 'entering the zone again starts a new tell');

  // Bite: 3 damage to Nova once, a push of 4 px per tick on every overlapping tick (also while invulnerable), the hedge chewed on the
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
  assert.equal(k.run('G.player.hp'), 28, 'Nova stood outside the bite');
  k.run('G.player.x=630-7;G.player.vx=0;');
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const b = k.run('({x:G.player.x,hp:G.player.hp,inv:G.player.inv})'); advance(u, [], 1); const a = k.run('({x:G.player.x,hp:G.player.hp,inv:G.player.inv})');
    rows.push({ dx: a.x - b.x, dhp: a.hp - b.hp, inv: a.inv, overlapped: b.x + 14 > 624 });
  }
  assert.equal(rows[0].dhp, -3, 'the bite deals 3');
  assert.equal(rows[0].inv, 80, 'Nova is then invulnerable');
  assert.equal(rows.slice(1).every(row => row.dhp === 0), true, 'one bite hurts once');
  const pushed = rows.filter(row => row.overlapped);
  assert.ok(pushed.length >= 3 && pushed.every(row => row.dx <= -4 + 1e-9), 'every overlapping tick pushes Nova out at 4 px or more, invulnerable or not: ' + JSON.stringify(rows));
  assert.equal(rows.filter(row => !row.overlapped).every(row => Math.abs(row.dx) < 1), true, 'the push stops once she is clear');

  // Ordinary enemies in the bite take 3 once: a Walker (3 HP) dies, a Turret (4 HP) is left with 1 and is not bitten again.
  const v = startFresh('nature', { isolateEnemies: true }), m = v.game;
  advance(v, [], 180);
  m.run('G.player.x=150-7;G.player.y=272-26;G.player.onGround=true;G.player.vy=0;G.camx=22;G.camy=96;window.T1=new Turret(176,272);window.W1=new Walker(184,272);G.ents.push(T1,W1);');
  for (let i = 0; i < 18; i++) advance(v, [], 1);
  assert.equal(m.run('T1.hp===4&&W1.hp===3&&!W1.dead'), true, 'nothing is hurt during the tell');
  for (let i = 0; i < 10; i++) advance(v, [], 1);
  assert.equal(m.run('T1.hp===1&&!T1.dead&&W1.dead'), true, 'the bite kills a Walker and leaves a Turret at 1 HP, once');
  console.log('PASS snapper: tell 18 / bite 10 / rest 72 clock, runs on after Nova leaves and stays armed until she returns, 3 damage once, 4 px push on every overlapping tick (also invulnerable), the hedge chewed on the first active tick, ordinary enemies bitten for 3 once');
}

// ---- Bramble: Blaze burns and spreads, Gale cuts one cell per leg, every other shot deflects, the bite chews ----
{
  // Blaze Arc through real input: the fireball burns the top cell of the hedge, the fire spreads to a touching cell every 6 ticks.
  const d = r.section(575, 272, { setup: 'G.progress.mantis=true;G.progress.raptor=true;' }), g = d.s.game;
  r.selectWeapon(d, 1);
  d.step(['right']); d.step(['shoot']);
  const times = []; let last = 'none';
  for (let t = 0; t < 60; t++) { d.step(); const now = g.run(hedgeGone); if (now !== last) { times.push([t, now]); last = now; } }
  assert.equal(JSON.stringify(times.map(x => x[1])), JSON.stringify(['true,false,false', 'true,true,false', 'true,true,true']), 'the fire spreads from the cell it hit along the hedge: ' + JSON.stringify(times));
  assert.equal(times[1][0] - times[0][0], 6, 'spread takes 6 ticks'); assert.equal(times[2][0] - times[1][0], 6, 'and 6 more');
  assert.equal(g.run("G.level.materials.find(m=>m.id==='bioforge-hedge').shattered&&tileAt2(G.level,40,14)===T_EMPTY&&tileAt2(G.level,40,15)===T_EMPTY&&tileAt2(G.level,40,16)===T_EMPTY"), true, 'a burned hedge is open');

  // Gale Cutter through real input: the outbound blade cuts one cell, the return leg one more; never two in one leg.
  const e = r.section(575, 272, { setup: 'G.progress.mantis=true;G.progress.raptor=true;' }), h = e.s.game;
  r.selectWeapon(e, 4);
  e.step(['right']); e.step(['shoot']);
  const legs = { out: 0, return: 0 }; let count = 0, flight = 'out';
  for (let t = 0; t < 60; t++) {
    const before = h.run("(()=>{const s=G.pshots.find(s=>s.kind==='gale');return s?s.flight:null})()");
    e.step();
    const gone = (h.run(hedgeGone).match(/true/g) || []).length;
    if (before) flight = before;
    if (gone > count) { assert.equal(gone - count, 1, 'a leg cuts one cell'); legs[flight]++; count = gone; }
  }
  assert.equal(JSON.stringify(legs), JSON.stringify({ out: 1, return: 1 }), 'one cell on the way out and one on the way back');
  assert.equal(h.run(hedgeGone), 'false,true,true', 'the top cell is left: one cast does not open the hedge');
  assert.equal(h.run("tileAt2(G.level,40,14)===T_CRACK&&tileAt2(G.level,40,15)===T_EMPTY"), true, 'the cut cells are open, the rest still blocks');

  // Every other shot deflects and leaves the bramble whole; Blaze stops on it, Gale passes the cell it cuts.
  const f = startFresh('nature', { isolateEnemies: true }).game;
  const hit = (weapon, kind, extra = '') => f.run(`G.level.weaponImpact({weapon:${weapon},kind:'${kind}'${extra}},{x:590,y:244,w:8,h:8},{x:680,y:244,w:8,h:8})`);
  for (const [w, k] of [[0, 'pellet'], [0, 'charge1'], [0, 'charge2'], [2, 'ice'], [3, 'spark'], [5, 'quakePod'], [6, 'tidal'], [7, 'hive']]) assert.equal(hit(w, k), 'deflect', `${k} deflects off the bramble`);
  assert.equal(hit(0, 'charge3', ',arms:true'), 'deflect', 'a full Arms charge deflects too');
  assert.equal(f.run("G.level.weaponImpact({weapon:8,kind:'gravityField'},{x:560,y:216,w:80,h:80,circle:true,cx:600,cy:256,radius:40},{x:600,y:216,w:80,h:80,circle:true,cx:640,cy:256,radius:40})"), 'deflect', 'a gravity field deflects too');
  assert.equal(f.run(hedgeGone), 'none', 'deflected shots leave every cell');
  assert.equal(hit(1, 'fireball'), 'stop', 'Blaze fire stops on the bramble and burns it');
  assert.equal(f.run(hedgeGone), 'false,true,false', 'the hit cell is the one burning');

  // The plug takes the same reactions; a snapper's bite chews a bramble but a Buster shot does nothing (checked with the Root Well below).
  console.log('PASS bramble: Blaze burns the hit cell and the fire spreads 6 ticks per cell; Gale cuts one cell per leg and leaves the rest; pellet, charges, Cryo, Spark, Quake, Tidal, Hive, Arms charge and gravity field deflect');
}

// ---- Verdant Hornet: real-input fights in the middle-band arena ----
const survives = (res, label) => { assert.equal(res.dead, false, 'Nova survived ' + label); assert.equal(res.phase, 'victory', label + ' ends in victory'); return res; };
for (const seed of [1, 2, 2026]) {
  const res = survives(r.fightHornet(r.doorFixture(seed)), 'Buster-only seed ' + seed);
  assert.equal(res.g.run('G.lives'), 3);
  console.log(`PASS hornet: real-input Buster-only fight in the middle-band arena, seed ${seed}: door, intro fill and victory in ${res.ticks} ticks, Nova HP ${res.hp}, attacks seen ${[...res.seen].join('/')}`);
}
for (const [weapon, label] of [[4, 'Gale Cutter'], [8, 'Gravity Anchor']]) {
  const res = survives(r.fightHornet(r.doorFixture(2026, { ownSpecials: true, weapon }), { weapon }), label);
  assert.equal(res.maxStun, 30);
  console.log(`PASS hornet: real-input ${label} fight, weakness stun seen, victory in ${res.ticks} ticks, Nova HP ${res.hp}`);
}
// Nova dying mid-fight: retry clears the Hornet, its pods and shots, returns to the door checkpoint with a fresh 28 HP boss.
{
  const s = r.doorFixture(5), g = s.game;
  for (let i = 0; i < 600 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run('G.phase'), 'boss');
  for (let i = 0; i < 4000 && g.run("G.player.state!=='dead'"); i++) advance(s, [], 1, { assertAlive: false });
  assert.equal(g.run('G.player.state'), 'dead', 'a passive Nova is killed');
  advance(s, [], 175, { assertAlive: false });
  assert.equal(g.run('G.boss===null&&G.eshots.length===0&&!G.ents.some(e=>e.boss||e instanceof HornetPod)&&G.player.hp===G.player.maxhp&&G.player.state!=="dead"'), true, 'retry clears the encounter');
  assert.equal(g.run('Math.abs(G.checkpoint.y-(G.level.door.bot+1)*16)<1&&G.checkpoint.x<G.level.door.col*16&&G.camy===96'), true, 'returns to the door checkpoint in the middle band');
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run("G.phase==='boss'&&G.boss.hp===28&&G.boss.ai==='idle'&&G.eshots.length===0"), true, 'a fresh Hornet on the second attempt');
  console.log('PASS hornet: death mid-fight clears the Hornet, pods and shots; retry returns to the door and meets a fresh 28 HP Hornet');
}

// ---- Main route: the whole stage with and without ordinary enemies, then the door, boss and reward ----
{
  const geometry = r.mainRoute({ isolateEnemies: true });
  assert.equal(geometry.state().hp, 28, 'the enemy-isolated route takes no damage');
  console.log('PASS Bioforge: enemy-isolated whole route with real input, run, jump and Buster only (atrium stump hop, doorway snapper chewing the hedge, updraft U1 and cap C1 onto the canopy, three canopy gaps, snapper C, thorn gaps with D, D2 and D3 baited, the Plunge, tunnel snappers E and F, the Root Hall and the timed updraft U2, the island cap onto the catwalk, snapper G, the engine perch) to the shutter without damage');
  const full = r.mainRoute();
  const kills = {}; for (const k of full.s.game.run('kills')) { const n = k.split('@')[0]; kills[n] = (kills[n] || 0) + 1; }
  for (const [name, n] of Object.entries({ Walker: 2, Drone: 2, HiveCarrier: 1, Turret: 2, Crawler: 1, Lancer: 1, Hopper: 1, Bomber: 1 })) assert.equal(kills[name], n, `every ${name} met on the route was defeated: ` + JSON.stringify(kills));
  console.log('PASS Bioforge: actual-enemy seeded 2026 baseline Buster route to the shutter, enemies defeated ' + JSON.stringify(kills) + ', no deaths; HP=' + full.s.game.run('G.player.hp'));

  // The same session continues through the door: boss, reward, save, reload, selection.
  const fight = survives(r.fightHornet(full.s), 'whole-stage run');
  const g = fight.g, s = fight.s;
  assert.equal(g.run('G.progress.hornet'), false, 'not cleared before the victory sequence ends');
  assert.equal(g.run('G.lives'), 3, 'no deaths on the whole run');
  advance(s, [], 329, { assertAlive: false }); assert.equal(g.run('G.state'), 'play');
  advance(s, [], 1, { assertAlive: false });
  assert.equal(g.run("G.state==='weaponget'&&G.wg===7&&G.progress.hornet===true&&hasWeapon(7)&&WPN[7].name==='HIVE NEEDLE'"), true, 'clear flag, weapon reward and Hive Needle');
  const saved = JSON.parse(g.store.get(g.run('SAVE_KEY')));
  assert.equal(saved.hornet, true, 'hornet clear is written to the save');
  const reload = createGame({ storage: Object.fromEntries(g.store) });
  assert.equal(reload.run('loadGame()&&G.progress.hornet===true&&hasWeapon(7)'), true, 'reload keeps Hive Needle');
  advance(s, [], 91, { assertAlive: false }); advance(s, ['jump'], 1, { assertAlive: false });
  assert.equal(g.run('G.state'), 'select');
  console.log(`PASS Bioforge: whole stage with actual enemies, baseline Buster Nova (no dash, no upgrades), door, Verdant Hornet defeated in ${fight.ticks} ticks -> clear flag 'hornet' -> Hive Needle reward -> save -> reload -> select`);
}

// ---- Secrets, each in and out with real input from a positioned fixture ----
{
  // Crown funnel: a held bounce off the stump cap, steered west when the funnel's puffballs swell, carries Nova up the funnel to the crown room.
  const d = r.crownFunnelRoute(), g = d.s.game;
  assert.equal(g.run("hasCollectible('armor-helmet')"), true, 'Helmet collected');
  assert.equal(g.run('G.player.hp'), 28, 'the way in costs nothing');
  const rel = createGame({ storage: Object.fromEntries(g.store) });
  assert.equal(rel.run('loadGame()'), true); rel.run("startStage('nature')");
  assert.equal(rel.run("hasCollectible('armor-helmet')&&!G.ents.some(e=>e.permanent&&e.id==='armor-helmet')"), true, 'saved revisit: the capsule is gone');
  console.log('PASS Bioforge: crown funnel - held bounce off the stump cap steered west into the spore funnel, lifted to the crown room, Helmet; saved revisit');
  // Crown loft: the Helmet rams a brittle cell from cap C2 (the first bounce breaks it, the next passes through), the Extra Life lies beyond.
  r.crownLoftRoute(d);
  assert.equal(g.run('G.lives'), 4, 'Extra Life');
  assert.equal(JSON.stringify(g.run(r.brittleGone)), JSON.stringify([false, true]), 'a bounce under one cell breaks that cell only');
  console.log('PASS Bioforge: crown loft - cap C2 bounces Nova into the brittle ceiling, the Helmet ram breaks a cell, the next bounce passes through, steer east onto the loft, Extra Life');
  r.crownExitRoute(d);
  assert.equal(g.run('G.player.hp'), 28); assert.equal(g.run('G.lives'), 4);
  console.log('PASS Bioforge: crown exit - drop back through the hole, steer east beside the pad, walk into the funnel and fall to the atrium floor');
  // Without the Helmet the same cap only bumps the brittle ceiling.
  const e = r.section(200, 80), h = e.s.game;
  for (let i = 0; i < 240; i++) e.step(['left']);
  assert.equal(JSON.stringify(h.run(r.brittleGone)), JSON.stringify([false, false]), 'no Helmet, no ram');
  assert.equal(h.run('G.lives'), 3);
  console.log('PASS Bioforge: without the Helmet cap C2 bounces Nova into the brittle ceiling and nothing breaks');
}
{
  // Root Well: the bite chews the plug; Nova jumps on the rattle; bait snapper T from both sides; the Heart; back out by wall kicks.
  const d = r.wellRoute(), g = d.s.game;
  assert.equal(g.run("hasCollectible('heart-nature')&&G.player.maxhp===30"), true, 'Heart collected');
  assert.equal(g.run('G.player.hp'), 30, 'no damage on the way in or out');
  const rel = createGame({ storage: Object.fromEntries(g.store) });
  assert.equal(rel.run('loadGame()'), true); rel.run("startStage('nature')");
  assert.equal(rel.run("hasCollectible('heart-nature')&&!G.ents.some(e=>e.permanent&&e.id==='heart-nature')"), true, 'saved revisit: the capsule is gone');
  console.log('PASS Bioforge: Root Well - drop in, jump on the rattle so the bite misses and chews the plug, tunnel snapper T baited from the west, Heart, T baited from the east, the well foot baited, wall-kick climb out; saved revisit');
  // Standing still at the well foot costs 3 HP and the plug still goes: the cost of not knowing is health, not progress.
  const e = r.section(2540, 112), h = e.s.game;
  r.wellDrop(e, 14);
  e.wait(r.snapState('well') + "==='rest'", 'bite passes', 80);
  assert.equal(h.run('G.player.hp'), 25, 'a late jump is bitten');
  assert.equal(h.run(r.cellOpen(162, 17) + '&&' + r.cellOpen(162, 18)), true, 'and the plug is chewed anyway');
  console.log('PASS Bioforge: Root Well - a jump 14 ticks after landing is bitten for 3 and the plug is chewed anyway');
}

// ---- Negatives: no skip, no rush, no shortcut ----
{
  const { attempt, kickPolicy, dashJump, reached, noSnapper, noCap, capBounce } = r;
  // Doorway: without the bite, Blaze or Gale the hedge blocks every approach, and the lintel above it reaches the atrium ceiling.
  for (const [label, script] of [['walking', [[['right'], 300]]], ['a dash', [[['right', 'dash'], 120]]], ['a dash jump', dashJump('right')], ['kicks', [[kickPolicy(1), 400]]], ['kicks from the lintel face', [[kickPolicy(-1), 200], [kickPolicy(1), 300]]]]) {
    const a = attempt(560, 272, noSnapper('b'), script);
    assert.ok(a.maxX < 640, `the hedge holds against ${label}: reached ${a.maxX}`);
    assert.equal(a.s.game.run('tileAt2(G.level,40,15)===T_CRACK&&tileAt2(G.level,40,14)===T_CRACK&&tileAt2(G.level,40,16)===T_CRACK'), true, 'and is still there');
  }
  // Rushing snappers is bitten (health) or lethal (thorns); only baiting passes unharmed.
  { const a = attempt(560, 272, '', [[['right'], 150]]); assert.equal(a.minHp, 25, 'B: walking into the doorway is bitten for 3'); assert.ok(a.maxX > 700, 'B: the hedge is chewed all the same (health, not progress)'); }
  for (const x of [1060, 1080, 1100, 1120]) {
    const a = attempt(x, 112, '', dashJump('right'));
    assert.equal(reached(a, 112, 1232) && a.minHp === 28, false, `C: a dash jump from ${x} never crosses G2 unharmed`);
  }
  { const a = attempt(1100, 112, '', dashJump('right')); assert.ok(a.minHp < 28 && reached(a, 272), 'C: a rushed dash jump is bitten over the landing and drops into the grow chamber'); }
  for (const x of [2030, 2050]) assert.equal(attempt(x, 112, '', dashJump('right')).dead, true, `D: a dash jump from ${x} is bitten over the thorns`);
  assert.equal(attempt(2270, 112, '', dashJump('right')).dead, true, 'D2: a dash jump over TG3 is bitten over the thorns');
  { const a = attempt(2358, 112, '', [[['right', 'dash'], 60]]); assert.ok(a.dead || a.minHp < 28, 'D3: dashing off the landing is bitten'); }
  for (const [id, x, feet] of [['E', 3030, 400], ['F', 3160, 400], ['G', 4130, 208]]) assert.ok(attempt(x, feet, '', [[['right', 'dash'], 80]]).minHp < 28, `${id}: dashing through is bitten`);
  assert.ok(attempt(4130, 208, '', [[['right'], 100]]).minHp < 28, 'G: walking through without waiting is bitten');

  // Crown funnel: a plain bounce never reaches the funnel with any steering, a held bounce without steering (or steering east) bonks the
  // ceiling beside the mouth; only the held bounce steered west enters, when the funnel blows.
  let plainRuns = 0, heldRuns = 0;
  for (const phase of [0, 40, 90, 140]) {
    for (const takeoff of [342, 354, 366, 378, 386]) for (const steer of ['left', 'right', null]) {
      const a = capBounce(takeoff, phase, { steer, plain: true }); plainRuns++;
      assert.ok(a.launched > 0, `the plain run from ${takeoff} really lands on the cap`);
      assert.ok(!a.helmet && !a.inRoom && a.minFeet > 140, `a plain bounce (takeoff ${takeoff}, phase ${phase}, steer ${steer}) peaks at feet ${a.minFeet}`);
    }
    for (const takeoff of [338, 354, 366, 374, 378]) for (const steer of ['right', null]) {
      const a = capBounce(takeoff, phase, { steer }); heldRuns++;
      assert.ok(a.launched > 0, `the held run from ${takeoff} really lands on the cap`);
      assert.ok(!a.helmet && !a.inRoom && a.minFeet >= 122, `a held bounce steered ${steer} (takeoff ${takeoff}, phase ${phase}) bonks the ceiling`);
    }
  }
  for (const takeoff of [338, 352, 366]) { const a = capBounce(takeoff, 20, { steer: 'left' }); assert.ok(a.launched > 0 && a.helmet && a.inRoom, `the held bounce steered west from ${takeoff} enters while the funnel blows`); }
  console.log(`PASS Bioforge: crown funnel negatives - ${plainRuns} plain bounces (every steering, four funnel phases) peak at feet 147 (apex 108 px above the cap), ${heldRuns} held bounces steered east or not at all bonk the ceiling beside the mouth, only the held bounce steered west from the cap's west half enters`);

  // Root Well: a Buster shot does nothing to the plug, which stays solid until chewed, burned or cut.
  {
    const d = r.section(2576, 304, { setup: noSnapper('well') }), g = d.s.game;
    for (let i = 0; i < 40; i++) { d.step(['right', 'shoot']); d.step(['right']); }
    for (let i = 0; i < 100; i++) d.step(['right', 'shoot']);
    d.step(['right']); d.step(['right']);
    for (let i = 0; i < 60; i++) d.step(['right']);
    assert.equal(g.run("G.level.materials.find(m=>m.id==='bioforge-well-plug').gone"), undefined, 'pellets and a charge chip nothing off the plug');
    assert.equal(g.run('tileAt2(G.level,162,17)===T_CRACK&&tileAt2(G.level,162,18)===T_CRACK'), true, 'the plug is still solid');
    assert.ok(d.state().x < 2592, 'and Nova cannot walk through it: ' + d.state().x);
    console.log('PASS Bioforge: Root Well - pellets and a charged Buster shot do nothing to the plug, which stays solid');
  }
  // Root Well, optional shortcut: Blaze Arc fired from a wall slide on the opposite wall burns the plug (the fire spreads to the second cell).
  {
    const d = r.section(2570, 112, { setup: 'G.progress.mantis=true;' + noSnapper('well') }), g = d.s.game;
    r.selectWeapon(d, 1);
    d.go(2568);
    for (let i = 0; i < 200 && !g.run(r.cellOpen(162, 17) + '&&' + r.cellOpen(162, 18)); i++) d.step(['left', ...(!d.state().ground && d.state().feet > 230 && i % 6 === 0 ? ['shoot'] : [])]);
    assert.equal(g.run(r.cellOpen(162, 17) + '&&' + r.cellOpen(162, 18)), true, 'a fireball fired from a wall slide burns the whole plug');
    console.log('PASS Bioforge: Root Well - the optional Blaze Arc shortcut, fired while sliding down the west wall, burns the plug open');
  }

  // Engine island: without the cap nothing reaches the catwalk; a jump straight to it, a dash jump or kicks fail; short steering drops Nova
  // into the thorn pit; a jump taken too early or a walk off the edge is lethal.
  for (const x of [3700, 3780, 3860, 3890, 3915]) for (const [label, script] of [['a walking jump', [[['right', 'jump'], 90]]], ['a dash jump', dashJump('right')], ['kicks', [[kickPolicy(1), 300]]]]) {
    assert.equal(reached(attempt(x, 304, noCap('engine'), script), 208), false, `without cap C3 ${label} from ${x} never reaches the catwalk`);
  }
  const island = (hold, steerN) => { let launched = -1; return (p, i) => { const b = []; if (launched < 0) { b.push('right'); if (i < hold) b.push('jump'); } else if (i - launched < steerN) b.push('right'); if (launched < 0 && p.vy < -6.5) launched = i; return b; }; };
  for (const n of [0, 8, 14]) { const a = attempt(3892, 304, '', [[island(30, n), 220]]); assert.equal(a.dead, false, `steering ${n} ticks keeps bouncing on the island`); assert.equal(reached(a, 208), false); }
  for (const n of [16, 20, 26]) assert.equal(attempt(3892, 304, '', [[island(30, n), 220]]).dead, true, `steering ${n} ticks drops her into the thorn pit`);
  for (const n of [28, 34, 60]) assert.equal(reached(attempt(3892, 304, '', [[island(30, n), 220]]), 208, 3990), true, `steering ${n} ticks lands on the catwalk`);
  for (const x of [3860, 3870, 3880]) assert.equal(attempt(x, 304, '', [[island(30, 30), 220]]).dead, true, `a jump taken at ${x} falls short of the island`);
  for (const x of [3890, 3900, 3908]) assert.equal(reached(attempt(x, 304, '', [[island(30, 30), 220]]), 208, 3990), true, `a jump taken between 3890 and 3908 (up to 20 ticks before the edge) lands on the island and is carried to the catwalk (${x})`);
  assert.equal(attempt(3890, 304, '', [[['right'], 80]]).dead, true, 'walking off the edge is lethal');
  assert.equal(attempt(3918, 304, '', [[['right', 'jump'], 60]]).dead, true, 'a jump from the very edge overshoots into the thorns');

  // Canopy access: kicks on the grow chamber's own faces (the east wall under branch D, the branch ends over the gaps) never lead back to
  // the canopy. The scaffold's west wall is the accepted kick alternative to lift U1 and cap C1, so the sweeps stay inside the chamber.
  for (const x of [1016, 1208, 1400, 1600, 1780]) {
    for (const [d, ticks] of [[1, 400], [-1, 100]]) {
      const a = attempt(x, 272, '', [[kickPolicy(d), ticks]]);
      assert.ok(a.minFeet > 130 && !reached(a, 112), `kicks in the grow chamber at ${x} (${d}) peak at feet ${a.minFeet}`);
    }
  }
  console.log('PASS Bioforge: negatives - the hedge holds against every approach without the bite, rushed snappers are bitten or lethal, no plain or unsteered bounce enters the crown, pellets leave the plug, the engine island needs the cap and a long steer, kicks in the grow chamber never reach the canopy');
}

// ---- Recovery ----
{
  // A rushed G2 jump is bitten over the landing and drops Nova into the grow chamber; she walks back west to U1, rides the lift to L1,
  // bounces off C1 onto the canopy again.
  const d = r.section(1100, 112), g = d.s.game;
  d.step(); d.step();
  for (let i = 0; i < 4; i++) d.step(['right', 'dash']);
  for (let i = 0; i < 90; i++) { d.step(['right', 'dash', 'jump']); if (i > 3 && d.state().ground) break; }
  d.landFeet(272, 'grow chamber floor');
  assert.equal(g.run('G.player.hp'), 25, 'the bite cost 3');
  d.step(); d.go(768, 'left');
  d.wait('G.player.y+26<=205', 'U1 lifts', 120);
  d.wait('G.player.onGround', 'ledge L1', 90, ['right']);
  d.landFeet(208, 'ledge L1');
  d.wait('G.player.onGround&&G.player.y+26<=112.5', 'C1 launch onto the canopy', 160, ['right']);
  d.landFeet(112, 'canopy again');
  console.log('PASS Bioforge: a rushed snapper C jump drops Nova into the grow chamber (3 HP); she walks back west to U1, the lift, L1 and cap C1 back onto the canopy');

  // A missed U2 window: Nova stands in the column when the updraft is nearly over, rises a little and sinks back, then waits for the next window.
  const e = r.section(3664, 400, { setup: r.atPhase(110) }), h = e.s.game;
  let minFeet = 400;
  for (let i = 0; i < 60; i++) { e.step(); minFeet = Math.min(minFeet, e.state().feet); }
  assert.ok(minFeet > 380 && e.state().ground && e.state().feet === 400, 'a late window barely lifts her and she settles back on the hall floor: ' + minFeet);
  e.wait(r.gimmickState('bioforge-spore-hall') + "==='warning'", 'next window warns', 300);
  e.wait('G.player.y+26<=285', 'U2 lifts', 180);
  e.wait('G.player.onGround', 'engine floor W', 90, ['right']);
  e.landFeet(304, 'engine floor W');
  console.log('PASS Bioforge: a missed U2 window sinks Nova back to the hall floor unharmed; the next window carries her onto the engine floor');

  // A missed island: a short steer drops Nova into the thorn pit; she wakes at checkpoint 4 and the next attempt lands on the catwalk (see retries).
}

// ---- Every checkpoint retry, plus what a retry keeps and resets ----
{
  const hedgeOpen = "(()=>{const m=G.level.materials.find(m=>m.id==='bioforge-hedge');return m.shattered&&tileAt2(G.level,40,14)===T_EMPTY&&tileAt2(G.level,40,15)===T_EMPTY&&tileAt2(G.level,40,16)===T_EMPTY})()";
  const plugOpen = "(()=>{const m=G.level.materials.find(m=>m.id==='bioforge-well-plug');return m.shattered&&tileAt2(G.level,162,17)===T_EMPTY&&tileAt2(G.level,162,18)===T_EMPTY})()";
  const setCp = col => `for(const c of G.level.checkpoints)if(Math.round((c.x-8)/16)<=${col})c.on=true;G.checkpoint=G.level.checkpoints.find(c=>Math.round((c.x-8)/16)===${col})||null;`;
  // `air` places Nova mid-air (not grounded), so she cannot touch a checkpoint on the way: a checkpoint wakes whenever she stands within 16 px of its height past its column.
  const place = (x, feet, air = false) => `G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=${!air};G.player.vy=0;G.player.vx=0;G.camx=Math.max(0,${x}-128);G.camy=${Math.max(0, Math.min(224, feet - 176))};`;
  const die = (s, buttons, limit) => { for (let i = 0; i < limit && s.game.run("G.player.state!=='dead'"); i++) advance(s, typeof buttons === 'function' ? buttons(i) : buttons, 1, { assertAlive: false }); assert.equal(s.game.run('G.player.state'), 'dead', 'Nova dies'); };
  // The retry itself: one life spent, back at the checkpoint, the world clock reset (every snapper armed, every updraft in its grace), play resumes at full health.
  const afterDeath = (s, label, expectCp, camy) => {
    const g = s.game;
    advance(s, [], 175, { assertAlive: false });
    assert.equal(g.run('G.lives'), 2, label + ': one life spent');
    assert.equal(g.run(`Math.round((G.checkpoint.x-8)/16)===${expectCp}&&Math.abs(G.player.x+7-G.checkpoint.x)<1&&Math.abs(G.player.y+26-G.checkpoint.y)<1`), true, label + ': respawns at checkpoint ' + expectCp);
    assert.equal(g.run("G.phase==='ready'&&G.level.playAge===0&&G.level.gimmicks.filter(q=>q.kind==='strike').every(q=>q.state==='armed'&&q.snapT===0)"), true, label + ': world clock reset, every snapper armed');
    assert.equal(g.run("G.level.gimmicks.filter(q=>q.kind==='force').every(q=>worldGimmickState(q,G.level.playAge)==='grace')"), true, label + ': updrafts restart in their grace');
    advance(s, [], 130, { assertAlive: false });
    assert.equal(g.run("G.phase==='play'&&G.player.state==='normal'&&G.player.hp===G.player.maxhp"), true, label + ': play resumes at full health');
    return s;
  };
  const mid = { right: ['right'] };

  // CP1: the hedge is chewed with real input (bait snapper B), Nova touches checkpoint 1 and drops into the first thorn gap without touching checkpoint 2.
  {
    const d = r.section(560, 272), s = d.s, g = s.game;
    d.bait('b', 600, 'hedge chewed'); d.go(700);
    assert.equal(g.run(r.cpActive(43)), true, 'checkpoint 1 touched');
    g.run(place(1912, 120, true));
    die(s, [], 120);
    afterDeath(s, 'thorn gap TG1 without checkpoint 2', 43);
    assert.equal(g.run(hedgeOpen), true, 'retry keeps the chewed hedge open');
    assert.equal(g.run("G.level.materials.find(m=>m.id==='bioforge-well-plug').shattered"), false, 'and the untouched plug solid');
    // a fresh load rebuilds the records: the hedge is whole again
    g.run("startStage('nature')");
    assert.equal(g.run("G.level.materials.every(m=>!m.shattered&&!m.gone)&&tileAt2(G.level,40,15)===T_CRACK&&tileAt2(G.level,162,17)===T_CRACK"), true, 'a fresh load restores every bramble');
  }
  // CP2: a rushed dash jump over thorn gap TG2 is bitten and falls into the thorns; the hedge stays open.
  {
    const s = startFresh('nature', { isolateEnemies: true }), g = s.game;
    advance(s, [], 180);
    g.run(setCp(104) + "removeBrambleInRect(G.level,[624,224,32,48]);" + place(2030, 112));
    die(s, i => i < 2 ? [] : i < 6 ? ['right', 'dash'] : i < 46 ? ['right', 'dash', 'jump'] : ['right', 'dash'], 140);
    afterDeath(s, 'rushed jump over TG2', 104);
    assert.equal(g.run(hedgeOpen), true, 'retry at checkpoint 2 keeps the chewed hedge open');
  }
  // CP3: the plug is chewed with real input at the Root Well; Nova then dies in the engine's thorn pit with checkpoint 3 active.
  {
    const d = r.section(2540, 112), s = d.s, g = s.game;
    r.wellDrop(d);
    d.wait(r.snapState('well') + "==='rest'", 'bite passes', 60);
    assert.equal(g.run(plugOpen), true, 'plug chewed by the real bite');
    g.run(setCp(184) + place(3984, 296, true));
    die(s, [], 120);
    afterDeath(s, 'engine thorn pit with checkpoint 3 active', 184);
    assert.equal(g.run(plugOpen), true, 'retry keeps the chewed plug open');
    assert.equal(g.run("G.level.materials.find(m=>m.id==='bioforge-hedge').shattered"), false, 'and the hedge it never touched solid');
  }
  // CP4: a missed island: a short steer drops Nova into the thorn pit; she wakes at checkpoint 4 and the next attempt lands on the catwalk.
  {
    const s = startFresh('nature', { isolateEnemies: true }), g = s.game;
    advance(s, [], 180);
    g.run(setCp(233) + "removeBrambleInRect(G.level,[624,224,32,48]);removeBrambleInRect(G.level,[2560,272,48,32]);const m=G.level.materials.find(m=>m.id==='bioforge-crown-brittle-2');shatterMaterial(G.level,m);" + place(3892, 304));
    let launched = -1;
    die(s, i => { const b = []; const vy = g.run('G.player.vy'); if (launched < 0) { b.push('right'); if (i < 30) b.push('jump'); } else if (i - launched < 20) b.push('right'); if (launched < 0 && vy < -6.5) launched = i; return b; }, 200);
    afterDeath(s, 'missed island', 233);
    assert.equal(g.run(hedgeOpen + '&&' + plugOpen), true, 'retry at checkpoint 4 keeps the hedge and the plug open');
    assert.equal(JSON.stringify(g.run(r.brittleGone)), JSON.stringify([false, true]), 'and the broken brittle cell broken');
    const d = r.bioDriver(s, false);
    d.go(3892); d.step();
    for (let i = 0; i < 160; i++) { d.step(['right', ...(i < 30 ? ['jump'] : [])]); if (i > 5 && d.state().ground) break; }
    d.landFeet(208, 'overhang catwalk E after the retry');
  }
  // The door: the Hornet kills a passive Nova; retry returns to the door point and keeps both brambles open.
  {
    const s = r.doorFixture(5, { setup: "removeBrambleInRect(G.level,[624,224,32,48]);removeBrambleInRect(G.level,[2560,272,48,32]);" }), g = s.game;
    for (let i = 0; i < 600 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
    die(s, [], 4000);
    advance(s, [], 175, { assertAlive: false });
    assert.equal(g.run(hedgeOpen + '&&' + plugOpen), true, 'retry at the door keeps the chewed hedge and plug open');
    assert.equal(g.run('G.lives'), 2);
  }
  console.log('PASS Bioforge: every checkpoint retry (thorn gap before checkpoint 2, rushed TG2 jump, engine pit with checkpoint 3, missed island, the boss door) respawns at its checkpoint with the clock reset, every snapper armed and every updraft in its grace; chewed hedge, chewed plug and the broken brittle cell stay open, a fresh load restores them; the missed island is cleared on the next attempt');
}

console.log('Overgrown Bioforge checks passed.');
