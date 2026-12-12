'use strict';
// Seismic Quarry checks: authored map, markers, hazard records and checkpoint structure, then the runtime contracts that need no scripted route (`--structure` stops after the structure).
// Structure follows docs/plans/campaign-redesign/stages/06-seismic-quarry-redesign.md.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { advance, startFresh } = require('./stage-harness.cjs');

const game = createGame();
const data = game.run(`(() => {const d=LEVEL_DATA.earth;const rows=Array.from({length:28},()=> '');
  for(const c of d.chunks){for(let y=0;y<28;y++)rows[y]+=c[y];}
  return {rows,def:d,chunks:d.chunks.length,chunkShape:d.chunks.every(c=>c.length===28&&c.every(x=>x.length===16))}})()`);
const rows = data.rows;
const at = (col, row) => rows[row][col];
const solid = ch => ch === '#' || ch === '=';
assert.equal(data.chunks, 20); assert.equal(data.chunkShape, true, 'twenty 16x28 chunks');
assert.equal(rows[0].length, 320);
assert.equal(at(2, 10), '@'); assert.equal(at(315, 10), 'B');
assert.equal(data.def.bossRoomY, 0, 'arena at the top band');
for (const row of [8, 9, 10]) assert.equal(at(304, row), 'D', 'boss shutter rows 8-10');
assert.equal(rows.join('').split('D').length - 1, 3); assert.equal(rows.join('').split('@').length - 1, 1); assert.equal(rows.join('').split('B').length - 1, 1);
assert.equal(data.def.gates, undefined, 'no weapon gates'); assert.equal(data.def.controls, undefined, 'no weapon controls');
for (let y = 14; y < 28; y++) assert.equal(rows[y].slice(304, 320), '#'.repeat(16), 'rows 14-27 under the arena stay solid');

game.run("G.progress=defaultProgress();G.lives=3;startStage('earth');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';G.player.inv=0;");
const level = JSON.parse(game.run(`JSON.stringify({w:G.level.w,h:G.level.h,bossRoomX:G.level.bossRoomX,bossRoomY:G.level.bossRoomY,door:G.level.door,start:G.level.start,
  checkpoints:G.level.checkpoints,gimmicks:G.level.gimmicks.map(g=>({id:g.id,kind:g.kind,rect:g.rect,skin:g.skin,delay:g.delay,shake:g.shake,tell:g.tell,drops:g.drops})),
  materials:G.level.materials,permanents:G.level.permanents.map(p=>({id:p.id,col:p.col,floorRow:p.floorRow,gateId:p.gateId,clueRect:p.clueRect})),gates:G.level.gates.length,controls:G.level.controls.length})`));
assert.equal(level.w, 320); assert.equal(level.h, 28);
assert.deepEqual(level.start, { x: 40, y: 176 });
assert.equal(level.bossRoomX, 304 * 16); assert.equal(level.bossRoomY, 0, 'arena view at the top of the map');
assert.equal(level.gates + level.controls, 0);

// Checkpoints: safe floor and a clear sanctuary of three columns.
assert.deepEqual(level.checkpoints.map(c => Math.round((c.x - 8) / 16)).sort((a, b) => a - b), [106, 180, 236]);
assert.deepEqual(level.checkpoints.map(c => c.y / 16 - 1).sort((a, b) => a - b), [10, 22, 24]);
for (const c of level.checkpoints) {
  const col = Math.round((c.x - 8) / 16), row = c.y / 16 - 1;
  for (let x = col; x < col + 3; x++) {
    assert.ok(solid(at(x, row + 1)), `checkpoint floor at ${x},${row + 1}`);
    for (let y = row - 2; y <= row; y++) assert.ok('.C'.includes(at(x, y)), `checkpoint sanctuary at ${x},${y}`);
  }
}

