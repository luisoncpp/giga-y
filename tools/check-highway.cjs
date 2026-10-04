'use strict';
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { startFresh, advance } = require('./stage-harness.cjs');
const JUMPS = [414, 594, 814, 862, 1074, 1186, 1838, 1906, 2094, 2622, 2702, 3130, 3886, 3950, 4110];
// Fixed authored join waypoints, using actual held keys/tick/Player physics.
// No position, HP, invulnerability, progression or weapon overrides occur here.
function traverse(isolateEnemies) {
  const session = startFresh('intro', { isolateEnemies });
  session.game.run('Math.random=srng(2026)');
  advance(session, [], 180);
  let ticks = 0;
  const step = (buttons = []) => {
    if (!isolateEnemies && ticks % 8 === 0) buttons.push('shoot');
    ticks++; advance(session, buttons, 1);
  };
  const go = x => {
    for (let i = 0; i < 1000; i++) { if (session.game.run('cx(G.player)') >= x) return; step(['right']); }
    throw Error('Route failed to reach waypoint ' + x);
  };
  const jump = x => {
    go(x);
    for (let i = 0; session.game.run("G.player.state!=='normal'"); i++) { assert.ok(i < 120, 'bounded hurt recovery'); step(); }
    step(); step(['right', 'jump']);
    for (let i = 0; i < 80; i++) {
      step(['right', 'jump']);
      if (session.game.run('G.player.onGround')) { step(['right']); return; }
    }
    throw Error('Jump did not land at ' + x);
  };
  const encounter = x => { go(x); if (!isolateEnemies) for (let i = 0; i < 160; i++) step(); };
  const charge = () => { if (!isolateEnemies) { advance(session, ['shoot'], 90); advance(session, [], 1); advance(session, [], 25); } };
  for (const x of JUMPS.slice(0, 6)) jump(x);
  encounter(1330); encounter(1580); jump(1838); charge(); charge(); jump(1906); jump(2094); encounter(2370);
  for (const x of [2622, 2702, 3130]) jump(x);
  encounter(3410); for (const x of [3886, 3950, 4110]) jump(x);
  go(4848); advance(session, ['right'], 20);
  assert.equal(session.game.run('G.phase'), 'door');
  assert.equal(session.game.run('G.checkpoint.x'), 4824);
  assert.equal(session.game.run('G.progress.collectibles.length'), 0);
  assert.equal(session.game.run('G.player.weapon'), 0);
  assert.equal(session.game.run('G.lives'), 3, 'zero deaths or retries on route');
  return session;
}
const geometry = traverse(true);
assert.equal(geometry.game.run('G.player.hp'), 28);
console.log('PASS Highway: enemy-isolated whole main route with real input, base jumps and no dash/position overrides');
const full = traverse(false);
for (let i = 0; full.game.run("G.phase!=='boss'"); i++) { assert.ok(i < 600, 'bounded actual door/entry/pose/fill'); advance(full, [], 1); }
assert.equal(full.game.run('G.boss.hp'), 28);
assert.equal(full.game.run('G.boss.state'), 'fight');
assert.equal(full.game.run('G.player.hp'), 28, 'authored supplies restored HP before arena');
for (let i = 0; full.game.run("G.phase==='boss'"); i++) {
  assert.ok(i < 1800, 'bounded baseline Buster clear');
  advance(full, i % 8 === 0 ? ['shoot'] : [], 1);
}
assert.equal(full.game.run('G.phase'), 'victory');
assert.equal(full.game.run('G.boss.hp'), 0);
assert.equal(full.game.run('G.lives'), 3);
const remainingHP = full.game.run('G.player.hp');
advance(full, [], 330);
assert.equal(full.game.run('G.state'), 'select');
assert.equal(full.game.run('G.progress.intro'), true);
assert.equal(full.game.run('G.progress.collectibles.length'), 0);
assert.equal(full.game.run('WPN.filter(w=>w.boss&&hasWeapon(w.index)).length'), 0);
assert.equal(full.game.run('STAGES.filter(s=>s.stage).length'), 8);
console.log('PASS Highway: seeded2026 full baseline28HP/Buster run with actual enemies, door, Goliath, victory and intro-only reward; remainingHP=' + remainingHP);

