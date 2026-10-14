# Enemies and entities

`src/enemies.ts` owns the six original regular enemy classes, enemy projectiles, platforms, pickups, short-lived effects, and map-marker spawning. [`src/enemies2.ts`](../../src/enemies2.ts) owns the seven-class [expanded roster](#expanded-roster), and [`src/enemy-sprites.ts`](../../src/enemy-sprites.ts) the art of all thirteen ([enemy art](#enemy-art)). `game.js` owns tick ordering and overlap resolution; `player.js` owns player-shot damage and the Cryo Shield interaction with ordinary enemy shots. See [the world architecture](world.md), [player combat](player-combat.md), [boss encounters](bosses.md), and [the spawn and cleanup flow](../flows/enemies.md).

## Regular enemies

All regular enemies inherit `Enemy`: its body uses pixel coordinates; its position is centered horizontally at the constructor x and bottom-aligned to y. Default contact damage is 2, and `hurt(shot)` subtracts the shot's `dmg`, flashes for four ticks, and accepts every hit without armor or damage scaling. Default death creates a boom, plays the explosion sound, clears the marker's current entity reference, and may drop an item. `Icicle` is the exception: contact damage is 3 and its `kill` creates a hit effect without a drop. Spark homing considers entities flagged `enemy`, excluding dead, `intangible`, or `noHome` targets; ordinary enemies do not set those exclusion flags.

| Type / map marker | Health | Behavior |
| --- | ---: | --- |
| `Walker` / `w` | 3 | Within 170 px horizontally, walks toward its current facing at 0.5 px/tick and turns at walls or a missing floor edge. It periodically faces Nova, pauses for a 24-tick firing cycle and shoots midway through it: one aimed `bullet` at speed 2.4 (vertical speed clamped to ±1); its timer resets to 100–140 ticks. |
| `Drone` / `f` | 1 | Floats around its spawn height by a 6 px sine wave and turns toward Nova until within 110 px; then accelerates toward Nova, capped at 1.6 horizontal and 1.3 vertical px/tick. It has no projectile attack. |
| `Turret` / `t` | 4 | Stationary. Faces Nova and selects one of three aim elevations from relative position. Within 180 px, fires an aimed 8×8 `ball` at speed 1.9 every 90 ticks (first timer 50). |
| `Hopper` / `h` | 3 | On landing, waits while Nova is within 150 px; after its wait reaches zero it jumps toward Nova at −4.6 vertical and 1.4 horizontal px/tick, then waits 50 ticks. |
| `Roller` / `r` | 3 | Starts pursuing when Nova is within 150 px, accelerating toward 1.8 px/tick. At a wall it reverses facing and halves/reverses horizontal speed. |
| `Icicle` / `I` | 1 | Hangs until Nova is within 28 px horizontally and below its top, shakes for 18 ticks, then falls under 0.3 gravity to a 6 px/tick cap. Tile impact removes it with a hit effect and the skin's sound (`ice`, or `crumble` with the hanging concrete debris sprite on the `city` theme; behavior is identical); it does not use base gravity physics or drop loot. A stage def with `icicleRegrow: N` makes icicles regrow instead: on landing or when shot the same entity returns to its anchor and enters state 3 for N ticks (the impact effect and sound still play). While growing it clears `enemy`, so the contact check in `game.ts`, player shot targeting and Spark homing all skip it (no damage, cannot be hit, does not block shots); it is drawn growing from the ceiling (sprite rows revealed from the top, with a drip). After N ticks it hangs armed again (`state 0`, `enemy` restored) and `spawn.ent` stays the icicle throughout, so camera despawn/respawn works as for any enemy and a respawned icicle hangs armed. Without the field icicles are one-shot as above. |

## Expanded roster

Seven more regular enemies span 6 px to 40 px so encounters differ in size and in the answer they ask for. All inherit `Enemy`; `spawnEntity` falls through to `spawnRosterEnemy` for their markers. Sizes are hit boxes.

| Type / marker | Box | Health | Contact | Behavior and counter |
| --- | --- | ---: | ---: | --- |
| `Gnat` / `g` | 6×6 | 1 | 1 | Idles at its home until Nova is within 150 px, then hovers 34 px beside and 20 px above her, shivers for 14 ticks and darts at 2.6 px/tick for 28 ticks. Leashed: when Nova is more than 200 px from its home it flies back and idles. A Gnat released by a Hive Carrier uses the Carrier as its home, flies off upward when the Carrier dies, and, having no marker, removes itself 96 px outside the view. |
| `Crawler` / `c` | 10×10 | 2 | 2 | Crawls around block perimeters at 0.7 px/tick (floors, walls, ceilings), its centre 8 px from the surface: straight 16 px moves between cell centres, in-place turns at inner corners and a radius-8 arc around outer corners. It falls if its surface disappears and idles beyond 200 px. On a floor its top is 13 px up, so a standing Buster pellet passes over it; dash shots, charge shots and ground weapons hit. |
| `Shellguard` / `s` | 16×15 | 3 | 2 | Shut, it deflects every shot. With Nova within 140 px its timer runs out, it opens for 12 ticks, stays open (hurtable) for 48 ticks firing a three-way bullet spread 14 ticks in, then closes for 80–110 ticks. |
| `Lancer` / `l` | 18×30 | 6 | 3 | Walks toward Nova at 0.45 px/tick, stopping at ledges, and turns only after she has been behind it for 34 ticks. Its tower shield deflects shots from the front below the helmet (top 9 px); a full charge (`charge2`/`charge3`) knocks the shield aside without damage and staggers it open for 48 ticks. Within 76 px it rears back for 22 ticks, lunges at 3.2 px/tick for 16 ticks with a piercing 16×6 lance hitbox (3 damage), then recovers open for 34 ticks. Counters: jump shots at the helmet, getting behind it, a full charge, or punishing the recovery. Two loot rolls. |
| `Bomber` / `b` | 24×14 | 4 | 2 | Patrols at its marker height within 120 px of the marker, turning toward Nova and stopping at walls. When its lead puts it over Nova it opens the bay for 16 ticks and drops a bomb (gravity 0.14) that bursts into a 22×16 blast (3 damage, 10 ticks) where it lands. Hit it with jump shots. |
| `Juggernaut` / `J` | 30×34 | 16 | 4 | Wakes within 200 px and walks at 0.35 px/tick, stopping at ledges. It alternates two attacks every 110–150 ticks: a stomp (26-tick crouch tell, hop, screen shake, two 12×10 floor waves at 2.3 px/tick that follow the floor down steps of up to 16 px and die at walls or ledges; jump them) and a lobbed mortar shell aimed at Nova that bursts like a bomb. Three loot rolls and a larger explosion. |
| `HiveCarrier` / `H` | 40×22 | 12 | 3 | Bobs at its marker height and drifts toward Nova at 0.4 px/tick within 128 px of the marker. Every 120 ticks, while fewer than three of its Gnats live, it opens its bay for 22 ticks and releases one. Three loot rolls and a larger explosion. |

Placements: each map-backed stage uses part of the roster (see the Highway, Foundry, Glacier and Storm stage pages); the legacy Zenith Citadel map has a Shellguard by the start, two Gnats by the tower and a Lancer after its checkpoint, without a route check.

Deflection reuses the player-shot `'deflect'` contract, so deflected shots bounce off as they do from armored bosses. `Enemy.loot` (default 1) sets how many times `kill` rolls the drop table; extra drops spread sideways by 10 px steps. New enemy-shot kinds are callback-driven `EShot`s: `bomb` and `shell` (falling explosives that spawn a `blast`), `wave` (floor-following, `big` and `pierce`), and `lance` (an invisible hitbox that follows the Lancer).

### Enemy art

[`src/enemy-sprites.ts`](../../src/enemy-sprites.ts) builds every regular enemy lazily per theme: `enemySprites(theme)` (original six and the hover platform, cached in `SPR.enemyCache`) and `rosterSprites(theme)` (cached in `SPR.rosterCache`). Both read `enemyRamps(theme)`, which dresses each enemy in three materials taken from the theme's `ENEMY_PALS` entry: main armor (`m`), a contrasting trim (`t`) and a shared cool steel for frames and joints, plus dark glass, an eye/lamp glow (`a`) and thruster flame. Main and trim ramps come from `hueRamp()` in `sprites.ts` (shadows shift toward violet, highlights toward yellow); back limbs use a ramp one step darker. Parts are cel-shaded `blob` shapes (`cel: true`: hard light/shadow bands lit from the top-left, no gradient dithering) layered back to front so each part keeps its outline, with hand-placed eyes, rivets and vents.

| Theme | Main / trim / eye | Stage reading |
| --- | --- | --- |
| `city` | safety orange / bone white / red | Warm against the violet dusk |
| `fire` | olive green / hazard yellow / red | Cool against the maroon furnace light |
| `ice` | crimson / snow white / amber | Warm against navy ice |
| `elec` | amber yellow / slate navy / red | Complements the violet storm; avoids the cyan pulse cue |
| `fortress` | magenta / gold / green | Separates from the violet Citadel |
| `earth` | violet / bone / red | Separates from the ochre sandstone and the dusk Seismic Quarry backdrop |
| `water` | coral / sandstone / yellow | Warm against the teal masonry and water tint of the Tidal Aqueduct (placeholder pass) |

The remaining expansion themes (`wind`, `nature`, `gravity`) fall back to the `city` palette. Sprite canvases and anchors keep the hit boxes above; art may overhang a box slightly (the Roller's spikes, the Lancer's lance) but never changes collision. Crawler frames are exact quarter-turn and mirror copies of one floor-facing drawing. [tools/enemy-visuals.html](../../tools/enemy-visuals.html) renders every frame of both rosters in all five palettes plus each playable stage with the roster beside Nova, and saves 1× captures through the capture server. Evidence: [all frames in five palettes](../references/enemy-roster.png), [the roster in four stages](../references/enemy-roster-stages.png), [before/after frames](../references/enemy-roster-before-after.png) and [before/after scenes](../references/enemy-scenes-before-after.png).

Walker, Hopper, and Roller use `Enemy.physics`: gravity, solid-tile axis movement, and cleanup after falling below the logical screen plus 32 px. Drone moves directly in both axes and is not tile-blocked. Turret does not move. Icicle has its own falling collision. Regular enemies damage by body overlap in `game.js`; the player uses an inset body for enemy and shot overlaps. No original regular enemy is armored against a particular player weapon; the Shellguard and Lancer guard by state and direction, not by weapon.

Player projectile metadata damage against a regular enemy is: Buster pellet 1, charge shot 1 = 2, charge shot 2 = 4, fireball 3, ground flame 2, Cryo orb 2, and Spark Seeker 2. These values come from `PSHOT_DEF` in [src/player.ts](../../src/player.ts); ordinary enemy `hurt` applies them directly.

## Enemy shots

`EShot(kind, x, y, vx, vy, options)` stores its rectangle centered on the supplied point. Defaults are 6×6, damage 2, gravity 0, and life 400 ticks; `options` can set `w`, `h`, `dmg`, `grav`, `life`, `solid`, `big`, `pierce`, and custom `upd`/`drw` callbacks. As the constructor uses `||` defaults, zero dimensions/damage/life/gravity fall back to defaults. Without a custom update callback, a shot applies gravity then velocity and, when `solid`, dies on a solid-tile center overlap with a hit effect. Every update decrements life and removes shots beyond a camera margin (64 px horizontally, 120 above, 48 below). Custom updates replace default motion/collision; the camera/lifetime cleanup still follows.

The built-in draw kinds are `bullet`, `ball`, `missile`, `shock`, `icicle`, `spike`, `fire`, `flame`, `spark`, and `ice`. Boss code also uses callback-drawn `bolt` and `laser`. The original regular enemies create only `bullet` and `ball` (the expanded roster's kinds are listed above); attack patterns for the other kinds belong to [boss encounters](bosses.md). `big` and `pierce` shots remain after player overlap; an ordinary shot is consumed. Cryo's orbiting player orbs also destroy overlapping non-`big` enemy shots before player-hit resolution. `big`/`pierce` do not themselves alter damage or player invulnerability.

## Platforms and pickups

Marker-backed `Platform` remains a 32×8 one-way support with horizontal or vertical cosine motion and retains camera-based spawn/despawn behavior. Metadata `WorldPlatform` is separately owned by `world.js`: it follows a deterministic 240-tick dwell/travel loop, stays in the actor list offscreen, and is reconstructed at anchor zero on retry. Both update before Nova; one-way landing is descent-only, and the next player update applies `dx` and snaps to the updated top so vertical `dy` carries riders too.

`Item` kinds are `hpS`, `hpB`, `wpS`, `wpB`, and `L`, mapped from `e`, `E`, `p`, `P`, and `L`. Small/large health allocate 2/8 units first to the unqueued HP deficit, then owned Health 1 and Health 2 tanks in order, each capped at current max HP; surplus is discarded. The heal queue restores one HP every third global tick without later refilling tanks. Weapon items allocate 3/10 units to the selected special, or with Buster selected to the first unlocked special with room, then overflow into an owned Ammo tank capped at 28. Only changed tank contents are saved. `L` adds one life up to 9. Map-placed items spawn at rest, then fall under gravity until supported by solid terrain; killed-enemy drops launch upward and expire after 420 ticks, flashing during their final 90 ticks.

`src/inventory.ts` owns the fifteen permanent pickup IDs, derived HP/armor/tank ownership, acquisition, fixed actors, and tank transfers. A stage may supply permanent metadata under `LEVEL_DATA[id].permanents`; `spawnPlayer` reconstructs actors on stage start and death retry, omitting saved IDs. Permanent actors have no gravity, timer, or drop identity and collect only during living normal/hurt traversal. Current stage maps do not yet define placements.

Base `Enemy.kill` rolls `loot` times (once except for the Lancer, Juggernaut and Hive Carrier), each roll: small health 14%, small weapon 8%, large health 4%, large weapon 3%, one-up 1%, and no drop 70%. These are disjoint probability bands from one `Math.random()` draw per roll. Dropped items are transient and are not tied to the source marker.

## Effects and shared state

`Fx` provides `boom`, `hit`, and `dust` animation sequences from the native pixel maps in [`src/fx-art-data.ts`](../../src/fx-art-data.ts) ([graphics](graphics.md#effect-art)). Their frame rates are 3, 2, and 4 ticks (7, 4 and 4 frames: 21, 8 and 16 ticks); dust drifts upward 0.3 px/tick. `DeathOrb` moves at its assigned velocity, alternates its palette's orb and halo (`SPR.orbFlash`) every 4 ticks, and dies after 220 ticks; player death creates 16 such effects in `G.fx`. The array also accepts effects from other subsystems. `game.js` updates and filters effects alongside entities and shots.

The subsystem reads `G.level.theme`, `G.player`, `G.camx/camy`, and shared collision, sprite, sound, and random helpers, and mutates `G.ents`, `G.eshots`, and `G.fx`. These are classic-script globals in the load order documented by [the architecture index](README.md).