// Markers: 4 Walkers, 4 Drones, 2 Turrets, 4 Hoppers, no Rollers; support under walkers, supplies and perched turrets.
const counts = {};
for (let y = 0; y < 28; y++) for (let x = 0; x < 304; x++) {
  const ch = at(x, y);
  if (!'wftehrEpPLC'.includes(ch)) continue;
  counts[ch] = (counts[ch] || 0) + 1;
  if ('wtherEpPLC'.includes(ch) && ch !== 'f') assert.ok(solid(at(x, y + 1)), `marker ${ch} at ${x},${y} has support`);
}
assert.deepEqual(counts, { w: 4, f: 4, t: 2, h: 4, e: 5, p: 3, P: 2, E: 1, L: 1, C: 3 }, 'enemy and supply counts');
for (const [col, row] of [[79, 18], [243, 9]]) assert.equal(at(col, row + 1), '#', `turret perch under ${col},${row}`);
// None of the 14 enemies stands in the winze, a crater, the ram row, the lift wait or the approach.
for (let y = 0; y < 28; y++) for (let x = 0; x < 304; x++) if ('wfth'.includes(at(x, y))) {
  const bad = (x >= 164 && x <= 177) || (x >= 248 && x <= 261) || (x >= 266 && x <= 275) || (x >= 292);
  assert.ok(!bad, `enemy ${at(x, y)} at ${x},${y} stays out of the lethal crossings and the approach`);
}
// Lethal floor: spikes only under the two craters; the winze is open to the map bottom.
const spikes = [];
for (let y = 0; y < 28; y++) for (let x = 0; x < 320; x++) if (at(x, y) === '^') spikes.push(x + ',' + y);
const row12 = (c0, w) => Array.from({ length: w }, (_, i) => `${c0 + i},12`);
assert.deepEqual(spikes, [...row12(248, 14), ...row12(278, 14)], 'spikes only under crater A and crater B');
for (let x = 164; x < 178; x++) for (let y = 25; y < 28; y++) assert.equal(at(x, y), '.', 'winze open to the map bottom');
assert.equal(at(163, 25), '#'); assert.equal(at(178, 25), '#');

// Records: 27 ledges, 8 rams, 5 tremors, one material, two permanents.
const byId = Object.fromEntries(level.gimmicks.map(g => [g.id, g]));
const kinds = k => level.gimmicks.filter(g => g.kind === k);
assert.equal(kinds('collapse').length, 27); assert.equal(kinds('crusher').length, 8); assert.equal(kinds('tremor').length, 5);
assert.equal(level.gimmicks.length, 40, 'no platforms, belts, force zones or pulse blocks');
for (const g of kinds('collapse')) {
  assert.equal(g.skin, 'ledge', g.id); assert.equal(g.shake, 30, g.id + ' shakes 30 ticks'); assert.equal(g.rect[3], 16);
  assert.equal(g.rect[2], g.id === 'quarry-dip-ledge' ? 64 : 32, g.id + ' width');
  for (let x = g.rect[0] / 16; x < (g.rect[0] + g.rect[2]) / 16; x++) assert.equal(at(x, g.rect[1] / 16), '.', g.id + ' sits on authored air');
}
for (const g of kinds('crusher')) assert.equal(g.skin, 'ram', g.id);
for (const g of kinds('tremor')) { assert.equal(g.skin, 'rockfall', g.id); assert.equal(g.tell, 24); }
// Ledge families: counts, contiguity, the row they sit in and the lethal span.
const family = (name, n, col, row) => {
  for (let i = 0; i < n; i++) { const g = byId[`quarry-${name}-ledge-${i + 1}`]; assert.deepEqual(g.rect, [(col + 2 * i) * 16, row * 16, 32, 16], g.id); }
};
family('gully', 5, 86, 20); family('winze', 7, 164, 25); family('crater-a', 7, 248, 11); family('crater-b', 7, 278, 11);
assert.deepEqual(byId['quarry-dip-ledge'].rect, [144, 176, 64, 16]);
// Gully: 32 px gap, five ledges, a 16 px step to the east lip, steps back up on the west side.
assert.equal(at(83, 20), '#'); assert.equal(at(84, 20), '.'); assert.equal(at(85, 20), '.'); assert.equal(at(96, 19), '#'); assert.equal(at(95, 19), '.');
assert.equal(at(84, 22), '#'); assert.equal(at(85, 23), '#'); assert.equal(at(84, 21), '.');
// Rams: geometry from the page's table, floor under every column, the clearance and the lip tops.
const RAMS = [['quarry-ram-a', [1808, 244, 32, 124], 0], ['quarry-ram-b', [2944, 304, 32, 96], 0], ['quarry-ram-c', [3040, 304, 32, 96], 90],
  ['quarry-lift-ram-1', [3264, 276, 32, 124], 0], ['quarry-lift-ram-2', [3520, 180, 32, 124], 90],
  ['quarry-gantry-ram-1', [4256, 80, 32, 96], 0], ['quarry-gantry-ram-2', [4320, 32, 32, 144], 60], ['quarry-gantry-ram-3', [4384, 80, 32, 96], 120]];
