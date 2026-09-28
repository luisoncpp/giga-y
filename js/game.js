'use strict';
// ---------- Game states, HUD, stage flow, main loop ----------
const STAGES = [
  { key: 'mantis', stage: 'fire', name: 'CINDER MANTIS' },
  { key: 'tortoise', stage: 'ice', name: 'GLACIER TORTOISE' },
  { key: 'serpent', stage: 'elec', name: 'VOLT SERPENT' },
  { key: 'zenith', stage: 'final', name: 'ZENITH CITADEL' },
];
const STORY = [
  'YEAR 2247.', '', 'THE ORBITAL AI ZENITH HAS SEIZED', "CONTROL OF THE CITY'S ROBOTS.", '',
  'THREE OF ITS GENERALS GUARD THE', 'ROAD TO THE CITADEL.', '', 'ONE ANDROID STILL STANDS FREE.', '', "NOVA... IT'S UP TO YOU.",
];
const ENDING = [
  "ZENITH'S CORE FALLS SILENT.", '', "ACROSS THE CITY, THE ROBOTS", 'WAKE UP FREE AT LAST.', '', 'NOVA WATCHES THE SUNRISE', 'FROM THE HIGHWAY RUINS...', '',
  '...AND WONDERS WHAT COMES NEXT.', '', '', '', 'NOVA VANGUARD', '', 'ALL GRAPHICS, MUSIC AND SOUND', 'GENERATED PROCEDURALLY', '', '', 'THANKS FOR PLAYING!', '', '', '', 'THE END',
];
const allBeaten = () => G.progress.mantis && G.progress.tortoise && G.progress.serpent;
const bossSprite = k => ({ goliath: () => goliathSprites().idle, mantis: () => mantisSprites().idle, tortoise: () => tortoiseSprites().idle, serpent: () => serpentSprites().open, zenith: () => zenithSprites().idle })[k]();

// ---------- helpers ----------
function textTo(g, str, x, y, col) {
  const a = fontAtlas(col);
  for (let i = 0; i < str.length; i++) { const gi = GLYPH_IDX[str[i]]; if (gi !== undefined) g.drawImage(a, gi * 6, 0, 5, 7, x + i * 6, y, 5, 7); }
}
function bigText(str, scale, bands) {
  const w = textWidth(str) * scale, h = 7 * scale;
  const c = makeCanvas(w + 4, h + 4), g = c.getContext('2d');
  const tmp = makeCanvas(textWidth(str), 7);
  textTo(tmp.getContext('2d'), str, 0, 0, '#ffffff');
  g.drawImage(tmp, 0, 0, tmp.width, 7, 2, 2, w, h);
  g.globalCompositeOperation = 'source-atop';
  bandFill(g, bands, 2, h + 2, w + 4);
  g.globalCompositeOperation = 'source-over';
  outline(c, '#200a30'); return c;
}
function drawScaled(s, x, y, k, flip, flash) {
  let img = flip ? s.f : s.c;
  if (flash) { const key = flash + (flip ? 'f' : 'n'); if (!s.sil[key]) s.sil[key] = silhouette(img, flash); img = s.sil[key]; }
  const ax = flip ? s.w - s.ax : s.ax;
  ctx.drawImage(img, Math.round(x - ax * k), Math.round(y - s.ay * k), s.w * k, s.h * k);
}
function panel(x, y, w, h) {
  ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#1a1438'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#5a4ca0'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y, 1, h);
  ctx.fillStyle = '#0c0820'; ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 1, y, 1, h);
}
const STARS = Array.from({ length: 70 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(0.2, 1.4) }));
function starfield(speed = 1, col = '#8078c0') {
  ctx.fillStyle = '#06040e'; ctx.fillRect(0, 0, W, H);
  for (const s of STARS) {
    const x = ((s.x - G.t * s.s * speed) % W + W) % W;
    ctx.fillStyle = s.s > 1 ? '#ffffff' : col; ctx.fillRect(Math.round(x), Math.round(s.y), s.s > 1 ? 2 : 1, 1);
  }
}
function drawBar(x, y, val, max, c1, c2, icon) {
  const h = max * 2 + 2;
  ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, 10, h + 2);
  ctx.fillStyle = '#2a2a40'; ctx.fillRect(x, y, 8, h);
  for (let i = 0; i < max; i++) {
    const yy = y + h - 3 - i * 2;
    ctx.fillStyle = i < val ? c1 : '#141420'; ctx.fillRect(x + 1, yy, 6, 1);
    ctx.fillStyle = i < val ? c2 : '#141420'; ctx.fillRect(x + 2, yy + 1, 4, 1);
  }
  ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y + h + 1, 12, 12);
  ctx.fillStyle = '#4a4a6a'; ctx.fillRect(x - 1, y + h + 2, 10, 10);
  if (icon) drawSpr(icon, x + 4, y + h + 7);
}

