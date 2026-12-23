// Central shared contracts. Ambient declarations (no import/export): every name lives in the same
// global scope as the classic scripts in src/*.ts. Classes declared in later files (Player, Boss,
// PShot, EShot, Fx, ...) are referenced by name.

type GameStateName =
  'title' | 'saves' | 'charselect' | 'select' | 'stageintro' | 'play' | 'pause' | 'weaponget' | 'ending' | 'gameover' | 'story' | 'config' | 'hub';
type StagePhase = 'ready' | 'play' | 'boss' | 'victory' | 'door' | 'bossintro';

type Rect4 = [number, number, number, number];

interface ViewTransform { s: number; ox: number; oy: number; }

type ProgressField =
  'intro' | 'mantis' | 'tortoise' | 'serpent' | 'raptor' | 'rhino' | 'manta' | 'hornet' | 'beetle' |
  'fortress1' | 'fortress2' | 'final';
type CollectibleId =
  'heart-fire' | 'heart-ice' | 'heart-elec' | 'heart-wind' | 'heart-earth' | 'heart-water' | 'heart-nature' | 'heart-gravity' |
  'armor-boots' | 'armor-arms' | 'armor-body' | 'armor-helmet' |
  'tank-health-1' | 'tank-health-2' | 'tank-ammo';

interface ProgressTanks { health1: number; health2: number; ammo: number; }
/** The eight robot masters, whose Simulator (EX) rematches are tracked in Progress.rematches. */
type MasterKey = 'mantis' | 'tortoise' | 'serpent' | 'raptor' | 'rhino' | 'manta' | 'hornet' | 'beetle';
/** Achievement registry IDs (hub-achievements.ts). */
type AchievementId = 'all-hearts' | 'full-armor' | 'all-masters' | 'gauntlet' | 'gauntlet-heal2' | 'gauntlet-heal1' | 'gauntlet-heal0';
type SaveSlot = 1 | 2 | 3;
type SaveSlotRecord = { status: 'empty' | 'invalid' | 'unavailable'; progress: null } |
  { status: 'ready'; progress: Progress; migrated: boolean };
/** Playable character of a campaign, chosen at NEW GAME and saved with the slot. */
type CharacterId = 'giga' | 'one';
interface SaveMenuState { mode: 'new' | 'continue'; slot: SaveSlot; confirm: boolean; replace: boolean; message: string; }
/** Per-slot save data, version 3: gateOnline, rematches and achievements were added to v2. A record without `character` is Giga's. */
type Progress = {
  version: 3; legacyFinal: boolean; collectibles: CollectibleId[]; tanks: ProgressTanks;
  character: CharacterId;
  gateOnline: boolean; rematches: MasterKey[]; achievements: AchievementId[];
} & Record<ProgressField, boolean>;

interface Box { x: number; y: number; w: number; h: number; }

/** Bare entity shape shared by everything in G.ents / pshots / eshots / fx. */
interface Entity extends Box {
  dead?: boolean;
  update?(): void;
  draw?(): void;
}

/** Sprite made by mkSpr: canvas, flipped copy, anchor and silhouette cache. */
interface Sprite {
  c: HTMLCanvasElement; f: HTMLCanvasElement;
  ax: number; ay: number; w: number; h: number;
  sil: Record<string, HTMLCanvasElement>;
}
type Palette = Record<string, string | null | undefined>;
interface Painter {
  g: CanvasRenderingContext2D;
  r(x: number, y: number, w: number, h: number, col: string): void;
  px(x: number, y: number, col: string): void;
  hl(x: number, y: number, n: number, col: string): void;
  vl(x: number, y: number, n: number, col: string): void;
  circ(cx: number, cy: number, r: number, col: string): void;
  dith(x: number, y: number, w: number, h: number, col: string, ph?: number): void;
  map(rows: string[], x: number, y: number, pal: Palette, flip?: boolean): void;
}

/** Input binding tables. */
type InputDevice = 'keys' | 'pad';
type ActionId =
  'up' | 'down' | 'left' | 'right' | 'jump' | 'shoot' | 'dash' | 'prev' | 'next' | 'start' | 'mute' | 'full';
