# Audio

[`src/audio.ts`](../../src/audio.ts) owns all generated Web Audio: the shared graph, one-shot synth effects, the player's sustained charge voice, and the music compiler/sequencer. [`src/music.ts`](../../src/music.ts) extends the shared song definitions with traversal arrangements before game boot. `game.js`, `player.js`, `enemies.js`, `bosses.js`, and `bosses2.js` call its global `AudioSys`, `Music`, `Charge`, and `SFX` interfaces; these globals depend on `audio.js` loading before actor/game scripts in [`index.html`](../../index.html).

## Initialization and output graph

`AudioSys.init()` creates an `AudioContext` only after title input (`anyKeyHit` from keyboard, mouse, or gamepad) and after the title has been visible for more than ten simulation ticks. `updateTitle()` sets `G.audioReady = true` after the call even if neither `AudioContext` nor `webkitAudioContext` exists. In that unsupported case `AudioSys.ac` remains null: `SFX` and `Charge.start` are silent, while `Music.play` retains only the most recent requested track in `Music.pending`; there is no later retry path because the title gate is marked ready. A newly created context is not explicitly resumed by this branch. If init is called again with an existing suspended context, it requests resume without awaiting the promise and returns without rebuilding nodes; ordinary title startup does not make that second call. These paths rely on browser policy/device behavior and are not established by static source review.

The graph is `musicBus` and `sfxBus` into `master` (initial gain .55, or zero when muted before initialization), then a dynamics compressor (threshold -14 dB, ratio 4) to the destination. Music has gain .42 and SFX gain .5. The music bus also feeds a delay set to .19 s; its low-pass filtered return (2600 Hz) feeds back at .33 and a wet gain of .28 into master. SFX bypasses the echo. `toggleMute()` flips an in-memory flag and sets master gain to 0 or .55; mute has no storage key and is lost on reload. The flag is not consulted by synth helpers: voices continue to be scheduled through the muted master.

Initialization also builds pulse `PeriodicWave`s at duty ratios .125, .25, and .5 and a one-second mono buffer of random noise at the context sample rate. Tone/noise helpers create oscillator or looping buffer-source voices with filter, exponential pitch/filter sweeps and gain decay, routing to the requested bus or SFX bus. `SFX(name)` silently ignores unknown names and all names while `ac` is unavailable.

## Effects and charge voice

`SFX_DEFS` exposes these names (the definitions are in [`audio.js`](../../src/audio.ts)): `shoot`, `shot1`, `shot2` (Buster charge tiers); `jump`, `land`, `dash`, `walljump`, `hurt`, `die`; `explode`, `bigexplode`, `pickup`, `hp`, `oneup`, `door`; `select`, `move`, `pause`, `ting`, `enemyhit`, `bosshit`, `eshot`, `missile`; elemental/action sounds `fire`, `ice`, `spark`, `thunder`, `laser`, `stomp`, `slash`, `warpin`, `warpout`, `bosshp`, `weapon`, and `start`. Definitions layer short pulse/saw/square/triangle/sine tones, filtered noise, or timed note bursts. Additional implemented cues are `gale`, `quake`, `tidal`, `hive`, `gravity`, `upgrade`, `tank`, `gate`, `valve`, `slam` (crusher impact) and `steam` (vent burst); the last two fire from `updateWorldActors()` on state changes of on-screen machines. Tidal Aqueduct adds `splash` and `splashout` (water entry and exit, from `worldSplash`), `geyserhiss` (geyser warning; the active roar reuses `steam`), `chain` (sluice gate warning rattle; the slam reuses `slam`), `creak` (a raft setting off) and `jetfreeze` (a water jet freezing; thawing reuses `melt`). The `water` song lives in `music.ts` with the other traversal tracks. Exact parameterization remains source-owned.

`Charge.start()` is idempotent while its nodes exist. It starts a pulse oscillator whose pitch rises 180→900 Hz over 1.1 s, with gain ramping to .06 over .3 s; after 1 s, an 18 Hz LFO's gain rises to 120 and modulates pitch. It is started by `Player` when charge reaches 16 ticks. `Player.stopCharge()` resets charge state and stops it; stopping ramps gain down over .03 s and stops oscillator/LFO after .05 s. Gameplay also stops it on pause, stage spawn, stage finish, and stage-select exit. There is no `charge` SFX definition (two boss call sites contain a redundant conditional that resolves to `spark`/`warpout`).

