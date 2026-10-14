'use strict';
// ===== OVERGROWN BIOFORGE (stage `nature`) runtime art =====
// The owner-approved v3 palette and the native 64x64 modules recovered from the ImageGen v2 atlases live in bioforge-art-data.ts;
// every module blit here keeps native size. Terrain courses, girders, glazing bays, thorn beds, the dawn backdrop and the rear
// walls are constructed from named ramps; hazard skins (snapper, bramble, spore updraft, fungus cap) live in bioforge-hazards.ts.
// Light is top-left everywhere. Glass and foliage stay below terrain contrast; amber/gold marks heat, danger and hazard tips only.

// ---- Named ramps (the data file owns the approved v3 ones) ----
// Terrain one half-step darker at depth 3 (large masses step down like the Foundry's).
const BIOFORGE_BRONZE_DEEP = BIOFORGE_BRONZE.map(c => shade(c, 0.72));
// Rear earth: the bronze ramp's two darkest steps (d, l) with intermediates and a near-black. Plum-shifted and far darker than the
// orange terrain, so rear walls differ in hue as well as value.
const BIOFORGE_EARTH = { k: '#150c16', d: BIOFORGE_BRONZE[0], b: '#321e28', m: '#3f242b', l: BIOFORGE_BRONZE[1], h: '#763e32' };

const bioforgeFill = (g: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };

// ---- Native modules ----
type BioforgeModule = { colors: string[]; rows: string[] };
const bioforgeModuleCache: Record<string, HTMLCanvasElement> = {};
function bioforgeDecode(src: BioforgeModule, colors: string[] = src.colors): HTMLCanvasElement {
  return paint(64, 64, p => {
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const ch = src.rows[y][x]; if (ch !== '.') p.px(x, y, colors[parseInt(ch, 16)]); }
  }, null);
}
/** Material atlas module: 0 bronze plate, 1 green steel panel, 2 navy frame with emerald glazing, 3 root and leaves. */
function bioforgeMaterial(i: number): HTMLCanvasElement { return bioforgeModuleCache['m' + i] ||= bioforgeDecode(BIOFORGE_MATERIAL_MODULES[i]); }
/** Background atlas module: 0 forest canopy, 1 greenhouse dome, 2 machine, 3 hanging leaves. */
function bioforgeBackground(i: number): HTMLCanvasElement { return bioforgeModuleCache['b' + i] ||= bioforgeDecode(BIOFORGE_BACKGROUND_MODULES[i]); }

function bioforgeLine(g: CanvasRenderingContext2D, c: string, x0: number, y0: number, x1: number, y1: number, width = 1): void {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    bioforgeFill(g, c, x0, y0, width, width);
    if (x0 === x1 && y0 === y1) break;
    const e = 2 * err;
    if (e >= dy) { err += dy; x0 += sx; }
    if (e <= dx) { err += dx; y0 += sy; }
  }
}
// A 3x3 rivet: dark body, 2 px highlight, mid centre.
function bioforgeBolt(g: CanvasRenderingContext2D, x: number, y: number, dark: string, light: string, mid: string): void {
  bioforgeFill(g, dark, x, y, 3, 3); bioforgeFill(g, light, x, y, 2, 1); bioforgeFill(g, mid, x + 1, y + 1, 1, 1);
}
// A 16x14 honeycomb tile: five hexagons outlined in a ramp (upper edges lit, lower edges shaded, top edge highlighted).
function bioforgeHexTile(b: string[]): HTMLCanvasElement {
  const c = makeCanvas(16, 14), g = c.getContext('2d')!;
  bioforgeFill(g, b[0], 0, 0, 16, 14);
  const pts = [[2, 0], [5, 0], [7, 3], [5, 6], [2, 6], [0, 3], [2, 0]];
  for (const [x, y] of [[0, 0], [8, 0], [-4, 7], [4, 7], [12, 7]]) {
    for (let i = 0; i < 6; i++) bioforgeLine(g, i < 3 ? b[3] : b[2], x + pts[i][0], y + pts[i][1], x + pts[i + 1][0], y + pts[i + 1][1]);
    bioforgeLine(g, b[4], x + 2, y, x + 5, y);
  }
  return c;
}

