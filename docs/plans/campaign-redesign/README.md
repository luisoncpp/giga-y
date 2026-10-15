# Nova Vanguard campaign redesign

**Status: implementation in progress.** This package specifies the twelve-stage campaign. [The implementation ledger](IMPLEMENTATION.md) records delivered plans, commits, checks and remaining work. Current behavior is documented in [architecture](../../architecture/README.md) and [flows](../../flows/README.md); specifications alone do not establish that a feature is playable.

The user's level-design feedback supersedes the repeated route/secret templates in the original manifests. Follow the [design rework direction](DESIGN-REWORK.md) and [Foundry vertical layout](stages/02-magma-foundry-vertical.md) before implementing further stages; existing playable checkpoints still require that review.

- [Level design guide](level-design-guide.md): measurements, rules and review checklist for stage layouts.

## Reading order

Read the gameplay contracts before an individual stage. Each stage owns its route, placement, secrets, encounter, and acceptance scenarios; shared rules belong to the six gameplay specifications.

| Specification | Responsibility |
| --- | --- |
| [Campaign and saving](gameplay/campaign-and-saving.md) | Progression, replay, recovery, migration |
| [Player upgrades and tanks](gameplay/player-upgrades-and-tanks.md) | Fifteen collectibles, abilities, resource allocation |
| [Weapons and weaknesses](gameplay/weapons-and-weaknesses.md) | Nine weapons, projectiles, two weakness loops |
| [World mechanics](gameplay/world-mechanics.md) | Coordinates, gates, platforms, deterministic hazards |
| [Interface and presentation](gameplay/interface-and-presentation.md) | Menus, HUD, generated graphics and audio |
| [Implementation and validation](gameplay/implementation-and-validation.md) | Ownership, dependencies, traceability, acceptance |
| [Hazards rework](gameplay/hazards-rework.md) | Replaces piston/steam/thorn/fan behavior with distinct hazards (solid crushers, updrafts, crumbling floors, pulse blocks...) and one signature hazard per master. Overrides the pages above where they conflict |
| [Obstacles and upgrades rework](gameplay/obstacles-and-upgrades-rework.md) | Removes weapon gates; material-based weapon obstacles; Arms/Body/Helmet review. Overrides the pages above where they conflict |
| [Upgrade feedback](gameplay/upgrade-feedback.md) | Proposal: acquisition beat, names and how-to banners, HUD growth and tank gauges, per-ability use cues, proving grounds and collection record |
| [Vanguard Base hub](gameplay/vanguard-base-hub.md) | Proposal (2026-10-10), implementation plan 2026-10-13, not implemented: MMZ2-style walkable hub replacing the menu-only select: Trans Server, trophy gallery, EX boss rematches, Zenith Gate, Highway lift, residents and the Nurse. Supersedes "no master rematch gauntlet" and clear/exit routing to select |
| [Vanguard Base rework](gameplay/vanguard-base-rework.md) | Proposal (2026-10-14), not implemented: interior `base` theme (three palette candidates for owner choice), two-floor concourse with a climbable central spire, MMX4-style teleport menu, Simulator Bay with the Nurse and eight rematch pads. Supersedes the hub plan's layout, Simulator grid and phase 5 art |

## Stage specifications

| # | Stage ID | Stage / encounter |
| --- | --- | --- |
| 01 | `intro` | [Highway Ruins / Goliath](stages/01-highway-ruins.md) |
| 02 | `fire` | [Magma Foundry / Cinder Mantis](stages/02-magma-foundry.md) |
| 03 | `ice` | [Glacier Base / Glacier Tortoise](stages/03-glacier-base.md) |
| 04 | `elec` | [Storm Reactor / Volt Serpent](stages/04-storm-reactor.md) |
| 05 | `wind` | [Sky Turbine / Gale Raptor](stages/05-sky-turbine.md) |
| 06 | `earth` | [Seismic Quarry / Seismic Rhino](stages/06-seismic-quarry.md) |
| 07 | `water` | [Tidal Aqueduct / Tidal Manta](stages/07-tidal-aqueduct-redesign.md) (encounter contract: [original page](stages/07-tidal-aqueduct.md)) |
| 08 | `nature` | [Overgrown Bioforge / Verdant Hornet](stages/08-overgrown-bioforge-redesign.md) (encounter contract: [original page](stages/08-overgrown-bioforge.md)) |
| 09 | `gravity` | [Jackpot Orbit / Graviton Beetle](stages/09-jackpot-orbit-redesign.md) (casino theme; encounter contract: [original page](stages/09-orbital-array.md)) |
| 10 | `fortress1` | [Citadel Ramparts / Aegis Warden](stages/10-citadel-ramparts-redesign.md) (implemented 2026-10-10, uncommitted; identity and exit rules: [original page](stages/10-citadel-ramparts.md)) |
| 11 | `fortress2` | [Core Works / Null Architect](stages/11-core-works-redesign.md) (implemented 2026-10-10, uncommitted, not playtested; measured deviations on the page; identity and exit rules: [original page](stages/11-core-works.md)) |
| 12 | `final` | [Zenith Citadel / Overlord Zenith](stages/12-zenith-citadel-redesign.md) (planned 2026-10-12, not implemented; identity, ending rules and Zenith contract: [original page](stages/12-zenith-citadel.md)) |

