'use strict';
const WIND_SKY = ['#2257b0', '#2c62b6', '#366dbc', '#4179c2', '#4c85c8', '#5791cf', '#629ed5', '#6daadc', '#78b7e3', '#84c3e9', '#8fd0f0', '#b4dff0', '#dcebe6', '#fbe9c6'];
const WIND_FAR = ['#4a78b0', '#5c8ac0', '#729ccd', '#92b6da', '#b0cde6', '#cfe0ef'];
const WIND_MID = ['#1c3d68', '#254c7c', '#2f5c90', '#3d6ea3', '#5486b6', '#6f9cc6'];
const WIND_NEAR = ['#10264a', '#183560', '#224476', '#2f5689', '#436fa0', '#5c88b6'];
const WIND_CLOUD_FAR = ['#7b93c4', '#95a9d2', '#b3c0dc', '#dcd5e0', '#fff0d8'];
const WIND_CLOUD_MID = ['#5f7db8', '#7b94c8', '#9bb0d6', '#c4cde2', '#ecebea'];
let windNearFrames = [];
function windSkyCanvas() {
    // Deliberately close color steps, no conspicuous dither stripe.
    return paint(W, H, p => {
        for (let y = 0; y < H; y++)
            p.hl(0, y, W, WIND_SKY[Math.min(WIND_SKY.length - 1, Math.floor(y / 16))]);
    }, null);
}
function windCloudSea(p, base, seed, ramp) {
    // Periodic overlapping billows: shallow cloud lobes rather than tall ridges.
    // Include neighbour copies so the sea is continuous at the strip's wrap.
    const bumps = Array.from({ length: 16 }, (_, i) => ({ x: i * 32 + Math.floor(hash2(i + 5, seed) * 12), r: 24 + Math.floor(hash2(i, seed) * 16), h: 8 + Math.floor(hash2(i + 9, seed) * 15) }));
    for (let x = 0; x < 512; x++) {
        let ht = 0, owner = bumps[0];
        for (const b of bumps)
            for (const wrap of [-512, 0, 512]) {
                const d = Math.abs(x - b.x - wrap) / b.r;
                if (d < 1) {
                    const h = Math.sqrt(1 - d * d) * b.h;
                    if (h > ht) {
                        ht = h;
                        owner = b;
                    }
                }
            }
        const top = base - Math.round(ht), crease = Math.abs(((x - owner.x + 768) % 512) - 256) / owner.r;
        for (let y = top; y < H; y++) {
            const d = y - top, tier = d < 3 ? 4 : d < 9 ? 3 : d < 18 ? 2 : d < 28 ? 1 : 0;
            const edge = d === 8 || d === 17 || d === 27;
            const k = edge && ((x + y) & 1) ? Math.max(0, tier - 1) : tier;
            p.px(x, y, ramp[crease > .75 && d > 5 ? Math.max(0, k - 1) : k]);
        }
    }
}
function windTower(p, cx, top, width, R) {
    for (let y = top; y < H; y++) {
        const grow = Math.floor((y - top) / 48), hw = Math.floor(width / 2) + grow;
        for (let dx = -hw; dx <= hw; dx++) {
            const band = (y - top) % 32;
            let c = dx < -hw + 2 ? R[4] : dx > hw - 2 ? R[1] : dx < 0 ? R[3] : R[2];
            if (band === 0)
                c = R[4];
            if (band === 1 || band === 31)
                c = R[1];
            if (band > 9 && band < 18 && (Math.abs(dx) === hw - 4))
                c = R[1];
            p.px(cx + dx, y, c);
        }
    }
    for (let y = top + 7; y < H; y += 32) {
        p.r(cx - 5, y, 10, 6, R[1]);
        p.hl(cx - 4, y, 8, R[3]);
        p.vl(cx + Math.floor(width / 2) - 2, y - 4, 20, R[4]);
        for (let k = 0; k < 4; k++)
            p.hl(cx + Math.floor(width / 2) - 3, y + k * 4, 3, R[2]);
    }
}
function windTurbine(p, s) {
    const { x, y, radius: r, phase, ramp: R } = s;
    windTower(p, x, y + 4, Math.max(8, Math.round(r * .42)), R);
    // Native rasterized polygons: blades remain 1px clusters at every size.
    for (let i = 0; i < 3; i++) {
        const a = phase + i * Math.PI * 2 / 3, cs = Math.cos(a), sn = Math.sin(a);
        const point = (d, w) => [Math.round(x + cs * d - sn * w), Math.round(y + sn * d + cs * w)];
        const points = [point(4, -3), point(r * .32, -Math.max(4, r * .10)), point(r, -2), point(r, 0), point(r * .38, Math.max(2, r * .035)), point(4, 4)];
        const xs = points.map(q => q[0]), ys = points.map(q => q[1]);
        tint(p, SH.poly(points), (xx, yy) => yy < y - 8 ? R[4] : xx < x ? R[3] : R[2], [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1]);
        for (let d = 7; d < r; d++)
            p.px(...point(d, 0), R[1]);
    }
    p.circ(x, y, 6, R[0]);
    p.circ(x - 1, y - 1, 5, R[4]);
    p.circ(x, y, 3, R[2]);
    p.px(x - 1, y - 2, R[5]);
    const nw = r >= 40 ? 26 : r >= 20 ? 20 : 14, nh = Math.round(nw * .55);
    p.g.drawImage(windNacelle(nw, nh, R, !!s.generated), x + 3, y - (nh >> 1) - 1);
    p.px(x + 3 + Math.round(nw * .62), y - (nh >> 1) - 4, WIND_BEACON[1]);
}
const windNacelleCache = {};
/** Native turbine housing: lit upper-left, cylindrical shading, a rounded tail, a band and a mast. */
function windNacelle(w, h, R, detail) {
    const key = w + ':' + h + ':' + detail + R.join();
    return windNacelleCache[key] ||= paint(w, h + 4, p => {
        const inside = (x, y) => {
            if (y < 3 || y >= h + 3 || x < 0 || x >= w)
                return false;
            const ty = y - 3, rr = Math.min(ty, h - 1 - ty); // squared nose at the hub, rounded tail
            return x < w - (rr === 0 ? 3 : rr === 1 ? 1 : 0);
        };
        for (let y = 3; y < h + 3; y++)
            for (let x = 0; x < w; x++) {
                if (!inside(x, y))
                    continue;
                const t = (y - 3) / (h - 1), tier = t < .18 ? 4 : t < .45 ? 3 : t < .72 ? 2 : t < .9 ? 1 : 0;
                const edge = x === w - 1 || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
                p.px(x, y, edge && (tier < 2 || x >= w - 2) ? R[0] : R[Math.max(0, tier - (x > w * .7 ? 1 : 0))]);
            }
        const bx = Math.round(w * .34);
        p.vl(bx, 3, h, R[0]);
        p.vl(bx + 1, 4, h - 2, R[4]);
        p.vl(bx + 2, 4, h - 2, R[1]);
        if (detail)
            for (let i = 0; i < 3; i++)
                p.hl(w - 8, 6 + i * 2, 5, R[0]);
        p.vl(Math.round(w * .62), 0, 3, R[1]);
        p.hl(Math.round(w * .62) - 2, 2, 5, R[3]);
    }, null);
}
function windCable(p, x0, x1, y, R) {
    for (let x = x0; x <= x1; x++) {
        const t = (x - x0) / (x1 - x0), yy = y + Math.round(Math.sin(t * Math.PI) * 12);
        p.px(x, yy, R[1]);
        p.px(x, yy + 1, R[2]);
    }
}
function windFar(p) {
    const R = WIND_FAR;
    // Tiny ocean/coast and factory roofs far beneath the upper cloud deck.
    p.r(0, 159, 512, 65, R[1]);
    for (let x = 0; x < 512; x += 20) {
        const y = 155 - Math.floor(hash2(x, 7) * 7);
        p.r(x, y, 14, 10, R[2]);
        p.hl(x, y, 14, R[3]);
        p.r(x + 5, y - 3, 3, 3, R[3]);
    }
    for (const [x, y, r] of [[36, 120, 10], [144, 105, 13], [252, 123, 9], [374, 101, 14], [474, 115, 10]]) {
        for (const wrap of [-512, 0, 512])
            windTurbine(p, { x: x + wrap, y, radius: r, phase: .25, ramp: R });
    }
    windCloudSea(p, 166, 13, WIND_CLOUD_FAR);
    // Haze streamers break up the cloud deck without a rectangular cutout edge.
    for (const [x, y, len] of [[16, 141, 56], [187, 147, 40], [285, 131, 58], [417, 145, 44]]) {
        p.hl(x, y, len, WIND_CLOUD_FAR[3]);
        p.hl(x + 8, y + 2, len - 14, WIND_CLOUD_FAR[2]);
    }
}
function windMid(p) {
    const R = WIND_MID;
    for (const [x, y, r] of [[92, 82, 27], [310, 111, 23], [470, 70, 30]]) {
        for (const wrap of [-512, 0, 512])
            windTurbine(p, { x: x + wrap, y, radius: r, phase: .7, ramp: R });
    }
    // Maintenance bridges join the towers, below the hub and above the cloud sea.
    for (const [x0, x1, y] of [[92, 310, 138], [310, 470, 151]]) {
        windCable(p, x0, x1, y - 9, R);
        p.hl(x0, y, x1 - x0, R[2]);
        p.hl(x0, y + 3, x1 - x0, R[0]);
        for (let x = x0; x < x1; x += 12) {
            p.vl(x, y - 3, 7, R[1]);
            p.vl(x, y + 4, 22, R[1]);
        }
    }
    windCloudSea(p, 212, 29, WIND_CLOUD_MID);
}
function windNear(p, phase) {
    const R = WIND_NEAR;
    // Large cropped rotor, anchored all the way into the sea below the screen.
    for (const wrap of [-512, 0, 512])
        windTurbine(p, { x: 246 + wrap, y: 66, radius: 62, phase, ramp: R, generated: true });
    for (const wrap of [-512, 0, 512])
        windTurbine(p, { x: 494 + wrap, y: 118, radius: 35, phase: phase + .5, ramp: R, generated: true });
    windCable(p, 246, 494, 141, R);
    for (const x of [216, 458]) {
        p.vl(x, 125, 99, R[3]);
        p.vl(x + 3, 125, 99, R[0]);
        for (let y = 131; y < H; y += 16) {
            p.hl(x - 3, y, 10, R[2]);
            p.px(x - 2, y, R[4]);
        }
        windSock(p, x, 127);
    }
}
function windSock(p, x, y) {
    p.vl(x, y - 14, 18, WIND_NEAR[4]);
    p.px(x, y - 15, WIND_BEACON[2]);
    for (let dx = 1; dx < 18; dx++) {
        const h = Math.max(1, 4 - Math.floor(dx / 5)), dy = Math.floor(dx / 7);
        p.vl(x + dx, y - 11 + dy, h, Math.floor(dx / 3) % 2 ? WIND_STEEL[5] : WIND_BEACON[1]);
    }
}
function buildWindNearFrames() {
    if (windNearFrames.length)
        return;
    for (let i = 0; i < 8; i++)
        windNearFrames.push(paint(512, H, p => windNear(p, i * Math.PI / 12), null));
}