// ---- Foliage: leaves constructed pixel by pixel ----
// A leaf is a pointed blade around an axis: a bright midrib, a lit half (base shade with light veins) toward the top-left and a shaded
// half, closed by a 1 px outline in the ramp's darkest shade so overlapping leaves read apart. Plot is any pixel sink, so the same leaf
// paints canvases, painters and parallax strips; r is a 4-shade ramp, dark to light.
type BioforgePlot = (x: number, y: number, c: string) => void;
/** Leaf species: 0 ovate, 1 lanceolate (long, narrow), 2 rounded (broad, blunt tip), 3 notched (scalloped edge). */
type BioforgeKind = 0 | 1 | 2 | 3;
function bioforgeLeafAt(plot: BioforgePlot, r: string[], ox: number, oy: number, ang: number, len: number, wid: number, droop = 0, kind: BioforgeKind = 0, young = false): void {
  const ca = Math.cos(ang), sa = Math.sin(ang), reach = Math.ceil(len + wid + Math.abs(droop) + 2), n = reach * 2 + 1, inside = new Uint8Array(n * n);
  const lit = (-0.6 * -sa + -0.8 * ca) >= 0 ? 1 : -1, hi = young ? 1 : 0;
  const meas = (x: number, y: number) => {
    const dx = x + 0.5 - ox, dy = y + 0.5 - oy, t = (dx * ca + dy * sa) / len;
    if (t < 0 || t > 1) return null;
    const perp = -dx * sa + dy * ca + droop * t * t;
    const prof = kind === 1 ? Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 1.15) * 0.62
      : kind === 2 ? Math.pow(Math.sin(Math.PI * Math.pow(t, 0.5)), 0.6) * 1.08
      : kind === 3 ? Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.85) * (0.64 + 0.36 * Math.abs(Math.cos(t * len * 0.5)))
      : Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.85), half = wid * prof;
    return Math.abs(perp) <= half ? { t, perp, half } : null;
  };
  const at = (x: number, y: number) => { const i = x - (ox - reach), j = y - (oy - reach); return i < 0 || j < 0 || i >= n || j >= n ? 0 : inside[j * n + i]; };
  for (let y = oy - reach; y <= oy + reach; y++) for (let x = ox - reach; x <= ox + reach; x++) if (meas(x, y)) inside[(y - (oy - reach)) * n + (x - (ox - reach))] = 1;
  const c = (i: number) => r[Math.min(3, i + hi)];
  for (let y = oy - reach; y <= oy + reach; y++) for (let x = ox - reach; x <= ox + reach; x++) {
    const m = at(x, y) ? meas(x, y) : null;
    if (!m) { if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) plot(x, y, r[0]); continue; }
    const side = m.perp * lit, vein = ((m.t * len - Math.abs(m.perp) * (kind === 1 ? 1.6 : 0.9)) % 3 + 3) % 3 < 1 && Math.abs(m.perp) > 1.4;
    plot(x, y, Math.abs(m.perp) < 0.75 ? (m.t < 0.92 ? r[3] : c(2)) : side > 0 ? (vein || Math.abs(m.perp) / m.half > 0.8 ? c(3) : c(2)) : (vein ? c(2) : c(1)));
  }
}
// ---- Plants: whole plants rendered as one shaded mass ----
// Leaves are placed in 3D (direction, pitch toward the viewer, roll about the midrib), so some read full-face, some foreshortened
// toward the viewer, some edge-on as slivers and some turned to show their paler underside. Leaves and stems are rasterised back to
// front into one buffer, then shaded together: a top-left-front light on each leaf's normal and its folded halves, cast shadow from
// whatever lies up-left in front of it, a dark contour only where a front leaf overlaps a back one, a lit rim on the mass and a dark
// shaded edge. Orphan pixels are merged into their neighbours and only the whole plant's silhouette is outlined.
type BioforgeLeafSpec = { x: number; y: number; z: number; az: number; pitch: number; roll: number; len: number; wid: number; kind: number; curl: number };
type BioforgeStem = { pts: [number, number][]; w: number; z: number; wood: boolean };
type BioforgePlantArt = { c: HTMLCanvasElement; ox: number; oy: number };
type BioforgeRamps = { top: string[]; under: string[]; stem: string[]; wood: string[]; outline: boolean };
const BIOFORGE_LIGHT = (() => { const v = [-0.55, -0.65, 0.52], n = Math.hypot(v[0], v[1], v[2]); return v.map(q => q / n); })();
function bioforgeRng(seed: number): () => number {
  let a = (Math.floor(seed * 9973) ^ 0x5bd1e995) | 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Half-width per species at t along the blade (cordate blades start behind the petiole, t < 0): 0 ovate, 1 lanceolate, 2 cordate
// (heart), 3 ivy (three lobes), 4 rounded. Returns 0 outside.
function bioforgeProfile(kind: number, t: number, s: number, wid: number): number {
  if (t > 1) return 0;
  if (kind === 2) {
    if (t < -0.16) return 0;
    if (t < 0) return Math.abs(s) < wid * 0.8 * (-t / 0.16) ? 0 : wid * 0.8 * Math.sqrt(1 - (t / 0.16) ** 2);
    return wid * (t < 0.25 ? 0.82 + 0.18 * t / 0.25 : Math.pow(1 - (t - 0.25) / 0.75, 1.15));
  }
  if (t < 0) return 0;
  if (kind === 1) return wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 1.1);
  if (kind === 3) return wid * Math.min(1, 0.55 * Math.sin(Math.PI * Math.pow(t, 0.8)) + 0.5 * Math.exp(-(((t - 0.32) / 0.13) ** 2)) + 0.25 * (t < 0.12 ? 1 - t / 0.12 : 0));
  if (kind === 4) return wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.5)), 0.5);
  return wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.7)), 0.85);
}
const BIOFORGE_N4: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function bioforgeRenderPlant(leaves: BioforgeLeafSpec[], stems: BioforgeStem[], R: BioforgeRamps): BioforgePlantArt {
  // Screen geometry and lighting per leaf: A is the blade axis, B the across-blade direction, N the face normal (flipped to the viewer).
  const L = BIOFORGE_LIGHT, geo = leaves.map(f => {
    const ca = Math.cos(f.az), sa = Math.sin(f.az), cp = Math.cos(f.pitch), sp = Math.sin(f.pitch);
    const A = [ca * cp, sa * cp, sp], B0 = [-sa, ca, 0];
    const N0 = [A[1] * B0[2] - A[2] * B0[1], A[2] * B0[0] - A[0] * B0[2], A[0] * B0[1] - A[1] * B0[0]];
    const cr = Math.cos(f.roll), sr = Math.sin(f.roll), B = B0.map((q, i) => q * cr + N0[i] * sr);
    let N = N0.map((q, i) => q * cr - B0[i] * sr);
    const under = N[2] < 0; if (under) N = N.map(q => -q);
    const bp = B[0] * B0[0] + B[1] * B0[1], light = N[0] * L[0] + N[1] * L[1] + N[2] * L[2], bl = B[0] * L[0] + B[1] * L[1] + B[2] * L[2];
    return { ca, sa, len: Math.max(2.5, f.len * Math.abs(cp)), wid: f.wid * Math.max(0.14, Math.abs(bp)), under, light, fold: -0.35 * bl * Math.sign(bp || 1), sliver: Math.abs(bp) < 0.3 };
  });
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const grow = (x: number, y: number, r: number) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
  leaves.forEach((f, i) => grow(f.x, f.y, geo[i].len + geo[i].wid + Math.abs(f.curl) + 3));
  for (const st of stems) for (const [x, y] of st.pts) grow(x, y, st.w + 2);
  const ox = -Math.floor(x0), oy = -Math.floor(y0), W = Math.ceil(x1) + ox + 1, H = Math.ceil(y1) + oy + 1, n = W * H;
  const id = new Int16Array(n).fill(-1), zb = new Float32Array(n), sb = new Float32Array(n), tb = new Float32Array(n);
  // Back to front: items are leaves (index i) and stems (index leaves.length + j).
  const items = [...leaves.map((f, i) => ({ z: f.z, i })), ...stems.map((st, j) => ({ z: st.z, i: leaves.length + j }))].sort((a, b) => a.z - b.z);
  for (const { z, i } of items) {
    if (i < leaves.length) {
      const f = leaves[i], g = geo[i], r = Math.ceil(g.len + g.wid + Math.abs(f.curl) + 2), cx = Math.round(f.x), cy = Math.round(f.y);
      for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
        const dx = x - f.x, dy = y - f.y, t = (dx * g.ca + dy * g.sa) / g.len, tp = Math.max(0, t), perp = -dx * g.sa + dy * g.ca + f.curl * tp * tp;
        const half = bioforgeProfile(f.kind, t, perp, g.wid);
        if (half <= 0 || Math.abs(perp) > half + 0.15) continue;
        const k = (y + oy) * W + x + ox; id[k] = i; zb[k] = z; sb[k] = perp / Math.max(0.5, half); tb[k] = t;
      }
    } else {
      const st = stems[i - leaves.length];
      for (let s = 1; s < st.pts.length; s++) {
        const [ax, ay] = st.pts[s - 1], [bx, by] = st.pts[s], steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
        for (let q = 0; q <= steps; q++) {
          const px = Math.round(ax + (bx - ax) * q / steps), py = Math.round(ay + (by - ay) * q / steps);
          for (let w = 0; w < st.w; w++) { const k = (py + oy) * W + px + ox + w; id[k] = i; zb[k] = z; sb[k] = st.w === 1 ? 0 : w / (st.w - 1); }
        }
      }
    }
  }
  const at = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? -1 : id[y * W + x];
  const col: (string | null)[] = new Array(n).fill(null);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, i = id[k]; if (i < 0) continue;
    let occ = 0;
    for (let d = 1; d <= 4; d++) { const q = at(x - d, y - d); if (q >= 0 && q !== i && zb[(y - d) * W + x - d] > zb[k]) { occ = (5 - d) / 4; break; } }
    let front = false;
    for (const [dx, dy] of BIOFORGE_N4) { const q = at(x + dx, y + dy); if (q >= 0 && q !== i && zb[(y + dy) * W + x + dx] > zb[k]) front = true; }
    const rim = at(x - 1, y) < 0 || at(x, y - 1) < 0 || at(x - 1, y - 1) < 0, dark = at(x + 1, y) < 0 || at(x, y + 1) < 0;
    if (i >= leaves.length) { // stem: lit left, shaded right
      const st = stems[i - leaves.length], ramp = st.wood ? R.wood : R.stem;
      let v = st.w === 1 ? 1 : sb[k] < 0.34 ? 2 : sb[k] > 0.66 ? 0 : 1;
      if (occ > 0.4 || front) v = Math.max(0, v - 1);
      col[k] = ramp[v]; continue;
    }
    const g = geo[i];
    let v = 0.44 + 0.42 * g.light + g.fold * Math.sign(sb[k]) * 0.8 - (g.under ? 0.06 : 0);
    if (g.sliver) v = 0.5 + 0.3 * g.light + (sb[k] < 0 ? 0.15 : -0.1);
    v -= 0.34 * occ; if (front) v -= 0.4; if (rim && !g.under) v += 0.16; if (dark) v -= 0.14;
    if (!g.under && !g.sliver && g.wid >= 2.6 && g.len >= 7 && Math.abs(sb[k]) * g.wid < 0.6 && tb[k] > 0.08 && tb[k] < 0.78) v += 0.2;
    const ramp = g.under ? R.under : R.top;
    col[k] = ramp[v < 0.26 ? 0 : v < 0.5 ? 1 : v < 0.73 ? 2 : 3];
  }
  // Merge orphan pixels (a colour none of its four neighbours share) into the neighbours' majority colour.
  const out = col.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x, c = col[k]; if (!c) continue;
    const nb: string[] = [];
    for (const [dx, dy] of BIOFORGE_N4) { const q = x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H ? null : col[(y + dy) * W + x + dx]; if (q) nb.push(q); }
    if (nb.length < 3 || nb.includes(c)) continue;
    const tally: Record<string, number> = {}; let best = c, bn = 0;
    for (const q of nb) { tally[q] = (tally[q] || 0) + 1; if (tally[q] > bn) { bn = tally[q]; best = q; } }
    if (bn >= 2) out[k] = best;
  }
  const c = paint(W, H, p => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const q = out[y * W + x];
      if (q) p.px(x, y, q);
      else if (R.outline && (at(x - 1, y) >= 0 || at(x + 1, y) >= 0 || at(x, y - 1) >= 0 || at(x, y + 1) >= 0)) p.px(x, y, R.top[0]);
    }
  }, null);
  return { c, ox, oy };
}
// Leaf width per species, as a share of its length.
const BIOFORGE_LEAF_WIDTH = [0.36, 0.2, 0.42, 0.48, 0.46];
function bioforgePickKind(r: number, mix: number[]): number { let a = 0; for (let i = 0; i < mix.length; i++) { a += mix[i]; if (r < a) return i; } return 0; }
// A leaf in a random 3D attitude around screen direction az: pitched toward/away from the viewer, rolled mostly near face-on,
// sometimes edge-on or turned to its underside. flat < 1 keeps leaves closer to face-on (ivy against a wall).
function bioforgeLeafSpec(rnd: () => number, x: number, y: number, az: number, len: number, kind: number, z: number, flat = 1): BioforgeLeafSpec {
  const u = rnd(), sgn = () => rnd() < 0.5 ? -1 : 1;
  const roll = u < 0.18 * flat ? sgn() * Math.PI * (0.62 + 0.22 * rnd()) : u < 0.3 * flat ? sgn() * (1.2 + 0.3 * rnd()) : (rnd() - 0.5) * 1.3 * flat;
  return { x, y, z, az, pitch: (rnd() * 1.5 - 0.45) * flat, roll, len, wid: len * BIOFORGE_LEAF_WIDTH[kind] * (0.85 + 0.3 * rnd()), kind, curl: (rnd() - 0.5) * len * 0.35 };
}
// Petiole from a node out to the blade's base.
function bioforgePetiole(stems: BioforgeStem[], x: number, y: number, az: number, d: number, z: number): [number, number] {
  const ex = x + Math.cos(az) * d, ey = y + Math.sin(az) * d;
  stems.push({ pts: [[Math.round(x), Math.round(y)], [Math.round(ex), Math.round(ey)]], w: 1, z: z - 0.001, wood: false });
  return [ex, ey];
}
const bioforgePlantCache: Record<string, BioforgePlantArt> = {};
// A hanging vine from (0, 0): one or two swaying strands; nodes carry leaves (mostly heart and ovate, smaller toward the tip).
function bioforgeHangPlant(R: BioforgeRamps, key: string, len: number, size: number, seed: number): BioforgePlantArt {
  const ck = `hang:${key}:${len}:${size}:${seed}`; if (bioforgePlantCache[ck]) return bioforgePlantCache[ck];
  const rnd = bioforgeRng(seed + len * 0.01), leaves: BioforgeLeafSpec[] = [], stems: BioforgeStem[] = [];
  const strands = len > 30 && rnd() < 0.6 ? 2 : 1;
  for (let s = 0; s < strands; s++) {
    const x0 = s ? (rnd() < 0.5 ? -1 : 1) * (2 + rnd() * 3) : 0, y0 = s ? 2 + rnd() * 8 : 0, L = s ? Math.round(len * (0.45 + 0.35 * rnd())) : len;
    const amp = 1 + rnd() * 2.2, ph = rnd() * 6, fq = 0.06 + rnd() * 0.06, pts: [number, number][] = [];
    for (let i = 0; i <= L; i += 2) pts.push([Math.round(x0 + Math.sin(i * fq + ph) * amp), Math.round(y0 + i)]);
    stems.push({ pts, w: 1, z: 0.45 + s * 0.02, wood: false });
    let side = rnd() < 0.5 ? -1 : 1;
    for (let i = 3 + Math.floor(rnd() * 4); i < L - 2; i += 3 + Math.floor(rnd() * Math.max(3, size * 0.35))) {
      side = rnd() < 0.78 ? -side : side;
      const nx = x0 + Math.sin(i * fq + ph) * amp, ny = y0 + i, scale = 1 - 0.4 * (i / L), kind = bioforgePickKind(rnd(), [0.3, 0.15, 0.4, 0.05, 0.1]);
      const az = Math.PI / 2 - side * (0.3 + 0.95 * rnd()), z = rnd(), [bx, by] = bioforgePetiole(stems, nx, ny, az, 1 + rnd() * 2.5, z);
      leaves.push(bioforgeLeafSpec(rnd, bx, by, az, Math.max(4, Math.round(size * scale * (0.75 + 0.5 * rnd()))), kind, z));
      if (rnd() < 0.45) { // a second leaf on the other side of the node
        const az2 = Math.PI / 2 + side * (0.3 + 0.95 * rnd()), z2 = rnd(), [cx, cy] = bioforgePetiole(stems, nx, ny, az2, 1 + rnd() * 2, z2);
        leaves.push(bioforgeLeafSpec(rnd, cx, cy, az2, Math.max(4, Math.round(size * scale * (0.6 + 0.45 * rnd()))), bioforgePickKind(rnd(), [0.3, 0.15, 0.4, 0.05, 0.1]), z2));
      }
    }
    const ex = x0 + Math.sin(L * fq + ph) * amp;
    for (let k = 0; k < 2; k++) leaves.push(bioforgeLeafSpec(rnd, ex, y0 + L, Math.PI / 2 + (k ? 0.6 : -0.5), Math.max(4, Math.round(size * 0.55)), 0, 0.6 + k * 0.2));
  }
  return bioforgePlantCache[ck] = bioforgeRenderPlant(leaves, stems, R);
}
// A rosette bush rooted at (0, 0): curved stalks fan up and out; tall leaves behind, short ones leaning toward the viewer in front.
function bioforgeBushPlant(R: BioforgeRamps, key: string, size: number, seed: number, mix = [0.35, 0.3, 0.2, 0, 0.15]): BioforgePlantArt {
  const ck = `bush:${key}:${size}:${seed}`; if (bioforgePlantCache[ck]) return bioforgePlantCache[ck];
  const rnd = bioforgeRng(seed), leaves: BioforgeLeafSpec[] = [], stems: BioforgeStem[] = [], n = Math.round(5 + size * 0.35 + rnd() * 3);
  for (let i = 0; i < n; i++) {
    const front = rnd() < 0.35, spread = front ? 1.5 : 1.05, az = -Math.PI / 2 + (rnd() - 0.5) * 2 * spread, d = size * (front ? 0.05 + 0.15 * rnd() : 0.15 + 0.4 * rnd());
    const z = front ? 0.6 + 0.4 * rnd() : 0.5 * rnd(), bend = (rnd() - 0.5) * d * 0.4, pts: [number, number][] = [];
    for (let q = 0; q <= 4; q++) { const t = q / 4; pts.push([Math.round(Math.cos(az) * d * t - Math.sin(az) * bend * t * (1 - t) * 2), Math.round(Math.sin(az) * d * t + Math.cos(az) * bend * t * (1 - t) * 2)]); }
    if (d > 2) stems.push({ pts, w: 1, z: z - 0.001, wood: false });
    const kind = bioforgePickKind(rnd(), mix), len = Math.round(size * (front ? 0.35 + 0.25 * rnd() : 0.45 + 0.45 * rnd()));
    const spec = bioforgeLeafSpec(rnd, pts[4][0], pts[4][1], az + (rnd() - 0.5) * 0.5, Math.max(4, len), kind, z);
    if (front) spec.pitch = 0.55 + 0.5 * rnd(); // leaning toward the viewer: foreshortened, broad
    leaves.push(spec);
  }
  return bioforgePlantCache[ck] = bioforgeRenderPlant(leaves, stems, R);
}
// Ivy on a wall, rooted at (0, 0): a woody stem winding down, three-lobed leaves held mostly flat to the wall with their tips down.
function bioforgeIvyPlant(R: BioforgeRamps, key: string, len: number, seed: number): BioforgePlantArt {
  const ck = `ivy:${key}:${len}:${seed}`; if (bioforgePlantCache[ck]) return bioforgePlantCache[ck];
  const rnd = bioforgeRng(seed), leaves: BioforgeLeafSpec[] = [], stems: BioforgeStem[] = [], amp = 3 + rnd() * 4, ph = rnd() * 6, pts: [number, number][] = [];
  for (let i = 0; i <= len; i += 2) pts.push([Math.round(Math.sin(i * 0.14 + ph) * amp), i]);
  stems.push({ pts, w: 2, z: 0.3, wood: true });
  for (let i = 1 + Math.floor(rnd() * 3); i < len - 1; i += 2 + Math.floor(rnd() * 3)) {
    const side = rnd() < 0.5 ? -1 : 1, nx = Math.sin(i * 0.14 + ph) * amp, kind = bioforgePickKind(rnd(), [0.15, 0.05, 0.25, 0.55, 0]);
    const az = Math.PI / 2 - side * (0.5 + 0.9 * rnd()), z = rnd(), [bx, by] = bioforgePetiole(stems, nx + side, i, az, 1 + rnd() * 2, z);
    leaves.push(bioforgeLeafSpec(rnd, bx, by, az, Math.round((i < len * 0.4 ? 14 : 10) * (0.75 + 0.5 * rnd())), kind, z, 0.6));
  }
  return bioforgePlantCache[ck] = bioforgeRenderPlant(leaves, stems, R);
}
// Ramp sets: room foliage (outlined against the glass, undersides in the paler glass greens) and the mid layer (no outline).
let bioforgeRoomRampSet: BioforgeRamps | null = null, bioforgeMidRampSet: BioforgeRamps | null = null;
function bioforgeRoomRamps(): BioforgeRamps {
  const l = BIOFORGE_LEAF, G = BIOFORGE_GLASS, b = BIOFORGE_BRONZE;
  return bioforgeRoomRampSet ||= { top: l, under: [l[0], G[1], G[2], G[3]], stem: [l[0], l[1], l[2]], wood: [b[0], b[1], b[2]], outline: true };
}
function bioforgeMidRamps(): BioforgeRamps {
  const l = BIOFORGE_MIDLEAF, m = BIOFORGE_MID;
  return bioforgeMidRampSet ||= { top: l, under: [l[0], m[1], m[2], m[2]], stem: [l[0], l[1], l[2]], wood: [m[0], m[1], m[2]], outline: false };
}
function bioforgeDrawPlant(g: CanvasRenderingContext2D, art: BioforgePlantArt, x: number, y: number): void { g.drawImage(art.c, Math.round(x) - art.ox, Math.round(y) - art.oy); }
// Ivy clinging to a terrain face, rooted at its stem top.
function bioforgeGrowth(seed: number): BioforgePlantArt { return bioforgeIvyPlant(bioforgeRoomRamps(), 'room', 30 + (seed % 3) * 6, seed); }

