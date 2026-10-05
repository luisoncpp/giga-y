'use strict';
const assert=require('node:assert/strict');
const {createGame}=require('./game-harness.cjs');
const {startFresh,advance}=require('./stage-harness.cjs');
function foundryRoute(isolateEnemies){
  const s=startFresh('fire',{isolateEnemies});s.game.run('Math.random=srng(2026)');advance(s,[],180);let t=0;
  const step=(bs=[])=>{if(!isolateEnemies&&t%8===0)bs.push('shoot');t++;advance(s,bs,1);};
  const go=x=>{for(let i=0;i<1500;i++){if(s.game.run('cx(G.player)')>=x)return;step(['right']);}throw Error('stuck waypoint '+x);};
  const jump=(x,charged=false)=>{
    go(x);for(let i=0;s.game.run("G.player.state!=='normal'");i++){assert.ok(i<120);step();}
    if(charged){advance(s,['shoot'],90);}else step();
    for(let i=0;i<80;i++){
      const buttons=['right','jump'];if(charged&&i<38)buttons.push('shoot');
      if(charged)advance(s,buttons,1);else step(buttons);
      if(i&&s.game.run('G.player.onGround')){step(['right']);return;}
    }throw Error('jump failed '+x);
  };
  const encounter=x=>{go(x);if(!isolateEnemies)for(let i=0;i<160;i++)step();};
  const charge=()=>{if(!isolateEnemies){advance(s,['shoot'],90);advance(s,[],1);advance(s,[],25);}};
  const carrier=start=>{
    go(start-36);
    for(let i=0;i<300;i++){
      if(s.game.run(`(()=>{const g=G.level.gimmicks.find(g=>g.centerX0===${start});return worldGimmickState(g,G.level.playAge)==='dwell0'&&(G.level.playAge-60)%240<3;})()`))break;
      assert.ok(i<299,'bounded safe carrier wait');step();
    }
    advance(s,['right','jump'],24);advance(s,['jump'],16);assert.equal(s.game.run('!!G.player.ride'),true);
    for(let i=0;i<100;i++){if(s.game.run("worldGimmickState(G.player.ride.meta,G.level.playAge)==='dwell1'"))break;assert.ok(i<99);advance(s,[],1);}
    assert.equal(s.game.run('G.player.ride.x+16'),start+128);go(start+180);
  };
  jump(348);encounter(535);jump(558);jump(606);jump(910);charge();charge();carrier(1096);jump(1372);
  encounter(1580);jump(1822);encounter(2070);encounter(2650);jump(2958);charge();charge();carrier(3144);
  encounter(3410);encounter(3730);jump(3916);jump(4156,!isolateEnemies);if(isolateEnemies)jump(4230);else{go(4248);advance(s,[],60);advance(s,['left'],10);step();advance(s,['jump'],12);advance(s,['right','jump'],42);}jump(4366);encounter(4490);
  go(4848);advance(s,['right'],20);assert.equal(s.game.run('G.phase'),'door');assert.equal(s.game.run('G.lives'),3);
  assert.equal(s.game.run('G.progress.collectibles.length'),0);assert.equal(s.game.run('G.player.weapon'),0);
  return s;
}
const geometry=foundryRoute(true);assert.equal(geometry.game.run('G.player.hp'),28);
console.log('PASS Foundry: enemy-isolated whole main route, actual base four-tile jumps and two carrier rides, no dash/position/HP overrides');
const full=foundryRoute(false);
console.log('PASS Foundry: seeded2026 actual-enemy baseline Buster traversal through both carrier rides/closed-vault underpasses to shutter; HP='+full.game.run('G.player.hp'));







