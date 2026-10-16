'use strict';
// Actual-input routes for the Overgrown Bioforge layout. Snapper tells and the spore updraft windows are read from the gimmick
// states (as a player reads the rattle and the puffballs); positions are only set for section fixtures (the crown funnel, the
// crown loft and the Root Well need a positioned stage-check fixture: hazard strength or timing changes break them without any
// visible error). The Verdant Hornet bot at the end plans each tick from what a player sees: shot paths, the dive marker, the pod lanes.
const assert = require('node:assert/strict');
const { startFresh, advance } = require('./stage-harness.cjs');
const { driver } = require('./foundry-route.cjs');
const { selectWeapon } = require('./glacier-route.cjs');

const snapId = id => `G.level.gimmicks.find(g=>g.id==='bioforge-snap-${id}')`;
const snapState = id => snapId(id) + '.state';
const gimmickState = id => `worldGimmickState(G.level.gimmicks.find(g=>g.id==='${id}'),G.level.playAge)`;
const gone = (k, col, row) => `G.level.spawns.find(s=>s.k==='${k}'&&s.x===${col * 16 + 8}&&s.y===${(row + 1) * 16}).gone`;
const cpActive = col => `Math.round((G.checkpoint.x-8)/16)===${col}`;
const cellOpen = (col, row) => `tileAt2(G.level,${col},${row})===T_EMPTY`;

function bioDriver(s, combat) {
  const d = driver(s, combat);
  // Baiting: stand inside the snapper's trigger zone and outside its bite (the caller picks the spot), let it snap at the air and
  // wait for the rest window, which is what a player reads from the rattle and the closed jaws.
  d.bait = (id, standX, label) => { d.go(standX); d.wait(snapState(id) + "==='rest'", label || 'snapper ' + id + ' rest', 120); };
  // A jump from a branch end: walk to the edge, then a held jump steered right; lands at `feet`.
  d.edgeHop = (edgeX, feet, label) => { d.go(edgeX - 2); d.hop('right', feet, label); };
  // Combat runs wait for flying enemies in [x0, x1] to come down and shoot them, jumping at ones that hover above the shot line.
  d.clearAir = (x0, x1, label, limit = 600) => {
    if (!combat) return;
    const near = `G.ents.find(e=>e.enemy&&!e.dead&&e.constructor.name==='Drone'&&cx(e)>=${x0}&&cx(e)<=${x1})`;
    for (let i = 0; i < limit && s.game.run('!!' + near); i++) {
      const e = s.game.run(`(()=>{const e=${near};return {dx:cx(e)-cx(G.player),dy:cy(e)-cy(G.player)};})()`);
      const b = []; if (Math.sign(e.dx) && Math.sign(e.dx) !== s.game.run('G.player.face')) b.push(e.dx < 0 ? 'left' : 'right');
      if (i % 6 === 0) b.push('shoot');
      if (e.dy < -20 && Math.abs(e.dx) < 90 && d.state().ground) b.push('jump');
      d.step(b);
    }
    if (s.game.run('!!' + near)) throw Error(label + ' not cleared: ' + JSON.stringify(d.state()));
  };
  d.combat = combat;
  return d;
}