// ---- Terrain: staggered 64x32 bronze courses ----
// Five panel faces (hex vent, pipe fitting, louvre, plain with a weld seam, access hatch) on hashed staggered courses. The pipe
// fitting is the recovered module-0 pipe cropped at native size. Each face is read back once into colour strings for the per-pixel autotiler.
function bioforgePanel(g: CanvasRenderingContext2D, kind: number, b: string[], m0: HTMLCanvasElement, hex: HTMLCanvasElement): void {
  const F = (c: string, x: number, y: number, w: number, h: number) => bioforgeFill(g, c, x, y, w, h);
  F(b[0], 0, 0, 64, 32); F(b[3], 1, 1, 62, 2); F(b[4], 2, 1, 60, 1); F(b[2], 2, 3, 60, 26);
  F(b[1], 3, 22, 58, 7); F(b[0], 2, 29, 60, 2); F(b[3], 2, 4, 1, 24); F(b[1], 60, 3, 2, 26);
  for (const bx of [5, 56]) for (const by of [6, 24]) bioforgeBolt(g, bx, by, b[0], b[4], b[2]);
  if (kind === 0) {
    F(b[0], 10, 7, 44, 18); F(b[3], 10, 6, 44, 1);
    for (let u = 0; u < 3; u++) g.drawImage(hex, 0, 0, u === 2 ? 12 : 16, 14, 10 + u * 16, 8, u === 2 ? 12 : 16, 14);
    F(b[1], 10, 23, 44, 2);
  } else if (kind === 1) {
    F(b[0], 10, 5, 44, 22); g.drawImage(m0, 32, 18, 28, 24, 18, 4, 28, 24);
    for (const xx of [11, 49]) { F(b[3], xx, 8, 3, 16); bioforgeBolt(g, xx, 9, b[0], b[4], b[2]); }
  } else if (kind === 2) {
    F(b[0], 13, 7, 38, 18);
    for (let yy = 9; yy < 23; yy += 4) { F(b[3], 15, yy, 34, 1); F(b[1], 15, yy + 1, 34, 2); }
  } else if (kind === 3) {
    F(b[1], 31, 4, 1, 24); F(b[3], 32, 4, 1, 24); F(b[0], 24, 14, 5, 3); F(b[0], 35, 14, 5, 3);
  } else {
    F(b[0], 22, 8, 20, 14); F(b[2], 23, 9, 18, 12); F(b[3], 23, 9, 18, 1); F(b[3], 23, 9, 1, 12); F(b[1], 40, 9, 1, 12); F(b[1], 23, 20, 18, 1);
    F(b[0], 35, 13, 3, 4); F(b[4], 35, 13, 2, 1);
  }
}
let bioforgePanelSets: { lit: string[][]; deep: string[][] } | null = null;
function bioforgePanels(): { lit: string[][]; deep: string[][] } {
  if (bioforgePanelSets) return bioforgePanelSets;
  const build = (ramp: string[]) => {
    const m0 = bioforgeDecode(BIOFORGE_MATERIAL_MODULES[0], ramp), hex = bioforgeHexTile(ramp), out: string[][] = [];
    for (let kind = 0; kind < 5; kind++) {
      const c = makeCanvas(64, 32), g = c.getContext('2d')!;
      bioforgePanel(g, kind, ramp, m0, hex);
      const d = g.getImageData(0, 0, 64, 32).data, px: string[] = [];
      for (let i = 0; i < 64 * 32; i++) px.push('#' + ((1 << 24) | (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2]).toString(16).slice(1));
      out.push(px);
    }
    return out;
  };
  return bioforgePanelSets = { lit: build(BIOFORGE_BRONZE), deep: build(BIOFORGE_BRONZE_DEEP) };
}
const bioforgeKindCache = new Int8Array(32 * 128).fill(-1);
function bioforgePanelKind(panel: number, course: number): number {
  const memo = course < 32 && panel >= 0 && panel < 128, i = course * 128 + panel;
  if (memo && bioforgeKindCache[i] >= 0) return bioforgeKindCache[i];
  const r = hash2(panel, course + 40), k = r < 0.2 ? 0 : r < 0.34 ? 1 : r < 0.56 ? 2 : r < 0.8 ? 3 : 4;
  if (memo) bioforgeKindCache[i] = k;
  return k;
}
function bioforgeWall(X: number, Y: number, depth = 1): string {
  const sets = bioforgePanels(), course = Y >> 5, shifted = X + ((course & 1) << 5), kind = bioforgePanelKind(shifted >> 6, course);
  return (depth >= 3 ? sets.deep : sets.lit)[kind][((Y & 31) << 6) + (shifted & 63)];
}
// Walkable tops: a pale-gold tread edge over a moss-green strip (yellow-green lit lip, dark root shadow), then the plate.
function bioforgeTop(X: number, _Y: number, ly: number): string | null {
  const b = BIOFORGE_BRONZE, f = BIOFORGE_FRAME;
  return ly === 0 ? b[5] : ly === 1 ? b[4] : ly === 2 ? f[3] : ly === 3 ? f[0] : ly === 4 ? (X % 8 < 3 ? f[0] : f[2]) : ly === 5 ? f[1] : ly === 6 ? b[3] : ly === 7 ? b[0] : null;
}
// Alternate tiles (branches, planter shelves, ledges) are open green-steel girders: only the lit top chord lives in the tile; the
// braced web, rail and legs are built per span by bioforgeGirder() under the terrain (bioforgeFinishLevel).
function bioforgeAlt(_X: number, _Y: number, _lx: number, ly: number): string | null {
  const f = BIOFORGE_FRAME, b = BIOFORGE_BRONZE;
  return ly === 0 ? b[5] : ly === 1 ? b[4] : ly === 2 ? f[3] : ly < 5 ? f[2] : ly < 7 ? f[0] : null;
}
const bioforgeGirderCache: Record<number, HTMLCanvasElement> = {};
// One span: braced 32 px bays (4 px dark/2 px mid/1 px lit diagonals), a continuous lower rail, joints every 32 px and an end plate.
function bioforgeGirder(width: number): HTMLCanvasElement {
  if (bioforgeGirderCache[width]) return bioforgeGirderCache[width];
  const c = makeCanvas(width, 32), g = c.getContext('2d')!, f = BIOFORGE_FRAME, b = BIOFORGE_BRONZE;
  for (let x = 0; x < width; x += 32) {
    bioforgeLine(g, f[0], x + 1, 7, x + 28, 26, 4); bioforgeLine(g, f[0], x + 28, 7, x + 1, 26, 4);
    bioforgeLine(g, f[2], x + 2, 8, x + 28, 26, 2); bioforgeLine(g, f[2], x + 28, 8, x + 2, 26, 2);
    bioforgeLine(g, f[3], x + 2, 8, x + 28, 26); bioforgeLine(g, f[3], x + 28, 8, x + 2, 26);
  }
  bioforgeFill(g, f[0], 0, 0, width, 7); bioforgeFill(g, b[5], 0, 0, width, 1); bioforgeFill(g, b[4], 0, 1, width, 1);
  bioforgeFill(g, f[3], 0, 2, width, 1); bioforgeFill(g, f[2], 0, 3, width, 2);
  bioforgeFill(g, f[0], 0, 28, width, 4); bioforgeFill(g, f[2], 0, 28, width, 1); bioforgeFill(g, f[1], 0, 29, width, 2);
  for (let x = 0; x < width; x += 32) {
    bioforgeFill(g, f[0], x, 5, 4, 24); bioforgeFill(g, f[2], x + 1, 6, 2, 22);
    bioforgeBolt(g, x, 7, f[0], f[4], f[2]); bioforgeBolt(g, x, 24, f[0], f[4], f[2]);
  }
  bioforgeFill(g, f[0], width - 4, 5, 4, 24); bioforgeFill(g, f[2], width - 3, 6, 2, 22);
  return bioforgeGirderCache[width] = c;
}

