'use strict';
const assert=require('node:assert/strict');
const {createGame}=require('./game-harness.cjs');
const {startFresh,advance}=require('./stage-harness.cjs');
function traverse(isolateEnemies){
  const s=startFresh('ice',{isolateEnemies});s.game.run('Math.random=srng(2026)');advance(s,[],180);let t=0;
  const step=(bs=[])=>{if(!isolateEnemies&&t%8===0)bs.push('shoot');t++;advance(s,bs,1);};
  const go=x=>{for(let i=0;i<1000;i++){if(s.game.run('cx(G.player)')>=x)return;step(['right']);}throw Error('stuck '+x+' '+JSON.stringify(s.game.run('({p:G.player,es:G.ents.filter(e=>e.enemy).map(e=>({k:e.constructor.name,x:cx(e),y:e.y}))})')));};
  const jump=x=>{go(x);for(let i=0;s.game.run("G.player.state!=='normal'||!G.player.onGround");i++){assert.ok(i<120);step();}step();for(let i=0;i<80;i++){step(['right','jump']);if(i&&s.game.run('G.player.onGround')){step(['right']);return;}}throw Error('jump '+x);};
  const encounter=x=>{go(x);if(!isolateEnemies)for(let i=0;i<160;i++)step();};
  const charge=()=>{if(!isolateEnemies){advance(s,['shoot'],90);advance(s,[],1);advance(s,[],25);}};
  const carrier=()=>{go(3108);for(let i=0;i<300;i++){if(s.game.run("worldGimmickState(G.level.gimmicks[0],G.level.playAge)==='dwell0'&&(G.level.playAge-60)%240<3"))break;assert.ok(i<299);step();}advance(s,['right','jump'],24);advance(s,['jump'],16);assert.equal(s.game.run('!!G.player.ride'),true);for(let i=0;i<100;i++){if(s.game.run("worldGimmickState(G.player.ride.meta,G.level.playAge)==='dwell1'"))break;assert.ok(i<99);advance(s,[],1);}assert.equal(s.game.run('G.player.ride.x+16'),3272);go(3324);};
  encounter(365);jump(590);jump(814);jump(862);encounter(1060);encounter(1172);jump(1422);charge();charge();jump(1810);jump(2094);jump(2142);encounter(2200);jump(2254);jump(2324);
  encounter(2840);carrier();encounter(3490);encounter(3620);encounter(3732);jump(3920);jump(4014);charge();charge();jump(4140);jump(4206);encounter(4450);jump(4478);encounter(4610);
  go(4848);advance(s,['right'],20);assert.equal(s.game.run('G.phase'),'door');assert.equal(s.game.run('G.progress.collectibles.length'),0);assert.equal(s.game.run('G.lives'),3);return s;
}
const geometry=traverse(true);assert.equal(geometry.game.run('G.player.hp'),28);console.log('PASS Glacier: enemy-isolated whole main route with base jumps/carrier and no dash or position overrides');
const full=traverse(false);console.log('PASS Glacier: actual-enemy seeded2026 baseline Buster main route/shutter; HP='+full.game.run('G.player.hp'));


for(let i=0;full.game.run("G.phase!=='boss'");i++){assert.ok(i<600);advance(full,[],1);}full.game.run('Math.random=srng(2026)');
let jumpT=0;
for(let i=0;full.game.run("G.phase==='boss'");i++){
  assert.ok(i<3200);const keys=[];if(i%34!==33)keys.push('shoot');
  const p=full.game.run('({x:cx(G.player),f:G.player.face,g:G.player.onGround})'),b=full.game.run('({x:cx(G.boss),vx:G.boss.vx,a:G.boss.ai,l:G.boss.stompLane})');
  const near=full.game.run("G.eshots.some(s=>s.kind==='spike'&&!s.dead&&Math.abs(cx(s)-cx(G.player))<60&&(cx(G.player)-cx(s))*s.vx>0)");
  if(p.f!==(p.x<b.x?1:-1))keys.push(p.x<b.x?'right':'left');
  if(jumpT>0){keys.push('jump');jumpT--;}
  else if(p.g&&(near||b.a==='spin'&&Math.abs(p.x-b.x)<75&&(p.x-b.x)*b.vx>0)){jumpT=35;keys.push('jump');}
  if(b.l){const target=b.l.x+20;if(Math.abs(p.x-target)>3)keys.push(p.x<target?'right':'left');if(p.g&&Math.abs(p.x-b.x)<50){jumpT=35;keys.push('jump');}}
  advance(full,keys,1);
}
assert.equal(full.game.run('G.phase'),'victory');assert.equal(full.game.run('G.lives'),3);console.log('PASS Glacier: real entry/fill and seeded baseline Buster Tortoise clear; HP='+full.game.run('G.player.hp'));
advance(full,[],330);assert.equal(full.game.run('G.state'),'weaponget');assert.equal(full.game.run('G.progress.tortoise&&hasWeapon(2)&&!G.progress.collectibles.length'),true);advance(full,[],91);advance(full,['jump'],1);assert.equal(full.game.run('G.state'),'select');console.log('PASS Glacier: actual Cryo reward/selection lifecycle');

