'use strict';
// Slow, on-demand reachability proofs for Sky Turbine (tools/wind-reach.cjs). Run: node tools/check-wind-reach.cjs [name...]
// `expect: false` cases must exhaust the reachable state set without touching the target (a proof for the stated
// mechanism settings and move set: kicks always allowed, `dash` as stated, zones held on/off, no enemies or deck).
// `expect: true` cases are positive controls showing the search finds the intended solutions. A case that hits
// the state cap before deciding is INCONCLUSIVE and fails the run.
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
  { name: 'fan roost with the fan off, dash and kicks', start: [1800, 512], region: [1500, 150, 2100, 700], zones: {}, dash: true, target: [256, 1824, 1904], expect: false },
  { name: 'core floor to girder L1 without lift 1 or the vent, dash and kicks', start: [2400, 512], region: [2250, 100, 2830, 520], zones: {}, vents: [], dash: true, target: [400, 2480, 2576], expect: false },
  { name: 'core exit lip with lift 1 and the vent but no lift 2, dash and kicks', start: [2400, 512], region: [2250, 100, 2830, 520], zones: { 'core-lift-1': 'on' }, vents: ['core-vent'], dash: true, target: [176, 2576, 2704], expect: false },
  { name: 'crown deck to girder G1 without the vent, dash and kicks', start: [3990, 288], region: [3900, 60, 4150, 300], zones: {}, vents: [], dash: true, target: [176, 4032, 4128], expect: false },
  { name: 'crown top without the lift, dash and kicks', start: [4300, 176], region: [4200, 20, 4500, 300], zones: { 'crown-gust': 'on' }, vents: ['crown-vent'], dash: true, target: [80, 4368, 4528], expect: false },
  { name: 'kite island without the gust, dash and kicks', start: [3990, 80], region: [3500, 20, 4100, 330], zones: {}, dash: true, target: [96, 3648, 3728], expect: false },
  { name: 'kite island from the docks, dash and kicks', start: [3700, 288], region: [3500, 20, 3900, 330], zones: {}, dash: true, target: [96, 3648, 3728], expect: false },
];

const wanted = process.argv.slice(2);
let failed = 0;
for (const c of CASES) {
  if (wanted.length && !wanted.some(w => c.name.includes(w))) continue;
  const r = search({ start: { x: c.start[0], feet: c.start[1] }, region: c.region, zones: c.zones, vents: c.vents || [], dash: c.dash, target: { feet: c.target[0], x0: c.target[1], x1: c.target[2] }, maxStates: 3000000, bias: c.bias });
  const reached = !!r.hit, decided = reached || r.exhausted;
  const ok = decided && reached === c.expect;
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : decided ? 'FAIL' : 'INCONCLUSIVE'} ${c.name}: ${reached ? 'reached' : 'not reached'}, ${r.explored} states, ${r.seconds}s${r.hit ? ' at x' + Math.round(r.hit.x) : ''}`);
}
if (failed) process.exit(1);