// ---- Thorn beds (spike tile) ----
// A dark twisted vine bed with tapering copper thorns, pale-gold tips and gaps between them; tips stay inside the tile, so the thorns of
// neighbouring tiles never touch. Amber tips are the danger cue; the bed is dark enough to read as a hazard against green glass.
// Base x, base y, tip x, tip y, base width: three big thorns and two short ones between them.
const BIOFORGE_THORNS: [number, number, number, number, number][] = [[5, 13, 5, 7, 3], [11, 13, 11, 6, 3], [3, 12, 2, 2, 5], [13, 12, 14, 4, 5], [8, 12, 8, 0, 6]];
function bioforgeSpikes(p: Painter, down = false): void {
  const b = BIOFORGE_BRONZE, l = BIOFORGE_LEAF, Y = (y: number) => down ? 15 - y : y;
  // vine bed: two crossing strands over a dark mass
  for (let x = 0; x < 16; x++) {
    for (let y = 13; y < 16; y++) p.px(x, Y(y), y === 13 ? b[1] : b[0]);
    const y1 = 12 + Math.round(1.5 * Math.sin(x * 0.8)), y2 = 13 + Math.round(1.5 * Math.sin(x * 0.8 + 3.1));
    p.px(x, Y(y2), b[1]); p.px(x, Y(y2 + 1), b[0]);
    p.px(x, Y(y1 - 1), b[2]); p.px(x, Y(y1), b[1]); p.px(x, Y(y1 + 1), b[0]);
  }
  for (const [x, y] of [[1, 14], [11, 14]]) { p.px(x, Y(y), l[2]); p.px(x + 1, Y(y), l[1]); p.px(x + 1, Y(y - 1), l[3]); }
  // Thorns taper to a 1 px tip: lit amber left edge, rust body, shaded right edge, pale-gold tip over the last fifth of the length.
  for (const [bx, by, tx, ty, bw] of BIOFORGE_THORNS) {
    for (let y = by; y >= ty; y--) {
      const t = (by - y) / (by - ty), cx = bx + (tx - bx) * t, w = t > 0.8 ? 1 : Math.max(2, Math.round(bw * Math.pow(1 - t, 0.85))), x0 = Math.round(cx - (w - 1) / 2);
      for (let i = 0; i < w; i++) {
        const c = t > 0.8 ? (t > 0.93 ? b[5] : b[4]) : i === 0 ? b[3] : i === w - 1 && w >= 3 ? b[1] : b[2];
        p.px(x0 + i, Y(y), c);
      }
      if (w >= 3 && t < 0.8) p.px(x0 + w, Y(y), b[0]); // dark edge on the lit side's far flank
    }
  }
}

