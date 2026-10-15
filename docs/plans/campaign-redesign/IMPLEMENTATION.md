# Campaign implementation ledger

The campaign redesign is being implemented in dependency order, with one active subagent and one reviewed commit per plan. Luna owns pure implementation; Sol owns work involving level, sprite, interface, and music design.

The pre-existing working tree was preserved in baseline commit `2e63a0b`.

User feedback requires a [level design rework](DESIGN-REWORK.md). Highway and Foundry are functional checkpoints with design acceptance reopened. Glacier has a verified functional checkpoint; route and secret design remains open. Further stage expansion follows the revised design direction.

| Plan | Status |
| --- | --- |
| Campaign and saving | Foundation complete; new map/menu integration follows later plans |
| Player upgrades and tanks | Complete shared implementation and assets; Arms/Body/Helmet redesign decided in [the rework](gameplay/obstacles-and-upgrades-rework.md); placements follow individual stage plans |
| Weapons and weaknesses | Complete shared implementation, assets and semantic checks; new bosses follow stage plans |
| World mechanics | Complete shared mechanics and assets; weapon gates/controls to be removed and replaced by materials ([rework](gameplay/obstacles-and-upgrades-rework.md)); authored placements follow stage plans |
| Interface and presentation | Complete shared interface, themes and music; stage-specific boss art follows stage plans |
| 01 Highway Ruins | Functional checkpoint complete; level design review reopened |
| 02 Magma Foundry | Vertical slice remade with a new layout and ungated secrets; traversal/secret/recovery checks pass; design direction approved by the user |
| 03 Glacier Base | Redesigned 2026-10-06 (descending 28-row layout); checks pass; awaiting user playtest; art rework pending |
| 04 Storm Reactor | Pending |
| 05 Sky Turbine | Pending |
| 06 Seismic Quarry | Implemented 2026-10-07 (tremor rockfall, boulder rubble, rams, ledges, Seismic Rhino); `check-quarry.cjs` passes; awaiting user playtest; earth art pass done 2026-10-07, awaiting owner review |
| 07 Tidal Aqueduct | Implemented 2026-10-07 (water physics zones, geysers and currents, sluice gates, rafts, Cryo water jet, Tidal Manta); `check-water.cjs` passes; Manta pixel art reworked; environment placeholder art awaits the water art pass and user playtest |
| 08 Overgrown Bioforge | Implemented 2026-10-08 in the working tree: 320×28 swing layout, triggered snappers, brambles, fungus caps, spore updrafts, Verdant Hornet (`hornet.ts`), owner-approved v3 palette art; `check-bioforge.cjs` (structure, real-input route, hazard runtime), `check-hornet.cjs` and `check-all.cjs` (20/20) pass; hidden-room reveal not implemented; awaiting user playtest |
| 09 Jackpot Orbit | Implemented in the working tree 2026-10-09 (not committed; playtest and route acceptance pending): [redesign page](stages/09-jackpot-orbit-redesign.md) (320×28 switchback descent, roulette-wheel gravity wells, Zero-G Lounge low-gravity bay, hologram cards, bumpers; Graviton Beetle encounter class); open questions on the page |
| 10 Citadel Ramparts | Implemented 2026-10-10 in the working tree (uncommitted, not playtested): [redesign page](stages/10-citadel-ramparts-redesign.md) (384×28 escalade; portcullis gates, sally trapdoor and blower gusts; no permanents; Aegis Warden at 32 HP).  `check-ramparts.cjs` covers structure, the main route with and without enemies, the three secret fixtures, negatives, recovery and the Warden fight (Buster and Arms). Deviations: field turret, perch and Walker moved to columns 19 and 21 so plain jumps clear the perch. Full `check-all.cjs` suite passes 22/22 (2026-10-10). Exterior fortress art pass pending; open questions on the page |
| 11 Core Works | Implemented 2026-10-10 in the working tree (uncommitted, not playtested): [redesign page](stages/11-core-works-redesign.md) (384×28 switchback; hard-light bridges, frost runways and flux wells; no permanents). Null Architect (scan beam, blink volley with a flux field, floor wipe) in `src/architect.ts`. `check-stages.cjs` covers the map boot, and `tools/check-works.cjs` covers structure, the real-input main route, the three secrets, skips, recovery, checkpoint retries and the boss fight (wins with 4 of 28 HP at seed 2026). Measured deviations and open playtest items are on the page |
| 12 Zenith Citadel | Planned 2026-10-12, not implemented: [redesign page](stages/12-zenith-citadel-redesign.md) (384×28 loop: Command Halls east, Undercroft west, the Spire climb, the Crown east to the throne; the five fortress machines paired with a laser grid, a new `laser` skin of the timed strike; no permanents). The runtime still loads the 176×14 compatibility map, and Overlord Zenith does not yet follow its contract (bag, warnings, drains) or the page's changes. The owner chose a native pixel-art rework of Zenith (2026-10-13), replacing its procedural sprites. Open questions on the page |
| Integration and validation | Pending |
| Hazards rework | Steps 1–2 implemented for the Foundry (push-out, crushers, steam updrafts, 0.8 belts); Foundry re-verified. Later steps not implemented; see [the hazards rework](gameplay/hazards-rework.md) |
| Weapon obstacles and upgrades rework | Design decided, not implemented; remove gates/controls, add materials, revise Arms/Body/Helmet. See [the rework](gameplay/obstacles-and-upgrades-rework.md) |
| Vanguard Base hub | Implemented in the working tree 2026-10-14 (uncommitted): phases 1a–4, plus the Hunter Command environment through the rework. `check-hub.cjs` covers two floors, Simulator pads, real-input routes and rematch/gauntlet behavior. Phase 0 (checkpoint commit) remains the owner's; dedicated sound effects, finished statues and per-boss EX patterns remain open. See [the plan](gameplay/vanguard-base-hub.md#delivery-phases) |
| Vanguard Base rework | **R1–R6 implemented and verified 2026-10-14 (uncommitted).** Owner selected **A — Hunter Command** from [the candidates](../../references/base-palette-candidates.png) and approved integration. New `base` theme, full interior walls with three hangar windows, sliding bulkhead leaves, native fittings, map wall, spire grips and menu trim; geometry and interactions unchanged. Typecheck/build and **26/26** full checks pass; browser opacity/alpha/palette checks, real-key base traversal and completion-routing fixtures pass with no current runtime errors. [Production evidence and verification limits](../../../assets/vanguard-base-v1/README.md); the owner's window-view follow-up adds native aircraft, a maintenance gantry and vertical registration ([hangar v2](../../../assets/vanguard-base-hangar-v2/README.md), five relevant suites and browser smoke pass). Final art awaits owner review. [Plan](gameplay/vanguard-base-rework.md) |

