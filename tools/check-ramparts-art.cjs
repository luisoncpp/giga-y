'use strict';
// Integration regression: stage selection must not mutate the shared fortress theme.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGame } = require('./game-harness.cjs');
const baseline = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/citadel-ramparts-tileset-v3/map-baseline.json'), 'utf8'));
const game = createGame();
game.run(`let artCalls=0;const approvedWall=RAMPARTS_TERRAIN.wall;
  RAMPARTS_TERRAIN.wall=(...args)=>{artCalls++;return approvedWall(...args);};`);
for (const id of ['final', 'fortress1', 'final', 'fortress1']) {
  const previousCalls = game.run('artCalls');
  game.run(`G.progress=defaultProgress();G.lives=3;startStage('${id}');`);
  assert.equal(game.run('THEMES.fortress.terrain.wall===zenithMaterialPx'), true, 'shared fortress theme remains Zenith');
  if (id === 'fortress1') {
    assert.ok(game.run('artCalls') > previousCalls, 'Ramparts uses the approved painter on every fresh load');
    const snapshot = game.run(`JSON.stringify((L=>({tiles:Array.from(L.t),w:L.w,h:L.h,start:L.start,
      spawns:L.spawns.map(({k,x,y})=>({k,x,y})),checkpoints:L.checkpoints,door:L.door,
      bossRoomX:L.bossRoomX,bossRoomY:L.bossRoomY,definition:LEVEL_DATA.fortress1,fakeWalls:L.fakeWalls}))(G.level))`);
    // The stage's display name is player-facing text, not collision or gameplay metadata.
    const unnamed = o => ({ ...o, definition: { ...o.definition, name: undefined } });
    assert.deepEqual(unnamed(JSON.parse(snapshot)), unnamed(baseline), 'approved collision and gameplay metadata baseline');
  } else assert.equal(game.run('artCalls'), previousCalls, 'Zenith never samples Ramparts terrain');
  game.run(`for(let i=0;i<180;i++)tick();if(G.player.state!=='normal'||G.player.hp<=0)throw Error('unsafe playable boot');drawPlay();`);
}
console.log('PASS Ramparts art: production selection, repeated stage loads, shared-theme isolation, complete map identity and playable boots');
