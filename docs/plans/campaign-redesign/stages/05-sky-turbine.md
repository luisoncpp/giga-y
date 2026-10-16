# Sky Turbine — Gale Raptor

> **Rework note (2026-10-05):** `armor-boots` (Buster vent) and `heart-wind` (Cryo fan grille) use gated sealed chambers. Boots should be base-kit exploration; heart candidates: a rope-held bridge or platform that Gale cuts on a revisit, or an unpowered fan that Spark starts. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is gusts and vertical updraft wind zones (fans as specified here are superseded); see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

**Status: proposed implementation specification; no gameplay change is implemented by this document.** This is one of eight independently selectable master missions after Highway Ruins. The stage ID is `wind`, the boss registry/progress key is `raptor`, and theme/music key is `wind`. Clearing it grants **Gale Cutter**. It has 320 columns and 14 rows, or twenty 16-tile screens: 304 traversal columns plus the 16-column arena. The horizontal camera remains 256×224 with `G.camy = 0`.

Read [campaign and saving](../gameplay/campaign-and-saving.md), [player upgrades and tanks](../gameplay/player-upgrades-and-tanks.md), [weapons and weaknesses](../gameplay/weapons-and-weaknesses.md), [world mechanics](../gameplay/world-mechanics.md), and [presentation](../gameplay/interface-and-presentation.md) for shared interfaces. The [package index](../README.md) maps the full campaign. Current implementation owners are [levels](../../../../js/levels.js), [entities](../../../../js/enemies.js), [player](../../../../js/player.js), [boss base](../../../../js/bosses.js), [boss registry](../../../../js/bosses2.js), and [orchestration](../../../../js/game.js).

## Geometry and authoring contract

Tile coordinates are zero-based. An entity/item marker at `(c,r)` supplies bottom anchor `(c*16+8,(r +1)*16)`; it does not supply the top-left corner. Screen N starts at column `16*(N-1)`. Enemy coordinates in the manifest are **local column,row**; checkpoints, pickups, and secret geometry are explicitly global. Enemy classes retain their current mechanics; no new regular enemy is required.

Every traversal screen enters and exits at row 11 ground. Profiles keep their first and last three columns on row 11 unless the manifest explicitly defines a short row 12 dip for clearance under a tank chamber; both dips return to row 11 at the actual screen seam. Raised required terrain fills downward. Optional secret shelves are single support layers, with enclosing walls ending at their chamber floor; the main corridor beneath keeps at least 32 pixels of free height. Optional 48-pixel access jumps are within the current full-jump height of approximately 51.5 pixels and have a wall-kickable shelf edge.

| Profile | Exact required terrain inside one 16-column screen |
| --- | --- |
| F | Solid floor row 11 throughout. |
| U | Floor row 10 at local 3–12, row 11 at 0–2/13–15; a 16-pixel rise/fall. |
| S | Floor 10 at 3–5, floor 9 at 6–9, floor 10 at 10–12, floor 11 at 0–2/13–15. |
| G3 | Remove floor rows 11–13 at local 6–8; floor 11 elsewhere. |
| G5 | Remove floor rows 11–13 at local 6–10; floor 11 elsewhere. |
| Arena | Shared boss room: door 304 rows 8–10, floor row 11, ceiling/walls, boss marker 315 row 10. |

No mandatory terrain rise exceeds 32 pixels; optional secret access is specified separately. G3 requires an ordinary full jump; G5 requires the existing grounded dash-jump, with four clear run-up columns 0–3 and a five-column landing 11–15. Required landing shelves are at least three tiles. Gaps are actual unsupported space; decorative water/clouds do not determine collision. Place start `(2, 10)`, checkpoints `(96, 10)` and `(208, 10)`, door 304 and boss 315 exactly. Checkpoints sit on permanent, nonmoving, hazard-free support. The door also supplies the existing pre-boss retry point.

## Twenty-screen route

Five four-screen acts: **rooftop onboarding; turbine gantries; maintenance galleries; exposed bridges; turbine crown**. `Walker/Drone/Turret/Hopper/Roller/Icicle` refer to existing spawn classes. Rectangle bounds stated as tile columns/rows include those cells; attach records to global columns by adding the screen origin.

