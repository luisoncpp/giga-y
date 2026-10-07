# Storm Reactor — stage and Volt Serpent specification

> **Superseded layout (2026-10-06):** the stage layout, secrets and hazards below are replaced by the [Storm Reactor redesign](04-storm-reactor-redesign.md) (320×28, now implemented). The Volt Serpent attack contract below remains the encounter reference; current runtime lives in `src/bosses2.ts`.

> **Rework note (2026-10-05):** `heart-elec` needs Boots (an armor-ability secret, not a weapon door). Armor-gated secrets are allowed, so this can stay; candidate material for this stage: unpowered machines that Spark switches on. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is pulse (appearing) blocks and arc beams; see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

Status: proposed behavior approved for future implementation, not current gameplay. Return to the [campaign plan](../README.md).

Shared contracts: [world mechanics](../gameplay/world-mechanics.md), [weapons and weaknesses](../gameplay/weapons-and-weaknesses.md), [player upgrades](../gameplay/player-upgrades-and-tanks.md), and [campaign saving](../gameplay/campaign-and-saving.md). The heart's anti-bypass geometry and Serpent timings below are stage-specific requirements.

## Identity and geometry

| Field | Target |
| --- | --- |
| Stage ID / display name | `elec` / STORM REACTOR |
| Theme / stage music / boss music | `elec` / `elec` / `boss` |
| Boss / reward | `serpent` / VOLT SERPENT; clear unlocks Spark Seeker |
| Difficulty | Medium; moving platforms and safe optional air-dash exploration |
| Size / baseline |320×14 tiles, twenty16-tile screens; current152, target2.105× |
| Permanent ID | `heart-elec`; no armor or tank in this stage |

Screen numbers are one-based; global/local columns and rows zero-based. Local `c` becomes global`16*(screen-1)+c`. Default floor11 has top176px, filled rows11–13. Start is global2,row10. Grounded markers use support row−1, Drones row5. The camera remains horizontal in a256×224 world view. Platforms use explicit routes below; regular Walker/Drone/Turret/Hopper/Roller behavior remains unchanged. Icicles are unused.

Required rises are at most two tiles; ordinary gaps at most four, with at least four safe launch/arrival tiles. Platform crossings are longer but have indefinite waiting pads. All ordinary screen joins have two floor11 tiles at each end. The one explicit exception is the continuous lower bypass crossing screens10/11/12 at row13 beneath the heart. Optional elevated routes never obstruct main traversal. No weapon, armor, or tank is compulsory for clear.

## Twenty-screen manifest

| Screen / tiles | Terrain, encounters, supplies, and safe recovery |
| --- | --- |
| 1 /0–15 | Floor11, spawn c2, Walker c13; protected generator scenery beyond railing establishes theme without a new electric hazard. |
| 2 /16–31 | Four-tile gap c6–9; normal launch c2–5 and arrival c10–13. No enemies; small health c14,row10. |
| 3 /32–47 | Interior floor9 terrace c8–13 above recovery floor11; Turret c12 on terrace. Small health c3,row10; exits floor11. |
| 4 /48–63 | Horizontal carrier c4 crosses gap c5–12; dry endpoint pads; no turret or drone covers the waiting area. |
| 5 /64–79 | Roller c12 on floor11; floor9 refuge c3–6 before its150px activation distance. No lethal floor during fight. |
| 6 /80–95 | Vertical platform c6 rises96px; four-tile arrival shelf c10–13 floor6. Lower floor11 catches misses; drop to floor11 at c14–15. |
| 7 /96–111 | Checkpoint c0,row10, safe c0–2; large health c3,row10; Walker c12 on floor11. |
| 8 /112–127 | Cable shelves c4–6 floor9 and c7–11 floor7 over recovery floor11. Drone c12,row5; small ammo c3,row10. |
| 9 /128–143 | Floor11; Hopper c10; optional single-layer floor8 ledge141–143 begins exploration, leaving32px below it; main joins floor11. |
| 10 /144–159 | Main floor11 until158 then lower floor13 at159. Optional climb: one-layer152–154 floor8,155–157 floor7,158 launch floor6. |
| 11 /160–175 | Main lower floor13 throughout; upper gap159–169, isolated heart shelf170–173 floor6. No enemies in failure recovery. |
| 12 /176–191 | Lower floor13 through180; step181–183 floor12 then184+ floor11. Main rejoin184; Turret c14 on floor9 terrace, away from recovery. |
| 13 /192–207 | Horizontal carrier c4 above spikes c5–12 at row11, solid row12 underneath. Dry departure/arrival pads and no hostile fire. |
| 14 /208–223 | Checkpoint c0,row10, safe c0–2; small health c3,row10; Walker c12 on floor11. |
| 15 /224–239 | Vertical platform c5 to floor6 arrival c9–12; Drone c14,row5 beyond arrival. Lower floor11 recovery; exits floor11. |
| 16 /240–255 | Interior floor9 shelf c4–7 then floor8 shelf c8–10; Roller c12 on lower floor11; small ammo c3,row10. |
| 17 /256–271 | Four-tile gap c6–9 with four-tile launch/arrival pads; no projectile enemy covering either edge. |
| 18 /272–287 | Floor11; Hopper c5, Turret c13 on floor9 shelf c11–14. Fight from broad lower ground before shutter approach. |
| 19 /288–303 | Enemy-free floor11; large health c6,row10, large ammo c10,row10; no final moving platform at door. |
| 20 /304–319 | Shared arena door304 rows8–10, boss315,row10; floor11/top176, ceiling boundary top32; no map spikes inside. |

