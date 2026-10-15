# Vanguard Base hub

**Status: proposal (2026-10-10), implementation plan completed 2026-10-13, implemented in the working tree 2026-10-14 (uncommitted) for phases 1a–4 with the Hunter Command environment integrated through R4–R5 of the rework.** Built: the hub engine, routing and save v3, rooms, residents, the Nurse, the Simulator with EX rematches and gauntlet medals, achievements and the Trophy Gallery. Open: phase 0 (the owner's checkpoint commit), dedicated base sound effects (phase 5), finished statues and the per-boss EX patterns (phase 6). See [the architecture notes](../../../architecture/campaign.md#vanguard-base) for the code map and [`tools/check-hub.cjs`](../../../../tools/check-hub.cjs) for the checks. **Rework implemented 2026-10-14:** the [Vanguard Base rework](vanguard-base-rework.md) replaces this page's layout, the Simulator console and grid, and phase 5's `base` art. A walkable base in the style of the *Mega Man Zero 2* Resistance Base, reached after Highway Ruins. It replaces the menu-only stage select as the place the player returns to between missions. The 3×3 grid and the fortress submenu stay in the code; the hub opens them from in-world machines. This page is a plan. Nothing here describes current behavior; see [campaign architecture](../../../architecture/campaign.md) for that.

**Supersedes:** the approved decision "No master rematch gauntlet" in the [package index](../README.md#approved-campaign-decisions) (owner request, 2026-10-10), and the campaign-and-saving rule that clears and pause exits return to `select`.

## Goals

| # | Requested feature | Hub element |
| --- | --- | --- |
| 1 | Teleport to the robot masters' stages | **Trans Server** room: an operator console opens the existing 3×3 grid, and Nova beams out from the pad |
| 2 | Room of unlocked trophies | **Trophy Gallery**: pedestals with boss statues and collection awards |
| 3 | Rematch beaten bosses with extra difficulty | **Combat Simulator**: a console lists beaten robot masters and starts an EX fight; no lives lost, no automatic healing, one-life gauntlet achievements |
| 4 | NPCs that say "blah, blah, blah" | Six base residents along the concourse |
| 5 | Return to the starting area | **Surface Lift** at the west end: replays Highway Ruins (`intro`) |
| 6 | Zenith fortress teleporter, inactive at first | **Zenith Gate** at the east end: dead until all eight masters are cleared |
| 7 | Healing woman by the rematch door (Zelda II easter egg) | **Nurse's door**, immediately east of the Simulator door |

**Starting area** means Highway Ruins, the intro stage (owner, 2026-10-10).

## Look and feel (MMZ2 reference)

- **Interior base, not an outdoor stage.** Dim steel corridors, teal monitor light, cable runs, crates and sliding door frames, as in the Resistance Base. No enemies, no hazards, no pits.
- **Doors you enter with UP.** Each room is entered through a framed door: stand in front and press `up`. The screen fades out, Nova appears inside, and it fades in. This is the MMZ2 room model and keeps every room one screen tall.
- **Talk with UP.** A small ▲ marker bobs over anything Nova can use or talk to. Pressing `up` opens a bottom dialog box (MMZ-style: name tag, typed text, ▼ to advance with `ui_ok`). Movement is locked while the box is open.
- **No shooting in the base.** As in the Zero series, `shoot`, charge and weapon switching are ignored in the hub, so NPCs cannot be shot. Pause still works.
- Art follows the [art direction](../../../architecture/art-direction.md) and the `stage-art` skill; a new `base` theme needs owner approval before production art, like every stage palette.

## Layout

One hub map, 14 rows (one screen tall), floor at row 11 (y176) in every room. Rooms are separate regions of the same map, divided by solid walls; the camera clamps to the room Nova is in. Column numbers are global tiles and are a starting point for the layout pass, not final.

```text
 CONCOURSE (cols 0..79, five screens)
 west                                                                                         east
 [LIFT]  npc  npc  [TRANS]  npc  npc  [TROPHY]  npc  [SIM][NURSE] woman   npc   guard  [ZENITH GATE]
  c2-5   c9   c15   c22     c27  c32   c37      c43   c50  c53    c55     c61   c68     c70-78
                     |                  |              |    |
                     v                  v              v    +--> fade to black, heal, fade in (no room)
 TRANS SERVER        TROPHY GALLERY      COMBAT SIMULATOR
 cols 82..97         cols 100..147       cols 150..165
 (one screen)        (three screens)     (one screen)
```

| Room | Contents |
| --- | --- |
| Concourse | Surface Lift pad (west), six NPCs, three room doors, the Nurse's door with the woman beside it, the Zenith Gate (east, 4×6 tiles, behind a short ramp so it reads as the destination) |
| Trans Server | Operator at a console, a large circular teleport pad, a wall of eight stage monitors (lit for cleared masters) |
| Trophy Gallery | Two tiers of pedestals: a floor row and a raised gallery reached by 32 px steps. Nothing to jump for beyond that |
| Combat Simulator | A console, a glass observation window onto a holographic grid, a pad |

Nova arrives in the Trans Server room on the pad (beam-in) after every mission and on Continue. The Simulator door and the Nurse's door are side by side (cols 50 and 53) so the healing is offered right where a rematch begins and ends.

## Elements

### 1. Trans Server (master stages)

- Talking to the operator opens the existing `select` grid. Its center cell becomes **RETURN** (back to the hub) instead of the fortress emblem; the fortress submenu moves to the Zenith Gate.
- Choosing a master runs the existing boss reveal, then a beam-out from the pad, then `startStage()`. `ui_back` on the grid returns to the hub with Nova standing at the console.
- The operator is the one NPC with real text: a first-visit welcome after the intro, and "SELECT A DESTINATION." afterwards.

### 2. Trophy Gallery

A pedestal per trophy. Walking up to one shows its name and how it was earned; locked pedestals show a dark silhouette and `???`. Trophies are derived from the save; only EX wins and gauntlet achievements need new fields (see [Save](#save)).

| Trophy | Count | Unlocked by | Display |
| --- | --- | --- | --- |
| Boss statue | 9 (Goliath + eight masters) | Clear flag | The boss sprite remapped to a bronze statue ramp |
| EX statue | 8 (masters only) | EX rematch win | Same statue in a gold ramp with a star plinth |
| Fortress statue | 3 (Warden, Architect, Zenith) | `fortress1`, `fortress2`, `final` (or `legacyFinal`) | Bronze statue; added when each boss has a sprite |
| Heart Core display | 1 | `all-hearts` [achievement](#achievements) | Case with eight heart slots, filled per Heart owned |
| Armor display | 1 | `full-armor` achievement | Nova armor stand that gains each owned part |
| Generals' plaque | 1 | `all-masters` achievement | Plaque above the eight bronze statues; its eight lamps light per master cleared |
| Tank display | 1 | All three tanks | Three tanks, lit when owned |
| Gauntlet medals | 4 | [Gauntlet](#gauntlet-runs-and-achievements) achievements | Medal case: bronze (no death), silver (≤2 heals), gold (≤1 heal), platinum (no heals) |
| Base Champion | 1 | All eight EX statues | Large plaque at the end of the gallery |

Partial displays (hearts, armor, tanks, the plaque's lamps) show progress even when locked, which doubles as the [upgrade feedback](upgrade-feedback.md#6-lasting-record) "lasting record".

### 3. Combat Simulator (EX rematches)

- **Robot masters only.** The console opens the eight-master portrait grid; a slot is selectable once that master's ordinary clear is set, and blank before. Goliath (Highway Ruins) and the fortress bosses (Warden, Architect, Zenith) are never in the Simulator. The grid also shows the current [gauntlet run](#gauntlet-runs-and-achievements): a lit mark on each master beaten in this run and the run's heal count.
- **Arena:** a rematch loads the boss's own stage with `loadLevel(id)` and starts Nova at the **shutter checkpoint**: `{x: door.col*16 - 40, y: (door.bot + 1)*16}`, the point `updatePlay()` already records as the retry checkpoint when Nova reaches the shutter. Every master stage has it, so no per-stage start data is needed; Nova walks 40 px right into the normal door sequence and boss intro. This reuses each arena exactly (Manta's water, Beetle's gravity patch, Hornet's seed pods, arena back walls) instead of rebuilding eight arenas. Ordinary enemy spawns, supply markers, permanent pickups, checkpoint markers and enemy drops are suppressed in a rematch; world gimmicks keep running. See the [rematch contract](#rematch-contract).
- **EX rules** (proposed values, tune per boss in playtest):

| Lever | Rule | Owner |
| --- | --- | --- |
| Boss durability | Damage the boss takes ×0.75, rounded up, minimum 1; applied after weakness damage | `Boss` damage path in `src/bosses.ts` (`dmgMod` already exists) |
| Boss damage | Contact and boss-shot damage ×1.5, rounded up | `Boss.dmg` and `EShot` creation while `G.rematch` is set |
| Pace | Each boss's idle gaps ×0.75 | Per-boss constant, added boss by boss |
| EX pattern | One added or upgraded attack per boss from 50% HP | Per-boss, designed with each boss page |
| Look | EX palette (darker body, red trim) and an `EX` tag under the boss bar | Boss sprite tint; `drawHUD()` |

- **HP carries in and out; no automatic healing.** Nova enters a rematch with her current hub HP and weapon energy instead of the usual stage refill, and a win restores nothing: she leaves the arena with whatever HP and energy she had at the end of the fight. The only ways to recover are the [Nurse](#7-the-nurse-zelda-ii-easter-egg) and the tanks. Ordinary stage starts keep the refill.
- **No lives are lost.** Rematches never touch `G.lives`, and there is no Game Over. Dying returns Nova to the hub in front of the Simulator door with full HP and energy (the death has already ended the gauntlet run, so this free restore earns nothing).
- **Outcomes:** a win records the EX clear, updates the gauntlet run, shows a short `EX CLEAR` card (no weapon reward), and returns Nova to the hub in front of the Simulator door. Pause EXIT returns to the hub with HP unchanged and counts as abandoning the fight (it ends the run, like a death).

#### Gauntlet runs and achievements

A **gauntlet run** tracks the masters beaten in EX rematches on one life, in any order. It is session state (`G.gauntlet = { beaten: Set of boss keys, heals: number }`), shown on the Simulator console.

- **Starts** with the first EX win when no run is active.
- **Advances** with each EX win over a master not yet beaten in this run. Re-fighting a master already beaten in the run is allowed but adds nothing.
- **Counts a heal** for each Nurse visit that restores anything and each health-tank transfer (one per transfer, however large) while the run is active. The ammo tank is not a heal.
- **Ends** (silently reset) when Nova dies in a rematch, exits a rematch from pause, leaves the hub through the Trans Server, Surface Lift or Zenith Gate, or returns to the title. A reload ends it too, since HP is not saved.
- **Completes** when all eight masters are in `beaten`. The game then awards, at once, every achievement the run qualifies for, shows a medal card, and resets the run:

| Achievement ID | Name (placeholder) | Condition at completion |
| --- | --- | --- |
| `gauntlet` | IRON WILL | All eight on one life, any number of heals |
| `gauntlet-heal2` | FIELD MEDIC | All eight on one life, at most 2 heals |
| `gauntlet-heal1` | LAST AID | All eight on one life, at most 1 heal |
| `gauntlet-heal0` | UNTOUCHABLE | All eight on one life, no heals |

Tiers are cumulative: a no-heal run also awards the three easier ones. They appear as the gauntlet medals in the Trophy Gallery.

## Achievements

One registry, `ACHIEVEMENTS` in `src/hub.ts`, holds every achievement: ID, placeholder name, condition and trophy. Earned IDs are saved in `achievements` (see [Save](#save)), so each one is announced exactly once.

| ID | Name (placeholder) | Condition | Mode | Earned when |
| --- | --- | --- | --- | --- |
| `all-hearts` | HEART OF STEEL | Own all eight Heart cores (max HP 44) | Campaign | The eighth Heart is collected, inside its stage |
| `full-armor` | VANGUARD ARMOR | Own Boots, Arms, Body and Helmet | Campaign | The fourth armor part is collected, inside its stage |
| `all-masters` | GENERALS' BANE | Clear all eight robot masters in their normal stages | Campaign | The eighth master clear is saved |
| `gauntlet` | IRON WILL | Eight EX wins on one life | Rematch | [Gauntlet](#gauntlet-runs-and-achievements) completion |
| `gauntlet-heal2` | FIELD MEDIC | ...with at most 2 heals | Rematch | Same |
| `gauntlet-heal1` | LAST AID | ...with at most 1 heal | Rematch | Same |
| `gauntlet-heal0` | UNTOUCHABLE | ...with no heals | Rematch | Same |

- **Campaign achievements are checked against the save**, so they cannot drift from it: `heartCount()`, owned armor IDs from `src/inventory.ts`, and `allMastersCleared()`. Rematch wins never count toward `all-masters`.
- **Announcement:** a nonblocking top banner, `ACHIEVEMENT  HEART OF STEEL`, with a short sting, for 150 ticks. A Heart or armor achievement queues after that pickup's own banner (and after its acquisition hold, if the [upgrade feedback](upgrade-feedback.md) proposal is built). `all-masters` shows on the weapon reward screen of the eighth master, before the hub's Zenith Gate activation event. Gauntlet medals use their own medal card.
- **Saves that already qualify** (for example a player who found every Heart before this feature) get the campaign achievements silently during normalization; the Trophy Gallery shows them as earned, with no banner.


### 4. Residents

Six NPCs: a mechanic by crates, two resistance soldiers, an engineer at a terminal, a child, and the guard by the Zenith Gate. Each has its own two-frame idle sprite and turns to face Nova when she is near. All of them say exactly:

> BLAH, BLAH, BLAH.

They never give hints. The only variation: talking to the same resident five times in a row produces `...BLAH.`

### 5. Surface Lift (starting area)

A lift pad at the west end. Using it asks `RETURN TO HIGHWAY RUINS? YES / NO`. YES starts `intro` with the normal stage intro. Clearing Highway Ruins again returns to the hub; the Goliath fight there counts toward nothing new.

### 6. Zenith Gate

- **Inactive** while fewer than eight masters are cleared: dark frame, dead lamps, a slow spark every few seconds. Using it shows `NO SIGNAL. 5/8 GENERALS REMAIN.` (live count). The guard beside it says "BLAH, BLAH, BLAH." like everyone else.
- **Activation:** on the first hub arrival after the eighth clear, play a short event once ever: screen shake, lamps light one by one, the gate's field fades in, banner `ZENITH GATE ONLINE`. It sets and saves `gateOnline` ([Save](#save)); later arrivals show the gate already active.
- **Active:** using it opens the existing three-row fortress submenu (`fortress1`, `fortress2`, `final`, with its current locks and the compatibility finale rule). Back returns to the hub.

### 7. The Nurse (Zelda II easter egg)

A woman stands beside a plain house door immediately east of the Simulator door. She is the one resident who does not say "blah".

1. Near her, the ▲ appears. Talking, speaker `LADY`: `PLEASE LET ME HELP YOU. COME INSIDE.` (the Zelda II line; the first wording was replaced)
2. She turns and walks into the door. Nova follows by pressing `up` at the door (as in Zelda II, the player has to follow her in).
3. Inside is never shown: the screen holds black for about 2 seconds while the health-recover sound plays.
4. Nova steps back out with full HP and every weapon energy pool at 28, and a `HEALTH RESTORED` notice appears as the screen fades back in. Tanks are not refilled; they stay a saved, scarce resource.
5. If Nova is already full: `YOU LOOK FINE TO ME.` and she stays put.

No sign, no label and no mention in menus; the door looks like every other house door. The joke is for players who recognise it.

## Flow changes

```text
NEW GAME -> story -> intro -> (clear) -> HUB (first-visit welcome)
CONTINUE -> intro if uncleared, otherwise HUB
HUB/Trans Server -> master -> clear -> weapon reward -> HUB
HUB/Surface Lift -> intro -> clear -> HUB
HUB/Simulator -> EX rematch -> win (HP as left) / death (full HP, run ends) / EXIT (run ends) -> HUB
HUB/Zenith Gate -> fortress1 -> fortress2 -> final -> ending -> title   (unchanged chain)
pause EXIT STAGE (any stage once intro is cleared, including a Highway replay) -> HUB
Game Over -> RETURN TO BASE -> HUB (at the Zenith Gate after a fortress mission)
```

- Pause in the hub: WEAPONS tab is read-only (no firing in the base), EQUIPMENT/TANKS works (tank use before a rematch is useful, and counts as a gauntlet heal), SYSTEM offers CONFIG and RETURN TO TITLE.
- Game Over inside a normal stage keeps today's Continue behavior; its second option becomes `RETURN TO BASE` (replacing `STAGE SELECT`) once the intro is cleared, and stays `TITLE` before that.
- Lives carry through the hub and are never spent in rematches; Continue and Game Over in normal stages reset them to 2 as now.
- Arriving in the hub from a normal stage (clear, exit or Game Over) gives Nova full HP and energy, as a fresh stage start would. Only rematches carry HP.

## Save

Bump the progress record to **version 3**, add the `gateOnline` boolean ([decision 8](#implementation-decisions-owner-2026-10-14)) and two sorted arrays of unique IDs:

- `gateOnline`: set and saved when the Zenith Gate activation event plays. Normalization keeps it only when all eight master clears are set, and sets it when `fortress1` is cleared, so players already past the gate never see the event.

- `rematches`: master boss keys (`mantis`, `tortoise`, `serpent`, `raptor`, `rhino`, `manta`, `hornet`, `beetle`) won in EX mode. Normalization keeps only those eight keys, each only when its ordinary clear is set.
- `achievements`: earned IDs from the [achievement registry](#achievements). Normalization keeps only known IDs, adds any easier gauntlet tier implied by a harder one, and adds each campaign achievement whose condition the record already meets.

Migration from version 2 adds both arrays empty and derives `gateOnline` as above; versions 0/1 migrate through the existing path. Write once after each EX win (a completing win writes both fields in the same write) and once when the gate activates. Campaign achievements join the write that already happens for the pickup or the clear that earns them, so they add no extra write. The gauntlet run itself, Nova's hub HP/energy and everything else in the hub (trophies, residents) stay transient or derived.

- **One bump, early.** The version 3 bump, with `gateOnline` and both arrays, lands in phase 1b so later phases add no second migration. The arrays stay empty until phases 3 and 4 fill them.
- **Downgrade.** `normalizeProgress()` in [core.ts](../../../../src/core.ts) rejects any version other than 1 or 2, so an older build treats a v3 save as *no save* and offers only NEW GAME, which would overwrite it. Accepted as a known limitation ([decision 10](#implementation-decisions-owner-2026-10-14)).
- Loading a v2 save upgrades it in memory and it is written as v3 on the next ordinary save. Extend `loadGame()`'s immediate rewrite (today only for v0/1) to v2, so silently granted campaign achievements are persisted at once.

## Before implementation

1. **Checkpoint the working tree (owner).** On 2026-10-13, 44 files in `src/` were uncommitted, including `game.ts` and `player.ts`, which the hub changes most. Commit the current campaign work first so the hub lands as its own reviewable commits, as the [ledger](../IMPLEMENTATION.md) requires.
2. **Ledger row.** The hub has a row in the [implementation ledger](../IMPLEMENTATION.md); update it at each phase.
3. **Open questions:** none. The owner settled the remaining ones on 2026-10-14 ([decisions 8–12](#implementation-decisions-owner-2026-10-14)).

## Runtime design

Decisions the [implementation outline](#implementation-outline) depends on, checked against the current sources.

### Hub is its own screen state

The hub runs as a new `G.state` `'hub'` with `updateHub()`/`drawHub()` in `src/hub.ts`, not as a branch of `updatePlay()`. `updatePlay()` owns doors, boss phases, spawns, checkpoints, world clocks and death for twelve stages; none of that applies to the hub, and branching it would put every stage at risk.

- **Map:** `LEVEL_DATA.hub` is loaded through the ordinary `loadLevel('hub')`, so tiles, theme, prerender and collision are reused. Its `campaign` block uses category `'hub'` (`tools/check-campaign.cjs` reads `campaign.category` on every entry), which `isStageUnlocked()`, `masterClearFields()` and `canLaunchStage()` already ignore (no boss).
- **Nova:** the ordinary `Player`, updated by `updateHub()`. `Player.weapons()` returns early while `G.state === 'hub'`, so shooting, charging and weapon switching do nothing.
- **Actors:** residents, the Nurse, the operator and consoles are non-enemy entries in `G.ents`, so `drawWorld()` draws them unchanged and `drawPause()` (which calls `drawWorld()`) shows the base behind the pause panel.
- **Camera:** clamped to the current room rect instead of `camMaxX()`/`camMaxY()`.
- **Pause:** `updatePause()` resumes to a new `G.pauseRet` (`'play'` or `'hub'`) instead of always `'play'`. In the hub the SYSTEM tab offers CONFIG and RETURN TO TITLE; EXIT STAGE is never offered there.
- **Entry:** `startHub(spawn)` loads the map, places Nova at a named spawn (`trans`, `sim-door`, `lift`, `gate`), plays the beam-in on `trans`, and sets her HP and energy (full on arrival from a normal stage; carried values otherwise).

### Rematch contract

A rematch is an ordinary `'play'` session on the master's map with `G.rematch = { stage, boss }` set. Each change sits at an existing seam:

| Seam | Normal stage | Rematch |
| --- | --- | --- |
| Start (`startStage()`) | Energy refilled to 28, Nova at `L.start` | `startRematch(id)`: `G.checkpoint` set to the shutter checkpoint before `spawnPlayer()`; HP set from the hub value afterwards; `G.energy` left as is |
| `updateSpawns()` in `updatePlay()` | Runs during `'play'` | Skipped; also suppresses supply markers (`e`, `E`, `p`, `P`, `L`) |
| Permanent actors in `spawnPlayer()` | Spawned unless owned | Not spawned |
| Checkpoint loop in `updatePlay()` | Lights markers Nova has passed | Skipped (on 14-row maps it would light every marker behind the start at once) |
| Enemy drops (`enemies.ts`, death drop) | Random health/energy | None |
| Damage to Nova (the two collision lines in `updatePlay()`) | `e.dmg` / `s.dmg` | ×1.5 rounded up. With ordinary spawns suppressed, every enemy contact and enemy shot in a rematch belongs to the boss or its minions. World hazard damage in `world.ts` is not scaled |
| Damage to the boss (`Boss.hurt()` in `bosses.ts`, after `dmgMod`) | As computed | ×0.75 rounded up, minimum 1 |
| Victory (`finishStage()` at `G.vt === 330`) | Clear flag, save, reward/next stage | `finishRematch()`: record `rematches`, advance the gauntlet, `EX CLEAR` card, hub at `sim-door` with HP as left |
| Death (`P.deadT === 170`) | `G.lives--`, retry or Game Over | Lives untouched; gauntlet ends; hub at `sim-door`, full HP and energy |
| Pause EXIT | `goSelect()` | Hub at `sim-door`, HP unchanged; gauntlet ends |

A search on 2026-10-13 found no damage to Nova from the eight master bosses outside those two lines (the other `P.damage()` calls are world hazards and tremor stones in `world.ts`). Re-check this in phase 3, and when a boss gains a new attack.

### Routing call sites

Every place that reaches the menu-only select today, and its hub target:

| Today (`src/game.ts`) | Becomes |
| --- | --- |
| `finishStage()`: intro clear → `goSelect()` | `startHub('trans')`, first-visit welcome on the first clear |
| `finishStage()`: next fortress stage has no map → `goSelect()` | `startHub('gate')` |
| `finishStage()`: fallthrough → `goSelect()` | `startHub('trans')` |
| `updateWeaponGet()` → `goSelect()` | `startHub('trans')` |
| `updatePause()` EXIT STAGE → `goSelect()` | `startHub('trans')`; `'sim-door'` in a rematch; `'lift'` from a Highway replay |
| `pauseRows()` hides EXIT STAGE in `intro` | Shown in `intro` once `progress.intro` is set ([decision 9](#implementation-decisions-owner-2026-10-14)) |
| `updateTitle()` CONTINUE with intro cleared → `goSelect()` | `startHub('trans')` |
| `updateGameOver()` second option → `goSelect()` | `startHub('trans')` (`'gate'` after a fortress mission, [decision 11](#implementation-decisions-owner-2026-10-14)), labeled RETURN TO BASE |
| Grid has no back action | `ui_back` and the RETURN center cell → hub at the operator |
| Fortress submenu `ui_back` → grid (`G.selCur = 4`) | Hub at the gate; footer `BACK: BASE` |
| Grid center opens the fortress submenu | Removed; the Zenith Gate opens it |

Unchanged: the fortress chain (`goStageIntro(nextStage)`), the ending, and the boss reveal before `startStage()`.

## Implementation outline

| Area | File | Work |
| --- | --- | --- |
| Stage data | `src/levels.ts` | `LEVEL_DATA.hub` (category `hub`, no boss, theme `base`, music `hub`), the hub map, and a `hub` metadata block: room rects, doors and their pairs, interactables with zones |
| Hub runtime | new `src/hub.ts` (after `boss-registry.js`, before `game.js` in `index.html`; `game.js` registers its state handlers) | `'hub'` state, `startHub()`, room camera clamp, door fade transitions, ▲ prompts, dialog box, NPC facing/idle, Nurse sequence, Zenith activation event, console actions, `startRematch()`/`finishRematch()`, gauntlet run tracking, `ACHIEVEMENTS` registry and `awardAchievement()`. Split into `hub-dialog.ts`/`hub-rematch.ts` if it passes the [guidelines'](../../../GUIDELINES.md) 200-line target |
| Hub art | new `src/hub-art.ts` | Six residents, the Nurse, operator, consoles, pads, gate states, pedestals, statue ramps and medals |
| Campaign | `src/game.ts` | Every [routing call site](#routing-call-sites); `G.pauseRet`; hub pause rows; Game Over `RETURN TO BASE`; grid center → RETURN and grid `ui_back`; fortress submenu back to the gate; EX clear and medal cards |
| Rematch | `src/game.ts`, `src/bosses.ts`, `src/enemies.ts` | The [rematch contract](#rematch-contract) seams: spawn, checkpoint and drop suppression, damage scaling at the two collision lines and in `Boss.hurt()`, victory/death/exit branches; per-boss pace/EX patterns later |
| Inventory | `src/inventory.ts` | Report health-tank transfers so an active gauntlet run counts them as heals; check `all-hearts`/`full-armor` in `collectPermanent()` before its save |
| Player | `src/player.ts` | `weapons()` returns early in the hub |
| Tools | `tools/game-harness.cjs`, `tools/check-campaign.cjs`, `tools/check-presentation.cjs`, new `tools/check-hub.cjs` | The harness boot loop calls `startStage()` on every map, so it skips category `hub` (the hub gets its own boot in `check-hub.cjs`). `check-presentation.cjs` asserts the grid center opens the fortress submenu; those assertions move to the gate |
| Save | `src/core.ts` | Version 3, `rematches`/`achievements` normalization and migration |
| Audio | `src/audio.ts`, `src/music.ts` | Calm `hub` track, gate activation sting, healing jingle (original composition), medal fanfare, dialog blip |
| Types | `src/types/model.d.ts` | Hub metadata, `G.rematch`, `G.gauntlet`, dialog and transition state, new progress fields |

## Delivery phases

Each phase is one reviewed commit and one ledger update. Per the [ledger's](../IMPLEMENTATION.md) split, Luna takes pure implementation and Sol takes layout, sprite, interface and music design.

| Phase | Scope | Owner | Depends on | Done when |
| --- | --- | --- | --- | --- |
| 0 | Checkpoint commit of the current tree; ledger row | Owner | — | Tree clean before hub work |
| 1a | **Hub engine.** `'hub'` state, graybox `LEVEL_DATA.hub` (fortress tiles), rooms, room camera, doors and fades, ▲ prompt, dialog box, no shooting, `G.pauseRet`, hub pause rows. Reached only from a debug entry | Luna | 0 | `check-hub.cjs` walks every door and room with real input; dialog locks movement; shooting does nothing; all existing checks pass |
| 1b | **Routing and save v3.** Every [routing call site](#routing-call-sites); Trans Server operator opens the grid (RETURN center, back to hub); Surface Lift; Zenith Gate locked/active with the fortress submenu; Game Over RETURN TO BASE; save v3 with empty arrays; tool updates | Luna | 1a | Routing and gate checks below pass; `check-campaign` covers v2 → v3 |
| 1c | **Layout and residents.** Final room layout through the camera audit; six residents, operator text, gate activation event (graybox art) | Sol | 1b | Camera audit clean; every resident talks |
| 2 | **Nurse and carry-over.** Nurse sequence; hub HP/energy carried between hub visits | Luna | 1b | Nurse checks below pass |
| 3 | **Combat Simulator.** Roster, `startRematch()`/`finishRematch()`, every [rematch contract](#rematch-contract) seam, generic EX levers, EX clear card, gauntlet tracking and medals | Luna | 2 | Rematch and gauntlet checks below pass for every launchable master |
| 4 | **Trophy Gallery and achievements.** Registry and banner, campaign hooks in pickup and clear, trophy registry derived from the save, pedestals, statue ramps, medal case | Luna (logic), Sol (statues) | 3 | Achievement and trophy checks below pass |
| 5 | **Art and audio.** `base` theme through the `stage-art` skill and owner approval; resident and Nurse sprites; `hub` track, gate sting, healing jingle, medal fanfare, dialog blip | Sol | 1c; owner palette approval | Owner approves the palette and art; loops listened to |
| 6 | **Per-boss EX patterns.** Pace and one EX attack per master, documented on each stage page | Sol | 3 | Each pattern has a unit and real-input fight check |

External dependencies: the gate's chain reaches `final`, which still loads the 176×14 compatibility map until [Zenith Citadel](../stages/12-zenith-citadel-redesign.md) is built, so phase 1b verifies the gate through `fortress2` plus today's compatibility rule. Fortress statues for the Architect and Zenith wait for their final sprites (the Zenith native pixel rework is pending). The Simulator offers only masters that pass `canLaunchStage()`, so a master without a map simply stays blank.

## Validation

- New `tools/check-hub.cjs` on the game harness, with real input: walk the concourse to every door and interactable and back; enter and leave each room; the dialog locks movement; shooting does nothing in the hub.
- Routing: intro clear, master clear (after the weapon screen), Continue, pause EXIT and rematch end all land in the hub; Highway replay returns to the hub, and pause EXIT during it lands at the lift (EXIT STAGE is still absent in the first, uncleared intro); Game Over RETURN TO BASE lands at the gate after a fortress mission and at the Trans Server otherwise; arrival from a normal stage gives full HP.
- Zenith Gate: locked with seven clears (correct count text); with eight, the activation event fires once, saves `gateOnline`, and does not replay after a reload; a save with `fortress1` cleared normalizes to `gateOnline` with no event; the submenu launches `fortress1`; the compatibility finale still behaves as today.
- Nurse: from partial HP and drained energy, the sequence restores both and leaves tanks unchanged; the full-health branch does not enter and does not count as a heal.
- Rematch: the roster offers only cleared masters (never Goliath or fortress bosses); each launches in its own arena with the EX flag, ordinary enemies and drops absent, HP carried in; a win restores nothing, records `rematches` and returns to the hub; death returns to the hub with lives unchanged.
- Rematch start, per launchable master: from the shutter checkpoint, 180 idle ticks leave Nova in `normal` state with HP unchanged (the harness's *unsafe start* test), no checkpoint marker lights, then walking right triggers the door and the boss intro. Damage checks: one Buster pellet takes the EX boss's HP down by 1 (×0.75 rounded up), a weakness hit by 3, and a boss contact costs Nova `ceil(1.5 × B.dmg)` without Body armor (6 for the base `dmg` of 4).
- Clear isolation: an EX win leaves every clear flag, `collectibles`, tank contents and `G.lives` exactly as they were, and shows no weapon reward.
- Pause: resuming returns to the screen that paused (hub or stage); the hub's SYSTEM tab has no EXIT STAGE.
- Gauntlet: eight EX wins on one life with 0, 1, 2 and 3 heals award exactly the cumulative tiers; a death, a pause exit, a Trans Server/Lift/Gate departure or a title return resets the run; a repeated master does not advance it; health-tank use counts, ammo-tank use does not.
- Achievements: collecting the eighth Heart or fourth armor part through real input in a stage earns and saves its achievement once, with the banner after the pickup banner; the eighth master clear earns `all-masters` and an EX win does not; a v2 save that already qualifies normalizes to the earned IDs with no banner.
- Trophies: fixture saves (none, partial, complete) unlock exactly the expected pedestals and medals.
- `tools/check-campaign.cjs`: v2 → v3 migration and normalization of both new arrays; update assertions that expect `select` after a clear. `tools/check-presentation.cjs`: grid center now reads RETURN.
- `npm run typecheck`, `npm run build`, then `node tools/check-all.cjs`. Browser smoke test of the whole loop, and the camera audit from the [level design guide](../level-design-guide.md) for the hub rooms (no reachable empty spaces, no implied abilities).

## Decisions (owner, 2026-10-10)

1. "Starting area" is Highway Ruins: the Surface Lift replays `intro`.
2. EX levers start at ×0.75 damage taken and ×1.5 damage dealt; weakness weapons keep working.
3. The Simulator holds only the eight robot masters; no Goliath, no fortress bosses.
4. Rematches cost no lives. A gauntlet run tracks masters beaten on one life and awards the four cumulative achievements above.
5. Beating a rematch boss never heals; recovery comes only from the Nurse or tanks.
6. Names and lines on this page are accepted as written, including the fifth-talk `...BLAH.` gag.
7. Campaign achievements: all eight Hearts, complete armor, and all eight masters cleared in normal mode.

## Implementation decisions (owner, 2026-10-14)

8. The Zenith Gate activation event plays **once ever**. It is recorded in a `gateOnline` save flag, so a player sitting on eight clears does not watch it on every boot.
9. Highway Ruins replayed from the Surface Lift **can be left through pause**: EXIT STAGE is offered in `intro` once `progress.intro` is set, and returns Nova to the lift.
10. An older build seeing a v3 save as no save (where NEW GAME would overwrite it) is **accepted**, and is noted in the campaign docs.
11. After Game Over in a fortress mission, RETURN TO BASE places Nova **at the Zenith Gate**.
12. EX lever values stay **global** (×0.75 damage taken, ×1.5 damage dealt) until the phase 6 playtests tune them per boss.

## Documentation to update when implemented

- [Campaign and saving](campaign-and-saving.md): routing to the hub instead of `select`, Continue, Game Over options, pause EXIT, save v3 and the downgrade limitation.
- [Campaign architecture](../../../architecture/campaign.md) and [campaign flow](../../../flows/campaign.md): the `'hub'` state, `G.pauseRet`, `G.rematch`, `G.gauntlet` and the routing table.
- [Live features](../../../live/features.md) and [glossary](../../../live/glossary.md): hub, Trans Server, Combat Simulator, EX rematch, gauntlet run, achievement, trophy.
- [Implementation ledger](../IMPLEMENTATION.md) and the [package index](../README.md) status line.
- [WORKFLOW.md](../../../WORKFLOW.md): `tools/check-hub.cjs`.
