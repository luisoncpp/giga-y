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
  const piston={kind:'piston',delay:0},thorn={kind:'thorn',delay:0};
  a(worldGimmickState(piston,104)==='warning'&&worldGimmickState(piston,105)==='active'&&worldGimmickState(piston,150)==='rest','piston 45/90 boundaries');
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
  applyWorldForces(P); a(moves.length===2&&moves[0]===0.6&&moves[1]===-0.5,'overlapping fans clamp to 0.6 and conveyor applies once');
  moves.length=0; L.t[4*L.w+1]=T_ICE; applyWorldForces(P); a(moves.length===1&&moves[0]===0.6,'ice support excludes conveyor but keeps fan'); L.t[4*L.w+1]=T_EMPTY;
  moves.length=0; P.platformRiddenThisTick=true; applyWorldForces(P); a(moves.length===1&&moves[0]===0.6,'conveyor does not act under a moving-platform rider');
  moves.length=0; P.platformRiddenThisTick=false; P.y=72; applyWorldForces(P); a(moves.length===1&&moves[0]===0.6,'conveyor does not act below its support top'); P.y=50;
  moves.length=0; P.x=20; P.y=50; P.state='hurt'; P.hurtT=1; P.inv=0; P.face=1; P.onGround=false; P.update(); a(P.state==='normal'&&moves.length===1&&moves[0]===-0.6,'final hurt tick does not gain traversal forces when state recovers');
  L.gimmicks=[{kind:'thorn',rect:[P.x,P.y,P.w,P.h],state:'active'}]; P.inv=0; P.hp=20;
  G.progress.collectibles.push('armor-body'); updateWorldHazards(P); a(P.hp===18,'timed hazard calls normal damage with Body rounding');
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
  const before=P.x; applyWorldForces(P); a(P.x===before+0.5,'real collision helpers apply conveyor once on a solid non-ice floor');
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

console.log('World checks passed.');
