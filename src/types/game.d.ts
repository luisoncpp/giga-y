// Ambient types for game.ts (no import/export: shared global scope).

/** One focusable pause-screen item with its screen rect: a weapon row, armor socket, heart strip, tank or system button. */
interface PauseItem {
  key: string; x: number; y: number; w: number; h: number;
  weapon?: number; id?: CollectibleId; hearts?: boolean; tank?: TankKind; cfg?: boolean; exit?: boolean; title?: boolean; leave?: boolean; label?: string;
}

/** One row of the config screen (tab header, an action binding row, reset, back). */
interface ConfigRow { tabs?: boolean; a?: ActionDef; coop?: boolean; reset?: boolean; back?: boolean; }

/** A stage-select portrait slot: a master stage, or the centre cell that returns to the base. */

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
