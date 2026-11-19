// Ambient types for the Vanguard Base hub (hub-map.ts, hub.ts, hub-rematch.ts, hub-achievements.ts). No import/export.

/** Where the hub places Giga on entry: the Trans Server pad, the Simulator Bay entrance, the Surface Lift or the Zenith Gate. */
type HubSpawn = 'trans' | 'sim' | 'lift' | 'gate';

/** A room spans x0 <= x < x1 and feet in (y0, y1]. `floorY` is its floor when it has one (the concourse has two). */
interface HubRoom { id: string; x0: number; x1: number; y0: number; y1: number; floorY?: number; }

/** A framed door: Giga presses up inside [x0, x1) on `floorY` and arrives at the `to` door's `front` point, on that door's floor. */
interface HubDoor { id: string; room: string; x0: number; x1: number; floorY: number; to: string; front: number; }

/** Interaction zones: a point is used when Giga stands on its floor (`floorY`) with her centre in [x0, x1). `pad` is a Simulator pad (ref: its stage id); `board` the gauntlet monitor. */
type HubPointKind = 'door' | 'lift' | 'npc' | 'operator' | 'gate' | 'nurse' | 'nurse-door' | 'pedestal' | 'pad' | 'board';
interface HubPoint { id: string; room: string; kind: HubPointKind; x0: number; x1: number; floorY: number; ref?: string; }

/** A yes/no prompt above the dialog box; `yes` runs on YES. `sel` is 0 for YES and 1 for NO (the default). */
interface HubChoice { prompt: string; yes: () => void; sel: number; }

/** A rematch beam-out in progress: `then` runs when `t` ticks are used up. */
interface HubLaunch { t: number; then: () => void; }

/** Speaker and text lines for the bottom dialog box; `then` runs once the last line is dismissed. */
interface HubDialog { lines: [string, string][]; i: number; then: (() => void) | null; }

/** A screen fade: out to black, optional hold (where `then` runs), then back in. `reveal` runs as the fade back in starts. */
interface HubFade { phase: 'out' | 'hold' | 'in'; t: number; hold: number; then: () => void; reveal?: () => void; }

/** A base person (resident, operator or Nurse) on its floor: faces Giga when she is near; the Nurse walks to her door. */
interface HubActor extends Entity { face: number; look: string; homeX: number; update(): void; draw(): void; }

/** Vanguard Base screen state, rebuilt on each entry. Nothing here is saved. */
interface HubState {
  dialog: HubDialog | null;
  choice: HubChoice | null;               // a yes/no prompt (Surface Lift, Simulator pads)
  launch: HubLaunch | null;               // a pad's beam-out before the stage intro
  fade: HubFade | null;
  doorX: number | null;                   // source frame while its leaves open during fade-out
  nurse: 'idle' | 'walk' | 'inside';      // the Nurse walks through her door, then is out of sight until healing
  nurseT: number;
  nurseDoor: number;                      // the Nurse's door leaves: 0 shut to 16 open, opening as she walks in and shutting behind her
  gateT: number;                          // ticks left in the Zenith Gate activation event
  card: { lines: string[]; t: number } | null;
  talkId: string | null; talkN: number;   // consecutive talks with one resident (every fifth says ...BLAH.)
  actors: HubActor[];
  trophyInspect?: number | null;          // index of currently inspected trophy
}

/** An EX rematch of one robot master. */
interface RematchState { stage: string; boss: string; key: MasterKey; }

/** Session-only gauntlet: masters beaten in EX rematches on one life, and the heals spent meanwhile. */
interface GauntletRun { beaten: MasterKey[]; heals: number; }

/** Achievement registry entry (hub-achievements.ts); campaign entries carry the condition checked against the save. */
interface AchievementDef { id: AchievementId; name: string; earned: ((p: Progress) => boolean) | null; }

/** Trophy Gallery pedestal: `earned` decides the display, `count` gives partial progress when it is an n/total display. */
interface TrophyDef { id: string; name: string; how: string; earned: (p: Progress) => boolean; count?: (p: Progress) => string; }
