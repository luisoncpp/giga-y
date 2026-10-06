# Highway Ruins — stage and Goliath specification

> **Rework note (2026-10-05):** Highway has no weapon gate; it should introduce the base-kit **cracked block** (charged Buster) from the material catalog when it is reworked. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is crumbling road slabs, plus ride/dropper platforms; see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

Status: implemented in the current working tree; root browser acceptance and commit are tracked in the implementation ledger. Return to the [campaign plan](../README.md).

Shared contracts: [world mechanics](../gameplay/world-mechanics.md), [weapons and boss weaknesses](../gameplay/weapons-and-weaknesses.md), [campaign and saving](../gameplay/campaign-and-saving.md), and [implementation validation](../gameplay/implementation-and-validation.md). Stage-specific geometry and timings below are authoritative for this encounter.

## Identity and construction

| Field | Target |
| --- | --- |
| Stage ID / display name | `intro` / HIGHWAY RUINS |
| Theme / stage music | `city` / `intro` |
| Boss / boss music | `goliath` / `boss` |
| Clear reward | Intro clear flag; unlock the eight-master selection screen; no weapon reward |
| Difficulty | Introductory; teaches movement and combat without requiring upgrades |
| Size | 320 tiles × 14 rows; twenty individually authored 16-tile screens |
| Baseline | Current map is 152 tiles; target is 2.105 times as wide |
| Permanent secrets | None; ordinary supply pickups only |

The logical screen remains 256×224 pixels and the camera remains horizontal. A screen number is one-based; tile columns and rows are zero-based. Screen `s` starts at global column `16*(s-1)`. `c` in the manifest means local column. Floor row11 means its top is y176, with solid rows11–13 beneath. Start marker is global2,row10. Ground enemy and supply markers use the row immediately above their support: row10 on floor11, row8 on floor9. Drones use row5 and Icicles row3. These are spawn anchors, not sprite-top positions.

Both ends of every traversal screen retain floor11 for at least two tiles. Elevated geometry occurs inside the screen and descends or drops to the join; no hidden height discontinuity crosses a chunk boundary. Ordinary rises are at most two tiles, compulsory gaps at most three, and arrival pads at least four tiles. A required wall-jump shaft has at least three tiles of horizontal clearance. Upper paths have lower recovery floor except the explicitly listed road gaps. No new tile slopes, vertical camera, or terrain-conveyor behavior is required.

## Twenty-screen manifest

All unspecified terrain is open air above floor11. Enemy positions refer to support feet; use existing HP, contact damage, speeds, activation ranges, and attack timers. Do not add randomized map encounters.

| Screen / global tiles | Terrain and encounter prescription |
| --- | --- |
| 1 / 0–15 | Flat road; spawn c2; first eight tiles clear; Walker c13 on floor11. Teach moving and firing before any gap. |
| 2 / 16–31 | Walker c6 on floor11; crate c11–13 has top row9. Jump over it; c14–15 return to floor11. |
| 3 / 32–47 | Remove floor at c6–8 for a three-tile gap. Launch c2–5 and arrival c9–12 remain flat. Small health c13,row10. |
| 4 / 48–63 | Interior steps c4–6 floor9 then c7–9 floor7; Drone c12,row5. Continuous floor11 below the upper shelves; drop before c14. |
| 5 / 64–79 | Gaps c4–6 and c11–13, separated by safe c7–10. No enemies or ceiling spikes; make both departure edges visually distinct. |
| 6 / 80–95 | Flat road; Hopper c10 on floor11 with six clear approach tiles. Small health c14,row10 after the encounter. |
| 7 / 96–111 | Checkpoint c0,row10; c0–2 safe and enemy-free. Walker c10; broad road supports recovery after checkpoint arrival. |
| 8 / 112–127 | Shelves c4–7 and c10–13 at floor9 above continuous floor11. Turret c12 on the second shelf; approach from the first. |
| 9 / 128–143 | Roller c12 on floor11; refuge c4–7 has floor9. Keep the refuge reachable before Roller activation at150px. |
| 10 / 144–159 | Overpass ceiling row6 across c3–12, floor11 below. Walker c11; large health c14,row10 in the open exit. |
| 11 / 160–175 | Optional ordinary supply ledge c10–13 at floor7, reached from c5–8 floor9. Large ammo c12,row6; floor11 remains below. |
| 12 / 176–191 | Flat floor; hanging Icicles c5/c12,row3. Waiting pads c1–2 and c8–9 lie outside their28px horizontal triggers. |
| 13 / 192–207 | Gap c4–6, arrival terrace c7–12 floor9 reached by at most a two-tile rise. Drone c12,row5; c14–15 floor11. |
| 14 / 208–223 | Checkpoint c0,row10; safe c0–2. Small health c3,row10; Hopper c12 on floor11 after an unobstructed approach. |
| 15 / 224–239 | One vertical platform at c6. Arrival shelf c10–13 floor6; continuous floor11 catches missed rides. Drop to floor11 at c14–15. |
| 16 / 240–255 | Enter floor11; interior floor9 ledge c4–7 and floor8 ledge c8–11. Turret c10 on floor8; drop to open c12–15. |
| 17 / 256–271 | Roller c7 on floor11; raised refuge c2–5 floor9. Keep sightline open; no lethal hazards during this fight. |
| 18 / 272–287 | Flat encounter road: Walker c5 then Hopper c12. Their spawn anchors remain fixed; let the player stop between fights. |
| 19 / 288–303 | Enemy-free preparation corridor. Large health c6,row10 and large ammo c10,row10. Floor11 continues to the shutter. |
| 20 / 304–319 | Shared 16-tile arena; door304, rows8–10; boss marker315,row10. Interior floor11 and ceiling row2 boundary; preserve `ROOM()` floor176/top32. |