for (const [id, rect, delay] of RAMS) {
  assert.deepEqual(byId[id].rect, rect, id + ' rect'); assert.equal(byId[id].delay || 0, delay, id + ' delay');
  const floor = (rect[1] + rect[3]) / 16;
  for (let x = rect[0] / 16; x < (rect[0] + rect[2]) / 16; x++) { assert.ok(solid(at(x, floor)), id + ' stands on floor'); assert.equal(at(x, floor - 1), '.', id + ' floor cell above is air'); }
  const raisedBottom = rect[1] + 28 + 20;
  assert.ok(floor * 16 - raisedBottom >= 48, id + ' clearance under the raised head is at least 48 px');
}
// Lifts: raised head top equals the lip it serves; the gantry ledge stays 28 px above the tall ram.
const top = id => byId[id].rect[1] + 28;
assert.equal(top('quarry-ram-a'), 272); assert.equal(at(115, 17), '='); assert.equal(at(113, 17), '.');
assert.equal(top('quarry-lift-ram-1'), 304); assert.equal(at(206, 19), '#'); assert.equal(at(205, 19), '.');
assert.equal(top('quarry-lift-ram-2'), 208); assert.equal(at(222, 13), '#'); assert.equal(at(221, 13), '.');
assert.equal(top('quarry-gantry-ram-2'), 60); assert.equal(at(272, 2), '=');
// Lips and ledges that must need a ram or rubble sit 96 px above the floor beside them.
for (const [col, lipRow, floorRow] of [[206, 19, 25], [222, 13, 19]]) assert.equal((floorRow - lipRow) * 16, 96, `lip ${col} stands 96 px above its floor`);
// Tremors: zones, drop anchors and kinds.
const TREMORS = {
  'quarry-rim-tremor': [[272, 80, 240, 96], ['rock:23,5@0', 'rock:25,5@8', 'boulder:28,5@16', 'boulder:28,5@40']],
  'quarry-chimney-tremor': [[384, 304, 224, 96], ['boulder:30,18@0', 'boulder:30,17@30', 'boulder:30,16@60']],
  'quarry-drift-tremor': [[2080, 336, 256, 64], ['rock:133,21@0', 'rock:136,21@16', 'rock:139,21@32', 'rock:142,21@48', 'rock:145,21@64']],
  'quarry-winze-tremor': [[2608, 336, 240, 64], ['rock:167,21@28', 'rock:170,21@60', 'rock:173,21@92', 'rock:176,21@124']],
  'quarry-crag-tremor': [[3936, 80, 288, 96], ['rock:251,5@33', 'rock:254,5@65', 'rock:257,5@97', 'rock:260,5@129']],
};
for (const [id, [zone, drops]] of Object.entries(TREMORS)) {
  assert.deepEqual(byId[id].rect, zone, id + ' zone');
  assert.deepEqual(byId[id].drops.map(d => `${d.kind}:${d.col},${d.row}@${d.at}`), drops, id + ' drops');
}
// Materials and permanents.
assert.deepEqual(level.materials.map(m => [m.id, m.kind, m.rect]), [['quarry-bin-seal', 'cracked', [151, 23, 1, 2]]]);
assert.deepEqual(level.permanents.map(p => [p.id, p.col, p.floorRow, p.gateId, p.clueRect.join()]), [['heart-earth', 13, 16, undefined, '30,16,2,3'], ['armor-body', 188, 9, undefined, '195,7,1,2']]);
for (const p of level.permanents) { assert.ok(solid(at(p.col, p.floorRow))); assert.equal(at(p.col, p.floorRow - 1), '.'); assert.equal(at(p.col, p.floorRow - 2), '.'); }
console.log('Seismic Quarry structure checks passed: 320x28 map, checkpoints, markers, lethal floors, 27 ledges, 8 rams, 5 tremors, seal and permanents.');

if (process.argv.includes('--structure')) process.exit(0);


