# Campaign implementation ledger

The campaign redesign is being implemented in dependency order, with one active subagent and one reviewed commit per plan. Luna owns pure implementation; Sol owns work involving level, sprite, interface, and music design.

The pre-existing working tree was preserved in baseline commit `2e63a0b`.

| Plan | Status |
| --- | --- |
| Campaign and saving | Foundation complete; new map/menu integration follows later plans |
| Player upgrades and tanks | Complete shared implementation and assets; placements follow individual stage plans |
| Weapons and weaknesses | Complete shared implementation, assets and semantic checks; new bosses follow stage plans |
| World mechanics | Pending |
| Interface and presentation | Pending |
| 01 Highway Ruins | Pending |
| 02 Magma Foundry | Pending |
| 03 Glacier Base | Pending |
| 04 Storm Reactor | Pending |
| 05 Sky Turbine | Pending |
| 06 Seismic Quarry | Pending |
| 07 Tidal Aqueduct | Pending |
| 08 Overgrown Bioforge | Pending |
| 09 Orbital Array | Pending |
| 10 Citadel Ramparts | Pending |
| 11 Core Works | Pending |
| 12 Zenith Citadel | Pending |
| Integration and validation | Pending |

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
