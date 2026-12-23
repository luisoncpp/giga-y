# Campaign, menus, saving, death and retry

This page follows screen transitions in [`src/game.ts`](../../src/game.ts). Campaign flags and save helpers are in [`src/core.ts`](../../src/core.ts); stage IDs and boss associations are defined in [`src/levels.ts`](../../src/levels.ts). See [campaign architecture](../architecture/campaign.md) for state and data contracts.

## Boot, title, and new game

1. Boot normalizes Slot 1 (`novavanguard_save`) with `loadGame()` and calls `goTitle()`. The title offers CONTINUE when any of the three slots parses and normalizes successfully. The title first waits for an input event to initialize audio.
2. NEW GAME opens the three-slot picker, initially on the first empty slot. Selecting an occupied/unreadable slot asks REPLACE with CANCEL selected; Back dismisses this prompt or returns from the picker to title without writing. Choosing a slot opens the character screen, where Back returns to the picker and nothing has been written yet. Confirming a character sets `G.saveSlot`, resets progress and lives (2), writes a clean version-three record to that slot, then opens the story. Other slots and input bindings are retained. A failed write preserves the selected slot and in-memory progress and shows `SAVE UNAVAILABLE` for 180 ticks; later successful writes clear the warning.
3. Story lines reveal on a tick timer. `ui_ok` or the 12-second timeout starts the `intro` stage through `goStageIntro('intro')`.
4. CONTINUE opens the same picker, preferring the active valid slot or the first valid slot. Confirm reloads that slot and sets lives to 2. Empty, unreadable or unavailable slots show feedback and leave the picker open. A valid slot enters the Vanguard Base (Trans Server pad, with the beam-in) when `progress.intro` is true; otherwise it runs the intro stage. Continue restores progression, collectible IDs, and tank contents only, not the previously played stage or a live run. The active slot appears below the pause panel.

