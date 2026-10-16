'use strict';
// ---------- Dr. Simi capsule hologram ----------
// Native 32x32 bust (hand-placed, 1 = darkest .. 5 = brightest) shown beside the armor capsule message. It is painted
// in the single blue ramp of a capsule hologram; drawSimiHologram() adds the frame, scanlines and scan band.
const SIMI_PORTRAIT_ROWS = [
    '................................',
    '..........111111111111..........',
    '........1144444444444311........',
    '.......144555544444443331.......',
    '......14555554444444433331......',
    '..11..14455544444444433331..11..',
    '.155551444444444444443333155551.',
    '15555552444444444444433325555551',
    '15545555244444444444433255553551',
    '14555424455554444445555332355531',
    '.144413453333444444333353313331.',
    '..1111344451442222445133331111..',
    '.133213444114254342311333312331.',
    '.132213444442455443243333312231.',
    '.132213444442444333243333312231.',
    '..1321344444244333324333331231..',
    '...15134222222333322222233151...',
    '...15555555555222255555555551...',
    '...14555555555555555555555531...',
    '....144545554444444455535331....',
    '.....1444441111111111333331.....',
    '......13211111111111111231......',
    '.......132113333333311231.......',
    '........1342233333322331........',
    '.........13442222224431.........',
    '..........113444444311..........',
    '....115555511111111115555511....',
    '..1155552555112222115552444411..',
    '.155555255555113311555552444441.',
    '15554525555512333321555552444441',
    '15545255555122333322155555244441',
    '15545255551222333322215555244441',
];
const SIMI_HOLO_PAL = { 1: '#081a4a', 2: '#1c4aa8', 3: '#3c7ce0', 4: '#78b4f8', 5: '#d4ecff' };
let SIMI_PORTRAIT = null;
function simiPortrait() {
    return SIMI_PORTRAIT || (SIMI_PORTRAIT = mkSpr(paint(32, 32, p => p.map(SIMI_PORTRAIT_ROWS, 0, 0, SIMI_HOLO_PAL), null), 0, 0));
}
// Screen-space hologram at (x, y): dark inset with a blue rim, dimmed odd rows, a bright band scrolling down and a rare
// flicker. Reads G.t only; nothing here changes game state.
function drawSimiHologram(x, y) {
    ctx.fillStyle = '#3a78e0';
    ctx.fillRect(x - 1, y - 1, 34, 34);
    ctx.fillStyle = '#06102e';
    ctx.fillRect(x, y, 32, 32);
    if (G.t % 97 < 3)
        ctx.globalAlpha = 0.55;
    drawSpr(simiPortrait(), x, y);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(4,10,40,0.35)';
    for (let j = 1; j < 32; j += 2)
        ctx.fillRect(x, y + j, 32, 1);
    const band = (G.t >> 1) % 48;
    ctx.fillStyle = 'rgba(170,215,255,0.22)';
    if (band < 31)
        ctx.fillRect(x, y + band, 32, 2);
}
