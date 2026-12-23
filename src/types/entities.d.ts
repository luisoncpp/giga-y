// Ambient types for player.ts, enemies.ts and world.ts (no import/export: shared global scope).

/** Optional markers read across entity kinds when scanning G.ents (declaration-merged into model.d.ts's Entity). */
interface Entity {
  enemy?: boolean;
  platform?: boolean;
  boss?: boolean;
  item?: boolean;
  intangible?: boolean;
  noHome?: boolean;
  spawn?: LevelSpawn;
  x0?: number; y0?: number; dx?: number; dy?: number;
  hurt?(s: PShot): boolean | 'deflect';
  state?: string | number;
  /** Crusher head (world.ts): a solid moving block. meta is its gimmick record. */
  crusher?: boolean; meta?: LevelGimmick;
  /** Falling tremor stone (world.ts): `gid` is the owning tremor record id. */
  faller?: boolean; gid?: string;
  /** G.t of the last tick this actor ran gravity/terrain physics; world forces move only those actors. */
  physicsTick?: number; onGround?: boolean; vy?: number;
  kill?(): void;
}

/** Shape of the SPR sprite table (sprites.ts / art.ts) for the keys used by player/enemies/world. */
interface SprTable {
  boom: Sprite[]; hit: Sprite[]; dust: Sprite[]; orb: Sprite[]; orbFlash: Sprite[];
  ebullet: Sprite; eball: Sprite[]; missile: Sprite[]; shock: Sprite[]; icicle: Sprite; iceSpike: Sprite;
  fireball: Sprite[]; flame: Sprite[]; spark: Sprite[]; iceOrb: Sprite;
  hpS: Sprite[]; hpB: Sprite[]; wpS: Sprite[]; wpB: Sprite[]; oneUp: Sprite[];
  airDashTrail: Sprite[];
  projectile: Record<string, ProjectileArt | undefined>;
  weaponImpact: Record<number, Sprite[] | undefined>;
}

type PlayerState = 'warp' | 'warpland' | 'warpout' | 'dead' | 'normal' | 'auto' | 'hurt' | 'frozen';

type WeaponFire = 'buster' | 'fireball' | 'cryo' | 'spark' | 'gale' | 'quake' | 'tidal' | 'hive' | 'gravity';
interface WeaponDef {
  index: number; name: string; boss: ProgressField | null; clearField?: ProgressField;
  cost: number; cap: number; fire: WeaponFire; icon: number; palette: number; sound: string; demo: string;
}

type PShotKind =
  'pellet' | 'charge1' | 'charge2' | 'charge3' | 'fireball' | 'flame' | 'ice' | 'spark' | 'gale' | 'quakePod' | 'quakeWave' |
  'tidal' | 'hive' | 'gravityOrb' | 'gravityField' | 'saber';
interface PShotDef { w: number; h: number; spd: number; dmg: number; pierce?: boolean; weapon: number; }

interface ShotCast { id: number; weapon: number; hitSet: Set<Entity>; }

/** Rect handed to Level.weaponImpact; gravity fields add circle geometry. */
interface ShotRect extends Box { circle?: boolean; cx?: number; cy?: number; radius?: number; }
type WeaponImpactResult = 'none' | 'deflect' | 'stop' | 'pass';

interface EShotOpts {
  w?: number; h?: number; dmg?: number; grav?: number; life?: number; solid?: boolean; big?: boolean;
  upd?: ((s: EShot) => void) | null; drw?: ((s: EShot) => void) | null; pierce?: boolean;
  [k: string]: unknown;
}

type FxKind = 'boom' | 'hit' | 'dust';
type ItemKind = 'hpS' | 'hpB' | 'wpS' | 'wpB' | 'L';

/** Result of validateWorldMetadata. */
interface WorldMetadata {
  gates: NonNullable<LevelDef['gates']>;
  controls: NonNullable<LevelDef['controls']>;
  gimmicks: NonNullable<LevelDef['gimmicks']>;
  permanents: LevelPermanent[];
  materials: NonNullable<LevelDef['materials']>;
}
type WorldContact =
  { t: number; type: 'gate'; record: LevelGate } | { t: number; type: 'control'; record: LevelControl } |
  { t: number; type: 'solid'; record: LevelGimmick } | { t: number; type: 'material'; record: LevelMaterial; cell?: [number, number] } |
  { t: number; type: 'rubble'; record: RubbleCell };
interface UpgradeDataEntry { stage: string; kind: string; col: number; floorRow: number; gateId?: string; clueRect: Rect4; }

// ---- one.ts ----
type OneAttackId =
  'slash1' | 'slash2' | 'slash3' | 'air' | 'dash' | 'wall' | 'charged' |
  'flame' | 'ice' | 'volt' | 'gale' | 'quake' | 'tide' | 'sting' | 'well';
/** One saber attack. `hits` are active tick windows [on, off); `cancel` is the first tick a new attack may replace it; `boss` is its non-weakness boss damage. */
interface OneAttackDef {
  weapon: number; len: number; cancel: number; hits: [number, number][]; box: [number, number, number, number];
  dmg: number; boss: number; heavy?: boolean; sound: string;
}
/** A running attack. `cast` is replaced when a later window may hit the same target again; `hop` marks a technique started on the ground. */
interface OneAttack { id: OneAttackId; t: number; face: number; cast: ShotCast; hop: boolean; }
