'use strict';
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
let game = createGame();
const pass = label => console.log('PASS world:', label);

game = createGame();
game.run(`(() => {
  const a=(v,m)=>{if(!v)throw Error(m)};
  startStage('intro'); const L=G.level,P=G.player;
  const fan={id:'f',kind:'fan',rect:[0,0,20,20],direction:1,delay:7};
  a(worldGimmickState(fan,66)==='grace','fan grace before delayed threshold');
  a(worldGimmickState(fan,67)==='off'&&worldGimmickState(fan,96)==='off','fan off boundary');
  a(worldGimmickState(fan,97)==='warning'&&worldGimmickState(fan,126)==='warning','fan warning boundary');
  a(worldGimmickState(fan,127)==='active'&&worldGimmickState(fan,216)==='active','fan active boundary');
  a(worldGimmickState(fan,217)==='off','fan period wraps');
  const crusher={kind:'crusher',rect:[0,0,32,96],delay:0},thorn={kind:'thorn',delay:0},steam={kind:'force',dir:[0,-1],delay:0};
  a(worldGimmickState(crusher,104)==='warning'&&worldGimmickState(crusher,105)==='slam'&&worldGimmickState(crusher,113)==='hold'&&worldGimmickState(crusher,143)==='rise'&&worldGimmickState(crusher,203)==='rest'&&worldGimmickState(crusher,240)==='warning','crusher 45/8/30/60/37 boundaries');
  a(worldCrusherOffset(crusher,104)===0&&worldCrusherOffset(crusher,112)===48&&worldCrusherOffset(crusher,142)===48&&worldCrusherOffset(crusher,172)===24&&worldCrusherOffset(crusher,202)===0,'crusher travel: raised, slammed, half risen, raised');
  a(worldGimmickState(steam,104)==='warning'&&worldGimmickState(steam,105)==='active'&&worldGimmickState(steam,180)==='off'&&worldGimmickState({...steam,always:true},61)==='active','force 45/75/60 cycle and always-on');
  a(worldGimmickState(thorn,104)==='warning'&&worldGimmickState(thorn,105)==='active'&&worldGimmickState(thorn,165)==='rest','thorn 45/105 boundaries');
  L.gimmicks=[fan]; L.playAge=0; G.phase='ready'; P.state='warp';
  a(!advanceWorldClock(P)&&L.playAge===0,'ready and arrival freeze world clock');
  G.phase='play'; a(!advanceWorldClock(P)&&L.playAge===0,'warp does not spend safe traversal grace');
  P.state='normal'; G.state='pause'; a(!advanceWorldClock(P)&&L.playAge===0,'pause freezes world clock');
  for (const phase of ['door','bossintro','boss','victory']) { G.state='play'; G.phase=phase; a(!advanceWorldClock(P)&&L.playAge===0,phase+' phase freezes world clock'); }
  G.phase='play'; G.state='config'; a(!advanceWorldClock(P)&&L.playAge===0,'config screen freezes world clock');
  G.state='play'; for (const state of ['warp','warpland','warpout','auto','frozen']) { P.state=state; a(!advanceWorldClock(P)&&L.playAge===0,state+' player state is not traversal'); }
  G.state='play'; P.state='normal'; a(advanceWorldClock(P)&&L.playAge===1,'normal traversal advances exactly one');
  P.state='hurt'; a(advanceWorldClock(P)&&L.playAge===2,'living hurt traversal advances once');
  P.state='dead'; a(!advanceWorldClock(P)&&L.playAge===2,'death freezes world clock');
  P.state='normal'; resetWorldClock(); a(L.playAge===0&&L.gimmicks[0].state==='grace','retry resets age/state');
})();`);
pass('grace, delayed cycles, phase boundaries, and traversal-only clock');

game = createGame();
game.run(`(() => {
  const a=(v,m)=>{if(!v)throw Error(m)};
  const g={id:'lift',kind:'platform',centerX0:80,topY0:100,centerX1:155,topY1:25,width:32,height:8,delay:0};
  const pos=n=>worldPlatformPosition(g,n);
  a(JSON.stringify(pos(60))==='[64,100]'&&JSON.stringify(pos(104))==='[64,100]','platform anchors during grace and first dwell');
  a(Math.abs(pos(105)[0]-(64+1))<1e-8&&Math.abs(pos(105)[1]-99)<1e-8,'platform first travel step is 1/75');
  a(JSON.stringify(pos(179))==='[139,25]'&&JSON.stringify(pos(180))==='[139,25]','platform endpoint and second dwell');
  a(Math.abs(pos(225)[0]-(139-1))<1e-8&&JSON.stringify(pos(299))==='[64,100]'&&JSON.stringify(pos(300))==='[64,100]','platform return endpoint and cycle wrap');
  startStage('intro'); G.state='play'; G.phase='play'; G.level=loadLevel('intro'); G.level.gimmicks=[g]; G.level.playAge=60; G.ents=[];
  spawnWorldPlatforms(); const p=G.ents[0]; G.camx=10000; updateSpawns(); a(G.ents.includes(p)&&!p.dead,'world platform persists offscreen without a spawn marker');
  const P=G.player; G.level.t.fill(T_EMPTY); G.level.playAge=104; const moving=new WorldPlatform(g); G.ents=[moving]; G.level.playAge=105; P.state='normal'; P.x=73; P.y=74; P.vx=0; P.vy=0; P.onGround=true; P.ride=moving;
  moving.update(); P.update(); a(P.x===74&&P.y===73,'real player rides the real moving platform through collision helpers ('+P.x+','+P.y+')');
  G.ents=[]; G.level.playAge=0; resetWorldClock(); spawnWorldPlatforms(); a(G.level.playAge===0&&G.ents[0].x===64&&G.ents[0].y===100,'retry reconstructs platform at anchor zero');
})();`);
pass('linear platform endpoints, both-axis rider carry, and offscreen persistence');

game = createGame();
game.run(`(() => {
  const a=(v,m)=>{if(!v)throw Error(m)};
  startStage('intro'); G.state='play'; G.phase='play'; const P=G.player,L=G.level;
  P.state='normal'; P.hp=20; P.inv=0; P.x=20; P.y=50; P.w=14; P.h=26; P.onGround=true;
  L.playAge=60; L.gimmicks=[
    {kind:'fan',rect:[15,50,30,30],direction:1,state:'active'},
    {kind:'fan',rect:[15,50,30,30],direction:1,state:'active'},
    {kind:'conveyor',rect:[15,76,30,16],direction:-1,state:'active'},
  ];
  const moves=[]; moveX=(e,dx)=>{moves.push(dx);e.x+=dx;return false}; solidAt=()=>true;
  applyWorldForces(P); a(moves.length===2&&moves[0]===0.6&&moves[1]===-0.8,'overlapping fans clamp to 0.6 and conveyor applies once');
  moves.length=0; L.t[4*L.w+1]=T_ICE; applyWorldForces(P); a(moves.length===1&&moves[0]===0.6,'ice support excludes conveyor but keeps fan'); L.t[4*L.w+1]=T_EMPTY;
  moves.length=0; P.platformRiddenThisTick=true; applyWorldForces(P); a(moves.length===1&&moves[0]===0.6,'conveyor does not act under a moving-platform rider');
  moves.length=0; P.platformRiddenThisTick=false; P.y=72; applyWorldForces(P); a(moves.length===1&&moves[0]===0.6,'conveyor does not act below its support top'); P.y=50;
  moves.length=0; P.x=20; P.y=50; P.state='hurt'; P.hurtT=1; P.inv=0; P.face=1; P.onGround=false; P.update(); a(P.state==='normal'&&moves.length===1&&moves[0]===-0.6,'final hurt tick does not gain traversal forces when state recovers');
  L.gimmicks=[{kind:'thorn',rect:[P.x,P.y,P.w,P.h],state:'active'}]; P.inv=0; P.hp=20;
  G.progress.collectibles.push('armor-body'); moves.length=0; updateWorldHazards(P); a(P.hp===15&&moves.length===1&&Math.abs(moves[0])===4,'timed hazard calls normal damage (3 doubled, less a quarter for Body) and pushes out');
  P.state='hurt'; moves.length=0; updateWorldHazards(P); a(P.hp===15&&moves.length===1,'invulnerable contact is still pushed out, so hits cannot be tanked');
  P.inv=0; P.state='auto'; P.hp=20; updateWorldHazards(P); a(P.hp===20,'auto state is hazard exempt');
})();`);
pass('overlap forces, single conveyor support, ice exclusion, and Body hazard damage');

game = createGame();
game.run(`(() => {
  const a=(v,m)=>{if(!v)throw Error(m)};
  startStage('intro'); G.state='play'; G.phase='play'; const P=G.player,L=G.level;
  let spot=null;
  for(let y=1;y<L.h-1&&!spot;y++)for(let x=1;x<L.w-2;x++)if(isSolidT(tileAt(x,y))&&!isSolidT(tileAt(x,y-1))&&!isSolidT(tileAt(x+1,y-1))){spot=[x,y];break;}
  a(!!spot,'found static floor with clear feet corridor');
  const [x,y]=spot; P.state='normal'; P.x=x*16+1; P.y=y*16-P.h; P.onGround=true; P.vx=0; P.vy=0; P.platformRiddenThisTick=false;
  L.gimmicks=[{id:'belt',kind:'conveyor',rect:[x*16,y*16,32,16],direction:1,state:'active'}];
  const before=P.x; applyWorldForces(P); a(P.x===before+0.8,'real collision helpers apply conveyor once on a solid non-ice floor');
  const at=P.x; P.platformRiddenThisTick=true; applyWorldForces(P); a(P.x===at,'moving-platform ride suppresses ground conveyor'); P.platformRiddenThisTick=false;
  const belt=L.gimmicks[0]; P.y+=2; const low=P.x; applyWorldForces(P); a(P.x===low,'conveyor requires its actual support top'); P.y-=2;
  const row=y*L.w; L.t[row+x]=T_EMPTY; L.t[row+x+1]=T_EMPTY; const gap=P.x; applyWorldForces(P); a(P.x===gap,'conveyor has no force over unsupported gap');
})();`);
pass('real floor support tagging and conveyor physics');

game = createGame();
game.run(`(() => {
  const a=(v,m)=>{if(!v)throw Error(m)};
  startStage('intro'); G.state='play'; G.phase='play'; G.progress.collectibles.push('armor-boots');
  const P=G.player,L=G.level; L.t[9*L.w+3]=T_SOLID; L.gimmicks=[{kind:'fan',rect:[0,100,128,100],direction:1,state:'active'}];
  P.state='normal'; P.x=30; P.y=140; P.onGround=false; P.vx=0; P.vy=0; P.airDashT=16; P.airDashDir=1; P.airDashUsed=true; P.dashT=0; P.dashJump=false; P.kick=0;
  P.update(); a(P.x===34&&P.airDashT===0&&P.airDashUsed,'fan force wall contact cancels dash without replenishing it');
})();`);
pass('air-dash cancels on wall reached by added fan movement');

game = createGame();
game.run(`(() => {
  const a=(v,m)=>{if(!v)throw Error(m)};
  const mk=(gates=[],controls=[],cells=[])=>{const t=new Uint8Array(12*12);for(const [x,y] of cells)t[y*12+x]=T_GATE;return {w:12,h:12,t,gates,controls,gimmicks:[{id:'machine',kind:'fan',rect:[0,0,16,16],direction:1,state:'active'}],disabledGimmicks:new Set()}};
  const shot=(weapon,kind='pellet')=>({weapon,kind});
  let L=mk([{id:'near',rect:[2,2,1,2],weapon:0},{id:'far',rect:[4,2,1,2],weapon:1}],[],[[2,2],[2,3],[4,2],[4,3]]);
  a(worldWeaponImpact(L,shot(1),{x:0,y:36,w:4,h:4},{x:100,y:36,w:4,h:4})==='deflect'&&!L.gates[1].open,'wrong first gate deflects before farther matching gate');
  a(worldWeaponImpact(L,shot(0),{x:0,y:36,w:4,h:4},{x:100,y:36,w:4,h:4})==='stop'&&L.gates[0].open&&!L.gates[1].open&&L.t[2*12+2]===T_EMPTY&&L.t[3*12+2]===T_EMPTY,'matched gate clears all cells atomically and consumes cast');
  L=mk([],[{id:'valve',rect:[2,2,1,1],weapon:6,controls:'machine'}]);
  a(worldWeaponImpact(L,shot(5),{x:0,y:36,w:4,h:4},{x:100,y:36,w:4,h:4})==='none','wrong nonsolid control is inert');
  a(worldWeaponImpact(L,shot(6),{x:0,y:36,w:4,h:4},{x:100,y:36,w:4,h:4})==='pass'&&L.disabledGimmicks.has('machine'),'matching control disables and passes cast');
  a(worldWeaponImpact(L,shot(6),{x:0,y:36,w:4,h:4},{x:100,y:36,w:4,h:4})==='none','disabled controller has no repeated effect');
  L=mk([{id:'later-wrong',rect:[4,2,1,1],weapon:1}],[{id:'early',rect:[2,2,1,1],weapon:6,controls:'machine'}]);
  a(worldWeaponImpact(L,shot(6),{x:0,y:36,w:4,h:4},{x:100,y:36,w:4,h:4})==='deflect'&&L.disabledGimmicks.has('machine'),'control pass does not skip a later wrong barrier');
  L=mk([{id:'later-match',rect:[5,2,1,1],weapon:6}],[{id:'early-a',rect:[2,2,1,1],weapon:6,controls:'machine-a'},{id:'early-b',rect:[3,2,1,1],weapon:6,controls:'machine-b'}]);
  L.gimmicks.push({id:'machine-a',kind:'fan',rect:[0,0,16,16],direction:1},{id:'machine-b',kind:'fan',rect:[0,0,16,16],direction:1});
  a(worldWeaponImpact(L,shot(6),{x:0,y:36,w:4,h:4},{x:120,y:36,w:4,h:4})==='stop'&&L.gates[0].open&&L.disabledGimmicks.has('machine-a')&&L.disabledGimmicks.has('machine-b'),'multiple controls process before and do not bypass a matching gate');
  L=mk([{id:'field',rect:[8,8,1,1],weapon:8}]);
  const field={weapon:8,kind:'gravityField'};
  const box={x:56,y:56,w:80,h:80}; a(overlap(box,{x:128,y:128,w:16,h:16}),'fixture bounding boxes overlap');
  a(worldWeaponImpact(L,field,{x:56,y:56,w:80,h:80,circle:true,cx:96,cy:96,radius:40},{x:56,y:56,w:80,h:80,circle:true,cx:96,cy:96,radius:40})==='none','circle nearest-point rejects bounding-box corner');
  L.gates[0].rect=[8,6,1,1];
  a(worldWeaponImpact(L,field,{x:56,y:56,w:80,h:80,circle:true,cx:96,cy:96,radius:40},{x:56,y:56,w:80,h:80,circle:true,cx:96,cy:96,radius:40})==='stop','circle radius accepts nearest-point contact');
})();`);
pass('swept gate ordering, wrong deflection, atomic open, controls, and circular field contact');

game = createGame();
game.run(`(() => {
  const a=(v,m)=>{if(!v)throw Error(m)};
  const def=LEVEL_DATA.intro, prior={gates:def.gates,controls:def.controls,gimmicks:def.gimmicks,permanents:def.permanents};
  const base=loadLevel('intro'); let cell=null;
  for(let y=1;y<base.h-1&&!cell;y++)for(let x=1;x<base.w-2;x++)if(base.t[y*base.w+x]===T_EMPTY&&base.t[(y+1)*base.w+x]===T_EMPTY){cell=[x,y];break;}
  a(!!cell,'test found two empty map rows');
  let controlCell=null; for(let y=1;y<base.h-1&&!controlCell;y++)for(let x=1;x<base.w-1;x++)if((x<cell[0]-1||x>cell[0]+1||y<cell[1]-1||y>cell[1]+2)&&base.t[y*base.w+x]===T_EMPTY){controlCell=[x,y];break;}
  a(!!controlCell,'test found separate empty controller cell');
  def.gates=[{id:'gate-test',rect:[cell[0],cell[1],1,2],weapon:0}];
  def.controls=[{id:'control-test',rect:[controlCell[0],controlCell[1],1,1],weapon:1,controls:'fan-test'}];
  def.gimmicks=[{id:'fan-test',kind:'fan',rect:[16,16,16,16],direction:1}]; def.permanents=[];
  let L=loadLevel('intro'); a(L.t[cell[1]*L.w+cell[0]]===T_GATE&&L.t[(cell[1]+1)*L.w+cell[0]]===T_GATE,'loader installs gate solidity before play');
  G.level=L; G.stageId='intro'; G.ents=[]; G.progress=defaultProgress(); spawnPlayer(false);
  const ctl=L.controls[0], ctlResult=L.weaponImpact({weapon:1,kind:'spark'},{x:(controlCell[0]+2)*16,y:controlCell[1]*16,w:8,h:8},{x:(controlCell[0]-1)*16,y:controlCell[1]*16,w:8,h:8}); a(L.disabledGimmicks.has('fan-test'),'loaded controller updates its disabled state '+JSON.stringify({controlCell,ctl,ctlResult,disabled:[...L.disabledGimmicks]}));
  const gate=L.gates[0], actual=new PShot('pellet',cell[0]*16-4,cell[1]*16+8,1); actual.update();
  a(gate.open&&actual.dead,'installed gate works through the real PShot interaction hook');
  spawnPlayer(false); a(gate.open&&L.t[cell[1]*L.w+cell[0]]===T_EMPTY&&L.disabledGimmicks.has('fan-test'),'ordinary retry preserves opened gate and disabled controller');
  const fresh=loadLevel('intro'); a(!fresh.gates[0].open&&!fresh.disabledGimmicks.has('fan-test'),'fresh load resets gate and controller state');
  def.gates=[{id:'bad',rect:[0.5,2,1,1],weapon:0}];
  let rejected=false;try{loadLevel('intro')}catch(e){rejected=/integer|Invalid/.test(e.message)} a(rejected,'fractional tile rectangle rejected');
  def.gates=[{id:'bad',rect:[cell[0],cell[1],1,2],weapon:0},{id:'bad2',rect:[cell[0],cell[1]+1,1,1],weapon:0}];
  rejected=false;try{loadLevel('intro')}catch(e){rejected=/overlap/.test(e.message)} a(rejected,'overlapping gate cell rectangles rejected');
  def.gates=[{id:'bad-delay',rect:[cell[0],cell[1],1,1],weapon:0}]; def.controls=[]; def.gimmicks=[{id:'bad-delay',kind:'fan',rect:[32,32,16,16],direction:1,delay:NaN}];
  rejected=false;try{loadLevel('intro')}catch(e){rejected=/delay/.test(e.message)} a(rejected,'nonfinite cycle delay rejected');
  def.gimmicks=[]; def.controls=[]; def.gates=[]; def.permanents=[{id:'heart-fire',col:166,floorRow:6}];
  rejected=false;try{loadLevel('intro')}catch(e){rejected=/stage/.test(e.message)} a(rejected,'permanent metadata is checked against registry stage and anchor');
  Object.assign(def,prior);
})();`);
pass('metadata installation, retry persistence, fresh reset, and malformed-map validation');

// Foundry fixtures: real presses, belts and vents driven through tick().
const foundry = (setup) => {
  const g = createGame();
  g.run(`(() => { G.progress=defaultProgress(); G.lives=3; startStage('fire');
    for (const sp of G.level.spawns) if ('wfthr'.includes(sp.k)) sp.gone=true;
    G.phase='play'; const P=G.player; P.state='normal'; P.inv=0; P.vx=0; P.vy=0;
    window.place=(x,feet,cam)=>{P.x=x-7;P.y=feet-26;P.onGround=true;P.vy=0;G.camx=cam;G.camy=Math.max(0,Math.min(224,feet-176));};
    window.age=(id,t)=>{const g=G.level.gimmicks.find(g=>g.id===id);G.level.playAge=worldGraceAge(g)+t;for(const m of G.level.gimmicks)m.state=worldGimmickState(m,G.level.playAge);for(const e of G.ents)if(e.crusher||e.platform)e.update();};
    window.ticks=n=>{for(let i=0;i<n;i++)tick();};
    ${setup} })()`);
  return g;
};
const press = 'foundry-press-1'; // rect [1920,272,32,96]: raised head 300..320, slammed 348..368
let f = foundry(`age('${press}',40); place(1936,368,1800); ticks(16);`);
assert.equal(f.run('G.player.state'), 'dead', 'pinned under the press center dies');
f = foundry(`age('${press}',40); place(1916,368,1800); ticks(16);`);
assert.equal(f.run('JSON.stringify([G.player.state==="hurt",G.player.hp,G.player.x+G.player.w<=1920])'), JSON.stringify([true, 22, true]), 'edge contact while slamming hurts 3 (lands as 6) and shoves out');
f = foundry(`age('${press}',55); place(1900,368,1800); Input.keyDown.ArrowRight=true; ticks(20);`);
assert.equal(f.run('G.player.x+G.player.w'), 1920, 'held head is a wall');
f = foundry(`age('${press}',150); place(1936,300,1800); ticks(90);`);
assert.equal(f.run('JSON.stringify([G.player.state,G.player.y+G.player.h])'), JSON.stringify(['normal', 348]), 'raised head top carries a rider down the slam');
f = foundry(`age('${press}',150); place(1936,368,1800); G.player.vy=-5.2; G.player.onGround=false; ticks(12);`);
assert.equal(f.run('G.player.y>=320&&G.player.state==="normal"'), true, 'jumping into a raised head bonks');
assert.equal(f.run(`(()=>{const h=G.ents.find(e=>e.crusher&&e.meta.id==='${press}');return worldWeaponImpact(G.level,{weapon:0,kind:'pellet'},{x:1890,y:h.y+8,w:8,h:6},{x:1930,y:h.y+8,w:8,h:6});})()`), 'deflect', 'shots deflect off a head');
f = foundry(`age('${press}',40); place(1860,368,1800); const w=new Walker(1936,368); w.spawn=null; G.ents.push(w); window.walker=w; ticks(16);`);
assert.equal(f.run('walker.dead'), true, 'a slam crushes enemies');
f = foundry(`age('foundry-press-belt-1',200); place(1860,368,1800); const it=new Item('hpS',2060,368,false); G.ents.push(it); window.item=it; ticks(1); window.x0=it.x; ticks(10);`);
assert.equal(f.run('Math.round((x0-item.x)*10)/10'), 8, 'belts carry resting items at 0.8 px/tick');
pass('crusher pin, edge push, wall, rider, bonk, shot deflection, enemy crush and belt carry');

