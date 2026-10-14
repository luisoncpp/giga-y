'use strict';
// Actual-input routes for the Jackpot Orbit layout (stage `gravity`, boss `beetle`). Wheel, card and bulb timing is read from the world
// clock and the gimmick states, as a player reads the rattle, the card flip and the bulb glow; positions are only set for section fixtures
// (the coin-chute heart, the high-roller suite lift and the marquee crown are secrets that need positioned fixtures because hazard
// strength or timing changes break them without any visible error, and the negative checks). Main route: run, jump and the Nova Buster
// only (no dash, no kicks, no armor, no special weapon). Structure follows docs/plans/campaign-redesign/stages/09-jackpot-orbit-redesign.md
// (Route, Checkpoints door and arena, Secrets, Skip analysis and planned negative checks, Hazard and platform records).
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');

const STAGE = 'gravity';
// Wheel clock contract: after the 60-tick grace and the record's `delay` a timed wheel warns 45 ticks, pulls 75 and rests 60 (180-tick cycle,
// the force-zone one). The state names are worldGimmickState's; check-jackpot.cjs asserts them against the runtime first, so a rename shows
// up there as one clear failure and not as a stuck wait inside a route.
const WHEEL = { cycle: 180, warning: 'warning', active: 'active', off: 'off', grace: 'grace', activeEnd: 120 };
// Checkpoint columns in route order (CP1 casino floor, CP2 lounge, CP3 counting room, CP4 hull).
const CP_COLS = [70, 120, 58, 178];

// ---- Runtime readers (expressions evaluated in the game's VM) ----
const rec = id => `G.level.gimmicks.find(g=>g.id==='${id}')`;
const wheelId = n => `jackpot-wheel-${n}`;
const wheelRec = n => rec(wheelId(n));
const wheelState = n => `${wheelRec(n)}.state`;
// Position in a record's own cycle (the grace and delay are skipped; negative ticks are mapped by the caller's guard, see waitFrom).
const phaseOf = (id, period) => `(()=>{const g=${rec(id)},p=${period || 'g.period||' + WHEEL.cycle},t=G.level.playAge-worldGraceAge(g);return ((t%p)+p)%p;})()`;
const wheelPhase = n => phaseOf(wheelId(n));
const gone = (k, col, row) => `G.level.spawns.find(s=>s.k==='${k}'&&s.x===${col * 16 + 8}&&s.y===${(row + 1) * 16}).gone`;
const cpActive = col => `Math.round((G.checkpoint.x-8)/16)===${col}`;
// Checkpoints passed once the route has reached checkpoint n (1-4). Real runs pass them in this order; checkpoints activate by column on any
// floor at their height, so a positioned fixture must mark the earlier ones itself (docs/lessons-learned).
const passed = n => n <= 0 ? '' : `(()=>{const cols=${JSON.stringify(CP_COLS.slice(0, n))};for(const c of G.level.checkpoints)if(cols.includes(Math.round((c.x-8)/16)))c.on=true;G.checkpoint=G.level.checkpoints.find(c=>Math.round((c.x-8)/16)===cols[cols.length-1])||null;})();`;
const place = (x, feet, air = false) => `G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=${!air};G.player.vy=0;G.player.vx=0;G.camx=Math.max(0,${x}-128);G.camy=${Math.max(0, Math.min(224, feet - 176))};`;

// ---- Setups for negative checks (a record switched off for good, a clock phase) ----
// A disabled record keeps its map cells (the pad or the notch stays solid or open) but never acts: state 'disabled', which the clock keeps.
const disable = id => `(()=>{const g=${rec(id)};g.disabled=true;g.state='disabled';})();`;
const noWheel = n => disable(wheelId(n));
const noBumper = id => disable(`jackpot-bumper-${id}`);
const noLowGrav = () => disable('jackpot-lounge');
// Pulse cells have no `disabled`: remove the records' cells (and their tiles) so a negative check proves the gap without them.
const withoutCards = (...ids) => ids.map(id => `(()=>{const L=G.level,g=L.gimmicks.find(g=>g.id==='${id}');for(const c of g.cells)L.t[c.rect[1]*L.w+c.rect[0]]=T_EMPTY;g.cells=[];})();`).join('');
// Puts a record `ph` ticks into its cycle (every other record moves with the clock too).
const atPhase = (id, ph) => `(()=>{const g=${rec(id)};G.level.playAge=worldGraceAge(g)+${ph};})();`;
const atAge = age => `G.level.playAge=${age};`;