Acts are exterior substations1–4, relay machinery5–8, optional cable gallery9–12, combined maintenance13–16, generator approach17–20. Screen13 spikes are an escalation after the earlier safe carrier crossing; never add a second threat to its waiting pad. Step from the lower secret bypass is normal terrain and does not require another air dash.

## Explicit platform routes

Each platform is32×8px and has a240-tick cycle: departure wait45, linear outbound travel75, arrival wait45, linear return75. A world record derives phase from shared stage `playAge`, advancing offscreen and never resetting because its visible entity spawns or the camera returns. Stage load and normal retry reset that age, hold the departure endpoint during60-tick shared safe grace, then begin the first45-tick departure wait. Pause freezes the age. Anchors below give actual center x and top y, separate from the legacy marker's foot-style y.

| Platform | Start center x / top y | End center x / top y | Direction / legacy marker |
| --- | --- | --- | --- |
| Screen4 carrier |840/160 (`52*16+8`) |968/160 | Right128px; global52,row10 gives y176 before constructor−16 |
| Screen6 lift |1384/160 (`86*16+8`) |1384/64 | Up96px; global86,row10 gives y176 before constructor−16 |
| Screen13 carrier |3144/144 (`196*16+8`) |3272/144 | Right128px; global196,row9 gives y160 before constructor−16 |
| Screen15 lift |3672/160 (`229*16+8`) |3672/64 | Up96px; global229,row10 gives y176 before constructor−16 |

Horizontal carriers overlap the dry c13 arrival pad sufficiently for a simple dismount. Screen13 top144 leaves32px above row11 spikes; Nova must never be carried into their inset hazard box. Lift arrivals are floor6/top96, allowing a downward jump from top64. The upper endpoint keeps Nova's head above38px, within the224px scene and below no authored solid ceiling. Keep arrival shelves at least four tiles wide. Platforms remain alive while supporting Nova and spawn before compulsory use; their paths cannot rely on an entity beyond its camera despawn margin.

For horizontal carriers only, arrival c13–15 continues into three safe floor11 tiles of the following screen, yielding six tiles across the join. Both lift arrival shelves remain four tiles within their own screen: c10–13 in screen6 and c9–12 in screen15.

## Heart route and anti-bypass geometry

`heart-elec` is global171,row5, supported by the isolated shelf170–173 at row6/top96. It grants2 maximum HP once. Optional single-layer floor8 shelves141–143 and152–154 permit a48px full base jump or side-wall kick while leaving32px below. Continue from152–154 floor8 to155–157 floor7, then launch158 floor6. Eleven empty upper tiles159–169 separate launch from arrival170. Boots air dash is the intended gate. An interrupted yellow cable and visible heart advertise it without requiring helmet detection.

The lower route is floor13/top208 at159–180, giving112px vertical separation from the shelf. Floor11 below it would leave80px, enough for Nova's54px jump plus26px body to threaten a shelf-side wall kick; therefore floor11 is explicitly prohibited here. Do not place intermediate ledges, climbable wall faces, boxes, rails with collision, or a moving platform between launch158 and shelf170 or beneath the shelf. The shelf itself is only one tile thick; the reachability check must still attempt wall kicks against both of its16px sides.

After collection, drop from shelf173 toward the lower floor. Continue through floor12 at181–183 to floor11 at184. The return has no stairs rising back toward the upper heart: the floor12 step is beyond shelf reach and only returns to the ordinary route. Failure during an air-dash attempt also lands on lower floor13; no spike, enemy, or fall death punishes exploration. Entering the bypass automatically follows the horizontal camera and does not require a lower camera. Keep adequate26px standing clearance above floor13.

Both optional entry shelves are single-layer floor8 slabs, never floor9, leaving32px above main floor11. Nova can walk continuously underneath and proceed to the floor13 bypass without ascending, obtaining boots or finding an escape shaft. Higher approach slabs only increase that clearance. Do not add a front/back enclosure wall under the isolated heart shelf; preserve at least32px anywhere an optional slab crosses a lower walking path. These restrictions supplement the112px anti-wall-kick separation and do not weaken it.

## Volt Serpent state machine

