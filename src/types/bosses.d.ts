// Ambient types for bosses.ts / bosses2.ts / boss-registry.ts (no import/export: shared global scope).

/** ROOM(): boss-arena bounds in world coordinates. */
interface BossRoom { l: number; r: number; mid: number; floor: number; top: number; }

// Per-boss sprite bags (SPR.boss.<key>), built lazily by the *Sprites() functions.
interface GoliathSprites {
  idle: Sprite; walk0: Sprite; walk1: Sprite; shoot: Sprite; crouch: Sprite;
  warnWalk: Sprite; warnCannon: Sprite; warnMissile: Sprite; warnJump: Sprite;
}
interface MantisSprites {
  idle: Sprite; hop: Sprite; slash: Sprite; throw: Sprite; hurt: Sprite;
  warnHop: Sprite; warnSlash: Sprite; warnCrescent: Sprite; warnLeap: Sprite;
}
interface TortoiseSprites {
  idle: Sprite; walk: Sprite; shoot: Sprite; stomp: Sprite; shell0: Sprite; shell1: Sprite;
  warnSpikes: Sprite; warnSpinOpen: Sprite; warnSpin: Sprite; warnStomp: Sprite;
}
/** head/open: closed and open jaws; hurt: stunned head. seg/tail: first body ring and calm tail; body/hot: the 8 graduated, alternating
 *  body rings (calm and charged); tailHot: charged tail. Body and tail sprites are centred on their 12x12 hitbox, the head on its 22x18 one. */
interface SerpentSprites { head: Sprite; open: Sprite; hurt: Sprite; seg: Sprite; tail: Sprite; body: Sprite[]; hot: Sprite[]; tailHot: Sprite; }
interface ZenithSprites { idle: Sprite; cast: Sprite; dash: Sprite; float: Sprite; hurt: Sprite; }
interface ZenithFirstSprites { idle: Sprite; ready: Sprite; dash: Sprite; cast: Sprite; orbit: Sprite; hurt: Sprite; }
interface ZenithSecondSprites { idle: Sprite; cast: Sprite; dash: Sprite; float: Sprite; hurt: Sprite; }
/** SPR.boss: filled lazily; each key exists once its *Sprites() function has run. */
interface BossSpriteCatalog {
  goliath?: GoliathSprites; mantis?: MantisSprites; tortoise?: TortoiseSprites;
  serpent?: SerpentSprites; zenith?: ZenithFirstSprites; zenithSecond?: ZenithSecondSprites;
}

/** Every concrete boss is constructed with the spawn x only. */
type BossCtor = new (x: number) => Boss;

/** BOSS_DISPLAY entry (boss-registry.ts); ctor is also mirrored into BOSS_TYPES. */
interface BossDisplay {
  ctor?: BossCtor; name: string; theme: string;
  // sprite/portraitY are absent on the warden/architect stubs; the roster UI only reads them for launchable bosses.
  sprite: () => Sprite;
  // Stage reveals use a native-scale gameplay pose; `sprite` remains the compact menu bust.
  introSprite?: () => Sprite;
  // Band-relative y of the reveal sprite's anchor (default 80). Set it when the pose's art is not centred on that line.
  introOffsetY?: number;
  reveal: boolean; portraitY: number; introY: number;
}
/** registerBoss() argument: definitions merge into the existing entry, so any field may be partial. */
type BossDefinition = Partial<BossDisplay>;

/** shape of the opts the Zenith orb shots carry in EShot.o (orbitOrb). */
interface OrbitOrbOpts extends EShotOpts { boss: Boss; a: number; launch: number; }
/** opts of the Glacier Tortoise falling icicles (fallingIcicle / drawFallingIcicle). */
interface IcicleOpts extends EShotOpts { delay: number; markX: number; }
