# Magma Foundry — stage and Cinder Mantis specification

Replacement authority: [the Foundry vertical slice](02-magma-foundry-vertical.md) supersedes this page's stage geometry, encounters, secrets and world metadata. The implemented Cinder Mantis/reward and shared-system contracts below remain authoritative; old route acceptance is only a functional checkpoint.

Status: implemented; semantic/real-input checks and real Canvas review passed. Return to the [campaign plan](../README.md).

Shared contracts: [world mechanics](../gameplay/world-mechanics.md), [weapons and weaknesses](../gameplay/weapons-and-weaknesses.md), [upgrades and tanks](../gameplay/player-upgrades-and-tanks.md), and [campaign saving](../gameplay/campaign-and-saving.md). Specific geometry, gates, and boss timelines below supplement those contracts.

## Identity and construction

| Field | Target |
| --- | --- |
| Stage ID / name | `fire` / MAGMA FOUNDRY |
| Theme / music / boss music | `fire` / `fire` / `boss` |
| Boss / reward | `mantis` / CINDER MANTIS; clear unlocks Blaze Arc |
| Difficulty | Medium; lava spacing and telegraphed pressure, playable first with Buster |
| Size / baseline |320×14 tiles, twenty16-tile screens; implemented320; previous152, expansion2.105× |
| Permanent IDs | `heart-fire`, `armor-arms` |

Screen numbers are one-based; rows and tile columns zero-based. Local column `c` maps to `16*(screen-1)+c`. Default support is floor11, top y176, filled below through row13. Start is global2,row10. Grounded spawn markers and supplies use support row minus1; Drones use row5. Every traversal screen's first/last two columns join at floor11 unless an optional upper seam is expressly listed. Main-route step rises are at most two tiles, gaps at most four, and landings at least four tiles. No dash, weapon, or armor upgrade is compulsory. Never combine ceiling spikes with the required jumps.

Keep existing Walker, Hopper, Turret, Roller, and Drone stats and activation ranges. Icicles are unused. Lava cells occupy the stated gaps beginning at row12 unless otherwise noted; remove floor11 in those gaps. A jump landing stays dry. Ordinary combat terraces have no lethal floor so a knockback does not make routine encounters unavoidable deaths.

## Twenty-screen manifest

| Screen / tiles | Terrain, encounters, and supplies |
| --- | --- |
| 1 /0–15 | Flat yard, spawn c2, Walker c13 on floor11; protected decorative lava establishes the theme without entering the collision route. |
| 2 /16–31 | Four-tile lava gap c6–9; dry launch c2–5 and arrival c10–13. No enemies; small health c14,row10. |
| 3 /32–47 | Loading steps c4–6 floor9 and c7–10 floor7 above dry recovery floor11. Hopper c9 on floor7; drop to c14–15 floor11. |
| 4 /48–63 | Dry floor11; Turret c12 on floor9 shelf c10–13. Small health c4,row10 before its sightline. |
| 5 /64–79 | Horizontal carrier anchored c4 across lava c5–12. Dry endpoint pads c0–4/c13–15; no hostile fire during waits. |
| 6 /80–95 | Lava gap c6–9, dry c10–15 arrival. Drone c13,row5 activates from safe floor; shoot before crossing if it approaches. |
| 7 /96–111 | Checkpoint c0,row10; safe c0–2; large health c3,row10. Remaining floor is dry; Walker c12. |
| 8 /112–127 | Roller c12 on dry floor11. Refuge c3–6 has top row9; keep approach unobstructed and refuge before150px activation. |
| 9 /128–143 | Cooling duct floor11, ceiling row7 across c3–12; Walker c11; small ammo c4,row10. No lava inside duct. |
| 10 /144–159 | Main floor11 remains clear beneath the optional one-layer floor8 shelf154–156, then floor7 at157–159. The floating approach begins the heart route without blocking the lower path. |
| 11 /160–175 | Main floor11 with Hopper c13; optional floor6 alcove holds heart166 and gate162. Upper seam from screen10 is documented below. |
| 12 /176–191 | Main floor11; Turret c12 on floor9 terrace c10–13. Large ammo c3,row10; heart route returns before this encounter. |
| 13 /192–207 | Second horizontal carrier c4 across lava c5–12, dry endpoint pads; no turret can fire into its waiting pad. |
| 14 /208–223 | Checkpoint c0,row10, safe c0–2; small health c3,row10; Walker c12. Dry floor throughout. |
| 15 /224–239 | Main floor11; optional one-layer floor8 shelf228–231 reaches Gravity-gated arms cache236. Its underside leaves32px lower clearance. Drone c15,row5 (global239) remains on the lower route, outside the sealed rear wall238. |
| 16 /240–255 | Four-tile lava gap c5–8 with dry c0–4 launch and c9–15 arrival. No enemies over the gap; keep both joins floor11. |
| 17 /256–271 | Second four-tile lava gap c4–7; dry launch c0–3 and arrival c8–15. Floor9 terrace c10–13 above dry recovery; Hopper c12 on r9; small health c3,row10. |
| 18 /272–287 | Dry floor11; refuge c2–4 at floor9, Roller c6 and Walker c13. Fight from stable ground before advancing. |
| 19 /288–303 | Enemy-free dry approach; large health c6,row10, large ammo c10,row10; floor11 reaches shutter. |
| 20 /304–319 | Shared flat room: door304 rows8–10, boss315,row10. Arena floor11; no lava or platforms inside. |

