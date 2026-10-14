// Ambient types for stage data (levels.ts) and themes (themes.ts). No import/export.

/** Tile glyph -> tile id table in levels.ts (TILE_CHARS). */
type TileChar = '#' | '=' | '^' | 'v' | '~' | 'i' | 'D';

/** blockOf() options: running-bond masonry. */
interface BlockOpts {
  ch: number; bw: number; step: number;
  base: string; light: string; dark: string; mortar: string; speck1: string; speck2: string;
  tone?: string; crack: string; crack2?: string; crackP: number;
}
/** panelOf() options: 32px machine panels. */
interface PanelOpts {
  base: string; light: string; dark: string; seam: string; bolt: string; vent: string;
  trace: string; traceD: string; lamp: string; speck: string;
}

/** depth: tiles to the nearest open cell (1 = exposed edge), capped at 3. */
type TerrainWallFn = (x: number, y: number, depth?: number) => string;
type TerrainTopFn = (x: number, y: number, ly: number) => string | null;
type TerrainTileFn = (x: number, y: number, lx: number, ly: number) => string;
type BgLayerFn = (p: Painter, w: number, h: number, R: () => number) => void;

interface ThemeTerrain {
  wall: TerrainWallFn;
  top: TerrainTopFn;
  /** null leaves the pixel transparent (open girders). */
  alt: (x: number, y: number, lx: number, ly: number) => string | null;
  ice?: TerrainTileFn;
  /** Alternate tiles are open girders: surfaces below them keep their top cap. */
  openAlt?: boolean;
}
/** Authored theme (THEMES entry); canvases are filled lazily by buildTheme(). */
type ThemeDef = {
  sky: string[]; spike: [string, string, string];
  /** Optional authored spike tile painter; replaces the generic spikes() drawn from `spike`. */
  spikeArt?: (p: Painter, down: boolean) => void;
  terrain: ThemeTerrain;
  far: BgLayerFn; mid: BgLayerFn;
  /** Far/mid strip height (default H); strips taller than the screen scroll vertically. */
  bgH?: number;
  built?: boolean;
  tiles?: { spike: HTMLCanvasElement; spikeD: HTMLCanvasElement };
  skyC?: HTMLCanvasElement; farC?: HTMLCanvasElement; midC?: HTMLCanvasElement;
  /** Optional detailed rear scenery, wrapped at 0.65 camera speed before terrain. */
  nearC?: HTMLCanvasElement;
  /** Cached near-layer poses selected by the read-only stage traversal clock. */
  nearFrames?: HTMLCanvasElement[];
};
/** buildTheme() result: all lazily-built canvases are present. */
type BuiltTheme = ThemeDef & {
  tiles: { spike: HTMLCanvasElement; spikeD: HTMLCanvasElement };
  skyC: HTMLCanvasElement; farC: HTMLCanvasElement; midC: HTMLCanvasElement;
};

type ExpansionKind = 'wind' | 'earth' | 'water' | 'nature' | 'gravity';
interface ExpansionPalette { sky: string[]; base: string; accent: string; far: string; mid: string; }
interface BgSize { w: number; h: number; R: () => number; }

/** [x, y, w, h, tileChar] rectangle in local/global tile coordinates. */
type TileRect = [number, number, number, number, string];
/** [x, y, markerChar] marker in tile coordinates. */
type TileMarker = [number, number, string];

/** A runtime 'platform' gimmick: authored with a full center/top/size path. */
type PlatformGimmick = LevelGimmick & Required<Pick<LevelGimmick, 'centerX0' | 'topY0' | 'centerX1' | 'topY1' | 'width' | 'height'>>;

/** LEVEL_DATA entry as authored: LevelDef plus authoring-only extras. */
interface StageDef extends LevelDef {
  campaign: StageCampaign & { compatibilityFinal?: boolean };
  gates?: (Omit<LevelGate, 'open'> & { style?: string })[];
}
