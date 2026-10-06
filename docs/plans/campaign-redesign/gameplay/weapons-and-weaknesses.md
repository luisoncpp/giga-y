# Weapons, projectiles and two weakness loops

> **Rework note (2026-10-05):** Gate and control interactions in this page (Gale leaf screens, Quake drain caps, Tidal sediment/valves, Hive mesh, Gravity latches, wrong-weapon gate deflection) are **superseded** by material reactions in the [obstacles and upgrades rework](obstacles-and-upgrades-rework.md). Registry, costs, caps, projectile motion and both weakness loops stay as written.

**Status: shared implementation and assets complete; new boss encounters follow stage plans.** Existing [player.js](../../../../js/player.js) owns WPN, firing, PShot and collision; [bosses.js](../../../../js/bosses.js) owns shared boss damage. Retain classic scripts and existing weapon slots; replace fixed four-element assumptions with registry iteration. Art and sound requirements also appear in [presentation](interface-and-presentation.md).

## Registry contract

Each weapon entry owns index, name, reward boss key, energy cost, active-cast cap, fire behavior, icon, palette, sound and reward demonstration. Projectile definitions explicitly identify their originating weapon; never infer the new weapon index from a short kind ternary. `hasWeapon` checks the reward boss's clear field, with Buster always available. Cycling skips locked entries and wraps through all nine.

All energy pools retain a 28-unit cap. Initialize nine pools on fresh stage entry; keep ordinary retry ammo. Buster's pool exists only for array alignment and is never consumed/displayed. Successful firing spends cost once per cast, not per child projectile. Caps are checked before cost. Track a cast ID across a pod/wave, orb/field and outgoing/returning blade; dead casts release the cap. Releasing a Cryo shield costs no second charge. See [resource allocation](player-upgrades-and-tanks.md) for pickups/tanks.

| Index / weapon | Owner | Cost | Cap | Main regular-enemy damage |
| --- | --- | ---: | --- | --- |
| 0 Nova Buster | Always | 0 | 3 pellets; charge shots uncapped | Pellet 1, charge 2/4; Arms maximum 6 |
| 1 Blaze Arc | `mantis` | 2 | 2 active fireballs; floor flames preserve legacy separate lifetime | Fireball 3, flames 2 |
| 2 Cryo Shield | `tortoise` | 3 | One orbiting group of four; released groups may coexist | Orb 2 |
| 3 Spark Seeker | `serpent` | 1 | 3 sparks | 2 |
| 4 Gale Cutter | `raptor` | 2 | 2 casts, outgoing/returning together | 2 |
| 5 Quake Driver | `rhino` | 3 | 1 pod or wave | 3 |
| 6 Tidal Burst | `manta` | 2 | 2 waves | 2 |
| 7 Hive Needle | `hornet` | 1 | 3 needles | 2 |
| 8 Gravity Anchor | `beetle` | 4 | 1 orb or field | 3 |

An insufficient-energy/cap rejection creates no shots and changes no energy; use existing click feedback. Cryo's launch-existing-orbs branch runs before the ammo check. Its four orbs share the cast ID and collision rules, but each legacy orb retains its own hit set.

## Existing projectile behavior to preserve

| Projectile | Rectangle / movement | Lifetime and terrain |
| --- | --- | --- |
| Pellet | 8x6; horizontal 6 px/tick | Existing camera cull; no new TTL/ordinary-terrain collision |
| Charge1 | 14x10; horizontal 6.5 | Existing camera cull; no ordinary-terrain test |
| Charge2 | 24x16; horizontal 7; piercing on kill | Existing camera cull; no ordinary-terrain test |
| Fireball | 10x10; horizontal 3, initial vy -2.6, gravity .2 | Vertical tile collision creates two flames; preserve existing horizontal motion |
| Flame | 10x14; horizontal ±2.6, gravity .3 | Side-wall stop; 50 ticks; ground following and piercing against surviving regular targets |
| Cryo orb | 10x10; orbit radius20, phase .13/tick | Orbit 600 ticks; intercept non-big shots; released vx±5, vy spread -.9/-.3/.3/.9, existing camera cull |
| Spark | 12x12; speed3.6 | After6 ticks steer by at most .12 radians/tick toward closest eligible enemy within220px;150 ticks; no ordinary-terrain test |

Ordinary enemy projectile damage uses the metadata damage above. Boss damage is independently specified below. Preserve camera cull margins (32px horizontally,64 above,32 below). Charged Buster and special shots have no artificial firing cooldown beyond existing shoot edges and caps. Gate collision is the explicit additional test even for legacy projectiles that ignore ordinary tiles.

