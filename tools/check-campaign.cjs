'use strict';
const assert = require('node:assert/strict');
const { createGame } = require('./game-harness.cjs');

const json = (game, expression) => JSON.parse(game.run(`JSON.stringify(${expression})`));
const migratedLegacy = { intro: true, mantis: true, tortoise: false, serpent: true, final: true };
const pass = name => console.log('PASS', name);

{
  const game = createGame();
  const fresh = json(game, 'G.progress');
  assert.equal(fresh.version, 3);
  assert.equal(fresh.gateOnline, false);
  assert.deepEqual(fresh.rematches, []);
  assert.deepEqual(fresh.achievements, []);
  assert.deepEqual(fresh.collectibles, []);
  assert.deepEqual(fresh.tanks, { health1: 0, health2: 0, ammo: 0 });
  assert.equal(game.run("Object.keys(LEVEL_DATA).filter(id=>LEVEL_DATA[id].campaign.category==='master').length"), 8);
  assert.equal(game.run("Object.keys(LEVEL_DATA).every(id=>stageHasMap(id)===Array.isArray(LEVEL_DATA[id].chunks))"), true);
  game.run("delete LEVEL_DATA.wind.chunks"); // Deliberate unavailable-content fixture, independent of delivered maps.
  assert.throws(() => game.run("loadLevel('wind')"), /Stage map is not available/);
  pass('clean v2 record, stage registry and unavailable-map guard');
}

{
  const game = createGame({ storage: { novavanguard_save: JSON.stringify(migratedLegacy) } });
  const p = json(game, 'G.progress');
  assert.equal(p.version, 3);
  assert.equal(p.intro, true);
  assert.equal(p.mantis, true);
  assert.equal(p.tortoise, false);
  assert.equal(p.serpent, true);
  assert.equal(p.legacyFinal, true);
  assert.equal(p.final, false);
  assert.equal(game.writes, 1);
  assert.equal(JSON.parse(game.store.get('novavanguard_save')).version, 3);
  pass('legacy migration retains only original clears and remembers old finale');
}

{
  const game = createGame({ storage: { novavanguard_save: JSON.stringify({ version: 1, intro: true, mantis: true, final: true }) }, denyWrite: true });
  assert.equal(game.run('hasSave()'), true);
  assert.equal(game.run('G.progress.legacyFinal'), true);
  assert.equal(game.run('G.progress.final'), false);
  assert.equal(game.run('G.saveWarning'), 180);
  assert.equal(game.writes, 0);
  game.options.denyWrite = false;
  assert.equal(game.run('saveGame()'), true);
  assert.equal(game.run('G.saveWarning'), 0);
  assert.equal(game.writes, 1);
  pass('migration survives denied writes and successful later write clears warning');
}

{
  for (const raw of ['null', '[]', '{broken', '{"version":4,"intro":true}']) {
    const game = createGame({ storage: { novavanguard_save: raw } });
    assert.equal(game.run('hasSave()'), false, raw);
    assert.equal(game.run('G.progress.version'), 3);
  }
  const denied = createGame({ storage: { novavanguard_save: JSON.stringify(migratedLegacy) }, denyRead: true });
  assert.equal(denied.run('hasSave()'), false);
  assert.equal(denied.run('G.progress.intro'), false);
  pass('invalid, future, and unavailable reads hide Continue without replacing defaults');
}

{
  const record = {
    version: 2, intro: true,
    mantis: true, tortoise: true, serpent: true, raptor: true, rhino: true, manta: true, hornet: true, beetle: true,
    fortress1: true, fortress2: true, final: true,
    collectibles: ['heart-fire', 'heart-fire', 'heart-ice', 'tank-health-1', 'tank-ammo', 'unknown'],
    tanks: { health1: 100, health2: 8, ammo: 28.8 },
  };
  const game = createGame({ storage: { novavanguard_save: JSON.stringify(record) } });
  const p = json(game, 'G.progress');
  assert.deepEqual(p.collectibles, ['heart-fire', 'heart-ice', 'tank-ammo', 'tank-health-1']);
  assert.deepEqual(p.tanks, { health1: 32, health2: 0, ammo: 28 });
  assert.equal(game.run("(28 + 2 * G.progress.collectibles.filter(id=>id.startsWith('heart-')).length)"), 32);
  const inconsistent = createGame({ storage: { novavanguard_save: JSON.stringify({ version: 2, intro: true, fortress1: true, fortress2: true, final: true }) } });
  assert.deepEqual(json(inconsistent, 'G.progress').final, false);
  pass('v2 normalization deduplicates ownership, bounds tanks, and repairs fortress clears');
}

