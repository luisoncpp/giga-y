'use strict';
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');
const pass = name => console.log('PASS', name);
const tap = (g, key) => g.run(`Input.keyDown={${JSON.stringify(key)}:true};tick();Input.keyDown={};tick();`);
const wait = g => g.run('for(let i=0;i<12;i++)tick()');
const open = (g, mode) => { g.run(`openSaveMenu(${JSON.stringify(mode)})`); wait(g); };
// Accepts the default character on the screen between the slot picker and the story.
const pickCharacter = g => { assert.equal(g.run('G.state'), 'charselect'); wait(g); tap(g, 'Enter'); };
const reload = g => createGame({ storage: Object.fromEntries(g.store) });

{
  const g = createGame({ storage: { novavanguard_save: JSON.stringify({ intro: true, mantis: true, final: true }) } });
  assert.equal(g.run('G.saveSlot'), 1);
  assert.equal(g.run('G.progress.legacyFinal && G.progress.mantis'), true);
  const old = g.store.get('novavanguard_save'), writes = g.writes;
  open(g, 'new');
  assert.equal(g.run('G.saves.slot'), 2, 'prefer an empty slot');
  tap(g, 'ArrowUp'); assert.equal(g.run('G.saves.slot'), 1);
  tap(g, 'ArrowUp'); assert.equal(g.run('G.saves.slot'), 3, 'wrap upward');
  tap(g, 'ArrowDown'); assert.equal(g.run('G.saves.slot'), 1, 'wrap downward');
  tap(g, 'Enter');
  assert.equal(g.run('G.saves.confirm && !G.saves.replace'), true);
  tap(g, 'Enter'); // Cancel is the default.
  assert.equal(g.run('G.saves.confirm'), false);
  tap(g, 'Enter'); tap(g, 'ArrowRight'); tap(g, 'Escape');
  assert.equal(g.run('G.saves.confirm'), false, 'Back dismisses overwrite');
  tap(g, 'Escape');
  assert.equal(g.run('G.state'), 'title');
  assert.equal(g.store.get('novavanguard_save'), old);
  assert.equal(g.writes, writes, 'navigation and cancellation never write');
  assert.equal(g.run('G.saveSlot'), 1);
  pass('legacy Slot 1 retained; picker wraps and cancellation protects occupied slots');
}

{
  const g = createGame();
  open(g, 'new'); tap(g, 'Enter'); pickCharacter(g);
  g.run("G.progress.intro=true; G.progress.collectibles=['heart-fire','tank-health-1'];G.progress.tanks.health1=19;saveGame()");
  const first = g.store.get('novavanguard_save');
  g.run('goTitle()'); open(g, 'new'); tap(g, 'Enter'); pickCharacter(g);
  assert.equal(g.run("G.state==='story' && G.saveSlot===2 && !G.progress.intro"), true);
  // A real clear/reward path, then a permanent pickup: both must use Slot 2.
  g.run("G.stageId='fire';finishStage();startStage('ice');collectPermanent('heart-ice')");
  assert.equal(g.store.get('novavanguard_save'), first);
  const second = g.store.get('novavanguard_save_2');
  assert.equal(JSON.parse(second).mantis, true);
  assert.deepEqual(JSON.parse(second).collectibles, ['heart-ice']);
  g.run('goTitle()'); open(g, 'new'); tap(g, 'Enter'); pickCharacter(g);
  assert.equal(g.run('G.saveSlot'), 3);
  g.run("G.progress.intro=true;G.progress.tortoise=true;saveGame()");
  const third = g.store.get('novavanguard_save_3');
  const r = reload(g); open(r, 'continue');
  tap(r, 'ArrowDown'); tap(r, 'Enter');
  assert.equal(r.run("G.saveSlot===2 && G.state==='stageintro' && G.nextStage==='intro' && G.progress.mantis && hasWeapon(1)"), true);
  r.run('goTitle()'); open(r, 'continue'); tap(r, 'ArrowUp'); tap(r, 'Enter');
  assert.equal(r.run("G.saveSlot===1 && G.state==='hub' && getMaxHP()===30 && G.progress.tanks.health1===19 && !G.progress.mantis"), true);
  r.run('goTitle()'); open(r, 'continue'); tap(r, 'ArrowUp'); tap(r, 'Enter');
  assert.equal(r.run("G.saveSlot===3 && G.state==='hub' && G.progress.tortoise && !G.progress.mantis"), true);
  assert.equal(r.store.get('novavanguard_save'), first);
  assert.equal(r.store.get('novavanguard_save_2'), second);
  assert.equal(r.store.get('novavanguard_save_3'), third);
  pass('three campaigns reload independently; stage/pickup autosaves and Continue use the selected slot');
}

