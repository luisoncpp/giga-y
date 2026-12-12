'use strict';
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const pass = name => console.log('PASS', name);
const json = (game, expression) => JSON.parse(game.run(`JSON.stringify(${expression})`));

{
  const game = createGame();
  assert.equal(game.run('Object.keys(UPGRADE_DATA).length'), 15);
  assert.equal(game.run('Object.keys(UPGRADE_DATA).every(id=>COLLECTIBLE_IDS.includes(id))'), true);
  assert.equal(game.run('getMaxHP(G.progress)'), 28);
  game.run("G.stageId='fire'; startStage('fire'); G.phase='play'; G.player.state='normal'; G.player.hp=10; G.player.heal(3)");
  assert.equal(game.run("collectPermanent('heart-fire')"), true);
  assert.equal(game.run("collectPermanent('heart-fire')"), false);
  assert.equal(game.writes, 1);
  assert.deepEqual(json(game, '[G.player.hp,G.player.maxhp,G.healQueue,G.progress.collectibles]'), [12, 30, 3, ['heart-fire']]);
  pass('permanent registry, idempotent heart acquisition, max HP, and queued heal preservation');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.phase='play'; G.progress.collectibles.push('tank-health-1','tank-health-2'); G.player.hp=25; G.healQueue=2");
  const allocated = json(game, 'allocateHealthPickup(8)');
  assert.deepEqual(allocated, { queued: 1, health1: 7, health2: 0, discarded: 0 });
  assert.deepEqual(json(game, '[G.healQueue,G.progress.tanks.health1,G.progress.tanks.health2]'), [3, 7, 0]);
  const before = game.writes;
  game.run("G.progress.collectibles.push('heart-fire','heart-ice'); G.player.maxhp=getMaxHP(G.progress); G.player.hp=18; G.healQueue=2; G.progress.tanks.health1=20");
  assert.deepEqual(json(game, "useTank('health1')"), { amount: 12, message: game.run('SCREEN_TEXT.format.heal(12)') });
  assert.deepEqual(json(game, '[G.player.hp,G.healQueue,G.progress.tanks.health1]'), [30, 2, 8]);
  assert.equal(game.writes, before + 1);
  game.run('G.player.hp=32');
  assert.deepEqual(json(game, "useTank('health1')"), { amount: 0, message: game.run('SCREEN_TEXT.inventoryMessages.healthFull') });
  assert.deepEqual(json(game, "useTank('unknown')"), { amount: 0, message: game.run('SCREEN_TEXT.inventoryMessages.notFound') });
  pass('health pickup queue/tank ordering, heart-scaled capacity, partial transfer, and failure reasons');
}