## Five new projectile state machines

### Gale Cutter

Rectangle14x10, spawn at existing muzzle; outgoing vx=direction*4, vy=0 for24 updates. Turn early on ordinary solid terrain, retaining the last non-overlapping position. Return at speed5 toward Nova's current center, recalculating direction each update; return flight ignores ordinary terrain to prevent trapped blades. Collection within12px of Nova removes the blade without refunding ammo. Total cast lifetime90 ticks. Damage each enemy at most once across both legs, including after a boss's invulnerability expires. Gale clears its tagged leaf screen on either leg; gate processing precedes outbound terrain reversal.

### Quake Driver

Pod12x12; launch vx=direction*3, vy=-1.5, gravity .25, vertical cap5.5. Resolve direct enemy/gate contact before ground transformation; ordinary side-wall contact ends the pod. Total pod lifetime90 ticks. Descending floor collision transforms it into a16x12 wave whose bottom aligns to the supporting floor, preserving cast ID and hit set.

Wave moves at3 px/tick for80 additional ticks. It follows a maximum16px downward step by probing support, ends at an upward step/wall or absent support, and never jumps gaps. It pierces only targets killed by the hit; a surviving enemy consumes it, like legacy piercing-on-kill shots. The pod likewise survives only killed targets. It breaks marked stone/drain caps. Grounded stage gates provide same-height firing shelves. Against Serpent, the airborne pod and floor-level dive endpoint are both valid contact routes; damage must not be limited to wave state.

### Tidal Burst

Rectangle20x12, horizontal3 px/tick, no gravity, lifetime90. Resolve gate hits before ordinary solid terrain. Stops at ordinary terrain; a matched sediment/valve gate opens and allows the wave to continue. Nonsolid optional valve controls also allow continued travel; wrong-weapon contact with those controls has no effect. Pierces defeated enemies and ends on a surviving target. Marked steam valves remain disabled for the loaded map, including retry, but reset on full stage entry. No water terrain, extinguishing of generic lava or swimming rule is introduced.

### Hive Needle

Rectangle12x4, horizontal7 px/tick, no gravity, lifetime60. Swept collision covers the previous-to-next rectangle to avoid tunneling through thin gates/enemies. A matching mesh gate opens and the same needle continues; ordinary terrain or first accepted enemy hit removes it. Closed-shell defense still applies: 'penetrates mesh' does not mean penetrates boss armor. Hive has no homing.

### Gravity Anchor

Orb12x12, horizontal3 px/tick, no gravity, up to30 updates. Stop before solid terrain or at age30, then create a stationary field radius40 for90 ticks. The orb triggers magnetic latches but deals no enemy damage; the field supplies the three-damage hit. The field checks circle/rectangle overlap using the nearest point on a target rectangle, not its80x80 bounding square. Share one hit set and cast ID; damage each eligible enemy once over the whole field lifetime.

The field destroys overlapping ordinary non-big enemy shots (including ordinary pierce shots) and does not destroy big beams. It never displaces bosses, enemies, platforms or terrain and does not slow Nova; Beetle's hostile slowing patch is a distinct attack. Field-to-latch contact opens marked magnetic gates. Field expires normally even if no target was hit. A jumped cast lowers the center-to-airborne-target separation; Raptor/Hornet also expose low positions during recovery.

## Collision, deflection and cleanup order

For each shot update: calculate proposed motion; intersect authored gates/valves along the movement segment; apply allowed interaction; apply its ordinary terrain rule; then visit eligible enemy overlaps. Quake pod is the explicit exception: resolve direct enemy overlaps before its downward floor transformation, so the airborne weakness contact cannot be lost. A closed wrong-weapon gate deflects the shot; it cannot pass through merely because legacy pellets ignore terrain. A matched barrier opens before testing the resulting now-empty cells. Controls/valves use declared interaction rectangles aligned with the passage, not decorative floor pixels.

Eligible damage targets have `enemy=true`, are alive and tangible, and are absent from this cast's hit set. Spark additionally skips `noHome` targets, including Serpent body segments. Add accepted targets to the hit set. Deflections are not accepted damage. Master body/head guards run before weakness lookup, then invulnerability and damage/reaction follow the boss contract. A single shot overlaps a given target at most once per tick; weakness labels do not stack.