// Focused encounter fixtures position actors in the arena explicitly. They test
// exact clocks/projectiles and damage, independently of the whole player run.
const attacks = createGame();
attacks.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};startStage('intro');G.camx=G.level.bossRoomX;G.player.x=G.level.bossRoomX+35;G.player.y=150;
  const make=hp=>{const b=new Goliath(ROOM().mid);b.y=136;b.onGround=true;b.hp=hp;b.start();G.eshots=[];return b;};
  for(const seed of [1,2,3,2026]){Math.random=srng(seed);const b=make(28),picks=Array.from({length:32},()=>nextBossAttack(b,['walk','cannon','missile','jump']));
    for(let i=0;i<32;i+=4)a(new Set(picks.slice(i,i+4)).size===4,'bag includes each attack');for(let i=4;i<32;i+=4)a(picks[i]!==picks[i-1],'no bag seam repeat');}
  const sounds=[],oldSFX=SFX;SFX=n=>sounds.push(n);
  try{for(const hp of [28,14,13])for(const attack of ['walk','cannon','missile','jump']){
    const b=make(hp),x=b.x;b.face=-1;b.warn(attack);
    for(let i=0;i<23;i++)b.update();a(b.ai==='warning'&&b.aiT===0&&b.warningT===23&&b.x===x&&!G.eshots.length,'23 harmless stationary warning ticks');
    const before=JSON.stringify({x:b.x,y:b.y,ai:b.ai,aiT:b.aiT,warningT:b.warningT});for(let i=0;i<3;i++)b.draw();a(before===JSON.stringify({x:b.x,y:b.y,ai:b.ai,aiT:b.aiT,warningT:b.warningT}),'draw read-only');
    b.update();a(b.ai===attack&&b.aiT===0&&b.warningT===24&&!G.eshots.length,'warning24 ends before active0');
    const events=[],expectedJumpVX=clamp((cx(G.player)-cx(b))/52,-2.4,2.4);sounds.length=0;let count=0;
    while(b.ai!=='idle'&&count<100){const clock=b.aiT,n=G.eshots.length;b.update();if(G.eshots.length!==n)events.push([clock,G.eshots.length-n]);count++;
      if(attack==='jump'&&count===1){a(b.vy===-6.25,'jump launch -6.5 before .25 gravity');a(Math.abs(b.vx)<=2.4&&Math.abs(b.vx-expectedJumpVX)<1e-9,'jump divisor52 clamp');}}
    a(b.ai==='idle'&&b.cool===(hp<14?26:44),'recovery idle threshold');
    if(attack==='cannon'){a(JSON.stringify(events)==='[[12,3],[34,3]]'&&count===58,'two cannon volleys/end58');for(const shot of G.eshots)a(shot.dmg===3&&Math.abs(Math.hypot(shot.vx,shot.vy)-2.3)<1e-9,'cannon speed/damage');}
    if(attack==='missile'){a(JSON.stringify(events)==='[[10,1],[34,1]]'&&count===70,'missiles/end70');for(const shot of G.eshots)a(shot.dmg===3&&shot.life===260&&shot.upd===homingMissile,'missile contract');}
    if(attack==='walk')a(count===70&&sounds.filter(n=>n==='stomp').length===2&&Math.abs(b.x-x+49)<1e-8,'walk .7/two24-tick footsteps/end70');
    if(attack==='jump')a(G.eshots.length===2&&G.eshots.every(s=>s.dmg===3&&Math.abs(s.vx)===2.6&&s.upd===groundWave),'two landing waves');
  }}finally{SFX=oldSFX;}
  for(const hp of [28,14,13]){const b=make(hp);for(let i=0;i<49;i++)b.update();a(b.ai==='idle','initial idle49');b.update();a(b.ai==='warning','initial idle50');b.recover();const cool=hp<14?26:44;for(let i=0;i<cool-1;i++)b.update();a(b.ai==='idle','full recovery idle');b.update();a(b.ai==='warning','lowHP changes only idle');}
  const wall=make(28);wall.x=ROOM().l;wall.face=-1;wall.setAI('walk');wall.update();a(wall.ai==='idle'&&wall.vx===0,'walk recovers on wall');
  for(const [kind,arms,damage] of [['pellet',false,1],['charge1',false,2],['charge2',false,3],['charge2',true,4]]){const b=make(28);b.hurt({weapon:0,kind,arms,x:b.x,y:b.y,w:4,h:4});a(b.hp===28-damage&&b.inv===12&&!b.weaknesses.length,'Goliath Buster/no weakness');}
  for(let weapon=1;weapon<9;weapon++){const b=make(28);b.hurt({weapon,x:b.x,y:b.y,w:4,h:4});a(b.hp===27&&b.inv===12,'special flat1');}
  const art=goliathSprites();for(const key of ['warnWalk','warnCannon','warnMissile','warnJump']){const s=art[key];a(s.w===54&&s.h===50&&s.ax===26&&s.ay===49,'tell sprite anchors');a(goliathSprites()[key]===s,'tell sprite cache');}
})()`);
console.log('PASS Highway: four bag seeds; all four exact warning/active attacks at28/14/13HP; idle/wall/damage/read-only draw/anchor contracts');

// Section-only platform fixture: explicitly position Nova on the safe lower
// waiting pad and set traversal age0. Boarding, both-axis carry, and dismount
// then use real keys and physics; no support or position correction follows.
for(const dismount of [false,true]){
  const s=startFresh('intro',{isolateEnemies:true});advance(s,[],180);
  s.game.run('G.player.x=3653;G.player.y=150;G.player.onGround=true;G.level.playAge=0;G.ents.find(e=>e.worldPlatform).update();G.camx=3550;');
  advance(s,['right','jump'],19);advance(s,['jump'],30);advance(s,[],26);
  assert.equal(s.game.run('G.player.y+26'),160);assert.equal(s.game.run('!!G.player.ride'),true);
  assert.equal(s.game.run('worldGimmickState(G.player.ride.meta,G.level.playAge)'),'dwell0');
  advance(s,[],105);assert.equal(s.game.run('G.player.y+26'),64);assert.equal(s.game.run('G.player.ride.y'),64);
  assert.equal(s.game.run('worldGimmickState(G.player.ride.meta,G.level.playAge)'),'dwell1');
  if(dismount){advance(s,['right','jump'],50);assert.equal(s.game.run('G.player.y+26'),96);assert.equal(s.game.run('!!G.player.ride'),false);assert.ok(s.game.run('cx(G.player)')>3744);}
  else{advance(s,[],120);assert.equal(s.game.run('G.player.y+26'),160);assert.equal(s.game.run('G.player.ride.y'),160);}
}
console.log('PASS Highway: real-input lift boarding/both endpoint waits/full return ride and upper-shelf dismount (explicit section fixture)');

// Static checks establish authored support/marker contracts, not playability.
const map=createGame();
map.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)},d=LEVEL_DATA.intro;startStage('intro');const L=G.level;
  a(L.w===320&&d.chunks.length===20&&new Set(d.chunks.map(c=>c.join(''))).size===20,'twenty distinct authored screens');
  a(d.chunks.every(c=>c.length===14&&c.every(r=>r.length===16)),'screen dimensions');
  for(let screen=0;screen<19;screen++)for(const c of [0,1,14,15])a(tileAt2(L,screen*16+c,11)===T_SOLID,'safe floor joins');
  for(const [c,y,k] of [[13,10,'w'],[22,10,'w'],[45,10,'e'],[60,5,'f'],[90,10,'h'],[94,10,'e'],[106,10,'w'],[124,8,'t'],[140,10,'r'],[155,10,'w'],[158,10,'E'],[172,6,'P'],[181,3,'I'],[188,3,'I'],[204,5,'f'],[211,10,'e'],[220,10,'h'],[250,7,'t'],[263,10,'r'],[277,10,'w'],[284,10,'h'],[294,10,'E'],[298,10,'P'],[315,10,'B']])a(L.spawns.some(s=>s.k===k&&s.x===c*16+8&&s.y===(y+1)*16),'manifest marker '+c);
  for(const first of [38,68,75,196])for(let c=first;c<first+3;c++)for(let y=11;y<14;y++)a(tileAt2(L,c,y)===T_EMPTY,'open three-tile gap');
  a(L.start.x===40&&L.checkpoints[0].x===1544&&L.checkpoints[1].x===3336&&L.door.col===304,'start/checkpoint/shutter anchors');
  a(!L.permanents.length&&L.spawns.filter(s=>s.k==='I').length===2,'no permanent secrets/two Icicles');
  const lift=L.gimmicks[0];a(lift.centerX0===3688&&lift.centerX1===3688&&lift.topY0===160&&lift.topY1===64,'lift exact top anchors');
  for(const x of [234,235,236,237])a(tileAt2(L,x,6)===T_ALT&&tileAt2(L,x,11)===T_SOLID,'upper arrival shelf/recovery road');
})()`);
console.log('PASS Highway: distinct authored screens, joins, exact manifest spawns/gaps/checkpoints/lift/shelf, no permanent secrets');