// ---- Seismic Rhino ----
// Helpers live in the VM so each case reads like game code.
const PRELUDE = `globalThis.T = (() => {
  const a = (ok, m) => { if (!ok) throw Error(m); };
  const stage = () => {
    G.progress = defaultProgress(); G.lives = 3; startStage('earth');
    G.camx = G.level.bossRoomX; G.camy = G.level.bossRoomY; G.phase = 'boss'; G.state = 'play';
    const R = ROOM(), P = G.player;
    P.state = 'normal'; P.inv = 0; P.hp = P.maxhp; P.weapon = 0; P.x = R.l + 12; P.y = R.floor - P.h; P.onGround = true;
    G.ents = []; G.eshots = []; G.pshots = []; Math.random = srng(2026);
    return R;
  };
  const make = (hp = 28, x) => {
    const R = ROOM(), b = new BOSS_TYPES.rhino(x === undefined ? R.mid : x);
    b.y = R.floor - b.h; b.hp = hp; b.start(); b.initialIdle = false; G.boss = b; G.ents = [b]; G.eshots = [];
    for (let i = 0; i < 3; i++) b.update(); b.aiT = 0; b.t = 0;
    return b;
  };
  const run = (b, n) => { for (let i = 0; i < n; i++) b.update(); };
  const toWarning = (b, attack) => { b.attackBag = [attack]; b.lastAttack = undefined; run(b, b.restLength()); a(b.ai === 'warning' && b.attack === attack && b.warningT === 0, 'warning for ' + attack); };
  const toActive = (b, attack) => { toWarning(b, attack); run(b, b.warningLength()); a(b.ai === attack && b.aiT === 0, attack + ' active'); };
  return { a, stage, make, run, toWarning, toActive };
})()`;
const inVM = fn => game.run('(' + fn + ')()');
game.run(PRELUDE);

inVM(() => {
  const { a } = T, R = T.stage();
  a(R.l === 4880 && R.r === 5104 && R.floor === 176 && R.top === 32, 'arena bounds are the old page numbers: ' + JSON.stringify(R));
  a(BOSS_TYPES.rhino === Rhino && BOSS_DISPLAY.rhino.ctor === Rhino, 'registry holds the Rhino constructor');
  a(BOSS_DISPLAY.rhino.theme === 'earth' && BOSS_DISPLAY.rhino.portraitY === 44 && BOSS_DISPLAY.rhino.introY === 76, 'display theme and portrait offsets unchanged');
  a(bossSprite('rhino').w === 40 && bossSprite('rhino').h === 40, 'registered portrait sprite still works');
  const b = new BOSS_TYPES.rhino(R.r - 56);
  a(b.w === 32 && b.h === 34 && b.maxhp === 28 && b.dmg === 4 && b.hp === 0 && b.state === 'enter' && b.intangible, 'constructed 28 HP, 32x34 body, contact 4, intangible');
  a(b.bossKey === 'rhino' && b.weaknesses.join() === '6,1', 'Tidal Burst and Blaze Arc weaknesses');
  G.boss = b; G.ents = [b];
  const shot = { weapon: 0, kind: 'pellet', x: b.x, y: b.y, w: 8, h: 6 };
  let n = 0;
  while (b.state === 'enter' && n < 400) { a(b.hurt(shot) === 'deflect', 'untouchable while entering'); b.update(); n++; }
  a(b.state === 'pose' && n > 15 && n < 160, 'entry ends in pose: ' + n);
  a(b.y + b.h === R.floor, 'lands on the arena floor');
  for (let i = 0; i < 46; i++) { a(b.hurt(shot) === 'deflect' && b.state !== 'fight', 'untouchable during pose'); b.update(); }
  a(b.state === 'ready' && b.intangible, 'pose then ready');
  b.hp = 28; b.start();
  a(b.state === 'fight' && !b.intangible && b.ai === 'idle', 'start() begins the fight');
  b.update(); b.draw();
});
console.log('PASS rhino: registry construction, 28 HP / 32x34 / contact 4, entry, pose, ready and start');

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
    a(seen.every(x => ['charge', 'stomp', 'rockfall'].includes(x)), 'only the three attacks');
  }
});
console.log('PASS rhino: shuffled charge/stomp/rockfall bags (5 seeds, 36 real attacks each) never repeat across a bag boundary');

// Waits and warnings at full, 14 and below-14 health.
inVM(() => {
  const { a } = T; T.stage();
  for (const hp of [28, 14, 13]) {
    const b = T.make(hp); b.initialIdle = true; b.aiT = 0;
    T.run(b, 49); a(b.ai === 'idle', 'initial wait 49'); b.update(); a(b.ai === 'warning', 'initial wait ends at 50');
    const c = T.make(hp), len = hp < 14 ? 24 : 36;
    c.recover(); T.run(c, len - 1); a(c.ai === 'idle', 'recovery holds ' + (len - 1) + ' at ' + hp); c.update(); a(c.ai === 'warning', 'recovery ends at ' + len + ' at HP ' + hp);
    const d = T.make(hp); d.recover(48); T.run(d, 47); a(d.ai === 'idle', 'charge recovery holds 47 at HP ' + hp); d.update(); a(d.ai === 'warning', 'charge recovery is 48 at every HP (' + hp + ')');
    for (const [attack, ticks] of [['charge', 32], ['stomp', 30], ['rockfall', 30]]) {
      const e = T.make(hp); T.toWarning(e, attack);
      T.run(e, ticks - 1); a(e.ai === 'warning' && e.warningT === ticks - 1 && !G.eshots.length, attack + ' warning is ' + ticks + ' ticks at HP ' + hp);
      e.update(); a(e.ai === attack && e.aiT === 0, attack + ' becomes active on warning tick ' + ticks + ' at HP ' + hp);
    }
  }
});
console.log('PASS rhino: initial wait 50, recovery 36 (24 below 14 HP), charge recovery 48, warnings 32/30/30 at every health');