Keep28HP, nine armored segments, head-only damage, and Spark reward. Blaze Arc and Quake Driver are equal weaknesses:4 damage,30-tick invulnerability/stun. Nonweak hits give12 invulnerability; base Buster1/2/3, arms-upgraded maximum charge4, and other weapons1. Head contact4, segment contact3, normal attacks3, bolts4. Segments remain `noHome` and deflect shots during fight. Suppress their player contact outside fight; current intro contact is an implementation defect to correct.

Quake pods must test direct enemy collision before floor-wave conversion so a falling pod can hurt the flying head. The dive also reaches floor level, making the wave an additional legitimate opportunity. Do not introduce a second head-only defense that makes the approved weakness unreliable.

Choose spread/bolt/dive from shuffled bags with no immediate repeat across boundaries. Keep swim120 ticks with phase increment0.022, shortened80/increment0.028 below14HP; ordinary sinusoidal amplitudes92/40 remain. A weakness hit cancels the current AI, future unreleased attacks, bolt-column warnings, and pending dive reticle, then returns to idle after30-tick stun rather than resuming the interrupted attack. Already emitted `EShot` entities, including active bolts, remain alive with their original lifetimes; head motion stops during stun.

| Attack | Timeline, dodge, and recovery |
| --- | --- |
| Spread | Same attack clock: fire22→24; low-HP second46→48; end64→66. Retain five aimed rays at±0.3/±0.6 radians, speed2.4. Head slows during preparation. Move between rays; after final fire,18 ticks plus following swim give recovery. |
| Bolt | Keep reposition toward center/top through30, column warnings at30, release66, bolt lifetime22, exit100. Three columns normally, at most four low HP. Deduplicate clamped columns and reserve a40px safe lane; omit an extra column if necessary. Floor marks remain visible for36 ticks before release. |
| Dive | Extend preparation22→24. At tell tick0 capture the head's launch center and Nova's center x. Clamp destination x to the intersection of `[ROOM().l+12, ROOM().r-12]` and `[launchX-64, launchX+64]`; pair it with fixed head-center y`ROOM().floor-head.h/2-3`. Display this destination unchanged for the full24 ticks and hold the head at its captured launch point. At24 release speed4.6 along the fixed launch-to-destination vector; never retarget during tell or flight. End56→58 or on arrival/floor/wall contact, clamp the endpoint inside the room, and return to swim. The64px horizontal bound ensures even the highest launch can reach its floor-level destination within the34-tick flight window. Dash away from the announced destination; direct Quake and ground-wave opportunities remain available. |

All tells stay fixed at low HP. On death remove all nine segments and warning records, clear enemy shots, and use the existing100-tick defeat sequence. Keep serpent segment placement along the trail rather than independent random orbit behavior. Clear sets the elec master flag and routes through Spark weapon-get before selection.

## Recovery, art, and acceptance

Traversal checkpoints96/208,row10 are safe for at least three tiles. Door304 stores the pre-door checkpoint at x`304*16-40`,y176. Normal death restores health/Buster while retaining ammo, checkpoint activation, and collected map supplies. Game-over Continue sets lives2, reloads the map with full ammo and ordinary supply markers, and clears the session checkpoint. The permanent heart flag survives death, game over, stage revisit, and save/reload; collect/save immediately and never award it twice.

Future acceptance covers base movement/Buster clear; all four platform endpoint waits; safe dismount over spikes; failed upper jumps landing on floor13; successful boots air dash; baseline jump from below, shelf-side wall kick, wall-kick dash, approach from the right, and repeated-dash exploit attempts; safe return through184; direct Quake and Blaze hits on head; correct segment targeting/contact rules; edge-clamped bolt safe space; both health-band attack clocks; and deaths at all checkpoints. These tests are prerequisites for gameplay implementation acceptance, not claims about this document-only change.

Also verify world platform phase continuity after camera reentry,60-tick retry grace before the first45-tick wait, arms maximum-charge4 damage, and weakness hits during bolt/dive preparation cancel unreleased warnings and attacks while existing active bolts/projectiles keep their original lifetimes. Move throughout the dive's24-tick tell and verify destination and launch point stay fixed; the release vector must still target the tick0 capture, and the endpoint must remain floor-level and reachable by Quake.

Walk beneath optional floor8 shelves141–143 and152–154 without ascending them and verify32px lower clearance. Test their optional48px full jumps/side-wall kicks separately, retaining the floor13 anti-bypass underneath159–180 and the11-tile air-dash gap unchanged.

Generate cable breaks, platform route rails/endpoint lamps, a clearly hollow lower bypass, dive targeting reticle, and readable bolt columns. Extend electric music with a quiet maintenance phrase followed by the generator reprise near17; preserve loop and boss/clear transitions. Sources: [levels](../../../../js/levels.js), [entities/platforms](../../../../js/enemies.js), [Serpent](../../../../js/bosses2.js), [weapons](../../../../js/player.js), [campaign](../../../../js/game.js), [audio](../../../../js/audio.js).