## Verification

The browser harness at [tools/browser-smoke.html](../../../tools/browser-smoke.html) loads the actual ordered scripts with real Canvas rendering, isolated in-memory storage, and manually advanced simulation. Baseline checks passed for the five existing stages: title rendering, ready/warp, movement, jumping, Buster fire, pause freeze, death retry, fresh restart, and 900 ticks of boss simulation/rendering. Console errors: none.

Smoke checks establish basic runtime integrity, not a full player completion of every route or subjective audio/controller feel. Each implementation entry records additional semantic and affected-behavior checks before committing.

### Campaign and saving

Implemented strict v2 normalization/migration, validated Continue, immediate New Game persistence, storage failure feedback, and metadata-driven clears/rewards/fortress routing. Target campaign identities exist; entries without maps cannot load. During staged delivery the original finale remains playable after all available masters and records `legacyFinal`; expanded fortress clears remain conservative. The presentation/stage plans replace this temporary compatibility path.

Checks: changed JavaScript syntax, eight semantic groups in `node tools/check-campaign.cjs`, `node tools/game-harness.cjs`, all-five-stage browser smoke, clean browser error log, and local documentation links. All passed.

Committed as `bd6bf31`.

### Player upgrades and tanks

Shared implementation complete and playable; individual stage plans install the fifteen authored placements:
- Implemented `js/inventory.js` defining permanent upgrade items registry (`heart-*`, `armor-*`, `tank-*`), derived max HP (up to 44 HP), equipment state, and refillable tanks.
- Player upgrades: Boots (air dash locking direction with proper physics/collision cancel), Arms (faster charge thresholds 24/64, increased max damage), Body (25% damage reduction via rounded formula, lethal tiles intact), Helmet (nearby collectible detector).
- Health and ammo pickup allocation logic: heal queue preservation, overflow spill into owned tanks, single-target ammo replenishment.
- Refillable tanks: usable from the pause menu Equipment/Tanks tab without resuming gameplay, transferring exact deficits and displaying status feedback.
- Reconstructed players properly retain permanent upgrades on respawn/retry.
- Verification checks: all core and upgrade test suites executed cleanly; game scripts validate without runtime errors.

Generated armor is cached lazily by weapon palette and four-bit ownership mask. Pose-local plates, mirrored/flash variants, warp frames, airborne-dash art/trail, fixed pickup sprites, tank fill icons, and acquisition/use sounds are implemented.

