'use strict';
// ---------- Local co-op: a second player on the same screen ----------
// G.player is always player 1 and G.partner is player 2 (null while nobody has joined). The rest of the game was written for one
// player: it reads G.player, G.energy, G.healQueue and btn(). So player 2 is not threaded through every function; instead
// asPlayer(P, fn) seats P in those globals while `fn` runs and puts everything back. With no partner every helper here is an
// identity path, so a solo game runs exactly the code it ran before.
// Player 2 plays the other character. Upgrades, tanks, lives and the save are player 1's; HP, weapon energy and queued healing are
// per player. See docs/architecture/coop.md.
const REGROUP_TICKS = 45; // ticks player 2 may stay fully out of view before beaming back to the lead
const BEAM_IN_INV = 60; // invulnerability after beaming in beside the other player
const BESIDE_PX = 18; // how far behind the other player a beam lands, when there is floor
const BOSS_TARGET_TICKS = 150; // a boss keeps its target at least this long
const BOSS_TARGET_MAX = 400; // and drops it here even in the middle of an attack
const LEAD_EASE = 8; // px/tick of the camera while it moves from one player to the other
let partnerHpLeft = null; // HP player 2 had on leaving this attempt (0 = down), so leaving and rejoining never heals
let camLead = 0, camEasing = false;
const partnerCharacter = () => G.progress.character === 'one' ? 'giga' : 'one';
const createPartner = (x, y) => partnerCharacter() === 'one' ? new One(x, y) : new Player(x, y);
// ---------- seats ----------
function swapSeats() {
    const P = G.player, energy = G.energy, heal = G.healQueue, cur = inCur, prev = inPrev;
    G.player = G.partner;
    G.partner = P;
    G.energy = G.partnerEnergy;
    G.partnerEnergy = energy;
    G.healQueue = G.partnerHeal;
    G.partnerHeal = heal;
    inCur = in2Cur;
    in2Cur = cur;
    inPrev = in2Prev;
    in2Prev = prev;
    coopSeat = coopSeat ? 0 : 1;
}
/** Runs `fn` with `P` as G.player, holding their input, weapon energy and healing. */
function asPlayer(P, fn) {
    if (!G.partner || P !== G.partner)
        return fn();
    swapSeats();
    try {
        return fn();
    }
    finally {
        swapSeats();
    }
}
/** Everybody in the game in seat order, whoever is seated right now. */
function players() {
    if (!G.partner)
        return [G.player];
    return coopSeat ? [G.partner, G.player] : [G.player, G.partner];
}
/** The players a stage phase moves along. Alone, player 1 always counts, dead or not, as before co-op. */
const standing = () => G.partner ? players().filter(p => p.state !== 'dead') : [G.player];
const beaming = (P) => P.state.startsWith('warp');
const inControl = (P) => P.state === 'normal' || P.state === 'hurt';
/** Did any player press `action` this tick? */
const anyBtnp = (action) => players().some(p => asPlayer(p, () => btnp(action)));
/** The players whose position drives stage mechanisms. `P` stands alone when there is no partner. */
const mechanismPlayers = (P) => G.partner ? players().filter(inControl) : [P];
// ---------- enemy targets ----------
const bossTargets = new WeakMap();
function targetFor(e) {
    const near = players().filter(p => p.state !== 'dead' && !beaming(p));
    if (!near.length)
        return G.player;
    if (e.boss) {
        const held = bossTargets.get(e), age = held ? G.t - held.t : 0;
        const resting = e.ai === 'idle';
        if (held && near.includes(held.P) && !(age > BOSS_TARGET_TICKS && resting) && age < BOSS_TARGET_MAX)
            return held.P;
        const P = near[rndi(0, near.length - 1)];
        bossTargets.set(e, { P, t: G.t });
        return P;
    }
    const far = (p) => Math.abs(cx(p) - cx(e)) + Math.abs(cy(p) - cy(e));
    return near.reduce((a, b) => far(b) < far(a) ? b : a);
}
/** Updates an enemy, boss or enemy shot against one of the players: the nearest, or the one a boss has picked. */
function updateAgainstTarget(e) {
    if (!G.partner)
        e.update();
    else
        asPlayer(targetFor(e), () => e.update());
}
// ---------- joining and leaving ----------
function canJoin() {
    if (G.state === 'hub')
        return !G.hub.fade && !G.hub.launch && G.player.state === 'normal';
    return G.state === 'play' && !G.hold && (G.phase === 'play' || G.phase === 'boss') && inControl(G.player);
}
/** Runs once per tick, right after the input poll: seats or removes player 2 to match the claimed gamepad. */
function coopTick() {
    if (G.partner && Input.p2Pad === null)
        removePartner();
    else if (!G.partner && Input.p2Pad !== null && canJoin())
        joinPartner();
}
function joinPartner() {
    const P = createPartner(cx(G.player), G.player.y + G.player.h);
    G.partner = P;
    G.partnerHeal = 0;
    if (partnerHpLeft === 0) {
        P.state = 'dead';
        P.hp = 0;
        P.deadT = 170;
        SFX('ting');
        return;
    } // down until the next checkpoint
    if (partnerHpLeft !== null)
        P.hp = Math.min(partnerHpLeft, P.maxhp);
    beamBeside(P, G.player);
}
function removePartner() {
    const P = G.partner;
    partnerHpLeft = G.level && G.level.id === 'hub' ? null : P.hp;
    P.stopCharge();
    for (const s of G.pshots)
        if (s.owner === P)
            s.dead = true;
    G.partner = null;
    G.partnerHeal = 0;
    if (G.pauseSeat === 1) {
        G.pauseSeat = 0;
        if (G.state === 'pause')
            G.state = G.pauseRet;
    }
}
/** Ends the co-op session: the title screen starts with nobody in the second seat. */
function dropPartner() { G.partner = null; G.partnerHeal = 0; G.pauseSeat = 0; partnerHpLeft = null; Input.p2Pad = null; }
/** Fresh player 2 beside a freshly placed player 1, in the same state; called wherever player 1 is created. `hp` carries over. */
function placePartner(hp) {
    G.partner = null;
    G.partnerHeal = 0;
    partnerHpLeft = null;
    camLead = 0;
    camEasing = false;
    if (Input.p2Pad === null)
        return;
    const A = G.player, at = besideSpot(A, A.x, A.y), P = createPartner(at.x + 7, at.y + A.h);
    P.state = A.state;
    P.beamY = A.beamY;
    P.onGround = A.onGround;
    if (hp !== undefined)
        P.hp = clamp(hp, 1, P.maxhp);
    G.partner = P;
}
// ---------- beaming to the other player ----------
/** A spot behind `T` with floor under it and nothing in it, or `T`'s own. */
function besideSpot(T, x, y) {
    for (const side of [-T.face, T.face]) {
        const nx = x + side * BESIDE_PX;
        const blocked = boxTouches(nx, y, T.w, T.h - 1, v => isSolidT(v) || v === T_SPIKE || v === T_SPIKED || v === T_LAVA);
        if (!blocked && solidAt(nx + 2, y + T.h + 1) && solidAt(nx + T.w - 2, y + T.h + 1))
            return { x: nx, y };
    }
    return { x, y };
}
/** Sends `P` to `T` by beam. Someone who was down comes back with full HP. */
function beamBeside(P, T) {
    if (P.state === 'dead')
        P.hp = P.maxhp;
    P.stopCharge();
    P.state = 'warp';
    P.stT = 0;
    P.warpTo = T;
    P.warpAt = null;
    P.beamY = G.camy - 40;
    P.offT = 0;
    P.vx = P.vy = 0;
    P.dashT = P.airDashT = P.kick = P.hurtT = P.deadT = 0;
    P.dashJump = false;
    P.sliding = false;
    P.onGround = false;
    P.ride = null;
    P.x = T.x;
    P.y = T.y;
    P.face = T.face;
}
/** Follows the target until it stands on something, then lets the beam fall there. Returns false while the beam still waits. */
function aimBeam(P) {
    const T = P.warpTo, there = T.state !== 'dead' && !beaming(T);
    if (there && T.onGround)
        P.warpAt = T.ride ? { x: T.x, y: T.y } : besideSpot(T, T.x, T.y);
    else if (!P.warpAt && T.state === 'dead')
        P.warpAt = T.standAt || lastRespawnSpot(P); // the target fell while the beam waited
    const at = P.warpAt || T;
    P.x = at.x;
    P.y = at.y;
    if (P.warpAt)
        return true;
    P.beamY = G.camy - 40;
    return false;
}
function lastRespawnSpot(P) {
    const sp = G.checkpoint || G.level.start;
    return { x: sp.x - 7, y: sp.y - P.h };
}
/** Brings back everyone who is down, beside `T`: a checkpoint was reached or the boss door opened. */
function reviveFallen(T) {
    partnerHpLeft = null;
    if (G.partner)
        for (const p of players())
            if (p.state === 'dead')
                beamBeside(p, T);
}
/** Player 2 beams to the lead after falling out of view; also remembers where each player last stood. */
function stepRegroup(lead) {
    if (!G.partner)
        return;
    for (const p of players()) {
        if (inControl(p) && p.onGround && !p.ride)
            p.standAt = { x: p.x, y: p.y };
        if (p === lead || !inControl(p)) {
            p.offT = 0;
            continue;
        }
        const out = p.x + p.w < G.camx || p.x > G.camx + W || p.y + p.h < G.camy || p.y > G.camy + H;
        p.offT = out && !camEasing ? p.offT + 1 : 0;
        if (p.offT > REGROUP_TICKS && inControl(lead))
            beamBeside(p, lead);
    }
}
// ---------- camera ----------
/** The camera follows player 1; player 2 takes it while player 1 is down or on their way back. */
function cameraLead() {
    const [one, two] = players();
    return two && two.state !== 'dead' && (one.state === 'dead' || one.warpTo) ? two : one;
}
/** Stage camera for the 'play' phase. It cuts to nobody: a change of lead slides the view over. */
function followLead() {
    const P = cameraLead(), seat = P === players()[0] ? 0 : 1;
    if (seat !== camLead) {
        camLead = seat;
        camEasing = true;
    }
    const x = Math.round(clamp(cx(P) - W / 2, 0, camMaxX())), y = Math.round(clamp(P.y + P.h - 176, 0, camMaxY()));
    if (camEasing) {
        G.camx = Math.round(approach(G.camx, x, LEAD_EASE));
        if (inControl(P))
            G.camy = Math.round(approach(G.camy, y, LEAD_EASE));
        camEasing = G.camx !== x || G.camy !== y;
    }
    else {
        G.camx = x;
        if (inControl(P))
            G.camy = y;
    }
    stepRegroup(P);
}
// ---------- boss door ----------
/** `P` opens the arena door. The other player beams over, on their feet again if they were down. */
function openBossDoor(P) {
    const d = G.level.door;
    G.phase = 'door';
    d.state = 'opening';
    SFX('dooropen');
    P.state = 'frozen';
    P.stopCharge();
    P.vx = 0;
    G.doorCamX0 = G.camx;
    G.checkpoint = { x: d.col * 16 - 40, y: (d.bot + 1) * 16 };
    for (const s of G.pshots)
        s.dead = true;
    partnerHpLeft = null;
    for (const p of players())
        if (p !== P)
            beamBeside(p, P);
}
/** While the door slides open the view settles on whoever opened it, in case player 1 was elsewhere. */
function followDoorOpener() {
    const P = players().find(p => !beaming(p));
    if (!P)
        return;
    G.camx = Math.round(approach(G.camx, clamp(cx(P) - W / 2, 0, camMaxX()), LEAD_EASE));
    G.camy = Math.round(approach(G.camy, clamp(P.y + P.h - 176, 0, camMaxY()), LEAD_EASE));
}
/** Walks the players through the door; true once everybody is inside and it may close. */
function stepDoorWalk() {
    const all = standing().sort((a, b) => b.x - a.x);
    // Whoever is ahead walks a little further, so the two never stand on the same spot.
    const stop = (i) => G.level.door.col * 16 + 22 + (i < all.length - 1 ? BESIDE_PX : 0);
    all.forEach((p, i) => {
        if (p.x > stop(i)) {
            if (p.state === 'auto') {
                p.state = 'frozen';
                p.vx = 0;
            }
        }
        else if (G.partner && !beaming(p))
            p.state = 'auto';
    });
    return all.every((p, i) => p.x > stop(i) && !beaming(p));
}