for(const center of [80,1544,3320,3336,4848]){
  const s=startFresh('intro',{isolateEnemies:true});advance(s,[],180);
  // Explicit section positioning to exercise each checkpoint boundary/retry.
  s.game.run(`G.player.x=${center}-7;G.player.y=150;G.player.onGround=true;G.energy[1]=9;const supply=G.level.spawns.find(sp=>sp.k==='e');const item=spawnEntity(supply);item.spawn=supply;item.collect(G.player);`);
  advance(s,[],1);
  if(center===4848){advance(s,['right'],20);for(let i=0;s.game.run("G.phase!=='boss'");i++){assert.ok(i<600);advance(s,[],1);}}
  const expected=center===4848?4824:center>=3336?3336:center>=1544?1544:40;
  s.game.run('G.player.die()');advance(s,[],170,{assertAlive:false});
  assert.equal(s.game.run('cx(G.player)'),expected);assert.equal(s.game.run('G.player.hp'),28);assert.equal(s.game.run('G.player.weapon'),0);
  assert.equal(s.game.run('G.lives'),2);assert.equal(s.game.run('G.energy[1]'),9);assert.equal(s.game.run("G.level.spawns.find(sp=>sp.k==='e').gone"),true);
  assert.equal(s.game.run('G.level.playAge'),0);assert.equal(s.game.run('G.ents.find(e=>e.worldPlatform).y'),160);
  if(center===4848)assert.equal(s.game.run('G.level.door.h'),48);
  advance(s,[],180);assert.equal(s.game.run('G.player.state'),'normal');assert.equal(s.game.run('G.player.hp'),28);
}
console.log('PASS Highway: explicit before/after both checkpoint and boss-room deaths, actual170-tick retry, fullHP/Buster/ammo/supply preservation and lift reset');

