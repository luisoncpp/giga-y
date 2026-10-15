'use strict';
// ---------- Trans Server teleport menu: an MMZ-style overlay drawn over the live base ----------
// The operator opens this screen with G.state 'select'. The base stays loaded and drawn behind it (drawSelect() calls
// drawWorld()), so the menu is a HUD of eight portraits: four along the top and four along the bottom, framing the room.
// Frames share the approved base trim. drawBossBust() is shared with the Simulator Bay monitors.
const MENU_STAGES = ['fire', 'ice', 'elec', 'wind', 'earth', 'water', 'nature', 'gravity'];
const MENU_SHORT = {
    fire: 'FOUNDRY', ice: 'GLACIER', elec: 'REACTOR', wind: 'TURBINE',
    earth: 'QUARRY', water: 'AQUEDUCT', nature: 'BIOFORGE', gravity: 'ORBIT',
};
// Backdrop crop overrides per stage ([x, y] in the theme layers), for a stage whose default crop shows only empty sky.
const MENU_VIEW = {};
let menuRamp = BASE.trim;
const MENU_CUE = '#d8f060';
const menuThemeOf = (stage) => BOSS_DISPLAY[LEVEL_DATA[stage].boss].theme;
const menuCleared = (stage) => !!G.progress[LEVEL_DATA[stage].campaign.clearField];
// A boss bust clipped to a w x h window centred on screen x `cxScreen`. The portrait offsets were tuned for 48 px, so a
// shorter window stays centred on the same part of the sprite.
function drawBossBust(boss, cxScreen, top, w, h, flip, tint = null) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(cxScreen - w / 2, top, w, h);
    ctx.clip();
    drawSpr(bossSprite(boss), cxScreen, top + BOSS_DISPLAY[boss].portraitY - (48 - h) / 2, flip, tint);
    ctx.restore();
}
// The menu's lazy art: each stage's backdrop theme, then its boss bust. updateTitle() runs one a tick, so the first opening of
// the Trans Server after a reload does not pay for all eight in its opening frames.
const menuWarmSteps = MENU_STAGES.flatMap(stage => [() => buildTheme(menuThemeOf(stage)), () => bossSprite(LEVEL_DATA[stage].boss)]);
let menuWarmIdx = 0;
function menuWarmStep() { if (menuWarmIdx < menuWarmSteps.length)
    menuWarmSteps[menuWarmIdx++](); }
// Builds at most one theme per tick, the selected slot's first, so opening the menu never costs more than one build a frame.
function menuBuildStep() {
    const order = [G.selCur, ...MENU_STAGES.map((_, i) => i).filter(i => i !== G.selCur)];
    const next = order.map(i => menuThemeOf(MENU_STAGES[i])).find(t => !THEMES[t].built);
    if (next)
        buildTheme(next);
}
// Input on the grid: left and right wrap within a row, up and down switch rows, confirm launches a mission.
function updateTeleportMenu() {
    menuBuildStep();
    let col = G.selCur % 4, row = G.selCur >> 2;
    if (btnp('ui_left'))
        col = (col + 3) % 4;
    if (btnp('ui_right'))
        col = (col + 1) % 4;
    if (btnp('ui_up') || btnp('ui_down'))
        row ^= 1;
    const c = row * 4 + col;
    if (c !== G.selCur) {
        G.selCur = c;
        G.selectMessage = '';
        G.selectMessageT = 0;
        SFX('move');
    }
    if (btnp('ui_back')) {
        leaveSelect();
        return;
    }
    if (!(G.st > 15 && (btnp('ui_ok') || btnp('shoot'))))
        return;
    const id = MENU_STAGES[c];
    if (!isStageUnlocked(id)) {
        selectFeedback('CLEAR INTRO FIRST');
        return;
    }
    if (!canLaunchStage(id)) {
        selectFeedback('MISSION UNAVAILABLE');
        return;
    }
    goStageIntro(id);
}
function drawTeleportMenu() {
    const slide = G.st < 10 ? (10 - G.st) * 5 : 0; // the rows slide in from the screen edges on entry
    for (let i = 0; i < MENU_STAGES.length; i++) {
        const x = 4 + (i % 4) * 63;
        drawMenuPortrait(i, x, i < 4 ? 2 - slide : 177 + slide);
    }
    if (G.st >= 10)
        drawMenuPlate();
}
// The stage name and status, on an opaque plate between the rows (above the room's stage monitors).
function drawMenuPlate() {
    const stage = MENU_STAGES[G.selCur];
    panel(64, 52, 128, 24);
    text(BOSS_DISPLAY[LEVEL_DATA[stage].boss].name, 128, 56, '#ffffff', 'center');
    text(G.selectMessage || MENU_SHORT[stage] + (menuCleared(stage) ? ' / CLEAR' : ''), 128, 66, G.selectMessage ? '#ffe070' : '#9890c0', 'center');
}
// One 60x46 portrait: bevelled frame, backdrop crop (or a plain fill until its theme is built), bust and CLEAR stamp.
function drawMenuPortrait(i, x, y) {
    const stage = MENU_STAGES[i], cleared = menuCleared(stage);
    ctx.fillStyle = menuRamp.k;
    ctx.fillRect(x, y, 60, 46);
    ctx.fillStyle = menuRamp.l;
    ctx.fillRect(x + 1, y + 1, 58, 1);
    ctx.fillRect(x + 1, y + 1, 1, 44);
    ctx.fillStyle = menuRamp.d;
    ctx.fillRect(x + 1, y + 44, 58, 1);
    ctx.fillRect(x + 58, y + 1, 1, 44);
    ctx.fillStyle = menuRamp.b;
    ctx.fillRect(x + 2, y + 2, 56, 42);
    const theme = THEMES[menuThemeOf(stage)];
    if (theme.built)
        drawMenuBackdrop(theme, stage, i, x + 2, y + 2);
    drawBossBust(LEVEL_DATA[stage].boss, x + 30, y + 2, 56, 42, true, cleared ? '#5a5a70' : null);
    if (cleared) {
        ctx.fillStyle = menuRamp.k;
        ctx.fillRect(x + 14, y + 33, 32, 7);
        text('CLEAR', x + 30, y + 34, '#ffffff', 'center');
    }
    if (G.selCur === i)
        drawMenuBrackets(x, y);
}
// The sky, far and mid layers of the stage's theme, cropped at the same place in each (the crop walks across by slot).
function drawMenuBackdrop(th, stage, i, x, y) {
    for (const layer of [th.skyC, th.farC, th.midC]) {
        const [sx, sy] = MENU_VIEW[stage] || [(i * 61) % (layer.width - 56), Math.round((layer.height - 42) * 0.55)];
        ctx.drawImage(layer, sx, sy, 56, 42, x, y, 56, 42);
    }
}
// Four L brackets, 10 px arms and 2 px thick at the frame corners; the frame pulses one pixel outward.
function drawMenuBrackets(x, y) {
    const p = (G.st >> 3) & 1, x0 = x - 1 - p, y0 = y - 1 - p, x1 = x + 60 + p, y1 = y + 46 + p, L = 10, T = 2;
    ctx.fillStyle = MENU_CUE;
    ctx.fillRect(x0, y0, L, T);
    ctx.fillRect(x0, y0, T, L);
    ctx.fillRect(x1 - L, y0, L, T);
    ctx.fillRect(x1 - T, y0, T, L);
    ctx.fillRect(x0, y1 - T, L, T);
    ctx.fillRect(x0, y1 - L, T, L);
    ctx.fillRect(x1 - L, y1 - T, L, T);
    ctx.fillRect(x1 - T, y1 - L, T, L);
}