// Main route: run, jump and the Giga Buster only. Every snapper is baited, never rushed; the lifts and caps are used as taught.
function mainRoute(options = {}) {
  const s = startFresh('nature', { isolateEnemies: !!options.isolateEnemies });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  s.game.run("window.kills=[];{const k=Enemy.prototype.kill;Enemy.prototype.kill=function(){kills.push(this.constructor.name+'@'+Math.round(this.x));k.call(this);};}");
  advance(s, [], 180);
  const d = bioDriver(s, !options.isolateEnemies);

  // Greenhouse Atrium: snapper A snaps ahead of a walker, the stump cap is hopped, the doorway hedge is chewed by snapper B
  d.go(150); d.clear(240, 400, 'atrium Walker');
  d.go(388); d.hop('right', 272, 'over the stump');
  d.bait('b', 600, 'doorway snapper chews the hedge');
  assert.equal(s.game.run(cellOpen(40, 14) + '&&' + cellOpen(40, 15) + '&&' + cellOpen(40, 16)), true, 'the bite chewed the whole hedge');
  d.go(700); assert.equal(s.game.run(cpActive(43)), true, 'first checkpoint');

  // Vine Scaffold: updraft U1 lifts Giga onto L1, cap C1 launches her onto the canopy
  d.go(768); d.wait('G.player.y+26<=205', 'U1 lifts', 120);
  d.wait('G.player.onGround', 'ledge L1', 90, ['right']);
  d.landFeet(208, 'ledge L1');
  d.go(820); d.clearAir(840, 960, 'scaffold Drone');
  d.wait('G.player.onGround&&G.player.y+26<=112.5', 'C1 launch onto the canopy', 160, ['right']);
  d.landFeet(112, 'canopy');

  // Canopy Walk: three 48 px gaps over the grow chamber; snapper C bites the G2 landing only if the jump is taken at the rattle
  d.edgeHop(992, 112, 'gap G1');
  d.clear(1060, 1180, 'canopy Walker');
  d.go(1160); d.wait(snapState('c') + "==='rest'", 'snapper C bite', 160);
  d.edgeHop(1184, 112, 'gap G2');
  d.fight(1230, 1700, 'canopy Drone and Hive Carrier', { approach: 1356, min: 1290, max: 1368 });
  d.wait('G.player.onGround', 'landed after the fight', 60); d.go(1340);
  d.edgeHop(1376, 112, 'gap G3');
  d.go(1680); assert.equal(s.game.run(cpActive(104)), true, 'second checkpoint');

  // Thorn Canopy: gaps with thorn beds 32 px down
  d.edgeHop(1888, 112, 'thorn gap TG1');
  d.clear(1900, 2060, 'canopy Turret');
  d.go(1972); d.hop('right', 112, 'over the canopy turret perch');
  d.bait('d', 2068, 'snapper D bite'); d.edgeHop(2080, 112, 'thorn gap TG2');
  d.bait('d2', 2292, 'snapper D2 bite'); d.edgeHop(2304, 112, 'thorn gap TG3');
  d.wait(snapState('d3') + "==='rest'", 'snapper D3 bite', 120); d.go(2430);
  d.edgeHop(2560, 112, 'Root Well');
  d.go(2952); d.wait('G.player.onGround', 'the Plunge', 200, ['right']);
  d.landFeet(400, 'Plunge floor'); assert.equal(s.game.run(cpActive(184)), true, 'third checkpoint');

  // Root Cellar: snappers E and F in the 64 px tunnel, then the Root Hall and the timed updraft U2
  d.go(3000); d.fight(3090, 3200, 'tunnel Crawler', { approach: 3030, min: 2990, max: 3048 });
  d.bait('e', 3062, 'snapper E bite');
  d.bait('f', 3190, 'snapper F bite'); d.go(3260);
  d.fight(3380, 3640, 'root hall Lancer and Hopper', { approach: 3300, min: 3270, max: 3640 });
  d.go(3640); d.wait(gimmickState('bioforge-spore-hall') + "==='warning'", 'U2 puffballs swell', 300);
  d.go(3660); d.wait('G.player.y+26<=285', 'U2 lifts', 120);
  d.wait('G.player.onGround', 'engine floor W', 90, ['right']);
  d.landFeet(304, 'engine floor W');
  d.go(3740); assert.equal(s.game.run(cpActive(233)), true, 'fourth checkpoint');

  // Pollination Engine: a walking jump onto the island cap, then the bounce is steered onto the catwalk
  d.go(3892); d.step();
  for (let i = 0; i < 160; i++) {
    d.step(['right', ...(i < 30 ? ['jump'] : [])]);
    const p = d.state(); if (i > 5 && p.ground) break;
  }
  d.landFeet(208, 'overhang catwalk E');
  d.bait('g', 4163, 'catwalk snapper G bite'); d.go(4240);
  d.fight(4090, 4300, 'catwalk Bomber', { approach: 4110 });
  d.clear(4240, 4340, 'engine Turret');
  d.go(4278); d.hop('right', 192, 'engine turret perch top');
  d.go(4356); d.wait('G.player.onGround&&G.player.y+26===272', 'drop into the approach', 100, ['right']);
  d.landFeet(272, 'approach');

  // Approach and shutter
  d.go(4848); for (let i = 0; i < 40 && s.game.run("G.phase!=='door'"); i++) d.step(['right']);
  assert.equal(s.game.run('G.phase'), 'door');
  assert.equal(s.game.run('G.lives'), 3, 'no deaths on route');
  assert.equal(s.game.run('G.progress.collectibles.length'), 0);
  assert.equal(s.game.run('G.player.weapon'), 0);
  return d;
}