for(let i=0;full.game.run("G.phase!=='boss'");i++){assert.ok(i<600);advance(full,[],1);}
full.game.run('Math.random=srng(2026)'); // Recorded independent encounter seed.
for(let i=0;full.game.run("G.phase==='boss'");i++){assert.ok(i<2200);const b=[];if(i%34!==33)b.push('shoot');if(i%60<35)b.push('jump');const f=full.game.run('sign(cx(G.boss)-cx(G.player))');if(full.game.run('G.player.face')!==f)b.push(f<0?'left':'right');advance(full,b,1);}
assert.equal(full.game.run('G.phase'),'victory');assert.equal(full.game.run('G.lives'),3);
console.log('PASS Foundry: real entry/fill and seeded baseline Buster Mantis clear; HP='+full.game.run('G.player.hp'));
advance(full,[],330);assert.equal(full.game.run('G.state'),'weaponget');assert.equal(full.game.run('G.progress.mantis'),true);assert.equal(full.game.run('hasWeapon(1)'),true);assert.equal(full.game.run('G.progress.collectibles.length'),0);
advance(full,[],91);advance(full,['jump'],1);assert.equal(full.game.run('G.state'),'select');
console.log('PASS Foundry: real fire clear/Blaze reward/selection lifecycle');

// Explicit section positioning at dry approach pads. Thereafter actual keys,
// Player collision and weapon projectiles open, enter and leave both vaults.
for(const [id,start,weapon,floor,target] of [['heart-fire',2432,2,96,2664],['armor-arms',3616,8,128,3784]]){
  const s=startFresh('fire',{isolateEnemies:true});advance(s,[],180);
  s.game.run(`G.player.x=${start}-7;G.player.y=150;G.player.onGround=true;G.camx=${start}-128;G.progress.tortoise=true;G.progress.beetle=true;`);
  advance(s,['right','jump'],40);assert.equal(s.game.run('G.player.y+26'),128,'full base48px shelf jump');
  if(weapon===2){advance(s,['right'],2);advance(s,['right','jump'],40);assert.equal(s.game.run('G.player.y+26'),112);advance(s,[],1);advance(s,['right','jump'],40);advance(s,[],40);}
  assert.equal(s.game.run('G.player.y+26'),floor);
  // Buster at the accessible firing shelf must leave the gate solid.
  advance(s,['shoot'],1);advance(s,[],20);assert.equal(s.game.run(`G.level.gates.find(g=>g.id==='${id}-gate').open`),false);
  s.game.run(`G.player.weapon=${weapon}`);advance(s,['shoot'],1);advance(s,[],40);
  assert.equal(s.game.run(`G.level.gates.find(g=>g.id==='${id}-gate').open`),true,'actual orbit/orb gate contact');
  const writes=s.game.writes;
  for(let i=0;s.game.run('cx(G.player)')<target;i++){assert.ok(i<150);advance(s,['right'],1);}
  advance(s,[],3);assert.equal(s.game.run(`hasCollectible('${id}')`),true);assert.equal(s.game.writes,writes+1,'acquisition saves once');
  if(weapon===2)assert.equal(s.game.run('G.player.maxhp'),30);else assert.equal(s.game.run('G.player.ch1===24&&G.player.ch2===64'),true);
  advance(s,['left'],100);advance(s,[],70);assert.ok(s.game.run('cx(G.player)')<(weapon===2?2592:3712),'return through opened front gate');
  const level=s.game.run('G.level');s.game.run('G.player.die()');advance(s,[],170,{assertAlive:false});
  assert.equal(s.game.run(`G.level.gates.find(g=>g.id==='${id}-gate').open`),true);assert.equal(s.game.run('G.level.playAge'),0);assert.equal(s.game.run('cx(G.player)'),weapon===2?1544:3336);
  assert.equal(s.game.run(`G.ents.some(e=>e.permanent&&e.id==='${id}')`),false,'retry suppresses owned pickup');
  const reload=createGame({storage:Object.fromEntries(s.game.store)});assert.equal(reload.run("loadGame()"),true);reload.run("startStage('fire')");
  assert.equal(reload.run(`hasCollectible('${id}')&&!G.ents.some(e=>e.permanent&&e.id==='${id}')`),true);
  assert.equal(reload.run('G.level.gates.every(g=>!g.open)'),true,'fresh visit reconstructs closed gates');
}
console.log('PASS Foundry: actual base48/16px optional ascent, wrong Buster/real Cryo orbit and Gravity orb opening, secret acquisition/save/front return/retry/reload suppression (section fixtures)');

