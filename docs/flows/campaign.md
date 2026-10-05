# Campaign, menus, saving, death and retry

This page follows screen transitions in [`src/game.ts`](../../src/game.ts). Campaign flags and save helpers are in [`src/core.ts`](../../src/core.ts); stage IDs and boss associations are defined in [`src/levels.ts`](../../src/levels.ts). See [campaign architecture](../architecture/campaign.md) for state and data contracts.

## Boot, title, and new game

1. Boot normalizes `novavanguard_save` with `loadGame()` and calls `goTitle()`. The title offers CONTINUE only when parsing and normalization succeed. The title first waits for an input event to initialize audio.
2. NEW GAME sets lives to 2, replaces progress with a clean version-two record, writes it immediately, then opens the story. A failed write preserves in-memory progress and shows `SAVE UNAVAILABLE` for 180 ticks; later successful writes clear the warning.
3. Story lines reveal on a tick timer. `ui_ok` or the 12-second timeout starts the `intro` stage through `goStageIntro('intro')`.
4. CONTINUE sets lives to 2 and calls `loadGame()` again. It enters stage select when `progress.intro` is true; otherwise it runs the intro stage. Continue restores progression, collectible IDs, and tank contents only, not the previously played stage or a live run.

The intro clear sets `progress.intro`, saves the progress object, and enters stage select. `LEVEL_DATA` contains the full target registry, while only definitions with map chunks are launchable. Selection displays a wrapped 3×3 grid with eight masters and a fortress center. Progression unlocks masters after intro; confirmation separately rejects missing maps or boss constructors. Clearing every map-backed master opens the compatibility fortress submenu while fortress1 has no map. Its third row launches the original `final`; up/down wraps over all three rows and Back returns to the center. Once fortress1 has a map, the center permanently requires all eight master clears. Its completion records `legacyFinal`, leaving the expanded `final` clear flag for the fortress sequence. The full target registry has eight masters and sequential `fortress1` → `fortress2` → `final` missions.

## Starting and clearing a stage

Selecting a mission sets `G.nextStage` and opens its reveal. After 30 ticks the player may confirm to skip the reveal; otherwise it ends after 190 ticks. `startStage(id)` loads that stage, clears the checkpoint, resets every energy pool to 28, and starts play with a newly constructed player. Starting a cleared stage is allowed and is a fresh run.

During play, `G.phase` moves from ready through traversal and the boss door/intro to boss combat and victory. After boss defeat, the victory presentation reaches `finishStage()` at 330 ticks. That function reads `LEVEL_DATA[id].campaign`, writes the declared clear field, and saves:

- `intro` sets the intro clear and returns to select.
- A master clear saves its declared field and shows the declared reward slot.
- Fortress1/2 advance to their declared next stage when its map exists. Expanded `final` completion starts the ending.
- In compatibility mode, the original finale saves `legacyFinal` and starts the ending without claiming expanded fortress completion.

Progress is saved at successful stage completion and New Game, plus permanent acquisition and actual tank fill/spend. It is not written when selecting a stage, entering a checkpoint, dying, collecting ordinary pickups, or returning to title. `novavanguard_save` stores the normalized version-two progress record. Legacy saves migrate the original four flags; malformed roots and future versions do not expose Continue. The separate input-binding key is `novavanguard_input`.

## Pause and configuration route

Pause input works during traversal and the boss fight while Nova is alive, and cancels active charge. The three tabs separate weapon selection, equipment/tank use, and system actions; tank transfers keep the game paused and save only positive transfers. The pause menu freezes gameplay updates, including Helmet timing and healing. Selecting CONFIG opens configuration with a return state of `pause`; leaving configuration returns to the still-paused menu. Selecting EXIT STAGE (available after the intro clear, except while playing intro) returns to stage select without recording completion. Weapon selections immediately change Nova's current weapon and resume play. See [controls flow](controls.md) for the remapping interaction.

## Death, lives, and retry

At player death, gameplay continues through the death animation. At `deadT === 170`, `G.lives` is decremented. Since title selection initializes lives to 2 and game over occurs only when the decremented value is less than zero, three deaths in that campaign attempt lead to game over. The HUD clamps a negative life count to zero.

If lives remain, `spawnPlayer(false)` reconstructs Nova at the current `G.checkpoint` or the stage start, clears projectile/effect/entity arrays, and resets boss encounter state. It reinitializes spawn `seen`/entity references but preserves `gone`, so collected map-placed items remain gone; random drops are cleared with actors. Permanent actors are reconstructed from stage metadata only when their saved ID is not owned. Hearts, armor, and tank contents persist in progression; the new `Player` has full derived health and weapon 0, while ammo pools remain as they were. The heal queue is cleared at death. A checkpoint acquired in traversal or the temporary checkpoint set at boss-door entry is session-only. Starting a stage again (including the game-over retry path) calls `startStage()`, reloads the level, clears checkpoint state, and refills weapon ammo but not tanks.

When lives fall below zero, game over offers CONTINUE or STAGE SELECT (the latter label is TITLE if the intro has not yet been cleared). CONTINUE resets lives to 2 and replays the current `G.stageId` from a fresh stage load; it does not restore a checkpoint or preserve the current run's ammo/weapon. STAGE SELECT returns to select if intro is cleared, otherwise to title. Neither route changes persisted progress.

## Current recovery limits

- Saved progress is not a run snapshot. Browser reload returns to title; Continue routes only according to the intro clear flag.
- Session retries rebuild the player at full derived health with the default weapon, while preserving current energy, collectible ownership, tank contents, and stage spawn bookkeeping. A full stage retry reloads the level and resets weapon energy, but retains saved collectibles and tank contents.
- The current stage is replayable even when its boss clear flag is already true. Clearing it again rewrites the same progress flag and shows the same reward flow.
- Malformed roots, unsupported future versions, and unavailable storage hide CONTINUE. A legacy record migrates in memory even if its migration write fails.

For stage traversal/checkpoint behavior see [world flow](world.md); for boss defeat timing and damage orchestration see [boss flow](bosses.md).
