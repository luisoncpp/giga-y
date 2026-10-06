# Implementation sequence and acceptance matrix

> **Rework note (2026-10-05):** Gate/control requirements, gate clue rectangles and gate checks in this page are superseded by the [obstacles and upgrades rework](obstacles-and-upgrades-rework.md).

**Status: proposed gameplay implementation specification and documentation review protocol.** This package delivers designs; it does not implement these mechanics or claim game playtests passed. Follow the existing [workflow](../../../WORKFLOW.md), [guidelines](../../../GUIDELINES.md) and [documentation update policy](../../../UPDATE.md).

## Baseline and boundaries

Nova Vanguard is a static single-player browser game with classic scripts, shared lexical globals, mutable `G`, Canvas2D and Web Audio. It has no package manifest, build, backend, configured linter, automated test suite or CI. Preserve the current working tree, including uncommitted changes; inspect source at implementation time rather than applying a design against an assumed clean revision. No dependencies, ES-module conversion or TypeScript facade is required.

Current script order is core -> audio -> art -> sprites -> levels -> player -> enemies -> bosses -> bosses2 -> game. Any added actor script must load after its base class and shared helpers, before registry assembly and boot. Keep stage content in levels.js. The design's schemas are plain JavaScript objects, not a parallel authoritative JSON map or an external editor.

The existing maps are152 tiles for intro/fire/ice/elec and176 for final, including16-tile arenas. Targets320/384 exceed twice required horizontal extent. Current health is28 with four weapon slots and five bosses; fifteen collectibles, nine weapons, twelve stage encounters and new machinery are proposed additions. Current door-phase damage/hazard protection and enemy-shot shutter interception already exist and must be preserved. See [current architecture](../../../architecture/README.md) for implemented contracts.

## Workstream order and minimum interfaces

| Order | Workstream / owner | Completion condition |
| --- | --- | --- |
| 1 | Campaign/progress in core.js and game.js | Version-two normalization/migration, fresh save, registry-based unlock/reward and fortress routing |
| 2 | Inventory helpers and Player | Fifteen IDs, derived HP/armor, overflow allocation/use, retry restoration |
| 3 | WPN/PShot and Boss damage | Nine slots, cast identity, caps, terrain/gates, two equal weaknesses |
| 4 | Levels/entities | Gate8 collision/rendering, metadata validation, world clock, six machinery types, configurable platforms |
| 5 | Stage/boss content | Twelve complete chunk arrays, encounters and generated warning poses, master reward references |
| 6 | Menus/HUD/art/audio | All inventory/mission states fit logical resolution and use registry metadata |
| 7 | Integration/documentation | Acceptance matrix completed; current architecture/flows updated to actual delivered behavior |

Inventory functions have one authoritative owner and use existing session `G`: `getMaxHP(progress)`, `ownsCollectible(progress,id)`, `collectPermanent(id)`, `allocateHealthPickup(amount)`, `allocateAmmoPickup(amount)`, `useTank(kind)`. Return allocation/transfer amounts and whether persisted fields changed, so callers produce one save/sound rather than double-counting. Tank kind is health1/health2/ammo; invalid/unowned kinds return zero transfer. Preserve Player.heal as a queue operation; map/drop pickup collection calls the allocation helper before adding only its health portion to that queue.

`loadLevel` installs declared gates/controls/gimmicks/permanents after decoding static tiles. `resetWorldClock` resets playAge/grace/platform anchors without resetting map-open gates, disabled valves or collectible ownership. `updateWorldMechanics` advances living traversal state once per tick and exposes active hitboxes/forces; draw reads those records without mutation. `openGate(id,weapon)` accepts only its authored weapon, changes collision/art together and may disable its controlled record. Nonsolid controls use `activateControl(id,weapon)` to disable the target without changing collision or consuming the projectile. Names express minimum responsibilities; retain existing public helpers where compatible and avoid gratuitous subsystem rewrites.

