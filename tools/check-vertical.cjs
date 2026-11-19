'use strict';
// Focused runtime fixtures: real input/physics for arrival, camera, checkpoint,
// retry and door transit. Canvas spies check coordinates, not pixel quality.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { advance } = require('./stage-harness.cjs');
const pass = label => console.log('PASS vertical:', label);

function arenaFixture(origin = 224) {
  const game = createGame();
  game.run(`(() => {
    const offset=${origin}/16, height=offset+14;
    const rows=Array.from({length:height},()=>Array(32).fill('.'));
    for(let y=offset+11;y<height;y++)for(let x=0;x<16;x++)rows[y][x]='#';
    rows[offset+10][2]='@';rows[offset+10][8]='C';
    for(let y=0;y<BOSS_ROOM.length;y++)for(let x=0;x<16;x++)rows[y+offset][x+16]=BOSS_ROOM[y][x];
    if(offset){rows[10][8]='C';for(let x=8;x<11;x++)rows[11][x]='#';}
    LEVEL_DATA.intro.chunks=[0,16].map(x=>rows.map(row=>row.slice(x,x+16).join('')));
    LEVEL_DATA.intro.gates=[];LEVEL_DATA.intro.controls=[];LEVEL_DATA.intro.permanents=[];LEVEL_DATA.intro.gimmicks=[];LEVEL_DATA.intro.materials=[];
    G.progress=defaultProgress();G.lives=3;Math.random=srng(2026);startStage('intro');
  })()`);
  return { game, stageId: 'intro' };
}
const read = s => s.game.run('({phase:G.phase,player:G.player.state,x:cx(G.player),feet:G.player.y+G.player.h,hp:G.player.hp,camy:G.camy})');

{
  const s = arenaFixture();
  assert.equal(s.game.run('G.level.h'),28);
  assert.equal(s.game.run('G.camy'),224);
  assert.equal(s.game.run('G.player.beamY'),184);
  advance(s,[],180);
  assert.equal(read(s).player,'normal');assert.equal(read(s).feet,400);
  advance(s,['jump'],20);
  assert.ok(read(s).camy<224,'rising movement reveals higher world space');
  advance(s,[],60);
  assert.equal(read(s).camy,224);assert.equal(read(s).feet,400);
  advance(s,['right'],65);
  assert.equal(s.game.run('G.level.checkpoints.find(c=>c.y===176).on'),false,'passing below upper checkpoint cannot acquire it');
  assert.equal(s.game.run('G.checkpoint.y'),400);
  s.game.run('G.energy[2]=13;G.player.die();');
  advance(s,[],170,{assertAlive:false});
  assert.equal(s.game.run('G.phase'), 'ready');
  assert.equal(s.game.run('G.camy'),224);
  assert.equal(s.game.run('G.player.beamY'),184);
  assert.equal(s.game.run('G.energy[2]'),13);
  advance(s,[],180);
  assert.equal(read(s).feet,400);assert.equal(read(s).hp,28);
  s.game.run('G.player.x=150;G.player.y=150;G.player.onGround=true;G.player.die();');
  advance(s,[],1,{assertAlive:false});
  assert.equal(s.game.run('G.level.checkpoints.find(c=>c.y===176).on'),false,'dead player cannot acquire tall checkpoint');
  assert.equal(read(s).camy,224,'death preserves camera elevation');
  pass('two-axis arrival/jump follow, elevation-aware checkpoint and ordinary retry');
}

