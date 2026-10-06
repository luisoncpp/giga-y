# Glacier Base — stage and Glacier Tortoise specification

> **Rework note (2026-10-05):** `heart-ice` sits behind a Blaze `frozen-valve` gate (implemented in `src/levels.ts`). Remove the gate; candidates: an ice-block plug that Blaze melts in natural crevasse geometry (introduce a harmless ice block on the main route first), or base-kit access. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is thin ice that cracks under Nova, plus regrowing Icicles; see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

Status: a functional implementation checkpoint exists, but its level design is pending user-directed rework. The original brief below is retained for traceability; completed functional checks do not establish level-design acceptance. See current behavior in [world architecture](../../../architecture/world.md), [boss architecture](../../../architecture/bosses.md), and the [Glacier check](../../../../tools/check-glacier.cjs). Return to the [campaign plan](../README.md).

Shared contracts: [world mechanics](../gameplay/world-mechanics.md), [weapons and weaknesses](../gameplay/weapons-and-weaknesses.md), [upgrades and refillable tanks](../gameplay/player-upgrades-and-tanks.md), and [campaign saving](../gameplay/campaign-and-saving.md). This stage owns its exact secret geometry and boss timelines.

## Identity and geometry

| Field | Target |
| --- | --- |
| Stage ID / display name | `ice` / GLACIER BASE |
| Theme / music / boss music | `ice` / `ice` / `boss` |
| Boss / reward | `tortoise` / GLACIER TORTOISE; clear unlocks Cryo Shield |
| Difficulty | Medium; slippery acceleration, sheltered Icicle timing, optional exploration |
| Size / baseline |320×14 tiles; twenty16-tile screens; current152, target2.105× |
| Permanent IDs | `heart-ice`, `tank-health-1` |

Use a256×224 logical screen and horizontal camera. Tile rows/columns are zero-based; screen numbers one-based. Local `c` means global`16*(screen-1)+c`. Floor11 has top y176 and filled rows11–13 beneath. Start is global2,row10. Ground enemy markers and supplies stand at support row−1; Drones use row5 and Icicles row3. Ice is a solid slippery tile, not a visual-only coating.

Every traversal screen starts/ends with two normal floor11 tiles except the explicit upper tank-approach seam142–145 at floor9. Required rises are at most two tiles, gaps at most three, landings at least five. Put a normal-terrain stopping pad before each gap and checkpoint, preventing a required launch from depending on a perfect ice brake. Elevated shelves sit above safe lower terrain unless a gap is explicitly listed. No optional upgrade is needed for main progression. Existing Walker/Drone/Turret/Hopper/Roller/Icicle stats and AI remain unchanged. The six types do not gain cold-specific immunities.

## Twenty-screen manifest

| Screen / tiles | Terrain, encounters, and authored supplies |
| --- | --- |
| 1 /0–15 | Spawn c2; normal floor11 c0–8, ice c9–12, normal c13–15. Walker c13 on normal floor demonstrates stopping before combat. |
| 2 /16–31 | Ice c2–8, normal c9–15; Hopper c12. First two tiles remain normal join; stop on c9–11 before the enemy. |
| 3 /32–47 | Three-tile gap c6–8; normal c1–5 launch and c9–13 arrival. No enemy fire or slippery surface at either edge. |
| 4 /48–63 | Shelves c4–6 floor9 and c7–11 floor7 use ice; normal floor11 catches misses. Drone c12,row5; small health c3,row10. |
| 5 /64–79 | Normal floor11; Icicles c5/c12,row3. Waiting pads c1–2 and c8–9 lie outside28px horizontal triggers; no forced slippery approach. |
| 6 /80–95 | Refrigeration ceiling row6 across c3–12; normal floor11. Turret c12 on floor9 shelf c10–13, approached from stable floor. |
| 7 /96–111 | Checkpoint c0,row10 with safe c0–2; large health c3,row10. Ice c8–13, then normal exit; no enemy in checkpoint sanctuary. |
| 8 /112–127 | Ice c4–11, Roller c13 on normal c12–15. Raised normal refuge c2–5 floor9 supplies a safe early jump target. |
| 9 /128–143 | Normal r9/r7 shelves above lower r11 route; Walker c12 below. Normal floor9 approach spans global142–145 across the screen seam; show supply cable toward screen10. |
| 10 /144–159 | Main floor9 at144–145 jumps across open shaft146–148 to shelf149–155 floor8, then drops to floor11 at156. Optional shaft leads to32px lower tunnel and tank150; unobstructed lower exit156. |
| 11 /160–175 | Main floor11; optional one-layer floating heart approach171–173 floor8 then174–176 floor7. At least32px remains beneath it. Small ammo c4,row10; no enemy in the climb. |
| 12 /176–191 | Lower main floor11, Hopper c13; optional Blaze-gated heart185 above floor6. Upper seam from screen11 is documented below. |
| 13 /192–207 | Horizontal platform c4 crosses gap c5–12; normal departure/arrival pads; no enemy covering waits or dismount. |
| 14 /208–223 | Checkpoint c0,row10, safe c0–2; small health c3,row10. Walker c12 on normal floor11; no ice inside sanctuary. |
| 15 /224–239 | Ice approach c2–3 then normal stopping floor; Icicles c5/c12,row3, with shelters c1–2/c8–9 outside trigger ranges. |
| 16 /240–255 | Normal floor before gap c6–8; arrival c9–15 has at least five dry tiles. Turret c14 on r9 shelf; visible from launch. |
| 17 /256–271 | Ice shelves c4–7 floor9 and c8–11 floor7 over normal recovery floor11. Drone c12,row5; small ammo c3,row10. |
| 18 /272–287 | Normal floor11; Hopper c5 then Roller c13. Normal r9 refuge c9–11 splits the two encounters; exit returns floor11. |
| 19 /288–303 | Enemy-free normal floor11; large health c6,row10 and large ammo c10,row10; no final slippery launch into shutter. |
| 20 /304–319 | Shared arena: door304 rows8–10, boss315,row10, ordinary solid floor11 and fixed ceiling. Arena has no ice tiles. |

