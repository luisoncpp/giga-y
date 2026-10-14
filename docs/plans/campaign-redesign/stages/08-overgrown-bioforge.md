# Overgrown Bioforge — Verdant Hornet

> **Superseded (2026-10-08):** the stage layout is now the [redesign page](08-overgrown-bioforge-redesign.md) (a 320×28 swing with triggered thorn snappers, brambles, fungus caps and spore updrafts), implemented in `src/levels.ts`. This page's arena, Hive Needle reward and Verdant Hornet attack table still describe the encounter; its screen-by-screen route, gates and thorn shutters are superseded.
>
> **Rework note (2026-10-05):** `heart-nature` (Blaze thorn seal) and `armor-helmet` (Gale leaf screen) use gated sealed chambers. Candidates: bramble curtains that Blaze burns or Gale cuts, in cave/greenhouse geometry rather than a hatch; gas sacs that Hive punctures. Helmet becomes the Ram Crest (brittle ceilings), which may suit a vertical Bioforge secret. Weapon-coded doors are being removed; follow the [obstacles and upgrades rework](../gameplay/obstacles-and-upgrades-rework.md). Gate tables, sealed-chamber rules and gate acceptance checks below are superseded.
>
> **Hazards (2026-10-05):** signature hazard is triggered thorn snappers and bounce pods (timed thorns are superseded); see the [hazards rework](../gameplay/hazards-rework.md). Piston/steam/thorn/fan timings below are superseded.

**Status: proposed implementation specification; no gameplay change is implemented by this document.** This is one of eight independently selectable master missions after Highway Ruins. The stage ID is `nature`, the boss registry/progress key is `hornet`, and theme/music key is `nature`. Clearing it grants **Hive Needle**. It has 320 columns and 14 rows, or twenty 16-tile screens: 304 traversal columns plus the 16-column arena. The horizontal camera remains 256×224 with `G.camy = 0`.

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

Five four-screen acts: **greenhouse perimeter; vine scaffold; abandoned grow chambers; hive conveyors; pollination-engine approach**. `Walker/Drone/Turret/Hopper/Roller/Icicle` refer to existing spawn classes. Rectangle bounds stated as tile columns/rows include those cells; attach records to global columns by adding the screen origin.

| Screen / global columns | Profile | Encounters, hazards, route beat |
| --- | --- | --- |
| 1 / 0–15 | F | Start `(2, 10)`; Walker `(12, 10)`; collision floor distinct from vines. |
| 2 / 16–31 | S | Hopper `(11, 9)`; two-tile planter rises. |
| 3 / 32–47 | F | Thorn shutter columns 7–8 rows 7–10 delay 0; no enemy during first warning. |
| 4 / 48–63 | G3 | Drone `(13, 5)` beyond a static landing; no growing thorn below gap. |
| 5 / 64–79 | U | Turret `(12, 9)`; low firing refuge at local 0–2. |
| 6 / 80–95 | F | Thorn columns 4–5 rows 7–10 delay 0; Walker `(13, 10)` beyond waiting floor. |
| 7 / 96–111 | F | Checkpoint `(96, 10)`, large health `(99, 10)`; no growing record near spawn. |
| 8 / 112–127 | S | Small energy `(118, 8)` at upper step; main route uses normal jumps; no enemy. |
| 9 / 128–143 | F | Thorn columns 7–8 rows 7–10 delay 0; Hopper `(13, 10)`. |
| 10 / 144–159 | F | Heart alcove columns 146–159; Walker `(14, 10)` on main floor. |
| 11 / 160–175 | G3 | Drone `(13, 5)`; bright static landing edge. |
| 12 / 176–191 | F | Thorns columns 3–4/10–11 rows 7–10 delays 0/112; pocket local 6–8. |
| 13 / 192–207 | F | Forward conveyor columns 3–10; Roller `(13, 10)` after neutral ground. |
| 14 / 208–223 | F | Checkpoint `(208, 10)`, large health `(211, 10)`; initial four columns clear. |
| 15 / 224–239 | F | Helmet recess columns 226–239; Turret `(14, 10)` outside entrance stairwell. |
| 16 / 240–255 | F | Reverse conveyor columns 3–9; Walker `(12, 10)`; neutral exit before screen 17. |
| 17 / 256–271 | G5 | Five-column dash gap, four-column run-up; no thorn, conveyor, or enemy. |
| 18 / 272–287 | F | Thorn columns 6–7 rows 7–10 delay 0; Hopper `(13, 10)` beyond safe pocket. |
| 19 / 288–303 | F | Large health `(292, 10)`, energy `(295, 10)`; enemy-free engine approach. |
| 20 / 304–319 | Arena | Door `(304, 8..10)`, Hornet `(315, 10)`; normal floor 176, no thorn terrain. |