// Horn charge: direction locked at the start of the flare, 3 px/tick, stops at the wall, 48-tick exposed recovery.
inVM(() => {
  const { a } = T, R = T.stage();
  for (const side of [-1, 1]) {
    const b = T.make(28, R.mid), P = G.player;
    P.x = side > 0 ? R.r - 40 : R.l + 20; P.y = R.floor - P.h;
    b.attackBag = ['charge']; b.lastAttack = undefined; T.run(b, b.restLength());
    a(b.dir === side && b.face === side, 'direction locked toward Giga at the start of the warning: ' + side);
    P.x = side > 0 ? R.l + 20 : R.r - 40; // moving later must not re-aim
    T.run(b, 31); a(b.face === side && b.vx === 0, 'faces the locked direction and stands still through the flare');
    b.update(); a(b.ai === 'charge');
    const x0 = b.x; b.update(); b.update(); a(Math.abs(Math.abs(b.x - x0) - 6) < 1e-9 && Math.sign(b.x - x0) === side, 'charges at 3 px/tick in the locked direction');
    let n = 2; while (b.ai === 'charge' && n < 200) { b.update(); n++; }
    a(n < 72, 'charge ends within 70 active ticks or at the wall: ' + n);
    a(b.ai === 'idle' && b.restOverride === 48, 'then 48 exposed ticks');
    a(side > 0 ? b.x + b.w <= R.r + 1 : b.x >= R.l - 1, 'stopped at the arena bound');
  }
  // a hit by a weakness cancels the charge and resumes recovery
  const c = T.make(28); T.toActive(c, 'charge'); T.run(c, 10);
  c.hurt({ weapon: 6, kind: 'tidal', x: c.x, y: c.y, w: 8, h: 8 });
  a(c.stun === 30 && c.ai === 'idle' && c.vx === 0, 'weakness stun cancels the charge');
});
console.log('PASS rhino: horn charge locks its direction, runs 3 px/tick, stops at the wall, recovers 48 ticks, weakness cancels it');

// Seismic stomp: 30-tick crouch, fixed jump, two waves at the landing.
inVM(() => {
  const { a } = T, R = T.stage();
  for (const hp of [28, 13]) {
    const b = T.make(hp), P = G.player; P.x = R.l + 20; P.y = R.floor - P.h;
    T.toActive(b, 'stomp'); const x0 = b.x;
    b.update(); a(b.vy === -5 + 0.25 || b.vy < 0, 'launches upward');
    P.x = R.r - 30;
    let n = 1, landed = false;
    while (n < 120 && G.eshots.length === 0) { b.update(); n++; if (b.onGround && b.landed) landed = true; }
    a(landed && n > 20 && n < 60, 'lands after the fixed jump: ' + n);
    a(b.x === x0, 'the jump never tracks Giga');
    const w = G.eshots.slice();
    a(w.length === 2 && w.every(s => s.dmg === 3 && s.w === 12 && s.h === 12 && s.life === 60 && Math.abs(Math.abs(s.vx) - 2.4) < 1e-9 && s.big), 'two 12x12 waves, 3 damage, 2.4 px/tick, life 60');
    a(w[0].vx * w[1].vx < 0, 'opposite directions');
    a(w.every(s => Math.abs(s.y + s.h - R.floor) <= 7), 'on the floor');
    while (b.ai === 'stomp' && n < 200) { b.update(); n++; }
    a(n === 80 && b.ai === 'idle', 'active for 80 ticks then recovery: ' + n);
  }
});
console.log('PASS rhino: stomp crouches 30, jumps straight up, lands and emits two 2.4 px/tick floor waves, recovers after 80');