// ---------- title logo ----------
let LOGO1, LOGO2;
function buildLogo() {
  LOGO1 = bigText('NOVA', 5, ['#ffffff', '#c8fff0', '#70f0d0', '#30c8a8', '#18a088', '#0c7060', '#084840']);
  LOGO2 = bigText('VANGUARD', 2, ['#fff8c0', '#ffd060', '#ff9030', '#e05818']);
}

// ---------- flow ----------
function goTitle() { G.state = 'title'; G.st = 0; G.titleSel = 0; if (AudioSys.ac) Music.play('title'); }
function goSelect() { G.state = 'select'; G.st = 0; Music.play('select'); if (G.selCur === undefined) G.selCur = 0; }
function goStageIntro(id) { G.state = 'stageintro'; G.st = 0; G.nextStage = id; Music.stop(); SFX('start'); }
function startStage(id) {
  G.stageId = id; G.level = loadLevel(id); G.checkpoint = null;
  G.energy = [28, 28, 28, 28];
  G.state = 'play';
  spawnPlayer(true);
}
function spawnPlayer(fresh) {
  const L = G.level;
  L.door = L.door && Object.assign(L.door, { h: 48, state: 'closed' });
  if (L.door) setDoorTiles(T_DOOR);
  G.ents = []; G.pshots = []; G.eshots = []; G.fx = []; G.boss = null; G.bossDefeated = false; G.healQueue = 0;
  resetSpawns();
  const sp = G.checkpoint || L.start;
  G.player = new Player(sp.x, sp.y);
  const prevW = G.player.weapon;
  G.camx = clamp(Math.round(sp.x - W / 2), 0, camMaxX());
  G.camy = 0; G.phase = 'ready'; G.pt = 0; G.doorStage = 0;
  G.player.beamY = -40;
  Charge.stop();
  Music.play(L.def.music);
}
function camMaxX() {
  const L = G.level;
  if (L.door && G.doorStage < 1) return L.door.col * 16 + 16 - W;
  return L.w * 16 - W;
}
function finishStage() {
  const id = G.stageId;
  Charge.stop();
  if (id === 'intro') { G.progress.intro = true; saveGame(); goSelect(); return; }
  if (id === 'final') { G.progress.final = true; saveGame(); G.state = 'ending'; G.st = 0; Music.play('ending'); return; }
  const boss = LEVEL_DATA[id].boss;
  G.progress[boss] = true; saveGame();
  G.state = 'weaponget'; G.st = 0; G.wg = WPN.findIndex(w => w.boss === boss); Music.play('weapon');
}

