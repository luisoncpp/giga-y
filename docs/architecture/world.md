# World and stages

`src/levels.ts` owns stage definitions, theme construction, tile loading, static terrain prerendering, collision queries, and the boss shutter. `src/world.ts` installs map-owned gates, gimmicks, and deterministic platforms. `src/game.ts` owns stage lifecycle, camera progression, checkpoint activation, and boss-door sequencing. `src/player.ts` consumes the shared tile and platform collision helpers. Runtime maps are authored directly in `levels.js`; no external runtime map format is loaded. Campaign plan documents specify future stage content.

## Campaign stage data

| ID | Display name | Theme / music | Boss key | Chunks |
| --- | --- | --- | --- | ---: |
| `intro` | HIGHWAY RUINS | `city` / `intro` | `goliath` | 20 |
| `fire` | MAGMA FOUNDRY | `fire` / `fire` | `mantis` | 20 |
| `ice` | GLACIER BASE | `ice` / `ice` | `tortoise` | 20 |
| `elec` | STORM REACTOR | `elec` / `elec` | `serpent` | 7 |
| `final` | ZENITH CITADEL | `fortress` / `final` | `zenith` | 8 |

Highway Ruins uses twenty distinct authored 16×14 screens (320 tiles), with its two checkpoint markers at96/208, shutter304, and boss315. `authoredScreen()` applies local terrain rectangles and fixed markers to a floor11 recovery road; it does not choose encounters or generate repeated sections. Three-tile road gaps, short rises and optional upper shelves follow the [stage manifest](../plans/campaign-redesign/stages/01-highway-ruins.md). The screen15 metadata lift has center3688, top160→64 and a32×8 support; its upper arrival shelf has top96 with recovery floor176 below. No permanent pickups or weapon reward belong to intro.

Each `LEVEL_DATA` entry ends its chunks array with the shared `BOSS_ROOM` chunk (the listed counts include it). `flat(width, row10)` creates a 14-row segment with three solid floor rows, a configurable row above, and empty rows elsewhere. `DOOR_APPROACH` makes the corridor chunk used before the shared `BOSS_ROOM`. Chunks concatenate horizontally; each chunk width is the maximum row string length, and shorter or missing rows are padded with `.`. Rows are 14 tiles high, each tile is 16 px.

Foundry is a 320×28 map carved from a solid mass by `foundryRects`/`foundryMarkers`: an outdoor roof (floor11), a drop shaft into the interior (floor25), a ladle lake with two chained carriers, a crusher line over opposing belts (floor23), a furnace hall climbed with two chained vertical lifts, and an outdoor bridge over a lava gorge back on floor11 before the shared arena. Checkpoints are at53, 112 and193; shutter304/boss315. It installs no gates or controls. The Heart sits in a cellar under the roof reached by backtracking at the shaft foot (dash jump over lava); Arms sits in a hidden room above a Press Line chimney (wall-kick climb). See [the vertical slice layout](../plans/campaign-redesign/stages/02-magma-foundry-vertical.md).

Glacier Base currently has nineteen authored traversal screens plus the shared boss room (20 chunks). Its tank approach includes an upper floor9 run at global columns142–145, an open shaft146–148 and a one-layer floor8 shelf149–155 above the floor11 tunnel. The optional Heart uses a Blaze gate at181, rows4–5; the route beneath it remains on floor11. A shared-clock 32×8 carrier crosses screen13. The two pairs of hanging Icicles at screen5 and15 trigger within28px and can be destroyed by Buster while falling. These are implementation facts; the current map design is pending rework against the [Glacier specification](../plans/campaign-redesign/stages/03-glacier-base.md).

## Map alphabet and loading

`loadLevel(id)` turns the padded text rows into a row-major `Uint8Array` (`L.t`, width `L.w`, height `L.h`), plus spawn records, checkpoints, start position, door metadata, and a prerender canvas. Before prerendering, `world.js` validates optional gate/control/gimmick/permanent metadata and installs closed gate cells as `T_GATE`; gates participate in collision and are painted separately. Static terrain painting and its neighboring-solid predicate exclude gate cells, so opening a gate preserves exposed terrain edges.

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