| Screen / global columns | Profile | Encounters, hazards, route beat |
| --- | --- | --- |
| 1 / 0–15 | F | Start `(2, 10)`; Walker `(12, 10)`. No hazards; introduce an unobstructed Buster target. |
| 2 / 16–31 | S | Hopper `(11, 9)`; no force zones. Show two-tile rises and room to release jump. |
| 3 / 32–47 | F | Fan zone local columns 6–9, rows 5–10, rightward, delay 0; no enemy. Waiting floor at 3–5. |
| 4 / 48–63 | G3 | Drone `(13, 5)` beyond landing. No fan overlaps the jump, takeoff, or landing. |
| 5 / 64–79 | U | Turret `(12, 9)` on raised deck; sheltered approach at local 0–2. No gimmick. |
| 6 / 80–95 | F | Walker `(13, 10)`; boots recess above columns 80–92. Main floor remains clear below. |
| 7 / 96–111 | F | Checkpoint `(96, 10)`, large health `(99, 10)`; no actor before local 8. |
| 8 / 112–127 | F | Right fan columns 3–5, left fan 10–12, rows 5–10, delays 0/75; Roller `(14, 10)`. |
| 9 / 128–143 | S | Drone `(13, 5)`; frosted grille signage previews the next secret. No force at steps. |
| 10 / 144–159 | F | Heart enclosure occupies columns 146–159 above the main floor; no traversal hazard. |
| 11 / 160–175 | F | Turret `(12, 10)`; ceiling row 7 gives four free rows above floor. No fan. |
| 12 / 176–191 | G3 | Drone `(13, 5)`; a second three-column gap lies in screen 13, avoiding a short intervening landing. |
| 13 / 192–207 | G3 | Right fan columns 3–4, rows 5–10, delay 0, entirely before takeoff column 5; Hopper `(13, 10)` beyond landing. |
| 14 / 208–223 | F | Checkpoint `(208, 10)`, large health `(211, 10)`; safe first four columns. |
| 15 / 224–239 | F | Opposed fans columns 3–5/10–12, rows 5–10, delays 0/75; Walker `(14, 10)`. |
| 16 / 240–255 | G5 | Four-column dash run-up; no fan or enemy. Landing extends into the next screen. |
| 17 / 256–271 | S | Turret `(9, 8)` and Drone `(14, 5)`; upper crown fighting positions. |
| 18 / 272–287 | F | Fans columns 3–5/10–12, rows 5–10, delays 0/75; Roller `(14, 10)`. |
| 19 / 288–303 | F | Large health `(292, 10)`, large energy `(295, 10)`; no hazard or enemy. |
| 20 / 304–319 | Arena | Door `(304, 8..10)`, boss `(315, 10)`; shared floor 176 and sealed right wall. |

No additional enemy may occupy a checkpoint's first four columns, a first-demo waiting pocket, or the screen 19 recovery corridor. Health/energy listed there are ordinary map pickups, distinct from unique upgrades and tanks. Enemy markers return according to normal spawn rules; persistent collectible flags suppress unique pickups on replay.

## Signature mechanics

Fans use a **150-tick cycle: 30 off, 30 warning, 90 active**. The active zone contributes horizontal ±0.6 pixels/tick through an additional collision-resolved `moveX`; vertical velocity, gravity, and jump strength never change. Arrow lamps flash during warning and particle trails identify the active direction. Neither background turbines nor decorative clouds have collision. Each listed zone has at least three grounded waiting columns outside its rectangle. Required gaps contain no wind; screen 13's fan ends before takeoff, preserving the ordinary three-column jump.

For all listed world records, `delay` is a nonnegative first-cycle start delay, not a raw phase jump into an active hazard. Start with the shared 60-tick safe retry grace, then wait the listed delay and run the complete cycle from its safe first phase. Preserve configured delays between records. Advance cycle clocks only in `G.phase === 'play'` while Giga is alive; death recovery, pause, menus, boss-door transit, and boss encounters freeze traversal records. Checkpoint retry restores each record to its safe origin and repeats warning timing. Platforms begin at their first anchor. Gate-open state lasts for the current loaded map, while collectible acquisition is persisted separately.

## Optional secrets and return routes

### Exact enclosure geometry

All spans below are inclusive **global** tile columns. Supports and ceilings are single solid tile layers, not downward-filled terrain. Gate rectangles are exactly one column wide and the two stated free rows high; those cells start empty in static chunks and receive only the dynamic barrier. The ceiling starts at the gate column, closes the chamber overhead, and joins the back wall. Each back wall ends at its support row; no wall extends into the lower mandatory corridor.

| Secret | Gate column / free rows | Support layer, including approach | Ceiling layer | Back wall column / rows |
| --- | --- | --- | --- | --- |
| `armor-boots` | 86, rows 5–6 | 85–92 at row 7; approach 84 at row 8 | 86–92 at row 4 | 92, rows 4–7 |
| `heart-wind` | 148, rows 6–7 | 146–159 at row 8 | 148–159 at row 5 | 159, rows 5–8 |

