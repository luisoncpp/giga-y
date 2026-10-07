# Level design rework

Status: required by user feedback; the Foundry replacement is implemented as the first playable prototype, with design acceptance awaiting user playtesting. The existing playable commits are checkpoints, not acceptance of their level design. Return to the [campaign plan](README.md) and [implementation ledger](IMPLEMENTATION.md).

## Problem to correct

The user rejected the plain routes and repeated optional-upgrade chambers because they provide neither a meaningful mechanical challenge nor an exploration challenge. The previous manifests prioritize fixed lengths, small rises and continuous lower roads. Implementing those literally produced too much similar terrain and repeated jump/weapon-gate/collect/return sequences. Passing baseline completion tests establishes playability, not design quality.

## Revised design direction

- Give each stage a distinct movement rhythm and changing vertical routes. Main progression must require engagement with its authored terrain and machinery, while remaining possible with base movement and Buster.
- Teach a mechanic in a safe situation, develop it into a challenge, then combine it with another understood element. Keep readable warning and recovery space; danger must have a deliberate response.
- Make optional routes worth discovering. Clues should lead to a branch or spatial connection, rather than reveal the entire solution in one visible box.
- Give each upgrade an acquisition sequence with its own mechanical and spatial idea. Owning the gate weapon is an access condition, not the complete challenge. Do not repeat one enclosure and staircase as the campaign's secret template.
- Use route choices, changes of elevation, alternate approaches and returns that reconnect to the level. Avoid making exploration a compulsory identical corridor walked in reverse.
- Preserve stable collectible IDs, reliable saves, safe recovery and ungated main progression. Existing coordinates and enclosure shapes may change when needed; update their owning registry and fixtures together.

## Sequential delivery

First preserve the in-progress Glacier implementation as a validated functional checkpoint. Then Sol designs a concrete replacement for Magma Foundry as the first correction, including the complete main route, both optional routes, encounter placement and exact machinery/collision layout. The design must explain what the player discovers, does and learns, and why its branches differ. Luna implements that specified design without inventing geometry. Review actual traversal, exploration and acquisition before committing the revised stage or expanding the pattern to other stages.

Retain the completed shared systems and boss work unless a concrete layout requirement needs a change. Do not implement the remaining old manifests merely to increase the delivered stage count. Highway and Glacier also require design review, and remaining stage plans must adopt the revised direction before implementation.

The first concrete replacement is the [Magma Foundry vertical slice](stages/02-magma-foundry-vertical.md). It descends from an outdoor roof into the foundry, crosses lava on carriers, times crushers over opposing belts, climbs back out on chained lifts and finishes on an outdoor bridge. Its secrets use no weapon-keyed doors: the Heart is found by backtracking into a cellar and earned with a dash jump; Arms is found in a ceiling chimney and earned with wall kicks. An earlier gated-branch replacement was rejected. Whole-stage baseline completion, both secrets and recovery checks pass. The user approved this direction: no weapon-keyed doors (weapon interactions wait for real environmental-puzzle mechanics), secrets found by exploration and earned with base-kit skill, mechanics taught safely before pressure, and lethal falls only into visible hazards. Apply it to the Highway and Glacier rework and to new stages.

The [level design guide](level-design-guide.md) turns this direction and the Highway playtest feedback into measurements, rules and a review checklist. Follow it for every stage.

## Secret placement notes for future stages (2026-10-05)

The user suggested two secret patterns for **future stages, not the Foundry**. They want to be surprised in play, so these notes are for implementers; stage pages record exact placements and the user does not review them in advance.

- **Hazards as routes.** Hazards can carry Nova to places the main route never uses. Hide some upgrades behind those routes. Rules are in the [hazards rework](gameplay/hazards-rework.md#hazards-as-routes-to-secrets-user-note-2026-10-05).
- **Pit-wall secrets.** Nova can wall-slide down the side of a shaft and wall-kick back up, so a shaft can hide an alcove or doorway below the camera's view. The camera keeps Nova's feet 176 px below the top of the 224 px screen, so only about 48 px below her is visible. Falling only kills below the map's bottom edge (`G.level.h * 16 + 16`, see `src/player.ts`) or on lava and spikes, so a shaft with a floor inside the map is safe however deep it is. Rules:
  - A shaft that hides a secret must still read correctly from the top. If its bottom is lethal, show that before Nova drops (visible lava or spikes, or the standard gap). If it is not lethal, its floor is dry and leads back. Never hide a secret above an unseen death.
  - Always give a way back: the wall Nova slid down must be kickable all the way up (no overhangs, spikes or gaps in the climb), or the alcove must connect to another exit.
  - Give a clue. The shaft walls should show something worth checking: a light, a different wall texture, a pickup trail or a sound leading down. The player has to choose to slide down, not find the alcove by accident on a forced drop.
  - The opening must be on the wall Nova is sliding on, or close enough to reach with a wall kick from it.
  - Add a positioned stage-check fixture for the slide down, the pickup and the climb back up, plus a recovery check for a missed kick.

## Weapon obstacles and upgrades (2026-10-05)

The user asked to remove weapon-coded doors entirely and to reconsider the armor and weapon upgrades. The [obstacles and upgrades rework](gameplay/obstacles-and-upgrades-rework.md) replaces gates and weapon-only controls with environmental materials (ice that Blaze melts, brambles, ropes Gale cuts, water jets Cryo freezes, and so on), proposes stronger Arms/Body/Helmet effects, and lists the runtime, tool and documentation changes still to make. Its decisions were settled on 2026-10-05; implementation has not started.

The [hazards rework](gameplay/hazards-rework.md) applies the same review to environmental hazards: the timed piston, steam and thorn were one damage box and could be walked through on invulnerability. It defines distinct hazards with push-out on hit, one signature hazard per master, and the code changes still to make.

## Highway Ruins redesign (2026-10-05)

The intro now follows the approved direction: a 28-row deck-and-underpass layout whose signature is the crumbling road slab (taught safe, forced, non-lethal, then over visible pits), with ride lifts, gantry debris and a charged-Buster cracked cache. It uses both secret patterns from the notes above: a pit-wall alcove in a pier beside an open deck joint, and a slab patch that drops into a hidden service room. Details are on the [stage page](stages/01-highway-ruins.md). Awaiting user playtest.

## Glacier Base redesign (2026-10-06)

Glacier now follows the approved direction. It is a descending 28-row stage that ends in a lair arena at the bottom of the map. Its signature is thin ice (the collapsing floor with a 40-tick shake), taught harmlessly at a pond, then at a cost of progress on a cave floor and a plant step, before it turns lethal over a bottomless lake chasm and over ridge spikes. Regrowing Icicles and ice floes complete the set. The Blaze gate is gone. The first replacement, an ice plug in a crevasse wall, was rejected in the user's playtest (2026-10-06): it was in plain sight and only asked for the weapon. The Heart now sits in a room hidden in the lake overhang: Nova wall-kicks up to a notch whose ice ceiling only a Blaze fireball's rising arc can melt. A harmless ice block on the snowfield introduces the material. Rule for later stages: a material secret must be hidden from the main route and/or need a non-obvious use of the weapon or real movement skill, never "see block, shoot block, walk in". The health tank grows out of the signature hazard: it lies in a tunnel off the grotto under the thin cave floor. Details are on the [stage page](stages/03-glacier-base.md). Awaiting user playtest; the ice theme art rework is still pending.