Checks: nine semantic upgrade groups, campaign checks, five-map boot harness, five-map real-browser smoke, 1,872 real-Canvas pose checks across nine palettes and sixteen masks, visual inspection of the atlas and full 44-HP equipment pause, and clean browser error log. Atlas checks cover cache identity, dimensions/anchors, mirrored flashes, warp anchors and tank fill states. Audio keys/events were reviewed; listening and actual controller feel remain integration acceptance work.

Completed as `df60d72`, building on the preserved code checkpoint `4139b39`.

### Weapons and weaknesses

Implemented the nine-entry weapon registry, cast limits and shared transformation identity, five new projectile state machines, swept world-interaction hooks, exact circular Gravity contact, and the two eight-boss weakness loops. Existing attacks retain their contracts; gate handling and new boss attack design follow their owning plans. All nine weapons have generated icons/palettes and the five new weapons have animated projectiles, impacts and cast cues. Reward demonstrations share projectile art, use isolated screen coordinates and update-only sound, and clear on transition.

Checks: campaign, upgrade and weapon semantic checks; all-five-map Node boot and real-browser smoke; real-Canvas atlas checks for 26 projectile frames/mirrors, nine icons, radius-40 field and isolated reward transformations; visual review of atlas, Gravity reward and nine-weapon pause; clean browser error log, JavaScript syntax and local documentation links. All passed. Listening and complete player routes remain integration acceptance work.

Committed as `9bb7e3b`.

### World mechanics

Implemented validated map metadata, weapon-specific solid gates and nonsolid controls, session-persistent opens/disables, traversal-only clocks with initial grace, deterministic fans/belts/timed hazards and linear moving platforms. All ten gate styles, nine control symbols, complete warning regions, direction cues and gate/valve sounds are generated and cached. Ordinary retries recreate platforms and reset the clock while preserving gate/control state; a fresh stage resets it.

Checks: seven world semantic groups covering cycle boundaries, both-axis rider carry, offscreen platforms, force/support contracts, damage, swept contacts, atomic openings, circular Gravity contact and metadata failures; campaign/upgrades/weapons checks and five-map boot. Real-Canvas fixture checks passed gate caches/transparency, real collision reopening, nonsolid controls, read-only repeated drawing, disabled-platform freeze/retry and pause. Reviewed active and warning artwork in the browser. Listening and full authored route completion remain integration acceptance work.

Committed as `8b040bb`.

### Interface and presentation

Implemented the wrapped eight-master grid and fortress submenu, map/constructor launch guards, extensible boss display registry, nine-weapon and full-equipment pause layout, scalable boss HUD, five lazy procedural themes and fortress ice art. Added seven expansion tracks, revised final and traversal phrases, complete song notation and pre-initialization mute support. Missing stage content remains guarded while the five existing maps and compatibility finale stay playable. New master portraits are temporary display assets until their individual stage plans.

Checks: all six Node suites, JavaScript syntax, local documentation links and five-map browser smoke passed. Real Canvas review covered the grid, lock feedback, nine weapons, 44-HP equipment, 32-HP boss HUD and terrain/background atlas. The actual synth graph rendered two loops of all eight new/final tracks with finite, nonzero stereo samples. Browser errors: none. Signal validation does not establish subjective music quality; listening and complete player routes remain integration acceptance work.

Committed as `fb224a3`.

### 01 Highway Ruins

Implemented twenty distinct 16x14 authored screens, the exact road gaps/steps/encounters/supplies/checkpoints, shared-clock vertical lift and four generated Goliath warning poses. Goliath now selects nonrepeating shuffled bags with separate 24-tick warnings and exact walk/cannon/missile/jump timelines; low health changes idle only. Added rear guardrails, broken road lips and lift rails. Intro completion unlocks selection without a weapon or permanent reward.

Checks: expanded-map structure/references and all core suites passed. `check-highway.cjs` completed a seeded2026 whole run using actual input, enemies, baseline28HP/Buster, door/entry/fill, boss defeat, victory and selection with8HP remaining, zero deaths, no dash or upgrades and no movement/HP overrides. Three additional arena-only seeds cleared. Focused fixtures passed all four attacks at28/14/13HP, bag boundaries, lift boarding/both waits/return/dismount, checkpoint and boss-room retries, GameOver/Continue fresh reload, and both Icicles triggered then destroyed by falling-phase Buster hits. Section fixtures explicitly position Nova before testing real movement.