{
  const game=createGame();
  game.run(`(() => {
    const rows=Array.from({length:28},(_,y)=>Array(32).fill(y>=25?'#':'.'));
    rows[24][2]='@';rows[24][5]='w';rows[5][5]='w';rows[5][8]='M';rows[6][5]='#';
    LEVEL_DATA.intro.chunks=[0,16].map(x=>rows.map(row=>row.slice(x,x+16).join('')));
    LEVEL_DATA.intro.materials=[];LEVEL_DATA.intro.gimmicks=[{id:'persistent',kind:'platform',centerX0:200,centerX1:200,topY0:400,topY1:304,width:32,height:8,delay:0}];
    G.progress=defaultProgress();G.lives=3;startStage('intro');for(let i=0;i<180;i++)tick();
    const lower=G.level.spawns.find(s=>s.k==='w'&&s.y===400),upper=G.level.spawns.find(s=>s.k==='w'&&s.y===96);
    window.lowerSpawn=lower;window.upperSpawn=upper;window.firstLower=lower.ent;
    if(!lower.ent||lower.ent.dead||upper.ent)throw Error('wrong lower-window activation');
    if(lower.ent.y+lower.ent.h!==400)throw Error('lower enemy deleted/fell through ground');
    window.persistentPlatform=G.ents.find(e=>e.worldPlatform);
    G.camy=0;updateSpawns();G.ents=G.ents.filter(e=>!e.dead);
    if(lower.ent||!upper.ent)throw Error('wrong upper-window activation/cull');
    G.camy=224;updateSpawns();G.ents=G.ents.filter(e=>!e.dead);
    if(!lower.ent||lower.ent===firstLower||upper.ent)throw Error('vertical reentry did not recreate marker');
    for(let i=0;i<5;i++)updateSpawns();
    if(G.ents.filter(e=>e.spawn===lower).length!==1)throw Error('duplicate marker actor');
    if(!G.ents.includes(persistentPlatform)||persistentPlatform.dead)throw Error('world platform was camera-culled');
    G.level.playAge=180;persistentPlatform.update();
    if(persistentPlatform.y!==304)throw Error('offscreen visit reset platform clock');
  })()`);
  pass('lower enemies survive, marker actors cull/reenter vertically, world platforms persist');
}

{
  const s=arenaFixture();
  advance(s,[],180);
  // A lower, valid dry floor must survive even if the camera is at the top.
  s.game.run(`G.level.t[27*G.level.w+3]=T_SOLID;G.player.x=48;G.player.y=406;G.player.vy=0;G.player.onGround=true;G.camy=0;G.player.update();`);
  assert.equal(read(s).player,'normal');assert.equal(read(s).feet,432);
  s.game.run('G.player.y=465;G.player.vy=0;G.camy=224;G.player.update();');
  assert.equal(read(s).player,'dead','death follows world bottom rather than previous viewport');
  const draw=arenaFixture();
  draw.game.run(`window.blitCalls=[];window.rectCalls=[];ctx.drawImage=(...a)=>blitCalls.push(a.slice(1));ctx.fillRect=(...a)=>rectCalls.push(a);G.level.lava=[[5,26]];G.camx=0;G.camy=224;drawLevelTiles();`);
  assert.deepEqual(Array.from(draw.game.run('blitCalls[0]')),[0,224,400,224,0,0,400,224]);
  assert.equal(draw.game.run('rectCalls.some(r=>r[0]===80&&r[1]===192&&r[2]===16&&r[3]===16)'),true,'lava matches lower collision rows');
  assert.equal(draw.game.run('blitCalls.some(r=>r.length===8&&r[4]===256&&r[5]===128&&r[6]===16&&r[7]===48)'),true,'translated shutter draws relative to camera (the shutter art is blitted, cropped from its bottom)');
  // Boss encounters lock to 4:3 (256x224) pillarboxed inside the 400x224 buffer.
  assert.deepEqual(JSON.parse(draw.game.run('JSON.stringify(activeView())')),{w:400,ox:0},'traversal uses full widescreen');
  draw.game.run(`G.phase='boss';G.camx=256;G.camy=224;blitCalls.length=0;drawLevelTiles();`);
  assert.deepEqual(JSON.parse(draw.game.run('JSON.stringify(activeView())')),{w:256,ox:72},'boss fight uses 4:3 pillarboxed view');
  assert.deepEqual(Array.from(draw.game.run('blitCalls[0]')),[256,224,256,224,0,0,256,224],'boss room terrain blits at 256px width');
  pass('valid offscreen floor, world-bottom death and translated terrain/lava/shutter drawing (widescreen traversal + 4:3 boss)');
}

