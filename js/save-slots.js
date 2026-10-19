'use strict';
// Title save selection. Persistence stays in core.ts; all autosaves target G.saveSlot.
function openSaveMenu(mode) {
    const preferred = mode === 'new'
        ? SAVE_SLOTS.find(slot => readSaveSlot(slot).status === 'empty')
        : SAVE_SLOTS.find(slot => slot === G.saveSlot && readSaveSlot(slot).status === 'ready')
            || SAVE_SLOTS.find(slot => readSaveSlot(slot).status === 'ready');
    G.saves = { mode, slot: preferred || G.saveSlot, confirm: false, replace: false, message: '' };
    G.state = 'saves';
    G.st = 0;
}
function enterSaveSlot() {
    const menu = G.saves;
    if (menu.mode === 'continue' && !loadGame(menu.slot)) {
        menu.message = SCREEN_TEXT.saves.slotUnavailable;
        SFX('ting');
        return;
    }
    G.saveSlot = menu.slot;
    G.lives = 2;
    G.selCur = 0;
    G.fortressSel = 0;
    G.achQueue = [];
    G.achBanner = null;
    G.hold = null;
    G.gauntlet = null;
    G.rematch = null;
    G.hub = null;
    SFX('select');
    if (menu.mode === 'new') {
        G.progress = defaultProgress();
        saveGame();
        G.state = 'story';
        G.st = 0;
    }
    else if (G.progress.intro)
        startHub('trans', { refill: true });
    else
        goStageIntro('intro');
}
function updateSaveMenu() {
    G.st++;
    const menu = G.saves;
    if (btnp('ui_back')) {
        if (menu.confirm) {
            menu.confirm = false;
            menu.replace = false;
        }
        else {
            G.state = 'title';
            G.st = 0;
        }
        SFX('move');
        return;
    }
    if (menu.confirm) {
        updateSaveReplace();
        return;
    }
    const step = btnp('ui_down') ? 1 : btnp('ui_up') ? -1 : 0;
    if (step) {
        menu.slot = SAVE_SLOTS[(menu.slot - 1 + step + SAVE_SLOTS.length) % SAVE_SLOTS.length];
        menu.message = '';
        SFX('move');
    }
    if (G.st <= 10 || !btnp('ui_ok'))
        return;
    const record = readSaveSlot(menu.slot);
    if (menu.mode === 'new' && record.status !== 'empty') {
        menu.confirm = true;
        menu.replace = false;
        SFX('select');
        return;
    }
    enterSaveSlot();
}
function updateSaveReplace() {
    const menu = G.saves;
    if (btnp('ui_left') || btnp('ui_right') || btnp('ui_up') || btnp('ui_down')) {
        menu.replace = !menu.replace;
        SFX('move');
    }
    if (!btnp('ui_ok'))
        return;
    if (menu.replace)
        enterSaveSlot();
    else {
        menu.confirm = false;
        SFX('move');
    }
}
function saveMilestone(p) {
    if (p.final)
        return SCREEN_TEXT.saves.milestones.final;
    if (p.fortress2)
        return SCREEN_TEXT.saves.milestones.works;
    if (p.fortress1)
        return SCREEN_TEXT.saves.milestones.ramparts;
    if (p.legacyFinal)
        return SCREEN_TEXT.saves.milestones.legacy;
    return p.intro ? SCREEN_TEXT.saves.milestones.base : SCREEN_TEXT.stages.intro;
}
function drawSaveSlot(slot) {
    const y = 40 + (slot - 1) * 49, selected = G.saves.slot === slot;
    const record = readSaveSlot(slot);
    panel(12, y, 232, 44);
    if (selected)
        pauseBrackets(12, y, 232, 44);
    const col = selected ? '#ffffff' : '#9890c0';
    text((selected ? SCREEN_TEXT.symbols.cursor : '') + SCREEN_TEXT.format.slot(slot), 20, y + 6, col);
    if (record.status !== 'ready') {
        const label = record.status === 'empty' ? SCREEN_TEXT.saves.empty : record.status === 'invalid' ? SCREEN_TEXT.saves.unreadable : SCREEN_TEXT.saves.storageUnavailable;
        text(label, 128, y + 24, record.status === 'empty' ? '#8078a8' : '#ffb060', 'center');
        return;
    }
    const p = record.progress, count = (prefix) => p.collectibles.filter(id => id.startsWith(prefix)).length;
    text(saveMilestone(p), 236, y + 6, '#80f0d0', 'right');
    text(SCREEN_TEXT.format.saveMasters(MASTER_KEYS.filter(k => p[k]).length, p.rematches.length), 24, y + 20, col);
    text(SCREEN_TEXT.format.saveCollectibles(count('heart-'), count('armor-')), 24, y + 31, '#9890c0');
}
function drawSaveReplace() {
    panel(20, 69, 216, 90);
    text(SCREEN_TEXT.format.replaceSlot(G.saves.slot), 128, 80, '#ffe070', 'center');
    text(SCREEN_TEXT.saves.replacementWarning, 128, 98, '#c8c0e8', 'center');
    text((G.saves.replace ? '' : SCREEN_TEXT.symbols.cursor) + SCREEN_TEXT.saves.cancel, 86, 132, G.saves.replace ? '#8078a8' : '#ffffff', 'center');
    text((G.saves.replace ? SCREEN_TEXT.symbols.cursor : '') + SCREEN_TEXT.saves.replace, 174, 132, G.saves.replace ? '#ffffff' : '#8078a8', 'center');
}
function drawSaveMenu() {
    starfield(0.3);
    text(G.saves.mode === 'new' ? SCREEN_TEXT.saves.newTitle : SCREEN_TEXT.saves.continueTitle, 128, 18, '#80f0d0', 'center');
    for (const slot of SAVE_SLOTS)
        drawSaveSlot(slot);
    if (G.saves.confirm)
        drawSaveReplace();
    if (G.saves.message)
        text(G.saves.message, 128, 189, '#ffb060', 'center');
    const help = usingPad() ? SCREEN_TEXT.saves.helpPad(bindLabel('jump'), bindLabel('dash')) : SCREEN_TEXT.saves.helpKeyboard;
    text(help, 128, 207, '#9890c0', 'center');
}