Screens1–4 teach lava spacing;5–8 combine carrier traversal and grounded combat;9–12 introduce optional cooling paths;13–16 test traversal and a second secret;17–20 finish the second gap before reducing lethal pressure for Mantis. The final two lava crossings occupy separate screens so each has four-tile minimum launch/arrival pads. All safe screen joins retain floor11; a lava gap beginning near the join never deletes the adjoining dry tile.

## Carrier configuration

Both carriers are32×8px and follow a240-tick route: departure wait45, rightward linear travel75, arrival wait45, leftward return75. A world record computes each phase from shared stage `playAge`, including offscreen travel; camera entry and entity reconstruction never restart a route. Stage load and normal retry reset that age, hold the departure endpoint during60 ticks of shared safe grace, then begin the first45-tick wait. Pause freezes the age.

| Carrier | Start center x / top y | End center x / top y | Travel / legacy anchor |
| --- | --- | --- | --- |
| Screen5 |1096/160 (`68*16+8`) |1224/160 | Right128px; marker global68,row10 supplies y176 before constructor−16 |
| Screen13 |3144/160 (`196*16+8`) |3272/160 | Right128px; marker global196,row10 supplies y176 before constructor−16 |

Record platform top explicitly rather than treating marker y as its top. Endpoint pads offer safe indefinite waiting. The arrival overlap extends far enough into c13 to dismount without a mandatory precision jump. Carrier entities remain alive while supporting Nova and are spawned before their route is needed. Their actual endpoints fit the authored screen; no generic default travel is assumed.

Each carrier's c13–15 arrival pad continues into at least the first three dry, enemy-free tiles of the next screen, yielding six safe tiles across the join. This is the carrier-specific landing exception to the ordinary four-tile within-screen minimum.

## Secret entrances, gates, and return paths

`heart-fire` is at global166,row5, support row6; acquisition adds2 maximum HP once. The optional floating approach starts with one-layer floor8 at154–156, then floor7 at157–159 and outside floor6 at160–161. The initial48px rise is accessible with a full base jump or side-wall kick; each subsequent rise is16px. Only this optional upper route joins screens10/11 above the common floor. The vault's one-tile-thick floor is global162–169,row6; its one-tile-thick ceiling is162–169,row3; its sealed back wall is169,rows3–6. Chamber interior is163–168,rows4–5. Cryo gate162 fills the complete opening,rows4–5, leaving32px clearance only after opening. Frost emblem and a coolant pipe point to it. A tagged barrier accepts Cryo Shield orb impact; ordinary terrain does not acquire a new universal melting/freezing rule. Opening updates collision and visuals together. The named gate is the chamber's only entrance and exit: return left through the opened gate, then back along the floating approach and drop to dry floor11 outside the vault. Roof, floor and rear wall remain solid; no downward chamber-edge exit exists.

