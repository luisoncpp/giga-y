# Map construction, gates and world mechanics

> **Rework note (2026-10-05):** Weapon gates (`T_GATE`) and nonsolid weapon controls are **superseded** and will be removed; see the [obstacles and upgrades rework](obstacles-and-upgrades-rework.md). The *Dynamic weapon gates* section, the Gate/Control metadata rows, gate clue rectangles and gate acceptance checks below are retained for history only. Coordinates, clock and checkpoints remain valid. The *Gimmick contracts* (piston, steam, thorn, fan, conveyor, platform) are superseded by the [hazards rework](hazards-rework.md).

**Status: proposed implementation specification.** [Current world architecture](../../../architecture/world.md), [levels.js](../../../../js/levels.js), [player.js](../../../../js/player.js) and [enemies.js](../../../../js/enemies.js) supply the existing map/collision/platform contracts. New metadata and actors below are proposals; preserve horizontal camera and classic-script ownership.

## Coordinates, extent and seams

One tile is16 pixels; logical screen256x224, map14 rows (0..13). Every redesign chunk has exactly16 columns. Intro/master maps use20 chunks (320 columns/5120px); fortress maps use24 (384/6144px). A screen number is one-based; its first global column is `16*(screen-1)`. Local column c is0..15; global column is that origin+c.

`F11` means support begins at row11, whose top is y176, with solid terrain below. F9/F7 surfaces have tops144/112. A grounded enemy or permanent's bottom anchor at support row f is `y=f*16`; a character marker encoding it occupies row f-1. Marker x is column*16+8. Drone/Icicle positions specify their marker row or actual world center separately. Tile rectangles `(col,row,width,height)` convert their top-left directly with16, without the marker's+8/+16 shift.

Platform descriptors instead give center x and **top y** explicitly: width32,height8, x=centerX-16. Existing m/M markers historically result in top y=markerRow*16 because their constructor subtracts16. Do not apply pickup bottom-anchor arithmetic to platform tops. Hazard rectangles are world hitboxes converted from tile rectangles, not pickup coordinates.

```text
Master/intro: start col2 -> CP96 -> CP208 -> approach292/294 -> door304 -> arena304..319
Fortress:    start col2 -> CP80 -> CP176 -> CP272 -> supplies356/358 -> door368 -> arena368..383
```

Required start-to-door center displacement is302 tiles versus134 for the current152-wide intro/master maps; fortress366 versus158 in current176-wide final. Both exceed2x without counting secret branches, boss arena or backtracking. Total-width ratios are320/152 and384/176. These are static extent calculations, not measured playtime.

Each screen manifest declares entrance/exit support row. Default bothF11; raised internal decks must step back down before a default seam. A multi-screen raised route names its shared seam explicitly. Required ordinary gaps generally <=3 tiles, dash gaps<=6, rises<=2 tiles per normal jump. Larger climbs provide wall-kick faces with at least3 tiles of horizontal clearance. Mandatory landing pads have3 clear tiles before damaging actors; do not place a turret/drone in the landing hitbox. An optional Boots gap is exempt from main-route jump bounds and must state failure recovery.

Author main-route floor and every alternate floor separately: continuous lower recovery floor makes an upper gap recoverable, while a pit means no support through row13. Spikes/lava remain the existing lethal tile types, not substitutes for conventional timed hazards. Leave at least32px of corridor clearance for Giga's26px body; no crouch ability exists. Ceiling/spike placement must allow planned jump paths.

Where a floor9 secret shelf sits over a dipped floor12 main corridor, end every overhead shelf/back wall at least two columns before the main floor steps up to row11. The clear exit pocket lets Giga's entire collision body leave the32px tunnel before the16px rise; a room that ends immediately at that rise can trap the body against its ceiling. Aqueduct and Orbital locker pages give the exact spans and exit pockets.

## Proposed LEVEL_DATA metadata

Keep `chunks` as the authoritative static geometry, plus existing name/theme/music/boss. Add stage category, reward index or null, clear field, next stage or null, and the following arrays. Metadata uses plain JavaScript objects; no module/TypeScript facade or external map format is introduced.

| Record | Required fields / meaning |
| --- | --- |
| Permanent | `id`, `kind`, `col`, `floorRow`, `clueRect` in tile cells, optional `gateId`; actor anchor follows support-row convention |
| Gate | `id`, `rect` in tile cells, `weapon` slot, `style`; optional `controls` gimmick ID |
| Control | `id`, `rect` in tile cells, `weapon` slot, `controls` gimmick ID; nonsolid interaction target, separate from gates |
| Gimmick | `id`, `kind`, `rect` or anchors in pixels, `delay` ticks, kind-specific direction/range; optional disable gate ID |
| Platform | Gimmick kind `platform`; `centerX0`, `topY0`, `centerX1`, `topY1`, width32,height8 |