const vent = 'foundry-steam-lesson'; // rect [1024,304,32,96], nozzle strip 392..400
f = foundry(`age('${vent}',60); place(1040,384,940); G.player.onGround=false; ticks(40);`);
assert.equal(f.run('JSON.stringify([G.player.hp,G.player.y+G.player.h<330,G.player.vy>=-2.8])'), JSON.stringify([28, true, true]), 'updraft lifts without damage above the nozzle');
f = foundry(`age('${vent}',60); place(1040,400,940); ticks(1);`);
assert.equal(f.run('G.player.hp'), 24, 'standing on an active nozzle scalds 2 (lands as 4)');
f.run('ticks(12)');
assert.equal(f.run('G.player.x+G.player.w<=1026||G.player.x>=1054'), true, 'scald pushes Nova off the nozzle');
f = foundry(`age('${vent}',125); place(1040,400,940); ticks(30);`);
assert.equal(f.run('G.player.hp'), 28, 'a resting vent is safe to stand on');
pass('steam updraft lift, scalding nozzle push-out and safe rest');

// ---- Road mechanics: collapsing slabs, ride lifts and cracked blocks, as isolated fixtures ----
// Each fixture replaces LEVEL_DATA.intro with a tiny 14-row map (plus the shared boss room) so the
// checks do not depend on the stage layout in progress.
const { advance } = require('./stage-harness.cjs');
const mapRows = (floor, extra = {}) => {
  const rows = Array.from({ length: 14 }, () => '.'.repeat(16));
  rows[10] = '..@.............';
  for (let y = 11; y < 14; y++) rows[y] = floor;
  for (const [y, row] of Object.entries(extra)) rows[y] = row;
  return rows;
};
const roadFixture = (rows, gimmicks = [], materials = [], def = {}) => {
  const game = createGame();
  game.run(`(() => {
    const d = LEVEL_DATA.intro;
    d.chunks = [${JSON.stringify(rows)}, BOSS_ROOM]; d.gates = []; d.controls = []; d.permanents = [];
    d.gimmicks = ${JSON.stringify(gimmicks)}; d.materials = ${JSON.stringify(materials)}; Object.assign(d, ${JSON.stringify(def)});
    G.progress = defaultProgress(); G.lives = 3; Input.keyDown = {}; Input.keyHit = {}; startStage('intro');
    window.standOn = (x, feet) => { const P = G.player; G.state = 'play'; G.phase = 'play'; P.state = 'normal'; P.hp = P.maxhp; P.x = x; P.y = feet - P.h; P.vx = 0; P.vy = 0; P.onGround = true; P.ride = null; G.camx = Math.max(0, x - 120); G.camy = 0; };
    window.clock = n => { for (let i = 0; i < n; i++) advanceWorldClock(G.player); };
  })()`);
  return { game, stageId: 'intro' };
};
const slab = (id, x, extra = {}) => ({ id, kind: 'collapse', rect: [x, 176, 32, 16], ...extra });
const slabCells = (g, id) => g.run(`(() => { const L = G.level, r = L.gimmicks.find(m => m.id === '${id}').rect; const out = []; for (let y = r[1] / 16; y < (r[1] + r[3]) / 16; y++) for (let x = r[0] / 16; x < (r[0] + r[2]) / 16; x++) out.push(L.t[y * L.w + x]); return out.join(','); })()`);
const phaseOf = (g, id) => g.run(`G.level.gimmicks.find(m => m.id === '${id}').phase`);
const GROUND_PIT = '######......####'; // pit under cols 6-11 (x 96..192)

// Boundaries: trigger, shake length, fall, 180-tick respawn.
{
  const { game: g } = roadFixture(mapRows(GROUND_PIT), [slab('a', 96), slab('b', 160, { shake: 10 })]);
  assert.equal(g.run('T_SLAB'), 9); assert.equal(g.run('T_CRACK'), 10);
  assert.equal(slabCells(g, 'a'), '9,9', 'slab cells install as T_SLAB');
  assert.equal(g.run('isSolidT(T_SLAB)&&isSolidT(T_CRACK)'), true);
  g.run('standOn(40, 176); clock(100);');
  assert.equal(phaseOf(g, 'a'), 'intact', 'standing off the slab does not trigger it');
  g.run('standOn(100, 176); clock(1);');
  assert.equal(phaseOf(g, 'a'), 'shake', 'grounded foot sample on the slab starts the shake');
  g.run('clock(22);'); assert.equal(phaseOf(g, 'a'), 'shake', '23 ticks after the trigger is still shaking');
  g.run('clock(1);'); assert.equal(phaseOf(g, 'a'), 'shake', 'tick 23 of 24');
  g.run('clock(1);');
  assert.equal(phaseOf(g, 'a'), 'fallen', 'falls after 24 shake ticks');
  assert.equal(slabCells(g, 'a'), '0,0', 'fallen cells are empty');
  assert.equal(g.run('G.level.debris.length>0'), true, 'falling chunks spawn');
  g.run('standOn(200, 176); clock(179);');
  assert.equal(phaseOf(g, 'a'), 'fallen', 'still fallen at 179 ticks');
  g.run('clock(1);'); assert.equal(phaseOf(g, 'a'), 'intact', 'reforms at 180 ticks');
  assert.equal(slabCells(g, 'a'), '9,9', 'cells restored');
  assert.equal(phaseOf(g, 'b'), 'intact', 'neighbours are independent');
  g.run('standOn(164, 176); clock(1);'); assert.equal(phaseOf(g, 'b'), 'shake');
  g.run('clock(10);'); assert.equal(phaseOf(g, 'b'), 'fallen', 'record shake length is honoured');
  assert.equal(phaseOf(g, 'a'), 'intact', 'only the stood-on record falls');
  g.run('standOn(100, 150); G.player.onGround = false; clock(30);');
  assert.equal(phaseOf(g, 'a'), 'intact', 'airborne over a slab does not trigger it');
  console.log('PASS world: collapse trigger, 24-tick shake, fall, independent records, 180-tick reform');
}
// Respawn rules: no reform on top of Nova, offscreen reset, respawn:false, freeze, retry.
{
  const { game: g } = roadFixture(mapRows(GROUND_PIT), [slab('a', 96), slab('hole', 160, { respawn: false })]);
  g.run('standOn(100, 176); clock(25);'); assert.equal(phaseOf(g, 'a'), 'fallen');
  g.run('standOn(100, 190); G.player.onGround = false; clock(300);'); // hovering inside the rect, never grounded
  assert.equal(phaseOf(g, 'a'), 'fallen', 'does not reform while Nova overlaps the rect');
  assert.equal(slabCells(g, 'a'), '0,0');
  g.run('standOn(30, 176); clock(1);'); assert.equal(phaseOf(g, 'a'), 'intact', 'reforms once Nova clears the rect');
  g.run('standOn(100, 176); clock(5);'); assert.equal(phaseOf(g, 'a'), 'shake');
  g.run('standOn(30, 176); G.camx = 3000; clock(1);'); assert.equal(phaseOf(g, 'a'), 'intact', 'offscreen shaking slab resets');
  assert.equal(slabCells(g, 'a'), '9,9');
  g.run('standOn(100, 176); clock(25);'); assert.equal(phaseOf(g, 'a'), 'fallen');
  g.run('standOn(30, 176); G.camx = 3000; clock(1);'); assert.equal(phaseOf(g, 'a'), 'intact', 'offscreen fallen slab resets before 180 ticks');
  g.run('standOn(165, 176); clock(25);'); assert.equal(phaseOf(g, 'hole'), 'fallen');
  g.run('standOn(30, 176); G.camx = 3000; clock(600);'); assert.equal(phaseOf(g, 'hole'), 'fallen', 'respawn:false stays fallen even offscreen');
  assert.equal(slabCells(g, 'hole'), '0,0');
  g.run('standOn(30, 176); G.state = "pause"; window.age0 = G.level.playAge; clock(50);');
  assert.equal(g.run('G.level.playAge === age0'), true, 'pause freezes the world clock');
  g.run('G.state = "play"; standOn(100, 176); clock(1);'); assert.equal(phaseOf(g, 'a'), 'shake');
  g.run('G.player.die(); spawnPlayer(false);');
  assert.equal(phaseOf(g, 'a'), 'intact', 'retry restores a shaking slab'); assert.equal(phaseOf(g, 'hole'), 'intact', 'retry restores respawn:false slabs');
  assert.equal(slabCells(g, 'hole'), '9,9');
  g.run('G.level.gimmicks[1].phase = "fallen"; G.level.t[11 * G.level.w + 10] = T_EMPTY;');
  assert.equal(g.run('(() => { const L = loadLevel("intro"); return L.t[11 * L.w + 10] === T_SLAB && L.gimmicks[1].phase === "intact"; })()'), true, 'fresh load starts intact');
  g.run('standOn(100, 176); drawWorldMechanics(); G.level.gimmicks[0].phase = "shake"; G.level.gimmicks[0].phaseT = 5; drawWorldMechanics(); G.level.gimmicks[0].phase = "fallen"; G.level.debris.push({x:100,y:176,vx:0,vy:0,t:12,life:20,size:6,kind:"road",v:1}); drawWorldMechanics(); stepWorldDebris(G.level);');
  console.log('PASS world: collapse respawn guard, offscreen reset, respawn:false, freeze, retry and fresh reset, draw smoke');
}
// Real input: a continuous walk crosses three adjacent records over a pit; stopping drops Nova.
{
  const gimmicks = [slab('s0', 96), slab('s1', 128), slab('s2', 160)];
  const session = roadFixture(mapRows(GROUND_PIT), gimmicks);
  advance(session, [], 180);
  const state = () => session.game.run('({x: cx(G.player), feet: G.player.y + G.player.h, st: G.player.state})');
  let ticks = 0;
  while (state().x < 215 && ticks++ < 200) {
    advance(session, ['right'], 1);
    const s = state();
    if (s.x > 100 && s.x < 190) assert.equal(s.feet, 176, 'a continuous walk never loses footing at x=' + s.x);
  }
  assert.ok(state().x >= 215 && state().feet === 176 && state().st === 'normal', 'walk reached the far ground');
  assert.equal(session.game.run('G.level.gimmicks.filter(m => m.phase !== "intact").length'), 3, 'all three records were triggered');
  const stop = roadFixture(mapRows(GROUND_PIT), gimmicks);
  advance(stop, [], 180);
  while (stop.game.run('cx(G.player)') < 130) advance(stop, ['right'], 1);
  advance(stop, [], 20, { assertAlive: false });
  assert.equal(stop.game.run('G.player.y + G.player.h'), 176, 'still standing during the shake');
  advance(stop, [], 30, { assertAlive: false });
  assert.ok(stop.game.run('G.player.y + G.player.h') > 176, 'stopping on a slab drops Nova when it falls');
  console.log('PASS world: real-input walk across three 32px records and a stop that drops Nova');
}
// Ride lift: boarding tell, travel, dwell while ridden, return after 45 empty ticks, retry, shuttle unchanged.
{
  const rows = mapRows('#'.repeat(16), { 6: '..........######', 7: '..........######', 8: '..........######', 9: '..........######', 10: '..@.......######' });
  const lift = { id: 'lift', kind: 'platform', mode: 'ride', centerX0: 136, topY0: 176, centerX1: 136, topY1: 96, width: 32, height: 8 };
  const { game: g } = roadFixture(rows, [lift]);
  g.run(`window.plat = G.ents.find(e => e.worldPlatform); window.lg = G.level.gimmicks[0];
    window.step = (ridden, n = 1) => { for (let i = 0; i < n; i++) { G.player.ride = ridden ? plat : null; advanceWorldClock(G.player); plat.update(); } };
    standOn(30, 176);`);
  assert.equal(g.run('[plat.x, plat.y, worldGimmickState(lg, 0)].join()'), '120,176,idle0', 'starts at stop 0');
  g.run('step(false, 300);'); assert.equal(g.run('plat.y'), 176, 'unridden platform does not leave');
  g.run('step(true, 12);'); assert.equal(g.run('lg.state + lg.rideStep'), 'tell0', '12-tick start tell');
  g.run('step(true, 1);'); assert.equal(g.run('lg.state + lg.rideStep + ":" + Math.round(plat.y * 100)'), 'travel011:17493', 'travel starts after the tell');
  g.run('step(true, 73);'); assert.equal(g.run('lg.rideStep'), 74, 'step 74 of 75');
  g.run('step(true, 1);'); assert.equal(g.run('lg.state + plat.y'), 'dwell196', 'arrives at stop 1 after 75 travel ticks');
  g.run('step(true, 500);'); assert.equal(g.run('plat.y + lg.state'), '96dwell1', 'waits while ridden');
  g.run('step(false, 45);'); assert.equal(g.run('plat.y + lg.state'), '96dwell1', 'still waiting after 45 empty ticks');
  g.run('step(false, 1);'); assert.equal(g.run('lg.state'), 'travel10', 'returns after 45 consecutive empty ticks');
  g.run('step(false, 73);'); assert.equal(g.run('lg.state + lg.rideStep'), 'travel101', 'still returning on step 1');
  g.run('step(false, 1);'); assert.equal(g.run('plat.y + lg.state'), '176idle0', 'back at stop 0 after 75 ticks');
  // Boarding mid-return: it finishes returning, then departs because it is ridden at stop 0.
  g.run('step(true, 13 + 75); step(false, 46); step(true, 20);');
  assert.equal(g.run('lg.state'), 'travel10', 'boarding while it returns does not interrupt the return');
  g.run('step(true, 60);'); assert.equal(g.run('plat.y + ":" + lg.state'), '176:tell', 'at stop 0 it starts the tell for the rider');
  // Leaving mid-travel: it still finishes to stop 1 and returns after 45 empty ticks.
  g.run('step(false, 1); step(true, 13 + 30); step(false, 20);'); assert.equal(g.run('lg.rideDir'), 1, 'travelling on without a rider');
  g.run('step(false, 24);'); assert.equal(g.run('lg.state'), 'dwell1', 'finishes to stop 1');
  g.run('step(false, 45);'); assert.equal(g.run('lg.state'), 'dwell1'); g.run('step(false, 1);'); assert.equal(g.run('lg.state'), 'travel10');
  // Offscreen and unridden: snaps back to stop 0.
  g.run('step(false, 100); step(true, 13 + 75); G.camx = 5000; step(false, 1);');
  assert.equal(g.run('lg.rideStep + ":" + plat.y'), '0:176', 'offscreen unridden lift snaps to stop 0');
  g.run('G.camx = 0; drawWorldMechanics(); plat.draw(); lg.rideStep = 20; lg.rideDir = 1; plat.update(); plat.draw(); lg.rideDir = 0; lg.rideTell = 3; plat.draw(); lg.rideStep = 75; plat.draw(); lg.rideStep = 0; lg.rideTell = 0;');
  g.run('step(true, 13); step(true, 5);');
  g.run('G.player.die(); spawnPlayer(false);');
  assert.equal(g.run('(() => { const p = G.ents.find(e => e.worldPlatform), m = G.level.gimmicks[0]; return [p.y, m.rideStep, worldGimmickState(m, 0)].join(); })()'), '176,0,idle0', 'retry resets the lift to stop 0');
  // Real rider: walk on, ride up with the carry, walk off onto the ledge.
  const session = roadFixture(rows, [lift]);
  advance(session, [], 180);
  const st = () => session.game.run('({x: cx(G.player), feet: G.player.y + G.player.h, ride: !!G.player.ride, py: G.ents.find(e => e.worldPlatform).y, step: G.level.gimmicks[0].rideStep})');
  while (!st().ride) advance(session, ['right'], 1);
  advance(session, [], 12); assert.equal(st().step, 0, 'tell with the real rider');
  advance(session, [], 40); assert.ok(st().step > 30 && st().step < 50, 'real rider departs after the tell, step ' + st().step);
  const mid = st(); assert.equal(mid.feet, mid.py, 'the rider is carried by the vertical delta');
  advance(session, [], 35); assert.equal(st().step, 75); assert.equal(st().feet, 96, 'rider arrives flush with the ledge');
  advance(session, ['right'], 50); assert.ok(st().x > 168 && st().feet === 96, 'Nova walks off onto the ledge ' + JSON.stringify(st()));
  advance(session, [], 47); assert.equal(session.game.run('G.level.gimmicks[0].rideDir'), -1, 'lift returns after the empty dwell');
  // Shuttle platforms keep their exact timings.
  const sh = { id: 'sh', kind: 'platform', centerX0: 80, topY0: 100, centerX1: 155, topY1: 25, width: 32, height: 8 };
  assert.equal(g.run(`worldGimmickState(${JSON.stringify({ ...sh, mode: 'shuttle' })}, 60 + 45)`), 'travel01');
  assert.equal(g.run(`worldPlatformPosition(${JSON.stringify(sh)}, 60 + 120).join()`), '139,25');
  console.log('PASS world: ride lift tell/travel/dwell/return, mid-return boarding, offscreen snap, real rider carry, retry, shuttle unchanged');
}
// Cracked block: deflect, shatter, persistence and fresh reset.
{
  const rows = mapRows('#'.repeat(16));
  const mats = [{ id: 'crack', kind: 'cracked', rect: [8, 8, 1, 3] }];
  const { game: g } = roadFixture(rows, [], mats);
  const cells = () => g.run('[8, 9, 10].map(y => G.level.t[y * G.level.w + 8]).join()');
  assert.equal(cells(), '10,10,10', 'cracked cells install as T_CRACK');
  const hit = (weapon, kind) => g.run(`G.level.weaponImpact({weapon:${weapon},kind:'${kind}'}, {x:90,y:136,w:8,h:8}, {x:150,y:136,w:8,h:8})`);
  for (const [w, k] of [[0, 'pellet'], [0, 'charge1'], [1, 'fireball'], [3, 'spark'], [4, 'gale']]) {
    const before = g.run('G.fx.length');
    assert.equal(hit(w, k), 'deflect', k + ' bounces off a cracked block');
    assert.ok(g.run('G.fx.length') > before, k + ' chips with a spark');
  }
  assert.equal(cells(), '10,10,10', 'weak shots leave it intact');
  assert.equal(hit(0, 'charge2'), 'stop', 'charge2 stops on the block'); assert.equal(cells(), '0,0,0', 'every cell shatters at once');
  assert.equal(g.run('G.level.materials[0].shattered && G.level.debris.length > 0'), true, 'debris spawns');
  assert.equal(hit(0, 'pellet'), 'none', 'shattered block no longer reacts');
  g.run('spawnPlayer(false)'); assert.equal(cells(), '0,0,0', 'retry keeps it shattered');
  assert.equal(g.run('(() => { const L = loadLevel("intro"); return L.t[9 * L.w + 8] === T_CRACK && !L.materials[0].shattered; })()'), true, 'fresh load restores it');
  const real = (kind, ticks) => roadFixture(rows, [], mats).game.run(`(() => { const s = new PShot('${kind}', 112, ${kind === 'quakeWave' ? 170 : 140}, 1); for (let i = 0; i < ${ticks} && !s.dead && !s.deflected; i++) s.update(); return [s.dead, s.deflected, G.level.t[9 * G.level.w + 8]].join(); })()`);
  assert.equal(real('quakeWave', 12), 'true,false,0', 'Quake Driver shots shatter it through the real shot update');
  assert.equal(real('charge2', 12), 'true,false,0', 'a real charge2 shot shatters it');
  assert.equal(real('pellet', 30), 'false,true,10', 'a real pellet deflects');
  g.run('standOn(60, 176); drawWorldMechanics();');
  console.log('PASS world: cracked block deflect/chip, charge2 and Quake shatter, retry persistence, fresh reset');
}
// Falling debris skin and metadata validation.
{
  const { game: g } = roadFixture(mapRows('#'.repeat(16)));
  assert.equal(g.run(`(() => { const e = new Icicle(120, 112); G.ents.push(e); e.draw(); e.state = 1; e.draw(); e.kill(); return e.dead; })()`), true, 'city debris draws and breaks');
  assert.equal(g.run('G.level.theme'), 'city');
  const rejects = (label, gimmicks, materials = [], re = /./) => {
    const game = roadFixture(mapRows(GROUND_PIT), []).game;
    const msg = game.run(`(() => { LEVEL_DATA.intro.gimmicks = ${JSON.stringify(gimmicks)}; LEVEL_DATA.intro.materials = ${JSON.stringify(materials)}; try { loadLevel('intro'); return ''; } catch (e) { return e.message; } })()`);
    assert.ok(re.test(msg), label + ' (got "' + msg + '")');
  };
  rejects('collapse rect off the 16px grid', [{ id: 'x', kind: 'collapse', rect: [100, 176, 32, 16] }], [], /16 px/);
  rejects('collapse over static terrain', [{ id: 'x', kind: 'collapse', rect: [0, 176, 32, 16] }], [], /static/);
  rejects('overlapping collapse records', [slab('x', 96), slab('y', 112)], [], /overlap/);
  rejects('collapse overlapping a material', [slab('x', 96)], [{ id: 'm', kind: 'cracked', rect: [6, 11, 1, 1] }], /overlap/);
  rejects('fractional material rect', [], [{ id: 'm', kind: 'cracked', rect: [6.5, 11, 1, 1] }], /integer|Invalid/);
  rejects('unknown material kind', [], [{ id: 'm', kind: 'glass', rect: [6, 11, 1, 1] }], /material kind/);
  rejects('invalid platform mode', [{ id: 'p', kind: 'platform', mode: 'bounce', centerX0: 40, topY0: 100, centerX1: 80, topY1: 100, width: 32, height: 8 }], [], /mode/);
  rejects('collapse past the boss arena', [{ id: 'x', kind: 'collapse', rect: [16 * 17 * 16, 176, 32, 16] }], [], /Invalid/);
  console.log('PASS world: city debris skin and road mechanic validation');
}

