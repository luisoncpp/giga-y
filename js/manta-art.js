'use strict';
// Approved generated art is embedded as native pixel maps: no image load or first-frame race.
let MANTA_SPRITES = null;
let MANTA_PORTRAIT = null;
function mantaPixelSprite(key, portrait = false) {
    const frame = MANTA_PIXEL_FRAMES[key];
    return mkSpr(paint(portrait ? 40 : 80, portrait ? 40 : 56, p => p.map(frame.rows, frame.x, frame.y, MANTA_PIXEL_PAL), null), portrait ? 20 : 54, portrait ? 40 : 52);
}
function mantaSprites() {
    if (MANTA_SPRITES)
        return MANTA_SPRITES;
    const poses = Object.fromEntries(MANTA_POSE_KEYS.map(key => [key, mantaPixelSprite(key)]));
    // Keep the existing three blade sprites and their projectile contract.
    return MANTA_SPRITES = { ...poses, blade: mantaDraftSprites().blade };
}
function mantaPortrait() {
    return MANTA_PORTRAIT || (MANTA_PORTRAIT = mantaPixelSprite('portrait', true));
}
