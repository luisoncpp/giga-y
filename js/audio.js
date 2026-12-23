'use strict';
// ---------- WebAudio synth: SFX + chiptune sequencer with SNES-style echo ----------
const AudioSys = {
    ac: null, master: null, musicBus: null, sfxBus: null, waves: {}, noiseBuf: null, muted: false,
    init() {
        if (this.ac) {
            if (this.ac.state === 'suspended')
                this.ac.resume();
            return;
        }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC)
            return;
        const ac = this.ac = new AC();
        this.master = ac.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.ratio.value = 4;
        this.master.connect(comp).connect(ac.destination);
        this.musicBus = ac.createGain();
        this.musicBus.gain.value = 0.42;
        this.sfxBus = ac.createGain();
        this.sfxBus.gain.value = 0.65;
        this.musicBus.connect(this.master);
        this.sfxBus.connect(this.master);
        // echo on music (SNES DSP flavor)
        const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(), lp = ac.createBiquadFilter();
        dl.delayTime.value = 0.19;
        fb.gain.value = 0.33;
        wet.gain.value = 0.28;
        lp.type = 'lowpass';
        lp.frequency.value = 2600;
        this.musicBus.connect(dl);
        dl.connect(lp);
        lp.connect(fb);
        fb.connect(dl);
        lp.connect(wet);
        wet.connect(this.master);
        // pulse waves
        for (const d of [0.125, 0.25, 0.5]) {
            const n = 48, re = new Float32Array(n), im = new Float32Array(n);
            for (let i = 1; i < n; i++)
                re[i] = 2 * Math.sin(Math.PI * i * d) / (Math.PI * i);
            this.waves['p' + d] = ac.createPeriodicWave(re, im);
        }
        const len = ac.sampleRate;
        this.noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        const ch = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++)
            ch[i] = Math.random() * 2 - 1;
        if (Music.pending) {
            const p = Music.pending;
            Music.pending = null;
            Music.play(p);
        }
    },
    toggleMute() {
        this.muted = !this.muted;
        if (this.master)
            this.master.gain.value = this.muted ? 0 : 0.55;
    },
};
function mkOsc(type, t) {
    const ac = AudioSys.ac, o = ac.createOscillator();
    if (AudioSys.waves[type])
        o.setPeriodicWave(AudioSys.waves[type]);
    else
        o.type = type;
    return o;
}
// one-shot tone with pitch sweep
function tone(type, f0, f1, dur, vol, delay = 0, bus) {
    const ac = AudioSys.ac;
    if (!ac)
        return;
    const t = ac.currentTime + delay;
    const o = mkOsc(type), g = ac.createGain();
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0)
        o.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur);
    g.gain.setValueAtTime(bus ? vol : vol * sfxScale, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(bus || AudioSys.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
}
function noise(dur, vol, ftype = 'lowpass', f0 = 3000, f1, delay = 0, q = 1, bus) {
    const ac = AudioSys.ac;
    if (!ac)
        return;
    const t = ac.currentTime + delay;
    const s = ac.createBufferSource();
    s.buffer = AudioSys.noiseBuf;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = ftype;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1)
        f.frequency.exponentialRampToValueAtTime(Math.max(f1, 20), t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(bus ? vol : vol * sfxScale, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(bus || AudioSys.sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
}
const SFX_DEFS = {
    shoot() { tone('p0.25', 1500, 600, 0.07, 0.32); },
    shot1() { tone('sawtooth', 900, 200, 0.18, 0.23); noise(0.12, 0.24, 'bandpass', 2000, 600); },
    shot2() { tone('sawtooth', 1400, 90, 0.35, 0.25); noise(0.3, 0.35, 'lowpass', 4000, 300); tone('p0.5', 300, 60, 0.3, 0.2); },
    breaker() { tone('sawtooth', 1100, 180, 0.5, 0.27); noise(0.34, 0.28, 'bandpass', 3200, 420, 0.02, 2); tone('square', 220, 90, 0.3, 0.18, 0.08); },
    jump() { tone('p0.25', 320, 960, 0.13, 0.3); tone('triangle', 160, 360, 0.09, 0.24); },
    land() { noise(0.06, 0.55, 'lowpass', 1800, 420); tone('triangle', 140, 70, 0.04, 0.28); },
    // Dash: a crisp transient, an air rush sweeping down, a pulse body for SNES bite, and a low thrust thump under it.
    dash() { noise(0.035, 0.22, 'highpass', 6000, 3000); noise(0.24, 0.36, 'bandpass', 3200, 520, 0, 1.6); tone('p0.25', 520, 220, 0.12, 0.15, 0.005); tone('triangle', 200, 70, 0.17, 0.3); },
    walljump() { noise(0.07, 0.32, 'bandpass', 1800, 900, 0, 2); tone('p0.25', 440, 1200, 0.12, 0.3); },
    hurt() { tone('p0.25', 900, 200, 0.12, 0.26); tone('p0.25', 700, 150, 0.14, 0.24, 0.08); },
    die() {
        for (let i = 0; i < 6; i++)
            tone('p0.5', 800 - i * 100, 100, 0.2, 0.15, i * 0.09);
        noise(0.8, 0.3, 'lowpass', 2500, 100);
    },
    explode() { noise(0.3, 0.42, 'lowpass', 3000, 150); tone('square', 180, 40, 0.25, 0.2); },
    bigexplode() { noise(1.0, 0.45, 'lowpass', 4000, 60); tone('sawtooth', 120, 30, 0.8, 0.2); },
    pickup() { tone('p0.25', 900, 900, 0.05, 0.36); tone('p0.25', 1350, 1350, 0.08, 0.36, 0.05); },
    upgrade() { [659, 988, 1319, 1760].forEach((f, i) => tone('p0.25', f, f * 1.04, 0.12, 0.34, i * 0.065)); },
    tank() { tone('triangle', 784, 784, 0.13, 0.4); tone('p0.25', 1175, 1175, 0.17, 0.32, 0.1); },
    gate() { noise(0.11, 0.34, 'bandpass', 1600, 350); tone('triangle', 360, 720, 0.13, 0.36, 0.025); },
    pulse() { tone('p0.25', 520, 1180, 0.09, 0.25); noise(0.07, 0.22, 'highpass', 2600, 5200); },
    pulseoff() { tone('triangle', 1050, 390, 0.08, 0.24); },
    arcwarn() { tone('sawtooth', 320, 920, 0.22, 0.26); noise(0.16, 0.26, 'bandpass', 900, 3200, 0, 2); },
    arcstrike() { noise(0.19, 0.22, 'highpass', 2200, 7600, 0, 2); tone('square', 980, 120, 0.18, 0.12); },
    // Overgrown Bioforge: snapper rattle (tell) and snap (bite), bramble chewed / burned / cut, spore puff. Placeholder voices the art owner may retune.
    snaprattle() { for (let i = 0; i < 4; i++)
        tone('square', 700 + i * 60, 900 + i * 60, 0.03, 0.22, i * 0.045); noise(0.16, 0.25, 'bandpass', 2400, 3600, 0, 2); },
    snap() { noise(0.1, 0.34, 'highpass', 1500, 5200, 0, 2); tone('square', 420, 110, 0.1, 0.22); tone('triangle', 160, 70, 0.14, 0.2, 0.03); },
    bramblechew() { noise(0.18, 0.54, 'bandpass', 1200, 500, 0, 2); tone('triangle', 240, 130, 0.12, 0.32, 0.02); },
    brambleburn() { noise(0.26, 0.58, 'lowpass', 700, 2800); tone('sawtooth', 180, 420, 0.14, 0.24); },
    bramblecut() { noise(0.09, 0.28, 'highpass', 2200, 6000, 0, 2); tone('p0.25', 900, 400, 0.07, 0.18); },
    sporepuff() { noise(0.2, 0.38, 'bandpass', 700, 1800, 0, 1.2); tone('sine', 520, 760, 0.12, 0.22); },
    valve() { tone('p0.25', 620, 310, 0.08, 0.3); tone('triangle', 440, 220, 0.13, 0.32, 0.06); },
    hp() { tone('p0.25', 1600, 1600, 0.03, 0.35); },
    // Health recover: the HP tick repeated every three ticks (50 ms) on a rising line, about two seconds for the Nurse's blackout.
    heal() { for (let i = 0; i < 36; i++) {
        const f = 1200 + i * 30;
        tone('p0.25', f, f, 0.03, 0.35, i * 0.05);
    } },
    oneup() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('p0.25', f, f, 0.09, 0.34, i * 0.07)); },
    door() { noise(0.6, 0.44, 'lowpass', 1300, 280); tone('square', 140, 100, 0.6, 0.2); tone('triangle', 220, 150, 0.3, 0.16, 0.02); },
    dooropen() { noise(0.07, 0.42, 'bandpass', 2600, 1000, 0, 2); noise(0.3, 0.48, 'bandpass', 700, 2400, 0.04, 1.4); tone('sawtooth', 180, 420, 0.32, 0.26, 0.03); },
    select() { tone('p0.5', 988, 988, 0.05, 0.19); tone('p0.5', 1319, 1319, 0.09, 0.19, 0.05); },
    move() { tone('p0.5', 700, 700, 0.035, 0.24); },
    pause() { tone('p0.25', 1200, 1200, 0.05, 0.28); tone('p0.25', 800, 800, 0.08, 0.28, 0.06); },
    ting() { tone('triangle', 2400, 2000, 0.1, 0.25); tone('p0.125', 3200, 3000, 0.05, 0.08); },
    enemyhit() { tone('square', 260, 120, 0.06, 0.3); noise(0.05, 0.28, 'highpass', 2000); },
    bosshit() { noise(0.12, 0.48, 'bandpass', 1500, 400, 0, 1.5); tone('square', 170, 70, 0.12, 0.34); },
    eshot() { tone('p0.25', 800, 400, 0.08, 0.28); },
    missile() { noise(0.35, 0.65, 'bandpass', 800, 2400, 0, 2.0); tone('sawtooth', 320, 620, 0.25, 0.2); },
    fire() { noise(0.3, 0.58, 'lowpass', 600, 3200); tone('sawtooth', 200, 500, 0.2, 0.26); },
    ice() { [2093, 2637, 3136].forEach((f, i) => tone('triangle', f, f * 0.9, 0.12, 0.2, i * 0.03)); },
    spark() { for (let i = 0; i < 4; i++)
        tone('square', rnd(400, 2000), rnd(200, 3000), 0.04, 0.17, i * 0.03); },
    gale() { noise(0.2, 0.44, 'bandpass', 1800, 5000, 0, 1.8); tone('p0.125', 740, 1480, 0.13, 0.26); },
    quake() { tone('triangle', 180, 55, 0.25, 0.44); noise(0.2, 0.48, 'lowpass', 1600, 220); tone('p0.5', 110, 65, 0.16, 0.24, 0.03); },
    tidal() { noise(0.23, 0.46, 'bandpass', 600, 4200, 0, 1.2); tone('sine', 380, 720, 0.2, 0.26); },
    hive() { tone('p0.125', 2100, 1050, 0.065, 0.38); tone('triangle', 2800, 2200, 0.045, 0.2, 0.025); },
    gravity() { tone('triangle', 880, 220, 0.28, 0.22); tone('sine', 1320, 330, 0.35, 0.14, 0.035); },
    thunder() { noise(0.9, 0.5, 'lowpass', 3000, 80); tone('sawtooth', 90, 40, 0.6, 0.2); },
    laser() { tone('sawtooth', 1800, 1500, 0.5, 0.14); tone('p0.125', 900, 880, 0.5, 0.1); },
    stomp() { tone('triangle', 155, 42, 0.34, 0.56); noise(0.28, 0.54, 'lowpass', 1800, 180); tone('p0.5', 110, 48, 0.14, 0.26); },
    slam() { tone('triangle', 150, 42, 0.32, 0.55); noise(0.28, 0.55, 'lowpass', 2400, 220); tone('square', 420, 120, 0.09, 0.24, 0.005); },
    crumble() { noise(0.4, 0.42, 'lowpass', 2200, 180); tone('triangle', 140, 50, 0.32, 0.3); noise(0.22, 0.26, 'bandpass', 900, 280, 0.09, 1.4); },
    crack() { noise(0.09, 0.3, 'highpass', 1800, 5200, 0, 2); tone('square', 520, 140, 0.1, 0.14); noise(0.28, 0.22, 'lowpass', 1500, 140, 0.05); },
    icecrack() { noise(0.07, 0.26, 'highpass', 3400, 6800, 0, 2); tone('triangle', 2700, 1350, 0.09, 0.15); tone('triangle', 1900, 880, 0.15, 0.12, 0.05); noise(0.22, 0.12, 'bandpass', 2600, 900, 0.07, 1.4); },
    // Seismic Quarry: tremor tell (low rumble), stone shattering, boulder settling, rubble crumbling, a crumbling ledge falling.
    rumble() { tone('triangle', 95, 42, 0.42, 0.55); noise(0.42, 0.62, 'lowpass', 800, 160, 0, 1.2); tone('p0.5', 82, 46, 0.36, 0.28, 0.03); },
    rockhit() { noise(0.14, 0.52, 'bandpass', 1400, 420, 0, 1.5); tone('square', 210, 90, 0.08, 0.28); noise(0.2, 0.34, 'lowpass', 1200, 200, 0.04); },
    settle() { tone('triangle', 135, 44, 0.26, 0.48); noise(0.22, 0.48, 'lowpass', 1500, 180); noise(0.12, 0.3, 'bandpass', 1800, 600, 0.01, 1.5); },
    rubble() { noise(0.32, 0.48, 'lowpass', 1800, 240); noise(0.18, 0.32, 'bandpass', 800, 260, 0.06, 1.4); tone('triangle', 150, 60, 0.2, 0.3); },
    ledgefall() { noise(0.34, 0.46, 'lowpass', 1800, 200); tone('triangle', 120, 46, 0.3, 0.34); noise(0.16, 0.26, 'bandpass', 1100, 340, 0.1, 1.6); },
    melt() { noise(0.5, 0.22, 'highpass', 3000, 6200); noise(0.38, 0.14, 'bandpass', 1500, 3600, 0.06); tone('sine', 1300, 520, 0.14, 0.1, 0.12); },
    steam() { noise(0.5, 0.24, 'highpass', 2400, 5200); noise(0.35, 0.16, 'bandpass', 900, 2600, 0.05); },
    // Sky Turbine: gust warning (rising hiss), gust active (whoosh), spring vent launch, fan spin-up on power.
    gustwarn() { noise(0.45, 0.36, 'bandpass', 700, 4200, 0, 1.6); noise(0.3, 0.22, 'highpass', 2800, 6200, 0.12); },
    gust() { noise(0.7, 0.36, 'bandpass', 2600, 500, 0, 1.4); noise(0.5, 0.2, 'lowpass', 1800, 300, 0.04); },
    bounce() { tone('triangle', 180, 520, 0.12, 0.46); tone('p0.25', 420, 980, 0.1, 0.24, 0.03); noise(0.08, 0.26, 'bandpass', 1500, 3200, 0, 2); },
    fanstart() { for (let i = 0; i < 5; i++)
        tone('p0.25', 140 + i * 70, 200 + i * 90, 0.11, 0.3, i * 0.07); noise(0.5, 0.3, 'bandpass', 500, 2400, 0.05, 1.8); },
    // Jackpot Orbit: roulette wheel rattle (the warning), spin whirr (active; world.ts repeats it every 30 ticks while the wheel pulls) and slow-down
    // (off); a hologram card flipping on, a marquee bulb buzzing on, a pinball bumper's bell over the usual bounce thump. Placeholder voices.
    wheelrattle() { for (let i = 0; i < 7; i++)
        tone('square', 1400 + (i % 3) * 260 + i * 40, 900, 0.025, 0.2, i * 0.05); noise(0.35, 0.22, 'bandpass', 2600, 4200, 0.02, 2.2); },
    wheelspin() { noise(0.34, 0.32, 'bandpass', 500, 1700, 0, 1.4); for (let i = 0; i < 5; i++)
        tone('square', 900 - i * 40, 700, 0.02, 0.18, i * 0.06); tone('triangle', 200, 340, 0.3, 0.22); },
    wheelslow() { for (let i = 0; i < 6; i++)
        tone('square', 700 - i * 60, 500, 0.025, 0.19, i * (0.05 + i * 0.03)); noise(0.5, 0.22, 'bandpass', 1700, 400, 0, 1.5); tone('triangle', 330, 150, 0.5, 0.2); },
    cardflip() { noise(0.07, 0.2, 'highpass', 3000, 6500, 0, 2); tone('p0.25', 880, 1760, 0.08, 0.15, 0.02); tone('triangle', 1320, 1980, 0.09, 0.14, 0.07); },
    bulbbuzz() { tone('sawtooth', 120, 120, 0.09, 0.22); tone('p0.125', 1480, 1480, 0.08, 0.18, 0.01); noise(0.08, 0.18, 'highpass', 4200, 6000, 0, 2); },
    bumperding() { tone('triangle', 180, 520, 0.12, 0.3); noise(0.06, 0.16, 'bandpass', 1500, 3200, 0, 2); tone('triangle', 1760, 1760, 0.3, 0.2, 0.02); tone('sine', 2637, 2637, 0.24, 0.12, 0.03); },
    // Tidal Aqueduct: water entry and exit, the geyser warning hiss (the active roar reuses `steam`), sluice chain rattle, raft creak,
    // and a water jet freezing solid (`melt` is reused when it thaws).
    splash() { noise(0.26, 0.38, 'lowpass', 3200, 500, 0, 0.9); noise(0.12, 0.18, 'highpass', 2800, 6200, 0.03); tone('sine', 420, 190, 0.16, 0.14); },
    splashout() { noise(0.2, 0.45, 'bandpass', 1500, 3800, 0, 1.2); tone('sine', 300, 620, 0.1, 0.2); },
    geyserhiss() { noise(0.5, 0.22, 'highpass', 2200, 6400, 0, 0.8); noise(0.4, 0.15, 'lowpass', 600, 180, 0.04); },
    chain() { for (let i = 0; i < 5; i++) {
        tone('square', 1500 + (i % 2) * 380, 900, 0.04, 0.24, i * 0.07);
        noise(0.03, 0.34, 'bandpass', 3200, 1800, i * 0.07, 1.8);
    } },
    creak() { tone('sawtooth', 150, 118, 0.22, 0.24); tone('p0.125', 410, 330, 0.18, 0.2, 0.04); noise(0.12, 0.24, 'bandpass', 900, 500, 0.02, 2.2); },
    jetfreeze() { noise(0.2, 0.2, 'highpass', 3600, 7200, 0, 2); [3136, 2637, 2093].forEach((f, i) => tone('triangle', f, f * 0.8, 0.14, 0.12, i * 0.04)); noise(0.3, 0.1, 'bandpass', 2400, 900, 0.1, 1.6); },
    // One: saber swing, heavy swing (combo finisher and charged slash) and the second jump.
    saber() { noise(0.11, 0.34, 'bandpass', 2200, 6200, 0, 1.8); tone('p0.25', 980, 420, 0.09, 0.2); tone('sawtooth', 240, 520, 0.08, 0.12); },
    saberheavy() { noise(0.2, 0.42, 'bandpass', 1400, 5600, 0, 1.4); tone('sawtooth', 720, 160, 0.2, 0.22); tone('triangle', 210, 70, 0.18, 0.3, 0.02); },
    airjump() { tone('p0.25', 480, 1320, 0.12, 0.28); noise(0.08, 0.2, 'highpass', 2600, 5200); },
    slash() { noise(0.15, 0.3, 'highpass', 1500, 6000, 0, 2); },
    warpin() { tone('p0.25', 1800, 250, 0.25, 0.2); },
    warpout() { tone('p0.25', 250, 2000, 0.35, 0.24); },
    bosshp() { tone('p0.5', 1100, 1100, 0.025, 0.2); },
    weapon() { tone('p0.5', 600, 1200, 0.08, 0.22); },
    start() { [392, 523, 659, 784].forEach((f, i) => tone('p0.25', f, f, 0.12, 0.24, i * 0.06)); },
};
// Positional cues: a world source (a machine, a hazard, an enemy attack) passes its box or pixel rect and fades with its distance
// from Giga: full volume within SFX_NEAR px of her centre, falling linearly in decibels to SFX_FLOOR at SFX_FAR px and beyond, so the
// sources around her stand out over a screen of machines. Same-cue positional requests within one frame merge into one voice at the
// loudest of their volumes. Cues without a source (Giga, UI, player-caused impacts) play at full volume immediately.
const SFX_NEAR = 56, SFX_FAR = 240, SFX_FLOOR = 0.12;
let sfxScale = 1; // applied by tone()/noise() to effect voices while a positional cue is synthesized
const sfxPending = new Map();
function sfxDistanceGain(at) {
    if (!G.player)
        return 1;
    const [x, y, w, h] = Array.isArray(at) ? at : [at.x, at.y, at.w, at.h];
    const d = Math.min(...standing().map(P => {
        const px = cx(P), py = cy(P);
        return Math.hypot(Math.max(x - px, 0, px - (x + w)), Math.max(y - py, 0, py - (y + h)));
    }));
    return Math.pow(SFX_FLOOR, clamp((d - SFX_NEAR) / (SFX_FAR - SFX_NEAR), 0, 1));
}
function flushPositionalSFX() {
    for (const [n, gain] of sfxPending) {
        sfxScale = gain;
        try {
            SFX_DEFS[n]();
        }
        finally {
            sfxScale = 1;
        }
    }
    sfxPending.clear();
}
function SFX(n, at) {
    if (!AudioSys.ac || !SFX_DEFS[n])
        return;
    if (!at) {
        SFX_DEFS[n]();
        return;
    }
    if (!sfxPending.size)
        queueMicrotask(flushPositionalSFX);
    sfxPending.set(n, Math.max(sfxPending.get(n) || 0, sfxDistanceGain(at)));
}
// charge hum (continuous)
const Charge = {
    nodes: null,
    start() {
        const ac = AudioSys.ac;
        if (!ac || this.nodes)
            return;
        const t = ac.currentTime;
        const o = mkOsc('p0.25'), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
        o.frequency.setValueAtTime(180, t);
        o.frequency.exponentialRampToValueAtTime(900, t + 1.1);
        lfo.frequency.value = 18;
        lg.gain.value = 0;
        lg.gain.setValueAtTime(0, t + 1.0);
        lg.gain.linearRampToValueAtTime(120, t + 1.2);
        lfo.connect(lg).connect(o.frequency);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.085, t + 0.3);
        o.connect(g).connect(AudioSys.sfxBus);
        o.start(t);
        lfo.start(t);
        this.nodes = { o, g, lfo };
    },
    stop() {
        if (!this.nodes)
            return;
        const ac = AudioSys.ac, t = ac.currentTime, n = this.nodes;
        n.g.gain.cancelScheduledValues(t);
        n.g.gain.setValueAtTime(n.g.gain.value, t);
        n.g.gain.linearRampToValueAtTime(0, t + 0.03);
        n.o.stop(t + 0.05);
        n.lfo.stop(t + 0.05);
        this.nodes = null;
    },
};
// ---------- Music: compact song notation ----------
// chords: one per bar (16 steps). lead: bars split by '|', tokens note[:steps] (default 2), 'r' = rest.
// bass: 16-char rhythm per bar: r=root o=octave f=fifth t=third '-'=hold '.'=rest
// drums: 16-char per bar: k=kick s=snare h=hat x=kick+hat S=kick+snare c=crash o=open hat t=high tom l=low tom
// bass, drums and arpPat may hold several '|'-separated bars that cycle like lead bars.
// arpPat digits pick chord tones: 0 root 1 third 2 fifth 3 octave 4 octave+third 5 octave+fifth 6 two octaves.
const NOTE_IDX = { c: 0, 'c#': 1, d: 2, 'd#': 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, a: 9, 'a#': 10, b: 11 };
const midiOf = (n) => { const m = /^([a-g]#?)(\d)$/.exec(n); return m ? NOTE_IDX[m[1]] + 12 * (+m[2] + 1) : null; };
const freqOf = (m) => 440 * Math.pow(2, (m - 69) / 12);
function parseChord(s) {
    const m = /^([A-G]#?)(m|5|dim)?/.exec(s);
    const root = NOTE_IDX[m[1].toLowerCase()];
    const q = m[2] || '';
    const third = q === 'm' || q === 'dim' ? 3 : q === '5' ? 7 : 4;
    const fifth = q === 'dim' ? 6 : 7;
    return { root, third, fifth };
}
const SONGS = {
    title: { bpm: 118, chords: 'Em C D B Em C D B', bass: 'r-o-r-o-r-o-r-o-', drums: 'k...s...k.k.s...', arp: 1,
        lead: 'b4:4 e5:4 g5:4 b5:4|c6:6 b5:2 g5:4 e5:4|d5:4 f#5:4 a5:4 d6:4|d#6:8 b5:4 f#5:4|e6:6 d6:2 b5:4 g5:4|a5:4 g5:2 e5:2 c5:4 e5:4|f#5:4 a5:4 d6:4 c6:4|b5:16' },
    select: { bpm: 132, chords: 'Am F C G', bass: 'r.ror.ror.ror.ro', drums: 'k.h.s.h.k.h.s.hh', arp: 1,
        lead: 'e5 a5 c6 b5 a5:4 e5:4|f5 a5 c6 a5 f5:4 c5:4|g5 c6 e6 d6 c6:4 g5:4|b5:4 d6:4 g5:8' },
    intro: { bpm: 150, chords: 'Em C G D Em C D B', bass: 'r.ror.ror.ror.ro', drums: 'k.h.s.h.k.k.s.h.', arp: 1,
        lead: 'e5 r:1 e5:1 g5 b5 a5 g5 f#5 g5|e5:4 c5 e5 g5:6 e5|d5 r:1 d5:1 g5 b5 d6:4 b5:4|a5:6 f#5 d5:4 a4:4|e5 r:1 e5:1 g5 b5 e6:4 d6 b5|c6:4 b5 a5 g5:4 e5:4|f#5 g5 a5:4 d6:4 c6 a5|b5:8 d#5:4 f#5:4' },
    fire: { bpm: 160, chords: 'Dm A# C A Dm A# C A', bass: 'r.rrr.ror.rrr.ro', drums: 'k.hks.hkk.hks.hs', arp: 0,
        lead: 'd5 f5 a5 d5 c6:3 a5:3 f5|a#5:4 a5 g5 f5:4 d5:4|e5 g5 c6 e5 d6:3 c6:3 g5|c#6:6 a5 e5:4 c#5:4|d6 r d6 c6 a5 f5 a5:4|a#5 r a#5 a5 f5 d5 f5:4|g5 a5 a#5 c6 e6:4 g6:4|a6:8 e6:4 c#6:4' },
    ice: { bpm: 140, chords: 'F#m D A E F#m D A E', bass: 'r-f-o-f-r-f-o-f-', drums: 'k...s..hk.k.s...', arp: 1,
        lead: 'f#5:4 c#6:4 a5 g#5 f#5:4|d5:4 f#5:4 a5:6 f#5|e5:4 a5:4 c#6:4 b5 a5|g#5:8 e5:4 b4:4|f#5 a5 c#6 f#6 e6:4 c#6:4|d6:4 c#6 b5 a5:4 f#5:4|e5 a5 c#6 e6 d6:4 c#6:4|b5:12 g#5:4' },
    elec: { bpm: 156, chords: 'Cm G# A# G Cm G# A# G', bass: 'r.rrr.rrr.rrr.or', drums: 'x.h.s.hxk.hxs.hh', arp: 1,
        lead: 'c5:1 c5:1 r d#5 g5 c6 a#5 g5:4|g#5:4 g5 d#5 c5:4 d#5:4|a#4:1 a#4:1 r d5 f5 a#5 a5 f5:4|g5:6 b4 d5:4 f5:4|c6 c6 a#5 c6 d#6:4 d6 c6|c6 a#5 g#5 g5 d#5:4 c5:4|d5 d#5 f5 g5 a#5:4 d6:4|b5:4 d6:4 g6:8' },
    final: { bpm: 148, chords: 'Bm G A F# Bm G A F#', bass: 'r.ror.ror.ror.ro', drums: 'k.h.s.hkk.h.s.hs', arp: 1,
        lead: 'b4 d5 f#5 b5:4 a5 f#5 d5|g5:4 f#5 e5 d5:4 b4:4|c#5 e5 a5 c#6:4 b5 a5 e5|f#5:8 a#5:4 c#6:4|b5 r:1 b5:1 a5 b5 d6:4 c#6 b5|b5:4 a5 g5 f#5:4 d5:4|e5 f#5 g5 a5 c#6:4 e6:4|f#6:8 c#6:4 a#5:4' },
    boss: { bpm: 172, chords: 'Am F G E', bass: 'rrrrrrrrrrrrrrro', drums: 'k.hks.hkk.hks.ss', arp: 1,
        lead: 'a4:1 a4:1 c5:1 a4:1 e5 a4:1 d#5:1 e5 g5 e5 d5|f5 e5 c5 a4 c5:4 f5:4|g5 f5 d5 b4 d5:4 g5:4|g#5:4 b5:4 e6:4 d6 b5' },
    finalboss: { bpm: 178, chords: 'Em C Am B', bass: 'r.rrr.ror.rrr.ro', drums: 'x.hxs.hxx.hxs.ss', arp: 1,
        lead: 'e5:1 e5:1 b5 e5:1 e5:1 c6 e5:1 e5:1 b5 a5 g5|e5 g5 c6 e6:4 d6 c6 g5|a5 c6 e6 a6:4 g6 e6 c6|d#6:4 f#6:4 b6:4 a6 f#6' },
    ending: { bpm: 112, chords: 'C G Am F C G F C', bass: 'r---f---o---f---', drums: 'k...s...k...s...', arp: 1,
        lead: 'e5:4 g5:4 c6:6 b5|b5:4 a5 g5 d5:8|c5:4 e5:4 a5:6 g5|f5:4 e5 d5 c5:8|e5:4 g5:4 c6:4 e6:4|d6:4 b5:4 g5:8|a5:4 c6:4 f6:4 e6 d6|c6:16' },
    clear: { bpm: 150, chords: 'C G C', bass: 'r.r.o.o.r.r.o.o.', drums: 'k.k.s.k.k.k.s.s.', arp: 0, loop: false,
        lead: 'c5 e5 g5 c6 e6:4 g6:4|f6 e6 d6 b5 d6:4 g6:4|c7:12 r:4' },
    weapon: { bpm: 140, chords: 'A D E A', bass: 'r.ror.ror.ror.ro', drums: 'k.h.s.h.k.h.s.h.', arp: 1,
        lead: 'e5 a5 c#6 e6:6 c#6:4|d6 f#6 a6:4 f#6:4 d6:4|e6 g#6 b6:4 g#6 e6 b5:4|a6:12 r:4' },
    gameover: { bpm: 100, chords: 'Am F E', bass: 'r-------r-------', drums: '', arp: 0, loop: false,
        lead: 'e5:4 c5:4 a4:8|f5:4 d5:4 a4:8|g#4:8 e4:8' },
};
const barOf = (pat, b) => { const bars = pat.split('|'); return bars[b % bars.length]; };
const ARP_TONES = (c) => [0, c.third, c.fifth, 12, 12 + c.third, 12 + c.fifth, 24];
function compileMelody(src, bars) {
    const out = new Array(bars * 16).fill(null);
    for (let b = 0; b < bars; b++) {
        const toks = barOf(src, b).trim().split(/\s+/);
        let st = 0;
        for (const tk of toks) {
            if (!tk || st >= 16)
                continue;
            const [n, d] = tk.split(':');
            const dur = Math.min(d ? +d : 2, 16 - st);
            if (n !== 'r')
                out[b * 16 + st] = { m: midiOf(n), d: dur };
            st += dur;
        }
    }
    return out;
}
function compileSong(s) {
    const chords = s.chords.split(/\s+/).map(parseChord);
    const bars = chords.length, len = bars * 16;
    const lead = compileMelody(s.lead, bars), counter = s.counter ? compileMelody(s.counter, bars) : new Array(len).fill(null);
    const bass = new Array(len).fill(null), arp = new Array(len).fill(null), drums = new Array(len).fill(null);
    for (let b = 0; b < bars; b++) {
        const c = chords[b], base = 36 + c.root; // C2 base
        const pat = barOf(s.bass, b);
        for (let i = 0; i < 16; i++) {
            const ch = pat[i];
            if (ch === '-' || ch === '.')
                continue;
            let m = base + (ch === 'o' ? 12 : ch === 'f' ? c.fifth : ch === 't' ? c.third : 0);
            let d = 1;
            while (i + d < 16 && pat[i + d] === '-')
                d++;
            bass[b * 16 + i] = { m, d };
        }
        if (s.arpPat) {
            const tones = ARP_TONES(c), ap = barOf(s.arpPat, b);
            for (let i = 0; i < 16; i++)
                if (ap[i] >= '0' && ap[i] <= '6')
                    arp[b * 16 + i] = { m: 60 + c.root + tones[+ap[i]], d: 1 };
        }
        else if (s.arp) {
            const tones = [0, c.third, c.fifth, 12];
            for (let i = 0; i < 16; i++)
                arp[b * 16 + i] = { m: 60 + c.root + tones[i % 4], d: 1 };
        }
        if (s.drums) {
            // single-pattern songs get an automatic last-bar fill; multi-bar patterns write their own
            const fill = b === bars - 1 && !s.drums.includes('|') ? 'k.s.s.ssk.s.ssss' : null;
            const pat = fill && bars > 3 && s.drums.includes('s') ? fill : barOf(s.drums, b);
            for (let i = 0; i < 16; i++)
                if (pat[i] && pat[i] !== '.')
                    drums[b * 16 + i] = pat[i];
            if (b === 0)
                drums[0] = 'c';
        }
    }
    return { len, lead, bass, arp, counter, drums, step: 60 / s.bpm / 4, loop: s.loop !== false,
        leadWave: s.leadWave || 'p0.25', counterWave: s.counterWave || 'triangle', swing: s.swing || 0 };
}
const Music = {
    name: null, song: null, pos: 0, next: 0, timer: null, bus: null, pending: null,
    play(name) {
        if (!AudioSys.ac) {
            this.pending = name;
            return;
        }
        if (this.name === name)
            return;
        this.stop();
        const def = SONGS[name];
        if (!def)
            return;
        if (!def._c)
            def._c = compileSong(def);
        this.song = def._c;
        this.name = name;
        this.pos = 0;
        const ac = AudioSys.ac;
        this.bus = ac.createGain();
        this.bus.gain.value = 1;
        this.bus.connect(AudioSys.musicBus);
        this.bassLp = ac.createBiquadFilter();
        this.bassLp.type = 'lowpass';
        this.bassLp.frequency.value = 900;
        this.bassLp.connect(this.bus);
        this.next = ac.currentTime + 0.06;
        this.timer = setInterval(() => this.tick(), 25);
        this.tick();
    },
    stop() {
        this.pending = null;
        if (this.timer)
            clearInterval(this.timer);
        this.timer = null;
        if (this.bus) {
            const t = AudioSys.ac.currentTime, b = this.bus;
            b.gain.setValueAtTime(b.gain.value, t);
            b.gain.linearRampToValueAtTime(0, t + 0.08);
            setTimeout(() => b.disconnect(), 200);
        }
        this.bus = null;
        this.name = null;
        this.song = null;
    },
    note(type, m, t, dur, vol, dest, vib) {
        const ac = AudioSys.ac, o = mkOsc(type), g = ac.createGain();
        const f = freqOf(m);
        o.frequency.setValueAtTime(f, t);
        if (vib && dur > 0.25) {
            const l = ac.createOscillator(), lg = ac.createGain();
            l.frequency.value = 5.5;
            lg.gain.setValueAtTime(0, t);
            lg.gain.linearRampToValueAtTime(f * 0.012, t + dur);
            l.connect(lg).connect(o.frequency);
            l.start(t);
            l.stop(t + dur + 0.05);
        }
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.006);
        g.gain.exponentialRampToValueAtTime(vol * 0.6, t + Math.min(0.15, dur));
        g.gain.setValueAtTime(vol * 0.6, t + Math.max(0.01, dur - 0.03));
        g.gain.linearRampToValueAtTime(0.0001, t + dur);
        o.connect(g).connect(dest);
        o.start(t);
        o.stop(t + dur + 0.02);
    },
    drum(ch, t) {
        const ac = AudioSys.ac, bus = this.bus;
        const hit = (type, f0, f1, dur, vol) => {
            const o = ac.createOscillator(), g = ac.createGain();
            o.type = type;
            o.frequency.setValueAtTime(f0, t);
            o.frequency.exponentialRampToValueAtTime(f1, t + dur);
            g.gain.setValueAtTime(vol, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            o.connect(g).connect(bus);
            o.start(t);
            o.stop(t + dur + 0.02);
        };
        const nz = (ft, f, dur, vol) => {
            const s = ac.createBufferSource();
            s.buffer = AudioSys.noiseBuf;
            const fl = ac.createBiquadFilter();
            fl.type = ft;
            fl.frequency.value = f;
            const g = ac.createGain();
            g.gain.setValueAtTime(vol, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            s.connect(fl).connect(g).connect(bus);
            s.start(t, Math.random() * 0.5);
            s.stop(t + dur + 0.02);
        };
        if (ch === 'k' || ch === 'x' || ch === 'S')
            hit('sine', 160, 40, 0.14, 0.7);
        if (ch === 'h' || ch === 'x')
            nz('highpass', 7000, 0.035, 0.12);
        if (ch === 's' || ch === 'S') {
            nz('bandpass', 1800, 0.14, 0.35);
            hit('triangle', 220, 120, 0.08, 0.3);
        }
        if (ch === 'c')
            nz('highpass', 4000, 0.6, 0.18);
        if (ch === 'o')
            nz('highpass', 6000, 0.16, 0.1);
        if (ch === 't') {
            hit('triangle', 300, 140, 0.16, 0.45);
            nz('bandpass', 900, 0.06, 0.12);
        }
        if (ch === 'l') {
            hit('triangle', 170, 70, 0.22, 0.55);
            nz('bandpass', 500, 0.07, 0.12);
        }
    },
    // Schedules every voice of one sixteenth step; swing delays the off-beat sixteenths.
    playStep(s, i, st0) {
        const st = s.step, t = st0 + (i % 2 ? s.swing * st : 0);
        const L = s.lead[i];
        if (L)
            this.note(s.leadWave, L.m, t, L.d * st * 0.95, s.leadWave === 'p0.5' ? 0.12 : 0.15, this.bus, true);
        const C = s.counter[i];
        if (C)
            this.note(s.counterWave, C.m, t, C.d * st * 0.92, s.counterWave === 'triangle' ? 0.17 : 0.065, this.bus);
        const B = s.bass[i];
        if (B)
            this.note('p0.5', B.m, t, B.d * st * 0.9, 0.2, this.bassLp);
        const A = s.arp[i];
        if (A)
            this.note('p0.125', A.m, t, st * 0.8, 0.035, this.bus);
        const D = s.drums[i];
        if (D)
            this.drum(D, t);
    },
    tick() {
        const ac = AudioSys.ac, s = this.song;
        if (!s)
            return;
        while (this.next < ac.currentTime + 0.12) {
            this.playStep(s, this.pos, this.next);
            this.next += s.step;
            this.pos++;
            if (this.pos >= s.len) {
                if (s.loop)
                    this.pos = 0;
                else {
                    const b = this.bus;
                    this.song = null;
                    clearInterval(this.timer);
                    this.timer = null;
                    this.name = null;
                    setTimeout(() => b && b.disconnect(), 3000);
                    this.bus = null;
                    return;
                }
            }
        }
    },
};