Stage orchestration obtains category/clear field/reward/nextStage/music from LEVEL_DATA, boss constructor/display sprite from one registry, and weapon UI/cost/palette from WPN. Source owners retain separate responsibilities; do not make menus parse class internals or use a boss name as a stage ID.

## Hardcoded assumptions to replace

| Existing assumption | Locations to trace | Target behavior |
| --- | --- | --- |
| Four weapon entries/pools/cycle limit | player.js, game.js, enemies.js | Iterate WPN; reset nine pools; skip locked entries |
| Three weapon pickup targets | Item.collect in enemies.js | Registry-ordered eligible pool, then ammo tank |
| Fixed28 player HP | Player constructor, HUD, healing | Derived28..44; bounded HUD layout |
| Single `weak` numeric field | Boss.hurt and subclasses | Two weapon indices, guards first, equal4damage/30stun |
| Three-clear allBeaten | game.js selection/story | Eight metadata-defined master clears |
| Four stage portraits / fixed positions | game.js select |3x3 grid and fortress submenu |
| Intro/final special cases imply all else grants weapon | finishStage, stageintro, music/reward UI | Category/reward/next metadata; two fortress clears without weapon-get |
| Four sprite palettes/icons/demos | sprites.js, game.js | Nine palette/icon/demo entries; armor-aware caches |
| Stateless camera-spawn platform clock | Platform and resetSpawns | Loaded-world route record with safe restart and offscreen phase |
| Static terrain covers all solids | loadLevel/prerender/solidAt/move helpers | Gate8 solidity, separately rendered open state |
| Progress saved only on clears; invalid key enables Continue | core.js/title | Valid normalized Continue, permanent/tank writes and immediate New Game save |

Respect source changes made since initial planning. A search result is a starting point, not permission to overwrite unrelated gameplay improvements.

## Requirement traceability

| Requirement / ID | Authoritative specification | Implementation owner | Acceptance outcome |
| --- | --- | --- | --- |
| C01 Twelve-stage campaign | [Campaign](campaign-and-saving.md) +12 [stage pages](../README.md) | game/levels/boss registry | Intro, eight rewards, two new fortress encounters and Zenith ending reachable |
| C02 Minimum2x required length | [World](world-mechanics.md) +screen manifests | levels | Width/start/door calculations exclude branches and arenas |
| C03 Eight free-order masters | Campaign | select/progress/WPN | Two differing clear orders; no weapon/equipment gate on main routes |
| C04 Dual distinct loops | [Weapons](weapons-and-weaknesses.md) | Boss.hurt/subclasses |16 matching pairs; no shared loop neighbor; guards and trajectories correct |
| I01 Eight hearts | [Upgrades](player-upgrades-and-tanks.md) +stage secrets | inventory/Player |28->44 exactly once; no duplicate after replay |
| I02 Four armor parts | Upgrades | Player/art/UI | One air dash; charge thresholds; rounding; local detector |
| I03 Two health/one ammo tank | Upgrades/Campaign | pickups/inventory/save/pause | Empty acquisition, overflow fill, partial use, stable contents |
| W01 Optional marked gates | World/Weapons/stages | loader/PShot/collision | Correct hit opens real passage; wrong weapon/base bypass fails |
| W02 Machinery and platform clock | World/stages | world/entity updates | Full warning, safe grace/offsets, pause/offscreens/retries coherent |
| R01 Full-stage Game Over | Campaign/stages | retry/stage flow | Ordinary death checkpoint, Game Over entire fresh map |
| R02 Legacy earned progress | Campaign | normalization/title | Original clears retained, new five uncleared, no expanded fortress granted |
| U01 Expanded menus/HUD | [Presentation](interface-and-presentation.md) | game/sprites |9weapons,15items,44HP,32bossHP fit256x224 |
| A01 Generated art/audio | Presentation/stages | art/sprites/levels/audio | Readable shapes/anchors, music loops, one sound/update event |