## Campaign route

```text
Highway Ruins
      |
      v
Eight masters, any order; replay and optional secret revisits
      |
      | all eight cleared
      v
Citadel Ramparts -> Core Works -> Zenith Citadel -> Ending
```

## Approved campaign decisions

- Twelve playable stages: keep the intro, expand three masters to eight, replace the single finale with three fortress missions. Five new masters and two fortress bosses retain the original five encounter identities.
- Intro/master maps320 tiles wide, twenty chunks each; fortress384 tiles wide, twenty-four chunks each. The original14-row manifests remain the baseline; the user's vertical-scrolling revision permits taller maps, starting with Foundry's28-row layout. Required start-to-door traversal exceeds twice current extent; secrets and arenas do not supply that length credit.
- Eight optional+2HP hearts give28->44HP. Exactly four armor parts, two refillable health tanks and one refillable ammo tank are hidden across master stages.
- ~~Mix base-access discovery and weapon/Boots revisits.~~ Superseded 2026-10-05: no weapon-coded doors. Secrets use base-kit exploration, environmental material interactions or armor abilities; see the [obstacles and upgrades rework](gameplay/obstacles-and-upgrades-rework.md). Every main route uses base movement and Buster; the fortress expects roughly36HP plus some optional equipment, with no equipment unlock requirement.
- Each master has two equal weaknesses arranged in two different eight-master loops. Together the loops preserve all three original matchups and share no neighboring pair.
- Tanks start empty, store overflow pickups, transfer partially through pause, and retain contents across stages/death/saves. No automatic checkpoint/stage refill.
- Ordinary death keeps the checkpoint; Game Over Continue restarts the entire stage. Existing saves keep earned original progress; the five new masters start uncleared. Old Zenith completion does not unlock the expanded fortress.
- Two fortress bosses precede the retained two-phase Zenith. Optional EX boss rematches are proposed in the [Vanguard Base hub](gameplay/vanguard-base-hub.md) (owner request, 2026-10-10, superseding "no master rematch gauntlet"). No swimming, vertical scrolling, inverted controls, external art or new dependencies.

## Placement registry

> The *Access* column is out of date: weapon gates are being removed (see the [obstacles and upgrades rework](gameplay/obstacles-and-upgrades-rework.md)), so every gated entry needs new access during its stage redesign. Only `heart-fire` and `armor-arms` reflect the approved Foundry layout.

Coordinates below are global tile columns and **supporting floor rows**. A pickup bottom anchor is `(col*16+8,floorRow*16)`; a text marker would be one row above support. Stage pages own entrance/gate/return geometry.

| Permanent ID | Stage | Column / support | Access |
| --- | --- | --- | --- |
| `heart-fire` | fire |9/25 | Cellar behind the drop shaft; dash jump over lava |
| `heart-ice` | ice |163/14 | Hidden notch in the lake overhang (wall kicks); Blaze arc melts its ice ceiling |
| `heart-elec` | elec |178/21 | Cooling Well vault; pulse wave |
| `heart-wind` | wind |152/8 | Cryo fan grille |
| `heart-earth` | earth |13/16 | Implemented (2026-10-07): pit-wall entrance, tremor rubble route; see the [stage page](stages/06-seismic-quarry-redesign.md) |
| `heart-water` | water |142/5 | Implemented (2026-10-07): ride the Gate 5 sluice head into the roof slot; see the [stage page](stages/07-tidal-aqueduct-redesign.md) |
| `heart-nature` | nature |152/8 | Blaze thorn seal |
| `heart-gravity` | gravity |45/19 | Implemented in the working tree (2026-10-09): pit-wall alcove off an optional coin chute in the casino floor; see the [stage page](stages/09-jackpot-orbit-redesign.md) |
| `armor-boots` | wind |88/7 | Base movement/Buster vent |
| `armor-arms` | fire |129/9 | Press Line ceiling chimney; wall-kick climb |
| `armor-body` | earth |188/9 | Implemented (2026-10-07): dash jump and kick climb; see the [stage page](stages/06-seismic-quarry-redesign.md) |
| `armor-helmet` | nature |232/7 | Gale leaf screen |
| `tank-health-1` | ice |119/23 | Tunnel off the grotto under the thin cave floor |
| `tank-health-2` | water |34/20 | Implemented (2026-10-07): sump girder reached by a full-hold water jump; see the [stage page](stages/07-tidal-aqueduct-redesign.md) |
| `tank-ammo` | gravity |281/19 | Implemented in the working tree (2026-10-09): hidden suite above the vault, reached by a hidden ceiling-wheel lift; see the [stage page](stages/09-jackpot-orbit-redesign.md) |

