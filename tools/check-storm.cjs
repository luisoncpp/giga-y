'use strict';
// Runtime contract checks for Storm Reactor's map-owned cells, beams and coil.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const { advance } = require('./stage-harness.cjs');

const game = createGame({ botTuning: true }); // scripted fights; see game-harness.cjs
const data = game.run(`(() => {const d=LEVEL_DATA.elec;const rows=Array.from({length:28},()=> '');for(const c of d.chunks)for(let y=0;y<28;y++)rows[y]+=c[y];return {width:rows[0].length,rows,def:d}})()`);
assert.equal(data.width, 320);
assert.equal(data.rows[24][2], '@');
assert.equal(data.rows[24][315], 'B');
assert.equal(data.def.bossRoomY, 224);
game.run("G.progress=defaultProgress();G.lives=3;startStage('elec');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';G.player.inv=0;");
assert.deepEqual(Array.from(game.run('G.level.checkpoints.map(cp=>Math.round((cp.x-8)/16)).sort((a,b)=>a-b)')), [80, 161, 250]);

const pulse = game.run("G.level.gimmicks.find(g=>g.kind==='pulse'&&g.id==='reactor-yard')");
game.run('G.level.playAge=69;advanceWorldClock();');
assert.equal(game.run(`tileAt2(G.level,${pulse.cells[0].rect[0]},${pulse.cells[0].rect[1]})===T_PULSE`), true, 'pulse turns solid at its authored on tick');
game.run('G.level.playAge=139;advanceWorldClock();');
assert.equal(game.run(`tileAt2(G.level,${pulse.cells[0].rect[0]},${pulse.cells[0].rect[1]})===T_EMPTY`), true, 'pulse disappears at its authored off tick');

const coilResult = game.run(`(() => {const L=G.level,m=L.materials.find(x=>x.kind==='coil'),g=L.gimmicks.find(x=>x.id==='reactor-battery-lift'),shot=new PShot('spark',m.rect[0]*16+8,m.rect[1]*16+8,1);const r=worldWeaponImpact(L,shot,shot,{x:shot.x,y:shot.y,w:shot.w,h:shot.h});return {r,powered:m.powered,unpowered:g.unpowered}})()`);
assert.equal(coilResult.r, 'stop'); assert.equal(coilResult.powered, true); assert.equal(coilResult.unpowered, false);
game.run('resetWorldClock();');
assert.equal(game.run("G.level.gimmicks.find(g=>g.id==='reactor-battery-lift').unpowered"), false, 'powered lift stays powered on retry');
assert.equal(game.run("worldPlatformPosition(G.level.gimmicks.find(g=>g.id==='reactor-core-elevator'),60)[1]===176"), true, 'ride elevator begins at roof stop');
game.run("startStage('elec');G.state='play';G.phase='play';G.pt=120;G.player.state='normal';");
assert.equal(game.run("G.level.gimmicks.find(g=>g.id==='reactor-battery-lift').unpowered"), true, 'fresh stage load resets battery power');

const beam = game.run("G.level.gimmicks.find(g=>g.id==='corr-arc-1')");
game.run(`G.level.playAge=105;G.player.x=${beam.rect[0]+1};G.player.y=${beam.rect[1]+20};G.player.hp=G.player.maxhp;G.player.inv=0;G.stormBeamStartX=G.player.x;`);
game.run('updateWorldHazards();');
const pushed = game.run(`({x:G.player.x,hp:G.player.hp})`);
assert.ok(pushed.x > game.run('G.stormBeamStartX'), 'active arc beam pushes Giga out');
assert.ok(pushed.hp < 28, 'active arc beam damages Giga');
const coreBeam = game.run("G.level.gimmicks.find(g=>g.id==='core-arc-1')");
game.run(`G.level.playAge=150;G.player.x=${coreBeam.rect[0]-4};G.player.y=${coreBeam.rect[1]+20};G.player.inv=50;G.player.state='normal';G.stormInvHp=G.player.hp;G.stormCoreX=G.player.x;updateWorldHazards();`);
assert.ok(game.run('G.player.x>G.stormCoreX'), 'core arc beam always pushes east');
assert.equal(game.run('G.player.hp===G.stormInvHp'), true, 'invulnerability still blocks beam damage while push-out remains');