Acts are snowy approach1–4, refrigeration5–8, supply/heart exploration9–12, combined machinery13–16, and grounded preparation17–20. Icicle shelters are waiting locations, not promises that all projectiles collide with scenery. Baseline Buster on flat floor11 cannot reach the hanging row3 Icicles before their triggers. The implemented checks trigger them, then destroy them during their falling phase.

## Platform and tunnel construction

The screen13 horizontal platform is32×8px. Starting center x3144 (`196*16+8`), top160; endpoint center3272, top160. Travel right128px. Its240-tick cycle is departure wait45, travel75, arrival wait45, return75. A world record derives phase from shared stage `playAge` and advances offscreen; camera entry or entity recreation never resets it. Stage load and normal retry reset that age, hold the departure endpoint for60-tick shared safe grace, then begin the first45-tick departure wait. Pause freezes the age. The legacy marker global196,row10 supplies foot-style y176; the current constructor subtracts16, so actual top is160. Explicit metadata must not subtract again. Dry pads c0–4/c13–15 allow unlimited waiting. Keep the carrier alive while carrying Nova.

The carrier's three-tile arrival pad c13–15 continues into the checkpoint sanctuary's first three safe tiles, yielding six dry landing tiles across the join. This explicit carrier exception satisfies the five-tile landing requirement without shortening its authored gap.

The tank's upper main shelf is a single solid row8 at149–155, with floor11 beneath, leaving rows9–10 open:32px for Nova's26px body. Main approach support142–145 is floor9; this explicitly raised seam connects screens9/10. Its jump to149 crosses three open columns146–148 and rises only one tile. Those three columns have no floor9 steps or overhead solids: they form the optional descent shaft onto lower floor11. Enter the lower tunnel from shaft146 without crouching. At156 the row8 ceiling ends, leaving an unobstructed lower exit on floor11; do not put a floor9 step there. The main route may jump onto the upper shelf and avoid the tank, while the optional lower route passes underneath. All edges are axis-aligned; decorative ice and supply cables must not accidentally become collision tiles.

## Permanent secret specification

`tank-health-1` sits global150,row10 on floor11. It grants one of the campaign's two refillable health tanks; tank capacity, refill routing, and pause-menu use follow the shared resource specification. A blue glint and supply cable lead to descent entrance146. No weapon or armor gate applies. Collect and return through the open shaft146 using base wall movement, or walk through unobstructed exit156 onto main floor11. Both exits remain ungated and safe. The player can discover this on a first visit in any master order. A collected tank cannot respawn on normal death or stage reentry.

`heart-ice` sits global185,row5, supported by row6; grants2 maxHP once. Its optional floating approach uses single-layer floor8 at171–173, floor7 at174–176, then outside floor6 at177–180. The initial48px rise allows a full base jump or side-wall kick; later rises are16px. This optional upper seam connects screens11/12 independently from the lower main route. The vault's one-tile-thick floor is181–188,row6; its one-tile-thick ceiling is181–188,row3; its sealed back wall is188,rows3–6. Chamber interior is182–187,rows4–5. Gate181 fills the complete front opening,rows4–5. Blaze Arc opens this tagged frozen valve on valid weapon impact; show a flame emblem and frozen pipe. Neither melting arbitrary ice terrain nor creating lava is part of the mechanic. The chamber has no rear, roof or underside entrance: return only left through the opened gate, then back along the floating approach and drop outside the vault. Do not put another permanent item here or require the tank to reach the heart.

