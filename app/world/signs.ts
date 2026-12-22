import * as T from "three";
import type { Beads } from "./beads";
import { Assembly, box, clamp01, damp, iron, mix, rand, ring, rod, smooth, TAU } from "./kit";
import { cream, plaque } from "./letters";
import type { Frame, Station } from "./station";

// The menu on a phone: a signpost that is a ball screw. It grows out of the floor where the
// visitor stands, and the pages ride up its thread like nuts, turning until they face the
// visitor. It has no address on the map. The engine puts it down in front of the camera.

const SIZE = 0.66;
const ROW = 0.98;
const FOOT = 0.72; // height of the lowest sign
const REACH = 0.3; // the words begin this far from the axis
const RISE = 0.95; // seconds a sign needs to its place
const LATER = 0.075;
const TURNS = 1.2;
const LEAD = 0.42; // height of one turn of the thread

type Sign = { arm: T.Group; wide: number; y: number; angle: number; clock: number; hot: number };

export class Signs implements Station {
  readonly group = new T.Group();
  readonly w: number;
  readonly h: number;
  readonly center: T.Vector3;
  readonly pitch = 0.13;
  readonly yaw = -0.24;
  readonly hull: T.Vector3[] = [];
  readonly own = true;
  readonly rises = true;
  readonly signs: Sign[] = [];
  /** The sign under the finger, and the one that was chosen */
  hot = -1;
  chosen = -1;
  private readonly post = new T.Group();
  private readonly kit = new Assembly();
  private readonly tall: number;
  private on = false;
  private grown = 0;
  private time = 0;

  constructor(words: readonly string[], current: number) {
    this.tall = FOOT + (words.length - 1) * ROW + 0.95;
    this.post.add(rod(0.12, this.tall, iron, [0, this.tall / 2, 0], undefined, 40), rod(0.17, 0.09, cream, [0, this.tall + 0.03, 0], undefined, 40));
    this.kit.add(this.post);
    this.kit.add(rod(0.62, 0.07, iron, [0, 0.035, 0], undefined, 72), [0, -0.1, 0]);
    this.kit.add(ring(0.62, 0.02, cream, [0, 0.075, 0]), [0, -0.1, 0]);
    this.group.add(this.kit.group);
    let widest = 0;
    words.forEach((text, k) => {
      const { mesh, wide } = plaque(text, SIZE, k === current);
      const arm = new T.Group();
      mesh.position.x = REACH;
      arm.add(mesh, box(wide + 0.16, 0.045, 0.07, cream, [REACH + wide / 2 - 0.06, -0.035, 0]));
      // The nut
      arm.add(rod(0.255, 0.3, cream, [0, 0.12, 0], undefined, 48), ring(0.255, 0.018, iron, [0, 0.27, 0]), ring(0.255, 0.018, iron, [0, -0.03, 0]));
      this.group.add(arm);
      widest = Math.max(widest, wide);
      this.signs.push({ arm, wide, y: FOOT + (words.length - 1 - k) * ROW, angle: [-0.1, 0.07, -0.05, 0.1, -0.07][k % 5], clock: 0, hot: 0 });
    });
    const right = REACH + widest;
    this.w = right / 2 + 0.2;
    this.h = this.tall / 2;
    this.center = new T.Vector3(right / 2 - 0.1, this.tall / 2, 0);
    for (const y of [0, this.tall]) for (const x of [-0.3, right + 0.05]) this.hull.push(new T.Vector3(x, y, 0.1));
  }
  open(on: boolean) {
    this.on = on;
    this.hot = -1;
    if (!on) return;
    this.chosen = -1;
    this.time = 0;
    this.grown = 0;
    this.signs.forEach((s) => (s.clock = 0));
  }
  get quick() {
    return this.signs.some((s) => s.clock > 0 && s.clock < 1);
  }
  tick(f: Frame) {
    const { signs } = this;
    this.time += f.dt;
    const n = signs.length;
    if (f.reduced) {
      this.grown = this.on ? 1 : 0;
    } else this.grown = clamp01(this.grown + (this.on ? 2.3 : -2) * f.dt);
    const high = Math.max(0.001, smooth(this.grown));
    this.kit.pose(Math.min(1, high * 1.4));
    this.post.scale.set(1, high, 1);
    this.post.position.y = 0;
    signs.forEach((s, k) => {
      const stay = k === this.chosen;
      // The one that goes highest goes first; the way down is shorter
      if (f.reduced) s.clock = this.on ? 9 : 0;
      else if (this.on && (this.chosen < 0 || stay)) s.clock = this.time > 0.12 + k * LATER ? s.clock + f.dt / RISE : 0;
      else s.clock = Math.max(0, Math.min(1, s.clock) - f.dt / 0.36);
      const u = smooth(s.clock);
      const late = (s.clock - 0.62) * RISE;
      // It arrives with some speed left, and the spring takes it out
      const swing = late > 0 && !f.reduced ? Math.exp(-5.2 * late) * Math.sin(9.5 * late) * 0.42 : 0;
      s.hot += ((k === this.hot || stay ? 1 : 0) - s.hot) * (f.reduced ? 1 : damp(12, f.dt));
      const sway = f.reduced ? 0 : Math.sin(this.time * 0.9 + k * 1.7) * 0.018;
      s.arm.visible = s.clock > 0.02;
      s.arm.position.y = mix(0.1 + ((n - 1 - k) / n) * 0.3, s.y, u) * mix(high, 1, u);
      s.arm.rotation.y = s.angle + (1 - u) * TURNS * TAU - swing + sway - s.hot * (stay ? 0.3 : 0.16);
      s.arm.scale.setScalar(Math.max(0.001, smooth(s.clock * (this.on && this.chosen < 0 ? 2.6 : 1.5))) * (1 + s.hot * (stay ? 0.24 : 0.07)));
    });
  }
  beads(b: Beads, f: Frame) {
    const top = this.tall * smooth(this.grown) - 0.08;
    const t = f.reduced ? 0 : this.time;
    // Two threads of balls. They climb while the screw turns.
    const per = 15;
    const each = Math.floor((this.tall / LEAD) * per);
    let i = 0;
    for (let e = 0; e < 2; e++) {
      for (let k = 0; k < each; k++, i++) {
        const s = ((k / each + t * 0.05) % 1) * this.tall;
        const a = (s / LEAD) * TAU + e * Math.PI - t * 1.1;
        const on = smooth((top - s) * 6) * smooth(s * 6);
        b.ball(i, Math.cos(a) * 0.155, s, -Math.sin(a) * 0.155, 0.078 * on, 2);
      }
    }
    // Rings on the floor that run outwards, like news of a visitor
    const rest = b.n - i;
    const rings = Math.floor(Math.sqrt(rest / 9));
    let left = rest;
    for (let r = 0; r < rings && left > 0; r++) {
      const m = Math.min(left, Math.round((rest * (r + 1.5)) / ((rings * (rings + 1)) / 2 + rings * 0.5)));
      left -= m;
      const far = 0.95 + (r / rings) * 5.4;
      const wave = Math.max(0, Math.sin(t * 2.6 - far * 1.9)) ** 3;
      const on = smooth(this.grown * 3 - (far / 6.4) * 2) * (1 - (r / rings) * 0.45);
      for (let k = 0; k < m; k++, i++) {
        const a = ((k + rand(r, 3)) / m) * TAU;
        b.ball(i, Math.cos(a) * far, 0.03 + wave * 0.13, Math.sin(a) * far, (0.03 + wave * 0.045) * on, 2);
      }
    }
    b.hide(i, 0, 0.1, 0);
  }
}
