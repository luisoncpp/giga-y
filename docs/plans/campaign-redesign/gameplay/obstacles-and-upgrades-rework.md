# Weapon obstacles and upgrades rework

**Status: design decided (2026-10-05). The cracked block is implemented (2026-10-05) as `materials: [{ id, kind: 'cracked', rect }]` with tile rectangles: a charged Buster `charge2` shot or any Quake Driver shot shatters it, other shots deflect with a chip spark; see [world architecture](../../../architecture/world.md). The ice block is implemented too (2026-10-06) as `kind: 'ice'`: Blaze Arc (fireball and floor flame) melts it, Quake Driver shatters it, other shots including the charged Buster deflect with a frost chip. Gates and controls are still in place and every other material is not implemented.** It supersedes the weapon gate/control model in [world mechanics](world-mechanics.md), the gate-opening behavior in [weapons and weaknesses](weapons-and-weaknesses.md), the Arms/Body/Helmet effects and access prerequisites in [player upgrades and tanks](player-upgrades-and-tanks.md), and every gated secret in the stage pages. Where those pages conflict with this one, this page wins; their banners point here. The decisions are recorded at the end.

Follows the approved [level design rework](../DESIGN-REWORK.md) and the [Foundry vertical slice](../stages/02-magma-foundry-vertical.md): main routes need only base movement and the Buster; secrets are found by exploring.

## 1. Remove weapon-coded doors

### What is wrong with them

The current gate is a one-tile wall drawn as a weapon-specific hatch (`coolant`, `frozen-valve`, `magnet`, `leaf`, `sediment`, `drain`, `thorn`, `socket`, `mesh`, `vent`). Only its named weapon slot opens it; every other shot bounces off. In play this is a colored key door:

- The door exists only to say "come back later with weapon N". It has no physical reason to be there and no behavior beyond open/closed.
- It produced the repeated secret template the user rejected: walk past a hatch, return with the key, shoot it, walk in, collect, walk out.
- The weapon learns nothing new. Shooting the hatch is the same act as shooting an enemy.
- Each secret then needs a sealed chamber (ceiling, back wall, anti-bypass rules), which makes the geometry boxy and predictable.
- Nonsolid "controls" (for example, the Aqueduct steam valve accepting Tidal) are the same idea without a wall: a symbol that only one weapon can use.

### Replacement: materials, not keys

Weapon obstacles become **world materials and objects** that react to weapons the way the projectile's element suggests. Rules:

1. **The object belongs to the place.** Ice in Glacier, brambles in Bioforge, slag crusts in Foundry, rusted chains on a drawbridge. It reads as part of the environment first and as an obstacle second.
2. **The reaction comes from the material, not from a per-object weapon slot.** An ice block melts under Blaze anywhere in the game. Several weapons may affect one material when that makes physical sense. No icon or weapon color on the object. A material may wear per-theme skins (cracked asphalt, sandstone, hull plating) as long as it reacts the same everywhere; see [mechanics and skins](hazards-rework.md#3-mechanics-and-skins-decided).
3. **The result changes the world.** Remove terrain, create temporary terrain, move an object, or switch a machine on or off. Never "a door opens".
4. **One introduction per material.** The first appearance is harmless and readable, for example an ice block on the main route that you can also jump over, hiding only a small supply. Later appearances use it.
5. **The main route never needs a special weapon.** On the main route, materials are shortcuts, supply caches, enemy interactions or optional ways to make a hazard easier. Only the charged Buster (base kit) may be required.
6. **No softlocks.** The player can always leave an optional area with base movement, and an ammo pickup is near any optional interaction that costs ammo. Temporary terrain never traps Nova.
7. **Weapons stay useful in combat.** Objects should also affect enemies where possible (a cut chain drops a weight on enemies; a frozen enemy becomes a platform).

### Material catalog (proposal)

| Material / object | Reacts to | Result | Persistence | Natural stages |
| --- | --- | --- | --- | --- |
| Cracked block | Charged Buster (level 2), Quake pod/wave | Shatters; drops debris | Removed for the loaded map | Any; teaches the system early with the base kit |
| Reinforced block | Arms breaker shot (see below), Quake wave | Shatters | Removed for the loaded map | Fortress, Quarry, Foundry |
| Ice block | Blaze (melts), Quake (shatters) | Removed; melting leaves a short water puddle effect | Removed for the loaded map | Glacier, Core Works |
| Brambles / vines | Blaze (burns, spreading to touching bramble cells), Gale (cuts one cell per pass) | Removed | Removed for the loaded map | Bioforge |
| Burning debris / fire wall (not lava) | Tidal (extinguishes), Cryo orb (smothers) | Removed | Removed for the loaded map | Foundry, Ramparts |
| Water jet / dripping coolant | Cryo | Freezes into a solid ice pillar or ledge | Temporary (for example 300 ticks), warning flash before it melts | Aqueduct, Glacier, Foundry |
| Steam vent | Cryo (caps the nozzle with ice) | Vent off | Temporary; replaces the Tidal "control" | Aqueduct, Foundry |
| Unpowered machine (lift, fan, conveyor, shutter-free bridge) with an exposed coil | Spark | Machine runs | Runs for the loaded map, or for a timed charge | Storm Reactor, Turbine, Orbital |
| Rope / chain holding a counterweight, drawbridge or hanging platform | Gale (cuts; the returning leg can cut a rope behind Nova) | Object falls into place | Permanent for the loaded map | Turbine, Ramparts, Aqueduct |
| Pressure bladder / gas sac | Hive (punctures) | Releases an updraft column or bursts a wall it is wedged into | Updraft temporary; burst permanent | Bioforge, Aqueduct |
| Loose metal crate / magnetic block | Gravity field | Pulled toward the field center, then drops; can fill a gap or form a step | Rests where it lands for the loaded map | Orbital, Core Works |
| Ordinary enemy | Cryo | Frozen solid for a short time; usable as a platform | Temporary | Any |

Not every weapon needs a material in every stage. Each master stage should feature one or two materials, ideally one that its own reward weapon will affect on a revisit and one that an earlier weapon affects.

### Where materials may gate optional content

- A secret may be reached either by base-kit skill (the Foundry model) or by a material interaction. A stage should have at most one weapon-dependent permanent item.
- The material must be visible and introduced before it blocks a secret. Discovery comes from noticing the material, not from reading a hatch icon.
- Avoid the sealed-box chamber. The material should sit in natural geometry: an ice plug in a crevasse, a bramble curtain over a cave, a rope holding a bridge across a gap.
- Prefer interactions that need a little execution (freeze the jet, then climb the pillar before it melts; cut the rope while standing out from under the weight) over "shoot once, walk in".

## 2. Armor and weapon upgrades review

The armor parts and charge upgrade were specified and implemented by a previous agent. The current effects, checked against the source:

| Item | Current effect | Problem |
| --- | --- | --- |
| Hearts (8) | +2 max HP each, 28 to 44 | Fine. Keep. |
| Health tanks (2), ammo tank (1) | Refillable; overflow pickups fill them; used from pause | Fine (it is the Mega Man X sub-tank model). Keep. |
| Boots | One air dash per airtime | Good, and it opens exploration. Keep. Its placement behind a "Buster vent" gate must change. |
| Arms | Charge thresholds 32/88 become 24/64; max charge does 6 to enemies and 4 to bosses (was 4/3) | Barely noticeable. It speeds up something the player already has and opens nothing. |
| Body | Damage becomes `max(1, round(n*0.75))` | Almost no effect. Regular enemy contact and default enemy shots deal 2, and 2 stays 2. Only 3 becomes 2, 4 becomes 3 and 5 becomes 4. |
| Helmet | Detector: within 96 px of an uncollected item, pulses and outlines its clue rectangle | Near useless. At 96 px the item is usually already on screen. It also depends on gate clue rectangles, which are being removed. |
| Weapons (9) | Field behavior defined mainly by which gate type each one opens | Outside boss weaknesses, the special weapons have little reason to exist in levels; "penetrates mesh", "opens magnetic latch" and "breaks sediment" are gate keys, not abilities. |

Arms, Body and Helmet are passive stat changes the player hardly notices. Good armor parts change how the player plays or where they can go, like Boots does.

### Armor (decided 2026-10-05)

The user delegated the Arms, Body and Helmet choices; these are the chosen designs.

- **Boots:** keep the air dash. Place it so it is found by exploration with base movement only. It is the first expected armor part.
- **Arms: Ricochet Breaker.** Keep the faster 24/64 thresholds and add a third charge level at 120 ticks (96 is too close to level two; 120 makes holding it a commitment). The breaker shot is a large, slower piercing blast that **breaks reinforced blocks** and **bounces once** off the first solid wall it hits, and reverses direction. The bounce is the twist: a reinforced block hidden behind a pillar, or above a wall Nova cannot stand next to, can be hit by banking the shot off the opposite wall. Damage: 6 to regular enemies, 4 to bosses, same as the current Arms maximum, so boss balance is unchanged. It still pierces only targets it kills. Charged special weapons were rejected as too much content for the gain.
- **Body: Anchor Plating.** Halve conventional damage, rounding up, minimum 1 (2 to 1, 3 to 2, 4 to 2, 5 to 3). Hits that deal 1 after reduction cause **no knockback**: Nova flashes and keeps control, so ordinary contact from walkers and default enemy shots stops interrupting jumps. Larger hits keep normal knockback and invulnerability. Lethal tiles and pits stay lethal. This makes Body the part players feel most during fights; the fortress tuning in [Citadel Ramparts](../stages/10-citadel-ramparts.md) should be rechecked against it.
- **Helmet: Ram Crest.** Jumping into a *brittle ceiling block* from below breaks it and lets Nova keep rising, so a column of brittle blocks can be smashed through in one jump (each block costs a little upward speed, so a full jump breaks about three). Nova only shoots horizontally, so brittle ceilings cannot be shot open. Debris from a broken block falls and damages enemies standing on top of it, which gives the Helmet a combat use when enemies patrol a brittle floor above. The Helmet also shatters falling objects (Icicles, debris) on contact with Nova's head instead of taking damage. The detector is removed.

### Proposed weapon role

- Each special weapon gets a **field identity** from the material catalog above, in addition to its boss weaknesses. The projectile behavior (arc, orbit, homing, boomerang, ground wave, horizontal wave, fast needle, field) should be what makes it suit its material.
- Weapon "upgrades" are the Arms breaker shot and the ammo tank; no per-weapon upgrade tiers are proposed.
- The two weakness loops, costs, caps and projectile state machines stay as implemented unless a material needs a change.

### Access dependencies

With gates gone, every permanent item needs new access. Target mix across the eight masters:

- Most items: base-kit exploration and skill (as Foundry's Heart and Arms). In future stages this includes using hazards as routes and alcoves hidden down shaft walls; see [secret placement notes](../DESIGN-REWORK.md#secret-placement-notes-for-future-stages-2026-10-05).
- A few items: a material interaction using a weapon from another master, introduced in that stage first.
- A few items: an armor ability (Boots gap, Helmet ceiling, Arms reinforced block). The user confirmed armor-gated secrets are acceptable.
- No chain longer than one step (item needs weapon or armor that itself needs another item).

The current placement registry's access column is invalid until each stage is redesigned.

## 3. Things to change (implementation notes, not done)

Runtime, when implementation is authorized:

- `src/world.ts`: remove gate/control validation, installation and `weaponImpact` gate/control handling; add a material-object system (tile or entity kinds, per-material reaction table, loaded-map removal state, temporary terrain with warning and safe expiry that never closes on Nova).
- `src/levels.ts`: remove `T_GATE` from `isSolidT` and the gate tile value; remove Glacier's `heart-ice-gate` and the `gateId`/`clueRect` on `heart-ice`; redesign that Heart's access.
- `src/world-art.ts`: remove the ten gate styles and nine control symbols; add material art (cracked, reinforced, ice, bramble, fire debris, frozen jet, coil, rope, bladder, crate, brittle ceiling).
- `src/player.ts`: Arms third charge level at 120 ticks (breaker shot: reinforced-block breaking, one wall bounce, existing kill-piercing rule) and its charge visual/sound tier; Body halving rounded up plus no knockback on 1-damage hits; Helmet brittle-ceiling breaking during upward collision (speed cost per block, falling debris actor that damages enemies) and falling-object shattering; remove the Helmet detector.
- `src/inventory.ts`: drop `gateId`/`clueRect` from the permanent registry and the detector's clue data.
- `src/types/*.d.ts`: remove `LevelGate`, `LevelControl` and gate/clue fields; add material types.
- `src/audio.ts`: `gate`/`valve` effects become material effects (crack, melt, burn, freeze, cut, power-up).
- Projectiles: remove gate-specific behavior (Gravity latch contact, Hive mesh pass-through, Quake drain caps, Tidal sediment/valve); add material reactions. Cryo enemy freeze is new.
- Tools: `tools/check-world.cjs`, `tools/check-glacier.cjs`, `tools/check-vertical.cjs`, `tools/check-upgrades.cjs`, `tools/check-weapons.cjs` and `tools/world-visuals.html` test gates, controls, the detector or old Body rounding; rewrite them for materials and new armor rules.

Documentation, when the runtime changes:

- Live docs (`docs/live/glossary.md`, `docs/live/features.md`, `docs/architecture/world.md`, `player-combat.md`, `graphics.md`, `audio.md`, `docs/flows/world.md`) still describe gates, controls, the detector and the 25% Body rule because that is the current code. Update them with the implementation, not before.
- Plan pages: each stage page has a rework banner listing what it must change.

## Decisions (2026-10-05)

1. **Arms:** Ricochet Breaker (above). The user delegated the choice.
2. **Helmet:** Ram Crest (above). Delegated.
3. **Body:** Anchor Plating, halved damage plus no knockback on 1-damage hits (above). Delegated.
4. **Armor-gated secrets:** allowed (user decision). Keep the one-step chain limit.
5. **First material set:** delegated. Build materials that the weapons already obtainable in the playable stages can use, so every one can be tested in real play now:

| Order | Material | Uses | First place |
| --- | --- | --- | --- |
| 1 | Cracked block | Charged Buster | Highway rework: teaches the system with the base kit; hides supplies only |
| 2 | Ice block | Blaze | Glacier rework: replaces the Blaze gate on `heart-ice` with an ice plug in a crevasse; a harmless ice block on the main route introduces it |
| 3 | Water jet / coolant drip | Cryo | Foundry revisit shortcut or supply ledge (coolant drips fit the theme); later Aqueduct |
| 4 | Frozen enemy | Cryo | Any stage; the first use should be a visible reachable ledge one enemy-height too high |
| 5 | Unpowered machine | Spark | Storm Reactor or a Glacier lift; switching on a dead lift reaches an optional ledge |

Reinforced blocks (Arms) and brittle ceilings (Helmet) follow with the armor changes. Brambles (Blaze/Gale), ropes (Gale), gas sacs (Hive), magnetic crates (Gravity), burning debris (Tidal) and steam caps arrive with the stages and weapons that use them.