interface ActionDef { id: ActionId; name: string; keysOnly?: boolean; }
type BindTable = Record<string, (string | null)[]>;
interface Binds { keys: BindTable; pad: BindTable; }
interface InputListen {
  dev: InputDevice; action: string; slot: number; t: number;
  base: Record<number, { btn: boolean[]; ax: number[] }>;
  done?: 'cancel' | 'clear' | 'bound';
  from?: string | null;
}
interface InputSys {
  binds: Binds; rev: Record<string, string>;
  keyDown: Record<string, boolean>; keyHit: Record<string, boolean>;
  listen: InputListen | null; pad: Gamepad | null; padSeen: boolean;
  /** Local co-op: the CONFIG option (player 1 on keyboard, player 2 on gamepad), and the pad index each player owns. */
  keyboardP1: boolean; p1Pad: number | null; p2Pad: number | null; pad2: Gamepad | null;
  setKeyboardP1(on: boolean): void;
  load(): void; save(): void; reindex(): void;
  set(dev: InputDevice, action: string, slot: number, token: string | null): string | null;
  reset(dev: InputDevice): void;
  first(dev: InputDevice, action: string): string | null;
}

/** Config screen state (G.cfg). */
interface ConfigState {
  ret: GameStateName; tab: number; row: number; col: number; wait: boolean;
  L: InputListen | null; msg: string; msgT: number;
}

interface Checkpoint { x: number; y: number; on?: boolean; }
interface UpgradeBanner { id: CollectibleId; t: number; }
/** Acquisition beat for a permanent pickup: the world is frozen while `G.hold` is set (see upgrade-feedback §1). */
interface PermanentHold { t: number; id: CollectibleId; }

