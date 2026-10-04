# Lessons learned and current constraints

These observations describe implementation constraints, not a speculative backlog.

- **Script order is an interface.** Shared globals depend on earlier scripts. `node --check` proves parsing, not dependency order or browser API behavior.
- **Ticks differ from rendered frames.** Simulation is 60 Hz, drawing follows the browser, and long delays are capped/discarded. Tick counters are not wall-clock guarantees.
- **Saves are partial.** Progress and bindings have separate keys. Checkpoints, lives, health, selected weapon, and ammo are not resumable snapshots.
- **New Game does not immediately replace a stored save.** It resets in-memory progress; a clear writes the new record. Reloading before that clear can restore the previous record. See [campaign](../architecture/campaign.md).
- **Death retry and stage restart differ.** Retry restores health and the Buster but retains ammo, checkpoint activation, and collected map-item flags. A full stage start reloads the map and refills ammo. See [world](../architecture/world.md).
- **Storage failures are silent.** Helpers catch storage/JSON errors. Title save availability checks key presence, not valid progress.
- **Capabilities require runtime verification.** Audio starts on title interaction; controllers/fullscreen/storage depend on browser/device behavior. Static review cannot establish those paths.
- **A draw path has an audio side effect.** `drawWeaponGet()` plays demonstration sounds based on `G.st`; repeated renders of the same tick can repeat the sound. Preserve awareness of this exception when changing render timing. See [audio](../architecture/audio.md).
- **No verification framework is configured.** Use proportional syntax/browser/link checks; unconfigured lint/test commands would be misleading.

Feature pages place specific constraints beside the owning behavior: [feature inventory](../live/features.md).


