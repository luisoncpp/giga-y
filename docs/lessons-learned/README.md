# Lessons learned and current constraints

These observations describe implementation constraints, not a speculative backlog.

- **Script order is an interface.** Shared globals depend on earlier scripts. `node --check` proves parsing, not dependency order or browser API behavior.
- **Ticks differ from rendered frames.** Simulation is 60 Hz, drawing follows the browser, and long delays are capped/discarded. Tick counters are not wall-clock guarantees.
- **Saves are partial.** Progress and bindings have separate keys. Checkpoints, lives, health, selected weapon, and ammo are not resumable snapshots.
- **New Game replaces campaign progress immediately.** The normalized v2 record is written before the story; storage denial keeps the run usable and shows `SAVE UNAVAILABLE`. See [campaign](../architecture/campaign.md).
- **Death retry and stage restart differ.** Retry restores full derived health and the Buster but retains weapon energy, collectible ownership, tank contents, checkpoint activation, and collected map-item flags. A full stage start reloads the map and refills weapon energy, not tanks. See [campaign](../architecture/campaign.md).
- **Storage content is normalized before Continue.** Malformed roots and future versions do not offer Continue; legacy progress migrates in memory even when storage rejects the migration write. Bindings still use their separate key.
- **Capabilities require runtime verification.** Audio starts on title interaction; controllers/fullscreen/storage depend on browser/device behavior. Static review cannot establish those paths.
- **Keep reward sound cues in updates.** `updateWeaponGet()` owns preview cadence and sound events; repeated `drawWeaponGet()` calls only render and cannot replay audio. See [audio](../architecture/audio.md).
- **Safe grace begins with traversal control.** The player warp still runs after phase `play` begins; counting it spends grace before Nova can move. World age advances only during living normal/hurt traversal.
- **Conveyors act at the support plane.** Body overlap misses floor belts and can affect players below them. Check solid feet support at the tagged top, exclude ice and platform riders, and resolve extra movement through ordinary collision.
- **World interactions follow contact order.** A nonsolid controller may pass a shot, but processing must continue to any later blocking gate. Gate cells have exclusive owners and clear atomically; opened/disabled map state survives retry, while fresh entry resets it.
- **Collision spies need isolated fixtures.** Replacing shared classic-script helpers in one VM can hide later failures. World checks use fresh contexts and actual movement/rider fixtures alongside narrow spies.
- **Jump duration belongs to route validation.** A one-tick jump press creates a rising edge but releasing immediately cuts upward velocity. Scripted routes must hold jump through the intended ascent and exercise actual collision; checking input edges alone does not prove a gap or shelf is reachable.
- **Spawn markers replace terrain cells.** A manifest enemy placed on a secret roof or rear wall erases that enclosure tile. Preserve the canonical sealed box and relocate the conflicting encounter into open air; Foundry’s Drone uses239,row5 because238,row5 belongs to the Arms vault.
- **No verification framework is configured.** Use proportional syntax/browser/link checks; unconfigured lint/test commands would be misleading.

Feature pages place specific constraints beside the owning behavior: [feature inventory](../live/features.md).



- Portrait top and frame origin differ by two pixels. Fit the entire selection frame before reserving footer lines; otherwise a bottom-row highlight can overlap labels even when its portrait fits.
- Mute can be toggled before the first audio graph exists. Graph creation must honor that stored in-memory flag as well as later toggles.