Keep existing40-tick deflected flight: reverse vx*.6 (fallback -direction*3), vy=-3.5, disable homing/orbit/boomerang logic and enemy/gate hits. Detach a deflected Cryo orb from orbit immediately. Deflected Quake waves and stationary Gravity fields terminate with deflection feedback instead of attempting a nonsensical bounced floor wave/field; other moving projectiles use the40-tick flight. Do not refund energy. A deflected projectile continues counting toward its cap until removed.

Death clears player shots, including detached/returning/new fields, preventing delayed offscreen hits during recovery. Respawn, fresh stage load, door entry and victory also clear all casts/hit sets. Switching weapons clears orbiting Cryo as today, but does not erase independent Gale/Quake/Tidal/Hive/Gravity casts. No future cast inherits the previous hit set. Enemy shots/warnings belonging to a boss are cleaned on defeat/phase transition; weak stun cancels future scheduled releases from the interrupted attack but does not erase already released ordinary shots.

## Two equal weakness loops

Arrows indicate **weapon owner -> vulnerable master**:

```text
A: Tortoise -> Mantis -> Serpent -> Raptor -> Manta -> Rhino -> Beetle -> Hornet -> Tortoise
B: Serpent -> Tortoise -> Manta -> Beetle -> Raptor -> Hornet -> Mantis -> Rhino -> Serpent
```

| Boss | Loop A weapon | Loop B weapon | Reachability scenario |
| --- | --- | --- | --- |
| Mantis | Cryo2 | Hive7 | Launch shield orbs into grounded recovery; needle hits its exposed torso |
| Tortoise | Hive7 | Spark3 | Fire during unshelled30-tick recovery; closed shell deflects both |
| Serpent | Blaze1 | Quake5 | Arcing fireball hits head; direct pod intersects low swim/dive, wave hits floor-level endpoint |
| Raptor | Spark3 | Gravity8 | Homing reaches head; jumped field or lowered recovery overlaps its body |
| Manta | Gale4 | Cryo2 | Blade reaches hover/sweep; jump and orbit/launch orbs at low recovery |
| Rhino | Tidal6 | Blaze1 | Horizontal wave and fireball/flame reach its grounded body |
| Hornet | Gravity8 | Gale4 | Jumped field overlaps hovering body or grounded sting recovery; boomerang crosses hover |
| Beetle | Quake5 | Tidal6 | Floor wave and horizontal burst reach exposed grounded body; roll guard deflects both |

Each loop contains all eight owners once, each boss has two distinct incoming weapons, and every weapon has two different vulnerable targets. The loops share no directed edge or unordered neighboring pair. Original Cryo->Mantis, Spark->Tortoise and Blaze->Serpent remain. This topology has been checked statically; trajectory scenarios are future runtime acceptance, not already proven browser playtests.

Master HP28. Both weaknesses deal4 and apply30-tick invulnerability/stun, cancel the current attack and return to idle/recovery with the boss-specific exposure position. Other specials deal1. Buster damage1/2/3, Arms maximum4. Nonweak accepted hits grant12-tick invulnerability. Guarded/invulnerable hits deflect. Tortoise closed shell and Beetle active roll reject both weaknesses before damage; Serpent segments reject all damage and remain non-homing targets. Preserve normal flashes, Boss entry/fill/death, and arena bounds.

Goliath has no weakness and specials deal1. Warden/Architect/Zenith have no weakness and specials deal2; Warden rush guard still applies. Warden/Architect HP32, Zenith two28-HP phases. Boss stage documents own hostile attack timing, damage and recovery. Use shuffled attack bags with no immediate repeat, including across bag boundaries; low HP changes declared recoveries/pattern counts, never warning duration.

## Visual/audio and acceptance

Gale uses cyan double blades, Quake ochre pod/ripple, Tidal teal wave, Hive lime needle and Gravity violet orb/ring. All hit rectangles remain legible against matching stage palettes. Generate two-frame motion/hit art and one12x12 icon per weapon; retain legacy art. Define `gale`, `quake`, `tidal`, `hive`, `gravity` synth effects; casting emits one effect per paid cast, with quiet transformation/return variants where appropriate. Reward previews call the same projectile-art metadata and fire sound from updates without mutating gameplay ammo.

For every weapon: attempt empty/capped fire; verify cost once, all state transitions, terrain/gates from both directions, damage to surviving/killed targets, deflection, camera/TTL cull, weapon switch, death/door cleanup, and ammo pickup/tank use. Test each of16 weakness relationships with normal and armored Buster baselines, including guards, hit-set persistence and30-tick stun. Ensure all airborne targets are reachable without relying on another optional armor part. No browser validation is claimed by this design package.
