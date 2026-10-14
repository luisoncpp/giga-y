'use strict';
// Charge glow meets the lowered casting palm; projectile simulation keeps its existing origins.
const ZENITH_SECOND_CHARGE_Y = 18;
// Checkerboard-guided native poses registered by their stable reactor; padding preserves native scale.
function zenithSecondSprites() {
    if (SPR.boss.zenithSecond)
        return SPR.boss.zenithSecond;
    const frame = (key) => {
        const data = ZENITH_SECOND_FRAMES[key];
        return mkSpr(paint(96, 96, p => p.map(data.rows, data.x, data.y, ZENITH_SECOND_PAL), null), 48, 80);
    };
    return SPR.boss.zenithSecond = {
        idle: frame('idle'), cast: frame('cast'), dash: frame('dash'),
        float: frame('float'), hurt: frame('hurt'),
    };
}
// Pose choice is presentation-only; phase-two attack clocks and the hitbox stay in Zenith.
function zenithSecondPose(b) {
    const s = b.secondS;
    if (b.inv > 0 || b.state === 'dying')
        return s.hurt;
    if (b.ai === 'laser' && b.aiT > 40)
        return s.cast;
    if (b.ai === 'dive' && b.aiT >= 24)
        return s.dash;
    if (b.ai === 'rest')
        return s.idle;
    return s.float;
}
