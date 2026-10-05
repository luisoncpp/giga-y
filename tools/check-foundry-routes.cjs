'use strict';
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { advance } = require('./stage-harness.cjs');
const { mainRoute, section, heartRoute, armsRoute } = require('./foundry-route.cjs');

const geometry = mainRoute({ isolateEnemies: true });
assert.equal(geometry.state().hp, 28);
console.log('PASS Foundry: whole baseline geometry (shaft fall, lava hop, ladle carriers, press line, hall lifts, gorge) without damage or movement overrides');
const full = mainRoute();
console.log('PASS Foundry: seeded2026 whole actual-enemy Buster route; HP=' + full.state().hp);
const s = full.s;
for (let i = 0; s.game.run("G.phase!=='boss'"); i++) { assert.ok(i < 600); advance(s, [], 1); }
s.game.run('Math.random=srng(2026)');
for (let i = 0; s.game.run("G.phase==='boss'"); i++) {
  assert.ok(i < 2200);
  const buttons = [];
  if (i % 34 !== 33) buttons.push('shoot');
  if (i % 60 < 35) buttons.push('jump');
  const face = s.game.run('sign(cx(G.boss)-cx(G.player))');
  if (s.game.run('G.player.face') !== face) buttons.push(face < 0 ? 'left' : 'right');
  advance(s, buttons, 1);
}
assert.equal(s.game.run('G.phase'), 'victory');
assert.equal(s.game.run('G.lives'), 3);
advance(s, [], 330);
assert.equal(s.game.run('G.state'), 'weaponget');
assert.equal(s.game.run('G.progress.mantis&&hasWeapon(1)'), true);
advance(s, [], 91); advance(s, ['jump'], 1);
assert.equal(s.game.run('G.state'), 'select');
console.log('PASS Foundry: actual door/fill, baseline Buster Mantis victory, saved Blaze reward and selection');

for (const [d, id] of [[heartRoute(), 'heart-fire'], [armsRoute(), 'armor-arms']]) {
  assert.equal(d.s.game.writes, 1, 'one acquisition save');
  d.s.game.run('G.player.die()'); advance(d.s, [], 170, { assertAlive: false });
  assert.equal(d.s.game.run('G.level.playAge'), 0);
  assert.equal(d.s.game.run(`G.ents.some(e=>e.permanent&&e.id==='${id}')`), false);
  const reload = createGame({ storage: Object.fromEntries(d.s.game.store) });
  assert.equal(reload.run('loadGame()'), true); reload.run("startStage('fire')");
  assert.equal(reload.run(`hasCollectible('${id}')&&!G.ents.some(e=>e.permanent&&e.id==='${id}')`), true);
}
console.log('PASS Foundry: Heart cellar dash jump (out and back) and Arms chimney wall-kick climb with base kit; acquisition/save/retry/reload');

// The secrets ask for the skill they teach: a walking jump falls into the cellar
// slag, and a plain jump from the refuge block cannot reach the service room.
const walk = section(470, 400);
walk.go(400, 'left'); walk.step();
for (let i = 0; i < 90 && walk.s.game.run("G.player.state!=='dead'"); i++) advance(walk.s, ['left', 'jump'], 1, { assertAlive: false });
assert.equal(walk.s.game.run("G.player.state"), 'dead');
assert.equal(walk.s.game.run('hasCollectible("heart-fire")'), false);
const plain = section(2165, 336);
for (let i = 0; i < 60; i++) plain.step(i < 30 ? ['jump'] : []);
plain.landFeet(336, 'plain jump returns to the refuge');
assert.equal(plain.s.game.run('hasCollectible("armor-arms")'), false);
console.log('PASS Foundry: walking jump cannot clear the cellar pit; plain jump cannot reach the service room');

// Failed optional and required moves on dry ground recover with ordinary input.
const ledge = section(2820, 304);
ledge.wait("worldGimmickState(G.level.gimmicks.find(g=>g.id==='foundry-hall-lift-2'),G.level.playAge)==='dwell1'", 'lift 2 away', 300);
ledge.go(2880); ledge.wait('G.player.onGround&&!G.player.ride', 'missed lift landing', 120, ['right']);
ledge.landFeet(400, 'hall floor after missing lift 2');
ledge.go(2700, 'left'); ledge.dwell0('foundry-hall-lift-1'); ledge.go(2760); ledge.rideLift('foundry-hall-lift-1', 304);
assert.equal(ledge.state().hp, 28);
const kick = section(2165, 336);
for (let i = 0; i < 40; i++) kick.step(['right', ...(i < 14 ? ['jump'] : [])]);
kick.wait('G.player.onGround', 'chimney fall-back', 200, ['left']);
assert.equal(kick.state().hp, 28);
console.log('PASS Foundry: missed hall lift and abandoned chimney climb land on dry floors and can be retried');

for (const [x, feet] of [[860, 400], [1804, 400], [3100, 176]]) {
  const d = section(x, feet);
  d.step(); const cp = d.s.game.run('G.checkpoint.x');
  d.s.game.run('G.player.die()'); advance(d.s, [], 170, { assertAlive: false }); advance(d.s, [], 180);
  assert.equal(d.state().x, cp); assert.equal(d.state().hp, 28); assert.equal(d.state().feet, feet);
}
console.log('PASS Foundry: all three checkpoints retry to safe full-health standing starts at their own elevation');

// Actual GameOver/Continue with previously earned permanent equipment.
const over = section(3100, 176);
over.s.game.run("collectPermanent('heart-fire');collectPermanent('armor-arms');G.lives=0;G.player.die()");
advance(over.s, [], 170, { assertAlive: false });
assert.equal(over.s.game.run('G.state'), 'gameover');
advance(over.s, [], 40, { assertAlive: false }); advance(over.s, ['jump'], 1, { assertAlive: false });
advance(over.s, [], 31, { assertAlive: false }); advance(over.s, ['jump'], 1); advance(over.s, [], 180);
assert.equal(over.s.game.run('G.state'), 'play');
assert.equal(over.s.game.run('G.lives'), 2);
assert.equal(over.s.game.run('G.checkpoint'), null);
assert.equal(over.s.game.run('G.player.hp===30&&G.player.maxhp===30&&G.player.weapon===0&&cx(G.player)===40'), true);
assert.equal(over.s.game.run('G.energy.every(n=>n===28)&&!G.ents.some(e=>e.permanent)'), true);
console.log('PASS Foundry: normal GameOver/Continue restores stage while retaining both earned upgrades');