// ---- Level / stage data ----
interface LevelSpawn { k: string; x: number; y: number; ent: Entity | null; seen: boolean; gone: boolean; }
interface LevelDoor { col: number; top: number; bot: number; h: number; state: string; }
interface LevelGate { id: string; weapon: number; rect: Rect4; open: boolean; controls?: string; }
interface LevelControl { id: string; weapon: number; rect: Rect4; controls: string; }
interface LevelGimmick {
  id: string; kind: string; rect?: Rect4; state: string; disabled: boolean;
  delay?: number; direction?: number;
  /** Look/sound only (world-art.ts); defaults from the stage theme. Never changes behavior. */
  skin?: string;
  /** force: push direction, each axis -1/0/1. scald: the nozzle strip damages and pushes out. always: no timed cycle. */
  dir?: [number, number]; scald?: boolean; always?: boolean;
  /** State seen by the last updateWorldActors() call; drives one-shot sounds and impact effects. */
  lastState?: string;
  centerX0?: number; topY0?: number; centerX1?: number; topY1?: number; width?: number; height?: number;
  /** platform: 'shuttle' (default) runs the timed cycle; 'ride' departs only while Giga stands on it. */
  mode?: 'shuttle' | 'ride' | 'trigger';
  /** collapse: ticks of shaking before the slab falls (default 24); respawn false keeps it fallen until retry. */
  shake?: number; respawn?: boolean;
  /** pulse: one-tile cells with solid windows in the shared world clock. */
  period?: number; cells?: { rect: Rect4; on?: number; off?: number; windows?: [number, number][]; active?: boolean }[];
  /** strike: beam timing in ticks; phase offsets stagger beams in a shared period. */
  warning?: number; active?: number; phaseOffset?: number; pushDir?: -1 | 1;
  /** strike, mode 'trigger' (snapper): `rect` is the bite, `trigger` the zone Giga's box must overlap, `tell`/`active`/`rest` the phase lengths in world-clock ticks; `state` is armed|tell|active|rest and `snapT` the ticks spent in it. */
  trigger?: Rect4; rest?: number; snapT?: number;
  /** platform: travel duration for each shuttle leg. unpowered: lifts stay at stop 0 and force zones push nothing until a coil powers them. */
  travelTicks?: number; dwellTicks?: number; unpowered?: boolean;
  /** Runtime collapse state: phase, ticks in phase, and the reform-tell countdown after a respawn. */
  phase?: 'intact' | 'shake' | 'fallen'; phaseT?: number; reformT?: number;
  /** Runtime ride-platform state: travel step 0..RIDE_TRAVEL, direction (0 waiting), start tell and empty-dwell counters. */
  rideStep?: number; rideDir?: -1 | 0 | 1; rideTell?: number; rideEmpty?: number;
  /** force: set when a coil powered an `unpowered` zone; it then runs as `always` for the loaded map. bounce (spring vent): G.t of the last launch, drives the 4-tick compress art. */
  powered?: boolean; launchAt?: number;
  /** tremor (`rect` is the trigger zone, world px): ticks of shaking before the first drop (default 24), the stones it releases, and its runtime state. */
  tell?: number; drops?: TremorDrop[]; tremor?: TremorState;
  /** physics, skin `wheel` (gravity well; takes `hub` and `r` instead of `rect`): `hub` and radius `r` in world px; while active and Giga's centre is within `r`, she is shifted `pull` px/tick (default 1) toward the hub and `grav` px/tick² (default 0.2) is added to her vertical speed toward it. Timed like a force zone unless `always`. */
  hub?: [number, number]; r?: number; pull?: number; grav?: number;
  /** physics, skins `water` and `lowgrav` (`rect` zones): gravity scale, fall cap (px/tick) and horizontal speed scale while Giga's centre is inside; each defaults from the skin (water 0.6 / 2.5 / 0.75, lowgrav 0.5 / 3 / 1). */
  gravity?: number; maxFall?: number; drag?: number;
}
/** One stone hanging in tile (col, row); it releases `tell + at` ticks after the trigger. */
interface TremorDrop { kind: 'rock' | 'boulder'; col: number; row: number; at: number; }
/** Runtime tremor record: armed (stones hang), tell (shaking), fall (releasing), spent (all released, waiting for rubble to clear), regrow (stones growing back). */
interface TremorState { phase: 'armed' | 'tell' | 'fall' | 'spent' | 'regrow'; t: number; released: boolean[]; regrowT: number; }
/** A settled boulder: one solid T_RUBBLE cell with an age in world-clock ticks. */
interface RubbleCell { col: number; row: number; age: number; id: string; }
/** Breakable terrain material record (tile rectangle, like gates). */
/** `bramble` is solid and removed cell by cell by Blaze Arc (spreading), a Gale Cutter leg or a snapper bite; every other shot deflects. `cracked` and `ice` use their weapon reactions; `reinforced` needs Arms charge3 or Quake; `brittle` is Helmet-only; `jet` is a nonsolid water column that Cryo Shield freezes into temporary ice. */
interface LevelMaterial {
  id: string; kind: 'cracked' | 'ice' | 'coil' | 'reinforced' | 'brittle' | 'jet' | 'bramble'; rect: Rect4; shattered: boolean; powered?: boolean;
  /** bramble: cells removed so far (row-major inside `rect`); the record is `shattered` once all are gone. Kept on retry, rebuilt by a fresh load. */
  gone?: boolean[];
  /** coil: id of the platform or force gimmick this coil powers when a Spark Seeker shot reaches it. */
  powers?: string;
  /** jet: world-clock age (L.playAge) at which a Cryo Shield orb froze it into solid ice; undefined while it runs as a liquid jet. */
  frozenAt?: number;
}
/** Cosmetic falling chunk spawned by collapsing slabs and materials; stepped by updateWorldActors. `ice` shards and `drip` droplets belong to the ice skins. */
interface WorldDebris { x: number; y: number; vx: number; vy: number; t: number; life: number; size: number; kind: 'road' | 'crack' | 'ice' | 'drip' | 'rock' | 'splash'; v: number; }
interface LevelPermanent { id: CollectibleId; stage: string; kind: string; col: number; floorRow: number; gateId?: string; clueRect: Rect4; }
interface StageCampaign {
  category: string; clearField: ProgressField | null; rewardWeapon: number | null; nextStage: string | null;
}

