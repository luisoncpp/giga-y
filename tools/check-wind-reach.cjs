'use strict';
// Slow, on-demand reachability proofs for Sky Turbine (tools/wind-reach.cjs). Run: node tools/check-wind-reach.cjs [name...] [--jobs N]
// `expect: false` cases must exhaust the reachable state set without touching the target (a proof for the stated
// mechanism settings and move set: kicks always allowed, `dash` as stated, zones held on/off, no enemies or deck).
// `expect: true` cases are positive controls showing the search finds the intended solutions. A case that hits
// the state cap before deciding is INCONCLUSIVE and fails the run. Cases that could not finish within the cap
// (fan roost, core lifts/vent, crown top, kite island without the gust) were dropped; real-input routes in
// tools/check-wind.cjs still cover those mechanisms.
const { search } = require('./wind-reach.cjs');

const CASES = [
  // Positive controls
  { name: 'control G1 with gust, walking', start: [1500, 512], region: [1400, 100, 1800, 700], zones: { 'gallery-gust': 'on' }, dash: false, target: [512, 1720, 1800], expect: true },
  { name: 'control T1 with gust, walking', start: [2870, 288], region: [2800, 60, 3200, 300], zones: { 'dock-gust': 'on' }, dash: false, target: [288, 3024, 3200], expect: true },
  { name: 'control roost with the fan on', start: [1790, 512], region: [1700, 150, 1990, 700], zones: { 'gallery-fan': 'on' }, dash: false, target: [256, 1824, 1904], expect: true },
  { name: 'control kite island, dash jump into the gust', start: [3990, 80], region: [3500, 20, 4100, 330], zones: { 'kite-gust': 'on' }, dash: true, target: [96, 3648, 3728], expect: true },
  // Walking (plus kicks) cannot cross without the wind, or against it
  { name: 'G1 without the gust, walking and kicks', start: [1500, 512], region: [1400, 100, 1800, 700], zones: {}, dash: false, target: [512, 1720, 1800], expect: false },
  { name: 'G2 against the headwind, walking and kicks', start: [1830, 512], region: [1700, 100, 2100, 700], zones: { 'gallery-headwind': 'on' }, dash: false, target: [512, 1950, 2100], expect: false },
  { name: 'T1 without the gust, walking and kicks', start: [2870, 288], region: [2800, 60, 3200, 300], zones: {}, dash: false, target: [288, 3024, 3200], expect: false },
  { name: 'T3 against the headwind, walking and kicks', start: [3400, 288], region: [3300, 60, 3700, 300], zones: { 'dock-headwind': 'on' }, dash: false, target: [288, 3536, 3700], expect: false },
  { name: 'crown gap without the gust, walking and kicks', start: [4100, 176], region: [4000, 60, 4400, 200], zones: {}, dash: false, target: [176, 4240, 4400], expect: false },
  // Dash jumps and kicks cannot skip a mechanism
  { name: 'T2 without the deck, dash and kicks', start: [3222, 288], region: [3100, 60, 3500, 300], zones: {}, dash: true, target: [288, 3408, 3500], expect: false },
  { name: 'crown deck to girder G1 without the vent, dash and kicks', start: [3990, 288], region: [3900, 60, 4150, 300], zones: {}, vents: [], dash: true, target: [176, 4032, 4128], expect: false },
  { name: 'kite island from the docks, dash and kicks', start: [3700, 288], region: [3500, 20, 3900, 330], zones: {}, dash: true, target: [96, 3648, 3728], expect: false },
];

function runCase(c) {
  const r = search({ start: { x: c.start[0], feet: c.start[1] }, region: c.region, zones: c.zones, vents: c.vents || [], dash: c.dash, target: { feet: c.target[0], x0: c.target[1], x1: c.target[2] }, maxStates: 3000000, bias: c.bias });
  const reached = !!r.hit, decided = reached || r.exhausted;
  const ok = decided && reached === c.expect;
  console.log(`${ok ? 'PASS' : decided ? 'FAIL' : 'INCONCLUSIVE'} ${c.name}: ${reached ? 'reached' : 'not reached'}, ${r.explored} states, ${r.seconds}s${r.hit ? ' at x' + Math.round(r.hit.x) : ''}`);
  return ok;
}

// Each case is independent and single-threaded, so the parent fans them out over worker processes
// (`--jobs N`, default: cores - 1). `--case I` runs one case by index in the current process.
const args = process.argv.slice(2), caseAt = args.indexOf('--case'), jobsAt = args.indexOf('--jobs');
if (caseAt >= 0) process.exit(runCase(CASES[Number(args[caseAt + 1])]) ? 0 : 1);
const jobs = jobsAt >= 0 ? Math.max(1, Number(args.splice(jobsAt, 2)[1]) || 1) : Math.min(6, Math.max(1, require('node:os').availableParallelism() - 1));
const wanted = args;
const queue = CASES.map((c, i) => i).filter(i => !wanted.length || wanted.some(w => CASES[i].name.includes(w)));
let failed = 0;
const { spawn } = require('node:child_process');
const next = () => {
  const i = queue.shift();
  if (i === undefined) return null;
  return new Promise(resolve => {
    const child = spawn(process.execPath, [__filename, '--case', String(i)], { stdio: ['ignore', 'inherit', 'inherit'] });
    child.on('close', code => { if (code !== 0) failed++; resolve(); });
  }).then(next);
};
Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, next)).then(() => { if (failed) process.exitCode = 1; });