// Rockfall: fixed lanes, release times, speed, life, size, floor impact, the extra low-health lane with its own marker.
inVM(() => {
  const { a } = T, R = T.stage(), o = R.l - 16;
  for (const hp of [28, 14, 13]) {
    const b = T.make(hp), P = G.player;
    T.toWarning(b, 'rockfall');
    const low = hp < 14, offs = low ? [48, 128, 208, 88] : [48, 128, 208];
    a(b.lanes.join() === offs.map(v => o + v).join(), 'lanes are arena origin + ' + offs.join() + ' at HP ' + hp);
    P.x = R.l + 30; T.run(b, 15); P.x = R.r - 30; T.run(b, 14);
    a(b.lanes.join() === offs.map(v => o + v).join() && b.warningT === 29, 'no tracking during the warning');
    a(G.shake >= 2 && !G.eshots.length, 'the warning shakes the screen and drops nothing');
    b.update(); a(b.ai === 'rockfall' && b.aiT === 0);
    const shots = [];
    for (let i = 0; i < (low ? 110 : 90); i++) {
      const before = G.eshots.length; b.update();
      for (const s of G.eshots.slice(before)) shots.push([i, s]);
    }
    a(shots.length === offs.length, offs.length + ' rocks at HP ' + hp + ': ' + shots.length);
    a(shots.map(([i]) => i).join() === (low ? '0,20,40,60' : '0,20,40') || shots.map(([i]) => i + 1).join() === (low ? '0,20,40,60' : '0,20,40'), 'released at ticks 0/20/40' + (low ? '/60' : ''));
    a(shots.every(([, s], k) => s.dmg === 3 && s.w === 12 && s.h === 12 && s.life === 50 && s.vy === 3 && s.vx === 0 && cx(s) === o + offs[k]), 'rocks: 12x12, 3 damage, 3 px/tick straight down at their lane');
    a(b.ai === 'idle', 'ends after ' + (low ? 110 : 90) + ' active ticks');
    for (let i = 0; i < 80; i++) for (const [, s] of shots) s.update();
    a(shots.every(([, s]) => s.dead), 'rocks end on the floor');
  }
  const b = T.make(13); T.toWarning(b, 'rockfall');
  const before = G.shake; G.shake = 0; b.update(); a(G.shake >= 2, 'tremor-language shake every warning tick');
  // the warning's lanes are drawn (dust and brackets), the fourth in its own colours
  const calls = []; const real = ctx.fillRect; ctx.fillRect = (...args) => { calls.push([ctx.fillStyle, ...args]); };
  b.draw(); ctx.fillRect = real;
  a(calls.some(c => c[0] === '#bff6ff') && calls.some(c => c[0] === '#d8c4a0'), 'the added lane has its own marker colour beside the normal dust lanes');
});
console.log('PASS rhino: rockfall lanes +48/+128/+208 (+88 below 14 HP), releases 0/20/40(/60), 3 px/tick, life 50, warning shake, marker for the added rock');

// Damage: Buster by charge, every special, weakness 4 + 30-tick stun for both, contact and projectile damage, Arms and Body armor.
inVM(() => {
  const { a } = T; T.stage();
  const dmg = (weapon, kind, extra = {}) => { const b = T.make(28); b.inv = 0; b.hurt({ weapon, kind, x: b.x, y: b.y, w: 8, h: 8, ...extra }); return 28 - b.hp; };
  a(dmg(0, 'pellet') === 1 && dmg(0, 'charge1') === 2 && dmg(0, 'charge2') === 3 && dmg(0, 'charge3') === 4, 'Buster 1/2/3/4');
  a(dmg(0, 'charge3', { arms: true }) === 4 && dmg(0, 'charge2', { arms: true }) === 4, 'the Arms breaker keeps a full charge at 4');
  for (const [w, k] of [[6, 'tidal'], [1, 'fireball']]) {
    const b = T.make(28); T.toActive(b, 'stomp'); b.inv = 0; b.hurt({ weapon: w, kind: k, x: b.x, y: b.y, w: 8, h: 8 });
    a(28 - b.hp === 4 && b.stun === 30 && b.inv === 30 && b.ai === 'idle', 'weapon ' + w + ': 4 damage, 30-tick stun and invulnerability, attack cancelled');
  }
  a(dmg(2, 'ice') === 1 && dmg(3, 'spark') === 1 && dmg(5, 'quakePod') === 1, 'non-weak specials deal 1');
  const b = T.make(28), P = G.player; P.inv = 0; P.hp = P.maxhp; P.damage(b.dmg, cx(b)); a(P.hp === P.maxhp - 8, 'contact 4 is doubled to 8');
  P.inv = 0; P.hp = P.maxhp; G.progress.collectibles = ['armor-body']; P.damage(4, 0); a(P.hp === P.maxhp - 6, 'Anchor Plating takes contact from 8 to 6');
  P.inv = 0; P.hp = P.maxhp; P.damage(3, 0); a(P.hp === P.maxhp - 5, 'and rocks or waves from 6 to 5'); G.progress.collectibles = [];
  // death clears the encounter's shots and a weakness hit leaves already released rocks alone
  const c = T.make(28); T.toActive(c, 'rockfall'); T.run(c, 25); const rocks = G.eshots.length; a(rocks >= 2);
  c.inv = 0; c.hurt({ weapon: 6, kind: 'tidal', x: c.x, y: c.y, w: 8, h: 8 }); a(G.eshots.length === rocks, 'released rocks keep their bounded lifetime');
  c.hp = 1; c.inv = 0; c.hurt({ weapon: 0, kind: 'pellet', x: c.x, y: c.y, w: 8, h: 8 }); a(c.state === 'dying' && G.eshots.length === 0, 'defeat clears every shot');
});
console.log('PASS rhino: Buster/Arms/special damage, equal Tidal and Blaze weakness with 30-tick stun, contact 4, Body armor halving, cleanup');