// ---- Verdant Hornet: a real-input bot ----
// Walks into the door, then keeps a gap, jump-shoots the hovering body and stands-shoots the grounded one. Each tick it plans from
// the visible state like a player reading the warnings: needles and seeds fly straight at their speed, the dive target is marked,
// the pod columns are marked; the plan with the first collision-free six-input option (walk or jump either way, or stay) wins.
const HORNET_FRAME = `(()=>{const P=G.player,B=G.boss,R=ROOM();return {px:cx(P),py:cy(P),pg:P.onGround,pf:P.face,pvy:P.vy,bx:cx(B),by:cy(B),ai:B.ai,att:B.attack,aiT:B.aiT,wt:B.warningT,aim:B.aimA,second:B.second,stance:B.stance,tx:B.tx,arrived:B.arrived,hp:B.hp,stun:B.stun,
  l:R.l,r:R.r,floor:R.floor,top:R.top,pods:B.podSites(),shots:G.eshots.filter(s=>!s.dead).map(s=>({x:s.x,y:s.y,vx:s.vx,vy:s.vy,w:s.w,h:s.h})),
  live:G.ents.filter(e=>e instanceof HornetPod&&!e.dead).map(e=>({x:cx(e),y:cy(e)})),energy:G.energy[P.weapon],weapon:P.weapon}})()`;