`armor-arms` is at236,row7, support row8. Entrance228 uses a single-layer floating floor8 shelf228–231, reached with a full48px base jump or side-wall kick. There is no floor9 approach step. The vault's one-tile-thick floor is232–238,row8; its one-tile-thick ceiling is232–238,row5; its sealed back wall is238,rows5–8. Chamber interior is233–237,rows6–7. Gate232 fills the complete opening,rows6–7. A purple magnetic coil identifies its Gravity Anchor requirement. Gravity's orb or40px field opens the tagged latch from an accessible firing ledge; opening persists for the loaded map. The chamber grants the canonical arms improvement defined in the gameplay documents. Its only exit is left through the opened gate, then back along the approach shelf or down to dry main floor outside the enclosure. There is no drop from a chamber edge and no entrance through its right wall, ceiling or floor. No other armor, tank, or boots capsule is placed here.

The heart vault floor6 is one tile thick, leaving64px above the lower floor11 route; the arms vault floor8 is one tile thick, leaving32px. Both exact boxes are sealed on top, bottom and right, with the full-height front gate as their only opening. Front/back enclosure walls end at the support row, never extend below it, and cannot seal the lower route when gates are closed. All optional entry shelves begin at floor8, are only one layer thick, and leave at least32px below them; do not add floor9 slabs or fill their undersides. Nova can walk continuously on main floor11 beneath both approaches and closed vaults without first ascending or needing an escape shaft. Normal death preserves each gate's loaded-map open state; fresh stage entry reconstructs gates from permanent acquisition and gate rules.

## Cinder Mantis state machine

Keep28HP, name and fire identity. Clear sets the fire/master flag and unlocks Blaze Arc through weapon-get before selection. Cryo Shield and Hive Needle are equal weaknesses:4 damage,30-tick invulnerability and30-tick stun. A weakness hit cancels the active AI and all future unreleased attacks/warning records, then returns to idle after the stun; it does not resume the interrupted timeline. Base Buster pellet/charge1/charge2 deal1/2/3; arms-upgraded maximum charge deals4; other weapons1. Nonweak invulnerability remains12. Contact4, all fire projectiles/flames3. Weakness does not delete already emitted projectiles; their lifetimes and ordinary collision remain meaningful.

Use shuffled `hop/slash/crescent/leap` bags, swapping the next bag's first entry if it repeats the last attack. Initial idle50; later34 or18 below14HP. Named warning clocks precede active clocks only where listed; other timing changes are explicit.

| State | Timeline, dodge, and recovery |
| --- | --- |
| Hop | Add stationary24-tick leg-brace warning; active state retains two jumps at vy−4.2/vx±1.9. Land after each; after the second return to ordinary idle. Retreat or pass underneath an announced jump. |
| Slash | One combined windup/active clock: windup extends18→24; lock facing at0, rush speed4.4 starts24; end extends80→86 or wall after rush begins. Jump the rush, attack during stationary windup or following idle. |
| Crescent | Same state clock: first arc16→24; low-HP second34→42; end50→58. Arcs retain speed2.6 and gravity0.18, splitting into two speed2.4 damage3 floor flames. Jump the flames; remaining16 ticks after the second arc plus idle supply recovery. |
| Leap | Add24-tick crouch warning, then active0 launches vy−7 toward opposite arena side using56-tick horizontal divisor. Retain aimed airborne shots18/28/38, speed3; landing returns to idle. Cross beneath its announced path, avoiding the three shot aims. |

Low HP changes ordinary idle and adds the second crescent; warning lengths never shorten. Existing entry/pose/fill and100-tick death lifecycle remain. Do not add lava hazards to compensate for the longer stage.

## Recovery, art, and acceptance

Traversal checkpoints96/208,row10 have three safe tiles, then door304 establishes the pre-door checkpoint x`304*16-40`,y176. Normal death restores health/Buster, retaining ammo, collected map items and active checkpoint state. Game-over Continue sets lives2, loads fresh terrain and supply markers, clears session checkpoint, and fills ammo. Permanent hearts/armor remain collected across either path and future revisits; acquisition is saved immediately and cannot be repeated for extra health.