/** Runtime level built by loadLevel() (levels.ts) and extended by installWorldMetadata() (world.ts). */
interface Level {
  id: string;
  def: LevelDef;
  theme: string;
  th: ThemeData;
  w: number; h: number;
  t: Uint8Array;
  canvas: HTMLCanvasElement;
  spawns: LevelSpawn[];
  checkpoints: Checkpoint[];
  lava: [number, number][];
  door: LevelDoor | null;
  start: { x: number; y: number };
  bossRoomX: number; bossRoomY: number;
  gates: LevelGate[]; controls: LevelControl[]; gimmicks: LevelGimmick[]; permanents: LevelPermanent[];
  materials: LevelMaterial[]; debris: WorldDebris[]; rubble: RubbleCell[];
  fakeWalls: Rect4[];
  disabledGimmicks: Set<string>; playAge: number;
  /** Bramble cells burning after a Blaze hit: removed when `playAge` reaches `at`, then they ignite touching cells. */
  brambleBurn?: { id: string; col: number; row: number; at: number }[];
  worldPlatformsSpawned?: boolean;
  weaponImpact: (shot: PShot, from: ShotRect, to: ShotRect) => WeaponImpactResult;
}

/** LEVEL_DATA entry (authored in levels.ts). */
interface LevelDef {
  name: string; theme: string; music: string; boss: string;
  campaign: StageCampaign;
  chunks: string[][];
  bossRoomY?: number;
  /** Pixel-space terrain rectangles redrawn in front of actors to conceal fake passages/items. */
  fakeWalls?: Rect4[];
  gates?: Omit<LevelGate, 'open'>[];
  controls?: LevelControl[];
  gimmicks?: Omit<LevelGimmick, 'state' | 'disabled'>[];
  materials?: Omit<LevelMaterial, 'shattered'>[];
  /** Icicles (marker `I`) that land or are shot grow back after this many ticks instead of vanishing; absent keeps them one-shot. */
  icicleRegrow?: number;
  permanents?: Partial<LevelPermanent>[];
}

/** buildTheme() result (themes.ts); only the parts core/G needs are typed. */
type ThemeData = BuiltTheme;

/** The global game state `G`. Fields without an initializer in core.ts are set before first use by game.ts. */
interface GameState {
  state: GameStateName;
  t: number; camx: number; camy: number;
  level: Level; player: Player; boss: Boss | null;
  ents: Entity[]; pshots: PShot[]; eshots: EShot[]; fx: (Fx | DeathOrb | AfterImage)[];
  lives: number; shake: number;
  progress: Progress; saveWarning: number; saveSlot: SaveSlot; saves: SaveMenuState;

  charSel: CharacterId;             // highlighted card on the character select screen
  st: number;                       // frames in current state
  phase: StagePhase; pt: number; vt: number; doorStage: number; doorCamX0: number;
  stageId: string; nextStage: string; checkpoint: Checkpoint | null;
  bossDefeated: boolean; healQueue: number; flash: number;
  energy: number[];                 // per-weapon ammo, indexed like WPN
  /** Local co-op (coop.ts): player 2, or null while nobody has joined, with their own weapon energy and queued healing. */
  partner: Player | null; partnerEnergy: number[]; partnerHeal: number;
  pauseSeat: 0 | 1;                 // who opened the pause screen: 0 player 1, 1 player 2
  upgradeBanner: UpgradeBanner | null;
  hold: PermanentHold | null;       // acquisition beat for a subtank; the world is frozen while set
  wg: number;                      // weapon shown on the weapon-get screen
  rewardDemo: PShot | null;
  audioReady: boolean;
  titleSel: number; goSel: number;
  selCur: number; selectMenu: 'grid' | 'fortress'; fortressSel: number; selectMessage: string; selectMessageT: number;
  stageRematch: boolean;            // the pending stage intro launches an EX rematch, not a normal stage
  /** Key of the focused pause item (see pauseItems) and ticks since the pause screen opened. */
  pauseFocus: string; pauseT: number; pauseMessage: string; pauseMessageT: number;
  /** Screen that resumes when pause closes: a stage ('play') or the Vanguard Base ('hub'). */
  pauseRet: 'play' | 'hub';
  cfg: ConfigState;
  hub: HubState | null;             // Vanguard Base screen state; null outside the hub
  rematch: RematchState | null;     // an EX rematch in progress; null for normal stages
  gauntlet: GauntletRun | null;     // session-only run of EX wins on one life
  achQueue: string[];               // achievement names waiting for the banner
  achBanner: { name: string; t: number } | null;
}
