'use strict';
// Recovered native pixels build synchronously; no external image decoding at stage entry.
function tortoiseSprites() {
    if (SPR.boss.tortoise)
        return SPR.boss.tortoise;
    const pose = (key) => {
        const f = TORTOISE_PIXEL_FRAMES[key];
        return mkSpr(paint(64, 64, p => p.map(f.rows, f.x, f.y, TORTOISE_PIXEL_PAL), null), 32, 54);
    };
    return SPR.boss.tortoise = {
        idle: pose('idle'), walk: pose('walk'), shoot: pose('shoot'), stomp: pose('stomp'),
        shell0: pose('shell0'), shell1: pose('shell1'), warnSpikes: pose('warnSpikes'),
        warnSpinOpen: pose('warnSpinOpen'), warnSpin: pose('warnSpin'), warnStomp: pose('warnStomp'),
    };
}
let TORTOISE_PORTRAIT = null;
function tortoisePortrait() {
    return TORTOISE_PORTRAIT || (TORTOISE_PORTRAIT = mkSpr(paint(40, 40, p => {
        TORTOISE_PORTRAIT_ROWS.forEach((row, y) => {
            [...row].forEach((cell, x) => { if (cell !== '.')
                p.r(x * 2, y * 2, 2, 2, TORTOISE_PIXEL_PAL[cell]); });
        });
    }, null), 20, 40));
}