// ---- Sky, far and mid (512x224 strips wrap horizontally; modules crossing x = 512 are drawn twice) ----
function bioforgeStamp(g: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number): void {
  for (const shift of [-512, 0, 512]) g.drawImage(img, x + shift, y);
}
function bioforgeCloud(g: CanvasRenderingContext2D, x: number, y: number): void {
  const s = BIOFORGE_SKY;
  for (const [dx, dy, w, h] of [[0, 10, 72, 8], [8, 5, 48, 10], [19, 0, 30, 9], [43, 6, 39, 9]]) {
    for (const shift of [-512, 0, 512]) { bioforgeFill(g, s[2], x + dx + shift, y + dy, w, h); bioforgeFill(g, s[3], x + dx + 2 + shift, y + dy, Math.max(2, w - 5), 2); }
  }
}
// A far glasshouse dome: a half-ellipse silhouette on a low base wall, ribbed, rim-lit on its left half.
function bioforgeDome(g: CanvasRenderingContext2D, cx: number, base: number, rw: number, rh: number): void {
  const r = BIOFORGE_FAR;
  for (const shift of [-512, 0, 512]) {
    for (let x = -rw; x <= rw; x++) {
      const top = base - 6 - Math.round(rh * Math.sqrt(1 - (x / rw) ** 2)), X = cx + x + shift;
      bioforgeFill(g, r[1], X, top, 1, base - top);
      bioforgeFill(g, x < -rw * 0.5 ? r[2] : r[0], X, top, 1, 1);
      if (x % 8 === 0 && Math.abs(x) < rw) bioforgeFill(g, r[0], X, top + 1, 1, base - top - 1);
    }
    bioforgeFill(g, r[0], cx - rw - 2 + shift, base - 6, rw * 2 + 5, 6); bioforgeFill(g, r[2], cx - rw - 2 + shift, base - 6, rw * 2 + 5, 1);
    for (let x = -rw; x < rw; x += 8) bioforgeFill(g, r[1], cx + x + 1 + shift, base - 4, 5, 2);
  }
}
// A broadleaf tree: a trunk under a crown of overlapping lobes. Each lobe is a disc with a lit top-left crescent and a shaded
// bottom-right one, so the crown reads as a cluster of leaf masses; r is a 3-shade ramp (dark, base, light).
function bioforgeTree(g: CanvasRenderingContext2D, r: string[], cx: number, base: number, crown: number, trunk: number): void {
  const top = base - trunk, lobes: [number, number, number][] = [[-0.62, 0.22, 0.62], [0.64, 0.18, 0.66], [-0.28, -0.42, 0.62], [0.34, -0.5, 0.58], [0, -0.05, 0.78]];
  for (const shift of [-512, 0, 512]) {
    const X = cx + shift;
    bioforgeFill(g, r[0], X - 2, top - crown * 0.3, 5, trunk + crown * 0.3); bioforgeFill(g, r[1], X - 2, top - crown * 0.3, 1, trunk + crown * 0.3);
    bioforgeFill(g, r[0], X - 6, base - 3, 13, 3); bioforgeFill(g, r[1], X - 5, base - 3, 3, 1);
    const ccy = top - crown * 0.55, inC = (x: number, y: number, [dx, dy, rr]: [number, number, number]) => (x - (X + dx * crown)) ** 2 + (y - (ccy + dy * crown)) ** 2 <= (rr * crown) ** 2;
    for (const lobe of lobes) {
      const rad = lobe[2] * crown, x0 = Math.floor(X + lobe[0] * crown - rad), y0 = Math.floor(ccy + lobe[1] * crown - rad), n = Math.ceil(rad * 2) + 1;
      for (let y = y0; y <= y0 + n; y++) for (let x = x0; x <= x0 + n; x++) {
        if (!inC(x + 0.5, y + 0.5, lobe)) continue;
        bioforgeFill(g, !inC(x - 1.5, y - 1.5, lobe) ? r[2] : !inC(x + 2.5, y + 2.5, lobe) ? r[0] : r[1], x, y, 1, 1);
      }
    }
  }
}
function bioforgeFar(p: Painter): void {
  const g = p.g, far = BIOFORGE_FAR, mist = BIOFORGE_MIST;
  bioforgeCloud(g, -16, 22); bioforgeCloud(g, 176, 46); bioforgeCloud(g, 360, 18);
  // Back row: hazy trees in the mist ramp; then the ground and the glasshouse domes; then the front row in the far ramp.
  for (const [x, cr, th] of [[16, 20, 34], [92, 24, 40], [196, 22, 30], [262, 26, 44], [340, 20, 34], [452, 24, 38]]) bioforgeTree(g, mist, x, 164, cr, th);
  bioforgeFill(g, far[0], 0, 164, 512, 60);
  for (const [cx, rw, rh] of [[44, 28, 22], [152, 20, 15], [300, 36, 26], [424, 22, 17]]) bioforgeDome(g, cx, 170, rw, rh);
  for (const [x, cr, th] of [[-8, 26, 22], [64, 20, 14], [128, 28, 26], [228, 24, 18], [300, 22, 12], [388, 28, 24], [492, 24, 16]]) bioforgeTree(g, far, x, 168, cr, th);
  // Valley mist banked at the dome feet: a clean fog band whose top edge dithers between two shades of the mist ramp.
  bioforgeFill(g, mist[1], 0, 156, 512, 6); bioforgeFill(g, mist[2], 0, 162, 512, 4);
  for (let x = 0; x < 512; x += 2) { bioforgeFill(g, mist[1], x, 154, 1, 1); bioforgeFill(g, mist[1], x + 1, 155, 1, 1); }
}

