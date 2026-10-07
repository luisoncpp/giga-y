# Glacier Base: stage and Glacier Tortoise specification

Status: redesigned 2026-10-06 to the approved [Foundry direction](02-magma-foundry-vertical.md) and the [level design guide](../level-design-guide.md), and implemented in the working tree. Actual-input route, secret, negative and recovery checks pass. Awaiting user playtest. This replaces the earlier twenty-screen 14-row manifest and its Blaze `frozen-valve` gate. The Tortoise, the `ice` music and the Cryo reward are unchanged. The `ice` theme art (terrain, backdrop, interior back walls) has been reworked to the Foundry standard and awaits review; see [art direction](../../../architecture/art-direction.md). Return to the [campaign plan](../README.md).

## Identity

| Field | Value |
| --- | --- |
| Stage ID / name | `ice` / GLACIER BASE |
| Theme / music / boss | `ice` / `ice` / `tortoise`; clear unlocks Cryo Shield |
| Size | 320×28 tiles, carved from a solid mass in `glacierRects`/`glacierMarkers` ([levels.ts](../../../../src/levels.ts)); the boss room is copied at rows 14–27 |
| Hazards | Signature: collapsing floor, `thin` skin (40-tick shake). Also: regrowing Icicles (`icicleRegrow: 150`), ice floes (shuttle platforms, `floe` skin), slippery ice floors, ice spikes. Material: ice block (Blaze melts, Quake shatters). See the [hazards rework](../gameplay/hazards-rework.md). |
| Secrets | `heart-ice`, `tank-health-1`, one Extra Life, and a supply cache that only Blaze opens |

## Design rules

- The stage descends: surface row 11 (y176), caves and ridge row 18 (y288), and row 25 (y400) for the lake, the plant floor and the lair. It is the first stage whose boss arena sits at the bottom of the map.
- Main route: run, jump and the Nova Buster only. No weapon-keyed doors. Ice blocks are an environmental material: the one on the main route only guards a supply, and the other is the hidden ceiling of the Heart room, opened only by a non-obvious use of Blaze (user playtest, 2026-10-06: a visible plug that only asks for the weapon is not a secret).
- Thin ice is taught in four steps:
  1. The pond: a 64 px sheet that always drops a walking Nova 32 px into a dry dip, with a capsule visible underneath.
  2. The cave floor over the grotto: a fall costs progress, because Nova has to climb back up through the ice hole.
  3. The plant step: a missed jump drops Nova to the dry floor, and the step reforms.
  4. The lethal crossings: the bridge over the bottomless lake chasm and the ice over the ridge spikes.

  The rule the player learns: thin ice holds for a moment, so keep moving. Records 32 px wide always hand a walking Nova to the next record before they fall.
- Icicles are taught in three steps:
  1. On plain floor at the cave mouth, where they land behind a steady walker.
  2. In the low galleries.
  3. Over the lake bridge and the ridge ice.

  Walking steadily also answers "keep moving" on thin ice, so the two hazards combine cleanly.
- Lethal falls only into visible hazards:
  - The lake chasm is open to the map bottom, where the camera clamps.
  - The ridge craters show ice spikes 16 px under the thin ice and under the floe.
  - The crevasse, the lake rim and the lair shaft are blind drops onto dry floor.
- Turrets stand on one-tile perches.

## Route

| Section | Columns | Purpose |
| --- | --- | --- |
| Snowfield | 0–49 | Outdoor start. A Walker, the first ice sheet on flat ground and a Hopper on dry floor. Then a snow step and a 64 px bank whose face holds an ice block over a large-energy niche (visible and harmless; Blaze opens it), and a Drone. |
| Pond | 50–63 | 64 px of thin ice over a 32 px dry dip; a small capsule sits visible under the ice. |
| Crevasse | 64–72 | Walk off the rim for a 112 px drop to dry floor. CP 67. |
| Ice caves | 73–127 | An icicle at the mouth, a Walker and a low gallery with three icicles. Then an ice hole (48 px jump), four 32 px thin-ice records over the grotto with a Drone above, and a Walker. Last, a low gallery over an ice floor with three icicles. |
| Frozen lake | 128–199 | Blind drop to the shore. CP 138. A floe carries Nova over the bottomless chasm to an island. Four thin-ice records lead on under an ice overhang with two icicles (64 px headroom). A second island and floe lead to the far shore, which has a Walker and a capsule. |
| Refrigeration plant | 200–231 | CP 202 inside the door. Iced step, 48 px thin step, iced ledge, then the exit lip. The lip overhangs a recess so the east wall cannot be kicked to skip the climb. A Drone, then an exit tunnel with a perched Turret. |
| Ridge | 232–287 | Outdoor at row 18. A Walker, then three thin-ice records over ice spikes under a serac with two icicles. A Hopper and a perched Turret. A floe over an 8-tile spike crater, with an icicle on the serac above its path. A last Walker. |
| Lair | 288–303 | A shaft drops to row 25, then supplies and the shared `BOSS_ROOM` shutter at column 304, rows 22–24. |