const icicles=startFresh('intro');advance(icicles,[],180);
// Section-only flat-road positioning; hanging Icicles are not reachable by a
// baseline upward jump muzzle. Trigger each, then shoot during its real fall.
icicles.game.run('G.player.x=2833;G.player.y=150;G.player.onGround=true;G.camx=2750;window.icicleKills=[];const originalIcicleKill=Icicle.prototype.kill;Icicle.prototype.kill=function(){icicleKills.push(cx(this));originalIcicleKill.call(this);};');
advance(icicles,[],30);
assert.equal(icicles.game.run('G.ents.find(e=>e instanceof Icicle).state'),0,'safe initial waiting pad');
for(const target of [2880,2992]){
  while(icicles.game.run('cx(G.player)')<target)advance(icicles,['right'],1);
  assert.equal(icicles.game.run('G.ents.find(e=>e instanceof Icicle&&Math.abs(cx(e)-cx(G.player))<28).state'),1,'actual trigger');
  advance(icicles,[],38);for(let i=0;i<24;i++)advance(icicles,i%4===0?['shoot']:[],1);
}
assert.deepEqual(Array.from(icicles.game.run('icicleKills')),[2904,3016]);assert.equal(icicles.game.run('G.player.hp'),28);
console.log('PASS Highway: both Icicles trigger then die to actual falling-phase Buster hits; initial pad safe, no player damage (section fixture)');

