# Lessons learned and current constraints

These observations describe implementation constraints, not a speculative backlog.

- **Script order is an interface.** Shared globals depend on earlier scripts. `node --check` proves parsing, not dependency order or browser API behavior.
- **Ticks differ from rendered frames.** Simulation is 60 Hz, drawing follows the browser, and long delays are capped/discarded. Tick counters are not wall-clock guarantees.
- **Saves are partial.** Progress and bindings have separate keys. Checkpoints, lives, health, selected weapon, and ammo are not resumable snapshots.
- **New Game replaces campaign progress immediately.** The normalized v2 record is written before the story; storage denial keeps the run usable and shows `SAVE UNAVAILABLE`. See [campaign](../architecture/campaign.md).
- **Death retry and stage restart differ.** Retry restores full derived health and the Buster but retains weapon energy, collectible ownership, tank contents, checkpoint activation, and collected map-item flags. A full stage start reloads the map and refills weapon energy, not tanks. See [campaign](../architecture/campaign.md).
- **Storage content is normalized before Continue.** Malformed roots and future versions do not offer Continue; legacy progress migrates in memory even when storage rejects the migration write. Bindings still use their separate key.
- **Capabilities require runtime verification.** Audio starts on title interaction; controllers/fullscreen/storage depend on browser/device behavior. Static review cannot establish those paths.
- **A draw path has an audio side effect.** `drawWeaponGet()` plays demonstration sounds based on `G.st`; repeated renders of the same tick can repeat the sound. Preserve awareness of this exception when changing render timing. See [audio](../architecture/audio.md).
- **No verification framework is configured.** Use proportional syntax/browser/link checks; unconfigured lint/test commands would be misleading.

Feature pages place specific constraints beside the owning behavior: [feature inventory](../live/features.md).