Every ID is unique within its category; permanent IDs are globally unique and come from the [fifteen-item registry](player-upgrades-and-tanks.md). Reject unsupported metadata kind, out-of-bounds rectangles, missing controlled targets and duplicate IDs in the eventual sanity checker. Static chunks and metadata cannot both supply unrelated spawns in the same occupied gate/capsule cell.

For each gated permanent, name its barrier `<permanent-id>-gate` and use that gate's tile rectangle as `clueRect`. The three ungated permanents use these explicit clue rectangles: Reactor heart `(158,4,1,2)` on the upper launch shelf, Glacier health tank `(146,9,1,2)` at its tunnel entrance, and Aqueduct health tank `(66,10,1,2)` beside its lower entrance. Convert clue cells to world pixels for Helmet outlines; do not apply spawn-marker offsets. Gate styles and ordinary visible clues remain stage-authored.

Loaded `L` adds `gates`, `controls`, `gimmicks`, `playAge` and a set of disabled gimmick IDs. Those are map/session state. Do not store open gate rectangles or platform positions in the campaign save. Suppress permanent actors when their saved ID is owned. New permanents have no gravity; ordinary supplies retain existing gravity/drop behavior. Existing spawn markers and camera-based enemy respawn remain valid.

## Dynamic weapon gates

Introduce solid tile value `T_GATE=8` through metadata installation after normal text-map loading. Extend solidity helpers to include it. Gate cells must be empty in the static map before installation. Exclude them from static prerender; draw gate art separately from current tile collision, so opening leaves no painted wall. Do not overload `D`: each stage still has exactly one boss shutter.

All secret passage barriers occupy their **two free rows above support**:

| Supporting floor | Gate occupied rows | Ceiling row | Examples |
| ---: | --- | ---: | --- |
| 6 | 4..5 | 3 | Fire/Ice heart |
| 7 | 5..6 | 4 | Boots, Body, Helmet |
| 8 | 6..7 | 5 | New-stage hearts, Arms |
| 9 | 7..8 | 6 | Ammo locker |

Gate width defaults1 tile. A correct-weapon projectile intersects the passage rectangle, clears those T_GATE cells, marks the gate open, and plays one gate effect. Decorative valve/socket/controller art can extend outside the passage but is not the only hitbox. Wrong weapons deflect under [projectile rules](weapons-and-weaknesses.md). Buster vent accepts slot0 including pellet/charges, not arbitrary specials. Every other weapon gate accepts exactly its named slot; matching gate hits require no additional damage threshold.

Draw enclosures as solid ceiling/back wall/floor; route openings only through the gate. Bound the chamber so Giga cannot jump over a one-tile barrier, come from the opposite side, wall-kick around a decoration or use a nearby platform to bypass it. Opening allows safe return through the same route. A permanent's collection remains saved independently even if a fresh reentry closes its now-unneeded gate.

Controls attached to a fan grille or sediment/steam valve use the same passage-aligned gate rectangle. A matched control may both open the passage and set its referenced gimmick disabled. Magnetic gates accept Gravity orb or field contact. Quake gates expose a supported floor approach at the wave's height; do not embed them under the floor. Spark sockets offer a direct horizontal firing line even if homing favors another enemy. All gate cells clear atomically; never leave an invisible half-barrier.

Optional controllers on the compulsory route use the separate nonsolid `Control` record instead: install no T_GATE cells. Check its rectangle before terrain obstruction. Matching weapon contact disables the named gimmick once for the loaded map, plays a valve effect, and leaves the projectile travelling; wrong weapons neither activate, stop nor deflect at it. A disabled controller cannot consume another cast or award a pickup. For example, Aqueduct controller `water-s6-valve1` occupies tile rectangle `(83,9,1,2)`, accepts Tidal slot6 and disables `water-s6-steam1`. Its art is separate from static terrain. Disabled state survives ordinary retry and resets on fresh map entry; the permanent-item save is unaffected. This distinction keeps optional machinery shutdown from requiring a weapon for main-route passage.

## Deterministic world clock

`L.playAge` starts0 on fresh stage load and every ordinary retry. Increment once per simulation update only during traversal phase `play` with a living player. Freeze during ready, door, bossintro, boss, victory, pause, config and death recovery. Enemy spawns remain camera-based; gimmick records exist across the full loaded map and use this common age even offscreen. Rendering never advances their clocks.