Non-tile characters except `@` and `C` become spawn records with world center coordinates `x = col*16+8`, `y = (row+1)*16`. Marker dispatch and entity details belong to [enemies and entities](enemies.md); boss construction is covered by [boss encounters](bosses.md). `T_SPIKE`, `T_SPIKED`, and `T_LAVA` remain tile values; they do not block movement. `T_SOLID`, `T_ALT`, `T_ICE`, `T_DOOR`, and metadata-installed `T_GATE` block movement.

Terrain is drawn into one full-level canvas at load time. Theme terrain functions color the wall/top/alternate/ice surfaces, and exposed edges receive shading and rounded transparent corners. Spike artwork is overlaid after the terrain pass. Theme sky and two 512-pixel wrapping parallax layers are separate cached canvases, drawn at camera factors 0.12 and 0.35. Lava remains animated in `drawLevelTiles`; the door shutter is drawn from its height/state. Opening a door or metadata gate changes the collision tile array, not the prerendered canvas. Dynamic drawing reads `L.gates`, `L.controls`, `L.gimmicks`, and platform actors in `G.ents`.

## Collision and traversal contracts

`tileAt2(L, tx, ty)` treats columns beyond either horizontal map edge as solid, while rows above or below the map return empty. `solidAt` tests one world pixel; `boxTouches` visits every overlapped tile, excluding the far box edge by 0.01 px. `moveX` and `moveY` apply an axis displacement, test the leading tile edge, and snap the actor against the first encountered solid tile. There is no slope or fractional terrain collision. Ground contact samples near the actor’s left and right feet; `groundType` prefers ice when either sampled support tile is ice.

Player shots call the level-owned `G.level.weaponImpact(shot, fromRect, toRect)` before their ordinary terrain rule. The handler checks swept projectile contacts in distance order. A matching closed gate clears every gate cell once and returns `stop`; a wrong closed gate returns `deflect`. A matching nonsolid control disables its referenced gimmick and returns `pass` only after later barriers have been considered; a wrong or already-disabled control returns `none`. Gravity field rectangles include `circle: true`, center, and radius fields for nearest-point circle contact. Glacier installs the only current gate; Foundry has none.

`world.js` owns each loaded level's `playAge`, gate/control state, timed gimmick state, and metadata platforms. The clock advances once during living normal/hurt traversal and freezes during arrival/automatic states and other phases. Gimmick state is derived from age, grace, delay, and cycle; drawing reads it without advancing time. Fans add a collision-resolved horizontal step after ordinary movement. Conveyors add 0.8 px/tick only while the feet touch their support top, static ground supports them, and the support is not ice. Metadata platforms update before Nova, persist offscreen, and carry riders by both axis deltas.

Gimmicks follow the [hazards rework](../plans/campaign-redesign/gameplay/hazards-rework.md): a kind is a mechanic (behavior) and an optional `skin` only selects art and sound. `crusher` and `force` require a skin, taken from the record or the stage theme (`WORLD_SKINS`: Foundry gives `forge` and `steam`); validation rejects unknown pairs. The legacy `fan` and `thorn` kinds remain for unconverted content; no current stage uses them.

- **Crusher** (`rect` = full column, housing at the top, floor at the bottom). Cycle 180: warning 45, slam 8 (accelerating), hold 30, rise 60, rest 37. The 20 px head hangs 28 px below the housing when raised (room to stand on it) and travels to the floor. `WorldCrusher` is a solid platform entity: its top carries riders, and `resolveWorldSolids()` (called by `Player.update` after movement) blocks its sides and bonks its underside. A head that drives Nova into terrain kills her if her center is under it; otherwise it shoves her out sideways, with 3 damage during the slam. Slamming/holding heads kill enemies and deflect player shots. The column must leave at least 28 px under a raised head.
- **Force** (`dir` [x, y] in -1/0/1, `always` or the timed cycle: warning 45, active 75, off 60). Horizontal push 1.0 px/tick grounded, 1.4 airborne. Updrafts subtract 0.6 from vertical speed per tick, capped at -2.8 (the jump cut still applies, so holding jump rises faster). Air dash ignores force. `scald: true` makes the bottom 8 px over the nozzle deal 2 damage while active.
- **Push-out.** Scalding nozzles and thorn rectangles push Nova 4 px/tick horizontally away from their center on every overlapping tick, including while invulnerable, so a hit never buys a walk through.
- **Other actors.** `updateWorldActors()` runs after entities update: belts move resting items and grounded enemies, force zones move them, and actors that ran physics this tick (`physicsTick`) are the only ones affected. It also plays the slam (with dust, sparks and a short screen shake) and steam cues on state changes while the machine is on screen.

