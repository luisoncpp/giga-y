# Upgrade feedback

**Status: proposal (2026-10-06). Subtank hold implemented 2026-10-14 (§1 Tank row, the tank banner in §2); everything else is still proposal.** How to make collecting and using a permanent upgrade (Hearts, Boots/Arms/Body/Helmet, the three tanks) feel significant. It follows the armor designs decided in the [obstacles and upgrades rework](obstacles-and-upgrades-rework.md#armor-decided-2026-10-05) (Ricochet Breaker, Anchor Plating, Ram Crest) and keeps the resource rules in [player upgrades and tanks](player-upgrades-and-tanks.md). Where this page changes the acquisition presentation in those pages (the 90-tick banner, "no mandatory cutscene"), it is a proposal until the [open decisions](#open-decisions) are answered. The owner has since decided that tanks (subtanks) take the same hold as Hearts and armor.

The pickup art itself was redrawn on 2026-10-06 (animated capsules, Heart, armor capsules and tanks; see [graphics](../../../architecture/graphics.md) and the [before/after sheet](../../../references/pickups-before-after.png)). This page covers everything after Nova touches one.

## Current behavior

Measured against the source on 2026-10-06:

| Step | What happens now | Source |
| --- | --- | --- |
| Touch | `collectPermanent()` marks the ID owned, applies the effect, removes the actor, saves | [inventory.ts](../../../../src/inventory.ts) |
| Sound | One `upgrade` arpeggio (four notes, ~0.3 s), or `tank` for tanks | [audio.ts](../../../../src/audio.ts) |
| Text | A 90-tick panel at the bottom: the raw ID (`ARMOR BOOTS`, `HEART FIRE`, `TANK HEALTH 1`) over a short label (`AIR DASH`, `MAX HP +2`) | `drawPlay()` in [game.ts](../../../../src/game.ts) |
| Nova | Armor plates appear on the sprite on the next frame (new armor mask); no flash or pose | `heroSprites()` in [sprites.ts](../../../../src/sprites.ts) |
| HUD | A Heart lengthens the HP bar by two segments without highlighting them; tanks have no HUD presence | `drawHUD()` |
| Use | Boots air dash reuses the ground `dash` sound and dust, plus a trail sprite. Arms, Body and Helmet have no use-time cue | [player.ts](../../../../src/player.ts) |
| Later | Single-screen pause shows armor on a Nova portrait, a heart strip and tank contents | `PAUSE_ARMOR`, `pauseItems()` |

What is missing:

1. **No moment.** Gameplay never stops, so the item vanishes mid-jump and the banner is easy to miss, especially in a fight or on a moving platform.
2. **No name or instruction.** Raw IDs are not names, and nothing tells the player which button triggers the new ability.
3. **No proof.** The change is not shown when it happens (a longer HP bar, a new charge tier), and is barely visible when it is used (Body halving, faster charge).
4. **No sense of collection.** The player cannot see how many items a stage still hides.

## Principles

1. **Moment, teach, prove, remember.** Every permanent gets all four: an acquisition beat, an instruction, a visible first use, and a lasting record.
2. **Scale with value.** Tier the response: drops < extra life < tank < Heart < armor < weapon. The weapon reward screen already exists and stays the top tier.
3. **Short and skippable.** No acquisition beat is longer than about 1.5 s, and the jump or shoot button ends the hold early after a minimum time.
4. **The world stops; nothing is lost.** During a hold, enemies, shots, hazards, platforms and the world clock are frozen; Nova cannot be hurt, and nothing advances while hidden.
5. **Use cues come from the ability, not the HUD.** A passive is felt through sound, pose and effects at the moment it works, like the charge glow already does.
6. **Pixel-clean.** Effects follow the [art direction](../../../architecture/art-direction.md): palette flashes, sprite frames and hard-edged sparkles, no alpha glows in world art. Full-screen flashes keep using the existing `G.flash` overlay.

## 1. Acquisition beat

A short world-freeze ("hold") when a Heart, a tank or an armor part is collected. Extra lives and ordinary drops stay nonblocking.

| Tier | Hold | Nova | Effects | Audio |
| --- | --- | --- | --- | --- |
| Extra life / ordinary drops | none | none | 4-frame sparkle burst at the pickup (new `fx` kind) | existing `oneup` / `pickup` |
| Tank | 45 ticks (jump/shoot skips after 30) | power-up pose, white silhouette flash on ticks 0–6 | sparkle ring; the HUD tank icon (§3) appears and pulses; the tank's name and fill gauge show in the centred card | existing `tank` |

Implemented for tanks (2026-10-14): the world freeze (`G.hold`, see the contract below), the 45-tick skippable hold, and the centred card with the tank's icon, name, effect and "USE IT IN PAUSE" line. The banner then stays 150 ticks in the bottom panel. Not yet built: the Nova power-up pose and flash, the sparkle ring, and the HUD tank gauges (§3). Hearts and armor still have no hold.
| Heart | 45 ticks | power-up pose, white silhouette flash on ticks 0–6 | sparkle ring; the new HP segments fill one by one with a tick each (§3) | new `heartGet`: rising fifth plus a low thump |
| Armor | 75 ticks (jump/shoot skips after 30) | capsule beam: the capsule's light column stays for the hold, Nova flashes white, then the plated sprite fades in by palette steps (old palette → white → plated) | 8-point sparkle ring, 2-tick screen flash, 2 px shake on plate-in | new `armorGet`: 1.2 s fanfare; music ducks for the hold |

**Contract for the hold** (proposed state `G.hold = { t, kind, id }` read at the top of `updatePlay()`):

- While `G.hold.t > 0`: only `G.fx`, the hold animation and the banner update; spawns, entities, world actors, hazards, shots, `advanceWorldClock()` and player physics do not run. Pause still opens, and resuming continues the hold.
- Collection stays atomic and saves **before** the hold, exactly as now; the hold is presentation only, so a closed tab never loses an item.
- Nova keeps her velocity and state and resumes from them. If she was hurt, her invulnerability timer does not tick during the hold.
- A hold never starts outside `G.phase === 'play'` or while Nova is dead; collecting there falls back to the nonblocking banner.
- Boss rooms contain no permanents, so holds and boss timing never interact.

## 2. Banner: name, effect, how to use it

Replace the raw-ID label with a data table, `UPGRADE_TEXT` in [inventory.ts](../../../../src/inventory.ts), next to `UPGRADE_DATA` so the pause menu and the banner share it:

| ID group | Name | Effect line | How-to line (uses `bindLabel()`) |
| --- | --- | --- | --- |
| `heart-*` | HEART CORE | MAX HP 30 → 32 (live numbers) | — |
| `armor-boots` | LEAP BOOTS | DASH IN MIDAIR, ONCE PER JUMP | JUMP, THEN [DASH] |
| `armor-arms` | BREAKER ARMS | THIRD CHARGE: BOUNCING BREAKER SHOT | HOLD [SHOOT] LONGER |
| `armor-body` | ANCHOR PLATING | DAMAGE HALVED · LIGHT HITS DON'T KNOCK BACK | — |
| `armor-helmet` | RAM CREST | JUMP UP THROUGH BRITTLE BLOCKS | JUMP INTO CRACKED CEILINGS |
| `tank-health-*` | HEALTH TANK | STORES SPARE HEALTH PICKUPS | USE FROM [PAUSE] |
| `tank-ammo` | AMMO TANK | STORES SPARE WEAPON ENERGY | USE FROM [PAUSE] |

Names here are placeholders for the owner to approve. Layout, still inside the logical 256×224 screen:

- Armor and Heart: a centered card during the hold (equipment icon from `equipmentSprite()` at 2×, name, effect line), then it shrinks to the existing bottom panel for 120 more ticks with the how-to line, so the instruction stays visible while the player first tries it.
- Tanks: bottom panel only, 150 ticks.
- Two quick pickups queue their banners instead of overwriting.
- The banner keeps the current rule that it must not cover the secret's exit; move it to the top panel when Nova is in the lower third of the screen.

## 3. HUD that shows the change

- **Heart:** the HP bar grows by two segments during the hold. New segments draw in the highlight colour and fill one per 6 ticks with a tick sound, then settle to normal. Later, when HP is in the new segments, they look the same as the others.
- **Tanks:** once any tank is owned, a small icon per owned tank sits under the weapon bar (the 12×16 pause icon at half height: a 6×8 fill gauge). When a pickup overflows into a tank, the icon flashes and a `+n` rises from it for 30 ticks. When a tank becomes full, it blinks `FULL` once. This is what makes overflow pickups feel worth taking at full health; today the gain is invisible.
- **Using a tank** in pause: the tank's fill drains row by row while the HP or energy bar fills at the same rate (a few ticks per unit instead of an instant jump), with a pouring sound. The transfer itself stays atomic; only the display animates.

## 4. Feedback while using each ability

Each passive gets a cue at the moment it does something, so the player connects the effect to the item.

| Ability | Cue when it works | Sound | Teaching aid |
| --- | --- | --- | --- |
| Boots air dash | Boot-jet frames on the existing `airDash` pose; jet sparks instead of ground dust; the boot plates' highlight goes dim when the dash is spent and lights up on landing | new `airDash`: higher, breathier than ground `dash` | First airborne dash press after collection shows a 1-second `AIR DASH!` tag over Nova |
| Arms, third charge | A third charge colour (a white/magenta flicker on Nova's buster ramp) and charge sound tier at 120 ticks; the breaker shot leaves a short trail; the wall bounce makes a spark and `clang`; a reinforced block breaks with debris, a 3-tick hitstop and 2 px shake | `charge3`, `clang`, `crack` | Place a reinforced block in sight of the capsule (§5) |
| Body, Anchor Plating | When a hit is reduced to 1 and knockback is skipped: an 8-frame hex-plate flash on Nova's torso and a metallic `clank` instead of the hurt sound; Nova blinks but keeps her pose. Larger hits show the plate flash before the normal hurt | `clank` | The first absorbed hit after collection shows `PLATED` over Nova |
| Helmet, Ram Crest | Each brittle block broken from below: crest spark at Nova's head, block debris, 2-tick hitstop, 1 px shake, `crunch`; a shattered icicle makes a white sparkle and a high `ting` instead of damage | `crunch`, `ting` | A brittle ceiling directly above the capsule |
| Heart | A brief highlight of the new segments when HP drops into them for the first time in a stage | — | — |
| Tanks | §3 HUD gauges | `pour` | — |

Hitstop means freezing the simulation for a few ticks like the hold, without the banner. Use it only for breaking terrain, never for ordinary enemy hits, so it stays special.

## 5. Level design: prove it right away

Feedback works best when the level asks for the ability straight away. This adds to the [level design guide](../level-design-guide.md):

- **Proving ground.** Within one screen of every armor capsule, an optional use of the new ability: Boots, the exit gap of the secret is wider than a ground jump, with safe ground below; Helmet, the capsule room's ceiling is brittle and leads up to a small supply; Arms, a reinforced block guarding a health capsule, reachable with one bounce; Body, a pair of walkers in the exit corridor so the first plated hit happens soon.
- The proving ground is never required for the main route and never a softlock; failing it costs only time.
- Hearts need no proving ground; the HUD growth is the proof.

## 6. Lasting record

- **Pause screen:** use the new names and effect lines (it already shows `ARMOR n/4` and `HEARTS n/8`).
- **Stage select:** under each cleared master's portrait, small pips for the stage's permanents (filled when found), so missing secrets give a reason to replay. The pips need only `UPGRADE_DATA` and saved IDs; no new save fields.
- **Stage clear:** the mission-complete card adds `SECRETS 1/2` for that stage.
- **Nova:** armor stays visible on her sprite (already true), the teleport beam bands already encode owned parts, and the stage-select portrait should use the current armor mask.

## Implementation outline

Owners follow the [architecture](../../../architecture/README.md); no new scripts are needed.

| Area | File | Work |
| --- | --- | --- |
| Data | `src/inventory.ts` | `UPGRADE_TEXT`; start a hold from `collectPermanent()` after the save; tank overflow events for the HUD |
| Loop and UI | `src/game.ts` | `G.hold` early-out in `updatePlay()`; card/banner queue; HUD tank gauges, segment growth, stage-select pips, clear tally; pause names and counts |
| Player | `src/player.ts` | power-up pose and plate-in sequence; Boots dim/lit state; use-time cues for Arms/Body/Helmet as those reworks land |
| Effects | `src/enemies.ts` (`Fx`) | `sparkle`, `sparkleRing`, `platePing`, `debris` kinds |
| Art | `src/sprites.ts` | power-up pose frames, jet frames, hex-plate flash, sparkle frames (reuse `pickupGlint` and `PICKUP_RAMPS`), HUD tank gauge |
| Audio | `src/audio.ts` | `heartGet`, `armorGet`, `airDash`, `charge3`, `clang`, `crack`, `clank`, `crunch`, `pour`; music duck during a hold |
| Types | `src/types/model.d.ts` | `G.hold`, banner queue, HUD event fields |

## Phases

1. **Words and sound (cheapest, most value).** `UPGRADE_TEXT`, how-to lines, banner queue and placement, `heartGet`/`armorGet`, sparkle burst, pause names and counts, and the [sound polish](#sound-polish-task) pass.
2. **The beat.** `G.hold`, power-up pose and plate-in, Heart segment growth, HUD tank gauges and overflow `+n`, animated tank use.
3. **Ability cues.** Boots cues now; Arms, Body and Helmet cues are delivered with their [rework implementation](obstacles-and-upgrades-rework.md#3-things-to-change-implementation-notes-not-done), since the abilities change.
4. **Collection record and proving grounds.** Stage-select pips, clear tally, and a proving ground in each stage redesign.

## Sound polish (task)

Many pickups have sounds that are too quiet, too short or too similar to the stage music, so the player misses them. This is most serious for pickups behind fake walls (secret entrances), where the sound is often the only cue that something was found.

- Audit every pickup sound (capsules, Extra life, Heart, armor, tanks, drops) in the stage music mix, including the walls and rooms behind fake walls.
- Make the sound the first cue: raise its level above the music, lengthen it enough to be heard over the stage's loop, and give it a distinct timbre so it does not read as a hit or menu sound.
- Keep the sounds consistent across tiers (see the tiers in §1) so the rarer item is heard more clearly.
- Check the fake-wall rooms specifically: play each with the stage music on and confirm the pickup sound is audible from the wall's far side.
- Playtest question for the owner: Did you hear the pickup behind each fake wall?

## Validation

- `tools/check-upgrades.cjs`: every collectible ID has `UPGRADE_TEXT`; collection still saves before any hold; during a hold, `L.playAge`, enemy positions, shots and invulnerability timers do not change and Nova takes no damage; skip input respects the minimum time; pause during a hold resumes it; two pickups queue two banners; a hold never starts outside `play`.
- `tools/check-presentation.cjs`: banner text fits 256 px for the longest name and bindings; HUD tank gauges with 0–3 owned tanks; stage-select pips for found/not-found.
- Art: capture the hold frames and HUD states with the capture server, as in [pickup-visuals](../../../../tools/pickup-visuals.html); review at 1×.
- Audio: listen to each new effect against stage music and with music ducked.
- Playtest questions for the owner: Did you notice each upgrade? Could you name what it does without the pause menu? Did you try it within the next screen? Did the hold ever feel like an interruption?

## Open decisions

1. **Hold or no hold.** Decided by the owner (2026-10-14): the subtanks (the three tanks found across the game) get a hold too, like Hearts and armor. Hearts, tanks and armor hold; extra lives and ordinary drops stay nonblocking. The [player upgrades spec](player-upgrades-and-tanks.md) still says "no mandatory cutscene" for all permanents and needs updating once this plan is accepted.
2. **Item names.** The table in §2 uses placeholders (LEAP BOOTS, BREAKER ARMS, ANCHOR PLATING, RAM CREST, HEART CORE).
3. **HUD tank gauges.** These add permanent HUD elements under the weapon bar. The alternative is showing them only for 90 ticks after a change.
4. **Stage-select pips.** These reveal how many secrets each stage has, which encourages replay but removes some surprise.
