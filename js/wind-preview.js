'use strict';
// Review fixtures only. Not included by production index.html or stage selection.
const WIND_PREVIEW_ROOT = 'assets/sky-turbine-v3/';
async function installSkyTurbinePreview() {
    await loadWindArt();
    buildWindNearFrames();
    THEMES.wind = {
        terrain: { wall: windMaterialPx, top: windDeckPx, alt: windGirderPx, openAlt: true },
        sky: WIND_SKY, spike: [WIND_STEEL[4], WIND_STEEL[6], WIND_STEEL[0]],
        far: p => windFar(p), mid: p => windMid(p), nearC: windNearFrames[0],
    };
    const th = buildTheme('wind');
    th.skyC = windSkyCanvas();
    const rows = await (await fetch(WIND_PREVIEW_ROOT + 'preview-map.json')).json();
    LEVEL_DATA.wind = { ...LEVEL_DATA.wind, chunks: Array.from({ length: 20 }, (_, i) => rows.map(row => row.slice(i * 16, i * 16 + 16))) };
    G.progress = defaultProgress();
    G.progress.intro = true;
    G.lives = 3;
    startStage('wind');
    paintWindPreview(G.level);
    G.phase = 'play';
    G.player.state = 'normal';
    G.player.inv = 0;
    G.t = 0;
    G.shake = 0;
    G.flash = 0;
}
function paintWindPreview(L) {
    windFinishTerrain(L);
    const rear = makeCanvas(L.w * 16, L.h * 16), g = rear.getContext('2d');
    for (const rect of [[44 * 16, 0, 44 * 16, 42 * 16], [140 * 16, 0, 36 * 16, 42 * 16], [194 * 16, 19 * 16, 2 * 16, 12 * 16]]) {
        windBackWall(g, rect);
    }
    // Intake machinery is mounted on service frames, not stamped on every bay.
    for (const [x, y] of [[49 * 16, 30 * 16], [60 * 16, 35 * 16], [148 * 16, 25 * 16], [164 * 16, 14 * 16]]) {
        g.drawImage(windFanHousing(), x - 16, y - 16);
        g.fillStyle = WIND_REAR[2];
        g.fillRect(x + 14, y + 48, 4, 32);
    }
    // Mooring furniture: posts stand on actual terrain; rungs/cables reach their deck.
    for (const [x, y] of [[10 * 16, 39 * 16], [37 * 16, 39 * 16], [97 * 16, 32 * 16], [196 * 16, 18 * 16], [228 * 16, 18 * 16]]) {
        const post = paint(40, 52, p => {
            const R = WIND_NEAR;
            p.r(4, 11, 7, 41, R[2]);
            p.vl(4, 11, 41, R[4]);
            p.vl(10, 11, 41, R[0]);
            p.hl(1, 50, 14, R[0]);
            p.hl(1, 49, 14, R[3]);
            for (let yy = 17; yy < 49; yy += 8)
                p.hl(3, yy, 9, R[1]);
            windSock(p, 8, 17);
        }, null);
        g.drawImage(post, x, y - 52);
    }
    const terrain = L.canvas.getContext('2d');
    terrain.save();
    terrain.globalCompositeOperation = 'destination-over';
    terrain.drawImage(rear, 0, 0);
    terrain.restore();
}
function positionSkyPreview(camx, camy) {
    G.camx = camx;
    G.camy = camy;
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
    G.level.th.nearC = windNearFrames[(G.t >> 3) % windNearFrames.length];
}