## Music data and notation

`gate` combines a short latch noise and rising triangle; `valve` uses a descending pulse/triangle pair. World logic emits them once after an atomic opening or successful controller disable. Repeated contacts with open/disabled records and world drawing emit none. [The world fixture](../../tools/world-visuals.html) provides click-triggered samples; no world art code starts audio.

The new weapon cues are `gale` (airy pulse/noise), `quake` (low metallic impact), `tidal` (rising filtered noise), `hive` (short high pulse) and `gravity` (descending paired tone). Weapon registry sound keys drive one cue per successful cast and one per reward demonstration trigger. Drawing projectile art/impacts schedules no sound. [The weapon inspection page](../../tools/weapon-visuals.html) provides user-click sound samples and the existing master mute path; automated checks verify events rather than perceived sound quality.

Permanent Heart/armor collection emits one rising `upgrade` cue after its atomic ownership/save update. Tank acquisition and successful paused tank transfers emit one paired `tank` cue; failed transfers retain `ting`. These effects run from logical pickup/input events in [inventory.js](../../src/inventory.ts) and [game.js](../../src/game.ts), never from equipment drawing, so repeated renders cannot repeat them. Browser playback/listening is a separate acceptance check from syntax and event verification.

`SONGS` defines all tracks below. Every track loops unless marked one-shot. Chord strings provide one chord per 16-step bar; the track's `bpm` sets each sixteenth-note step to `60 / bpm / 4`. `lead` divides bar patterns with `|`; whitespace tokens are note names optionally followed by `:steps` (default two), and `r[:steps]` consumes a rest. A shorter lead pattern repeats across chord bars; excess tokens are clipped at step 16. Note names are one-digit octave MIDI names. Bass is a 16-character rhythm per bar: `r` root, `o` octave, `f` fifth, `t` third, `-` sustain extension, `.` rest. `arp: 1` adds a four-note root/third/fifth/octave pattern; zero disables it. Drum characters are `k` kick, `s` snare, `h` hat, `x` kick+hat, `c` crash, `o` open hat, `t` high tom, `l` low tom, `.` rest. Bass, drums and the optional `arpPat` may hold several `|`-separated 16-character bars that cycle across chord bars like lead bars (`songBars()` in `music.ts` builds these repeat groups). For tracks with a nonempty drum pattern, on bar one step one the compiler forces a crash; on the final bar of tracks longer than three bars with a single snare pattern, it substitutes a fixed snare fill (multi-bar drum patterns write their own fills).

Optional arrangement fields: `counter` is a second melody in lead notation (default `triangle` timbre, or `counterWave`); `leadWave` replaces the default .25 pulse lead (`p0.5` plays slightly quieter); `arpPat` replaces the fixed arpeggio with per-step chord-tone digits (0 root, 1 third, 2 fifth, 3 octave, 4/5 octave+third/fifth, 6 two octaves, `.` rest); `swing` delays every off-beat sixteenth by that fraction of a step. `Music.playStep()` schedules all voices of one step for both the live sequencer and offline renders.