{
  const game = createGame();
  game.run("G.stageId='ice'; startStage('ice'); G.phase='play'; G.player.state='normal'; G.player.x=40; G.player.y=40; G.player.vy=3; G.player.onGround=false");
  assert.equal(game.run("collectPermanent('tank-health-1')"), true);
  assert.deepEqual(json(game, '[G.hold.t,G.hold.id,G.upgradeBanner.t]'), [0, 'tank-health-1', 150]);
  const y = game.run('G.player.y');
  game.run('for (let i = 0; i < 10; i++) updatePlay()');
  assert.deepEqual(json(game, '[G.hold.t,G.player.y]'), [10, y]);
  game.run('for (let i = 0; i < 40; i++) updatePlay()');
  assert.equal(game.run('G.hold'), null);
  assert.equal(game.run('G.upgradeBanner.t'), 145); // the banner waits out the hold and then counts down in play
  game.run('updatePlay()');
  assert.notEqual(game.run('G.player.y'), y);
  pass('subtank acquisition holds the world for 45 ticks, then play resumes with the banner');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.phase='play'; G.progress.mantis=true; G.progress.collectibles.push('tank-ammo'); G.progress.tanks.ammo=4; G.player.weapon=0; G.energy=Array(WPN.length).fill(0); G.energy[0]=28; G.energy[1]=26");
  const result = json(game, 'allocateAmmoPickup(3)');
  assert.deepEqual(result, { weapon: 2, ammoTank: 1, discarded: 0 });
  assert.deepEqual(json(game, '[G.energy[1],G.progress.tanks.ammo]'), [28, 5]);
  const before = game.writes;
  game.run('G.player.weapon=1; G.energy[1]=25');
  assert.deepEqual(json(game, "useTank('ammo')"), { amount: 3, message: game.run('SCREEN_TEXT.format.ammo(3)') });
  assert.deepEqual(json(game, '[G.energy[1],G.progress.tanks.ammo]'), [28, 2]);
  assert.equal(game.writes, before + 1);
  game.run('G.player.weapon=0');
  assert.deepEqual(json(game, "useTank('ammo')"), { amount: 0, message: game.run('SCREEN_TEXT.inventoryMessages.selectSpecial') });
  assert.deepEqual(json(game, "useTank('nope')"), { amount: 0, message: game.run('SCREEN_TEXT.inventoryMessages.notFound') });
  pass('ammo pickup targets one pool, spills only to tank, and tank use is bounded by selected deficit');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.progress.collectibles.push('armor-arms','armor-body'); G.player.state='normal'; G.player.hp=28; G.player.charging=true; G.player.charge=30; G.player.damage(3,200)");
  assert.deepEqual(json(game, '[G.player.hp,G.player.ch1,G.player.ch2]'), [23, 24, 64]);
  game.run('G.player.state="normal"; G.player.weapon=0; G.player.fire(2)');
  assert.deepEqual(json(game, '[G.pshots.at(-1).dmg,G.pshots.at(-1).arms]'), [4, true]);
  game.run("const b=new Boss(120,30,30,'TEST'); b.state='fight'; b.hp=28; b.hurt(G.pshots.at(-1)); G.testBossHp=b.hp");
  assert.equal(game.run('G.testBossHp'), 24);
  game.run('G.pshots=[]; G.player.fire(3)');
  assert.deepEqual(json(game, '[G.pshots.at(-1).kind,G.pshots.at(-1).dmg,G.pshots.at(-1).w,G.pshots.at(-1).vx]'), ['charge3',6,30,4.5]);
  pass('Arms breaker damage/shot profile and Body half damage');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.progress.collectibles.push('armor-arms','armor-body'); G.player.state='normal'; G.pshots=[]; G.player.charging=true; G.player.charge=24; inCur={}; inPrev={shoot:true}; G.player.weapons(true)");
  assert.equal(game.run("G.pshots.at(-1).kind==='charge1'"), true);
  game.run("G.pshots=[]; G.player.charging=true; G.player.charge=64; inCur={}; inPrev={shoot:true}; G.player.weapons(true)");
  assert.equal(game.run("G.pshots.at(-1).kind==='charge2'"), true);
  game.run("G.pshots=[]; G.player.charging=true; G.player.charge=120; inCur={}; inPrev={shoot:true}; G.player.weapons(true)");
  assert.equal(game.run("G.pshots.at(-1).kind==='charge3'"), true);
  game.run("G.player.inv=0; G.player.state='normal'; G.player.hp=28; const results=[]; for(const n of [2,3,4,5,6]){G.player.hp=28;G.player.inv=0;G.player.state='normal';G.player.damage(n,200);results.push(28-G.player.hp)} G.damageResults=results; G.player.hp=28; G.player.inv=0; G.player.state='normal'; G.player.dashT=7; G.player.damage(2,200); G.bodyControl=[G.player.state,G.player.dashT,G.player.inv]");
  assert.deepEqual(json(game, 'G.damageResults'), [3, 5, 6, 8, 9]);
  assert.deepEqual(json(game, 'G.bodyControl'), ['normal',7,60]);
  game.run("G.player.state='normal'; G.player.inv=0; G.player.x=120; G.player.y=80; G.level.t[5*G.level.w+7]=T_LAVA; G.player.update()");
  assert.equal(game.run("G.player.state==='dead'"), true);
  pass('Arms releases at 24/64/120; hits land doubled and Body takes a quarter off, preserves control on light hits, and lava remains lethal');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.progress.collectibles.push('tank-health-1','tank-health-2'); G.player.hp=28; G.progress.tanks.health1=26; G.progress.tanks.health2=0");
  const writes = game.writes;
  assert.deepEqual(json(game, 'allocateHealthPickup(8)'), { queued: 0, health1: 2, health2: 6, discarded: 0 });
  assert.deepEqual(json(game, '[G.progress.tanks.health1,G.progress.tanks.health2]'), [28, 6]);
  assert.equal(game.writes, writes + 1);
  game.run("G.player.state='dead'; G.player.hp=0; G.healQueue=1; G.t=3; G.phase='play'; updatePlay()");
  assert.deepEqual(json(game, '[G.player.hp,G.healQueue]'), [0, 1]);
  pass('two-tank overflow split writes once and a dead player never resolves queued healing');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.phase='play'; G.progress.collectibles.push('armor-boots'); G.player.state='normal'; G.player.onGround=false; G.player.x=120; G.player.y=90; G.player.vy=0; inCur={dash:true}; inPrev={}; G.player.update()");
  assert.equal(game.run('G.player.airDashUsed'), true);
  assert.equal(game.run('G.player.airDashT'), 15);
  assert.equal(game.run('G.player.vx'), 3.5);
  game.run('inCur={left:true}; inPrev={dash:true}; G.player.update()');
  assert.equal(game.run('G.player.face'), 1);
  assert.equal(game.run('G.player.vx'), 3.5);
  game.run('for(let i=0;i<14;i++){inCur={};inPrev={};G.player.update()}');
  assert.equal(game.run('G.player.airDashT'), 0);
  assert.equal(game.run('G.player.airDashUsed'), true);
  game.run('inCur={dash:true};inPrev={};G.player.update()');
  assert.equal(game.run('G.player.airDashT'), 0);
  game.run("G.player.airDashT=5; G.player.state='normal'; G.player.inv=0; G.player.damage(1,200)");
  assert.deepEqual(json(game, '[G.player.airDashT,G.player.airDashUsed]'), [0, true]);
  game.run("G.player.state='frozen'; G.player.airDashT=4; G.player.vx=3.5; G.player.update()");
  assert.deepEqual(json(game, '[G.player.airDashT,G.player.airDashUsed,G.player.vx]'), [0, true, 0]);
  assert.equal(game.run("typeof updateHelmetDetector==='undefined'"), true);
  pass('Boots air dash locks direction for 16 ticks; Helmet detector is removed');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.progress.collectibles.push('armor-helmet'); G.level.materials=[{id:'brittle-test',kind:'brittle',rect:[8,4,1,1],shattered:false}]; G.level.t[4*G.level.w+8]=T_CRACK; G.player.x=8*16+1; G.player.y=5*16; G.player.vy=-3; ramBrittleCeilings(G.player)");
  assert.deepEqual(json(game, '[G.level.materials[0].shattered,G.level.t[4*G.level.w+8],G.player.vy,G.ents.filter(e=>e instanceof FallingArmorDebris).length]'), [true,0,-1.8,1]);
  game.run("const target={enemy:true,x:96,y:52,w:10,h:10,dead:false,hurt(s){this.damage=s.dmg;return true;}};const debris=new FallingArmorDebris(100,50);G.ents=[debris,target];debris.update();G.debrisHit=[target.damage,debris.dead]");
  assert.deepEqual(json(game, 'G.debrisHit'), [2,true]);
  game.run("G.progress.collectibles.push('armor-helmet'); const i=new Icicle(110,100); i.state=2; G.ents=[i]; G.player.x=103; G.player.y=100; G.player.hp=28; G.player.state='normal'; G.player.inv=0; i.think(); G.helmetTest=[i.dead,i.enemy,G.player.hp]");
  assert.deepEqual(json(game, 'G.helmetTest'), [true,true,28]);
  pass('Helmet breaks ceiling material with jump cost, creates damaging debris, and shatters a falling Icicle safely');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.level.t[8*G.level.w+10]=T_SOLID; const s=new PShot('charge3',136,136,1); for(let i=0;i<8&&!s.bounced;i++)s.update(); G.bounce=[s.bounced,s.vx,s.dead]");
  assert.deepEqual(json(game, 'G.bounce'), [true,-4.5,false]);
  pass('Arms breaker bounces once from a solid terrain wall and continues in reverse');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.progress.collectibles.push('armor-boots'); G.player.state='normal'; G.player.onGround=false; G.player.x=110; G.player.y=80; G.player.vy=0; G.player.kick=4; G.player.vx=-5; inCur={dash:true}; inPrev={}; G.player.update(); G.kickDash=[G.player.airDashT,G.player.airDashDir,G.player.vx,G.player.kick]; G.player.airDashT=0; G.player.airDashUsed=false; G.player.x=110; G.player.y=80; G.player.vy=0; G.player.kick=0; G.level.t[5*G.level.w+8]=T_SOLID; inCur={dash:true}; inPrev={}; G.player.update(); inCur={}; inPrev={dash:true}; G.player.update()");
  assert.deepEqual(json(game, 'G.kickDash'), [15, 1, 3.5, 0]);
  assert.deepEqual(json(game, '[G.player.airDashT,G.player.airDashUsed]'), [0, true]);
  game.run("G.player.x=112; G.player.y=134; G.player.vy=1; G.player.onGround=false; G.level.t[10*G.level.w+7]=T_SOLID; inCur={}; inPrev={}; G.player.update()");
  assert.deepEqual(json(game, '[G.player.onGround,G.player.airDashUsed]'), [true, false]);
  pass('air dash wall collision does not replenish it, while ground landing does');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; G.level=loadLevel('fire'); G.level.permanents=[{...UPGRADE_DATA['heart-fire'],clueRect:[165,4,1,2]}]; spawnPlayer(false)");
  assert.equal(game.run('G.ents.filter(e=>e.permanent).length'), 1);
  game.run("G.phase='play'; G.player.state='normal'; G.ents.find(e=>e.permanent&&e.id==='heart-fire').collect(G.player); spawnPlayer(false)");
  assert.equal(game.run("G.ents.some(e=>e.permanent && e.id==='heart-fire')"), false);
  game.run("G.player.charge=40; G.player.charging=true; G.state='play'; G.phase='play'; inCur={pause:true}; inPrev={}; updatePlay() ");
  assert.equal(game.run("G.state==='pause' && G.player.charge===0 && !G.player.charging"), true);
  pass('permanent actors reconstruct on retry with saved-ID suppression and pause cancels charge');
}

