import type * as T from "three";
import type { Beads } from "./beads";
import type { Slab } from "./kit";

/** What a scene is told on every frame. Lengths are in the scene's own units. */
export type Frame = {
  t: number;
  dt: number;
  /** 0 taken apart, 1 standing */
  p: number;
  /** How far the visitor has walked away from the scene, 0 to 1 */
  gone: number;
  /** Which of the section's steps the visitor is at, and the way through the whole section, 0 to 1 */
  at: number;
  through: number;
  /** Pointer on the scene's floor */
  px: number;
  pz: number;
  hover: boolean;
  moved: boolean;
  down: boolean;
  /** Where the pointer points, in the scene's own space */
  ray: T.Ray | null;
  /** The slider that belongs to the scene, 0 to 1, or null when nobody has touched it */
  value: number | null;
  reduced: boolean;
  data: DOMStringMap;
};

/** One 3D scene. It stands somewhere in the world and explains the text next to it. */
export interface Station {
  readonly group: T.Group;
  /** Half of the width and height that must stay in view, and the point in the middle of it */
  readonly w: number;
  readonly h: number;
  readonly center: T.Vector3;
  /** Points that must all stay in view. More exact than w and h. */
  readonly hull?: readonly T.Vector3[];
  /** Let the world measure the hull from the finished model and its beads */
  readonly snug?: boolean;
  /** Where the visitor looks at it from: angle above the floor, and around the scene */
  readonly pitch: number;
  readonly yaw: number;
  /** Rearrange for a narrow or a wide view */
  fit?(aspect: number): void;
  /** The middle of the view at a certain step, for scenes the visitor walks along */
  focus?(at: number, data?: DOMStringMap): T.Vector3;
  /** A click on the scene. True when something answered it. */
  press?(ray: T.Ray): boolean;
  /** Places for labels: elements with data-pin="0", "1" and so on inside the section */
  readonly pins?: readonly T.Vector3[];
  /** The project screen that stands in the scene, and everything that opens a page when clicked */
  readonly slab?: Slab;
  readonly doors?: readonly T.Object3D[];
  /** The scene answers the pointer itself, so the beads do not step aside for it */
  readonly own?: boolean;
  /** The model goes up behind the menu, so the ground closes there */
  readonly rises?: boolean;
  /** Something thin moves fast right now, so its shadow has to be drawn on every frame */
  readonly quick?: boolean;
  /** Work that has to be done before the scene can be shown */
  ready?(): Promise<unknown>;
  tick(f: Frame): void;
  beads(b: Beads, f: Frame): void;
  /** Values for the page to print */
  note?(): object;
}
