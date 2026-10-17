'use strict';
// Double-tap dash: two taps of the same direction on the ground start a dash that runs without the dash button held.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const pass = name => console.log('PASS', name);

// one tick with the given held set, then optional idle ticks
const tick = (game, held = {}, prev = {}) => game.run(`inCur=${JSON.stringify(held)}; inPrev=${JSON.stringify(prev)}; G.player.update()`);
const idle = (game, n) => { for (let i = 0; i < n; i++) tick(game); };
// press a direction for one tick, then release it, so the next tick's press is a fresh edge
const tap = (game, dir) => { tick(game, { [dir]: true }, {}); tick(game, {}, { [dir]: true }); };
const dashT = game => game.run('G.player.dashT');

function grounded() {
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.phase='play'; G.player.state='normal'");
  idle(game, 90);
  assert.equal(game.run('G.player.onGround'), true, 'Giga settles on the stage floor');
  return game;
}

{
  const game = grounded();
  tap(game, 'right'); idle(game, 3);
  assert.equal(dashT(game), 0, 'a single tap does not dash');
  pass('a single tap does not dash');
}

{
  const game = grounded();
  const x0 = game.run('G.player.x');
  tap(game, 'right');
  tap(game, 'right');
  assert.equal(game.run('G.player.dashTap'), true);
  assert.equal(game.run('G.player.dashDir'), 1);
  assert.equal(game.run('G.player.face'), 1);
  assert.equal(game.run('G.player.vx'), 3.5);
  idle(game, 10);
  assert.ok(dashT(game) > 0, 'the tap dash keeps running with no button or direction held');
  assert.equal(game.run('G.player.vx'), 3.5);
  assert.ok(game.run('G.player.x') - x0 > 30, 'Giga covers ground at dash speed');
  pass('double-tap right starts a dash that runs without the dash button held');
}

{
  const game = grounded();
  tap(game, 'left');
  idle(game, 2);
  tap(game, 'left');
  assert.equal(game.run('G.player.dashDir'), -1);
  assert.equal(game.run('G.player.face'), -1);
  assert.equal(game.run('G.player.vx'), -3.5);
  pass('double-tap left dashes left');
}

{
  const game = grounded();
  tap(game, 'right');
  tap(game, 'left');
  assert.equal(dashT(game), 0, 'taps of opposite directions do not form a double tap');
  pass('opposite-direction taps do not dash');
}

{
  const game = grounded();
  tap(game, 'right');
  idle(game, 20);
  tap(game, 'right');
  assert.equal(dashT(game), 0, 'taps spaced beyond the window do not dash');
  pass('taps outside the window do not dash');
}

{
  const game = grounded();
  tap(game, 'right');
  tap(game, 'right');
  assert.ok(dashT(game) > 0);
  tick(game, { left: true }, { right: true });
  assert.equal(dashT(game), 0, 'reversing direction cancels a tap dash');
  pass('reversing direction cancels a tap dash');
}

{
  const game = grounded();
  tap(game, 'right');
  tap(game, 'right');
  idle(game, 60);
  assert.equal(dashT(game), 0, 'a tap dash ends after its authored length');
  assert.equal(game.run('G.player.dashTap'), true);
  pass('a tap dash ends after 32 ticks');
}

{
  const game = grounded();
  tick(game, { dash: true }, {});
  assert.equal(game.run('G.player.dashTap'), false);
  assert.ok(dashT(game) > 0);
  tick(game, {}, { dash: true });
  assert.equal(dashT(game), 0, 'releasing the dash button still ends a button dash');
  pass('button dash is unchanged and still ends on release');
}
