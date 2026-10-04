# World and stages

`js/levels.js` owns stage definitions, theme construction, tile loading, static terrain prerendering, collision queries, and the boss shutter. `js/game.js` owns stage lifecycle, camera progression, checkpoint activation, and boss-door sequencing. `js/player.js` consumes the shared tile and platform collision helpers. Maps are authored directly in JavaScript; there is no separate stage specification.

## Campaign stage data

| ID | Display name | Theme / music | Boss key | Chunks |
| --- | --- | --- | --- | ---: |
| `intro` | HIGHWAY RUINS | `city` / `intro` | `goliath` | 7 |
| `fire` | MAGMA FOUNDRY | `fire` / `fire` | `mantis` | 7 |
| `ice` | GLACIER BASE | `ice` / `ice` | `tortoise` | 7 |
| `elec` | STORM REACTOR | `elec` / `elec` | `serpent` | 7 |
| `final` | ZENITH CITADEL | `fortress` / `final` | `zenith` | 8 |

Each `LEVEL_DATA` entry ends its chunks array with the shared `BOSS_ROOM` chunk (the listed counts include it). `flat(width, row10)` creates a 14-row segment with three solid floor rows, a configurable row above, and empty rows elsewhere. `DOOR_APPROACH` makes the corridor chunk used before the shared `BOSS_ROOM`. Chunks concatenate horizontally; each chunk width is the maximum row string length, and shorter or missing rows are padded with `.`. Rows are 14 tiles high, each tile is 16 px.

## Map alphabet and loading

`loadLevel(id)` turns the padded text rows into a row-major `Uint8Array` (`L.t`, width `L.w`, height `L.h`), plus spawn records, checkpoints, start position, door metadata, and a prerender canvas.

| Character | Runtime meaning |
| --- | --- |
| `.` | Empty tile / no marker |
| `#` | Solid terrain (`T_SOLID`) |
| `=` | Alternate solid terrain (`T_ALT`) |
| `^`, `v` | Non-solid upward/downward spikes; lethal hazard |
| `~` | Lava tile; damaging hazard and animated drawing |
| `i` | Solid ice tile; also selects the ice theme’s ice texture |
| `D` | Solid door tile; first vertical run creates the single `L.door` record |
| `@` | Start marker; player anchor is tile center x and bottom edge y |
| `C` | Checkpoint marker, activated when player center passes its x coordinate |
| `w`, `f`, `t`, `h`, `r`, `I` | Walker, Drone, Turret, Hopper, Roller, Icicle spawn keys |
| `m`, `M` | Horizontal / vertical moving platform spawn keys |
| `e`, `E` | Small / large health item |
| `p`, `P` | Small / large weapon-energy item |
| `L` | Extra life item |
| `B` | Boss-position marker; retained as a spawn record and used to position the boss at door entry |

Non-tile characters except `@` and `C` become spawn records with world center coordinates `x = col*16+8`, `y = (row+1)*16`. Marker dispatch and entity details belong to [enemies and entities](enemies.md); boss construction is covered by [boss encounters](bosses.md). `T_SPIKE`, `T_SPIKED`, and `T_LAVA` remain tile values; they do not block movement. `T_SOLID`, `T_ALT`, `T_ICE`, and `T_DOOR` block movement.

Terrain is drawn into one full-level canvas at load time. Theme terrain functions color the wall/top/alternate/ice surfaces, and exposed edges receive shading and rounded transparent corners. Spike artwork is overlaid after the terrain pass. Theme sky and two 512-pixel wrapping parallax layers are separate cached canvases, drawn at camera factors 0.12 and 0.35. Lava remains animated in `drawLevelTiles`; the door shutter is drawn from its height/state. Opening a door changes the collision tile array, not the prerendered canvas.

## Collision and traversal contracts

`tileAt2(L, tx, ty)` treats columns beyond either horizontal map edge as solid, while rows above or below the map return empty. `solidAt` tests one world pixel; `boxTouches` visits every overlapped tile, excluding the far box edge by 0.01 px. `moveX` and `moveY` apply an axis displacement, test the leading tile edge, and snap the actor against the first encountered solid tile. There is no slope or fractional terrain collision. Ground contact samples near the actor’s left and right feet; `groundType` prefers ice when either sampled support tile is ice.

