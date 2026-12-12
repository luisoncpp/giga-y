'use strict';
// Runtime contract checks for Storm Reactor's map-owned cells, beams and coil.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { advance } = require('./stage-harness.cjs');

const game = createGame({ botTuning: true }); // scripted fights; see game-harness.cjs
const data = game.run(`(() => {const d=LEVEL_DATA.elec;const rows=Array.from({length:28},()=> '');for(const c of d.chunks)for(let y=0;y<28;y++)rows[y]+=c[y];return {width:rows[0].length,rows,def:d}})()`);
assert.equal(data.width, 320);
assert.equal(data.rows[24][2], '@');
assert.equal(data.rows[24][315], 'B');
assert.equal(data.def.bossRoomY, 224);
game.run("G.progress=defaultProgress();G.lives=3;startStage('elec');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';G.player.inv=0;");
assert.deepEqual(Array.from(game.run('G.level.checkpoints.map(cp=>Math.round((cp.x-8)/16)).sort((a,b)=>a-b)')), [80, 161, 250]);

const pulse = game.run("G.level.gimmicks.find(g=>g.kind==='pulse'&&g.id==='reactor-yard')");
game.run('G.level.playAge=69;advanceWorldClock();');
assert.equal(game.run(`tileAt2(G.level,${pulse.cells[0].rect[0]},${pulse.cells[0].rect[1]})===T_PULSE`), true, 'pulse turns solid at its authored on tick');
game.run('G.level.playAge=139;advanceWorldClock();');
assert.equal(game.run(`tileAt2(G.level,${pulse.cells[0].rect[0]},${pulse.cells[0].rect[1]})===T_EMPTY`), true, 'pulse disappears at its authored off tick');

const coilResult = game.run(`(() => {const L=G.level,m=L.materials.find(x=>x.kind==='coil'),g=L.gimmicks.find(x=>x.id==='reactor-battery-lift'),shot=new PShot('spark',m.rect[0]*16+8,m.rect[1]*16+8,1);const r=worldWeaponImpact(L,shot,shot,{x:shot.x,y:shot.y,w:shot.w,h:shot.h});return {r,powered:m.powered,unpowered:g.unpowered}})()`);
assert.equal(coilResult.r, 'stop'); assert.equal(coilResult.powered, true); assert.equal(coilResult.unpowered, false);
game.run('resetWorldClock();');
assert.equal(game.run("G.level.gimmicks.find(g=>g.id==='reactor-battery-lift').unpowered"), false, 'powered lift stays powered on retry');
assert.equal(game.run("worldPlatformPosition(G.level.gimmicks.find(g=>g.id==='reactor-core-elevator'),60)[1]===176"), true, 'ride elevator begins at roof stop');
game.run("startStage('elec');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';");
assert.equal(game.run("G.level.gimmicks.find(g=>g.id==='reactor-battery-lift').unpowered"), true, 'fresh stage load resets battery power');

const beam = game.run("G.level.gimmicks.find(g=>g.id==='corr-arc-1')");
game.run(`G.level.playAge=105;G.player.x=${beam.rect[0]+1};G.player.y=${beam.rect[1]+20};G.player.hp=G.player.maxhp;G.player.inv=0;G.stormBeamStartX=G.player.x;`);
game.run('updateWorldHazards();');
const pushed = game.run(`({x:G.player.x,hp:G.player.hp})`);
assert.ok(pushed.x > game.run('G.stormBeamStartX'), 'active arc beam pushes Giga out');
assert.ok(pushed.hp < 28, 'active arc beam damages Giga');
const coreBeam = game.run("G.level.gimmicks.find(g=>g.id==='core-arc-1')");
game.run(`G.level.playAge=150;G.player.x=${coreBeam.rect[0]-4};G.player.y=${coreBeam.rect[1]+20};G.player.inv=50;G.player.state='normal';G.stormInvHp=G.player.hp;G.stormCoreX=G.player.x;updateWorldHazards();`);
assert.ok(game.run('G.player.x>G.stormCoreX'), 'core arc beam always pushes east');
assert.equal(game.run('G.player.hp===G.stormInvHp'), true, 'invulnerability still blocks beam damage while push-out remains');

game.run("G.serpentWeakCheck=(()=>{const b=new Serpent(0);b.state='fight';b.hp=b.maxhp=28;b.inv=0;b.bolts=[1,2];b.ai='bolt';const hit=new PShot('fireball',0,0,1);b.hurt(hit);return {ai:b.ai,stun:b.stun,bolts:b.bolts.length}})();");
assert.deepEqual(JSON.parse(game.run('JSON.stringify(G.serpentWeakCheck)')), { ai: 'idle', stun: 30, bolts: 0 });
game.run("G.stormDive=(()=>{const b=new Serpent(0);b.state='fight';b.ai='dive';b.aiT=0;b.x=ROOM().mid-b.w/2;b.y=ROOM().top+40;b.fight();const target=[b.targetX,b.targetY];b.aiT=23;G.player.x=ROOM().l+4;b.fight();const stable=b.x===b.launchX-b.w/2&&b.targetX===target[0]&&b.targetY===target[1];b.fight();return {stable,released:b.x!==b.launchX-b.w/2}})();");
assert.equal(game.run('G.stormDive.stable'), true, 'Serpent dive holds its launch point and announced target for the tell');
assert.equal(game.run('G.stormDive.released'), true, 'Serpent dive launches after the fixed tell');
console.log('Storm Reactor checks passed: map, pulse windows, Spark coil, arc push/damage, and Volt Serpent recovery/dive tells.');