## Dependency-free static checks for future gameplay

Use a small Node validation harness with browser canvas/audio/storage stubs only where required; no npm install or test framework. Evaluate classic scripts in their real order, not as ES modules. Inspect LEVEL_DATA without boot where possible. Test semantic references and progression behavior, not source strings or a second copy of every map constant.

Map checks: every row14/chunk16, total width320/384; one start, one contiguous three-cell shutter run and one B marker; safe CP support; unique metadata IDs; gate rectangles initially empty; finite bounded platform paths; valid theme/song/boss/reward references; and all15 permanent IDs placed exactly once. Length derives from actual loaded start/shutter positions. Hand-authored doc coordinates must match future map data.

Progress/inventory checks: migrate and normalize legacy/partial records, test all-eight gate and sequential fortress unlocks, derive HP once, allocation arithmetic with healQueue, empty/full/partial tanks and positive-transfer saves, and ownership idempotence. Weakness graph checks construct edges from each owner/reward and each boss's two indices; check two8-cycles, distinct targets and no unordered overlap. Geometry/trajectory playability is not established by these reference checks.

Syntax-check each changed JS using `node --check`. This proves parsing only. Preserve the existing absence of a configured lint/package-test/CI command; do not report unconfigured commands as passed.

## Browser acceptance matrix

| Area | Required scenarios |
| --- | --- |
| Campaign/screens | New Game, intro clear, select/reveals, all master orders/replays, fortress locks/auto-next/replays, final ending/title Continue |
| Traversal | Each of252screen entries/joins, ordinary/dash/wall jumps, ice braking, platform endpoints, all CP respawns and shutter phases |
| Secrets | Every front/back/below approach, failed jump recovery, correct/wrong/empty-ammo gate, acquisition/return, restart after open gate, save/replay suppression |
| Combat | Buster baseline and Arms charge, all9weapon fire/state paths (8specials),16weakness contacts, guarded hits, safe warning lanes at arena edges, low-health changes |
| Tanks/healing | Two simultaneous health pickups, pending queue, overflow split, heart capacity growth, partial pause use, full/Buster/empty feedback, all recovery routes |
| Machinery | All cycle states,60grace/delay starts, pause/config freeze, world phase offscreen, moving support stability, disabled-valve retry/fresh reentry |
| Persistence | Old/old-final/partial/malformed/future saves, denied reads/writes, immediate New Game replacement, separate binding key |
| Presentation | Every palette/armor mask/pose mirror, gate art open state, full grid/pause/HUD at256x224, muted warnings, browser console |
| Audio/rendering | Loop joins and transitions, repeated draw at one update tick, mute/pause/charge behavior,5120/6144terrain load cost |

Boss playability checks use base movement/Buster first, then intended fortress loadout (~36HP, Body or partial health tank). They must distinguish 'possible with less margin' from an attack requiring armor or unavoidable damage. In particular44-tick continuous beams need an accessible refuge, not a claim that a shorter base jump lasts the entire beam. Attempt Reactor heart access from below and with repeated wall-kick/dash inputs. Document actual outcomes and unresolved limits.

## Documentation delivery review

For this documentation task, verify19Markdown files,12individual20/24-row manifests (252 total screens), all local links, complete stage identity/secret/attack/recovery/asset/acceptance sections,15unique registry placements and two graph loops. Review actual source references and compare runtime file hashes before/after writing docs. Keep architecture/flows/features as current implementation; add only a proposed-plan navigation entry to docs/README.md. Record review results in the package index, with future browser tasks explicitly unexecuted.

When gameplay is later delivered, update the smallest affected architecture/flow pages, feature inventory, glossary and useful lessons per UPDATE.md, then move completed working-plan material under docs/plans/done/ if appropriate and repair links. Do not make live docs promise mechanics merely because their design is approved. This design package contains no gameplay release, migration execution or deployment.
