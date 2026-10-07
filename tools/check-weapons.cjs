const { createGame } = require('./game-harness.cjs');
const game = createGame();
const result = game.run(`(() => {
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  G.progress = defaultProgress();
  for (const key of Object.keys(G.progress)) if (typeof G.progress[key] === 'boolean') G.progress[key] = true;
  startStage('intro');
  const P = G.player;
  P.state = 'normal'; P.weapon = 0;
  G.energy = Array(WPN.length).fill(28); G.pshots = []; G.ents = [];
  G.level.weaponImpact = null;
  assert(WPN.length === 9 && G.energy.length === 9, 'nine registry slots and pools');
  assert(WPN.map(w => w.index).join(',') === '0,1,2,3,4,5,6,7,8', 'stable explicit indices');

  const expected = [0,2,3,1,2,3,2,1,4];
  for (let i = 1; i < WPN.length; i++) {
    if (i === 2) continue;
    G.pshots = []; G.energy[i] = 28; P.weapon = i;
    const cap = WPN[i].cap;
    for (let n = 0; n < cap; n++) P.fire(0);
    const spent = G.energy[i];
    assert(spent === 28 - cap * expected[i], 'weapon ' + i + ' spends once per accepted cast');
    const beforeShots = G.pshots.length; P.fire(0);
    assert(G.pshots.length === beforeShots && G.energy[i] === spent, 'weapon ' + i + ' cap rejects without charge');
    assert(activeWeaponCasts(i) === cap, 'weapon ' + i + ' cast cap accounting');
  }
  for (let i = 1; i < WPN.length; i++) {
    G.pshots = []; G.energy[i] = 0; P.weapon = i; P.fire(0);
    assert(G.pshots.length === 0 && G.energy[i] === 0, 'weapon ' + i + ' rejects empty energy');
  }
  G.pshots = []; P.weapon = 2; G.energy[2] = 28; P.fire(0);
  const cryoCost = G.energy[2], castId = G.pshots[0].cast.id;
  assert(G.pshots.length === 4 && G.pshots.every(s => s.cast.id === castId), 'Cryo four-orb cast shares ID');
  P.fire(0);
  assert(G.energy[2] === cryoCost && G.pshots.every(s => !s.orbit), 'Cryo release is free');
  P.fire(0); assert(G.energy[2] === cryoCost - 3, 'Cryo can create a new group after release');
  G.pshots = []; P.weapon = 0; G.energy[0] = 28;
  P.fire(0); P.fire(0); P.fire(0); P.fire(0);
  assert(G.pshots.length === 3 && G.energy[0] === 28, 'Buster pellet cap is three and free');
  P.fire(2); assert(G.pshots.length === 4, 'charged Buster is uncapped');
  const deflected = new PShot('gale', 80, 80, 1); deflected.deflected = true;
  G.pshots = [deflected]; assert(activeWeaponCasts(4) === 1, 'deflected cast still occupies cap');
  deflected.x=-100; deflected.update(); assert(deflected.dead, 'deflected flight still uses camera culling');
  P.weapon = 5; G.energy[5] = 28; G.pshots = []; P.fire(0);
  assert(G.pshots[0].kind === 'quakePod' && G.pshots[0].pierce, 'real Quake cast starts with kill-only continuation enabled');
  P.weapon = 8; G.energy[8] = 28; G.pshots = []; P.fire(0);
  const realOrb = G.pshots[0]; realOrb.makeGravityField();
  assert(realOrb.kind === 'gravityField' && realOrb.pierce, 'real Gravity cast preserves persistent-field behavior through transformation');

  const oldMoveX = moveX, oldMoveY = moveY, oldSolidAt = solidAt;
  moveX = (e, dx) => { e.x += dx; return false; };
  moveY = (e, dy) => { e.y += dy; return false; };
  solidAt = () => false;
  P.x = 190; P.y = 100; P.w = 14; P.h = 26;
  const gale = new PShot('gale', 60, 100, 1);
  for (let i = 0; i < 24; i++) gale.update();
  assert(gale.x === 149 && gale.flight === 'return' && gale.outT === 24, 'Gale turns after exactly 24 outbound updates');
  const turnX = gale.x; gale.update();
  assert(gale.x > turnX && gale.flight === 'return', 'Gale begins tracking return on following update');
  const quakeCast = createShotCast(5), quake = new PShot('quakePod', 70, 100, 1, quakeCast);
  quake.vy = 2;
  moveY = (e, dy) => { e.y = 150 - e.h; return true; };
  quake.update();
  assert(quake.kind === 'quakeWave' && quake.cast.id === quakeCast.id && quake.life === 80, 'Quake transforms preserving cast with 80 full wave updates');
  moveY = (e, dy) => { e.y += dy; return false; };
  const direct = new PShot('quakePod', 70, 100, 1); direct.vy = 2;
  const touched = { enemy: true, x: direct.x, y: 101, w: 12, h: 12, dead: false, intangible: false,
    hurt() { return 'deflect'; } };
  G.ents = [touched]; moveY = (e, dy) => { e.y = 150 - e.h; return true; };
  direct.update();
  assert(direct.deflected && direct.kind === 'quakePod', 'Quake checks airborne target before floor conversion');
  G.ents = []; moveY = (e, dy) => { e.y += dy; return false; };
  const wave = new PShot('quakeWave', 60, 100, 1); wave.y = 100;
  solidAt = (x, y) => y >= 128;
  wave.update();
  assert(wave.x === 55 && wave.y === 116, 'Quake wave follows an exact 16px support drop');
  const orb = new PShot('gravityOrb', 60, 100, 1), orbY = orb.y;
  solidAt = (x, y) => y >= 107;
  orb.update(); assert(orb.kind === 'gravityOrb' && orb.y === orbY, 'Gravity orb has no gravity and does not stop one pixel above floor');
  solidAt = (x, y) => y >= 106;
  orb.update(); assert(orb.kind === 'gravityField', 'Gravity orb forms field on floor contact');
  const field = new PShot('gravityField', 100, 100, 1);
  const near = { enemy:true,x:137,y:100,w:6,h:6,dead:false,intangible:false,hits:0,hurt(){this.hits++;return true;} };
  const corner = { enemy:true,x:137,y:137,w:4,h:4,dead:false,intangible:false,hits:0,hurt(){this.hits++;return true;} };
  G.ents = [near, corner]; processShotTargets(field, field);
  assert(near.hits === 1 && corner.hits === 0 && !field.dead, 'Gravity uses circle-rectangle overlap and persists');
  processShotTargets(field, field); assert(near.hits === 1, 'Gravity cast hit set suppresses repeat field damage');
  const galeCast = createShotCast(4), boomerang = new PShot('gale', 100, 100, 1, galeCast);
  const target = { enemy:true,x:101,y:100,w:10,h:10,dead:false,intangible:false,hits:0,hurt(){this.hits++;return true;} };
  G.ents = [target]; processShotTargets(boomerang, boomerang); processShotTargets(boomerang, boomerang);
  assert(target.hits === 1 && !boomerang.dead, 'Gale persists but shares hits for cast lifetime');
  const killOnly = new PShot('tidal', 100, 100, 1);
  const survivor = { enemy:true,x:100,y:100,w:10,h:10,dead:false,intangible:false,hurt(){return true;} };
  G.ents = [survivor]; processShotTargets(killOnly, killOnly);
  assert(killOnly.dead, 'Tidal wave ends on a surviving target');
  const killer = new PShot('quakeWave', 100, 100, 1);
  const killed = { enemy:true,x:100,y:100,w:10,h:10,dead:false,intangible:false,hurt(){this.dead=true;return true;} };
  G.ents = [killed]; processShotTargets(killer, killer);
  assert(!killer.dead, 'Quake wave pierces a defeated target');
  const hookShot = new PShot('hive', 60, 100, 1); let hookCalled = false;
  G.level.weaponImpact = (shot, from, to) => { hookCalled = from.x === 54 && to.x === 61 && shot.weapon === 7; return 'deflect'; };
  hookShot.x = 54; hookShot.update();
  assert(hookCalled && hookShot.deflected, 'Hive passes swept segment and weapon to world hook before terrain');
  G.level.weaponImpact = null;

  const thinNeedle = new PShot('hive', 60, 100, 1); thinNeedle.w = 2; thinNeedle.vx = 7;
  const thinTarget = { enemy:true,x:60,y:thinNeedle.y,w:1,h:2,dead:false,intangible:false,hits:0,hurt(){this.hits++;return true;} };
  G.pshots = [thinNeedle]; G.ents = [thinTarget]; updatePlayerShots();
  assert(thinTarget.hits === 1, 'Hive swept hitbox reaches a thin target between endpoints');
  const blockedNeedle = new PShot('hive', 60, 100, 1), priorMoveX = moveX;
  moveX = (e, dx) => { e.x += dx; return true; }; blockedNeedle.update();
  assert(blockedNeedle.dead, 'Hive needle stops at ordinary solid terrain'); moveX = priorMoveX;

  const ordinaryShot = { x:96,y:96,w:8,h:8,dead:false,big:false,pierce:false };
  const pierceShot = { x:96,y:96,w:8,h:8,dead:false,big:false,pierce:true };
  const bigBeam = { x:96,y:96,w:8,h:8,dead:false,big:true,pierce:true };
  const interceptField = new PShot('gravityField', 100, 100, 1);
  G.eshots = [ordinaryShot,pierceShot,bigBeam]; interceptField.updateGravityField();
  assert(ordinaryShot.dead && pierceShot.dead && !bigBeam.dead, 'Gravity field removes ordinary and pierce shots but preserves big beams');
  const seenKinds = []; G.level.weaponImpact = shot => { seenKinds.push(shot.kind); return 'none'; };
  const legacyPellet = new PShot('pellet',60,100,1); legacyPellet.update();
  const orbit = new PShot('ice',60,100,1); orbit.update();
  assert(seenKinds.includes('pellet') && seenKinds.includes('ice'), 'legacy Buster and orbiting Cryo call the shared world hook');
  G.level.weaponImpact = shot => shot.kind === 'ice' ? 'deflect' : 'none'; orbit.update();
  assert(orbit.deflected && !orbit.orbit, 'deflected orbiting Cryo detaches from Nova immediately');
  G.level.weaponImpact = null;

  const lifetimeCases = [
    ['gale', s => { s.flight='return'; s.t=89; }], ['quakePod', s => { s.life=1; }],
    ['quakeWave', s => { s.life=1; }], ['tidal', s => { s.life=1; }], ['hive', s => { s.life=1; }],
    ['gravityField', s => { s.life=1; }],
  ];
  solidAt = () => true; G.eshots = []; G.ents = [];
  for (const [kind, prime] of lifetimeCases) {
    const s = new PShot(kind, 30, 100, 1); prime(s); s.update();
    assert(s.dead, kind + ' expires at its terminal age');
  }
  const culled = new PShot('tidal', -50, 100, 1); culled.update();
  assert(culled.dead, 'new projectile types use camera culling margins');
  moveX = oldMoveX; moveY = oldMoveY; solidAt = oldSolidAt;

  G.pshots = [new PShot('gale',100,100,1),new PShot('quakeWave',100,100,1),new PShot('gravityField',100,100,1)];
  P.state='normal'; P.die(); assert(G.pshots.every(s=>s.dead), 'death clears every current special shot family');
  startStage('fire'); G.phase='play'; G.player.state='normal'; G.player.inv=0; G.player.onGround=true;
  const doorShots=[new PShot('tidal',100,100,1),new PShot('hive',100,100,1)]; G.pshots=doorShots;
  G.player.x=G.level.door.col*16-G.player.w; G.player.y=150;
  updatePlay(); assert(G.phase==='door' && doorShots.every(s=>s.dead), 'boss-door transition clears player casts');
  startStage('intro'); G.phase='boss'; G.bossDefeated=true;
  const victoryShots=[new PShot('gale',100,100,1),new PShot('gravityField',100,100,1)]; G.pshots=victoryShots;
  updatePlay(); assert(G.phase==='victory' && victoryShots.every(s=>s.dead), 'victory clears player casts');

  const loopA=['tortoise','mantis','serpent','raptor','manta','rhino','beetle','hornet'];
  const loopB=['serpent','tortoise','manta','beetle','raptor','hornet','mantis','rhino'];
  const edgeFor = (owner, target) => BOSS_WEAKNESS_LOOPS[target].some(i => WPN[i].boss === owner);
  for (const loop of [loopA,loopB]) for (let i=0;i<loop.length;i++)
    assert(edgeFor(loop[i],loop[(i+1)%loop.length]), loop[i]+' points to '+loop[(i+1)%loop.length]+' in weakness graph');
  const oldPairs = [['tortoise','mantis',2],['serpent','tortoise',3],['mantis','serpent',1]];
  for (const [owner,target,weapon] of oldPairs) assert(WPN[weapon].boss===owner && BOSS_WEAKNESS_LOOPS[target].includes(weapon), 'original weakness edge retained');
  for (let w=1;w<WPN.length;w++) assert(Object.values(BOSS_WEAKNESS_LOOPS).filter(list=>list.includes(w)).length===2, 'weapon '+w+' has exactly two targets');
  for (const [bossKey, weapons] of Object.entries(BOSS_WEAKNESS_LOOPS)) {
    assert(weapons.length === 2 && weapons[0] !== weapons[1], bossKey + ' has two distinct weaknesses');
    for (const weapon of weapons) {
      const b = new Boss(100, 20, 20, bossKey); setBossWeaknesses(b, bossKey); b.state = 'fight'; b.hp = 28;
      const shot = new PShot(WPN[weapon].demo, 100, 100, 1);
      assert(b.hurt(shot) === true && b.hp === 24 && b.inv === 30 && b.stun === 30 && b.ai === 'idle', bossKey + ' weapon ' + weapon + ' deals four and stuns 30');
    }
  }
  const guarded = new Boss(100,20,20,'guard'); guarded.state='fight'; guarded.hp=28; guarded.guard=()=>true;
  assert(guarded.hurt(new PShot('hive',100,100,1)) === 'deflect' && guarded.hp===28, 'guard precedes weakness damage');
  const turtle = new Tortoise(100); turtle.state='fight'; turtle.hp=28; turtle.setShell(true);
  assert(turtle.hurt(new PShot('hive',100,100,1))==='deflect' && turtle.hp===28, 'closed Tortoise shell guards both weaknesses');
  const serpent = new Serpent(100); serpent.state='fight';
  assert(serpent.segs[0].hurt(new PShot('quakePod',100,100,1))==='deflect', 'Serpent segments reject all player weapons');
  for (const weapon of [3,8]) { const raptor = new BOSS_TYPES.raptor(100); raptor.state='fight'; raptor.hp=28; raptor.setAI('fan');
    assert(raptor.hurt(new PShot(WPN[weapon].demo,100,100,1))===true && raptor.hp===24 && raptor.stun===30 && raptor.inv===30 && raptor.ai==='idle', 'Gale Raptor weakness '+weapon+' deals four, stuns 30 and cancels its attack'); }
  const raptorNonWeak = new BOSS_TYPES.raptor(100); raptorNonWeak.state='fight'; raptorNonWeak.hp=28; raptorNonWeak.hurt(new PShot('gale',100,100,1));
  assert(raptorNonWeak.hp===27 && raptorNonWeak.stun===0 && raptorNonWeak.inv===12, 'Gale Raptor takes one from a non-weak special without stun');
  const ordinary = new Boss(100,20,20,'ordinary'); ordinary.state='fight'; ordinary.hp=28; setBossWeaknesses(ordinary,'mantis');
  ordinary.hurt(new PShot('gale',100,100,1));
  assert(ordinary.hp===27 && ordinary.inv===12, 'nonweak special deals one and uses ordinary invulnerability');
  const arms = new PShot('charge2',100,100,1); arms.arms=true;
  const armsBoss = new Boss(100,20,20,'arms'); armsBoss.state='fight'; armsBoss.hp=28; armsBoss.hurt(arms);
  assert(armsBoss.hp===24, 'Arms maximum Buster charge deals four to bosses');
  const legacy = new Boss(100,20,20,'legacy'); legacy.state='fight'; legacy.hp=28; setBossWeaknesses(legacy,'mantis');
  legacy.hurt(new PShot('pellet',100,100,1)); assert(legacy.hp===27, 'Buster pellet baseline stays one');

  let sounds = []; SFX = name => sounds.push(name);
  G.wg = 4; G.st = 90; G.rewardDemo = null; updateWeaponGet(); drawWeaponGet(); drawWeaponGet();
  assert(sounds.join(',') === 'gale' && G.rewardDemo.kind === 'gale', 'weapon preview audio occurs once in update and demo uses registry projectile');
  true;
})()`);
console.log('PASS weapons: registry, costs, caps, casts, transitions, world hook, damage, weakness, preview');