// Section fixtures declare starting pad positions; all subsequent movement,
// pickups, gates and exits use actual input/tick/Player physics.
const upper=startFresh('ice',{isolateEnemies:true});advance(upper,[],180);
upper.game.run('G.player.x=2317;G.player.y=118;G.player.onGround=true;G.camx=2196;');advance(upper,['right','jump'],40);
assert.equal(upper.game.run('G.player.y+26'),128);assert.equal(upper.game.run('G.progress.collectibles.length'),0);
advance(upper,['right'],120);assert.equal(upper.game.run('G.player.y+26'),176);assert.equal(upper.game.run('G.progress.collectibles.length'),0);
for(const exit of ['shaft','right']){
  const s=startFresh('ice',{isolateEnemies:true});advance(s,[],180);s.game.run('G.player.x=2317;G.player.y=118;G.player.onGround=true;G.camx=2196;');
  advance(s,['right'],20);advance(s,[],40);assert.equal(s.game.run('G.player.y+26'),176,'shaft descent');
  advance(s,['right'],36);assert.equal(s.game.run("hasCollectible('tank-health-1')"),true);assert.equal(s.game.writes,1);
  assert.equal(s.game.run('G.player.hp===28&&G.player.weapon===0'),true);
  if(exit==='shaft'){advance(s,['left'],55);advance(s,[],1);advance(s,['left','jump'],40);assert.equal(s.game.run('G.player.y+26'),144);assert.ok(s.game.run('cx(G.player)')<2336);}
  else{advance(s,['right'],70);assert.ok(s.game.run('cx(G.player)')>2496);assert.equal(s.game.run('G.player.y+26'),176);}
  s.game.run('G.player.die()');advance(s,[],170,{assertAlive:false});assert.equal(s.game.run("G.ents.some(e=>e.permanent&&e.id==='tank-health-1')"),false);
  const saved=createGame({storage:Object.fromEntries(s.game.store)});assert.equal(saved.run('loadGame()'),true);saved.run("startStage('ice')");assert.equal(saved.run("hasCollectible('tank-health-1')&&!G.ents.some(e=>e.permanent&&e.id==='tank-health-1')"),true);
}
console.log('PASS Glacier: upper145→149 base jump avoids tank; real shaft descent/32px tunnel acquisition, wall-movement return146 and dry exit156, saved/retry suppression (section fixtures)');

const heart=startFresh('ice',{isolateEnemies:true});advance(heart,[],180);
heart.game.run('G.player.x=2697;G.player.y=150;G.player.onGround=true;G.camx=2576;G.progress.mantis=true;');
advance(heart,['right','jump'],40);assert.equal(heart.game.run('G.player.y+26'),128);
advance(heart,['right'],2);advance(heart,['right','jump'],40);assert.equal(heart.game.run('G.player.y+26'),112);
advance(heart,['left'],8);advance(heart,[],1);advance(heart,['right','jump'],40);advance(heart,[],30);assert.equal(heart.game.run('G.player.y+26'),96);
advance(heart,['shoot'],1);advance(heart,[],30);assert.equal(heart.game.run('G.level.gates[0].open'),false);
heart.game.run('G.player.weapon=1;G.player.face=1;');advance(heart,['shoot'],1);advance(heart,[],30);assert.equal(heart.game.run('G.level.gates[0].open'),true);
advance(heart,['right'],65);assert.equal(heart.game.run("hasCollectible('heart-ice')&&G.player.maxhp===30"),true);assert.equal(heart.game.writes,1);
advance(heart,['left'],170);advance(heart,[],40);assert.ok(heart.game.run('cx(G.player)')<2896);assert.equal(heart.game.run('G.player.y+26'),176);
heart.game.run('G.player.die()');advance(heart,[],170,{assertAlive:false});assert.equal(heart.game.run('G.level.gates[0].open'),true);assert.equal(heart.game.run('cx(G.player)'),1544);assert.equal(heart.game.run("G.ents.some(e=>e.permanent&&e.id==='heart-ice')"),false);
const heartReload=createGame({storage:Object.fromEntries(heart.game.store)});assert.equal(heartReload.run('loadGame()'),true);heartReload.run("startStage('ice')");assert.equal(heartReload.run("hasCollectible('heart-ice')&&!G.level.gates[0].open&&!G.ents.some(e=>e.permanent&&e.id==='heart-ice')"),true);
console.log('PASS Glacier: real base48/16px Heart ascent, wrong Buster/correct Blaze impact, acquisition/front-only return, retry gate/ownership and fresh saved revisit (section fixture)');