No additional enemy may occupy a checkpoint's first four columns, a first-demo waiting pocket, or the screen 19 recovery corridor. Health/energy listed there are ordinary map pickups, distinct from unique upgrades and tanks. Enemy markers return according to normal spawn rules; persistent collectible flags suppress unique pickups on replay.

## Signature mechanics

Thorn shutters are nonblocking damage actors with a **225-tick cycle: 45 warning, 60 active, 120 off**. Glowing buds and a visible outline warn before the rectangle deals 3. They do not grow new solid tiles, move Nova, or leave persistent spikes. Decorative vines have no collision. Waiting pockets are outside the declared active rectangle; screen 12's middle pocket is permanently safe. Conveyors add grounded ±0.5 pixels/tick through collision resolution on non-ice floor; they finish before required gaps. World records advance only during traversal, freeze on pause, and reset safely after checkpoint death. Existing enemies keep their mechanics even when palette-swapped for vegetation.

For all listed world records, `delay` is a nonnegative first-cycle start delay, not a raw phase jump into an active hazard. Start with the shared 60-tick safe retry grace, then wait the listed delay and run the complete cycle from its safe first phase. Preserve configured delays between records. Advance cycle clocks only in `G.phase === 'play'` while Nova is alive; death recovery, pause, menus, boss-door transit, and boss encounters freeze traversal records. Checkpoint retry restores each record to its safe origin and repeats warning timing. Platforms begin at their first anchor. Gate-open state lasts for the current loaded map, while collectible acquisition is persisted separately.

## Optional secrets and return routes

### Exact enclosure geometry

All spans below are inclusive **global** tile columns. Supports and ceilings are single solid tile layers, not downward-filled terrain. Gate rectangles are exactly one column wide and the two stated free rows high; those cells start empty in static chunks and receive only the dynamic barrier. The ceiling starts at the gate column, closes the chamber overhead, and joins the back wall. Each back wall ends at its support row; no wall extends into the lower mandatory corridor.

| Secret | Gate column / free rows | Support layer, including approach | Ceiling layer | Back wall column / rows |
| --- | --- | --- | --- | --- |
| `heart-nature` | 148, rows 6–7 | 146–159 at row 8 | 148–159 at row 5 | 159, rows 5–8 |
| `armor-helmet` | 228, rows 5–6 | 227–239 at row 7; approach 226 at row 8 | 228–239 at row 4 | 239, rows 4–7 |

For each gated row, the usable chamber begins one column after the gate and ends one column before the back wall. The gate-front column contains ceiling, the two barrier rows, and support; it has no separate lower or upper opening. Outside the approach, keep main-route headroom at least 32 pixels. Return goes through the opened gate and the declared approach; there is no reverse entrance through the back wall, underside, or ceiling.

Each secret is off the compulsory route. Its visible clue works without the helmet. The enclosure must seal every entrance except the named gate/opening: an overhead route, a platform reaching behind it, or a lower tunnel back into the chamber would invalidate the requirement. Opened gates permit the reverse journey; no collectible needs a death warp to leave.

### Heart — `heart-nature`