// ---- Glacier mechanics: thin ice, ice block, regrowing icicles and ice floes (fixtures on the ice theme) ----
const ICE = { theme: 'ice' };
const sfxSpy = 'window.sfx = []; SFX = n => { sfx.push(n); };';
// Thin ice is the collapse mechanic with an ice skin: identical timing to a road slab, different debris and sound.
{
  const phases = (game, id, ticks) => game.run(`(() => { standOn(100, 176); const m = G.level.gimmicks.find(g => g.id === '${id}'), log = []; for (let i = 0; i < ${ticks}; i++) { clock(1); log.push(m.phase[0]); } return log.join(''); })()`);
  const thin = roadFixture(mapRows(GROUND_PIT), [slab('t', 96, { shake: 40 }), slab('x', 160, { skin: 'road' })], [], ICE).game;
  const road = roadFixture(mapRows(GROUND_PIT), [slab('t', 96, { shake: 40 })]).game;
  assert.equal(thin.run('G.level.theme'), 'ice');
  assert.equal(thin.run('G.level.gimmicks.map(g => g.skin).join()'), 'thin,road', 'ice theme resolves collapse to thin; an explicit skin wins');
  assert.equal(road.run('G.level.gimmicks[0].skin'), 'road', 'city theme still resolves to road');
  thin.run(sfxSpy); road.run(sfxSpy);
  const a = phases(thin, 't', 45), b = phases(road, 't', 45);
  assert.equal(a, b, 'thin ice and a road slab with the same shake share one timeline');
  assert.equal(a.indexOf('f') + 1, 41, 'a foot on thin ice drops it 40 shake ticks after the trigger tick');
  assert.equal(a.slice(0, 40), 's'.repeat(40), 'still shaking through tick 40');
  assert.equal(thin.run('G.level.debris.length > 0 && G.level.debris.every(d => d.kind === "ice")'), true, 'thin ice falls as ice shards');
  assert.equal(road.run('G.level.debris.every(d => d.kind === "road")'), true, 'road slabs keep road debris');
  assert.equal(thin.run('sfx.join()'), 'icecrack', 'thin ice cracks icily');
  assert.equal(road.run('sfx.join()'), 'crumble', 'road slabs keep the crumble');
  assert.equal(slabCells(thin, 't'), '0,0', 'fallen thin ice leaves empty cells');
  thin.run('standOn(30, 176); clock(175);'); assert.equal(phaseOf(thin, 't'), 'fallen');
  thin.run('clock(1);'); assert.equal(phaseOf(thin, 't'), 'intact', 'reforms after the usual 180 ticks');
  assert.equal(slabCells(thin, 't'), '9,9');
  // Drawing smoke: intact, shaking, reform blink, fallen, shards and dust.
  thin.run(`standOn(100, 176); const m = G.level.gimmicks[0]; drawWorldMechanics(); m.phase = 'shake'; m.phaseT = 7; drawWorldMechanics(); m.phaseT = 8; drawWorldMechanics();
    m.phase = 'intact'; m.reformT = 5; drawWorldMechanics(); m.phase = 'fallen'; G.level.debris.push({x:100,y:176,vx:0,vy:0,t:3,life:20,size:6,kind:'ice',v:0},{x:104,y:176,vx:0,vy:0,t:3,life:20,size:8,kind:'ice',v:1},{x:104,y:176,vx:0,vy:0,t:3,life:20,size:6,kind:'ice',v:2},{x:104,y:176,vx:0,vy:0,t:3,life:20,size:6,kind:'ice',v:3}); drawWorldMechanics(); stepWorldDebris(G.level);`);
  console.log('PASS world: thin ice skin, shared collapse timeline (shake 40), ice debris and icy crack sound');
}
// Ice block: Blaze melts, Quake shatters, everything else (even the charged Buster) chips off it.
{
  const mats = [{ id: 'ice', kind: 'ice', rect: [8, 8, 1, 3] }];
  const make = () => roadFixture(mapRows('#'.repeat(16)), [], mats, ICE).game;
  const cellsOf = g => g.run('[8, 9, 10].map(y => G.level.t[y * G.level.w + 8]).join()');
  const hit = (g, weapon, kind) => g.run(`G.level.weaponImpact({weapon:${weapon},kind:'${kind}'}, {x:90,y:136,w:8,h:8}, {x:150,y:136,w:8,h:8})`);
  const g = make();
  assert.equal(cellsOf(g), '10,10,10', 'ice block cells install as solid T_CRACK');
  g.run(sfxSpy);
  for (const [w, k] of [[0, 'pellet'], [0, 'charge1'], [0, 'charge2'], [2, 'ice'], [3, 'spark'], [4, 'gale'], [6, 'tidal'], [7, 'hive']]) {
    const before = g.run('G.fx.length + G.level.debris.length');
    assert.equal(hit(g, w, k), 'deflect', k + ' deflects off an ice block');
    assert.ok(g.run('G.fx.length + G.level.debris.length') > before, k + ' leaves a frost chip');
  }
  assert.equal(cellsOf(g), '10,10,10', 'only Blaze and Quake affect it'); assert.equal(g.run('sfx.length'), 0, 'chips are silent here (the shot plays its own ting)');
  assert.equal(hit(g, 1, 'fireball'), 'stop', 'Blaze fireball is consumed by the melt');
  assert.equal(cellsOf(g), '0,0,0', 'melting clears every cell at once');
  assert.equal(g.run('G.level.materials[0].shattered'), true);
  assert.equal(g.run('G.level.debris.some(d => d.kind === "drip") && G.level.debris.filter(d => d.kind === "drip").length > 3'), true, 'melt drips fall as droplets');
  assert.equal(g.run('G.fx.some(f => f.kind === "dust")'), true, 'melt puffs steam');
  assert.equal(g.run('sfx.join()'), 'melt');
  assert.equal(hit(g, 1, 'fireball'), 'none', 'a melted block no longer reacts');
  g.run('spawnPlayer(false)'); assert.equal(cellsOf(g), '0,0,0', 'retry keeps the plug melted');
  assert.equal(g.run('(() => { const L = loadLevel("intro"); return L.t[9 * L.w + 8] === T_CRACK && !L.materials[0].shattered; })()'), true, 'fresh load restores it');
  const q = make(); q.run(sfxSpy);
  assert.equal(hit(q, 5, 'quakeWave'), 'stop'); assert.equal(cellsOf(q), '0,0,0', 'Quake Driver shatters it');
  assert.equal(q.run('G.level.debris.length > 0 && G.level.debris.every(d => d.kind === "ice")'), true, 'shatter throws ice shards');
  assert.equal(q.run('sfx.join()'), 'icecrack');
  // Real shots through PShot.update: Buster charge, Blaze flame along the floor, Blaze fireball chain, Quake.
  const real = (kind, x, y, ticks) => make().run(`(() => { const s = new PShot('${kind}', ${x}, ${y}, 1); for (let i = 0; i < ${ticks} && !s.dead && !s.deflected; i++) s.update(); return [s.dead, s.deflected, G.level.t[9 * G.level.w + 8]].join(); })()`);
  assert.equal(real('charge2', 112, 140, 12), 'false,true,10', 'a real charged Buster shot deflects');
  assert.equal(real('pellet', 112, 140, 30), 'false,true,10', 'a real pellet deflects');
  assert.equal(real('quakeWave', 112, 170, 12), 'true,false,0', 'Quake shatters it through the real shot update');
  assert.equal(real('flame', 112, 168, 20), 'true,false,0', 'a floor flame running into the block melts it');
  assert.equal(real('fireball', 100, 150, 40), 'true,false,0', 'a thrown fireball melts it');
  const chain = make().run(`(() => { const L = G.level; L.materials[0].rect = [12, 8, 1, 3]; setTileRect(L, [8, 8, 1, 3], T_EMPTY); setTileRect(L, [12, 8, 1, 3], T_CRACK);
    G.pshots.push(new PShot('fireball', 70, 165, 1)); let flames = 0;
    for (let i = 0; i < 160 && !L.materials[0].shattered; i++) { for (const s of G.pshots) s.update(); G.pshots = G.pshots.filter(s => !s.dead); flames = Math.max(flames, G.pshots.filter(s => s.kind === 'flame').length); }
    return [L.materials[0].shattered, flames > 0].join(); })()`);
  assert.equal(chain, 'true,true', 'a fireball that lands spawns floor flames and the flames melt the far block');
  make().run('standOn(60, 176); drawWorldMechanics();');
  console.log('PASS world: ice block deflect/chip, Blaze melt (fireball and floor flame), Quake shatter, retry persistence, fresh reset');
}
// Arms field material: a level-three Buster blast breaks reinforced blocks and keeps flying.
{
  const mats = [{ id: 'reinforced-test', kind: 'reinforced', rect: [8, 8, 1, 1] }];
  const g = roadFixture(mapRows('#'.repeat(16)), [], mats).game;
  assert.equal(g.run("G.level.weaponImpact({weapon:0,kind:'charge2',arms:true},{x:90,y:136,w:24,h:16},{x:150,y:136,w:24,h:16})"), 'deflect', 'charge level two cannot break reinforced block');
  assert.equal(g.run("G.level.weaponImpact({weapon:0,kind:'charge3',arms:true},{x:90,y:136,w:30,h:20},{x:150,y:136,w:30,h:20})"), 'pass');
  assert.equal(g.run('G.level.materials[0].shattered && G.level.t[8*G.level.w+8]===T_EMPTY'), true, 'Arms breaker opens reinforced block without consuming its cast');
  console.log('PASS world: reinforced block requires Arms breaker or Quake; breaker passes through after shattering');
}
// Regrowing icicles: harmless and unhittable while growing, armed again at the anchor afterwards.
{
  const fixture = def => {
    const g = roadFixture(mapRows('#'.repeat(16)), [], [], def).game;
    g.run(`window.mk = () => { const L = G.level; for (const sp of L.spawns) sp.gone = true; const sp = { k: 'I', x: 120, y: 112, ent: null, seen: false }; L.spawns.push(sp); G.ents = []; G.camx = 0; G.camy = 0; G.state = 'play'; G.phase = 'play'; updateSpawns(); window.sp = sp; window.ic = sp.ent; return ic; };
      window.hurtTest = () => { const P = G.player; P.state = 'normal'; P.inv = 0; P.hp = P.maxhp; P.x = ic.x - 3; P.y = ic.y; P.vx = 0; P.vy = 0; P.onGround = false; tick(); return P.hp < P.maxhp; };
      window.shotTest = () => { const s = new PShot('pellet', ic.x + 4, ic.y + 8, 1); processShotTargets(s, s); return s.dead; };
      window.drop = () => { standOn(100, 176); ic.state = 1; ic.t = 0; for (let i = 0; i < 120 && !(ic.state === 3 || ic.dead); i++) ic.update(); };`);
    return g;
  };
  const g = fixture({ ...ICE, icicleRegrow: 90 });
  assert.equal(g.run('mk() instanceof Icicle && ic.enemy && ic.y === 96 && ic.regrow === 90'), true, 'a level with icicleRegrow spawns regrowing icicles');
  assert.equal(g.run('hurtTest()'), true, 'a hanging icicle hurts on contact (control for the checks below)');
  g.run('mk(); window.sfx = []; SFX = n => { sfx.push(n); }; window.fxN = G.fx.length;');
  g.run('drop();');
  assert.equal(g.run('[ic.state, ic.dead, ic.y, ic.enemy, sp.ent === ic, G.ents.includes(ic)].join()'), '3,false,96,false,true,true', 'a landed icicle returns to its anchor, still the spawn entity, no longer an enemy');
  assert.equal(g.run('(G.fx.length > fxN) + sfx.join()'), 'trueice', 'landing still plays the impact effect and sound');
  assert.equal(g.run('hurtTest()'), false, 'a regrowing icicle does no contact damage');
  assert.equal(g.run('shotTest()'), false, 'a regrowing icicle does not block or take player shots');
  g.run('standOn(100, 176); ic.regrowT = 0; for (let i = 0; i < 80; i++) ic.update();');
  assert.equal(g.run('ic.state'), 3, 'still growing');
  g.run('for (let i = 0; i < 9; i++) ic.update();'); assert.equal(g.run('ic.state'), 3, 'growing through tick 89 of 90');
  g.run('ic.update();');
  assert.equal(g.run('[ic.state, ic.enemy, ic.y, ic.hp].join()'), '0,true,96,1', 'armed again at the anchor after icicleRegrow ticks');
  assert.equal(g.run('hurtTest()'), true, 'the regrown icicle hurts again');
  g.run('mk(); standOn(100, 176); ic.update(); ic.update();');
  assert.equal(g.run('ic.state'), 1, 'and triggers again');
  // A shot kills a hanging icicle into the same regrow state; a piercing shot is not consumed by the survivor.
  g.run('mk(); window.s2 = new PShot("charge2", ic.x + 4, ic.y + 8, 1); processShotTargets(s2, s2);');
  assert.equal(g.run('[ic.state, ic.dead, sp.ent === ic, ic.enemy, s2.dead].join()'), '3,false,true,false,false', 'a shot sends it into regrow (not removed) and charge2 keeps flying');
  g.run('mk(); ic.state = 3; ic.regrowT = 0; ic.enemy = false;');
  g.run('for (const t of [0, 1, 45, 89]) { ic.regrowT = t; ic.draw(); } G.level.theme = "city"; for (const t of [0, 45, 89]) { ic.regrowT = t; ic.draw(); } G.level.theme = "ice";');
  // Camera despawn and respawn: a regrowing icicle despawns like any other and returns hanging.
  g.run('mk(); ic.state = 3; ic.enemy = false; ic.regrowT = 10; G.camx = 3000; updateSpawns();');
  assert.equal(g.run('[ic.dead, sp.ent].join()'), 'true,', 'despawns when the camera leaves');
  g.run('G.camx = 0; sp.seen = false; updateSpawns();');
  assert.equal(g.run('[sp.ent !== ic, sp.ent.state, sp.ent.enemy].join()'), 'true,0,true', 'a respawned icicle hangs armed');
  // Without icicleRegrow an icicle is one-shot exactly as before; on the city stage too.
  for (const def of [ICE, {}]) {
    const o = fixture(def);
    assert.equal(o.run('mk().regrow'), 0);
    o.run('drop();');
    assert.equal(o.run('[ic.dead, sp.ent, ic.enemy].join()'), 'true,,true', 'landing removes a one-shot icicle (' + JSON.stringify(def) + ')');
    o.run('mk(); ic.hurt({ dmg: 1, x: ic.x, y: ic.y, w: 4, h: 4 });');
    assert.equal(o.run('[ic.dead, sp.ent].join()'), 'true,', 'a shot removes a one-shot icicle');
  }
  for (const bad of [0, 1.5, '90']) {
    assert.match(fixture(ICE).run(`(() => { LEVEL_DATA.intro.icicleRegrow = ${JSON.stringify(bad)}; try { loadLevel("intro"); return ""; } catch (e) { return e.message; } })()`), /regrow/, 'icicleRegrow ' + bad + ' is rejected');
  }
  console.log('PASS world: regrowing icicle is harmless/unhittable while growing, rearms at its anchor, despawns cleanly; one-shot behavior unchanged');
}
// Ice floe: the ice theme's default platform skin; behavior is the shared shuttle/ride platform.
{
  const rows = mapRows('#'.repeat(16), { 6: '..........######', 7: '..........######', 8: '..........######', 9: '..........######', 10: '..@.......######' });
  const lift = { id: 'lift', kind: 'platform', mode: 'ride', centerX0: 136, topY0: 176, centerX1: 136, topY1: 96, width: 32, height: 8 };
  const shuttle = { id: 'sh', kind: 'platform', centerX0: 60, topY0: 100, centerX1: 100, topY1: 100, width: 32, height: 8 };
  const { game: g } = roadFixture(rows, [lift, shuttle], [], ICE);
  const skin = (theme, rec = '{}') => g.run(`(() => { const keep = G.level.theme; G.level.theme = '${theme}'; const s = worldPlatformSkin(${rec}); G.level.theme = keep; return s; })()`);
  assert.equal(skin('ice'), 'floe', 'ice theme platforms are floes');
  assert.equal(skin('fire'), 'ladle'); assert.equal(skin('city'), 'rail', 'other themes keep their skins');
  assert.equal(skin('ice', '{skin:"rail"}'), 'rail', 'a record skin still wins');
  const spr = g.run('(() => { const s = [worldFloeSprite(false, false), worldFloeSprite(false, true), worldFloeSprite(true, true)]; return s.map(x => [x.w, x.h, x.ax, x.ay].join()).join("|"); })()');
  assert.equal(spr, '32,14,16,0|32,14,16,0|32,14,16,0', 'floe sprites are 32 px wide with the deck at the top anchor and the underside below it');
  g.run(`window.plat = G.ents.filter(e => e.worldPlatform); standOn(30, 176);
    drawWorldMechanics(); for (const e of plat) e.draw();
    const [ride] = G.level.gimmicks; ride.rideStep = 20; ride.rideDir = 1; plat[0].update(); plat[0].draw(); ride.rideDir = 0; ride.rideTell = 3; plat[0].draw();
    for (const age of [60, 100, 130, 200]) { G.level.playAge = age; for (const e of plat) { e.update(); e.draw(); } drawWorldMechanics(); }
    disableWorldGimmick(G.level, 'sh'); drawWorldMechanics(); for (const e of plat) e.draw();`);
  assert.equal(g.run('plat.length'), 2);
  console.log('PASS world: ice floe skin default, sprite anchors, ride/shuttle/disabled draw smoke');
}

// Pulse windows: several solid windows per period, wrapped pairs, validation.
{
  const cell = (x, extra) => ({ rect: [x, 9, 1, 1], ...extra });
  const pulse = cells => ({ id: 'pw', kind: 'pulse', period: 180, cells });
  const { game: g } = roadFixture(mapRows('#'.repeat(16)), [pulse([cell(4, { windows: [[10, 40], [100, 130]] }), cell(6, { windows: [[135, 180], [0, 45]].sort((a, b) => a[0] - b[0]) }), cell(8, { on: 20, off: 50 })])]);
  const solid = x => g.run(`G.level.t[9 * G.level.w + ${x}] === T_PULSE`);
  const at = phase => g.run(`(() => { G.level.playAge = 60 + ${phase}; stepWorldMechanics(G.level, G.player); })()`);
  const tell = (x, phase) => g.run(`(() => { const c = G.level.gimmicks[0].cells[${x}]; return [pulseTicksToOn(c, 180, ${phase}), pulseTicksToOff(c, 180, ${phase})].join(); })()`);
  g.run('Object.assign(G.player, { x: 0, y: 0 });');
  for (const [phase, a, b, c] of [[5, 0, 1, 0], [10, 1, 1, 0], [39, 1, 1, 1], [40, 0, 1, 1], [70, 0, 0, 0], [100, 1, 0, 0], [129, 1, 0, 0], [130, 0, 0, 0], [135, 0, 1, 0], [179, 0, 1, 0], [0, 0, 1, 0], [44, 0, 1, 1], [45, 0, 0, 1]]) {
    at(phase);
    assert.deepEqual([solid(4), solid(6), solid(8)].map(Number), [a, b, c], 'pulse cells at phase ' + phase);
  }
  assert.equal(tell(0, 90), '10,40', 'inactive: next rising edge and falling edge');
  assert.equal(tell(0, 20), '80,20', 'inside the gap before the second window');
  assert.equal(tell(0, 100), '90,30', 'second window falls 30 ticks later');
  assert.equal(tell(0, 40), '60,90');
  assert.equal(tell(0, 150), '40,70', 'cyclic wrap to the first window of the next period');
  assert.equal(g.run('pulseCellWindows(G.level.gimmicks[0].cells[2]).join()'), '20,50', 'on/off shorthand');
  assert.equal(tell(2, 10), '10,40');
  // Wrapped pair: continuous across the period boundary, so the only edges are 45 (off) and 135 (on).
  assert.equal(tell(1, 140), '175,85', 'wrapped pair has no edge at the period boundary');
  assert.equal(tell(1, 100), '35,125');
  g.run(`for (const age of [0, 59, 60, 70, 100, 190, 225, 239, 240, 300]) { G.level.playAge = age; drawWorldPulse(G.level.gimmicks[0], age); }`);
  const bad = ws => { const { game: h } = roadFixture(mapRows('#'.repeat(16)), []); return () => h.run(`(() => { const d = LEVEL_DATA.intro; d.gimmicks = [${JSON.stringify(pulse([cell(4, ws)]))}]; startStage('intro'); })()`); };
  for (const ws of [{ windows: [[10, 50], [40, 60]] }, { windows: [[50, 60], [10, 20]] }, { windows: [[10, 200]] }, { windows: [[10, 10]] }, { windows: [] }, { windows: [[10, 20]], on: 1, off: 2 }])
    assert.throws(bad(ws), /Invalid pulse window: pw/, 'rejects ' + JSON.stringify(ws));
  console.log('PASS world: multi-window pulse cells, wrapped pair continuity, window validation');
}