// Actual projectile paths, separate from player route: launch Cryo from a dry
// exterior shelf and place an expired Gravity orb outside the Arms latch.
const paths=createGame();paths.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};startStage('fire');G.phase='play';G.player.state='normal';G.camx=2460;G.player.x=2557;G.player.y=70;G.player.face=1;G.player.weapon=2;G.progress.tortoise=true;G.player.fire();G.player.fire();
  for(let i=0;i<20&&!G.level.gates[0].open;i++)updatePlayerShots();a(G.level.gates[0].open,'launched Cryo opens Heart gate');
  G.camx=3600;const orb=new PShot('gravityOrb',3680,112,1);orb.makeGravityField();G.pshots=[orb];updatePlayerShots();a(G.level.gates[1].open,'radius40 field reaches Arms gate');
  a(tileAt(162,4)===T_EMPTY&&tileAt(162,5)===T_EMPTY&&tileAt(232,6)===T_EMPTY&&tileAt(232,7)===T_EMPTY,'all gate cells clear atomically');
})()`);
console.log('PASS Foundry: launched Cryo and Gravity40px field paths clear complete installed gate rectangles (explicit projectile fixture)');

const attacks=createGame();attacks.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};startStage('fire');G.camx=G.level.bossRoomX;G.player.x=G.level.bossRoomX+35;G.player.y=150;
  const make=hp=>{const b=new Mantis(ROOM().mid);b.y=142;b.onGround=true;b.hp=hp;b.start();G.eshots=[];return b;};
  for(const seed of [1,2,3,2026]){Math.random=srng(seed);const b=make(28),p=Array.from({length:24},()=>nextBossAttack(b,['hop','slash','crescent','leap']));for(let i=0;i<24;i+=4)a(new Set(p.slice(i,i+4)).size===4,'four attacks per bag');for(let i=4;i<24;i+=4)a(p[i]!==p[i-1],'no seam repeat');}
  for(const hp of [28,14,13]){
    const idle=make(hp);for(let i=0;i<49;i++)idle.update();a(idle.ai==='idle','initial49');idle.update();a(idle.ai!=='idle','initial50');idle.recover();for(let i=0;i<(hp<14?18:34)-1;i++)idle.update();a(idle.ai==='idle','recovery wait');idle.update();a(idle.ai!=='idle','recovery boundary');
    for(const attack of ['hop','leap']){const b=make(hp),x=b.x;b.warningAttack=attack;b.setAI('warning');for(let i=0;i<23;i++)b.update();a(b.ai==='warning'&&b.aiT===0&&b.warningT===23&&b.x===x&&!G.eshots.length,'harmless23');b.update();a(b.ai===attack&&b.aiT===0,'separate24 warning');
      const vx=attack==='leap'?((cx(b)<ROOM().mid?ROOM().r-30:ROOM().l+30)-cx(b))/56:-1.9,events=[];let n=0,maxHops=0;
      while(b.ai!=='idle'&&n<160){const clock=b.aiT,shots=G.eshots.length;b.update();maxHops=Math.max(maxHops,b.hops);if(G.eshots.length>shots)events.push(clock);if(n===0)a(Math.abs(b.vy-(attack==='hop'?-3.95:-6.75))<1e-9&&Math.abs(b.vx-vx)<1e-9,'exact launch before gravity');n++;}
      a(b.ai==='idle','landing recovery');if(attack==='hop')a(maxHops===2&&!events.length,'exactly two jumps');else{a(events.join(',')==='18,28,38','three aimed airborne shots');a(G.eshots.every(s=>s.dmg===3&&Math.abs(Math.hypot(s.vx,s.vy)-3)<1e-9),'leap projectile speed/damage');}}
    const crescent=make(hp);crescent.setAI('crescent');let events=[];for(let i=0;i<58;i++){const n=G.eshots.length;crescent.update();if(G.eshots.length>n)events.push(i);}a(crescent.ai==='idle'&&events.join(',')===(hp<14?'24,42':'24'),'crescent health clock/end58');a(G.eshots.every(s=>Math.abs(s.vx)===2.6&&s.vy===-3.4&&s.dmg===3&&s.upd===fireArc),'arc contract');
    const arc=G.eshots[0];G.eshots=[];arc.y=ROOM().floor-arc.h;arc.vy=0;fireArc(arc);a(arc.vy===.18&&arc.dead&&G.eshots.length===2&&G.eshots.every(s=>Math.abs(s.vx)===2.4&&s.dmg===3),'gravity and two floor flames');
    const slash=make(hp);slash.setAI('slash');const x=slash.x;for(let i=0;i<24;i++)slash.update();a(slash.ai==='slash'&&slash.aiT===24&&slash.x===x,'24 stationary combined windup');slash.update();a(Math.abs(slash.vx)===4.4,'rush starts24');for(let i=0;i<80&&slash.ai!=='idle';i++)slash.update();a(slash.ai==='idle','rush recovers on wall');
    const timed=make(hp);timed.setAI('slash');timed.physics=()=>{};timed.atWall=()=>false;for(let i=0;i<85;i++)timed.update();a(timed.ai==='slash','end before86 (narrow no-wall clock fixture)');timed.update();a(timed.ai==='idle','end86');
  }
  for(const weapon of [2,7])for(const [ai,clock] of [['warning',23],['crescent',23],['crescent',41],['leap',17],['leap',27],['leap',37]]){const b=make(13),emitted=new EShot('fire',cx(b),70,2,0);G.eshots=[emitted];b.setAI(ai);b.aiT=clock;b.warningAttack='leap';b.warningT=clock;b.hops=1;b.hurt({weapon,kind:'ice',x:b.x,y:b.y,w:8,h:8});a(b.hp===9&&b.inv===30&&b.stun===30&&b.ai==='idle'&&!b.warningAttack&&b.warningT===0&&b.hops===0,'equal weakness cancels unreleased records');for(let i=0;i<30;i++)b.update();a(b.stun===0&&b.ai==='idle'&&G.eshots.length===1&&G.eshots[0]===emitted,'stun freezes future releases/retains emitted shot');}
  for(const [kind,arms,dmg] of [['pellet',false,1],['charge1',false,2],['charge2',false,3],['charge2',true,4]]){const b=make(28);b.hurt({weapon:0,kind,arms,x:b.x,y:b.y,w:8,h:8});a(b.hp===28-dmg&&b.inv===12,'Buster damage/inv');}
  const b=make(28);b.warningAttack='hop';b.setAI('warning');const before=JSON.stringify(b,(k,v)=>k==='S'?undefined:v);let sounds=0,old=SFX;try{SFX=()=>sounds++;for(let i=0;i<4;i++)b.draw();}finally{SFX=old;}a(before===JSON.stringify(b,(k,v)=>k==='S'?undefined:v)&&sounds===0,'draw read-only');
  for(const key of ['warnHop','warnSlash','warnCrescent','warnLeap']){const s=mantisSprites()[key];a(s.w===46&&s.h===46&&s.ax===22&&s.ay===46&&mantisSprites()[key]===s,'cached anchors');}
})()`);
console.log('PASS Foundry: four bag seeds; exact28/14/13HP warning/active/idle/rush/arc/flame/leap clocks; equal Cryo/Hive interruption, emitted-shot survival and Buster/Arms damage; cached/read-only art');