game.run("G.serpentWeakCheck=(()=>{const b=new Serpent(0);b.state='fight';b.hp=b.maxhp=28;b.inv=0;b.bolts=[1,2];b.ai='bolt';const hit=new PShot('fireball',0,0,1);b.hurt(hit);return {ai:b.ai,stun:b.stun,bolts:b.bolts.length}})();");
assert.deepEqual(JSON.parse(game.run('JSON.stringify(G.serpentWeakCheck)')), { ai: 'idle', stun: 30, bolts: 0 });
game.run("G.stormDive=(()=>{const b=new Serpent(0);b.state='fight';b.ai='dive';b.aiT=0;b.x=ROOM().mid-b.w/2;b.y=ROOM().top+40;b.fight();const target=[b.targetX,b.targetY];b.aiT=23;G.player.x=ROOM().l+4;b.fight();const stable=b.x===b.launchX-b.w/2&&b.targetX===target[0]&&b.targetY===target[1];b.fight();return {stable,released:b.x!==b.launchX-b.w/2}})();");
assert.equal(game.run('G.stormDive.stable'), true, 'Serpent dive holds its launch point and announced target for the tell');
assert.equal(game.run('G.stormDive.released'), true, 'Serpent dive launches after the fixed tell');
console.log('Storm Reactor checks passed: map, pulse windows, Spark coil, arc push/damage, and Volt Serpent recovery/dive tells.');