function jackpotDriver(s, combat) {
  const d = driver(s, combat);
  const run = code => s.game.run(code);
  // Held jump steered onto a target centre; lands at `feet`. `hold` is the number of ticks jump stays down (44 for a full low-gravity jump).
  d.hopTo = (tx, feet, label, { hold = 24, steerAfter = 0, limit = 240 } = {}) => {
    d.step();
    for (let i = 0; i < limit; i++) {
      const p = d.state(), b = [];
      if (i < hold) b.push('jump');
      if (i >= steerAfter) { if (tx - p.x > 1.5) b.push('right'); else if (tx - p.x < -1.5) b.push('left'); }
      d.step(b);
      if (i > 3 && d.state().ground) { d.landFeet(feet, label); return; }
    }
    throw Error(`no landing at ${label}: ${JSON.stringify(d.state())}`);
  };
  // Full held jump toward `dir` that may land on either of two heights (a one-tile perch can be hopped over or landed on).
  d.hopAny = (dir, feets, label) => {
    d.step();
    for (let i = 0; i < 160; i++) {
      d.step([dir, 'jump']);
      const p = d.state();
      if (i > 3 && p.ground) { assert.ok(feets.some(f => Math.abs(p.feet - f) <= 2), `${label}: landed at ${JSON.stringify(p)}`); d.step(); return p; }
    }
    throw Error(`no landing at ${label}: ${JSON.stringify(d.state())}`);
  };
  // Stand still until a record is `lo`..`lo + span` ticks into its cycle (the grace and delay have passed).
  d.waitFrom = (id, lo, span, label, limit = 520) => d.wait(`(()=>{const g=${rec(id)},p=g.period||${WHEEL.cycle},t=G.level.playAge-worldGraceAge(g);return t>=0&&((t%p)-${lo}+p)%p<${span};})()`, label || `${id} phase ${lo}`, limit);
  // Stand still until the wheel has just come to rest: its off window (60 ticks) and the next warning (45 ticks, no pull) give 105 pull-free ticks.
  d.waitOff = (n, label, fresh = 20) => d.wait(`${wheelState(n)}==='${WHEEL.off}'&&${wheelPhase(n)}<${WHEEL.activeEnd + fresh}`, label || `wheel ${n} rests`, 520);
  // Nova's centre x range inside a wheel's circle at standing height (feet), from the record's hub and radius.
  d.wheelSpan = (n, feet) => {
    const g = run(`(()=>{const g=${wheelRec(n)};return {hx:g.hub[0],hy:g.hub[1],r:g.r};})()`);
    const dy = (feet - 13) - g.hy, h = g.r * g.r - dy * dy, half = h > 0 ? Math.sqrt(h) : 0;
    return [g.hx - half, g.hx + half];
  };
  d.assertOutside = (n, label) => {
    const o = run(`(()=>{const g=${wheelRec(n)},P=G.player;return {d:Math.hypot(P.x+7-g.hub[0],P.y+13-g.hub[1]),r:g.r};})()`);
    assert.ok(o.d > o.r, `${label}: Nova stands outside the ${n} wheel's circle (${o.d.toFixed(1)} px from the hub, radius ${o.r})`);
  };
  // Combat runs wait for flying enemies in [x0, x1] to come down and shoot them, jumping at ones that hover above the shot line.
  d.clearAir = (x0, x1, label, limit = 600) => {
    if (!combat) return;
    const near = `G.ents.find(e=>e.enemy&&!e.dead&&e.constructor.name==='Drone'&&cx(e)>=${x0}&&cx(e)<=${x1})`;
    for (let i = 0; i < limit && run('!!' + near); i++) {
      const e = run(`(()=>{const e=${near};return {dx:cx(e)-cx(G.player),dy:cy(e)-cy(G.player)};})()`);
      const b = []; if (Math.sign(e.dx) && Math.sign(e.dx) !== run('G.player.face')) b.push(e.dx < 0 ? 'left' : 'right');
      if (i % 6 === 0) b.push('shoot');
      if (e.dy < -20 && Math.abs(e.dx) < 90 && d.state().ground) b.push('jump');
      d.step(b);
    }
    if (run('!!' + near)) throw Error(label + ' not cleared: ' + JSON.stringify(d.state()));
  };
  // Cross a floor gap guarded by a timed wheel: stand outside its circle (`margin` px beyond the edge at standing height), wait for it to come
  // to rest, walk to the lip (`takeoff` px past it) and take one held hop that lands `land` (centre x) on the far floor. `bait` (combat only) is
  // an x inside the circle where a sleeping Drone wakes: Nova walks there during the rest, retreats and shoots it down outside the circle.
  d.crossGap = (n, { gap, feet, land, dir = 1, hold = 24, margin = 14, takeoff = 3, bait = null, label }) => {
    label = label || `wheel ${n} gap`;
    const [a, b] = d.wheelSpan(n, feet), side = dir > 0 ? 'right' : 'left', back = dir > 0 ? 'left' : 'right';
    const waitX = dir > 0 ? a - margin : b + margin;
    d.go(waitX, side);
    d.assertOutside(n, label);
    if (bait !== null && combat) {
      d.waitOff(n, label + ' rest (bait)');
      d.go(bait, side); d.go(waitX, back);
      d.clearAir(Math.min(bait, waitX) - 400, Math.max(bait, waitX) + 400, label + ' Drone', 900);
    }
    d.waitOff(n, label + ' rest');
    d.go(dir > 0 ? gap[0] + takeoff : gap[1] - takeoff, side);
    d.hopTo(land, feet, label, { hold });
  };
  // Card and bulb chains: hop onto each pair when its window opens (`from`..`from + span` ticks into its cycle), walk to its far edge and hop on.
  // The last hop (no `edge`) leaves the last pair for the far floor; its window gates the take-off from the pair Nova stands on.
  d.cardChain = ({ feet, lip, hops, label }) => {
    d.go(lip);
    hops.forEach((h, i) => {
      d.waitFrom(h.id, h.from, h.span, `${label} hop ${i + 1} window`);
      d.hopTo(h.land, feet, `${label} hop ${i + 1}`);
      if (h.edge) d.go(h.edge);
    });
  };
  d.combat = combat;
  return d;
}