const over=startFresh('intro',{isolateEnemies:true});advance(over,[],180);
// Explicit recovery setup models earned progress from another stage, depleted
// energy, an active CP and collected supply; death/GameOver/Continue are real.
over.game.run("G.progress.intro=true;G.progress.mantis=true;G.progress.collectibles=['armor-body'];G.player.x=3329;G.player.y=150;G.player.onGround=true;G.energy[1]=3;const sp=G.level.spawns.find(s=>s.k==='e'),item=spawnEntity(sp);item.spawn=sp;item.collect(G.player);window.previousLevel=G.level;G.lives=0;");
advance(over,[],1);over.game.run('G.player.die()');advance(over,[],170,{assertAlive:false});
assert.equal(over.game.run('G.state'),'gameover');assert.equal(over.game.run('G.lives'),-1);
advance(over,[],40,{assertAlive:false});advance(over,['jump'],1,{assertAlive:false});assert.equal(over.game.run('G.state'),'stageintro');
advance(over,[],31,{assertAlive:false});advance(over,['jump'],1);advance(over,[],180);
assert.equal(over.game.run('G.state'),'play');assert.equal(over.game.run('G.lives'),2);assert.equal(over.game.run('G.checkpoint'),null);
assert.equal(over.game.run('G.level!==previousLevel'),true);assert.equal(over.game.run("G.level.spawns.find(s=>s.k==='e').gone"),false);
assert.equal(over.game.run('G.energy.every(n=>n===28)'),true);assert.equal(over.game.run("G.progress.mantis&&hasCollectible('armor-body')"),true);
assert.equal(over.game.run('G.player.hp===G.player.maxhp&&G.player.weapon===0'),true);assert.equal(over.game.run('cx(G.player)'),40);
console.log('PASS Highway: real GameOver/Continue/reveal reload resets checkpoint/supplies/ammo/lift while retaining earned campaign equipment');

for(const seed of [1,2,3]){
  const s=startFresh('intro');
  // Arena-only setup at actual door-arrival coordinates. No health, upgrades or
  // damage rules are altered; three additional bag orders get real Buster input.
  s.game.run(`Math.random=srng(${seed});G.phase='boss';G.player.state='normal';G.player.x=4887.5;G.player.y=150;G.player.onGround=true;G.player.face=1;G.camx=4864;G.ents=[];G.boss=new Goliath(5048);G.boss.y=136;G.boss.hp=28;G.boss.start();G.boss.onGround=true;G.ents.push(G.boss);`);
  for(let i=0;s.game.run("G.phase==='boss'");i++){assert.ok(i<1800);advance(s,i%8===0?['shoot']:[],1);}
  assert.equal(s.game.run('G.phase'),'victory');assert.equal(s.game.run('G.boss.hp'),0);assert.equal(s.game.run('G.lives'),3);
}
console.log('PASS Highway: three additional seeded arena-only baseline Buster clears, without upgrades/deaths/damage overrides');
