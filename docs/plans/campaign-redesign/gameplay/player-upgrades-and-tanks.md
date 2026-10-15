# Player upgrades and refillable tanks

> **Rework note (2026-10-05):** Superseded in part by the [obstacles and upgrades rework](obstacles-and-upgrades-rework.md): Arms, Body and Helmet effects are decided to change (Ricochet Breaker third charge, halved damage with no knockback on 1-damage hits, Ram Crest ceiling breaking replacing the detector), and the registry's *Prerequisite* column is invalid because weapon gates are being removed. Hearts, Boots and tank rules stay.

**Status: shared implementation and assets complete; stage placements pending.** [inventory.js](../../../../js/inventory.js) owns permanent items and tanks, [player.js](../../../../js/player.js) owns abilities, and [enemies.js](../../../../js/enemies.js) owns consumable pickups. [The implementation ledger](../IMPLEMENTATION.md) records validation and limitations. Individual stage plans install the placements below.

## Registry and acquisition

Exactly fifteen permanent pickups exist. Coordinates name global tile column and the row of the supporting floor, not a spawn-marker row. A pickup's bottom anchor is `(column*16+8, floorRow*16)`; its equivalent map marker would be on row `floorRow-1`. [World mechanics](world-mechanics.md) defines actual gate rectangles.

| Stable ID | Stage | Column / support row | Prerequisite |
| --- | --- | --- | --- |
| `heart-fire` | `fire` | 166 / 6 | Cryo coolant gate |
| `heart-ice` | `ice` | 163 / 14 | Hidden notch in the lake overhang (wall kicks); Blaze arc melts its ice ceiling |
| `heart-elec` | `elec` | 178 / 21 | Cooling Well vault; pulse wave |
| `heart-wind` | `wind` | 152 / 8 | Cryo fan grille |
| `heart-earth` | `earth` | 168 / 8 | Tidal sediment seal |
| `heart-water` | `water` | 184 / 8 | Quake drain cap |
| `heart-nature` | `nature` | 152 / 8 | Blaze thorn seal |
| `heart-gravity` | `gravity` | 136 / 8 | Spark socket |
| `armor-boots` | `wind` | 88 / 7 | Base movement; Buster vent |
| `armor-arms` | `fire` | 236 / 8 | Gravity magnetic latch |
| `armor-body` | `earth` | 232 / 7 | Blaze slag seal |
| `armor-helmet` | `nature` | 232 / 7 | Gale leaf screen |
| `tank-health-1` | `ice` | 119 / 23 | Tunnel off the grotto under the thin cave floor |
| `tank-health-2` | `water` | 72 / 9 | Base-access maintenance inlet |
| `tank-ammo` | `gravity` | 248 / 9 | Hive mesh |

Use fixed-position pickup actors: heart 12x12, armor capsule 20x28, tank 12x16 pixels, centered horizontally at their anchor and extending upward. They have no gravity, expiration, drop roll or enemy identity. Contact while Nova is alive in normal/hurt traversal collects them. A capsule's acquisition rectangle fits its 32-pixel passage. Collected IDs suppress actor creation on all future loads.

Acquisition is atomic: verify ID is unowned, mark owned, apply effect once, remove actor, save, then play feedback. If two overlapping updates observe a pickup, the owned-ID check prevents duplication. No explicit interact key is added for Hearts and tanks. Armor is the exception: each capsule waits for `UP` while Nova stands in its reach, with a ▲ marker and a description panel that never stops the world (implemented 2026-10-14; see [enemies architecture](../../../architecture/enemies.md)). Hearts and armor show a 90-tick nonblocking banner with the item name and effect; movement continues and ordinary damage rules apply. Subtanks (`tank-*`) freeze the world for a 45-tick skippable acquisition hold (`G.hold`, implemented 2026-10-14), then show a 150-tick banner. Permanents exist only in the eight masters, never intro/fortress or random enemy drops.

## Hearts and player reconstruction

`maxhp = 28 + 2 * heartCount`, with `heartCount` derived from the eight known IDs; maximum is 44. Acquiring a heart raises maxhp and current hp by two, capped at the new maximum. Do not otherwise heal, clear damage invulnerability or refill tanks. Pending heal units remain queued and fit the new maximum. Reconstructing Player reads this derived maximum and starts at full HP on retries/fresh starts according to [campaign recovery](campaign-and-saving.md).

Example: Nova at 10/28 with three healing units queued finds a first heart. He becomes 12/30 with the same three queued units; after they resolve he is 15/30. Full-health acquisition gives 30/30. Collected heart count is not reset by death or Exit Stage.

## Boots: airborne dash

Use the existing dash action and facing/directional choice. While airborne, alive and in normal control, a fresh dash press starts a 16-tick horizontal dash at 3.5 px/tick, once per airtime. Direction is current held horizontal direction, otherwise facing. Lock that direction for the dash; releasing the button does not shorten it. Set vertical speed to zero and suspend gravity while active; ordinary gravity resumes from zero on the next tick after it ends.

Landing on ground or a one-way platform restores availability. Wall contact, wall kick, wall slide, taking damage and releasing/pressing dash do not restore it. Horizontal collision cancels the dash without restoring availability. Hurt/dead/frozen/auto/warp states cannot start it. Damage cancels it and enters ordinary knockback. There is no new invulnerability or hazard immunity.