| Track | BPM | Chords / bars | Arpeggio | Loop |
| --- | ---: | --- | --- | --- |
| `title` | 118 | Em C D B Em C D B / 8 | yes | yes |
| `select` | 132 | Am F C G / 4 | yes | yes |
| `intro` | 150 | Em C G D Em C D B / 8 | yes | yes |
| `fire` | 160 | Dm A# C A Dm A# C A / 8 | no | yes |
| `ice` | 140 | F#m D A E F#m D A E / 8 | yes | yes |
| `elec` | 156 | Cm G# A# G Cm G# A# G / 8 | yes | yes |
| `wind` | 156 | G D Em C G D C D · Em C G D Em C A D / 16 | pattern | yes |
| `earth` | 144 | Dm Dm A# C Dm Dm A# A · Gm A# F C Gm A# A A / 16 | B section | yes |
| `water` | 136 | Am F C G Am F Dm E · F G Em Am Dm Em F E / 16 | pattern | yes |
| `nature` | 150 | Em C G D Em C Am B / 8 | no | yes |
| `gravity` | 146 | F#m D A C# F#m D Bm C# · Bm E A D G#dim C# F#m C# / 16 | pattern | yes |
| `fortress1` | 150 | Bm G A F# Bm G Em F# / 8 | yes | yes |
| `fortress2` | 156 | Bm Em G F# Bm Em A F# / 8 | no | yes |
| `final` | 148 | Bm G A F# Bm G A F# / 8 | yes | yes |
| `boss` | 172 | Am F G E / 4 | yes | yes |
| `finalboss` | 178 | Em C Am B / 4 | yes | yes |
| `ending` | 112 | C G Am F C G F C / 8 | yes | yes |
| `weapon` | 140 | A D E A / 4 | yes | yes |
| `clear` | 150 | C G C / 3 | no | no |
| `gameover` | 100 | Am F E / 3 | no | no |

`music.js` supplies sixteen-bar A/B arrangements for wind (Sky Turbine), earth (Seismic Quarry) and water (Tidal Aqueduct, swung at .18) and gravity (Jackpot Orbit, a casino-lounge arrangement swung at .22 with a thin `p0.125` lead, triangle off-beat stabs, a falling chime arpeggio and a walking-bass B section) with counter-melodies, per-bar bass/drum variations and their own fills; eight-bar nature and fortress1/2 tracks; a command-gallery lead for final, and contrasting second phrases for intro/fire/ice/elec. All current lead and counter bars fill 16 steps, and every bass, drum and arpeggio pattern bar has 16 characters; gameover remains intentionally drumless. Compiler spellings use A# for Bb and F for E#. [The presentation inspector](../../tools/presentation-visuals.html) can render two loops of each new/final arrangement through the actual synth graph, reporting finite/nonzero stereo samples, waveforms and boundary sample delta. It yields between tracks and uses isolated memory saves. These signal checks do not establish perceived loop quality; listening remains a separate check.

`compileSong()` produces step arrays; `Music.play()` caches the result on the song definition (`_c`). It derives chord intervals (major by default, minor, fifth, or diminished), then generates lead, bass, optional arpeggio, and drum step arrays. Lead uses a .25 pulse (or `leadWave`) with vibrato on notes longer than .25 s; the optional counter has no vibrato; bass uses a .5 pulse through a 900 Hz low-pass filter; arpeggio uses a quieter .125 pulse. Drum synthesis layers sine kick sweeps and filtered noise for hats, snares, and crashes. The sequencer schedules 120 ms ahead from a 25 ms interval and starts its first tick immediately, with initial onset at current time + .06 s.

## Playback lifecycle and limits

`Music.play(name)` stores/replaces one pending name until audio initialization, ignores a request for the already active name, otherwise calls `stop()`, compiles/caches the requested known track, builds a per-track gain bus into `musicBus`, and starts the scheduler. Unknown names stop the prior track then return silently. `Music.stop()` clears pending playback and scheduler, ramps the current track bus to zero over .08 s, and disconnects it after .2 s. Already scheduled oscillator/noise notes are not canceled, so the fade applies to the track bus while SFX can continue. At a non-looping track's end, the timer stops and the track name/song are cleared; the bus is disconnected after 3 s to let its last scheduled voices/echo tail end. The scheduler itself is interval-driven rather than tied to render frames or simulation ticks.

Pause changes only game state and stops charge; music sequencing continues. Config entry/return likewise does not stop music. Mute affects both buses at master output, while music and effects continue to be generated. Music changes at screen/phase transitions are ordered by `game.js` and described in [the audio flow](../flows/audio.md). Most SFX come from input/update/collision/state-transition paths. Weapon-get preview sound cadence is emitted from `updateWeaponGet()` alongside its registry-selected demo projectile; `drawWeaponGet()` only renders, so repeated draws cannot replay it. Drawing does not drive the music sequencer.

