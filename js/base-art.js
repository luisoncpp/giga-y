'use strict';
// Hunter Command: owner selected A from the R4 comparison on 2026-10-14.
let BASE = {
    wall: { k: '#0a1024', d: '#121c3c', b: '#1a2a56', m: '#22386c', l: '#2e4a86', h: '#3e5e9e', s: '#5a7cbc' },
    trim: { k: '#0c0e16', d: '#262c3e', b: '#3a4258', m: '#525c76', l: '#727e9a', h: '#a4b0c8', s: '#e8f0fa' },
    deck: { k: '#0a0c14', d: '#1c2232', b: '#2a3246', m: '#3a4660', l: '#56668a', h: '#8698b8', s: '#d4e0f0' },
    screen: { k: '#04161c', d: '#0a3440', b: '#12586a', m: '#1e8aa0', l: '#40c0d4', h: '#90ecf4', s: '#e0fcff' },
    lamp: { d: '#4a4630', m: '#b8b08a', l: '#e8e2c4', s: '#fffcf0' },
    accent: { k: '#2a0a12', d: '#6a1622', m: '#b02c38', l: '#e05a5a', h: '#f8a8a0' },
    cargo: { k: '#141410', d: '#2e3026', m: '#4a4e3a', l: '#6e7456', h: '#a0a680' },
};
let BASE_CACHE = Object.create(null);
const BASE_WINDOWS = [[1232, 272, 160, 80], [560, 272, 80, 64], [768, 272, 80, 64]];
const BASE_LAND = { d: '#1c5a3a', m: '#2e8a58', l: '#5cc080' };
const BASE_MAP = [
    '..............................', '...####..........####.........', '..#######......#########......',
    '..########....###########.....', '...########..#############....', '....#######..#############....',
    '....######....###########.....', '.....######....#########......', '.....#######....########......',
    '......######.....######.......', '......#######....######.......', '.......######.....####........',
    '.......#####......###.........', '........####.......##.........', '.........##...................',
    '..............................', '..............................',
];
const BASE_MAP_MARKS = { fire: [26, 26], ice: [22, 10], elec: [74, 14], wind: [50, 18], earth: [38, 42], water: [66, 34], nature: [38, 54], gravity: [110, 10] };
function baseWall(X, Y, depth = 1) {
    const R = BASE.trim, y = Y & 31, x = (X + ((Y >> 5) & 1) * 16) & 31;
    let key = y === 0 || y === 31 || x === 0 ? 'k' : y === 1 ? 'h' : y === 30 ? 'd' : x === 1 ? 'l' : 'b';
    if ((x === 3 || x === 27) && (y === 3 || y === 27))
        key = 'h';
    if ((x === 4 || x === 28) && (y === 3 || y === 27))
        key = 'l';
    if ((x === 3 || x === 27) && (y === 4 || y === 28))
        key = 'k';
    const keys = ['k', 'd', 'b', 'm', 'l', 'h', 's'];
    return R[depth >= 3 ? keys[Math.max(0, keys.indexOf(key) - 1)] : key];
}
function baseTop(X, _Y, ly) {
    const D = BASE.deck;
    return ly === 0 ? ((X & 15) === 0 ? D.s : D.h) : ly === 1 ? D.l : ly === 2 ? ((X & 3) === 3 ? D.d : D.m) : ly === 3 ? D.m : ly === 4 ? D.d : ly === 5 ? D.k : null;
}
function baseModule(key, w, h, draw) {
    return BASE_CACHE[key] || (BASE_CACHE[key] = paint(w, h, draw, null));
}
// No new colours from edge shading: snap shared loader shading to the named terrain ramps.
function baseTerrainColor(col) {
    const rgb = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
    const c = rgb(col), colors = [...Object.values(BASE.trim), ...Object.values(BASE.deck)];
    return colors.reduce((best, s) => {
        const distance = (v) => rgb(v).reduce((n, k, i) => n + (k - c[i]) ** 2, 0);
        return distance(s) < distance(best) ? s : best;
    });
}
function baseRearPanel(variant) {
    return baseModule('panel' + variant, 32, 32, p => {
        const R = BASE.wall;
        p.r(0, 0, 32, 32, R.b);
        p.hl(0, 0, 32, R.k);
        p.vl(0, 0, 32, R.k);
        p.hl(1, 1, 30, R.m);
        p.vl(1, 1, 30, R.m);
        p.hl(1, 31, 31, R.d);
        for (const x of [3, 28])
            for (const y of [3, 28])
                p.r(x, y, 2, 1, R.d);
        // Sparse hardware insets only: connected seams belong to native construction.
        if (variant) {
            const pal = { '0': R.k, '1': R.d, '2': R.b, '3': R.b, '4': R.m, a: R.k, b: R.d, c: R.b, d: R.l };
            const cell = variant === 1 ? 1 : 2;
            const rows = BASE_DETAIL_ROWS.slice((cell >> 1) * 32 + 6, (cell >> 1) * 32 + 26).map(r => r.slice((cell & 1) * 32 + 6, (cell & 1) * 32 + 26));
            p.map(rows, 6, 6, pal);
        }
    });
}
function baseMapCanvas() {
    return baseModule('map', 120, 68, p => {
        const S = BASE.screen;
        p.r(0, 0, 120, 68, S.k);
        for (let x = 0; x < 120; x += 8)
            p.vl(x, 0, 68, S.d);
        for (let y = 0; y < 68; y += 8)
            p.hl(0, y, 120, S.d);
        BASE_MAP.forEach((row, y) => [...row].forEach((v, x) => {
            if (v !== '#')
                return;
            p.r(x * 4, y * 4, 4, 4, BASE_LAND.m);
            if (BASE_MAP[y - 1]?.[x] !== '#')
                p.hl(x * 4, y * 4, 4, BASE_LAND.l);
            if (BASE_MAP[y + 1]?.[x] !== '#')
                p.hl(x * 4, y * 4 + 3, 4, BASE_LAND.d);
        }));
        for (const [id, [x, y]] of Object.entries(BASE_MAP_MARKS)) {
            p.r(x - 1, y - 1, 3, 3, S.h);
            if (id === 'gravity') {
                p.hl(x - 3, y - 1, 7, S.l);
                p.hl(x - 3, y + 1, 7, S.l);
                p.px(x - 3, y, S.l);
                p.px(x + 3, y, S.l);
            }
        }
    });
}
function baseInsignia() {
    return baseModule('insignia', 48, 48, p => {
        const A = BASE.accent, T = BASE.trim;
        for (let y = 0; y < 40; y++)
            for (let x = 0; x < 48; x++) {
                const edge = Math.abs(x - 23.5), outer = 22 - y * .5, inner = 12 - y * .5;
                if (edge > outer || edge < inner || y > 36)
                    continue;
                p.px(x, y, edge > outer - 1 || y === 0 ? T.s : x < 24 ? A.l : A.m);
            }
        p.r(21, 34, 6, 6, A.d);
    });
}
function baseTheme() {
    return { sky: [BASE.wall.k], spike: [BASE.trim.k, BASE.trim.m, BASE.trim.h],
        spikeArt: p => p.r(0, 0, 16, 16, BASE.trim.k),
        terrain: { wall: baseWall, top: baseTop, alt: (x, y) => baseWall(x, y) }, far: baseHangarFar, mid: baseHangarMid };
}
THEMES.base = baseTheme();
