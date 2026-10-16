'use strict';
// Actual-input routes for Core Works (fortress2). Hazard phases are read from the shared world clock and each record's own grace,
// period and well cycle, as a player reads the tells: every timed wait is on the real gimmick state, never a guessed tick count.
// Positions are set only for the positioned fixtures in the secrets, recovery and retry sections, and each states its own setup.
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');

const REC = id => `G.level.gimmicks.find(g=>g.id==='${id}')`;
const gimmickState = id => `worldGimmickState(${REC(id)},G.level.playAge)`;
// Ticks into a record's own cycle after its grace: a pulse record repeats every `period`, a well every WHEEL_CYCLE.
const cyclePhase = id => `(()=>{const r=${REC(id)},c=r.kind==='pulse'?r.period:WHEEL_CYCLE;return ((G.level.playAge-worldGraceAge(r))%c+c)%c;})()`;
const gone = (k, col, row) => `G.level.spawns.find(s=>s.k==='${k}'&&s.x===${col * 16 + 8}&&s.y===${(row + 1) * 16}).gone`;
const cpActive = col => `Math.round((G.checkpoint.x-8)/16)===${col}`;

function worksDriver(s, combat) {
  const d = driver(s, combat);
  // Wait until a record's cycle phase lies in [lo, hi).
  d.phase = (id, lo, hi, label, limit = 600, buttons = []) => d.wait(`(x=>x>=${lo}&&x<${hi})(${cyclePhase(id)})`, label, limit, buttons);
  // Jump with a held jump (hold ticks), steering `dir` (null: straight up), until `until` holds. Each step is real input.
  d.airCross = (dir, holdTicks, until, label, limit = 300) => {
    for (let i = 0; i < limit; i++) {
      const p = d.state();
      if (until(p)) return p;
      d.step([...(dir ? [dir] : []), ...(i < holdTicks ? ['jump'] : [])]);
    }
    throw Error(label + ': ' + JSON.stringify(d.state()));
  };
  // Wait until a pulse cell (the one in column `col` of record `id`) is lit.
  d.waitCell = (id, col, label, limit = 600) => d.wait(`${REC(id)}.cells.find(c=>c.rect[0]===${col}).active`, label, limit);
  // Float up under a well: hold jump until the feet reach `trigger` (above a lip's underside), then steer right for `steer` ticks with
  // the jump still held (a steer while rising under the lip bonks its underside, so the trigger comes first). Stops when `until` holds.
  d.floatUp = (until, label, { trigger = 176, steer = 16, hold = 60, limit = 200 } = {}) => {
    // A jump needs a fresh press: stand grounded and release the jump for one tick first.
    d.wait('G.player.onGround', label + ': grounded', 300);
    d.step([]);
    let steerT = -1;
    for (let i = 0; i < limit; i++) {
      const p = d.state();
      if (until(p)) return p;
      if (steerT < 0 && p.feet <= trigger) steerT = 0;
      if (steerT >= 0) steerT++;
      // Landed on the ledge or lip short of `until`: walk on east (the ledge or deck is flat there).
      if (p.ground && steerT > steer) { d.step(['right']); continue; }
      d.step([...(i < hold ? ['jump'] : []), ...(steerT >= 0 && steerT <= steer ? ['right'] : [])]);
    }
    throw Error(label + ': ' + JSON.stringify(d.state()));
  };
  // Walk (either way) until the centre is at x. Use it only where no well is active, since a pull would drag her off the mark.
  d.stand = (x, label = 'stand', limit = 400) => {
    for (let i = 0; i < limit; i++) {
      const p = d.state();
      if (Math.abs(p.x - x) < 1.6) return p;
      d.step([p.x < x ? 'right' : 'left']);
    }
    throw Error(label + ': ' + JSON.stringify(d.state()));
  };
  return d;
}

