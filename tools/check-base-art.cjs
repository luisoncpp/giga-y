'use strict';
// Semantic art/geometry integration checks. Real pixels are covered by the browser fixture.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {createGame}=require('./game-harness.cjs');
const baseline=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../assets/vanguard-base-v1/map-baseline.json'),'utf8'));
const game=createGame();
const read=code=>JSON.parse(game.run('JSON.stringify('+code+')'));
game.run("startHub('trans',{refill:true});for(let i=0;i<60;i++)tick();");
assert.equal(game.run('G.level.theme'),'base');
assert.deepEqual(read('({tiles:Array.from(G.level.t),rects:HUB_RECTS,rooms:HUB_ROOMS,doors:HUB_DOORS,spawns:HUB_SPAWNS,points:HUB_POINTS})'),baseline);
console.log('PASS base art preserves every collision cell, room, door, spawn and interaction point');
const before=read('({x:G.player.x,y:G.player.y,hp:G.player.hp,progress:G.progress,t:G.t})');
const writes=game.writes;
game.run('drawHub();',10000);
assert.deepEqual(read('({x:G.player.x,y:G.player.y,hp:G.player.hp,progress:G.progress,t:G.t})'),before);
assert.equal(game.writes,writes);
for(const d of read('HUB_DOORS')) {
  game.run(`placeNova(${d.x0+16},${d.floorY});useHubDoor(${JSON.stringify(d.id)});`);
  assert.equal(game.run('G.hub.doorX'),d.x0+8);
  game.run('for(let i=0;i<8;i++)tick();drawHub();');
  assert.equal(game.run('G.hub.fade.phase'),'out');
  game.run('for(let i=0;i<40;i++)tick();drawHub();');
  assert.equal(game.run('G.hub.doorX'),null);
  const target=baseline.doors.find(t=>t.id===d.to);
  assert.equal(game.run('cx(G.player)'),target.front);
  assert.equal(game.run('G.player.y+G.player.h'),target.floorY);
}
console.log('PASS door animation source and reset across every paired room; drawing is read-only');
game.run("startHub('sim');G.player.hp=1;G.hub.nurse='inside';placeNova(HUB_NURSE_DOOR,HUB_LOWER_Y);healAtNurse();");
assert.equal(game.run('G.hub.doorX'),1824);
game.run('for(let i=0;i<160;i++)tick();drawHub();');
assert.equal(game.run('G.hub.doorX'),null);
assert.equal(game.run('G.player.hp===G.player.maxhp'),true);
assert.equal(game.run('menuRamp===BASE.trim'),true);
console.log('PASS Nurse door closes after healing; teleport frames use the approved base trim');
game.run(`(()=>{
  const calls=[],draw=ctx.drawImage,th=G.level.th;
  ctx.drawImage=(image,x,y)=>calls.push({image,x,y});
  try {
    G.camx=576;
    for(const camy of [224,176,112,64,0]) {
      G.camy=camy;calls.length=0;drawBackground();
      for(const image of [th.farC,th.midC]) {
        const layer=calls.filter(c=>c.image===image);
        if(layer.length!==2||layer.some(c=>272-camy-c.y!==48))throw Error('hangar moved inside the window during a climb');
        if(layer[1].x-layer[0].x!==512)throw Error('hangar wrap copies disconnected');
      }
    }
    calls.length=0;G.camx=600;drawBackground();
    if(calls.find(c=>c.image===th.farC).x===calls.find(c=>c.image===th.midC).x)throw Error('hangar lost horizontal depth');
  } finally {ctx.drawImage=draw;}
})()`);
console.log('PASS hangar stays registered to the windows during vertical camera travel, with horizontal depth and wrap copies');
