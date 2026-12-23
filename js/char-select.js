'use strict';
// Character choice for a new game, between the save-slot picker and the story. The slot is written only when a character is
// confirmed, so backing out leaves an occupied slot untouched. The character is part of the save and never changes afterwards.
const CHARACTER_IDS = ['giga', 'one'];
function openCharacterSelect() { G.charSel = 'giga'; G.state = 'charselect'; G.st = 0; SFX('select'); }
function updateCharacterSelect() {
    G.st++;
    if (btnp('ui_back')) {
        G.saves.confirm = false;
        G.saves.replace = false;
        G.state = 'saves';
        G.st = 0;
        SFX('move');
        return;
    }
    if (btnp('ui_left') || btnp('ui_right')) {
        G.charSel = CHARACTER_IDS[(CHARACTER_IDS.indexOf(G.charSel) + 1) % CHARACTER_IDS.length];
        SFX('move');
    }
    if (G.st > 10 && btnp('ui_ok'))
        startNewGame(G.charSel);
}
function drawCharacterSelect() {
    const mid = W >> 1, copy = SCREEN_TEXT.characters;
    starfield(0.3);
    text(copy.title, mid, 18, '#80f0d0', 'center');
    CHARACTER_IDS.forEach((id, i) => {
        const x = UI_OX + 12 + i * 120, on = G.charSel === id, S = characterSprites(0, id);
        panel(x, 36, 112, 106);
        if (on)
            pauseBrackets(x, 36, 112, 106);
        pixelDisc(x + 56, 88, 34, on ? '#262058' : '#141030');
        pixelDisc(x + 56, 88, 26, on ? '#2c2664' : '#181338');
        // The highlighted character shows the attack that sets him apart; the other waits.
        const t = G.st % 120, attacking = on && t >= 70;
        if (id === 'one') { // stands left of centre so the blade has room; the panel clips the widest arc
            ctx.save();
            ctx.beginPath();
            ctx.rect(x + 1, 37, 110, 104);
            ctx.clip();
            if (attacking)
                drawOneDemo(0, t - 70, x + 42, 123, 2);
            else
                drawScaled(S[G.t % 200 < 8 ? 'blink' : 'idle'], x + 42, 123, 2);
            ctx.restore();
        }
        else
            drawScaled(S[attacking && t < 86 ? 'idleS' : G.t % 200 < 8 ? 'blink' : 'idle'], x + 56, 123, 2);
        text((on ? SCREEN_TEXT.symbols.cursor : '') + copy[id].name, x + 56, 129, on ? '#ffffff' : '#8078a8', 'center');
    });
    panel(UI_OX + 12, 148, 232, 48);
    copy[G.charSel].lines.forEach((line, i) => text(line, mid, 155 + i * 12, i ? '#c8c0e8' : '#ffe070', 'center'));
    text(usingPad() ? SCREEN_TEXT.saves.helpPad(bindLabel('jump'), bindLabel('dash')) : SCREEN_TEXT.saves.helpKeyboard, mid, 207, '#9890c0', 'center');
}