Make vault support row6 one tile thick, leaving64px above the lower floor11 path. Its front/back enclosure walls stop at row6 and cannot seal the main route below. The optional heart entry begins at floor8 and stays one layer thick, leaving at least32px beneath every approach slab. Do not add a floor9 slab there: Nova must walk continuously along main floor11 below the closed gate and approach without needing an escape shaft. The separate floor9 tank-main seam142–145 is intentional and retains its explicit descent shaft146–148. The tank's32px tunnel remains ungated. Normal death preserves an opened valve in the loaded map; fresh entry reconstructs it according to permanent acquisition and shared gate rules.

## Glacier Tortoise state and damage

Keep maxHP28, shell identity, and Cryo reward. Hive Needle and Spark Seeker are equal weaknesses:4 damage,30-tick invulnerability/stun, but only while unshelled. Closed shell deflects all shots including both weaknesses. Base Buster damage1/2/3; arms-upgraded maximum charge deals4; other weapon hits1; nonweak invulnerability12. Contact4 and spikes/Icicles3. A weakness hit cancels the active AI and future unreleased attacks/warning records, then returns to idle after30-tick stun rather than resuming the old timeline. Already emitted projectiles remain alive; delayed Icicle entities retain their own existing delay and warning until release.

Choose `spikes/spin/stomp` from shuffled bags with no repeat across bag boundaries. Initial idle50; subsequent40 above14HP or22 below. Preserve normal entry/pose/fill and100-tick death lifecycle. Timelines below distinguish added warnings from the original state clock.

| Attack | Target timing, dodge, and recovery |
| --- | --- |
| Spikes | Same state clock; initial firing14→24, later34→44 and54→64; end72→82. Keep three stepped shot heights and speed3.1. Mouth glow begins at0 and communicates the first firing height. Jump or hold the safe height between shots;18 remaining state ticks and idle provide recovery. |
| Spin | Extend windup20→24; shell closes at6, movement begins24. Retain speed3.5, or4.2 below14HP, and exactly three wall bounces. On final bounce, stop and unshell into new guaranteed30-tick recovery, then ordinary idle. Jump body rushes; do not expect a weakness to penetrate the shell. |
| Stomp | Add24-tick stationary crouch warning, then active0 launches vy−6.2. Landing marks Icicle positions immediately. Delays change10+i×8→24+i×8; state still exits after active80. Reserve one40px lane, deduplicate positions, and keep the low-HP extra Icicle outside it. Move into that lane after landing; attack when safely aligned. |

Choose the stomp safe lane on the side opposite Nova at landing, within arena interior. Allocate Icicle columns outside that lane; if an extra column cannot fit, omit it rather than destroy the guaranteed route. Mark positions until their drops start. Low HP retains faster spin/additional eligible Icicle/shorter idle; warning durations and30-tick unshelled recovery remain fixed.

## Recovery, presentation, and acceptance

Traversal checkpoints global96/208,row10 have three safe normal floor tiles; door304 stores x`304*16-40`,y176. Normal retry restores health and Buster while retaining ammo, collected map supply flags, and checkpoint activation. Game-over Continue sets lives2 and loads a fresh stage with full ammo and ordinary supplies; permanent heart/tank acquisition survives, while session checkpoint resets. Persist permanent collection immediately, not only on boss clear. Clear routes through Cryo weapon-get to selection.

Future acceptance must cover baseline-health/Buster completion, ice acceleration/stopping before every gap, both platform endpoints, all hanging Icicle triggers and destruction, the32px tank tunnel, both heart gate hits/return paths, repeated acquisition prevention, save/reload, shell deflection of both weakness weapons, unshelled damage/stun, safe stomp lane at each arena edge, and deaths at all checkpoints. Verify no main route secretly needs Blaze, Hive, Spark, or armor.

Also cover offscreen platform phase continuity,60-tick retry grace before the first45-tick wait, base traversal below the closed heart vault, opened-valve persistence on normal death, arms maximum-charge4 damage, and weakness cancellation before unreleased attacks while existing delayed Icicle entities retain their own timing. Attempt closed-vault entry by base jump, wall kick and dash-wall kick against the right wall188, roof and underside; none may enter. Verify heart return passes through gate181 only. Test the main jump145→149, optional shaft146,32px tank tunnel, wall-movement return146, and unobstructed exit156 with no weapon or armor.

Walk continuously on floor11 below the heart approach171–173 without ascending it while gate181 is closed; verify32px minimum clearance. Separately test its optional48px full jump/side-wall kick. Keep the tank's intentional raised floor9 seam and descent shaft unchanged in this check.

Generate distinct normal/ice transition edges, supply cable clues, frozen valve/flame emblem, shell flash, and clear falling-Icicle floor marks. Extend ice music with a refrigeration phrase and a return to its snowy melody near17; preserve seamless looping and boss/clear transitions. Sources: [levels](../../../../js/levels.js), [enemies/platforms](../../../../js/enemies.js), [Tortoise](../../../../js/bosses.js), [weapons](../../../../js/player.js), [campaign](../../../../js/game.js), [audio](../../../../js/audio.js).
