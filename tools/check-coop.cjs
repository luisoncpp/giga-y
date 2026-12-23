'use strict';
// Local co-op: gamepad ownership and the CONFIG option, player 2's character and upgrades, camera, revival, the boss door, the
// base, leaving, and what stays player 1's. Gamepads are simulated; no physical controller is exercised.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const pass = name => console.log('PASS', name);
const only = process.argv[2]; // optional section: input, stage, death, door, hub
const section = (name, fn) => { if (!only || only === name) fn(); };
const HELPERS = `
  globalThis.ok = (v, m) => { if (!v) throw Error(m); };
  globalThis.pads = [];
  navigator.getGamepads = () => pads;
  globalThis.plug = index => pads[index] = { index, connected: true, mapping: 'standard', id: 'Test pad ' + index, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  globalThis.press = (index, ...ids) => pads[index].buttons.forEach((b, i) => { b.pressed = ids.includes(i); b.value = b.pressed ? 1 : 0; });
  globalThis.run = (n = 1, each) => { for (let i = 0; i < n; i++) { tick(); if (each) each(i); } };
  globalThis.tapPad = (index, ...ids) => { press(index, ...ids); tick(); press(index); tick(); };
  globalThis.key = (...acts) => { Input.keyDown = Object.fromEntries(acts.map(a => [Input.first('keys', a), true])); };
  globalThis.PAD_JUMP = 0; globalThis.PAD_DASH = 1; globalThis.PAD_SHOOT = 2; globalThis.PAD_START = 9; globalThis.PAD_UP = 12; globalThis.PAD_LEFT = 14; globalThis.PAD_RIGHT = 15;
  // Player 1 on the keyboard and player 2 on pad 0, both standing in a calm stage.
  globalThis.coop = (id = 'fire', character = 'giga') => {
    Input.keyboardP1 = true; G.progress = defaultProgress(character); G.lives = 2; plug(0); startStage(id); run(150);
    tapPad(0, PAD_START); run(90); calm();
    ok(G.partner && G.partner.state === 'normal', 'player 2 joined and landed');
  };
  globalThis.calm = () => { G.ents = []; G.eshots = []; for (const s of G.level.spawns) s.gone = true; };
  globalThis.put = (P, x, floor) => { P.x = x; P.y = floor - P.h; P.vx = P.vy = 0; P.onGround = true; };
`;
const coopGame = (id, character) => { const g = createGame(); g.run(HELPERS + `coop(${JSON.stringify(id || 'fire')}, ${JSON.stringify(character || 'giga')});`); return g; };