// ---- Card chains of the main route (ids, take-off windows and landing centres from the redesign page's Crossings) ----
// Each hop is gated by the window of the pair it lands on (the last one by the pair Nova leaves): `from` is the first phase a take-off is allowed
// (the pair is on, or about to be when she lands ~36 ticks later), `span` how long she may still leave. A pair she stands on turns off at the end of
// its window, so the span stops before that; a landing is 36 ticks after the take-off. Pairs: A [0,100), B [50,150) in the trenches; bulbs A [0,100),
// B [40,140), C [80,180); every period is 180.
const CHIP_TRENCH = [
  { id: 'jackpot-cards-trench-a', from: 0, span: 16, land: 976, edge: 988 },
  { id: 'jackpot-cards-trench-b', from: 52, span: 40, land: 1040, edge: 1052 },
  { id: 'jackpot-cards-trench-b', from: 90, span: 55, land: 1100 },
];
const TRENCH_T = [
  { id: 'jackpot-cards-count-a', from: 0, span: 16, land: 1392, edge: 1404 },
  { id: 'jackpot-cards-count-b', from: 52, span: 40, land: 1456, edge: 1468 },
  { id: 'jackpot-cards-count-b', from: 90, span: 55, land: 1520 },
];
const BULBS = [
  { id: 'jackpot-bulbs-a', from: 0, span: 16, land: 3408, edge: 3420 },
  { id: 'jackpot-bulbs-b', from: 42, span: 38, land: 3472, edge: 3484 },
  { id: 'jackpot-bulbs-c', from: 82, span: 48, land: 3536, edge: 3548 },
  { id: 'jackpot-bulbs-c', from: 112, span: 62, land: 3598 },
];

// Run east with jump held at every floor edge ahead (what a player does over a gap): `ahead` px beyond the box's centre is the probe, so 8 px
// takes off with the right foot about 1 px from the lip. Returns when Nova stands at or past toX.
function runEdges(d, toX, { ahead = 8, hold = 8, limit = 400, label = 'run' } = {}) {
  let jump = 0;
  for (let i = 0; i < limit; i++) {
    const p = d.state();
    if (p.ground && p.x >= toX) return;
    const b = ['right'];
    if (jump > 0) { b.push('jump'); jump--; }
    else if (p.ground && !d.s.game.run(`solidAt(${p.x + ahead},${p.feet + 2})`)) { b.push('jump'); jump = hold; }
    d.step(b);
  }
  throw Error(`${label}: ${JSON.stringify(d.state())}`);
}
// The same policy as an input script item for attempt().
function edgeRunner({ ahead = 8, hold = 8 } = {}) {
  let jump = 0;
  return (p, i, s) => {
    const b = ['right'];
    if (jump > 0) { b.push('jump'); jump--; }
    else if (p.ground && !s.game.run(`solidAt(${p.x + ahead},${p.feet + 2})`)) { b.push('jump'); jump = hold; }
    return b;
  };
}