const overlap = (a, b, m = 0) => a.x < b.x + b.w + m && a.x + a.w > b.x - m && a.y < b.y + b.h + m && a.y + a.h > b.y - m;
// Hazard boxes `t` ticks ahead: shots fly straight, the dive body follows its marked line, pod seeds fall from their sites at tick 45.
function hornetHazards(v, t) {
  const out = v.shots.map(sh => ({ x: sh.x + sh.vx * t, y: sh.y + sh.vy * t, w: sh.w, h: sh.h, m: 2 }));
  let bx = v.bx, by = v.by;
  const diving = (v.ai === 'dive' && !v.arrived) || (v.ai === 'warning' && v.att === 'dive');
  if (diving) {
    const t0 = v.ai === 'warning' ? 30 - v.wt : 0, ty = v.floor - 14;
    let x = v.bx, y = v.by;
    for (let i = 0; i < t - t0; i++) { const dx = v.tx - x, dy = ty - y, d = Math.hypot(dx, dy); if (d <= 3.2) { x = v.tx; y = ty; break; } x += dx / d * 3.2; y += dy / d * 3.2; }
    bx = x; by = y;
  }
  out.push({ x: bx - 12, y: by - 14, w: 24, h: 28, m: 4 });
  // the fan's centre needle 15 ticks after the first volley below 14 HP flies along the locked aim
  if (v.att === 'fan' && v.ai === 'fan' && v.hp < 14 && v.aiT < 15) {
    const t0 = 15 - v.aiT;
    if (t >= t0) out.push({ x: v.bx + Math.cos(v.aim) * 2.8 * (t - t0) - 4, y: v.by + Math.sin(v.aim) * 2.8 * (t - t0) - 4, w: 8, h: 8, m: 2 });
  }
  if (v.att === 'pods' && (v.ai === 'warning' || (v.ai === 'pods' && v.aiT < 45))) {
    const fire = v.ai === 'warning' ? 30 - v.wt + 45 : 45 - v.aiT;
    for (const px of v.pods) if (t >= fire && t < fire + 60) out.push({ x: px - 4, y: v.floor - 76 + 2.4 * (t - fire), w: 8, h: 8, m: 6 });
    if (t < fire) for (const px of v.pods) out.push({ x: px - 6, y: v.floor - 78, w: 12, h: 12, m: 4 });
  }
  for (const pod of v.live) out.push({ x: pod.x - 6, y: pod.y - 6, w: 12, h: 12, m: 2 });
  return out;
}
// Giga's box for a candidate input script: walk `dir` for 16 ticks then stand; a jump is a full jump pressed on tick 0.
function hornetPath(v, dir, jump, steps) {
  let x = v.px, y = v.py - 13, vy = v.pg ? 0 : v.pvy, ground = v.pg;
  const path = [];
  for (let t = 0; t < steps; t++) {
    if (t === 0 && jump && ground) { vy = -5.2; ground = false; }
    x = Math.max(v.l + 7, Math.min(v.r - 7, x + (t < 16 ? dir * 1.5 : 0)));
    if (!ground) { vy = Math.min(vy + 0.25, 5.5); y += vy; if (y + 26 >= v.floor) { y = v.floor - 26; vy = 0; ground = true; } }
    path.push({ x: x - 7, y, w: 14, h: 26 });
  }
  return path;
}
function hornetPlan(v, wantDir, wantJump) {
  const H = 50, options = [];
  for (const dir of [0, -1, 1]) for (const jump of [false, true]) {
    if (jump && !v.pg) continue;
    const path = hornetPath(v, dir, jump, H);
    let first = H;
    for (let t = 0; t < H && first === H; t++) if (hornetHazards(v, t + 1).some(b => overlap(path[t], b, b.m))) first = t;
    options.push({ dir, jump, first, score: (dir === wantDir ? 2 : 0) + (jump === wantJump ? 1 : 0) });
  }
  options.sort((a, b) => (b.first === H) - (a.first === H) || (a.first === H ? b.score - a.score : b.first - a.first));
  return options[0];
}
function fightHornet(s, { weapon = 0, limit = 12000 } = {}) {
  const g = s.game;
  for (let i = 0; i < 700 && g.run("G.phase!=='boss'"); i++) advance(s, g.run("G.phase==='play'") ? ['right'] : [], 1, { assertAlive: false });
  assert.equal(g.run('G.phase'), 'boss', 'reached the boss phase');
  assert.equal(g.run("G.boss instanceof Hornet&&G.boss.hp===28&&G.boss.maxhp===28&&G.boss.state==='fight'"), true);
  let ticks = 0, maxStun = 0, jumpT = 0, lastHp = g.run('G.player.hp'); const seen = new Set();
  for (; g.run("G.phase==='boss'") && ticks < limit; ticks++) {
    const v = g.run(HORNET_FRAME);
    maxStun = Math.max(maxStun, v.stun); if (v.ai !== 'idle') seen.add(v.att || v.ai);
    const dx = v.bx - v.px, want = dx > 0 ? 1 : -1, gap = Math.abs(dx);
    // home: the open spot nearest Giga that keeps 70 px from the body (55 from a dive's marked landing) and 40 px from the walls
    const mid = (v.l + v.r) / 2, diving = v.att === 'dive' && (v.ai === 'warning' || (v.ai === 'dive' && !v.arrived)), keep = diving ? v.tx : v.bx, minGap = diving ? 55 : 70;
    let homeX = v.px, bestCost = Infinity;
    for (let x = v.l + 40; x <= v.r - 40; x += 2) {
      if (Math.abs(x - keep) < minGap) continue;
      const cost = Math.abs(x - v.px) + 0.3 * Math.abs(x - mid);
      if (cost < bestCost) { bestCost = cost; homeX = x; }
    }
    let wantDir = 0;
    if (Math.abs(v.px - homeX) > 4) wantDir = homeX > v.px ? 1 : -1; else if (v.pf !== want) wantDir = want;
    const hover = v.by < v.floor - 40 && v.stance === 'hover';
    const wantJump = hover && v.pg && gap > 50 && gap < 170 && v.pf === want && v.stun === 0;
    const plan = hornetPlan(v, wantDir, wantJump);
    const keys = [];
    if (plan.dir) keys.push(plan.dir > 0 ? 'right' : 'left');
    // a planned jump is held for 22 ticks (a full jump), then released
    if (plan.jump && v.pg) jumpT = 22;
    if (jumpT > 0) { keys.push('jump'); jumpT--; }
    // shooting: Buster taps every few ticks while the muzzle is level with the body; specials only when level and facing it
    const level = Math.abs(v.py - 3 - v.by) < (v.pg ? 16 : 20) && v.pf === want && gap > 30;
    const spent = weapon && v.energy < WPN_COST[weapon] && v.weapon === weapon;
    if (v.weapon !== 0 && (!weapon || v.energy < WPN_COST[v.weapon])) { if (ticks % 2 === 0) keys.push('next'); }
    else if (!weapon || v.weapon === 0) { if (level && ticks % 5 < 2) keys.push('shoot'); }
    else if (!spent && level && ticks % 4 === 0) keys.push('shoot');
    advance(s, keys, 1, { assertAlive: false });
    if (process.env.BIOFORGE_TRACE) { const hp1 = g.run('G.player.hp'); if (hp1 < lastHp) console.log('damage', ticks, lastHp, '->', hp1, JSON.stringify({ ai: v.ai, att: v.att, aiT: v.aiT, wt: v.wt, px: Math.round(v.px), py: Math.round(v.py), bx: Math.round(v.bx), by: Math.round(v.by), tx: Math.round(v.tx), plan: [plan.dir, plan.jump, plan.first], shots: v.shots.length })); lastHp = hp1; }
    if (g.run("G.player.state==='dead'")) break;
  }
  return { s, g, ticks, maxStun, seen, dead: g.run("G.player.state==='dead'"), phase: g.run('G.phase'), hp: g.run('G.player.hp'), bossHp: g.run('G.boss?G.boss.hp:0') };
}
const WPN_COST = [0, 2, 3, 1, 2, 3, 2, 1, 4];