section('input', () => {
  // Option off: both players need a gamepad.
  const g = createGame();
  g.run(HELPERS + `
    ok(!Input.keyboardP1, 'the option starts off');
    G.progress = defaultProgress(); plug(0); plug(1); startStage('fire'); run(150);
    press(1, PAD_START); tick(); ok(Input.p1Pad === 1 && !G.partner, 'the first pad used is player 1'); press(1); run(2);
    ok(G.state === 'pause', 'and it pauses for player 1'); tapPad(1, PAD_DASH);
    const x = G.player.x; press(0, PAD_RIGHT); run(20); ok(G.player.x === x, 'another pad does not move player 1'); press(0); tick();
    press(0, PAD_START); tick(); ok(Input.p2Pad === 0 && G.partner && G.state === 'play', 'START on a second pad joins without pausing'); press(0); run(90);
    ok(G.partner instanceof One && !(G.player instanceof One), 'player 2 is the other character');
    const a = G.player.x, b = G.partner.x; press(0, PAD_RIGHT); run(20); ok(G.player.x === a && G.partner.x > b, 'pad 0 moves only player 2');
    press(0); press(1, PAD_LEFT); run(5); const c = G.partner.x; run(10); ok(G.player.x < a && G.partner.x === c, 'pad 1 moves only player 1'); press(1); run(2);
    ok(coopSeat === 0 && btnp('right') === false, 'player 1 is seated between ticks');
    pads[0].connected = false; tick(); ok(!G.partner && Input.p2Pad === null && G.state === 'play', 'unplugging removes player 2 only');
    pads[0].connected = true; tapPad(0, PAD_START); ok(G.partner, 'and START rejoins');
    goTitle(); ok(!G.partner && Input.p2Pad === null, 'the title screen clears the second seat');`);
  // Option on: keyboard and one gamepad. The choice is stored with the bindings and never enters a save slot.
  const k = createGame();
  k.run(HELPERS + `
    plug(0); G.progress = defaultProgress(); goConfig('title'); run(3);
    const row = cfgRows().findIndex(r => r.coop); ok(row > 0, 'CONFIG lists the option'); G.cfg.row = row; drawConfig();
    key('jump'); tick(); key(); tick(); ok(Input.keyboardP1, 'confirm turns it on'); drawConfig();
    G.cfg.tab = 1; ok(cfgRows().some(r => r.coop), 'both tabs list it');
    startStage('fire'); run(150);
    const x = G.player.x; press(0, PAD_RIGHT); run(15); ok(G.player.x === x, 'pads no longer move player 1'); press(0); tick(); ok(!usingPad(), 'prompts name keys');
    tapPad(0, PAD_START); ok(G.partner && Input.p1Pad === null, 'the only pad seats player 2'); run(60);
    key('right'); const b = G.partner.x; run(15); ok(G.player.x > x && G.partner.x === b, 'keys move only player 1'); key(); tick();
    Input.setKeyboardP1(false); tick(); ok(!G.partner && !Input.keyboardP1, 'turning it off returns the pad to player 1');
    Input.setKeyboardP1(true);`);
  assert.equal(JSON.parse(k.store.get('novavanguard_input')).keyboardP1, true);
  const again = createGame({ storage: { novavanguard_input: k.store.get('novavanguard_input') } });
  assert.equal(again.run('Input.keyboardP1'), true, 'the option survives a reload');
  assert.equal(JSON.stringify([...k.store]).includes('partner'), false, 'nothing about player 2 is saved');
  pass('gamepad ownership, join, option, disconnect and title');
});

