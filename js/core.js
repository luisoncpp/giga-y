'use strict';
// ---------- Display: widescreen logical resolution (4:3 reserved for boss encounters), integer-scaled blit ----------
const W = 400, H = 224, TS = 16;
const BOSS_W = 256, UI_OX = (W - BOSS_W) >> 1;
const screenCv = document.getElementById('screen');
document.title = SCREEN_TEXT.browserTitle;
const sctx = screenCv.getContext('2d');
const buf = document.createElement('canvas');
buf.width = W;
buf.height = H;
const ctx = buf.getContext('2d');
ctx.imageSmoothingEnabled = false;
let VIEW = { s: 1, ox: 0, oy: 0 };
function resize() {
    const dpr = window.devicePixelRatio || 1;
    const cw = Math.floor(innerWidth * dpr), ch = Math.floor(innerHeight * dpr);
    screenCv.width = cw;
    screenCv.height = ch;
    screenCv.style.width = innerWidth + 'px';
    screenCv.style.height = innerHeight + 'px';
    const s = Math.max(1, Math.floor(Math.min(cw / W, ch / H)));
    VIEW = { s, ox: Math.floor((cw - W * s) / 2), oy: Math.floor((ch - H * s) / 2) };
    sctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();
function present() {
    sctx.imageSmoothingEnabled = false;
    sctx.fillStyle = '#000';
    sctx.fillRect(0, 0, screenCv.width, screenCv.height);
    sctx.drawImage(buf, 0, 0, W, H, VIEW.ox, VIEW.oy, W * VIEW.s, H * VIEW.s);
}
// Active gameplay viewport: full widescreen everywhere except boss encounters (4:3 pillarboxed, narrowing smoothly during door pan).
function activeView() {
    const inStage = G.state === 'play' || (G.state === 'pause' && G.pauseRet === 'play');
    if (!inStage)
        return { w: W, ox: 0 };
    if (G.phase === 'bossintro' || G.phase === 'boss' || G.phase === 'victory')
        return { w: BOSS_W, ox: UI_OX };
    if (G.phase === 'door' && G.doorStage >= 1 && G.level) {
        const start = G.doorCamX0 ?? (G.level.bossRoomX - (W - 16));
        const span = G.level.bossRoomX - start;
        const u = span > 0 ? clamp((G.camx - start) / span, 0, 1) : 1;
        const ox = Math.round(u * UI_OX);
        return { w: W - ox * 2, ox };
    }
    return { w: W, ox: 0 };
}
function activeViewW() { return activeView().w; }
function withPlayView(fn) {
    const v = activeView();
    if (v.ox > 0) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.beginPath();
        ctx.rect(v.ox, 0, v.w, H);
        ctx.clip();
        ctx.translate(v.ox, 0);
        fn(v.w);
        ctx.restore();
    }
    else {
        fn(v.w);
    }
}
// ---------- Global game state ----------
const G = {
    state: 'title', t: 0, camx: 0, camy: 0,
    level: null, player: null, boss: null,
    ents: [], pshots: [], eshots: [], fx: [],
    lives: 3, shake: 0, charSel: 'giga',
    progress: null, saveWarning: 0, saveSlot: 1,
};
// Screen and hub fields start here, typed by GameState rather than by the literal above.
Object.assign(G, {
    pauseRet: 'play', pauseFocus: 'w0', pauseT: 99, stageRematch: false, doorCamX0: 0,
    hub: null, rematch: null, gauntlet: null, achQueue: [], achBanner: null, hold: null,
    partner: null, partnerEnergy: [], partnerHeal: 0, pauseSeat: 0,
});
const SAVE_KEY = 'novavanguard_save';
const SAVE_SLOTS = [1, 2, 3];
// Slot 1 keeps the original key: existing saves need no copy or destructive migration.
function saveSlotKey(slot) { return slot === 1 ? SAVE_KEY : SAVE_KEY + '_' + slot; }
const PROGRESS_FIELDS = [
    'intro', 'mantis', 'tortoise', 'serpent', 'raptor', 'rhino', 'manta', 'hornet', 'beetle',
    'fortress1', 'fortress2', 'final',
];
const MASTER_KEYS = ['mantis', 'tortoise', 'serpent', 'raptor', 'rhino', 'manta', 'hornet', 'beetle'];
const COLLECTIBLE_IDS = [
    'heart-fire', 'heart-ice', 'heart-elec', 'heart-wind', 'heart-earth', 'heart-water', 'heart-nature', 'heart-gravity',
    'armor-boots', 'armor-arms', 'armor-body', 'armor-helmet',
    'tank-health-1', 'tank-health-2', 'tank-ammo',
];
const HEALTH_TANK_IDS = ['tank-health-1', 'tank-health-2'];
const AMMO_TANK_ID = 'tank-ammo';
function defaultProgress(character = 'giga') {
    const p = { version: 3, character };
    for (const k of PROGRESS_FIELDS)
        p[k] = false;
    p.legacyFinal = false;
    p.collectibles = [];
    p.tanks = { health1: 0, health2: 0, ammo: 0 };
    p.gateOnline = false;
    p.rematches = [];
    p.achievements = [];
    return p;
}
function hasProgressObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function normalizeProgress(raw) {
    if (!hasProgressObject(raw))
        return null;
    const version = raw.version;
    if (version !== undefined && version !== 1 && version !== 2 && version !== 3)
        return null;
    const p = defaultProgress();
    if (version === undefined || version === 1) {
        for (const k of ['intro', 'mantis', 'tortoise', 'serpent'])
            p[k] = raw[k] === true;
        p.legacyFinal = raw.final === true;
        return finishProgressV3(p, raw);
    }
    for (const k of PROGRESS_FIELDS)
        p[k] = raw[k] === true;
    p.legacyFinal = raw.legacyFinal === true;
    const owned = new Set(Array.isArray(raw.collectibles)
        ? raw.collectibles.filter((id) => typeof id === 'string' && COLLECTIBLE_IDS.includes(id)) : []);
    p.collectibles = [...owned].sort();
    const healthCap = 28 + 2 * p.collectibles.filter(id => id.startsWith('heart-')).length;
    const tanks = hasProgressObject(raw.tanks) ? raw.tanks : {};
    const normalizeTank = (key, capacity, ownedId) => {
        if (!p.collectibles.includes(ownedId))
            return 0;
        const n = tanks[key];
        if (typeof n !== 'number' || !Number.isFinite(n))
            return 0;
        return Math.max(0, Math.min(capacity, Math.floor(n)));
    };
    p.tanks = {
        health1: normalizeTank('health1', healthCap, HEALTH_TANK_IDS[0]),
        health2: normalizeTank('health2', healthCap, HEALTH_TANK_IDS[1]),
        ammo: normalizeTank('ammo', 28, AMMO_TANK_ID),
    };
    const allMasters = MASTER_KEYS.every(k => p[k]);
    if (!p.intro || !allMasters)
        p.fortress1 = p.fortress2 = p.final = false;
    if (!p.fortress1)
        p.fortress2 = p.final = false;
    if (!p.fortress2)
        p.final = false;
    return finishProgressV3(p, raw);
}
// Version 3 fields: the Zenith Gate flag, EX clears and achievements. Versions 1 and 2 derive the gate from fortress1 and
// start with no rematches or achievements; campaign achievements the record already meets are granted silently.
function finishProgressV3(p, raw) {
    p.character = raw.character === 'one' ? 'one' : 'giga'; // One's record may hold armor parts that a second player's Giga equipped; he never wears them
    const allMasters = MASTER_KEYS.every(k => p[k]);
    p.gateOnline = allMasters && (raw.gateOnline === true || p.fortress1);
    const rematchRaw = Array.isArray(raw.rematches) ? raw.rematches : [];
    p.rematches = [...new Set(rematchRaw.filter((k) => MASTER_KEYS.includes(k) && p[k]))].sort();
    p.achievements = achievementIdsFor(p, Array.isArray(raw.achievements) ? raw.achievements : []);
    return p;
}
function saveGame() {
    const p = normalizeProgress(G.progress);
    if (!p) {
        G.saveWarning = 180;
        return false;
    }
    G.progress = p;
    try {
        localStorage.setItem(saveSlotKey(G.saveSlot), JSON.stringify(p));
        G.saveWarning = 0;
        return true;
    }
    catch (e) {
        G.saveWarning = 180;
        return false;
    }
}
function readSaveSlot(slot) {
    let stored;
    try {
        stored = localStorage.getItem(saveSlotKey(slot));
    }
    catch (e) {
        return { status: 'unavailable', progress: null };
    }
    if (stored === null)
        return { status: 'empty', progress: null };
    try {
        const raw = JSON.parse(stored);
        const p = normalizeProgress(raw);
        if (p)
            return { status: 'ready', progress: p, migrated: raw.version !== 3 };
    }
    catch (e) { }
    return { status: 'invalid', progress: null };
}
function loadGame(slot = G.saveSlot) {
    const record = readSaveSlot(slot);
    if (record.status !== 'ready')
        return false;
    G.saveSlot = slot;
    G.progress = record.progress;
    if (record.migrated)
        saveGame(); // rewrite older records only in the selected slot
    return true;
}
function hasSave() { return SAVE_SLOTS.some(slot => readSaveSlot(slot).status === 'ready'); }
G.progress = defaultProgress();
// ---------- Input: rebindable keyboard + gamepad ----------
// Each action has SLOTS bindings per device. Keyboard bindings are KeyboardEvent.code values;
// gamepad bindings are tokens: 'b<i>' button, 'a<i>+'/'a<i>-' axis direction, 'h<i>u|r|d|l' hat-switch axis.
const ACTIONS = [
    { id: 'up', name: SCREEN_TEXT.actions.up }, { id: 'down', name: SCREEN_TEXT.actions.down }, { id: 'left', name: SCREEN_TEXT.actions.left }, { id: 'right', name: SCREEN_TEXT.actions.right },
    { id: 'jump', name: SCREEN_TEXT.actions.jump }, { id: 'shoot', name: SCREEN_TEXT.actions.shoot }, { id: 'dash', name: SCREEN_TEXT.actions.dash },
    { id: 'prev', name: SCREEN_TEXT.actions.prev }, { id: 'next', name: SCREEN_TEXT.actions.next }, { id: 'start', name: SCREEN_TEXT.actions.start },
    { id: 'mute', name: SCREEN_TEXT.actions.mute }, { id: 'full', name: SCREEN_TEXT.actions.full, keysOnly: true },
];
const SLOTS = 3;
const DEFAULT_BINDS = {
    keys: {
        up: ['ArrowUp', 'KeyW', null], down: ['ArrowDown', 'KeyS', null], left: ['ArrowLeft', 'KeyA', null], right: ['ArrowRight', 'KeyD', null],
        jump: ['KeyZ', 'KeyJ', 'Space'], shoot: ['KeyX', 'KeyK', null], dash: ['KeyC', 'KeyL', 'ShiftLeft'],
        prev: ['KeyQ', null, null], next: ['KeyE', null, null], start: ['Enter', 'KeyP', null], mute: ['KeyM', null, null], full: ['KeyF', null, null],
    },
    pad: {
        up: ['b12', 'a1-', null], down: ['b13', 'a1+', null], left: ['b14', 'a0-', null], right: ['b15', 'a0+', null],
        jump: ['b0', null, null], shoot: ['b2', null, null], dash: ['b1', 'b3', null],
        prev: ['b4', 'b6', null], next: ['b5', 'b7', null], start: ['b9', 'b8', null], mute: [null, null, null],
    },
};
const Input = {
    binds: null, rev: {}, keyDown: {}, keyHit: {}, listen: null, pad: null, padSeen: false,
    keyboardP1: false, p1Pad: null, p2Pad: null, pad2: null,
    load() {
        const b = JSON.parse(JSON.stringify(DEFAULT_BINDS));
        this.keyboardP1 = false;
        try {
            const s = JSON.parse(localStorage.getItem('novavanguard_input'));
            this.keyboardP1 = !!s && s.keyboardP1 === true;
            for (const dev of ['keys', 'pad'])
                if (s && s[dev])
                    for (const a in b[dev]) {
                        const v = s[dev][a];
                        if (Array.isArray(v))
                            b[dev][a] = Array.from({ length: SLOTS }, (_, i) => typeof v[i] === 'string' ? v[i] : null);
                    }
        }
        catch (e) { }
        this.binds = b;
        this.reindex();
    },
    save() { try {
        localStorage.setItem('novavanguard_input', JSON.stringify(this.keyboardP1 ? { ...this.binds, keyboardP1: true } : this.binds));
    }
    catch (e) { } },
    // CONFIG's co-op option. On: player 1 keeps the keyboard, so every gamepad is free for player 2. Off: player 1 owns the first
    // gamepad used, so a player 2 who joined while player 1 had none gives theirs back.
    setKeyboardP1(on) {
        if (!on && this.p1Pad === null)
            this.p2Pad = null;
        if (on)
            this.p1Pad = null;
        this.keyboardP1 = on;
        this.save();
    },
    reindex() {
        this.rev = {};
        for (const dev of ['keys', 'pad'])
            for (const a in this.binds[dev])
                for (const t of this.binds[dev][a])
                    if (t)
                        this.rev[dev + ':' + t] = a;
    },
    // assign token to (action, slot), removing it from wherever else it was bound; returns the action it was taken from
    set(dev, action, slot, token) {
        const B = this.binds[dev];
        let from = null;
        if (token)
            for (const a in B)
                B[a].forEach((t, i) => { if (t === token && !(a === action && i === slot)) {
                    B[a][i] = null;
                    if (a !== action)
                        from = a;
                } });
        B[action][slot] = token;
        this.reindex();
        this.save();
        return from;
    },
    reset(dev) { this.binds[dev] = JSON.parse(JSON.stringify(DEFAULT_BINDS[dev])); this.reindex(); this.save(); },
    first(dev, action) { return this.binds[dev][action].find(t => t) || null; },
};
Input.load();
let inCur = {}, inPrev = {};
// Local co-op: player 2's action maps. `btn`/`btnp` always read inCur/inPrev; swapSeats() (coop.ts) exchanges the two pairs while
// player 2's code runs, and `coopSeat` says whose turn it is (0 = player 1, 1 = player 2).
let in2Cur = {}, in2Prev = {};
let coopSeat = 0;
let anyKeyHit = false;
const FIXED_KEYS = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Enter: 1, NumpadEnter: 1, Space: 1, Escape: 1, Backspace: 1, Delete: 1, Tab: 1 };
function toggleFullscreen() {
    if (!document.fullscreenElement)
        document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => { });
    else
        document.exitFullscreen && document.exitFullscreen();
}
window.addEventListener('keydown', e => {
    anyKeyHit = true;
    const L = Input.listen;
    if (L) {
        e.preventDefault();
        if (e.repeat)
            return;
        if (e.code === 'Escape') {
            Input.listen = null;
            L.done = 'cancel';
            return;
        }
        if (e.code === 'Delete' || e.code === 'Backspace') {
            Input.set(L.dev, L.action, L.slot, null);
            Input.listen = null;
            L.done = 'clear';
            return;
        }
        if (L.dev === 'keys') {
            L.from = Input.set('keys', L.action, L.slot, e.code);
            Input.listen = null;
            L.done = 'bound';
            Input.keyDown[e.code] = true;
        }
        return;
    }
    const bound = Input.rev['keys:' + e.code];
    if (bound || FIXED_KEYS[e.code])
        e.preventDefault();
    if (!e.repeat)
        Input.keyHit[e.code] = true;
    Input.keyDown[e.code] = true;
    if (bound === 'full' && !e.repeat)
        toggleFullscreen();
});
window.addEventListener('keyup', e => {
    if (Input.rev['keys:' + e.code] || FIXED_KEYS[e.code])
        e.preventDefault();
    Input.keyDown[e.code] = false;
});
window.addEventListener('blur', () => { Input.keyDown = {}; });
window.addEventListener('mousedown', () => { anyKeyHit = true; });
window.addEventListener('gamepadconnected', () => { Input.padSeen = true; });
// hat-switch axes report one of 8 values in [-1, 1] (step 2/7), and > 1 when centred
const HAT_DIRS = ['u', 'ur', 'r', 'dr', 'd', 'dl', 'l', 'ul'];
function hatDir(v) {
    const i = Math.round((v + 1) * 3.5);
    return i >= 0 && i < 8 && Math.abs(v - (i / 3.5 - 1)) < 0.08 ? HAT_DIRS[i] : null;
}
function padTokens(p, out) {
    let any = false;
    p.buttons.forEach((b, i) => {
        if (b.pressed || b.value > 0.5) {
            out.add('b' + i);
            if (p.mapping === 'standard')
                out.add('s' + i);
            any = true;
        }
    });
    p.axes.forEach((v, i) => {
        if (v < -0.5)
            out.add('a' + i + '-');
        if (v > 0.5 && v <= 1.01)
            out.add('a' + i + '+');
        const h = hatDir(v);
        if (h)
            for (const c of h)
                out.add('h' + i + c);
        if (Math.abs(v) > 0.5 && Math.abs(v) <= 1.01)
            any = true;
    });
    return any;
}
// capture the next fresh button / axis movement while the config screen is listening for a pad binding
function padListen(pads) {
    const L = Input.listen;
    if (++L.t > 60 * 6) {
        Input.listen = null;
        L.done = 'cancel';
        return;
    }
    for (const p of pads) {
        if (!p || !p.connected)
            continue;
        const B = L.base[p.index] || (L.base[p.index] = { btn: p.buttons.map(b => b.pressed || b.value > 0.5), ax: p.axes.slice() });
        let tok = null;
        p.buttons.forEach((b, i) => {
            const pr = b.pressed || b.value > 0.5;
            if (!pr)
                B.btn[i] = false;
            else if (!B.btn[i] && !tok)
                tok = 'b' + i;
        });
        if (!tok)
            p.axes.forEach((v, i) => {
                if (tok)
                    return;
                const b0 = B.ax[i];
                if (Math.abs(b0) > 1.05) {
                    const h = hatDir(v);
                    if (h && h.length === 1)
                        tok = 'h' + i + h;
                }
                else if (Math.abs(v - b0) > 0.6 && Math.abs(v) > 0.6 && Math.abs(v) <= 1.01)
                    tok = 'a' + i + (v > 0 ? '+' : '-');
            });
        if (tok) {
            L.from = Input.set('pad', L.action, L.slot, tok);
            Input.listen = null;
            L.done = 'bound';
            return;
        }
    }
}
let padStartHeld = {};
const padsAreFree = () => G.state === 'title' || G.state === 'saves' || G.state === 'charselect' || (G.state === 'config' && G.cfg.ret === 'title');
function readPad(p) {
    const tok = new Set(), any = padTokens(p, tok);
    const start = Input.binds.pad.start.some(t => !!t && tok.has(t)) || (tok.has('s9') && !Input.rev['pad:b9']);
    return { p, tok, any, button: [...tok].some(t => t[0] === 'b'), start };
}
// Updates the two claims and returns true on the tick player 2 takes a pad.
function claimPads(live) {
    const gone = (index) => index !== null && !live.some(s => s.p.index === index);
    if (gone(Input.p1Pad))
        Input.p1Pad = null;
    if (gone(Input.p2Pad))
        Input.p2Pad = null;
    const held = padStartHeld;
    padStartHeld = {};
    for (const s of live)
        padStartHeld[s.p.index] = s.start;
    if (Input.listen)
        return false;
    if (padsAreFree()) {
        Input.p2Pad = null;
        for (const s of live)
            if (s.button)
                Input.p1Pad = s.p.index;
        return false;
    }
    if (Input.keyboardP1)
        Input.p1Pad = null;
    else if (Input.p1Pad === null)
        for (const s of live)
            if (s.button && s.p.index !== Input.p2Pad) {
                Input.p1Pad = s.p.index;
                break;
            }
    if (Input.p2Pad !== null || (!Input.keyboardP1 && Input.p1Pad === null))
        return false;
    const joining = live.find(s => s.start && !held[s.p.index] && s.p.index !== Input.p1Pad);
    if (joining)
        Input.p2Pad = joining.p.index;
    return !!joining;
}
function padDrivesP1(index) {
    if (index === Input.p2Pad)
        return false;
    if (padsAreFree() || G.state === 'config')
        return true; // CONFIG stays reachable from a pad whatever the co-op option says
    return !Input.keyboardP1 && (Input.p1Pad === null || Input.p1Pad === index);
}
function inputUpdate() {
    inPrev = inCur;
    inCur = {};
    in2Prev = in2Cur;
    in2Cur = {};
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const live = [...pads].filter((p) => !!p && p.connected).map(readPad);
    const joined = claimPads(live);
    if (Input.pad && (!Input.pad.connected || Input.pad.index === Input.p2Pad))
        Input.pad = null;
    Input.pad2 = null;
    const tok1 = new Set(), tok2 = new Set();
    for (const s of live) {
        Input.padSeen = true;
        if (s.button)
            anyKeyHit = true;
        if (s.p.index === Input.p2Pad) {
            Input.pad2 = s.p;
            for (const t of s.tok)
                tok2.add(t);
            continue;
        }
        if (s.any || !Input.pad)
            Input.pad = s.p;
        if (padDrivesP1(s.p.index))
            for (const t of s.tok)
                tok1.add(t);
    }
    if (Input.listen) {
        if (Input.listen.dev === 'pad')
            padListen(pads);
        for (const k in Input.keyHit)
            delete Input.keyHit[k];
        return;
    }
    inCur = readActions(tok1, /*keys=*/ true);
    if (Input.p2Pad !== null)
        in2Cur = readActions(tok2, /*keys=*/ false);
    if (joined)
        in2Prev = { ...in2Cur }; // the press that joined does nothing else
    for (const k in Input.keyHit)
        delete Input.keyHit[k];
}
// Turns held pad tokens (and the keyboard, for player 1) into the action map that btn() and btnp() read.
function readActions(tok, keys) {
    const cur = {}, padOn = {};
    const kd = (c) => keys && !!(Input.keyDown[c] || Input.keyHit[c]);
    for (const a of ACTIONS) {
        for (const k of Input.binds.keys[a.id])
            if (k && kd(k))
                cur[a.id] = true;
        const pb = Input.binds.pad[a.id];
        if (pb)
            for (const t of pb)
                if (t && tok.has(t))
                    cur[a.id] = padOn[a.id] = true;
    }
    // menu navigation: bound actions plus fixed defaults (arrows/Enter/Esc, standard-pad d-pad/A/B/Start, left stick)
    // a fixed default only applies while that key/button is not bound to some action
    const fk = (c) => kd(c) && !Input.rev['keys:' + c];
    const fp = (t, b = t) => tok.has(t) && !Input.rev['pad:' + b];
    cur.ui_up = !!(cur.up || fk('ArrowUp') || fp('s12', 'b12') || fp('a1-'));
    cur.ui_down = !!(cur.down || fk('ArrowDown') || fp('s13', 'b13') || fp('a1+'));
    cur.ui_left = !!(cur.left || fk('ArrowLeft') || fp('s14', 'b14') || fp('a0-'));
    cur.ui_right = !!(cur.right || fk('ArrowRight') || fp('s15', 'b15') || fp('a0+'));
    cur.ui_ok = !!(cur.jump || cur.start || fk('Enter') || fk('NumpadEnter') || fk('Space') || fp('s0', 'b0') || fp('s9', 'b9'));
    cur.ui_back = !!(cur.dash || fk('Escape') || fp('s1', 'b1'));
    cur.ui_clear = !!(padOn.shoot || fk('Delete') || fk('Backspace'));
    cur.pause = !!(cur.start || fk('Escape'));
    return cur;
}
const btn = (a) => !!inCur[a];
const btnp = (a) => !!inCur[a] && !inPrev[a];
const btnr = (a) => !inCur[a] && !!inPrev[a];
const anyHeld = () => Object.keys(inCur).some(k => inCur[k]);
// ---------- binding names (5x7 font charset, <= 9 chars) ----------
const KEY_NAMES = SCREEN_TEXT.keyNames;
function keyName(c) {
    if (!c)
        return SCREEN_TEXT.format.missingBinding;
    if (KEY_NAMES[c])
        return KEY_NAMES[c];
    if (c.startsWith('Key'))
        return c.slice(3);
    if (c.startsWith('Digit'))
        return c.slice(5);
    if (c.startsWith('Numpad'))
        return SCREEN_TEXT.format.numpad(c.slice(6).toUpperCase());
    return SCREEN_TEXT.format.keyLabel(c);
}
function padStyle(p) {
    if (!p || p.mapping !== 'standard')
        return p ? 'generic' : 'xbox';
    const id = p.id.toLowerCase();
    if (/xbox|xinput|045e/.test(id))
        return 'xbox';
    if (/054c|playstation|dualshock|dualsense|wireless controller/.test(id))
        return 'ps';
    if (/057e|nintendo|pro controller|joy-con/.test(id))
        return 'nin';
    return 'xbox';
}
const PAD_NAMES = SCREEN_TEXT.pads;
function padName(t) {
    if (!t)
        return SCREEN_TEXT.format.missingBinding;
    const st = padStyle(coopSeat ? Input.pad2 : Input.pad || Input.pad2), std = st !== 'generic';
    let m;
    if ((m = /^b(\d+)$/.exec(t)))
        return std && PAD_NAMES[st][+m[1]] || SCREEN_TEXT.format.button(m[1]);
    if ((m = /^a(\d+)([+-])$/.exec(t))) {
        if (std && +m[1] < 4)
            return (+m[1] < 2 ? SCREEN_TEXT.format.leftStick : SCREEN_TEXT.format.rightStick)((+m[1] % 2 ? (m[2] === '-' ? SCREEN_TEXT.actions.up : SCREEN_TEXT.actions.down) : (m[2] === '-' ? SCREEN_TEXT.actions.left : SCREEN_TEXT.actions.right)));
        return SCREEN_TEXT.format.axis(m[1], m[2]);
    }
    if ((m = /^h(\d+)([urdl])$/.exec(t)))
        return SCREEN_TEXT.format.hat({ u: SCREEN_TEXT.actions.up, r: SCREEN_TEXT.actions.right, d: SCREEN_TEXT.actions.down, l: SCREEN_TEXT.actions.left }[m[2]]);
    return SCREEN_TEXT.format.padLabel(t);
}
// short label for an action's first binding on the device the player is using
const usingPad = () => coopSeat === 1 || (!!Input.pad && (!Input.keyboardP1 || padsAreFree()));
function bindLabel(action, pad = usingPad()) {
    return pad ? padName(Input.first('pad', action)) : keyName(Input.first('keys', action));
}
// ---------- Math utils ----------
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const sign = (v) => v < 0 ? -1 : v > 0 ? 1 : 0;
const approach = (v, t, s) => v < t ? Math.min(v + s, t) : Math.max(v - s, t);
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const cx = (e) => e.x + e.w / 2;
const cy = (e) => e.y + e.h / 2;
// ---------- Procedural pixel-art helpers ----------
function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return c;
}
// Painter: rects, pixel runs, circles, dithers, pixel maps. Optional auto-outline pass.
function paint(w, h, fn, ol = '#0c0a14') {
    const c = makeCanvas(w, h), g = c.getContext('2d');
    const p = {
        g,
        r(x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); },
        px(x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); },
        hl(x, y, n, col) { g.fillStyle = col; g.fillRect(x, y, n, 1); },
        vl(x, y, n, col) { g.fillStyle = col; g.fillRect(x, y, 1, n); },
        circ(cx, cy, r, col) {
            g.fillStyle = col;
            for (let y = -r; y <= r; y++) {
                const hw = Math.floor(Math.sqrt(r * r - y * y + r * 0.8));
                g.fillRect(cx - hw, cy + y, hw * 2 + 1, 1);
            }
        },
        // dithered checker fill
        dith(x, y, w, h, col, ph = 0) {
            g.fillStyle = col;
            for (let j = 0; j < h; j++)
                for (let i = (j + ph) & 1; i < w; i += 2)
                    g.fillRect(x + i, y + j, 1, 1);
        },
        // pixel map: rows of palette keys ('.' transparent); flip mirrors horizontally
        map(rows, x, y, pal, flip) {
            const w = rows[0].length;
            for (let j = 0; j < rows.length; j++) {
                const row = rows[j];
                for (let i = 0; i < row.length; i++) {
                    const col = pal[row[i]];
                    if (!col)
                        continue;
                    g.fillStyle = col;
                    g.fillRect(x + (flip ? w - 1 - i : i), y + j, 1, 1);
                }
            }
        },
    };
    fn(p);
    if (ol)
        outline(c, ol);
    return c;
}
function outline(c, col) {
    const g = c.getContext('2d');
    const w = c.width, h = c.height;
    const id = g.getImageData(0, 0, w, h), d = id.data;
    const src = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++)
        src[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    const r = parseInt(col.slice(1, 3), 16), gg = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (src[i])
                continue;
            if ((x > 0 && src[i - 1]) || (x < w - 1 && src[i + 1]) || (y > 0 && src[i - w]) || (y < h - 1 && src[i + w])) {
                d[i * 4] = r;
                d[i * 4 + 1] = gg;
                d[i * 4 + 2] = b;
                d[i * 4 + 3] = 255;
            }
        }
    g.putImageData(id, 0, 0);
}
function flipCanvas(c) {
    const f = makeCanvas(c.width, c.height), g = f.getContext('2d');
    g.translate(c.width, 0);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0);
    return f;
}
function silhouette(c, col) {
    const s = makeCanvas(c.width, c.height), g = s.getContext('2d');
    g.drawImage(c, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = col;
    g.fillRect(0, 0, c.width, c.height);
    return s;
}
// sprite = canvas + flipped copy + anchor point (ax, ay)
function mkSpr(c, ax, ay) {
    return { c, f: flipCanvas(c), ax: ax === undefined ? c.width >> 1 : ax, ay: ay === undefined ? c.height : ay, w: c.width, h: c.height, sil: {} };
}
function drawSpr(s, x, y, flip, flash) {
    if (!s)
        return;
    let img = flip ? s.f : s.c;
    if (flash) {
        const k = flash + (flip ? 'f' : 'n');
        if (!s.sil[k])
            s.sil[k] = silhouette(img, flash);
        img = s.sil[k];
    }
    const ax = flip ? s.w - s.ax : s.ax;
    ctx.drawImage(img, Math.round(x - ax), Math.round(y - s.ay));
}
// world-space draw
function drawW(s, x, y, flip, flash) { drawSpr(s, x - G.camx, y - G.camy, flip, flash); }
// ---------- Bitmap font (5x7) ----------
const GLYPHS = {
    A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
    E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
    I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
    M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
    Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
    U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
    Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
    0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
    4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
    8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
    ' ': [0, 0, 0, 0, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], '!': [4, 4, 4, 4, 4, 0, 4],
    '?': [14, 17, 1, 2, 4, 0, 4], '-': [0, 0, 0, 31, 0, 0, 0], ':': [0, 12, 12, 0, 12, 12, 0], "'": [4, 4, 8, 0, 0, 0, 0],
    '/': [1, 1, 2, 4, 8, 16, 16], '>': [8, 4, 2, 1, 2, 4, 8], '<': [2, 4, 8, 16, 8, 4, 2], '(': [2, 4, 8, 8, 8, 4, 2],
    ')': [8, 4, 2, 2, 2, 4, 8], '*': [0, 17, 10, 4, 10, 17, 0], '=': [0, 0, 31, 0, 31, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0],
    '&': [12, 18, 20, 8, 21, 18, 13], '#': [10, 31, 10, 10, 31, 10, 0],
};
const GLYPH_KEYS = Object.keys(GLYPHS);
const GLYPH_IDX = {};
GLYPH_KEYS.forEach((k, i) => GLYPH_IDX[k] = i);
const fontCache = {};
function fontAtlas(col) {
    if (fontCache[col])
        return fontCache[col];
    const c = makeCanvas(GLYPH_KEYS.length * 6, 7), g = c.getContext('2d');
    g.fillStyle = col;
    GLYPH_KEYS.forEach((k, i) => {
        const rows = GLYPHS[k];
        for (let y = 0; y < 7; y++)
            for (let x = 0; x < 5; x++)
                if (rows[y] & (16 >> x))
                    g.fillRect(i * 6 + x, y, 1, 1);
    });
    return fontCache[col] = c;
}
const textWidth = (s) => s.length * 6 - 1;
// Greedy word wrap at spaces: a row holds whole words within maxPx, and one word wider than maxPx keeps its own row.
function wrapTextPx(line, maxPx) {
    const rows = [];
    let row = '';
    for (const word of line.split(' ')) {
        const joined = row ? row + ' ' + word : word;
        if (row && textWidth(joined) > maxPx) {
            rows.push(row);
            row = word;
        }
        else
            row = joined;
    }
    rows.push(row);
    return rows;
}
function text(str0, x, y, col = '#fff', align = 'left', shadow = '#000') {
    let str = String(str0).toUpperCase();
    if (align === 'center')
        x -= textWidth(str) >> 1;
    else if (align === 'right')
        x -= textWidth(str);
    x = Math.round(x);
    y = Math.round(y);
    const pass = (atlas, ox, oy) => {
        for (let i = 0; i < str.length; i++) {
            const gi = GLYPH_IDX[str[i]];
            if (gi === undefined)
                continue;
            ctx.drawImage(atlas, gi * 6, 0, 5, 7, x + i * 6 + ox, y + oy, 5, 7);
        }
    };
    if (shadow)
        pass(fontAtlas(shadow), 1, 1);
    pass(fontAtlas(col), 0, 0);
}
// Dithered vertical gradient bands (SNES-style limited palette sky)
function bandFill(g, cols, y0, y1, w) {
    const n = cols.length, bh = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
        const a = Math.floor(y0 + i * bh), b = Math.floor(y0 + (i + 1) * bh);
        g.fillStyle = cols[i];
        g.fillRect(0, a, w, b - a);
        if (i < n - 1) {
            g.fillStyle = cols[i + 1];
            for (let yy = b - 2; yy < b; yy++)
                for (let x = (yy & 1); x < w; x += 2)
                    g.fillRect(x, yy, 1, 1);
        }
    }
}