// Q2 (lethal combo): a card bridge (cols 161-163, x2576-2624, top y384, 16 px over the flush spike bed) under the 48 px counting-machine hood.
// Measured with real input (scratch scan of take-off phase, first-hop hold, last-hop edge and hold): Nova's hit box is 2 px inside her body, so
// she may stand at the lip up to cx 2554.9 (the bed starts at x2560) and landing on the far floor must put her whole hit box at x >= 2640 (cx >= 2645).
// The first hop (hood-capped, 12 ticks, 18 px) lands on the bridge's west end, she walks the bridge, and hops off at cx >= 2626 (the box still
// overlaps the card until cx 2631) to land at about cx 2653. With that policy every take-off from phase -12 to 40 crosses (the page says 0-36);
// from phase 44 the wheel (active from 45) drags her into the bed, and a take-off before -14 meets the cards not yet face up.
const Q2 = { lip: 2553, edge: 2626, hold1: 8, hold2: 8 };
function q2Policy({ edge = Q2.edge, hold1 = Q2.hold1, hold2 = Q2.hold2 } = {}) {
  let jump = 0, started = false;
  return p => {
    const b = ['right'];
    if (jump > 0) { b.push('jump'); jump--; return b; }
    if (!started) { started = true; jump = hold1 - 1; b.push('jump'); return b; }
    if (p.ground && Math.abs(p.feet - 384) < 1 && p.x >= edge) { b.push('jump'); jump = hold2 - 1; }
    return b;
  };
}
// Wait outside the wheel's circle until it rests, stand at the lip (cx 2553..2554.5), take off early in the cards' window (phase 4-28, well inside the
// 0-40 that crosses) and run the bridge with q2Policy.
function q2Cross(d, { from = 4, span = 24 } = {}) {
  const [a] = d.wheelSpan('q2', 400);
  d.go(a - 14);
  d.assertOutside('q2', 'Q2');
  d.waitOff('q2', 'Q2 wheel rests');
  d.go(Q2.lip);
  d.waitFrom('jackpot-cards-q2', from, span, 'Q2 cards flip face up');
  const policy = q2Policy();
  for (let i = 0; i < 200; i++) {
    const p = d.state();
    if (p.ground && Math.abs(p.feet - 400) < 1 && p.x >= 2690) break;
    d.step(policy(p));
  }
  d.landFeet(400, 'Q2 far floor');
}

// The cage (forced lift): stand under the hatch (cols 128-129), take a held jump in the first 35 ticks of the wheel's 75 active ticks (phase 45 to
// 80) and hold toward the gallery floor once her feet are above it; the ceiling wheel (`grav` 0.6) lifts her through and she lands 51-84 ticks later.
function cageLift(d, { from = 50, span = 10 } = {}) {
  d.go(2064);
  d.waitFrom(wheelId('cage'), from, span, 'cage wheel spins');
  for (let i = 0; i < 320; i++) {
    const p = d.state();
    if (i > 10 && p.ground) break;
    d.step(['jump', ...(!p.ground && p.feet < 296 ? ['right'] : [])]);
  }
  d.landFeet(304, 'cashier gallery floor');
  assert.ok(d.state().x > 2080, 'Nova stands east of the hatch on the gallery floor');
}
// The hidden lift in the vault ceiling: the same move under the notch (cols 276-277) with the suite wheel (delay 30); the suite floor is y304.
function suiteLift(d, { from = 50, span = 10 } = {}) {
  d.go(4432);
  d.waitFrom(wheelId('suite'), from, span, 'suite wheel spins');
  for (let i = 0; i < 320; i++) {
    const p = d.state();
    if (i > 10 && p.ground) break;
    d.step(['jump', ...(!p.ground && p.feet < 296 ? ['right'] : [])]);
  }
  d.landFeet(304, 'high-roller suite floor');
}