// ---------- weather / ambience ----------
const WX = Array.from({ length: 48 }, () => ({ x: rnd(0, W), y: rnd(0, H), s: rnd(0.4, 1.4), p: rnd(0, 6.28) }));
function drawWeather() {
  const th = G.level.theme;
  for (const p of WX) {
    let x, y;
    if (th === 'ice') {
      y = (p.y + G.t * p.s * 0.6) % H; x = ((p.x - G.camx * p.s * 0.6 + Math.sin(G.t * 0.02 + p.p) * 8) % W + W) % W;
      ctx.fillStyle = p.s > 1 ? '#ffffff' : '#c8dcf0'; ctx.fillRect(Math.round(x), Math.round(y), p.s > 1 ? 2 : 1, p.s > 1 ? 2 : 1);
    } else if (th === 'fire') {
      y = ((p.y - G.t * p.s * 0.5) % H + H) % H; x = ((p.x - G.camx * p.s * 0.5 + Math.sin(G.t * 0.03 + p.p) * 6) % W + W) % W;
      ctx.fillStyle = (G.t + p.p * 10) % 20 < 10 ? '#ffa030' : '#ff5010'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    } else if (th === 'elec') {
      y = (p.y + G.t * p.s * 4) % H; x = ((p.x - G.camx * p.s * 0.5 - G.t * 0.8) % W + W) % W;
      ctx.fillStyle = '#4a5a80'; ctx.fillRect(Math.round(x), Math.round(y), 1, 4);
    } else if (th === 'fortress') {
      y = ((p.y - G.t * p.s * 0.2) % H + H) % H; x = ((p.x - G.camx * p.s * 0.3) % W + W) % W;
      if ((G.t >> 3) % 4 !== (p.p | 0) % 4) { ctx.fillStyle = '#7050c0'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    }
  }
}

// ---------- PLAY ----------
function updatePlay() {
  const P = G.player, L = G.level;
  G.pt++;
  if (G.flash > 0) G.flash--;
  if (G.shake > 0) G.shake--;
  if (btnp('start') && (G.phase === 'play' || G.phase === 'boss') && P.state !== 'dead') { G.state = 'pause'; G.pauseSel = 0; SFX('pause'); Charge.stop(); return; }
  if (G.phase === 'ready') {
    if (G.pt > 80) { G.phase = 'play'; }
    return;
  }
  doorUpdate();
  if (G.phase === 'play') updateSpawns();
  for (const e of G.ents) if (e.platform && !e.dead) e.update();
  for (const e of G.ents) if (!e.platform && !e.dead) e.update();
  P.update();
  updatePlayerShots();
  for (const s of G.eshots) s.update();
  for (const f of G.fx) f.update();

  // collisions
  if (P.state === 'normal' || P.state === 'hurt' || P.state === 'frozen') {
    const hb = { x: P.x + 2, y: P.y + 3, w: P.w - 4, h: P.h - 3 };
    for (const e of G.ents) {
      if (e.dead) continue;
      if (e.item && overlap(P, e)) { e.collect(P); continue; }
      if (e.enemy && !(e.boss && e.state !== 'fight') && overlap(hb, e)) P.damage(e.dmg, cx(e));
    }
    for (const s of G.eshots) if (!s.dead && overlap(hb, s)) { P.damage(s.dmg, cx(s)); if (!s.big && !s.pierce) s.dead = true; }
  }
  G.ents = G.ents.filter(e => !e.dead);
  G.eshots = G.eshots.filter(s => !s.dead);
  G.fx = G.fx.filter(f => !f.dead);

  // healing
  if (G.healQueue > 0 && G.t % 3 === 0) {
    if (P.hp < P.maxhp) { P.hp++; SFX('hp'); G.healQueue--; } else G.healQueue = 0;
  }
  // checkpoints
  for (const cp of L.checkpoints) if (!cp.on && cx(P) >= cp.x) { cp.on = true; G.checkpoint = cp; SFX('pickup'); }

  // phases
  const d = L.door;
  if (G.phase === 'play') {
    G.camx = Math.round(clamp(cx(P) - W / 2, 0, camMaxX()));
    if (d && d.state === 'closed' && P.state === 'normal' && P.x + P.w >= d.col * 16 - 1 && P.y + P.h > d.top * 16 && P.onGround) {
      G.phase = 'door'; d.state = 'opening'; SFX('door'); P.state = 'frozen'; P.stopCharge(); P.vx = 0;
      G.checkpoint = { x: d.col * 16 - 40, y: 176 };
      for (const s of G.pshots) s.dead = true;
    }
  } else if (G.phase === 'door') {
    if (G.doorStage === 0 && d.state === 'open') { G.doorStage = 1; P.state = 'auto'; }
    if (G.doorStage >= 1) G.camx = Math.round(approach(G.camx, L.bossRoomX, 2.5));
    if (G.doorStage === 1 && P.x > d.col * 16 + 22) { P.state = 'frozen'; P.vx = 0; d.state = 'closing'; setDoorTiles(T_DOOR); SFX('door'); G.doorStage = 2; }
    if (G.doorStage === 2 && d.state === 'closed' && G.camx === L.bossRoomX) {
      for (const e of G.ents) if (!e.boss) e.dead = true;
      const sp = L.spawns.find(s => s.k === 'B');
      G.boss = new BOSS_TYPES[L.def.boss](sp ? sp.x : L.bossRoomX + 180);
      G.ents.push(G.boss);
      if (G.boss.segs) G.ents.push(...G.boss.segs);
      G.phase = 'bossintro';
      Music.play(L.id === 'final' ? 'finalboss' : 'boss');
    }
  } else if (G.phase === 'bossintro') {
    const B = G.boss;
    if (B.state === 'ready') {
      if (G.t % 2 === 0) { B.hp++; SFX('bosshp'); }
      if (B.hp >= B.maxhp) { B.hp = B.maxhp; B.start(); P.state = 'normal'; G.phase = 'boss'; }
    }
  } else if (G.phase === 'boss') {
    if (G.bossDefeated) { G.phase = 'victory'; G.vt = 0; P.stopCharge(); for (const s of G.pshots) s.dead = true; }
  } else if (G.phase === 'victory') {
    G.vt++;
    if (G.vt === 60) { Music.play('clear'); if (P.state === 'normal' || P.state === 'hurt') { P.state = 'frozen'; P.inv = 0; } }
    if (G.vt === 260) { P.state = 'warpout'; P.stT = 0; P.beamY = P.y + P.h; SFX('warpout'); }
    if (G.vt === 330) finishStage();
  }
  // death
  if (P.state === 'dead' && P.deadT === 170) {
    G.lives--;
    if (G.lives < 0) { G.state = 'gameover'; G.st = 0; G.goSel = 0; Music.play('gameover'); }
    else spawnPlayer(false);
  }
}

function drawWorld() {
  const P = G.player, L = G.level;
  const sx = G.shake > 0 ? rndi(-2, 2) : 0, sy = G.shake > 0 ? rndi(-1, 1) : 0;

  drawBackground();
  if (L.theme === 'elec' && (G.t % 317 < 5 || (G.t % 317 > 9 && G.t % 317 < 12))) { ctx.fillStyle = 'rgba(200,220,255,0.35)'; ctx.fillRect(0, 0, W, H); }
  ctx.save(); ctx.translate(sx, sy);
  drawLevelTiles();
  for (const cp of L.checkpoints) drawW(SPR.checkpoint[cp.on ? 1 : 0], cp.x, cp.y);
  for (const e of G.ents) if (e.platform) e.draw();
  for (const e of G.ents) if (!e.platform && !e.boss) e.draw();
  if (G.boss && !G.boss.dead) G.boss.draw();
  P.draw();
  for (const s of G.pshots) s.draw();
  for (const s of G.eshots) s.draw();
  for (const f of G.fx) f.draw();
  ctx.restore();
  drawWeather();
}
function drawHUD() {
  const P = G.player;
  drawBar(8, 20, P.hp, P.maxhp, '#fff4b0', '#e8a020', SPR.lifeIcon);
  text('' + Math.max(0, G.lives), 16, 90, '#ffffff');
  if (P.weapon > 0) drawBar(21, 20, G.energy[P.weapon], 28, HERO_PALS[P.weapon][1], HERO_PALS[P.weapon][0], SPR.wicon[P.weapon]);
  const B = G.boss;
  if (B && (G.phase === 'bossintro' || G.phase === 'boss' || G.phase === 'victory')) {
    drawBar(W - 18, 20, B.hp, B.maxhp, '#ffb0c0', '#e03050', null);
    ctx.fillStyle = '#e03050'; ctx.fillRect(W - 17, 84, 6, 6); ctx.fillStyle = '#000'; ctx.fillRect(W - 16, 86, 1, 1); ctx.fillRect(W - 13, 86, 1, 1);
  }
}
function drawPlay() {
  drawWorld();
  drawHUD();
  if (G.phase === 'ready' && (G.pt >> 3) & 1) text('READY', W / 2, H / 2 - 12, '#ffffff', 'center');
  if (G.phase === 'ready' && G.pt < 50) text(G.level.def.name, W / 2, 60, '#ffe070', 'center');
  if (G.phase === 'bossintro' && G.boss && G.boss.state !== 'enter') text(G.boss.name, W / 2, 48, '#ffffff', 'center');
  if (G.phase === 'victory' && G.vt > 60 && G.vt < 260) text(G.stageId === 'final' ? 'ZENITH DEFEATED' : 'MISSION COMPLETE', W / 2, 70, '#ffe070', 'center');
  if (G.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(0, 0, W, H); }
}

// ---------- PAUSE ----------
function pauseItems() {
  const it = [];
  for (let i = 0; i < 4; i++) if (hasWeapon(i)) it.push({ w: i });
  if (G.progress.intro && G.stageId !== 'intro') it.push({ exit: true });
  return it;
}
function updatePause() {
  const it = pauseItems();
  if (btnp('down')) { G.pauseSel = (G.pauseSel + 1) % it.length; SFX('move'); }
  if (btnp('up')) { G.pauseSel = (G.pauseSel - 1 + it.length) % it.length; SFX('move'); }
  if (btnp('start') || btnp('jump') || btnp('shoot')) {
    const s = it[G.pauseSel];
    if (s.exit) { Charge.stop(); goSelect(); return; }
    G.player.setWeapon(s.w); G.state = 'play'; SFX('select');
  }
}
function drawPause() {
  drawWorld(); drawHUD();
  const it = pauseItems();
  panel(44, 30, 168, 30 + it.length * 20);
  text('WEAPONS', 128, 38, '#ffe070', 'center');
  it.forEach((s, i) => {
    const y = 54 + i * 20, sel = i === G.pauseSel;
    if (sel && (G.t >> 3) & 1) text('>', 52, y, '#ffffff');
    if (s.exit) { text('EXIT STAGE', 76, y, sel ? '#ffffff' : '#9890c0'); return; }
    drawSpr(SPR.wicon[s.w], 66, y + 3);
    text(WPN[s.w].name, 76, y, sel ? '#ffffff' : '#9890c0');
    if (s.w > 0) for (let k = 0; k < 28; k++) { ctx.fillStyle = k < G.energy[s.w] ? HERO_PALS[s.w][1] : '#2a2a40'; ctx.fillRect(76 + k * 4, y + 9, 3, 3); }
  });
  text('LIVES ' + G.lives, 128, 44 + it.length * 20 + 8, '#9890c0', 'center');
}

// ---------- TITLE / STORY ----------
function updateTitle() {
  G.st++;
  if (!G.audioReady) {
    if (anyKeyHit && G.st > 10) { AudioSys.init(); G.audioReady = true; Music.play('title'); SFX('start'); G.st = 0; }
    return;
  }
  const opts = hasSave() ? 2 : 1;
  if (btnp('up') || btnp('down')) { G.titleSel = (G.titleSel + 1) % opts; SFX('move'); }
  if (G.st > 20 && (btnp('start') || btnp('jump'))) {
    SFX('select');
    G.lives = 2;
    if (G.titleSel === 1) { loadGame(); if (G.progress.intro) goSelect(); else goStageIntro('intro'); }
    else { G.progress = { intro: false, mantis: false, tortoise: false, serpent: false }; G.state = 'story'; G.st = 0; }
  }
}
function drawTitle() {
  starfield(0.5);
  const th = buildTheme('city');
  ctx.drawImage(th.midC, -((G.t * 0.3) % 512), 0); ctx.drawImage(th.midC, 512 - ((G.t * 0.3) % 512), 0);
  ctx.fillStyle = '#0c0818'; ctx.fillRect(0, 196, W, 28);
  const bob = Math.round(Math.sin(G.t * 0.05) * 2);
  ctx.drawImage(LOGO1, 128 - (LOGO1.width >> 1), 26 + bob);
  ctx.drawImage(LOGO2, 128 - (LOGO2.width >> 1), 70 + bob);
  drawScaled(SPR.hero[0][(G.t % 200) < 8 ? 'blink' : 'idle'], 128, 170, 2);
  if (!G.audioReady) { if ((G.st >> 4) & 1) text('PRESS ANY KEY', 128, 180, '#ffffff', 'center'); }
  else {
    const opts = hasSave() ? ['NEW GAME', 'CONTINUE'] : ['PRESS START'];
    opts.forEach((o, i) => text((i === G.titleSel && opts.length > 1 ? '> ' : '') + o, 128, 176 + i * 11, i === G.titleSel ? '#ffffff' : '#8078a8', 'center'));
  }
  text('ARROWS MOVE  Z JUMP  X SHOOT  C DASH', 128, 204, '#6a6090', 'center', null);
  text('Q/E WEAPON  ENTER PAUSE  M MUTE  F FULL', 128, 213, '#6a6090', 'center', null);
}
function updateStory() {
  G.st++;
  if (btnp('start') || btnp('jump') || G.st > 60 * 12) goStageIntro('intro');
}
function drawStory() {
  starfield(0.3);
  const n = Math.min(STORY.length, Math.floor(G.st / 30));
  for (let i = 0; i < n; i++) text(STORY[i], 128, 40 + i * 12, i === STORY.length - 1 ? '#ffe070' : '#d8d0ff', 'center');
  if ((G.st >> 4) & 1) text('PRESS START', 128, 200, '#8078a8', 'center');
}

// ---------- STAGE SELECT ----------
const SEL_POS = [[44, 28], [128, 28], [212, 28], [128, 110]];
function updateSelect() {
  G.st++;
  let c = G.selCur;
  if (btnp('left') && c < 3) c = (c + 2) % 3;
  if (btnp('right') && c < 3) c = (c + 1) % 3;
  if (btnp('down') && c < 3 && allBeaten()) c = 3;
  if (btnp('up') && c === 3) c = 1;
  if (c !== G.selCur) { G.selCur = c; SFX('move'); }
  if (G.st > 15 && (btnp('start') || btnp('jump') || btnp('shoot'))) {
    if (c === 3 && !allBeaten()) { SFX('ting'); return; }
    goStageIntro(STAGES[c].stage);
  }
}
function drawPortrait(i, x, y) {
  const s = STAGES[i], beaten = G.progress[s.key], locked = i === 3 && !allBeaten(), sel = G.selCur === i;
  const fx = x - 26, fy = y;
  ctx.fillStyle = sel && (G.t >> 3) & 1 ? '#ffe070' : '#000'; ctx.fillRect(fx - 3, fy - 3, 58, 58);
  panel(fx, fy, 52, 52);
  ctx.fillStyle = ['#401010', '#102040', '#202810', '#200830'][i]; ctx.fillRect(fx + 2, fy + 2, 48, 48);
  ctx.save(); ctx.beginPath(); ctx.rect(fx + 2, fy + 2, 48, 48); ctx.clip();
  const spr = bossSprite(s.key);
  if (locked) { drawSpr(spr, x, fy + 50, true, '#000000'); text('?', x, fy + 22, '#ffffff', 'center'); }
  else drawSpr(spr, x, fy + (s.key === 'serpent' ? 30 : 50), true, beaten ? '#505068' : null);
  ctx.restore();
  if (beaten && !locked) text('CLEAR', x, fy + 22, '#ffe070', 'center');
  const words = s.name.split(' ');
  words.forEach((w, k) => text(w, x, fy + 58 + k * 9, sel ? '#ffffff' : '#9890c0', 'center'));
}
function drawSelect() {
  ctx.fillStyle = '#0a0818'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#141034';
  for (let y = -16; y < H; y += 16) for (let x = -16; x < W; x += 16) if (((x + y) >> 4) & 1) ctx.fillRect(x + (G.t >> 1) % 32 - 16, y + (G.t >> 2) % 16, 16, 16);
  text('STAGE SELECT', 128, 10, '#ffe070', 'center');
  for (let i = 0; i < 3; i++) drawPortrait(i, SEL_POS[i][0], SEL_POS[i][1]);
  drawPortrait(3, SEL_POS[3][0], SEL_POS[3][1]);
  if (!allBeaten()) text('DEFEAT ALL 3 TO UNLOCK', 128, 192, '#6a6090', 'center');
  drawSpr(SPR.lifeIcon, 16, 218); text('X' + G.lives, 26, 210, '#ffffff');
}

// ---------- STAGE INTRO (boss reveal) ----------
function updateStageIntro() {
  G.st++;
  if (G.st > 190 || (G.st > 30 && btnp('start'))) startStage(G.nextStage);
}
function drawStageIntro() {
  const id = G.nextStage, def = LEVEL_DATA[id];
  ctx.fillStyle = '#04030a'; ctx.fillRect(0, 0, W, H);
  const bandY = 66;
  ctx.fillStyle = '#1a1438'; ctx.fillRect(0, bandY, W, 92);
  ctx.fillStyle = '#3a2c78';
  for (let i = 0; i < 12; i++) { const x = ((i * 53 - G.st * 6) % (W + 60) + W + 60) % (W + 60) - 30; ctx.fillRect(x, bandY + 6 + (i * 29) % 80, 24, 1); }
  ctx.fillStyle = '#5a4ca0'; ctx.fillRect(0, bandY, W, 1); ctx.fillRect(0, bandY + 91, W, 1);
  const bk = def.boss === 'goliath' ? null : def.boss;
  if (bk) {
    const tx = 80, x = G.st < 40 ? lerp(W + 40, tx, G.st / 40) : tx;
    drawScaled(bossSprite(bk), x, bandY + 86 - (bk === 'serpent' ? 24 : 0), 2, true);
    const nm = BOSS_TYPES[bk] ? { mantis: 'CINDER MANTIS', tortoise: 'GLACIER TORTOISE', serpent: 'VOLT SERPENT', zenith: 'OVERLORD ZENITH' }[bk] : '';
    const shown = nm.slice(0, Math.max(0, Math.floor((G.st - 45) / 3)));
    const parts = shown.split(' ');
    parts.forEach((p, i) => text(p, 150, bandY + 30 + i * 12, '#ffffff'));
  } else {
    drawScaled(SPR.hero[0].idle, 70, bandY + 84, 2);
    if (G.st > 40) text('MISSION START', 150, bandY + 36, '#ffffff');
  }
  if (G.st > 90) text(def.name, 128, bandY + 110, '#ffe070', 'center');
}

// ---------- WEAPON GET ----------
function updateWeaponGet() { G.st++; if (G.st > 90 && (btnp('start') || btnp('jump'))) goSelect(); }
function drawWeaponGet() {
  starfield(1.5, '#5a50a0');
  const w = G.wg, S = SPR.hero[(G.st >> 3) % 6 < 3 && G.st < 90 ? 0 : w];
  text('WEAPON ACQUIRED', 128, 30, '#ffe070', 'center');
  drawScaled(S[G.st > 90 && (G.st % 40) < 16 ? 'idleS' : 'idle'], 80, 150, 3);
  if (G.st > 90 && G.st % 40 === 1) {
    SFX(['shoot', 'fire', 'ice', 'spark'][w]);
  }
  if (G.st > 90 && G.st % 40 < 20) {
    const sx = 80 + 36 + (G.st % 40) * 5, spr = [SPR.pellet, SPR.fireball[0], SPR.iceOrb, SPR.spark[(G.st >> 2) & 1]][w];
    drawScaled(spr, sx, 108, 2);
  }
  if (G.st > 40) {
    text(WPN[w].name, 176, 90, '#ffffff', 'center');
    drawScaled(SPR.wicon[w], 176, 122, 2);
  }
  if (G.st > 90) {
    text('Q/E OR L/R TO SWITCH', 128, 178, '#9890c0', 'center');
    if ((G.st >> 4) & 1) text('PRESS START', 128, 196, '#ffffff', 'center');
  }
}

// ---------- GAME OVER ----------
function updateGameOver() {
  G.st++;
  if (G.st < 40) return;
  if (btnp('up') || btnp('down')) { G.goSel ^= 1; SFX('move'); }
  if (btnp('start') || btnp('jump')) {
    SFX('select'); G.lives = 2;
    if (G.goSel === 0) goStageIntro(G.stageId);
    else if (G.progress.intro) goSelect(); else goTitle();
  }
}
function drawGameOver() {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  text('GAME OVER', 128, 80, '#ff4060', 'center');
  if (G.st >= 40) ['CONTINUE', G.progress.intro ? 'STAGE SELECT' : 'TITLE'].forEach((o, i) =>
    text((G.goSel === i ? '> ' : '') + o, 128, 120 + i * 14, G.goSel === i ? '#ffffff' : '#8078a8', 'center'));
}

// ---------- ENDING ----------
function updateEnding() { G.st++; if (G.st > 300 && btnp('start')) goTitle(); }
function drawEnding() {
  const th = buildTheme('city');
  ctx.drawImage(th.skyC, 0, 0);
  const sunY = Math.max(110, 190 - G.st * 0.05);
  ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.arc(190, sunY, 18, 0, 7); ctx.fill();
  ctx.drawImage(th.farC, -40, 0); ctx.drawImage(th.midC, -120, 0);
  ctx.fillStyle = '#0c0818'; ctx.fillRect(0, 180, W, 44);
  ctx.fillStyle = '#1c1430'; ctx.fillRect(20, 176, 90, 4);
  drawScaled(SPR.hero[0][(G.st % 240) < 8 ? 'blink' : 'idle'], 60, 176, 1);
  ctx.fillStyle = 'rgba(4,2,12,0.55)'; ctx.fillRect(0, 0, W, 100);
  const y0 = 100 - G.st * 0.25;
  ENDING.forEach((l, i) => {
    const y = y0 + i * 12 + 40;
    if (y > -8 && y < 100) text(l, 128, y, l === 'THE END' || l === 'NOVA VANGUARD' ? '#ffe070' : '#e0d8ff', 'center');
  });
  if (y0 + ENDING.length * 12 + 40 < 50) text('THE END', 128, 44, '#ffe070', 'center');
}

// ---------- main loop ----------
const STATES = {
  title: [updateTitle, drawTitle], story: [updateStory, drawStory], select: [updateSelect, drawSelect],
  stageintro: [updateStageIntro, drawStageIntro], play: [updatePlay, drawPlay], pause: [updatePause, drawPause],
  weaponget: [updateWeaponGet, drawWeaponGet], gameover: [updateGameOver, drawGameOver], ending: [updateEnding, drawEnding],
};
function tick() {
  inputUpdate();
  if (btnp('mute')) AudioSys.toggleMute();
  G.t++;
  STATES[G.state][0]();
}
window.addEventListener('keydown', e => {
  if (e.code === 'KeyF') {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {});
    else document.exitFullscreen && document.exitFullscreen();
  }
});
let acc = 0, last = performance.now();
function frame(now) {
  acc += Math.min(100, now - last); last = now;
  const step = 1000 / 60;
  let n = 0;
  while (acc >= step && n < 5) { tick(); acc -= step; n++; }
  if (n === 5) acc = 0;
  ctx.imageSmoothingEnabled = false;
  STATES[G.state][1]();
  present();
  requestAnimationFrame(frame);
}
buildSprites();
buildLogo();
loadGame();
G.progress = Object.assign({ intro: false, mantis: false, tortoise: false, serpent: false }, G.progress);
goTitle();
requestAnimationFrame(frame);
