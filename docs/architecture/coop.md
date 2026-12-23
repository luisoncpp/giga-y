# Local co-op

Two players share one screen. Player 1 owns the campaign; player 2 joins with a gamepad and plays the other character (Giga or One). The code is in [`src/coop.ts`](../../src/coop.ts), with gamepad ownership in [`src/core.ts`](../../src/core.ts). [`tools/check-coop.cjs`](../../tools/check-coop.cjs) checks the rules below with simulated gamepads.

## Rules

| Topic | Behavior |
| --- | --- |
| Joining | START on a gamepad that is not player 1's. In a stage it works while player 1 is in control (traversal or boss fight); in the base, outside fades and launches. A press on another in-session screen is remembered and player 2 appears with the next stage or base entry. |
| Leaving | Player 2's pause screen has a leave button; unplugging the gamepad or returning to the title also ends their session. Rejoining in the same attempt keeps their HP, and a downed player rejoins downed. |
| Upgrades | Hearts, weapons, subtanks and lives are shared. HP, weapon energy, selected weapon and queued healing are per player. |
| Armor | Only Giga can equip or use armor, from either seat. A part she equips while One is player 1 is kept in player 1's save and does nothing for One (`Player.wears`). |
| Save | Only player 1's slot is written. Nothing about player 2 is stored. |
| Camera | Follows player 1; follows player 2 while player 1 is down or beaming back. A change of lead slides at 8 px/tick. |
| Out of view | A player who is not the camera's lead and stays fully out of view for 45 ticks beams beside the lead. |
| Death | A downed player stays down while the other stands. Lighting a **new** checkpoint, or opening the boss door, brings them back with full HP. A life is lost only when both are down. |
| Boss door | Either player opens it. The other beams to the opener, and both walk in. |
| Boss | The fight goes on while either player stands, and either can win it. The boss picks a target and keeps it at least 150 ticks. |
| Base | Only player 1 uses doors, pads, people and menus. Player 2 moves freely, comes along through doors and beams over when left behind. The Nurse heals both. |
| Friendly fire | None: player shots only test enemies and stage materials. |

## Seats

The game was written for one player and reads `G.player`, `G.energy`, `G.healQueue` and `btn()` everywhere. `G.player` stays player 1 and `G.partner` is player 2, or `null`. `asPlayer(P, fn)` exchanges those globals (`swapSeats`), runs `fn`, and restores them, so existing player code works for either seat. `coopSeat` says who is seated, and `isOne()` answers for that seat. With no partner, `asPlayer` just calls `fn` and `players()` is `[G.player]`: solo play runs the same path as before.

Rules for new code:

- Code that acts on "the player" from an entity or stage mechanism must loop over `players()` (pushes, contact, triggers), or run through `updateAgainstTarget()` when it needs one target. `updatePlay` already does the latter for enemies, bosses and enemy shots.
- Never replace `G.player` or `G.partner` inside a seated function. Player 2 leaves by clearing `Input.p2Pad`; `coopTick()` removes them at the start of the next tick.
- `PShot.owner` is the player seated when the shot was created. Shots update with their owner seated, and per-player limits filter with `ownShot()`.
- Use `P.wears(id)` for armor effects and `hasCollectible(id)` for ownership.

## Beam-in

Joining, regrouping, the boss door and revival all use `beamBeside(P, T)`: the ordinary `warp` state with a target (`warpTo`). The beam waits until the target stands on something, then lands behind it if there is floor there, or on the same spot. If the target falls first, the beam uses the last floor it stood on (`standAt`), or the last respawn point. Landing grants 60 ticks of invulnerability.

## Gamepads

`claimPads()` runs in every input poll. On the title, save and character screens every pad drives player 1 and the last one used becomes `Input.p1Pad`. During a session only that pad (plus the keyboard) drives player 1. The CONFIG option `keyboardP1`, stored with the bindings in `novavanguard_input`, gives player 1 the keyboard alone, so any pad can be player 2. With the option off, the first pad used is always player 1's. Both players share one set of gamepad bindings.

## Limits

- Two players only, and both on the same screen; there is no network play.
- Difficulty is not scaled for two players.
- Physical controllers were not exercised by the automated checks.
