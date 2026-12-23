// Ambient types for audio / music / art / sprites / inventory / world-art (no import/export).

// ---- audio.ts ----
interface AudioSysT {
  ac: AudioContext | null; master: GainNode | null; musicBus: GainNode | null; sfxBus: GainNode | null;
  waves: Record<string, PeriodicWave>; noiseBuf: AudioBuffer | null; muted: boolean;
  init(): void; toggleMute(): void;
}
interface ChargeT {
  nodes: { o: OscillatorNode; g: GainNode; lfo: OscillatorNode } | null;
  start(): void; stop(): void;
}
interface ChordInfo { root: number; third: number; fifth: number; }
interface SongNote { m: number; d: number; }
interface CompiledSong {
  len: number; lead: (SongNote | null)[]; bass: (SongNote | null)[]; arp: (SongNote | null)[];
  counter: (SongNote | null)[]; drums: (string | null)[]; step: number; loop: boolean;
  leadWave: string; counterWave: string; swing: number;
}
interface SongDef {
  bpm: number; chords: string; bass: string; drums: string; arp: number; lead: string; loop?: boolean;
  // optional arrangement layers: second melody, voice timbres, chord-tone arpeggio pattern, 16th swing
  counter?: string; leadWave?: string; counterWave?: string; arpPat?: string; swing?: number;
  _c?: CompiledSong;
}
interface MusicT {
  name: string | null; song: CompiledSong | null; pos: number; next: number;
  timer: ReturnType<typeof setInterval> | null; bus: GainNode | null; pending: string | null;
  bassLp?: BiquadFilterNode;
  play(name: string): void; stop(): void;
  note(type: string, m: number, t: number, dur: number, vol: number, dest: AudioNode, vib?: boolean): void;
  drum(ch: string, t: number): void; playStep(s: CompiledSong, i: number, t: number): void; tick(): void;
}
interface Window { webkitAudioContext?: typeof AudioContext; }

// ---- art.ts ----
/** [part name, x, y, flags?] — see HERO_LAYOUT in art.ts. */
type HeroPart = [string, number, number, string?];

// ---- world-art.ts ----
/** LevelGimmick after installWorldMetadata(): geometry fields are populated for the kinds that use them. */
type WorldGimmick = LevelGimmick & {
  rect: Rect4; direction: number; centerX0: number; topY0: number; centerX1: number; topY1: number;
};
interface WorldGateRecord extends LevelGate { style?: string; }
interface WorldArrowDir { x: number; y: number; color?: string; }

// ---- inventory.ts ----
type TankKind = 'health1' | 'health2' | 'ammo';
interface UpgradeItem {
  stage: string; kind: string; col: number; floorRow: number;
  clueRect?: Rect4; id?: CollectibleId; gateId?: string;
}
/** UPGRADE_DATA entry after the module-load pass that fills id and clueRect. */
type UpgradeRecord = UpgradeItem & { id: CollectibleId; clueRect: Rect4 };
interface HealthPickupResult { queued: number; health1: number; health2: number; discarded: number; }
interface AmmoPickupResult { weapon: number; ammoTank: number; discarded: number; }
interface TankUseResult { amount: number; message: string; }

// ---- sprites.ts ----
type ShapeFn = (x: number, y: number) => boolean;
interface BlobOpts { ol?: string | null; flat?: boolean; gloss?: string; dith?: number; cel?: boolean; }
type EnemySpriteSet = Record<string, Sprite[]>;
interface EnemyPalDef { m: string; t: string; a: string; }
interface ProjectileArt { frames: Sprite[]; bottom: boolean; flip: boolean; localAge?: boolean; }
interface SpriteCatalog {
  equipmentCache: Record<string, Sprite>;
  permanent: Record<string, Sprite[]>;
  airDashTrail: Sprite[];
  heroCache: Record<string, Record<string, Sprite>>;
  hero: Record<string, Sprite>[];
  lifeIcon: Sprite; oneUp: Sprite[];
  pellet: Sprite; charge1: Sprite[]; charge2: Sprite[]; fireball: Sprite[]; flame: Sprite[]; iceOrb: Sprite; spark: Sprite[];
  ebullet: Sprite; eball: Sprite[]; missile: Sprite[]; shock: Sprite[]; icicle: Sprite; iceSpike: Sprite;
  hpS: Sprite[]; hpB: Sprite[]; wpS: Sprite[]; wpB: Sprite[]; checkpoint: Sprite[];
  boom: Sprite[]; hit: Sprite[]; dust: Sprite[]; orb: Sprite[]; orbFlash: Sprite[]; wicon: Sprite[];
  enemyCache: Record<string, EnemySpriteSet>;
  rosterCache?: Record<string, EnemySpriteSet>;
  gale: Sprite[]; quakePod: Sprite[]; quakeWave: Sprite[]; tidal: Sprite[]; hive: Sprite[]; gravityOrb: Sprite[]; gravityField: Sprite[];
  projectile: Record<string, ProjectileArt>;
  weaponImpact: Record<number, Sprite[]>;
  highway?: { rail: Sprite; brokenRail: Sprite; edge: Sprite };
  foundry?: { coolant: Sprite; coil: Sprite };
  // Assigned by bosses.ts; per-boss bags are filled lazily by bosses.ts / bosses2.ts.
  boss: BossSpriteCatalog;
}

// ---- one-art.ts ----
/** Saber swing geometry: centre from One's feet, radii, and the travelled arc in degrees (0 forward, 90 up). */
interface OneArc { x: number; y: number; rx: number; ry: number; from: number; to: number; thick: number; }
