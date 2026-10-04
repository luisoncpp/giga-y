# Spawning, entities, drops, and cleanup

Map parsing in [js/levels.js](../../js/levels.js) records non-tile map characters other than `@` (start) and `C` (checkpoint) as spawn records `{k, x, y, ent, seen, gone}`. `js/enemies.js` resolves markers and creates actors; [gameplay ordering](../../js/game.js) updates, collides, and filters them. Entity behavior and contracts are described in [the enemy architecture page](../architecture/enemies.md), with related [stage traversal](world.md), [player combat](player-combat.md), and [boss flow](bosses.md).

## Activation and retries

1. `startStage` loads fresh map data and `spawnPlayer` clears entity, player-shot, enemy-shot, effect, healing, and boss state, then resets spawn `ent` and `seen` references. A stage reload also recreates spawn records, including `gone` flags.
2. During `phase === 'play'`, each `updatePlay` calls `updateSpawns` before actor updates. A marker activates only when its x is strictly between `camx - 8` and `camx + W + 8`, it has not been seen on the previous spawn scan, it is not `gone`, and it has no live entity. Marker `B` is retained for boss creation and skipped. Unknown markers yield no entity.
3. Marker mapping: `w` Walker, `f` Drone, `t` Turret, `h` Hopper, `r` Roller, `I` Icicle, `m` horizontal Platform, `M` vertical Platform, `e/E` small/large health, `p/P` small/large weapon energy, and `L` one-up.
4. `seen` follows whether the marker x is in the activation window on every scan. When an entity is killed, falls below the screen, or is despawned, its marker's `ent` reference is cleared. If the marker is still seen, it does not instantly recreate; it can spawn again only after the marker leaves the window and later re-enters. Distant actors are despawned when their center (or platform start x) is beyond a margin of 80 px around the camera. A despawned enemy or platform can therefore return on revisiting its marker.
5. Death retry calls `spawnPlayer(false)` on the same level object. `resetSpawns` clears `ent`/`seen`, so non-collected markers can return, while collected map pickups retain `gone = true` for the remainder of that stage run. Starting/reloading a stage constructs new records and restores them. Kill drops have no spawn record and do not persist.

Boss-door entry is a special boundary: after the shutter opens and Nova walks through, the flow moves the camera to the boss room, marks non-boss actors dead, and creates the boss (and any segments). Stage spawning only runs in the ordinary play phase. See [boss flow](bosses.md).

## Tick order, contact, and cleanup

Within a gameplay tick, platform entities update first so Nova can ride their current position/delta; other entities then update, followed by Nova, player shots, enemy shots, and effects. Player shots check enemy overlaps during their update, so they can kill an enemy before contact checks. After updates, if Nova is normal, hurt, or frozen, the game collects overlapping items and checks enemy contact using an inset hitbox, then checks enemy-shot overlap with that same hitbox. Each accepted enemy/shot hit calls `Player.damage`; invulnerability or scripted player states may ignore it. Ordinary enemy shots are consumed by contact unless marked big or piercing. Entities, enemy shots, and effects flagged `dead` are filtered at the end of this pass.

Enemy-shot special cases: Cryo orbiting orbs clear any overlapping non-big shot during player-projectile update; big shots survive. The `big` and `pierce` flags also keep a shot alive after player overlap, but do not grant immunity, so an overlapping retained shot can be checked again on following ticks after invulnerability expires. Custom enemy-shot update callbacks control their own movement and collision; lifetime and camera bounds are still enforced by `EShot.update`.

Items collected from map markers mark their spawn record `gone`. Health healing is queued and restored by one point every third `G.t`; collection itself removes the item immediately. Enemy kills may push a transient pickup into `G.ents`. Base enemies clear their marker entity reference on kill, while Icicles do likewise on kill or tile impact. Cleanup uses `dead`, which is distinct from Nova's `state === 'dead'` and from the spawn marker's persistent `gone` flag.

Death retries clear all active entities, projectiles, effects, and queued healing through `spawnPlayer`; they do not reload the map. `spawnPlayer` also resets spawn activation bookkeeping and boss state. Boss defeat separately clears enemy shots in boss code. These array resets and filters are explicit; clearing entities does not by itself clear projectiles or effects.

