'use strict';
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { startFresh, advance } = require('./stage-harness.cjs');
const { mainRoute, section, rideUp, pierSlideRoute, pierClimbRoute, serviceRoomRoute, cutoffDeckRoute } = require('./highway-route.cjs');

const geometry = mainRoute({ isolateEnemies: true });
assert.equal(geometry.state().hp, 28);
console.log('PASS Highway: enemy-isolated whole route (pothole, give-way drop, ride lifts, slab bridges, climb, craters) with real input, base jumps, no dash/position overrides');
const full = mainRoute();
const fs = full.s;
for (let i = 0; fs.game.run("G.phase!=='boss'"); i++) { assert.ok(i < 600, 'bounded actual door/entry/pose/fill'); advance(fs, [], 1); }
assert.equal(fs.game.run('G.boss.hp'), 28);
for (let i = 0; fs.game.run("G.phase==='boss'"); i++) {
  assert.ok(i < 2200, 'bounded baseline Buster clear');
  advance(fs, i % 8 === 0 ? ['shoot'] : [], 1);
}
assert.equal(fs.game.run('G.phase'), 'victory');
assert.ok(fs.game.run('G.lives') >= 3);
const remainingHP = fs.game.run('G.player.hp');
advance(fs, [], 330);
assert.equal(fs.game.run('G.state'), 'select');
assert.equal(fs.game.run('G.progress.intro'), true);
assert.equal(fs.game.run('G.progress.collectibles.length'), 0);
assert.equal(fs.game.run('WPN.filter(w=>w.boss&&hasWeapon(w.index)).length'), 0);
assert.equal(fs.game.run('STAGES.filter(s=>s.stage).length'), 8);
console.log('PASS Highway: seeded2026 full baseline28HP/Buster run with actual enemies and debris, door, Goliath, victory and intro-only reward; remainingHP=' + remainingHP);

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

// Secrets: both extra lives are reached with base-kit movement only.
for (const [name, run] of [['pier alcove (slide)', pierSlideRoute], ['pier alcove (wall kicks)', pierClimbRoute], ['service room', serviceRoomRoute], ['cut-off deck', cutoffDeckRoute]]) {
  const d = run();
  assert.equal(d.s.game.run('G.lives'), 4, name + ' extra life');
  assert.equal(d.state().hp, 28, name + ' no damage');
}
console.log('PASS Highway: pier alcove by wall slide and by wall kicks, service room under the slab patch, cut-off deck by dash jump and kick, each with an extra life and a base-kit exit');

// Stopping on a lethal slab bridge drops Nova into the visible sinkhole.
const stop = section(2320, 368);
stop.go(2350);
for (let i = 0; i < 90 && stop.s.game.run("G.player.state!=='dead'"); i++) advance(stop.s, [], 1, { assertAlive: false });
assert.equal(stop.s.game.run('G.player.state'), 'dead');
console.log('PASS Highway: standing still on the sinkhole slabs is lethal');

// The deck lip overhangs a recess, so the climb cannot be skipped by wall-kicking from the street.
for (const x of [2630, 2720]) {
  const k = section(x, 368);
  assert.throws(() => k.climbWall('right', 176, 'left', 'skip climb'), /fell back|expected feet|no landing/);
  assert.equal(k.s.game.run('G.player.y+26<=368&&G.player.y+26>208'), true, 'still below the deck');
}
console.log('PASS Highway: the climb wall cannot be wall-kicked from the street');

// The collapsed wall reaches the road and the map top is solid: kicking up it never leaves the screen or crosses it.
const top = section(1240, 176);
let minY = Infinity, hold = 14;
for (let i = 0; i < 400; i++) {
  const p = top.state();
  minY = Math.min(minY, p.y);
  if (hold === 0 && p.wall === -1) { top.step(['left']); hold = 12; }
  const buttons = ['left']; if (hold > 0) { buttons.push('jump'); hold--; }
  top.step(buttons);
}
assert.ok(minY >= 0, 'never above the map top: ' + minY);
assert.ok(top.state().x > 1232, 'still east of the wall');
console.log('PASS Highway: wall kicks up the collapsed wall stop at the map top and never cross it');

// A missed climb step lands on the street; the ride lift comes back down for another try.
const miss = section(2470, 368);
rideUp(miss, 'highway-climb-lift', 2512, 272);
miss.wait('G.player.onGround&&G.player.y+26===368', 'walk off the lift top onto the street', 200, ['right']);
miss.go(2470, 'left');
miss.wait("(()=>{const p=G.ents.find(e=>e.meta&&e.meta.id==='highway-climb-lift');return p&&Math.abs(p.y-368)<1;})()", 'lift returns', 400);
rideUp(miss, 'highway-climb-lift', 2512, 272);
assert.equal(miss.state().hp, 28);
console.log('PASS Highway: missed climb step lands on the street and the ride lift returns for a retry');

// Cracked wall cache: Buster pellets deflect, a full charge breaks it, the break survives retry.
const cache = section(1800, 368);
const crackCells = '[21,22].map(r=>tileAt2(G.level,114,r))';
advance(cache.s, ['shoot'], 1); advance(cache.s, [], 40);
assert.equal(cache.s.game.run(crackCells + '.every(isSolidT)'), true, 'pellet leaves the cracked wall');
advance(cache.s, ['shoot'], 95); advance(cache.s, [], 30);
assert.equal(cache.s.game.run(crackCells + '.every(t=>t===T_EMPTY)'), true, 'full charge breaks every cell');
cache.go(1860); cache.wait("G.level.spawns.find(s=>s.k==='E'&&s.x===1864).gone", 'cache supply', 60);
cache.s.game.run('G.player.die()'); advance(cache.s, [], 170, { assertAlive: false });
assert.equal(cache.s.game.run(crackCells + '.every(t=>t===T_EMPTY)'), true, 'broken wall stays open after retry');
console.log('PASS Highway: cracked wall deflects pellets, breaks to a full charge, cache supply, stays open after retry');