Rhythm:
1. Calm snowfield with the slide lesson, then the pond lesson.
2. The crevasse drop, then a checkpoint.
3. Icicle caves and the thin cave floor (a fall costs progress), then the drop into the lake cavern and a checkpoint.
4. Floes and the lethal bridge, a rest on the far shore, then a checkpoint.
5. The plant climb.
6. The ridge, combining thin ice, icicles, a turret and a floe.
7. The lair and the Tortoise.

## Secrets (implementer notes; the user wants to discover these in play)

- **Heart in the lake overhang (hidden; dexterity and a clever Blaze use; `heart-ice` col 163, row 14).**
  - Replaces the first version (an ice plug in the crevasse wall), which the user rejected in playtest: it was visible from the route and only asked for the weapon.
  - Clue: a notch high in the overhang's west face (cols 158–160, rows 14–15) holds a small energy capsule. From the first island it shows as a ledge with a capsule near the top of the screen; the ice ceiling and the room above are off-screen.
  - Access: the face starts above the bridge's headroom, so Nova grabs it with a straight-up jump at the island's east edge, then wall-kicks up into the notch. A careless kick can carry her over the visible bottomless chasm.
  - Opening: the notch's ceiling (cols 159–160, row 13) is an ice block. Straight shots cannot reach it; Blaze fired from the notch mouth arcs up into it and melts it. The notch is 32 px tall, so a closed ceiling also blocks any jump.
  - Inside: a 32 px hop through the melted ceiling reaches the room (floor row 14) and the Heart. The room is shown only from the notch.
  - Exit: drop back down the hole and off the notch onto the island.
- **Tank under the thin ice (hazard as route; `tank-health-1` col 119, row 23).**
  - Clue: the four thin-ice records at cols 98–105 cover a grotto (rows 19–22, floor row 23) that shows as a dark void under the ice. The pond already taught that thin ice drops you into what lies below.
  - Access: standing still drops Nova in. She can also drop through the ice hole at cols 95–97.
  - Hidden reward: a tunnel leaves the grotto's east end at rows 21–22, below every row visible from the cave floor. The tank sits farther than the camera's 128 px from the grotto.
  - Exit: back west, then up the steps under the ice hole (32 px, 16 px, 32 px).
- **Serac Extra Life (col 243, row 7).**
  - Clue: it shows at the top of the screen from the ridge's first thin-ice crossing.
  - Access: jump straight up beside the plant mass above the exit tunnel mouth, wall-kick up its face to the map top, then dash-kick east onto the serac.
  - Added after the reachability audit found the serac top reachable.
- **Snowfield cache (Blaze; large energy at col 40).** The ice block in the bank face (col 38, rows 9–10) introduces the material harmlessly. The supply is visible in the niche beside it.

## Metadata

`LEVEL_DATA.ice` has no gates or controls.

- **Permanents:** match `UPGRADE_DATA` in [inventory.ts](../../../../src/inventory.ts). The `heart-ice` clue rect is the notch's ice ceiling; the `tank-health-1` clue rect is the tunnel mouth.
- **Materials:** `glacier-cache-ice` and `glacier-heart-ice`, both kind `ice`.
- **Gimmicks (`glacierGimmicks`):**
  - Fourteen thin-ice collapse records with `shake: 40`: the 64 px pond, four in the cave, four on the bridge, the 48 px plant step and three under the serac.
  - Three floes: `glacier-lake-floe-1`, `glacier-lake-floe-2` and `glacier-ridge-floe`.
- **Icicles:** `icicleRegrow: 150`.
- **Back walls:** `paintGlacierBackWall()` paints cave, plant and lair back walls into interior air and metadata cells.

## Glacier Tortoise state and damage

Unchanged by the redesign; the fight now takes place in the lair at the bottom of the map (`bossRoomY` 224). Keep maxHP28, shell identity, and Cryo reward. Hive Needle and Spark Seeker are equal weaknesses:4 damage,30-tick invulnerability/stun, but only while unshelled. Closed shell deflects all shots including both weaknesses. Base Buster damage1/2/3; arms-upgraded maximum charge deals4; other weapon hits1; nonweak invulnerability12. Contact4 and spikes/Icicles3. A weakness hit cancels the active AI and future unreleased attacks/warning records, then returns to idle after30-tick stun rather than resuming the old timeline. Already emitted projectiles remain alive; delayed Icicle entities retain their own existing delay and warning until release.