## Terminology and authority

| Term | Design meaning |
| --- | --- |
| Screen | One16-column authored chunk; one-based numbers in manifests |
| Global/local column | Zero-based map coordinate /0..15 within screen; global=`16*(screen-1)+local` |
| F11 / floor11 | Solid support top at tile row11, y176; not a spawn-marker row |
| Marker anchor | Column center and bottom edge of marker row; distinguish from a tile rectangle's top-left |
| Tick | One60Hz simulation update; warning/active/recovery clocks never advance during draw |
| Permanent | One of15saved pickup IDs; ownership suppresses all future actors |
| Cast | One paid weapon action, including its transformed/returning states; supplies active-cap identity |
| Gate | Weapon-specific dynamic solid passage barrier; distinct from the single boss shutter. Superseded: to be removed |
| Hazard mechanic / skin | Mechanic owns a hazard's behavior, hitbox and timing; skin owns its per-theme art and sound and never changes behavior. See the [hazards rework](gameplay/hazards-rework.md) |
| Material | World object whose reaction to weapons comes from what it is made of (ice, brambles, cracked block, rope); replaces gates |
| Delay | Extra initial safe ticks after60-tick load/retry grace; not an immediately active modulo offset |
| Clear | Saved completion flag; master clears derive weapon ownership, equipment does not unlock stages |

Shared gameplay pages own reusable formulas, IDs, timing and recovery. Stage pages own placement and boss-specific attacks. If a stage needs a shared-rule change, revise both its contract and all consumers instead of making an undocumented exception. Current runtime facts are supported by [live feature inventory](../../live/features.md) and owning sources; a proposed implementation choice must never be described as already playable.

## Dependency order and ownership

```text
campaign/save + inventory
        |             \
        v              v
weapon registry -> gates/world clock -> stage maps and bosses
        \                 |                 /
         +-------- UI/generated art/audio --+
                          |
                   integrated validation
```

For future implementation, central progress helpers precede player reconstruction; projectile identity precedes dual weakness/gate interactions; world primitives precede stage content; boss classes precede registry assembly/boot. Keep map source in levels.js and classic script dependency order. Detailed interfaces, ownership and the requirement matrix are in [implementation and validation](gameplay/implementation-and-validation.md).

This package was written with distinct stage scopes:01–04 existing stages/intro,05–09 new masters,10–12 fortress. The coordinator owns these shared contracts/index and reviews cross-stage references. Runtime files and current architecture/flows remain outside the documentation delivery.

## Review and validation limits

The completed documentation review produced these results:

| Check | Result |
| --- | --- |
| Package completeness | 19 Markdown documents: index, twelve stages and six gameplay specifications |
| Individual manifests | Nine 20-screen routes and three 24-screen routes; 252 entries in sequence |
| Permanent allocation | Fifteen unique IDs, each assigned to exactly one stage: eight hearts, four armor parts, two health tanks, one ammo tank |
| Weakness graph | Two eight-edge cycles, sixteen distinct directed edges, no shared neighboring pair; original three matchups retained |
| Local navigation | 224 local file links and six heading-fragment links resolve |
| Preservation | SHA-256 comparisons of thirty runtime/current architecture/flow/feature files show no changes during this documentation task |

Cross-document review reconciled support/marker coordinates, gate enclosures and reverse access, lower-tunnel clearance, shared clocks, boss tells, projectile paths, recovery and migration. Stage-specific acceptance sections describe **future implementation tests**, not browser checks performed while writing Markdown. Static route/trajectory reasoning cannot prove controller feel, collision playability, rendered readability, audio or persistence on a browser/device. No gameplay release or save migration is executed by this package.
