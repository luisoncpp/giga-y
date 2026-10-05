# Boss entry, attacks, and defeat

This flow is coordinated by [`updatePlay`](../../src/game.ts); boss actor behavior is described in [boss architecture](../architecture/bosses.md). The related [stage flow](world.md) explains how traversal reaches the door, while [campaign flow](campaign.md) explains post-clear progression. Bosses use [player combat](player-combat.md), [enemy projectiles and entities](enemies.md), [graphics](graphics.md), [audio](audio.md), and [controls](controls.md).

1. In `play`, Nova reaches the left side of the closed stage door while normal, grounded, and standing at its floor elevation. The phase changes to `door`; Nova is frozen, charge stops, horizontal speed is cleared, a checkpoint is placed just before the door at that elevation, and existing player shots are removed. Passing below a shutter cannot start the encounter.
2. `doorUpdate()` opens the door. Nova auto-walks through; the door closes behind him and the camera approaches both `G.level.bossRoomX` and `bossRoomY`. Once the door is closed and both camera axes arrive, ordinary entities are marked dead, the boss is constructed from `LEVEL_DATA[id].boss` via `BOSS_TYPES`, and added to `G.ents`. Serpent segments are added too. The game enters `bossintro` and starts `finalboss` music for Zenith or `boss` for the other encounters.
3. The boss runs its entry behavior, lands or reveals itself, then waits in `ready`. The game fills its HP one point every other tick to `maxhp=28`. It then calls `start()`, changes Nova to normal, and enters `boss`. The HUD shows boss HP throughout intro, fight, and victory; the name appears once the boss has left `enter`.
4. During `boss`, actor updates run before Nova and projectile updates. `PShot` collisions call boss `hurt()` when the shot overlaps a tangible enemy. Accepted hits set invulnerability; invulnerable or guarded hits deflect the projectile. Boss body overlap and `EShot` overlap can damage Nova. Pause is available during `play` and `boss`, not during the door, intro, or victory phases.
   Current elemental masters use two incoming weakness weapon indices from `BOSS_WEAKNESS_LOOPS`; guards and invulnerability resolve first. Accepted weakness hits stun for 30 ticks, interrupt the scheduled attack, and clear unreleased warnings while leaving already fired enemy shots active. Current map-backed arenas contain Mantis, Tortoise, and Serpent; the other five master actors/content are future work.
5. At zero HP, ordinary bosses enter the 100-tick death sequence. Zenith instead has a phase-one transform and health refill before phase two; phase-two zero HP enters the same death sequence. Once `G.bossDefeated` is set, the game enters `victory`, stops Nova charging, and removes player shots. At tick 60 it plays clear music and freezes a living Nova; at 260 Nova warps out; at 330 `finishStage()` records stage completion and routes to reward/ending flow.

## Stage, registry, and arena

`LEVEL_DATA` maps `intro → goliath`, `fire → mantis`, `ice → tortoise`, `elec → serpent`, and `final → zenith`. The `B` marker in the common 16-tile-wide `BOSS_ROOM` supplies the spawn x-coordinate; if absent, orchestration falls back to `bossRoomX + 180`. `bossRoomX` is the door column's world x; `bossRoomY` aligns the arena view with its door floor. The `ROOM()` bounds used by boss movement are left `bossRoomX+16`, right `bossRoomX+240`, top `bossRoomY+32`, and floor `bossRoomY+176`, in world coordinates. See [`LEVEL_DATA`, `BOSS_ROOM`, and `loadLevel`](../../src/levels.ts), [`ROOM`](../../src/bosses.ts), and [`BOSS_TYPES`](../../src/boss-registry.ts).

The door crossing is the encounter checkpoint; the boss-room map has a fixed floor and walls, with no dynamic level hazard added there. Projectile attacks are `EShot` entities and share the regular shot lifetime, update, rendering, and player collision path. Boss death and Zenith's phase transition clear `G.eshots`; unrelated hit projectiles are removed according to `big`/`pierce` flags. The run is tick-based at 60 simulation updates per second; random attack selection makes exact sequences nondeterministic.



## Highway Goliath warning and recovery

Initial fight idle lasts50 ticks. Goliath selects one entry from its shuffled four-attack bag, locks facing and stops movement for24 warning ticks. `warningT` counts that preparation separately; `aiT` remains zero until the active state begins. Cannon aims again at each12/34 volley; jump acquires its52-tick target on active0. Landing or an active end returns to idle44 (26 below14HP), without shortening warnings or adding shots. Death follows the shared100-tick sequence; Highway victory records only intro progress and returns to the eight-master grid.

## Foundry Mantis preparation and interruption

Hop and leap use a stationary24-tick `warningT` before active `aiT=0`. Slash and crescent instead keep one combined clock: rush/first arc at24, second low-HP arc42, ends86/58 respectively. Landing after two hops or the leap returns to idle34 (18 below14HP); the initial wait remains50. A Cryo or Hive hit clears the pending warning, hops and active clock, gives30-tick stun/invulnerability, and resumes ordinary idle afterward. Already emitted shots keep running. Foundry clear saves Mantis progress, presents Blaze Arc, then returns to selection.

## Glacier Tortoise landing and weakness

Stomp warning holds Tortoise stationary for24 ticks, followed by the jump. On its actual landing, four icicles are marked above the arena with release delays24+i*8 ticks; below14 HP a fifth mark is added near Nova. The marked positions leave a full40px floor lane clear, including the icicles' horizontal jitter. Hive Needle and Spark Seeker damage Tortoise only while its shell is open; either accepted weakness hit cancels the current tell and stuns it for30 ticks. Spin has a24-tick preparation, three wall bounces, and a30-tick unshelled recovery before the ordinary idle resumes.