// Real-input routes (tools/storm-route.cjs): whole stage, each secret in and out, and skip proofs.
{
  const r = require('./storm-route.cjs');
  const { createGame: freshGame } = require('./game-harness.cjs');
  const geometry = r.mainRoute({ isolateEnemies: true });
  assert.equal(geometry.state().hp, 28);
  console.log('PASS Storm: enemy-isolated whole route with real input, base jumps only (yard, arc corridor, pulse hall climb, gallery chain, rolling bridge walked, rods, carrier, elevator, capacitor chain) to the shutter without damage');
  const full = r.mainRoute();
  console.log('PASS Storm: actual-enemy seeded 2026 baseline Buster route to the shutter, no deaths; HP=' + full.s.game.run('G.player.hp'));

  r.yardShelfRoute(); console.log('PASS Storm: yard pulse lesson cell carries Giga to the supply shelf');
  const cabinet = r.cabinetRoute(); assert.equal(cabinet.state().hp, 28);
  console.log('PASS Storm: full Buster charge shatters the relay cabinet seal; cache supply; back onto the step');
  const battery = r.batteryRoute(); assert.equal(battery.s.game.run('G.lives'), 4);
  console.log('PASS Storm: Spark powers the coil, ride lift to the battery room, energy and Extra Life, drop back to the corridor');
  const vault = r.vaultRoute();
  assert.equal(vault.s.game.run("hasCollectible('heart-elec')&&G.player.maxhp===30"), true);
  const reload = freshGame({ storage: Object.fromEntries(vault.s.game.store) });
  assert.equal(reload.run('loadGame()'), true); reload.run("startStage('elec')");
  assert.equal(reload.run("hasCollectible('heart-elec')&&!G.ents.some(e=>e.permanent&&e.id==='heart-elec')"), true);
  console.log('PASS Storm: Cooling Well slide, vault wave west to the Heart, returning wave east, wall-kick climb back to the roof; saved revisit');

  // Skips: every lethal crossing fails without its machinery, even with a dash jump.
  const DJ = dir => [[[], 2], [[dir, 'dash'], 4], [[dir, 'dash', 'jump'], 40], [[dir, 'dash'], 80]];
  for (const [label, x, feet, setup, dir] of [
    ['gallery trench', 1930, 240, r.withoutPulse('reactor-gallery'), 'right'],
    ['roof trench (and the equal carrier trench)', 2790, 176, r.withoutPulse('reactor-roof-wave'), 'right'],
    ['capacitor pit', 4080, 400, r.withoutPulse('reactor-core'), 'right'],
    ['vault spikes to the Heart island', 3170, 400, r.withoutPulse('reactor-vault'), 'left'],
  ]) assert.equal(r.attempt(x, feet, setup, DJ(dir)).dead, true, label + ' dash jump must fail');
  {
    const a = r.attempt(2805, 176, '', [[[], 1]]), g = a.s.game;
    for (let n = 0; g.run(r.phaseOf('reactor-roof-wave')) !== 5 && n < 400; n++) g.run('tick()');
    let dead = false; for (let i = 0; i < 120 && !dead; i++) { g.run('Input.keyDown={ArrowRight:true,KeyC:true};tick();'); dead = g.run("G.player.state==='dead'"); }
    assert.equal(dead, true, 'dashing outruns the rolling bridge');
  }
  const keepCols = (cols, period) => `(c=>{const k=[${cols}].includes(c.rect[0]);if(k)c.windows=[[0,${period}]];return k;})`;
  const reached = (a, feet, x0) => a.landings.some(l => Math.abs(l.feet - feet) < 2 && l.x >= x0);
  assert.equal(reached(r.attempt(1780, 400, r.withoutPulse('reactor-hall'), [[r.kickPolicy(1), 400]]), 240, 1600), false, 'hall east wall kicks bonk the lip');
  assert.equal(reached(r.attempt(1400, 336, r.withoutPulse('reactor-hall', keepCols('87,88', 180)), [[[], 2], [['left', 'dash', 'jump'], 30], [r.kickPolicy(-1), 500], [['right', 'dash', 'jump'], 40], [['right', 'dash'], 60]]), 240, 1600), false, 'hall west wall climb does not reach the exit ledge');
  assert.ok(r.attempt(360, 368, r.withoutPulse('reactor-yard'), [[[], 2], [['right', 'jump'], 40], [r.kickPolicy(1), 300]]).minFeet > 304, 'yard shelf needs its cell');
  for (const [x, dir] of [[950, -1], [966, 1]]) assert.ok(r.attempt(x, 400, '', [[r.kickPolicy(dir), 300]]).minFeet > 288, 'unpowered battery shaft cannot be entered');
  console.log('PASS Storm: negatives — dash jumps fail at the gallery, roof and capacitor trenches and the vault pit; dashing outruns the rolling bridge; hall walls cannot skip the climb; shelf and battery shaft need their machines');

  // A missed vault hop is a spike death that returns Giga to the roof checkpoint, Heart unclaimed.
  const miss = r.section(2560, 176, { setup: 'G.level.checkpoints.find(c=>c.x===1288).on=true;' });
  miss.go(2600); assert.equal(miss.s.game.run('Math.round((G.checkpoint.x-8)/16)'), 161);
  miss.s.game.run('G.player.x=3163;G.camx=3042;'); miss.go(3200); miss.wait('G.player.onGround', 'slide', 200, ['right']);
  for (let i = 0; i < 200 && miss.s.game.run("G.player.state!=='dead'"); i++) advance(miss.s, ['left', 'jump'], 1, { assertAlive: false });
  assert.equal(miss.s.game.run("G.player.state"), 'dead');
  advance(miss.s, [], 170, { assertAlive: false }); advance(miss.s, [], 200, { assertAlive: false });
  assert.equal(miss.s.game.run("Math.round((G.checkpoint.x-8)/16)===161&&!hasCollectible('heart-elec')&&G.player.y+26===176&&G.player.state==='normal'"), true);
  console.log('PASS Storm: missed vault hop dies on the spikes and retries at the roof checkpoint with the Heart unclaimed');
}