section('stage', () => {
  const g = coopGame('fire');
  g.run(`
    const A = G.player, B = G.partner, floor = A.y + A.h;
    // No friendly fire, and each player has their own shots, energy and weapon.
    put(A, 200, floor); put(B, 230, floor); A.face = 1; B.face = -1; calm();
    const hp = [A.hp, B.hp];
    key('shoot'); press(0, PAD_SHOOT); tick(); key(); press(0); run(30, () => calm());
    ok(A.hp === hp[0] && B.hp === hp[1] && A.state === 'normal' && B.state === 'normal', 'no friendly fire');
    G.progress.mantis = true; A.setWeapon(1); B.setWeapon(1);
    key('shoot'); tick(); key(); tick(); ok(G.energy[1] === 26 && G.partnerEnergy[1] === 28, 'player 1 spends their own energy');
    ok(G.pshots.every(s => s.owner === A), 'shots know their owner');
    press(0, PAD_UP, PAD_SHOOT); tick(); press(0); tick(); ok(G.energy[1] === 26 && G.partnerEnergy[1] === 26, 'player 2 spends theirs');
    run(80, () => calm()); A.setWeapon(0); B.setWeapon(0);
    // Damage and healing.
    A.inv = B.inv = 0; asPlayer(B, () => B.damage(2, 0)); ok(B.hp < B.maxhp && A.hp === A.maxhp, 'damage is per player');
    const low = B.hp; asPlayer(B, () => allocateHealthPickup(4)); run(20, () => calm()); ok(B.hp === low + 4 && G.healQueue === 0, 'healing goes to whoever took the pickup');
    // Upgrades: a heart serves both; armor only equips Giga.
    const max = A.maxhp; ok(collectPermanent('heart-fire'), 'heart taken'); ok(A.maxhp === max + 2 && B.maxhp === max + 2, 'hearts raise both');
    ok(asPlayer(B, () => collectPermanent('armor-arms')) === false && !hasCollectible('armor-arms'), 'One cannot equip armor');
    ok(collectPermanent('armor-arms') && A.wears('armor-arms') && !B.wears('armor-arms') && A.ch2 === 64 && B.ch2 === ONE_CHARGE, 'Giga equips it and only she wears it');
    G.progress.collectibles.push('tank-health-1'); G.progress.tanks.health1 = 10; B.hp = B.maxhp - 5;
    asPlayer(B, () => useTank('health1')); ok(B.hp === B.maxhp && G.progress.tanks.health1 === 5, 'tanks are shared');
    // Enemies hunt the nearest player.
    G.upgradeBanner = null; G.hold = null; put(A, 100, floor); put(B, 400, floor);
    ok(targetFor({ x: 380, y: 100, w: 10, h: 10 }) === B && targetFor({ x: 120, y: 100, w: 10, h: 10 }) === A, 'the nearest player is the target');
    // Camera on player 1; player 2 beams back when left behind.
    put(A, 900, floor); put(B, 200, floor); let beamed = false;
    for (let i = 0; i < 200; i++) { calm(); A.y = floor - A.h; A.x = 900; A.vy = 0; A.onGround = true; A.inv = B.inv = 60; tick(); beamed ||= B.state === 'warp'; ok(G.camx === Math.round(clamp(cx(G.player) - W / 2, 0, camMaxX())), 'the camera stays on player 1'); }
    ok(beamed && Math.abs(B.x - A.x) < 260, 'player 2 beams to player 1 when out of view');
    for (let i = 0; i < 4; i++) { drawPlay(); tick(); }`);
  // Pause: either player opens it; player 2's cannot exit or reconfigure and can leave.
  const p = coopGame('fire');
  p.run(`G.progress.intro = true; G.progress.mantis = true;
    tapPad(0, PAD_START); ok(G.state === 'pause' && G.pauseSeat === 1, 'player 2 pauses'); run(8); drawPause();
    const items = asPlayer(G.partner, pauseItems); ok(items.some(i => i.leave) && !items.some(i => i.cfg || i.exit || i.title || i.id), 'only their own choices');
    G.pauseFocus = 'w1'; tapPad(0, PAD_JUMP); ok(G.state === 'play' && G.partner.weapon === 1 && G.player.weapon === 0, 'they pick their own weapon');
    tapPad(0, PAD_START); key('start'); tick(); key(); tick(); ok(G.state === 'play', 'player 1 can close it');
    key('start'); tick(); key(); tick(); ok(G.state === 'pause' && G.pauseSeat === 0 && pauseItems().some(i => i.exit), 'player 1 keeps the full menu'); key('dash'); tick(); key(); tick();
    G.partner.hp = 9; tapPad(0, PAD_START); G.pauseFocus = 'leave'; tapPad(0, PAD_JUMP); ok(G.state === 'play' && !G.partner, 'player 2 leaves');
    tapPad(0, PAD_START); ok(G.partner && G.partner.hp === 9, 'rejoining does not heal');`);
  // The save is player 1's: with One in the first seat, Giga is player 2 and her armor is kept in that slot.
  const o = coopGame('fire', 'one');
  o.run(`ok(G.player instanceof One && !(G.partner instanceof One), 'player 1 One makes player 2 Giga');
    G.saveSlot = 2; G.ents = []; spawnPermanent('armor-arms'); const c = G.ents.find(e => e.id === 'armor-arms');
    for (const P of [G.partner, G.player]) put(P, c.anchorX - 7, c.anchorY);
    key('up'); tick(); key(); tick(); ok(!hasCollectible('armor-arms'), 'One presses UP in vain'); drawPlay();
    for (const P of [G.partner, G.player]) put(P, c.anchorX - 7, c.anchorY);
    press(0, PAD_UP); tick(); press(0); ok(hasCollectible('armor-arms') && G.partner.wears('armor-arms'), 'Giga equips it from the second seat');`);
  const saved = JSON.parse(o.store.get('novavanguard_save_2'));
  assert.equal(saved.character, 'one'); assert.deepEqual(saved.collectibles, ['armor-arms']);
  pass('friendly fire, energy, healing, upgrades, targets, camera, pause and save ownership');
});

