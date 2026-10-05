// Ambient types for game.ts (no import/export: shared global scope).

/** One row of the pause menu; which fields are set depends on the tab (weapons / equipment+tanks / system). */
interface PauseRow {
  weapon?: number; id?: CollectibleId; label?: string; help?: string; tank?: TankKind; cfg?: boolean; exit?: boolean;
}

/** One row of the config screen (tab header, an action binding row, reset, back). */
interface ConfigRow { tabs?: boolean; a?: ActionDef; reset?: boolean; back?: boolean; }

/** A stage-select portrait slot: a master stage, or the fortress centre. */
interface StageSlot { stage?: string; key?: ProgressField; boss?: string; fortress?: boolean; }

/** Parallax star and weather particle. */
interface StarPoint { x: number; y: number; s: number; }
interface WeatherPoint extends StarPoint { p: number; }

/** Per-state [update, draw] handler pair used by the main loop. */
type StateHandlers = [() => void, () => void];

/** Entity markers read by the play loop (declaration-merged into Entity). */
interface Entity {
  permanent?: boolean;
  collect?(p: Player): void;
  dmg?: number;
}

/** Fields only set on the weapon-get demo shot (G.rewardDemo); declaration-merged into class PShot. */
interface PShot { demoAge: number; until: number; }
