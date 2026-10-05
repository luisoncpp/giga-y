# Glossary

| Term | Meaning |
| --- | --- |
| Nova Vanguard | Product; `megamano-gpt` is the repository directory. |
| Nova / Player | Player android; `Player` in `src/player.ts`. |
| `G` | Shared mutable state declared in `src/core.ts`. |
| State | Screen mode in `G.state`, dispatched through `STATES`. |
| Phase | Gameplay sequence in `G.phase`: ready, play, door, bossintro, boss, victory. |
| Tick | Fixed simulation step at 60 Hz; timers/velocities generally use ticks/pixels per tick. |
| Logical screen | 256 × 224 pixel buffer, integer-scaled to the display. |
| Tile / `TS` | 16-pixel cell; maps have at least 14 rows. Foundry uses 28. |
| World coordinates | Level positions; drawing subtracts `G.camx`/`G.camy`. |
| Chunk | Text-map segment concatenated horizontally by `loadLevel`; the tallest chunk sets map height, with a 14-row minimum. |
| Stage ID | Target registry: `intro`, eight master IDs, and `fortress1`/`fortress2`/`final`; only definitions with map chunks are launchable. |
| Theme | `city`, `fire`, `ice`, `elec`, `fortress` styling. |
| Boss key | `goliath`, `mantis`, `tortoise`, `serpent`, `zenith` in `BOSS_TYPES`. |
| Progress | Persisted clear flags; elemental boss flags unlock weapons. |
| Weapon / `WPN` | Nine ordered slots: Nova Buster (0), Blaze Arc (1), Cryo Shield (2), Spark Seeker (3), Gale Cutter (4), Quake Driver (5), Tidal Burst (6), Hive Needle (7), Gravity Anchor (8). |
| Energy | Nine transient session ammo pools, one aligned to each weapon slot; each pool caps at 28. |
| Permanent collectible | Saved pickup ID deriving Hearts, armor, or tank ownership; tank contents are stored separately. |
| Heal queue | Transient HP restoration units, resolved one point every third simulation tick. |
| Tank | Refillable saved reserve; health tanks scale with max HP, ammo tank holds 28 units. |
| Entity | Actor in `G.ents`: enemies, platforms, items, bosses, serpent segments. |
| Player/enemy shot | Projectile in `G.pshots`/`G.eshots`. |
| World clock / `L.playAge` | Loaded-map traversal age; freezes outside living normal/hurt traversal and resets with safe grace on ordinary retry. |
| Weapon gate / `T_GATE` | Metadata-owned solid passage; matching weapon clears its cells atomically for the loaded map. |
| Control | Nonsolid weapon target that disables a linked gimmick without consuming the cast. |
| World gimmick | Loaded fan, conveyor, piston, steam, thorn or platform record with deterministic state independent of camera visibility. |
| Checkpoint | Session respawn position acquired in traversal/boss-door entry. |
| Spawn marker | Text-map character resolved to an entity or metadata. |
| `dead` | Actor cleanup flag; distinct from player `state === 'dead'`. |
| Sprite | Canvas, mirrored copy, anchor, cached flash silhouettes. |
| Binding token | Keyboard event code or pad button/axis/hat identifier. |
| `btn` / `btnp` / `btnr` | Held / newly pressed / newly released action. |
| `ui_*` | Menu actions from bindings and available fixed fallbacks. |
| SFX / Charge / Music | One-shot synth effects, sustained charge voice, sequenced music. |