Acceptance scope: complete the main route with base movement/Buster and no permanent pickups; verify both carrier waits, all four-tile lava jumps, Cryo orbit and launch gate hits, Hive boss weakness, Gravity orb and field latch hits, blocked attempts without the required weapons, both secret returns, retry after opening a gate, save/reload after acquisition, and both health-band boss timelines. Supplies may remain unused or be exhausted on retries; do not silently refill them on normal death.

Also verify uninterrupted world platform phase after camera reentry,60-tick retry grace before the first45-tick wait, base traversal past both closed vaults, preservation of opened gates on normal death, arms maximum-charge4 damage, and weakness cancellation before an unreleased crescent/leap shot while already emitted shots survive. Attempt entry into each closed vault by base jump, wall kick and dash-wall kick from its right side, roof and underside; none may enter the chamber. Verify the arms rear wall238 remains sealed even though its outer surface is reachable from the main floor. Both collected secrets must return through their named opened gate.

Walk on floor11 beneath floating approach154–156 and228–231 while both gates are closed, without jumping onto them; verify32px or greater clearance throughout. Separately verify the optional48px base jumps onto the first shelves and their16px upward connections.

Generate coolant clues, magnetic coil, platform endpoint lamps, lava edge highlights, and four Mantis warning poses using JavaScript art. Add a cooling-duct phrase to fire music and a furnace reprise near screen17; preserve looping and boss/clear transitions. Owning sources: [levels](../../../../js/levels.js), [entities/platforms](../../../../js/enemies.js), [Mantis](../../../../js/bosses.js), [weapons](../../../../js/player.js), [campaign](../../../../js/game.js), and [audio](../../../../js/audio.js).


## Implementation acceptance

`tools/check-foundry.cjs` completes the entire main route with actual enemies, baseline28HP/Buster, real held keys/ticks and two actual carrier board/ride/dismount sequences. It reaches the shutter with28HP, runs the normal entry/pose/fill, defeats Mantis with7HP, then observes Blaze Arc reward and selection. Route and encounter each record seed2026. No route position/health/invulnerability override, dash, permanent pickup, death or retry is used. A separate enemy-isolated whole route establishes geometry alone. The two authored carrier chambers intentionally share the canonical terrain; their metadata IDs, anchors and stage contexts differ.

Focused section fixtures explicitly position Nova at the safe optional approach pads, then use real base48px shelf jumps,16px Heart rises, Cryo orbit/Gravity orb gate contacts, ordinary acquisition and front-gate returns. They verify a single save, maxHP/Arms charge thresholds, actual death/CP retry with open-gate preservation, saved reload/revisit suppression, and GameOver/Continue reconstruction while keeping earned equipment. Separate projectile fixtures test launched Cryo and the40px Gravity field. Positioned roof/rear/underside fixtures attempt jumps and dash/wall interactions against real collision and cannot bypass the closed fronts. Main-route movement establishes continuous lower-road clearance under closed vaults.

Exact boss fixtures cover HP28/14/13, four bag seeds, initial/recovery idle boundaries, separate hop/leap warnings, two hop landings, slash24 rush and wall/end86, crescent24/42/end58, arc gravity/flame split, leap launch/shots/landing, equal Cryo/Hive4 damage/30 stun/invulnerability, cancellation before pending releases and survival of emitted shots. The86-tick slash end test explicitly suppresses wall physics; a separate actual-physics test checks wall recovery. Arms maximum charge deals4 to the boss.

The Drone relocation from screen15 c14 to c15 preserves the canonical Arms roof/back corner at238,row5; enemy markers replace their terrain cell. Its spawned body clears that wall. Rear rails, endpoint lamps, lava lips, coolant and magnetic clues are cosmetic. [The real Canvas inspector](../../../../tools/foundry-visuals.html) checks four distinct warning poses, exact mirrors,46×46/22,46 anchors and silent read-only drawing, with both vault scenes. Coordinator browser inspection passed with no errors. Existing presentation fire music already provides the contrasting cooling phrase and furnace reprise; it is retained, with actual listening unverified. These bounded scripts establish the recorded route and encounter, not every random bag order or manual/controller play style.