Real-Canvas tell checks passed distinct poses, exact mirrors, stable anchors and draw purity/silence; visual review covered all four tells, flashes, road edges and lift. Five-map browser smoke passed without errors. Baseline hanging Icicles on flat floor cannot be shot before triggering; tested falling-phase destruction preserves their existing placement and behavior. Real controller feel/listening remain integration limits.

Committed as `c1ac334`.

### 02 Magma Foundry

Implemented twenty authored screens, two deterministic horizontal carriers, dry lava approaches, coolant/coil clues and sealed Cryo/Gravity vaults for the Heart and Arms. The screen15 Drone moves from238 to239 because its original marker would replace the vault's required rear roof corner. The two carrier chambers intentionally share their specified local geometry. Mantis uses nonrepeating attack bags, four generated warnings and the exact hop/slash/crescent/leap timelines. The existing contrasting fire arrangement is retained.

Checks: shared campaign/upgrades/weapons/world/presentation suites and expanded-stage checks passed. `check-foundry.cjs` completes the actual-enemy seeded2026 baseline28HP/Buster route with no dash, upgrades, deaths or movement/HP overrides, then the normal entry/fill, Mantis defeat with7HP remaining, Blaze reward and selection. Enemy-isolated traversal independently checks all four-tile jumps and both carrier rides. Focused fixtures pass real-input optional ascents, wrong/correct gate hits, collection/save/front return/retry/reload suppression, sealed roof/rear/underside attempts, GameOver/Continue, four bag seeds, exact28/14/13HP attack boundaries and both weaknesses' cancellation while emitted shots survive.

Real Canvas checks passed distinct warning poses, mirrors,46x46/22,46 anchors and silent read-only drawing. Visual review covered all four tells/flash variants, coolant/coil/carrier art and both vault scenes. Five-map browser smoke passed without errors. Section and projectile fixtures explicitly set their starting positions; real controller feel and subjective listening remain integration limits. The upgrade regression fixture now selects the Heart by its permanent ID because carrier actors precede pickups.

Committed as `3d6d2c6`.

### 03 Glacier Base functional checkpoint (superseded 2026-10-06 by the [redesign](stages/03-glacier-base.md))

Sol implemented the original twenty-screen Glacier brief, carrier, tank tunnel/shaft, Blaze Heart vault and Tortoise attack bags, warning art and safe stomp lane. Luna closed the interrupted validation and current-behavior documentation without changing production geometry or boss stats. User feedback reopened level-design acceptance before further stage expansion.

`check-glacier.cjs` passes the real-input actual-enemy baseline28HP/Buster main route at28HP on reaching the shutter, then normal boss entry/fill, Tortoise clear at22HP, Cryo reward and selection. Section fixtures pass the main145-to149 jump avoiding the tank, actual tunnel collection/both exits/save/retry suppression, Heart ascent/Blaze gate/front return/persistence, and all four Icicles triggered by jump then destroyed with falling-phase Buster without damage. Boss fixtures cover28/14/13HP boundaries, four bag seeds, three spin bounces/30 guaranteed recovery, immediate real-landing marks,40px safe lanes including width/jitter at both arena edges, delays24+i*8, both weaknesses/guards/cancellation and preserved delayed shots.

Stage/world/weapon regression checks, changed-script syntax and five-map real-browser smoke passed. Browser errors: none. Tank/Heart geometry and clues were visually reviewed; individual Tortoise pose/pixel inspection and subjective listening remain pending. Functional validation does not approve the repeated route/secret design; follow [the rework direction](DESIGN-REWORK.md).

Committed as `c079576`. Sol is designing the Foundry replacement before Luna implements it.

### Foundry skill-driven vertical-slice revision

Applied the engine-neutral level-design workflow to the in-progress replacement: added a dry carrier rehearsal, removed post-lava steam for a release beat, shortened the main discovery gap, raised the cooling bridge, placed Heart in a dry sump and extended the gantry landing to fix the low-ceiling lift transfer. Preserved the existing main/branch gates, controls, Mantis, saves and campaign contracts.

`check-foundry.cjs` now targets the replacement: full baseline real-enemy traversal/boss/reward, both Heart directions, live lift transfer and timed/valve-assisted Arms, reverse wall-kick entry, recovery, bypass denial and retry/Continue pass. World, upgrades, weapons, stages, presentation and campaign checks pass; unavailable expansion stages remain pending in the structural report. Browser main/branch replays and manual preview are provided by `tools/foundry-playtest.html`; user judgment of level quality remains open.

### Foundry vertical slice remake