// ---- Sky Turbine mechanics: spring vent, unpowered force zones, coil targets, wind/airship skins ----
// Fixtures reuse the 14-row intro map; vents and fans are added as plain records so the checks do not depend on the stage.
{
  const PAD = [128, 384, 32, 16];                 // cols 8-9 of row 24: a one-tile step above the floor (row 25, y400)
  // 28 rows tall so a held launch (157 px) clears the ceiling like it does on the 42-row stage.
  const tall = (row24) => { const r = Array.from({ length: 28 }, () => '.'.repeat(16)); r[24] = row24; for (let y = 25; y < 28; y++) r[y] = '#'.repeat(16); return r; };
  const stepRows = tall('..@.....##......');
  const ledgeRows = tall('..@...####......'); // same pad with a flush ledge at cols 6-7
  const vent = (extra = {}) => ({ id: 'vent', kind: 'bounce', skin: 'vent', rect: PAD, ...extra });
  const KEY_JUMP = 'KeyZ';
  // Drop Nova from 12 px above the pad top onto it, jump held or not; returns the launch speed and the measured rise.
  const drop = (g, { held, release = false, x = 136 }) => g.run(`(() => {
    standOn(${x}, 384 - 12); const P = G.player; P.onGround = false; P.vy = 0; Input.keyDown = {}; ${held ? `Input.keyDown.${KEY_JUMP} = true;` : ''}
    let launched = null, minFeet = P.y + P.h, flagAtLaunch = false, flagAtApex = null;
    for (let i = 0; i < 90; i++) {
      if (${release} && launched !== null && i === launched + 6) Input.keyDown = {};
      tick();
      if (launched === null && P.vy < -5) { launched = i; flagAtLaunch = P.ventLaunch; window.launchVy = P.vy; }
      if (launched !== null && flagAtApex === null && P.vy > 0.3) flagAtApex = P.ventLaunch;
      minFeet = Math.min(minFeet, P.y + P.h);
    }
    Input.keyDown = {};
    return JSON.stringify({ vy: window.launchVy, rise: 384 - minFeet, flag: flagAtLaunch, flagLater: flagAtApex });
  })()`);
  const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, msg + ' (got ' + a + ', want ' + b + ')');
  {
    const { game: g } = roadFixture(stepRows, [vent()]);
    assert.equal(g.run('G.level.gimmicks[0].state + G.level.gimmicks[0].skin'), 'activevent', 'bounce record is installed with its skin');
    assert.equal(g.run('G.level.t[24 * G.level.w + 8] + "," + G.level.t[24 * G.level.w + 9]'), '1,1', 'pad cells stay ordinary solid map tiles');
    const plain = JSON.parse(drop(g, { held: false }));
    assert.equal(plain.vy, -7.5, 'landing on the pad launches at -7.5 with jump not held'); assert.equal(plain.flag, true);
    near(plain.rise, 108.75, 0.6, 'plain vent rise is about 109 px');
    assert.equal(plain.flagLater, false, 'ventLaunch clears once the rise ends (vy >= 0)');
    const held = JSON.parse(drop(g, { held: true }));
    assert.equal(held.vy, -9, 'jump held on the contact tick launches at -9.0'); near(held.rise, 157.5, 0.6, 'held vent rise is about 157 px');
    // Releasing jump mid-rise must not cut the vent launch (a normal jump is cut at -1.2).
    const released = JSON.parse(drop(g, { held: true, release: true }));
    near(released.rise, 157.5, 0.6, 'releasing jump after a vent launch does not cut the rise');
    // Control: an ordinary jump released early is still cut, so the suppression is specific to the launch.
    g.run(`standOn(40, 400); Input.keyDown = {}; tick(); Input.keyDown.${KEY_JUMP} = true; tick(); Input.keyDown = {}; tick(); tick();`);
    assert.ok(g.run('G.player.vy') > -2, 'ordinary jumps keep the release cut (vy ' + g.run('G.player.vy') + ')');
    assert.equal(g.run('G.player.ventLaunch'), false, 'ordinary jumps never set the vent flag');
    // Landing resets still apply: the air dash comes back on touching the pad.
    g.run(`standOn(136, 384 - 12); { const P = G.player; P.onGround = false; P.vy = 0; P.airDashUsed = true; Input.keyDown = {}; for (let i = 0; i < 12 && P.vy >= -5; i++) tick(); }`);
    assert.equal(g.run('G.player.airDashUsed'), false, 'landing on the vent resets the air dash');
    // Horizontal speed is untouched: walking east into the pad's top keeps moving east in the air.
    g.run(`standOn(136, 384 - 12); { const P = G.player; P.onGround = false; P.vy = 0; Input.keyDown = { ArrowRight: true }; for (let i = 0; i < 12 && P.vy >= -5; i++) tick(); window.vx0 = P.vx; window.x0 = P.x; for (let i = 0; i < 10; i++) tick(); Input.keyDown = {}; }`);
    assert.equal(g.run('vx0'), 1.5, 'launch keeps the walking speed'); assert.ok(g.run('G.player.x - x0') > 12, 'and she keeps drifting east while rising');
    // Floor next to the pad (one tile lower) does not launch; non-traversal states are not launched.
    g.run('standOn(40, 400); Input.keyDown = {}; for (let i = 0; i < 20; i++) tick();');
    assert.equal(g.run('G.player.y + G.player.h'), 400, 'standing on the floor beside the pad does not launch');
    assert.equal(g.run('ventCompress(G.level.gimmicks[0])'), -1, 'a pad nobody launched from is at rest');
    g.run('standOn(136, 384); G.player.state = "frozen"; launchPlayerFromVent(G.player);'); assert.ok(g.run('G.player.vy') >= 0, 'a frozen Nova is not launched');
    g.run('standOn(136, 384); G.player.state = "normal"; tick();');
    assert.equal(g.run('G.player.vy'), -7.5, 'standing on the pad launches on the first normal tick');
    assert.equal(g.run('[0, 1, 2, 3].map(n => { G.t = G.level.gimmicks[0].launchAt + n; return ventCompress(G.level.gimmicks[0]); }).join()'), '0,1,2,3', 'four compress frames follow a launch');
    assert.equal(g.run('G.t = G.level.gimmicks[0].launchAt + 4; ventCompress(G.level.gimmicks[0])'), -1, 'and then the pad rests');
    // Retry forgets the launch tick.
    g.run('G.player.die(); spawnPlayer(false);'); assert.equal(g.run('G.level.gimmicks[0].launchAt === undefined'), true, 'retry clears the launch tick');
    console.log('PASS world: spring vent launch (-7.5 / -9.0), release-cut suppression, air-dash reset, speed kept, compress frames');
  }
  // Walking onto the pad from a flush ledge launches (no landing tick involved); the vent works off-camera.
  {
    const { game: g } = roadFixture(ledgeRows, [vent()]);
    g.run('standOn(100, 384); Input.keyDown = { ArrowRight: true }; for (let i = 0; i < 40 && G.player.vy >= -5; i++) tick(); Input.keyDown = {};');
    assert.equal(g.run('G.player.vy < -5 && !G.player.onGround'), true, 'walking onto the pad launches');
    g.run('standOn(136, 384); G.camx = 3000; launchPlayerFromVent(G.player);');
    assert.equal(g.run('G.player.vy'), -7.5, 'launch does not depend on camera visibility');
    // Enemies on the pad are launched at -7.5; items are not.
    const { game: e } = roadFixture(stepRows, [vent()]);
    e.run(`standOn(40, 400); window.w = new Hopper(144, 374); window.it = new Item('hpS', 136, 374, false); G.ents = [w, it]; window.drift = 0; window.hopLaunch = null;
      for (let i = 0; i < 40; i++) { tick(); if (hopLaunch === null && w.vy < -5) hopLaunch = [i, w.vy, w.onGround].join(); if (i === 15) window.restY = it.y; if (i > 15) drift = Math.max(drift, Math.abs(it.y - restY)); }`);
    assert.ok(/^\d+,-7\.5,false$/.test(e.run('hopLaunch')), 'an enemy landing on the pad is launched at -7.5 (' + e.run('hopLaunch') + ')');
    assert.equal(e.run('drift + ":" + (it.y + it.h)'), '0:384', 'an item resting on the pad is not launched');
    console.log('PASS world: walk-on launch, off-camera launch, enemy launched, item not');
  }
  // Unpowered force zones: push nothing, then run as `always` once a coil powers them.
  const fanRows = mapRows('#'.repeat(16));
  const fanZone = (id, rect, dir, extra = {}) => ({ id, kind: 'force', skin: 'wind', rect, dir, unpowered: true, ...extra });
  const coil = (id, col, powers) => ({ id, kind: 'coil', rect: [col, 9, 1, 1], powers });
  // A Spark shot dropping straight down one coil column (coils are adjacent, so a sideways shot would meet several).
  const spark = (col) => `G.level.weaponImpact({weapon:3,kind:'spark'},{x:${col * 16 + 4},y:120,w:8,h:8},{x:${col * 16 + 4},y:170,w:8,h:8})`;
  {
    const lift = { id: 'lift', kind: 'platform', mode: 'ride', centerX0: 200, topY0: 176, centerX1: 200, topY1: 96, width: 32, height: 8, unpowered: true };
    const { game: g } = roadFixture(fanRows, [fanZone('fanU', [96, 96, 32, 80], [0, -1]), fanZone('fanH', [160, 128, 48, 48], [1, 0]), lift],
      [coil('cU', 6, 'fanU'), coil('cH', 7, 'fanH'), coil('cL', 8, 'lift')]);
    g.run(sfxSpy);
    // Nova stays far from the Hopper (it only hops when she is within 150 px); the item sits in the updraft.
    g.run(`window.hop = new Hopper(184, 176); window.item = new Item('hpS', 122, 176, false); G.ents.push(hop, item); standOn(20, 176); window.itemY = item.y; window.hopX = hop.x;`);
    g.run('for (let i = 0; i < 40; i++) tick();');
    assert.equal(g.run('G.level.gimmicks.filter(m => m.kind === "force").map(m => m.state).join()'), 'unpowered,unpowered', 'unpowered zones never reach active');
    assert.equal(g.run('item.y === itemY'), true, 'an unpowered updraft does not lift an item');
    assert.equal(g.run('hop.x === hopX'), true, 'an unpowered zone does not push an enemy');
    g.run('hop.dead = true; G.ents = G.ents.filter(e => e !== hop); standOn(104, 176); for (let i = 0; i < 40; i++) tick();');
    assert.equal(g.run('G.player.y + G.player.h + "," + G.player.vy'), '176,0', 'an unpowered updraft does not lift Nova');
    g.run('standOn(170, 176); window.px = G.player.x; for (let i = 0; i < 10; i++) tick();');
    assert.equal(g.run('G.player.x === px'), true, 'an unpowered zone does not push Nova on the ground');
    assert.equal(g.run('G.level.gimmicks.find(m => m.id === "lift").unpowered'), true);
    g.run('sfx.length = 0;');
    // Spark through the coil powers exactly its named target.
    assert.equal(g.run(spark(6)), 'stop', 'Spark stops on the coil');
    assert.equal(g.run('G.level.gimmicks.filter(m => m.kind === "force").map(m => m.id + ":" + m.unpowered + ":" + m.always + ":" + m.state).join()'),
      'fanU:false:true:active,fanH:true:undefined:unpowered', 'only the named zone is powered, becomes always, and is active at once');
    assert.equal(g.run('sfx.join()'), 'fanstart', 'powering a fan plays the spin-up, not the generic upgrade sound');
    g.run('standOn(98, 176); window.itemY = item.y; for (let i = 0; i < 12; i++) tick();');
    assert.equal(g.run('G.player.y + G.player.h < 176 && G.player.vy < 0'), true, 'a powered updraft lifts Nova');
    assert.equal(g.run('item.y < itemY'), true, 'and an item');
    // Retry keeps the power; the clock reset must not restore the unpowered state.
    g.run('resetWorldClock(); window.afterReset = G.level.gimmicks.find(m => m.id === "fanU");');
    assert.equal(g.run('afterReset.unpowered + ":" + afterReset.always + ":" + afterReset.state'), 'false:true:active', 'resetWorldClock keeps a powered fan on');
    g.run('G.player.die(); spawnPlayer(false);');
    assert.equal(g.run('G.level.gimmicks.find(m => m.id === "fanU").unpowered'), false, 'ordinary retry keeps the power');
    assert.equal(g.run('G.level.gimmicks.find(m => m.id === "fanH").unpowered'), true, 'and keeps the other zone dead');
    // Fresh load rebuilds from the definition: unpowered again, coil unpowered.
    assert.equal(g.run('(() => { const L = loadLevel("intro"); const f = L.gimmicks.find(m => m.id === "fanU"); return [f.unpowered, f.always, f.powered, f.state, L.materials[0].powered].join(); })()'), 'true,,,unpowered,', 'a fresh load restores the dead fan');
    // The platform coil powers a ride lift (Storm Reactor behaviour, now by name).
    g.run('sfx.length = 0;');
    assert.equal(g.run(spark(8)), 'stop');
    assert.equal(g.run('G.level.gimmicks.find(m => m.id === "lift").unpowered + ":" + sfx.join()'), 'false:upgrade', 'a coil powers the lift it names and keeps the upgrade sound');
    assert.equal(g.run(spark(7)), 'stop');
    assert.equal(g.run('G.level.gimmicks.find(m => m.id === "fanH").unpowered'), false, 'the second coil powers the second zone');
    // Powered horizontal zone pushes Nova at the existing ground rate, and enemies.
    g.run('standOn(170, 176); window.px2 = G.player.x; for (let i = 0; i < 10; i++) tick();');
    assert.ok(g.run('G.player.x - px2') >= 9.5, 'once powered the zone pushes at the existing ground rate (' + g.run('G.player.x - px2') + ')');
    g.run('standOn(20, 176); window.hop2 = new Hopper(184, 176); G.ents.push(hop2); window.h0 = hop2.x; for (let i = 0; i < 10; i++) tick();');
    assert.ok(g.run('hop2.x - h0') >= 9.5, 'and pushes enemies at the same rate (' + g.run('hop2.x - h0') + ')');
    console.log('PASS world: unpowered zones push nothing, coil powers its named target (force and platform), retry keeps power, fresh load clears it');
  }
  // Validation: coils must name an existing platform/force, bounce records must be well formed.
  {
    const check = (label, gimmicks, materials, re, def = {}, rows = stepRows) => {
      const game = roadFixture(rows, []).game;
      const msg = game.run(`(() => { Object.assign(LEVEL_DATA.intro, ${JSON.stringify(def)}); LEVEL_DATA.intro.gimmicks = ${JSON.stringify(gimmicks)}; LEVEL_DATA.intro.materials = ${JSON.stringify(materials)}; try { loadLevel('intro'); return ''; } catch (e) { return e.message; } })()`);
      if (re === null) assert.equal(msg, '', label + ' is accepted (got "' + msg + '")'); else assert.ok(re.test(msg), label + ' (got "' + msg + '")');
    };
    const goodFan = fanZone('fan', [96, 96, 32, 80], [0, -1]);
    check('a coil naming its fan', [goodFan], [coil('c', 6, 'fan')], null);
    check('a coil without powers', [goodFan], [{ id: 'c', kind: 'coil', rect: [6, 9, 1, 1] }], /Coil must power/);
    check('a coil with an unknown target', [goodFan], [coil('c', 6, 'missing')], /Coil must power/);
    check('a coil powering a non-powerable gimmick', [{ id: 'belt', kind: 'conveyor', rect: [0, 160, 64, 16], direction: 1 }], [coil('c', 6, 'belt')], /Coil must power/);
    check('a non-boolean force unpowered flag', [{ ...goodFan, unpowered: 'yes' }], [], /unpowered/);
    check('a well formed vent', [vent()], [], null);
    check('a vent off the 16 px grid', [vent({ rect: [130, 160, 32, 16] })], [], /16 px/);
    check('a vent with a fractional rect', [vent({ rect: [128, 160.5, 32, 16] })], [], /16 px/);
    check('a vent over empty cells', [vent({ rect: [64, 160, 32, 16] })], [], /solid map cells/);
    check('a vent past the boss arena', [vent({ rect: [16 * 17 * 16, 160, 32, 16] })], [], /Invalid/);
    check('a vent with an unknown skin', [vent({ skin: 'spring' })], [], /Unknown bounce skin/);
    check('a vent without a skin on the city theme', [vent({ skin: undefined })], [], /Unknown bounce skin/);
    check('a vent with no skin on the wind theme resolves to vent', [vent({ skin: undefined })], [], null, { theme: 'wind' });
    check('a wind-skin force zone', [{ ...goodFan, unpowered: undefined }], [], null);
    check('an unknown force skin', [{ ...goodFan, skin: 'gale' }], [], /Unknown force skin/);
    check('an airship platform skin', [{ id: 'p', kind: 'platform', skin: 'airship', centerX0: 40, topY0: 100, centerX1: 80, topY1: 100, width: 32, height: 8 }], [], null);
    console.log('PASS world: coil target and vent record validation');
  }
  // Skins: gust sounds replace steam only for wind zones, the wind theme picks vent/airship/wind defaults, art draws.
  {
    const timed = skin => ({ id: 'z', kind: 'force', skin, rect: [96, 96, 64, 80], dir: [0, -1] });
    const run = skin => {
      const { game: g } = roadFixture(fanRows, [timed(skin)]);
      g.run(sfxSpy); g.run('standOn(40, 176); Input.keyDown = {}; for (let i = 0; i < 130; i++) tick();');
      return g.run('sfx.filter(n => n !== "land").join()');
    };
    assert.equal(run('wind'), 'gustwarn,gust', 'a wind zone plays the warning hiss, then the whoosh, never steam');
    assert.equal(run('steam'), 'steam', 'a steam zone keeps its single steam cue');
    const { game: a } = roadFixture(fanRows, [{ id: 'br', kind: 'force', skin: 'wind', rect: [96, 96, 64, 80], dir: [1, 0], always: true }]);
    a.run(sfxSpy); a.run('standOn(40, 176); for (let i = 0; i < 130; i++) tick();');
    assert.equal(a.run('sfx.filter(n => n !== "land").join()'), '', 'an always-on breeze makes no one-shot gust sound');
    const { game: w } = roadFixture(fanRows, [{ id: 'z', kind: 'force', dir: [1, 0], rect: [96, 96, 32, 32] }, { id: 'v', kind: 'bounce', rect: [0, 176, 32, 16] }, { id: 'p', kind: 'platform', centerX0: 40, topY0: 100, centerX1: 80, topY1: 100, width: 32, height: 8 }], [], { theme: 'wind' });
    assert.equal(w.run('G.level.theme + "," + G.level.gimmicks.map(g => g.skin).join()'), 'wind,wind,vent,', 'the wind theme defaults zones to wind and vents to vent');
    assert.equal(w.run('worldPlatformSkin(G.level.gimmicks[2])'), 'airship', 'the wind theme defaults platforms to the airship skin');
    assert.equal(w.run('(() => { const k = G.level.theme; G.level.theme = "city"; const s = worldPlatformSkin({}); G.level.theme = k; return s; })()'), 'rail', 'other themes keep their platform skins');
    // Sprite geometry: the airship deck sits at the anchor, the rope/bag area is above it; vents match their record.
    assert.equal(w.run('(() => { const s = worldAirshipSprite(false, false); return [s.w, s.h, s.ax, s.ay].join(); })()'), '32,39,16,28', 'airship sprite: 32 wide, deck top at the anchor, hull below it');
    assert.equal(w.run('(() => { const s = worldVentSprite(32, 16, 1, 0); const f = worldFanSprite(-1, false); return [s.w, s.h, f.w, f.h].join(); })()'), '32,16,16,16', 'vent pad matches its 2x1 tile record; fan housing is square');
    // The airship collision box is the unchanged 32x8 deck.
    assert.equal(w.run('(() => { G.ents = []; G.level.worldPlatformsSpawned = false; spawnWorldPlatforms(); const p = G.ents.find(e => e.worldPlatform); return [p.w, p.h].join(); })()'), '32,8');
    // Streaks never paint over solid terrain, in every state of a zone beside a wall.
    const { game: s } = roadFixture(mapRows('#'.repeat(16), { 7: '..........######', 8: '..........######', 9: '..........######', 10: '..@.......######' }),
      [{ id: 'z', kind: 'force', skin: 'wind', rect: [96, 96, 112, 80], dir: [1, 0] }, { id: 'u', kind: 'force', skin: 'wind', rect: [48, 96, 32, 80], dir: [0, -1], always: true }]);
    const bad = s.run(`(() => {
      standOn(40, 176); G.camx = 0; G.camy = 0; const L = G.level, rects = []; const real = ctx.fillRect; ctx.fillRect = (x, y, w, h) => { rects.push([x, y, w, h]); };
      let offending = 0, drawn = 0;
      for (const g of L.gimmicks) for (const age of [60, 70, 110, 150, 170, 239, 300]) {
        rects.length = 0; drawWindStreaks(L, g, worldGimmickState(g, age), age); drawn += rects.length;
        for (const [x, y, w, h] of rects) for (let ty = Math.floor(y / 16); ty <= Math.floor((y + h - 1) / 16); ty++) for (let tx = Math.floor(x / 16); tx <= Math.floor((x + w - 1) / 16); tx++) if (isSolidT(tileAt2(L, tx, ty))) offending++;
      }
      ctx.fillRect = real; return drawn + ':' + offending;
    })()`);
    const [drawn, offending] = bad.split(':').map(Number);
    assert.ok(drawn > 50, 'streaks were drawn (' + drawn + ')'); assert.equal(offending, 0, 'no streak pixel lies on a solid cell');
    // Draw smoke through every state: off, warning, active, unpowered, powered, vent idle/compress, airship stops.
    w.run(`standOn(40, 176); G.camx = 0; G.camy = 0; const L = G.level, z = L.gimmicks[0];
      for (const age of [0, 59, 60, 90, 104, 105, 150, 180, 240]) { L.playAge = age; for (const g of L.gimmicks) g.state = worldGimmickState(g, age); drawWorldMechanics(); }
      z.unpowered = true; drawWorldMechanics(); z.unpowered = false; z.powered = true; z.always = true; drawWorldMechanics(); z.disabled = true; drawWorldMechanics(); z.disabled = false;
      const v = L.gimmicks[1]; for (let n = 0; n < 6; n++) { v.launchAt = G.t - n; drawWorldMechanics(); }
      spawnWorldPlatforms(); const p = G.ents.find(e => e.worldPlatform);
      for (const age of [60, 110, 200, 260]) { L.playAge = age; p.update(); p.draw(); drawWorldMechanics(); }
      L.gimmicks[2].unpowered = true; p.draw(); drawWorldMechanics();`);
    console.log('PASS world: gust sounds only for wind zones, wind-theme skin defaults, sprite geometry, streaks clipped to open air, draw smoke');
  }
}