Acts occupy screens1–4,5–8,9–12,13–16,17–20: teach, introduce checkpoint recovery, teach enemy timing, combine traversal, prepare the boss. Supplies are authored markers and never depend on a random enemy drop.

## Platform route and safe waits

The screen15 platform is32×8px. Its starting center x is3688 (`230*16+8`), top y160, and its upper endpoint has the same x and top y64. Travel is vertical upward96px. The240-tick cycle is bottom wait45, linear rise75, upper wait45, linear descent75. Start at the bottom wait. A legacy marker at global230,row10 yields y176 before the constructor subtracts16; record the actual top160 explicitly so the future route metadata does not apply the offset twice.

Waiting floor c2–4 is safe. The four-tile shelf at c10–13 has top96, permitting a downward jump from the upper endpoint. Missing it lands on floor11. Keep enemies out of the ride and landing screen. A world platform record derives phase from shared stage `playAge`, advancing offscreen without resetting when its visible entity spawns. Stage load and normal retry reset that age: hold the starting endpoint during the shared60-tick safe grace, then begin the first45-tick departure wait. Pause freezes the age. The route starts before it becomes compulsory and cannot disappear while supporting Nova.

## Goliath state and attack specification

Keep name GOLIATH MK-II, maxHP28, body contact4, and no weakness. Base Buster pellet/charge1/charge2 damage is1/2/3; arms-upgraded maximum charge deals4. Other weapons deal1. Ordinary accepted hits give12 ticks invulnerability. There is no weakness stun. Keep entry descent, pose45, health fill, tangible fight, and100-tick death sequence.

Select `walk`, `cannon`, `missile`, `jump` from a shuffled bag containing each once. If the next bag begins with the last attack, swap its first two entries. Initial idle remains50 ticks; subsequent idle remains44 above14HP and26 below14HP. Once selected, add a24-tick warning state with movement stopped. Warning clocks and active attack clocks are separate: the active clock starts at0 after the warning. This changes time to first action but leaves the following active behavior explicit.

| Attack | Warning, active events, dodge, and recovery |
| --- | --- |
| Walk |24-tick leg-brace tell; speed0.7 toward locked facing. Stop after active70 or wall. Jump over or retreat. Return to ordinary idle; keep footstep effects every24 active ticks. |
| Cannon |24-tick cannon glow; **two** aimed three-ball volleys at active12/34, speed2.3, damage3. End after58. This deliberately removes the old third volley. Move between volley aims; use remaining24 ticks and idle to charge. |
| Missile |24-tick shoulder-rack tell; existing homing missiles at active10/34, damage3, lifetime260. End after70. Move to bend their paths; do not hide the first launch with camera shake. |
| Jump |24-tick crouch; active0 launches vy−6.5, horizontal target velocity clamped±2.4 using52-tick targeting divisor. Landing produces two speed2.6 damage3 ground waves and returns to idle. Jump the waves; firing during the landing/idle interval is safe if spacing is maintained. |