{
  const s=arenaFixture();advance(s,[],180);
  advance(s,['right'],140);
  assert.equal(read(s).phase,'door');
  for(let i=0;i<500&&read(s).phase!=='boss';i++)advance(s,[],1);
  assert.equal(read(s).phase,'boss');
  assert.equal(s.game.run('G.camx'),256);assert.equal(read(s).camy,224);
  assert.equal(s.game.run('ROOM().floor'),400);assert.equal(s.game.run('ROOM().top'),256);
  assert.equal(s.game.run('G.boss.y+G.boss.h'),400);
  assert.equal(s.game.run('G.checkpoint.y'),400);
  s.game.run('G.player.die();');advance(s,[],170,{assertAlive:false});advance(s,[],180);
  assert.equal(read(s).feet,400);assert.equal(read(s).camy,224);
  // A real lower road beneath a high door, not a pose inside solid terrain.
  const below=arenaFixture(0);
  below.game.run(`(() => {const rows=Array.from({length:28},()=>Array(32).fill('.'));for(let y=0;y<14;y++)for(let x=0;x<16;x++)rows[y][x+16]=BOSS_ROOM[y][x];rows[26][2]='@';rows[27].fill('#');LEVEL_DATA.intro.chunks=[0,16].map(x=>rows.map(row=>row.slice(x,x+16).join('')));LEVEL_DATA.intro.gimmicks=[];LEVEL_DATA.intro.materials=[];startStage('intro');})()`);
  advance(below,[],180);advance(below,['right'],175);
  assert.equal(read(below).phase,'play');assert.equal(read(below).feet,432);
  assert.ok(read(below).x>256,'actual input passes beneath shutter without encounter entry');
  pass('real translated door/boss entry and retry, with no trigger from a lower route');
}

// Translation equivalence exercises attacks, projectiles and custom drawing,
// rather than asserting authored boss constants independently of behavior.
function simulateBoss(key,origin) {
  const s=arenaFixture(origin),game=s.game;
  return game.run(`(() => {
    Math.random=srng(771);G.camx=256;G.camy=${origin};G.phase='bossintro';
    G.player=new Player(296,${origin}+176);G.player.state='normal';
    const b=new BOSS_TYPES[${JSON.stringify(key)}](436);G.ents=[b,...(b.segs||[])];G.eshots=[];
    window.paintCalls=[];ctx.fillRect=(...a)=>paintCalls.push(a);ctx.drawImage=(image,...a)=>paintCalls.push(a);
    const num=n=>Math.round(n*1e5)/1e5, samples=[];
    for(let i=0;i<760;i++){
      G.t=i;b.update();if(b.state==='ready'){b.hp=b.maxhp;b.start();G.phase='boss';}
      if(${JSON.stringify(key)}==='zenith'&&i===380)b.die();
      for(const shot of G.eshots)shot.update();G.eshots=G.eshots.filter(s=>!s.dead);
      paintCalls.length=0;b.draw();for(const shot of G.eshots)shot.draw();
      if(i%30===0)samples.push({state:b.state,ai:b.ai,phase:b.phase||1,x:num(b.x),y:num(b.y-${origin}),hp:b.hp,
        shots:G.eshots.map(s=>[s.kind,num(s.x),num(s.y-${origin}),num(s.vx),num(s.vy)]),draw:paintCalls.map(a=>a.map(n=>typeof n==='number'?num(n):n))});
    }
    return samples;
  })()`);
}
for(const key of ['goliath','mantis','tortoise','serpent','zenith']){
  const zero=JSON.parse(JSON.stringify(simulateBoss(key,0))),shifted=JSON.parse(JSON.stringify(simulateBoss(key,224)));
  assert.deepEqual(shifted,zero,key+' behavior and screen drawing are unchanged by arena translation');
}
pass('all five bosses, projectiles and custom drawings behave equivalently at arena y0/y224');

{
  const s=arenaFixture();
  s.game.run(`(() => {
    G.phase='play';G.camx=0;G.camy=128;G.player=new Player(160,304);G.player.state='normal';
    for(let x=4;x<13;x++)G.level.t[15*G.level.w+x]=T_SOLID;
    for(const type of ['walker','turret']){
      G.eshots=[];const e=type==='walker'?new Walker(80,224):new Turret(80,224);
      e.face=1;e.shooting=13;e.timer=1;e.think();const shot=G.eshots[0];
      if(!shot||!shot.solid)throw Error(type+' did not use terrain collision');
      for(let i=0;i<80&&!shot.dead;i++)shot.update();
      if(!shot.dead||Math.floor(cy(shot)/16)!==15)throw Error(type+' fired through separating floor');
    }
  })()`);
  const legacy=arenaFixture(0);
  legacy.game.run(`G.player=new Player(160,176);G.eshots=[];const e=new Turret(80,112);e.timer=1;e.think();if(G.eshots[0].solid)throw Error('legacy shot contract changed');`);
  pass('tall-map regular enemy fire stops at separating terrain; legacy shots retain behavior');
}
console.log('Vertical checks passed. Canvas spies do not establish pixel quality or controller feel.');