// ---- Seismic Quarry mechanics: tremor rockfall, boulder rubble, the earth skins (fixtures on the 14-row intro map) ----
// Zone [96,96,64,80] is cols 6-9, rows 6-10 over the flat floor (row 11, y176). Drops hang in row 5; col 7 is the lane x112-128.
{
  const tremor = (extra = {}) => ({ id: 't', kind: 'tremor', skin: 'rockfall', rect: [96, 96, 64, 80], tell: 24, drops: [{ kind: 'rock', col: 7, row: 5, at: 0 }], ...extra });
  const fixture = (gimmicks, rows = mapRows('#'.repeat(16)), def = {}) => {
    const { game } = roadFixture(rows, gimmicks, [], def);
    // one world-and-actors tick, without player physics: the clock, then every actor
    game.run(`window.sim = n => { for (let i = 0; i < n; i++) { advanceWorldClock(G.player); for (const e of G.ents.slice()) if (!e.dead && e.update) e.update(); G.ents = G.ents.filter(e => !e.dead); } };
      window.tr = () => G.level.gimmicks.find(g => g.id === 't').tremor;
      window.stones = () => G.ents.filter(e => e.faller && !e.dead);
      window.rubble = () => G.level.rubble.map(c => c.col + ',' + c.row + ':' + c.age).join(' ');`);
    return game;
  };
  const rejects = (label, gimmick, re) => {
    const game = roadFixture(mapRows('#'.repeat(16)), []).game;
    const msg = game.run(`(() => { LEVEL_DATA.intro.gimmicks = ${JSON.stringify([gimmick])}; try { loadLevel('intro'); return ''; } catch (e) { return e.message; } })()`);
    assert.ok(re.test(msg), label + ' (got "' + msg + '")');
  };

  // Metadata validation.
  rejects('a tremor needs a skin on the city theme', { id: 't', kind: 'tremor', rect: [96, 96, 64, 80], drops: tremor().drops }, /Unknown tremor skin/);
  rejects('no drops', tremor({ drops: [] }), /at least one drop/);
  rejects('bad drop kind', tremor({ drops: [{ kind: 'pebble', col: 7, row: 5, at: 0 }] }), /Invalid tremor drop/);
  rejects('fractional drop tick', tremor({ drops: [{ kind: 'rock', col: 7, row: 5, at: 1.5 }] }), /Invalid tremor drop/);
  rejects('stone wedged in solid terrain', tremor({ drops: [{ kind: 'rock', col: 7, row: 11, at: 0 }] }), /empty cell/);
  rejects('stone inside the boss arena', tremor({ drops: [{ kind: 'rock', col: 18, row: 5, at: 0 }] }), /arena/);
  rejects('zero-tick tell', tremor({ tell: 0 }), /tell/);
  const earthSkin = roadFixture(mapRows(GROUND_PIT), [{ id: 't', kind: 'tremor', rect: [96, 96, 64, 80], drops: tremor().drops }, { id: 'c', kind: 'collapse', rect: [96, 176, 32, 16] }, { id: 'r', kind: 'crusher', rect: [0, 32, 32, 144] }], [], { theme: 'earth' }).game;
  assert.equal(earthSkin.run('G.level.gimmicks.map(g => g.skin).join()'), 'rockfall,ledge,ram', 'the earth theme resolves tremor, collapse and crusher skins');

  // Trigger rules: only Nova, only in traversal, only inside the zone; enemies never trigger it.
  {
    const g = fixture([tremor()]);
    g.run('standOn(20, 176); sim(200);'); assert.equal(g.run('tr().phase'), 'armed', 'outside the zone it stays armed');
    g.run('G.ents.push(new Walker(120, 176)); sim(200);'); assert.equal(g.run('tr().phase'), 'armed', 'an enemy in the zone never triggers it');
    g.run('G.ents = []; standOn(120, 176); G.phase = "ready"; sim(5);'); assert.equal(g.run('tr().phase'), 'armed', 'not before traversal starts');
    g.run('G.phase = "play"; G.player.state = "dead"; sim(5);'); assert.equal(g.run('tr().phase'), 'armed', 'a dead Nova never triggers it');
    g.run('standOn(120, 176); G.player.x = 90; sim(1);'); assert.equal(g.run('tr().phase'), 'tell', 'Nova touching the zone edge starts the tell');
    assert.equal(g.run('G.shake >= 2'), true, 'the tell shakes the screen');
    g.run('sim(22);'); assert.equal(g.run('tr().t + ":" + stones().length'), '22:0', 'no stone before the tell ends');
    g.run('sim(1);'); assert.equal(g.run('tr().t + ":" + stones().length'), '23:0');
    g.run('sim(1);'); assert.equal(g.run('tr().t + ":" + stones().length + ":" + tr().phase'), '24:1:spent', 'the drop releases tell + at ticks after the trigger');
    assert.equal(g.run('tr().released.join()'), 'true');
    console.log('PASS world: tremor validation, only Nova in traversal triggers it, 24-tick tell, release at tell + at');
  }
  // A rock: falls like the Icicle, 3 damage to Nova, gone on landing; any shot breaks it; the record regrows and re-arms.
  {
    const g = fixture([tremor()]);
    g.run('standOn(120, 176); G.player.hp = G.player.maxhp; sim(25);');
    const y0 = g.run('stones()[0].y');
    g.run('sim(1);'); assert.ok(Math.abs(g.run('stones()[0].y') - y0 - 0.6) < 1e-9, 'falls 0.3 px/tick squared');
    g.run('sim(25);'); // it reaches Nova's head and shatters on her
    assert.equal(g.run('G.player.hp'), 22, 'a rock deals 3 (lands as 6)'); assert.equal(g.run('stones().length'), 0, 'and is destroyed');
    assert.equal(g.run('G.level.debris.length > 0'), true, 'it leaves chips');
    const f2 = fixture([tremor()]);
    f2.run('standOn(90, 176); sim(24 + 40);'); assert.equal(f2.run('stones().length + ":" + G.level.rubble.length + ":" + G.player.hp'), '0:0:28', 'a rock lands on the floor beside Nova and leaves nothing');
    f2.run('standOn(20, 176); sim(1);'); assert.equal(f2.run('tr().phase'), 'regrow', 'once everything has landed and Nova is outside, the stones regrow');
    f2.run('sim(89);'); assert.equal(f2.run('tr().phase + ":" + tr().regrowT'), 'regrow:89');
    f2.run('sim(1);'); assert.equal(f2.run('tr().phase + ":" + tr().released.join()'), 'armed:false', 'armed again after 90 ticks');
    f2.run('standOn(120, 176); sim(1);'); assert.equal(f2.run('tr().phase'), 'tell', 'and it fires again');
    // shots: any shot breaks a rock in flight
    const f3 = fixture([tremor()]);
    f3.run('standOn(90, 176); sim(24 + 6);');
    assert.equal(f3.run('(() => { const e = stones()[0], s = new PShot("pellet", cx(e), cy(e), 1); processShotTargets(s, s); return [e.dead, s.dead, s.deflected].join(); })()'), 'true,true,false', 'a pellet breaks a rock');
    const f4 = fixture([tremor()]);
    f4.run('standOn(90, 176); sim(24 + 6);');
    assert.equal(f4.run('(() => { const e = stones()[0], s = new PShot("fireball", cx(e), cy(e), 1); processShotTargets(s, s); return e.dead; })()'), true, 'a special shot breaks a rock');
    // the Helmet shatters it on contact
    const f5 = fixture([tremor()]);
    f5.run('G.progress.collectibles = ["armor-helmet"]; standOn(120, 176); G.player.hp = G.player.maxhp; sim(24 + 24);');
    assert.equal(f5.run('G.player.hp + ":" + stones().length'), '28:0', 'Ram Crest shatters a rock before it lands on Nova');
    console.log('PASS world: rock fall, 3 damage, shot and Helmet breaks, regrow over 90 ticks and re-arm');
  }
  // A boulder: pellets deflect, a charged Buster blast or Quake Driver shatters it; on landing it settles into rubble.
  {
    const boulder = (extra = {}) => tremor({ drops: [{ kind: 'boulder', col: 7, row: 5, at: 0 }], ...extra });
    const g = fixture([boulder()]);
    g.run('standOn(90, 176); sim(24 + 4);');
    const hit = (weapon, kind) => g.run(`(() => { const e = stones()[0]; if (!e) return 'none'; const s = new PShot('${kind}', cx(e), cy(e), 1); s.weapon = ${weapon}; processShotTargets(s, s); return [e.dead, s.deflected].join(); })()`);
    assert.equal(hit(0, 'pellet'), 'false,true', 'a pellet deflects'); assert.equal(hit(0, 'charge1'), 'false,true', 'a small charge deflects');
    assert.equal(hit(1, 'fireball'), 'false,true', 'a special shot deflects');
    assert.equal(hit(0, 'charge2'), 'true,false', 'a level-two charge shatters it');
    for (const [weapon, kind] of [[0, 'charge3'], [5, 'quakePod']]) {
      const f = fixture([boulder()]); f.run('standOn(90, 176); sim(24 + 4);');
      assert.equal(f.run(`(() => { const e = stones()[0], s = new PShot('${kind}', cx(e), cy(e), 1); s.weapon = ${weapon}; processShotTargets(s, s); return e.dead; })()`), true, kind + ' shatters a boulder');
    }
    const s = fixture([boulder()]);
    s.run('standOn(90, 176); sim(24 + 40);');
    assert.equal(s.run('rubble()'), '7,10:' + s.run('G.level.rubble[0].age'), 'a boulder settles into the empty cell it rests in');
    assert.equal(s.run('G.level.t[10 * G.level.w + 7]'), 12); assert.equal(s.run('T_RUBBLE'), 12);
    assert.equal(s.run('isSolidT(T_RUBBLE) && stones().length === 0'), true);
    // it is solid: Nova walks into it and stands on it
    s.run('standOn(95, 176);');
    assert.equal(s.run('(() => { const P = G.player; for (let i = 0; i < 40; i++) moveX(P, 1.5); return P.x + P.w; })()'), 112, 'rubble blocks a walker');
    s.run('standOn(120, 140); G.player.onGround = false; for (let i = 0; i < 20; i++) G.player.update();');
    assert.equal(s.run('G.player.y + 26 + ":" + G.player.onGround'), '160:true', 'and carries her at the cell top');
    // lifetime: 360 ticks, cracking over the last 60
    const age0 = s.run('G.level.rubble[0].age');
    s.run(`sim(${359 - age0});`); assert.equal(s.run('G.level.rubble.length + ":" + G.level.rubble[0].age'), '1:359');
    s.run('drawWorldMechanics(); sim(0);');
    s.run('sim(1);'); assert.equal(s.run('G.level.rubble.length + ":" + G.level.t[10 * G.level.w + 7]'), '0:0', 'crumbles to nothing at 360 ticks');
    // charged shots shatter rubble early like a cracked block; a pellet bounces
    const f = fixture([boulder()]); f.run('standOn(90, 176); sim(24 + 40);');
    const rhit = (weapon, kind) => f.run(`G.level.weaponImpact({weapon:${weapon},kind:'${kind}'}, {x:90,y:164,w:8,h:8}, {x:150,y:164,w:8,h:8})`);
    assert.equal(rhit(0, 'pellet'), 'deflect', 'a pellet bounces off rubble'); assert.equal(rhit(0, 'charge1'), 'deflect');
    assert.equal(f.run('G.level.rubble.length'), 1);
    assert.equal(rhit(0, 'charge2'), 'stop', 'a charged blast stops on it and shatters it'); assert.equal(f.run('G.level.rubble.length + ":" + G.level.t[10 * G.level.w + 7]'), '0:0');
    const q = fixture([boulder()]); q.run('standOn(90, 176); sim(24 + 40);');
    assert.equal(q.run(`G.level.weaponImpact({weapon:5,kind:'quakePod'}, {x:90,y:164,w:8,h:8}, {x:150,y:164,w:8,h:8})`), 'stop', 'Quake Driver shatters rubble');
    console.log('PASS world: boulder deflects pellets, shatters to charge2/Quake, settles into solid T_RUBBLE, 360-tick lifetime, early shatter');
  }
  // Rubble never forms over an actor; a boulder landing on one shatters instead.
  {
    const g = fixture([tremor({ drops: [{ kind: 'boulder', col: 7, row: 5, at: 0 }] })]);
    g.run('standOn(90, 176);');
    assert.equal(g.run('settleBoulder(G.level, 7, 10, "t")'), true, 'an empty cell with nobody in it accepts rubble');
    g.run('G.level.t[10 * G.level.w + 7] = 0; G.level.rubble = [];');
    g.run('standOn(120, 176);'); assert.equal(g.run('settleBoulder(G.level, 7, 10, "t")'), false, 'never over Nova');
    g.run('standOn(90, 176); G.ents.push(new Walker(120, 176));'); assert.equal(g.run('settleBoulder(G.level, 7, 10, "t")'), false, 'never over an enemy');
    assert.equal(g.run('G.level.rubble.length + ":" + G.level.t[10 * G.level.w + 7]'), '0:0');
    const f = fixture([tremor({ drops: [{ kind: 'boulder', col: 7, row: 5, at: 0 }] })]);
    f.run('standOn(120, 176); G.player.hp = G.player.maxhp; sim(24 + 40);');
    assert.equal(f.run('G.player.hp + ":" + G.level.rubble.length + ":" + stones().length'), '22:0:0', 'a boulder landing on Nova hurts for 3 (lands as 6) and shatters');
    const e = fixture([tremor({ drops: [{ kind: 'boulder', col: 7, row: 5, at: 0 }] })]);
    e.run('standOn(90, 176); const w = new Walker(120, 176); w.think = function () { this.physics(); }; G.ents.push(w); sim(24 + 40);');
    assert.equal(e.run('G.level.rubble.length + ":" + G.ents.filter(x => x.enemy && !x.faller && !x.dead).length'), '0:0', 'a boulder landing on a Walker (3 HP) kills it and leaves no rubble');
    console.log('PASS world: rubble never forms on Nova or an enemy; a boulder landing on one shatters and hurts for 3');
  }
  // Stacking, the offscreen/retry/crumble resets and re-arm.
  {
    const two = tremor({ drops: [{ kind: 'boulder', col: 7, row: 5, at: 0 }, { kind: 'boulder', col: 7, row: 5, at: 30 }, { kind: 'boulder', col: 7, row: 4, at: 60 }] });
    const g = fixture([two]);
    g.run('standOn(90, 176); sim(24 + 60 + 30);');
    assert.equal(g.run('G.level.rubble.map(c => c.col + "," + c.row).join(" ")'), '7,10 7,9 7,8', 'later boulders of one column settle on top of the earlier rubble');
    g.run('resetWorldClock();'); assert.equal(g.run('G.level.rubble.length + ":" + G.level.t[10 * G.level.w + 7] + ":" + tr().phase + ":" + tr().released.join()'), '0:0:armed:false,false,false', 'retry clears rubble and re-arms');
    g.run('standOn(90, 176); sim(24 + 60 + 30);'); assert.equal(g.run('G.level.rubble.length'), 3);
    g.run('spawnPlayer(false);'); assert.equal(g.run('G.level.rubble.length + ":" + tr().phase + ":" + G.ents.filter(e => e.faller).length'), '0:armed:0', 'checkpoint respawn clears rubble, stones and re-arms');
    g.run('standOn(90, 176); sim(24 + 10);'); assert.equal(g.run('stones().length'), 1);
    g.run('G.player.x = 2000; G.camx = 2000 - 120; sim(1);');
    assert.equal(g.run('tr().phase + ":" + G.ents.filter(e => e.faller && !e.dead).length + ":" + G.level.rubble.length'), 'armed:0:0', 'the zone leaving the screen resets the record');
    // crumble then re-arm: after the rubble is gone and Nova is outside, the stones regrow and the record re-arms
    const h = fixture([tremor({ drops: [{ kind: 'boulder', col: 7, row: 5, at: 0 }] })]);
    h.run('standOn(90, 176); sim(24 + 40);'); assert.equal(h.run('G.level.rubble.length'), 1);
    h.run('standOn(20, 176); sim(100);'); assert.equal(h.run('tr().phase + ":" + G.level.rubble.length'), 'spent:1', 'rubble keeps the record spent while it stands');
    h.run('sim(300);'); assert.equal(h.run('G.level.rubble.length'), 0);
    h.run('sim(1);'); assert.equal(h.run('tr().phase'), 'regrow'); h.run('sim(90);'); assert.equal(h.run('tr().phase'), 'armed');
    // freezes with the world clock
    h.run('standOn(120, 176); sim(3); G.state = "pause";'); const t1 = h.run('tr().t');
    h.run('sim(50);'); assert.equal(h.run('tr().t'), t1, 'pause freezes the tremor');
    console.log('PASS world: stacking, retry/respawn/offscreen resets, crumble then regrow and re-arm, pause freeze');
  }
  // Earth skins: sounds and draw smoke.
  {
    const g = fixture([tremor({ drops: [{ kind: 'rock', col: 7, row: 5, at: 0 }, { kind: 'boulder', col: 9, row: 5, at: 4 }] }), { id: 'r', kind: 'crusher', skin: 'ram', rect: [0, 32, 32, 144] }]);
    g.run(sfxSpy);
    g.run('standOn(90, 176); sim(24 + 60);');
    const sfx = g.run('sfx.join()');
    for (const name of ['rumble', 'rockhit', 'settle']) assert.ok(sfx.includes(name), name + ' sound plays');
    g.run('standOn(120, 176); G.camx = 0; G.camy = 0; for (const age of [60, 90, 104, 106, 114, 150, 200]) { G.level.playAge = age; for (const gm of G.level.gimmicks) gm.state = worldGimmickState(gm, age); spawnWorldPlatforms(); drawWorldMechanics(); for (const e of G.ents) if (e.draw) e.draw(); }');
    g.run('tr().phase = "tell"; tr().t = 10; drawWorldMechanics(); tr().phase = "regrow"; tr().regrowT = 40; drawWorldMechanics(); G.level.rubble.push({ col: 3, row: 10, age: 345, id: "t" }); drawWorldMechanics();');
    assert.equal(g.run('worldStoneSprite("rock").w + "," + worldStoneSprite("boulder").w + "," + worldRamHeadSprite(32, 0).h'), '12,16,20', 'stone and ram head sprite sizes match their collision boxes');
    const l = fixture([{ id: 'c', kind: 'collapse', skin: 'ledge', rect: [96, 176, 32, 16], shake: 30 }], mapRows(GROUND_PIT));
    l.run(sfxSpy + 'standOn(90, 176); clock(31);');
    assert.ok(l.run('sfx.join()').includes('ledgefall'), 'a ledge falls with its own crumble sound');
    assert.equal(l.run('G.level.debris.some(d => d.kind === "rock")'), true, 'ledges drop rock debris');
    l.run('drawWorldMechanics(); G.level.gimmicks[0].phase = "shake"; drawWorldMechanics();');
    console.log('PASS world: earth skins resolve, rumble/rockhit/settle/ledgefall sounds, rock debris, draw smoke');
  }
}

