# Enemies and entities

`js/enemies.js` owns the six regular enemy classes, enemy projectiles, platforms, pickups, short-lived effects, and map-marker spawning. `game.js` owns tick ordering and overlap resolution; `player.js` owns player-shot damage and the Cryo Shield interaction with ordinary enemy shots. See [the world architecture](world.md), [player combat](player-combat.md), [boss encounters](bosses.md), and [the spawn and cleanup flow](../flows/enemies.md).

## Regular enemies

All regular enemies inherit `Enemy`: its body uses pixel coordinates; its position is centered horizontally at the constructor x and bottom-aligned to y. Default contact damage is 2, and `hurt(shot)` subtracts the shot's `dmg`, flashes for four ticks, and accepts every hit without armor or damage scaling. Default death creates a boom, plays the explosion sound, clears the marker's current entity reference, and may drop an item. `Icicle` is the exception: contact damage is 3 and its `kill` creates a hit effect without a drop. Spark homing considers entities flagged `enemy`, excluding dead, `intangible`, or `noHome` targets; ordinary enemies do not set those exclusion flags.

| Type / map marker | Health | Behavior |
| --- | ---: | --- |
| `Walker` / `w` | 3 | Within 170 px horizontally, walks toward its current facing at 0.5 px/tick and turns at walls or a missing floor edge. It periodically faces Nova, pauses for a 24-tick firing cycle and shoots midway through it: one aimed `bullet` at speed 2.4 (vertical speed clamped to ±1); its timer resets to 100–140 ticks. |
| `Drone` / `f` | 1 | Floats around its spawn height by a 6 px sine wave and turns toward Nova until within 110 px; then accelerates toward Nova, capped at 1.6 horizontal and 1.3 vertical px/tick. It has no projectile attack. |
| `Turret` / `t` | 4 | Stationary. Faces Nova and selects one of three aim elevations from relative position. Within 180 px, fires an aimed 8×8 `ball` at speed 1.9 every 90 ticks (first timer 50). |
| `Hopper` / `h` | 3 | On landing, waits while Nova is within 150 px; after its wait reaches zero it jumps toward Nova at −4.6 vertical and 1.4 horizontal px/tick, then waits 50 ticks. |
| `Roller` / `r` | 3 | Starts pursuing when Nova is within 150 px, accelerating toward 1.8 px/tick. At a wall it reverses facing and halves/reverses horizontal speed. |
| `Icicle` / `I` | 1 | Hangs until Nova is within 28 px horizontally and below its top, shakes for 18 ticks, then falls under 0.3 gravity to a 6 px/tick cap. Tile impact removes it with an ice hit effect; it does not use base gravity physics or drop loot. |

Walker, Hopper, and Roller use `Enemy.physics`: gravity, solid-tile axis movement, and cleanup after falling below the logical screen plus 32 px. Drone moves directly in both axes and is not tile-blocked. Turret does not move. Icicle has its own falling collision. Regular enemies damage by body overlap in `game.js`; the player uses an inset body for enemy and shot overlaps. No regular enemy is armored against a particular player weapon.

Player projectile metadata damage against a regular enemy is: Buster pellet 1, charge shot 1 = 2, charge shot 2 = 4, fireball 3, ground flame 2, Cryo orb 2, and Spark Seeker 2. These values come from `PSHOT_DEF` in [js/player.js](../../js/player.js); ordinary enemy `hurt` applies them directly.

## Enemy shots

`EShot(kind, x, y, vx, vy, options)` stores its rectangle centered on the supplied point. Defaults are 6×6, damage 2, gravity 0, and life 400 ticks; `options` can set `w`, `h`, `dmg`, `grav`, `life`, `solid`, `big`, `pierce`, and custom `upd`/`drw` callbacks. As the constructor uses `||` defaults, zero dimensions/damage/life/gravity fall back to defaults. Without a custom update callback, a shot applies gravity then velocity and, when `solid`, dies on a solid-tile center overlap with a hit effect. Every update decrements life and removes shots beyond a camera margin (64 px horizontally, 120 above, 48 below). Custom updates replace default motion/collision; the camera/lifetime cleanup still follows.

The built-in draw kinds are `bullet`, `ball`, `missile`, `shock`, `icicle`, `spike`, `fire`, `flame`, `spark`, and `ice`. Boss code also uses callback-drawn `bolt` and `laser`. Regular enemies create only `bullet` and `ball`; attack patterns for the other kinds belong to [boss encounters](bosses.md). `big` and `pierce` shots remain after player overlap; an ordinary shot is consumed. Cryo's orbiting player orbs also destroy overlapping non-`big` enemy shots before player-hit resolution. `big`/`pierce` do not themselves alter damage or player invulnerability.

## Platforms and pickups

`Platform` is a 32×8 one-way support with either horizontal or vertical cosine motion: the horizontal form ranges 128 px right of its start and the vertical form 96 px above it, with phase advancing 0.012 radians per tick. `player.js` checks platforms only while Nova descends, lands on their top, and records a ride; on the next player update it applies the platform's horizontal delta when still overlapping and snaps Nova to the platform's new top. The `dy` delta is recorded but not directly applied. Platform updates run before Nova and other entities.

`Item` kinds are `hpS`, `hpB`, `wpS`, `wpB`, and `L`, mapped from `e`, `E`, `p`, `P`, and `L`. Small/large health allocate 2/8 units first to the unqueued HP deficit, then owned Health 1 and Health 2 tanks in order, each capped at current max HP; surplus is discarded. The heal queue restores one HP every third global tick without later refilling tanks. Weapon items allocate 3/10 units to the selected special, or with Buster selected to the first unlocked special with room, then overflow into an owned Ammo tank capped at 28. Only changed tank contents are saved. `L` adds one life up to 9. Map-placed items spawn at rest, then fall under gravity until supported by solid terrain; killed-enemy drops launch upward and expire after 420 ticks, flashing during their final 90 ticks.

`js/inventory.js` owns the fifteen permanent pickup IDs, derived HP/armor/tank ownership, acquisition, fixed actors, and tank transfers. A stage may supply permanent metadata under `LEVEL_DATA[id].permanents`; `spawnPlayer` reconstructs actors on stage start and death retry, omitting saved IDs. Permanent actors have no gravity, timer, or drop identity and collect only during living normal/hurt traversal. Current stage maps do not yet define placements.

Base `Enemy.kill` rolls once: small health 14%, small weapon 8%, large health 4%, large weapon 3%, one-up 1%, and no drop 70%. These are disjoint probability bands from one `Math.random()` draw. Dropped items are transient and are not tied to the source marker.

## Effects and shared state

`Fx` provides `boom`, `hit`, and `dust` animation sequences from generated sprites. Their frame rates are 4, 3, and 5 ticks respectively; dust drifts upward 0.3 px/tick. `DeathOrb` moves at its assigned velocity, alternates orb/hit art, and dies after 220 ticks; player death creates 16 such effects in `G.fx`. The array also accepts effects from other subsystems. `game.js` updates and filters effects alongside entities and shots.

The subsystem reads `G.level.theme`, `G.player`, `G.camx/camy`, and shared collision, sprite, sound, and random helpers, and mutates `G.ents`, `G.eshots`, and `G.fx`. These are classic-script globals in the load order documented by [the architecture index](README.md).

