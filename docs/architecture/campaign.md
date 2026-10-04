# Campaign and menus

`js/game.js` owns screen transitions, campaign menus, stage completion, pause, retry, ending, and the in-game HUD. It dispatches each `G.state` through `STATES`; `js/core.js` owns the shared `G` object and localStorage helpers. Stage definitions and their authoritative IDs/boss associations live in [`js/levels.js`](../../js/levels.js), and weapon unlock checks are in [`js/player.js`](../../js/player.js).

## Campaign identifiers and progress

Campaign stage IDs are `intro`, `fire`, `ice`, `elec`, and `final`. Their `LEVEL_DATA[id].boss` values are boss keys, a distinct namespace: `goliath`, `mantis`, `tortoise`, `serpent`, and `zenith`. `STAGES` in `game.js` lists only the four selectable missions: `mantis` → `fire`, `tortoise` → `ice`, `serpent` → `elec`, and `zenith` → `final`. The introductory `intro` stage is launched separately and is not one of the stage-select portraits.

`G.progress` is the progression record. Completing `intro` sets `intro`; clearing one of the three elemental stages sets the corresponding boss-key field (`mantis`, `tortoise`, or `serpent`); clearing `final` sets `final`. The final clear flag is recorded but does not control an unlock. `allBeaten()` checks only the three elemental boss flags, which unlock the Zenith Citadel selection. The pause-menu exit depends on the intro clear flag and current stage instead. `hasWeapon(i)` in `player.js` uses elemental boss flags to unlock Blaze Arc, Cryo Shield, and Spark Seeker; Nova Buster is always available.

`G.progress` is serialized as JSON under localStorage key `novavanguard_save`. `saveGame()` writes it only after stage completion. `loadGame()` merges a parsed object into the current progress object; `hasSave()` checks only whether a nonempty value exists under that key. Storage, parse, and write failures are caught silently. Thus an invalid but present value can expose CONTINUE even though `loadGame()` returns false, and a new game does not erase or overwrite the stored record until a stage is cleared. Input bindings use the separate `novavanguard_input` key and are persisted by `Input` in `js/core.js`.

This is progression persistence, not a resumable run: the save contains no current stage, position, checkpoint, lives, health, selected weapon, ammo, or world state. Continue loads flags and goes to stage select when `progress.intro` is true, otherwise it starts the intro. Replaying a cleared selectable stage is allowed. Starting any stage loads a fresh level, clears the checkpoint, refills all four energy pools to 28, and creates a new player at full health with weapon 0. A death within a stage decrements lives and reconstructs the player at the session checkpoint or stage start; this also resets health and weapon to defaults, while retaining the current energy pools and stage's spawn bookkeeping. Those values are transient and are discarded when a stage is started again.

## Screen and phase ownership

`G.state` is the screen/menu mode: `title`, `story`, `select`, `stageintro`, `play`, `pause`, `weaponget`, `gameover`, `ending`, or `config`. Gameplay sequencing is separately held in `G.phase`: `ready`, `play`, `door`, `bossintro`, `boss`, or `victory`. A screen update and draw pair is registered in `STATES`; transitions are ordinary state assignments and helper calls such as `goTitle`, `goSelect`, `goStageIntro`, and `startStage`.

The initial title waits for an input event to initialize audio, then offers NEW GAME and CONFIG, plus CONTINUE when `hasSave()` is true. Selecting NEW GAME replaces in-memory progress with the four initial flags and shows the story; it does not immediately save. The story advances one line every 30 ticks, can be dismissed with `ui_ok`, and automatically advances after 12 seconds of simulation ticks. Both NEW GAME and CONTINUE set `G.lives` to 2. Title interaction uses menu actions; see [the controls architecture](controls.md) for binding and fallback behavior.

Stage select always allows the first three elemental missions, regardless of their clear flags. Zenith is reachable with down only after all three elemental bosses are cleared; an attempted confirm while locked gives feedback without launching a stage. `G.selCur` remains transient in memory between visits. A selection goes through a boss/mission reveal; confirm can skip it after 30 ticks, otherwise it completes at 190 ticks. Selecting any mission starts a fresh run of that stage.

At stage completion, the victory phase waits 330 ticks after boss defeat before `finishStage()` records progress. Intro completion returns to select; an elemental boss completion writes its progress flag and enters the weapon-acquired screen; final completion writes `final` and starts the ending crawl. The weapon screen waits more than 90 ticks before `ui_ok` returns to stage select. The ending returns to title only after more than 300 ticks and confirmation. Returning to title does not clear progress.

## Runtime HUD and pause

The play HUD shows player health and lives, the active special weapon's energy when weapon index is above zero, and boss health through boss intro, fight, and victory phases. Lives are displayed clamped to zero even after the internal counter becomes negative. Pause is accepted only during traversal (`G.phase === 'play'`) or the boss fight (`'boss'`), and is ignored while the player is dead. It stops charge audio and freezes gameplay updates while the pause screen is active.

Pause lists unlocked weapons, CONFIG, and—only after the intro clear and outside the intro stage—EXIT STAGE. Choosing a weapon returns to play and applies it to the current player. Back resumes play. CONFIG stores `ret: 'pause'` and returns to the paused screen; the world resumes only when the player backs out of pause. EXIT STAGE returns directly to stage select without changing progress; it does not count as a clear. The weapon menu also displays lives and special-weapon energy.

## Data contracts and boundaries

- `STAGES` in `game.js` connects portrait boss keys to stage IDs. Use the `stage` property with `goStageIntro()`/`loadLevel()` and the `key` property for progress/boss/weapon lookup.
- `LEVEL_DATA` in `levels.js` owns each stage's name, theme, music, chunks, and boss key. Boss registry constructors are keyed by `BOSS_TYPES` names, not stage IDs.
- `finishStage()` maps the active `G.stageId` through `LEVEL_DATA[id].boss` before setting boss progress and choosing the weapon reward. The intro and final branches are special-cased.
- Lives, checkpoints, player health/weapon, ammo, phase, and actors are session state on `G`; only progress and input bindings are stored. Save helpers intentionally swallow browser storage errors.
- `spawnPlayer(fresh)` currently does not use its `fresh` argument. Fresh stage creation and checkpoint respawn differ because `startStage()` reloads the level and refills energy, while `spawnPlayer()` reconstructs the player and actor arrays against the existing level/session. `resetSpawns()` clears each spawn's entity reference and `seen` flag, but preserves `gone`; collected map-placed items stay gone after a death retry. Random drops have no spawn record and are cleared with actor arrays.

See [the campaign flow](../flows/campaign.md), [world architecture](world.md), and [player/combat architecture](player-combat.md) for stage/checkpoint and combat details.
