'use strict';
// Actual-input routes for the Magma Foundry layout. Section starts are explicit
// geometry fixtures; after placement, movement and machinery use normal ticks.
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');

function driver(s, combat = false) {
  let ticks = 0;
  const actions = [];
  const state = () => s.game.run('({x:cx(G.player),y:G.player.y,feet:G.player.y+G.player.h,ground:G.player.onGround,hp:G.player.hp,state:G.player.state,camy:G.camy,wall:G.player.wallDir,ride:G.player.ride&&G.player.ride.meta&&G.player.ride.meta.id})');
  function step(buttons = []) {
    buttons = buttons.slice();
    if (combat && ticks % 8 === 0 && !buttons.includes('shoot')) buttons.push('shoot');
    ticks++;
    const last = actions.at(-1);
    if (last && last.buttons.join() === buttons.join()) last.ticks++;
    else actions.push({ buttons, ticks: 1 });
    const hp = process.env.FOUNDRY_TRACE && s.game.run('G.player.hp');
    advance(s, buttons, 1);
    if (process.env.FOUNDRY_TRACE && s.game.run('G.player.hp') < hp) console.log('damage', JSON.stringify(state()), s.game.run("G.ents.filter(e=>e.enemy&&!e.dead).map(e=>e.constructor.name+'@'+Math.round(cx(e))+','+Math.round(cy(e))).join(' ')"));
  }
  // While a combat run stands and waits, it turns toward the nearest enemy in its shot line.
  const nearest = '(()=>{const P=G.player;let best=null;for(const e of G.ents)if(e.enemy&&!e.dead&&Math.abs(cy(e)-cy(P))<16&&Math.abs(cx(e)-cx(P))<120&&(!best||Math.abs(cx(e)-cx(P))<Math.abs(cx(best)-cx(P))))best=e;return best?sign(cx(best)-cx(P)):0;})()';
  function guard(buttons) {
    if (!combat || buttons.includes('left') || buttons.includes('right')) return buttons;
    const face = s.game.run(nearest);
    return face && face !== s.game.run('G.player.face') ? [...buttons, face < 0 ? 'left' : 'right'] : buttons;
  }
  function wait(test, label, limit = 480, buttons = []) {
    for (let i = 0; i < limit; i++) {
      if (s.game.run(test)) return;
      step(guard(buttons));
    }
    throw Error(label + ': ' + JSON.stringify(state()));
  }
  function go(x, direction = 'right', limit = 1600) {
    for (let i = 0; i < limit; i++) {
      const p = state();
      if (direction === 'right' ? p.x >= x : p.x <= x) return;
      step([direction]);
    }
    throw Error(`stuck at ${x} ${direction}: ${JSON.stringify(state())}`);
  }
  // Combat runs stop and shoot ordinary enemies standing in the way (x range, feet band).
  function clear(x0, x1, label, limit = 240) {
    if (!combat) return;
    const alive = `G.ents.some(e=>e.enemy&&!e.dead&&cx(e)>=${x0}&&cx(e)<=${x1}&&Math.abs(e.y+e.h-(G.player.y+G.player.h))<40)`;
    for (let i = 0; i < limit && s.game.run(alive); i++) {
      const face = s.game.run(`(()=>{const e=G.ents.find(e=>e.enemy&&!e.dead&&cx(e)>=${x0}&&cx(e)<=${x1});return e&&sign(cx(e)-cx(G.player));})()`);
      const buttons = face && face !== s.game.run('G.player.face') ? [face < 0 ? 'left' : 'right'] : [];
      step(i % 6 === 0 ? [...buttons, 'shoot'] : buttons);
    }
    if (s.game.run(alive)) throw Error(label + ' enemy not cleared: ' + JSON.stringify(state()));
  }
  function landFeet(feet, label) {
    const p = state();
    assert.equal(p.ground, true, `${label}: grounded ${JSON.stringify(p)}`);
    assert.ok(Math.abs(p.feet - feet) <= 2, `${label}: expected feet ${feet}, got ${JSON.stringify(p)}`);
  }
  // Full held jump while moving; returns after the first landing.
  function hop(direction, feet, label, extra = []) {
    step();
    for (let i = 0; i < 120; i++) {
      step([direction, 'jump', ...extra]);
      const p = state();
      if (i > 3 && p.ground) { landFeet(feet, label); step(); return p; }
    }
    throw Error(`no landing at ${label}: ${JSON.stringify(state())}`);
  }
  // Ground dash from the current position, jump once the center passes `launchX`.
  function dashJump(direction, launchX, feet, label) {
    step(); step([direction, 'dash']);
    for (let i = 0; i < 40; i++) {
      const x = state().x;
      if (direction === 'right' ? x >= launchX : x <= launchX) break;
      step([direction, 'dash']);
    }
    for (let i = 0; i < 120; i++) {
      step([direction, 'jump', 'dash']);
      const p = state();
      if (i > 3 && p.ground) { landFeet(feet, label); step(); return p; }
    }
    throw Error(`no landing at ${label}: ${JSON.stringify(state())}`);
  }
  function phase(id) { return `(()=>{const g=G.level.gimmicks.find(g=>g.id==='${id}');return G.level.playAge-worldGraceAge(g);})()`; }
  const gimmickState = id => `worldGimmickState(G.level.gimmicks.find(g=>g.id==='${id}'),G.level.playAge)`;
  // Vents: cross from the start of the off phase (off and warning are both safe).
  function ventOff(id) { wait(`${gimmickState(id)}==='off'`, 'vent off ' + id, 480); }
  // Presses: set off while the head is down; Giga meets its side and passes under as it rises.
  function pressDown(id) { wait(`${gimmickState(id)}==='hold'`, 'press down ' + id, 480); }
  function dwell0(id) { wait(`(${phase(id)})>=0&&(${phase(id)})%240===0`, id + ' dwell0', 480); }
  function rideHorizontal(id, approach, exit) {
    go(approach);
    dwell0(id);
    for (let i = 0; i < 24; i++) step(['right', 'jump']);
    for (let i = 0; i < 16; i++) step(['jump']);
    wait('!!G.player.ride', id + ' boarding', 16);
    wait("G.player.ride&&worldGimmickState(G.player.ride.meta,G.level.playAge)==='dwell1'", id + ' arrival');
    go(exit);
  }
  function rideLift(id, endFeet) {
    wait(`G.player.ride&&G.player.ride.meta.id==='${id}'`, id + ' boarding', 300);
    wait(`G.player.ride&&Math.abs(G.player.y+G.player.h-${endFeet})<1&&worldGimmickState(G.player.ride.meta,G.level.playAge).startsWith('dwell')`, id + ' arrived', 300);
    landFeet(endFeet, id + ' arrival');
  }
  // Single-wall kick climb: hold toward the wall, re-press jump on each contact
  // until the feet clear `top`, then steer onto the floor beside the opening.
  function climbWall(wallSide, top, exitDirection, label) {
    const wallDir = wallSide === 'right' ? 1 : -1;
    let hold = 14;
    step();
    for (let i = 0; i < 400 && state().feet >= top - 2; i++) {
      const p = state();
      if (i > 5 && p.ground) throw Error(label + ' fell back down: ' + JSON.stringify(p));
      if (hold === 0 && p.wall === wallDir) { step([wallSide]); hold = 12; }
      const buttons = [wallSide];
      if (hold > 0) { buttons.push('jump'); hold--; }
      step(buttons);
    }
    for (let i = 0; i < 80 && !state().ground; i++) step([exitDirection]);
    landFeet(top, label);
  }
  // Expanded-roster encounters use their counters: a charge for low Crawlers and shielded Lancers, jumping shots at
  // fliers above the shot line, jumps over floor waves, and spacing from heavy walkers and lobbed shells.
  const fightInfo = (x0, x1) => `(()=>{const P=G.player,fx=cx(P);let e=null;
    for(const t of G.ents)if(t.enemy&&!t.dead&&cx(t)>=${x0}&&cx(t)<=${x1}&&(!e||Math.abs(cx(t)-fx)<Math.abs(cx(e)-fx)))e=t;
    if(!e)return null;
    const wave=G.eshots.some(s=>s.kind==='wave'&&Math.abs(cx(s)-fx)<52&&Math.sign(s.vx)===Math.sign(fx-cx(s)));
    const shell=G.eshots.some(s=>(s.kind==='shell'||s.kind==='bomb')&&Math.abs(cx(s)+s.vx*24-fx)<28);
    return {k:e.constructor.name,dx:cx(e)-fx,ey:cy(e),top:e.y,bot:e.y+e.h,muzzle:P.y+10,ground:P.onGround,charge:P.charge,face:P.face,
      guard:!!(e.guarding&&e.guarding())&&e.face*(fx-cx(e))>0,wave,shell};})()`;
  // Walks right (up to `approach`, default far enough to bring x1 on screen) until an enemy in the range spawns;
  // `min`/`max` keep Giga's centre inside a safe stretch while she spaces and dodges.
  function fight(x0, x1, label, { approach = x1 - 140, min = -Infinity, max = Infinity, limit = 1500 } = {}) {
    if (!combat) return;
    let jump = 0, backing = false;
    for (let i = 0; i < limit; i++) {
      const t = s.game.run(fightInfo(x0, x1));
      if (!t && state().x < approach) { step(['right']); continue; }
      if (!t) { if (process.env.FOUNDRY_TRACE) console.log('fight done', label, i, JSON.stringify(state())); return; }
      const toward = t.dx < 0 ? 'left' : 'right', away = t.dx < 0 ? 'right' : 'left', dist = Math.abs(t.dx);
      const buttons = [];
      if (jump > 0) { buttons.push('jump'); jump--; }
      else if (t.ground && t.wave) { buttons.push('jump'); jump = 18; }
      const low = t.top >= t.muzzle + 3, flier = t.bot <= t.muzzle - 3 && ['Gnat', 'Bomber', 'HiveCarrier', 'Drone'].includes(t.k);
      const need = low ? 34 : t.k === 'Lancer' && t.guard ? 90 : 0;
      if (need) {
        // Back off to a safe spacing with the charge held, turn, then release.
        backing = dist < 50 || (backing && dist < 80);
        const aimed = !backing && dist <= 112 && t.face === Math.sign(t.dx);
        if (!(t.charge >= need && aimed)) buttons.push('shoot');
        if (backing) buttons.push(away); else if (dist > 112 || t.face !== Math.sign(t.dx)) buttons.push(toward);
      } else if (flier) {
        if (dist > 150) buttons.push(toward);
        else if (t.ground && !jump) { buttons.push('jump'); jump = 20; }
        if (!t.ground && Math.abs(s.game.run('G.player.y+10') - t.ey) < 6) buttons.push('shoot');
        if (t.face !== Math.sign(t.dx) && !buttons.includes(toward)) buttons.push(toward);
      } else {
        const spacing = t.k === 'Juggernaut' ? 72 : t.k === 'Lancer' ? 60 : 0;
        if (t.shell || dist < spacing) buttons.push(away);
        else if (t.face !== Math.sign(t.dx) || (t.k === 'Shellguard' && dist > 130)) buttons.push(toward);
        if (i % 6 === 0) buttons.push('shoot');
      }
      const x = state().x;
      step(buttons.filter(b => !(b === 'left' && x <= min) && !(b === 'right' && x >= max)));
    }
    throw Error(label + ' not cleared: ' + JSON.stringify(state()) + ' ' + JSON.stringify(s.game.run(fightInfo(x0, x1))));
  }
  return { s, combat, step, state, wait, go, landFeet, hop, dashJump, ventOff, pressDown, dwell0, rideHorizontal, rideLift, climbWall, clear, fight, actions };
}