// draw() is pure and silent in every pose.
inVM(() => {
  const { a } = T, R = T.stage();
  let sounds = 0; const old = SFX; SFX = () => { sounds++; };
  try {
    for (const attack of ['charge', 'stomp', 'rockfall']) for (const hp of [28, 13]) {
      const b = T.make(hp); T.toWarning(b, attack);
      const key = () => JSON.stringify(b, (k, v) => k === 'S' ? undefined : v);
      for (const phase of ['warning', 'active', 'recovery']) {
        if (phase === 'active') T.run(b, b.warningLength());
        if (phase === 'recovery') { T.run(b, 40); b.recover(); }
        const before = key(); sounds = 0; for (let i = 0; i < 6; i++) { G.t++; b.draw(); }
        a(before === key() && sounds === 0, 'draw mutated the actor or played audio in ' + attack + ' ' + phase);
      }
    }
    sounds = 0;
    for (const state of ['enter', 'pose', 'ready', 'dying']) { const b = T.make(28); b.state = state; b.draw(); }
    const b = T.make(28); b.stun = 10; b.draw();
    a(sounds === 0, 'draw is silent in every state');
  } finally { SFX = old; }
  const S = rhinoSprites();
  for (const k of ['entry', 'idle0', 'idle1', 'warnCharge', 'charge', 'crouch', 'air', 'command', 'stun', 'death']) a(S[k].w === 80 && S[k].h === 64 && S[k].ax === 40 && S[k].ay === 60 && rhinoSprites()[k] === S[k], 'shared anchor and cached pose ' + k);
});
console.log('PASS rhino: draw() is pure and silent in every pose; ten poses share one cached anchor');