section('death', () => {
  const g = coopGame('fire');
  g.run(`
    const A = G.player, B = G.partner, lives = G.lives;
    calm(); A.die(); ok(A.state === 'dead' && B.state === 'normal', 'player 2 survives');
    run(240, () => { calm(); B.inv = 60; });
    ok(G.player === A && A.state === 'dead' && G.lives === lives, 'no life is lost while someone stands');
    press(0, PAD_RIGHT); run(12, () => { calm(); B.inv = 60; }); press(0); run(40, () => { calm(); B.inv = 60; });
    ok(Math.abs(G.camx - clamp(cx(B) - W / 2, 0, camMaxX())) <= 1, 'the camera follows player 2');
    key('right'); run(5); key(); ok(A.state === 'dead', 'a downed player cannot act');
    // A lit checkpoint does nothing; the next one brings player 1 back beside player 2.
    const cp = G.level.checkpoints.find(c => !c.on); ok(cp, 'a checkpoint is ahead');
    put(B, cp.x + 2, cp.y); run(3, () => calm()); ok(cp.on && A.state === 'warp' && A.hp === A.maxhp, 'the checkpoint revives player 1');
    let jump = 0, was = G.camx; run(70, () => { calm(); jump = Math.max(jump, Math.abs(G.camx - was)); was = G.camx; });
    ok(A.state === 'normal' && Math.abs(A.x - B.x) < 40 && jump <= 8, 'they land together and the camera never cuts');
    // The other way round, then both down.
    calm(); B.die(); run(200, () => { calm(); A.inv = 60; }); ok(G.partner === B && B.state === 'dead' && G.lives === lives, 'player 1 plays on');
    A.die(); run(168); ok(G.lives === lives, 'the pause after the last fall is the usual one'); run(4);
    ok(G.lives === lives - 1 && G.player !== A && G.partner && G.partner !== B && G.player.hp === G.player.maxhp, 'one shared life, both back');
    run(150); calm(); ok(G.player.state === 'normal' && G.partner.state === 'normal', 'and both land');
    // Player 2 leaving while player 1 is down ends the attempt; leaving while down does not revive.
    G.player.die(); run(200, () => { calm(); G.partner.inv = 60; }); const left = G.lives; Input.p2Pad = null; run(3); ok(G.lives === left - 1 && !G.partner, 'no softlock');
    run(150); calm(); tapPad(0, PAD_START); run(80, () => calm()); G.partner.die(); Input.p2Pad = null; run(3); tapPad(0, PAD_START); ok(G.partner && G.partner.state === 'dead', 'rejoining does not revive');`);
  pass('survivor camera, checkpoint revival, shared lives and no softlock');
});