Heart `(152, 7)` is supported by row 8 in an enclosed alcove. Entrance 144 leads to takeoff 145 and a floating floor 8 shelf 146–147, a 48-pixel optional full jump. Its left edge permits a wall kick; the sealed opening is at 148. The marked thorn gate occupies free rows 6–7, with floor 8 and ceiling 5. This gate is distinct from cycling shutters: it remains closed until Blaze Arc fireball or flames strike its acceptance rectangle. Red pulsing buds and a heart glint provide the clue. Chamber 149–158 is completely enclosed outside the gate; no background vine acts as a climbable shortcut. Return through 148, drop from shelf 146 onto main floor 145, and walk back to 144. Burned gate state lasts for the loaded stage; the persisted heart flag outlasts stage reload.

### Helmet — `armor-helmet`

Place capsule `(232, 6)` on floor 7. Enter at 224, take off 225 onto floating floor 8 shelf 226 with a 48-pixel optional full jump/wall kick, then step 16 pixels higher onto floor 7 at 227 before the gate 228. The leaf-screen gate occupies 228, free rows 5–6, ceiling 4. Cyan light reflects from the capsule through the leaves, giving a clue even before owning the helmet. Gale Cutter passing through the marked screen removes the gate; any leaf background remains cosmetic. Chamber 229–238 has a sealed top and sidewalls. Return through 228, step down to 226, drop onto main floor 225, and walk back to 224. The helmet enables the shared secret-detector behavior; it does not automatically collect this stage's heart.

A heart grants permanent +2 max HP and heals 2, with the eight-heart campaign cap 44. Collecting unique content immediately persists its stable ID; a second contact, checkpoint death, exit/re-entry, or browser reload cannot award it again. Suppress collected item spawns without converting their chamber into compulsory progression. Stage reload may close the gate, but cannot recreate the item.

## Verdant Hornet encounter

The flat arena begins at world x 4864. Its movement limits follow `ROOM()`: left 4880, right 5104, floor 176, top 32. Use ordinary boss entry, full 28-HP intro, death/victory, and weapon acquisition sequencing. Contact damage is 4; damaging encounter projectiles/fields are 3. Patrol/clamp hitboxes within bounds; no attack creates an instant-death terrain tile. Unless the attack says otherwise, shots launch from the boss center, have an 8×8 damage rectangle, ignore ordinary terrain until reaching room bounds, and expire at their stated lifetime. Blade variants use 12×6 rectangles, ground waves 12×12, and floor fountains a 12-pixel width spanning y 32–176. Warning shapes show these same lanes. A direction lock at equal player/boss x retains the current facing.

Select attacks through a shuffled three-entry bag, never repeating the previous bag's last attack as the next bag's first. All warnings retain full duration at low HP. Generic exposed recovery is 36 ticks, or 24 only while HP<14; table-specific 48-tick charge/roll recovery overrides it. During recovery accept Buster hits and face Nova without firing another attack. A warning's captured aim never tracks later movement unless the table explicitly captures a new launch aim.

| Attack | Warning / aim lock | Active behavior / duration | Safe response |
| --- | --- | --- | --- |
| Needle fan | 30-tick antenna spread; aim locked at release. | 45 active ticks; three needles at 2.8 px/tick, ±25 degrees, life 75. Below 14 add a center needle at tick 15 after a visible pulse. | Move outside the captured fan or vary jump height after the delayed-shot cue. |
| Sting dive | 30-tick target marker; capture Nova's x at warning start, target floor center y 162. | 72 active ticks at 3.2 toward the fixed target; stop at floor/bounds and stay grounded until recovery completes. | Leave the locked marker, then punish the grounded boss. No mid-dive tracking. |
| Seed pods | 30-tick abdomen glow; fixed spawn sites at arena-origin +64/+192, y 104. | 90 active ticks; two 12×12, 2-HP pods each fire one downward 8×8 shot at tick 45, vx 0/vy 2.4. Pod life 90; shot life 60. | Shoot a pod from a jump or wait outside its plainly marked downward lane. |

Use a 24×28 body with hover center y 112 and grounded center y 162. Full-jump Buster shots and a jumped Gravity Anchor reach hover; Gale Cutter hits hover after a jump or ground recovery without depending on boots. Weaknesses **Gravity Anchor and Gale Cutter** are equal. Seed pods are ordinary destructible enemy entities with `noHome` false and no random drops; they grant no boss progress or reward. Mark their ownership so defeat, retry, stage exit, and interrupted pod attack remove them. Avoid any ceiling-only damage window. Reward: **Hive Needle**.

