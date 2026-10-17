# Vanguard Base rework

**Status: R1–R6 implemented and verified (2026-10-14), uncommitted.**

R6 results: `npm run typecheck`, `npm run build` and `node tools/check-all.cjs` pass (**26/26**, including `check-base-art.cjs`, the hub's real-input reachability/negative sweep and the playable boot harness). The browser base smoke passes: full-map opacity outside the three windows, binary alpha, sky/far/mid budgets of 1/3/4 colors, real-key traversal/spire/room/menu/pause and explicit intro/master-clear and EX win/death routing fixtures; current fixture errors `[]`. The [asset package](../../../../assets/vanguard-base-v1/README.md#verification-and-limits) records the reachability/camera audit and native/3× evidence. Completion fixtures do not establish a manual combat playthrough or controller/audio feel. Local documentation links and inspector JavaScript syntax were checked.

**Hangar follow-up (2026-10-14):** the owner requested an improved window view. Native parked aircraft, maintenance gear and deeper bays replace the flat silhouettes; vertical registration now follows the windows, retaining horizontal parallax. [Matching before/after views](../../../references/base-hangar-before-after.png), [source/evidence and limits](../../../../assets/vanguard-base-hangar-v2/README.md). Five relevant check suites and the browser base smoke pass, including real-pixel registration during climbs. The original R6 full-suite results remain recorded above.

**Owner decision (2026-10-14): A — Hunter Command approved for integration**, chosen from [the comparison](../../../references/base-palette-candidates.png). Production contains only A; the inspector retains B/C as isolated review overrides. Native source, prompts, recovery and captures are preserved in [the asset package](../../../../assets/vanguard-base-v1/README.md). Final production art is awaiting owner review, separate from the approved palette.

R4/R5 implementation adjustments: pad monitors are 48 px wide, because the specified 52 px bezels overlapped at 48 px centres. They now use a 48×38 bezel around the shared 42×32 selection mugshot, bottom-aligned with the support. Door name plaques expand to fit the bitmap font; the 32×48 door apertures and interaction zones remain fixed. Spire insignia and grip rails paint over the solid terrain after rear-wall compositing. Music changes already present in the working tree (`base`) were preserved.

The remaining tables describe the design specification; live contracts are in the linked architecture pages.

Implementation notes for R1–R3, measured on the runtime: the spire's take-offs are at x664 (west) and x744 (east), 14 px short of the faces in the table (see [lessons](../../../lessons-learned/README.md)); the bottom teleport row sits at y177 instead of y178 so its brackets stay on screen; the negative route check bounds feet at 282 (the lower ceiling at y256), not 300, and its sweep starts at x24 because x16 overlaps the outer wall; `STAGES` and `StageSlot.ret` are removed and `MENU_STAGES` replaces them. Owner feedback on the graybox [Vanguard Base hub](vanguard-base-hub.md) asked for four changes. The tables retain the phased design specification; see [campaign architecture](../../../architecture/campaign.md#vanguard-base) for live behavior. This rework supersedes the hub plan's [layout](vanguard-base-hub.md#layout), its Simulator console and grid, and phase 5 art for the `base` theme. The hub plan's other rules (EX levers, gauntlet, achievements, save v3, Nurse sequence, routing) stay as they are.

| # | Owner request (2026-10-14) | This plan |
| --- | --- | --- |
| 1 | The base reuses the previous stage's theme and does not feel like a headquarters. Its doors lead to rooms or buildings you cannot see. | A new interior `base` theme, with three candidate palettes for the owner to [choose from](#r4-base-tileset-candidates-owner-choice). Every air cell gets a back wall, and doors are bulkheads set into that wall. |
| 2 | Replace the teleport menu with an MMX4 / MMZ2-style screen: portraits along the top and the bottom, drawn over the stage like a HUD as in *Mega Man Zero*, with no holo map or enlarged Giga in the centre | [Teleport menu](#r3-teleport-menu-mmz-style-overlay): four portraits at the top and four at the bottom framing the live Trans Server room, with a small name plate |
| 3 | Pick rematches in a room with the Nurse's door and eight teleporters, not in a menu | [Simulator Bay](#r2-simulator-bay): a walkable room with the Nurse's door and eight pads, one per master |
| 4 | The hub is too plain. Use two floors with a climbable wall in the centre | [Two-floor concourse](#r1-two-floor-layout-and-camera) around a two-storey atrium with a central climbable spire |

Reference images (generated from the tables on this page):

- [Hub layout](../../../references/base-rework-hub-layout.png): the whole 150×28 map, one marker per interactable.
- [Teleport menu wireframe](../../../references/base-rework-teleport-menu.png): the 256×224 overlay at 3×.
- [Atrium holo map](../../../references/base-rework-holo-map.png): the map mask and the eight markers at 4×, for the atrium wall in R4.

## Problems in the current graybox

Observed in the working tree, 2026-10-14:

- `LEVEL_DATA.hub` uses `theme: 'fortress'`, which brings the Zenith orbital sky, city skyline and bastions. The concourse reads as a rooftop outside the enemy citadel.
- The level canvas paints only solid tiles. Every air cell shows the outdoor parallax, so the 20×52 door rectangles stand alone in front of a skyline, with no building around them.
- The whole base is one flat floor (row 11) with no vertical play.
- **Bug:** trophy pedestals 6–14 sit inside the raised gallery block. `hubPedestalX(i)` puts the floor pedestals at `1728 + i*44`, but the solid tier starts at x1984, so their floor (y176) is inside the block and Giga cannot reach them. `check-hub.cjs` only walks to pedestal 0. The new gallery geometry below fixes this.

## Delivery order

Each phase is one reviewable change. Phases R1 to R3 work with the graybox art, so they can land before the owner chooses a palette.

| Phase | Scope | Depends on | Owner gate |
| --- | --- | --- | --- |
| R1 | Two-floor map, per-room floors, vertical camera, moved doors, residents and spawns | — | — |
| R2 | Simulator Bay: Nurse moved in, eight pads, gauntlet board; the Simulator grid is removed | R1 | — |
| R3 | Teleport menu overlay replacing the 3×3 grid | — (independent of R1/R2) | — |
| R4 | `base` theme code with three switchable palettes, inspector views, candidate captures | R1, R2 | **Owner picks one palette** |
| R5 | Production art on the chosen palette: back walls, bulkhead doors, props, spire grips, hangar windows; menu reskin | R4 choice | Owner approves captures |
| R6 | Checks and documentation sweep | R1–R5 | — |

**General rules for the implementer.** Read `AGENTS.md` first. Sources are `src/*.ts` (never `js/`), classic scripts with no `import`/`export`, and class fields declared with `declare`. After every phase run `npm run typecheck`, `npm run build`, then `node tools/check-hub.cjs`, `node tools/check-presentation.cjs` and `node tools/check-campaign.cjs`. Run checks only after the build has finished ([lesson](../../../lessons-learned/README.md)). A new `<script>` tag gets `?v=0` so the build stamps it. Coordinates on this page are world pixels unless they say tiles; one tile is 16 px.

---

## R1. Two-floor layout and camera

### Map

The map is **150 × 28 tiles**. Rows 0–13 are the upper band (one screen tall, feet at y176) and rows 14–27 the lower band (feet at y400). Build it from a rectangle table with the existing `authoredGrid()` and `stampRects()` helpers from `src/levels.ts`, applied in order. `hub-map.js` loads after `levels.js`, so both are available. This replaces `hubChunkRows()`.

```ts
const HUB_RECTS: TileRect[] = [
  [0, 0, 150, 28, '#'],    // solid mass
  [1, 2, 87, 9, '.'],      // Command Deck (upper concourse), rows 2-10, floor row 11
  [1, 16, 87, 9, '.'],     // Operations Deck (lower concourse), rows 16-24, floor row 25
  [32, 2, 24, 23, '.'],    // Atrium, cols 32-55, rows 2-24
  [32, 11, 8, 2, '#'],     // west deck (upper floor inside the atrium)
  [48, 11, 8, 2, '#'],     // east deck
  [43, 11, 2, 11, '#'],    // the Spire: cols 43-44, rows 11-21; rows 22-24 under it are a 48 px arch
  [90, 16, 16, 9, '.'],    // Trans Server, lower band
  [108, 16, 40, 9, '.'],   // Simulator Bay, lower band
  [90, 2, 52, 9, '.'],     // Trophy Gallery, upper band
  [118, 9, 24, 2, '#'],    // gallery raised tier (top y144, a 32 px step)
];
```

The chunk is `authoredGrid(150, 28)` stamped with `HUB_RECTS` and joined into row strings. Set `HUB_TILES_W = 150`. The [layout image](../../../references/base-rework-hub-layout.png) is rendered from this exact table.

Geometry this creates, and why:

- **Wings.** The upper wings (rows 2–10) and lower wings (rows 16–24) both have 144 px of headroom. Outside the atrium the slab between them is rows 11–15 (80 px).
- **Atrium (x512–896).** Open from row 2 down to the lower floor. The west deck (x512–640) and east deck (x768–896) continue the upper floor at y176 and are 32 px thick.
- **Spire (x688–720).** Solid from y176 to y352. Its top is a standing spot level with both decks. **Gaps:** x640–688 and x720–768 (48 px each). A walking jump covers about 62 px, so the spire top connects to both decks, and the gaps are the way back down: a safe 224 px drop onto the lower floor.
- **Arch.** Rows 22–24 under the spire are open (48 px tall, 32 px wide), so the lower floor stays continuous. The spire's bottom edge is 48 px above the floor, so a 28 px jump beside it already touches its face.
- **The climb.** The only way from the lower to the upper floor is to wall-kick up a spire face, 224 px (5–6 kicks; a kick gains about 50 px). This is the owner's "central climbable wall". Both faces work.
- **Sealed elsewhere.** No other face is reachable from the lower floor. The deck undersides are 192 px up, and the west slab's face under the west deck (x512, y208–256) is 144 px up and leads only to a ceiling.

### Rooms, doors, spawns and points

`HubRoom` gains `y0`, `y1` and `floorY`. `HubDoor` and every resident gain `floorY`. `HUB_SPAWNS` becomes `Record<HubSpawn, { x: number; floorY: number }>`. Replace the tables in `src/hub-map.ts` with these values:

| Room | x0–x1 | y0–y1 | floorY |
| --- | --- | --- | --- |
| `concourse` | 0–1408 | 0–448 | per floor (176 upper, 400 lower) |
| `trans` | 1440–1696 | 224–448 | 400 |
| `sim` | 1728–2368 | 224–448 | 400 |
| `trophy` | 1440–2272 | 0–224 | 176 |

For the concourse, `floorY` is not used: points, doors and residents carry their own floor.

| Element | Frame / centre x | Zone [x0, x1) | floorY | Notes |
| --- | --- | --- | --- | --- |
| Surface Lift | pad 32–96 | 32–96 | 400 | spawn `lift` x64 |
| Mechanic | 152 | 132–172 | 400 | crates at 112–144 |
| Door `c-trans` → `t-out` | frame 256 | 248–280 | 400 | front 296 |
| Soldier A | 360 | 340–380 | 400 | |
| Soldier B | 960 | 940–980 | 400 | |
| Door `c-sim` → `s-out` | frame 1088 | 1080–1112 | 400 | front 1128 |
| Child | 1200 | 1180–1220 | 400 | |
| Engineer | 120 | 100–140 | 176 | at a terminal |
| Door `c-trophy` → `g-out` | frame 256 | 248–280 | 176 | front 296 (directly above the Trans door) |
| Guard | 1176 | 1156–1196 | 176 | |
| Zenith Gate | frame 1256–1336 (80 wide, top y80) | 1240–1352 | 176 | spawn `gate` x1296 |
| Door `t-out` → `c-trans` | frame 1456 | 1448–1480 | 400 | front 1496 |
| Trans pad | 1552–1616 | — | 400 | spawn `trans` x1584 |
| Operator | 1664 | 1644–1684 | 400 | console 1640–1688 |
| Door `g-out` → `c-trophy` | frame 1456 | 1448–1480 | 176 | front 1496 |
| Door `s-out` → `c-sim` | frame 1744 | 1736–1768 | 400 | front 1784; spawn `sim` x1784 |
| Nurse's door, pads, board | see [R2](#r2-simulator-bay) | | 400 | |

A door's `front` is where Giga appears when she comes through its *pair*. For example, using `t-out` places her at `c-trans.front` (x296) on floor 400. `placeGiga(x, floorY)` sets `P.y = floorY - P.h`.

**Trophy pedestals** (fixes the bug above). Floor tier: `x = 1520 + i*24` for i = 0–14, floorY 176. Raised tier: `x = 1928 + (i-15)*24` for i = 15–28, floorY 144. Zones stay ±10 px. The tier's west face is at x1888, and the last floor pedestal (x1856) clears it. Keep `HUB_PEDESTAL_COUNT = 29`.

### Code changes

- `src/types/hub.d.ts`: add `y0`, `y1` and `floorY` to `HubRoom`; add `floorY` to `HubDoor`. `HubSpawn` stays `'trans' | 'sim-door' | 'lift' | 'gate'` until R2 renames it.
- `src/hub-map.ts`: `HUB_FLOOR_Y` is replaced by two constants, `HUB_UPPER_Y = 176` and `HUB_LOWER_Y = 400`. Every former use takes the floor from its record. `HUB_RESIDENTS` entries gain `floorY`.
- `src/hub.ts`:
  - `hubRoomAt(x, feet)` returns the room with `x0 ≤ x < x1` and `y0 < feet ≤ y1`, falling back to `HUB_ROOMS[0]`.
  - `hubActor(x, floorY, look)` stands its figure on `floorY`. `drawW(..., cx(a), floorY, ...)` uses the actor's own floor.
  - `startHub()` builds Giga with `new Player(spawn.x, spawn.floorY)`. The constructor takes her centre x and feet y. Then it calls `hubCamera(true)` before setting `P.beamY = G.camy - 40`.
  - `placeGiga(x, floorY)` and `useHubDoor()` pass the paired door's floor.
- **Camera** in `src/hub.ts`, replacing `hubCamera()`:

```ts
// Rooms clamp the camera horizontally; the concourse also follows Giga vertically inside the atrium.
function hubCamera(snap = false): void {
  const P = G.player, feet = P.y + P.h, room = hubRoomAt(cx(P), feet);
  G.camx = Math.round(clamp(cx(P) - W / 2, room.x0, room.x1 - W));
  let ty = room.y0;
  if (room.id === 'concourse') ty = cx(P) >= 512 && cx(P) < 896 ? clamp(feet - 176, 0, 224) : (feet <= 288 ? 0 : 224);
  G.camy = Math.round(snap ? ty : approach(G.camy, ty, 4));
}
```

  The wings keep a fixed view per floor. In the atrium the camera follows Giga's feet and is clamped to both floor views, so walking from the atrium into a wing never jumps, and the 4 px/tick approach hides the switch when Giga lands. Use `snap` on entry, after fades and in `placeGiga()`.
- `src/hub-art.ts` (graybox until R5): `drawHubDoor(x, floorY, label)` draws relative to `floorY` (frame top `floorY - 52`). Move the Lift, crates, terminal, Trans monitors (y `floorY - 92`), pad, console and Zenith Gate to the new x values in the table. The Simulator console art goes away in R2. Add a graybox `COMMAND DECK ▲` label at (704, 300), on the back wall above the arch, so new players know the upper floor exists.
- `tools/check-hub.cjs`:
  - `walkTo` is unchanged.
  - Add `climbSpire(game, side)`, which uses real input. Walk to x = 678 (west face) or 730 (east face). Hold the direction toward the face and press jump. Then, while airborne, press jump on any tick where `G.player.wallDir` points at the face and `G.player.vy > -1`, releasing it between presses. Continue until feet ≤ 176 over the spire top (centre in 688–720) and `onGround`. Tune the kick timing against the runtime; do not estimate it ([lesson](../../../lessons-learned/README.md): "Steering windows ... are measured with real input").
  - Add `hopToDeck(game, dir)`: from the spire top, hold `dir` with a held jump until `onGround` with feet 176 on a deck.
  - Update every door walk to the new x values. Upper-floor targets (Trophy door, Zenith Gate, engineer, guard) are reached by climbing first.
- **New R1 assertions** in `check-hub.cjs`:
  1. Starting at `lift`, walk east along the lower floor through the arch to x1300 without leaving the floor. This proves the arch keeps the floor continuous.
  2. `climbSpire('west')` and `climbSpire('east')` both succeed, and each hop reaches its deck.
  3. Walking off a deck into a gap lands on feet 400 with HP unchanged.
  4. **Negative:** from every lower-floor x in 16–1392 (step 16, except 640–768), a held jump and a dash jump held left, right or neutral, plus kicks at any face touched, never brings feet above y300. Only the spire climb reaches the upper floor.
  5. Camera: in a wing, `G.camy` is 0 on the upper floor and 224 on the lower. Crossing from the atrium into a wing never changes `G.camy` by more than 4 in one tick.
  6. Every door pair round-trips: use the door, then use its pair, and Giga is back on the original floor at the original `front`.
  7. Every pedestal zone is reachable: walk to each pedestal's x on its floor, press `up` and get a `GALLERY` dialog.
  8. Every resident talks.

---

## R2. Simulator Bay

The Combat Simulator becomes a walkable **Simulator Bay** (room `sim`, x1728–2368, floor 400) holding the Nurse and her door, eight teleport pads and a gauntlet board. The concourse no longer has a Nurse. The hub plan's rule that healing is offered right where rematches begin and end still holds: the Nurse stands by the bay's entrance, between the door and the first pad.

### Layout (world px, floor 400)

| Element | x | Zone [x0, x1) | Art (graybox until R5) |
| --- | --- | --- | --- |
| Door `s-out` | frame 1744 | 1736–1768 | standard door, label `CONCOURSE` |
| Nurse's door | frame 1824 | 1816–1848 | standard door, **no label**, identical to the others |
| Nurse (home) | 1880 | 1864–1896 | walks to x1832 (`HUB_NURSE_DOOR`) |
| Pads 0–3: fire, ice, elec, wind | centres 1928, 1976, 2024, 2072 | centre ±14 | pad 32×8 on the floor; monitor 52×52, top y300 |
| Gauntlet board | 2096–2160 | 2104–2152 | monitor 64×56, top y296 |
| Pads 4–7: earth, water, nature, gravity | centres 2184, 2232, 2280, 2328 | centre ±14 | as above |

Pad order matches the teleport menu (top row, then bottom row) and the `MASTER_KEYS` stage order.

### Pads

- **Data.** Add `const HUB_PADS = ['fire','ice','elec','wind','earth','water','nature','gravity'].map((stage, i) => ({ stage, x: [1928,1976,2024,2072,2184,2232,2280,2328][i] }))` in `src/hub-map.ts`, plus one `HubPoint` per pad: `{ id: 'pad-' + stage, room: 'sim', kind: 'pad', x0: x - 14, x1: x + 14, floorY: 400, ref: stage }`. Add `'pad' | 'board'` to `HubPointKind`, and remove `'sim'`.
- **Monitor display** (drawn by one `hubPadsActor()` entity, after the room scenery):
  - The master's clear field is not set: a dark screen with `NO DATA` centred in the monitor (`#3a4060`), and the pad drawn dark.
  - Cleared: the boss bust drawn with the shared [`drawBossBust()`](#shared-bust-helper) into the monitor's 48×48 inner rect, the pad emitter lit, and the master's short name (see [menu data](#data)) as a `hubLabel` 8 px above the monitor.
  - EX won (`G.progress.rematches` includes the key): a gold `EX` plaque bolted across the monitor support, just below the bezel (`hubExPlaque()`).
  - Beaten in the current gauntlet run: the mugshot is dimmed with alternating dark scanlines and a 15×12 outlined green check is centred on it (`hubCheck()`).
  - Implemented with a 48×38 bezel at y314; the short name sits at y304, 3 px above the bezel.
- **Using a pad** (`up` inside its zone):
  1. Not cleared: dialog `SYSTEM`: `NO COMBAT DATA.`, then `CLEAR <LEVEL NAME> FIRST.`
  2. Cleared but `!canLaunchStage(stage)`: dialog `SYSTEM`: `MISSION UNAVAILABLE.`
  3. Otherwise a YES/NO choice: `EX REMATCH: <BOSS NAME>?`, defaulting to NO. YES starts the beam-out: set `P.state = 'warpout'`, `P.stT = 0`, `P.beamY = P.y + P.h`, `SFX('warpout')`, and `HB.launch = { t: 48, then: () => goStageIntro(stage, true) }`. The boss reveal and `startRematch()` follow unchanged.
- **Generalized choice.** Replace `HubState.choice: boolean` / `choiceSel` with `choice: { prompt: string; yes: () => void; sel: number } | null`. The Surface Lift becomes `{ prompt: 'RETURN TO HIGHWAY RUINS?', yes: () => goStageIntro('intro'), sel: 1 }`. `drawHubChoice()` sizes its panel to `max(176, textWidth(prompt) + 16)`, centred on x128.
- **Launch tick.** In `updateHub()`, before the dialog branch: `if (HB.launch) { P.update(); if (--HB.launch.t <= 0) HB.launch.then(); return; }`. Add `launch` to `HubState`, null on entry.

### Gauntlet board

A monitor showing three centred `hubLabel` lines at y308, y320 and y332, with x centred on 2128:

- **No active run:** `GAUNTLET`, `--`, then `EX WINS n/8`.
- **Active run:** `GAUNTLET`, `n/8`, then `HEALS h`.

Using it (kind `board`) opens dialog `SYSTEM`: `DEFEAT ALL 8 EX MASTERS ON ONE LIFE.`, then `EVERY HEAL IS COUNTED.` This is the only system text that describes the gauntlet. Residents still never hint.

### Spawns and rematch exits

- `HubSpawn` becomes `'trans' | 'sim' | 'lift' | 'gate'`, with `sim` at x1784 / 400 (inside the bay entrance). Rename every `'sim-door'` in `src/`, `tools/check-hub.cjs` and the docs.
- `HubEntry` gains `pad?: string` (a stage id). With `pad`, Giga is placed on that pad's x and beams in (`state = 'warp'`). The rule becomes `P.state = entry.pad || (spawn === 'trans' && entry.refill) ? 'warp' : 'normal'`.
- In `src/hub-rematch.ts`, all three exits return to the pad Giga left from:
  - `finishRematch()` → `startHub('sim', { hp, pad: r.stage })`
  - `endRematchDeath()` → `startHub('sim', { refill: true, pad: stage })`
  - `exitRematch()` → `startHub('sim', { hp, pad: stage })`

  Read `stage` from `G.rematch` before clearing it.

### Removals

- `src/game.ts`: remove `goSelect('sim')`, `G.selectMode` and every `sim` branch in `updateSelect()` / `drawPortrait()` / `drawSelect()` (`CLEAR IT FIRST`, the `EX`/`RUN` stamps, the `COMBAT SIMULATOR` title). `leaveSelect()` always returns to `startHub('trans', { hp })`. Remove `selectMode` from `src/types/model.d.ts`.
- `src/hub-rematch.ts`: delete `gauntletLine()` if nothing else uses it; the board builds its own lines.
- `src/hub.ts`: delete the `'sim'` point handling. The Nurse's home and door constants move to the bay values.
- `tools/check-presentation.cjs` line 12 (the Simulator grid assertion) is deleted. Its replacement is in `check-hub.cjs`.

### R2 checks (`tools/check-hub.cjs`)

1. Enter the bay through `c-sim` with real input. The Nurse sequence (talk, she walks in, follow, heal) still restores HP and energy, leaves tanks unchanged and counts one gauntlet heal. The full-health branch says `YOU LOOK FINE TO ME.`
2. Fresh save with only `mantis` cleared: pad `fire` offers the choice and pad `ice` says `NO COMBAT DATA.` NO and `ui_back` close the choice with Giga still in the bay.
3. YES on `fire` plays the beam-out, then reaches `stageintro` with `G.stageRematch === true`, then a `play` session with `G.rematch.stage === 'fire'` and HP carried in.
4. `finishRematch()`, a rematch death and a pause exit each return to `G.state === 'hub'` with Giga's centre at the fire pad's x after the beam-in, plus the HP rule each exit already has.
5. The board's lines follow `G.gauntlet` (no run, then 3/8 with 1 heal).
6. Keep the existing EX lever, gauntlet tier and clear-isolation checks, rewritten for `startHub('sim', ...)`.

---

## R3. Teleport menu (MMZ-style overlay)

The Trans Server operator still opens `G.state = 'select'` with `G.selectMenu = 'grid'`, but the grid is no longer a separate screen. It is drawn **as a HUD over the live base**, as in *Mega Man Zero*: the Trans Server room stays visible in the middle of the screen, with Giga standing at the console, and the eight portraits frame it, four along the top and four along the bottom. There is no holo map, no enlarged Giga and no stage preview window (owner, 2026-10-14). See the [wireframe](../../../references/base-rework-teleport-menu.png).

Put the drawing in a new **`src/teleport-menu.ts`**, loaded after `hub.js` and before `game.js` (`<script src="js/teleport-menu.js?v=0">`). `src/game.ts` keeps `updateSelect()` and calls `drawTeleportMenu()` from `drawSelect()`.

### World behind the menu

- `goSelect()` does not touch `G.level`, `G.player`, `G.ents`, `G.camx` or `G.camy`, so the hub scene is still loaded. `drawSelect()` starts with `drawWorld()` whenever `G.level.id === 'hub'`, then draws the menu on top. It does not call `drawHUD()`: the menu replaces the HUD while it is open.
- The world is frozen, since nothing updates it in `'select'`, but residents keep their idle frames because `hubFigure()` animates from `G.t`, which `tick()` still advances.
- The fortress submenu (`selectMenu === 'fortress'`, opened from the Zenith Gate) also draws the world first, then its list in a `panel(24, 40, 208, 144)`. Its starfield goes away. Its logic is unchanged.
- `drawSelect()` keeps the old starfield only as a fallback when `G.level` is not the hub; no current route reaches it.

### Data

```ts
// Menu order: top row, then bottom row. Same order as the Simulator Bay pads.
const MENU_STAGES = ['fire', 'ice', 'elec', 'wind', 'earth', 'water', 'nature', 'gravity'];
const MENU_SHORT: Record<string, string> = { fire: 'FOUNDRY', ice: 'GLACIER', elec: 'REACTOR', wind: 'TURBINE',
  earth: 'QUARRY', water: 'AQUEDUCT', nature: 'BIOFORGE', gravity: 'ORBIT' };
```

`STAGES` in `src/game.ts` becomes these eight entries (no `null` centre, no `ret`). `StageSlot` loses `ret`. The Simulator Bay reads `MENU_SHORT` too.

### Input (`updateSelect()`, grid branch)

- `G.selCur` is 0–7: 0–3 is the top row, 4–7 the bottom. On entry, clamp it into 0–7.
- `ui_left` / `ui_right` wrap within the row: `col = (col + 3) % 4` / `(col + 1) % 4`. `ui_up` / `ui_down` toggle the row (`row ^= 1`). Every change plays `SFX('move')` and clears the message.
- `ui_back` → `leaveSelect()`. Confirm (`ui_ok` or `shoot`, after `G.st > 15`) keeps today's checks and messages (`CLEAR INTRO FIRST`, `MISSION UNAVAILABLE`), then `goStageIntro(id)`.

### Screen layout (256×224)

In the Trans Server the camera is at (1440, 224). The floor tread is at screen y176, and Giga at the console stands at screen x≈224, y150–176. The rows are placed so that the floor line and every actor stay visible between them.

| Region | Rect (x, y, w, h) | Content |
| --- | --- | --- |
| Top portraits | x `4 + c*63`, y 2, 60×46, c = 0–3 | slots 0–3 |
| Bottom portraits | x `4 + c*63`, y 178, 60×46 | slots 4–7 |
| World | y 48–178 | the hub scene, untouched |
| Info plate | `panel(64, 52, 128, 24)` | line 1 at y56: boss name, white, centred on x128; line 2 at y66: `MENU_SHORT[stage]` + ` / CLEAR` when cleared, or the yellow `G.selectMessage` |

The plate sits on the back wall just above the room's row of stage monitors (screen y84–96), not over any actor. In the captures, check that it never covers Giga, the operator or the pad. If R1's graybox positions change, keep the plate between y48 and y100. With `panel()` the plate is opaque, as the dialog box is; no alpha.

**Slide-in.** On entry (`G.st` 0–10), the top row is drawn `(10 - G.st) * 5` px higher and the bottom row as many px lower, so the rows slide in from the screen edges. The plate appears at `G.st >= 10`. Confirm is already gated at `G.st > 15`.

**Portrait** (`drawMenuPortrait(i)`):

1. Frame: a 1 px outline in `menuRamp.k`, then a bevel (top/left `menuRamp.l`, bottom/right `menuRamp.d`).
2. Inner rect (x+2, y+2, 56×42), filled opaque: the stage's backdrop crop, i.e. `skyC`, `farC` and `midC` of `buildTheme(BOSS_DISPLAY[boss].theme)` drawn in that order at source `(sx, sy)`. Defaults are `sx = (i * 61) % 456` and `sy = Math.round((h - 42) * 0.55)` per canvas height `h`. Put them in a `MENU_VIEW` table so a crop that shows only empty sky can be tuned per stage after the capture review.
3. Bust: `drawBossBust(boss, x + 30, y + 2, 56, 42, flip)`. Columns 0–1 face right, toward the centre, and columns 2–3 face left. Today's grid passes `flip = true`; check in the capture which value faces right.
4. Cleared: draw the bust with today's tint `#5a5a70` and a `CLEAR` stamp, white text on a `menuRamp.k` plate at the inner rect's bottom.
5. Selected: four L brackets, arm 10 px, 2 px thick, at the frame corners, in the UI cue colour `#d8f060`. They pulse 1 px outward on `(G.st >> 3) & 1`. Add this colour to the art direction's documented cue colours in R6.

**Theme building cost.** `buildTheme()` is lazy and some themes are slow to build (Sky Turbine). Never build more than one theme per tick: keep a `menuThemesReady` set and draw a plain `menuRamp.b` fill in a portrait whose theme is not built yet. Each tick, `updateSelect()` builds the next missing theme in menu order, starting with the selected one. Measure the first-open frame time in the browser and report it.

### Shared bust helper

The earlier monitor implementation used `drawBossBust()` from `teleport-menu.ts` to crop `bossSprite()` by its `portraitY` offset. The current Simulator Bay instead uses the shared 56×42 selection mugshots, fitted to a 42×32 screen aperture; `drawMenuPortrait()` still draws the larger Trans Server menu cards.

### Menu ramps

R3 defines the placeholder `menuRamp` in `teleport-menu.ts`, in the same `{k, d, b, m, l, h, s}` key style as `STORM_PLATE`, using [candidate A](#candidate-a-hunter-command-recommended)'s `trim` values for the frames. R5 points it at the chosen `base` ramp.

### R3 checks (`tools/check-presentation.cjs`, replacing lines 9–11)

1. `goSelect()` with `selCur = 0`: `ui_left` → 3, `ui_right` → 0, `ui_down` → 4, `ui_up` → 0, and `ui_left` from 4 → 7.
2. Opening the menu from the operator with real input leaves `G.level.id === 'hub'`, `G.camx`/`G.camy` and Giga's position unchanged. `ui_back` returns to `G.state === 'hub'` with Giga on the Trans pad.
3. Confirming slot 0 with `progress.intro` set reaches `stageintro` for `fire`. With `progress.intro` false, the message is `CLEAR INTRO FIRST`.
4. `drawSelect()` runs for every `selCur` 0–7, for the fortress submenu, and for a fresh, partial and complete save without throwing (the harness draws to its canvas stub), and it calls `drawWorld()` while the hub is loaded (spy on it in an isolated context).
5. After 8 `updateSelect()` ticks, all eight themes are built, and no tick built more than one.

Browser: capture the open menu at 1× for each selected slot and during the slide-in (add a menu entry to `tools/presentation-visuals.html`, or capture it from the game page), and review it at 3×. Busts must face the centre, no portrait crop may be empty sky, and Giga, the operator and the floor line must stay visible between the rows.

---

## R4. Base tileset candidates (owner choice)

### What the theme must do

- **Interior everywhere.** `paintBaseBackWalls(g, L)` paints a rear canvas over the whole map and composites it with `destination-over`, as `paintWorksBackWalls()` does in [works-art.ts](../../../../src/works-art.ts). Every air cell shows wall, so no sky, skyline or orbit can show.
- **Exception: hangar windows**, which are rects left transparent in the rear canvas so that the theme's far/mid layers show through. That is the only outside view.
- `loadLevel()` calls it with `if (id === 'hub') paintBaseBackWalls(g, L);` next to the other finishing calls.
- **Theme registration.** A new file **`src/base-art.ts`** registers `THEMES.base = { sky, spike, spikeArt, terrain: { wall: baseWall, top: baseTop, alt: baseWall }, far, mid }`. It loads after `hub-map.js` (`<script src="js/base-art.js?v=0">`), and `LEVEL_DATA.hub.theme` becomes `'base'`. The hub has no spikes; `spike` only has to satisfy `ThemeDef`.
- **One palette switch.** All drawing reads ramps through `BASE = BASE_PALETTES[BASE_PALETTE_ID]`. The three candidates differ only in ramp values, so each costs a constant change and a rebuild. R5 deletes the two that were not chosen.

### Ramps (keys dark to light: `k d b m l h s`)

| Ramp | Used for | Layer |
| --- | --- | --- |
| `wall` | back-wall panels, soffits, wainscot | interior back wall: darker and cooler than terrain |
| `trim` | terrain bulkheads, door frames, pilasters, monitor bezels | terrain and rear machinery |
| `deck` | walkable floor tops and deck plating | terrain tops: the lightest lit edge in the scene |
| `screen` | monitors, pad emitters, holo map, spire grip lamps | emissive, small areas only |
| `lamp` (`d m l s`) | ceiling strip lights | emissive, small |
| `accent` (`k d m l h`) | Vanguard insignia, door status plates, banners | sparse |
| `cargo` (`k d m l h`) | crates and cases | rear props |

The `▲` prompt, hazard-stripe and danger meanings stay reserved, so no candidate uses yellow or orange glow ([art direction](../../../architecture/art-direction.md#validation-checklist): *Material semantics*).

#### Candidate A: Hunter Command (recommended)

Royal-blue enamel walls, white-edged steel bulkheads and slate deck plates, with cyan monitors and a red Vanguard insignia. It is a clean military headquarters in the MMX4 base mood. It differs from Core Works (dark, desaturated navy steel with teal screens) in value and saturation, so the friendly base cannot be mistaken for the enemy factory. Giga's teal armour reads clearly on the blue.

```ts
wall:   { k: '#0a1024', d: '#121c3c', b: '#1a2a56', m: '#22386c', l: '#2e4a86', h: '#3e5e9e', s: '#5a7cbc' },
trim:   { k: '#0c0e16', d: '#262c3e', b: '#3a4258', m: '#525c76', l: '#727e9a', h: '#a4b0c8', s: '#e8f0fa' },
deck:   { k: '#0a0c14', d: '#1c2232', b: '#2a3246', m: '#3a4660', l: '#56668a', h: '#8698b8', s: '#d4e0f0' },
screen: { k: '#04161c', d: '#0a3440', b: '#12586a', m: '#1e8aa0', l: '#40c0d4', h: '#90ecf4', s: '#e0fcff' },
lamp:   { d: '#4a4630', m: '#b8b08a', l: '#e8e2c4', s: '#fffcf0' },
accent: { k: '#2a0a12', d: '#6a1622', m: '#b02c38', l: '#e05a5a', h: '#f8a8a0' },
cargo:  { k: '#141410', d: '#2e3026', m: '#4a4e3a', l: '#6e7456', h: '#a0a680' },
```

#### Candidate B: Resistance Bunker

Warm grey concrete walls, olive-drab bulkheads, exposed copper pipe runs (as `accent`) and green-teal monitors. It is a scrappier underground hideout in the MMZ2 mood. Risk: Giga's green-teal is closer to the olive trim, so check her readability against door frames.

```ts
wall:   { k: '#100e10', d: '#1c1a1a', b: '#282624', m: '#34322e', l: '#44403a', h: '#56524a', s: '#6e685c' },
trim:   { k: '#0e120a', d: '#222c18', b: '#334224', m: '#465a32', l: '#5e7444', h: '#86a066', s: '#d0dcb0' },
deck:   { k: '#121212', d: '#2a2826', b: '#3c3a36', m: '#504c46', l: '#6c665c', h: '#948c7c', s: '#d8d0bc' },
screen: { k: '#041a14', d: '#0a3a2c', b: '#126044', m: '#1e9060', l: '#48c888', h: '#a0f0c0', s: '#e8fff0' },
lamp:   { d: '#4a4630', m: '#b8b08a', l: '#e8e2c4', s: '#fffcf0' },
accent: { k: '#2a140c', d: '#5a2c16', m: '#9a5228', l: '#d08a4c', h: '#f4c08a' },
cargo:  { k: '#16120c', d: '#3a2e1c', m: '#5e4a2a', l: '#86703e', h: '#b8a060' },
```

#### Candidate C: Hangar Ops

Gunmetal walls, maroon bulkhead paint with white stencil plates, bare steel deck and ice-blue screens. It is a carrier hangar turned into a base; the hangar windows carry the most weight here.

```ts
wall:   { k: '#0c0e10', d: '#181c20', b: '#22282e', m: '#2e363e', l: '#3c4650', h: '#4e5a66', s: '#687684' },
trim:   { k: '#14080a', d: '#3a1418', b: '#562026', m: '#722c32', l: '#943e42', h: '#c06660', s: '#f0c8c0' },
deck:   { k: '#0c0e12', d: '#22282e', b: '#323a42', m: '#46505a', l: '#626e7a', h: '#8e9aa6', s: '#dce4ec' },
screen: { k: '#06121e', d: '#0c2a44', b: '#14466e', m: '#206ca0', l: '#4c9ad0', h: '#9ccaf0', s: '#e8f6ff' },
lamp:   { d: '#4a4630', m: '#b8b08a', l: '#e8e2c4', s: '#fffcf0' },
accent: { k: '#5a6068', d: '#8a9098', m: '#c8ccd0', l: '#e4e6e8', h: '#f4f6f8' },
cargo:  { k: '#0e120a', d: '#222c18', b: '#334224', m: '#465a32', l: '#5e7444', h: '#86a066' },
```

### Terrain functions (per pixel, as in `stormWall` / `stormTop`)

- **`baseWall(X, Y, depth)`** draws bulkhead plates on a 32 px course from `trim`:
  - Course seams: `Y & 31` is 0 → `k`, 1 → `h`, 30 → `d`, 31 → `k`.
  - Plates: vertical seams every 32 px offset by 16 on odd courses (`(X + ((Y >> 5) & 1) * 16) & 31`), where 0 → `k` and 1 → `l`.
  - Each plate is `b`, with a 2×2 rivet (`h`/`l`/`k`) 3 px inside every corner.
  - At `depth >= 3` everything shifts one shade darker, so deep mass recedes.
- **`baseTop(X, _Y, ly)`** draws the deck tread from `deck`:

  | ly | Colour |
  | --- | --- |
  | 0 | `s` at `(X & 15) === 0`, else `h` |
  | 1 | `l` |
  | 2 | `m`, with `d` at `(X & 3) === 3` (tread dots) |
  | 3 | `m` |
  | 4 | `d` |
  | 5 | `k` |
  | after | `null` |

  The top edge is the brightest line in the scene, so floors read as walkable.

### Back wall (`paintBaseBackWalls`)

Cache modules with `paint()` and keys in a `BASE_CACHE` like `WORKS_CACHE`. Place them by tile rhythm, never at random. Each **wing band** (rows 2–10 and 16–24, 144 px) is built bottom to top:

1. **Wainscot** (bottom 32 px of the band): a darker course of `wall.d` panels with a 2 px kick rail (`trim.l` over `trim.k`) at its top.
2. **Panel field**: 32×32 `wall` panels with three variants, picked by `hash2(panelCol, band)` and fixed per 64 px pair so a variant never changes inside a panel ([lesson](../../../lessons-learned/README.md): "Keep material variation fixed across a whole panel"):
   - 0: plain panel with corner rivets
   - 1: louvre vent, 5 dark slats
   - 2: cable conduit, a 4 px pipe crossing at y+12
3. **Pilasters**: every 128 px (x ≡ 64 mod 128), 16 px wide, `trim` ramp one shade darker than terrain. These form the regular frame. Doors, monitors and lamps sit between pilasters and never overlap them.
4. **Soffit** (top 16 px of the band, under the ceiling): `wall.k`/`wall.d` with a ceiling lamp module every 128 px, centred between pilasters. The lamp is a 24×4 `lamp` lens in a `trim` housing.
5. **Lamp light**, under each lamp: remap the wall colours one shade lighter inside a trapezoid, 32 px wide at the top widening to 64 px at 48 px down, with a 2 px checker edge. This is a palette remap, never alpha ([lesson](../../../lessons-learned/README.md): "Light stage art with palette swaps").

**Atrium** (x512–896, rows 2–24), one tall hall:

- The same panel field without wainscot, plus pilasters at x528 and x864.
- A 128×80 **holo map wall** centred at x704, y40–120, visible above the spire top: a cached 120×68 `baseMapCanvas()` in a 4 px `trim` bezel. It is scenery only (the teleport menu has no map). Paint it once with `paint()`:
  - sea `screen.k`, with grid lines every 8 px in `screen.d` (both axes);
  - land: every `#` in `BASE_MAP` is a 4×4 cell in `BASE_LAND.m`. Its top row is `BASE_LAND.l` when the cell above is sea, and its bottom row `BASE_LAND.d` when the cell below is sea. `BASE_LAND = { d: '#1c5a3a', m: '#2e8a58', l: '#5cc080' }` for every palette;
  - 3×3 marker dots in `screen.h` at `BASE_MAP_MARKS`. `gravity` (in orbit, over the sea) also gets a 7×3 ring outline in `screen.l`.

  ```ts
  const BASE_MAP = [
    '..............................', '...####..........####.........', '..#######......#########......',
    '..########....###########.....', '...########..#############....', '....#######..#############....',
    '....######....###########.....', '.....######....#########......', '.....#######....########......',
    '......######.....######.......', '......#######....######.......', '.......######.....####........',
    '.......#####......###.........', '........####.......##.........', '.........##...................',
    '..............................', '..............................',
  ];
  const BASE_MAP_MARKS: Record<string, [number, number]> = { fire: [26, 26], ice: [22, 10], elec: [74, 14], wind: [50, 18],
    earth: [38, 42], water: [66, 34], nature: [38, 54], gravity: [110, 10] };
  ```
- The **Vanguard insignia** (48×48 `accent` chevron with a `trim.s` rim) at x680, y232.
- The `COMMAND DECK ▲` sign plate at x672, y292: `trim` plate, `screen.h` text.

**Rooms:**

- **Trans Server.** Panel field, eight stage monitors (16×12 `screen` lenses in `trim` bezels, lit for cleared masters, drawn as an entity), and a 64 px pad ring painted on the floor line.
- **Simulator Bay.** Panel field; pad monitors and the board are entities. A darker `wall.k` alcove 48 px wide frames the Nurse's door, like a house front: the Zelda II joke.
- **Trophy Gallery.** Panel field with `accent` banners every 128 px, and a continuous plinth course 8 px tall on each tier's floor line.

**Hangar windows** (the only outside view; leave these rects empty in the rear canvas and frame them with `trim`, 4 px, with a lit top/left):

- Lower east wing: x1232–1392, y272–352.
- Atrium: x560–640 and x768–848, y272–336, under both decks.

**Theme parallax** (`far`, `mid`, 512×224, screen-anchored), seen only through the windows. When the camera is at camy 224, the windows sit at screen y48–128, so all content goes in strip rows 40–140.

- `far`: the dark hangar back wall in `wall.k`/`wall.d`, with vertical girders every 64 px and a gantry rail at y60.
- `mid`: a parked carrier hull, a long `trim.d`/`trim.b` silhouette with a `trim.l` rim on its upper edge, a porthole row (`screen.l`) every 24 px, and a crane arm. Strips wrap at 512 px.
- `sky`: one flat band, `wall.k`.

### Doors (entity art, so they can slide)

Rear canvas, at each door frame position (frame x = zone x0 + 8):

- a 40×56 bulkhead frame in `trim` with a lit top/left;
- a recess in `wall.k`;
- a 40×10 lintel plate (`trim.b`) with the room name drawn at runtime by `hubLabel` in `screen.h`, centred 6 px into the plate;
- a 4×4 status lamp (`screen.l`) on the right jamb.

The **leaves** are two 16×48 `trim.m` panels with a centre seam. They are drawn by the door actor: while a fade started at this door runs its `out` phase, each leaf slides 1 px per tick away from the centre (16 ticks = fully open). They are closed at every other time. The Nurse's door uses the same module with no lintel text and no status lamp. Add `HB.doorX: number | null`, set by `useHubDoor()` and by the Nurse door's fade, cleared when the fade ends.

### Spire grips

On both spire faces, over the terrain: a 3 px rail column in `trim.h`/`trim.d`, with a `screen.l` grip lamp every 16 px. The spire then reads as the wall you climb, without a ladder Giga cannot use.

### Inspector and captures

- `tools/backdrop-visuals.html`: add a `hub` entry to `VIEWS` and a branch that boots `startHub('trans', {refill:true})` instead of `startStage()`. Views (camx, camy):
  1. lower west wing (0, 224)
  2. Trans door (128, 224)
  3. atrium low (576, 224)
  4. atrium mid (576, 112)
  5. atrium top (576, 0)
  6. upper west wing with the Trophy door (128, 0)
  7. Zenith Gate (1152, 0)
  8. hangar window (1136, 224)
  9. Trans Server (1440, 224)
  10. Simulator Bay entrance (1728, 224)
  11. Simulator Bay pads (2048, 224)
  12. Trophy Gallery (1440, 0)
  13. Trophy Gallery tier (1856, 0)
- For each candidate: set `BASE_PALETTE_ID`, build, *Save PNGs* with tag `pal-a` / `pal-b` / `pal-c`, then run `python tools/contact-sheet.py hub-pal-a 1 4` (and likewise for b and c).
- Make one comparison sheet, `docs/references/base-palette-candidates.png` (three rows: views 3, 6 and 10 per candidate, at 2×), and **stop for the owner's choice**. Record it on this page and in the [ledger](../IMPLEMENTATION.md), and save it as a project memory.

---

## R5. Production art on the chosen palette

1. Delete the unchosen palettes and `BASE_PALETTE_ID`.
2. Point `menuRamp` at the chosen `BASE.trim`.
3. Replace the graybox in `src/hub-art.ts` with modules from `src/base-art.ts`, using the chosen ramps only:
   - teleport pads: a 32×8 plate with a `screen` emitter ring; the Trans pad is 64×8;
   - monitors: `trim` bezel, `screen` glass;
   - the operator console, the crates (`cargo`) and the engineer's terminal;
   - the Surface Lift: a 64×12 platform with `trim` rails and a guide column to the ceiling;
   - the Zenith Gate frame, in `trim` plus `accent` with the existing lamp logic;
   - pedestals: `trim` plinths, statue colours unchanged.
4. Residents, the Nurse and the operator keep their figures. Re-check that each one reads against the new walls, and change a coat only if it disappears.
5. Run the stage-art loop from the `stage-art` skill: captures, contact sheet, 3× zooms. Then review against the art direction's [validation checklist](../../../architecture/art-direction.md#validation-checklist): depth budget, structure, pixel cleanliness, readability with actors drawn, and seams (every wall/room boundary ends in a pilaster or frame).
6. Save `docs/references/base-before-after.png` (the current fortress-themed concourse vs the new one, same views). Add a `base` row to the art direction's theme status table and set it to *awaiting owner review*.

---

## R6. Checks and documentation

- `node tools/check-all.cjs` passes. `tools/game-harness.cjs` still skips category `hub` in its boot loop.
- Browser smoke test on `http://localhost:8765/`:
  - New Game → intro clear → hub;
  - climb the spire, visit every room, use every pad state;
  - Trans menu → stage → clear → hub;
  - an EX rematch win and death;
  - pause in the hub;
  - check the console for errors.
- Run the [level design guide](../level-design-guide.md) reachability and camera audits on the hub:
  - no reachable empty ledge;
  - the spire is the only climb;
  - no slot implies crouching (the arch is 48 px).
- Update:
  - [campaign architecture](../../../architecture/campaign.md#vanguard-base): two floors, room table, camera rule, Simulator Bay, pads, teleport menu, `teleport-menu.ts` and `base-art.ts` in the script table of [architecture/README.md](../../../architecture/README.md);
  - [campaign flow](../../../flows/campaign.md): the rematch launch from a pad and the pad return;
  - [glossary](../../../live/glossary.md): *Simulator Bay*, *Spire*, *Atrium*, *Teleport menu* (an overlay on the base); the *Combat Simulator* and *Nurse* entries;
  - [features](../../../live/features.md);
  - [WORKFLOW.md](../../../WORKFLOW.md): what `check-hub.cjs` now covers;
  - the hub plan's status line;
  - the [ledger](../IMPLEMENTATION.md).
- Record useful discoveries in [lessons learned](../../../lessons-learned/README.md), for example the measured spire kick timing and the theme build cost on first menu open.

## Open questions for the owner

1. **Palette resolved:** A — Hunter Command, owner-approved on 2026-10-14 from the R4 comparison sheet.
2. **Climb only:** the upper floor (Trophy Gallery, Zenith Gate) is reachable only by wall-kicking up the spire. Giga has wall kicks from the start, so this plan adds no lift. If an accessible alternative is wanted, a ride lift could go in the west gap, but it would make the climb optional.
