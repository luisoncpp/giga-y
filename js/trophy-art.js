'use strict';
// ---------- Holographic Trophy Gallery Art & Rendering ----------
// Masters: a 40x48 figurine in the inspection chamber and its 20x24 half-scale miniature on the pedestal.
const trophyShowcaseCache = Object.create(null);
const trophyWorldCache = Object.create(null);
function trophyRect(x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x - G.camx), Math.round(y - G.camy), w, h);
}
function trophyLabel(str, x, y, col = BASE.screen.h) {
    text(str, Math.round(x - G.camx), Math.round(y - G.camy), col, 'center');
}
function trophyColor(id) {
    if (id.startsWith('ex-') || id === 'champion')
        return '#e0b030';
    if (id.startsWith('gauntlet'))
        return '#90e0ff';
    if (id === 'hearts')
        return '#e05080';
    if (id === 'armor')
        return '#60a0c0';
    if (id === 'tanks')
        return '#50c0a0';
    if (id === 'plaque')
        return '#c0c0d0';
    return '#b07a40';
}
// A master's figurine in its own colours: the 40x48 chamber showcase or its 20x24 pedestal miniature, cached per id.
// The showcase bakes faint hologram scanlines onto its opaque pixels only; the miniature stays clean so its 1 px details read.
function trophySprite(id, world) {
    const art = TROPHY_ART_DATA[id];
    if (!art)
        return null;
    const cache = world ? trophyWorldCache : trophyShowcaseCache;
    if (cache[id])
        return cache[id];
    const rows = world ? art.worldRows : art.rows, pal = {};
    art.colors.forEach((col, i) => { pal[TROPHY_KEYS[i]] = col; });
    const c = paint(rows[0].length, rows.length, p => p.map(rows, 0, 0, pal), null);
    if (!world) {
        const g = c.getContext('2d');
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = 'rgba(6, 20, 52, 0.18)';
        for (let r = 1; r < c.height; r += 2)
            g.fillRect(0, r, c.width, 1);
    }
    return cache[id] = mkSpr(c, c.width >> 1, c.height);
}
// Draws a figurine as a steady projection: a rare flicker with a 1 px jitter, and a pale scan line that travels down
// its silhouette (never over the transparent box around it).
function drawTrophyFigure(spr, x, y, seed) {
    const flicker = (G.t + seed * 19) % 97 < 2;
    ctx.save();
    ctx.globalAlpha = flicker ? 0.5 : 0.95;
    ctx.drawImage(spr.c, x + (flicker ? 1 : 0), y);
    const row = (G.t >> 1) % (spr.h + 16);
    if (row < spr.h) {
        const sil = spr.sil.scan || (spr.sil.scan = silhouette(spr.c, '#e0f2fe'));
        ctx.globalAlpha = 0.45;
        ctx.drawImage(sil, 0, row, spr.w, 1, x, y + row, spr.w, 1);
    }
    ctx.restore();
}
// Draw conical projector beam from base to top
function drawHoloBeam(x, y, baseW, topW, h, alphaScale = 1) {
    const pulse = 0.8 + Math.sin(G.t * 0.08) * 0.2;
    const a = alphaScale * pulse;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - baseW * 0.5, y);
    ctx.lineTo(x + baseW * 0.5, y);
    ctx.lineTo(x + topW * 0.5, y - h);
    ctx.lineTo(x - topW * 0.5, y - h);
    ctx.closePath();
    const grad = ctx.createLinearGradient(x, y, x, y - h);
    grad.addColorStop(0, 'rgba(56, 189, 248, ' + (0.42 * a).toFixed(3) + ')');
    grad.addColorStop(0.35, 'rgba(56, 189, 248, ' + (0.16 * a).toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0.01)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
}
// In-world pedestal renderer: draws plinth + glowing lens + beam + floating hologram
function drawPedestalHolo(t, i, x, y, got, P) {
    // Metal plinth
    trophyRect(x - 6, y - 6, 12, 6, BASE.trim.k);
    trophyRect(x - 5, y - 5, 10, 4, BASE.trim.b);
    trophyRect(x - 5, y - 5, 10, 1, BASE.trim.l);
    const screenX = Math.round(x - G.camx);
    const screenY = Math.round(y - G.camy);
    if (!got) {
        // Unearned pedestal: dark deactivated lens with idle blinking LED
        trophyRect(x - 2, y - 6, 4, 1, '#1e293b');
        trophyRect(x - 1, y - 7, 2, 1, (G.t >> 5) & 1 ? '#475569' : '#334155');
        trophyLabel(SCREEN_TEXT.hub.dialog.trophyUnknown, x, y - 13, BASE.trim.m);
        if (t.count)
            trophyLabel(t.count(P), x, y + 2, BASE.trim.m);
        return;
    }
    // Active Holographic Projector Emitter Lens
    trophyRect(x - 3, y - 6, 6, 1, '#0284c7');
    trophyRect(x - 2, y - 7, 4, 1, '#38bdf8');
    trophyRect(x - 1, y - 7, 2, 1, '#e0f2fe');
    // Ground emitter glow ellipse
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(screenX - 4, screenY - 7, 8, 1);
    // Upward conical holographic light beam
    drawHoloBeam(screenX, screenY - 6, 6, 22, 25);
    // Floating sine-wave bob
    const bob = Math.sin(G.t * 0.07 + i * 0.8) * 1.5;
    // The miniature floats with its plinth just above the emitter lens (screenY - 7)
    const spr = trophySprite(t.id, true);
    const trophyY = (spr ? screenY - 7 - spr.h : screenY - 21) + Math.round(bob);
    if (spr) {
        drawTrophyFigure(spr, screenX - (spr.w >> 1), trophyY, i);
    }
    else {
        // Stylized holographic boss trophy placeholder with scanlines & glow
        drawPlaceholderHoloTrophy(t.id, screenX, trophyY, i);
    }
    if (t.count)
        trophyLabel(t.count(P), x, y + 2, BASE.screen.h);
}
// Fallback holographic trophy figurine for bosses without individual custom art yet
function drawPlaceholderHoloTrophy(id, x, y, i) {
    const pulse = 0.8 + Math.sin(G.t * 0.1 + i) * 0.15;
    const color = trophyColor(id);
    ctx.save();
    ctx.globalAlpha = 0.85 * pulse;
    // Holographic mini statue
    ctx.fillStyle = color;
    ctx.fillRect(x - 3, y + 2, 6, 8);
    ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillRect(x - 4, y, 8, 2);
    // Holographic rim
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(x - 4, y + 2, 1, 8);
    ctx.fillRect(x + 3, y + 2, 1, 8);
    // Scanlines
    ctx.fillStyle = 'rgba(6, 18, 42, 0.35)';
    for (let r = y - 2; r <= y + 10; r += 2)
        ctx.fillRect(x - 4, r, 9, 1);
    ctx.restore();
}
// Generic trophy cup for records without native showcase art: a 20x26 bronze, gold or category-tinted figure with a rim highlight.
function drawPlaceholderShowcase(id, x, y) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = trophyColor(id);
    ctx.fillRect(x + 2, y, 16, 14);
    ctx.fillRect(x, y + 2, 2, 8);
    ctx.fillRect(x + 18, y + 2, 2, 8);
    ctx.fillRect(x + 8, y + 14, 4, 8);
    ctx.fillRect(x + 4, y + 22, 12, 3);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(x + 4, y + 1, 2, 9);
    ctx.fillStyle = 'rgba(3, 7, 18, 0.35)';
    for (let r = y + 1; r < y + 25; r += 2)
        ctx.fillRect(x, r, 20, 1);
    ctx.restore();
}
// ---------- Holographic Inspection Showcase ----------
// Renders the high-tech holographic archive chamber when inspecting a trophy
function drawTrophyHoloShowcase(t, i, got, P) {
    const pw = 200, ph = 136, px = (W - pw) >> 1, py = 12;
    // Semi-transparent backdrop shade
    ctx.fillStyle = 'rgba(4, 8, 20, 0.75)';
    ctx.fillRect(0, 0, W, H);
    // Tech chamber panel
    panel(px, py, pw, ph);
    // Chamber Header Bar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px + 4, py + 4, pw - 8, 12);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(px + 4, py + 15, pw - 8, 1);
    text(SCREEN_TEXT.trophies.chamber.archiveUnit(i + 1), px + 8, py + 7, '#38bdf8');
    // Status Indicator
    const stText = got ? SCREEN_TEXT.trophies.chamber.online : SCREEN_TEXT.trophies.chamber.locked;
    const stColor = got ? '#4ade80' : '#f87171';
    text(stText, px + pw - 12, py + 7, stColor, 'right');
    // Holographic Projection Chamber Viewport (left column: x=36, y=24, w=72, h=88)
    const cx = px + 8, cy = py + 20, cw = 76, ch = 88;
    ctx.fillStyle = '#030712';
    ctx.fillRect(cx, cy, cw, ch);
    ctx.strokeStyle = '#0369a1';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
    // Corner reticles
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx + 2, cy + 2, 4, 1);
    ctx.fillRect(cx + 2, cy + 2, 1, 4);
    ctx.fillRect(cx + cw - 6, cy + 2, 4, 1);
    ctx.fillRect(cx + cw - 3, cy + 2, 1, 4);
    ctx.fillRect(cx + 2, cy + ch - 3, 4, 1);
    ctx.fillRect(cx + 2, cy + ch - 6, 1, 4);
    ctx.fillRect(cx + cw - 6, cy + ch - 3, 4, 1);
    ctx.fillRect(cx + cw - 3, cy + ch - 6, 1, 4);
    // Emitter platform inside chamber
    const emX = cx + (cw >> 1), emY = cy + ch - 8;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(emX - 18, emY, 36, 4);
    ctx.fillStyle = got ? '#0284c7' : '#475569';
    ctx.fillRect(emX - 12, emY - 1, 24, 2);
    ctx.fillStyle = got ? '#38bdf8' : '#64748b';
    ctx.fillRect(emX - 6, emY - 2, 12, 1);
    if (got) {
        // Holographic upward cone
        drawHoloBeam(emX, emY - 2, 12, 52, 60, 1.2);
        // Floating sine-wave bob
        const bob = Math.sin(G.t * 0.06) * 2;
        const spr = trophySprite(t.id, false);
        const sprY = (spr ? emY - spr.h : emY - 48) + Math.round(bob);
        // The figurine at native size, its plinth on the emitter
        if (spr) {
            drawTrophyFigure(spr, emX - (spr.w >> 1), sprY, 0);
        }
        else {
            drawPlaceholderShowcase(t.id, emX - 10, emY - 44);
        }
    }
    else {
        // Locked hologram state: encrypted glitch wireframe & ???
        const pulse = 0.5 + Math.sin(G.t * 0.15) * 0.3;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = '#ef4444';
        ctx.strokeRect(emX - 14, emY - 44, 28, 38);
        ctx.restore();
        text(SCREEN_TEXT.hub.dialog.trophyUnknown, emX, emY - 28, '#f87171', 'center');
        text(SCREEN_TEXT.trophies.chamber.noData, emX, emY - 14, '#94a3b8', 'center');
    }
    // Right column: name, subtitle and requirement, each wrapped to the ~100 px beside the viewport and stacked downward
    const rx = px + 90, colPx = 100;
    let y = py + 24;
    const nameText = got ? t.name : SCREEN_TEXT.hub.dialog.trophyUnknown;
    wrapTextPx(nameText, colPx).forEach(line => { text(line, rx, y, got ? '#f8fafc' : '#94a3b8'); y += 9; });
    const sub = !got ? SCREEN_TEXT.hub.dialog.trophyUnknown : SCREEN_TEXT.trophies.chamber.subtitles[t.id] || (t.id.startsWith('ex-') ? SCREEN_TEXT.trophies.chamber.exSubtitle : SCREEN_TEXT.trophies.chamber.archiveSubtitle);
    wrapTextPx(sub, colPx).forEach(line => { text(line, rx, y, '#38bdf8'); y += 9; });
    y += 3;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(rx, y, colPx, 1);
    y += 6;
    const howText = got ? (t.count ? SCREEN_TEXT.format.trophyCount(t.count(P), t.how) : t.how) : t.how;
    wrapTextPx(howText, colPx).forEach(line => { text(line, rx, y, '#cbd5e1'); y += 9; });
    // Bottom footer: Dismiss action
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(px + 4, py + ph - 16, pw - 8, 12);
    text(SCREEN_TEXT.trophies.chamber.close, px + (pw >> 1), py + ph - 13, '#94a3b8', 'center');
}