For each gated row, the usable chamber begins one column after the gate and ends one column before the back wall. The gate-front column contains ceiling, the two barrier rows, and support; it has no separate lower or upper opening. Outside the approach, keep main-route headroom at least 32 pixels. Return goes through the opened gate and the declared approach; there is no reverse entrance through the back wall, underside, or ceiling.

Each secret is off the compulsory route. Its visible clue works without the helmet. The enclosure must seal every entrance except the named gate/opening: an overhead route, a platform reaching behind it, or a lower tunnel back into the chamber would invalidate the requirement. Opened gates permit the reverse journey; no collectible needs a death warp to leave.

### Boots — `armor-boots`

Place the capsule at `(88, 6)`, bottom anchor y 112, supported by row 7. Entrance column 80 remains on main floor 11. Take off from 82 onto the floating floor 8 shelf at 84, a 48-pixel optional full-jump rise; its side edge also permits a wall kick. Step 16 pixels higher onto floor 7 at 85. These shelves leave at least 32 pixels of clear main corridor underneath. The marked Buster-breakable vent is column 86, free passage **rows 5–6**, with solid ceiling row 4 and floor row 7. Enclose usable chamber columns 87–91 with the back wall at 92 so Giga cannot jump over the gate from the main route. Show a contrasting cracked seam and intermittent cyan light. Any Buster shot removes the marked vent; arbitrary terrain remains indestructible. Walk to the capsule, return through column 86, and descend the same steps to 80. Boots grant the air-dash behavior defined by the upgrade contract; finding them is optional.

### Heart — `heart-wind`

Place the heart at `(152, 7)`, supported by floor row 8. Entrance column 144 leads to takeoff 145 and a floating floor 8 approach shelf at 146–147, a 48-pixel optional full jump; the shelf edge is a wall-kick face. The Cryo-sensitive fan grille at column 148 occupies free rows 6–7 under ceiling 5. Chamber columns 149–158 have continuous floor 8 and sealed perimeter. A heart silhouette and frosted fan emblem are visible from the entrance. An orbiting or launched Cryo Shield projectile overlapping the gate's passage rectangle opens it for this loaded stage. The gate cannot be reached through ordinary fan zones elsewhere. Return through 148, move left off the approach shelf, and drop 48 pixels onto clear main floor at 145; walk back to 144. The route has no leap of faith, hidden spike, or armor prerequisite.

A heart grants permanent +2 max HP and heals 2, with the eight-heart campaign cap 44. Collecting unique content immediately persists its stable ID; a second contact, checkpoint death, exit/re-entry, or browser reload cannot award it again. Suppress collected item spawns without converting their chamber into compulsory progression. Stage reload may close the gate, but cannot recreate the item.

## Gale Raptor encounter

The flat arena begins at world x 4864. Its movement limits follow `ROOM()`: left 4880, right 5104, floor 176, top 32. Use ordinary boss entry, full 28-HP intro, death/victory, and weapon acquisition sequencing. Contact damage is 4; damaging encounter projectiles/fields are 3. Patrol/clamp hitboxes within bounds; no attack creates an instant-death terrain tile. Unless the attack says otherwise, shots launch from the boss center, have an 8×8 damage rectangle, ignore ordinary terrain until reaching room bounds, and expire at their stated lifetime. Blade variants use 12×6 rectangles, ground waves 12×12, and floor fountains a 12-pixel width spanning y 32–176. Warning shapes show these same lanes. A direction lock at equal player/boss x retains the current facing.

Select attacks through a shuffled three-entry bag, never repeating the previous bag's last attack as the next bag's first. All warnings retain full duration at low HP. Generic exposed recovery is 36 ticks, or 24 only while HP<14; table-specific 48-tick charge/roll recovery overrides it. During recovery accept Buster hits and face Giga without firing another attack. A warning's captured aim never tracks later movement unless the table explicitly captures a new launch aim.

| Attack | Warning / aim lock | Active behavior / duration | Safe response |
| --- | --- | --- | --- |
| Feather fan | 30-tick wing spread; aim captured at warning tick 30. | 45 active ticks; five blades at 2.2 px/tick over ±30 degrees, life 90. Below 14 HP use seven, retaining the same fan width. | Move out of the captured firing sector or jump through a visible gap; the boss stays at center y 112. |
| Low swoop | 30-tick horizontal path indicator; direction fixed at warning start. | 64 active ticks at 3.5 px/tick, center y 144; clamp against arena bounds, then settle on the floor. | Jump over the horizontal lane; shoot the grounded recovery. |
| Gust blade | 30-tick intake animation; gust direction fixed toward Giga at warning start. | 60 active ticks; ±0.4 collision-resolved horizontal force. At active tick 30 capture aim and fire one blade at 2.5, life 60. | Resist toward clear floor; change height when the blade is launched. Force ends with the attack. |

