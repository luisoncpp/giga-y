'use strict';
// ---------- HUD: SNES-style gauges, drawn at logical resolution ----------
// Gauges sit in bevelled steel housings with recessed wells, lit top-left, and each two-pixel unit has a dark seam, a
// highlight and a shaded body. Icons sit in small sockets. Housings and icons are cached canvases; every fill is a pure
// function of the value passed in and the world clock G.t, so drawing never changes gameplay state.
const HUD_STEEL = { ol: '#07061a', hi: '#9a96d0', mid: '#4c4a8a', lo: '#1e1c4a', well: '#0a0820', wellHi: '#23214a', wellLo: '#15133a' };
const HUD_HEALTH = { seam: '#5a2e06', hi: '#fffbe0', body: '#f4b43a', shade: '#b8600e', off: '#1d1a40', offSeam: '#0c0a24' };
const HUD_BOSS = { seam: '#4a0c1e', hi: '#ffd0dc', body: '#e8345c', shade: '#7a1030', off: '#1d1a40', offSeam: '#0c0a24' };
const HUD_BOSS_PAL = { o: '#1c0814', w: '#f4a8bc', W: '#ffe6ec', k: '#2a0614', e: '#ffd23c', r: '#c01c44' };
const HUD_BOSS_ROWS = [
    '....oooo....',
    '..oowwwwoo..',
    '.owWWWWWWwo.',
    '.owWWWWWWwo.',
    '.owkkWWkkwo.',
    '.owkeWWekwo.',
    '.owWWrrWWwo.',
    '..owWWWWwo..',
    '...oWoWoWo..',
    '....oooo....',
];
const HUD_ICONS = {};
const HUD_HOUSINGS = {};
const HUD_GAUGE_X = { hp: 4, weapon: 20, boss: BOSS_W - 16 };
const HUD_TOP = 12;
const HUD_LIVES_Y = 130;
// Gauge height for a value of `max` units: two rows per unit plus the housing margins.
const gaugeHeight = (max) => max * 2 + 6;
// Housing of w x h: outline, lit top/left bevel, shaded bottom/right bevel and a recessed well.
function hudHousing(w, h) {
    const key = w + 'x' + h;
    if (HUD_HOUSINGS[key])
        return HUD_HOUSINGS[key];
    const c = paint(w, h, p => {
        p.r(0, 0, w, h, HUD_STEEL.ol);
        p.r(1, 1, w - 2, h - 2, HUD_STEEL.mid);
        p.hl(1, 1, w - 2, HUD_STEEL.hi);
        p.vl(1, 1, 1, HUD_STEEL.hi);
        p.hl(1, h - 2, w - 2, HUD_STEEL.lo);
        p.vl(w - 2, 1, 1, HUD_STEEL.lo);
        p.r(2, 2, w - 4, h - 4, HUD_STEEL.well);
        p.hl(2, 2, w - 4, HUD_STEEL.wellLo);
        p.vl(2, 2, 1, HUD_STEEL.wellLo);
        p.hl(2, h - 3, w - 4, HUD_STEEL.wellHi);
        // Chamfered corners: the outer pixel is cut and its diagonal neighbour takes the outline.
        p.g.clearRect(0, 0, 1, 1);
        p.g.clearRect(w - 1, 0, 1, 1);
        p.g.clearRect(0, h - 1, 1, 1);
        p.g.clearRect(w - 1, h - 1, 1, 1);
        p.px(1, 1, HUD_STEEL.ol);
        p.px(w - 2, 1, HUD_STEEL.ol);
        p.px(1, h - 2, HUD_STEEL.ol);
        p.px(w - 2, h - 2, HUD_STEEL.ol);
    }, null);
    return HUD_HOUSINGS[key] = c;
}
// Boss emblem: a skull in the boss palette, built once from its pixel map.
function hudBossIcon() {
    if (!HUD_ICONS.boss)
        HUD_ICONS.boss = mkSpr(paint(12, 10, p => p.map(HUD_BOSS_ROWS, 0, 0, HUD_BOSS_PAL), null), 6, 5);
    return HUD_ICONS.boss;
}
// A socket is a 16 x 16 housing with its icon centred in the well.
function drawSocket(x, y, icon) {
    ctx.drawImage(hudHousing(16, 16), x, y);
    drawSprCentred(icon, x + 8, y + 8);
}
function drawSprCentred(s, cx, cy) {
    drawSpr(s, Math.round(cx - s.w / 2 + s.ax), Math.round(cy - s.h / 2 + s.ay));
}
// One gauge: housing, then `max` units counted from the bottom. Lit units show their body; a glint band climbs the lit
// units every 120 ticks.
function drawGauge(x, y, val, max, pal) {
    const h = gaugeHeight(max), lit = clamp(Math.round(val), 0, max);
    ctx.drawImage(hudHousing(12, h), x, y);
    const glint = Math.floor((G.t % 120) / 120 * (lit + 6)) - 3;
    for (let i = 0; i < max; i++) {
        const ux = x + 3, uy = y + h - 5 - i * 2;
        ctx.fillStyle = i < lit ? pal.seam : pal.offSeam;
        ctx.fillRect(ux, uy, 6, 1);
        if (i >= lit) {
            ctx.fillStyle = pal.off;
            ctx.fillRect(ux, uy + 1, 6, 1);
            continue;
        }
        ctx.fillStyle = i === glint ? '#ffffff' : pal.hi;
        ctx.fillRect(ux, uy + 1, 1, 1);
        ctx.fillStyle = i === glint ? '#ffffff' : pal.body;
        ctx.fillRect(ux + 1, uy + 1, 4, 1);
        ctx.fillStyle = pal.shade;
        ctx.fillRect(ux + 5, uy + 1, 1, 1);
    }
}
// Weapon energy uses the weapon's own palette: light, body and dark tones from HERO_PALS.
function weaponGaugePal(weapon) {
    const P = HERO_PALS[WPN[weapon].palette];
    return { seam: shade(P[0], 0.4), hi: P[1], body: P[0], shade: P[2], off: '#1d1a40', offSeam: '#0c0a24' };
}
function drawLives() {
    const x = HUD_GAUGE_X.hp - 2, w = 20;
    ctx.drawImage(hudHousing(w, 11), x, HUD_LIVES_Y);
    text(SCREEN_TEXT.format.lives(Math.max(0, G.lives)), x + w / 2, HUD_LIVES_Y + 2, '#ffe070', 'center', null);
}
// Player 2's gauges, on the right edge of the screen: over the play field, or in the pillar beside a 4:3 boss arena.
function drawPartnerHUD() {
    if (!G.partner)
        return;
    asPlayer(G.partner, () => {
        const P = G.player, x = W - 16, iconY = HUD_TOP + gaugeHeight(P.maxhp) + 2;
        drawGauge(x, HUD_TOP, P.hp, P.maxhp, HUD_HEALTH);
        drawSocket(x - 2, iconY, isOne() ? oneIconSprites().life : SPR.lifeIcon);
        text(SCREEN_TEXT.format.player2, x + 6, iconY + 19, '#80f0d0', 'center');
        if (P.weapon <= 0)
            return;
        drawGauge(x - 16, HUD_TOP, G.energy[P.weapon], 28, weaponGaugePal(P.weapon));
        drawSocket(x - 18, HUD_TOP + gaugeHeight(28) + 2, weaponIcon(P.weapon));
    });
}
function drawHUD() {
    const P = G.player;
    const hpH = gaugeHeight(P.maxhp);
    drawGauge(HUD_GAUGE_X.hp, HUD_TOP, P.hp, P.maxhp, HUD_HEALTH);
    drawSocket(HUD_GAUGE_X.hp - 2, HUD_TOP + hpH + 2, isOne() ? oneIconSprites().life : SPR.lifeIcon);
    drawLives();
    if (P.weapon > 0) {
        drawGauge(HUD_GAUGE_X.weapon, HUD_TOP, G.energy[P.weapon], 28, weaponGaugePal(P.weapon));
        drawSocket(HUD_GAUGE_X.weapon - 2, HUD_TOP + gaugeHeight(28) + 2, weaponIcon(P.weapon));
    }
    const B = G.boss;
    if (B && (G.phase === 'bossintro' || G.phase === 'boss' || G.phase === 'victory')) {
        const bossX = activeViewW() - 16;
        drawGauge(bossX, HUD_TOP, B.hp, B.maxhp, HUD_BOSS);
        drawSocket(bossX - 2, HUD_TOP + gaugeHeight(B.maxhp) + 2, hudBossIcon());
    }
}