{
  // Armor is equipped with UP inside its reach; touching the capsule only shows nothing and takes nothing.
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.phase='play'; G.player.state='normal'; G.player.onGround=true; G.progress.collectibles=[]");
  game.run("const a=G.ents.find(e=>e.permanent&&e.id==='armor-arms'); const P=G.player; P.x=a.anchorX-P.w/2; P.y=a.anchorY-P.h; P.vx=0; P.vy=0; G.camx=0");
  assert.equal(game.run("armorInReach(G.player) && armorInReach(G.player).id"), 'armor-arms');
  game.run('inCur={}; inPrev={}; updatePlay()');
  assert.equal(game.run("G.progress.collectibles.includes('armor-arms')"), false, 'standing in reach without UP must not equip');
  game.run("G.player.x=G.ents.find(e=>e.permanent&&e.id==='armor-arms').anchorX+40-G.player.w/2");
  assert.equal(game.run('armorInReach(G.player)'), null, 'outside the reach there is no prompt');
  game.run("G.player.x=G.ents.find(e=>e.permanent&&e.id==='armor-arms').anchorX-G.player.w/2; inCur={up:true}; inPrev={}; updatePlay()");
  assert.equal(game.run("G.progress.collectibles.includes('armor-arms')"), true, 'UP in reach equips the part');
  assert.equal(game.run("G.ents.some(e=>e.permanent&&e.id==='armor-arms')"), false);
  assert.equal(game.run("G.upgradeBanner && G.upgradeBanner.id"), 'armor-arms');
  game.run("inCur={}; inPrev={}; drawPlay()");
  assert.equal(game.run("Object.values(ARMOR_TEXT).every(t=>textWidth(t.effect)+16<=activeViewW()-2*(HUD_GAUGE_X.weapon+12))"), true, 'armor panels, which widen to their effect line, stay clear of the HUD gauges in the play view');
  assert.equal(game.run("ARMOR_CAPSULE_QUOTE.every(l=>42+textWidth(l)+4<=204)"), true, 'Dr. Simi quote lines fit beside the hologram');
  pass('armor capsules wait for UP inside their reach, with a prompt and no touch pickup');
}

console.log('Upgrade checks passed.');