Buster boss damage is pellet 1, first charge 2, full charge 3; the arms upgrade raises full charge to 4. Nonweak specials deal 1. **Gravity Anchor and Gale Cutter** each deal 4 with the same 30-tick invulnerability/stun; neither is a secondary weakness. Evaluate guards first. A weakness interruption cancels the current attack state and any owned persistent field/pods, then resumes recovery; existing launched ordinary projectiles keep their bounded lifetime. Death/exit/retry clears all encounter-owned actors and projectiles. Do not let a lingering field inherit traversal-record pause/reset rules.

The reward weapon uses a 28-energy pool: **1 energy per cast; at most 3 active needles**. Its exact projectile and gate interaction behavior comes from the shared weapons contract. No enemy/terrain gate here unlocks the stage's boss or consumes an armor part. Defeating an already-cleared boss grants no duplicate weapon or upgrade.

## Recovery, replay, and saves

On checkpoint death, preserve acquired hearts/armor/tanks, current special ammo, and acquired unique-ID flags. Restore full derived max HP and Buster selection, reset transient enemies/projectiles, reset traversal records safely, and respawn at the latest checkpoint; Nova's death during a boss encounter returns to the door checkpoint. Keep the stage's opened marked gates for this loaded-map retry. Do not refill tank contents as a side effect of death.

Exiting/re-entering this stage reloads its map and clears traversal checkpoints, restores ordinary stage-start weapon energy, and suppresses previously acquired uniques. Tank contents stay carried and do not automatically refill. Continue follows campaign flags rather than saving Nova's exact position. A clear records `hornet`, writes progress, and shows the weapon reward; collection itself must already have saved the unique flags, even if Nova exits or dies before the boss. Cleared missions remain replayable for missed secrets.

## Generated presentation

Generate emerald greenhouse glass, amber honeycomb machines, oversized background leaves, and sparse foreground tendrils. Keep collision surfaces, gate leaves, and decorative leaves visually distinct. Hornet poses: entry, hover, antenna warning, needle release, dive warning/dive, abdomen warning, pod release, landed recovery, stun, death. Stage music uses short woodlike synth attacks answered by a bright melody over eight bars. Thorn warning is a distinct ascending chirp.

Use the canonical eight-bar `nature` song at 150 BPM; its exact chord sequence and loop requirements belong to the [shared music specification](../gameplay/interface-and-presentation.md#music-and-sound-specification).

Preserve logical resolution, pixel-aligned anchors, classic-script dependency order, and existing synthesized audio APIs. This specification requires no external art, music download, dependency, or camera change. Enemy palette variants must keep their hitbox and spawn-anchor contracts.

## Acceptance and review

Complete with initial movement/Buster, including waiting safely between screen 12 shutters and exiting reverse conveyor before the dash gap. Test Blaze gate with arc and flames, Gale gate outbound and returning, sealed-entrance bypass attempts, and both returns. Test helmet clue rendering without owning the helmet. Defeat Hornet with Buster and both weaknesses; verify pod damage, shot lanes, full warnings, and cleanup after stun/death/retry.

Attempt each gated secret from the reverse side, above its ceiling, and below its support using full jumps, repeated wall kicks, nearby platforms, and acquired Boots. No base or armored route may enter without its required gate. Confirm returning through the gate reaches visible safe floor. For ungated shelves, alternative entry is allowed but the back wall must preserve the mandatory lower corridor. Inspect the two clear exit columns of both floor 12 tank-room dips before their rise back to floor 11.

Also inspect joins at every 16-column boundary, actual item bottom anchors, actor feet on support, gate projectile rectangles, and map width/row count. Exercise pause during warning/active/recovery, checkpoint retry at both markers, door death, stage exit, replay, save/reload after collection, and completed-stage rewards. Verify unique content remains collected while optional gate geometry can reset. Run JavaScript syntax checks only when implementation exists, then browser playthrough/console checks from [workflow](../../../WORKFLOW.md); documentation review alone does not demonstrate gameplay completion.
