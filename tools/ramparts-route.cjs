'use strict';
// Actual-input routes for Citadel Ramparts (fortress1). Gate and gust phases are read from the shared world clock, as a player
// reads the tells: every timed wait is on the real gimmick state, never a guessed tick count. Positions are set only for section
// fixtures (the trapdoor cellar, the postern slide, the barbican roof), and each fixture states its own setup.
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');

const RECORD = id => `G.level.gimmicks.find(g=>g.id==='${id}')`;
const gimmickState = id => `worldGimmickState(${RECORD(id)},G.level.playAge)`;
// Ticks into the record's own 180-tick cycle (after its grace and delay), 0..179.
const cycleTick = id => `((((G.level.playAge-worldGraceAge(${RECORD(id)}))%180)+180)%180)`;
const cpActive = col => `Math.round((G.checkpoint.x-8)/16)===${col}`;
const gone = (k, col, row) => `G.level.spawns.find(s=>s.k==='${k}'&&s.x===${col * 16 + 8}&&s.y===${(row + 1) * 16}).gone`;

function rampartsDriver(s, combat) {
  const d = driver(s, combat);
  // Wait until a record's cycle tick lies in [lo, hi).
  d.cycle = (id, lo, hi, label, limit = 600, buttons = []) => d.wait(`(x=>x>=${lo}&&x<${hi})(${cycleTick(id)})`, label, limit, buttons);
  // Jump across a gap with a held jump and direction, then carry on until the predicate holds on the ground.
  d.airCross = (dir, holdTicks, until, label, limit = 300) => {
    d.step();
    for (let i = 0; i < limit; i++) {
      const p = d.state();
      if (until(p)) return p;
      d.step([dir, ...(i < holdTicks ? ['jump'] : [])]);
    }
    throw Error(label + ': ' + JSON.stringify(d.state()));
  };
  return d;
}

