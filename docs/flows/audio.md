# Audio flow

This page records when [`game.js`](../../src/game.ts) requests tracks and how those requests reach the sequencer in [`audio.js`](../../src/audio.ts). The audio graph, notation, effects and limitations are documented in [audio architecture](../architecture/audio.md).

## Readiness

1. Boot enters title with audio uninitialized. The title update waits until it has run for more than ten ticks and `anyKeyHit` is true. Keyboard, mouse-down, or gamepad button input can set that flag.
2. It calls `AudioSys.init()`, sets `G.audioReady` true, requests `title`, plays `start`, and resets the title timer. If Web Audio is unsupported, these requests remain silent; the readiness flag prevents another title initialization attempt. The new-context branch does not explicitly resume a suspended context; only a later init call with an existing context requests resume, without awaiting completion.
3. `Music.play` before an audio context exists replaces `Music.pending`; successful init consumes that one name. Subsequent title selection and game inputs use `SFX` directly, which silently drops sound when there is no context.

## Track transitions

| Trigger in `game.js` | Track action |
| --- | --- |
| Enter title after initialization / return to title | `title` |
| Enter stage selection | `select` |
| Choose stage / enter stage intro (boss reveal) | `stageintro` one-shot |
| Spawn player into loaded stage | The stage definition's `music`: intro→`intro`; master and fortress song keys follow their stage IDs, including the seven expansion arrangements in `music.js` |
| Boss door reaches boss phase | `boss`, or `finalboss` in the final stage |
| Boss defeat starts clear/victory sequence at `G.vt === 60` | `clear` one-shot |
| Finish intro stage | `select` through `goSelect()` |
| Finish elemental boss stage | `weapon` while weapon reward screen is shown |
| Finish final stage | `ending` |
| Lives exhausted | `gameover` one-shot |
| Boss base defeat/death cleanup; player death | `Music.stop()` |

`Music.play` avoids restarting the currently named track. A different track fades the old per-track bus and begins the new sequencer immediately; the old bus remains connected briefly for its fade. Entering the stage intro replaces prior music with the one-shot `stageintro` fanfare, and `spawnPlayer` later starts the level's track. Boss defeat paths stop music before the clear timer later starts the one-shot. The `stageintro`, `clear`, and `gameover` tracks clear their active name when their notation ends; the game state does not wait for audio completion.

## Pause, configuration, mute, and gameplay effects

Pause is entered from active play/boss with a pause SFX and `Charge.stop()`. Resume or weapon-select return resumes the same state flow without calling `Music.play`, so the song scheduler and position continue to advance while paused. Exiting pause to stage select changes to the selection track. Config is reachable from title and pause; entering and leaving it does not issue an audio transition. The mute binding is processed in `tick()` before screen update and changes master gain only, including a flag honored when the graph is first created; it does not stop timers, cancel voices, or persist across reloads.

`SFX` requests come from simulation/update and collision handling: player movement, charge/release, weapons, damage/death; enemy/boss hits, attacks and defeats; pickups/checkpoints; doors and UI navigation. Machine and enemy-attack cues name their world source, so they fade with distance from Giga and same-cue requests within one frame play once ([audio architecture](../architecture/audio.md#initialization-and-output-graph)). Actor/world/weather/HUD rendering does not request audio. `updateWeaponGet()` requests the demonstration sound once at each demo trigger; `drawWeaponGet()` only renders the current preview. Music scheduler callbacks are independent of both game ticks and canvas draws, so pause and render-rate changes do not pause the score. Web Audio scheduling remains subject to browser autoplay/suspension policy and device support.

