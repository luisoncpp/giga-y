# Stage loading, traversal, checkpoints, and boss doors

`src/game.ts` drives this flow using level and collision primitives from [`levels.js`](../../src/levels.ts). Campaign selection and game-over routing are described in [campaign flow](campaign.md); spawn dispatch is in [entity flow](enemies.md), and the fight is in [boss flow](bosses.md).

## Entering and traversing a stage

1. `startStage(id)` calls `loadLevel`, clears the session checkpoint, refills all nine weapon-energy pools to 28, and calls `spawnPlayer(true)`.
2. `spawnPlayer` restores the door to closed collision, clears actors, player/enemy shots, effects, and boss state, resets spawn visibility, then places Giga at the saved checkpoint or map start. It sets horizontal camera position around that spawn, fixes `G.camy` at 0, sets phase `ready`, and starts stage music.
3. `ready` lasts until `G.pt > 80`; then the gameplay phase becomes `play`. Metadata platforms are reconstructed at anchor zero before Giga. `L.playAge` begins advancing once per living normal/hurt traversal tick after arrival finishes; spawn markers are activated while inside the camera view (with an 8 px margin), while metadata gimmicks remain map-wide and marker-backed entities can despawn outside a wider margin.
4. In `play`, the camera follows player center, clamped before the boss shutter. Checkpoint records activate in map order when player center reaches their x coordinate; activation updates the session respawn position.

The map format, character alphabet, collision semantics, platform support, and camera limits are described in [world architecture](../architecture/world.md).

## Boss-door transition

1. A closed door begins entry only during `play`, when Giga is normal, grounded, horizontally touching the door column, and vertically overlapping its run. Player shots are cleared, charge is stopped, horizontal speed is zeroed, Giga becomes frozen, phase changes to `door`, and the door checkpoint is set just before the shutter.
2. `doorUpdate` reduces shutter height by 1.5 px per tick. At zero it marks the door open and clears the corresponding `T_DOOR` entries in the collision array. Giga then enters `auto` and walks right without player control. Giga ignores contact, projectile, and tile-hazard damage throughout the whole `door` phase. Enemy projectiles are removed on contact with the shutter bounds in every shutter state, including open.
3. Camera pans toward the boss-room doorway. After Giga’s x passes the door by 22 px, Giga freezes, the shutter closes, and its collision tiles are restored. Once closed and the camera reaches the room position, non-boss entities are removed; the boss and any segments are constructed at the `B` marker x (or the fallback position), and phase becomes `bossintro`.
4. Boss intro refills boss HP by one every other tick until full, then starts the boss and returns Giga to normal control. Boss defeat advances to victory and eventually the campaign clear flow.

## Death and retry

In [co-op](../architecture/coop.md) a life is lost only when both players are down; a new checkpoint or the boss door brings a downed player back, and either player can open the door.

At death timer 170, the stage loop removes one life. With lives remaining, `spawnPlayer(false)` performs the transient reset described above, resets the world clock, reconstructs metadata platforms at anchor zero, and warps Giga in at the current session checkpoint. Opened gates and disabled gimmicks stay changed in that loaded level. A death after passing the boss door therefore returns Giga to the pre-door checkpoint and closes the shutter again. At `G.lives < 0`, the game-over menu appears instead; continuing resets lives to 2 and routes back through stage intro, which creates a fresh level and clears checkpoint progress. See [campaign flow](campaign.md) for menu choices and [player flow](player-combat.md) for death state details.

## Sky Turbine mechanics in the tick

`Player.update` calls `launchPlayerFromVent` right after landing resolution, so a spring vent launch happens on the contact tick; `updateWorldActors` (before the player) launches enemies resting on a pad and plays the one-shot force cues (`gustwarn`, `gust`, or `steam` for fire zones). A Spark shot that reaches a coil calls `powerWorldGimmick` on the gimmick named by `powers`: a ride lift is released, a force zone becomes permanently `always` (sound `fanstart`). Ordinary retry (`resetWorldClock`) keeps that power and restarts the clock; a fresh stage load rebuilds the records unpowered. See [world architecture](../architecture/world.md).

## Flow boundaries

- Checkpoint activation is based only on crossing the marker’s x coordinate; it is not a proximity radius or explicit interaction.
- A retry reuses the loaded map, so per-map checkpoint activation and persistent spawn/item flags are not generally reconstructed. A new stage entry reloads map data.
- The shutter’s visual height and collision array are coordinated by the stage flow, while static terrain and its rendering are owned by `levels.js`.

## Foundry secrets

The main route needs baseline movement and the Buster; no secret is behind a weapon. At the shaft foot a low doorway leads west into the cellar under the starting roof. Its 96px lava pit kills a walking jump; a ground dash then jump clears it both ways to the Heart. In the Press Line, the refuge block sits under a ceiling chimney whose hood wall reaches down; jump, hold toward the wall and kick repeatedly to reach the hidden service room and Arms. Abandoning the climb drops back onto the block. Missing a hall lift lands on the dry hall floor near the first lift.

Ordinary retry resets the world clock/platform phase with safe grace and suppresses acquired pickups. [The Foundry check](../../tools/check-foundry.cjs) covers the Mantis semantic checks; the Foundry route checks were removed. [The preview](../../tools/foundry-playtest.html) supports manual play and static recorded replays.

## Glacier secrets, thin ice and Icicles

The main route needs baseline movement and the Buster. Thin ice shakes for 40 ticks after Giga stands on it, then falls; it reforms after 180 ticks unless she overlaps it. Walking crosses 32px records; the pond's 64px sheet always drops her into a dry dip, the cave floor drops her into the grotto (she climbs back through the ice hole), the plant step drops her to the floor, and the lake bridge and ridge ice are lethal. Icicles fall when Giga passes within 28px, then regrow at their anchor for 150 ticks, harmless, before hanging armed again. Blaze melts the ice blocks: the snowfield cache, and the ceiling of a notch hidden high in the lake overhang. Giga reaches the notch by wall kicks from the island; straight shots cannot reach its ceiling, but a Blaze fireball fired from the notch mouth arcs up into it, opening the Heart room. Standing on the cave's thin ice leads to the grotto and the tank tunnel. Ordinary retry restores thin ice and keeps melted ice open; a fresh load closes them. The Glacier route check was removed with the other scripted stage routes; review the route by hand.
