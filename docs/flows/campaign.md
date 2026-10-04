# Campaign, menus, saving, death and retry

This page follows screen transitions in [`js/game.js`](../../js/game.js). Campaign flags and save helpers are in [`js/core.js`](../../js/core.js); stage IDs and boss associations are defined in [`js/levels.js`](../../js/levels.js). See [campaign architecture](../architecture/campaign.md) for state and data contracts.

## Boot, title, and new game

1. Boot loads `novavanguard_save` with `loadGame()`, fills absent default flags, and calls `goTitle()`. The title offers CONTINUE when `hasSave()` sees a nonempty save key. The title first waits for an input event to initialize audio.
2. NEW GAME sets lives to 2, replaces in-memory progress with the initial `intro`/three-boss flags set false, then opens the story. It does not immediately write or delete the save key.
3. Story lines reveal on a tick timer. `ui_ok` or the 12-second timeout starts the `intro` stage through `goStageIntro('intro')`.
4. CONTINUE sets lives to 2 and calls `loadGame()` again. It enters stage select when `progress.intro` is true; otherwise it runs the intro stage. Continue restores flags only, not the previously played stage or a live run.

The intro clear sets `progress.intro`, saves the progress object, and enters stage select. Stage select offers `fire`, `ice`, and `elec` at all times. Clearing `mantis`, `tortoise`, and `serpent` (the corresponding boss-key flags) makes the `final` stage selectable as Zenith Citadel. Stage IDs are `intro/fire/ice/elec/final`; boss keys are `goliath/mantis/tortoise/serpent/zenith`.

## Starting and clearing a stage

Selecting a mission sets `G.nextStage` and opens its reveal. After 30 ticks the player may confirm to skip the reveal; otherwise it ends after 190 ticks. `startStage(id)` loads that stage, clears the checkpoint, resets every energy pool to 28, and starts play with a newly constructed player. Starting a cleared stage is allowed and is a fresh run.

During play, `G.phase` moves from ready through traversal and the boss door/intro to boss combat and victory. After boss defeat, the victory presentation reaches `finishStage()` at 330 ticks. That function writes progress and saves:

- `intro` sets the intro clear and returns to select.
- `fire`, `ice`, or `elec` resolves `LEVEL_DATA[id].boss` to the cleared boss key, saves that flag, then shows its weapon reward. Confirm after the 90-tick minimum returns to select.
- `final` sets the `final` flag and saves, then starts the ending. Confirm after 300 ticks returns to title.

Progress is therefore saved at successful stage completion, not when selecting a stage, entering a checkpoint, dying, or starting NEW GAME. `novavanguard_save` stores the progress object only. `hasSave()` checks key presence rather than validating JSON; read/write/parse failures are silently caught. The separate input-binding key is `novavanguard_input`.

## Pause and configuration route

Pause input works during traversal and the boss fight while Nova is alive. The pause menu freezes gameplay updates. Selecting CONFIG opens configuration with a return state of `pause`; leaving configuration returns to the still-paused menu. Selecting EXIT STAGE (available after the intro clear, except while playing intro) returns to stage select without recording completion. Weapon selections immediately change Nova's current weapon and resume play. See [controls flow](controls.md) for the remapping interaction.

## Death, lives, and retry

At player death, gameplay continues through the death animation. At `deadT === 170`, `G.lives` is decremented. Since title selection initializes lives to 2 and game over occurs only when the decremented value is less than zero, three deaths in that campaign attempt lead to game over. The HUD clamps a negative life count to zero.

If lives remain, `spawnPlayer(false)` reconstructs Nova at the current `G.checkpoint` or the stage start, clears projectile/effect/entity arrays, and resets boss encounter state. It reinitializes spawn `seen`/entity references but preserves `gone`, so collected map-placed items remain gone; random drops are cleared with actors. The same level object and energy pools remain; the new `Player` has full health and weapon 0. A checkpoint acquired in traversal or the temporary checkpoint set at boss-door entry is session-only. Starting a stage again (including the game-over retry path) calls `startStage()`, reloads the level, clears checkpoint state, and refills ammo.

When lives fall below zero, game over offers CONTINUE or STAGE SELECT (the latter label is TITLE if the intro has not yet been cleared). CONTINUE resets lives to 2 and replays the current `G.stageId` from a fresh stage load; it does not restore a checkpoint or preserve the current run's ammo/weapon. STAGE SELECT returns to select if intro is cleared, otherwise to title. Neither route changes persisted progress.

## Current recovery limits

- Saved progress is not a run snapshot. Browser reload returns to title; Continue routes only according to the intro clear flag.
- Session retries rebuild the player at full health with the default weapon, while preserving current energy and stage spawn bookkeeping. A full stage retry reloads the level and resets both.
- The current stage is replayable even when its boss clear flag is already true. Clearing it again rewrites the same progress flag and shows the same reward flow.
- A present but malformed save key may show CONTINUE; failed loading then leaves the current in-memory flags in place and route selection uses those flags.

For stage traversal/checkpoint behavior see [world flow](world.md); for boss defeat timing and damage orchestration see [boss flow](bosses.md).
