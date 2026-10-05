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
  assert.deepEqual(json(game, "useTank('health1')"), { amount: 12, message: 'HEAL +12' });
  assert.deepEqual(json(game, '[G.player.hp,G.healQueue,G.progress.tanks.health1]'), [30, 2, 8]);
  assert.equal(game.writes, before + 1);
  game.run('G.player.hp=32');
  assert.deepEqual(json(game, "useTank('health1')"), { amount: 0, message: 'HEALTH FULL' });
  assert.deepEqual(json(game, "useTank('unknown')"), { amount: 0, message: 'NOT FOUND' });
  pass('health pickup queue/tank ordering, heart-scaled capacity, partial transfer, and failure reasons');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.phase='play'; G.progress.mantis=true; G.progress.collectibles.push('tank-ammo'); G.progress.tanks.ammo=4; G.player.weapon=0; G.energy=Array(WPN.length).fill(0); G.energy[0]=28; G.energy[1]=26");
  const result = json(game, 'allocateAmmoPickup(3)');
  assert.deepEqual(result, { weapon: 2, ammoTank: 1, discarded: 0 });
  assert.deepEqual(json(game, '[G.energy[1],G.progress.tanks.ammo]'), [28, 5]);
  const before = game.writes;
  game.run('G.player.weapon=1; G.energy[1]=25');
  assert.deepEqual(json(game, "useTank('ammo')"), { amount: 3, message: 'AMMO +3' });
  assert.deepEqual(json(game, '[G.energy[1],G.progress.tanks.ammo]'), [28, 2]);
  assert.equal(game.writes, before + 1);
  game.run('G.player.weapon=0');
  assert.deepEqual(json(game, "useTank('ammo')"), { amount: 0, message: 'SELECT SPECIAL' });
  assert.deepEqual(json(game, "useTank('nope')"), { amount: 0, message: 'NOT FOUND' });
  pass('ammo pickup targets one pool, spills only to tank, and tank use is bounded by selected deficit');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.progress.collectibles.push('armor-arms','armor-body'); G.player.state='normal'; G.player.hp=28; G.player.charging=true; G.player.charge=30; G.player.damage(3,200)");
  assert.deepEqual(json(game, '[G.player.hp,G.player.ch1,G.player.ch2]'), [26, 24, 64]);
  game.run('G.player.state="normal"; G.player.weapon=0; G.player.fire(2)');
  assert.deepEqual(json(game, '[G.pshots.at(-1).dmg,G.pshots.at(-1).arms]'), [6, true]);
  game.run("const b=new Boss(120,30,30,'TEST'); b.state='fight'; b.hp=28; b.hurt(G.pshots.at(-1)); G.testBossHp=b.hp");
  assert.equal(game.run('G.testBossHp'), 24);
  pass('Arms charge thresholds/max damage and Body rounded damage');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; startStage('fire'); G.progress.collectibles.push('armor-arms','armor-body'); G.player.state='normal'; G.pshots=[]; G.player.charging=true; G.player.charge=24; inCur={}; inPrev={shoot:true}; G.player.weapons(true)");
  assert.equal(game.run("G.pshots.at(-1).kind==='charge1'"), true);
  game.run("G.pshots=[]; G.player.charging=true; G.player.charge=64; inCur={}; inPrev={shoot:true}; G.player.weapons(true)");
  assert.equal(game.run("G.pshots.at(-1).kind==='charge2'"), true);
  game.run("G.player.inv=0; G.player.state='normal'; G.player.hp=28; const results=[]; for(const n of [2,3,4,5,6]){G.player.hp=28;G.player.inv=0;G.player.state='normal';G.player.damage(n,200);results.push(28-G.player.hp)} G.damageResults=results");
  assert.deepEqual(json(game, 'G.damageResults'), [2, 2, 3, 4, 5]);
  game.run("G.player.state='normal'; G.player.inv=0; G.player.x=120; G.player.y=80; G.level.t[5*G.level.w+7]=T_LAVA; G.player.update()");
  assert.equal(game.run("G.player.state==='dead'"), true);
  pass('Arms releases at 24/64 and Body rounds damage values while tile lava remains lethal');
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
  game.run("G.progress.collectibles.push('armor-helmet'); G.player.state='normal'; G.ents=[]; G.player.x=166*16+1; G.player.y=6*16-26; spawnPermanent('heart-fire',166,6,[158,4,1,2]); G.player.helmetT=59; updateHelmetDetector(G.player)");
  assert.equal(game.run('G.player.helmetTarget'), 'heart-fire');
  assert.equal(game.run('G.player.helmetOutline'), 30);
  pass('Boots air dash locks direction for 16 ticks and Helmet selects an unresolved nearby actor');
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

console.log('Upgrade checks passed.');
