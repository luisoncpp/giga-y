'use strict';
// Reachability search over the real runtime: a breadth-first search over Giga's actual per-tick
// `Player.update` (tile collision, both wall probes, kicks, dash, wind zones, spring vents, spikes).
// Each tick tries left/right/none x jump x dash (jump needs a released tick before each press, which the
// state tracks). Mechanisms are held permanently on or off. Enemies, moving decks and the Boots air dash are
// not modelled; the double-tap dash is also off, since the state tracks edges for jump and dash only and would
// read every consecutive left/right tick as a fresh tap. States merge on 1 px position, 0.25 px/tick vertical speed and the flags that change motion.
// A search that finishes without the target is a proof for those mechanism settings; hitting `maxStates`
// is reported as inconclusive. Used by tools/check-wind.cjs for the sealing and skip claims.
const { createGame } = require('./game-harness.cjs');

const SEARCH = `(function (o) {
  const P = G.player, L = G.level;
  G.state = 'play'; G.phase = 'play'; G.ents = []; G.pshots = []; G.eshots = [];
  for (const g of L.gimmicks) {
    if (g.kind === 'force' && o.zones[g.id] !== undefined) { g.disabled = false; g.always = o.zones[g.id] === 'on'; g.unpowered = false; g.state = o.zones[g.id] === 'on' ? 'active' : 'off'; }
    if (g.kind === 'force' && o.zones[g.id] === undefined) { g.state = g.unpowered ? 'unpowered' : 'off'; }
  }
  L.gimmicks = L.gimmicks.filter(g => g.kind !== 'bounce' || o.vents.includes(g.id));
  const FIELDS = ['x', 'y', 'vx', 'vy', 'face', 'onGround', 'dashT', 'dashDir', 'dashJump', 'airDashT', 'airDashDir', 'airDashUsed', 'kick', 'wallDir', 'sliding', 'landT', 'ventLaunch'];
  const N = FIELDS.length + 2, cap = o.maxStates;
  const buf = new Float32Array(cap * N), seen = new Map(), bias = o.bias || [0, 0];
  let head = 0, tail = 0;
  const keyOf = (r) => {
    const x = Math.round(r[0]), y = Math.round(r[1]), vy = Math.round(r[3] * 4) + 64;
    const flags = (r[5] ? 1 : 0) | (r[6] > 0 ? 2 : 0) | (r[8] ? 4 : 0) | (r[16] ? 8 : 0) | (r[17] ? 16 : 0) | (r[18] ? 32 : 0) | (r[4] < 0 ? 64 : 0) | (Math.min(7, r[12]) << 7);
    return ((x * 1024 + y) * 128 + vy) * 1024 + flags;
  };
  const load = (r) => { for (let i = 0; i < FIELDS.length; i++) P[FIELDS[i]] = r[i]; };
  const save = (pj, pd) => { const r = new Float32Array(N); for (let i = 0; i < FIELDS.length; i++) { const v = P[FIELDS[i]]; r[i] = v === true ? 1 : v === false ? 0 : v; } r[FIELDS.length] = pj; r[FIELDS.length + 1] = pd; return r; };
  P.state = 'normal'; P.inv = 0; P.hp = P.maxhp; P.shootT = 0; P.ride = null; P.charging = false; P.weapon = 0;
  P.x = o.start.x - 7; P.y = o.start.feet - 26; P.vx = 0; P.vy = 0; P.onGround = true; P.dashT = 0; P.kick = 0; P.ventLaunch = false; P.airDashT = 0; P.airDashUsed = false; P.dashJump = false;
  const first = save(0, 0);
  // Merged states keep the one further toward the goal (bias), so rounding can only help the search: a
  // search that still misses the target is a proof, not an artefact of which neighbour arrived first.
  const push = (r) => {
    const k = keyOf(r), score = bias[0] * r[0] + bias[1] * r[1], old = seen.get(k);
    if (old !== undefined && score <= old + 0.3) return;
    seen.set(k, score); buf.set(r, tail * N); tail++;
  };
  push(first);
  const acts = [];
  for (const dir of [-1, 0, 1]) for (const jump of [0, 1]) for (const dash of o.dash ? [0, 1] : [0]) acts.push([dir, jump, dash]);
  if (o.only) { acts.length = 0; acts.push(...o.only); }
  let hit = null, lowest = Infinity, highest = -Infinity, n = 0, maxX = -Infinity;
  const T = o.target, R = o.region;
  while (head < tail && !hit && tail < cap - 12) {
    const base = buf.subarray(head * N, head * N + N); head++; n++;
    for (const [dir, jump, dash] of acts) {
      load(base); P.state = 'normal'; P.hp = P.maxhp; P.inv = 0; P.hurtT = 0; P.deadT = 0; // a death in an earlier branch must not leak into this one
      G.t = 1; P.stT = 100; P.landT = 0;
      inPrev = { jump: !!base[FIELDS.length], dash: !!base[FIELDS.length + 1] };
      inCur = {}; if (dir < 0) inCur.left = true; if (dir > 0) inCur.right = true; if (jump) inCur.jump = true; if (dash) inCur.dash = true;
      P.update();
      G.fx.length = 0;
      if (P.state === 'dead' || P.hp <= 0) continue;
      const feet = P.y + P.h, cx = P.x + 7;
      if (P.x < R[0] || P.x > R[2] || feet < R[1] || feet > R[3]) continue;
      if (P.onGround && T && Math.abs(feet - T.feet) < 1.5 && cx >= T.x0 && cx <= T.x1) { hit = { x: cx, feet, states: n }; break; }
      if (cx > maxX) maxX = cx; if (feet < lowest) lowest = feet; if (feet > highest) highest = feet;
      push(save(jump, dash));
    }
  }
  return { hit, explored: n, queued: tail, exhausted: head >= tail && !hit, minFeet: lowest, maxFeet: highest, maxX };
})`;

// Loads the Sky Turbine level with every zone `off` unless overridden. `zones` maps zone ids to 'on'/'off'.
function search({ start, region, zones = {}, vents = [], dash = true, target, maxStates = 2500000, only, bias }) {
  const game = createGame();
  game.run("G.progress=defaultProgress();G.lives=3;startStage('wind');for(const sp of G.level.spawns)sp.gone=true;");
  game.run('SFX=()=>{};spawnFx=()=>{};'); game.run('dashTapEnabled=false');
  const fn = game.run(SEARCH);
  const t0 = Date.now();
  const result = fn({ start, region, zones, vents, dash, target, maxStates, only, bias });
  result.seconds = Math.round((Date.now() - t0) / 100) / 10;
  return result;
}
module.exports = { search };