{
  const g = createGame({ storage: { novavanguard_save: '{bad', novavanguard_save_2: JSON.stringify({ version: 2, intro: true, serpent: true }), novavanguard_save_3: JSON.stringify({ version: 99 }) } });
  assert.equal(g.run("titleOpts().includes(SCREEN_TEXT.ui.title.continue)"), true, 'any valid slot exposes Continue');
  const old = g.store.get('novavanguard_save_2');
  open(g, 'continue');
  assert.equal(g.run('G.saves.slot'), 2);
  assert.equal(g.store.get('novavanguard_save_2'), old, 'preview never migrates');
  tap(g, 'ArrowUp'); tap(g, 'Enter');
  assert.equal(g.run("G.state==='saves' && G.saves.message===SCREEN_TEXT.saves.slotUnavailable && G.saveSlot===1"), true);
  tap(g, 'ArrowUp'); tap(g, 'Enter');
  assert.equal(g.run("G.state==='saves' && G.saveSlot===1"), true, 'future version is not loadable');
  tap(g, 'ArrowUp'); tap(g, 'Enter');
  assert.equal(g.run("G.saveSlot===2 && G.state==='hub' && G.progress.serpent"), true);
  assert.equal(JSON.parse(g.store.get('novavanguard_save_2')).version, 3);
  assert.equal(g.store.get('novavanguard_save'), '{bad');
  assert.equal(JSON.parse(g.store.get('novavanguard_save_3')).version, 99);
  pass('corrupt/future slots are isolated; preview is read-only and migration targets only the loaded slot');
}

{
  const g = createGame({ storage: { novavanguard_save: JSON.stringify({ version: 3, intro: true, mantis: true }), novavanguard_input: '{"keys":{}}' } });
  open(g, 'new'); tap(g, 'ArrowUp'); tap(g, 'Enter'); tap(g, 'ArrowRight'); tap(g, 'Enter'); pickCharacter(g);
  assert.equal(g.run("G.state==='story' && G.saveSlot===1 && !G.progress.intro && !G.progress.mantis"), true);
  assert.equal(JSON.parse(g.store.get('novavanguard_save')).intro, false);
  assert.equal(g.store.get('novavanguard_input'), '{"keys":{}}');
  assert.equal(g.store.has('novavanguard_save_2'), false);
  pass('explicit overwrite resets only its slot and preserves shared bindings');
}

{
  const g = createGame({ denyWrite: true });
  open(g, 'new'); tap(g, 'ArrowDown'); tap(g, 'Enter'); pickCharacter(g);
  assert.equal(g.run("G.state==='story' && G.saveSlot===2 && G.saveWarning>0"), true);
  g.run('G.progress.intro=true'); g.options.denyWrite = false;
  assert.equal(g.run('saveGame()'), true);
  assert.equal(g.run('G.saveWarning'), 0);
  assert.equal(g.store.has('novavanguard_save'), false);
  const r = reload(g); open(r, 'continue'); tap(r, 'Enter');
  assert.equal(r.run("G.saveSlot===2 && G.state==='hub'"), true);
  r.options.denyRead = true; r.run('goTitle()'); open(r, 'continue'); tap(r, 'Enter');
  assert.equal(r.run("G.state==='saves' && G.progress.intro && G.saveSlot===2"), true);
  pass('storage denial keeps active progress; later successful autosave recovers the correct slot');
}

{
  const g = createGame();
  g.run("goTitle();G.audioReady=true;G.st=21"); tap(g, 'Enter');
  assert.equal(g.run('G.state'), 'saves', 'title enters slot selection');
  wait(g); tap(g, 'Enter'); pickCharacter(g);
  assert.equal(g.run('G.state'), 'story');
  tap(g, 'Enter');
  assert.equal(g.run("G.state==='stageintro' && G.nextStage==='intro'"), true);
  g.run('goTitle()'); open(g, 'continue'); tap(g, 'ArrowDown'); tap(g, 'Enter');
  assert.equal(g.run("G.state==='saves' && G.saves.message===SCREEN_TEXT.saves.slotUnavailable"), true);
  const writes = g.writes;
  g.run('drawSaveMenu();G.saves.confirm=true;drawSaveMenu()');
  assert.equal(g.writes, writes, 'drawing never saves');
  pass('real keyboard title/story route, empty Continue rejection, and read-only menu rendering');
}
console.log('Save slot checks passed.');