for (const [x, feet] of [[1230, 368], [2476, 368], [3372, 176]]) {
  const d = section(x, feet);
  d.step(); const cp = d.s.game.run('G.checkpoint.x');
  d.s.game.run('G.player.die()'); advance(d.s, [], 170, { assertAlive: false }); advance(d.s, [], 180);
  assert.equal(d.state().x, cp); assert.equal(d.state().hp, 28); assert.equal(d.state().feet, feet);
  assert.equal(d.s.game.run("G.level.gimmicks.filter(g=>g.kind==='collapse').every(g=>g.state!=='fallen')"), true, 'slabs restored on retry');
}
console.log('PASS Highway: all three checkpoints retry to safe full-health standing starts with slabs restored');

const over = section(3372, 176);
over.s.game.run("G.progress.mantis=true;G.progress.collectibles=['armor-body'];G.lives=0;G.player.die()");
advance(over.s, [], 170, { assertAlive: false });
assert.equal(over.s.game.run('G.state'), 'gameover');
advance(over.s, [], 40, { assertAlive: false }); advance(over.s, ['jump'], 1, { assertAlive: false });
advance(over.s, [], 31, { assertAlive: false }); advance(over.s, ['jump'], 1); advance(over.s, [], 180);
assert.equal(over.s.game.run('G.state'), 'play');
assert.equal(over.s.game.run('G.lives'), 2);
assert.equal(over.s.game.run('G.checkpoint'), null);
assert.equal(over.s.game.run("G.player.hp===G.player.maxhp&&G.player.weapon===0&&cx(G.player)===40&&hasCollectible('armor-body')"), true);
assert.equal(over.s.game.run('G.energy.every(n=>n===28)&&[21,22].every(r=>isSolidT(tileAt2(G.level,114,r)))'), true);
console.log('PASS Highway: GameOver/Continue reloads the stage (checkpoint, ammo, cracked wall) and keeps earned equipment');

// Static checks establish authored contracts, not playability.
const map = createGame();
map.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)},d=LEVEL_DATA.intro;startStage('intro');const L=G.level;
  a(L.w===320&&L.h===28&&d.chunks.length===20&&d.chunks.every(c=>c.length===28&&c.every(r=>r.length===16)),'320x28 map in 16-column chunks');
  a(!L.permanents.length&&!L.gates.length&&!L.controls.length,'no permanents, gates or controls');
  a(L.start.x===40&&L.start.y===176&&L.door.col===304&&L.bossRoomY===0,'start and arena');
  a(JSON.stringify(L.checkpoints.map(c=>[c.x,c.y]).sort((p,q)=>p[0]-q[0]))==='[[1224,368],[2472,368],[3368,176]]','checkpoints');
  a(L.spawns.filter(s=>s.k==='L').length===3&&L.spawns.filter(s=>s.k==='I').length===3,'two extra lives, three debris');
  for(const c of [124,125,126])for(let y=23;y<28;y++)a(tileAt2(L,c,y)===T_EMPTY,'open sinkhole '+c);
  for(const c of [146,147,148,149,150,151])for(let y=24;y<28;y++)a(tileAt2(L,c,y)===T_EMPTY,'open sinkhole under slabs '+c);
  for(const c of [182,183,184,200,201,202,203,204,205,254,255,256,257,258,259])a(tileAt2(L,c,12)===T_SPIKE,'visible rebar under crater '+c);
  for(const c of [52,53,62,73])for(let y=13;y<23;y++)a(tileAt2(L,c,y)===T_EMPTY,'deck opening drops to the street '+c);
  for(const c of [52,53,62,73])a(tileAt2(L,c,23)===T_SOLID,'dry street under deck opening '+c);
})()`);
console.log('PASS Highway: 320x28 structure, no permanents/gates, checkpoints, open sinkholes, visible rebar under craters, dry landings under deck openings');

for(const seed of [1,2,3]){
  const s=startFresh('intro');
  // Arena-only setup at actual door-arrival coordinates. No health, upgrades or
  // damage rules are altered; three additional bag orders get real Buster input.
  s.game.run(`Math.random=srng(${seed});G.phase='boss';G.player.state='normal';G.player.x=4887.5;G.player.y=150;G.player.onGround=true;G.player.face=1;G.camx=4864;G.ents=[];G.boss=new Goliath(5048);G.boss.y=136;G.boss.hp=28;G.boss.start();G.boss.onGround=true;G.ents.push(G.boss);`);
  for(let i=0;s.game.run("G.phase==='boss'");i++){assert.ok(i<1800);advance(s,i%8===0?['shoot']:[],1);}
  assert.equal(s.game.run('G.phase'),'victory');assert.equal(s.game.run('G.boss.hp'),0);assert.equal(s.game.run('G.lives'),3);
}
console.log('PASS Highway: three additional seeded arena-only baseline Buster clears, without upgrades/deaths/damage overrides');