section('door', () => {
  for (const [opener, down] of [['A', false], ['B', false], ['B', true], ['A', true]]) {
    const g = coopGame('fire');
    g.run(`(() => {
      const A = G.player, B = G.partner, O = ${opener}, T = O === A ? B : A, d = G.level.door, floor = (d.bot + 1) * 16;
      if (${down}) { T.die(); run(3); }
      put(O, d.col * 16 - 20, floor); if (!${down}) put(T, d.col * 16 - 180, floor);
      if (O === A) key('right'); else press(0, PAD_RIGHT);
      let n = 0; while (G.phase === 'play' && n++ < 60) { calm(); tick(); }
      key(); press(0); ok(G.phase === 'door', 'either player opens the door'); ok(T.state === 'warp', 'the other one beams over');
      for (n = 0; n < 900 && G.phase !== 'boss'; n++) { tick(); if (n % 40 === 0) drawPlay(); }
      ok(G.phase === 'boss', 'the fight starts'); const R = ROOM();
      for (const P of [A, B]) ok(P.state === 'normal' && P.x > R.l && P.x < R.r && P.hp === P.maxhp, 'both are inside and in control');
      ok(Math.abs(A.x - B.x) >= 8, 'and not on the same spot');
      // A boss aims at whoever it picked, then keeps fighting the survivor.
      G.boss.hp = 200; T.inv = 0; T.die(); run(30, () => { O.inv = 60; }); ok(targetFor(G.boss) === O && G.phase === 'boss', 'the survivor fights on');
      if (O === B) A.deadT = 400;
      G.boss.hp = 1; G.boss.inv = 0; G.boss.die(); for (n = 0; n < 600 && G.state === 'play'; n++) { O.inv = 60; tick(); }
      ok(G.state === 'weaponget' && G.progress.mantis, 'the win counts');
    })()`);
  }
  // One player alone still walks through as before.
  const s = createGame();
  s.run(HELPERS + `G.progress = defaultProgress(); startStage('fire'); run(150); calm(); const d = G.level.door; put(G.player, d.col * 16 - 20, (d.bot + 1) * 16); key('right');
    for (let n = 0; n < 900 && G.phase !== 'boss'; n++) { if (G.phase === 'play') calm(); tick(); } ok(G.phase === 'boss' && !G.partner, 'solo door');`);
  pass('either player opens the arena, the other beams in, and either can win');
});

section('hub', () => {
  const g = createGame();
  g.run(HELPERS + `
    Input.keyboardP1 = true; plug(0); G.progress = defaultProgress(); for (const f of PROGRESS_FIELDS) if (!f.startsWith('f')) G.progress[f] = true;
    startHub('sim', {}); run(40); tapPad(0, PAD_START); run(90); ok(G.partner && G.partner.state === 'normal', 'player 2 joins in the base');
    // Player 2's UP does nothing at a door, a person or a pad; player 1's works and player 2 comes along.
    const at = id => { const p = HUB_POINTS.find(q => q.id === id); return [(p.x0 + p.x1) / 2 - 7, p.floorY]; };
    for (const p of HUB_POINTS.filter(q => q.room === 'sim')) { put(G.partner, ...at(p.id)); G.camx = clamp(G.partner.x - 100, 1728, 1968); put(G.player, G.partner.x + 40, p.floorY); press(0, PAD_UP); tick(); ok(in2Cur.up, 'the press arrives'); press(0); tick(); ok(!G.hub.fade && !G.hub.dialog && !G.hub.choice, 'player 2 cannot use ' + p.id); }
    put(G.player, ...at('door-s-out')); key('up'); tick(); key(); ok(G.hub.fade, 'player 1 opens the door'); run(60);
    ok(cx(G.player) < 1408 && Math.abs(G.partner.x - G.player.x) < 40 && G.partner.state === 'normal', 'player 2 follows through it'); drawHub();
    // Left behind in the same room, player 2 beams over.
    G.partner.x = 330; put(G.player, 1200, HUB_LOWER_Y); run(140); ok(Math.abs(G.partner.x - G.player.x) < 40, 'and beams over when left behind');
    press(0, PAD_SHOOT); run(4); press(0); ok(!G.pshots.length, 'no firing in the base');
    // The nurse cares for both.
    G.partner.hp = 3; ok(!isGigaFull(), 'a hurt player 2 counts'); healAtNurse(); run(200); ok(G.partner.hp === G.partner.maxhp && isGigaFull(), 'and is healed');
    // An EX rematch takes both along with the HP they had.
    G.partner.hp = 11; G.player.hp = 17; startRematch('fire'); ok(G.partner && G.partner.hp === 11 && G.player.hp === 17, 'HP carries into a rematch'); run(150);
    ok(G.partner.state === 'normal', 'both land in the arena entry'); exitStage(); ok(G.state === 'hub' && G.partner && G.partner.hp === 11, 'and back');`);
  pass('only player 1 uses the base; player 2 follows, heals and joins rematches');
});
