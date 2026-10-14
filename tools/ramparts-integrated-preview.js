'use strict';
// Poses and identity checks only: all terrain/back-wall painters are production code.
let rrBaseline;
function rrSetBaseline(baseline) { rrBaseline = baseline; }
function rrSnapshot(L) {
  return { tiles: Array.from(L.t), w: L.w, h: L.h, start: L.start,
    spawns: L.spawns.map(({k, x, y}) => ({k, x, y})), checkpoints: L.checkpoints,
    door: L.door, bossRoomX: L.bossRoomX, bossRoomY: L.bossRoomY,
    definition: LEVEL_DATA.fortress1, fakeWalls: L.fakeWalls };
}
function rrLoad() {
  G.progress = defaultProgress(); G.progress.intro = true; G.lives = 3; startStage('fortress1');
  if (JSON.stringify(rrSnapshot(G.level)) !== JSON.stringify(rrBaseline)) throw Error('Map/metadata identity failed');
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
