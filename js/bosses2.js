'use strict';
// ---------- Volt Serpent (elec) + Overlord Zenith (final, two phases) ----------
// ===== VOLT SERPENT : segmented flying serpent; only the head is vulnerable =====
function serpentSprites() {
    if (SPR.boss.serpent)
        return SPR.boss.serpent;
    // Named ramps [darkest .. highlight]: deep blue steel, cobalt plate, brass belly scutes, electric yellow trim, cyan glow.
    const ST = rampOf('#34508a', 0.34, 1.5), CB = rampOf('#3a74dc', 0.3, 1.6), CL = rampOf('#6aa6f8', 0.4, 1.4), BR = rampOf('#d6b042', 0.34, 1.5), YL = rampOf('#ffe04c', 0.36, 1.6);
    const CY = ['#0b4f6e', '#128fb4', '#3fe6f0', '#b2fff9', '#ffffff'], HOT = ['#2cc8e8', '#b2fff9', '#ffffff', '#ffffff', '#ffffff'];
    const MAW = '#0a0820', FANG = ['#8e9cc8', '#e4f0ff', '#ffffff'], ARC = ['#c08a10', '#ffe040', '#ffffff'];
    // Hard-banded (cel) polygon fill and a flat polygon fill; the silhouette outline comes from paint(), seams are drawn by hand.
    const cel = (p, pts, R) => blob(p, SH.poly(pts), R, { cel: true, ol: null });
    const flat = (p, pts, col) => tint(p, SH.poly(pts), () => col);
    const line = (p, x0, y0, x1, y1, col) => {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
        for (let i = 0; i <= n; i++)
            p.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), col);
    };
    // ----- body rings: armoured (cobalt dorsal plate, brass belly scutes, cyan core) alternating with coil rings (steel wound with yellow windings) -----
    const ring = (size, coil, hot) => {
        const c = size >> 1, r = c - 4, t = Math.max(2, Math.round(r * 0.4)), big = r >= 7, g = big ? 3 : 2, by = c + (big ? 2 : 1);
        return mkSpr(paint(size, size, p => {
            cel(p, [[c - g, c - r + 1], [c, 0], [c + g, c - r + 1]], YL);
            if (big) {
                cel(p, [[c - g - 4, c - r + 2], [c - g - 3, c - r], [c - g - 1, c - r + 1]], YL);
                cel(p, [[c + g + 4, c - r + 2], [c + g + 3, c - r], [c + g + 1, c - r + 1]], YL);
            }
            const oct = [[c - t, c - r], [c + t, c - r], [c + r, c - t], [c + r, c + t], [c + t, c + r], [c - t, c + r], [c - r, c + t], [c - r, c - t]];
            cel(p, oct, ST);
            if (!coil)
                cel(p, [[c - r + 1, c - t], [c - t, c - r + 1], [c + t, c - r + 1], [c + r - 1, c - t], [c + r - 2, c + 1], [c - r + 2, c + 1]], CB);
            // belly scutes: the lower part of the ring in brass, split by dark seams
            tint(p, SH.and(SH.poly(oct), (x, y) => y >= by), (x, y) => BR[y >= by + 4 ? 1 : 2]);
            tint(p, SH.and(SH.poly(oct), (x, y) => y === by), () => BR[3]);
            p.hl(c - r + 1, by + 2, 2 * r - 2, BR[0]);
            if (big)
                p.hl(c - r + 3, by + 4, 2 * r - 6, BR[0]);
            if (coil) {
                for (const x of [c - 4, c, c + 3]) {
                    flat(p, [[x, c - r + 2], [x + 2, c - r + 2], [x + 2, c + 2], [x, c + 2]], YL[2]);
                    p.vl(x, c - r + 2, r + 2, YL[3]);
                    p.vl(x + 1, c - r + 2, r + 2, YL[2]);
                    p.px(x + 1, c + 1, YL[1]);
                }
                p.vl(c - 2, c - r + 3, r, hot ? '#ffffff' : CY[2]);
                p.vl(c + 2, c - r + 3, r, hot ? '#ffffff' : CY[2]);
                p.vl(c - r + 1, c - 3, 4, CY[1]);
                p.vl(c + r - 2, c - 3, 4, CY[1]);
            }
            else {
                const n = big ? 3 : 2;
                if (hot)
                    flat(p, [[c - n - 1, c + 1], [c - 1, c - 2], [c + 1, c - 2], [c + n + 1, c + 1], [c + 1, c + 4], [c - 1, c + 4]], CY[1]);
                flat(p, [[c - n, c + 1], [c - 1, c - 1], [c + 1, c - 1], [c + n, c + 1], [c + 1, c + 3], [c - 1, c + 3]], hot ? HOT[1] : CY[2]);
                p.px(c - 1, c, '#ffffff');
                p.px(c, c, hot ? '#ffffff' : CY[3]);
            }
            if (hot)
                for (const sx of [-1, 1]) {
                    const e = c + sx * (r + 1) - (sx > 0 ? 1 : 0);
                    p.px(e, c - 3, ARC[1]);
                    p.px(e + sx, c - 2, ARC[2]);
                    p.px(e, c - 1, ARC[1]);
                    p.px(e + sx, c, ARC[2]);
                    p.px(e, c + 1, ARC[1]);
                }
        }, hot ? CY[1] : OL), c, c);
    };
    const memo = {}, ringOf = (s, coil, hot) => memo[s + '' + coil + hot] = memo[s + '' + coil + hot] || ring(s, coil, hot);
    const sizes = [24, 24, 22, 22, 20, 20, 18, 18], body = sizes.map((s, i) => ringOf(s, i % 2 === 1, false)), hot = sizes.map((s, i) => ringOf(s, i % 2 === 1, true));
    // ----- tail: tapered cone ending in a blade, with twin fins and a spark emitter; points left, drawn flipped when it trails rightwards -----
    const tail = (lit) => mkSpr(paint(26, 20, p => {
        cel(p, [[13, 6], [8, 1], [4, 1], [8, 8]], YL);
        cel(p, [[13, 14], [8, 19], [4, 19], [8, 12]], YL);
        cel(p, [[8, 10], [11, 6], [18, 4], [22, 8], [22, 12], [18, 16], [11, 14]], ST);
        cel(p, [[12, 6], [18, 5], [21, 8], [19, 10], [11, 10]], CB);
        cel(p, [[1, 10], [5, 8], [12, 8], [12, 12], [5, 12]], CB);
        flat(p, [[1, 10], [4, 8], [7, 10], [4, 12]], YL[2]);
        p.px(3, 9, YL[3]);
        flat(p, [[16, 8], [19, 8], [20, 10], [19, 12], [16, 12], [15, 10]], lit ? HOT[1] : CY[2]);
        p.px(17, 9, '#ffffff');
        p.px(4, 10, CY[4]);
        if (lit) {
            p.px(0, 8, ARC[2]);
            p.px(0, 12, ARC[2]);
            p.px(1, 6, ARC[1]);
            p.px(1, 14, ARC[1]);
            p.hl(7, 9, 3, ARC[2]);
        }
    }, lit ? CY[1] : OL), 16, 10);
    // ----- head (faces right, mirrored when facing left): crest horns, forehead core, glowing eye, fanged jaws, charged throat orb -----
    const turn = (pts, px, py, deg) => pts.map(([x, y]) => {
        const a = deg * Math.PI / 180, dx = x - px, dy = y - py;
        return [Math.round(px + dx * Math.cos(a) - dy * Math.sin(a)), Math.round(py + dx * Math.sin(a) + dy * Math.cos(a))];
    });
    const head = (mode) => {
        const open = mode !== 'closed', ang = open ? 24 : 0, hurt = mode === 'hurt';
        return mkSpr(paint(44, 38, p => {
            // swept crest horns and a jaw frill behind the skull
            cel(p, [[19, 12], [14, 6], [7, 2], [0, 0], [5, 6], [9, 11], [12, 14]], YL);
            cel(p, [[11, 17], [5, 16], [0, 20], [4, 24], [11, 23]], YL);
            line(p, 3, 1, 10, 6, CY[2]);
            // neck collar joining the first body ring
            cel(p, [[2, 22], [4, 14], [10, 11], [14, 14], [15, 29], [9, 32], [3, 30]], ST);
            flat(p, [[9, 12], [12, 12], [12, 31], [9, 31]], YL[2]);
            p.vl(9, 12, 19, YL[3]);
            p.vl(11, 12, 19, YL[1]);
            p.vl(6, 16, 12, CY[2]);
            if (open)
                flat(p, [[10, 21], [40, 17], [40, 33], [22, 31]], MAW);
            // lower jaw: one polygon, swung down about its hinge when the mouth opens
            cel(p, turn([[8, 21], [20, 23], [30, 22], [39, 19], [38, 21], [33, 24], [28, 25], [17, 26], [10, 26]], 11, 23, ang), ST);
            cel(p, turn([[14, 27], [17, 32], [22, 27]], 11, 23, ang), YL);
            if (open) {
                flat(p, [[18, 24], [24, 24], [25, 26], [23, 28], [19, 28], [17, 26]], CY[1]);
                flat(p, [[19, 24], [23, 24], [24, 26], [22, 27], [20, 27]], CY[2]);
                p.px(20, 25, '#ffffff');
                if (hurt)
                    zap(p, 24, 25, 36, 27, ARC);
                else
                    zap(p, 25, 26, 35, 24, ARC);
            }
            // skull: cobalt wedge with hard-banded light, pale cheek and crown plates, dark maxilla, brow and eye socket
            cel(p, [[6, 18], [8, 11], [14, 8], [21, 7], [27, 9], [32, 12], [36, 13], [40, 17], [39, 19], [34, 20], [29, 22], [22, 23], [14, 24], [8, 22]], CB);
            cel(p, [[8, 13], [12, 10], [17, 11], [18, 17], [17, 22], [11, 23], [7, 20]], CL);
            cel(p, [[13, 9], [18, 8], [23, 8], [28, 10], [32, 12], [27, 12], [22, 11], [16, 12]], CL);
            cel(p, [[22, 18], [29, 17], [36, 17], [40, 18], [39, 19], [34, 20], [29, 22], [22, 23]], ST);
            cel(p, [[16, 11], [25, 11], [30, 14], [22, 14], [16, 14]], ST);
            flat(p, [[19, 14], [30, 14], [32, 17], [26, 18], [19, 17]], ST[0]);
            line(p, 10, 15, 10, 19, CY[1]);
            line(p, 10, 19, 13, 19, CY[1]);
            cel(p, [[28, 11], [31, 5], [34, 12]], YL);
            cel(p, [[20, 8], [22, 3], [26, 8]], YL);
            // glowing eye
            p.hl(20, 15, 5, hurt ? '#ffffff' : YL[3]);
            p.hl(22, 16, 7, hurt ? '#ffffff' : CY[3]);
            p.hl(25, 17, 4, hurt ? YL[3] : CY[2]);
            p.px(28, 16, '#ffffff');
            // forehead core in a yellow bezel
            cel(p, [[12, 8], [15, 6], [18, 9], [18, 12], [15, 14], [12, 12]], YL);
            flat(p, [[13, 9], [15, 8], [17, 10], [16, 12], [14, 12]], CY[2]);
            p.px(14, 9, '#ffffff');
            p.px(16, 11, CY[1]);
            // nostril, rivets and fangs
            p.hl(36, 15, 2, ST[0]);
            p.px(11, 20, YL[3]);
            p.px(18, 22, YL[3]);
            for (const [x, y] of [[28, 22], [32, 21], [36, 20]]) {
                p.vl(x, y, 3, FANG[1]);
                p.vl(x + 1, y, 2, FANG[0]);
                p.px(x, y + 3, FANG[2]);
            }
            if (open)
                for (const [x, y] of turn([[27, 23], [31, 22], [35, 21]], 11, 23, ang)) {
                    p.vl(x, y - 3, 3, FANG[1]);
                    p.px(x, y - 3, FANG[2]);
                }
            if (hurt) {
                p.px(5, 6, ARC[2]);
                p.px(3, 4, ARC[1]);
                p.px(9, 3, ARC[2]);
                p.px(1, 12, ARC[2]);
            }
        }, OL), 16, 18);
    };
    return SPR.boss.serpent = { head: head('closed'), open: head('open'), hurt: head('hurt'), seg: body[0], tail: tail(false), body, hot, tailHot: tail(true) };
}
class SerpentSeg {
    constructor(b, i) { this.enemy = true; this.noHome = true; this.w = 12; this.h = 12; this.b = b; this.i = i; this.dmg = 3; this.x = b.x; this.y = b.y; this.dead = false; }
    hurt() { return this.b.state === 'fight' ? 'deflect' : false; }
    update() { }
    draw() { }
}
class Serpent extends Boss {
    constructor(x) {
        super(x, 22, 18, SCREEN_TEXT.bosses.serpent);
        setBossWeaknesses(this, 'serpent');
        this.S = serpentSprites();
        const R = ROOM();
        this.x = R.r + 30;
        this.y = R.top - 12;
        this.ph = 0;
        this.hist = [];
        for (let i = 0; i < 90; i++)
            this.hist.push([cx(this) + i * 2, cy(this) - i]);
        this.segs = [];
        for (let i = 0; i < 9; i++)
            this.segs.push(new SerpentSeg(this, i));
        this.bolts = [];
        this.launchX = this.launchY = this.targetX = this.targetY = 0;
    }
    physics() { }
    onDie() { for (const s of this.segs) {
        s.dead = true;
        spawnFx('boom', cx(s), cy(s));
    } }
    onWeak() { this.stun = 30; this.vx = 0; this.vy = 0; this.bolts = []; this.setAI('idle'); }
    enter() {
        const R = ROOM();
        this.moveTo(R.mid + 50, R.top + 48, 0.035);
        if (this.t > 110) {
            this.state = 'pose';
            this.aiT = 0;
            SFX('thunder');
            G.flash = 6;
        }
    }
    moveTo(tx, ty, k) {
        const nx = lerp(cx(this), tx, k), ny = lerp(cy(this), ty, k);
        this.vx = nx - cx(this);
        this.vy = ny - cy(this);
        this.x += this.vx;
        this.y += this.vy;
        if (Math.abs(this.vx) > 0.2)
            this.face = sign(this.vx);
    }
    update() {
        super.update();
        const h0 = this.hist[0];
        if (!h0 || Math.hypot(h0[0] - cx(this), h0[1] - cy(this)) > 1)
            this.hist.unshift([cx(this), cy(this)]);
        if (this.hist.length > 200)
            this.hist.pop();
        // place segments at fixed arc-length spacing along the head's trail
        let seg = 0, acc = 0, want = 14;
        for (let k = 1; k < this.hist.length && seg < this.segs.length; k++) {
            const a = this.hist[k - 1], b = this.hist[k];
            acc += Math.hypot(b[0] - a[0], b[1] - a[1]);
            while (acc >= want && seg < this.segs.length) {
                this.segs[seg].x = b[0] - 6;
                this.segs[seg].y = b[1] - 6;
                seg++;
                want += 11;
            }
        }
        for (; seg < this.segs.length; seg++) {
            const l = this.hist[this.hist.length - 1];
            this.segs[seg].x = l[0] - 6;
            this.segs[seg].y = l[1] - 6;
        }
        for (const s of this.segs)
            s.dmg = this.state === 'fight' ? 3 : 0;
    }
    fight() {
        const P = G.player, R = ROOM();
        const clampIn = () => { this.x = clamp(this.x, R.l + 2, R.r - this.w - 2); this.y = clamp(this.y, R.top + 2, R.floor - this.h - 2); };
        switch (this.ai) {
            case 'idle':
            case 'swim':
                this.ph += this.hp < 14 ? 0.028 : 0.022;
                this.moveTo(R.mid + Math.sin(this.ph * 0.9) * 92, R.top + 86 + Math.sin(this.ph * 1.7) * 40, 0.07);
                if (++this.aiT > (this.hp < 14 ? 80 : 120)) {
                    this.setAI(nextBossAttack(this, ['spread', 'bolt', 'dive']));
                }
                break;
            case 'spread':
                this.vx *= 0.9;
                this.vy *= 0.9;
                this.x += this.vx;
                this.y += this.vy;
                this.face = cx(P) < cx(this) ? -1 : 1;
                if (this.aiT === 22 || this.aiT === 24 || (this.hp < 14 && (this.aiT === 46 || this.aiT === 48))) {
                    const mx = cx(this) + this.face * 12, my = cy(this) + 4;
                    const base = Math.atan2(cy(P) - my, cx(P) - mx);
                    for (let i = -2; i <= 2; i++)
                        G.eshots.push(new EShot('spark', mx, my, Math.cos(base + i * 0.3) * 2.4, Math.sin(base + i * 0.3) * 2.4, { w: 10, h: 10, dmg: 3 }));
                    SFX('spark');
                }
                if (++this.aiT > 66)
                    this.setAI('swim');
                break;
            case 'bolt':
                if (this.aiT < 30)
                    this.moveTo(R.mid, R.top + 20, 0.08);
                if (this.aiT === 30) {
                    const px = cx(P);
                    const choices = [px, px - 56, px + 56];
                    if (this.hp < 14)
                        choices.push(px + (Math.random() < 0.5 ? -112 : 112));
                    this.bolts = [...new Set(choices.map(x => Math.round(clamp(x, R.l + 8, R.r - 8))))]
                        .filter(x => Math.abs(x - px) >= 40).slice(0, this.hp < 14 ? 4 : 3);
                    SFX('spark');
                }
                if (this.aiT === 66) {
                    for (const x of this.bolts)
                        G.eshots.push(new EShot('bolt', x, (R.top + R.floor) / 2, 0, 0, { w: 12, h: R.floor - R.top, dmg: 4, life: 22, big: true, pierce: true, upd: () => { }, drw: drawBolt }));
                    this.bolts = [];
                    SFX('thunder');
                    G.flash = 4;
                    G.shake = 6;
                }
                if (++this.aiT > 100)
                    this.setAI('swim');
                break;
            case 'dive':
                if (this.aiT === 0) {
                    this.launchX = cx(this);
                    this.launchY = cy(this);
                    this.targetX = clamp(cx(P), Math.max(R.l + 12, this.launchX - 64), Math.min(R.r - 12, this.launchX + 64));
                    this.targetY = R.floor - this.h / 2 - 3;
                    this.vx = 0;
                    this.vy = 0;
                }
                if (this.aiT < 24) {
                    this.x = this.launchX - this.w / 2;
                    this.y = this.launchY - this.h / 2;
                }
                if (this.aiT === 24) {
                    const dx = this.targetX - this.launchX, dy = this.targetY - this.launchY, len = Math.hypot(dx, dy) || 1;
                    this.dvx = dx / len * 4.6;
                    this.dvy = dy / len * 4.6;
                    SFX('dash');
                }
                if (this.aiT >= 24) {
                    this.x += this.dvx;
                    this.y += this.dvy;
                    this.face = sign(this.dvx) || this.face;
                }
                if (++this.aiT > 58 || (this.aiT > 26 && (this.y + this.h >= R.floor - 3 || this.x <= R.l + 3 || this.x + this.w >= R.r - 3)))
                    this.setAI('swim');
                break;
        }
        clampIn();
    }
    draw() {
        const fl = this.fl();
        // body rings light up (all together while a spread/bolt charges, otherwise as a pulse running head to tail)
        const last = this.segs.length - 1;
        const wind = (this.ai === 'spread' && this.aiT > 8 && this.aiT < 30) || (this.ai === 'bolt' && this.aiT >= 30 && this.aiT <= 66);
        for (let i = last; i >= 0; i--) {
            const s = this.segs[i];
            if (s.dead)
                continue;
            const lit = wind || ((G.t >> 2) - i) % 9 === 0;
            // the tail blade points away from the body
            if (i === last)
                drawW(lit ? this.S.tailHot : this.S.tail, cx(s), cy(s), cx(s) > cx(this.segs[i - 1]), fl);
            else
                drawW((lit ? this.S.hot : this.S.body)[i], cx(s), cy(s), false, fl);
        }
        const open = (this.ai === 'spread' && this.aiT > 12) || (this.ai === 'bolt' && this.aiT > 30 && this.aiT < 70) || this.stun > 0;
        drawW(this.stun > 0 ? this.S.hurt : open ? this.S.open : this.S.head, cx(this), cy(this), this.face < 0, fl);
        // bolt warnings
        for (const x of this.bolts) {
            if ((G.t >> 1) & 1)
                continue;
            const sx = Math.round(x - G.camx);
            ctx.fillStyle = '#ffe040';
            ctx.fillRect(sx - 6, ROOM().floor - 3 - G.camy, 12, 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx - 1, ROOM().top - G.camy, 2, 6);
        }
        if (this.ai === 'dive' && this.aiT < 24 && this.state === 'fight') {
            const x = Math.round(this.targetX - G.camx), y = Math.round(this.targetY - G.camy);
            ctx.fillStyle = '#ffe040';
            ctx.fillRect(x - 8, y - 1, 17, 2);
            ctx.fillRect(x - 1, y - 8, 2, 17);
            ctx.strokeStyle = '#fff3a0';
            ctx.strokeRect(x - 5, y - 5, 10, 10);
        }
    }
}
function drawBolt(s) {
    const x0 = Math.round(cx(s) - G.camx), y0 = Math.round(s.y - G.camy), y1 = y0 + s.h;
    let x = x0;
    for (let y = y0; y < y1; y += 6) {
        const nx = x0 + rndi(-5, 5);
        ctx.fillStyle = '#806010';
        ctx.fillRect(Math.min(x, nx) - 3, y, Math.abs(nx - x) + 7, 7);
        ctx.fillStyle = '#ffe040';
        ctx.fillRect(Math.min(x, nx) - 2, y, Math.abs(nx - x) + 5, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.min(x, nx), y, Math.abs(nx - x) + 1, 6);
        x = nx;
    }
}
// ===== OVERLORD ZENITH : final boss =====
let ZENITH_DRAFT_SPRITES;
// The original set remains authoritative for the transformation effect.
function zenithDraftSprites() {
    if (ZENITH_DRAFT_SPRITES)
        return ZENITH_DRAFT_SPRITES;
    const A = rampOf('#7348be', 0.32, 1.7), Ad = rampOf('#352649', 0.38, 1.5), Gd = rampOf('#edc15b', 0.35, 1.6), C = rampOf('#b53051', 0.34, 1.5);
    const art = (pose) => mkSpr(selout(paint(46, 56, p => {
        const flow = pose === 'float' || pose === 'dash';
        armorPlate(p, [[13, 16], [22, 18], [18, 32], [17, 48], [flow ? 5 : 8, 52], [flow ? 0 : 4, 44], [7, 30]], C);
        armorPlate(p, [[11, 22], [13, 35], [flow ? 2 : 6, 47], [9, 48], [16, 32]], rampOf('#661d3c', 0.4, 1.5));
        // Far limbs sit behind the narrow side-on torso.
        blob(p, SH.cap(21, 20, 23, 31, 2.5), Ad, { flat: true, dith: 0 });
        armorPlate(p, [[20, 29], [25, 29], [26, 34], [20, 34]], Gd);
        if (pose === 'float') {
            armorPlate(p, [[21, 32], [26, 33], [23, 43], [24, 49], [17, 49], [17, 45]], Ad);
            armorPlate(p, [[18, 43], [23, 43], [27, 49], [26, 52], [17, 51]], Gd);
        }
        else {
            armorPlate(p, [[19, 32], [24, 32], [23, 44], [26, 49], [18, 50], [16, 44]], Ad);
            armorPlate(p, [[18, 45], [24, 45], [29, 49], [28, 52], [15, 52], [15, 49]], Gd);
            armorPlate(p, [[14, 32], [20, 32], [19, 41], [22, 47], [17, 49], [12, 43]], A);
            armorPlate(p, [[13, 43], [19, 44], [21, 49], [26, 50], [26, 53], [12, 53], [10, 49]], Gd);
            p.hl(13, 46, 5, Gd[4]);
            p.hl(12, 52, 13, Ad[0]);
        }
        armorPlate(p, [[15, 17], [22, 16], [28, 20], [27, 27], [22, 33], [14, 31], [12, 24]], A);
        armorPlate(p, [[22, 18], [27, 21], [26, 26], [22, 29], [20, 25]], Gd);
        p.r(24, 22, 2, 3, '#65ffb5');
        p.px(25, 22, '#ffffff');
        armorPlate(p, [[14, 30], [23, 30], [26, 32], [24, 35], [14, 34]], Gd);
        p.r(22, 31, 2, 2, '#65ffb5');
        armorPlate(p, [[19, 17], [22, 12], [26, 14], [28, 19], [22, 21]], Ad);
        // Profile helmet: one temple plate, forward brow, eye and chin.
        armorPlate(p, [[17, 8], [14, 1], [16, 0], [21, 6]], Gd);
        armorPlate(p, [[23, 7], [24, 1], [26, 0], [27, 8]], Gd);
        armorPlate(p, [[14, 8], [19, 4], [24, 5], [28, 9], [29, 12], [25, 17], [18, 16], [14, 12]], A);
        armorPlate(p, [[15, 8], [19, 6], [22, 8], [21, 13], [17, 14], [14, 11]], Gd);
        p.hl(17, 9, 3, Gd[4]);
        p.r(23, 9, 6, 3, Ad[0]);
        p.hl(25, 10, 4, pose === 'hurt' ? '#ffffff' : '#ff557d');
        p.px(28, 10, '#ffe0dc');
        armorPlate(p, [[23, 12], [29, 12], [30, 14], [27, 17], [23, 16]], Gd);
        p.hl(27, 14, 3, Ad[0]);
        // Near shoulder overlaps the torso instead of forming a frontal pair.
        const arm = pose === 'cast' ? [[17, 20], [26, 23], [38, 22]] : pose === 'dash' ? [[17, 20], [23, 27], [34, 29]] : [[17, 20], [16, 28], [19, 34]];
        for (let i = 1; i < arm.length; i++)
            blob(p, SH.cap(...arm[i - 1], ...arm[i], 2.6), A, { flat: true, dith: 0 });
        armorPlate(p, [[12, 17], [14, 10], [18, 14], [22, 18], [21, 23], [15, 24], [11, 21]], Gd);
        p.hl(14, 18, 5, Gd[4]);
        const [gx, gy] = arm[2];
        armorPlate(p, [[gx - 3, gy - 3], [gx + 2, gy - 3], [gx + 4, gy], [gx + 2, gy + 4], [gx - 3, gy + 3]], Gd);
        if (pose === 'cast')
            blob(p, SH.ell(43.5, 22, 2.2, 2.2), ['#a01040', '#ff2060', '#ff80b0', '#ffe0f0', '#ffffff'], { ol: null });
    }, null)), 21, 53);
    return ZENITH_DRAFT_SPRITES = { idle: art('idle'), cast: art('cast'), dash: art('dash'), float: art('float'), hurt: art('hurt') };
}
// Overlord Zenith attack contract (docs/plans/campaign-redesign/stages/12-zenith-citadel-redesign.md#overlord-zenith). Every attack runs on its
// own clock (aiT) and owns its shots (`o.owner`); it rests until they are gone. Phase one shuffles four attacks per bag. In phase two, below
// 14 HP, each first attack hands over to its partner after a 24-tick halo tell (link); the pair ends with one 90-tick float.
const ZENITH_PHASE1 = ['spread', 'dash', 'orbs', 'warp'];
const ZENITH_PHASE2 = ['laser', 'rain', 'spiral', 'dive'];
const ZENITH_PAIR = { laser: 'dive', dive: 'rain', rain: 'spiral', spiral: 'laser' };
const ZENITH_LANES = [37, 112, 187]; // centres of the three 64 px rain lanes, from the room's left edge
const ZENITH_SPIRAL = [24, 29, 34, 39, 60, 65, 70, 75, 96, 101, 106, 111];
class Zenith extends Boss {
    constructor(x) {
        super(x, 20, 42, SCREEN_TEXT.bosses.zenith);
        this.S = zenithDraftSprites();
        this.firstS = zenithSprites();
        this.secondS = zenithSecondSprites();
        this.phase = 1;
        this.vis = true;
        this.side = 1;
        this.restT = 0;
        this.restDur = 0;
        this.paired = false;
        this.next = '';
        this.lane = -1;
        this.dest = 0;
    }
    dmgMod(s, d) { return s.weapon > 0 ? 2 : d; }
    onWeak() { }
    setAI(n) { this.ai = n; this.aiT = 0; this.restT = 0; }
    enter() {
        const R = ROOM();
        this.y = R.floor - this.h;
        this.vis = this.t > 40 || ((this.t >> 1) & 1) === 0 && this.t > 10;
        if (this.t === 10)
            SFX('warpin');
        if (this.t > 50) {
            this.vis = true;
            this.state = 'pose';
            this.aiT = 0;
            this.onGround = true;
        }
    }
    onZero() {
        if (this.phase === 1) {
            this.phase = 2;
            this.state = 'transform';
            this.aiT = 0;
            this.intangible = true;
            G.eshots = [];
            G.flash = 10;
            SFX('bigexplode');
            this.vx = 0;
            this.vy = 0;
            this.attackBag = [];
            this.lastAttack = undefined;
            this.paired = false;
            this.lane = -1;
            this.setAI('idle');
            return;
        }
        this.die();
    }
    physics() {
        if (this.phase === 2) {
            this.x += this.vx;
            this.y += this.vy;
            const R = ROOM();
            this.x = clamp(this.x, R.l + 2, R.r - this.w - 2);
            this.y = clamp(this.y, R.top + 2, R.floor - this.h);
            return;
        }
        super.physics();
    }
    update() {
        if (this.state === 'transform') {
            this.t++;
            this.aiT++;
            if (this.aiT % 8 === 0)
                spawnFx('boom', this.x + rnd(0, this.w), this.y + rnd(0, this.h));
            if (this.aiT > 40) {
                this.y -= 0.6;
                if (this.aiT % 3 === 0 && this.hp < this.maxhp) {
                    this.hp++;
                    SFX('bosshp');
                }
            }
            if (this.aiT > 40 && this.hp >= this.maxhp) {
                this.state = 'fight';
                this.intangible = false;
                this.restDur = 70;
                this.setAI('rest');
            }
            return;
        }
        super.update();
    }
    fight() {
        const P = G.player, R = ROOM(), ai = this.ai;
        if (this.phase === 1)
            this.fight1(P, R);
        else
            this.fight2(P, R);
        if (this.ai === ai)
            this.aiT++; // an attack's first frame is tick 0; a change in this frame already reset the clock
        this.physics();
    }
    fight1(P, R) {
        switch (this.ai) {
            case 'idle':
                this.vx = 0;
                this.facePlayer();
                if (this.aiT > 30)
                    this.nextAttack();
                break;
            case 'spread':
                this.vx = 0;
                this.facePlayer();
                if (this.aiT === 24 || this.aiT === 47)
                    this.fan(P);
                if (this.aiT === 67)
                    this.endAttack(30);
                break;
            case 'dash':
                if (this.aiT < 24) {
                    this.vx = 0;
                    if (this.aiT === 0)
                        this.facePlayer();
                    break;
                }
                if (this.aiT === 24)
                    SFX('dash');
                this.vx = this.face * 5;
                if (this.aiT % 2 === 0)
                    G.fx.push(new AfterImage(this.firstS.dash, cx(this), this.y + this.h + 1, this.face < 0));
                if (this.aiT >= 94 || (this.aiT > 24 && this.atWall())) {
                    this.vx = 0;
                    this.endAttack(36);
                }
                break;
            case 'orbs':
                this.vx = 0;
                if (this.aiT === 5) {
                    for (let i = 0; i < 4; i++) {
                        const s = new EShot('ball', cx(this), cy(this), 0, 0, { w: 8, h: 8, dmg: 3, life: 300, upd: orbitOrb, drw: drawZenithOrb });
                        s.o.boss = this;
                        s.o.a = i * Math.PI / 2;
                        s.o.launch = 50 + i * 10;
                        this.own(s);
                    }
                    SFX('spark');
                }
                if (this.aiT === 100)
                    this.endAttack(30);
                break;
            case 'warp':
                this.intangible = true;
                this.vx = 0;
                if (this.aiT === 0)
                    this.dest = Math.abs(cx(P) - (R.l + 30)) >= Math.abs(cx(P) - (R.r - 30)) ? R.l + 30 : R.r - 30;
                if (this.aiT === 24) {
                    this.x = this.dest - this.w / 2;
                    this.y = R.floor - this.h;
                    SFX('warpin');
                }
                this.vis = this.aiT < 24 || ((this.aiT >> 1) & 1) === 1;
                if (this.aiT === 42) {
                    this.vis = true;
                    this.intangible = false;
                    this.setAI('spread');
                }
                break;
            case 'rest':
                this.rest(R);
                break;
        }
    }
    fight2(P, R) {
        switch (this.ai) {
            case 'rest':
                this.rest(R);
                break;
            case 'link':
                this.link(R);
                break;
            case 'laser':
                this.laser(P, R);
                break;
            case 'rain':
                this.rain(P, R);
                break;
            case 'spiral':
                this.vx *= 0.9;
                this.vy *= 0.9;
                if (ZENITH_SPIRAL.includes(this.aiT)) {
                    const a = this.aiT * 0.3;
                    for (const o of [0, Math.PI])
                        this.own(new EShot('bullet', cx(this), cy(this), Math.cos(a + o) * 2.1, Math.sin(a + o) * 2.1, { w: 6, h: 6, dmg: 3, life: 120, solid: true }));
                    SFX('eshot');
                }
                if (this.aiT === 112)
                    this.endAttack(70);
                break;
            case 'dive':
                if (this.aiT < 24) {
                    this.vx *= 0.8;
                    this.vy *= 0.8;
                }
                if (this.aiT === 24) {
                    const [vx, vy] = aimAt(cx(this), cy(this), 4.8);
                    this.vx = vx;
                    this.vy = vy;
                    SFX('dash');
                }
                if (this.aiT > 24 && this.aiT % 2 === 0)
                    G.fx.push(new AfterImage(this.secondS.dash, cx(this), this.y + this.h + 1, this.face < 0));
                if (this.aiT >= 56 || (this.aiT > 24 && this.y + this.h >= R.floor - 1)) {
                    this.vx = 0;
                    this.vy = -2;
                    this.endAttack(70);
                }
                break;
        }
    }
    // Phase-two beam: side and refuge fixed at tick 0; the beam is 10 px high at floor - 12 and burns for 44 ticks from tick 70.
    laser(P, R) {
        if (this.aiT === 0)
            this.side = cx(P) < R.mid ? 1 : -1;
        const tx = this.side > 0 ? R.r - 24 : R.l + 24, ty = R.floor - 56;
        this.face = -this.side;
        if (this.aiT < 40) {
            this.vx = (tx - cx(this)) * 0.1;
            this.vy = (ty - cy(this)) * 0.1;
        }
        else {
            this.vx = 0;
            this.vy = 0;
        }
        if (this.aiT === 40)
            SFX('warpout');
        if (this.aiT === 70) {
            const x0 = this.face > 0 ? cx(this) + 16 : R.l, x1 = this.face > 0 ? R.r : cx(this) - 16;
            this.own(new EShot('laser', (x0 + x1) / 2, R.floor - 12, 0, 0, { w: x1 - x0, h: 10, dmg: 5, life: 44, big: true, pierce: true, upd: () => { }, drw: drawLaser }));
            SFX('laser');
            G.shake = 4;
        }
        if (this.aiT >= 124)
            this.endAttack(70);
    }
    // Rain: the safe lane is picked at tick 0 (the one nearest Giga), its balls fall from the ceiling outside it, and it stays shown until they are gone.
    rain(P, R) {
        if (this.aiT === 0)
            this.lane = R.l + ZENITH_LANES[this.nearestLane(P, R)] - 32;
        this.vx = (R.mid - cx(this)) * 0.06;
        this.vy = (R.top + 24 - cy(this)) * 0.06;
        if (this.aiT > 20 && this.aiT < 120 && this.aiT % 7 === 0)
            this.rainBall(R);
        if (this.aiT === 130)
            this.endAttack(70);
    }
    nearestLane(P, R) {
        let best = 0;
        for (let i = 1; i < ZENITH_LANES.length; i++)
            if (Math.abs(R.l + ZENITH_LANES[i] - cx(P)) < Math.abs(R.l + ZENITH_LANES[best] - cx(P)))
                best = i;
        return best;
    }
    rainBall(R) {
        const lo = this.lane - 4, hi = this.lane + 68;
        let x = rnd(R.l + 8, R.r - 8);
        for (let i = 0; i < 16 && x >= lo && x <= hi; i++)
            x = rnd(R.l + 8, R.r - 8);
        this.own(new EShot('ball', x, R.top + 4, 0, 1.6, { w: 8, h: 8, dmg: 3, grav: 0.04, life: 140, solid: true }));
        if (this.aiT % 21 === 0)
            SFX('eshot');
    }
    fan(P) {
        const mx = cx(this) + this.face * 20, my = this.y + 22, base = Math.atan2(cy(P) - my, cx(P) - mx);
        for (let i = -2; i <= 2; i++)
            this.own(new EShot('ball', mx, my, Math.cos(base + i * 0.25) * 2.7, Math.sin(base + i * 0.25) * 2.7, { w: 8, h: 8, dmg: 3, life: 90, solid: true }));
        SFX('laser');
    }
    // Emission is over. A first attack below 14 HP in phase two hands over to its partner once its shots are gone; anything else rests.
    endAttack(rest) {
        if (this.phase === 2 && !this.paired && this.hp < 14 && ZENITH_PAIR[this.ai]) {
            this.next = ZENITH_PAIR[this.ai];
            this.setAI('link');
            return;
        }
        this.restDur = this.paired ? 90 : rest;
        this.setAI('rest');
    }
    nextAttack() {
        this.paired = false;
        this.lane = -1;
        this.setAI(nextBossAttack(this, this.phase === 2 ? ZENITH_PHASE2 : ZENITH_PHASE1));
    }
    // Recovery: stationary in phase one, the vulnerable float in phase two. Held while any owned shot is still alive.
    rest(R) {
        if (this.phase === 2)
            this.floatBand(R);
        else
            this.vx = 0;
        if (this.owned()) {
            this.restT = 0;
            return;
        }
        if (++this.restT >= this.restDur)
            this.nextAttack();
    }
    link(R) {
        this.floatBand(R);
        if (this.owned()) {
            this.restT = 0;
            return;
        }
        if (++this.restT >= 24) {
            this.paired = true;
            this.setAI(this.next);
        }
    }
    // Phase-two float band: the body's centre hovers 80 px above the floor, so a jump shot reaches it.
    floatBand(R) {
        const tx = R.mid + Math.sin(this.t * 0.02) * 80, ty = R.floor - 80 + Math.sin(this.t * 0.05) * 12;
        this.vx = (tx - cx(this)) * 0.05;
        this.vy = (ty - cy(this)) * 0.05;
        this.facePlayer();
    }
    own(s) { s.o.owner = this; G.eshots.push(s); }
    owned() { return G.eshots.some(s => s.o.owner === this); }
    draw() {
        if (!this.vis)
            return;
        this.drawTells(ROOM());
        let s = this.S.idle;
        if (this.state === 'transform')
            s = (this.t >> 2) & 1 ? this.S.hurt : this.S.float;
        else if (this.phase === 2)
            s = zenithSecondPose(this);
        else
            s = zenithFirstPose(this);
        if (this.phase === 2 || this.state === 'transform') {
            const flare = this.ai === 'link', r = flare ? 28 : 20 + ((G.t >> 1) % 6);
            ctx.fillStyle = flare && (this.restT & 2) ? '#ffffff' : (G.t & 4) ? '#ff2060' : '#a040ff';
            for (let i = 0; i < 10; i++) {
                const a = G.t * 0.05 + i * 0.628;
                ctx.fillRect(Math.round(cx(this) + Math.cos(a) * r - G.camx), Math.round(cy(this) + Math.sin(a) * r * 1.2 - G.camy), 2, 2);
            }
        }
        if (this.phase === 2 && this.ai === 'laser' && this.aiT > 40 && this.aiT < 70) {
            const gx = cx(this) + this.face * 20 - G.camx, gy = this.y + ZENITH_SECOND_CHARGE_Y - G.camy, rr = (70 - this.aiT) / 3;
            ctx.fillStyle = (G.t & 2) ? '#ffffff' : '#ff60a0';
            ctx.fillRect(Math.round(gx - rr / 2), Math.round(gy - rr / 2), Math.ceil(rr), Math.ceil(rr));
        }
        drawW(s, cx(this), this.y + this.h + 1, this.face < 0, this.fl());
    }
    // Warnings, drawn behind the body (helpers after drawLaser): the warp destination materialises as Zenith's own silhouette over a
    // bracketed footprint; the laser band shows energy streaming into the emitter and a core line thickening toward the shot, with the
    // refuge behind Zenith as a green-lit column; the rain's safe lane is the same refuge column, while the charged ceiling outside it
    // sheds a falling static curtain during the warning and emission. Danger flows or falls, refuges only rise: motion and shape carry
    // each meaning, colour is secondary.
    drawTells(R) {
        if (this.ai === 'warp' && this.aiT < 24)
            zenithWarpTell(this, R);
        if (this.ai === 'laser' && this.phase === 2 && this.aiT < 70)
            zenithLaserTell(this, R);
        if (this.lane >= 0) {
            if (this.ai === 'rain' && this.aiT < 120)
                zenithRainCurtain(this, R);
            zenithRefuge(this.lane, this.lane + 64, R.top, R.floor);
        }
    }
}
class AfterImage {
    constructor(s, x, y, flip, color = '#c060ff') { this.color = color; this.s = s; this.x = x; this.y = y; this.flip = flip; this.t = 0; this.dead = false; }
    update() { if (++this.t > 10)
        this.dead = true; }
    draw() { if (this.t & 1)
        return; ctx.globalAlpha = 0.5 - this.t * 0.04; drawW(this.s, this.x, this.y, this.flip, this.color); ctx.globalAlpha = 1; }
}
function orbitOrb(s) {
    const o = s.o, b = o.boss;
    if (s.t < o.launch) {
        o.a += 0.1;
        s.x = cx(b) + Math.cos(o.a) * 26 - 4;
        s.y = cy(b) + Math.sin(o.a) * 26 - 4;
        if (b.dead || b.state !== 'fight')
            s.dead = true;
    }
    else {
        if (s.t === o.launch) {
            [s.vx, s.vy] = aimAt(cx(s), cy(s), 3);
            s.life = 90;
            SFX('eshot');
        }
        s.x += s.vx;
        s.y += s.vy;
    }
}
// Orbit orb (drw): dark-edged 8x8 that brightens for its last 12 orbit ticks before the launch.
function drawZenithOrb(s) {
    const o = s.o, x = Math.round(s.x - G.camx), y = Math.round(s.y - G.camy);
    const charging = s.t >= o.launch - 12 && s.t < o.launch;
    ctx.fillStyle = '#801040';
    ctx.fillRect(x - 1, y - 1, 10, 10);
    ctx.fillStyle = charging ? '#ffffff' : '#ff60a0';
    ctx.fillRect(x, y, 8, 8);
}
function drawLaser(s) {
    const x = Math.round(s.x - G.camx), y = Math.round(s.y - G.camy), f = G.t & 2;
    const shrink = s.life < 8 ? (8 - s.life) >> 1 : 0;
    ctx.fillStyle = '#801040';
    ctx.fillRect(x, y - 2 + shrink, s.w, s.h + 4 - shrink * 2);
    ctx.fillStyle = f ? '#ff3080' : '#ff60a0';
    ctx.fillRect(x, y + shrink, s.w, s.h - shrink * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y + 3 + shrink, s.w, Math.max(0, 4 - shrink * 2));
}
// ---------- Overlord Zenith telegraphs (Zenith.drawTells) ----------
// One language for the whole fight: danger is Zenith's magenta energy flowing or falling toward where it will strike; a refuge is a
// green-lit column with a solid floor plate, end posts and motes drifting slowly upward. Nothing inside a refuge moves down or
// sideways, so safe and dangerous areas read by shape and motion without colour. Colours come from ZENITH_SECOND_PAL / ZENITH_FIRST_PAL.
const ZENITH_TELL_GHOST = '#c787f3'; // warp silhouette (palette 5)
const ZENITH_TELL_HOT = '#ffffff';
const ZENITH_TELL_MAG = '#f244b7'; // palette K
const ZENITH_TELL_MAG_DIM = '#9b1b72'; // palette J
const ZENITH_TELL_PALE = '#ffc0eb'; // palette L
const ZENITH_TELL_VIO = '#9347de'; // palette 4
const ZENITH_TELL_SAFE = '#5beb8a'; // palette O
const ZENITH_TELL_SAFE_HI = '#d6ffe7'; // palette P
const ZENITH_TELL_SAFE_DK = '#14a754'; // palette N
// Refuge column [x0, x1) from top to floor (world px): a faint green wash with the old two-step flicker, a solid 2 px floor plate
// with a lit top row, 2x6 end posts on both edges, and one 1x2 mote per 8 px of width rising at 0.5 px/tick.
function zenithRefuge(x0, x1, top, floor) {
    const L = Math.round(x0 - G.camx), w = Math.round(x1 - x0), T = Math.round(top - G.camy), F = Math.round(floor - G.camy), h = F - T;
    if (w < 8)
        return;
    ctx.fillStyle = (G.t & 4) ? 'rgba(91,235,138,0.26)' : 'rgba(91,235,138,0.16)';
    ctx.fillRect(L, T, w, h);
    ctx.fillStyle = ZENITH_TELL_SAFE_DK;
    ctx.fillRect(L, F - 2, w, 2);
    ctx.fillStyle = (G.t >> 3) & 1 ? ZENITH_TELL_SAFE_HI : ZENITH_TELL_SAFE;
    ctx.fillRect(L + 2, F - 2, w - 4, 1);
    ctx.fillRect(L, F - 6, 2, 6);
    ctx.fillRect(L + w - 2, F - 6, 2, 6);
    const n = w >> 3, span = h - 10;
    for (let i = 0; i < n; i++) {
        ctx.fillStyle = i % 3 === 0 ? ZENITH_TELL_SAFE_HI : ZENITH_TELL_SAFE;
        ctx.fillRect(L + 3 + i * 8 + (i * 5) % 3, F - 6 - Math.floor((G.t * 0.5 + i * 37) % span), 1, 2);
    }
}
// Sprite `s` as a ZENITH_TELL_GHOST silhouette drawn one scanline at a time, anchored like drawW (foot point x, footY). Until
// `solid`, only every other row is drawn and the row set swaps every 2 ticks (interlace shimmer); each row is shifted by a sine
// wobble of (1 - p) * 6 px, so the image settles as p reaches 1. Alpha rises 0.35 -> 0.75 with p. A 2-row white scan band (the
// same silhouette in ZENITH_TELL_HOT, unwobbled, full alpha) sweeps from 46 rows above the feet down to the feet as p goes 0 -> 1, so
// the materialisation also shows how much warning is left. Uses drawSpr's silhouette cache (keys colour + 'f'/'n').
function zenithWarpGhost(s, x, footY, flip, p, solid) {
    const k = ZENITH_TELL_GHOST + (flip ? 'f' : 'n'), img = s.sil[k] || (s.sil[k] = silhouette(flip ? s.f : s.c, ZENITH_TELL_GHOST));
    const dx = Math.round(x - (flip ? s.w - s.ax : s.ax) - G.camx), dy = Math.round(footY - s.ay - G.camy), amp = (1 - p) * 6;
    ctx.globalAlpha = 0.35 + 0.4 * p;
    for (let row = solid ? 0 : (G.t >> 1) & 1; row < s.h; row += solid ? 1 : 2) {
        ctx.drawImage(img, 0, row, s.w, 1, dx + Math.round(Math.sin(row * 0.6 + G.t * 0.4) * amp), dy + row, s.w, 1);
    }
    ctx.globalAlpha = 1;
    const hk = ZENITH_TELL_HOT + (flip ? 'f' : 'n'), hot = s.sil[hk] || (s.sil[hk] = silhouette(flip ? s.f : s.c, ZENITH_TELL_HOT));
    const sr = clamp(s.ay - 46 + Math.round(p * 44), 0, s.h - 2);
    ctx.drawImage(hot, 0, sr, s.w, 2, dx, dy + sr, s.w, 2);
}
// Warp warning (phase one, aiT 0-23): Zenith's idle silhouette assembles at the destination (facing the room centre), eight motes
// spiral inward onto its centre (an ellipse 30 px wide by 19.5 px tall shrinking every 12 ticks), and two floor brackets mark the
// exact 20 px arrival footprint while a floor line grows from its middle to fill the 12 px between them by tick 23.
function zenithWarpTell(b, R) {
    const p = Math.min(1, b.aiT / 23), x = b.dest, fy = Math.round(R.floor - G.camy), fx = Math.round(x - 10 - G.camx);
    zenithWarpGhost(b.firstS.idle, x, R.floor + 1, x > R.mid, p, b.aiT >= 18);
    for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + G.t * 0.09, r = 30 - (b.aiT * 2 + i * 3) % 24;
        ctx.fillStyle = i & 1 ? ZENITH_TELL_HOT : ZENITH_TELL_MAG;
        ctx.fillRect(Math.round(x + Math.cos(a) * r - 1 - G.camx), Math.round(R.floor - 21 + Math.sin(a) * r * 0.65 - 1 - G.camy), 2, 2);
    }
    ctx.fillStyle = (G.t >> 2) & 1 ? ZENITH_TELL_HOT : ZENITH_TELL_MAG;
    ctx.fillRect(fx, fy - 2, 4, 2);
    ctx.fillRect(fx + 16, fy - 2, 4, 2);
    ctx.fillRect(fx, fy - 6, 1, 4);
    ctx.fillRect(fx + 19, fy - 6, 1, 4);
    const w = 2 * Math.round(6 * p);
    if (w > 0)
        ctx.fillRect(fx + 10 - (w >> 1), fy - 1, w, 1);
}
// Laser warning (phase two, aiT 0-69). The beam band is rows floor-17 .. floor-8 from the wall to 16 px in front of Zenith's centre,
// exactly the EShot made at tick 70; the refuge is everything behind that point. One intake streak per 6 px of band (3/5/7 px long,
// spread over all ten rows, a pale head pixel at the emitter end, a magenta tail) flows toward the emitter (1 px/tick while Zenith
// takes position, 3 px/tick once it charges at tick 40), so the streak cloud fills exactly the band; a core line along the
// band's middle flickers at 1 px, then thickens 2/4/6 px in three 10-tick steps with a white 2 px heart from tick 60; a plate on the
// far wall marks where the beam ends and sparks once charging.
function zenithLaserTell(b, R) {
    const t = b.aiT, beamLeft = b.face < 0, near = beamLeft ? cx(b) - 16 : cx(b) + 16;
    const bx0 = beamLeft ? R.l : near, bx1 = beamLeft ? near : R.r, span = Math.round(bx1 - bx0);
    zenithRefuge(beamLeft ? near : R.l, beamLeft ? R.r : near, R.top, R.floor);
    if (span < 8)
        return;
    const N = Math.round(near - G.camx), x0 = Math.round(bx0 - G.camx), top = Math.round(R.floor - 17 - G.camy), charged = t >= 40;
    const flow = charged ? 40 + (t - 40) * 3 : t;
    const head = charged && (G.t & 2) ? ZENITH_TELL_HOT : ZENITH_TELL_PALE;
    for (let i = 0, n = Math.ceil(span / 6); i < n; i++) {
        const d = (((i * 6 + (i * 5) % 4 - flow) % span) + span) % span, len = Math.min(3 + (i % 3) * 2, span - d), y = top + (i * 7) % 10;
        ctx.fillStyle = ZENITH_TELL_MAG;
        ctx.fillRect(beamLeft ? N - d - len : N + d, y, len, 1);
        ctx.fillStyle = head;
        ctx.fillRect(beamLeft ? N - d - 1 : N + d, y, 1, 1);
    }
    if (charged || (G.t >> 2) & 1) {
        const th = !charged ? 1 : t < 50 ? 2 : t < 60 ? 4 : 6;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = charged ? ZENITH_TELL_MAG : ZENITH_TELL_MAG_DIM;
        ctx.fillRect(x0, top + 5 - (th >> 1), span, th);
        ctx.globalCompositeOperation = 'source-over';
        if (t >= 60 && (G.t & 2)) {
            ctx.fillStyle = ZENITH_TELL_HOT;
            ctx.fillRect(x0, top + 4, span, 2);
        }
    }
    const wx = beamLeft ? x0 : x0 + span - 2;
    ctx.fillStyle = !charged ? ZENITH_TELL_MAG_DIM : (G.t & 2) ? ZENITH_TELL_HOT : ZENITH_TELL_PALE;
    ctx.fillRect(wx, top, 2, 10);
    if (charged)
        ctx.fillRect(beamLeft ? wx + 2 : wx - 2, top + (G.t * 3) % 9, 2, 2);
}
// Rain cause (phase two, while ai is 'rain' and aiT < 120, i.e. the 20-tick warning and the emission): outside the safe lane
// [lane, lane + 64) static falls from the ceiling at 3 px/tick in columns on a grid fixed to the room (every 8 px from R.l + 4 plus a
// 0-2 px jitter per column, so nothing slides when the lane changes): one 1x(3-5) streak per column during the warning, two once the
// balls drop. A column whose first streak has just left the ceiling (its first 6 px) shows a 3x1 spark there, so the ceiling crackles
// irregularly instead of showing a row of dots.
function zenithRainCurtain(b, R) {
    const T = Math.round(R.top - G.camy), h = R.floor - R.top - 12, heavy = b.aiT > 20, lo = b.lane - 1, hi = b.lane + 65;
    for (let c = 0; R.l + 6 + c * 8 < R.r; c++) {
        const wx = R.l + 4 + c * 8 + (c * 5) % 3;
        if (wx >= lo && wx < hi)
            continue;
        const sx = Math.round(wx - G.camx), len = 3 + c % 3, y0 = (G.t * 3 + c * 29) % h;
        ctx.fillStyle = c & 1 ? ZENITH_TELL_VIO : ZENITH_TELL_GHOST;
        ctx.fillRect(sx, T + 2 + y0, 1, len);
        if (heavy)
            ctx.fillRect(sx, T + 2 + (y0 + (h >> 1)) % h, 1, len);
        if (y0 < 6) {
            ctx.fillStyle = (G.t & 2) ? ZENITH_TELL_HOT : ZENITH_TELL_MAG;
            ctx.fillRect(sx - 1, T, 3, 1);
        }
    }
}
let RAPTOR_KIT = null;
const raptorKit = () => RAPTOR_KIT || (RAPTOR_KIT = raptorKitMake());
function raptorKitMake() {
    // Five-tone ramps [outline-dark .. highlight]; shadows lean blue, highlights lean warm.
    const H = ['#1f3a58', '#3a6d8e', '#69b0c7', '#a5ddea', '#eefcff']; // pale-cyan housing
    const Hf = ['#162a44', '#27506b', '#41819b', '#69aabf', '#95ccdb']; // housing far side
    const Wn = ['#4678a0', '#80b4cf', '#c0e5f1', '#e8f9ff', '#ffffff']; // near wing
    const Wf = ['#294b6c', '#44708f', '#6a9fba', '#94c3d6', '#bfe1ec']; // far wing
    const Br = ['#45352a', '#82642d', '#c4a047', '#eed07a', '#fff3c6']; // brass trim
    const Bf = ['#31281f', '#5b4627', '#8b6f35', '#b4924a', '#d8be7a']; // brass far side
    const D = ['#0e1224', '#1a2136', '#2b3856', '#44587c'];
    const GLOW = ['#1c7fb0', '#35bde8', '#8fe9ff', '#dcfcff', '#ffffff'];
    // Fill a shape with caller-chosen hard bands plus an optional 1 px outline; selout() later tints outline pixels inside the silhouette.
    const fill = (p, f, bb, tone, ol = null) => {
        const cw = p.g.canvas.width, ch = p.g.canvas.height;
        const X0 = Math.max(0, Math.floor(bb[0]) - 1), Y0 = Math.max(0, Math.floor(bb[1]) - 1), X1 = Math.min(cw - 1, Math.ceil(bb[2]) + 1), Y1 = Math.min(ch - 1, Math.ceil(bb[3]) + 1);
        const bw = X1 - X0 + 1, m = new Uint8Array(bw * (Y1 - Y0 + 1));
        const at = (x, y) => x >= X0 && x <= X1 && y >= Y0 && y <= Y1 && m[(y - Y0) * bw + x - X0] === 1;
        for (let y = Y0; y <= Y1; y++)
            for (let x = X0; x <= X1; x++)
                if (f(x, y))
                    m[(y - Y0) * bw + x - X0] = 1;
        for (let y = Y0; y <= Y1; y++)
            for (let x = X0; x <= X1; x++) {
                if (at(x, y)) {
                    let dl = 0;
                    while (dl < 3 && at(x - dl - 1, y - dl - 1))
                        dl++;
                    let dd = 0;
                    while (dd < 3 && at(x + dd + 1, y + dd + 1))
                        dd++;
                    p.px(x, y, tone(x, y, dl, dd));
                }
                else if (ol && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)))
                    p.px(x, y, ol);
            }
    };
    // A group shares one silhouette outline: every item is dilated in the outline colour first, then filled in order, so parts of
    // one group are told apart by tone (and an item's own ol) rather than by black seams.
    const group = (p, items) => {
        for (const it of items)
            fill(p, it.f, it.bb, () => OL, OL);
        for (const it of items)
            fill(p, it.f, it.bb, it.tone, it.ol || null);
    };
    const bbox = (pts) => [Math.min(...pts.map(q => q[0])), Math.min(...pts.map(q => q[1])), Math.max(...pts.map(q => q[0])), Math.max(...pts.map(q => q[1]))];
    // Tones: diagonal cel bands lit from the top-left plus a rim, or a flat plate with only the rim.
    const celT = (R, bb) => (x, y, dl, dd) => {
        const t = (x + 0.5 - bb[0]) / (bb[2] - bb[0] + 1) * 0.45 + (y + 0.5 - bb[1]) / (bb[3] - bb[1] + 1) * 0.55;
        let v = t < 0.2 ? 3 : t < 0.52 ? 2 : t < 0.8 ? 1 : 0;
        if (dl === 0 && t < 0.6)
            v = Math.min(4, v + 1);
        if (dd === 0)
            v = Math.max(0, v - 1);
        return R[v];
    };
    const rimT = (R) => (x, y, dl, dd) => dd === 0 ? R[1] : dl === 0 ? R[3] : R[2];
    const P = (pts, R, flat = false) => { const bb = bbox(pts); return { f: SH.poly(pts), bb, tone: flat ? rimT(R) : celT(R, bb) }; };
    const E = (x, y, rx, ry, a, R, flat = false) => { const bb = [x - rx - 1, y - ry - 1, x + rx + 1, y + ry + 1]; return { f: SH.ell(x, y, rx, ry, a), bb, tone: flat ? rimT(R) : celT(R, bb) }; };
    const C = (x1, y1, x2, y2, r1, r2, R) => {
        const bb = [Math.min(x1, x2) - r1 - 1, Math.min(y1, y2) - r1 - 1, Math.max(x1, x2) + r1 + 1, Math.max(y1, y2) + r1 + 1];
        return { f: SH.cap(x1, y1, x2, y2, r1, r2), bb, tone: celT(R, bb) };
    };
    // One chisel-tipped feather rooted at (rx, ry): bright leading edge, three cel bands and an optional brass tip cap.
    const F = (rx, ry, deg, len, w, R, side, tip, line) => {
        const a = deg * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a), nx = -dy * side, ny = dx * side;
        const q = (s, t) => [rx + dx * len * s + nx * w * t, ry + dy * len * s + ny * w * t];
        const pts = [q(0, 1), q(0.78, 1.05), q(1, 0.3), q(0.7, -1), q(0, -1)];
        return { f: SH.poly(pts), bb: bbox(pts), ol: line, tone: (x, y) => {
                const ox = x + 0.5 - rx, oy = y + 0.5 - ry, t = (ox * nx + oy * ny) / w, s = (ox * dx + oy * dy) / len;
                if (tip && s > 0.8 && t > -0.75)
                    return t > 0.5 ? tip[4] : t > -0.1 ? tip[3] : tip[2];
                return t > 0.7 ? R[4] : t > 0.15 ? R[3] : t > -0.45 ? R[2] : R[1];
            } };
    };
    // Wing = [leading-edge angle in degrees, shoulder-to-tip length, spread of the primaries]; a negative spread mirrors the fan.
    // The leading primary is drawn first so every following feather overlaps the shaded side of the one before it and each
    // visible strip starts with its own bright leading edge.
    const wing = (sx, sy, wg, R, B, J, T) => {
        const [a, len, spread] = wg, side = spread >= 0 ? 1 : -1, ar = a * Math.PI / 180, ux = Math.cos(ar), uy = Math.sin(ar);
        const line = R === Wn ? '#2c5478' : '#1c3a56', armL = len * 0.3, wx = sx + ux * armL, wy = sy + uy * armL, bx = -uy * side, by = ux * side, it = [];
        for (let i = 0; i < 4; i++) {
            const k = 1 - i / 3, ang = a - spread * (1 - k), L = (len - armL) * (0.6 + 0.4 * k), t = 0.7 + 0.3 * k;
            it.push(F(sx + ux * armL * t, sy + uy * armL * t, ang, L, 2.9, R, side, T, line));
        }
        for (let j = 0; j < 3; j++) {
            const t = 0.3 + j * 0.2;
            it.push(F(sx + ux * armL * t, sy + uy * armL * t, a - spread * (1.2 + j * 0.14), len * (0.42 - j * 0.04), 2.7, R, side, undefined, line));
        }
        // leading-edge covert plate and the shoulder joint
        const cv = P([[sx + bx * 3, sy + by * 3], [wx + bx * 2.8, wy + by * 2.8], [wx + ux * 2.4, wy + uy * 2.4], [wx - bx * 2.4, wy - by * 2.4], [sx - bx * 3, sy - by * 3]], B, true);
        cv.ol = B[0];
        it.push(cv);
        const jt = E(sx, sy, 3.8, 3.8, 0, J);
        jt.ol = J[0];
        it.push(jt);
        return it;
    };
    // Head, facing right: swept crest, dark visor with a slanted eye, hooked beak over a lower mandible. Scales with s for the portrait.
    const head = (p, hx, hy, s, o) => {
        const rot = (o.rot || 0) * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot), cc = o.crest;
        const q = (x, y) => { const X = x * s, Y = y * s; return [hx + X * cr - Y * sr, hy + X * sr + Y * cr]; };
        const Q = (pts) => pts.map(pt => q(pt[0], pt[1]));
        const it = [];
        // crest: three swept plumes, housing-coloured with brass (or flashing) tips
        for (const [ang, L, rx, ry] of [[196, 8, -6, -1], [210, 10.5, -4.5, -3.5], [226, 10.5, -2, -5]]) {
            const [x, y] = q(rx, ry);
            it.push(F(x, y, ang + (o.rot || 0), L * s, 1.8 * s, cc || H, 1, cc ? GLOW : Br));
        }
        it.push(P(Q([[-6.5, -2.5], [-3.5, -6], [2, -7], [6, -5], [8, -1.5], [8, 3], [5, 6], [0, 6.8], [-4.5, 5.5], [-6.5, 2]]), H));
        // darker cheek mask under the visor and a brass brow ridge over it
        it.push(P(Q([[-4.5, 2.2], [3, 2.4], [7.5, 3.4], [4.5, 6.6], [-1, 6.9], [-4.5, 4.8]]), [H[0], H[0], H[1], H[1], H[2]]));
        it.push(P(Q([[-3.4, -5.2], [3, -6.2], [8.6, -3.8], [8.8, -1.8], [2, -3.4], [-4, -2.6]]), Br));
        // beak: the upper mandible curves into a downward hook; the jaws hinge at the back of the beak, the gap shows a mouth lit cyan
        const hg = [5.5, 3], th = (o.open || 0) * 8 * Math.PI / 180;
        const jaw = (pts, ang) => Q(pts.map(([x, y]) => [hg[0] + (x - hg[0]) * Math.cos(ang) - (y - hg[1]) * Math.sin(ang), hg[1] + (x - hg[0]) * Math.sin(ang) + (y - hg[1]) * Math.cos(ang)]));
        if (o.open) {
            const m = P(Q([[5.5, 1.6]]).concat(jaw([[13, 3.6]], -th * 0.3), jaw([[11.5, 3.6]], th * 1.15), Q([[5.5, 4.6]])), D);
            m.tone = (x, y) => y < m.bb[1] + 2 * s ? '#bff6ff' : D[0];
            it.push(m);
        }
        it.push(P(jaw([[5.5, 3.4], [11.5, 3.6], [9.5, 6.6], [5.5, 6.4]], th * 1.15), [Br[0], Br[1], Br[1], Br[2], Br[3]]));
        it.push(P(jaw([[5, -3.2], [10.5, -2.8], [14, 0.4], [14.4, 5.4], [11.5, 3], [8, 3.2], [5, 2.8]], -th * 0.3), Br));
        group(p, it);
        // visor and eye sit inside the head: no outline of their own
        const vis = Q([[-3, -3], [8.6, -1.6], [8.6, 2], [1, 2.4], [-3.8, 0]]), vb = bbox(vis);
        fill(p, SH.poly(vis), vb, (x, y) => y < vb[1] + 1.1 * s ? D[3] : D[0]);
        const ey = o.eye || '#ffcc78', ey2 = o.eye === '#ffffff' ? '#ffffff' : o.eye === D[0] ? D[2] : '#fff3c4';
        const eye = Q([[0.6, -1.8], [7.6, -0.7], [7.6, 1.1], [2, 0.9]]), eb = bbox(eye);
        fill(p, SH.poly(eye), eb, (x, y) => y < eb[1] + 1.1 * s ? ey : ey2);
        const hi = q(8, -2.4);
        p.px(Math.round(hi[0]), Math.round(hi[1]), Br[4]);
    };
    return { H, Hf, Wn, Wf, Br, Bf, D, GLOW, fill, group, bbox, P, E, C, F, wing, head };
}
let RAPTOR_SPRITES = null;
function raptorSprites() {
    if (RAPTOR_SPRITES)
        return RAPTOR_SPRITES;
    const K = raptorKit(), { H, Hf, Br, Bf, D, Wn, Wf } = K;
    const SX = 36, SY = 43;
    const art = (o) => mkSpr(selout(paint(76, 72, p => {
        const dy = o.dy || 0, hd = o.head || 0, hx = 45, hy = 41 + dy + hd, tail = o.tail || 0, tuck = o.legs === 'tuck';
        if (o.far)
            K.group(p, K.wing(SX - 3, SY + dy, o.far, Wf, Hf, Bf));
        // fanned tail: four brass-tipped housing feathers
        K.group(p, [[198, 14], [184, 18], [170, 18], [156, 13]].map(([ang, L]) => K.F(27, 51 + dy, ang - tail * 3, L, 2.6, H, 1, Br, H[0])));
        // legs: housing thigh, brass shin and a three-clawed foot planted on row 64
        const leg = (lx, R, B) => {
            if (tuck) {
                K.group(p, [K.E(lx, 57 + dy, 5, 3.4, 0.3, R)]);
                p.map(['...xxxxxx....', '..xhhhhhhxx..', '.xhbbbbbbbbxx', '.xbbdbbdbbdbc', '..xxxxxxxxxxc'], lx - 7, 57 + dy, { x: OL, h: B[3], b: B[2], d: B[1], c: B[3] });
                return;
            }
            K.group(p, [K.E(lx, 57 + dy * 0.5, 5.5, 4.5 - dy * 0.15, 0, R), K.C(lx, 60 + dy * 0.5, lx, 62, 1.8, 1.8, B)]);
            p.map(['...xxxxxx....', '..xhhhhhhxx..', '.xhbbbbbbbbxx', '.xbbdbbdbbdbc', '..xxxxxxxxxxc'], lx - 6, 61, { x: OL, h: B[3], b: B[2], d: B[1], c: B[3] });
        };
        leg(43, Hf, Bf);
        // torso leaning forward: neck, brass chest plate with a core gem and a tail clamp
        K.group(p, [K.P([[44, 44 + dy], [50, 47 + dy], [49, 53 + dy], [44, 58 + dy], [35, 60 + dy], [28, 57 + dy], [24, 52 + dy], [26, 47 + dy], [33, 43 + dy]], H),
            K.C(41, 44 + dy, hx - 1, hy + 2, 4, 3.6, H),
            K.P([[24, 48 + dy], [28, 47 + dy], [29, 55 + dy], [25, 56 + dy]], Br, true),
            K.P([[39, 49 + dy], [48, 48 + dy], [50, 53 + dy], [45, 57 + dy], [39, 54 + dy]], Br, true)]);
        p.r(44, 51 + dy, 2, 2, '#bff6ff');
        p.px(44, 51 + dy, '#ffffff');
        p.hl(29, 54 + dy, 9, H[1]);
        p.hl(30, 57 + dy, 9, H[1]);
        p.hl(28, 47 + dy, 4, H[3]);
        leg(34, H, Br);
        // near wing then head, so the face always reads
        K.group(p, K.wing(SX, SY + dy, o.wing, Wn, H, Br, Br));
        K.head(p, hx, hy, 1, { open: o.open, eye: o.eye, rot: o.rot, crest: o.crest });
        if (o.fx)
            o.fx(p);
    }, null)), 38, 65);
    const S = {
        entry: art({ dy: 1, head: 6, tail: -4, legs: 'tuck', wing: [-130, 36, 46], far: [-150, 32, 42] }),
        hover0: art({ wing: [-80, 38, 56], far: [-100, 34, 52] }),
        hover1: art({ wing: [122, 32, -50], far: [112, 29, -46] }),
        warnFan: art({ head: -2, crest: K.GLOW, wing: [-64, 38, 68], far: [-96, 34, 60] }),
        fanFire: art({ head: 1, open: 1.4, wing: [-34, 36, 56], far: [-62, 32, 52], fx: p => K.group(p, [-30, 0, 30].map(a => K.F(59, 44, a, 12, 1.5, K.GLOW, 1, undefined, '#2c8fb4'))) }),
        intake: art({ head: -1, rot: -14, open: 4, wing: [-172, 35, -44], far: [-158, 32, -42], fx: p => { for (let i = 0; i < 3; i++) {
                p.hl(62 - i * 2, 32 + i * 6, 9, '#bff6ff');
                p.hl(68, 32 + i * 6, 3, '#ffffff');
            } } }),
        warnSwoop: art({ dy: 3, head: 5, tail: -2, wing: [172, 35, -26], fx: p => { p.hl(57, 63, 8, '#ffe6ac'); p.hl(60, 61, 4, '#fff3c6'); p.hl(14, 64, 6, '#ffe6ac'); p.hl(14, 62, 3, '#fff3c6'); } }),
        swoop: art({ dy: 1, head: 4, rot: 18, tail: -5, legs: 'tuck', wing: [170, 35, -26], fx: p => { p.hl(3, 58, 8, '#bff6ff'); p.hl(9, 62, 7, '#bff6ff'); p.hl(7, 35, 8, '#bff6ff'); } }),
        landed: art({ dy: 4, head: -1, tail: 2, wing: [150, 26, -36], far: [140, 22, -34] }),
        stun: art({ dy: 1, head: 7, tail: 3, eye: '#ffffff', wing: [118, 28, -44], far: [104, 25, -40], fx: p => { p.px(52, 27, '#ffffff'); p.px(28, 25, '#bff6ff'); p.px(56, 33, '#bff6ff'); p.px(43, 21, '#ffffff'); } }),
        death: art({ dy: 4, head: 8, tail: 4, eye: D[0], legs: 'tuck', wing: [124, 27, -44], far: [108, 24, -40] }),
        blade: [],
    };
    // 12x6 feather blades: flat, falling and rising slants share the damage rectangle's size.
    const blade = (rows) => mkSpr(paint(12, 6, p => p.map(rows, 0, 0, { w: '#ffffff', c: '#c0e5f1', m: '#80b4cf', b: '#c4a047', B: '#eed07a', x: OL }), null), 6, 3);
    const down = ['xxx.........', 'xBbxxxx.....', '.xbbcwwxx...', '..xxmcwwwxx.', '....xmcccwwx', '.....xxxxxx.'];
    S.blade = [
        blade(['...xxxxxx...', '.xxbwwwwwxx.', 'xBbbcwwwwwwx', 'xbbbmccccwx.', '.xxbmmmmxx..', '...xxxxxx...']),
        blade(down),
        blade(down.slice().reverse()),
    ];
    return RAPTOR_SPRITES = S;
}
// The select-screen and stage-intro portrait: a 40x40 bust of the same design (anchor 20, 40), facing right like the pose sprites.
let RAPTOR_PORTRAIT = null;
function raptorPortrait() {
    if (RAPTOR_PORTRAIT)
        return RAPTOR_PORTRAIT;
    const K = raptorKit(), { H, Hf, Br, Bf, Wn, Wf } = K;
    return RAPTOR_PORTRAIT = mkSpr(selout(paint(40, 40, p => {
        K.group(p, K.wing(6, 33, [-150, 14, 40], Wf, Hf, Bf));
        K.group(p, K.wing(10, 34, [-124, 17, 44], Wn, H, Br, Br));
        K.group(p, [K.P([[2, 40], [3, 35], [9, 31], [27, 31], [35, 35], [38, 40]], H), K.C(21, 32, 22, 27, 6, 5, H),
            K.P([[14, 36], [30, 35], [33, 40], [13, 40]], Br, true), K.E(9, 35, 5.2, 4, 0, Br), K.E(33, 36, 4.2, 3.6, 0, Bf)]);
        p.r(22, 38, 3, 2, '#bff6ff');
        p.px(22, 38, '#ffffff');
        K.head(p, 20, 22, 1.2, {});
    }, null)), 20, 40);
}
// Blades ignore ordinary terrain and end at the arena bounds (or their lifetime).
function raptorBladeUpdate(s) {
    s.x += s.vx;
    s.y += s.vy;
    const R = ROOM();
    if (cx(s) < R.l || cx(s) > R.r || cy(s) < R.top || cy(s) > R.floor) {
        s.dead = true;
        spawnFx('hit', clamp(cx(s), R.l, R.r), clamp(cy(s), R.top, R.floor));
    }
}
function drawRaptorBlade(s) {
    const slope = s.vy / (Math.abs(s.vx) || 0.01), B = raptorSprites().blade;
    drawW(slope > 0.45 ? B[1] : slope < -0.45 ? B[2] : B[0], cx(s), cy(s), s.vx < 0);
}
// Raptor telegraphs show the wind that carries each attack instead of outlines: a navy slipstream shade over the exact strip,
// cyan-white streaks with a housing-dark underside flowing the way the attack travels, and real feathers (the fan's blades fanning
// out of the wing, loose down tumbling down the swoop lane). Colours come from the Raptor kit (D[1], H[3], H[0], Wn[4], Br[3]).
const RAPTOR_TELL = { shade: '#1a2136', rim: '#a5ddea', streak: '#ffffff', under: '#1f3a58', down: '#eefcff', brass: '#eed07a', flash: '#ffffff' };
// A fan lane starts 22 px from the body centre and reaches 198 px or the arena bound, whichever is nearer (the old dotted lane's extent).
const RAPTOR_FAN_ROOT = 22, RAPTOR_FAN_REACH = 198;
function raptorFanLaneEnd(x0, y0, c, s, R) {
    let d = RAPTOR_FAN_REACH;
    if (c > 1e-6)
        d = Math.min(d, (R.r - x0) / c);
    else if (c < -1e-6)
        d = Math.min(d, (R.l - x0) / c);
    if (s > 1e-6)
        d = Math.min(d, (R.floor - y0) / s);
    else if (s < -1e-6)
        d = Math.min(d, (R.top - y0) / s);
    return d;
}
// Fills the 6 px wide strip along direction (c, s) from distance d0 to d1 of (x0, y0) in the current fillStyle/globalAlpha:
// one 1 px column (or row, for steep lanes) per pixel along the major axis, so the edges are crisp pixel stairs.
function raptorTellBand(x0, y0, c, s, d0, d1) {
    if (d1 <= d0)
        return;
    if (Math.abs(c) >= Math.abs(s)) {
        const hh = 3 / Math.abs(c), h = Math.max(1, Math.round(hh * 2)), xb = x0 + c * d1, step = c > 0 ? 1 : -1;
        for (let x = Math.round(x0 + c * d0); step > 0 ? x <= xb : x >= xb; x += step) {
            const yc = y0 + s * ((x - x0) / c);
            ctx.fillRect(Math.round(x - G.camx), Math.round(yc - hh - G.camy), 1, h);
        }
    }
    else {
        const hw = 3 / Math.abs(s), w = Math.max(1, Math.round(hw * 2)), yb = y0 + s * d1, step = s > 0 ? 1 : -1;
        for (let y = Math.round(y0 + s * d0); step > 0 ? y <= yb : y >= yb; y += step) {
            const xc = x0 + c * ((y - y0) / s);
            ctx.fillRect(Math.round(xc - hw - G.camx), Math.round(y - G.camy), w, 1);
        }
    }
}
// One wind streak `len` px long starting at distance d along (c, s), offset e px sideways from the lane's centre line:
// white with a cyan 3 px tail and a dark pixel under each, so it reads on pale cloud as well as on the dark tower.
function raptorTellStreak(x0, y0, c, s, d, len, e) {
    const nx = -s * e, ny = c * e;
    for (let k = 0; k < len; k++) {
        const x = Math.round(x0 + c * (d + k) + nx - G.camx), y = Math.round(y0 + s * (d + k) + ny - G.camy);
        ctx.fillStyle = RAPTOR_TELL.under;
        ctx.fillRect(x, y + 1, 1, 1);
        ctx.fillStyle = k < 3 ? RAPTOR_TELL.rim : RAPTOR_TELL.streak;
        ctx.fillRect(x, y, 1, 1);
    }
}
// Gale Raptor: 30x28 body. Hover centre is 64 px above the floor, the swoop lane 32 px and the grounded recovery 14 px
// (room-relative 112 / 144 / 162 for a 176 px floor). A shuffled fan/swoop/gust bag; every attack has a 30-tick warning.
class Raptor extends Boss {
    constructor(x) {
        super(x, 30, 28, SCREEN_TEXT.bosses.raptor);
        setBossWeaknesses(this, 'raptor');
        this.S = raptorSprites();
        this.initialIdle = true;
        this.warningT = 0;
        this.attack = '';
        this.dir = -1;
        this.aimA = 0;
        this.stance = 'hover';
        this.shots = [];
        this.settled = false;
        this.landedFx = false;
    }
    stanceY() { const f = ROOM().floor; return this.stance === 'hover' ? f - 64 : this.stance === 'swoop' ? f - 32 : f - 14; }
    glide(speed = 3) {
        const R = ROOM(), dy = this.stanceY() - cy(this);
        this.y += Math.abs(dy) <= speed ? dy : sign(dy) * speed;
        this.x = clamp(this.x, R.l, R.r - this.w);
    }
    physics() { this.glide(); }
    // At equal x the current facing (and therefore a locked direction) is kept.
    facePlayer() { const d = sign(cx(G.player) - cx(this)); if (d)
        this.face = d; }
    enter() {
        const target = this.stanceY(), dy = target - cy(this);
        this.y += clamp(dy * 0.1, 0.8, 5);
        if (dy <= 1) {
            this.y = target - this.h / 2;
            this.state = 'pose';
            this.aiT = 0;
            SFX('gust');
            G.shake = 4;
        }
    }
    onDie() { this.clearShots(); this.stance = 'ground'; this.vx = 0; }
    update() { const dying = this.state === 'dying'; super.update(); if (dying)
        this.glide(); }
    clearShots() { for (const s of this.shots)
        s.dead = true; this.shots = []; }
    // A weakness hit cancels the attack in progress and the shots it launched, then resumes recovery (on the floor after a swoop).
    onWeak() {
        this.stun = 30;
        this.initialIdle = false;
        this.clearShots();
        if (this.ai === 'swoop' || this.stance === 'swoop')
            this.stance = 'ground';
        this.recover();
    }
    recover() { this.vx = 0; this.warningT = 0; this.attack = ''; this.settled = false; this.setAI('idle'); }
    idleLength() { return this.initialIdle ? 50 : this.hp < 14 ? 24 : 36; }
    aimAngle() { return Math.atan2(cy(G.player) - cy(this), cx(G.player) - cx(this)); }
    launch(a, speed, life) {
        const s = new EShot('blade', cx(this), cy(this), Math.cos(a) * speed, Math.sin(a) * speed, { w: 12, h: 6, dmg: 3, life, upd: raptorBladeUpdate, drw: drawRaptorBlade });
        G.eshots.push(s);
        this.shots = this.shots.filter(e => !e.dead);
        this.shots.push(s);
    }
    chooseAttack() {
        this.attack = nextBossAttack(this, ['fan', 'swoop', 'gust']);
        this.initialIdle = false;
        this.warningT = 0;
        this.settled = false;
        this.landedFx = false;
        this.facePlayer();
        if (this.attack !== 'fan')
            this.dir = this.face;
        this.stance = this.attack === 'swoop' ? 'swoop' : 'hover';
        this.setAI('warning');
        SFX('gustwarn');
    }
    // Fan width stays +-30 degrees; low health only adds blades.
    fireFan() {
        const n = this.hp < 14 ? 7 : 5;
        for (let i = 0; i < n; i++)
            this.launch(this.aimA + (i / (n - 1) - 0.5) * (Math.PI / 3), 2.2, 90);
        SFX('gale');
    }
    // Same push as a wind force zone: 1.0 px/tick on the ground, 1.4 in the air, resolved against terrain; an air dash ignores it.
    pushGiga() {
        for (const P of players())
            if (P.state === 'normal' && P.airDashT <= 0)
                moveWorldForce(P, this.dir * (P.onGround ? FORCE_GROUND : FORCE_AIR));
    }
    fight() {
        const R = ROOM();
        switch (this.ai) {
            case 'idle':
                this.facePlayer();
                this.glide();
                if (++this.aiT >= this.idleLength())
                    this.chooseAttack();
                return;
            case 'warning':
                this.glide();
                if (this.attack === 'fan') {
                    this.facePlayer();
                    this.aimA = this.aimAngle();
                } // last update (tick 30) is the captured aim
                else
                    this.face = this.dir;
                if (++this.warningT === 30)
                    this.setAI(this.attack);
                return;
            case 'fan':
                this.glide();
                if (this.aiT === 0)
                    this.fireFan();
                if (++this.aiT >= 45)
                    this.recover();
                return;
            case 'swoop':
                if (this.aiT === 0)
                    SFX('dash');
                if (!this.settled) {
                    this.x += this.dir * 3.5;
                    if (this.x <= R.l) {
                        this.x = R.l;
                        this.settled = true;
                    }
                    else if (this.x + this.w >= R.r) {
                        this.x = R.r - this.w;
                        this.settled = true;
                    }
                    if (this.settled)
                        this.stance = 'ground';
                }
                this.face = this.dir;
                this.glide(2.5);
                if (this.settled && !this.landedFx && cy(this) >= this.stanceY()) {
                    this.landedFx = true;
                    SFX('stomp');
                    G.shake = 4;
                }
                if (++this.aiT >= 64)
                    this.recover();
                return;
            case 'gust':
                this.glide();
                if (this.aiT === 0)
                    SFX('gust');
                this.pushGiga();
                if (this.aiT === 30) {
                    this.launch(this.aimAngle(), 2.5, 60);
                    SFX('gale');
                }
                if (++this.aiT >= 60)
                    this.recover();
                return;
        }
    }
    swoopLane() {
        const R = ROOM(), y = R.floor - 32 - 14;
        return this.dir > 0 ? { x: this.x, y, w: R.r - this.x, h: 28 } : { x: R.l, y, w: this.x + this.w - R.l, h: 28 };
    }
    currentSprite() {
        const S = this.S, grounded = cy(this) >= ROOM().floor - 15, flap = (this.t >> 3) & 1 ? S.hover1 : S.hover0;
        if (this.state === 'enter')
            return S.entry;
        if (this.state === 'dying')
            return S.death;
        if (this.stun > 0)
            return S.stun;
        if (this.state !== 'fight')
            return flap;
        switch (this.ai) {
            case 'warning': return this.attack === 'fan' ? S.warnFan : this.attack === 'swoop' ? S.warnSwoop : S.intake;
            case 'fan': return this.aiT < 12 ? S.fanFire : flap;
            case 'swoop': return this.settled && grounded ? S.landed : S.swoop;
            case 'gust': return S.intake;
        }
        return grounded ? S.landed : flap;
    }
    draw() {
        const live = this.state === 'fight' && this.stun === 0, warn = live && this.ai === 'warning';
        const fanTell = warn && this.attack === 'fan' && this.warningT > 6;
        if (fanTell)
            this.drawFanLanes();
        if (warn && this.attack === 'swoop')
            this.drawSwoopLane();
        if (live && this.attack === 'gust' && (warn || this.ai === 'gust'))
            this.drawGust(warn);
        drawW(this.currentSprite(), cx(this), this.y + this.h + 1, this.face < 0, this.fl());
        if (fanTell)
            this.drawFanFeathers();
    }
    // Fan warning, behind the body: each blade's 6 px strip is a navy slipstream shade with two streaks racing outward along it.
    // The lanes follow Giga until the aim locks at warning tick 30; the shade pulses darker every other frame from tick 22.
    drawFanLanes() {
        const n = this.hp < 14 ? 7 : 5, R = ROOM(), x0 = cx(this), y0 = cy(this);
        ctx.fillStyle = RAPTOR_TELL.shade;
        ctx.globalAlpha = this.warningT >= 22 && (G.t >> 1) & 1 ? 0.34 : 0.22;
        for (let i = 0; i < n; i++) {
            const a = this.aimA + (i / (n - 1) - 0.5) * (Math.PI / 3), c = Math.cos(a), s = Math.sin(a);
            raptorTellBand(x0, y0, c, s, RAPTOR_FAN_ROOT, raptorFanLaneEnd(x0, y0, c, s, R));
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < n; i++) {
            const a = this.aimA + (i / (n - 1) - 0.5) * (Math.PI / 3), c = Math.cos(a), s = Math.sin(a);
            const span = raptorFanLaneEnd(x0, y0, c, s, R) - RAPTOR_FAN_ROOT - 12;
            if (span > 0)
                for (let k = 0; k < 2; k++)
                    raptorTellStreak(x0, y0, c, s, RAPTOR_FAN_ROOT + ((G.t * 4 + k * 53 + i * 29) % span), 12, k ? -1 : 1);
        }
    }
    // Fan warning, over the body: the real blade sprites, one per lane at its angle, slide 8 px out of the wing between warning
    // ticks 7 and 22 (to 30 px from the centre, 38 with seven blades so they do not overlap), then flash white every 4 frames.
    drawFanFeathers() {
        const n = this.hp < 14 ? 7 : 5, B = this.S.blade, x0 = cx(this), y0 = cy(this);
        const d = (n === 7 ? 38 : 30) - 8 + Math.min(8, (this.warningT - 6) >> 1), flash = this.warningT >= 22 && (G.t >> 2) & 1 ? RAPTOR_TELL.flash : null;
        for (let i = 0; i < n; i++) {
            const a = this.aimA + (i / (n - 1) - 0.5) * (Math.PI / 3), c = Math.cos(a), s = Math.sin(a), slope = s / (Math.abs(c) || 0.01);
            drawW(slope > 0.45 ? B[1] : slope < -0.45 ? B[2] : B[0], Math.round(x0 + c * d), Math.round(y0 + s * d), c < 0, flash);
        }
    }
    // Swoop warning: the lane is the body's swept rectangle from the Raptor to the wall in the locked direction. A navy slipstream
    // shade with soft cyan top and bottom rims fills it, eight streaks and three loose down feathers rush along it in the swoop
    // direction, and a brass bracket (flashing white) stands at the wall where the body stops.
    drawSwoopLane() {
        const L = this.swoopLane(), x0 = Math.round(L.x - G.camx), y0 = Math.round(L.y - G.camy), w = Math.round(L.w), h = L.h, dir = this.dir;
        ctx.fillStyle = RAPTOR_TELL.shade;
        ctx.globalAlpha = this.warningT >= 22 && (G.t >> 1) & 1 ? 0.32 : 0.2;
        ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = RAPTOR_TELL.rim;
        ctx.globalAlpha = 0.6;
        ctx.fillRect(x0, y0, w, 1);
        ctx.fillRect(x0, y0 + h - 1, w, 1);
        ctx.globalAlpha = 1;
        for (let k = 0; k < 8; k++) {
            const row = y0 + 3 + ((k * 13) % (h - 7)), len = 8 + (k % 3) * 4, speed = 4 + (k % 3);
            const travel = (G.t * speed + k * 47) % Math.max(1, w - len), sx = dir > 0 ? x0 + travel : x0 + w - travel - len;
            ctx.fillStyle = RAPTOR_TELL.under;
            ctx.fillRect(sx, row + 1, len, 1);
            ctx.fillStyle = RAPTOR_TELL.streak;
            ctx.fillRect(sx, row, len, 1);
            ctx.fillStyle = RAPTOR_TELL.rim;
            ctx.fillRect(dir > 0 ? sx : sx + len - 3, row, 3, 1);
        }
        for (let k = 0; k < 3; k++) {
            const travel = (G.t * 3 + k * 71) % Math.max(1, w - 7), fx = dir > 0 ? x0 + travel : x0 + w - travel - 7;
            const fy = y0 + 6 + k * 7 + (((G.t >> 3) + k) & 1);
            ctx.fillStyle = RAPTOR_TELL.under;
            ctx.fillRect(fx + 1, fy, 5, 1);
            ctx.fillRect(fx, fy + 1, 7, 1);
            ctx.fillRect(fx + 1, fy + 2, 5, 1);
            ctx.fillStyle = RAPTOR_TELL.down;
            ctx.fillRect(fx + 1, fy + 1, 5, 1);
            ctx.fillStyle = RAPTOR_TELL.brass;
            ctx.fillRect(dir > 0 ? fx + 1 : fx + 5, fy + 1, 1, 1);
        }
        const wx = dir > 0 ? x0 + w - 2 : x0, lip = dir > 0 ? wx - 4 : wx + 2;
        ctx.fillStyle = (G.t >> 1) & 1 ? RAPTOR_TELL.flash : RAPTOR_TELL.brass;
        ctx.fillRect(wx, y0, 2, h);
        ctx.fillRect(lip, y0, 4, 2);
        ctx.fillRect(lip, y0 + h - 2, 4, 2);
    }
    // Streaks flow in the locked push direction across the whole arena: sparse and slow in the warning, dense while it blows.
    drawGust(warn) {
        const R = ROOM(), span = R.r - R.l, n = warn ? 6 : 12, t = warn ? this.warningT : this.aiT + 30;
        ctx.fillStyle = warn && ((G.t >> 2) & 1) ? '#9fe8ff' : '#ffffff';
        for (let i = 0; i < n; i++) {
            const row = R.top + 10 + ((i * 37) % (R.floor - R.top - 18)), len = 8 + (i % 3) * 4, speed = (warn ? 1.5 : 3.5) + (i % 3) * 0.6;
            const travel = Math.floor(t * speed + i * 61) % span, x = this.dir > 0 ? R.l + travel : R.r - travel - len;
            ctx.fillRect(Math.round(x - G.camx), Math.round(row - G.camy), len, 1);
        }
    }
}
const RHINO_RAMPS = {
    A: ['#3e2a0e', '#7c5814', '#c49422', '#ecc450', '#fff0a4'], // construction-yellow armour
    Af: ['#2c1e0c', '#57400f', '#8a6a1a', '#b48e30', '#d6b25a'], // far-side armour
    D: ['#121620', '#232b3c', '#3a4760', '#5c6e8e', '#93a6c2'], // slate frame
    Df: ['#0b0d15', '#181e2b', '#29334a', '#40506a', '#647694'],
    Hn: ['#2c303a', '#5a6272', '#98a0b0', '#d4dae4', '#ffffff'], // drill steel
    Br: ['#3a2410', '#7a4a1c', '#c07a2c', '#f0b050', '#ffe0a0'], // brass bearings
    FLARE: ['#7a3010', '#c85a18', '#ff9a30', '#ffd070', '#fff4c0'],
    GLOW: ['#ff6a20', '#ffc060'],
};
// Head facing right at (hx, hy), scaled by s for the portrait: neck, armoured helmet with an ear fin, slate jaw, forehead horn,
// a grooved rock-drill horn on the nose and a visor slot with the eye.
function rhinoHead(p, hx, hy, s, o) {
    const K = raptorKit(), { A, D, Hn } = RHINO_RAMPS, q = (pts) => pts.map(([x, y]) => [hx + x * s, hy + y * s]);
    const H = o.flare || Hn;
    const drill = q([[8, -4], [12.5, -1], [14, -17]]), db = K.bbox(drill);
    const horn = { f: SH.poly(drill), bb: db, tone: (x, y, dl, dd) => {
            const g = ((Math.round(x * 2 - y * 1.2) % 5) + 5) % 5;
            if (g === 0)
                return H[1];
            return dd === 0 ? H[1] : dl === 0 || g === 1 ? H[3] : y < db[1] + (db[3] - db[1]) * 0.35 ? H[4] : H[2];
        } };
    K.group(p, [
        K.P(q([[-8, -6], [0, -9], [6, -7], [11, -2], [13, 4], [10, 8], [2, 9], [-6, 7], [-9, 0]]), D),
        K.P(q([[-6, -5], [-9, -12], [-1, -8]]), A, true),
        K.P(q([[2, 4], [13, 3], [11, 9], [3, 10]]), RHINO_RAMPS.Df),
        K.P(q([[6, -6], [11, -2], [13, 3], [8, 2]]), A),
        K.P(q([[0, -8], [4, -8.5], [2.5, -14]]), H),
        horn,
    ]);
    // brow ridge plate, then the visor slot and eye (no outline of their own)
    const brow = q([[-6, -4], [2, -7], [8, -4], [8, -2.5], [1, -4.5], [-6, -2]]);
    K.fill(p, SH.poly(brow), K.bbox(brow), (x, y, dl) => dl === 0 ? A[4] : A[3]);
    const vis = q([[-4, -1.5], [7.5, -2.5], [8.5, 1.5], [-3, 1.5]]), vb = K.bbox(vis);
    K.fill(p, SH.poly(vis), vb, (x, y) => y < vb[1] + 1 ? D[2] : D[0]);
    const ey = o.eye || '#ff4a3a', ey2 = ey === '#ffffff' ? '#ffffff' : ey === D[0] ? D[1] : '#ffb0a0';
    const eye = q([[1, -1.6], [6.6, -2.2], [6.8, 0.6], [1.5, 0.6]]), eb = K.bbox(eye);
    K.fill(p, SH.poly(eye), eb, (x, y) => y < eb[1] + 1 ? ey2 : ey);
}
let RHINO_SPRITES = null;
let RHINO_DRAFT_SPRITES = null;
function rhinoDraftSprites() {
    if (RHINO_DRAFT_SPRITES)
        return RHINO_DRAFT_SPRITES;
    const K = raptorKit(), { A, Af, D, Df, Br, FLARE, GLOW } = RHINO_RAMPS;
    const art = (o) => mkSpr(selout(paint(64, 52, p => {
        const dy = o.dy || 0, lift = o.lift || 0, by = 26 + dy - lift, foot = 47 - lift, legs = o.legs || 'stand';
        const seam = (it) => { it.ol = A[0]; return it; };
        // one leg: a short armoured thigh with a brass knee bearing, a slate piston shin and a hoof planted on `fy`
        const leg = (hx, reach, far, front) => {
            const R = far ? Df : D, Ra = far ? Af : A, hy = by + 4;
            let fx = hx + reach, fy = foot;
            if (legs === 'tuck') {
                fy = by + 14;
                fx = hx + reach + (front ? 3 : -3);
            }
            if (legs === 'rear' && front) {
                fy = by + 12;
                fx = hx + 5;
            }
            const kx = Math.round(hx + (fx - hx) * 0.4), ky = Math.round(hy + (fy - hy) * 0.36);
            K.group(p, [
                K.C(kx, ky, fx, fy - 4, 2.9, 2.7, R),
                K.P([[fx - 3.5, fy - 4], [fx + 3.5, fy - 4], [fx + 4.5, fy], [fx - 4.5, fy]], R),
                seam(K.C(hx, hy, kx, ky, 4.4, 3.4, Ra)),
            ]);
            p.hl(fx - 3, fy - 4, 6, R[3]);
            p.hl(fx - 4, fy - 1, 9, R[0]);
            for (const x of [fx - 3, fx, fx + 3])
                p.px(x, fy - 1, Ra[far ? 2 : 3]);
            K.fill(p, SH.ell(kx - 0.5, ky - 0.5, 1.9, 1.9), [kx - 3, ky - 3, kx + 2, ky + 2], (x, y, dl) => dl === 0 ? Br[4] : Br[2], Br[0]);
        };
        const rr = o.rear || 0, fr = o.front || 0;
        leg(26, 1 + rr, true, false);
        leg(44, 1 + fr, true, true);
        // tail piston, torso frame, the back carapace in three seamed plates rising to a shoulder hump, and twin exhaust stacks
        K.group(p, [
            K.C(16, by, 10, by + 5, 2.2, 1.5, D),
            K.E(31, by + 2, 14.5, 7, 0, D),
            K.C(21, by - 7, 20, by - 13, 2.2, 2.2, D), K.C(26, by - 9, 25, by - 15, 2.2, 2.2, D),
        ]);
        K.group(p, [
            seam(K.P([[16, by + 3], [17, by - 3], [22, by - 8], [26, by - 3], [25, by + 5], [18, by + 5]], A)),
            seam(K.P([[22, by - 8], [32, by - 11], [35, by - 4], [33, by + 5], [25, by + 5], [26, by - 3]], A)),
            seam(K.P([[32, by - 11], [40, by - 12], [45, by - 6], [46, by + 1], [42, by + 5], [33, by + 5], [35, by - 4]], A)),
        ]);
        for (const [x, y] of [[20, by - 14], [25, by - 16]]) {
            p.hl(x - 1, y, 3, D[0]);
            p.px(x, y + 1, D[1]);
        }
        for (const [x, y] of [[19, by - 2], [24, by - 7], [33, by - 9], [40, by - 9], [43, by - 3]]) {
            p.px(x, y, A[4]);
            p.px(x + 1, y + 1, A[1]);
        }
        // seismic emitter port on the flank: a slate ring with a glowing core
        K.fill(p, SH.ell(29, by - 1, 3.2, 3.2), [25, by - 5, 33, by + 3], (x, y, dl, dd) => dd === 0 ? D[0] : dl === 0 ? D[4] : D[2], OL);
        p.r(28, by - 2, 2, 2, GLOW[0]);
        p.px(28, by - 2, GLOW[1]);
        for (const x of [20, 38]) {
            p.px(x, by + 2, A[4]);
            p.px(x + 1, by + 3, A[1]);
        }
        leg(20, -1 + rr, false, false);
        leg(38, 1 + fr, false, true);
        // neck and the shoulder pauldron over the front leg, a hazard stripe along its lower edge
        K.group(p, [K.C(42, by, 47, by + 4, 5.5, 5, D)]);
        K.group(p, [seam(K.P([[34, by - 5], [42, by - 7], [46, by - 1], [44, by + 6], [36, by + 6], [33, by + 1]], A))]);
        for (let x = 36; x < 44; x++)
            p.px(x, by + 5, ((x >> 1) & 1) ? '#1a1410' : A[3]);
        rhinoHead(p, 48, by + 5 + (o.head || 0), 1, { eye: o.eye, flare: o.flare });
        if (o.fx)
            o.fx(p);
    }, null)), 32, 48);
    const dust = (p) => { for (const [x, y] of [[8, 45], [13, 43], [5, 42], [11, 40]]) {
        p.px(x, y, '#d8c4a0');
        p.px(x + 1, y, '#8c7458');
    } };
    const S = {
        entry: art({ lift: 6, head: 2, legs: 'tuck', eye: '#ffb0a0' }),
        idle0: art({}),
        idle1: art({ head: 1, dy: 1 }),
        warnCharge: art({ dy: 2, head: 4, rear: -3, flare: FLARE, fx: dust }),
        charge: art({ dy: 3, head: 5, legs: 'stride', rear: -5, front: 5, flare: FLARE, fx: p => { for (let i = 0; i < 4; i++)
                p.hl(0, 22 + i * 6, 8 - i, '#d8c4a0'); dust(p); } }),
        crouch: art({ dy: 6, head: 3, flare: FLARE, fx: dust }),
        air: art({ lift: 8, head: -1, legs: 'tuck' }),
        command: art({ dy: -1, head: -6, legs: 'rear', rear: -2, flare: FLARE, fx: p => { for (const x of [10, 20, 30, 40]) {
                p.px(x, 4 + (x & 3), '#d8c4a0');
                p.px(x + 1, 5 + (x & 3), '#8c7458');
            } } }),
        stun: art({ dy: 2, head: 6, eye: '#ffffff', fx: p => { p.px(52, 12, '#ffffff'); p.px(30, 10, '#fff0b0'); p.px(58, 18, '#ffffff'); p.px(42, 8, '#fff0b0'); } }),
        death: art({ dy: 6, head: 9, legs: 'splay', rear: -4, front: 4, eye: RHINO_RAMPS.D[0] }),
    };
    return RHINO_DRAFT_SPRITES = S;
}
// The select-screen and stage-intro portrait: a 40x40 bust of the same design (anchor 20, 40), facing right like the poses.
let RHINO_DRAFT_PORTRAIT = null;
function rhinoDraftPortrait() {
    if (RHINO_DRAFT_PORTRAIT)
        return RHINO_DRAFT_PORTRAIT;
    const K = raptorKit(), { A, D } = RHINO_RAMPS;
    return RHINO_DRAFT_PORTRAIT = mkSpr(selout(paint(40, 40, p => {
        const seam = (it) => { it.ol = A[0]; return it; };
        K.group(p, [K.C(6, 17, 5, 9, 2.2, 2.2, D), K.C(11, 15, 10, 7, 2.2, 2.2, D)]);
        for (const [x, y] of [[5, 8], [10, 6]]) {
            p.hl(x - 1, y, 3, D[0]);
            p.px(x, y + 1, D[1]);
        }
        K.group(p, [
            seam(K.P([[0, 40], [0, 22], [5, 16], [12, 17], [13, 40]], A)),
            seam(K.P([[5, 16], [14, 12], [24, 14], [27, 22], [24, 40], [13, 40], [12, 17]], A)),
        ]);
        for (const [x, y] of [[3, 24], [15, 18], [20, 20]]) {
            p.px(x, y, A[4]);
            p.px(x + 1, y + 1, A[1]);
        }
        K.fill(p, SH.ell(8, 30, 3, 3), [4, 26, 12, 34], (x, y, dl, dd) => dd === 0 ? D[0] : dl === 0 ? D[4] : D[2], OL);
        p.r(7, 29, 2, 2, RHINO_RAMPS.GLOW[0]);
        p.px(7, 29, RHINO_RAMPS.GLOW[1]);
        K.group(p, [K.C(22, 33, 27, 32, 7, 6, D)]);
        for (let x = 13; x < 25; x++)
            p.px(x, 38, ((x >> 1) & 1) ? '#1a1410' : A[3]);
        rhinoHead(p, 24, 26, 1.1, {});
    }, null)), 20, 40);
}
// Falling rocks released by Rockfall: 12x12, straight down at 3 px/tick, gone on the floor.
function rhinoRockUpdate(s) {
    s.y += s.vy;
    if (s.y + s.h >= ROOM().floor) {
        s.dead = true;
        spawnFx('hit', cx(s), ROOM().floor - 4);
        SFX('rockhit');
    }
}
function drawRhinoRock(s) { drawW(worldStoneSprite('rock'), cx(s), cy(s)); }
class Rhino extends Boss {
    constructor(x) {
        super(x, 32, 34, SCREEN_TEXT.bosses.rhino);
        setBossWeaknesses(this, 'rhino');
        this.S = rhinoSprites();
        this.initialIdle = true;
        this.warningT = 0;
        this.attack = '';
        this.dir = -1;
        this.restOverride = 0;
        this.landed = false;
        this.lanes = [];
        this.released = 0;
    }
    // At equal x the current facing (and therefore a locked direction) is kept.
    facePlayer() { const d = sign(cx(G.player) - cx(this)); if (d)
        this.face = d; }
    restLength() { return this.initialIdle ? 50 : this.restOverride || (this.hp < 14 ? 24 : 36); }
    recover(rest = 0) { this.vx = 0; this.warningT = 0; this.attack = ''; this.landed = false; this.lanes = []; this.restOverride = rest; this.setAI('idle'); }
    // A weakness hit cancels the attack in progress (rocks and waves already released keep their bounded lifetime) and resumes recovery.
    onWeak() { this.stun = 30; this.initialIdle = false; this.recover(); }
    warningLength() { return this.attack === 'charge' ? 32 : 30; }
    chooseAttack() {
        this.attack = nextBossAttack(this, ['charge', 'stomp', 'rockfall']);
        this.initialIdle = false;
        this.warningT = 0;
        this.landed = false;
        this.released = 0;
        this.facePlayer();
        this.dir = this.face;
        if (this.attack === 'rockfall') {
            const o = ROOM().l - 16, offs = [48, 128, 208];
            if (this.hp < 14)
                offs.push(88);
            this.lanes = offs.map(v => o + v);
        }
        this.setAI('warning');
        SFX(this.attack === 'rockfall' ? 'rumble' : 'gustwarn');
    }
    rockCount() { return this.hp < 14 ? 4 : 3; }
    fight() {
        const R = ROOM();
        switch (this.ai) {
            case 'idle':
                this.vx = 0;
                this.facePlayer();
                this.physics();
                if (++this.aiT >= this.restLength())
                    this.chooseAttack();
                return;
            case 'warning':
                this.vx = 0;
                this.physics();
                if (this.attack === 'charge')
                    this.face = this.dir;
                if (this.attack === 'rockfall')
                    G.shake = Math.max(G.shake, 2);
                if (++this.warningT === this.warningLength())
                    this.setAI(this.attack);
                return;
            case 'charge':
                if (this.aiT === 0)
                    SFX('dash');
                this.face = this.dir;
                this.vx = this.dir * 3;
                this.physics();
                if (this.hitWall || this.atWall()) {
                    SFX('stomp');
                    G.shake = Math.max(G.shake, 6);
                    this.x = clamp(this.x, R.l, R.r - this.w);
                    this.recover(48);
                    return;
                }
                if (++this.aiT >= 70)
                    this.recover(48);
                return;
            case 'stomp':
                if (this.aiT === 0) {
                    this.vy = -5;
                    this.vx = 0;
                    SFX('jump');
                }
                this.aiT++;
                this.physics();
                if (this.onGround && this.aiT > 5 && !this.landed) {
                    this.landed = true;
                    SFX('stomp');
                    G.shake = Math.max(G.shake, 8);
                    for (const d of [-1, 1])
                        G.eshots.push(new EShot('shock', cx(this) + d * 14, R.floor - 7, d * 2.4, 0, { w: 12, h: 12, dmg: 3, life: 60, big: true, upd: groundWave }));
                }
                if (this.aiT >= 80)
                    this.recover();
                return;
            case 'rockfall':
                this.vx = 0;
                this.physics();
                for (let i = 0; i < this.lanes.length; i++)
                    if (this.aiT === i * 20) {
                        G.eshots.push(new EShot('rock', this.lanes[i], R.top + 8, 0, 3, { w: 12, h: 12, dmg: 3, life: 50, upd: rhinoRockUpdate, drw: drawRhinoRock }));
                        this.released = i + 1;
                        SFX('rockhit');
                    }
                if (++this.aiT >= (this.hp < 14 ? 110 : 90))
                    this.recover();
                return;
        }
    }
    currentSprite() {
        const S = this.S;
        if (this.state === 'enter')
            return S.entry;
        if (this.state === 'dying')
            return S.death;
        if (this.stun > 0)
            return S.stun;
        if (this.state !== 'fight')
            return S.idle0;
        switch (this.ai) {
            case 'warning': return this.attack === 'charge' ? S.warnCharge : this.attack === 'stomp' ? S.crouch : S.command;
            case 'charge': return S.charge;
            case 'stomp': return this.onGround ? S.crouch : S.air;
            case 'rockfall': return S.command;
        }
        return (this.t >> 5) & 1 ? S.idle1 : S.idle0;
    }
    // The rockfall warning: dust streams from the ceiling to the floor in every lane that has not released yet, and a bracket
    // marks where its rock lands. The fourth lane (below 14 HP) gets a taller white-and-cyan marker so it reads as the added one.
    drawRockLanes() {
        const R = ROOM(), blink = (G.t >> 2) & 1, extra = this.lanes.length === 4;
        for (let i = 0; i < this.lanes.length; i++) {
            if (this.ai === 'rockfall' && i < this.released)
                continue;
            const x = this.lanes[i], added = extra && i === 3;
            ctx.fillStyle = added ? '#bff6ff' : '#d8c4a0';
            for (let k = 0; k < 8; k++)
                ctx.fillRect(Math.round(x - 5 + ((k * 5 + i * 3) % 11) - G.camx), Math.round(R.top + 8 + ((G.t * 2 + k * 17) % (R.floor - R.top - 12)) - G.camy), 1, 2);
            const fy = Math.round(R.floor - G.camy), fx = Math.round(x - 8 - G.camx);
            ctx.fillStyle = blink ? (added ? '#ffffff' : '#ffb040') : (added ? '#5fd0e8' : '#8c7458');
            ctx.fillRect(fx, fy - 2, 3, 2);
            ctx.fillRect(fx + 13, fy - 2, 3, 2);
            ctx.fillRect(fx, fy - (added ? 8 : 4), 1, added ? 6 : 2);
            ctx.fillRect(fx + 15, fy - (added ? 8 : 4), 1, added ? 6 : 2);
        }
    }
    draw() {
        const live = this.state === 'fight' && this.stun === 0, warn = live && this.ai === 'warning';
        if (live && this.attack === 'rockfall' && (warn || this.ai === 'rockfall'))
            this.drawRockLanes();
        if (warn && this.attack === 'charge') {
            // the horn flare: a bright line along the locked charge direction
            const R = ROOM(), x0 = this.dir > 0 ? cx(this) + 20 : R.l, x1 = this.dir > 0 ? R.r : cx(this) - 20, y = Math.round(this.y + this.h - 2 - G.camy);
            ctx.fillStyle = (G.t >> 1) & 1 ? '#ffffff' : '#ffb040';
            for (let x = Math.round(x0); x < x1; x += 8)
                ctx.fillRect(Math.round(x - G.camx), y, 3, 1);
        }
        if (warn && this.attack === 'stomp' && (G.t >> 1) & 1) {
            ctx.fillStyle = '#d8c4a0';
            for (const d of [-1, 1])
                ctx.fillRect(Math.round(cx(this) + d * 20 - G.camx), Math.round(this.y + this.h - 2 - G.camy), 3, 2);
        }
        drawW(this.currentSprite(), cx(this), this.y + this.h + 1, this.face < 0, this.fl());
    }
}
const MANTA_RAMPS = {
    A: ['#0e2340', '#1b4266', '#2b6a90', '#4c9cba', '#a4dce6'], // deep sea-blue armour
    Af: ['#0a1a30', '#14324e', '#1f4e6e', '#33728e', '#5a9cb2'], // far-side armour
    Bl: ['#34343e', '#6e6c6a', '#aca690', '#dad4b8', '#fff6e0'], // pale belly plates
    Br: ['#45352a', '#82642d', '#c4a047', '#eed07a', '#fff3c6'], // brass trim
    D: ['#0b0e1c', '#161c30', '#25304a', '#3a4a6a'], // dark mechanics and the visor
    FLARE: ['#145068', '#2a88a8', '#5cc8e0', '#a8f0f8', '#ffffff'], // wing edges charged with water
    GLOW: ['#1c7fb0', '#35bde8', '#8fe9ff', '#dcfcff', '#ffffff'],
};
// Side view facing right. The pectoral wing is a broad blade from the body to a tip raised (+) or lowered (-) by `w`, with
// three rib seams and a lit leading edge; `R` is its armour ramp.
function mantaWing(K, rx, ry, w, R, edge) {
    const tip = [rx - 22 - Math.abs(w) * 0.3, ry - w * 1.45 - 1], lead = [rx - 6, ry - w * 1.1 - 3], trail = [rx - 14, ry - w * 0.55 + 4];
    const pts = [[rx + 4, ry - 1], lead, tip, trail, [rx - 4, ry + 3]];
    const it = K.P(pts, R);
    it.ol = R[0];
    const items = [it];
    if (edge) {
        const e = K.P([[rx + 3, ry - 2], lead, tip, [tip[0] + 3, tip[1] + 2], [lead[0], lead[1] + 2.4], [rx + 2, ry]], edge, true);
        items.push(e);
    }
    return { items, tip, lead, trail };
}
let MANTA_DRAFT_SPRITES = null;
function mantaDraftSprites() {
    if (MANTA_DRAFT_SPRITES)
        return MANTA_DRAFT_SPRITES;
    const K = raptorKit(), { A, Af, Bl, Br, D, FLARE, GLOW } = MANTA_RAMPS;
    // The body sits on the hitbox (columns 14-41, rows 15-36 at anchor 28, 38): an armoured disc with a pale belly, seamed back
    // plates, three gill slits, a brass-rimmed head with a visor eye, two cephalic lobes in front and a whip tail with a brass fin.
    const art = (o) => mkSpr(selout(paint(56, 40, p => {
        const by = 26 + (o.dy || 0), w = o.wing || 0, fw = o.far === undefined ? w * 0.8 - 1 : o.far, lobe = o.lobe || 0, tail = o.tail || 0, tl = o.tilt || 0;
        const seam = (it) => { it.ol = A[0]; return it; };
        K.group(p, mantaWing(K, 30, by - 2, fw, Af, null).items);
        // tail: a tapering whip with a dorsal fin near its root and a brass stinger fin at the tip
        const tx = 3, ty = by + 2 + tail;
        K.group(p, [K.C(16, by + 1 - tl, tx, ty, 1.7, 0.7, A), K.P([[12, by - tl], [8, by - 4 - tl + tail * 0.3], [6, by - tl + tail * 0.4]], A, true)]);
        K.group(p, [K.P([[tx + 3, ty - 0.5], [tx - 1, ty - 3], [tx - 1, ty + 2]], Br, true)]);
        // the disc, its belly plate and three seamed back plates
        K.group(p, [K.E(28, by - tl * 0.3, 13.5, 6.4, -tl * 0.05, A)]);
        K.group(p, [K.P([[16, by + 2], [26, by + 3.5 - tl * 0.3], [39, by + 1.5 - tl * 0.6], [36, by + 6 - tl * 0.5], [22, by + 6.8], [17, by + 5]], Bl)]);
        K.group(p, [
            seam(K.P([[16, by - 2], [20, by - 6], [26, by - 6.6], [27, by - 2], [20, by - 1]], A)),
            seam(K.P([[26, by - 6.6], [33, by - 6.8 - tl * 0.3], [36, by - 2 - tl * 0.4], [27, by - 2]], A)),
        ]);
        for (const [x, y] of [[19, by - 4], [25, by - 5], [31, by - 5]]) {
            p.px(x, Math.round(y), A[4]);
            p.px(x + 1, Math.round(y) + 1, A[1]);
        }
        // gill slits: three short vents that glow (brighter while it gathers water)
        const gill = o.gill || 0;
        for (let i = 0; i < 3; i++) {
            const gx = 31 + i * 2, gy = by + 0 - tl * 0.4;
            p.vl(gx, Math.round(gy), 3, gill > 1 ? GLOW[3] : gill ? GLOW[2] : D[1]);
            p.px(gx, Math.round(gy), gill ? GLOW[4] : D[2]);
        }
        // head: a brass-rimmed brow, the visor slot and its eye, then the cephalic lobes curling forward
        const hy = by - 1 - tl * 0.7;
        K.group(p, [K.P([[36, hy - 5], [42, hy - 4], [45, hy], [43, hy + 4], [37, hy + 5]], A)]);
        K.group(p, [K.P([[36, hy - 5], [42, hy - 4.2], [44, hy - 2], [37, hy - 3]], Br, true)]);
        const vis = [[38, hy - 2], [44, hy - 1], [43.5, hy + 1.2], [38, hy + 0.6]], vb = K.bbox(vis);
        K.fill(p, SH.poly(vis), vb, (x, y) => y < vb[1] + 1 ? D[3] : D[0]);
        const ey = o.eye || '#ffcc5c', ey2 = ey === '#ffffff' ? '#ffffff' : ey === D[0] ? D[1] : '#fff3c4';
        p.px(41, Math.round(hy - 1), ey2);
        p.px(42, Math.round(hy - 1), ey);
        p.px(41, Math.round(hy), ey);
        p.px(42, Math.round(hy), ey);
        K.group(p, [
            K.C(43, hy - 3, 49, hy - 5 - lobe, 1.8, 1.1, A),
            K.C(43, hy + 2.5, 49, hy + 3.5 - lobe * 0.5, 1.8, 1.1, A),
        ]);
        for (const [x, y] of [[49, hy - 5 - lobe], [49, hy + 3.5 - lobe * 0.5]]) {
            p.px(Math.round(x) + 1, Math.round(y), Br[3]);
        }
        // near wing over the disc, its edge charged in the warnings
        const near = mantaWing(K, 28, by - 1 - tl * 0.3, w, A, o.flare ? FLARE : null);
        K.group(p, near.items);
        const [lx, ly] = near.lead, [tx2, ty2] = near.tip;
        for (let s = 0.25; s < 0.9; s += 0.22) {
            const x = Math.round(lx + (tx2 - lx) * s), y = Math.round(ly + (ty2 - ly) * s);
            p.px(x, y + 2, A[1]);
            p.px(x - 1, y + 3, A[1]);
        } // rib seams
        if (o.fx)
            o.fx(p);
    }, null)), 28, 38);
    const sparkle = (p) => { for (const [x, y] of [[4, 6], [50, 9], [2, 20], [46, 3], [12, 2]]) {
        p.px(x, y, '#ffffff');
        p.px(x + 1, y, FLARE[3]);
    } };
    const streak = (p) => { for (let i = 0; i < 4; i++) {
        p.hl(0, 18 + i * 5, 7 - i, FLARE[3]);
        p.px(7 - i, 18 + i * 5, '#ffffff');
    } };
    const jets = (p) => { for (const x of [22, 28, 34]) {
        p.vl(x, 34, 6, FLARE[3]);
        p.vl(x + 1, 34, 6, FLARE[2]);
        p.px(x, 34, '#ffffff');
    } };
    const drops = (p) => { for (const [x, y] of [[6, 14], [9, 9], [48, 14], [44, 18], [3, 26]]) {
        p.px(x, y, FLARE[3]);
        p.px(x, y + 1, FLARE[1]);
    } };
    const blade = (rows) => mkSpr(paint(12, 6, p => p.map(rows, 0, 0, { w: '#ffffff', c: '#bff6ff', m: '#68c0e0', b: '#2a7ca0', x: '#0b2a40' }), null), 6, 3);
    const down = ['xxx.........', 'xbbxxxx.....', '.xbbcwwxx...', '..xxmcwwwxx.', '....xmcccwwx', '.....xxxxxx.'];
    MANTA_DRAFT_SPRITES = {
        entry: art({ wing: 6, far: 3, lobe: 2, tail: -2, eye: '#fff3c4', fx: drops }),
        hover0: art({ wing: 6, lobe: 1 }),
        hover1: art({ wing: -4, far: -2, dy: 1, tail: 1 }),
        warnBlades: art({ wing: 9, far: 6, lobe: 3, flare: true, gill: 1, fx: sparkle }),
        blades: art({ wing: -6, far: -4, lobe: -2, tail: 2, fx: sparkle }),
        warnSweep: art({ dy: 3, wing: -5, far: -3, lobe: -2, tail: 3, tilt: 2, flare: true, fx: streak }),
        sweep: art({ dy: 2, wing: -8, far: -6, lobe: -3, tail: 4, tilt: 1, fx: streak }),
        warnFountain: art({ wing: 9, far: 7, lobe: 4, gill: 2, flare: true, fx: drops }),
        fountain: art({ wing: -3, far: -1, lobe: 2, gill: 2, fx: jets }),
        ground: art({ dy: 2, wing: -7, far: -8, lobe: -1, tail: 3 }),
        stun: art({ dy: 1, wing: -5, far: 2, lobe: -3, tail: -2, tilt: -2, eye: '#ffffff', fx: sparkle }),
        death: art({ dy: 3, wing: -9, far: -9, lobe: -4, tail: 5, tilt: 3, eye: D[0] }),
        blade: [
            blade(['...xxxxxx...', '.xxbwwwwwxx.', 'xbbbcwwwwwwx', 'xbbbmccccwx.', '.xxbmmmmxx..', '...xxxxxx...']),
            blade(down), blade(down.slice().reverse()),
        ],
    };
    return MANTA_DRAFT_SPRITES;
}
// The select-screen and stage-intro portrait: a 40x40 bust of the same design (anchor 20, 40), facing right like the poses: a
// raised wing behind, the disc and belly plate, glowing gills, the brass brow, visor eye and cephalic lobes.
let MANTA_DRAFT_PORTRAIT = null;
function mantaDraftPortrait() {
    if (MANTA_DRAFT_PORTRAIT)
        return MANTA_DRAFT_PORTRAIT;
    const K = raptorKit(), { A, Af, Bl, Br, D, GLOW } = MANTA_RAMPS;
    return MANTA_DRAFT_PORTRAIT = mkSpr(selout(paint(40, 40, p => {
        K.group(p, mantaWing(K, 20, 30, 9, Af, null).items);
        K.group(p, mantaWing(K, 16, 32, 7, A, null).items);
        K.group(p, [K.E(19, 34, 17, 9, 0, A)]);
        K.group(p, [K.P([[4, 38], [16, 36], [32, 35], [34, 40], [3, 40]], Bl)]);
        for (let i = 0; i < 3; i++) {
            p.vl(18 + i * 3, 32, 4, GLOW[2]);
            p.px(18 + i * 3, 32, GLOW[4]);
        }
        K.group(p, [K.P([[24, 19], [33, 20], [37, 26], [35, 32], [25, 33]], A)]);
        K.group(p, [K.P([[24, 19], [33, 19.6], [36, 23], [25, 22]], Br, true)]);
        const vis = [[27, 24], [36, 25], [35.5, 28], [27, 27.5]], vb = K.bbox(vis);
        K.fill(p, SH.poly(vis), vb, (x, y) => y < vb[1] + 1 ? D[3] : D[0]);
        p.r(31, 25, 3, 2, '#ffcc5c');
        p.px(31, 25, '#fff3c4');
        K.group(p, [K.C(35, 21, 39, 15, 2.2, 1.3, A), K.C(35, 30, 39, 34, 2.2, 1.3, A)]);
    }, null)), 20, 40);
}
function drawMantaBlade(s) {
    const slope = s.vy / (Math.abs(s.vx) || 0.01), B = mantaSprites().blade;
    drawW(slope > 0.45 ? B[1] : slope < -0.45 ? B[2] : B[0], cx(s), cy(s), s.vx < 0);
}
// Telegraph colours and patterns for the Manta's pressure-jet (blade) and riptide (sweep) warnings, from the wing-edge ramp
// (MANTA_RAMPS.FLARE) so the tells match the charged fins. `ofs` is the lateral offset cycle of the jet droplets (lane axis ±3,
// the strip a blade flies); `spray` is the lateral cycle of the droplets bouncing back from a jet's impact point.
const MANTA_TELL = {
    w: '#ffffff', h: MANTA_RAMPS.FLARE[3], m: MANTA_RAMPS.FLARE[2], d: MANTA_RAMPS.FLARE[1], foam: '#e6fbf4', tint: MANTA_RAMPS.GLOW[1],
    ofs: [0, -3, 2, -1, 3, -2, 1, 0, -3, 3, -1, 2, -2, 1, 0, 3],
    spray: [-2, -1, 1, 2],
};
// Fills a straight strip of half-width `half` around the axis from (ox, oy) at direction (c, s), between distances r0 and r1, pixel
// crisp: one 1 px column per x for shallow axes, one 1 px row per y for steep ones, so pixels never overlap under a
// translucent fill. World coordinates; uses the current fillStyle and globalAlpha.
function mantaJetBand(ox, oy, c, s, r0, r1, half) {
    if (Math.abs(c) >= Math.abs(s)) {
        const xa = ox + c * r0, xb = ox + c * r1, lo = Math.round(Math.min(xa, xb)), hi = Math.round(Math.max(xa, xb));
        const hh = half / Math.abs(c), k = s / c, hgt = Math.round(hh * 2) + 1;
        for (let x = lo; x < hi; x++)
            ctx.fillRect(Math.round(x - G.camx), Math.round(oy + (x + 0.5 - ox) * k - hh - G.camy), 1, hgt);
    }
    else {
        const ya = oy + s * r0, yb = oy + s * r1, lo = Math.round(Math.min(ya, yb)), hi = Math.round(Math.max(ya, yb));
        const hw = half / Math.abs(s), k = c / s, wid = Math.round(hw * 2) + 1;
        for (let y = lo; y < hi; y++)
            ctx.fillRect(Math.round(ox + (y + 0.5 - oy) * k - hw - G.camx), Math.round(y - G.camy), wid, 1);
    }
}
class Manta extends Boss {
    constructor(x) {
        super(x, 28, 22, SCREEN_TEXT.bosses.manta);
        setBossWeaknesses(this, 'manta');
        this.S = mantaSprites();
        this.initialIdle = true;
        this.warningT = 0;
        this.attack = '';
        this.dir = -1;
        this.aimA = 0;
        this.stance = 'hover';
        this.shots = [];
        this.fountains = [];
        this.lanes = [];
        this.second = false;
        this.settled = false;
        this.homeX = x;
    }
    stanceY() { const f = ROOM().floor; return this.stance === 'hover' ? f - 52 : this.stance === 'sweep' ? f - 28 : f - 11; }
    glide(speed = 3) {
        const R = ROOM(), dy = this.stanceY() - cy(this);
        this.y += Math.abs(dy) <= speed ? dy : sign(dy) * speed;
        this.x = clamp(this.x, R.l, R.r - this.w);
    }
    physics() { this.glide(); }
    // At equal x the current facing (and therefore a locked direction) is kept.
    facePlayer() { const d = sign(cx(G.player) - cx(this)); if (d)
        this.face = d; }
    enter() {
        const target = this.stanceY(), dy = target - cy(this);
        this.y += clamp(dy * 0.1, 0.8, 5);
        if (dy <= 1) {
            this.y = target - this.h / 2;
            this.state = 'pose';
            this.aiT = 0;
            SFX('splash');
            G.shake = 4;
        }
    }
    onDie() { this.clearShots(); this.clearFountains(); this.stance = 'ground'; this.vx = 0; }
    update() { const dying = this.state === 'dying'; super.update(); if (dying)
        this.glide(); }
    clearShots() { for (const s of this.shots)
        s.dead = true; this.shots = []; }
    clearFountains() { for (const s of this.fountains)
        s.dead = true; this.fountains = []; }
    // A weakness hit cancels the attack in progress and its owned fountain jets (blades already launched keep their bounded
    // lifetime), then resumes recovery; after a sweep the Manta settles on the floor.
    onWeak() {
        this.stun = 30;
        this.initialIdle = false;
        this.clearFountains();
        if (this.ai === 'sweep' || this.stance === 'sweep')
            this.stance = 'ground';
        this.recover();
    }
    recover() {
        const R = ROOM();
        this.vx = 0;
        this.warningT = 0;
        this.attack = '';
        this.second = false;
        this.settled = false;
        this.lanes = [];
        this.homeX = cx(G.player) < R.mid ? R.r - 40 : R.l + 40; // keep the distance: rest on the far side from Giga
        this.setAI('idle');
    }
    idleLength() { return this.initialIdle ? 50 : this.hp < 14 ? 24 : 36; }
    aimAngle() { return Math.atan2(cy(G.player) - cy(this), cx(G.player) - cx(this)); }
    launch(a) {
        const s = new EShot('blade', cx(this), cy(this), Math.cos(a) * 2.3, Math.sin(a) * 2.3, { w: 12, h: 6, dmg: 3, life: 90, upd: raptorBladeUpdate, drw: drawMantaBlade });
        G.eshots.push(s);
        this.shots = this.shots.filter(e => !e.dead);
        this.shots.push(s);
    }
    volley() { for (const d of [-1, 0, 1])
        this.launch(this.aimA + d * (20 * Math.PI / 180)); SFX('tidal'); }
    chooseAttack() {
        const R = ROOM();
        this.attack = nextBossAttack(this, ['blades', 'sweep', 'fountain']);
        this.initialIdle = false;
        this.warningT = 0;
        this.settled = false;
        this.second = false;
        this.facePlayer();
        if (this.attack === 'sweep') {
            this.dir = this.face;
            this.stance = 'sweep';
        }
        else
            this.stance = 'hover';
        if (this.attack === 'fountain') {
            const mid = clamp(cx(G.player), R.mid - 64, R.mid + 64); // captured now: the marks never track Giga
            this.lanes = [-48, 0, 48].map(d => clamp(mid + d, R.l + 6, R.r - 6));
        }
        this.setAI('warning');
        SFX(this.attack === 'fountain' ? 'geyserhiss' : 'gustwarn');
    }
    fireFountains() {
        const R = ROOM();
        for (const x of this.lanes) {
            const s = new EShot('fountain', x, (R.top + R.floor) / 2, 0, 0, { w: 12, h: R.floor - R.top, dmg: 3, life: 36, big: true, upd: () => { }, drw: drawMantaFountain });
            G.eshots.push(s);
            this.fountains.push(s);
        }
        SFX('steam');
        G.shake = Math.max(G.shake, 3);
    }
    fight() {
        const R = ROOM();
        switch (this.ai) {
            case 'idle':
                this.facePlayer();
                if (Math.abs(cx(this) - this.homeX) > 2)
                    this.x += sign(this.homeX - cx(this)) * 1.2;
                this.glide();
                if (++this.aiT >= this.idleLength())
                    this.chooseAttack();
                return;
            case 'warning':
                this.glide();
                if (this.attack === 'blades') {
                    this.facePlayer();
                    this.aimA = this.aimAngle();
                } // the last update (tick 30) is the captured aim
                else if (this.attack === 'sweep')
                    this.face = this.dir;
                else
                    this.facePlayer();
                if (++this.warningT === 30)
                    this.setAI(this.attack);
                return;
            case 'blades':
                this.glide();
                this.facePlayer();
                if (this.aiT === 0) {
                    this.second = this.hp < 14;
                    this.volley();
                }
                if (this.second && this.aiT === 20) {
                    this.aimA = this.aimAngle();
                    this.volley();
                } // the second volley captures a fresh aim after its pulse
                if (++this.aiT >= 45)
                    this.recover();
                return;
            case 'sweep':
                if (this.aiT === 0)
                    SFX('dash');
                if (!this.settled) {
                    this.x += this.dir * 3;
                    if (this.x <= R.l) {
                        this.x = R.l;
                        this.settled = true;
                    }
                    else if (this.x + this.w >= R.r) {
                        this.x = R.r - this.w;
                        this.settled = true;
                    }
                    if (this.settled) {
                        this.stance = 'ground';
                        SFX('stomp');
                        G.shake = Math.max(G.shake, 4);
                    }
                }
                this.face = this.dir;
                this.glide(2.5);
                if (++this.aiT >= 74) {
                    this.stance = 'ground';
                    this.recover();
                }
                return;
            case 'fountain':
                this.glide();
                this.facePlayer();
                if (this.aiT === 0)
                    this.fireFountains();
                if (++this.aiT >= 36) {
                    this.fountains = [];
                    this.recover();
                }
                return;
        }
    }
    // The sweep lane is the body's swept rectangle from the Manta to the wall in the locked direction.
    sweepLane() {
        const R = ROOM(), y = R.floor - 28 - 11;
        return this.dir > 0 ? { x: this.x, y, w: R.r - this.x, h: 22 } : { x: R.l, y, w: this.x + this.w - R.l, h: 22 };
    }
    currentSprite() {
        const S = this.S, flap = (this.t >> 3) & 1 ? S.hover1 : S.hover0;
        if (this.state === 'enter')
            return S.entry;
        if (this.state === 'dying')
            return S.death;
        if (this.stun > 0)
            return S.stun;
        if (this.state !== 'fight')
            return flap;
        switch (this.ai) {
            case 'warning': return this.attack === 'blades' ? S.warnBlades : this.attack === 'sweep' ? S.warnSweep : S.warnFountain;
            case 'blades': return this.aiT < 12 || (this.second && this.aiT >= 12 && this.aiT < 20) ? S.warnBlades : S.blades; // a visible fin pulse before the second volley
            case 'sweep': return S.sweep;
            case 'fountain': return S.fountain;
        }
        return this.stance === 'ground' ? S.ground : flap;
    }
    draw() {
        const live = this.state === 'fight' && this.stun === 0, warn = live && this.ai === 'warning', blink = (G.t >> 1) & 1;
        if (warn && this.attack === 'blades' && this.warningT > 6)
            this.drawBladeLanes(blink);
        if (live && this.attack === 'blades' && this.ai === 'blades' && this.second && this.aiT >= 12 && this.aiT < 20)
            this.drawBladeLanes(blink);
        if (warn && this.attack === 'sweep')
            this.drawSweepLane(blink);
        if (live && this.attack === 'fountain' && (warn || this.ai === 'fountain'))
            this.drawFountainMarks(warn, blink);
        drawW(this.currentSprite(), cx(this), this.y + this.h + 1, this.face < 0, this.fl());
    }
    // Pressure jets for the three blades: a translucent water band fills each 7 px strip a blade will fly (lane axis ±3, from 22 px
    // out to the arena bound where the blade dies, at most 198 px), droplet streaks race outward along it at 4 px/tick, and a foam
    // splash with bounce-back droplets marks where it hits the wall, floor or ceiling. The jets follow Giga until the aim locks; from
    // warning tick 22 and in the phase-two pulse the stream doubles, its heads and splash blink white and the band pulses.
    drawBladeLanes(blink) {
        const R = ROOM(), T = MANTA_TELL, ox = cx(this), oy = cy(this), t = G.t;
        const built = this.ai !== 'warning' || this.warningT >= 22, n = built ? 28 : 14;
        for (let lane = 0; lane < 3; lane++) {
            const a = this.aimA + (lane - 1) * (20 * Math.PI / 180), c = Math.cos(a), s = Math.sin(a);
            let end = 198; // distance along the axis to the first arena bound
            if (c > 0.001)
                end = Math.min(end, (R.r - ox) / c);
            else if (c < -0.001)
                end = Math.min(end, (R.l - ox) / c);
            if (s > 0.001)
                end = Math.min(end, (R.floor - oy) / s);
            else if (s < -0.001)
                end = Math.min(end, (R.top - oy) / s);
            const len = Math.floor(end) - 22;
            if (len < 6)
                continue;
            const ga = ctx.globalAlpha;
            ctx.globalAlpha = built && blink ? 0.3 : 0.2;
            ctx.fillStyle = T.tint;
            mantaJetBand(ox, oy, c, s, 22, end, 3);
            ctx.globalAlpha = ga;
            for (let k = 0; k < n; k++) {
                const r = 22 + (t * 4 + k * 37 + lane * 13) % len, e = T.ofs[(k + lane * 5) & 15];
                for (let tail = 3; tail >= 0; tail--) {
                    const rr = r - tail * 1.25;
                    if (rr < 22)
                        continue;
                    ctx.fillStyle = tail === 3 ? T.d : tail === 2 ? T.m : tail === 1 ? T.h : built && blink ? T.w : T.foam;
                    ctx.fillRect(Math.round(ox + c * rr - s * e - G.camx), Math.round(oy + s * rr + c * e - G.camy), 1, 1);
                }
            }
            const ex = Math.round(ox + c * end - G.camx), ey = Math.round(oy + s * end - G.camy);
            worldDisc(ex, ey, 2, T.m);
            worldDisc(ex, ey, 1, blink ? T.w : T.foam);
            for (let j = 0; j < 4; j++) {
                const f = (t + j * 3) % 8, back = 3 + f, e = T.spray[j] * (1 + (f >> 2));
                ctx.fillStyle = f < 3 ? T.w : f < 6 ? T.h : T.m;
                ctx.fillRect(Math.round(ox + c * (end - back) - s * e - G.camx), Math.round(oy + s * (end - back) + c * e - G.camy), 1, 1);
            }
        }
    }
    // Riptide channel for the low sweep: the body's swept rectangle (sweepLane()) holds a faint water tint, its top and bottom are a
    // continuous stepped wave scrolling with the sweep, current streaks run through it at the sweep's 3 px/tick in the locked
    // direction, and a churning breaker with bounce-back spray foams at the wall where the body will stop. Everything stays inside
    // the rectangle; the tint is the only alpha.
    drawSweepLane(blink) {
        const L = this.sweepLane(), T = MANTA_TELL, d = this.dir, t = G.t;
        const x0 = Math.round(L.x - G.camx), y0 = Math.round(L.y - G.camy), w = Math.round(L.w), h = L.h;
        if (w < 8)
            return;
        const ga = ctx.globalAlpha;
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = T.tint;
        ctx.fillRect(x0, y0, w, h);
        ctx.globalAlpha = ga;
        // surfaces: 4 px on the edge row, 4 px one row in, period 8, scrolling 1 px/tick in the sweep direction
        for (let x = 0; x < w;) {
            const p = (((x - d * t) % 8) + 8) % 8, up = p < 4, run = Math.min(up ? 4 - p : 8 - p, w - x);
            ctx.fillStyle = T.h;
            ctx.fillRect(x0 + x, up ? y0 : y0 + 1, run, 1);
            if (up && p <= 1 && 2 - p < run) {
                ctx.fillStyle = T.w;
                ctx.fillRect(x0 + x + 1 - p, y0, 2, 1);
            } // crest highlight
            ctx.fillStyle = T.m;
            ctx.fillRect(x0 + x, up ? y0 + h - 2 : y0 + h - 1, run, 1);
            x += run;
        }
        // current streaks with a white leading pixel, clipped to the strip
        for (let i = 0; i < 10; i++) {
            const len = 6 + (i % 3) * 2, row = 3 + ((i * 5) % (h - 6)), travel = ((t * 3 + i * 41) % (w + len)) - len;
            const sx = d > 0 ? travel : w - travel - len, a = Math.max(0, sx), b = Math.min(w, sx + len);
            if (b <= a)
                continue;
            ctx.fillStyle = T.h;
            ctx.fillRect(x0 + a, y0 + row, b - a, 1);
            const hx = d > 0 ? sx + len - 1 : sx;
            if (hx >= 0 && hx < w) {
                ctx.fillStyle = T.w;
                ctx.fillRect(x0 + hx, y0 + row, 1, 1);
            }
        }
        // breaker: a churning foam column against the wall and three droplets bouncing back off it
        const bx = d > 0 ? x0 + w - 3 : x0;
        for (let j = 2; j < h - 2; j++) {
            const v = (j + (t >> 1)) % 5;
            if (v === 4)
                continue;
            ctx.fillStyle = v === 0 ? (blink ? T.w : T.foam) : v < 3 ? T.foam : T.h;
            ctx.fillRect(bx + (((j >> 1) + (t >> 2)) & 1), y0 + j, 2, 1);
        }
        for (let k = 0; k < 3; k++) {
            const f = (t + k * 4) % 12, sx = d > 0 ? x0 + w - 4 - f : x0 + 3 + f, sy = y0 + 5 + k * 6 - ((f * (12 - f) / 12) | 0);
            ctx.fillStyle = f < 6 ? T.w : T.h;
            ctx.fillRect(sx, sy, 1, 1);
        }
    }
    // Floor marks at the three lanes: a bracket 12 px wide, bubbles rising inside it, a taller marker on the centre lane.
    drawFountainMarks(warn, blink) {
        const R = ROOM();
        for (let i = 0; i < this.lanes.length; i++) {
            const x = Math.round(this.lanes[i] - 6 - G.camx), fy = Math.round(R.floor - G.camy);
            ctx.fillStyle = warn ? (blink ? '#ffffff' : '#9fe8ff') : '#ffffff';
            ctx.fillRect(x, fy - 2, 3, 2);
            ctx.fillRect(x + 9, fy - 2, 3, 2);
            ctx.fillRect(x, fy - 6, 1, 4);
            ctx.fillRect(x + 11, fy - 6, 1, 4);
            if (warn) {
                ctx.fillStyle = '#c4f2ea';
                for (let k = 0; k < 3; k++)
                    ctx.fillRect(x + 2 + ((k * 4 + i * 3) % 8), Math.round(fy - 4 - ((G.t * 1.5 + k * 9 + i * 5) % 22)), 1, 1);
            }
        }
    }
}
// A floor fountain: a column of water 12 px wide from the floor to the arena top (the whole damage rectangle), drawn like the
// stage's geyser spouts (WORLD_TIDE): pale edges round braided foam strands that climb, droplets thrown off the sides, a churning
// crown under the ceiling and a splash ring on the floor. Every pixel is an opaque ramp colour.
function drawMantaFountain(s) {
    const T = WORLD_TIDE, x = Math.round(s.x - G.camx), top = Math.round(s.y - G.camy), h = s.h, bot = top + h, t = G.t;
    const px = (X, Y, c) => { ctx.fillStyle = c; ctx.fillRect(X, Y, 1, 1); };
    for (let Y = top; Y < bot; Y++) {
        const ph = Y + t * 4;
        for (let i = 0; i < 12; i++)
            px(x + i, Y, i === 0 || i === 11 ? T.m : i === 1 || i === 10 ? T.b : i === 2 || i === 9 ? T.l : (ph + i * 3) % 9 < 5 ? T.foam : i === 4 ? T.w : T.h);
        if (hash2((ph >> 1) + 5, s.x) < 0.08)
            px(x + (((ph >> 2) & 1) ? 13 : -2), Y, T.h);
    }
    for (let i = 0; i < 4; i++)
        worldDisc(x + 2 + i * 3, top + 1 + ((t >> 1) + i) % 3, 2, i & 1 ? T.w : T.foam);
    for (const side of [-1, 1])
        for (let k = 0; k < 2; k++) {
            const f = (t + k * 5) % 10;
            px(x + (side < 0 ? -2 - (f >> 1) : 13 + (f >> 1)), bot - 2 - (f < 5 ? f : 10 - f), T.h);
        }
    ctx.fillStyle = T.foam;
    ctx.fillRect(x - 2, bot - 2, 16, 2);
}