function mainRoute(options = {}) {
  const s = startFresh('fire', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  const d = driver(s, !options.isolateEnemies);

  // Roof Intake and Drop Shaft
  d.go(118); d.hop('right', 144, 'crate top');
  d.go(456); d.hop('right', 144, 'vent housing');
  d.go(640); d.wait('G.player.onGround&&G.player.y+26===256', 'shaft first landing', 120, ['right']);
  d.go(860); d.landFeet(400, 'shaft foot / first checkpoint');
  assert.equal(s.game.run('G.checkpoint&&G.checkpoint.x'), 856);

  // Ladle Floor
  d.fight(880, 1010, 'ladle crawler');
  d.go(1000); d.ventOff('foundry-steam-lesson'); d.go(1080);
  d.go(1168); d.hop('right', 400, 'first lava hop');
  d.rideHorizontal('foundry-ladle-carrier-1', 1300, 1500);
  d.rideHorizontal('foundry-ladle-carrier-2', 1505, 1720);
  d.go(1804); d.landFeet(400, 'second checkpoint');
  assert.equal(s.game.run('G.checkpoint.x'), 1800);

  // Press Line
  d.go(1838); d.hop('right', 368, 'press line step');
  d.go(1900); d.pressDown('foundry-press-1'); d.go(1972);
  d.pressDown('foundry-press-2'); d.go(2080);
  d.go(2104); d.hop('right', 336, 'refuge block');
  d.go(2200); d.wait('G.player.onGround&&G.player.y+26===368', 'belt two landing', 60, ['right']);
  d.pressDown('foundry-press-3'); d.go(2312);
  d.pressDown('foundry-press-4'); d.go(2392);
  d.go(2700); d.wait('G.player.onGround', 'hall floor', 60, ['right']); d.landFeet(400, 'hall floor');

  // Furnace Hall lifts
  d.go(2700); d.dwell0('foundry-hall-lift-1'); d.go(2760); d.rideLift('foundry-hall-lift-1', 304);
  d.go(2800); d.go(2850); d.dwell0('foundry-hall-lift-2'); d.go(2888); d.rideLift('foundry-hall-lift-2', 208);
  d.hop('right', 208, 'upper hall ledge'); d.clear(2900, 3010, 'hall walker');
  d.go(2990); d.hop('right', 176, 'hall exit');
  d.go(3100); d.landFeet(176, 'bridge checkpoint');
  assert.equal(s.game.run('G.checkpoint.x'), 3096);
  d.fight(3120, 3200, 'gorge shellguard', { approach: 0 });

  // Slag Bridge
  d.go(3184); d.hop('right', 176, 'gorge gap 1');
  d.go(3392); d.ventOff('foundry-bridge-steam'); d.go(3520);
  d.go(3616); d.hop('right', 176, 'gorge gap 2');
  d.go(3708); d.hop('right', 144, 'turret block'); d.clear(3720, 3820, 'bridge turret');
  d.go(3736); d.go(3750, 'left'); d.hop('right', 128, 'turret perch'); // launch window for the 16px perch
  d.rideHorizontal('foundry-gorge-carrier', 3860, 4010);
  d.go(4044); d.pressDown('foundry-gantry-press-1'); d.go(4110);
  d.go(4124); d.pressDown('foundry-gantry-press-2'); d.go(4196);
  d.go(4242); d.hop('right', 176, 'gorge gap 4');
  d.go(4380); d.clear(4380, 4460, 'last walker'); d.go(4446); d.hop('right', 144, 'last rise');
  d.go(4540); d.fight(4500, 4850, 'gate juggernaut');
  d.go(4848); for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door');
  assert.equal(s.game.run('G.lives'), 3);
  assert.equal(s.game.run('G.progress.collectibles.length'), 0);
  assert.equal(s.game.run('G.player.weapon'), 0);
  return d;
}

function section(x, feet) {
  const s = startFresh('fire', { isolateEnemies: true });
  advance(s, [], 180);
  const cy = Math.max(0, Math.min(224, feet - 176));
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.camx=Math.max(0,${x}-128);G.camy=${cy};`);
  advance(s, [], 1);
  return driver(s);
}
// Heart: turn back at the shaft foot, cross the cellar pit with a dash jump.
function heartRoute() {
  const d = section(860, 400);
  d.go(470, 'left');
  d.dashJump('left', 398, 400, 'cellar pit (outbound)');
  d.go(150, 'left'); d.wait('hasCollectible("heart-fire")', 'Heart collection', 60);
  d.go(200); d.dashJump('right', 274, 400, 'cellar pit (return)');
  d.go(860);
  assert.equal(d.s.game.run('G.player.maxhp'), 30);
  return d;
}
// Arms: wall-kick up the chimney over the Press Line refuge block.
function armsRoute() {
  const d = section(2165, 336);
  d.climbWall('right', 144, 'left', 'service chimney');
  d.go(2072, 'left'); d.wait('hasCollectible("armor-arms")', 'Arms collection', 60, ['up']); // capsule reach: stand, then UP
  d.go(2160); d.wait('G.player.onGround&&G.player.y+26===336', 'drop back to the refuge', 200, []);
  assert.equal(d.s.game.run('G.player.ch1===24&&G.player.ch2===64'), true);
  return d;
}
module.exports = { driver, mainRoute, section, heartRoute, armsRoute };

if (require.main === module) {
  const d = mainRoute({ isolateEnemies: process.argv.includes('--isolate') });
  console.log('PASS Foundry main route', d.state(), 'actions', d.actions.length);
  if (process.argv.includes('--record')) {
    const fs = require('node:fs'), path = require('node:path');
    const traces = [{ name: 'Baseline main route', seed: 2026, start: null, actions: d.actions }];
    for (const [name, run, start] of [
      ['Heart cellar', () => heartRoute(), { x: 860, feet: 400 }],
      ['Arms chimney', () => armsRoute(), { x: 2165, feet: 336 }],
    ]) traces.push({ name, seed: 2026, start, actions: run().actions });
    fs.writeFileSync(path.join(__dirname, 'foundry-replay.json'), JSON.stringify({ generatedBy: 'node tools/foundry-route.cjs --record', traces }) + '\n');
  }
}
