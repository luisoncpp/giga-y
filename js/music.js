'use strict';
// Canonical traversal arrangements; note spelling uses compiler-supported sharps.
// songBars(['a', 'b', 3], ...) repeats each group's patterns the given number of times and joins the bars with '|'.
const songBars = (...groups) => groups.map(g => {
    const pats = g.slice(0, -1), n = g[g.length - 1];
    return Array.from({ length: n }, () => pats.join('|')).join('|');
}).join('|');
Object.assign(SONGS, {
    // Sky Turbine: bright G major, soaring A section then a lifted B section with a two-octave arpeggio.
    wind: { bpm: 156, chords: 'G D Em C G D C D Em C G D Em C A D', arp: 1,
        bass: songBars(['r.r.o.r.r.r.o.r.', 'r.r.o.r.r.f.o.f.', 4], ['r.ro.ro.r.ro.rof', 8]),
        drums: songBars(['k.h.s.hkk.h.s.h.', 'k.h.s.hkk.hks.ho', 3], ['k.h.s.hkk.h.s.h.', 'k.h.s.h.s.sstsll', 1], ['k.hhs.hok.hhs.ho', 'x.hhs.hox.hks.hh', 3], ['k.hhs.hok.hhs.ho', 'k.s.s.sst.t.l.ll', 1]),
        arpPat: songBars(['0.2.3.5.4.3.2.1.', 8], ['0123454301234543', 8]),
        lead: 'd5 g5 a5 b5:4 a5 g5 a5|f#5:6 e5 d5:4 a4:4|b4 e5 g5 b5:4 a5 g5 f#5|g5:6 e5 c5:4 r d5|d5 g5 a5 b5:4 d6 c6 b5|a5:6 f#5 d5:4 f#5 a5|g5 e5 g5 c6:4 b5 a5 g5|a5:8 d5 e5 f#5 a5|' +
            'b5:6 g5 e6:6 d6|c6:4 b5 a5 g5:4 e5:4|d6:6 b5 g6:6 f#6|e6 d6 a5:4 f#5:4 a5:4|b5 e6 g6 e6 b5 e6 g6 b6|g6:4 e6 c6 e6:4 g6:4|c#6:4 e6 a6 g6:4 e6:4|f#6:8 e6 d6 c6 a5',
        counter: 'b4:8 d5:8|a4:8 f#4:8|g4:8 b4:8|e4:8 g4:8|b4:8 d5:8|d5:8 a4:8|e5:8 c5:8|f#4:8 a4:8|' +
            'g4:8 e4:8|e4:8 g4:8|b4:8 d5:8|a4:8 f#4:8|e5:4 g5:4 b5:4 g5:4|e5:4 g5:4 c6:4 g5:4|e5:4 a5:4 c#6:4 a5:4|d5:4 f#5:4 a5:4 c6:4' },
    // Seismic Quarry: D minor galloping riff over a doubled low counter, then a heroic Gm/Bb B section with tom grooves.
    earth: { bpm: 144, chords: 'Dm Dm A# C Dm Dm A# A Gm A# F C Gm A# A A', arp: 0, leadWave: 'p0.25', counterWave: 'p0.5',
        bass: songBars(['r.rrr.rrr.rro.f.', 'r.rrr.rrr.rrf.o.', 4], ['r..rr..rr..rr.of', 8]),
        drums: songBars(['k.hks.hkk.hks.hh', 'k.hks.hkk.kks.tl', 3], ['k.hks.hkk.hks.hh', 'k.s.k.s.ttllttll', 1], ['k.l.s.lkk.l.s.tl', 'k.l.s.lkk.lks.oo', 3], ['k.l.s.lkk.l.s.tl', 's.s.s.ssttttllll', 1]),
        arpPat: songBars(['................', 8], ['0.2.3.2.0.2.3.2.', 8]),
        lead: 'd5:3 d5:3 f5 e5 d5 a4:4|c5 d5 r f5 g5 a5:6|a#5:3 c6:3 d6 a#5:4 f5:4|g5:3 e5:3 c5 e5 g5 c6:4|d6:3 d6:3 c6 a5 f5 a5:4|g5 f5 e5 f5 d5:8|f5:3 a#5:3 d6 c6 a#5 f5:4|e5 a5 c#6:4 e6:4 c#6 a5|' +
            'g5:6 a#5 d6:8|f6:4 d6 a#5 f5:4 a#5:4|a5:6 c6 f6:4 e6 c6|g5:6 e5 c5:4 e5:4|d6 d6 r d6 a#5 g5 a#5:4|f6 f6 r f6 d6 a#5 d6:4|e6:6 c#6 a5:4 c#6:4|e6 f6 e6 d6 c#6:4 a5:4',
        counter: 'd4:3 d4:3 r d4 r a4:4|d4:3 d4:3 r d4 r f4:4|a#3:3 a#3:3 r a#3 r f4:4|c4:3 c4:3 r c4 r g4:4|d4:3 d4:3 r d4 r a4:4|d4:3 d4:3 r d4 r f4:4|a#3:3 a#3:3 r a#3 r f4:4|a3:3 a3:3 r a3 r e4:4|' +
            'a#4:8 d5:8|d5:8 f5:8|c5:8 a4:8|e4:8 g4:8|g4 a#4 d5 g5 d5 a#4 g4:4|a#4 d5 f5 a#5 f5 d5 a#4:4|a4 c#5 e5 a5 e5 c#5 a4:4|e5:4 c#5:4 a4:4 e4:4' },
    // Tidal Aqueduct: swung A minor groove, rippling arpeggio, square lead answered by a triangle counter-line.
    water: { bpm: 136, chords: 'Am F C G Am F Dm E F G Em Am Dm Em F E', arp: 1, swing: 0.18, leadWave: 'p0.5',
        bass: songBars(['r..o..r.f..o..r.', 8], ['r-----o-f-----o-', 8]),
        drums: songBars(['k..hs.h.k.khs.ho', 'k..hs.h.k.khs.oh', 3], ['k..hs.h.k.khs.ho', 'k.h.s.hkt.t.l.ll', 1], ['k.h.h.h.s.h.h.ho', 'k.h.h.hks.h.h.oo', 3], ['k.h.h.h.s.h.h.ho', 'k.s.s.sst.tll.ll', 1]),
        arpPat: '0123543201235432',
        lead: 'e5:6 a5 b5 c6 b5 a5|c6:6 a5 f5:4 a5:4|g5:6 e5 c5 d5 e5 g5|d5:8 b4 d5 g5:4|e6:6 c6 a5 b5 c6 e6|f6:4 e6 c6 a5:4 c6:4|d6:4 a5 f5 d6 e6 f6:4|e6:8 g#5 b5 d6:4|' +
            'a5:4 c6:4 f6:6 e6|d6:4 b5:4 g5:6 a5|b5:4 g5 e5 b5 c6 d6:4|c6:8 a5:4 e5:4|f5 a5 d6 a5 f6:4 e6 d6|g5 b5 e6 b5 g6:4 f#6 e6|a6:6 g6 f6 e6 c6:4|b5:4 g#5:4 e5 g#5 b5 d6',
        counter: 'r:8 a4 c5 e5:4|r:8 c5 a4 f4:4|r:8 e4 g4 c5:4|r:8 g4 b4 d5:4|r:8 e5 c5 a4:4|r:8 a4 c5 f5:4|r:8 f4 a4 d5:4|r:8 b4 d5 e5:4|' +
            'f4:8 a4:8|g4:8 b4:8|e4:8 g4:8|a4:8 c5:8|d5:4 f5:4 a5:4 f5:4|e5:4 g5:4 b5:4 g5:4|f5:4 a5:4 c6:4 a5:4|g#5:4 e5:4 b4:4 g#4:4' },
    nature: { bpm: 150, chords: 'Em C G D Em C Am B', bass: 'r.r.f.r.o.r.f.r.', drums: 'k.h.s.h.k.h.s.hh', arp: 0,
        lead: 'e5 r g5 b5 r b5 g5 e5|c5 r e5 g5 r e5 d5 c5|g5 r b5 d6 r b5 a5 g5|f#5 a5 r d6 a5 r f#5 d5|e6 r d6 b5 r g5 b5 e6|g5 c6 r e6 c6 r b5 g5|a5 c6 e6 c6 a5:4 e5:4|d#5 f#5 b5 f#5 d#5:4 b4:4' },
    // Jackpot Orbit: swung F# minor casino lounge; seventh-coloured lead over triangle "vibes" stabs and a falling chime
    // arpeggio, then a walking-bass B section through a Bm-E-A-D turnaround and a G#dim lift to the jackpot chime.
    gravity: { bpm: 146, chords: 'F#m D A C# F#m D Bm C# Bm E A D G#dim C# F#m C#', arp: 1, swing: 0.22, leadWave: 'p0.125',
        bass: songBars(['r---f---r---f-o-', 'r---f---o---f-t-', 4], ['r---t---f---o---', 'o---f---t---r-f-', 4]),
        drums: songBars(['k..hs.hhk..hs.ho', 'k..hs.hhk.khs.hh', 3], ['k..hs.hhk..hs.ho', 'k..hs.hht.tll.ss', 1], ['x.hhs.hhx.hhs.ho', 'k.hhs.hox.hxs.hh', 3], ['x.hhs.hhx.hhs.ho', 'k.s.k.sst.tll.oo', 1]),
        arpPat: songBars(['6.5.4.3.........', '........6.5.4.3.', 4], ['0235653202356532', 7], ['0123456543210...', 1]),
        lead: 'f#5 a5 c#6:3 e6:3 c#6 a5:4|d6:3 c#6:3 a5 f#5:4 r e5|e5 a5 c#6:3 e6:3 g#6 e6:4|f6:6 d#6 c#6 b5:4 g#5|f#5 a5 c#6:3 e6:3 f#6 e6:4|d6 f#6 a6:3 f#6:3 e6 c#6:4|b5:3 d6:3 f#6 e6 d6 b5:4|c#6:4 g#5 f5 c#5:4 r g#5|' +
            'd6:6 c#6 b5 f#5:4 a5|g#5:3 b5:3 d6 e6:6 d6|c#6:6 e6 a6:6 g#6|f#6:4 e6 d6 a5:4 f#5:4|g#5 b5 d6 f6:4 d6 b5 g#5|c#6 f6 g#6:4 f6 c#6 b5 g#5|a6:3 f#6:3 c#6 a6:3 f#6:3 c#6|f6:4 d#6 c#6 b5 g#5 f5 c#5',
        counter: 'r a4 r:4 e5 r c#5:4|r f#4 r:4 c#5 r a4:4|r c#5 r:4 g#5 r e5:4|r f4 r:4 b4 r g#4:4|r a4 r:4 e5 r c#5:4|r f#4 r:4 c#5 r a4:4|r d5 r:4 a4 r f#4:4|r f4 r:4 b4 r c#5:4|' +
            'd5:8 c#5:8|b4:8 d5:8|c#5:8 e5:8|f#5:8 a5:8|f5:8 d5:8|f5:8 g#5:8|a5:4 c#6:4 a5:4 f#5:4|g#5:4 f5:4 c#5:4 g#4:4' },
    // Vanguard Base: the headquarters theme, a mission-control groove. 125 BPM D minor with a four-on-the-floor kick
    // (S = kick+snare on the backbeat), a syncopated sub bass and seventh-chord colour from the triangle counter.
    // Bars 1-8 are a groove vamp carried by the counter riff with no lead; bars 9-16 bring in a mid-register,
    // off-beat lead over Bb-C-Am-Dm-Gm-C-F-A; bars 17-24 climb Gm-Am-Bb-C to an A7 turnaround back into the vamp.
    // The menus keep the `select` track.
    base: { bpm: 125, chords: 'Dm C Dm C Dm C A# C A# C Am Dm Gm C F A Gm Am A# C Gm Am A# A', arp: 1, leadWave: 'p0.5',
        bass: songBars(['r..r..o.r..r.or.', 8], ['r..r..o.r..rf.o.', 16]),
        drums: songBars(['k.h.S.h.k.h.S.ho', 7], ['k.h.S.h.k.hhS.ss', 1], ['k.hhS.hhk.hhS.ho', 7], ['k.hhS.hhk.tlS.ss', 1], ['k.hhS.hhk.hhS.ho', 'k.hhS.hok.hhS.hh', 3], ['k.hhS.hhk.hhS.ho', 'k.hhS.hhS.S.SSSS', 1]),
        arpPat: songBars(['1.2.1.3..2.1.0..', 8], ['0.2.3.2.4.2.3.2.', 16]),
        lead: 'r:16|r:16|r:16|r:16|r:16|r:16|r:16|r:16|' +
            'r:2 d5:3 f5:3 a5:4 g5 f5|e5:6 r:2 c5:3 d5:3 e5|c5:3 e5:3 g5:6 e5 c5|d5:10 r:2 a4 c5|r:2 d5:3 f5:3 a#5:4 a5 g5|g5:6 r:2 e5:3 f5:3 g5|a5:3 g5:3 f5 e5:4 c5:4|c#5:8 e5:4 g5:4|' +
            'a#4:3 d5:3 f5 r:2 g5:6|e5:3 c5:3 a4 r:2 g5:3 a5:3|f5:6 d5 a5:8|g5:3 e5:3 c5 r:2 d5 e5 g5|a#5:6 a5 g5:4 d5:4|c6:6 a5 e5:4 g5:4|f5:3 a5:3 d6 c6:4 a5:4|e5:4 g5:4 c#6:4 e6 r',
        counter: 'a4:3 c5:3 d5 r:2 c5 a4:4|g4:3 e5:3 d5 r:2 e4 g4:4|a4:3 c5:3 d5 r:2 c5 a4:4|g4:3 e5:3 d5 r:2 e4 g4:4|' +
            'a4:3 c5:3 d5 r:2 c5 a4:4|g4:3 e5:3 d5 r:2 e4 g4:4|f4:3 a4:3 d5 r:2 c5 a4:4|g4:3 c5:3 e5 r:2 d5 e5:4|' +
            'd4:8 a4:8|e4:8 g4:8|e4:8 g4:8|f4:8 c5:8|d4:8 f4:8|e4:8 a#4:8|a4:8 e4:8|c#4:8 g4:8|' +
            'd4:8 f4:8|c4:8 g4:8|d4:8 a4:8|e4:8 g4:8|f4:8 a4:8|e4:8 g4:8|f4:8 a4:8|g4:8 c#5:8' },
    // Stage intro (Robot Master / mission reveal): four-bar one-shot fanfare at 300 BPM (half-bar feel of 150 BPM,
    // 3.20 s total) timed to the 190-tick reveal screen: Em -> C -> D -> E Picardy resolution with brass triangle harmony.
    stageintro: { bpm: 300, chords: 'Em C D E', arp: 1, loop: false,
        bass: 'r--r--r-o---f---|r---f---o---f---|r--r--r-o-o-f-f-|r---o-------....',
        drums: 'k..k..k.S...k.s.|k.h.k.h.S.h.k.so|k..k..k.s.s.tlss|Sc..............',
        arpPat: '0.1.2.3.2.1.2.3.|0.1.2.3.4.3.2.1.|0.1.2.3.4.5.4.5.|012345654321....',
        lead: 'e5:3 g5:3 b5:2 e6:4 d6:2 b5:2|c6:4 g5:2 c6:2 e6:4 d6:2 c6:2|d6:3 a5:3 d6:2 f#6:4 e6:2 f#6:2|g#6:12 r:4',
        counter: 'b4:3 e5:3 g5:2 b5:4 a5:2 g5:2|g5:4 e5:2 g5:2 c6:4 b5:2 g5:2|a5:3 f#5:3 a5:2 d6:4 a5:2 d6:2|e6:12 r:4' },
    fortress1: { bpm: 150, chords: 'Bm G A F# Bm G Em F#', bass: 'r.ror.f.r.ror.f.', drums: 'k.hks.h.k.hks.hs', arp: 1,
        lead: 'b4:4 f#5 b5 a5:4 f#5 d5|g5:4 d5 g5 b5:4 a5 g5|a5:4 e5 a5 c#6:4 b5 a5|a#5:4 f#5:4 c#5:4 f#5:4|b5 d6 f#6 d6 b5:4 a5:4|g5 b5 d6 b5 g5:4 f#5:4|e5 g5 b5 e6 b5:4 g5:4|a#5:4 c#6:4 f#6:4 f#5:4' },
    fortress2: { bpm: 156, chords: 'Bm Em G F# Bm Em A F#', bass: 'r.rr.f.or.rr.f.o', drums: 'x..hs.hkk.h.s.hh', arp: 0,
        lead: 'b5:2 r:1 b5:1 f#5 d5 f#5:4 a5:4|e5:2 r:1 e5:1 g5 b5 e6:4 b5:4|g5:2 r:1 g5:1 b5 d6 g6:4 d6:4|f#5:4 c#6 a#5 f#5:4 c#5:4|d6 f#6 d6 b5 a5:4 f#5:4|g5 b5 e6 d6 b5:4 g5:4|a5:4 c#6 e6 c#6:4 a5:4|a#5 c#6 f#6 e6 c#6:4 a#5:4' },
});
SONGS.final.lead = 'b5:4 f#5:4 d5:4 b4:4|g5 b5 d6 b5 a5:4 g5:4|a5 c#6 e6 c#6 b5:4 a5:4|a#5:4 c#6:4 f#6:4 f#5:4|b5 d6 f#6 b6 f#6:4 d6:4|g6:4 d6 b5 g5:4 d5:4|a5:4 e6:4 c#6:4 a5:4|a#5 c#6 f#6 e6 c#6:4 a#5:4';
const SECOND_PHRASES = {
    intro: 'e6:4 b5 g5 f#5:4 e5:4|g5 c6 e6 c6 b5:4 g5:4|d6:4 a5 f#5 e5:4 d5:4|d#6 f#6 b6 a6 f#6:4 d#6:4',
    fire: 'd6:4 a5 f5 d5:4 c6:4|a#5 d6 f6 d6 a#5:4 a5:4|g5 c6 e6 c6 g5:4 e5:4|c#6:4 a5:4 e5:4 a4:4',
    ice: 'f#6 c#6 a5 f#5 e5:4 c#5:4|d6:4 a5:4 f#5:4 d5:4|e6 c#6 a5 e5 d5:4 c#5:4|g#5:4 b5:4 e6:4 b5:4',
    elec: 'c6:2 r:1 c6:1 g5 d#5 a#5:4 g5:4|g#5 c6 d#6 c6 g#5:4 g5:4|a#5 d6 f6 d6 a#5:4 f5:4|b5:4 g5:4 d5:4 g4:4',
};
for (const [key, phrase] of Object.entries(SECOND_PHRASES))
    SONGS[key].lead = SONGS[key].lead.split('|').slice(0, 4).join('|') + '|' + phrase;
for (const song of Object.values(SONGS)) {
    song.bass = song.bass.padEnd(16, '.');
    if (song.drums)
        song.drums = song.drums.padEnd(16, '.');
}
