'use strict';
// Five traversal looks extend the existing lazy theme builder; no canvases are built here.
function expansionTerrain(base, accent, kind) {
    const wall = kind === 'earth'
        ? blockOf({ ch: 8, bw: 24, step: 9, base, light: shade(base, 1.35), dark: shade(base, .7), mortar: shade(base, .4), speck1: shade(base, 1.15), speck2: shade(base, .8), crack: shade(accent, .6), crackP: .12 })
        : panelOf({ base, light: shade(base, 1.35), dark: shade(base, .7), seam: shade(base, .4), bolt: '#a5b9c7', vent: shade(base, .5), trace: shade(accent, .65), traceD: shade(base, .6), lamp: accent, speck: shade(base, 1.15) });
    return {
        wall,
        top: (x, y, ly) => ly === 0 ? '#d6ded9' : ly === 1 ? accent : ly === 2 ? shade(base, 1.4) : ly === 3 ? shade(base, .4) : null,
        alt: (x, y, lx, ly) => lx === 0 || ly === 0 ? accent : lx === 15 || ly === 15 ? shade(base, .35) : (lx + ly) % 9 === 0 ? shade(base, 1.4) : base,
    };
}
const EXPANSION_THEMES = {
    wind: { sky: ['#152945', '#28435d', '#41637b', '#7293a1', '#a3b4b7'], base: '#3f5b69', accent: '#c6dfc5', far: '#344f64', mid: '#243b4e' },
    earth: { sky: ['#211b27', '#3a2934', '#674346', '#926a58', '#b99c79'], base: '#6a5848', accent: '#d7b978', far: '#59414a', mid: '#382c35' },
    water: { sky: ['#102b43', '#17465b', '#286675', '#5c949b', '#a0bfb8'], base: '#3b6069', accent: '#a4dbd6', far: '#244957', mid: '#173644' },
    nature: { sky: BIOFORGE_SKY, base: BIOFORGE_BRONZE[2], accent: BIOFORGE_BRONZE[4], far: BIOFORGE_FAR[1], mid: BIOFORGE_MID[0] }, // overridden below by THEMES.nature (bioforge-art.ts)
    gravity: { sky: ['#160e32', '#2b1e48', '#493559', '#6c4d72', '#9a7897'], base: '#54446f', accent: '#d9b8de', far: '#3d2c59', mid: '#261c43' },
};
function expansionFar(kind, p, size) {
    const { w, h, R } = size, colors = EXPANSION_THEMES[kind];
    if (kind === 'wind') {
        for (let i = 0; i < 7; i++)
            bgCloud(p, i * 83, 35 + R() * 45, 13 + R() * 9, ['#3a5d74', '#537a8d', '#7f9ca6'], R);
        for (let x = 24; x < w; x += 86) {
            const y = 92 + Math.floor(R() * 40);
            p.r(x - 3, y, 6, h - y, colors.far);
            p.circ(x, y, 5, '#73979f');
            p.hl(x - 22, y, 44, colors.far);
            p.vl(x, y - 22, 44, colors.far);
        }
    }
    else if (kind === 'earth') {
        for (let layer = 0; layer < 3; layer++)
            for (let x = 0; x < w; x += 48) {
                const y = 90 + layer * 30 + R() * 35;
                tint(p, SH.poly([[x, h], [x, y + 16], [x + 20, y], [x + 48, y + 24], [x + 48, h]]), () => shade(colors.far, 1 - layer * .17));
            }
    }
    else if (kind === 'water') {
        p.hl(0, 74, w, '#658b8c');
        p.r(0, 76, w, 9, colors.far);
        for (let x = 0; x < w; x += 64) {
            p.r(x, 84, 12, h - 84, colors.far);
            p.r(x + 46, 84, 18, h - 84, colors.far);
            bgEll(p, x + 31, 87, 21, 11, colors.far);
        }
        for (let y = 148; y < h; y += 8)
            p.hl((y * 3) % 29, y, w, '#325d68');
    }
    else {
        for (let i = 0; i < 100; i++)
            p.px(Math.floor(R() * w), Math.floor(R() * h), i % 7 ? '#786796' : '#c6b7c4');
        bgEll(p, 180, 68, 67, 13, '#715c88', .5);
        bgEll(p, 180, 68, 25, 25, '#8a749b');
        bgEll(p, 173, 61, 17, 17, '#afa0b5', .5);
        for (let x = 12; x < w; x += 83) {
            const y = 134 + R() * 30;
            p.r(x, y, 48, 14, colors.far);
            p.hl(x + 4, y + 1, 39, '#6b527f');
        }
    }
}
function expansionMid(kind, p, size) {
    const { w, h, R } = size, color = EXPANSION_THEMES[kind].mid;
    for (let x = 0; x < w; x += 64) {
        if (kind === 'wind') {
            p.r(x + 6, 137, 7, 87, color);
            p.r(x, 136, 64, 7, color);
            p.hl(x, 135, 64, '#3e5866');
            for (let i = 0; i < 64; i += 8)
                p.vl(x + i, 129, 7, color);
        }
        else if (kind === 'earth') {
            p.r(x, 174, 64, 50, color);
            p.r(x + 9, 150, 31, 24, color);
            p.hl(x + 10, 151, 28, '#514441');
            p.circ(x + 12, 181, 7, '#54464a');
            p.circ(x + 39, 181, 7, '#54464a');
        }
        else if (kind === 'water') {
            p.r(x + 4, 124, 14, 100, color);
            p.r(x + 4, 121, 48, 10, color);
            p.hl(x + 4, 121, 48, '#335961');
            for (const y of [148, 198])
                p.r(x + 2, y, 18, 5, '#315360');
        }
        else {
            const y = 132 + Math.floor(R() * 35);
            p.r(x + 5, y, 46, 18, color);
            p.hl(x + 6, y, 44, '#665079');
            p.r(x + 15, y + 18, 8, 12, color);
            p.r(x + 33, y + 18, 8, 12, color);
            p.r(x + 17, y + 27, 4, 2, '#aa79c2');
        }
    }
}
for (const [kind, data] of Object.entries(EXPANSION_THEMES))
    THEMES[kind] = {
        sky: data.sky, spike: [data.accent, '#ffffff', shade(data.base, .35)], terrain: expansionTerrain(data.base, data.accent, kind),
        far: (p, w, h, R) => expansionFar(kind, p, { w, h, R }), mid: (p, w, h, R) => expansionMid(kind, p, { w, h, R }),
    };
