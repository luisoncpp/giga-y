# Lessons learned and current constraints

These observations describe implementation constraints, not a speculative backlog.

- **Script order is an interface.** Shared globals depend on earlier scripts. `tsc` proves types across the shared scope, not dependency order or browser API behavior.
- **Ticks differ from rendered frames.** Simulation is 60 Hz, drawing follows the browser, and long delays are capped/discarded. Tick counters are not wall-clock guarantees.
- **Saves are partial.** Progress and bindings have separate keys. Checkpoints, lives, health, selected weapon, and ammo are not resumable snapshots.
- **New Game replaces campaign progress immediately.** The normalized v2 record is written before the story; storage denial keeps the run usable and shows `SAVE UNAVAILABLE`. See [campaign](../architecture/campaign.md).
- **Death retry and stage restart differ.** Retry restores full derived health and the Buster but retains weapon energy, collectible ownership, tank contents, checkpoint activation, and collected map-item flags. A full stage start reloads the map and refills weapon energy, not tanks. See [campaign](../architecture/campaign.md).
- **Storage content is normalized before Continue.** Malformed roots and future versions do not offer Continue; legacy progress migrates in memory even when storage rejects the migration write. Bindings still use their separate key.
- **Capabilities require runtime verification.** Audio starts on title interaction; controllers/fullscreen/storage depend on browser/device behavior. Static review cannot establish those paths.
- **Keep reward sound cues in updates.** `updateWeaponGet()` owns preview cadence and sound events; repeated `drawWeaponGet()` calls only render and cannot replay audio. See [audio](../architecture/audio.md).
- **Safe grace begins with traversal control.** The player warp still runs after phase `play` begins; counting it spends grace before Nova can move. World age advances only during living normal/hurt traversal.
- **Solid moving blocks resolve after tile movement.** Tile collision knows nothing about crusher heads, so `resolveWorldSolids()` uses Nova's pre-move position to tell a side approach from a landing or a bonk, and decides pinning by trying to push her below the head. A raised head needs a rider's height of space under the housing, or riding it up would crush against the ceiling.
- **Hazard timing changes move enemy encounters.** Changing when the combat route waits for machines changed where homing Drones caught Nova. The route driver now turns toward the nearest enemy in its shot line while waiting; check the actual-enemy route, not only the isolated one, after any timing change.
- **Conveyors act at the support plane.** Body overlap misses floor belts and can affect players below them. Check solid feet support at the tagged top, exclude ice and platform riders, and resolve extra movement through ordinary collision.
- **World interactions follow contact order.** A nonsolid controller may pass a shot, but processing must continue to any later blocking gate. Gate cells have exclusive owners and clear atomically; opened/disabled map state survives retry, while fresh entry resets it.
- **Collision spies need isolated fixtures.** Replacing shared classic-script helpers in one VM can hide later failures. World checks use fresh contexts and actual movement/rider fixtures alongside narrow spies.
- **Jump duration belongs to route validation.** A one-tick jump press creates a rising edge but releasing immediately cuts upward velocity. Scripted routes must hold jump through the intended ascent and exercise actual collision; checking input edges alone does not prove a gap or shelf is reachable.
- **A nearby wall does not prove recovery.** Foundry's first discovery shaft left Nova under a shelf whose vertical edge ended above the player, so wall contact never latched and the overhang blocked ascent. Open headroom above a real intermediate step restored ordinary jump recovery. Validate optional-route failure exits with actual input before accepting their geometry.
- **Spawn markers replace terrain cells.** A manifest enemy placed on a secret roof or rear wall erases that enclosure tile. Check enclosure and support tiles after placing encounters; an enemy marker must not erase a required wall, roof or landing. The original Foundry vault exposed this conflict at its rear roof corner.
- **TypeScript stays non-module.** `tsc` checks all `src/*.ts` as one global scope, matching classic-script loading, so adding `import`/`export` would silently break sharing. Under ES2022 emit a plain class field emits an `undefined` initializer that can clobber values set by a base constructor; use `declare` fields. `G.level`/`G.player`/`G.progress` are typed non-null although they are null before the first stage starts.
- **No verification framework is configured.** Use proportional syntax/browser/link checks; unconfigured lint/test commands would be misleading.

Feature pages place specific constraints beside the owning behavior: [feature inventory](../live/features.md).



- Portrait top and frame origin differ by two pixels. Fit the entire selection frame before reserving footer lines; otherwise a bottom-row highlight can overlap labels even when its portrait fits.
- Mute can be toggled before the first audio graph exists. Graph creation must honor that stored in-memory flag as well as later toggles.

- **A low ceiling changes horizontal jump reach.** Foundry’s gantry roof shortened airtime enough to land a full held jump back on the lift before the24px transfer. Extending the landing one tile creates an8px gap verified on the live moving lift. Flat-ground jump distance and frozen-platform fixtures do not establish that transfer.
- **Turrets need a perch.** The Buster muzzle passes 1px above a 12px Turret standing on Nova's floor, so a same-level turret cannot be hit without a charged shot. Place turrets one tile above the surface the player fights from. Walkers (20px) are hittable on the same floor.
- **A ceiling opening is not a climbable wall.** A jump into a chimney opening only reaches its walls for a few pixels at the apex. Extend one wall down (a hood) so wall contact starts early in the jump, and verify the climb with real input.
- **Light stage art with palette swaps, not alpha.** Dithering a glow colour over the Foundry back wall read as a screen-door mesh. Remapping each wall colour to a warm counterpart in two tiers, with checker-dithered tier edges, reads as light while keeping every pixel on a ramp. This only works because prerendered wall pixels are exact palette colours.
- **Judge pixel art at full resolution.** Browser-pane screenshots are downscaled; capture 1× frames through the capture server and review an integer-scaled contact sheet.
- **Armor-only pixels must sit outside the base silhouette.** Nova's `+`/`=`/`-` keys are transparent until their armor is owned, so placing one inside a part leaves a hole in the unowned sprite. Interior upgrade details need a key with both colors (`*`/`!` chest core). Thighs use separate `M`/`L`/`H` keys so Boots plating stops at the boot.