// Bumper B0 on the dock: a jump from the plinth's west side lands on the pad (jump released before the landing, so the bounce is the plain one)
// and the bounce is steered east `steerAfter` ticks after the launch. Lands on the gantry (y32) or the dock floor; returns the landing feet.
function plinthRide(d, { steerAfter = 0 } = {}) {
  d.go(108); d.step();
  let launched = -1;
  for (let i = 0; i < 400; i++) {
    const b = [];
    if (launched < 0 && d.s.game.run('G.player.vy') < -7) launched = i;
    if (launched < 0 || i - launched >= steerAfter) b.push('right');
    if (launched < 0 && i < 24) b.push('jump');
    d.step(b);
    const p = d.state();
    if (i > 3 && p.ground) { assert.ok([32, 112].some(f => Math.abs(p.feet - f) <= 2), 'plinth ride lands on the gantry or the dock floor: ' + JSON.stringify(p)); return p.feet; }
  }
  throw Error('plinth ride: ' + JSON.stringify(d.state()));
}
// Bumper B2 on the walkway's chip stack: hop onto it from the walkway's west end with jump released before the landing (the plain bounce, 108.75 px)
// and ride it east; lands on the walkway past the stack.
function b2Ride(d) {
  d.step();
  for (let i = 0; i < 240; i++) {
    d.step(['right', ...(i < 8 ? ['jump'] : [])]);
    const p = d.state();
    if (i > 6 && p.ground && Math.abs(p.feet - 304) <= 2 && p.x > 3030) return;
  }
  throw Error('walkway bumper B2: ' + JSON.stringify(d.state()));
}

