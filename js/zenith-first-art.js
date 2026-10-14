'use strict';
// First-form native pixels, recovered with actual checkerboard references.
// Transparent padding keeps the long dash cape intact; physics remains 20x42.
function zenithSprites() {
    if (SPR.boss.zenith)
        return SPR.boss.zenith;
    const frame = (key) => {
        const data = ZENITH_FIRST_FRAMES[key];
        return mkSpr(paint(96, 64, p => p.map(data.rows, data.x, data.y, ZENITH_FIRST_PAL), null), 48, 54);
    };
    return SPR.boss.zenith = {
        idle: frame('idle'), ready: frame('ready'), dash: frame('dash'),
        cast: frame('cast'), orbit: frame('orbit'), hurt: frame('hurt'),
    };
}
// Pose selection is render-only; attack clocks, invulnerability and shots are unchanged.
function zenithFirstPose(b) {
    const s = b.firstS;
    if (b.inv > 0 || b.state === 'dying')
        return s.hurt;
    if (b.ai === 'dash')
        return b.aiT < 24 ? s.ready : s.dash;
    if (b.ai === 'orbs' && b.aiT >= 5)
        return s.orbit;
    if (b.ai === 'spread' && b.aiT > 8)
        return b.aiT < 24 ? s.orbit : s.cast;
    return s.idle;
}
