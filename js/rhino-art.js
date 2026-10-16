'use strict';
// Recovered native maps build synchronously, including mirrors and flash silhouettes.
function rhinoSprites() {
    if (RHINO_SPRITES)
        return RHINO_SPRITES;
    const pose = (key) => mkSpr(paint(80, 64, p => p.map(RHINO_PIXEL_FRAMES[key], 0, 0, RHINO_PIXEL_PAL), null), 40, 60);
    return RHINO_SPRITES = {
        entry: pose('entry'), idle0: pose('idle0'), idle1: pose('idle1'), warnCharge: pose('warnCharge'), charge: pose('charge'),
        crouch: pose('crouch'), air: pose('air'), command: pose('command'), stun: pose('stun'), death: pose('death'),
    };
}
let RHINO_PORTRAIT = null;
function rhinoPortrait() {
    return RHINO_PORTRAIT || (RHINO_PORTRAIT = mkSpr(paint(40, 40, p => {
        RHINO_PORTRAIT_ROWS.forEach((row, y) => {
            [...row].forEach((cell, x) => { if (cell !== '.')
                p.r(x * 2, y * 2, 2, 2, RHINO_PIXEL_PAL[cell]); });
        });
    }, null), 20, 40));
}