// ---- Mid layer pieces: tanks, pylons, hedges and leaf curtains, all built from the MID ramps ----
// A nutrient tank: vertical cylinder shading (lit left, shaded right), seam rings every 12 rows, a domed cap and a base ring.
function bioforgeTank(g: CanvasRenderingContext2D, x: number, base: number, w: number, h: number): void {
  const m = BIOFORGE_MIDMACHINE, top = base - h;
  for (const shift of [-512, 0, 512]) {
    const X = x + shift;
    for (let i = 0; i < w; i++) bioforgeFill(g, i < 2 ? m[3] : i < w * 0.4 ? m[2] : i < w * 0.78 ? m[1] : m[0], X + i, top + 4, 1, h - 4);
    for (let i = 0; i < 4; i++) bioforgeFill(g, i === 0 ? m[1] : m[2], X + 2 + i, top + 3 - i, w - 4 - 2 * i, 1);
    bioforgeFill(g, m[3], X + 3, top + 3, 3, 1); bioforgeFill(g, m[0], X + w - 3, top + 3, 1, 1);
    for (let y = top + 14; y < base - 3; y += 12) { bioforgeFill(g, m[0], X, y, w, 1); bioforgeFill(g, m[2], X, y + 1, 2, 1); }
    bioforgeFill(g, m[0], X - 1, base - 4, w + 2, 4); bioforgeFill(g, m[1], X - 1, base - 4, w * 0.45, 1);
    bioforgeFill(g, m[1], X + (w >> 1) - 1, top - 5, 3, 5); bioforgeFill(g, m[3], X + (w >> 1) - 1, top - 5, 1, 5);
  }
}
// A lattice pylon: two braced legs, X cross-bracing every 20 rows and a capped head.
function bioforgePylon(g: CanvasRenderingContext2D, x: number, base: number, h: number): void {
  const m = BIOFORGE_MIDMACHINE, w = 20;
  for (const shift of [-512, 0, 512]) {
    const X = x + shift, top = base - h;
    for (let y = top + 6; y < base - 20; y += 20) {
      bioforgeLine(g, m[1], X + 3, y, X + w - 4, y + 20, 2); bioforgeLine(g, m[1], X + w - 4, y, X + 3, y + 20, 2);
      bioforgeLine(g, m[2], X + 3, y, X + w - 4, y + 20); bioforgeFill(g, m[0], X, y + 19, w, 2);
    }
    bioforgeFill(g, m[0], X, top + 6, 4, h - 6); bioforgeFill(g, m[2], X, top + 6, 1, h - 6); bioforgeFill(g, m[1], X + 1, top + 6, 2, h - 6);
    bioforgeFill(g, m[0], X + w - 4, top + 6, 4, h - 6); bioforgeFill(g, m[1], X + w - 4, top + 6, 1, h - 6);
    bioforgeFill(g, m[1], X - 3, top, w + 6, 5); bioforgeFill(g, m[3], X - 3, top, w + 6, 1); bioforgeFill(g, m[0], X - 3, top + 4, w + 6, 1);
  }
}
function bioforgeMid(p: Painter): void {
  const g = p.g, m = BIOFORGE_MID, mm = BIOFORGE_MIDMACHINE;
  // A clamped nutrient main ties the machinery together; it runs behind every piece.
  bioforgeFill(g, m[0], 0, 169, 512, 55); bioforgeFill(g, m[1], 0, 166, 512, 3);
  bioforgeFill(g, mm[0], 0, 130, 512, 5); bioforgeFill(g, mm[1], 0, 131, 512, 2); bioforgeFill(g, mm[2], 0, 131, 512, 1);
  for (let x = 6; x < 512; x += 48) { bioforgeFill(g, mm[0], x, 129, 4, 7); bioforgeFill(g, mm[2], x, 129, 1, 7); }
  bioforgePylon(g, 206, 166, 96); bioforgePylon(g, 372, 166, 74);
  bioforgeTank(g, 58, 166, 28, 54); bioforgeTank(g, 296, 166, 32, 62); bioforgeTank(g, 436, 166, 24, 44);
  // Giant climbing plants: a rooted trunk with leaf curtains hanging from it, and surface roots.
  for (const x of [128, 468]) {
    for (const shift of [-512, 0, 512]) {
      bioforgeFill(g, m[0], x + shift, 0, 9, 169); bioforgeFill(g, m[2], x + shift, 0, 1, 168); bioforgeFill(g, m[1], x + 1 + shift, 0, 3, 168);
      bioforgeLine(g, m[1], x + 3 + shift, 148, x - 8 + shift, 168, 3); bioforgeLine(g, m[1], x + 5 + shift, 154, x + 17 + shift, 169, 3);
    }
    for (const [dx, len, sd] of [[-14, 74, 1], [24, 52, 2], [4, 36, 3]]) { const a = bioforgeHangPlant(bioforgeMidRamps(), 'mid', len, 11, x + sd); bioforgeStamp(g, a.c, x + dx - a.ox, -a.oy); }
  }
  // A low hedge of leaf clumps along the ground line, so the layer is rooted and the machinery sits behind foliage.
  for (let x = 4, k = 0; x < 512; x += 22 + (k % 3) * 5, k++) { const a = bioforgeBushPlant(bioforgeMidRamps(), 'mid', 20 + (k % 4) * 4, k + 1); bioforgeStamp(g, a.c, x - a.ox, 172 - a.oy); }
}

// Boss shutter: the shared riveted blast-slat door in the stage's copper with an amber hazard band (SHUTTER_RAMPS lives in stage-art.ts).
SHUTTER_RAMPS.nature = {
  k: BIOFORGE_BRONZE[0], d: BIOFORGE_BRONZE[1], b: BIOFORGE_BRONZE[1], m: BIOFORGE_BRONZE[2], l: BIOFORGE_BRONZE[3], h: BIOFORGE_BRONZE[4], s: BIOFORGE_BRONZE[5],
  haz: BIOFORGE_BRONZE[4], hazD: BIOFORGE_BRONZE[1], lamp: BIOFORGE_BRONZE[4], lampH: BIOFORGE_BRONZE[5],
};
