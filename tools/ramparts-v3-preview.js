'use strict';
// Review-only painters. Loaded into a fresh isolated inspector iframe, never index.html.
const RR = RAMPARTS_REVIEW_DATA, RA = RR.ramps.armor, RB = RR.ramps.bronze, RW = RR.ramps.rear;
const rrOriginalTerrain = THEMES.fortress.terrain;
const rrOriginalRooms = paintRampartsBackWalls;
let rrBaseline, rrCandidate = false, rrAtlas, rrSwatchMode = false, rrTopDistance;
function rrSetBaseline(baseline) {
  rrBaseline = baseline; rrTopDistance = new Uint16Array(baseline.w * baseline.h);
  for (let x = 0; x < baseline.w; x++) for (let y = 0; y < baseline.h; y++) {
    if (!rrMass(x,y)) continue;
    rrTopDistance[y * baseline.w + x] = y === 0 ? 64 : !rrMass(x,y-1) ? 0 : Math.min(64,rrTopDistance[(y-1)*baseline.w+x]+16);
  }
}
function rrColor(cell, x, y) { return RR.palette[RR.cells[cell].rows[y][x]] || null; }
function rrAtlasCanvas() {
  if (!rrAtlas) rrAtlas = paint(128, 128, p => {
    for (let c = 0; c < 4; c++) for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
      const color = rrColor(c, x, y); if (color) p.px((c % 2) * 64 + x, (c >> 1) * 64 + y, color);
    }
  }, null);
  return rrAtlas;
}
function rrMass(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= rrBaseline.w || ty >= rrBaseline.h) return false;
  if (rampartsHiddenCells.some(([x, y, w, h]) => tx >= x && tx < x + w && ty >= y && ty < y + h)) return true;
  return rrBaseline.tiles[ty * rrBaseline.w + tx] === T_SOLID;
}
function rrMaterialPx(x, y, depth = 1) {
  const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
  const topDistance = rrSwatchMode ? y : rrTopDistance[ty * rrBaseline.w + tx] + y % 16;
  // Native cornice and corbels span the entire exposed run, with no panel-center insert.
  if (topDistance < 32) return rrColor(2,x % 64,topDistance);
  // Buttresses share one world-space column and continue through every connected stone course.
  const rib = (x + 48) % 96;
  const color = rib < 16 ? rrColor(1,24 + rib,y % 64) : rrColor(0,x % 64,y % 64);
  return depth >= 3 && color === RA[4] ? RA[3] : color;
}
function rrDeckPx(x, y, ly) {
  if (ly === 0) return RA[6];
  if (ly === 1) return RA[4];
  return null;
}
function rrGirderPx(x, y, lx, ly) {
  // Connected native 32x16 geometry, rather than squeezing a 32x32 generated brace.
  const q = x % 32;
  if (ly === 0) return RA[6];
  if (ly === 1) return RA[4];
  if (ly === 2 || ly === 13) return RB[2];
  if (ly === 3 || ly === 15) return RB[0];
  if (ly === 14) return RB[3];
  if (q < 4 || q > 27) return q === 0 || q === 28 ? RB[3] : RB[1];
  const dy = ly - 4, a = Math.abs(q - (4 + dy * 2)), b = Math.abs(q - (27 - dy * 2));
  if (Math.min(a, b) <= 2) return Math.min(a, b) < 1 ? RB[3] : RB[1];
  if (q >= 13 && q <= 18 && ly >= 7 && ly <= 11) return q === 13 || ly === 7 ? RB[3] : RB[1];
  return null;
}
function rrBackWalls(g, L) {
  const rear = makeCanvas(L.w * 16, L.h * 16), rg = rear.getContext('2d');
  const rect = (color, x, y, w, h) => { rg.fillStyle = color; rg.fillRect(x, y, w, h); };
  const rooms = [...RAMPARTS_ROOMS, [L.bossRoomX, L.bossRoomY + 32, 256, 144]];
  for (const [x0, y0, w, h] of rooms) {
    rg.save(); rg.beginPath(); rg.rect(x0, y0, w, h); rg.clip();
    for (let y = y0; y < y0 + h; y += 64) for (let x = x0; x < x0 + w; x += 64) {
      // The full native rear masonry module; no repeated vents/hatches on room walls.
      rg.drawImage(rrAtlasCanvas(),64,64,64,64,x,y,64,64);
    }
    for (let x = x0; x < x0 + w; x += 128) {
      rect(RW[0], x, y0, 10, h); rect(RW[2], x + 2, y0, 2, h);
      for (let y = y0 + 12; y < y0 + h; y += 32) { rect(RW[3], x + 1, y, 7, 2); rect(RW[1], x + 1, y + 2, 7, 3); }
    }
    rect(RW[0], x0, y0, w, 5); rect(RW[2], x0, y0 + 5, w, 2);
    rect(RW[0], x0, y0 + h - 5, w, 5); rg.restore();
  }
  g.save(); g.globalCompositeOperation = 'destination-over'; g.drawImage(rear, 0, 0); g.restore();
}
function rrSnapshot(L) {
  return { tiles: Array.from(L.t), w: L.w, h: L.h, start: L.start,
    spawns: L.spawns.map(({k, x, y}) => ({k, x, y})), checkpoints: L.checkpoints,
    door: L.door, bossRoomX: L.bossRoomX, bossRoomY: L.bossRoomY,
    definition: LEVEL_DATA.fortress1, fakeWalls: L.fakeWalls };
}
function rrLockTerrain(L) {
  // Production edge shading multiplies colors; lock wall/alternate pixels back to named ramps.
  const g = L.canvas.getContext('2d'), img = g.getImageData(0, 0, L.canvas.width, L.canvas.height);
  const colors = [...RA, ...RB].map(c => [c, ...c.slice(1).match(/../g).map(v => parseInt(v, 16))]);
  const cache = new Map();
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const tile = L.t[Math.floor(y / 16) * L.w + Math.floor(x / 16)];
    if (tile !== T_SOLID && tile !== T_ALT && !rampartsHiddenCells.some(([hx,hy,hw,hh]) => x >= hx*16 && x < (hx+hw)*16 && y >= hy*16 && y < (hy+hh)*16)) continue;
    const i = (y * img.width + x) * 4, p = img.data; if (!p[i + 3]) continue;
    const key = (p[i] << 16) | (p[i + 1] << 8) | p[i + 2]; let color = cache.get(key);
    if (!color) {
      color = colors.reduce((best, c) => {
        const d = (c[1]-p[i])**2+(c[2]-p[i+1])**2+(c[3]-p[i+2])**2;
        return d < best.d ? {c, d} : best;
      }, {d: Infinity}).c; cache.set(key, color);
    }
    p[i] = color[1]; p[i+1] = color[2]; p[i+2] = color[3];
  }
  g.putImageData(img, 0, 0);
}
function rrLoad(candidate) {
  rrCandidate = candidate;
  const terrain = candidate ? {wall: rrMaterialPx, top: rrDeckPx, alt: rrGirderPx, openAlt: true} : rrOriginalTerrain;
  THEMES.fortress.terrain = terrain;
  paintRampartsBackWalls = candidate ? rrBackWalls : rrOriginalRooms;
  G.progress = defaultProgress(); G.progress.intro = true; G.lives = 3; startStage('fortress1');
  const snapshot = rrSnapshot(G.level);
  if (JSON.stringify(snapshot) !== JSON.stringify(rrBaseline)) throw Error('Map/metadata identity failed');
  if (candidate) rrLockTerrain(G.level);
  G.phase = 'play'; G.player.state = 'normal'; G.player.t = 0; G.player.inv = 0; G.shake = G.flash = 0;
}
function rrPose(view) {
  const [name, x, y, feetX, feetY, age] = view, L = G.level, P = G.player;
  G.ents = []; G.pshots = []; G.eshots = []; G.fx = []; G.boss = null;
  L.playAge = age || 110; G.t = L.playAge;
  for (const m of L.gimmicks) m.state = worldGimmickState(m, L.playAge);
  P.x = feetX - P.w / 2; P.y = feetY - P.h; P.face = 1; P.onGround = true; P.vx = P.vy = 0;
  for (const s of L.spawns) if (s.x >= x + 95 && s.x <= x + 250 && s.y >= y && s.y <= y + 220 && s.k !== 'B') {
    const e = spawnEntity(s); if (e) G.ents.push(e);
  }
  if (name === 'Warden arena') { G.boss = new Warden(L.bossRoomX + 182); G.boss.y = 176 - G.boss.h; }
  G.camx = clamp(x, 0, L.w * 16 - W); G.camy = clamp(y, 0, L.h * 16 - H);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); drawWorld(); drawHUD();
  return buf;
}
function rrTerrainSwatch() {
  rrSwatchMode = true;
  const swatch = paint(192, 128, p => {
    for (let y = 0; y < 96; y++) for (let x = 0; x < 192; x++) {
      const c = y < 2 ? rrDeckPx(x,y,y) : y >= 64 && y < 80 ? rrGirderPx(x,y,x%16,y-64) :
        y >= 80 ? rrColor(0,x%64,y%64) : rrMaterialPx(x,y);
      if (c) p.px(x,y,c);
    }
    for(let x=0;x<192;x+=64) p.g.drawImage(rrAtlasCanvas(),64,64,64,32,x,96,64,32);
  }, null);
  rrSwatchMode = false;
  return swatch;
}
function rrRepeatSwatch(withButtresses = false) {
  rrSwatchMode = true;
  const swatch = paint(192, 224, p => {
    for (let y = 0; y < 224; y++) for (let x = 0; x < 192; x++) {
      const c = y < 2 ? rrDeckPx(x,y,y) : withButtresses ? rrMaterialPx(x,y) :
        y < 32 ? rrColor(2,x%64,y) : rrColor(0,x%64,(y-32)%64);
      p.px(x,y,c);
    }
  }, null);
  rrSwatchMode = false;
  return swatch;
}