// ---- Tidal Aqueduct mechanics: the physics zone (water), the jet material and the water skins (fixtures on the 14-row intro map) ----
// Water zone [0,64,256,112] covers rows 4-10 over the flat floor (row 11, y176): the surface is y64 and the floor is 112 px below it.
{
  const water = (extra = {}) => ({ id: 'w', kind: 'physics', skin: 'water', rect: [0, 64, 256, 112], ...extra });
  const wet = (gimmicks = [water()], rows = mapRows('#'.repeat(16)), mats = []) => roadFixture(rows, gimmicks, mats, { theme: 'water' }).game;
  const rejects = (label, gimmicks, re, mats = [], theme = 'water') => {
    const game = roadFixture(mapRows('#'.repeat(16)), []).game;
    const msg = game.run(`(() => { LEVEL_DATA.intro.theme = ${JSON.stringify(theme)}; LEVEL_DATA.intro.gimmicks = ${JSON.stringify(gimmicks)}; LEVEL_DATA.intro.materials = ${JSON.stringify(mats)}; try { loadLevel('intro'); return ''; } catch (e) { return e.message; } })()`);
    assert.ok(re.test(msg), label + ' (got "' + msg + '")');
  };

  // Validation and skins.
  rejects('a physics zone needs a skin its theme knows', [{ id: 'w', kind: 'physics', rect: [0, 64, 256, 112] }], /Unknown physics skin/, [], 'city');
  rejects('a physics zone rejects another kind\'s skin', [water({ skin: 'steam' })], /Unknown physics skin/);
  rejects('a physics zone needs a rectangle', [{ id: 'w', kind: 'physics', skin: 'water' }], /Invalid gimmick rectangle/);
  rejects('a physics zone cannot reach into the arena', [water({ rect: [0, 64, 400, 112] })], /Invalid gimmick rectangle/);
  rejects('current is a force skin only', [{ id: 'c', kind: 'crusher', skin: 'current', rect: [0, 32, 32, 144] }], /Unknown crusher skin/);
  {
    const g = wet([water(), { id: 'g', kind: 'force', dir: [0, -1], rect: [0, 100, 32, 76], always: true }, { id: 'c', kind: 'force', skin: 'current', dir: [1, 0], rect: [64, 100, 32, 76], always: true },
      { id: 's', kind: 'crusher', rect: [96, 32, 32, 144] }, { id: 'r', kind: 'platform', centerX0: 160, centerX1: 200, topY0: 120, topY1: 120, width: 32, height: 8 }]);
    assert.equal(g.run('G.level.gimmicks.map(m => m.skin).join()'), 'water,geyser,current,sluice,', 'the water theme resolves water, geyser and sluice by default, current on request; a platform has no skin record');
    assert.equal(g.run('G.level.gimmicks[0].state + ":" + worldGimmickState(G.level.gimmicks[0], 0) + ":" + worldGimmickState(G.level.gimmicks[0], 5000)'), 'active:active:active', 'water is always on, even through the grace');
    assert.equal(g.run('worldPlatformSkin(G.level.gimmicks[4])'), 'raft');
  }

  // Which positions are in the water: Nova's centre point (x + 7, y + 13), half-open rect.
  {
    const g = wet();
    const at = (x, y) => g.run(`worldWater({ x: ${x}, y: ${y}, w: 14, h: 26 })`);
    assert.equal(at(100, 51), true, 'centre exactly on the surface line (y64) is inside');
    assert.equal(at(100, 50.99), false, 'a hair above is out');
    assert.equal(at(100, 150), true); assert.equal(at(100, 163), false, 'centre below the zone bottom (y176) is out');
    assert.equal(at(-7, 100), true, 'left edge'); assert.equal(at(249, 100), false, 'centre at x256 is outside the half-open rect');
    assert.equal(g.run('worldWater({ x: 100, y: 38, w: 14, h: 26 }) + ":" + worldWater({ x: 100, y: 63, w: 14, h: 26 })'), 'false:true', 'feet in the water do not count: only the centre does');
    pass('physics zone validation, skins, always-on state and the centre-point rule');
  }

  // Movement numbers through the real player: scaled gravity 0.15, fall cap 2.5, walk 1.125, dash 2.625; unchanged outside.
  {
    const g = wet(), dryGame = wet([]);
    for (const game of [g, dryGame]) game.run('window.setNova = (x, top) => { standOn(x, top + 26); const P = G.player; P.onGround = false; P.vy = 0; P.wet = undefined; }; window.fall = (top, n) => { setNova(100, top); let m = 0; for (let i = 0; i < n; i++) { G.player.update(); m = Math.max(m, G.player.vy); } return m; };');
    g.run('setNova(100, 70); G.player.update();');
    assert.equal(g.run('G.player.vy'), 0.15, 'gravity scale 0.6 inside water (0.25 -> 0.15)');
    assert.equal(g.run('fall(70, 60)'), 2.5, 'the fall is capped at 2.5 px/tick');
    dryGame.run('setNova(100, 70); G.player.update();');
    assert.equal(dryGame.run('G.player.vy'), 0.25, 'normal gravity without water');
    assert.equal(dryGame.run('fall(0, 60)'), 5.5, 'the dry fall cap stays 5.5');
    // a splash fixture is covered below; walking speed now
    const walk = (buttons, wetNow) => {
      const s = roadFixture(mapRows('#'.repeat(16)), wetNow ? [water()] : [], [], { theme: 'water' });
      advance(s, [], 180);
      s.game.run('standOn(60, 176);');
      const x0 = s.game.run('G.player.x'); advance(s, buttons, 1);
      return Math.round((s.game.run('G.player.x') - x0) * 1000) / 1000;
    };
    assert.equal(walk(['right'], false), 1.5, 'walk 1.5 dry'); assert.equal(walk(['right'], true), 1.125, 'walk 1.5 x 0.75 in water');
    assert.equal(walk(['right', 'dash'], false), 3.5, 'dash 3.5 dry'); assert.equal(walk(['right', 'dash'], true), 2.625, 'dash 3.5 x 0.75 in water');
    pass('water gravity 0.15, fall cap 2.5, walk 1.125 and dash 2.625; dry values unchanged');
  }

  // Jump and wall-kick numbers are unchanged in strength: a full jump from the water floor rises 87.5 px, a hop 9 px, and the
  // jump-release cut still caps upward speed at 1.2. Nothing else (enemies, shots, items) feels the water.
  {
    const s = roadFixture(mapRows('#'.repeat(16)), [water()], [], { theme: 'water' });
    advance(s, [], 180);
    s.game.run('standOn(60, 176);');
    let min = 176; for (let i = 0; i < 100; i++) { advance(s, ['jump'], 1); min = Math.min(min, s.game.run('G.player.y + G.player.h')); }
    assert.ok(Math.abs(176 - min - 87.55) < 0.1, 'full-hold jump rises about 87.5 px under 112 px of water: ' + (176 - min));
    s.game.run('standOn(60, 176);'); advance(s, [], 3);
    min = 176; advance(s, ['jump'], 1); for (let i = 0; i < 60; i++) { advance(s, [], 1); min = Math.min(min, s.game.run('G.player.y + G.player.h')); }
    assert.ok(176 - min > 8 && 176 - min < 11, 'a tap hop rises about 9 px: ' + (176 - min));
    // enemies, items and shots ignore the water
    const g = wet();
    g.run('G.ents = []; const w = new Walker(120, 20); G.ents.push(w); window.w = w; G.player.state = "dead"; for (let i = 0; i < 20; i++) w.update();');
    const dry = wet([]); dry.run('G.ents = []; const w = new Walker(120, 20); G.ents.push(w); window.w = w; G.player.state = "dead"; for (let i = 0; i < 20; i++) w.update();');
    assert.equal(g.run('w.y + ":" + w.vy'), dry.run('w.y + ":" + w.vy'), 'a Walker falls identically inside and outside the water');
    g.run('window.sh = new PShot("pellet", 100, 100, 1); const x0 = sh.x; sh.update(); window.dx = sh.x - x0;');
    assert.equal(g.run('dx'), 6, 'a Buster pellet flies 6 px/tick in water');
    pass('jump 87.5 px / hop 9 px unchanged in force, enemies and shots unaffected');
  }

  // Splash: entering or leaving makes droplets and a sound, never on spawn, and at most once per 10 ticks.
  {
    const g = wet();
    g.run(sfxSpy + 'standOn(100, 60); G.player.onGround = false; G.player.wet = undefined; G.player.update();');
    assert.equal(g.run('sfx.join()'), '', 'a spawn in water makes no splash');
    g.run('G.player.y = 0; G.player.vy = 0; G.player.wet = false; G.player.update(); G.player.y = 60; G.player.update();');
    assert.ok(g.run('sfx.join()').includes('splash'), 'entering the water splashes');
    assert.equal(g.run('G.level.debris.some(d => d.kind === "splash")'), true, 'with droplets');
    g.run('sfx.length = 0; G.player.y = 0; G.player.update();');
    assert.equal(g.run('sfx.join()'), '', 'leaving again within 10 ticks is quiet');
    g.run('G.t += 11; G.player.y = 0; G.player.wet = true; G.player.update();');
    assert.ok(g.run('sfx.join()').includes('splashout'), 'leaving the water splashes out');
    g.run('G.camx = 0; G.camy = 0; drawWorldWater(); drawWorldMechanics();');
    pass('splash on entry and exit, nothing on spawn, 10-tick gap, water overlay draw smoke');
  }

  // The overlay never hides a urchin grate: spike cells inside a zone are drawn again on top of the tint.
  {
    const rows = mapRows('#'.repeat(16), { 10: '..@...^.........' });
    const g = wet([water()], rows);
    g.run('window.calls = []; const di = ctx.drawImage; ctx.drawImage = (...a) => { calls.push(a); }; G.camx = 0; G.camy = 0; drawWorldWater(); ctx.drawImage = di;');
    assert.equal(g.run('calls.some(a => a[0] === G.level.th.tiles.spike && a[1] === 96 && a[2] === 160)'), true, 'the spike at (6,10) is redrawn over the water');
    pass('water overlay redraws grates over the tint');
  }

  // Skin sounds: sluice chain on the tell, slam on the hold; geyser hiss on the warning, roar when active; raft creak when it sets off.
  {
    const g = wet([{ id: 's', kind: 'crusher', rect: [96, 48, 32, 128] }, { id: 'g', kind: 'force', dir: [0, -1], rect: [0, 100, 32, 76] },
      { id: 'r', kind: 'platform', skin: 'raft', centerX0: 160, centerX1: 200, topY0: 120, topY1: 120, width: 32, height: 8, dwellTicks: 20, travelTicks: 30 }]);
    g.run(sfxSpy + 'standOn(200, 176); G.camx = 0; spawnWorldPlatforms(); for (let a = 59; a < 60 + 220; a++) { G.level.playAge = a; for (const m of G.level.gimmicks) m.state = worldGimmickState(m, a); updateWorldActors(); }');
    const sfx = g.run('sfx.join()');
    for (const name of ['chain', 'slam', 'geyserhiss', 'steam', 'creak']) assert.ok(sfx.includes(name), name + ' plays: ' + sfx);
    g.run('G.level.playAge = 100; drawWorldMechanics(); for (const e of G.ents) if (e.draw) e.draw();');
    pass('sluice chain and slam, geyser hiss and roar, raft creak, skin draw smoke');
  }

  // The water jet: validation, nonsolid while it runs, Cryo Shield freezes the whole column, 240 ticks of ice with a 60-tick flash,
  // never over Nova, thaws on retry, pauses with the clock.
  {
    const jet = (extra = {}) => ({ id: 'j', kind: 'jet', rect: [8, 4, 1, 7], ...extra });
    const rows = mapRows('#'.repeat(16));
    rejects('a jet must sit on empty cells', [], /overlaps static map/, [jet({ rect: [8, 8, 1, 4] })]);
    rejects('a jet cannot share cells with another record', [], /overlaps another record/, [{ id: 'c', kind: 'cracked', rect: [8, 8, 1, 2] }, jet()]);
    rejects('a jet rectangle uses tile integers', [], /tile integers/, [jet({ rect: [8, 4.5, 1, 4] })]);
    rejects('a jet cannot reach the arena', [], /arena/, [jet({ rect: [20, 4, 1, 7] })]);
    const g = wet([], rows, [jet()]);
    const frozen = () => g.run('G.level.materials[0].frozenAt !== undefined');
    const tile = () => g.run('[4, 7, 10].map(r => tileAt2(G.level, 8, r)).join()');
    const orb = (x, y = 100, weapon = 'ice') => g.run(`(() => { const s = new PShot(${JSON.stringify(weapon)}, ${x}, ${y}, 1); return G.level.weaponImpact(s, { x: s.x, y: s.y, w: s.w, h: s.h }, { x: s.x + 2, y: s.y, w: s.w, h: s.h }); })()`);
    assert.equal(tile(), '0,0,0', 'a running jet is nonsolid');
    assert.equal(g.run('G.level.materials[0].shattered'), false);
    for (const kind of ['pellet', 'charge1', 'charge2', 'charge3', 'fireball', 'spark', 'gale', 'quakePod', 'tidal', 'hive']) {
      assert.equal(orb(130, 100, kind), 'none', kind + ' flies through a running jet'); assert.equal(frozen(), false, kind + ' does not freeze it');
    }
    // Nova inside the column: the orb fizzles; beside it: the whole column freezes at once.
    g.run('standOn(136, 176);');
    assert.equal(orb(133), 'none'); assert.equal(frozen(), false, 'no freeze while Nova overlaps the column'); assert.equal(g.run('G.level.debris.some(d => d.kind === "ice")'), true, 'the orb only fizzles with frost chips');
    g.run('standOn(100, 176); G.level.debris = []; ' + sfxSpy);
    assert.equal(orb(133), 'none'); assert.equal(frozen(), true, 'a Cryo orb touching the column freezes it'); assert.equal(tile(), '13,13,13', 'every cell turns solid ice'); assert.ok(g.run('sfx.join()').includes('jetfreeze'));
    assert.equal(g.run('[4, 5, 6, 7, 8, 9, 10].every(r => isSolidT(tileAt2(G.level, 8, r)))'), true);
    assert.equal(g.run('solidAt(8 * 16 + 4, 5 * 16 + 4)'), true, 'solid for wall probes: Nova can kick off it');
    assert.equal(orb(133, 100, 'pellet'), 'deflect', 'other shots chip on the ice'); assert.equal(orb(133), 'none', 'orbs pass through it');
    // 240 ticks of ice, flash for the last 60, then it melts back into a jet
    const at = n => { g.run(`G.level.playAge = G.level.materials[0].frozenAt + ${n}; stepJets(G.level);`); return [frozen(), g.run('jetIceAge(G.level, G.level.materials[0])')]; };
    assert.deepEqual(at(179), [true, 179]); assert.deepEqual(at(239), [true, 239]);
    assert.equal(tile(), '13,13,13', 'still solid on tick 239');
    assert.equal(at(240)[0], false, 'melted on tick 240'); assert.equal(tile(), '0,0,0', 'its cells are empty again');
    g.run('standOn(100, 176); G.camx = 0; G.camy = 0; G.level.materials[0].frozenAt = G.level.playAge - 10; drawWorldMechanics(); G.level.materials[0].frozenAt = G.level.playAge - 200; drawWorldMechanics(); G.level.materials[0].frozenAt = G.level.playAge - 230; for (let i = 0; i < 6; i++) { G.t++; drawWorldMechanics(); } G.level.materials[0].frozenAt = undefined; drawWorldMechanics();');
    // an enemy in the column also refuses the freeze; a refrozen jet can freeze again after it melts
    g.run('G.ents = [new Walker(136, 176)]; standOn(100, 176);'); assert.equal(orb(133), 'none'); assert.equal(frozen(), false, 'an enemy in the column also stops the freeze');
    g.run('G.ents = [];'); orb(133); assert.equal(frozen(), true, 'it freezes again once the column is clear');
    // retry thaws silently, pause freezes the ice timer, a fresh load starts liquid
    g.run('G.level.playAge = 50; G.level.materials[0].frozenAt = 10; resetWorldClock();');
    assert.equal(frozen(), false, 'retry thaws the jet'); assert.equal(tile(), '0,0,0');
    orb(133); g.run('G.level.playAge = 20; G.level.materials[0].frozenAt = 20; G.state = "pause"; for (let i = 0; i < 400; i++) advanceWorldClock(G.player);');
    assert.equal(frozen(), true, 'the ice does not age while paused');
    g.run('G.state = "play"; G.phase = "play"; G.player.state = "normal"; for (let i = 0; i < 239; i++) advanceWorldClock(G.player);'); assert.equal(frozen(), true);
    g.run('advanceWorldClock(G.player);'); assert.equal(frozen(), false, 'the ice ages only with living traversal');
    g.run('G.level.materials[0].frozenAt = 5; setTileRect(G.level, G.level.materials[0].rect, T_FROZEN); startStage("intro");');
    assert.equal(g.run('G.level.materials[0].frozenAt'), undefined, 'a fresh load starts liquid');
    pass('jet validation, liquid pass-through, Cryo freeze, no freeze over Nova or an enemy, 240 ticks with a 60-tick flash, retry thaw, pause');
  }
}

