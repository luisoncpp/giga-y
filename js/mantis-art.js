'use strict';
// Recovered native pixels build synchronously; no PNG decoding at stage entry.
function mantisSprites() {
    if (SPR.boss.mantis)
        return SPR.boss.mantis;
    const pose = (key) => mkSpr(paint(96, 72, p => p.map(MANTIS_PIXEL_FRAMES[key], 0, 0, MANTIS_PIXEL_PAL), null), 48, 62);
    return SPR.boss.mantis = {
        idle: pose('idle'), hop: pose('hop'), slash: pose('slash'), throw: pose('throw'), hurt: pose('hurt'),
        warnHop: pose('warnHop'), warnSlash: pose('warnSlash'), warnCrescent: pose('warnCrescent'), warnLeap: pose('warnLeap'),
    };
}
let MANTIS_PORTRAIT = null;
function mantisPortrait() {
    return MANTIS_PORTRAIT || (MANTIS_PORTRAIT = mkSpr(paint(40, 40, p => {
        MANTIS_PORTRAIT_ROWS.forEach((row, y) => {
            [...row].forEach((cell, x) => { if (cell !== '.')
                p.r(x * 2, y * 2, 2, 2, MANTIS_PIXEL_PAL[cell]); });
        });
    }, null), 20, 40));
}