If jump and dash are pressed together while grounded, process the existing ground jump/dash rules rather than consuming an airborne dash on that same input. Dash-jump remains available without Boots. A wall kick can precede an air dash but cannot replenish it. Landing on ice replenishes availability; grounded ice acceleration remains unchanged. Include a distinct airborne-dash pose/trail with the same collision rectangle and muzzle rules.

## Arms, Body and Helmet

**Arms:** charge thresholds become 24/64 instead of 32/88. Pellet damage remains one; first charge remains two; maximum charge becomes six against regular enemies and four against bosses. Keep existing shot dimensions, speed and maximum-charge piercing behavior. Boss weaknesses still use their special-weapon rules. Charge audio starts at the existing 16-tick point; changing weapon, pause, door entry and death still cancel charge. Acquiring Arms while already charging immediately changes the thresholds; no automatic shot occurs until release.

**Body:** after ordinary damage eligibility checks, compute `max(1, Math.round(n*0.75))`. For damage 2/3/4/5/6 the result is 2/2/3/4/5. Do not extend invulnerability, reduce knockback or modify direct lethal tile/fall checks. Armor cannot turn spikes or lava into a conventional damage actor. Timed steam/piston/thorn attacks are conventional three-damage hazards and become two.

**Helmet:** measure Euclidean world distance from Nova's center to an uncollected permanent's anchor. Within 96 pixels, show one pulse every 60 traversal ticks and outline that pickup's authored clue/entrance rectangle for 30 ticks. The icon points left/right toward the nearest qualifying pickup; ties use stable ID order. Only nearby unresolved permanents qualify, not ordinary supplies or collected items. Pausing freezes the detector timer; door/boss phases suppress it. It highlights the entrance/gate rather than displaying the whole route or changing collision. Keep the ordinary visual clues available without Helmet.

All abilities derive from saved IDs and are restored on player reconstruction. Armor remains visible across all nine weapon palettes; do not encode ownership solely through palette color.

## Tank allocation

Health tank capacities equal current maxhp; ammo capacity is 28. Store integer contents separately from ownership. Newly collected tanks start at zero. Finding a heart increases both owned health-tank capacities by two but adds no tank contents. Fresh stages, retries, checkpoints and Game Over never fill tanks automatically.

Health pickup algorithm for quantity `q` (small 2, large 8):

1. Reserve `h = min(q, max(0, maxhp-hp-healQueue))` and add h to the healing queue.
2. Allocate the remaining units to owned health1 up to its capacity, then owned health2.
3. Discard any remainder; play one pickup sound; save once if tank contents changed.

Queued healing remains one HP per third simulation tick. Do not send healing overflow a second time when the queue resolves. If damage creates a new deficit after the pickup, already allocated tank units stay stored; a pickup is allocated once at collection.

Ammo pickup quantity is 3/10. With a special weapon selected, allocate up to its 28-unit deficit. With Buster selected, choose the lowest-index unlocked special with a deficit and allocate to that one pool only. If no eligible weapon exists, all units are surplus. Send surplus to owned ammo tank up to 28, then discard. Do not spill into a second weapon pool automatically. Save once only if the tank changes.

## Pause use and examples

Use from Equipment/Tanks without resuming gameplay. For a health tank transfer `min(contents, max(0,maxhp-hp-healQueue))` directly to hp, subtract the same contents and retain the pending queue. Ammo use transfers `min(contents,28-energy[selected])` to the selected unlocked special. A zero transfer leaves state/save untouched and shows the reason. Repeated confirm cannot spend more than the remaining deficit. Save once after a positive transfer.

| Situation | Result |
| --- | --- |
| HP 25/28, queue 0; large health 8; health1 owned/empty | Queue 3, health1 gains 5 |
| HP 25/28, queue 2; large health 8 | Queue becomes 3; 7 overflow to tanks |
| HP 28/28; tank1 26/28, tank2 0/28; large health 8 | tank1 28, tank2 6 |
| HP 18/32, queue 2; tank1 contains 20; use | Transfer 12: HP 30, queue 2, tank1 8; eventual HP 32 |
| Energy 25; large ammo 10; ammo tank 4 | Energy 28, tank 11 |
| Buster selected; first depleted special 26; small ammo 3 | That pool becomes 28; tank gains 1 |
| Buster selected; no unlocked specials; ammo tank owned | All pickup units can fill tank; use remains unavailable until a special is selected |
| Heart raises maxhp 32->34; tank holds 30 | Capacity 34, contents 30 |
| Full health with heal queue 0; attempt health use | No transfer; 'HEALTH FULL' |
| Special full / Buster selected / tank empty | No transfer; 'AMMO FULL' / 'SELECT SPECIAL' / 'TANK EMPTY' |

## Acceptance

Acquire every permanent, save/reload, and replay its stage: ownership appears once and its actor is absent. Attempt secret bypasses from both directions and below. Exercise airborne dash after jumps/wall kicks/platform landings and against walls/hazards; check no infinite air dashes. Verify exact damage rounding and lethal hazards. Release charge on threshold boundaries with/without Arms. Collect multiple health items during queued healing, use partial tanks, and reconstruct Player without resetting contents. Review [UI behavior](interface-and-presentation.md) and the save normalization scenarios before implementation acceptance.
