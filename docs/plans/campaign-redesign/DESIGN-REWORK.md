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
