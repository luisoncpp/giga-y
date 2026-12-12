'use strict';
// Vanguard Base checks with real input: keys are held through Input.keyDown and read by inputUpdate(), as a keydown would be.
// Covers the two-floor base (rooms, the spire climb, camera, doors, residents, pedestals, dialog lock, no firing), the Lift,
// Trophy Gallery, Simulator, Nurse, Zenith Gate, effect cleanup, pause, save v3 migration, EX rematches and the gauntlet run.
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const pass = name => console.log('PASS', name);
const KEYS = { jump: 'KeyZ', dash: 'KeyC', left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', shoot: 'KeyX', ok: 'Space', back: 'Escape', pause: 'KeyP' };
const HELD = Object.values(KEYS).map(k => JSON.stringify(k)).join(',');
// Holds the named buttons for `ticks` simulation ticks (each tick is one 60 Hz update).
function hold(game, buttons, ticks = 1) {
  for (let i = 0; i < ticks; i++) {
    game.run(`for(const k of [${HELD}]) delete Input.keyDown[k]`);
    for (const b of buttons) game.run(`Input.keyDown[${JSON.stringify(KEYS[b])}]=true`);
    game.run('tick()');
  }
}
const release = game => hold(game, [], 1);
const feet = game => game.run('G.player.y+G.player.h');
const cxOf = game => game.run('cx(G.player)');
// Walks Giga's centre to x with the left or right key, releasing when she arrives.
function walkTo(game, x, limit = 3000) {
  for (let i = 0; i < limit; i++) {
    const d = x - cxOf(game);
    if (Math.abs(d) < 2) break;
    hold(game, [d > 0 ? 'right' : 'left']);
  }
  release(game);
  assert.ok(Math.abs(x - cxOf(game)) < 2, 'walked to ' + x);
}
const finishFade = game => hold(game, [], 40);
const runPresses = (game, buttons) => { hold(game, buttons, 1); release(game); };
const startAt = (spawn, options = {}) => {
  const game = createGame(options);
  game.run(`startHub(${JSON.stringify(spawn)},{refill:true});for(let i=0;i<60;i++)tick();`);
  return game;
};
// Trans Server -> concourse, on the lower floor at the Trans door's front (x296).
function toConcourse(game) {
  walkTo(game, 1464); runPresses(game, ['up']); finishFade(game);
  assert.equal(cxOf(game), 296, 'the Trans door arrives at the concourse');
}
// Climbs the central spire from the lower floor, kicking off one face. The take-off sits 14 px short of the face (the runtime
// needs the extra rise to clear the spire's underside); the kicks are real jump presses, re-pressed on each new wall contact.
// `onTick` sees every tick, for the camera checks.
function climbSpire(game, side, onTick = () => {}) {
  const f = side === 'west' ? 'right' : 'left';
  walkTo(game, side === 'west' ? 664 : 744);
  let wasWall = false;
  for (let t = 0; t < 400; t++) {
    if (game.run('G.player.onGround && G.player.y + G.player.h <= 176')) break;
    const onG = game.run('G.player.onGround'), wd = game.run('G.player.wallDir'), vy = game.run('G.player.vy');
    let b = [f, 'jump'];
    if (onG) b = t < 3 ? [f, 'jump'] : [f];
    else if (wd !== 0 && !wasWall) b = [f];
    else if (wd !== 0 && vy > -1) b = [f, 'jump'];
    hold(game, b);
    wasWall = wd !== 0 && !onG;
    onTick();
  }
  assert.equal(feet(game), 176, 'the climb reaches the spire top');
  assert.ok(cxOf(game) >= 688 && cxOf(game) < 720, 'the climb stands on the spire top');
}
// From the spire top, a held jump toward `dir` carries Giga over the 48 px gap onto the deck.
function hopToDeck(game, dir) {
  release(game); // a jump press needs a fresh edge, so the climb's held jump is let go first
  for (let t = 0; t < 300; t++) {
    if (t > 4 && game.run('G.player.onGround')) break;
    hold(game, [dir, 'jump']);
  }
  assert.equal(feet(game), 176, 'the hop lands on a deck');
  assert.ok(cxOf(game) < 640 || cxOf(game) >= 768, 'the hop lands off the spire');
}
// The upper concourse by the west spire face: climb, hop to the west deck and walk to the Trophy door (x264).
function toUpperWest(game) {
  toConcourse(game);
  climbSpire(game, 'west');
  hopToDeck(game, 'left');
  walkTo(game, 264);
}
// The upper concourse by the east spire face: climb, hop to the east deck and walk to the Zenith Gate (x1296).
function toUpperEast(game) {
  toConcourse(game);
  climbSpire(game, 'east');
  hopToDeck(game, 'right');
  walkTo(game, 1296);
}

{
  const game = startAt('trans');
  assert.equal(game.run('G.state'), 'hub');
  assert.equal(game.run('G.player.state'), 'normal');
  assert.equal(game.run('G.camx'), 1440, 'camera clamps to the Trans Server room');
  assert.equal(game.run('G.camy'), 224, 'the Trans Server is on the lower floor');
  assert.equal(game.run('G.progress.version'), 3);
  pass('hub boots at the Trans pad with the camera clamped to its room and floor');
}

{
  const game = startAt('lift');
  hold(game, ['right', 'dash'], 8);
  assert.ok(game.run("G.fx.some(f => f.kind === 'dust')"), 'real dash input emits dust');
  game.run('window.dashDust = G.fx.find(f => f.kind === "dust"); window.dustAge = dashDust.t; window.dustY = dashDust.y;');
  release(game);
  assert.equal(game.run('dashDust.t - dustAge'), 1, 'dust ages once per hub tick');
  assert.ok(game.run('dashDust.y < dustY'), 'dust drifts upward');
  game.run('drawHub(); drawHub();');
  assert.equal(game.run('dashDust.t - dustAge'), 1, 'drawing does not advance effects');
  runPresses(game, ['pause']);
  assert.equal(game.run('G.state'), 'pause');
  const pausedAge = game.run('dashDust.t');
  hold(game, [], 30);
  assert.equal(game.run('dashDust.t'), pausedAge, 'pause freezes dust');
  runPresses(game, ['back']);
  hold(game, [], 40);
  assert.equal(game.run('G.fx.length'), 0, 'dash dust is removed after resuming and idling');
  pass('hub dash dust animates, freezes on pause and expires after resuming');
}

for (const lock of [
  "openDialog([['SYSTEM', 'WAIT']])",
  "G.hub.choice = {prompt:'WAIT?',yes:()=>{},sel:1}",
  'fadeHub(()=>{}, 120)',
  "G.hub.launch = {t:120,then:()=>{}}",
]) {
  const game = startAt('lift');
  hold(game, ['right', 'dash'], 8);
  assert.ok(game.run('G.fx.length > 0'), 'dash emits effects before interaction');
  game.run(lock);
  hold(game, [], 40);
  assert.equal(game.run('G.state'), 'hub');
  assert.equal(game.run('G.fx.length'), 0, 'effects expire while an interaction locks movement: ' + lock);
}
pass('hub dust expires during dialog, confirmation, door fades and pad launches');

{
  const game = startAt('lift');
  walkTo(game, 1300);
  assert.equal(feet(game), 400, 'walking east from the Surface Lift keeps the lower floor');
  assert.equal(game.run('G.camy'), 224, 'the lower wing keeps its floor view');
  pass('the lower floor runs continuously from the Surface Lift through the arch');
}

{
  const game = startAt('lift');
  walkTo(game, 630);
  hold(game, ['right'], 120);
  assert.equal(feet(game), 400, 'walking at the spire never climbs it');
  pass('walking into the spire base from the lower floor does not climb it');
}

{
  const game = startAt('lift');
  walkTo(game, 1300);
  walkTo(game, 740);
  let maxStep = 0, last = game.run('G.camy');
  climbSpire(game, 'east', () => { const y = game.run('G.camy'); maxStep = Math.max(maxStep, Math.abs(y - last)); last = y; });
  assert.ok(maxStep <= 4, 'the atrium camera eases by at most 4 px a tick, saw ' + maxStep);
  assert.equal(game.run('G.camy'), 0, 'the upper view once Giga is on the spire top');
  hopToDeck(game, 'right');
  pass('the east climb reaches the spire top with the camera easing up the atrium');
}

{
  const game = startAt('lift');
  walkTo(game, 1300);
  walkTo(game, 740);
  climbSpire(game, 'east');
  hopToDeck(game, 'right');
  walkTo(game, 1176); // the Guard, on the upper floor
  runPresses(game, ['up']);
  assert.ok(game.run('G.hub.dialog'), 'an upper-floor resident talks');
  runPresses(game, ['ok']);
  pass('the east deck connects to the upper concourse and its Guard');
}

{
  const game = startAt('lift');
  walkTo(game, 1300);
  walkTo(game, 740);
  climbSpire(game, 'east');
  hopToDeck(game, 'right');
  assert.equal(game.run('G.camy'), 0, 'the upper deck uses the upper floor view');
  pass('the spire top hops onto the east deck, the upper floor');
}

{
  const game = startAt('lift');
  walkTo(game, 690);
  climbSpire(game, 'west');
  hopToDeck(game, 'left');
  assert.equal(game.run('G.camy'), 0, 'the upper deck uses the upper floor view');
  pass('the west face climb reaches the spire top and hops onto the west deck');
}

{
  const game = startAt('lift');
  walkTo(game, 690);
  climbSpire(game, 'west');
  walkTo(game, 660); // off the spire's west edge into the 48 px gap
  for (let t = 0; t < 200 && feet(game) < 400; t++) hold(game, [], 1);
  assert.equal(feet(game), 400, 'walking off the spire into the gap lands on the lower floor');
  assert.equal(game.run('G.player.hp'), game.run('G.player.maxhp'), 'the fall costs no HP');
  pass('walking off the spire top into the gap drops to the lower floor with HP unchanged');
}

// Negative route check. Every lower-floor start outside the spire (centre x24-624 or 768-1392, 16 px steps) is tried with
// a held jump, a left or right steer or none, with and without dash, re-pressing the jump on each wall contact. Before Giga
// first touches a spire face, her feet never rise above the lower concourse's ceiling (y256, so feet 282): no route off the
// floor reaches the upper floor except the spire. (The plan's y300 is one tile too tight: the outer west wall kicks to 282.)
{
  const game = startAt('lift');
  let lowest = 999;
  for (let x = 24; x <= 1392; x += 16) {
    if (x >= 640 && x <= 768) continue;
    for (const dir of [null, 'left', 'right']) for (const dash of [false, true]) {
      game.run('startHub("lift",{refill:true});for(let i=0;i<60;i++)tick();');
      walkTo(game, x);
      let wasWall = false, touched = false;
      for (let t = 0; t < 90; t++) {
        const onG = game.run('G.player.onGround'), wd = game.run('G.player.wallDir'), c = cxOf(game);
        if (wd !== 0 && !onG && ((c >= 675 && c <= 690) || (c >= 718 && c <= 733))) touched = true;
        const b = [];
        if (dir) b.push(dir);
        if (dash) b.push('dash');
        b.push('jump');
        hold(game, !(wd !== 0 && !onG && !wasWall) ? b : b.filter(k => k !== 'jump'));
        wasWall = wd !== 0 && !onG;
        if (!touched) lowest = Math.min(lowest, feet(game));
      }
    }
  }
  assert.ok(lowest >= 282, 'no route off the lower floor rises past the concourse ceiling, lowest feet ' + lowest);
  pass('no jump, kick or dash off the lower floor reaches the upper floor except the spire');
}

{
  const game = startAt('trans');
  walkTo(game, 1464); runPresses(game, ['up']); finishFade(game);
  assert.equal(game.run('G.camx'), 96, 'camera follows into the concourse');
  pass('framed doors fade between rooms and place Giga at the paired door');
}

{
  const game = startAt('trans');
  toConcourse(game);
  walkTo(game, 152); // mechanic resident
  runPresses(game, ['up']);
  assert.ok(game.run('G.hub.dialog'), 'resident opens a dialog');
  const x = game.run('G.player.x');
  hold(game, ['right'], 30);
  assert.equal(game.run('G.player.x'), x, 'dialog locks movement');
  runPresses(game, ['ok']);
  assert.equal(game.run('G.hub.dialog'), null, 'ui_ok closes a one-line dialog');
  hold(game, ['right'], 10);
  assert.notEqual(game.run('G.player.x'), x, 'movement resumes after the dialog');
  pass('talking to a resident locks movement until the dialog is dismissed');
}

{
  const game = startAt('trans');
  toConcourse(game);
  for (const x of [360, 960, 1200]) {
    walkTo(game, x);
    runPresses(game, ['up']);
    assert.ok(game.run('G.hub.dialog'), 'resident at ' + x + ' talks');
    runPresses(game, ['ok']);
  }
  pass('the lower-floor residents talk');
}

{
  const game = startAt('trans');
  hold(game, ['shoot'], 30);
  assert.equal(game.run('G.pshots.length'), 0, 'no shots in the base');
  assert.equal(game.run('G.player.charge'), 0);
  assert.equal(game.run('G.state'), 'hub');
  pass('shooting and charging do nothing in the base');
}

{
  const game = startAt('trans');
  toConcourse(game);
  walkTo(game, 264); // the lower door at this x leads to the Trans Server, not the gallery
  runPresses(game, ['up']); finishFade(game);
  assert.equal(cxOf(game), 1496, 'the lower door at x264 is the Trans door');
  pass('the lower door at the Trophy door x leads to the Trans Server');
}

{
  const game = startAt('trans');
  toUpperWest(game);
  runPresses(game, ['up']); finishFade(game);
  assert.equal(cxOf(game), 1496, 'trophy gallery entered at its door');
  walkTo(game, 1520); // the first floor pedestal (Goliath)
  runPresses(game, ['up']);
  assert.equal(game.run('G.hub.trophyInspect'), 0, 'the pedestal opens its hologram chamber');
  assert.equal(game.run('trophyList()[0].earned(G.progress)'), game.run('!!G.progress.intro'), 'the first trophy is earned exactly when the intro is cleared');
  runPresses(game, ['ok']); // OK closes the chamber at once
  assert.equal(game.run('G.hub.trophyInspect'), null);
  assert.equal(game.run('G.hub.dialog'), null, 'closing the chamber releases movement');
  runPresses(game, ['up']);
  runPresses(game, ['back']); // BACK closes it too
  assert.equal(game.run('G.hub.trophyInspect'), null);
  assert.equal(game.run('G.hub.dialog'), null);
  walkTo(game, 1464); runPresses(game, ['up']); finishFade(game);
  assert.equal(cxOf(game), 296, 'gallery exit returns to the upper concourse');
  pass('trophy gallery pedestals show locked names and return through the door');
}

{
  const game = startAt('trans');
  toUpperWest(game);
  walkTo(game, 120); // the Engineer, on the upper floor
  runPresses(game, ['up']);
  assert.ok(game.run('G.hub.dialog'), 'the upper-floor Engineer talks');
  runPresses(game, ['ok']);
  pass('the upper concourse is walkable from the spire');
}

{
  const game = startAt('trans');
  toUpperWest(game);
  runPresses(game, ['up']); finishFade(game);
  for (let i = 0; i < 29; i++) {
    if (i === 15) {
      // The raised tier's west face is at x1888: jump onto it from the floor.
      walkTo(game, 1870);
      for (let t = 0; t < 120 && !(feet(game) === 144 && game.run('G.player.onGround')); t++) hold(game, ['right', 'jump']);
      release(game);
      assert.equal(feet(game), 144, 'the raised gallery tier is reachable by jumping from its face');
    }
    const x = i < 15 ? 1520 + i * 24 : 1928 + (i - 15) * 24;
    walkTo(game, x);
    runPresses(game, ['up']);
    assert.equal(game.run('G.hub.trophyInspect'), i, 'pedestal ' + i + ' opens its hologram chamber');
    runPresses(game, ['ok']); // one OK closes the chamber
  }
  pass('every trophy pedestal is reachable, including the raised tier');
}

{
  const game = startAt('trans');
  toConcourse(game);
  walkTo(game, 1096); runPresses(game, ['up']); finishFade(game);
  assert.equal(cxOf(game), 1784, 'Simulator entered at its door');
  walkTo(game, 1752); runPresses(game, ['up']); finishFade(game); // the bay's door back to the concourse
  assert.equal(cxOf(game), 1128, 'the Simulator door returns to the concourse door');
  walkTo(game, 1096); runPresses(game, ['up']); finishFade(game);
  assert.equal(game.run('G.state'), 'hub');
  pass('the Simulator Bay is entered and left through its concourse door');
}

{
  const game = startAt('trans');
  toUpperEast(game);
  runPresses(game, ['up']); // the Zenith Gate, not yet online
  assert.match(game.run('G.hub.dialog.lines[0][1]'), /LOCKED\. 8\/8 ROBOT MASTERS REMAIN\./);
  runPresses(game, ['ok']);
  pass('the Zenith Gate reports its signal count while offline');
}

{
  const game = startAt('trans');
  game.run('G.player.hp=10; for(let i=0;i<9;i++)G.energy[i]=3;G.progress.tanks.health1=0;');
  toConcourse(game);
  walkTo(game, 1096); runPresses(game, ['up']); finishFade(game); // into the Simulator Bay
  walkTo(game, 1880); // the Nurse, at her post by the pads
  runPresses(game, ['up']);
  assert.equal(game.run('G.hub.dialog.lines[0][0]'), game.run('SCREEN_TEXT.hub.dialog.nurse'), 'the Nurse speaks as LADY');
  assert.equal(game.run('G.hub.dialog.lines[0][1]'), game.run('SCREEN_TEXT.hub.dialog.help'));
  assert.equal(game.run('wrapDialogLine(G.hub.dialog.lines[0][1]).length'), 1, 'the Healer line fits one row');
  assert.equal(game.run('wrapDialogLine("I CAN RESTORE YOUR STRENGTH. COME INSIDE. PLEASE ALSO COME BACK SOON FOR MORE HELP.").every(r => textWidth(r) <= HUB_DIALOG_ROW_PX)'), true, 'a long line wraps inside the box');
  runPresses(game, ['ok']);
  hold(game, [], 45);
  assert.equal(game.run('G.hub.nurse'), 'inside');
  walkTo(game, 1832); // her door
  game.run('G.gauntlet={beaten:[],heals:0}');
  runPresses(game, ['up']);
  hold(game, [], 200);
  assert.equal(game.run('G.hub.nurse'), 'idle');
  assert.equal(game.run('G.player.hp === G.player.maxhp && G.energy.every(e => e === 28)'), true, 'full HP and energy');
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(G.progress.tanks)')), { health1: 0, health2: 0, ammo: 0 }, 'tanks are not refilled');
  assert.equal(game.run('G.gauntlet.heals'), 1, 'the heal counts toward the gauntlet run');
  assert.equal(game.run('G.hub.card && G.hub.card.lines[0]'), game.run('SCREEN_TEXT.hub.dialog.healthRestored'), 'a notice reports the restored health after the blackout');
  walkTo(game, 1880);
  runPresses(game, ['up']);
  assert.equal(game.run('G.hub.dialog.lines[0][1]'), game.run('SCREEN_TEXT.hub.dialog.fullHealth'), 'a full Giga is turned away');
  pass('the Nurse in the Simulator Bay restores HP and energy through her door without refilling tanks');
}

{
  const game = createGame();
  game.run("for(const k of MASTER_KEYS) G.progress[k]=true; G.progress.intro=true; G.progress.gateOnline=false; saveGame(); startHub('trans',{refill:true});");
  assert.equal(game.run('G.progress.gateOnline'), true, 'the eighth clear brings the gate online');
  assert.equal(game.run('G.hub.gateT > 0'), true);
  assert.equal(JSON.parse(game.store.get('novavanguard_save')).gateOnline, true, 'activation is saved');
  game.run('G.hub.gateT=0;G.hub.card=null;startHub("trans",{refill:true});');
  assert.equal(game.run('G.hub.card'), null, 'the activation event plays once');
  const reload = createGame({ storage: { novavanguard_save: game.store.get('novavanguard_save') } });
  assert.equal(reload.run('G.progress.gateOnline'), true, 'gateOnline survives a reload');
  pass('the eighth master clear brings the Zenith Gate online once, saved');
}

{
  const game = startAt('trans');
  game.run('for(const k of MASTER_KEYS) G.progress[k]=true; G.progress.gateOnline=true;');
  toUpperEast(game);
  runPresses(game, ['up']);
  assert.equal(game.run('G.state'), 'select');
  assert.equal(game.run('G.selectMenu'), 'fortress');
  runPresses(game, ['back']);
  assert.equal(game.run('G.state'), 'hub');
  assert.equal(game.run('G.hub.card'), null);
  pass('an online Zenith Gate opens the fortress submenu, and back returns to the gate');
}

{
  const game = startAt('trans');
  runPresses(game, ['pause']);
  assert.equal(game.run('G.state'), 'pause');
  assert.equal(game.run('G.pauseRet'), 'hub');
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(pauseItems().filter(i=>i.cfg||i.title||i.exit).map(i=>i.cfg?"cfg":i.title?"title":"exit"))')), ['cfg', 'title'], 'no EXIT STAGE in the base');
  runPresses(game, ['back']);
  assert.equal(game.run('G.state'), 'hub');
  pass('pause in the base resumes the base and offers no EXIT STAGE');
}

{
  const game = createGame();
  game.run("G.progress.intro=true;startHub('trans',{refill:true});G.lives=2;G.player.hp=5;startRematch('fire');");
  assert.equal(game.run('G.state'), 'play');
  assert.equal(game.run('!!G.rematch'), true);
  assert.equal(game.run('G.player.hp'), 5, 'the hub HP carries into the rematch');
  assert.equal(game.run('G.ents.some(e=>e.enemy||e.item||e.permanent)'), false, 'no ordinary spawns or permanents');
  hold(game, [], 300);
  assert.equal(game.run('G.player.hp'), 5, 'a safe start: nothing hurts Giga while idle');
  assert.equal(game.run('G.lives'), 2, 'rematches cost no lives');
  assert.equal(game.run('G.state'), 'play');
  pass('EX rematch starts at the shutter with carried HP, spawns and permanents removed');
}

{
  const game = createGame();
  assert.equal(game.run('exBossDurability(4)'), 4, 'ordinary stages are unscaled');
  assert.equal(game.run('rematchGigaDamage(4)'), 4, 'normal damage outside EX');
  game.run("G.rematch={stage:'fire',boss:'mantis',key:'mantis'}");
  assert.equal(game.run('exBossDurability(1)'), 1, 'minimum one damage');
  assert.equal(game.run('exBossDurability(4)'), 3, 'boss takes 3 of a 4 hit');
  assert.equal(game.run('exBossDurability(3)'), 3, 'a 3 hit rounds up to 3');
  assert.equal(game.run('rematchGigaDamage(4)'), 6, 'Giga takes 1.5x rounded up');
  pass('EX damage levers: boss takes 0.75x (min 1), Giga takes 1.5x, both rounded up');
}

{
  const game = createGame();
  game.run("G.progress.intro=true;for(const k of MASTER_KEYS)G.progress[k]=true;G.progress.tanks.health1=0;startHub('sim',{refill:true});G.lives=2;startRematch('fire');G.player.hp=12;");
  const clears = game.run('JSON.stringify(G.progress)');
  game.run('finishRematch()');
  assert.equal(game.run('G.state'), 'hub');
  assert.equal(game.run('G.progress.rematches.includes("mantis")'), true, 'the EX win is recorded');
  assert.equal(game.run('G.player.hp'), 12, 'an EX win restores nothing');
  assert.equal(game.run('G.lives'), 2);
  assert.equal(game.run('G.hub.card.lines[0]'), game.run('SCREEN_TEXT.hub.dialog.exClear'));
  const after = JSON.parse(game.run('JSON.stringify(G.progress)')), before = JSON.parse(clears);
  assert.deepEqual({ ...after, rematches: 0, achievements: 0 }, { ...before, rematches: 0, achievements: 0 }, 'no other field changes');
  pass('EX win records only the rematch, returns to the Simulator door and restores nothing');
}

{
  const game = createGame();
  game.run("G.progress.intro=true;G.progress.mantis=true;startHub('sim',{refill:true});G.lives=2;startRematch('fire');G.phase='play';G.player.hp=7;G.player.state='dead';G.player.deadT=169;");
  game.run('tick()');
  assert.equal(game.run('G.state'), 'hub');
  assert.equal(game.run('G.rematch'), null);
  assert.equal(game.run('G.player.hp === G.player.maxhp && G.energy.every(e=>e===28)'), true, 'death refills at the Simulator door');
  assert.equal(game.run('G.lives'), 2, 'death costs no lives');
  pass('death in a rematch returns to the Simulator door with full HP and no lost lives');
}

{
  const game = createGame();
  game.run("G.progress.intro=true;for(const k of MASTER_KEYS)G.progress[k]=true;startHub('sim',{refill:true});");
  game.run("startRematch('fire');finishRematch();G.progress.collectibles.push('tank-health-1','tank-health-2');G.player.hp=10;G.progress.tanks.health1=8;G.progress.tanks.health2=8;");
  assert.equal(game.run("useTank('health1').amount"), 8, 'the first subtank restores HP between rematches');
  assert.equal(game.run('G.player.hp'), 18);
  assert.equal(game.run('G.progress.tanks.health1'), 0, 'the first subtank is spent normally');
  assert.equal(game.run('gauntletBoardLines()[2]'), game.run('SCREEN_TEXT.hub.board.heals(0)'), 'subtank use in the base leaves the displayed heal count unchanged');
  game.run("startRematch('ice');G.player.hp=10;");
  assert.equal(game.run("useTank('health2').amount"), 8, 'the second subtank restores HP during a rematch');
  assert.equal(game.run('G.player.hp'), 18);
  assert.equal(game.run('G.progress.tanks.health2'), 0, 'the second subtank is spent normally');
  game.run("finishRematch();");
  assert.equal(game.run('gauntletBoardLines()[2]'), game.run('SCREEN_TEXT.hub.board.heals(0)'), 'subtank use in a rematch leaves the displayed heal count unchanged');
  game.run("for(const id of ['elec','wind','earth','water','nature','gravity']){startRematch(id);finishRematch();}");
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(G.progress.achievements.filter(id=>id.startsWith("gauntlet")))')).length, 4, 'a no-heal run earns all four tiers');
  assert.equal(game.run('G.gauntlet'), null, 'completing the run resets it');
  assert.equal(game.run('G.achQueue.length'), 4, 'medal names are queued');
  pass('subtanks in the base and EX rematches preserve all four no-heal gauntlet tiers');
}

{
  const game = createGame();
  game.run("G.progress.intro=true;for(const k of MASTER_KEYS)G.progress[k]=true;startHub('sim',{refill:true});G.gauntlet={beaten:[],heals:2};");
  game.run("for(const id of ['fire','ice','elec','wind','earth','water','nature','gravity']){startHub('sim',{refill:true});G.rematch=null;startRematch(id);finishRematch();}");
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(G.progress.achievements.filter(id=>id.startsWith("gauntlet")))')), ['gauntlet', 'gauntlet-heal2'], 'two heals earn the first two tiers only');
  pass('gauntlet tiers follow the heal count: two heals earn gauntlet and FIELD MEDIC');
}

{
  const game = createGame();
  game.run("G.progress.intro=true;for(const k of MASTER_KEYS)G.progress[k]=true;startHub('sim',{refill:true});startRematch('fire');finishRematch();startRematch('ice');");
  assert.equal(game.run('G.gauntlet.beaten.length'), 1);
  game.run('G.phase="play";G.player.state="dead";G.player.deadT=169;tick()');
  assert.equal(game.run('G.gauntlet'), null, 'a death ends the gauntlet run');
  pass('a rematch death resets the active gauntlet run');
}

{
  const game = createGame({ storage: { novavanguard_save: JSON.stringify({ version: 2, intro: true, mantis: true, tortoise: true, serpent: true, raptor: true, rhino: true, manta: true, hornet: true, beetle: true, collectibles: ['heart-fire','heart-ice','heart-elec','heart-wind','heart-earth','heart-water','heart-nature','heart-gravity','armor-boots','armor-arms','armor-body','armor-helmet'], tanks: { health1: 0, health2: 0, ammo: 0 } }) } });
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(G.progress.achievements)')), ['all-hearts', 'all-masters', 'full-armor'], 'a qualifying v2 save is granted silently');
  assert.equal(game.run('G.achQueue.length'), 0, 'no banner for migrated achievements');
  assert.equal(game.run('G.progress.gateOnline'), false, 'the gate event still plays on the next arrival');
  pass('a v2 save that already qualifies migrates to v3 with its achievements, silently');
}

{
  const game = createGame();
  game.run("G.progress=defaultProgress();G.progress.collectibles=['heart-fire','heart-ice','heart-elec','heart-wind','heart-earth','heart-water','heart-nature'];G.stageId='gravity';G.player=new Player(64,176);G.player.state='normal';collectPermanent('heart-gravity');");
  assert.equal(game.run("G.progress.achievements.includes('all-hearts')"), true);
  assert.equal(game.run("G.achQueue[0]"), game.run('SCREEN_TEXT.achievements.allHearts'));
  pass('the eighth Heart earns HEARTHWARMING once and queues its banner');
}

{
  const game = createGame();
  game.run("G.progress.intro=true;startStage('fire');exitStage();");
  assert.equal(game.run('G.state'), 'hub');
  assert.equal(game.run('cx(G.player)'), 1584, 'a normal stage exit returns to the Trans pad');
  assert.equal(game.run('G.player.hp === G.player.maxhp && G.energy.every(e=>e===28)'), true, 'and refills HP and energy');
  game.run("G.progress.intro=true;startStage('intro');exitStage();");
  assert.equal(game.run('cx(G.player)'), 64, 'a Highway Ruins replay exits to the Surface Lift');
  game.run("G.progress.intro=true;G.stageId='fortress1';G.lives=-1;G.goSel=1;G.state='gameover';G.st=40;inCur={ui_ok:true};inPrev={};updateGameOver();");
  assert.equal(game.run('G.state'), 'hub');
  assert.equal(game.run('cx(G.player)'), 1296, 'RETURN TO BASE after a fortress mission lands at the Zenith Gate');
  pass('pause EXIT and Game Over RETURN TO BASE land at the right spawn with a refill');
}

{
  const game = createGame();
  assert.equal(game.run("isStageUnlocked('hub')"), false);
  assert.equal(game.run("canLaunchStage('hub')"), false);
  assert.equal(game.run('trophyList().length'), 29, 'one pedestal per trophy');
  assert.equal(game.run('HUB_POINTS.filter(p=>p.kind==="pedestal").length'), 29);
  assert.equal(game.run('trophyList().filter(t=>t.earned(defaultProgress())).length'), 0, 'a new save earns no trophies');
  game.run(`(()=>{const p=defaultProgress();for(const k of [...MASTER_KEYS,'intro','fortress1','fortress2','final'])p[k]=true;p.rematches=[...MASTER_KEYS];p.collectibles=COLLECTIBLE_IDS.slice();p.achievements=['all-hearts','full-armor','all-masters','gauntlet','gauntlet-heal2','gauntlet-heal1','gauntlet-heal0'];globalThis.__full=p;})()`);
  assert.equal(game.run('trophyList().filter(t=>t.earned(__full)).length'), 29, 'a complete save earns every pedestal');
  pass('the base is not a mission, and every trophy has a pedestal');
}
{
  const game = startAt('trans');
  toConcourse(game);
  walkTo(game, 64); // the Surface Lift pad
  runPresses(game, ['up']);
  assert.equal(game.run('G.hub.choice.prompt'), game.run('SCREEN_TEXT.hub.dialog.returnToHighway'), 'the lift asks before leaving');
  runPresses(game, ['ok']); // the default answer is NO
  assert.equal(game.run('G.hub.choice'), null);
  assert.equal(game.run('G.state'), 'hub');
  runPresses(game, ['up']);
  runPresses(game, ['up']); // selects YES
  runPresses(game, ['ok']);
  assert.equal(game.run('G.state'), 'stageintro');
  assert.equal(game.run('G.nextStage'), 'intro');
  pass('the Surface Lift confirms before replaying Highway Ruins');
}
{
  const game = startAt('trans');
  game.run('G.progress.intro=true;G.progress.mantis=true;');
  toConcourse(game);
  walkTo(game, 1096); runPresses(game, ['up']); finishFade(game);
  walkTo(game, 1928); // the fire pad: its master is cleared
  runPresses(game, ['up']);
  assert.match(game.run('G.hub.choice.prompt'), /^X REMATCH: /, 'a cleared master offers an EX rematch');
  assert.equal(game.run('G.hub.choice.sel'), 1, 'NO is the default');
  runPresses(game, ['back']);
  assert.equal(game.run('G.hub.choice'), null, 'ui_back closes the prompt');
  assert.ok(Math.abs(cxOf(game) - 1928) < 2, 'Giga stays on the pad');
  runPresses(game, ['up']); runPresses(game, ['ok']);
  assert.equal(game.run('G.hub.choice'), null, 'NO closes the prompt');
  assert.equal(game.run('G.player.state'), 'normal', 'and no beam-out starts');
  walkTo(game, 1976); // the ice pad: not cleared
  runPresses(game, ['up']);
  assert.equal(game.run('G.hub.dialog.lines[0][1]'), game.run('SCREEN_TEXT.hub.dialog.unavailable'));
  assert.equal(game.run('G.hub.dialog.lines[1][1]'), game.run('SCREEN_TEXT.hub.dialog.clearFirst(LEVEL_DATA.ice.name)'));
  pass('a Simulator pad offers an EX rematch when cleared, and refuses an uncleared master');
}
{
  const game = startAt('trans');
  game.run('G.progress.intro=true;G.progress.mantis=true;G.player.hp=20;');
  toConcourse(game);
  walkTo(game, 1096); runPresses(game, ['up']); finishFade(game);
  walkTo(game, 1928);
  runPresses(game, ['up']);
  runPresses(game, ['up']); // YES
  runPresses(game, ['ok']);
  assert.equal(game.run('G.player.state'), 'warpout', 'YES starts the beam-out');
  hold(game, [], 60);
  assert.equal(game.run('G.state'), 'stageintro');
  assert.equal(game.run('G.stageRematch'), true, 'the intro launches a rematch');
  hold(game, [], 200);
  assert.equal(game.run('G.state'), 'play');
  assert.equal(game.run('G.rematch.stage'), 'fire');
  assert.equal(game.run('G.player.hp'), 20, 'the hub HP carries into the rematch');
  pass('YES on a pad beams out into that master EX rematch with the hub HP');
}
{
  const game = createGame();
  game.run("G.progress.intro=true;G.progress.mantis=true;startHub('sim',{refill:true});startRematch('fire');G.player.hp=12;finishRematch();");
  hold(game, [], 60);
  assert.equal(game.run('G.state'), 'hub');
  assert.equal(game.run('cx(G.player)'), 1928, 'a won rematch beams back in on the fire pad');
  assert.equal(game.run('G.player.hp'), 12);
  game.run("startHub('sim',{refill:true});startRematch('fire');G.player.hp=9;exitRematch();");
  hold(game, [], 60);
  assert.equal(game.run('cx(G.player)'), 1928, 'a pause exit beams back in on the fire pad');
  assert.equal(game.run('G.player.hp'), 9, 'and keeps the HP Giga had');
  game.run("startHub('sim',{refill:true});startRematch('fire');endRematchDeath();");
  hold(game, [], 60);
  assert.equal(game.run('cx(G.player)'), 1928, 'a rematch death beams back in on the fire pad');
  assert.equal(game.run('G.player.hp === G.player.maxhp && G.energy.every(e=>e===28)'), true, 'and refills');
  pass('finishing, dying or exiting a rematch all return Giga to the pad she left');
}
{
  const game = startAt('trans');
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(gauntletBoardLines())')), JSON.parse(game.run('JSON.stringify([SCREEN_TEXT.hub.board.title, SCREEN_TEXT.hub.board.none, SCREEN_TEXT.hub.board.exWins(0)])')), 'an idle board shows no run and the X win count');
  game.run("G.gauntlet={beaten:['mantis','tortoise','serpent'],heals:1}");
  assert.deepEqual(JSON.parse(game.run('JSON.stringify(gauntletBoardLines())')), JSON.parse(game.run('JSON.stringify([SCREEN_TEXT.hub.board.title, SCREEN_TEXT.format.stageCount(3), SCREEN_TEXT.hub.board.heals(1)])')), 'a live run shows its wins and heals');
  toConcourse(game);
  walkTo(game, 1096); runPresses(game, ['up']); finishFade(game);
  walkTo(game, 2128); runPresses(game, ['up']); // the gauntlet board
  assert.equal(game.run('G.hub.dialog.lines[0][1]'), game.run('SCREEN_TEXT.hub.dialog.boardGoal'));
  pass('the gauntlet board lists the run, or the EX wins when no run is active');
}
{
  const game = startAt('trans');
  walkTo(game, 1664); // the operator
  runPresses(game, ['up']);
  runPresses(game, ['ok']); // closes the operator's line and opens the menu
  assert.equal(game.run('G.state'), 'select');
  assert.equal(game.run('G.level.id'), 'hub', 'the base stays loaded behind the menu');
  const camx = game.run('G.camx'), camy = game.run('G.camy'), x = cxOf(game);
  hold(game, [], 30);
  assert.deepEqual([game.run('G.camx'), game.run('G.camy'), cxOf(game)], [camx, camy, x], 'the camera and Giga hold still under the menu');
  runPresses(game, ['back']);
  assert.equal(game.run('G.state'), 'hub');
  assert.equal(cxOf(game), 1584, 'ui_back returns Giga to the Trans pad');
  pass('the teleport menu opens over the live base, and ui_back returns to the Trans pad');
}
console.log('Vanguard Base checks passed.');