// Enclosure attempts are section fixtures, explicitly starting on the roof,
// dry lower road, or exterior of the back wall. No collision helper is replaced.
for(const [front,back,roof,floor] of [[162,169,3,6],[232,238,5,8]])for(const side of ['roof','under','right']){
  const s=startFresh('fire',{isolateEnemies:true});advance(s,[],180);
  const x=side==='right'?back*16+24:(front+3)*16+8,y=side==='roof'?roof*16-26:side==='under'?150:floor*16-26;
  s.game.run(`G.player.x=${x}-7;G.player.y=${y};G.player.onGround=${side!=='right'};G.camx=${x}-128;`);
  for(let i=0;i<90;i++){
    const buttons=side==='right'?['left']:[];if(i%20<15)buttons.push('jump');if(i%30===0)buttons.push('dash');advance(s,buttons,1);
    assert.equal(s.game.run(`overlap(G.player,{x:${(front+1)*16},y:${(roof+1)*16},w:${(back-front-1)*16},h:${(floor-roof-1)*16}})`),false,'sealed '+side+' cannot bypass front gate');
  }
}
const structure=createGame();structure.run(`(()=>{const a=(ok,m)=>{if(!ok)throw Error(m)};startStage('fire');const L=G.level,d=LEVEL_DATA.fire;a(L.w===320&&d.chunks.length===20&&new Set(d.chunks.map(c=>c.join(''))).size===19&&d.chunks[4].join('')===d.chunks[12].join(''),'20 authored screens/one canonical repeated carrier chamber');
  a(L.checkpoints.map(c=>c.x).join(',')==='1544,3336'&&L.door.col===304&&L.spawns.some(s=>s.k==='B'&&s.x===5048),'CP/door/boss anchors');
  for(const [f,b,r,s] of [[162,169,3,6],[232,238,5,8]]){for(let c=f;c<=b;c++)a(isSolidT(tileAt(c,r))&&isSolidT(tileAt(c,s)),'sealed roof/floor');for(let y=r;y<=s;y++)a(isSolidT(tileAt(b,y)),'sealed rear wall');for(let c=f;c<=b;c++)a(!isSolidT(tileAt(c,10))&&isSolidT(tileAt(c,11)),'closed vault dry lower road');}
  for(const start of [1096,3144]){const g=L.gimmicks.find(g=>g.centerX0===start);a(g.topY0===160&&g.centerX1===start+128&&g.topY1===160,'carrier anchors');for(let c=Math.floor(start/16)+9;c<Math.floor(start/16)+15;c++)a(tileAt(c,11)===T_SOLID&&!L.spawns.some(s=>['w','f','t','h','r','I'].includes(s.k)&&s.x===c*16+8),'six-tile dry arrival');}
  const sp=L.spawns.find(s=>s.k==='f'&&s.x===239*16+8),drone=spawnEntity(sp);a(!!sp&&!overlap(drone,{x:238*16,y:80,w:16,h:64}),'Drone239 body clears sealed238 rear wall');
})()`);
console.log('PASS Foundry: real jump/wall/dash attempts cannot enter sealed roof/rear/underside; distinct map/anchors/dry clearance/carrier joins and relocated Drone body (explicit section/static fixtures)');