Use a 28-pixel-tall body with normal hover center y 112 and grounded recovery center y 162. A full-jump Buster reaches the hover body; jumping before firing Gravity Anchor places its field within 40 pixels. Spark Seeker can home on the boss. Neither weakness requires a temporary platform or the boots. There is no flight invulnerability or unannounced teleport. Weaknesses are **Spark Seeker and Gravity Anchor**; reward is **Gale Cutter**.

Buster boss damage is pellet 1, first charge 2, full charge 3; the arms upgrade raises full charge to 4. Nonweak specials deal 1. **Spark Seeker and Gravity Anchor** each deal 4 with the same 30-tick invulnerability/stun; neither is a secondary weakness. Evaluate guards first. A weakness interruption cancels the current attack state and any owned persistent field/pods, then resumes recovery; existing launched ordinary projectiles keep their bounded lifetime. Death/exit/retry clears all encounter-owned actors and projectiles. Do not let a lingering field inherit traversal-record pause/reset rules.

The reward weapon uses a 28-energy pool: **2 energy per cast; at most 2 active cutters**. Its exact projectile and gate interaction behavior comes from the shared weapons contract. No enemy/terrain gate here unlocks the stage's boss or consumes an armor part. Defeating an already-cleared boss grants no duplicate weapon or upgrade.

## Recovery, replay, and saves

On checkpoint death, preserve acquired hearts/armor/tanks, current special ammo, and acquired unique-ID flags. Restore full derived max HP and Buster selection, reset transient enemies/projectiles, reset traversal records safely, and respawn at the latest checkpoint; Giga's death during a boss encounter returns to the door checkpoint. Keep the stage's opened marked gates for this loaded-map retry. Do not refill tank contents as a side effect of death.

Exiting/re-entering this stage reloads its map and clears traversal checkpoints, restores ordinary stage-start weapon energy, and suppresses previously acquired uniques. Tank contents stay carried and do not automatically refill. Continue follows campaign flags rather than saving Giga's exact position. A clear records `raptor`, writes progress, and shows the weapon reward; collection itself must already have saved the unique flags, even if Giga exits or dies before the boss. Cleared missions remain replayable for missed secrets.

## Generated presentation

Generate pale-cyan turbine housings, brass gantries, cloudy parallax, and thin white gust particles. Keep the collision surface brighter than the clouds; fan arrows remain visible when Giga flashes. Raptor needs entry, hover, wing-warning, fan-fire, intake, swoop, landed-recovery, stun, and death poses with stable hitbox anchors. The stage music is a eight-bar rising arpeggio with short percussion responses; use a separate wind-warning sound and the common boss track.

Use the canonical eight-bar `wind` song at 152 BPM; its exact chord sequence and loop requirements belong to the [shared music specification](../gameplay/interface-and-presentation.md#music-and-sound-specification).

Preserve logical resolution, pixel-aligned anchors, classic-script dependency order, and existing synthesized audio APIs. This specification requires no external art, music download, dependency, or camera change. Enemy palette variants must keep their hitbox and spawn-anchor contracts.

## Acceptance and review

Start without special weapons or armor and complete all twenty screens. Test resisting both fan directions at walls, exiting a zone mid-jump, and screen 13 takeoff. Verify boots with ordinary pellets, Cryo gate with orbit and launch, enclosure bypass attempts, return routes, and pickup removal after reload. Defeat Raptor with Buster, each weakness, and Gravity Anchor fired from a jump; verify low-HP fan readability and no remaining gust after interruption.

Attempt each gated secret from the reverse side, above its ceiling, and below its support using full jumps, repeated wall kicks, nearby platforms, and acquired Boots. No base or armored route may enter without its required gate. Confirm returning through the gate reaches visible safe floor. For ungated shelves, alternative entry is allowed but the back wall must preserve the mandatory lower corridor. Inspect the two clear exit columns of both floor 12 tank-room dips before their rise back to floor 11.

Also inspect joins at every 16-column boundary, actual item bottom anchors, actor feet on support, gate projectile rectangles, and map width/row count. Exercise pause during warning/active/recovery, checkpoint retry at both markers, door death, stage exit, replay, save/reload after collection, and completed-stage rewards. Verify unique content remains collected while optional gate geometry can reset. Run JavaScript syntax checks only when implementation exists, then browser playthrough/console checks from [workflow](../../../WORKFLOW.md); documentation review alone does not demonstrate gameplay completion.
