'use strict';
// Canonical eight-bar traversal arrangements; note spelling uses compiler-supported sharps.
Object.assign(SONGS, {
    wind: { bpm: 152, chords: 'G Em C D G Em C D', bass: 'r-o-r-f-r-o-r-f-', drums: 'k.h.s.h.k...s.h.', arp: 1,
        lead: 'g5 b5 d6 g6 d6 b5 a5 g5|e5 g5 b5 e6 b5 g5 f#5 e5|c5 e5 g5 c6 g5 e5 d5 c5|d5 f#5 a5 d6:4 a5 f#5:4|g5:4 b5 d6 g6:4 d6 b5|e6:4 d6 b5 g5:4 e5:4|c6 e6 g6 e6 d6 c6 b5 a5|f#5:4 a5:4 d6:4 d5:4' },
    earth: { bpm: 144, chords: 'Dm A A# C Dm A A# A', bass: 'r.rr..f.r.rr..o.', drums: 'k..ks.h.k..ks.hh', arp: 0,
        lead: 'd4:4 r:2 d5 f5 a5:4 d5|c#5:4 e5:2 r:2 a5:4 e5:4|a#4:4 d5:4 f5:4 d5:4|c5:4 g5 e5 r:2 c5:2 g4:4|d5:4 a5 f5 d5:4 f5 a5|a5:4 e5 c#5 a4:4 c#5:4|a#5:4 f5 d5 a#4:4 f5:4|c#5 e5 a5 e5 c#5:4 a4:4' },
    water: { bpm: 142, chords: 'Am F C G Am F Dm E', bass: 'r---f---o---f---', drums: 'k.h.s...k.h.s.h.', arp: 1,
        lead: 'a4 c5 e5 a5 e5 c5 b4 a4|f4 a4 c5 f5 c5 a4 g4 f4|c5 e5 g5 c6 g5 e5 d5 c5|g4 b4 d5 g5 d5 b4 a4 g4|a5 e5 c5 e5 a5:4 b5:4|c6 a5 f5 a5 c6:4 a5:4|d5 f5 a5 d6 a5 f5 e5 d5|g#5:4 e5:4 b4:4 e5:4' },
    nature: { bpm: 150, chords: 'Em C G D Em C Am B', bass: 'r.r.f.r.o.r.f.r.', drums: 'k.h.s.h.k.h.s.hh', arp: 0,
        lead: 'e5 r g5 b5 r b5 g5 e5|c5 r e5 g5 r e5 d5 c5|g5 r b5 d6 r b5 a5 g5|f#5 a5 r d6 a5 r f#5 d5|e6 r d6 b5 r g5 b5 e6|g5 c6 r e6 c6 r b5 g5|a5 c6 e6 c6 a5:4 e5:4|d#5 f#5 b5 f#5 d#5:4 b4:4' },
    gravity: { bpm: 146, chords: 'F#m D A C# F#m D Bm C#', bass: 'r---o-r-f---o-r-', drums: 'k...s.h.k.h.s.hh', arp: 1,
        lead: 'c#6:4 a5:4 f#5:4 c#5:4|a5:4 f#5:4 d5:4 a4:4|e6:4 c#6:4 a5:4 e5:4|g#5:4 e#5:4 c#5:4 g#4:4|f#6 c#6 a5 f#5 e5 c#5 a4 f#4|d6 a5 f#5 d5 c#5 a4 f#4 d4|f#5:4 d5:4 b4:4 f#4:4|g#4 c#5 f5 g#5 c#6:4 g#5:4' },
    fortress1: { bpm: 150, chords: 'Bm G A F# Bm G Em F#', bass: 'r.ror.f.r.ror.f.', drums: 'k.hks.h.k.hks.hs', arp: 1,
        lead: 'b4:4 f#5 b5 a5:4 f#5 d5|g5:4 d5 g5 b5:4 a5 g5|a5:4 e5 a5 c#6:4 b5 a5|a#5:4 f#5:4 c#5:4 f#5:4|b5 d6 f#6 d6 b5:4 a5:4|g5 b5 d6 b5 g5:4 f#5:4|e5 g5 b5 e6 b5:4 g5:4|a#5:4 c#6:4 f#6:4 f#5:4' },
    fortress2: { bpm: 156, chords: 'Bm Em G F# Bm Em A F#', bass: 'r.rr.f.or.rr.f.o', drums: 'x..hs.hkk.h.s.hh', arp: 0,
        lead: 'b5:2 r:1 b5:1 f#5 d5 f#5:4 a5:4|e5:2 r:1 e5:1 g5 b5 e6:4 b5:4|g5:2 r:1 g5:1 b5 d6 g6:4 d6:4|f#5:4 c#6 a#5 f#5:4 c#5:4|d6 f#6 d6 b5 a5:4 f#5:4|g5 b5 e6 d6 b5:4 g5:4|a5:4 c#6 e6 c#6:4 a5:4|a#5 c#6 f#6 e6 c#6:4 a#5:4' },
});
// E# is enharmonic F; the engine's note map supports only natural/sharp spellings.
SONGS.gravity.lead = SONGS.gravity.lead.replaceAll('e#5', 'f5');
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