// ---- Positioned fixtures (Giga stands at (x, feet) with the camera where the route would have it) ----
// Enemies are isolated unless `combat`. `setup` runs after the opening 180 ticks.
function section(x, feet, options = {}) {
  const s = startFresh('nature', { isolateEnemies: !options.combat });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  if (options.setup) s.game.run(options.setup);
  const camy = Math.max(0, Math.min(224, feet - 176));
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;G.player.vx=0;G.camx=Math.max(0,${x}-128);G.camy=${camy};`);
  advance(s, [], 1);
  return bioDriver(s, !!options.combat);
}
const crownState = gimmickState('bioforge-spore-crown');
// Crown funnel (armor-helmet): from the atrium floor, take a held jump toward the stump cap when the funnel's puffballs swell, land on
// the cap with jump held and steer west at once. The held bounce (157 px) enters the funnel mouth and the updraft carries Giga to its
// roof; she walks west across the crown room to the capsule.
function crownFunnelRoute() {
  const d = section(350, 272);
  d.wait(crownState + "==='warning'", 'funnel puffballs swell', 300);
  d.step();
  let launched = false;
  for (let i = 0; i < 200; i++) {
    const b = ['jump', launched ? 'left' : 'right'];
    if (!launched && d.s.game.run('G.player.vy') < -8) launched = true;
    d.step(b);
    if (launched && d.state().ground) break;
  }
  d.landFeet(80, 'crown room floor');
  d.go(256, 'left'); d.wait("hasCollectible('armor-helmet')", 'Helmet', 60, ['up']); // capsule reach: stand, then UP
  return d;
}
// Crown loft (Extra Life): walk west onto cap C2; the bounce rams the brittle ceiling with the Helmet, the next one passes through
// the hole and Giga steers east onto the loft floor; the Extra Life is at its east end.
const brittleGone = "G.level.materials.filter(m=>m.kind==='brittle').map(m=>m.shattered)";
function crownLoftRoute(d) {
  for (let k = 0; k < 400; k++) {
    const p = d.state();
    d.step([p.feet < 60 ? 'right' : 'left']);
    const q = d.state();
    if (q.ground && q.feet === 32) break;
  }
  d.landFeet(32, 'crown loft floor');
  d.go(200); d.wait('G.lives===4', 'Extra Life', 40, ['right']);
  return d;
}
// Crown exit: drop back through the hole, steer east beside the pad, walk to the funnel and fall through it to the atrium floor.
function crownExitRoute(d) {
  for (let k = 0; k < 300; k++) { const p = d.state(); d.step(['left']); if (!p.ground) break; }
  for (let k = 0; k < 120; k++) { const p = d.state(); d.step(k > 8 ? ['right'] : []); if (p.ground && p.feet === 80 && k > 10) break; }
  d.landFeet(80, 'crown room floor again');
  d.go(345);
  for (let k = 0; k < 500; k++) { d.step(k < 30 ? ['right'] : []); const p = d.state(); if (p.ground && p.feet === 272) break; }
  d.landFeet(272, 'atrium floor');
  return d;
}
// Root Well (heart-nature): drop in, jump four ticks after landing so the bite misses (it chews the plug), walk the tunnel, bait snapper T
// from the west, collect the Heart; back west, bait T from the east, bait the well foot, kick-climb the 2-wide shaft to the canopy.
function wellDrop(d, jumpAfter = 4) {
  d.go(2568); d.wait('G.player.onGround&&G.player.y+26===304', 'well floor', 120);
  for (let k = 0; k < jumpAfter; k++) d.step();
  for (let k = 0; k < 22; k++) d.step(['jump']);
}
function wellRoute() {
  const d = section(2540, 112);
  wellDrop(d);
  d.wait(snapState('well') + "==='rest'", 'well snapper bite passes', 60);
  assert.equal(d.s.game.run('G.player.hp'), 28, 'a jump on the rattle clears the bite');
  assert.equal(d.s.game.run(cellOpen(162, 17) + '&&' + cellOpen(162, 18)), true, 'the bite chewed the plug');
  d.wait('G.player.onGround', 'floor after the bite', 60);
  d.go(2640);
  d.bait('tunnel', 2700, 'tunnel snapper T bite');
  d.go(2790); d.wait("hasCollectible('heart-nature')", 'Heart', 60, ['right']);
  // the way back: T is baited from the east, the well foot from the tunnel mouth
  d.go(2754, 'left'); d.go(2762, 'right');
  d.wait(snapState('tunnel') + "==='rest'", 'tunnel snapper T bite (east side)', 100);
  d.go(2615, 'left'); d.go(2597, 'left'); d.go(2618, 'right');
  d.wait(snapState('well') + "==='rest'", 'well snapper bite (second)', 100);
  d.go(2584, 'left');
  wellClimb(d);
  return d;
}
// Alternating wall kicks up the 2-wide shaft: kick off whichever wall is touched, steering toward the opposite one.
function wellClimb(d, topFeet = 112) {
  let wasJump = false, toward = 'left';
  d.step();
  for (let i = 0; i < 700; i++) {
    const p = d.state();
    if (i > 8 && p.ground && p.feet <= topFeet) return;
    if (p.wall) toward = p.wall > 0 ? 'left' : 'right';
    const b = [toward];
    if (p.ground) { b.push('jump'); wasJump = true; } else if (p.wall && wasJump) wasJump = false; else { b.push('jump'); wasJump = true; }
    d.step(b);
  }
  throw Error('well climb: ' + JSON.stringify(d.state()));
}

// ---- Negative checks: raw input for attempts that must fail ----
// Raw input stepper: Giga may die. Script items are [buttons, ticks] or [policy(state, tick) => buttons, ticks]. Returns the lowest
// feet, every landing and the outcome.
function attempt(x, feet, setup, script, options = {}) {
  const s = startFresh('nature', { isolateEnemies: true });
  s.game.run(`Math.random=srng(${options.seed || 2026})`);
  advance(s, [], 180);
  if (setup) s.game.run(setup);
  s.game.run(`G.player.x=${x}-7;G.player.y=${feet}-26;G.player.onGround=true;G.player.vy=0;G.camx=Math.max(0,${x}-128);G.camy=${Math.max(0, Math.min(224, feet - 176))};`);
  const look = () => s.game.run('({x:cx(G.player),feet:G.player.y+G.player.h,ground:G.player.onGround,wall:G.player.wallDir,state:G.player.state,hp:G.player.hp,vy:G.player.vy})');
  let minFeet = feet, minX = x, maxX = x, p = look(), was = true, minHp = p.hp;
  const landings = [], wallHits = [];
  for (const [action, ticks] of script) for (let i = 0; i < ticks; i++) {
    advance(s, typeof action === 'function' ? action(p, i) : action, 1, { assertAlive: false });
    p = look(); minFeet = Math.min(minFeet, p.feet); minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minHp = Math.min(minHp, p.hp);
    if (p.wall) wallHits.push({ x: p.x, feet: p.feet, wall: p.wall });
    if (p.ground && !was) landings.push({ x: p.x, feet: p.feet });
    was = p.ground;
    if (p.state === 'dead') return { dead: true, minFeet, minX, maxX, minHp, landings, wallHits, s };
  }
  return { dead: false, minFeet, minX, maxX, minHp, landings, wallHits, s, ...p };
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
// Dash jump toward `dir`: a short dash run, a held dash jump, then dash on.
const dashJump = dir => [[[], 2], [[dir, 'dash'], 4], [[dir, 'dash', 'jump'], 40], [[dir, 'dash'], 80]];
const reached = (a, feet, x0 = -Infinity, x1 = Infinity) => a.landings.some(l => Math.abs(l.feet - feet) < 2 && l.x >= x0 && l.x <= x1);
// Setups: a snapper or a cap switched off for good (the pad stays solid but never launches), updraft phases set on the world clock.
const noSnapper = id => `(()=>{const g=G.level.gimmicks.find(g=>g.id==='bioforge-snap-${id}');g.disabled=true;g.state='disabled';})()`;
const noCap = id => `(()=>{const g=G.level.gimmicks.find(g=>g.id==='bioforge-cap-${id}');g.disabled=true;g.state='disabled';})()`;
const atPhase = ph => `G.level.playAge=${60 + ph};`;

// Cap C0 launch from the atrium floor: a walking jump from `takeoff` (jump held through the contact tick, or released after 14 ticks
// for a plain bounce), then `steer` ('left', 'right' or null) for `steerT` ticks after the launch. The funnel's phase is set on the world
// clock. Returns the lowest feet, whether Giga ever stood in the crown room and whether she ever stood in the Helmet's reach (UP equips it).
function capBounce(takeoff, phase, { steer = 'left', steerT = 200, plain = false } = {}) {
  const s = startFresh('nature', { isolateEnemies: true });
  advance(s, [], 180);
  s.game.run(`G.player.x=${takeoff}-7;G.player.y=272-26;G.player.onGround=true;G.player.vy=0;G.camx=Math.max(0,${takeoff}-128);G.camy=96;`);
  advance(s, [], 1);
  s.game.run(atPhase(phase));
  let launched = -1, minFeet = 999, inRoom = false, helmet = false;
  for (let i = 0; i < 260; i++) {
    const b = [];
    if (launched < 0) { b.push('right'); if (!plain || i < 14) b.push('jump'); }
    else { if (steer && i - launched < steerT) b.push(steer); if (!plain) b.push('jump'); }
    advance(s, b, 1, { assertAlive: false });
    const q = s.game.run('({vy:G.player.vy,feet:G.player.y+G.player.h,ground:G.player.onGround,state:G.player.state})');
    if (launched < 0 && q.vy < -6.5) launched = i + 1;
    minFeet = Math.min(minFeet, q.feet);
    if (q.ground && q.feet === 80) inRoom = true;
    if (!helmet && s.game.run("(()=>{const a=armorInReach(G.player);return !!a&&a.id==='armor-helmet';})()")) helmet = true;
    if (q.state === 'dead') break;
  }
  return { minFeet, inRoom, helmet, launched };
}

// ---- Boss door ----
// Giga stands 30 px before the shutter with the camera where the route would have it; ordinary enemies are isolated.
function doorFixture(seed, { ownSpecials = false, weapon = 0, setup = '' } = {}) {
  const s = startFresh('nature', { isolateEnemies: true }), g = s.game;
  if (ownSpecials) g.run('G.progress.raptor=true;G.progress.beetle=true;'); // Gale Cutter and Gravity Anchor
  g.run(`(()=>{const L=G.level,d=L.door;G.state='play';G.phase='play';G.pt=120;const P=G.player;P.state='normal';P.inv=0;
    P.x=d.col*16-P.w-30;P.y=(d.bot+1)*16-P.h;P.onGround=true;P.vx=0;G.camx=Math.max(0,d.col*16+16-256);G.camy=L.bossRoomY;Math.random=srng(${seed});
    G.energy.fill(28);P.weapon=${weapon};})()`);
  if (setup) g.run(setup);
  return s;
}

module.exports = { bioDriver, mainRoute, fightHornet, doorFixture, section, crownFunnelRoute, crownLoftRoute, crownExitRoute, brittleGone, wellRoute, wellDrop, wellClimb, attempt, kickPolicy, dashJump, reached,
  noSnapper, noCap, atPhase, capBounce, snapState, gimmickState, gone, cpActive, cellOpen, selectWeapon };

if (require.main === module) {
  const d = mainRoute({ isolateEnemies: process.argv.includes('--isolate') });
  console.log('PASS Bioforge main route', d.state(), 'actions', d.actions.length);
}
