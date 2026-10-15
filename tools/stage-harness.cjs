'use strict';
// Scripted input helpers over the actual classic-script runtime. These do not
// grant health, invulnerability, weapons, or movement; routes supply actions.
// Fresh sessions use the pre-retune combat tuning (see createGame's botTuning).
const { createGame } = require('./game-harness.cjs');
const ACTION_KEYS = Object.freeze({ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', jump: 'KeyZ', dash: 'KeyC', shoot: 'KeyX', prev: 'KeyQ', next: 'KeyE' });
const ENEMY_MARKERS = new Set(['w', 'f', 't', 'h', 'r', 'I', 'g', 'c', 's', 'l', 'b', 'J', 'H']);

function snapshot(game) {
  return game.run(`({state:G.state,phase:G.phase,camera:{x:G.camx,y:G.camy},player:G.player&&{x:G.player.x,y:G.player.y,w:G.player.w,h:G.player.h,feet:G.player.y+G.player.h,onGround:G.player.onGround,hp:G.player.hp,maxhp:G.player.maxhp,state:G.player.state,weapon:G.player.weapon},level:G.level&&{id:G.level.id,width:G.level.w,height:G.level.h},lives:G.lives})`);
}
function startFresh(stageId, options = {}) {
  const game = createGame({ botTuning: true, ...options });
  game.run(`G.progress=defaultProgress();G.lives=3;G.checkpoint=null;Input.keyDown={};Input.keyHit={};inCur={};inPrev={};startStage(${JSON.stringify(stageId)});`);
  if (options.isolateEnemies) game.run(`for(const sp of G.level.spawns)if(${JSON.stringify([...ENEMY_MARKERS])}.includes(sp.k))sp.gone=true;`);
  const player = snapshot(game).player;
  if (player.weapon !== 0 || player.hp !== player.maxhp || game.run(`hasCollectible('armor-boots')||hasCollectible('armor-arms')||hasCollectible('armor-body')||hasCollectible('armor-helmet')`)) {
    throw new Error('Fresh baseline did not start with full derived health, Buster, and no armor');
  }
  return { game, stageId, isolatedEnemies: !!options.isolateEnemies };
}
function status(session) { return snapshot(session.game); }
function setHeld(game, buttons) {
  const held = new Set(buttons || []);
  for (const action of Object.keys(ACTION_KEYS)) game.run(`delete Input.keyDown[${JSON.stringify(ACTION_KEYS[action])}]`);
  for (const action of held) {
    if (!ACTION_KEYS[action]) throw new Error('Unsupported scripted action: ' + action);
    game.run(`Input.keyDown[${JSON.stringify(ACTION_KEYS[action])}]=true`);
  }
}
function advance(session, buttons = [], ticks = 1, options = {}) {
  if (!Number.isInteger(ticks) || ticks < 1 || ticks > (options.maxTicks || 600)) throw new Error('Tick count outside bounded range');
  const { game } = session;
  for (let i = 0; i < ticks; i++) {
    setHeld(game, buttons);
    game.run('tick()');
    const s = snapshot(game), p = s.player;
    if (options.assertAlive !== false && (!p || p.state === 'dead' || p.hp <= 0)) throw new Error(`Player died at tick ${i + 1}: ${JSON.stringify(s)}`);
    if (p && (p.x < 0 || p.x + p.w > s.level.width * 16)) throw new Error(`Player passed horizontal map bounds: ${JSON.stringify(s)}`);
    if (options.stopAtEnd && s.state !== 'play') break;
  }
  return status(session);
}
function drive(session, actions, options = {}) {
  if (!Array.isArray(actions)) throw new Error('Route must be an array of {buttons,ticks} actions');
  const limit = options.maxTotalTicks || 6000;
  let total = 0;
  for (const action of actions) {
    if (!action || !Number.isInteger(action.ticks) || action.ticks < 1) throw new Error('Each route action needs positive integer ticks');
    total += action.ticks;
    if (total > limit) throw new Error('Route exceeded total tick bound: ' + limit);
    advance(session, action.buttons || [], action.ticks, options);
  }
  return status(session);
}
module.exports = { startFresh, snapshot, status, advance, drive };