// ---- Real-input boss fights ----
// The bot walks into the door, then moves, jumps and shoots with ordinary key presses; nothing grants health or damage.
function fightBoss(s, { weapon = 0, limit = 9000 } = {}) {
  const g = s.game;
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run('G.phase'), 'boss', 'reached the boss phase');
  assert.equal(g.run("G.boss instanceof Rhino&&G.boss.hp===28&&G.boss.maxhp===28&&G.boss.state==='fight'"), true);
  let jumpT = 0, ticks = 0, maxStun = 0; const seen = new Set();
  for (; g.run("G.phase==='boss'") && ticks < limit; ticks++) {
    const keys = [];
    const v = g.run(`(()=>{const P=G.player,B=G.boss,R=ROOM();return {px:cx(P),pg:P.onGround,pf:P.face,bx:cx(B),ai:B.ai,att:B.attack,l:R.l,r:R.r,stun:B.stun,lanes:B.lanes,bdir:B.dir,
      wave:G.eshots.some(s=>!s.dead&&s.kind==='shock'&&Math.abs(cx(s)-cx(P))<50&&Math.sign(cx(P)-cx(s))===Math.sign(s.vx))}})()`);
    maxStun = Math.max(maxStun, v.stun); if (v.ai !== 'idle') seen.add(v.ai);
    const gap = Math.abs(v.px - v.bx), want = v.px < v.bx ? 1 : -1;
    if (jumpT === 0) {
      if ((v.ai === 'warning' || v.ai === 'rockfall') && v.att === 'rockfall') {
        // stand where every lane is at least 30 px away
        let best = v.px, bestD = -1;
        for (let x = v.l + 12; x <= v.r - 12; x += 4) { const dmin = Math.min(...v.lanes.map(l => Math.abs(l - x))); if (dmin > bestD) { bestD = dmin; best = x; } }
        if (Math.min(...v.lanes.map(l => Math.abs(l - v.px))) < 30) keys.push(best > v.px ? 'right' : 'left');
      } else {
        if (v.pf !== want) keys.push(want > 0 ? 'right' : 'left');
        else if (gap < 90) keys.push(want > 0 ? 'left' : 'right');
        else if (gap > 150) keys.push(want > 0 ? 'right' : 'left');
        if (v.px < v.l + 24) keys.push('right'); if (v.px > v.r - 24) keys.push('left');
      }
    }
    if (jumpT > 0) { keys.push('jump'); jumpT--; }
    else if (v.pg && (v.wave || (v.ai === 'charge' && gap < 62 && Math.sign(v.bx - v.px) === -v.bdir))) { jumpT = 36; keys.push('jump'); }
    if (weapon ? ticks % 4 === 0 : ticks % 6 < 3) keys.push('shoot');
    advance(s, keys, 1, { assertAlive: false });
    if (g.run("G.player.state==='dead'")) break;
  }
  return { s, g, ticks, maxStun, seen, dead: g.run("G.player.state==='dead'"), phase: g.run('G.phase'), hp: g.run('G.player.hp'), bossHp: g.run('G.boss?G.boss.hp:0') };
}
function doorFixture(seed, { ownSpecials = false, weapon = 0 } = {}) {
  const s = startFresh('earth', { isolateEnemies: true }), g = s.game;
  if (ownSpecials) g.run('G.progress.manta=true;G.progress.mantis=true;'); // Tidal Burst and Blaze Arc
  g.run(`(()=>{const L=G.level,d=L.door;G.state='play';G.phase='play';G.pt=120;const P=G.player;P.state='normal';P.inv=0;
    P.x=d.col*16-P.w-30;P.y=(d.bot+1)*16-P.h;P.onGround=true;P.vx=0;G.camx=Math.max(0,d.col*16+16-256);G.camy=0;Math.random=srng(${seed});
    G.energy.fill(28);P.weapon=${weapon};})()`);
  return s;
}
const survives = (res, label) => { assert.equal(res.dead, false, 'Giga survived ' + label); assert.equal(res.phase, 'victory', label + ' ends in victory'); return res; };
for (const seed of [1, 2, 2026]) {
  const res = survives(fightBoss(doorFixture(seed)), 'Buster-only seed ' + seed);
  assert.equal(res.g.run('G.lives'), 3);
  console.log(`PASS rhino: real-input Buster-only fight on the top-band arena, seed ${seed}: door, intro fill and victory in ${res.ticks} ticks, Giga HP ${res.hp}, attacks seen ${[...res.seen].join('/')}`);
}
for (const [weapon, label] of [[6, 'Tidal Burst'], [1, 'Blaze Arc']]) {
  const res = survives(fightBoss(doorFixture(2026, { ownSpecials: true, weapon }), { weapon }), label);
  assert.equal(res.maxStun, 30);
  console.log(`PASS rhino: real-input ${label} fight, weakness stun seen, victory in ${res.ticks} ticks, Giga HP ${res.hp}`);
}
// Giga dying mid-fight: retry clears the Rhino and its shots, returns to the door checkpoint with a fresh 28 HP boss.
{
  const s = doorFixture(5), g = s.game;
  for (let i = 0; i < 600 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run('G.phase'), 'boss');
  for (let i = 0; i < 3000 && g.run("G.player.state!=='dead'"); i++) advance(s, [], 1, { assertAlive: false });
  assert.equal(g.run('G.player.state'), 'dead', 'a passive Giga is killed');
  advance(s, [], 175, { assertAlive: false });
  assert.equal(g.run('G.boss===null&&G.eshots.length===0&&!G.ents.some(e=>e.boss)&&G.player.hp===G.player.maxhp&&G.player.state!=="dead"'), true, 'retry clears the encounter');
  assert.equal(g.run('Math.abs(G.checkpoint.y-(G.level.door.bot+1)*16)<1&&G.checkpoint.x<G.level.door.col*16'), true, 'returns to the door checkpoint');
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run("G.phase==='boss'&&G.boss.hp===28&&G.boss.ai==='idle'&&G.eshots.length===0"), true, 'a fresh Rhino on the second attempt');
  console.log('PASS rhino: death mid-fight clears the Rhino and shots; retry returns to the door and meets a fresh 28 HP Rhino');
}