The player is 14×26 px. Terrain collision is axis-separated; spikes/lava use a smaller inset hazard box and kill on contact when invulnerability is zero. Falling below `G.camy + H + 16` also kills the player. Hazards are skipped while `auto` or throughout the `door` phase, and `Player.damage` ignores hits during that phase. Enemy projectiles collide with the boss shutter's world-space bounds in every shutter state, including fully open, and are removed on contact. Ice is fully solid; when grounded on it, horizontal velocity approaches the target by 0.06 per tick instead of snapping, so acceleration and stopping are slippery. Marker and metadata platforms are entity-based one-way supports: the player lands only while descending, with horizontal overlap and previous bottom at or above the platform top, then rides by both deltas on the next player update. See [player movement and combat](player-combat.md) for the broader movement state contract.

On 14-row maps the camera is horizontal only (`G.camy = 0`). Taller maps also follow vertically: `G.camy` keeps Nova's feet at screen y176, clamped to the map. During ordinary traversal it centers on the player and clamps to `[0, camMaxX()]`; before boss-door entry, `camMaxX` stops at `door.col*16 + 16 - W`. If there is no door, the limit is the level width minus the logical screen width. Door transit pans toward `L.bossRoomX` (the door’s left edge); after door stage 1, the clamp permits the full map width. `L.bossRoomX` otherwise defaults to the rightmost screen-width view.

## Checkpoints and retries

`startStage` loads a fresh level, clears `G.checkpoint`, resets weapon energy pools to 28 each, and creates the player. The start marker is used until a checkpoint is touched. Each checkpoint is one-use per loaded level; crossing its x coordinate sets its `on` flag and saves its world position as the session respawn point. Entering the boss door replaces this with `{x: door.col*16 - 40, y: 176}` so a retry starts immediately before the door.

When the player’s death timer reaches 170, `updatePlay` subtracts one life. If lives remain (the game-over threshold is `G.lives < 0`), `spawnPlayer(false)` rebuilds transient actors/projectiles/effects, resets spawn visibility, restores the closed shutter’s collision tiles, and starts the player at the current checkpoint or stage start. It does not reload the map or reset `cp.on`/`sp.gone`; collected/removed content and active session state can therefore survive a retry according to their owning systems. With no lives left, the game-over menu offers a continuation that resets lives to 2 and re-enters the current stage through the stage-intro flow, which loads a fresh map and clears its checkpoint. See [campaign flow](../flows/campaign.md) and [stage traversal flow](../flows/world.md).

## Current constraints

World art lives in [world-art.js](../../src/world-art.ts), loaded after mechanics and drawn after terrain/before actors. Gate `style` is optional; supported keys and per-weapon defaults are documented in [graphics](graphics.md). Closed gates fill their collision rectangle with a weapon symbol; open versions are transparent. Nonsolid controls use circular mounts, while disabled controls are struck through. Crushers warn with a floor shadow, blinking footprint brackets and a heating die; steam vents sputter and glow before the plume. Legacy fan/thorn warnings outline their full rectangles. Draw routines read age/state without mutating simulation or scheduling effects.

A disabled metadata platform freezes its current position and zeroes both deltas while retaining one-way support. Its lamps dim and departure arrows disappear. Ordinary retry still reconstructs the platform at anchor zero with the disabled flag retained; fresh entry resets disable state.

- Text maps are the source of truth; changing rows or marker spelling changes geometry and spawn placement directly.
- Horizontal boundaries are hard walls, while vertical out-of-range tile queries are empty; the player’s separate fall check supplies the lower-bound death behavior.
- The terrain canvas is static after load. Door and gate collision tiles open dynamically; their animated drawings remain separate from that canvas.
- Stage checkpoints and lives are session state, not persisted save data. See [lessons learned](../lessons-learned/README.md).
