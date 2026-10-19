'use strict';
// ---------- Vanguard Base map: two floors, rooms, framed doors, residents and interaction zones ----------
// The base is one 150x28 map built from HUB_RECTS (docs/plans/campaign-redesign/gameplay/vanguard-base-rework.md, R1). Rows 0-13
// are the upper band (floor y176) and rows 14-27 the lower band (floor y400). The atrium's central spire is the only climb
// between them. Rooms are entered through framed doors; every room, door, resident and point carries its own floor.
// Positions are world pixels; base-art.ts supplies the Hunter Command interior.
const HUB_UPPER_Y = 176;
const HUB_LOWER_Y = 400;
const HUB_TILES_W = 150;
const HUB_TILES_H = 28;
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
const HUB_ROOMS: HubRoom[] = [
  { id: 'concourse', x0: 0, x1: 1408, y0: 0, y1: 448 },
  { id: 'trans', x0: 1440, x1: 1696, y0: 224, y1: 448, floorY: HUB_LOWER_Y },
  { id: 'trophy', x0: 1440, x1: 2272, y0: 0, y1: 224, floorY: HUB_UPPER_Y },
  { id: 'sim', x0: 1728, x1: 2368, y0: 224, y1: 448, floorY: HUB_LOWER_Y },
];
// `front` is where Giga appears when she comes through the door's pair (the other end of `to`).
const HUB_DOORS: HubDoor[] = [
  { id: 'c-trans', room: 'concourse', x0: 248, x1: 280, floorY: HUB_LOWER_Y, to: 't-out', front: 296 },
  { id: 't-out', room: 'trans', x0: 1448, x1: 1480, floorY: HUB_LOWER_Y, to: 'c-trans', front: 1496 },
  { id: 'c-trophy', room: 'concourse', x0: 248, x1: 280, floorY: HUB_UPPER_Y, to: 'g-out', front: 296 },
  { id: 'g-out', room: 'trophy', x0: 1448, x1: 1480, floorY: HUB_UPPER_Y, to: 'c-trophy', front: 1496 },
  { id: 'c-sim', room: 'concourse', x0: 1080, x1: 1112, floorY: HUB_LOWER_Y, to: 's-out', front: 1128 },
  { id: 's-out', room: 'sim', x0: 1736, x1: 1768, floorY: HUB_LOWER_Y, to: 'c-sim', front: 1784 },
];
// Giga's feet (centre x and floor) on each entry.
const HUB_SPAWNS: Record<HubSpawn, { x: number; floorY: number }> = {
  trans: { x: 1584, floorY: HUB_LOWER_Y }, sim: { x: 1784, floorY: HUB_LOWER_Y },
  lift: { x: 64, floorY: HUB_LOWER_Y }, gate: { x: 1296, floorY: HUB_UPPER_Y },
};
// Residents: six base people on the concourse. Each talks with the same line; every fifth consecutive talk says ...BLAH.
const HUB_RESIDENTS: { id: string; name: string; x: number; floorY: number; look: string }[] = [
  { id: 'mechanic', name: SCREEN_TEXT.hub.residents.mechanic, x: 152, floorY: HUB_LOWER_Y, look: 'mechanic' },
  { id: 'soldier-a', name: SCREEN_TEXT.hub.residents.soldier, x: 360, floorY: HUB_LOWER_Y, look: 'soldier' },
  { id: 'soldier-b', name: SCREEN_TEXT.hub.residents.soldier, x: 960, floorY: HUB_LOWER_Y, look: 'soldier' },
  { id: 'engineer', name: SCREEN_TEXT.hub.residents.engineer, x: 120, floorY: HUB_UPPER_Y, look: 'engineer' },
  { id: 'child', name: SCREEN_TEXT.hub.residents.child, x: 1200, floorY: HUB_LOWER_Y, look: 'child' },
  { id: 'guard', name: SCREEN_TEXT.hub.residents.guard, x: 1176, floorY: HUB_UPPER_Y, look: 'guard' },
];
// Trophy pedestals: fifteen on the upper floor, fourteen on the raised gallery tier (solid at y144 from x1888).
const HUB_PEDESTAL_COUNT = 29;
const hubPedestalX = (i: number): number => i < 15 ? 1520 + i * 24 : 1928 + (i - 15) * 24;
const hubPedestalFloorY = (i: number): number => i < 15 ? HUB_UPPER_Y : 144;
// Simulator Bay: eight teleport pads in menu order (fire, ice, elec, wind, then earth, water, nature, gravity), and the gauntlet board.
const HUB_PAD_X = [1928, 1976, 2024, 2072, 2184, 2232, 2280, 2328];
const HUB_PADS = ['fire', 'ice', 'elec', 'wind', 'earth', 'water', 'nature', 'gravity'].map((stage, i) => ({ stage, x: HUB_PAD_X[i] }));
const HUB_BOARD_X = 2128;
const HUB_POINTS: HubPoint[] = [
  { id: 'lift', room: 'concourse', kind: 'lift', x0: 32, x1: 96, floorY: HUB_LOWER_Y },
  ...HUB_DOORS.map((d): HubPoint => ({ id: 'door-' + d.id, room: d.room, kind: 'door', x0: d.x0, x1: d.x1, floorY: d.floorY, ref: d.id })),
  { id: 'nurse-door', room: 'sim', kind: 'nurse-door', x0: 1816, x1: 1848, floorY: HUB_LOWER_Y },
  { id: 'nurse', room: 'sim', kind: 'nurse', x0: 1864, x1: 1896, floorY: HUB_LOWER_Y },
  { id: 'gate', room: 'concourse', kind: 'gate', x0: 1240, x1: 1352, floorY: HUB_UPPER_Y },
  { id: 'operator', room: 'trans', kind: 'operator', x0: 1644, x1: 1684, floorY: HUB_LOWER_Y },
  ...HUB_PADS.map((p): HubPoint => ({ id: 'pad-' + p.stage, room: 'sim', kind: 'pad', x0: p.x - 14, x1: p.x + 14, floorY: HUB_LOWER_Y, ref: p.stage })),
  { id: 'board', room: 'sim', kind: 'board', x0: HUB_BOARD_X - 24, x1: HUB_BOARD_X + 24, floorY: HUB_LOWER_Y },
  ...HUB_RESIDENTS.map((r): HubPoint => ({ id: 'npc-' + r.id, room: 'concourse', kind: 'npc', x0: r.x - 20, x1: r.x + 20, floorY: r.floorY, ref: r.id })),
  ...Array.from({ length: HUB_PEDESTAL_COUNT }, (_, i): HubPoint => {
    const x = hubPedestalX(i);
    return { id: 'trophy-' + i, room: 'trophy', kind: 'pedestal', x0: x - 10, x1: x + 10, floorY: hubPedestalFloorY(i), ref: String(i) };
  }),
];
const HUB_WELCOME: [string, string][] = SCREEN_TEXT.hub.welcome;
// The map rows: the rectangles above stamped over a solid grid, joined into strings.
function hubChunkRows(): string[] {
  const grid = authoredGrid(HUB_TILES_W, HUB_TILES_H);
  stampRects(grid, HUB_RECTS);
  return grid.map(row => row.join(''));
}
Object.assign(LEVEL_DATA, {
  hub: {
    name: SCREEN_TEXT.stages.hub, theme: 'base', music: 'base', boss: '',
    campaign: { category: 'hub', clearField: null, rewardWeapon: null, nextStage: null },
    chunks: [hubChunkRows()],
  },
});