{
  const game = createGame();
  game.run("G.progress.intro=true");
  assert.equal(game.run("isStageUnlocked('wind')"), true);
  assert.equal(game.run("isStageUnlocked('fortress1')"), false);
  game.run("for(const field of masterClearFields()) G.progress[field]=true");
  assert.equal(game.run("isStageUnlocked('fortress1')"), true);
  assert.equal(game.run("isStageUnlocked('fortress2')"), false);
  game.run("G.progress.fortress1=true; LEVEL_DATA.fortress1.chunks=[]; LEVEL_DATA.fortress2.chunks=[]; LEVEL_DATA.final.campaign.compatibilityFinal=false");
  assert.equal(game.run("isStageUnlocked('fortress2')"), true);
  assert.equal(game.run("isStageUnlocked('final')"), false);
  game.run('G.progress.fortress2=true');
  assert.equal(game.run("isStageUnlocked('final')"), true);
  pass('target metadata unlocks all masters, sequential fortress, then expanded finale');
}

{
  const game = createGame({ storage: { novavanguard_save: JSON.stringify({ version: 2, mantis: true }) } });
  const bootWrites = game.writes; // the v2 record is rewritten as v3 at boot
  game.run("G.audioReady=true; G.st=20; G.titleSel=0; Input.keyHit.Enter=true; inputUpdate(); updateTitle()");
  assert.equal(game.run("G.state==='saves' && G.saves.slot===2"), true);
  assert.equal(game.writes, bootWrites, 'opening the slot picker never writes');
  game.run("G.st=20; updateSaveMenu()");
  assert.equal(game.writes, bootWrites, 'choosing a slot never writes before the character is confirmed');
  game.run("G.st=20; updateCharacterSelect()");
  const saved = JSON.parse(game.store.get('novavanguard_save_2'));
  assert.equal(game.run("G.state==='story'"), true);
  assert.equal(saved.version, 3);
  assert.equal(saved.mantis, false);
  assert.equal(saved.intro, false);
  assert.equal(game.writes - bootWrites, 1);
  const denied = createGame({ denyWrite: true });
  denied.run("G.audioReady=true; G.st=20; G.titleSel=0; Input.keyHit.Enter=true; inputUpdate(); updateTitle()");
  denied.run("G.st=20; updateSaveMenu(); G.st=20; updateCharacterSelect()");
  assert.equal(denied.run("G.state==='story'"), true);
  assert.equal(denied.run('G.saveWarning'), 180);
  assert.equal(denied.run('G.progress.mantis'), false);
  pass('New Game writes the chosen empty slot, including in-memory play when writes are denied');
}

{
  const game = createGame();
  game.run("G.stageId='fire'; finishStage()");
  assert.equal(game.run("G.state==='weaponget' && G.wg===1 && G.progress.mantis"), true);
  game.run("G.progress=defaultProgress(); G.progress.intro=true; for(const field of masterClearFields()) G.progress[field]=true; G.wg=3; LEVEL_DATA.fortress2.chunks=[]; G.stageId='fortress1'; finishStage()");
  assert.equal(game.run("G.state==='stageintro' && G.nextStage==='fortress2' && G.wg===3 && G.progress.fortress1"), true);
  game.run("G.progress.fortress1=true; G.stageId='fortress2'; finishStage()");
  assert.equal(game.run("G.state==='stageintro' && G.nextStage==='final' && G.wg===3 && G.progress.fortress2"), true);
  const legacy = createGame();
  if (legacy.run("LEVEL_DATA.final.campaign.compatibilityFinal && !fortressContentAvailable()")) {
    legacy.run("G.progress.intro=true; for(const id of availableMasterStages()) G.progress[LEVEL_DATA[id].campaign.clearField]=true; G.stageId='final'; finishStage()");
    assert.equal(legacy.run("G.state==='ending' && G.progress.legacyFinal && !G.progress.final"), true);
  } else {
    legacy.run("G.progress.intro=true;for(const field of masterClearFields())G.progress[field]=true;G.progress.fortress1=true;G.progress.fortress2=true;G.stageId='final';finishStage()");
    assert.equal(legacy.run("G.state==='ending' && G.progress.final"), true);
  }
  pass('stage clear uses metadata rewards and advances fortress without a weapon reward');
}

console.log('Campaign checks passed.');