// Seismic Quarry: stratified sandstone, timber trestles, drill-steel spikes and the quarry backdrops (stage-art.ts).
THEMES.earth = {
    sky: QUARRY_SKY, spike: [QUARRY_STEEL.l, QUARRY_STEEL.s, QUARRY_STEEL.k], spikeArt: quarrySpikes,
    terrain: { wall: quarryWall, top: quarryTop, alt: quarryAlt, openAlt: true },
    far: (p, w, h) => quarryFar(p, w, h), mid: (p, w, h) => quarryMid(p, w, h),
};
// Tidal Aqueduct: sandstone ashlar with teal concrete courses and coping, verdigris girders, urchin grates and the
// pale-morning arcade, hills and reservoir backdrops (stage-art.ts).
THEMES.water = {
    sky: AQUEDUCT_SKY, spike: [AQUEDUCT_URCHIN.h, AQUEDUCT_URCHIN.s, AQUEDUCT_URCHIN.k], spikeArt: aqueductSpikes,
    terrain: { wall: aqueductWall, top: aqueductTop, alt: aqueductAlt, openAlt: true },
    far: (p, w, h) => aqueductFar(p, w, h), mid: (p, w, h) => aqueductMid(p, w, h),
};
// Overgrown Bioforge: staggered bronze courses with moss-capped treads, green-steel girders, dark thorn beds and the dawn glasshouse
// backdrops (bioforge-art.ts, v3 palette); rear walls and growth are painted per level by bioforge-rooms.ts.
THEMES.nature = {
    sky: BIOFORGE_SKY, spike: [BIOFORGE_BRONZE[4], BIOFORGE_BRONZE[5], BIOFORGE_BRONZE[0]], spikeArt: bioforgeSpikes,
    terrain: { wall: bioforgeWall, top: bioforgeTop, alt: bioforgeAlt, openAlt: true },
    far: p => bioforgeFar(p), mid: p => bioforgeMid(p),
};
THEMES.fortress.terrain.ice = (x, y, lx, ly) => {
    if (ly === 0)
        return '#f1fcff';
    if (ly < 3)
        return '#b8e9f6';
    return (x + y * 2) % 21 < 2 ? '#e0f8ff' : ly > 12 ? '#527aaf' : '#78b9d9';
};
// Sky Turbine uses the reviewed native steel/copper art. Canvases stay lazy.
THEMES.wind = {
    terrain: { wall: windMaterialPx, top: windDeckPx, alt: windGirderPx, openAlt: true },
    sky: WIND_SKY, spike: [WIND_STEEL[4], WIND_STEEL[6], WIND_STEEL[0]],
    far: p => windFar(p), mid: p => windMid(p),
};
// Jackpot Orbit: burgundy lacquered hull panels between brass deco courses, brass nosing on walkable tops, chrome trusses and roulette
// spike pockets, deep space over a dim Earth with a casino station and strip towers (jackpot-art.ts); rear walls in jackpot-rooms.ts.
THEMES.gravity = {
    sky: JACKPOT_SKY, spike: [JACKPOT_SPIKE.l, JACKPOT_SPIKE.s, JACKPOT_SPIKE.k], spikeArt: jackpotSpikes,
    terrain: { wall: jackpotWall, top: jackpotTop, alt: jackpotAlt, openAlt: true },
    far: (p, w, h) => jackpotFar(p, w, h), mid: (p, w, h) => jackpotMid(p, w, h),
};