const over=startFresh('fire',{isolateEnemies:true});advance(over,[],180);
// Explicit earned-equipment/depleted-session setup; GameOver and Continue use
// their normal input/lifecycle, not a direct fresh-load shortcut.
over.game.run("collectPermanent('heart-fire');collectPermanent('armor-arms');G.level.gates[0].open=true;G.player.x=3329;G.player.y=150;G.player.onGround=true;G.energy[2]=3;window.oldLevel=G.level;G.lives=0;");
advance(over,[],1);over.game.run('G.player.die()');advance(over,[],170,{assertAlive:false});assert.equal(over.game.run('G.state'),'gameover');
advance(over,[],40,{assertAlive:false});advance(over,['jump'],1,{assertAlive:false});advance(over,[],31,{assertAlive:false});advance(over,['jump'],1);advance(over,[],180);
assert.equal(over.game.run('G.state'),'play');assert.equal(over.game.run('G.lives'),2);assert.equal(over.game.run('G.checkpoint'),null);
assert.equal(over.game.run('G.level!==oldLevel&&G.level.gates.every(g=>!g.open)&&G.energy.every(n=>n===28)'),true);
assert.equal(over.game.run("hasCollectible('heart-fire')&&hasCollectible('armor-arms')&&!G.ents.some(e=>e.permanent)"),true);
assert.equal(over.game.run('G.player.hp===30&&G.player.maxhp===30&&G.player.weapon===0&&cx(G.player)===40'),true);
assert.equal(over.game.run('G.ents.filter(e=>e.worldPlatform).every(e=>e.y===160&&e.x===e.meta.centerX0-16)&&G.level.playAge<60'),true);
console.log('PASS Foundry: actual GameOver/Continue/reveal reconstructs gates/carriers/ammo/start while retaining both earned secrets (explicit recovery setup)');