// Main route: start (col 2, row 20) to the shutter at col 368, with CP1, CP2 and CP3 activated on the way.
// Flux lift ride from the floor at x 1584: a held jump is caught while the lift is active (take-off phases 68-87, measured). The jump
// is held until her feet pass 100 px; then she steers east for 16 ticks, out of the slot onto the gantry at col 100 (the lift's pull keeps
// her near the hub, so a longer or earlier steer overshoots the gantry's west end).
function liftRide(d) {
  d.phase('works-well-lift', 68, 88, 'lift take-off phase');
  let steerT = -1;
  for (let i = 0; i < 200; i++) {
    const p = d.state();
    if (p.ground && Math.abs(p.feet - 80) <= 2 && p.x >= 1590) break;
    if (steerT < 0 && p.feet <= 100) steerT = 0;
    if (steerT >= 0) steerT++;
    d.step(steerT >= 0 && steerT <= 16 ? ['right', 'jump'] : steerT < 0 ? ['jump'] : []);
  }
  assert.equal(d.state().ground && Math.abs(d.state().feet - 80) <= 2, true, 'the lift lands her on the gantry floor');
}
function mainRoute(options = {}) {
  const s = startFresh('fortress2', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  const d = worksDriver(s, !options.isolateEnemies);
  const T = {};
  const mark = label => {
    T[label] = { tick: d.actions.reduce((a, b) => a + b.ticks, 0), age: s.game.run('G.level.playAge') };
    if (options.trace) console.log('mark', label, JSON.stringify(T[label]), JSON.stringify(d.state()));
    if (options.stopAt === label) throw { stopped: true };
  };
  try {
    // Leg 1 (coolant sump, east): H0 harmless bridge, I0 lesson frost, W0 dish, H1 channel bridge, CP1.
    d.go(176);
    d.phase('works-light-h0', 0, 60, 'H0 take-off phase');
    d.go(282);
    d.fight(300, 360, 'intake walker', { approach: 282 });
    d.go(416);                       // I0 lesson frost (cols 26-31)
    d.go(512);                       // solid floor at col 32
    // The W0 dish (cols 33-37) is 16 px deep and 80 px wide: Giga drops in, collects the small health on its floor and jumps out east
    // once the dish stops pulling (a pull toward the hub at x 568 only holds her while it is active).
    d.go(586);
    d.wait(`${gimmickState('works-well-w0')}!=='active'`, 'W0 stops', 200);
    d.airCross('right', 22, p => p.ground && p.x >= 616 && Math.abs(p.feet - 336) <= 2, 'W0 jump out east');
    mark('W0');
    d.go(690);                       // H1 lip (col 43)
    d.phase('works-light-h1', 0, 60, 'H1 take-off phase');
    d.go(866);                       // across the H1 bridge, onto solid col 54
    d.go(1010);                      // CP1 (col 62)
    mark('CP1');
    assert.equal(s.game.run(cpActive(62)), true, 'CP1 active');
    // Soffit (cols 84-94), Shellguard marker before the sump; I1 hop and frost over the sump.
    d.fight(1160, 1230, 'crawler', { approach: 1060 });
    d.fight(1440, 1520, 'soffit shellguard', { approach: 1400 });
    d.go(1522);                      // the two-tile hole (cols 96-97) at col 95
    d.airCross('right', 20, p => p.ground && p.x >= 1584, 'I1 hop the hole onto the frost');
    d.go(1776);                      // across the sump's frost onto solid col 110
    mark('sump');
    // Coolant line: C1 frost runway into the dry pocket (jump out off, C1 well), C2 frost over spikes.
    d.go(1872);                      // solid col 117, west end of the C1 runway
    d.go(2030);                      // runway (cols 118-125); the frost falls under her into the 32 px trench
    d.wait(`${gimmickState('works-well-c1')}==='off'`, 'C1 well off', 200);
    d.stand(2026, 'C1 take-off point');
    d.airCross('right', 22, p => p.ground && p.x >= 2080 && Math.abs(p.feet - 336) <= 2, 'C1 jump out east over the wall at col 129');
    mark('C1');
    d.go(2200);
    // C2: a 128 px frost runway over spikes, a 48 px spike pocket, then solid floor at col 153. The runway is entered at the C2 well's
    // phases 30-130 (see the design); the jump across the pocket is taken from the runway's last record.
    d.go(2256);
    d.phase('works-well-c2', 30, 130, 'C2 start phase');
    d.go(2384);
    d.airCross('right', 22, p => p.ground && p.x >= 2450 && Math.abs(p.feet - 336) <= 2, 'C2 jump the spike pocket');
    mark('C2');
    // Riser hall and stair: s1 (col 176) to s4 (col 171), each lit in turn; the fabrication floor's east lip is at col 167.
    // The hall Hopper is fought from the east side of the C2 pocket, with a floor clamp so its hits never carry her into it.
    d.go(2490);
    d.fight(2530, 2600, 'hall hopper', { approach: 2490, min: 2480 });
    d.fight(2690, 2800, 'hall gnat', { approach: 2680, max: 2790 });
    d.stand(2782, 'stair foot');
    d.waitCell('works-light-stair', 176, 's1 lit', 300);
    d.airCross('right', 22, p => p.ground && Math.abs(p.feet - 304) <= 2 && p.x >= 2822, 'board s1');
    d.stand(2817, 's1 west edge');   // a hop from the east half lands on s2's west face, so the hop starts from the west edge
    d.waitCell('works-light-stair', 178, 's2 lit', 300);
    d.airCross('right', 22, p => p.ground && Math.abs(p.feet - 272) <= 2 && p.x >= 2850, 's1 to s2');
    // Each hop starts from the step's end that faces the next step: a hop from s2's east edge overshoots s3.
    d.stand(2852, 's2 take-off point');
    d.waitCell('works-light-stair', 174, 's3 lit', 300);
    d.airCross('left', 22, p => p.ground && Math.abs(p.feet - 240) <= 2 && p.x <= 2790, 's2 to s3');
    d.stand(2788, 's3 take-off point');
    d.waitCell('works-light-stair', 171, 's4 lit', 300);
    d.airCross('left', 22, p => p.ground && Math.abs(p.feet - 208) <= 2 && p.x <= 2742, 's3 to s4');
    d.stand(2742, 's4 take-off point');
    d.airCross('left', 22, p => p.ground && Math.abs(p.feet - 192) <= 2 && p.x <= 2680, 's4 to the fabrication floor');
    mark('stair top');
    assert.equal(s.game.run(cpActive(162)), true, 'CP2 active');
    // Fabrication line westward: H2 bridge over spikes, then the relay (span A, frost island, span B), then the floor by the lift.
    d.go(2404, 'left');
    d.phase('works-light-h2', 0, 50, 'H2 take-off phase');
    d.go(2216, 'left');
    mark('H2');
    d.fight(2100, 2180, 'line lancer', { approach: 2216, min: 2170, max: 2220 });
    d.stand(2030, 'relay lip');
    d.phase('works-light-relay-a', 0, 30, 'relay take-off phase');   // starts at 0-40 cross, 44-76 die (span B's last cell)
    d.go(1680, 'left');
    mark('relay');
    d.fight(1600, 1700, 'lift walker', { approach: 1678, min: 1600, max: 1690 });
    // Flux lift: a held jump from the floor at the slot's centre (x 1584) is caught while the lift is active; the take-off phase
    // window is 68-87 (measured). The jump is held until her feet pass 100 px; then she steers east for 16 ticks, out of the slot
    // (the lift's pull keeps her near the hub, so a longer or earlier steer overshoots the gantry's west end).
    d.stand(1584, 'lift floor', 400);
    liftRide(d);
    assert.equal(d.state().ground && Math.abs(d.state().feet - 80) <= 2, true, 'the lift lands her on the gantry floor');
    mark('gantry');
    // Gantry: rest (large health) at col 108, then east along the gantry to its end at col 199.
    d.go(1736);
    d.fight(2050, 2120, 'gantry turret', { approach: 1990 });
    d.go(2066);                      // the turret perch (col 130) is a one-tile step: a short hop
    d.airCross('right', 14, p => p.ground && Math.abs(p.feet - 80) <= 2 && p.x >= 2100, 'gantry perch hop');
    d.fight(2250, 2330, 'gantry gnat', { approach: 2200 });
    d.fight(2380, 2440, 'gantry gnat 2', { approach: 2330 });
    d.fight(2620, 2700, 'gantry bomber', { approach: 2550 });
    d.fight(2820, 2900, 'gantry juggernaut', { approach: 2760 });
    d.fight(3010, 3090, 'gantry shellguard', { approach: 2950 });
    d.go(3190);
    mark('gantry end');
    // The plunge: 192 px to the lower vessel floor; CP3 at col 204.
    d.go(3280);
    assert.equal(s.game.run(cpActive(204)), true, 'CP3 active');
    mark('CP3');
    // Lower vessel: V2 float lesson (F1), then V3 (F2) float onto the deck lip.
    d.fight(3440, 3530, 'vessel gnat', { approach: 3380 });
    // V2: the F1 float from under its hub (x 3390) lands on the ledge (cols 213-215) for take-off phases 36-81.
    d.stand(3390, 'V2 take-off point');
    d.phase('works-well-f1', 40, 76, 'V2 take-off phase');
    d.floatUp(p => p.ground && Math.abs(p.feet - 176) <= 2 && p.x >= 3408, 'V2 float onto the ledge');
    mark('V2');
    d.go(3480);                      // off the ledge's east end, down onto the vessel floor
    // V3: the F2 float from x 3670 (under its hub, beside the deck lip) lands on the deck for take-off phases 33-81.
    d.stand(3670, 'V3 take-off point');
    d.phase('works-well-f2', 40, 76, 'V3 take-off phase');
    d.floatUp(p => p.ground && Math.abs(p.feet - 176) <= 2 && p.x >= 3684, 'V3 float onto the deck');
    mark('deck');
    // The core span (cols 238-249): the bridge is lit at phases 20-150; the gap at cols 246-247 is crossed with a tap.
    d.go(3792);
    d.phase('works-light-core', 20, 50, 'core take-off phase');
    d.go(3932);
    d.airCross('right', 12, p => p.ground && p.x >= 3972, 'core gap');
    d.go(4000);
    mark('core');
    // Control deck to the shutter: the deck's Lancer, Hive Carrier, Walker, Shellguard, Juggernaut and turret (on its perch).
    d.fight(4340, 4440, 'deck lancer', { approach: 4260 });
    d.fight(4600, 4700, 'deck hive carrier', { approach: 4500 });
    d.fight(4820, 4920, 'deck walker', { approach: 4740 });
    d.go(5000);                      // the Shellguard is hit only while open, from about 90 px (the fight helper does not close in)
    d.fight(5040, 5140, 'deck shellguard', { approach: 5000, min: 4990 });
    d.fight(5230, 5330, 'deck juggernaut', { approach: 5160 });
    d.fight(5440, 5500, 'deck turret', { approach: 5350 });
    // The deck turret's perch (col 342) is a one-tile step: a short hop.
    d.go(5456);
    d.airCross('right', 14, p => p.ground && Math.abs(p.feet - 176) <= 2 && p.x >= 5490, 'deck turret perch hop');
    d.go(5870);
    mark('door');
    for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
    assert.equal(s.game.run('G.phase'), 'door', 'the shutter opens');
  } catch (e) {
    if (e && e.stopped) return { s, d, T };
    throw e;
  }
  return { s, d, T };
}

module.exports = { worksDriver, mainRoute, liftRide, gimmickState, cyclePhase, gone, cpActive };
if (require.main === module) {
  const { d, T } = mainRoute({ isolateEnemies: process.argv.includes('--isolate'), trace: true });
  console.log('PASS Core Works partial route', JSON.stringify(T), JSON.stringify(d.state()));
}

// ---- Secrets: each is a positioned fixture (its setup is stated here), played with real input from there ----
// The fixture starts Giga on a floor at (x, feet) with the stage clock set to a record's phase (`clock`, `phase`); the checkpoints
// are untouched, so a checkpoint is active only when Giga has stood beside it (activation is by column and height).
function fixture(x, feet, { clock = null, phase = 0, setup = '', combat = false } = {}) {
  const s = startFresh('fortress2', { isolateEnemies: !combat });
  advance(s, [], 180);
  if (clock) s.game.run(`(()=>{const r=${REC(clock)};G.level.playAge=worldGraceAge(r)+${phase}-1;for(const q of G.level.gimmicks)q.state=worldGimmickState(q,G.level.playAge);})()`);
  if (setup) s.game.run(setup);
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;G.camx=Math.max(0,${x}-128);G.camy=${Math.max(0, Math.min(224, feet - 176))};`);
  advance(s, [], 1);
  return s;
}
// Overflow duct (S1): the stair's top step s4 (phase 130: s5 lights at 130, s6 at 150). s4 to s5 is a 22-tick hold steering east;
// s5 to s6 a 14-tick hold; s6 to the duct mouth a 4-tick hop (longer holds bonk the mouth's wall below its floor).
function overflowRoute() {
  const s = fixture(2756, 208, { clock: 'works-light-stair', phase: 130 });
  const d = worksDriver(s, false);
  d.airCross('right', 22, p => p.ground && Math.abs(p.feet - 176) <= 2 && p.x >= 2800, 'S1 s4 to s5');
  d.stand(2812, 'S1 s5 east side');
  d.airCross('right', 14, p => p.ground && Math.abs(p.feet - 160) <= 2 && p.x >= 2843 && p.x <= 2869, 'S1 s5 to s6');
  d.stand(2858, 'S1 s6 take-off');
  d.airCross('right', 4, p => p.ground && Math.abs(p.feet - 160) <= 2 && p.x >= 2891 && p.x <= 2933, 'S1 s6 into the duct mouth');
  d.go(3040, 'right');
  assert.equal(s.game.run(gone('L', 189, 9)), true, 'S1 Extra Life collected in the overflow duct');
  // Exit: west off the mouth floor drops her into the hall (176 px) onto the hall floor.
  d.go(2900, 'left');
  d.wait('G.player.onGround&&G.player.y+26===336', 'S1 back on the hall floor', 300, ['left']);
  return { s, d };
}
module.exports.overflowRoute = overflowRoute;
module.exports.fixture = fixture;

// Valve pocket (S2): Giga stands on the bay floor (x 1400, feet 192; no clock). The bay hole (cols 89-90) drops her onto the step
// (feet 240), she walks off the step into the pocket (feet 256), collects the large energy (col 88) and large health (col 85), then
// jumps back onto the step from its west side and jumps up through the hole from the step's east side with a steer east.
// A ground dash-jump across a gap: the dash is held along a run-up until the centre passes x0 (dir +1 east, -1 west), then the jump
// is pressed with the dash held (so the jump keeps dash speed in the air) and held for `hold` ticks. Returns once she is grounded again.
function dashJump(d, dir, x0, hold = 12, label = 'dash jump') {
  const side = dir > 0 ? 'right' : 'left';
  for (let i = 0; i < 60 && (dir > 0 ? d.state().x < x0 : d.state().x > x0); i++) d.step([side, 'dash']);
  let k = 0;
  for (let i = 0; i < 120; i++) {
    const p = d.state();
    if (k === 0 && p.ground) { d.step([side, 'dash', 'jump']); k = 1; continue; }
    d.step(k > 0 && k <= hold ? [side, 'jump'] : [side]);
    if (k > 0) k++;
    const q = d.state();
    if (q.ground && k > 2) return q;
  }
  throw Error(label + ': ' + JSON.stringify(d.state()));
}
// Valve pocket (S2): Giga stands on the bay floor (x 1400, feet 192; no clock). The bay hole (cols 89-90) drops her onto the step
// (feet 240); she walks off the step onto the pocket floor (feet 256, col 88) and collects the large energy. The viewing hole (cols
// 86-87) splits the pocket floor: a ground dash-jump west (run-up held, take-off at x 1410, hold 12) crosses it to col 85 and she
// collects the large health; a dash-jump east (take-off at x 1368, hold 12) crosses back to col 88. From col 88 she hops onto the
// step and climbs through the bay hole (a straight rise, steering east above the bay floor).
function valvePocketRoute() {
  const s = fixture(1400, 192);
  const d = worksDriver(s, false);
  d.go(1436, 'right');                              // into the hole: a 48 px drop onto the step
  d.wait('G.player.onGround&&G.player.y+26===240', 'S2 on the step', 120);
  d.go(1414, 'left');                               // off the step onto the pocket floor (x 1414 is short of the hole at 1408)
  d.wait('G.player.onGround&&G.player.y+26===256', 'S2 lands in the pocket', 120);
  d.stand(1416, 'S2 energy');
  assert.equal(s.game.run(gone('P', 88, 15)), true, 'S2 large energy collected');
  d.stand(1416, 'S2 dash run-up');
  const west = dashJump(d, -1, 1410, 12, 'S2 dash over the viewing hole to col 85');
  assert.ok(Math.abs(west.feet - 256) <= 2 && west.x <= 1370, 'S2 dash lands on col 85: ' + JSON.stringify(west));
  d.stand(1368, 'S2 large health');
  assert.equal(s.game.run(gone('E', 85, 15)), true, 'S2 large health collected');
  dashJump(d, 1, 1368, 12, 'S2 dash back over the hole to col 88');
  assert.ok(Math.abs(d.state().feet - 256) <= 2 && d.state().x >= 1414, 'S2 back on the pocket floor (col 88)');
  d.stand(1416, 'S2 step take-off');
  d.airCross('right', 12, p => p.ground && Math.abs(p.feet - 240) <= 2 && p.x >= 1434, 'S2 back onto the step');
  // Up through the hole (x 1424-1456): the hop rises straight, then steers east once above the bay floor (y192) at col 91.
  d.stand(1442, 'S2 hole take-off');
  d.floatUp(p => p.ground && Math.abs(p.feet - 192) <= 2 && p.x >= 1472, 'S2 up through the bay hole onto the bay floor', { trigger: 205, steer: 12, hold: 22 });
  return { s, d };
}
module.exports.valvePocketRoute = valvePocketRoute;

// Frost duct (S3): Giga stands on the gantry (x 1496, feet 80, the lift well still in its warning, so no pull). She steps off the
// gantry's west end onto the 64 px frost records (cols 84-91, feet 96) and dashes west with the dash held: 22 ticks per record,
// before the 30-tick shake drops either. She stops on solid col 83 and walks to the Extra Life at col 68.
function frostDuctRoute() {
  const s = fixture(1496, 80);
  const d = worksDriver(s, false);
  d.go(1468, 'left');                                 // off the gantry's west end: a 16 px drop onto runway-1 (cols 88-91)
  d.wait('G.player.onGround&&G.player.y+26===96', 'S3 on the runway', 60, ['left']);
  for (let i = 0; i < 80; i++) {                       // the dash: left with dash held, until she stands on solid col 83 (x <= 1330)
    const p = d.state();
    if (p.ground && Math.abs(p.feet - 96) <= 2 && p.x <= 1330) break;
    d.step(['left', 'dash']);
  }
  assert.equal(d.state().ground && d.state().x <= 1330, true, 'S3 dash across both frost records to solid col 83');
  d.go(1096, 'left');
  assert.equal(s.game.run(gone('L', 68, 5)), true, 'S3 Extra Life collected in the frost duct');
  return { s, d };
}
module.exports.frostDuctRoute = frostDuctRoute;

// ---- Disabled records for negatives (setup stated here): a pulse record gets no windows (never lit) and its tiles are cleared; a well
// gets the 'disabled' state (no pull). The game's own state machine is otherwise unchanged.
const disable = id => `(()=>{const g=${REC(id)};g.disabled=true;g.state='disabled';if(g.kind==='pulse')for(const c of g.cells){c.windows=[];c.on=0;c.off=0;c.active=false;G.level.t[c.rect[1]*G.level.w+c.rect[0]]=T_EMPTY;}})()`;
// Climbs from a drop by repeated west hops (a held jump of 14 ticks from each level) until grounded at `feet` and at or west of x.
function climb(d, feet, x, label, limit = 300) {
  for (let i = 0; i < limit; i++) {
    const p = d.state();
    if (p.ground && Math.abs(p.feet - feet) <= 2 && p.x <= x) return p;
    if (p.ground) { for (let k = 0; k < 14; k++) d.step(['left', 'jump']); } else d.step(['left']);
  }
  throw Error(label + ': ' + JSON.stringify(d.state()));
}
// Raw input for negatives: script items are [buttons | policy(p, i), ticks]; a death ends the run without asserting.
function attempt(s, script) {
  const g = s.game, look = () => g.run('({x:cx(G.player),feet:G.player.y+G.player.h,ground:G.player.onGround,wall:G.player.wallDir,state:G.player.state})');
  let p = look(), landings = [], was = p.ground, dead = false, minX = Infinity, maxX = -Infinity, minFeet = Infinity;
  outer: for (const [action, ticks] of script) for (let i = 0; i < ticks; i++) {
    advance(s, typeof action === 'function' ? action(p, i) : action, 1, { assertAlive: false });
    p = look(); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minFeet = Math.min(minFeet, p.feet);
    if (p.ground && !was) landings.push({ x: p.x, feet: p.feet });
    was = p.ground;
    if (p.state === 'dead') { dead = true; break outer; }
  }
  return { dead, landings, end: p, minX, maxX, minFeet };
}
// Kick policy (raw negatives): jump from the ground, kick whenever touching the wall toward `dir` (as the Ramparts checks do).
function kickPolicy(dir) {
  const side = dir > 0 ? 'right' : 'left'; let hold = 0, release = false;
  return p => {
    if (release) { release = false; return [side]; }
    if (hold > 0) { hold--; return [side, 'jump']; }
    if (p.wall === dir || p.ground) { release = true; hold = p.ground ? 20 : 12; }
    return [side];
  };
}
const landedAt = (a, feet, x0, x1) => a.landings.some(l => Math.abs(l.feet - feet) < 2 && l.x >= x0 && l.x <= x1);
// Holds a jump, steering east, until the feet pass `trigger` (the same rule as floatUp) for raw negatives.
// The same float rule as floatUp: the jump is held for `hold` ticks, and once the feet pass the trigger she steers east for `steer` ticks.
const floatPolicy = (trigger, steer = 16, hold = 60) => {
  let i = 0, t = -1;
  return p => {
    if (t < 0 && p.feet <= trigger) t = 0;
    if (t >= 0) t++;
    const keys = [];
    if (i++ < hold) keys.push('jump');
    if (t >= 0 && t <= steer) keys.push('right');
    return keys;
  };
};

// Retry: after a death, the run waits out the 170-tick death and respawns at the active checkpoint. Checks the respawn point (centre
// at the checkpoint's x, feet on its y), then that every pulse cell is off, every well is in its grace and every frost record intact
// while the clock runs its first 60 ticks.
function retryCheck(s, cp, label) {
  const g = s.game;
  for (let i = 0; i < 400 && g.run("G.phase!=='ready'"); i++) advance(s, [], 1, { assertAlive: false });
  assert.equal(g.run("G.phase"), 'ready', label + ': respawned');
  const at = g.run(`({x:cx(G.player),feet:G.player.y+G.player.h,cp:{x:G.checkpoint.x,y:G.checkpoint.y}})`);
  assert.ok(Math.abs(at.x - at.cp.x) < 1 && Math.abs(at.feet - at.cp.y) < 1, `${label}: respawn at the checkpoint ${JSON.stringify(at)}`);
  const cpCols = Math.round((at.x - 8) / 16);
  // The grace is checked at the respawn itself: the clock is zero, every pulse cell is off, every well is in its grace and every
  // frost record is intact.
  const graceFails = g.run(`[].concat(G.level.gimmicks.filter(r=>r.kind==='pulse'&&r.cells.some(c=>c.active)).map(r=>r.id),
    G.level.gimmicks.filter(r=>r.kind==='physics'&&!r.disabled&&worldGimmickState(r,G.level.playAge)!=='grace').map(r=>r.id),
    G.level.gimmicks.filter(r=>r.kind==='collapse'&&(r.phase||'intact')!=='intact').map(r=>r.id))`);
  assert.deepEqual(JSON.parse(JSON.stringify(graceFails)), [], label + ': every record restarts its grace at the respawn');
  // For the next 60 ticks no hard-light cell lies under the respawn point (the checkpoint's three columns).
  for (let i = 0; i < 400 && g.run('G.level.playAge<60'); i++) {
    advance(s, [], 1, { assertAlive: false });
    const bad = g.run(`G.level.gimmicks.some(r=>r.kind==='pulse'&&r.cells.some(c=>c.active&&c.rect[0]>=${cpCols}&&c.rect[0]<=${cpCols + 2}))`);
    assert.equal(bad, false, label + ': no hard-light cell under the respawn point during grace');
  }
  return { respawn: at, graceAtRespawn: true };
}
// Retry fixtures: each has the checkpoints up to the death's checkpoint marked as passed, and a death by real spikes or a fall.
const markCp = col => `(()=>{const cp=G.level.checkpoints.find(c=>Math.round((c.x-8)/16)===${col});cp.on=true;G.checkpoint=cp;})()`;
function retryCP1() {   // death at the C2 spikes (after CP1, before CP2): the C2 well at phase 10 (C2 starts at 0-25 die)
  const s = fixture(2256, 336, { clock: 'works-well-c2', phase: 10, setup: markCp(62) });
  assert.equal(attempt(s, [[['right'], 200]]).dead, true, 'the C2 runway at phase 10 kills');
  return retryCheck(s, 62, 'CP1 retry');
}
function retryCP2() {   // death in the H2 gap (after CP2, before CP3): the H2 bridge at phase 100 (start phases 80-195 die)
  const s = fixture(2400, 192, { clock: 'works-light-h2', phase: 100, setup: markCp(62) + ';' + markCp(162) });
  assert.equal(attempt(s, [[['left'], 200]]).dead, true, 'the H2 bridge at phase 100 kills');
  return retryCheck(s, 162, 'CP2 retry');
}
function retryCP3() {   // death in the core gap (after CP3): the core bridge at phase 100 falls out under her (window 20-150)
  const s = fixture(3792, 176, { clock: 'works-light-core', phase: 100, setup: markCp(62) + ';' + markCp(162) + ';' + markCp(204) });
  assert.equal(attempt(s, [[['right'], 260]]).dead, true, 'the core span kills once its bridge has gone');
  return retryCheck(s, 204, 'CP3 retry');
}
module.exports.retryCP1 = retryCP1; module.exports.retryCP2 = retryCP2; module.exports.retryCP3 = retryCP3;
module.exports.disable = disable; module.exports.attempt = attempt; module.exports.landedAt = landedAt; module.exports.climb = climb;
module.exports.floatPolicy = floatPolicy; module.exports.markCp = markCp;

// ---- Recovery with real input: each fall lands on safe floor that leads back ----
// H1: Giga walks onto H1's first cell at phase 150 (cell 44 is off, cell 53 lit): she drops onto the channel steps and climbs west.
function recoverH1() {
  const s = fixture(690, 336, { clock: 'works-light-h1', phase: 150 });
  const d = worksDriver(s, false);
  d.go(760, 'right');
  d.wait('G.player.onGround', 'H1 landed in the channel', 200);
  climb(d, 336, 700, 'H1 climb back to the east lip side');
  assert.equal(s.game.run('G.player.state'), 'normal', 'H1 fall is not lethal');
  return { s, d };
}
// Sump: the frost record i1-1 falls under her (a 96 px drop to the sump floor); she climbs west by the exit steps.
function recoverSump() {
  const s = fixture(1540, 336);
  const d = worksDriver(s, false);
  d.go(1608, 'right');
  d.wait('G.player.onGround&&G.player.y+26===432', 'sump floor (96 px) after the frost falls under her', 300);
  climb(d, 336, 1530, 'I1 climb back west');
  return { s, d };
}
// C1: Giga walks the runway; the frost falls under her into the 32 px trench; she hops out west over the wall at col 117.
function recoverC1() {
  const s = fixture(1900, 336);
  const d = worksDriver(s, false);
  d.go(2000, 'right');
  d.wait('G.player.onGround&&G.player.y+26===368', 'C1 trench floor', 300);
  climb(d, 336, 1880, 'C1 hop out west');
  return { s, d };
}
// Stair miss: Giga stands on s1 as it turns off (phase 120): she drops 32 px onto the hall floor.
function recoverStair() {
  const s = fixture(2822, 304, { clock: 'works-light-stair', phase: 115 });
  const d = worksDriver(s, false);
  d.wait(`!${REC('works-light-stair')}.cells.find(c=>c.rect[0]===176).active`, 's1 turns off under her', 60);
  d.wait('G.player.onGround&&G.player.y+26===336', 'hall floor after the miss', 120);
  return { s, d };
}
// Lift re-entry from the bay: from the bay floor she hops the hole (cols 89-90) to the fabrication floor and rides the lift.
function recoverLiftFromBay() {
  const s = fixture(1400, 192);
  const d = worksDriver(s, false);
  d.airCross('right', 14, p => p.ground && p.x >= 1472 && Math.abs(p.feet - 192) <= 2, 'bay hole hop');
  d.stand(1584, 'lift floor');
  liftRide(d);
  return { s, d };
}
// V3 miss: the F2 float taken at phase 100 (after its window) drops her back onto the lower vessel; the retry at the window lands.
function recoverV3() {
  const s = fixture(3670, 272, { clock: 'works-well-f2', phase: 100 });
  const d = worksDriver(s, false);
  let steerT = -1;
  for (let i = 0; i < 120; i++) {
    const p = d.state();
    if (p.ground && i > 3) break;
    if (steerT < 0 && p.feet <= 176) steerT = 0;
    if (steerT >= 0) steerT++;
    d.step([...(i < 60 ? ['jump'] : []), ...(steerT >= 0 && steerT <= 16 ? ['right'] : [])]);
  }
  const miss = d.state();
  assert.ok(miss.ground && Math.abs(miss.feet - 272) <= 2 && miss.x < 3684, 'V3 miss lands her on the lower vessel floor ' + JSON.stringify(miss));
  d.phase('works-well-f2', 40, 76, 'V3 retry phase');
  d.floatUp(p => p.ground && Math.abs(p.feet - 176) <= 2 && p.x >= 3684, 'V3 retry float onto the deck');
  return { s, d };
}

// ---- Skip and negative claims: raw input from positioned fixtures, each a claim the plan makes ----
function skipClaims() {
  const out = [];
  const claim = (label, ok) => out.push({ label, ok: !!ok });
  // H1 without its bridge: the east lip (x >= 864 at feet 336) is unreachable by walking, jumps or kicks.
  { const s = fixture(690, 336, { setup: disable('works-light-h1') });
    const a = attempt(s, [[['right'], 160], [['right', 'jump'], 60], [kickPolicy(1), 300]]);
    claim('H1 without the bridge: the east lip is unreachable', !landedAt(a, 336, 864, 4000)); }
  // C1 and C2 cannot be crossed by walking: the C1 trench is a wall-to-wall fall, and the C2 runway's spikes kill.
  { const a = attempt(fixture(1900, 336), [[['right'], 300]]);
    claim('C1 cannot be crossed by walking', !landedAt(a, 336, 2064, 2200)); }
  claim('C2 cannot be crossed by walking (spikes)', attempt(fixture(2256, 336), [[['right'], 200]]).dead);
  // The lift is unreachable from the fabrication floor without its well (straight jumps and the steer rule).
  { const a = attempt(fixture(1584, 192, { setup: disable('works-well-lift') }), [[['jump'], 60], [floatPolicy(100, 16, 60), 200]]);
    claim('the gantry is unreachable without the lift well', a.minFeet > 80); }
  // The deck is unreachable from the lower vessel without F2 (the float's steer rule, 200 ticks).
  { const a = attempt(fixture(3670, 272, { setup: disable('works-well-f2') }), [[floatPolicy(176, 16, 60), 200]]);
    claim('the deck is unreachable from the lower vessel without F2', !landedAt(a, 176, 3684, 3800)); }
  // Lethal spikes: walking off into a disabled span kills (H2, relay, core span).
  claim('H2 spikes kill', attempt(fixture(2400, 192, { setup: disable('works-light-h2') }), [[['left'], 120]]).dead);
  claim('relay spikes kill', attempt(fixture(2030, 192, { setup: disable('works-light-relay-a') }), [[['left'], 150]]).dead);
  claim('core span spikes kill', attempt(fixture(3792, 176, { setup: disable('works-light-core') }), [[['right'], 200]]).dead);
  // Frost duct: walking across the two 64 px records falls into the bay (the sprint is the way across).
  { const a = attempt(fixture(1496, 80), [[['left'], 200]]);
    claim('S3 walking across falls into the bay', landedAt(a, 192, 1300, 1480) && !landedAt(a, 96, 1200, 1340)); }
  // Overflow duct: s5 is not lit at phase 92, so the s4-to-s5 hop misses; the s2-to-s3 hop passes under a lit s5 without a bonk.
  { const s = fixture(2756, 208, { clock: 'works-light-stair', phase: 92 });
    const a = attempt(s, [[['right', 'jump'], 22], [['right'], 60]]);
    claim('S1 s5 is unlit before s4 has lit it: the hop misses', !landedAt(a, 176, 2800, 2816)); }
  { const s = fixture(2852, 272, { clock: 'works-light-stair', phase: 135 });
    const a = attempt(s, [[['left', 'jump'], 22], [['left'], 60]]);
    claim('S1 s2-to-s3 hop passes under lit s5 without a bonk', landedAt(a, 240, 2784, 2808)); }
  return out;
}
module.exports.recoverH1 = recoverH1; module.exports.recoverSump = recoverSump; module.exports.recoverC1 = recoverC1;
module.exports.recoverStair = recoverStair; module.exports.recoverLiftFromBay = recoverLiftFromBay; module.exports.recoverV3 = recoverV3;
module.exports.skipClaims = skipClaims;

// ===== Null Architect (fortress2 boss): door fixture and a real-input Buster bot =====
// Giga stands 30 px before the shutter (the pre-door point) with the ordinary enemies isolated. The bot reads the live boss and
// presses only real keys (left, right, jump, shoot): it jumps at the start of a low scan, climbs onto a floor-wipe slab, otherwise
// holds about 70 px from the Architect, shoots, and jumps for the body at the apex of its float (a standing muzzle passes under it).
function architectDoorFixture(seed = 2026) {
  const s = startFresh('fortress2', { isolateEnemies: true });
  advance(s, [], 180);
  // The stage clear survives the save normalizer only with the intro, Citadel Ramparts and all eight masters cleared (the same as the
  // Warden fixture); the bot never selects a special weapon, so the fight stays Buster-only.
  s.game.run(`G.progress.intro=true;G.progress.fortress1=true;for(const d of WPN)if(d.boss)G.progress[d.clearField||d.boss]=true;Math.random=srng(${seed});`);
  s.game.run(`(()=>{const L=G.level,d=L.door;G.state='play';G.phase='play';G.pt=120;const P=G.player;P.state='normal';P.inv=0;P.hp=P.maxhp;P.weapon=0;
    P.x=d.col*16-P.w-30;P.y=(d.bot+1)*16-P.h;P.onGround=true;P.vx=0;G.camx=Math.max(0,d.col*16+16-256);G.camy=L.bossRoomY;})()`);
  advance(s, [], 1);
  return s;
}
const archSnapshot = g => g.run(`(()=>{const P=G.player,B=G.boss;return {
  px:cx(P),feet:P.y+P.h,pg:P.onGround,pst:P.state,php:P.hp,face:P.face,charging:P.charging,charge:P.charge,
  bx:B?cx(B):null,by:B?cy(B):null,bai:B?B.ai:null,batt:B?B.attack:null,baiT:B?B.aiT:null,bst:B?B.state:null,bhp:B?B.hp:null,
  scanLow:B?B.scanLow:null,slabs:B?B.slabs.filter(s=>!s.dead).map(s=>({x:s.x+s.w/2,y:s.y})):[],phase:G.phase};})()`);
function architectDecide(v, st) {
  const keys = [];
  if (v.bst === null) return keys;
  const dx = v.bx - v.px;
  // Low scan: its beam crosses the body band over the floor; the jump is taken at the start of the 18-tick beam.
  if (v.batt === 'scan' && v.bai === 'scan' && v.scanLow && v.baiT <= 2) st.jumpHold = 22;
  // Floor wipe: climb onto the slab nearest to Giga and stand on it through the strip.
  let move = 0;
  if (v.batt === 'wipe' && v.slabs.length && (v.bai === 'warning' || v.bai === 'wipe')) {
    const sl = v.slabs.reduce((a, b) => (Math.abs(b.x - v.px) < Math.abs(a.x - v.px) ? b : a));
    const on = Math.abs(v.feet - sl.y) <= 2 && Math.abs(v.px - sl.x) < 16;
    if (!on) { move = Math.sign(sl.x - v.px); if (v.pg && Math.abs(sl.x - v.px) < 12) st.jumpHold = 22; }
    if (Math.abs(sl.x - v.px) < 4) move = 0;
  } else {
    // Hold about 70 px from the Architect and close in if it drifts away.
    const want = Math.sign(dx) * 70;
    if (Math.abs(dx - want) > 10) move = Math.sign(dx - want);
    if (Math.abs(dx) > 150) move = Math.sign(dx);
  }
  // Body shots: a standing muzzle passes under the float band, so Giga jumps, charges the Buster while rising and releases at the
  // apex (feet 140 or higher), which fires a charge-1 shot (2 damage) at the body's height.
  // Body-shot jumps only where no beam or orb can meet her apex (idle, recovery, and the wipe's warning).
  const quiet = v.bai === 'idle' || v.bai === 'recover' || (v.bai === 'warning' && v.batt === 'wipe');
  if (v.pg && st.landCool <= 0 && quiet) { st.jumpHold = 22; st.landCool = 28; }
  if (st.landCool > 0) st.landCool--;
  if (st.jumpHold > 0) { keys.push('jump'); st.jumpHold--; }
  const airborne = !v.pg;
  if (airborne && v.feet <= 140 && v.charging && v.charge >= 34) { /* release: no shoot key this tick */ }
  else keys.push('shoot');
  if (move > 0) keys.push('right'); else if (move < 0) keys.push('left');
  else if (v.face !== Math.sign(dx) && Math.abs(dx) > 4) keys.push(dx > 0 ? 'right' : 'left');
  return keys;
}
function fightArchitect(s, { limit = 9000 } = {}) {
  const g = s.game, t0 = Date.now();
  for (let i = 0; i < 1200 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  const reached = g.run("G.phase==='boss'");
  if (!reached) return { reached: false, ticks: 0, phase: g.run('G.phase'), hp: g.run('G.player.hp') };
  // The shutter closes behind her once the boss phase starts (the door is at its closed state again).
  const doorAtBoss = g.run('G.level.door.state');
  const st = { jumpHold: 0, landCool: 0 };
  const hits = [], attacks = [], hpStart = g.run('G.player.hp');
  let ticks = 0, prevAi = '', prevBhp = g.run('G.boss.hp'), dead = false;
  for (; g.run("G.phase==='boss'") && ticks < limit; ticks++) {
    const v = archSnapshot(g);
    if (v.bai && v.bai !== prevAi && v.bai === 'warning') attacks.push({ tick: ticks, attack: v.batt });
    prevAi = v.bai || '';
    advance(s, architectDecide(v, st), 1, { assertAlive: false });
    const bhp = g.run('G.boss&&G.boss.hp');
    if (bhp < prevBhp) hits.push({ tick: ticks, bhp, attack: v.batt, ai: v.bai, aiT: v.baiT });
    prevBhp = bhp;
    if (g.run("G.player.state==='dead'")) { dead = true; break; }
  }
  const bossDefeated = g.run('!!G.bossDefeated');
  for (let i = 0; i < 900 && bossDefeated && !dead && !g.run('!!G.progress.fortress2'); i++) advance(s, [], 1, { assertAlive: false });
  return { reached, doorAtBoss, ticks, hpStart, hp: g.run('G.player.hp'), dead, bossHp: g.run('G.boss?G.boss.hp:null'), phase: g.run('G.phase'),
    victory: g.run('!!G.progress.fortress2'), attacks, hits, bossDefeated, ms: Date.now() - t0 };
}
module.exports.architectDoorFixture = architectDoorFixture; module.exports.fightArchitect = fightArchitect;
module.exports.archSnapshot = archSnapshot; module.exports.architectDecide = architectDecide;