Every load/retry starts with a60-tick safe grace. `delay` is a nonnegative first-cycle delay after grace, **not** a modulo phase added at respawn. Before age60+delay hazards stay inactive and platforms sit at anchor0. Thereafter cycle age is `playAge-60-delay`, modulo the mechanic period. A delay90 creates a90-tick shifted cycle after startup without spawning the player into an active zone. Reset opened gates/disabled valves only on fresh stage entry; an ordinarily retried disabled valve remains disabled despite reset clocks.

## Gimmick contracts

| Kind | Cycle states / geometry | Player interaction |
| --- | --- | --- |
| Fan |150 ticks:0..29 off,30..59 arrow/intake warning,60..149 active | Extra horizontal movement ±.6px/tick within rect; no vertical force/damage |
| Conveyor |Always on after grace; top support cells tagged non-ice | Extra grounded movement ±.5px/tick; none airborne |
| Piston |180:0..44 warning,45..89 extended,90..179 rest | Active authored hitbox deals3; not solid, no crushing death |
| Steam |180:0..44 bubbles/pressure,45..89 jet,90..179 off | Active rect deals3; no solidity; marked Tidal valve may disable |
| Thorn |225:0..44 glowing buds,45..104 extended,105..224 off | Active rect deals3; nonblocking, can be crossed using ordinary invulnerability |
| Platform |240:0..44 anchor0/warn,45..119 travel0->1,120..164 anchor1/warn,165..239 travel1->0 |32x8 one-way support; maximum delta128x/96y; no lethal motion |

Conveyors end on neutral floor before any required edge; never combine conveyor and ice on one supporting cell. Fan contributions from overlapping records sum then clamp to±.6; conveyor contributes once from the support beneath Giga. Apply commands/ride movement, then collision-resolved wind/conveyor extra moveX, then ordinary vertical movement/collision. During Boots air dash retain the extra fan movement; conveyor is inactive because Giga is airborne. No extra force in frozen/auto/hurt/warp/dead states; normal control only.

Warn the full upcoming hazard rectangle, not just an emitter pixel. Piston defaults32x64 from ceiling to above the floor; steam defaults32x64 rising from floor; thorn defaults32x32 across its passage. Stage descriptors override size explicitly where necessary. Contact calls normal `Player.damage(3,sourceX)` and respects existing invulnerability/Body rounding. No timer can create hidden solid geometry around Giga. Design safe waiting pockets outside those rectangles; never require tank consumption to survive a cycle.

Platform endpoints are explicit, bounded by map extent, with stable pads at both ends. Travel uses linear interpolation over75 ticks; warn arrows show next direction during45-tick dwell. Vertical travel is one-way support, not ceiling attachment. Snapshot platform delta before Player update; ride by dx and snap to the updated top while still overlapping, retaining existing descent-only landing. Maintain world motion offscreen; attach/detach visual actors without resetting route phase. Retry reconstructs at anchor0, so a checkpoint must never rely on a platform already parked at anchor1 for immediate survival.

## Checkpoints, boss door and rendering

Use checkpoint markers at supportF11: intro/master96/208, fortress80/176/272. Each has at least3 clear initial columns and safe surrounding terrain. Activation remains crossing its x coordinate, not touching its drawn icon. Late lower/upper branches cannot relocate the respawn point onto an unsafe optional shelf. Door checkpoint stays40px before the shutter at feet176. Ordinary retry closes shutter collision and uses the existing ready/warp sequence; game-over Continue reloads the whole stage.

The arena is the existing16-column BOSS_ROOM: normal floor176, room bounds left+16/right+240/top32. Master/intro B marker315, fortress379; no traversal mechanics or permanent pickups in arena. Keep current door-phase hazard immunity and enemy-shot shutter interception across all shutter states. Stage supplies never spawn inside door cells.

Prerender320/384-wide static terrain into5120x224/6144x224 canvases; gates/hazards/platforms remain separately drawn. Themes use existing lazy sky/parallax caches. Assess loading time and memory in browser before changing the rendering architecture; no chunk renderer rewrite is required by the design.

## Acceptance and failure checks

Verify rows/columns and one start/door/boss marker per map. Inspect every seam both directions. Test ordinary and dash gaps with baseline Giga, full/short jumps, ice stopping, walls and moving supports. Attempt every secret from front/back/below; specifically Reactor's row6 shelf must have row13 recovery underneath to defeat wall-kick bypass. Verify correct/wrong weapon gate hits, static-art removal, collected suppression and disable persistence. Retry each checkpoint at every platform endpoint/hazard phase: the60-tick grace and delay must be safe. Pause/repeated rendering cannot advance clocks. No geometry or timing here has been browser-playtested by this documentation task.