// Main route: start to the shutter at col 368 with CP1, CP2 and CP3 activated on the way.
function mainRoute(options = {}) {
  const s = startFresh('fortress1', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  const d = rampartsDriver(s, !options.isolateEnemies);
  const T = {};
  const mark = label => {
    T[label] = s.game.run('G.level.playAge');
    if (options.trace) console.log('mark', label, 'tick', d.actions.reduce((a, b) => a + b.ticks, 0), 'age', T[label], JSON.stringify(d.state()));
    if (options.stopAt === label) throw { stopped: true };
  };
  try {
    return routeFrom(s, d, mark, T);
  } catch (e) {
    if (e && e.stopped) return { s, d, T };
    throw e;
  }
}

function routeFrom(s, d, mark, T) {

  // Siege Field, with run, jump and Buster only: the lesson gust G0 is walked through while it is off (entered at cycle 124 to 134,
  // it is past before its warning ends), then a plain jump from x 282 clears the field turret's perch at col 19 (perch top y320).
  d.go(108);
  d.cycle('ramparts-gust-field', 124, 134, 'G0 off window');
  d.go(282);
  d.airCross('right', 16, p => p.ground && p.x >= 328, 'plain jump over the field perch');
  d.fight(300, 380, 'field walker and gnat', { approach: 330, max: 372 });
  mark('field');

  // Outer ditch: the always-on gust bridge (G1). A fall lands on the dry floor, and the steps lead back up to the field.
  d.go(556);
  d.airCross('right', 40, p => p.ground && p.x >= 760, 'G1 bridge');
  d.go(832);
  mark('counterscarp');

  // Moat: G2 is a timed bridge; the take-off is in the warning (cycle 25 to 40), and the gust turns on under the rising Giga.
  d.cycle('ramparts-gust-moat', 25, 40, 'G2 take-off');
  d.airCross('right', 40, p => p.ground && p.x >= 1072, 'G2 bridge');
  d.go(1094);
  mark('CP1');
  assert.equal(s.game.run(cpActive(67)), true, 'CP1 active');

  // Gate tower, Room A: the Lancer and the slamming head are avoided by crossing before the slam; the lift is boarded during its
  // hold (cycle 53 to 83) from the left of the column, and the head carries Giga up through the hall's floor slot.
  d.fight(1380, 1520, 'gate lancer', { approach: 1376, max: 1412 });
  if (d.state().x > 1376) d.go(1376, 'left'); else d.go(1376); // the fight may leave Giga either side of the lift
  d.cycle('ramparts-lift-tower', 54, 66, 'L1 hold');
  for (let i = 0; i < 6; i++) d.step(['jump']);
  d.airCross('right', 40, p => p.ground && p.feet <= 320 && p.x >= 1400, 'L1 board');
  d.wait(`${gimmickState('ramparts-lift-tower')}==='rest'`, 'L1 at the top', 300); // ride up while standing still
  d.go(1440); // then step off east onto the hall floor (4 px lower)
  mark('hall');

  // Winch hall: the updraft U1 is entered at its active edge and lifts Giga through the wall walk's two-tile slot.
  d.go(1500);
  d.cycle('ramparts-updraft-tower', 46, 60, 'U1 active');
  d.go(1516);
  for (let i = 0; i < 200 && !(d.state().feet <= 144 && d.state().x >= 1516); i++) d.step(['jump']);
  d.go(1580);
  mark('wall walk');

  // Wall walk: the tailwind lesson is walked through; the first breach jump is taken in its calm (cycle 120 to 20, when the
  // breach tailwind is off), landing on the island. The island's east end is crossed in the tailwind's active window (cycle 30
  // to 90), which carries the second jump over breach 2 onto the walk.
  d.go(1880);
  d.cycle('ramparts-wind-b12', 128, 140, 'B1 calm take-off');
  d.airCross('right', 40, p => p.ground && p.x >= 1936 && p.x <= 1984, 'breach 1 onto the island');
  d.go(1977);
  d.cycle('ramparts-wind-b12', 30, 45, 'B2 active take-off');
  d.airCross('right', 40, p => p.ground && p.x >= 2040, 'breach 2 onto the walk');
  mark('spans');

  // Breaches B3 and B4 (caltrops, lethal): the first jump is taken in the calm (cycle 130 to 160); the island's east end is
  // crossed in B4's calm (cycle 10 to 30).
  d.go(2135);
  d.cycle('ramparts-wind-b34', 130, 160, 'B3 calm take-off');
  d.airCross('right', 40, p => p.ground && p.x >= 2190 && p.x <= 2232, 'breach 3 onto the island');
  d.go(2233);
  d.cycle('ramparts-wind-b34', 8, 30, 'B4 calm take-off');
  d.airCross('right', 40, p => p.ground && p.x >= 2290, 'breach 4 onto the walk');
  mark('T1');

  // Tower T1: the passage is entered at the gate's raised window and walked through its column before the slam; the coupled
  // headwind is calm at the passage entry.
  d.go(2380);
  d.cycle('ramparts-gate-t1', 128, 140, 'T1 raised window');
  d.go(2570);
  d.go(2625);
  mark('CP2');
  assert.equal(s.game.run(cpActive(163)), true, 'CP2 active');

  // Wall walk east to the T2 passage: the west gate is entered in its raised window (cycle 143 to 180) and the refuge is crossed
  // leaning east; the east gate is passed while it is raised.
  d.fight(2800, 2840, 'walk walker', { approach: 2760, max: 2830 });
  d.go(2866);
  d.airCross('right', 30, p => p.ground && p.x >= 2902, 'merlon perch');
  d.fight(2900, 2960, 'merlon turret', { approach: 2902, max: 2960 });
  d.fight(2990, 3150, 'walk bomber and lancer', { approach: 2960, max: 3080 });
  d.go(3190);
  d.cycle('ramparts-gate-t2w', 141, 146, 'T2 west raised window');
  d.go(3292);
  // The refuge: the east blower blows from cycle 165 to 60 of the west gate's clock. Lean east while it blows, then walk on
  // (the east gate is raised from cycle 83 to 165, so it is passed by about cycle 120).
  d.cycle('ramparts-gate-t2w', 58, 62, 'T2 refuge', 300, ['right']);
  mark('refuge');
  // Past the east gate before the Shellguard's spread (a knockback of about 40 px) can carry Giga back under the gate.
  d.go(3480);
  d.fight(3540, 3580, 'shaft shellguard', { approach: 3500, min: 3455, max: 3520 });
  d.go(3516);
  mark('shaft');

  // Stair shaft: a blind 160 px drop to the bailey floor.
  d.go(3702);
  d.wait(`G.player.onGround&&G.player.y+26===304`, 'bailey floor', 300, ['right']);
  d.go(3856);
  assert.equal(s.game.run(cpActive(240)), true, 'CP3 active');
  d.fight(4040, 4320, 'bailey hopper, gnats and juggernaut', { approach: 3900, max: 4010 });
  d.fight(4420, 4500, 'bailey hive carrier', { approach: 4300, max: 4440 });
  d.fight(4620, 4700, 'bailey turret', { approach: 4500, max: 4610 });
  mark('CP3');

  // Bailey to the gatehouse: the machicolation's underside and Room G's door are walked through without a jump.
  d.go(4624);
  d.airCross('right', 30, p => p.ground && p.x >= 4664, 'bailey turret perch');
  d.go(4760);
  mark('Room G');

  // Lift gate L2: boarded in its hold, ridden to the roof slot, stepped off east onto the roof.
  if (d.state().x > 4850) d.go(4850, 'left'); else d.go(4850);
  // The gatehouse Lancer returns when its marker re-enters the view, so it is fought here, beside the column, before the boarding.
  d.fight(4820, 5000, 'gatehouse lancer', { approach: 4850, min: 4820, max: 4862 });
  if (d.state().x > 4850) d.go(4850, 'left'); else d.go(4850);
  d.cycle('ramparts-lift-gatehouse', 54, 66, 'L2 hold');
  for (let i = 0; i < 6; i++) d.step(['jump']);
  d.airCross('right', 40, p => p.ground && p.feet <= 300 && p.x >= 4870, 'L2 board');
  d.wait(`${gimmickState('ramparts-lift-gatehouse')}==='rest'`, 'L2 at the top', 300);
  d.go(4905);
  d.go(5040);
  mark('roof');

  // Inner moat: G3a carries Giga from the roof over span A onto the pillar; G3b, after a pillar wait, carries her onto the keep terrace.
  d.cycle('ramparts-gust-keep-a', 25, 40, 'G3a take-off');
  const landed = d.airCross('right', 40, p => p.ground && p.x >= 5216, 'span A');
  if (landed.x < 5264) {
    // Giga lands on the pillar with G3b off: a timed take-off over span B.
    d.go(5244);
    d.cycle('ramparts-gust-keep-b', 10, 40, 'G3b take-off');
    d.airCross('right', 40, p => p.ground && p.x >= 5430, 'span B onto the terrace');
  }
  d.go(5870);
  mark('door');
  for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door', 'the shutter opens');

  return { s, d, T };
}

// ===== Aegis Warden (fortress1 boss): door fixture and a real-input Buster bot =====
// The bot reads the live boss, bolt and Giga state each tick and presses only the real keys (left, right, jump, shoot).
// Dodge timing comes from runtime geometry: Giga's hit box (x+2..x+12, y+3..feet), the rush (speed, cap and pinch brace read
// from the runtime constants) along the Warden's own dir, bolts at their fired velocity, and the jump curve (JUMPV -5.2, GRAV 0.25, MAXFALL 5.5). Each tick the
// planner asks whether standing still is hit within 40 ticks, and if so presses jump on the earliest tick whose simulated
// jump misses every threat within 60 ticks.
const WARDEN_JUMP = { v: -5.2, grav: 0.25, maxFall: 5.5 };
const WARDEN_HOLD = 24;   // ticks a jump key is held, so the rise is never cut before the apex (about 54 px)
const WARDEN_HOME = 85;   // Giga stands this far (centre to centre) from the Warden, on the room-centre side
const wSign = v => (v > 0) - (v < 0);
const wClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Door fixture: Giga stands 30 px before the shutter in the boss-room camera, ordinary enemies isolated, Math.random seeded.
function wardenDoorFixture(seed, { ownSpecials = false, weapon = 0, arms = false } = {}) {
  const s = startFresh('fortress1', { isolateEnemies: true }), g = s.game;
  advance(s, [], 180);
  // The stage clear survives the save normalizer (core.ts) only with the intro and all eight masters cleared, which is also the
  // unlock rule for this stage; the bot never selects a special, so the fight stays Buster-only.
  if (ownSpecials) g.run('G.progress.intro=true;for(const d of WPN)if(d.boss)G.progress[d.clearField||d.boss]=true;');
  if (arms) g.run("G.progress.collectibles=[...G.progress.collectibles,'armor-arms'].sort();");
  g.run(`(()=>{const L=G.level,d=L.door;G.state='play';G.phase='play';G.pt=120;const P=G.player;P.state='normal';P.inv=0;
    P.x=d.col*16-P.w-30;P.y=(d.bot+1)*16-P.h;P.onGround=true;P.vx=0;G.camx=Math.max(0,d.col*16+16-256);G.camy=L.bossRoomY;Math.random=srng(${seed});
    G.energy.fill(28);P.weapon=${weapon};})()`);
  return s;
}

// Live state the bot needs, read once per tick.
function wardenSnapshot(g) {
  return g.run(`(()=>{const P=G.player,B=G.boss,R=ROOM();return {
    px:P.x,py:P.y,pw:P.w,ph:P.h,pg:P.onGround,pvy:P.vy,pst:P.state,php:P.hp,face:P.face,
    charging:P.charging,charge:P.charge,ch2:P.ch2,weapon:P.weapon,
    bx:B.x,by:B.y,bw:B.w,bh:B.h,bai:B.ai,batt:B.attack,baiT:B.aiT,bst:B.state,bdir:B.dir,binv:B.inv,bhp:B.hp,
    pinch:B.pinch(),rebound:B.rebound,rushV:WARDEN_RUSH_SPEED,rushMax:WARDEN_RUSH_MAX,brace:WARDEN_BRACE,
    guard:!!B.guard(),lanes:(B.lanes||[]).slice(),rl:R.l,rr:R.r,floor:R.floor,
    bolts:G.eshots.filter(s=>!s.dead&&s.kind==='bolt').map(s=>[s.x,s.y,s.vx,s.vy,s.w,s.h]),
    phase:G.phase};})()`);
}

// Earliest tick k (1..H) at which Giga's hit box touches a threat, when she stands still (d = Infinity) or presses jump
// after d standing ticks (grounded only). Threats: fired bolts on their straight paths, and the Warden's body, which moves
// along its dir while rushing (clamped to the arena walls) and, in the pinch, braces at the wall and rushes back once.
function wardenBodyPath(v, H) {
  const xs = [v.bx], lo = v.rl, hi = v.rr - v.bw;
  let x = v.bx, dir = v.bdir, ai = v.bai, t = v.baiT, rebound = v.rebound;
  for (let k = 1; k <= H; k++) {
    if (ai === 'brace' && ++t >= v.brace) { ai = 'rush'; t = 0; rebound = true; }
    else if (ai === 'rush') {
      x = wClamp(x + dir * v.rushV, lo, hi);
      const wall = x <= lo + 1 || x >= hi - 1;
      if (wall && v.pinch && !rebound) { ai = 'brace'; t = 0; dir = -dir; }
      else if (wall || ++t >= v.rushMax) ai = 'done';
    }
    xs.push(x);
  }
  return xs;
}
function wardenFirstHit(v, d, H) {
  const ground = v.floor - v.ph, ys = [v.py], bxs = wardenBodyPath(v, H);
  let y = v.py, vy = v.pvy, onG = v.pg, jumped = false;
  for (let t = 1; t <= H; t++) {
    if (onG && !jumped && t === d + 1) { vy = WARDEN_JUMP.v; jumped = true; onG = false; }
    if (!onG) { vy = Math.min(vy + WARDEN_JUMP.grav, WARDEN_JUMP.maxFall); y += vy; if (y >= ground) { y = ground; vy = 0; onG = true; } }
    ys.push(y);
  }
  for (let k = 1; k <= H; k++) {
    const hb = { x: v.px + 2, y: ys[k] + 3, w: v.pw - 4, h: v.ph - 3 };
    for (const [x, y0, vx, vy0, w, h] of v.bolts) if (wOverlap(hb, { x: x + vx * k, y: y0 + vy0 * k, w, h })) return k;
    if (wOverlap(hb, { x: bxs[k], y: v.by, w: v.bw, h: v.bh })) return k;
  }
  return Infinity;
}

// Plant: stand outside both drop lanes (each 32 px, fixed at the warning start) and 30 px clear of the Warden's centre.
function wardenLaneMove(v, bc, pc) {
  const ok = x => {
    if (x < v.rl || x > v.rr - v.pw) return false;
    for (const l of v.lanes) if (x + 12 > l - 3 && x + 2 < l + 32 + 3) return false;
    return Math.abs(x + 7 - bc) >= 30;
  };
  if (ok(v.px)) return 0;
  for (let dx = 1; dx < 260; dx++) for (const s of [1, -1]) if (ok(v.px + s * dx)) return s;
  return 0;
}

// One tick of input. Only the Buster (weapon 0) is driven. Shots are charged: the press fires a pellet and starts the
// charge, and a release at charge 88 (no Arms) fires the level-2 shot. Releases wait for an unguarded Warden with no hit
// cooldown, so the charged shot is not deflected by the shield or the cooldown.
function wardenDecide(v, st) {
  if (v.bst !== 'fight') return [];
  const bc = v.bx + v.bw / 2, pc = v.px + v.pw / 2, mid = (v.rl + v.rr) / 2;
  const toward = wSign(bc - pc) || 1, gap = Math.abs(bc - pc);
  const keys = [];
  let freeze = false;
  if (st.hold > 0) { st.hold--; keys.push('jump'); freeze = true; }
  else if (wardenFirstHit(v, Infinity, 60) <= 40) {
    freeze = true;
    if (v.pg) {
      let d = 0;
      while (d <= 30 && wardenFirstHit(v, d, 60) !== Infinity) d++;
      if (d === 0 || d > 30) { keys.push('jump'); st.hold = WARDEN_HOLD - 1; }
    }
  }
  let move = 0;
  if (!freeze) {
    if (v.batt === 'plant' && (v.bai === 'warning' || v.bai === 'plant') && v.lanes.length) move = wardenLaneMove(v, bc, pc);
    else if (v.bai === 'warning' && v.batt === 'rush') move = gap > 45 ? toward : 0; // counter the gust push
    else if (v.bai === 'rush' || v.bai === 'brace') move = 0;
    else {
      const side = wSign(mid - bc) || 1, tc = wClamp(bc + side * WARDEN_HOME, v.rl + 9, v.rr - 9);
      if (Math.abs(pc - tc) > 2) move = wSign(tc - pc);
      else if (v.face !== toward) move = toward;
    }
  }
  if (move > 0) keys.push('right'); else if (move < 0) keys.push('left');
  const release = v.charging && v.charge >= v.ch2 && !v.guard && v.binv === 0;
  if (!release) keys.push('shoot');
  return keys;
}

// Runs the fight from the fixture with real input until the Warden is defeated (or Giga dies), then through the victory
// sequence to the progress flag. Returns counts, Giga HP, Warden HP, the attack order and the damage taken per hit.
function fightWarden(s, { weapon = 0, limit = 12000 } = {}) {
  if (weapon !== 0) throw Error('fightWarden drives the Buster (weapon 0) only');
  const g = s.game, t0 = Date.now();
  const hpStart = g.run('G.player.hp');
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run('G.phase'), 'boss', 'reached the boss phase');
  assert.equal(g.run("G.boss instanceof Warden&&G.boss.state==='fight'&&G.boss.hp===G.boss.maxhp"), true, 'Warden ready to fight');
  const st = { hold: 0 }, attacks = [], hits = [];
  let ticks = 0, prevAi = 'idle', dead = false;
  for (; g.run("G.phase==='boss'") && ticks < limit; ticks++) {
    const v = wardenSnapshot(g);
    if (v.bai === 'warning' && prevAi !== 'warning') attacks.push(v.batt);
    prevAi = v.bai;
    advance(s, wardenDecide(v, st), 1, { assertAlive: false });
    const hp = g.run('G.player.hp');
    if (hp < v.php) hits.push({ tick: ticks, attack: v.batt, ai: v.bai, aiT: v.baiT, dmg: v.php - hp });
    if (g.run("G.player.state==='dead'")) { dead = true; break; }
  }
  const bossDefeated = g.run('!!G.bossDefeated');
  for (let i = 0; i < 900 && bossDefeated && !dead && !g.run('!!G.progress.fortress1'); i++) advance(s, [], 1, { assertAlive: false });
  return {
    ticks, hpStart, hp: g.run('G.player.hp'), dead: g.run("G.player.state==='dead'"),
    bossHp: g.run('G.boss.hp'), bossMax: g.run('G.boss.maxhp'), phase: g.run('G.phase'),
    victory: g.run('!!G.progress.fortress1'), attacks, hits, ms: Date.now() - t0,
  };
}
// ---- Secrets: each in and out with real input from a positioned fixture (or from the route's own approach) ----
const worldState = id => `worldGimmickState(${RECORD(id)},G.level.playAge)`;
// A started stage with the record `clockOf` at `cycle` (or the world clock untouched), Giga placed at (x, feet) on the floor.
function fixture(x, feet, { clockOf = null, cycle = 0, setup = '', combat = false } = {}) {
  const s = startFresh('fortress1', { isolateEnemies: !combat }); advance(s, [], 180);
  if (clockOf) s.game.run(`(()=>{const r=${RECORD(clockOf)};let a=worldGraceAge(r)+${cycle};while(a<G.level.playAge)a+=180;G.level.playAge=a;for(const q of G.level.gimmicks)q.state=worldGimmickState(q,G.level.playAge);})()`);
  if (setup) s.game.run(setup);
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;G.camx=Math.max(0,${x}-128);G.camy=${Math.max(0, Math.min(224, feet - 176))};`);
  advance(s, [], 1);
  return s;
}
// Raw input stepper for negatives and recovery: items are [buttons | policy(p, i), ticks]. A death ends the run without asserting.
function attempt(s, script) {
  const g = s.game, look = () => g.run('({x:cx(G.player),feet:G.player.y+G.player.h,ground:G.player.onGround,wall:G.player.wallDir,state:G.player.state,hp:G.player.hp})');
  let p = look(), minFeet = Infinity, minX = Infinity, maxX = -Infinity, landings = [], was = p.ground, dead = false;
  outer: for (const [action, ticks] of script) for (let i = 0; i < ticks; i++) {
    advance(s, typeof action === 'function' ? action(p, i) : action, 1, { assertAlive: false });
    p = look(); minFeet = Math.min(minFeet, p.feet); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    if (p.ground && !was) landings.push({ x: p.x, feet: p.feet });
    was = p.ground;
    if (p.state === 'dead') { dead = true; break outer; }
  }
  return { dead, minFeet, minX, maxX, landings, end: p, s };
}
const landed = (a, feet, x0 = -Infinity, x1 = Infinity) => a.landings.some(l => Math.abs(l.feet - feet) < 2 && l.x >= x0 && l.x <= x1);
// Kick policy: jump from the ground, kick whenever touching the wall toward `dir`.
function kickPolicy(dir) {
  const side = dir > 0 ? 'right' : 'left'; let hold = 0, release = false;
  return p => {
    if (release) { release = false; return [side]; }
    if (hold > 0) { hold--; return [side, 'jump']; }
    if (p.wall === dir || p.ground) { release = true; hold = p.ground ? 20 : 12; }
    return [side];
  };
}
const dashJump = dir => [[[], 2], [[dir, 'dash'], 4], [[dir, 'dash', 'jump'], 40], [[dir, 'dash'], 80]];
// Removes a record's hazard for a test: the record is disabled and its crusher head (if any) removed.
const disableRecord = id => `(()=>{const g=${RECORD(id)};g.disabled=true;g.state='disabled';for(const e of G.ents)if(e.crusher&&e.meta&&e.meta.id==='${id}')e.dead=true;})()`;

// Sally cellar: stand on the trapdoor grille through its warning, ride it down, collect both supplies, return to the column's
// side before the next hold, hop onto the head in its hold, ride it up, step off onto Room A's floor.
function cellarRoute() {
  const d = rampartsDriver(fixture(1584, 336, { clockOf: 'ramparts-trapdoor', cycle: 10 }), false);
  const L = () => d.s.game.run(gone('L', 94, 26)), P = () => d.s.game.run(gone('P', 96, 26));
  d.cycle('ramparts-trapdoor', 40, 46, 'grille warning');
  d.wait(`${worldState('ramparts-trapdoor')}==='hold'`, 'grille down with Giga on it', 200);
  assert.equal(d.state().ride, 'ramparts-trapdoor', 'Giga rides the grille down');
  d.go(1560, 'left'); d.go(1512, 'left'); assert.equal(L(), true, 'Extra Life');
  d.go(1544, 'right'); assert.equal(P(), true, 'large energy');
  d.go(1556, 'right'); d.wait(`${worldState('ramparts-trapdoor')}==='warning'`, 'next warning', 300);
  d.wait(`${worldState('ramparts-trapdoor')}==='hold'`, 'next hold', 300);
  for (let i = 0; i < 6; i++) d.step(['jump']);
  d.airCross('right', 40, p => p.ground && p.feet <= 414 && p.x >= 1570, 'hop onto the head in its hold');
  d.wait(`${worldState('ramparts-trapdoor')}==='rest'`, 'ride up', 200);
  d.go(1612, 'right');
  assert.equal(d.state().feet, 336, 'back on Room A floor');
  return d;
}
// Postern tunnel: drop from the walk lip holding west, slide the shaft's west wall into the opening, collect, then walk east
// off the tunnel floor and drop down the shaft to the bailey.
function posternRoute() {
  const d = rampartsDriver(fixture(3600, 144, {}), false);
  d.go(3690);
  for (let i = 0; i < 200; i++) { d.step(['left']); const p = d.state(); if (p.ground && p.x < 3660) break; }
  assert.equal(d.state().feet, 240, 'postern floor');
  d.go(3500, 'left'); assert.equal(d.s.game.run(gone('E', 219, 14)), true, 'large health');
  d.go(3544, 'right'); assert.equal(d.s.game.run(gone('P', 221, 14)), true, 'large energy');
  d.go(3700, 'right');
  d.wait('G.player.onGround&&G.player.y+26===304', 'bailey floor', 200, ['right']);
  return d;
}
// Barbican roof: G0 lifts Giga onto the siege platform; a dash jump from its east end lands on the roof; the Extra Life sits
// on the roof east of the gate slot; she walks off the east end (a 128 px fall to the field).
function roofRoute() {
  const s = startFresh('fortress1', { isolateEnemies: true }); advance(s, [], 180);
  const d = rampartsDriver(s, false);
  d.go(108); d.cycle('ramparts-gust-field', 46, 58, 'G0 lift');
  d.airCross('right', 60, p => p.ground && p.x >= 240 && p.feet === 256, 'G0 onto the siege platform');
  d.go(262, 'left');
  d.step(['right', 'dash']); d.step(['right', 'dash']);
  for (let i = 0; i < 90; i++) { d.step(['right', 'dash', ...(i < 22 ? ['jump'] : [])]); const p = d.state(); if (p.ground && i > 2) break; }
  assert.equal(d.state().feet, 208, 'on the barbican roof');
  d.go(396, 'right');
  d.airCross('right', 40, p => p.ground && p.x >= 436 && p.feet === 208, 'across the gate slot');
  d.go(440, 'left'); d.go(446, 'right'); assert.equal(d.s.game.run(gone('L', 27, 12)), true, 'roof Extra Life');
  d.go(476, 'right');
  d.wait('G.player.onGround&&G.player.y+26===336', 'field floor', 200, ['right']);
  return d;
}

// ---- Negative and skip checks: raw input from positioned fixtures; each is a claim the plan makes ----
// Returns the list of failed claims (empty when every claim holds), so the checker can report them all.
function negativeChecks() {
  const results = [];
  const claim = (label, ok) => results.push({ label, ok: !!ok });
  // G1 without its gust: the counterscarp is unreachable from the field, by jumps or by kicks.
  claim('G1 needs its gust (jump)', !landed(attempt(fixture(556, 336, { setup: disableRecord('ramparts-gust-ditch') }), [[['right', 'jump'], 40], [['right'], 150]]), 336, 760));
  claim('G1 needs its gust (kicks)', !landed(attempt(fixture(556, 336, { setup: disableRecord('ramparts-gust-ditch') }), [[kickPolicy(1), 300]]), 336, 760));
  // G2 and the inner-moat spans: take-offs outside their windows die in the stakes.
  for (const c of [90, 120, 160]) claim(`G2 take-off at cycle ${c} dies`, attempt(fixture(826, 336, { clockOf: 'ramparts-gust-moat', cycle: c }), [[['right', 'jump'], 40], [['right'], 150]]).dead);
  claim('G2 take-off at cycle 30 crosses', landed(attempt(fixture(826, 336, { clockOf: 'ramparts-gust-moat', cycle: 30 }), [[['right', 'jump'], 40], [['right'], 150]]), 336, 1024));
  for (const c of [100, 150]) claim(`G3a take-off at cycle ${c} dies`, attempt(fixture(5040, 176, { clockOf: 'ramparts-gust-keep-a', cycle: c }), [[['right', 'jump'], 40], [['right'], 200]]).dead);
  // L1 and U1: without the lift or the updraft, no route reaches the hall or the wall walk.
  claim('L1 needed for the hall (kicks)', !attempt(fixture(1376, 336, { setup: disableRecord('ramparts-lift-tower') }), [[kickPolicy(1), 300]]).landings.some(l => l.feet <= 250 && l.x >= 1392));
  claim('U1 needed for the walk', !attempt(fixture(1516, 240, { setup: disableRecord('ramparts-updraft-tower') }), [[kickPolicy(1), 300], [['jump'], 60]]).landings.some(l => l.feet <= 146 && l.x >= 1552));
  // L2 without the gatehouse lift: no roof from Room G (kicks and dash jumps).
  claim('L2 needed for the roof (kicks)', !attempt(fixture(4880, 304, { setup: disableRecord('ramparts-lift-gatehouse') }), [[kickPolicy(1), 300]]).landings.some(l => l.feet <= 180 && l.x >= 4896));
  claim('L2 needed for the roof (dash)', !attempt(fixture(4880, 304, { setup: disableRecord('ramparts-lift-gatehouse') }), dashJump('right')).landings.some(l => l.feet <= 180 && l.x >= 4896));
  // B1/B2 walking jumps taken while the tailwind blows (cycles 40 to 80) do not land on the island.
  for (const c of [40, 60, 80]) claim(`B1 walking jump at cycle ${c} misses the island`, !landed(attempt(fixture(1880, 144, { clockOf: 'ramparts-wind-b12', cycle: c }), [[['right', 'jump'], 40], [['right'], 80]]), 144, 1936, 1984));
  // B3/B4 walking jumps in the same window die over the caltrops or the second breach.
  for (const c of [40, 60, 80]) claim(`B3 walking jump at cycle ${c} dies`, attempt(fixture(2135, 144, { clockOf: 'ramparts-wind-b34', cycle: c }), [[['right', 'jump'], 40], [['right'], 80]]).dead);
  // T2 refuge: standing still is lethal at the later phases (pinned by the west gate); the walk in the refuge is not a skip.
  claim('T2 refuge: standing still dies at cycle 110', attempt(fixture(3296, 144, { clockOf: 'ramparts-gate-t2w', cycle: 110 }), [[[], 120]]).dead);
  // Gate columns crush a standing Giga at the slam.
  claim('L1 column pins a standing Giga', attempt(fixture(1408, 336, { clockOf: 'ramparts-lift-tower', cycle: 40 }), [[[], 120]]).dead);
  // Sally cellar: standing under the column in the cellar at the slam dies; while the grille is up the cellar holds Giga below Room A.
  claim('cellar column pins a standing Giga', attempt(fixture(1584, 432, { clockOf: 'ramparts-trapdoor', cycle: 40 }), [[[], 120]]).dead);
  { // with the grille at rest the slot is shut: kicks and jumps never leave the cellar
    const a = attempt(fixture(1530, 432, { clockOf: 'ramparts-trapdoor', cycle: 150 }), [[kickPolicy(1), 300], [kickPolicy(-1), 300], [['jump'], 100]]);
    claim('cellar has no other exit (grille at rest)', !a.dead && a.minFeet > 336 && a.minX >= 1470 && a.maxX <= 1650); }
  // Postern: a straight drop from the walk lip lands on the bailey floor and never reaches the tunnel.
  { const a = attempt(fixture(3690, 144, {}), [[[], 200]]); claim('straight drop misses the postern', landed(a, 304, 3660, 3720) && a.minX > 3664); }
  // Barbican: a plain jump from the platform does not reach the roof.
  claim('plain jump from the platform misses the roof', !landed(attempt(fixture(262, 256, {}), [[['right', 'jump'], 30], [['right'], 60]]), 208));
  return results;
}
// Recovery: a ditch fall lands on dry floor and the steps lead back to the field; a breach-1 fall lands in the hall and U1 returns
// Giga; breach 3's caltrops kill; a retry restores the gates and gusts to their grace state at the checkpoint.
function recoveryChecks() {
  const out = [];
  { const a = attempt(fixture(690, 336, { setup: disableRecord('ramparts-gust-ditch') }), [[[], 60], [kickPolicy(-1), 500]]);
    out.push({ label: 'ditch fall lands on dry floor and climbs back to the field', ok: !a.dead && landed(a, 432, 600, 800) && a.landings.some(l => l.feet === 336 && l.x < 570) }); }
  { const s = fixture(1880, 144, {}); const a = attempt(s, [[['right'], 40], [[], 60]]);
    out.push({ label: 'breach 1 fall lands in the winch hall', ok: !a.dead && a.landings.some(l => l.feet === 240) });
    const d = rampartsDriver(s, false); d.go(1516, 'left'); d.cycle('ramparts-updraft-tower', 46, 60, 'U1 active');
    d.go(1516); for (let i = 0; i < 200 && !(d.state().feet <= 144 && d.state().x >= 1516); i++) d.step(['jump']);
    d.airCross('right', 0, p => p.ground && p.x >= 1580, 'U1 lands on the walk'); out.push({ label: 'U1 returns Giga to the wall walk', ok: Math.abs(d.state().feet - 144) < 2 }); }
  out.push({ label: 'breach 3 caltrops kill', ok: attempt(fixture(2100, 144, {}), [[['right'], 120]]).dead });
  { const s = fixture(900, 336, { setup: 'const cp=G.level.checkpoints.find(c=>Math.round((c.x-8)/16)===67);cp.on=true;G.checkpoint=cp;', clockOf: 'ramparts-gust-moat', cycle: 150 });
    const g = s.game; attempt(s, [[[], 5]]);
    let dead = false; for (let i = 0; i < 200 && !dead; i++) { advance(s, [], 1, { assertAlive: false }); dead = g.run("G.player.state==='dead'"); }
    let ready = false; for (let i = 0; i < 400 && !ready; i++) { advance(s, [], 1, { assertAlive: false }); ready = g.run("G.phase==='ready'"); }
    const ok = dead && ready && g.run("Math.round((G.checkpoint.x-8)/16)===67") && g.run("Math.abs(G.player.x+7-G.checkpoint.x)<1&&Math.abs(G.player.y+26-G.checkpoint.y)<1")
      && g.run("G.level.playAge===0") && g.run("G.level.gimmicks.filter(g=>g.kind==='force'||g.kind==='crusher').every(g=>g.state==='grace')");
    out.push({ label: "a moat death retries at CP1 with the clock at zero and every gate and gust in grace", ok: !!ok }); }
  return out;
}

// Siege platform (optional lesson, small energy): G0 lifts Giga from its active edge and, steered east, lands her on the platform;
// she takes the energy and walks off the east lip onto the field.
function siegePlatformRoute() {
  const s = startFresh('fortress1', { isolateEnemies: true }); advance(s, [], 180);
  const d = rampartsDriver(s, false);
  d.go(108); d.cycle('ramparts-gust-field', 46, 58, 'G0 lift');
  d.airCross('right', 60, p => p.ground && p.x >= 240 && p.feet === 256, 'G0 onto the siege platform');
  assert.equal(s.game.run(gone('p', 15, 15)), true, 'siege platform energy');
  d.go(280);
  d.wait('G.player.onGround&&G.player.y+26===336', 'back on the field', 200);
  return d;
}
if (require.main === module) {
  const { d, T } = mainRoute({ isolateEnemies: process.argv.includes('--isolate'), trace: true });
  console.log('PASS Citadel Ramparts partial route', JSON.stringify(T), d.state());
}

module.exports = { rampartsDriver, mainRoute, gimmickState, cycleTick, cpActive, gone };
Object.assign(module.exports, { wardenDoorFixture, fightWarden });
Object.assign(module.exports, { cellarRoute, posternRoute, roofRoute, negativeChecks, recoveryChecks, fixture, attempt, landed, kickPolicy, dashJump, disableRecord });
Object.assign(module.exports, { siegePlatformRoute });
