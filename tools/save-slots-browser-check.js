'use strict';
// Loaded only by browser-smoke.html, whose iframe replaces storage with validationStore.
// Keyboard events enter through the actual listeners; pad events use the browser poll path.
window.checkSaveSlotsBrowser = function () {
  const assert = (ok, label) => { if (!ok) throw Error(label); };
  const draw = () => { STATES[G.state][1](); present(); };
  const tap = code => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code })); tick();
    window.dispatchEvent(new KeyboardEvent('keyup', { code })); tick();
  };
  const wait = () => { for (let i = 0; i < 24; i++) tick(); };
  const before = new Map(validationStore);
  const getPads = navigator.getGamepads;
  try {
    for (const slot of SAVE_SLOTS) validationStore.delete(saveSlotKey(slot));
    G.progress = defaultProgress(); G.saveSlot = 1; G.audioReady = true;
    goTitle(); wait(); tap('Enter');
    assert(G.state === 'saves' && G.saves.slot === 1, 'title opens picker'); draw();
    wait(); tap('Enter'); draw(); wait(); tap('Enter');
    assert(G.state === 'story' && G.saveSlot === 1, 'empty slot starts story');
    tap('Enter'); assert(G.state === 'stageintro', 'story starts intro');
    G.progress.intro = true; G.progress.mantis = true; saveGame();
    const first = validationStore.get(saveSlotKey(1));
    goTitle(); wait(); tap('Enter'); wait(); draw();
    assert(G.saves.slot === 2, 'new campaign prefers second slot');
    tap('ArrowUp'); tap('Enter'); draw();
    assert(G.saves.confirm && !G.saves.replace, 'replacement defaults to Cancel');
    tap('Enter'); tap('Escape');
    assert(G.state === 'title' && validationStore.get(saveSlotKey(1)) === first, 'Cancel preserves save');
    wait(); tap('Enter'); wait(); tap('Enter'); wait(); tap('Enter');
    assert(G.saveSlot === 2 && !G.progress.intro, 'second campaign is independent');
    G.stageId = 'ice'; finishStage();
    assert(JSON.parse(validationStore.get(saveSlotKey(2))).tortoise, 'clear saves Slot 2');
    assert(validationStore.get(saveSlotKey(1)) === first, 'clear preserves Slot 1');
    goTitle(); wait(); tap('ArrowDown'); tap('Enter'); wait(); tap('ArrowUp'); tap('Enter');
    assert(G.state === 'hub' && G.saveSlot === 1 && G.progress.mantis && !G.progress.tortoise, 'Continue loads Slot 1 into the base');
    openPause('hub'); draw(); tap('Escape');
    assert(G.state === 'hub', 'pause resumes');
    goTitle(); openSaveMenu('continue'); wait();
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
    const pad = { index: 0, connected: true, mapping: 'standard', id: 'Validation pad', buttons, axes: [0, 0] };
    navigator.getGamepads = () => [pad]; tick();
    const padTap = index => { buttons[index] = { pressed: true, value: 1 }; tick(); buttons[index] = { pressed: false, value: 0 }; tick(); };
    padTap(13); assert(G.saves.slot === 2, 'D-pad moves focus');
    padTap(0); assert(G.saveSlot === 2 && G.state === 'stageintro', 'pad Continue loads Slot 2');
    openSaveMenu('new'); wait(); padTap(12); // empty Slot 3 -> occupied Slot 2
    padTap(0); assert(G.saves.confirm && !G.saves.replace, 'pad opens replacement');
    padTap(15); padTap(1); assert(!G.saves.confirm, 'pad Back cancels replacement');
    pad.connected = false; navigator.getGamepads = getPads; tick();
    // Stable visual fixture: longest milestone + representative inventory + an empty slot.
    const complete = defaultProgress();
    for (const field of PROGRESS_FIELDS) complete[field] = true;
    complete.collectibles = COLLECTIBLE_IDS.slice(); complete.rematches = MASTER_KEYS.slice();
    validationStore.set(saveSlotKey(1), JSON.stringify(complete));
    G.saveSlot = 1; openSaveMenu('continue'); draw();
    assert(window.validationErrors.length === 0, 'no browser errors');
    return 'PASS save slots: DOM keyboard title/story, Cancel, isolated clears, Continue to base, pause, polled D-pad/confirm/Back, canvas rendering.\nSimulated controller; physical hardware not exercised.\nBrowser errors: 0';
  } catch (e) {
    validationStore.clear(); for (const [key, value] of before) validationStore.set(key, value);
    throw e;
  } finally {
    navigator.getGamepads = getPads;
  }
};