// ---- Jackpot Orbit mechanics: the gravity well (physics skin wheel), the low-gravity bay (physics skin lowgrav) and the card, bulb and
// bumper skins (fixtures on the 14-row intro map: the floor is row 11, y176, and Nova's centre stands 13 px above it) ----
// A floor wheel's hub sits on the floor line; its circle of pull reaches into the air above it. The numbers are checked as behaviour: the
// pull toward the hub, the lift and fall caps, the force-zone clock, retry, and what a low-gravity bay does to jump and fall.
{
  const wheel = (extra = {}) => ({ id: 'wh', kind: 'physics', skin: 'wheel', hub: [128, 176], r: 56, pull: 1, grav: 0.2, ...extra });
  const lowgrav = (extra = {}) => ({ id: 'lg', kind: 'physics', skin: 'lowgrav', rect: [0, 16, 256, 160], gravity: 0.5, maxFall: 3, ...extra });
  const water = (extra = {}) => ({ id: 'w', kind: 'physics', skin: 'water', rect: [0, 16, 256, 160], ...extra });
  const world = (gimmicks, rows = mapRows('#'.repeat(16)), def = {}) => roadFixture(rows, gimmicks, [], def).game;
  const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-9, label + ': ' + a + ' vs ' + b);
  const rejects = (label, gimmicks, re, theme = 'city') => {
    const game = roadFixture(mapRows('#'.repeat(16)), []).game;
    const msg = game.run(`(() => { LEVEL_DATA.intro.theme = ${JSON.stringify(theme)}; LEVEL_DATA.intro.gimmicks = ${JSON.stringify(gimmicks)}; try { loadLevel('intro'); return ''; } catch (e) { return e.message; } })()`);
    assert.ok(re.test(msg), label + ' (got "' + msg + '")');
  };
  const cards = (extra = {}) => ({ id: 'cd', kind: 'pulse', skin: 'card', period: 120, cells: [{ rect: [5, 5, 1, 1], windows: [[0, 80]] }, { rect: [6, 5, 1, 1], windows: [[0, 80]] }], ...extra });
  const bulbs = (extra = {}) => ({ id: 'bb', kind: 'pulse', skin: 'bulb', period: 180, cells: [{ rect: [9, 5, 1, 1], windows: [[40, 140]] }, { rect: [10, 5, 1, 1], windows: [[40, 140]] }], ...extra });
  const bumper = (skin = 'bumper') => ({ id: 'bm', kind: 'bounce', skin, rect: [96, 176, 32, 16] });
  const POCKET = { 11: '######...#######', 12: '######^^^#######' }; // a 3-wide pocket (cols 6-8, x96..144): 16 px of air over spikes

  // Skin registry: the explicit-only physics skins, the pulse and bounce defaults of the gravity theme, and that unknown skins stay rejected.
  {
    const g = world([]);
    const skin = (kind, name, theme) => g.run(`worldSkin(${JSON.stringify({ kind, skin: name })}, ${JSON.stringify(theme)})`);
    assert.equal(skin('physics', 'wheel', 'city'), 'wheel', 'a record may name wheel on any theme');
    assert.equal(skin('physics', 'lowgrav', 'city'), 'lowgrav');
    assert.equal(skin('physics', undefined, 'gravity'), undefined, 'no theme defaults to a wheel or a low-gravity bay: the record names them');
    assert.equal(skin('physics', undefined, 'water'), 'water', 'the water theme still defaults to water');
    assert.equal(skin('physics', 'bogus', 'gravity'), undefined, 'an unknown physics skin is rejected');
    assert.equal(skin('pulse', undefined, 'gravity'), 'card', 'the gravity theme defaults pulse blocks to cards');
    assert.equal(skin('pulse', 'bulb', 'gravity'), 'bulb', 'a record may name bulb');
    assert.equal(skin('pulse', 'energy', 'elec'), 'energy', "Storm Reactor's named skin still resolves");
    assert.equal(skin('pulse', undefined, 'elec'), undefined, 'a pulse record on another theme keeps no skin');
    assert.equal(skin('pulse', 'bogus', 'gravity'), undefined, 'an unknown pulse skin is rejected');
    assert.equal(skin('bounce', undefined, 'gravity'), 'bumper', 'the gravity theme defaults bounce pads to bumpers');
    assert.equal(skin('bounce', 'bumper', 'city'), 'bumper');
    assert.equal(skin('bounce', undefined, 'wind'), 'vent', 'existing bounce defaults are unchanged');
    const loaded = world([wheel(), lowgrav(), cards(), bulbs(), bumper(), { id: 'plain', kind: 'pulse', period: 120, cells: [{ rect: [12, 5, 1, 1], windows: [[0, 80]] }] }]);
    assert.equal(loaded.run('G.level.gimmicks.map(m => m.skin).join()'), 'wheel,lowgrav,card,bulb,bumper,', 'records load with their skins; a pulse record without one keeps none');
    assert.equal(loaded.run('G.level.gimmicks[0].hub !== LEVEL_DATA.intro.gimmicks[0].hub && G.level.gimmicks[0].hub.join() === "128,176"'), true, 'the installed hub is a copy');
  }

  // Validation.
  rejects('a wheel needs a hub', [{ id: 'w', kind: 'physics', skin: 'wheel', r: 56 }], /Invalid wheel hub/);
  rejects('a wheel hub is two finite numbers', [wheel({ hub: [128] })], /Invalid wheel hub/);
  rejects('a wheel hub lies inside the map', [wheel({ hub: [128, 9999] })], /Invalid wheel hub/);
  rejects('a wheel takes no rectangle', [wheel({ rect: [0, 0, 16, 16] })], /not a rectangle/);
  rejects('a wheel needs a positive radius', [wheel({ r: 0 })], /Invalid wheel radius/);
  rejects('a wheel needs a radius', [{ id: 'w', kind: 'physics', skin: 'wheel', hub: [128, 176] }], /Invalid wheel radius/);
  rejects('the circle of pull cannot reach the boss arena', [wheel({ hub: [200, 100], r: 112 })], /Invalid wheel radius/);
  rejects('pull is a non-negative number', [wheel({ pull: -1 })], /Invalid wheel pull/);
  rejects('grav is a number', [wheel({ grav: 'x' })], /Invalid wheel grav/);
  rejects('always is a boolean', [wheel({ always: 1 })], /Invalid wheel always/);
  rejects('a wheel delay is a non-negative integer', [wheel({ delay: -1 })], /Invalid gimmick delay/);
  rejects('a low-gravity bay needs a rectangle', [{ id: 'l', kind: 'physics', skin: 'lowgrav' }], /Invalid gimmick rectangle/);
  rejects('per-record gravity is non-negative', [lowgrav({ gravity: -1 })], /Invalid physics gravity/);
  rejects('per-record maxFall is positive', [lowgrav({ maxFall: 0 })], /Invalid physics maxFall/);
  rejects('per-record drag is positive', [water({ drag: 0 })], /Invalid physics drag/);
  rejects('a pulse record rejects an unknown skin', [cards({ skin: 'neon' })], /Unknown pulse skin/);
  rejects('a bounce record rejects an unknown skin', [bumper('trampoline')], /Unknown bounce skin/);

  // Timing: a wheel runs the force-zone clock (grace, warning, active, off) with the record's delay; `always` is on from the first tick;
  // water and the low-gravity bay are always on, even through the grace. Retry restarts the timed wheel in the grace.
  {
    const g = world([wheel(), wheel({ id: 'late', delay: 30 }), wheel({ id: 'on', always: true }), lowgrav(), water({ id: 'w2', rect: [0, 16, 16, 16] })]);
    const seq = (i, ages) => ages.map(a => g.run(`worldGimmickState(G.level.gimmicks[${i}], ${a})`)).join();
    assert.equal(seq(0, [0, 59, 60, 104, 105, 179, 180, 239, 240, 284, 285]), 'grace,grace,warning,warning,active,active,off,off,warning,warning,active', 'warning, active, off after the grace, repeating');
    assert.equal(seq(1, [89, 90, 134, 135, 209, 210]), 'grace,warning,warning,active,active,off', 'delay shifts the whole cycle');
    assert.equal(seq(2, [0, 61, 100, 5000]), 'active,active,active,active', 'an always wheel is on from the first tick');
    assert.equal(seq(3, [0, 100]), 'active,active', 'the low-gravity bay is on through the grace');
    assert.equal(seq(4, [0, 100]), 'active,active', 'water is unchanged');
    assert.equal(g.run('(() => { const force = { kind: "force", dir: [0, -1], delay: 0 }, w = G.level.gimmicks[0]; for (let a = 0; a < 500; a++) if (worldGimmickState(w, a) !== worldGimmickState(force, a)) return a; return -1; })()'), -1, 'the wheel follows the force-zone clock on every tick');
    assert.equal(g.run('G.level.gimmicks.map(m => m.state).join()'), 'grace,grace,active,active,active', 'a timed wheel installs in the grace; always, lowgrav and water start on');
    g.run('standOn(40, 176); clock(130);');
    assert.equal(g.run('G.level.gimmicks.map(m => m.state).join()'), 'active,warning,active,active,active', 'the clock advances the states (the delayed wheel is 30 ticks behind)');
    g.run('for (const m of G.level.gimmicks) m.lastState = "x"; resetWorldClock();');
    assert.equal(g.run('G.level.playAge + ":" + G.level.gimmicks.map(m => m.state).join() + ":" + G.level.gimmicks.map(m => m.lastState).join()'), '0:grace,grace,active,active,active:,,,,', 'retry resets the world clock, and the wheels restart in the grace');
    pass('wheel and low-gravity skins resolve, validation, force-zone clock, delay, always-on, retry reset');
  }

  // The pull: toward the hub, after her own move, through ordinary collision, only inside r, only while active, ignored by air dash.
  {
    const g = world([wheel({ always: true })]);
    const pull = (x, feet = 176) => g.run(`(() => { standOn(${x}, ${feet}); const P = G.player, x0 = P.x; applyWorldForces(P); return P.x - x0; })()`);
    near(pull(80), 41 / Math.hypot(41, 13), 'left of the hub she is shifted pull * dx / d toward it');
    near(pull(160), -39 / Math.hypot(39, 13), 'right of the hub the pull points left');
    assert.equal(pull(121), 0, 'straight above the hub there is no sideways pull');
    assert.equal(pull(20), 0, 'outside the circle of pull nothing happens');
    near(world([wheel({ always: true, pull: undefined, grav: undefined })]).run('(() => { standOn(80, 176); const P = G.player, x0 = P.x; applyWorldForces(P); return P.x - x0; })()'), 41 / Math.hypot(41, 13), 'pull defaults to 1 px/tick');
    assert.equal(world([wheel({ always: true, hub: [0, 176] })]).run('(() => { standOn(0, 176); const P = G.player; applyWorldForces(P); return P.x; })()'), 0, 'the pull goes through ordinary collision: she is not pulled through a wall');
    // vertical part, on one fixture whose wheel record is rewritten per call
    const set = extra => g.run(`Object.assign(G.level.gimmicks[0], ${JSON.stringify({ hub: [128, 176], r: 56, pull: 1, grav: 0.2, ...extra })});`);
    const air = (cx, cy, vy0 = 0, extra = {}) => { set(extra); return g.run(`(() => { standOn(${cx - 7}, ${cy + 13}); const P = G.player; P.onGround = false; P.vy = ${vy0}; applyWorldForces(P); return P.vy; })()`); };
    near(air(128, 140), 0.2, 'grav * dy / d is added to her vertical speed toward the hub');
    near(air(100, 140), 0.2 * 36 / Math.hypot(28, 36), 'the vertical part follows the direction to the hub');
    near(air(128, 140, 5.45), 5.5, 'the downward part stops at her fall cap');
    near(air(128, 140, 5.5), 5.5, 'and never pushes past it');
    const ceil = { hub: [128, 100], grav: 0.6, r: 112 };
    near(air(128, 130, 0, ceil), -0.6, 'the upward part lifts');
    near(air(128, 130, -2.7, ceil), -2.8, 'the lift stops at the force-zone rise cap');
    near(air(128, 130, -3, ceil), -3, 'a faster rise is left alone');
    // a step never carries her past the hub; at the hub itself nothing happens (and no NaN)
    set({ hub: [128, 100] });
    near(g.run('(() => { standOn(121.5, 113); const P = G.player; P.onGround = false; applyWorldForces(P); return P.x; })()'), 121, 'within one step of the hub she lands on it, not past it');
    assert.equal(g.run('(() => { standOn(121, 113); const P = G.player; P.onGround = false; applyWorldForces(P); return P.x + ":" + P.vy; })()'), '121:0', 'at the hub she is untouched');
    set({});
    // air dash ignores it, like a force zone; a disabled wheel is off
    assert.equal(g.run('(() => { standOn(80, 176); const P = G.player; P.airDashT = 5; const x0 = P.x; applyWorldForces(P); return P.x - x0; })()'), 0, 'air dash ignores the wheel');
    g.run('disableWorldGimmick(G.level, "wh", null);');
    assert.equal(pull(80), 0, 'a disabled wheel does nothing');
    // only while active
    const timed = world([wheel()]);
    const at = age => timed.run(`(() => { resetWorldClock(); standOn(80, 176); clock(${age}); const P = G.player, x0 = P.x; applyWorldForces(P); return P.x - x0; })()`);
    for (const age of [0, 59, 60, 104, 180, 239, 240, 284]) assert.equal(at(age), 0, 'no pull at world age ' + age + ' (grace, warning or off)');
    for (const age of [105, 179, 285]) near(at(age), 41 / Math.hypot(41, 13), 'pull at world age ' + age + ' (active)');
    // enemies, items and shots never ask
    const live = world([wheel({ always: true, hub: [120, 100] })]), none = world([]);
    for (const game of [live, none]) game.run('G.ents = []; const w = new Walker(120, 20); G.ents.push(w); window.w = w; G.player.state = "dead"; for (let i = 0; i < 20; i++) { w.update(); updateWorldActors(); }');
    assert.equal(live.run('w.x + ":" + w.y + ":" + w.vy'), none.run('w.x + ":" + w.y + ":" + w.vy'), 'a Walker moves identically inside and outside a wheel');
    pass('wheel pull direction and size, caps, collision, range, active-only, air dash, disabled, enemies unaffected');
  }

  // Through the real player: a floor wheel never lifts, a ceiling wheel lifts at 0.35 px/tick² under the hub and caps at -2.8 (jump held),
  // and with jump released the release cut applies first (about -1.55 px/tick).
  {
    const rg = world([wheel({ always: true })]);
    const run = (extra, setup, n) => {
      rg.run(`Object.assign(G.level.gimmicks[0], ${JSON.stringify({ hub: [128, 176], r: 56, pull: 1, grav: 0.2, ...extra })});`);
      return JSON.parse(rg.run(`(() => { inCur = {}; inPrev = {}; standOn(100, 150); const P = G.player; P.onGround = false; P.vx = 0; P.vy = 0; P.x = 121; P.y = 117; ${setup}; const out = []; for (let i = 0; i < ${n}; i++) { P.update(); out.push(P.vy); } return JSON.stringify(out); })()`));
    };
    const floor = run({ hub: [128, 100] }, '', 30);
    assert.ok(floor.every(v => v >= 0), 'a floor wheel (grav 0.2 against gravity 0.25) drags and holds but never lifts');
    near(floor[0], 0.05, 'gravity 0.25 minus the pull 0.2');
    const lift = run({ hub: [128, 60], grav: 0.6, r: 112 }, 'inCur.jump = true; inPrev.jump = true', 12);
    near(lift[0], -0.35, 'a ceiling wheel lifts at 0.6 - 0.25 straight under the hub');
    near(Math.min(...lift), -2.8, 'the lift is capped at the updraft rise cap');
    const cut = run({ hub: [128, 60], grav: 0.6, r: 112 }, 'P.vy = -5', 1);
    near(cut[0], -1.55, 'with jump released the release cut applies first: -1.2 + 0.25 - 0.6');
    pass('real-player wheel lift and hold, rise cap, jump-release cut');
  }

  // Real input over a pocket (3 wide, 16 px of air over spikes; hub on the spike line): standing near the lip while it pulls drags Nova in,
  // walking away escapes.
  {
    const rows = mapRows('#'.repeat(16), POCKET);
    const pocket = () => { const s = roadFixture(rows, [wheel({ always: true, hub: [120, 192] })]); advance(s, [], 180); s.game.run('standOn(72, 176);'); return s; };
    let s = pocket(); advance(s, [], 120, { assertAlive: false });
    assert.equal(s.game.run('G.player.state'), 'dead', 'standing 1-2 tiles from the lip, she is dragged into the spikes');
    s = pocket(); advance(s, ['left'], 30);
    assert.equal(s.game.run('G.player.state + ":" + (Math.hypot(120 - (G.player.x + 7), 192 - (G.player.y + 13)) > 56)'), 'normal:true', 'walking away from the lip escapes the pull');
    const off = roadFixture(rows, []); advance(off, [], 180); off.game.run('standOn(72, 176);'); advance(off, [], 120);
    assert.equal(off.game.run('G.player.state'), 'normal', 'control: without the wheel she stands there');
    pass('wheel drags Nova into a spike pocket and lets her walk away');
  }

  // Low-gravity bay: gravity x0.5 (0.125), fall cap 3, no drag; jump speed unchanged so a full jump rises 105.6 px (51.5 in air);
  // the centre-point rule; per-record numbers; no splash; enemies unaffected.
  {
    const low = world([lowgrav()]), dry = world([]), wet = world([water()]);
    const phys = (game, x, y) => game.run(`JSON.stringify(worldPhysics({ x: ${x}, y: ${y}, w: 14, h: 26 }) || null)`);
    assert.equal(phys(low, 100, 3), '{"gravity":0.5,"maxFall":3,"drag":1,"water":false}', 'the bay: gravity 0.5, fall cap 3, no drag, not water');
    assert.equal(phys(low, 100, 2.99), 'null', 'the centre-point rule: a hair above the bay is out');
    assert.equal(phys(low, 100, 162.99) === 'null', false, 'a hair above the bay floor is in'); assert.equal(phys(low, 100, 163), 'null', 'the bay is half-open: a centre at y176 is out');
    assert.equal(phys(low, 248.99, 100) === 'null', false); assert.equal(phys(low, 249, 100), 'null', 'a centre at x256 is outside'); assert.equal(phys(low, -7, 100) === 'null', false, 'the left edge is in');
    assert.equal(phys(wet, 100, 100), '{"gravity":0.6,"maxFall":2.5,"drag":0.75,"water":true}', 'a water record without numbers takes the water skin defaults');
    assert.equal(phys(world([water({ gravity: 0.3, maxFall: 4 })]), 100, 100), '{"gravity":0.3,"maxFall":4,"drag":0.75,"water":true}', 'a record\'s own numbers beat the defaults');
    assert.equal(phys(world([lowgrav({ gravity: 0.25, maxFall: 2, drag: 0.5 })]), 100, 100), '{"gravity":0.25,"maxFall":2,"drag":0.5,"water":false}');
    assert.equal(phys(world([lowgrav({ gravity: undefined, maxFall: undefined })]), 100, 100), '{"gravity":0.5,"maxFall":3,"drag":1,"water":false}', 'lowgrav defaults when a record omits them');
    assert.equal(low.run('worldWater({ x: 100, y: 100, w: 14, h: 26 })'), false, 'low gravity is not water');
    for (const game of [low, dry, wet]) game.run('window.setNova = (x, top) => { standOn(x, top + 26); const P = G.player; P.onGround = false; P.vy = 0; P.wet = undefined; }; window.fall = (top, n) => { setNova(100, top); let m = 0; for (let i = 0; i < n; i++) { G.player.update(); m = Math.max(m, G.player.vy); } return m; };');
    low.run('setNova(100, 70); G.player.update();');
    assert.equal(low.run('G.player.vy'), 0.125, 'gravity 0.25 x 0.5');
    assert.equal(low.run('fall(70, 60)'), 3, 'the fall is capped at 3 px/tick');
    assert.equal(dry.run('fall(0, 60)'), 5.5, 'the dry fall cap is 5.5'); assert.equal(wet.run('fall(70, 60)'), 2.5, 'the water fall cap is 2.5');
    const walk = (buttons, zone) => {
      const s = roadFixture(mapRows('#'.repeat(16)), zone ? [lowgrav()] : []);
      advance(s, [], 180); s.game.run('standOn(60, 176);');
      const x0 = s.game.run('G.player.x'); advance(s, buttons, 1);
      return Math.round((s.game.run('G.player.x') - x0) * 1000) / 1000;
    };
    assert.equal(walk(['right'], true), 1.5, 'walk speed is unchanged in low gravity'); assert.equal(walk(['right', 'dash'], true), 3.5, 'dash speed is unchanged');
    const rise = zone => {
      const s = roadFixture(mapRows('#'.repeat(16)), zone ? [lowgrav()] : []);
      advance(s, [], 180); s.game.run('standOn(60, 176);');
      let min = 176; for (let i = 0; i < 100; i++) { advance(s, ['jump'], 1); min = Math.min(min, s.game.run('G.player.y + G.player.h')); }
      return 176 - min;
    };
    const normalRise = rise(false), lowRise = rise(true);
    assert.ok(Math.abs(normalRise - 51.5) < 0.1, 'a full jump rises 51.5 px in air: ' + normalRise);
    assert.ok(Math.abs(lowRise - 105.6) < 0.1, 'a full jump rises 105.6 px in the bay: ' + lowRise);
    // no splash, with a water control
    for (const game of [low, wet]) game.run(sfxSpy + 'standOn(100, 60); G.player.onGround = false; G.player.wet = undefined; G.player.update(); G.player.y = 0; G.player.vy = 0; G.player.wet = false; G.player.update(); G.player.y = 60; G.player.update();');
    assert.equal(low.run('sfx.some(n => n.startsWith("splash")) || G.level.debris.some(d => d.kind === "splash")'), false, 'entering a low-gravity bay makes no splash');
    assert.equal(wet.run('sfx.includes("splash") && G.level.debris.some(d => d.kind === "splash")'), true, 'control: water splashes');
    // enemies, items and shots do not feel the bay
    for (const game of [low, dry]) game.run('G.ents = []; const w = new Walker(120, 20); G.ents.push(w); window.w = w; G.player.state = "dead"; for (let i = 0; i < 20; i++) w.update();');
    assert.equal(low.run('w.y + ":" + w.vy'), dry.run('w.y + ":" + w.vy'), 'a Walker falls identically inside and outside the bay');
    pass('low-gravity numbers, centre-point rule, per-record values, no drag, no splash, jump 105.6 px, enemies unaffected');
  }

  // Landing dust floats up in the bay only: updateWorldActors runs the tick after the landing, when landT is still 5.
  {
    const low = world([lowgrav()]), dry = world([]);
    const dust = game => game.run('(() => { standOn(100, 150); const P = G.player; P.onGround = true; P.landT = 5; G.fx = []; updateWorldActors(); return G.fx.filter(f => f.kind === "dust").length; })()');
    assert.equal(dust(low), 3, 'a landing in the bay kicks up three dust puffs'); assert.equal(dust(dry), 0, 'a landing outside it makes none');
    assert.equal(low.run('(() => { G.player.landT = 4; G.fx = []; updateWorldActors(); return G.fx.length; })()'), 0, 'only the tick after the landing');
    pass('low-gravity landing dust');
  }

  // Cues and draws: the wheel rattles (warning), whirrs (active, repeated) and slows (off) in time; cards flip, bulbs buzz, a bumper rings;
  // every skin draws in every state without error, and a wheel shows its ring of rim lights only while it warns or pulls.
  {
    const g = world([wheel(), cards(), bulbs()]);
    g.run('window.log = []; SFX = n => { log.push(G.level.playAge + ":" + n); }; standOn(100, 176); G.camx = 0; G.camy = 0; for (let a = 59; a < 240; a++) { G.level.playAge = a; for (const m of G.level.gimmicks) m.state = worldGimmickState(m, a); updateWorldActors(); }');
    assert.deepEqual(JSON.parse(g.run('JSON.stringify(log.filter(e => /wheel/.test(e)))')), ['60:wheelrattle', '105:wheelspin', '135:wheelspin', '165:wheelspin', '180:wheelslow'], 'rattle as the warning starts, whirr as it pulls and every 30 ticks after, slow-down when it goes off');
    // cells flip once per record, not once per cell, and bulbs buzz on their own window: cards on at 60, 180 (off at 140, 260); bulbs on at 100 (off at 200)
    const c = world([cards(), bulbs(), { id: 'en', kind: 'pulse', skin: 'energy', period: 300, cells: [{ rect: [12, 5, 1, 1], windows: [[0, 100]] }, { rect: [13, 5, 1, 1], windows: [[0, 100]] }] }]);
    c.run('window.log = []; SFX = n => { log.push(G.level.playAge + ":" + n); }; standOn(100, 176); clock(260);');
    assert.deepEqual(JSON.parse(c.run('JSON.stringify(log)')), ['60:cardflip', '60:pulse', '60:pulse', '100:bulbbuzz', '140:pulseoff', '160:pulseoff', '160:pulseoff', '180:cardflip', '200:pulseoff', '260:pulseoff'],
      'a card pair flips once, a bulb pair buzzes once, energy blocks keep the shared cues per cell, and every skin goes off with the shared cue');
    const ding = skin => { const b = world([bumper(skin)]); b.run(sfxSpy + 'standOn(100, 176); launchPlayerFromVent(G.player);'); return b.run('sfx.join() + ":" + G.player.vy'); };
    assert.equal(ding('bumper'), 'bumperding:-7.5', 'a bumper rings over the ordinary launch'); assert.equal(ding('vent'), 'bounce:-7.5', 'a vent keeps the plain bounce cue');
    // the ring of rim lights is the only thing that makes a wheel draw many rectangles; the grace and the rest draw none
    const lit = world([wheel()]);
    const fills = age => lit.run(`(() => { G.camx = 0; G.camy = 0; standOn(100, 176); G.level.playAge = ${age}; for (const m of G.level.gimmicks) m.state = worldGimmickState(m, ${age}); window.fillCount = 0; ctx.fillRect = () => { fillCount++; }; drawWorldMechanics(); return fillCount; })()`);
    const grace = fills(10), warning = fills(70), active = fills(150), off = fills(200);
    assert.ok(warning > off + 8 && active > off + 8, 'the ring of rim lights (and the streaming chips) show while it warns and pulls: ' + [grace, warning, active, off]);
    assert.equal(grace, off, 'and not in the grace or while it rests');
    assert.equal(world([wheel({ hub: [32, 176] }), wheel({ id: 'air', hub: [120, 60], r: 112 }), wheel({ id: 'spk', hub: [120, 192] })], mapRows('#'.repeat(16), POCKET)).run('G.level.gimmicks.map(m => worldWheelHangs(G.level, m)).join()'), 'false,true,false', 'a hub in terrain or spikes is a floor wheel; a hub in open air hangs');
    const all = world([wheel(), wheel({ id: 'air', hub: [120, 60], r: 112, grav: 0.6, delay: 30 }), wheel({ id: 'on', hub: [64, 176], r: 48, always: true }), lowgrav(), cards(), bulbs(), bumper()]);
    all.run('(() => { standOn(100, 176); G.camx = 0; G.camy = 0; for (const age of [0, 30, 45, 52, 58, 60, 70, 90, 104, 105, 150, 179, 180, 215, 239, 240, 285]) { G.level.playAge = age; for (const m of G.level.gimmicks) m.state = worldGimmickState(m, age); for (let t = 0; t < 3; t++) { G.t += 3; drawWorldMechanics(); } } const b = G.level.gimmicks[6]; b.launchAt = G.t - 3; drawWorldMechanics(); b.launchAt = G.t - 12; drawWorldMechanics(); b.launchAt = undefined; drawWorldMechanics(); })()');
    pass('wheel rattle, whirr and slow-down cues, card flip, bulb buzz, bumper ding, ring of rim lights, every new skin draws in every state');
  }
}