// Hanging row3 Icicles are above the flat-road baseline muzzle range. Each
// fixture starts on an explicit nearby pad, jumps to trigger, then fires during
// the short falling window with the ordinary Buster and actual player physics.
for(const starts of [[1088,1200],[3648,3760]]){
  const s=startFresh('ice');advance(s,[],180);s.game.run('window.icicleKills=[];const oldKill=Icicle.prototype.kill;Icicle.prototype.kill=function(){icicleKills.push(cx(this));oldKill.call(this);};');
  assert.equal(s.game.run('G.ents.filter(e=>e instanceof Icicle).every(e=>e.state===0)'),true,'safe initial waiting pads');
  for(const start of starts){
    s.game.run(`G.player.x=${start}-7;G.player.y=150;G.player.onGround=true;G.camx=${start}-128;`);
    advance(s,['jump'],1);assert.equal(s.game.run('G.ents.some(e=>e instanceof Icicle&&e.state===1&&Math.abs(cx(e)-cx(G.player))<28)'),true,'jump trigger');
    advance(s,[],38);assert.equal(s.game.run('G.ents.some(e=>e instanceof Icicle&&e.state===2&&Math.abs(cx(e)-cx(G.player))<28)'),true,'falling phase');
    for(let i=0;i<20;i++)advance(s,i%4===0?['shoot']:[],1);
  }
  assert.equal(s.game.run('icicleKills.length'),2);assert.equal(s.game.run('G.player.hp'),28);
}
console.log('PASS Glacier: four authored Icicles stay harmless on initial pads, then trigger by jump and die to real falling-phase Buster shots without damage (section fixtures)');