Low HP changes idle only. Every warning remains24 and projectile counts remain as specified. Body collision only applies during fight. Death clears enemy shots; clear records intro completion and routes to master selection without a weapon-get screen.

## Checkpoints, recovery, and acceptance

Checkpoints are global96/208,row10 with at least three safe floor tiles. Their existing x-crossing activation remains appropriate. Door entry supplies the third checkpoint at x`304*16-40`,y176. Normal death subtracts a life and returns to the latest checkpoint, restoring player health and Buster while retaining ammo, activated checkpoints, and collected map supply flags. Game over occurs when lives fall below0; Continue sets lives2, reloads a fresh stage, resets its checkpoint, and refills weapon ammo. Campaign progress and permanent inventory from other stages survive. There are no permanent pickups to award here.

Acceptance includes a complete baseline-health/Buster run, every gap without dash, platform arrival at both endpoint waits, destruction and triggering of both Icicles, deaths before/after both checkpoints and in the boss room, and all four boss attacks above/below14HP. Verify no intro clear grants a weapon or upgrade and that selection exposes all eight masters. Recorded outcomes and verification limits are below.

Treat floor9 shelves as jumpable approach steps, not ceilings over a walk-under floor11 corridor: that underside gap is only16px. Optional supply platforms above the main route must preserve at least32px clearance or provide the specified base-jump route over them. A decorative rear wall cannot extend downward and seal the ordinary route. Verify platform phase consistency after leaving and reentering its screen, the60-tick retry grace followed by45-tick wait, and the upgraded4-damage charge independently from baseline damage.

## Art, music, and owning source

Generate intact/broken guardrails, cracked road edges, visible checkpoint beacons, platform rail indicators, and four distinct Goliath warning poses. Hazards must remain discernible against the sunset. Preserve generated JavaScript art and sprite anchors. Extend the intro song with a contrasting overpass phrase while preserving a seamless loop; use existing boss/clear transitions and synth effects.

Owning sources are [level data](../../../../js/levels.js), [entities/platforms](../../../../js/enemies.js), [Goliath](../../../../js/bosses.js), [campaign orchestration](../../../../js/game.js), and [audio](../../../../js/audio.js). Shared expansion rules belong to the campaign gameplay documents; this stage document owns geometry and encounter placements.

## Implemented validation

`tools/check-highway.cjs` exercises a full seeded2026 baseline28HP/Buster run from the real warp through all nineteen traversal screens, shutter, entry/pose/health fill, Goliath death/victory and intro-only clear. It uses actual held keyboard input and fixed jump/charge/wait waypoints; no dash, armor, position correction, HP/invulnerability grant, death or retry occurs in that run. It finishes with8HP and zero permanent/weapon rewards. A separate enemy-isolated full route verifies all compulsory gaps and joins with the same real Player physics; it is geometry evidence, not a combat completion claim.

Focused fixtures explicitly position actors for section tests: real-input lift boarding, both endpoint waits and full return ride, upper-shelf dismount; deaths before/after both checkpoints and in the boss room; actual170-tick retry and GameOver/Continue/reveal fresh reload; and both Icicle trigger→fall→Buster destruction paths. A hanging row3 Icicle cannot be shot from the flat road by a baseline jump: the muzzle tops out near110px, below its48–64px body. Destruction checks wait for its actual fall instead. Retry preserves ammo/collected supply flags and restores full HP/Buster; GameOver reload resets checkpoints/supplies/ammo while retaining earned progress/equipment.

Encounter fixtures check all four attacks at28/14/13HP, warning24 versus active0 clocks, exact volley counts/times/speeds/damage, jump targeting/landing waves, idle/wall recovery, damage rules and sprite anchors/cache/read-only drawing. Four seeds check bag boundaries; three additional arena-only real-input baseline Buster clears cover different attack orders. These fixtures do not prove every possible attack order, human no-damage mastery, controller feel or perceived audio quality.

The existing intro second phrase is retained. Root inspected the expanded stage in the real browser, including road break/cracked edges and the lift/arrival screen, and confirmed five-map smoke without runtime errors. [The isolated real Canvas tell atlas](../../../../tools/highway-visuals.html) exposes the four warning poses, exact mirrors/flashes and rear-road hardware for visual acceptance.