Player shots may call the optional `G.level.weaponImpact(shot, fromRect, toRect)` hook before their ordinary terrain rule. The level handler owns metadata lookup and gate/control mutation: return `pass` after an allowed barrier opens, `stop` to remove a shot, `deflect` for a wrong closed barrier, or `none` when no world interaction applies. Hive passes previous and proposed needle rectangles for swept gate tests. Gravity field rectangles include `circle: true`, `cx`, `cy`, and `radius` for circular latch overlap. The hook is implemented in player combat; current `LEVEL_DATA` does not install gate/control metadata or a handler.

Player shots may call the optional `G.level.weaponImpact(shot, fromRect, toRect)` hook before their ordinary terrain rule. The level handler owns metadata lookup and gate/control mutation: return `pass` after an allowed barrier opens, `stop` to remove a shot, `deflect` for a wrong closed barrier, or `none` when no world interaction applies. Hive passes the previous and proposed needle rectangles so the handler can test the swept segment. Gravity field rectangles include `circle: true`, `cx`, `cy`, and `radius` for circular latch overlap. This hook is implemented in player combat; current `LEVEL_DATA` does not yet install gate/control metadata or a handler.

The player is 14×26 px. Terrain collision is axis-separated; spikes/lava use a smaller inset hazard box and kill on contact when invulnerability is zero. Falling below `G.camy + H + 16` also kills the player. Hazards are skipped while `auto` or throughout the `door` phase, and `Player.damage` ignores hits during that phase. Enemy projectiles collide with the boss shutter's world-space bounds in every shutter state, including fully open, and are removed on contact. Ice is fully solid; when grounded on it, horizontal velocity approaches the target by 0.06 per tick instead of snapping, so acceleration and stopping are slippery. Platforms are entity-based one-way supports: the player lands on them only while descending, with horizontal overlap and previous bottom at or above the platform top, then rides by the platform’s horizontal delta on the next player update. See [player movement and combat](player-combat.md) for the broader movement state contract.

The camera is horizontal only (`G.camy = 0`). During ordinary traversal it centers on the player and clamps to `[0, camMaxX()]`; before boss-door entry, `camMaxX` stops at `door.col*16 + 16 - W`. If there is no door, the limit is the level width minus the logical screen width. Door transit pans toward `L.bossRoomX` (the door’s left edge); after door stage 1, the clamp permits the full map width. `L.bossRoomX` otherwise defaults to the rightmost screen-width view.

## Checkpoints and retries

`startStage` loads a fresh level, clears `G.checkpoint`, resets weapon energy pools to 28 each, and creates the player. The start marker is used until a checkpoint is touched. Each checkpoint is one-use per loaded level; crossing its x coordinate sets its `on` flag and saves its world position as the session respawn point. Entering the boss door replaces this with `{x: door.col*16 - 40, y: 176}` so a retry starts immediately before the door.

When the player’s death timer reaches 170, `updatePlay` subtracts one life. If lives remain (the game-over threshold is `G.lives < 0`), `spawnPlayer(false)` rebuilds transient actors/projectiles/effects, resets spawn visibility, restores the closed shutter’s collision tiles, and starts the player at the current checkpoint or stage start. It does not reload the map or reset `cp.on`/`sp.gone`; collected/removed content and active session state can therefore survive a retry according to their owning systems. With no lives left, the game-over menu offers a continuation that resets lives to 2 and re-enters the current stage through the stage-intro flow, which loads a fresh map and clears its checkpoint. See [campaign flow](../flows/campaign.md) and [stage traversal flow](../flows/world.md).

## Current constraints

- Text maps are the source of truth; changing rows or marker spelling changes geometry and spawn placement directly.
- Horizontal boundaries are hard walls, while vertical out-of-range tile queries are empty; the player’s separate fall check supplies the lower-bound death behavior.
- The terrain canvas is static after load. Door collision tiles open and close dynamically, but the shutter is a separate animated drawing.
- Stage checkpoints and lives are session state, not persisted save data. See [lessons learned](../lessons-learned/README.md).