const attacks=createGame();attacks.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};startStage('ice');G.camx=G.level.bossRoomX;G.player.x=ROOM().l+12;G.player.y=150;
  const make=hp=>{const b=new Tortoise(ROOM().mid);b.y=148;b.hp=hp;b.onGround=true;b.start();G.eshots=[];return b;};
  for(const seed of [1,2,3,2026]){Math.random=srng(seed);const b=make(28),p=Array.from({length:18},()=>nextBossAttack(b,['spikes','spin','stomp']));for(let i=0;i<18;i+=3)a(new Set(p.slice(i,i+3)).size===3,'three per bag');for(let i=3;i<18;i+=3)a(p[i]!==p[i-1],'no seam repeats');}
  for(const hp of [28,14,13]){
    const idle=make(hp);for(let i=0;i<49;i++)idle.update();a(idle.ai==='idle','initial49');idle.update();a(idle.ai!=='idle','initial50');idle.recover();for(let i=0;i<(hp<14?22:40)-1;i++)idle.update();a(idle.ai==='idle','recoverywait');idle.update();a(idle.ai!=='idle','recovery boundary');
    const spikes=make(hp);spikes.setAI('spikes');const events=[];for(let i=0;i<82;i++){const n=G.eshots.length;spikes.update();if(G.eshots.length>n)events.push(i);}a(events.join(',')==='24,44,64'&&spikes.ai==='idle','spike times/end82');a(G.eshots.map(s=>cy(s)).join(',')==='158,170,146'&&G.eshots.every(s=>Number.isFinite(s.y)&&Math.abs(s.vx)===3.1&&s.dmg===3),'three finite stepped heights/speed/damage');
    const spin=make(hp);spin.setAI('spin');for(let i=0;i<6;i++)spin.update();a(!spin.shell&&spin.h===28,'open before6');spin.update();a(spin.shell&&spin.h===20&&spin.y===156,'closes6');for(let i=7;i<24;i++)spin.update();a(spin.vx===0,'stationary24');spin.update();a(Math.abs(spin.vx)===(hp<14?4.2:3.5),'rush24 healthspeed');for(let i=0;spin.ai==='spin'&&i<300;i++)spin.update();a(spin.ai==='recovery'&&spin.bounces===3&&!spin.shell&&spin.vx===0&&spin.aiT===0,'exact three bounces/unshelled recovery0');for(let i=0;i<29;i++)spin.update();a(spin.ai==='recovery'&&!spin.shell,'guaranteed29');spin.update();a(spin.ai==='idle'&&spin.aiT===0,'guaranteed30 then ordinary idle');
    const stomp=make(hp),x=stomp.x;stomp.setAI('warning');for(let i=0;i<23;i++)stomp.update();a(stomp.ai==='warning'&&stomp.warningT===23&&stomp.aiT===0&&stomp.x===x&&!G.eshots.length,'stationary23');stomp.update();a(stomp.ai==='stomp'&&stomp.aiT===0,'separate24');stomp.update();a(Math.abs(stomp.vy+5.95)<1e-9,'active0 launch-6.2 before gravity');let landed=false;for(let i=0;i<80&&stomp.ai==='stomp';i++){const before=stomp.onGround;stomp.update();if(!before&&stomp.onGround){a(stomp.landed&&G.eshots.length>0&&stomp.stompLane.w===40,'immediate real landing marks');landed=true;}}a(landed&&stomp.ai==='idle','landing/end80');
  }
  for(const hp of [28,13])for(const pos of [ROOM().l+7,ROOM().mid,ROOM().r-7])for(const seed of [1,2,3,2026]){Math.random=srng(seed);G.player.x=pos-7;const b=make(hp);b.markStomp();const lane=b.stompLane;a(lane.w===40&&lane.x>=ROOM().l&&lane.x+40<=ROOM().r&&(pos<ROOM().mid?lane.x>ROOM().mid:lane.x<ROOM().mid),'opposite interior lane');a(G.eshots.length===(hp<14?5:4),'eligible unique columns including low extra');a(G.eshots.every((s,i)=>s.o.delay===24+i*8&&s.dmg===3),'24+i8 delays');const xs=G.eshots.map(s=>cx(s));a(xs.every((x,i)=>xs.every((z,j)=>i===j||Math.abs(x-z)>=12)),'dedup spacing');for(let tick=0;tick<60;tick++)for(const s of G.eshots){s.update();a(s.x+s.w<=lane.x||s.x>=lane.x+40,'full40px remains free with jitter/width');if(s.t===s.o.delay-1)a(s.vy===0&&s.y===32,'no early drop');if(s.t===s.o.delay)a(s.vy===.3&&s.y===32.3,'exact drop boundary');}}
  for(const weapon of [7,3]){const shell=make(28);shell.setShell(true);a(shell.hurt({weapon,kind:'hive',x:shell.x,y:shell.y,w:8,h:8})==='deflect'&&shell.hp===28,'both weaknesses deflect in shell');for(const [ai,t] of [['spikes',23],['spikes',43],['spikes',63],['warning',23],['stomp',10]]){const b=make(28);b.setAI(ai);b.aiT=t;b.warningT=t;const released=new EShot('icicle',ROOM().mid,40,0,0,{delay:48,upd:fallingIcicle,drw:drawFallingIcicle,markX:ROOM().mid});G.eshots=[released];b.hurt({weapon,kind:'hive',x:b.x,y:b.y,w:8,h:8});a(b.hp===24&&b.inv===30&&b.stun===30&&b.ai==='idle'&&!b.stompLane&&b.warningT===0,'unshelled equal weakness/cancel');for(let i=0;i<30;i++){b.update();released.update();}a(b.stun===0&&b.ai==='idle'&&G.eshots[0]===released&&released.t===30&&released.vy===0,'emitted delayed Icicle timing preserved');}}
  const arms=make(28);arms.hurt({weapon:0,kind:'charge2',arms:true,x:arms.x,y:arms.y,w:8,h:8});a(arms.hp===24&&arms.inv===12,'Arms max4/nonweak12');
  const b=make(28);b.setAI('warning');const before=JSON.stringify(b,(k,v)=>k==='S'?undefined:v);let sounds=0,old=SFX;try{SFX=()=>sounds++;for(let i=0;i<8;i++)b.draw();}finally{SFX=old;}a(before===JSON.stringify(b,(k,v)=>k==='S'?undefined:v)&&!sounds,'read-only/silentdraw');
  for(const key of ['warnSpikes','warnSpinOpen','warnSpin','warnStomp']){const s=tortoiseSprites()[key];a(s.w===54&&s.h===44&&s.ax===26&&s.ay===43&&tortoiseSprites()[key]===s,'cached tell anchors');}
})()`);
console.log('PASS Glacier: bag seeds,28/14/13HP exact spikes/spin/recovery/stomp clocks and real landing; safe40px lanes/delay jitter at both edges, equal weakness/shell/cancellation/emitted delayed shots, Arms4 and tell cache/draw purity');