User feedback rejected the previous replacement. The layout was remade from scratch with the same music, theme, tiles, backgrounds, Mantis and reward: [vertical slice](stages/02-magma-foundry-vertical.md). All weapon-keyed gates and weapon controls were removed; the Heart (cellar dash jump) and Arms (chimney wall kicks) need only base-kit movement. During validation, a turret standing on the same floor as Nova proved unhittable by the Buster, so turrets moved onto one-tile perches; a hood wall was added below the Arms chimney so a jump from the refuge block reaches a wall. Interior rooms gained a painted rear wall.

Checks: `check-foundry.cjs` passes the enemy-isolated route without damage, the seeded actual-enemy Buster route through Mantis/Blaze/selection, both secrets with save/retry/reload, negative checks (walking jump dies in the cellar slag; plain jump cannot reach the service room), lift/chimney recovery, three checkpoint retries and GameOver/Continue. All other check scripts pass. Browser review covered every section's rendering. Enjoyment and controller feel remain for user playtesting.

The user approved this level-design direction. Remaining stages, and the Highway/Glacier rework, follow it.

### 06 Seismic Quarry

Implemented the [redesign](stages/06-seismic-quarry-redesign.md) from its rectangle, marker and record tables: `quarryRects`/`quarryMarkers`/`quarryChunks()` (the page's grid was compared cell by cell against the authored map; the only difference is one supply moved a tile, see the page), `LEVEL_DATA.earth` (27 crumbling ledges, 8 boulder rams, 5 tremors, the sandstone seal, `heart-earth` and `armor-body`), `quarryHiddenCells` and a placeholder interior back wall. New runtime: the `tremor` gimmick kind (trigger zone, 24-tick tell, timed drops, `TremorStone` rock/boulder actors, `T_RUBBLE` cells with a 360-tick life, re-arm and resets), the `ram` crusher skin, the `ledge` collapse skin and sandstone seal art, six new sounds, and the Seismic Rhino boss (`src/bosses2.ts`) with ten generated poses. UPGRADE_DATA coordinates and the placement registry follow the page. Icicle was left untouched (see the stage page's deviations).

Checks: `check-quarry.cjs` (structure, Rhino unit and real-input fights, the whole route with and without actual enemies through the door, Rhino, Quake Driver reward, save, reload and selection, every secret in and out, recovery, negative skip checks, every checkpoint retry), new tremor/rubble/skin groups in `check-world.cjs`, and the existing checks. `check-vertical.cjs`'s shutter assertion expected a `fillRect` although the shutter art has been blitted since the cropped-shutter change; it now checks the blit. Browser smoke on `earth`: stage and Rhino render, no console errors. Subjective feel, readability and the art pass remain open.

### 07 Tidal Aqueduct

Implemented the [redesign](stages/07-tidal-aqueduct-redesign.md) from its rectangle, marker and record tables: `aqueductRects`/`aqueductMarkers`/`aqueductChunks()` (the page's grid was compared cell by cell against the authored map; the one difference is a supply moved a column, see the page), `LEVEL_DATA.water` (five water zones, five force zones, four channel currents, six sluice gates, two rafts, the cracked valve door, the water jet, `heart-water` and `tank-health-2`), `aqueductHiddenCells` for the Heart tunnel and a placeholder tiled cistern back wall. New runtime: the `physics` gimmick kind with the `water` skin (Nova's gravity ×0.6, fall cap 2.5, horizontal ×0.75 while her centre is submerged; splash droplets and cues; a translucent overlay that redraws every urchin grate), the `geyser` and `current` force skins, the `sluice` crusher skin (with a rider nudge so a head carries a rider cleanly into its slot), the `raft` platform skin, channel-current conveyor art, the `jet` material (Cryo freeze, 240 solid ticks with a 60-tick flash, refused over Nova or an enemy, thawed on retry), six new sounds, a `water` enemy palette, and the Tidal Manta boss (`src/bosses2.ts`) with twelve generated poses. The `water` song already existed in `src/music.ts`. UPGRADE_DATA coordinates and the placement registry follow the page.

Checks: `check-water.cjs` (structure, water physics through real input, geyser/gate/raft timing, Manta unit and real-input fights, the whole route with and without actual enemies through the door, Manta, Tidal Burst reward, save, reload and selection, every secret in and out, recovery, negative skip checks, every checkpoint retry), new water/jet/skin groups in `check-world.cjs`, `check-stages.cjs` entries for the water map, and the existing checks. Environment art is a functional placeholder pass for the water art agent to replace. Manta now uses the approved generated pixel rework ([assets and validation](../../../assets/tidal-manta-rework-v1/README.md)).