The intro clear sets `progress.intro`, saves the progress object, and enters the Vanguard Base with its first-visit welcome. `LEVEL_DATA` contains the full target registry, while only definitions with map chunks are launchable. The Trans Server operator opens the eight-slot teleport menu over the base (two rows of four). Progression unlocks masters after intro; confirmation separately rejects missing maps or boss constructors. The fortress missions are not on this grid: the Zenith Gate opens a fortress submenu once all eight masters are cleared (`gateOnline`). Its third row launches the original `final` while fortress1 has no map, and the compatibility finale records `legacyFinal` rather than the expanded `final` clear. The full target registry has eight masters and sequential `fortress1` → `fortress2` → `final` missions. See [Vanguard Base route](#vanguard-base-route).

## Starting and clearing a stage

Selecting a mission sets `G.nextStage` and opens its reveal. After 30 ticks the player may confirm to skip the reveal; otherwise it ends after 190 ticks. `startStage(id)` loads that stage, clears the checkpoint, resets every energy pool to 28, and starts play with a newly constructed player. Starting a cleared stage is allowed and is a fresh run.

During play, `G.phase` moves from ready through traversal and the boss door/intro to boss combat and victory. After boss defeat, the victory presentation reaches `finishStage()` at 330 ticks. That function reads `LEVEL_DATA[id].campaign`, writes the declared clear field, and saves:

- `intro` sets the intro clear and returns to the base (Trans pad).
- A master clear saves its declared field and shows the declared reward slot.
- Fortress1/2 advance to their declared next stage when its map exists. Expanded `final` completion starts the ending.
- In compatibility mode, the original finale saves `legacyFinal` and starts the ending without claiming expanded fortress completion.

Progress is saved to the active `G.saveSlot` at successful stage completion and committed New Game, plus permanent acquisition, actual tank fill/spend, each EX rematch win, and the Zenith Gate activation. It is not written when previewing slots, selecting a stage, entering a checkpoint, dying, collecting ordinary pickups, or returning to title. Slots use `novavanguard_save`, `novavanguard_save_2`, and `novavanguard_save_3`. Versions 1 and 2 migrate in memory and are rewritten when loaded, including Slot 1 at boot; preview does not write. A malformed or unsupported slot cannot be continued and does not affect valid slots. Input bindings share the separate key `novavanguard_input`.

## Pause and configuration route

Pause input works during traversal and the boss fight while Giga is alive, and cancels active charge. One screen holds weapon selection, armor, hearts, tank use and system buttons, and the D-pad moves focus spatially between them; tank transfers keep the game paused and save only positive transfers. The pause menu freezes gameplay updates, including Helmet timing and healing. Selecting CONFIG opens configuration with a return state of `pause`; leaving configuration returns to the still-paused menu. Selecting EXIT STAGE (available once the intro is cleared, including a Highway Ruins replay) returns to the base without recording completion: the Trans pad normally, the Surface Lift after a Highway replay, and the rematch's Simulator pad after an EX rematch (which keeps the HP Giga has and ends the gauntlet run). The base's own pause has no EXIT STAGE; its system row offers CONFIG and RETURN TO TITLE. Weapon selections immediately change Giga's current weapon and resume play. See [controls flow](controls.md) for the remapping interaction.

## Death, lives, and retry

This section describes one player. In [co-op](../architecture/coop.md) the timer below counts from the moment both players are down.

At player death, gameplay continues through the death animation. At `deadT === 170`, `G.lives` is decremented. Since title selection initializes lives to 2 and game over occurs only when the decremented value is less than zero, three deaths in that campaign attempt lead to game over. The HUD clamps a negative life count to zero.

If lives remain, `spawnPlayer(false)` reconstructs Giga at the current `G.checkpoint` or the stage start, clears projectile/effect/entity arrays, and resets boss encounter state. It reinitializes spawn `seen`/entity references but preserves `gone`, so collected map-placed items remain gone; random drops are cleared with actors. Permanent actors are reconstructed from stage metadata only when their saved ID is not owned. Hearts, armor, and tank contents persist in progression; the new `Player` has full derived health and weapon 0, while ammo pools remain as they were. The heal queue is cleared at death. A checkpoint acquired in traversal or the temporary checkpoint set at boss-door entry is session-only. Starting a stage again (including the game-over retry path) calls `startStage()`, reloads the level, clears checkpoint state, and refills weapon ammo but not tanks.

When lives fall below zero, game over offers CONTINUE or RETURN TO BASE (the latter label is TITLE if the intro has not yet been cleared). CONTINUE resets lives to 2 and replays the current `G.stageId` from a fresh stage load; it does not restore a checkpoint or preserve the current run's ammo/weapon. RETURN TO BASE enters the hub with full HP and energy: at the Zenith Gate after a fortress mission, otherwise on the Trans pad. TITLE returns to the title screen. Neither route changes persisted progress.

## Vanguard Base route

The base is a `'hub'` screen (see [campaign architecture](../architecture/campaign.md#vanguard-base)). Entering it is always `startHub(spawn, {refill, hp, welcome, pad})`; the table lists each return into it.

```text
NEW GAME -> slot picker -> (confirm replacement if occupied) -> character -> story -> intro -> (clear) -> HUB (Trans pad, first-visit welcome)
CONTINUE -> slot picker -> intro if uncleared, otherwise HUB (Trans pad, beam-in)
HUB/Trans operator -> teleport overlay -> master -> reveal -> normal stage -> clear -> weapon reward -> HUB (Trans pad)
HUB/Surface Lift -> YES -> intro replay -> clear -> HUB (Trans pad)
HUB/Simulator Bay pad -> YES on EX REMATCH -> beam-out -> intro -> rematch -> win (HP as left) / death (full HP, run ends) / EXIT (run ends) -> HUB (that pad)
HUB/Zenith Gate (online) -> fortress1 -> fortress2 -> final -> ending -> title
pause EXIT STAGE (any stage once intro is cleared) -> HUB (Trans pad; Lift after a Highway replay; launch pad after a rematch)
Game Over -> RETURN TO BASE -> HUB (Zenith Gate after a fortress mission, otherwise Trans pad)
```

- Arriving from a normal stage refills HP and weapon energy. Grid returns and rematch exits keep the HP Giga has.
- Shooting, charging and weapon switching are off in the base. Its pause has read-only weapons, armor/hearts/tanks (subtank use does not count toward gauntlet heals) and CONFIG / RETURN TO TITLE.
- The EX rematch launches the master's own arena at its shutter with the hub HP and weapon energy. Spawns, supply markers, permanents, checkpoint markers and enemy drops are off; Giga takes 1.5× (rounded up) and the boss takes 0.75× (minimum 1). A win records the EX clear, advances the gauntlet and restores nothing. A death returns to the Simulator pad with full HP and energy and costs no lives.
- Gauntlet: eight EX wins on one life, in any order, complete a run and award the four cumulative medal tiers (`gauntlet`, `gauntlet-heal2`, `gauntlet-heal1`, `gauntlet-heal0`) by heal count. Death, a rematch exit, leaving through the Trans Server, Lift or Gate, or returning to title ends the run.
- Achievements are checked when a Heart, armor part or master clear is saved. They announce through a top banner and are saved once; a v2 save that already qualifies gets them silently at load.

## Current recovery limits

- Saved progress is not a run snapshot. Browser reload returns to title; Continue routes only according to the intro clear flag.
- Session retries rebuild the player at full derived health with the default weapon, while preserving current energy, collectible ownership, tank contents, and stage spawn bookkeeping. A full stage retry reloads the level and resets weapon energy, but retains saved collectibles and tank contents.
- The current stage is replayable even when its boss clear flag is already true. Clearing it again rewrites the same progress flag and shows the same reward flow.
- Malformed roots, unsupported future versions, and unavailable storage cannot be continued; CONTINUE remains available when any other slot is valid. A legacy record migrates in memory even if its migration write fails. Selecting another slot requires returning to title; exact run snapshots and slot copying/deletion are not provided.

For stage traversal/checkpoint behavior see [world flow](world.md); for boss defeat timing and damage orchestration see [boss flow](bosses.md).