Choose `spikes/spin/stomp` from shuffled bags with no repeat across bag boundaries. Initial idle50; subsequent40 above14HP or22 below. Preserve normal entry/pose/fill and100-tick death lifecycle. Timelines below distinguish added warnings from the original state clock.

| Attack | Target timing, dodge, and recovery |
| --- | --- |
| Spikes | Same state clock; initial firing14→24, later34→44 and54→64; end72→82. Keep three stepped shot heights and speed3.1. Mouth glow begins at0 and communicates the first firing height. Jump or hold the safe height between shots;18 remaining state ticks and idle provide recovery. |
| Spin | Extend windup20→24; shell closes at6, movement begins24. Retain speed3.5, or4.2 below14HP, and exactly three wall bounces. On final bounce, stop and unshell into new guaranteed30-tick recovery, then ordinary idle. Jump body rushes; do not expect a weakness to penetrate the shell. |
| Stomp | Add24-tick stationary crouch warning, then active0 launches vy−6.2. Landing marks Icicle positions immediately. Delays change10+i×8→24+i×8; state still exits after active80. Reserve one40px lane, deduplicate positions, and keep the low-HP extra Icicle outside it. Move into that lane after landing; attack when safely aligned. |

Choose the stomp safe lane on the side opposite Nova at landing, within arena interior. Allocate Icicle columns outside that lane; if an extra column cannot fit, omit it rather than destroy the guaranteed route. Mark positions until their drops start. Low HP retains faster spin/additional eligible Icicle/shorter idle; warning durations and30-tick unshelled recovery remain fixed.

## Expanded-roster encounters (2026-10-06)

| Marker | Col, row | Encounter |
| --- | --- | --- |
| Hive Carrier `H` | 52, 6 | Over the pond; level with shots from the snow bank and within jump-shot reach from the snowfield. |
| Lancer `l` | 192, 24 | Lake shore beside the shore Walker, far enough from the lake pit that backing off stays on floor, and far enough from the plant checkpoint that its marker does not flicker at the screen edge there. |
| Gnat `g` ×2 | 206, 20 and 209, 21 | Above the refrigeration plant's first steps. |

The combat main route also shoots the cave Drone from the hop over the ice hole; it hovers above the shot line over the thin ice. See [lessons learned](../../../lessons-learned/README.md).

## Verification

`node tools/check-glacier.cjs` runs the routes in [glacier-route.cjs](../../../../tools/glacier-route.cjs) with real input. Those routes reuse the Foundry route driver. The check covers:

- **Whole stage:** the route without enemies and without damage. Then the seeded actual-enemy run with baseline Buster through the door and the Tortoise in the translated arena (22 HP left in the scripted run), the Cryo reward and selection.
- **Secrets:** the cache with Blaze, the Heart by the notch climb and a Blaze arc into the ice ceiling, the tank through the thin ice and back out, and the serac Extra Life by kicks and a dash kick. Each is followed by save, retry (melted ice stays open) and a fresh revisit.
- **Negatives:**
  - Blaze fired from the island never reaches the notch ice, a full Buster charge from the notch misses it, and while it is closed a jump cannot rise into the room.
  - Standing still on the lake bridge or the serac thin ice is lethal.
  - Kicking the recess wall cannot skip the plant climb.
  - The climb up the crevasse's east cliff stops at the map top.
- **Recovery:** the missed plant step lands on dry floor and the step reforms, and a fallen icicle regrows harmlessly at its anchor.
- **Retries:** all three checkpoint retries restore the thin ice. GameOver/Continue reloads the stage and keeps earned equipment.
- **Static checks:** structure, dry blind landings, the bottomless chasm and visible spikes. The Tortoise attack fixtures are translated to the lair.

`node tools/glacier-route.cjs [--isolate]` runs the main route alone. Mechanic contracts (thin-ice skin, regrow, ice material, floe skin) are in `tools/check-world.cjs`.

Limits:
- Scripted routes prove the layout is completable, not that it is fun.
- The camera audit used full-resolution game frames at twenty viewpoints (cache, pond, rim, crevasse floor, caves, grotto, lake, plant, ridge and lair) plus six for the reworked Heart: both island ends, floe arrival, mid-bridge, the notch and the room.
- The scripted actual-enemy run took no damage before the boss, so encounter pressure needs the user's playtest.
- The reworked ice theme art awaits the project owner's review ([before/after](../../../references/glacier-backdrop-before-after.png)).

## Music

The existing ice song is retained; boss and clear transitions are unchanged.