// ---- Main route: run, jump and the Buster only; every wheel is read, every card window waited for ----
function mainRoute(options = {}) {
  const s = startFresh(STAGE, { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  s.game.run("window.kills=[];{const k=Enemy.prototype.kill;Enemy.prototype.kill=function(){kills.push(this.constructor.name+'@'+Math.round(this.x));k.call(this);};}");
  // Counts every wall kick (the kick tick sets the 7-tick lock): the main route must never need one.
  s.game.run("window.kicks=0;{const u=Player.prototype.update;Player.prototype.update=function(){const k=this.kick;u.call(this);if(this.kick>k&&this.kick===7)kicks++;};}");
  advance(s, [], 180);
  const d = jackpotDriver(s, !options.isolateEnemies);
  const at = (feet, label, limit = 300, buttons = ['right']) => d.wait(`G.player.onGround&&G.player.y+26===${feet}`, label, limit, buttons);

  // Arrival Dock: bumper lesson (plinth B0, a plain bounce steered east), the Walker, wheel lesson W0 (the 16 px dish)
  plinthRide(d);
  at(112, 'dock floor');
  d.clear(200, 340, 'arrival Walker');
  d.crossGap('dish', { gap: [352, 384], feet: 112, land: 396, label: 'dish W0' });

  // Casino Floor: slot turret 1 on its perch, the card lesson, ball trough W1 (forced), the coin chute (hopped), the chip trench, CP 1
  d.go(430); d.clear(540, 565, 'slot turret 1');
  d.go(520); d.hopAny('right', [96, 112], 'over perch 1');
  d.go(590); d.waitFrom('jackpot-cards-lesson', 80, 6, 'lesson card flips away');
  d.go(645);
  const [ta] = d.wheelSpan('trough', 112);
  d.go(ta - 14); d.assertOutside('trough', 'ball trough');
  d.waitOff('trough', 'ball trough rests');
  d.go(743); at(144, 'ball trough floor', 80);
  d.go(776); d.hop('right', 112, 'out of the ball trough');
  d.go(835); d.hopTo(886, 112, 'over the coin chute');
  d.cardChain({ feet: 112, lip: 921, hops: CHIP_TRENCH, label: 'chip trench' });
  d.go(1136); assert.equal(s.game.run(cpActive(70)), true, 'first checkpoint');

  // Pockets P1-P3 (lethal): a Drone over the first two, the wheels read from outside their circles, P3 off the beat of P1 and P2
  // Combat: the Camera Drone's marker (x1320) must stay in view while Nova waits, or a killed Drone respawns when she steps back into range
  // (docs/lessons-learned), so P1 is read from 6 px outside its circle (cx 1186) instead of 14.
  d.crossGap('p1', { gap: [1216, 1264], feet: 112, land: 1276, bait: 1218, margin: options.isolateEnemies ? 14 : 6, label: 'pocket P1' });
  d.crossGap('p2', { gap: [1376, 1424], feet: 112, land: 1436, label: 'pocket P2' });
  d.crossGap('p3', { gap: [1536, 1584], feet: 112, land: 1596, label: 'pocket P3' });
  d.go(1630); d.clear(1650, 1690, 'slot turret 2');
  d.go(1642); d.hopAny('right', [96, 112], 'over perch 2');
  d.fight(1640, 1900, 'casino Lancer', { approach: 1700, min: 1640, max: 1860 });
  d.go(1930); at(272, 'pachinko shaft A landing', 240, []);
  assert.equal(s.game.run(cpActive(120)), true, 'second checkpoint');

  // Zero-G Lounge (west, low gravity): the bar counter (64 px, only a floaty jump), wheel W4 in low gravity, the 80 px chip pit, shaft B
  d.go(1700, 'left'); d.clear(1580, 1660, 'lounge Walker');   // the Walker (x1608) spawns once Nova is within a screen of it
  d.go(1548, 'left'); d.hopTo(1504, 208, 'bar counter', { hold: 44 });
  d.clearAir(1300, 1560, 'lounge Drone');
  d.go(1476, 'left'); at(272, 'down off the bar counter', 300, ['left']);
  d.crossGap('lounge', { gap: [1280, 1344], feet: 272, dir: -1, land: 1230, hold: 44, label: 'lounge trough W4' });
  d.go(1101, 'left'); d.hopTo(990, 272, 'chip pit', { hold: 44 });
  d.go(948, 'left'); at(400, 'pachinko shaft B landing', 240, []);
  assert.equal(s.game.run(cpActive(58)), true, 'third checkpoint');

  // Counting Room: pocket Q1, the Roller, trench T (cards over spikes), turret and Lancer, the cage lift, the gallery Hopper, Q2
  d.crossGap('q1', { gap: [1088, 1136], feet: 400, land: 1148, label: 'pocket Q1' });
  d.go(1180); d.fight(1200, 1340, 'counting Roller', { approach: 1180, min: 1175, max: 1330 });
  d.cardChain({ feet: 400, lip: 1338, hops: TRENCH_T, label: 'trench T' });
  d.go(1540); d.clear(1555, 1600, 'counting Turret');
  d.go(1550); d.hopAny('right', [384, 400], 'over the counting perch');
  d.fight(1700, 1800, 'counting Lancer', { approach: 1650, min: 1610, max: 1960 });
  cageLift(d);
  d.go(2190); d.fight(2200, 2460, 'gallery Hopper', { approach: 2190, min: 2100, max: 2440 });
  d.go(2480); at(400, 'gallery drop', 300, []);
  q2Cross(d);
  d.go(2800); d.go(2864); assert.equal(s.game.run(cpActive(178)), true, 'fourth checkpoint');

  // Exterior Marquee: bumper B1 onto the walkway, bumper B2, drop back to the hull, the Walker, the bulb chase over the void, pocket X1
  d.go(2900); at(304, 'bumper B1 onto the walkway', 200);
  b2Ride(d);
  d.go(3200); at(400, 'drop back to the hull', 300);
  d.go(3230); d.clear(3240, 3340, 'exterior Walker');
  d.cardChain({ feet: 400, lip: 3356, hops: BULBS, label: 'marquee bulbs' });
  d.crossGap('x1', { gap: [3648, 3696], feet: 400, land: 3708, label: 'pocket X1' });

  // High-roller Vault: three always-on pockets, each hopped from within 24 px of its lip, then the rest and the shutter
  for (const [x0, x1] of [[3968, 4000], [4096, 4128], [4224, 4256]]) { d.go(x0 - 10); d.hopTo(x1 + 12, 400, `vault pocket ${x0}`); }
  d.go(4848); for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door');
  assert.deepEqual(JSON.parse(JSON.stringify(s.game.run('G.checkpoint'))), { x: 4824, y: 400 }, 'pre-door retry point');
  assert.equal(s.game.run('G.lives'), 3, 'no deaths on route');
  assert.equal(s.game.run('G.progress.collectibles.length'), 0, 'no secret collected on the main route');
  assert.equal(s.game.run('G.player.weapon'), 0, 'Buster only');
  assert.equal(s.game.run('kicks'), 0, 'no wall kick on the main route');
  assert.ok(d.actions.every(a => !a.buttons.includes('dash')), 'no dash on the main route');
  return d;
}

// ---- Positioned fixtures (Nova stands at (x, feet) with the camera where the route would have it; enemies isolated unless `combat`) ----
function section(x, feet, options = {}) {
  const s = startFresh(STAGE, { isolateEnemies: !options.combat });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  if (options.setup) s.game.run(options.setup);
  s.game.run(place(x, feet));
  advance(s, [], 1);
  return jackpotDriver(s, !!options.combat);
}

// Alternating wall kicks up a 2-wide shaft: kick off whichever wall is touched, steering toward the opposite one (`toward` is the first side).
function shaftClimb(d, { topFeet = 112, toward = 'right', limit = 1200, label = 'shaft climb' } = {}) {
  let wasJump = false;
  d.step();
  for (let i = 0; i < limit; i++) {
    const p = d.state();
    if (i > 8 && p.ground && p.feet <= topFeet) return;
    if (p.wall) toward = p.wall > 0 ? 'left' : 'right';
    const b = [toward];
    if (p.ground) { b.push('jump'); wasJump = true; } else if (p.wall && wasJump) wasJump = false; else { b.push('jump'); wasJump = true; }
    d.step(b);
  }
  throw Error(label + ': ' + JSON.stringify(d.state()));
}

// Coin chute (heart-gravity, pit wall): walk off the west lip into the chute (cols 52-53) holding toward the west wall; sliding past the alcove's
// 48 px opening (rows 16-18, x832) she steps into it and lands on its floor (y304). The heart lies at col 45. The way out is a kick climb.
function heartRoute() {
  const d = section(812, 112);
  d.go(841);
  for (let i = 0; i < 500; i++) { d.step(['left']); if (i > 3 && d.state().ground) break; }
  d.landFeet(304, 'chute alcove floor');
  assert.ok(d.state().x < 832, 'Nova stands in the alcove, west of the chute: ' + d.state().x);
  d.go(740, 'left'); d.wait("hasCollectible('heart-gravity')", 'heart-gravity', 90, ['left']);
  return d;
}
// The alcove's 48 px roof caps a jump from its floor at 22 px, so she cannot leap across to the chute's east wall: she walks off the alcove floor into the
// chute, lands on its floor, and climbs the east wall alone with the single-wall kick climb (a pair of walls would drop her back through the alcove's
// opening, which is on the west wall between y256 and y304).
function heartExit(d) {
  d.go(846);
  d.wait('G.player.onGround&&G.player.y+26===400', 'chute floor', 200, ['right']);
  d.climbWall('right', 112, 'right', 'chute east wall');
  return d;
}

// High-roller suite (tank-ammo, hidden ceiling-wheel lift): the cage move again, but under the notch in the vault ceiling and with nothing teaching
// it there; the tank is at col 281, behind the fake wall. The way out is the notch itself once the wheel rests.
function tankRoute() {
  const d = section(4400, 400, { setup: passed(4) });
  suiteLift(d);
  d.go(4515); d.wait("hasCollectible('tank-ammo')", 'tank-ammo', 90, ['right']);
  return d;
}
function tankExit(d) {
  d.go(4456, 'left');
  d.waitOff('suite', 'suite wheel rests');
  d.go(4436, 'left');
  d.wait('G.player.onGround&&G.player.y+26===400', 'back to the vault floor', 420, []);
  d.landFeet(400, 'vault floor below the notch');
  return d;
}

// Marquee crown (Extra Life, bumper chain): from the walkway's west end, a held jump onto the chip stack lands on B2 with jump held (157.5 px bounce);
// steering west `steerAt` ticks after the take-off (the spec's window is 32-60) carries her into the sign's mouth (cols 183-185, rows 6-8).
// Steering west 28-36 ticks after the first step enters the mouth with the jump held (a sweep of steerAt 0-56 found only that window
// entering the room; 40 and later carry Nova east onto the walkway).
function crownHop(d, { held = true, steerAt = 32, limit = 200 } = {}) {
  d.step();
  for (let i = 0; i < limit; i++) {
    const b = [i >= steerAt ? 'left' : 'right'];
    if (held || i < 8) b.push('jump');
    d.step(b);
    if (i > 8 && d.state().ground) return;
  }
  throw Error('crown hop: ' + JSON.stringify(d.state()));
}
function crownRoute() {
  const d = section(2982, 304, { setup: passed(4) });
  crownHop(d);
  d.landFeet(144, 'crown room floor');
  d.go(2862, 'left'); d.wait('G.lives===4', 'Extra Life', 90, ['left']);
  return d;
}
function crownExit(d) {
  d.go(3000);
  d.wait('G.player.onGround&&(Math.abs(G.player.y+26-304)<=2||Math.abs(G.player.y+26-400)<=2)', 'out of the mouth to the walkway or hull', 300, ['right']);
  return d;
}

// ---- Boss door: Nova stands 30 px before the shutter with the camera where the route would have it (ordinary enemies isolated) ----
function doorFixture(seed, { setup = '' } = {}) {
  const s = startFresh(STAGE, { isolateEnemies: true }), g = s.game;
  g.run(`(()=>{const L=G.level,d=L.door;G.state='play';G.phase='play';G.pt=120;const P=G.player;P.state='normal';P.inv=0;
    P.x=d.col*16-P.w-30;P.y=(d.bot+1)*16-P.h;P.onGround=true;P.vx=0;G.camx=Math.max(0,d.col*16+16-256);G.camy=L.bossRoomY;Math.random=srng(${seed});
    G.energy.fill(28);P.weapon=0;})()`);
  g.run(passed(4));
  if (setup) g.run(setup);
  return s;
}

// ---- Negative checks: raw input for attempts that must fail ----
// Raw input stepper: Nova may die. Script items are [buttons, ticks] or [policy(state, tick, session) => buttons, ticks]. `watch(state)` flags a
// place Nova must never reach. Returns the lowest feet, every landing and the outcome.
function attempt(x, feet, setup, script, options = {}) {
  const s = startFresh(STAGE, { isolateEnemies: true });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  if (setup) s.game.run(setup);
  s.game.run(place(x, feet, options.air));
  const look = () => s.game.run('({x:cx(G.player),feet:G.player.y+G.player.h,ground:G.player.onGround,wall:G.player.wallDir,state:G.player.state,hp:G.player.hp,vy:G.player.vy})');
  let minFeet = feet, minX = x, maxX = x, p = look(), was = !options.air, minHp = p.hp, watched = false, t = 0;
  const landings = [];
  for (const [action, ticks] of script) for (let i = 0; i < ticks; i++) {
    advance(s, typeof action === 'function' ? action(p, t, s) : action, 1, { assertAlive: false });
    t++;
    p = look(); minFeet = Math.min(minFeet, p.feet); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minHp = Math.min(minHp, p.hp);
    if (options.watch && options.watch(p)) watched = true;
    if (p.ground && !was) landings.push({ x: p.x, feet: p.feet });
    was = p.ground;
    if (p.state === 'dead') return { dead: true, minFeet, minX, maxX, minHp, landings, watched, s };
  }
  return { dead: false, minFeet, minX, maxX, minHp, landings, watched, s, ...p };
}
// Wall-kick policy toward `dir`: jump from the ground, kick whenever touching that wall.
function kickPolicy(dir) {
  const side = dir > 0 ? 'right' : 'left'; let hold = 0, release = false;
  return (p) => {
    if (release) { release = false; return [side]; }
    if (hold > 0) { hold--; return [side, 'jump']; }
    if (p.wall === dir || p.ground) { release = true; hold = p.ground ? 20 : 12; }
    return [side];
  };
}
// Dash jump toward `dir` ('left' or 'right'): a short dash run, a held dash jump, then dash on.
const dashJump = dir => [[[], 2], [[dir, 'dash'], 4], [[dir, 'dash', 'jump'], 40], [[dir, 'dash'], 80]];
// Walking jump toward `dir`: jump held for `hold` ticks, then keep walking.
const walkJump = (dir = 'right', hold = 24, total = 160) => [[[dir, 'jump'], hold], [[dir], total]];
const reached = (a, feet, x0 = -Infinity, x1 = Infinity) => a.landings.some(l => Math.abs(l.feet - feet) < 2 && l.x >= x0 && l.x <= x1);

module.exports = { WHEEL, CP_COLS, STAGE, Q2, q2Policy, jackpotDriver, mainRoute, section, plinthRide, b2Ride, q2Cross, cageLift, suiteLift, runEdges, edgeRunner, shaftClimb,
  heartRoute, heartExit, tankRoute, tankExit, crownHop, crownRoute, crownExit, doorFixture, attempt, kickPolicy, dashJump, walkJump, reached,
  rec, wheelId, wheelRec, wheelState, wheelPhase, phaseOf, gone, cpActive, passed, place, disable, noWheel, noBumper, noLowGrav, withoutCards, atPhase, atAge,
  CHIP_TRENCH, TRENCH_T, BULBS };

if (require.main === module) {
  const d = mainRoute({ isolateEnemies: process.argv.includes('--isolate') });
  console.log('PASS Jackpot main route', d.state(), 'actions', d.actions.length);
}
