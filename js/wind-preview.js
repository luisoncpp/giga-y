'use strict';
// Review fixtures only. Not included by production index.html or stage selection.
function installSkyTurbinePreview() {
    G.progress = defaultProgress();
    G.progress.intro = true;
    G.lives = 3;
    startStage('wind');
    G.phase = 'play';
    G.player.state = 'normal';
    G.player.inv = 0;
    G.t = 0;
    G.shake = 0;
    G.flash = 0;
}
function positionSkyPreview(camx, camy) {
    G.camx = camx;
    G.camy = camy;
    G.level.playAge = Math.max(G.level.playAge, 100); // timed gusts read as live in review frames
    for (const m of G.level.gimmicks || [])
        m.state = worldGimmickState(m, G.level.playAge);
    const row = Math.round((camy + 176) / 16), center = Math.round((camx + 80) / 16);
    const supports = (col) => {
        const t = tileAt2(G.level, col, row);
        return (t === T_SOLID || t === T_ALT) && tileAt2(G.level, col, row - 1) === T_EMPTY;
    };
    let col = center;
    for (const delta of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7])
        if (supports(center + delta)) {
            col = center + delta;
            break;
        }
    G.player.x = col * 16 + 1;
    G.player.y = row * 16 - G.player.h;
    G.player.face = 1;
    G.player.vx = 0;
    G.player.vy = 0;
    G.player.onGround = true;
    G.ents = [new Drone((col + 8) * 16 + 8, row * 16 - 64)];
    for (let d = 5; d < 12; d++) {
        if ((col + d) * 16 > camx + 240)
            break;
        if (supports(col + d)) {
            G.ents.push(new Walker((col + d) * 16 + 8, row * 16));
            break;
        }
    }
}
function advanceWindArtPreview() {
    if (G.stageId !== 'wind')
        return;
    G.t += 8;
    G.level.playAge += 8;
}