// ---- Citadel Ramparts skins and runtime contracts: a diagonal gust, a rider on a winch head, a column above the floor ----
{
  // A 14-row yard: rows 0-10 are air and rows 11-13 are floor. With `slot`, cols 6-7 are a two-tile shaft through the floor.
  const yard = slot => Array.from({ length: 14 }, (_, y) => y < 11 ? '.'.repeat(16) : slot ? '######..########' : '#'.repeat(16));
  const fixture = (rows, gimmicks, setup = '') => {
    const g = createGame();
    g.run(`(() => {
      const d = LEVEL_DATA.intro;
      d.chunks = [${JSON.stringify(rows)}, BOSS_ROOM]; d.gates = []; d.controls = []; d.permanents = []; d.materials = [];
      d.gimmicks = ${JSON.stringify(gimmicks)};
      G.progress = defaultProgress(); G.lives = 3; Input.keyDown = {}; Input.keyHit = {}; startStage('intro');
      window.place = (x, feet) => { const P = G.player; G.state = 'play'; G.phase = 'play'; P.state = 'normal'; P.hp = P.maxhp; P.x = x; P.y = feet - P.h; P.vx = 0; P.vy = 0; P.onGround = true; P.ride = null; G.camx = Math.max(0, x - 120); G.camy = 0; };
      window.setAge = a => { G.level.playAge = a; for (const m of G.level.gimmicks) m.state = worldGimmickState(m, a); };
      window.winchHead = () => G.ents.find(e => e.crusher);
    })(); ${setup}`);
    return g;
  };
  // A rider on a raised trapdoor head (flush with the floor, 76 px of travel with a 28 px slam) rides the slam down and the rise back up.
  {
    const g = fixture(yard(true), [{ id: 'trap', kind: 'crusher', skin: 'trapdoor', rect: [96, 148, 32, 76], delay: 0 }]);
    g.run('place(100, 176); setAge(40); window.trace = []; while (G.level.playAge < 230) { tick(); const h = winchHead(); trace.push([G.level.playAge, h.y, G.player.y + G.player.h, G.player.ride === h, G.player.state]); }');
    const trace = JSON.parse(g.run('JSON.stringify(trace)'));
    assert.ok(trace.every(([, hy, feet, riding, state]) => Math.abs(feet - hy) < 1e-6 && riding && state === 'normal'), 'a rider stays on the trapdoor head through the slam and the rise');
    assert.equal(Math.max(...trace.map(t => t[1])), 204, 'the head slams 28 px down into the slot (screen y grows downward)');
    assert.equal(trace[trace.length - 1][1], 176, 'and is flush with the floor again at rest');
  }
  // A column whose bottom is 32 px above the floor never pins a standing Nova (her top is 6 px under the slammed head); the same column on the floor does.
  {
    const g = fixture(yard(false), [{ id: 'gate', kind: 'crusher', skin: 'portcullis', rect: [96, 48, 32, 96], delay: 0 }]);
    g.run('place(100, 176); setAge(60); window.span = { dead: false, minY: 1e9, maxY: -1e9, bottom: 0 }; while (G.level.playAge < 260) { tick(); const h = winchHead(); span.dead = span.dead || G.player.state === "dead"; span.minY = Math.min(span.minY, G.player.y); span.maxY = Math.max(span.maxY, G.player.y); span.bottom = Math.max(span.bottom, h.y + h.h); }');
    assert.equal(g.run('span.dead'), false, 'a column that stops 32 px above the floor never kills a standing Nova');
    assert.equal(g.run('[span.minY, span.maxY, span.bottom].join()'), '150,150,144', 'she is never moved, and the head does slam to 144');
    const pin = fixture(yard(false), [{ id: 'press', kind: 'crusher', skin: 'portcullis', rect: [96, 80, 32, 96], delay: 0 }]);
    pin.run('place(100, 176); setAge(60); while (G.level.playAge < 260 && G.player.state !== "dead") tick();');
    assert.equal(pin.run('G.player.state'), 'dead', 'the same column resting on the floor pins her at the slam');
  }
  // A diagonal gust lifts and pushes on the same tick; an airborne Nova with jump held walks at 1.5 plus the 1.4 push and floats at the zone top.
  {
    const gust = { id: 'gust', kind: 'force', skin: 'blower', dir: [1, -1], always: true, rect: [32, 80, 208, 96], delay: 0 };
    const g = fixture(yard(false), [gust]);
    g.run('place(70, 176); setAge(100); tick();');
    assert.equal(g.run('JSON.stringify([G.player.x, G.player.onGround, G.player.vy < 0, G.player.y < 150])'), '[71,false,true,true]', 'a grounded diagonal gust pushes and lifts on the same tick');
    const air = fixture(yard(false), [gust]);
    air.run('place(40, 176); G.player.onGround = false; G.player.y = 120; setAge(100); Input.keyDown.ArrowRight = true; Input.keyDown.KeyZ = true; window.tops = []; window.dx = []; for (let i = 0; i < 60; i++) { const x0 = G.player.x; tick(); dx.push(G.player.x - x0); tops.push(G.player.y + G.player.h); }');
    const dx = JSON.parse(air.run('JSON.stringify(dx)')), tops = JSON.parse(air.run('JSON.stringify(tops)'));
    assert.ok(Math.abs(dx[0] - 2.9) < 1e-9, 'an airborne Nova walks 1.5 and is pushed 1.4 in the first tick');
    assert.ok(tops[0] < 146, 'and is lifted in that same tick');
    assert.ok(Math.min(...tops) > 40 && Math.max(...tops.slice(40)) < 110, 'a held jump keeps her floating near the zone top, neither lost above it nor dropped out of it');
    assert.ok(dx.every(d => d > 1.4), 'and she keeps moving across the zone');
    assert.equal(air.run('G.player.state'), 'normal');
  }
  // Warnings: a portcullis rings the chain cue like the sluice, a blower warns and blows on the wind gust cues, and an always-on blower never gusts.
  {
    const g = fixture(yard(false), [
      { id: 'gate', kind: 'crusher', skin: 'portcullis', rect: [96, 48, 32, 96], delay: 0 },
      { id: 'gust', kind: 'force', skin: 'blower', dir: [1, -1], rect: [160, 80, 64, 96], delay: 0 },
    ], 'window.sfx = []; SFX = n => { sfx.push(G.level.playAge + ":" + n); };');
    g.run('place(20, 176); setAge(50); while (G.level.playAge < 250) tick();');
    assert.deepEqual(JSON.parse(g.run('JSON.stringify(sfx.filter(n => /chain|gust/.test(n)))')), ['60:chain', '60:gustwarn', '105:gust', '240:chain', '240:gustwarn'], 'the gate rings the chain cue at each warning and the blower uses the wind cues');
    const always = fixture(yard(false), [{ id: 'on', kind: 'force', skin: 'blower', dir: [1, -1], always: true, rect: [160, 80, 64, 96], delay: 0 }], 'window.sfx = []; SFX = n => { sfx.push(n); };');
    always.run('place(20, 176); setAge(50); while (G.level.playAge < 250) tick();');
    assert.deepEqual(JSON.parse(always.run('JSON.stringify(sfx.filter(n => /gust/.test(n)))')), [], 'an always-on blower never gusts');
  }
  // Skin names: the fortress theme defaults, the explicit trapdoor, and the existing themes are unchanged.
  {
    const s = createGame();
    assert.equal(s.run("[worldSkin({ kind: 'crusher', skin: 'portcullis' }, 'fortress'), worldSkin({ kind: 'crusher', skin: 'trapdoor' }, 'fire'), worldSkin({ kind: 'crusher' }, 'fortress'), worldSkin({ kind: 'force', skin: 'blower' }, 'fire'), worldSkin({ kind: 'force' }, 'fortress'), worldSkin({ kind: 'crusher' }, 'fire'), worldSkin({ kind: 'crusher', skin: 'blower' }, 'fortress'), worldSkin({ kind: 'force', skin: 'trapdoor' }, 'fortress')].join()"), 'portcullis,trapdoor,portcullis,blower,blower,forge,,', 'portcullis, trapdoor and blower validate; a skin on the wrong kind does not');
  }
  pass('Citadel Ramparts skins validate, a diagonal gust lifts and pushes and floats a held jump, a rider rides a trapdoor head down and up, a column above the floor never pins, and the chain and gust cues fire');
}

// ---- Core Works mechanics: the flux well (the wheel's twin), a float well, the hard-light panel and the frost slab (fortress theme) ----
// Nova moves through real input and the real tick; the pulse and collapse steps are checked on the world clock they run on.
{
  const well = (skin, extra = {}) => ({ id: 'well', kind: 'physics', skin, hub: [128, 176], r: 56, pull: 1, grav: 0.2, always: true, ...extra });
  const rejects = (label, gimmicks, re, theme = 'fortress') => {
    const msg = roadFixture(mapRows('#'.repeat(16)), []).game.run(`(() => { LEVEL_DATA.intro.theme = ${JSON.stringify(theme)}; LEVEL_DATA.intro.gimmicks = ${JSON.stringify(gimmicks)}; try { loadLevel('intro'); return ''; } catch (e) { return e.message; } })()`);
    assert.ok(re.test(msg), label + ' (got "' + msg + '")');
  };

  // Skins and validation: flux is a well like wheel; the fortress theme defaults pulse blocks to hard-light and collapses to frost.
  {
    const g = roadFixture(mapRows('#'.repeat(16)), []).game;
    const skin = (kind, name, theme) => g.run(`worldSkin(${JSON.stringify({ kind, skin: name })}, ${JSON.stringify(theme)})`);
    assert.equal(skin('physics', 'flux', 'fortress'), 'flux', 'a record may name flux');
    assert.equal(skin('pulse', undefined, 'fortress'), 'hardlight', 'the fortress theme defaults pulse blocks to hard-light');
    assert.equal(skin('pulse', 'hardlight', 'city'), 'hardlight', 'a record may name hardlight on any theme');
    assert.equal(skin('pulse', 'bogus', 'fortress'), undefined, 'an unknown pulse skin is rejected');
    assert.equal(skin('collapse', undefined, 'fortress'), 'frost', 'the fortress theme defaults collapsing floors to frost');
    assert.equal(skin('collapse', 'bogus', 'fortress'), undefined, 'an unknown collapse skin is rejected');
    assert.equal(g.run('[worldIsWell({ kind: "physics", skin: "flux" }), worldIsWell({ kind: "physics", skin: "wheel" }), worldIsWell({ kind: "physics", skin: "lowgrav" }), worldIsWell({ kind: "collapse", skin: "flux" })].join()'), 'true,true,false,false', 'one helper names the two well skins');
    rejects('a flux well takes no rectangle', [well('flux', { rect: [0, 0, 16, 16] })], /not a rectangle/);
    rejects('a flux well needs a hub', [{ id: 'f', kind: 'physics', skin: 'flux', r: 56 }], /Invalid wheel hub/);
    rejects('a flux well needs a radius', [{ id: 'f', kind: 'physics', skin: 'flux', hub: [128, 176] }], /Invalid wheel radius/);
    const hard = roadFixture(mapRows('#'.repeat(16)), [{ id: 'pl', kind: 'pulse', skin: 'hardlight', period: 120, cells: [{ rect: [8, 10, 1, 1], windows: [[0, 80]] }] }], [], { theme: 'fortress' });
    assert.equal(hard.game.run('G.level.gimmicks[0].skin'), 'hardlight', 'an explicit hard-light record loads');
    pass('flux is a well skin; hard-light and frost resolve on the fortress theme; unknown names are rejected');
  }

  // A flux well and the wheel it copies share one timeline, pull and lift: the same traces, tick for tick (draws run on every tick too).
  {
    const trace = (gimmick, setup, held, ticks) => {
      const s = roadFixture(mapRows('#'.repeat(16)), [gimmick], [], { theme: 'fortress' });
      s.game.run(setup);
      const out = [];
      for (let i = 0; i < ticks; i++) {
        advance(s, held(i), 1);
        s.game.run('drawWorldMechanics()');
        out.push(s.game.run('[G.player.x, G.player.y, G.player.vy, G.player.onGround, G.level.gimmicks[0].state].join()'));
      }
      return out;
    };
    const pull = skin => trace(well(skin), 'standOn(80, 176)', () => [], 60);
    const lift = skin => trace(well(skin, { hub: [128, 60], r: 112, grav: 0.6 }), 'standOn(121, 176)', i => (i < 70 ? ['jump'] : []), 80);
    const timed = skin => trace(well(skin, { always: false, delay: 20 }), 'standOn(80, 176)', () => [], 260);
    assert.deepEqual(pull('flux'), pull('wheel'), 'a flux well pulls a standing Nova exactly like a wheel');
    assert.deepEqual(lift('flux'), lift('wheel'), 'a flux lift carries a held jump exactly like a wheel');
    assert.deepEqual(timed('flux'), timed('wheel'), 'a timed flux well runs the wheel clock, pull and state on every tick');
    assert.ok(Number(pull('flux')[59].split(',')[0]) > 80.5, 'the pull really moved her toward the hub');
    assert.ok(Math.min(...lift('flux').map(s => Number(s.split(',')[1]))) < 150 - 40, 'and the lift really raised her');
    assert.ok(timed('flux').some(s => s.endsWith('active')) && timed('flux').some(s => s.endsWith('warning')), 'the timed trace covers warning and active');
    pass('flux pulls, lifts and cycles exactly like wheel; draws run in every state');
  }

  // A float well: a ceiling well (grav 0.2) under a standing Nova is never lifted; a held jump rises far past the control jump,
  // and a released jump rises under 20 px. Real input and the real tick.
  {
    const float = [well('flux', { hub: [100, 26], r: 150, grav: 0.2 })];
    const s = roadFixture(mapRows('#'.repeat(16)), float, [], { theme: 'fortress' });
    s.game.run('standOn(93, 176);');
    const feet = [];
    for (let i = 0; i < 120; i++) { advance(s, [], 1); feet.push(s.game.run('G.player.y + G.player.h + ":" + G.player.onGround')); }
    assert.ok(feet.every(f => f === '176:true'), 'a standing Nova under a float well is never lifted: ' + [...new Set(feet)].join(' '));
    const rise = (gimmicks, jumpTicks, after) => {
      const r = roadFixture(mapRows('#'.repeat(16)), gimmicks, [], { theme: 'fortress' });
      r.game.run('standOn(93, 176);');
      let top = 150;
      for (let i = 0; i < jumpTicks + after; i++) { advance(r, i < jumpTicks ? ['jump'] : [], 1); top = Math.min(top, r.game.run('G.player.y')); }
      return 150 - top;
    };
    const control = rise([], 90, 0), held = rise(float, 90, 0), released = rise(float, 1, 60);
    assert.ok(held > 2 * control, 'a held jump under the float well rises well past the control jump (' + held + ' vs ' + control + ')');
    assert.ok(released > 5 && released < 20, 'a released jump under the float well rises under 20 px (' + released + ')');
    pass('float well never lifts a standing Nova, stretches a held jump and keeps a released one under 20 px');
  }

  // Hard-light cells lighting under Nova (the world clock lights the cell at tick 60): feet within 8 px of its top lift her onto it,
  // deeper she is pushed out sideways. A cell in the floor row she stands on stays under her feet.
  {
    const hardlight = (rows, row) => roadFixture(rows, [{ id: 'pl', kind: 'pulse', skin: 'hardlight', period: 120, cells: [{ rect: [8, row, 1, 1], windows: [[0, 80]] }] }], [], { theme: 'fortress' });
    const lightAt = (s, x, feet) => {
      s.game.run(`standOn(${x}, ${feet}); resetWorldClock(); clock(59);`);
      const before = s.game.run('G.player.x + "," + G.player.y + "," + G.player.onGround');
      s.game.run('clock(1); drawWorldMechanics();');
      return before + ' > ' + s.game.run('G.player.x + "," + G.player.y + "," + G.player.onGround + "," + G.level.gimmicks[0].cells[0].active');
    };
    const hole = mapRows('#'.repeat(16), { 11: '#'.repeat(8) + '.' + '#'.repeat(7) }), air = mapRows('#'.repeat(16));
    assert.equal(lightAt(hardlight(hole, 11), 121, 176), '121,150,true > 121,150,true,true', 'a cell lit in the floor row under a standing Nova leaves her on it');
    assert.equal(lightAt(hardlight(air, 10), 121, 168), '121,142,true > 121,134,true,true', 'feet 8 px below the cell top: lifted onto it');
    assert.equal(lightAt(hardlight(air, 10), 121, 169), '121,143,true > 114,143,true,true', 'feet 9 px below the cell top: pushed out sideways, not lifted');
    pass('hard-light cell: 8 px lift onto the cell, deeper pushed out sideways, flush stays on top');
  }

  // A 64 px frost slab with shake 30: a walking Nova starts it and falls 30 ticks later; a dasher clears it first and holds.
  // The slab cells and the pit are the fall's; the fall is ice (the frost skin uses the thin ice's debris and sound).
  {
    const pit = mapRows('#'.repeat(16), { 11: '#'.repeat(6) + '....' + '#'.repeat(6), 12: '#'.repeat(6) + '....' + '#'.repeat(6) });
    const frostPit = () => roadFixture(pit, [{ id: 'frost', kind: 'collapse', rect: [96, 176, 64, 16], shake: 30 }], [], { theme: 'fortress' });
    const walker = frostPit();
    walker.game.run('standOn(70, 176); window.sfx = []; SFX = n => { sfx.push(n); };');
    assert.equal(walker.game.run('G.level.gimmicks[0].skin'), 'frost', 'the fortress theme resolves the slab to frost');
    let shakeAt = -1, fallAt = -1, iceOnFall = false;
    for (let i = 0; i < 80; i++) {
      advance(walker, ['right'], 1);
      const ph = phaseOf(walker.game, 'frost');
      if (ph === 'shake' && shakeAt < 0) shakeAt = i;
      if (ph === 'fallen' && fallAt < 0) { fallAt = i; iceOnFall = walker.game.run('G.level.debris.length > 0 && G.level.debris.every(d => d.kind === "ice")'); }
    }
    assert.ok(shakeAt > 0 && fallAt - shakeAt === 30, 'a walker starts the shake and the record falls 30 ticks later (' + shakeAt + ', ' + fallAt + ')');
    assert.equal(walker.game.run('G.player.state + ":" + (G.player.y + G.player.h)'), 'normal:208', 'the walker drops through the pit to the floor below');
    assert.equal(walker.game.run('sfx.includes("icecrack")') && iceOnFall, true, 'the frost slab cracks icily and sheds ice');
    walker.game.run('(() => { const m = G.level.gimmicks[0]; for (let t = 0; t <= 30; t++) { m.phase = "shake"; m.phaseT = t; drawWorldMechanics(); } m.phase = "intact"; m.reformT = 5; drawWorldMechanics(); })();');

    const dasher = frostPit();
    dasher.game.run('standOn(70, 176);');
    let dropAt = -1;
    for (let i = 0; i < 60; i++) {
      advance(dasher, ['right', 'dash'], 1);
      if (dropAt < 0 && phaseOf(dasher.game, 'frost') === 'fallen') dropAt = i;
    }
    assert.ok(dropAt > 0, 'the slab still falls on its own clock');
    assert.equal(dasher.game.run('G.player.state + ":" + (G.player.y + G.player.h) + ":" + (G.player.x > 160)'), 'normal:176:true', 'a dasher clears the 64 px slab before it falls and holds');
    pass('64 px frost slab with shake 30: a walker falls through 30 ticks after the trigger, a dasher holds; ice fall and frost draw smoke');
  }
}

console.log('World checks passed.');
