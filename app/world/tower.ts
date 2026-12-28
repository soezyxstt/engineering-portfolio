import * as T from "three";
import type { Beads } from "./beads";
import { alu, Assembly, carbon, clamp, clamp01, damp, iron, mesh, mix, rand, ring, rod, smooth, TAU } from "./kit";
import { cream, white, Words } from "./letters";
import type { Frame, Station } from "./station";

// A few people around a table, and what they talk about. On the table stands the model of a
// tower. Behind them the same tower is being built, too big for the picture: solid at the foot,
// a drawing at the top. Every piece of it leaves from the table.
//
// The tower is a hyperboloid like the ones of Shukhov (1896): it is curved, and all of its
// members are straight.
const SIDES = 20;
const TIERS = 13;
const TALL = 2.5; // height of a tier
const WAIST = 4.1; // radius where it is narrowest
const LOW = 15; // height of the waist
const LEAN = 0.31;
const N = SIDES * TIERS * 2;
const DONE = 1; // tiers that always stand
const FIRST = 1.6; // how far it is when the visitor comes, in tiers
const LAST = 7.5;
const BACK = -15; // how far behind the table it stands
const MINI = 0.036; // scale of the model
const STAGE = 0.62; // they stand on a deck, above the words
const TOP = STAGE + 0.52; // height of the table
const WAY = 2.2; // a piece is in the air while the tower grows by this many tiers

const radius = (y: number) => Math.sqrt(WAIST * WAIST + (LEAN * (y - LOW)) ** 2);
const node = (tier: number, k: number, out: T.Vector3) => {
  const a = ((k + (tier % 2) / 2) / SIDES) * TAU;
  const y = tier * TALL;
  return out.set(Math.cos(a) * radius(y), y, Math.sin(a) * radius(y));
};

type Person = { o: T.Group; head: T.Object3D; arm: T.Object3D; lift: number; seed: number };
/** One unit tall */
export function person(coat: T.Material, legs: T.Material, points: boolean): Person {
  const o = new T.Group();
  for (const s of [-1, 1]) {
    o.add(mesh(new T.CylinderGeometry(0.058, 0.04, 0.47, 16), legs, [s * 0.062, 0.235, 0]));
    o.add(mesh(new T.SphereGeometry(0.045, 16, 10).scale(1, 0.6, 1.7), legs, [s * 0.064, 0.022, 0.03]));
  }
  const cut = [[0, 0.4], [0.118, 0.4], [0.124, 0.47], [0.112, 0.58], [0.138, 0.72], [0.128, 0.79], [0.06, 0.835], [0.04, 0.87], [0, 0.88]];
  o.add(mesh(new T.LatheGeometry(cut.map(([x, y]) => new T.Vector2(x, y)), 32).scale(1.12, 1, 0.72), coat));
  const head = new T.Group();
  head.position.y = 0.925;
  head.add(mesh(new T.SphereGeometry(0.073, 24, 18).scale(0.92, 1.14, 1), coat === white ? cream : white));
  o.add(head);
  const limb = (s: number, bend: number) => {
    const a = new T.Group();
    a.position.set(s * 0.158, 0.765, 0);
    const lower = new T.Group();
    lower.position.y = -0.2;
    lower.rotation.x = bend;
    lower.add(mesh(new T.CapsuleGeometry(0.029, 0.17, 6, 12), coat, [0, -0.1, 0]));
    a.add(mesh(new T.CapsuleGeometry(0.035, 0.17, 6, 12), coat, [0, -0.09, 0]), lower);
    o.add(a);
    return a;
  };
  limb(-1, -0.9).rotation.set(-0.25, 0, -0.12);
  const arm = limb(1, points ? -0.12 : -1.1);
  arm.rotation.z = 0.1;
  return { o, head, arm, lift: points ? -2.25 : -0.55, seed: 0 };
}

export class Tower implements Station {
  readonly own = true;
  readonly rises = true;
  readonly group: T.Group;
  w = 4;
  h = 3.4;
  readonly center = new T.Vector3(0, 2.7, 0);
  // The eyes of somebody who stands with them, looking up
  readonly pitch = -0.15;
  readonly yaw = 0.16;
  hull: T.Vector3[] = [];
  private readonly kit = new Assembly();
  private readonly people: Person[] = [];
  private readonly rings: T.Mesh[] = [];
  private readonly plan: T.LineSegments;
  private readonly far = new T.Group();
  private words?: Words;
  private narrow?: boolean;
  /** Both ends of every member, and its turn in the building, in tiers */
  private readonly mid = new Float32Array(N * 3);
  private readonly dir = new Float32Array(N * 3);
  private readonly long = new Float32Array(N);
  private readonly turn = new Float32Array(N);
  /** How far each one is pushed out by the pointer */
  private readonly loose = new Float32Array(N);
  private built = FIRST;
  private clock = 0;
  private still = false;
  private readonly spot = new T.Vector3();

  constructor(private readonly text: string) {
    this.group = this.kit.group;
    const [a, b] = [new T.Vector3(), new T.Vector3()];
    const lines: number[] = [];
    for (let i = 0; i < N; i++) {
      const tier = Math.floor(i / (SIDES * 2));
      const k = Math.floor(i / 2) % SIDES;
      node(tier, k, a);
      // Up to the left or up to the right
      node(tier + 1, k + (tier % 2 ? (i % 2 ? 1 : 0) : i % 2 ? 0 : -1), b);
      lines.push(...a.toArray(), ...b.toArray());
      this.long[i] = a.distanceTo(b);
      this.mid.set([(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], i * 3);
      b.sub(a).normalize();
      this.dir.set([b.x, b.y, b.z], i * 3);
      this.turn[i] = tier + (((k * 7) % SIDES) + (i % 2) * 0.5) / SIDES;
    }
    // What is still only drawn
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
    this.plan = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xffd9c4, transparent: true, opacity: 0.4, fog: false }));
    this.far.add(this.plan);
    this.far.position.z = BACK;
    this.group.add(this.far);
    // The foot is closed already
    const wall = Array.from({ length: 13 }, (_, k) => {
      const y = (k / 12) * TALL * DONE;
      return new T.Vector2(radius(y) - 0.22, y);
    });
    const foot = new T.Mesh(new T.LatheGeometry(wall, 96), new T.MeshStandardMaterial({ color: 0xd9835c, roughness: 0.75, side: T.DoubleSide }));
    foot.castShadow = foot.receiveShadow = true;
    this.far.add(foot);
    for (let k = 0; k <= TIERS; k++) {
      const m = ring(radius(k * TALL), k % 2 ? 0.05 : 0.09, white, [0, k * TALL, 0]);
      m.castShadow = false;
      this.rings.push(m);
      this.far.add(m);
    }

    // The deck, and the table with its model
    this.kit.add(mesh(new T.CylinderGeometry(1.85, 1.85, 0.1, 96), white, [0, STAGE - 0.05, 0]), [0, -0.6, 0], 0);
    this.kit.add(mesh(new T.CylinderGeometry(1.62, 1.7, STAGE - 0.1, 96), new T.MeshStandardMaterial({ color: 0x6f1d04, roughness: 0.8 }), [0, (STAGE - 0.1) / 2, 0]), [0, -0.6, 0], 0);
    // The table with its model
    this.kit.add(mesh(new T.CylinderGeometry(0.74, 0.74, 0.045, 72), white, [0, TOP - 0.022, 0]), [0, 0.8, 0], 0.3);
    this.kit.add(rod(0.06, TOP - STAGE, alu, [0, (TOP + STAGE) / 2 - 0.02, 0]), [0, -0.5, 0], 0.2);
    this.kit.add(mesh(new T.CylinderGeometry(0.34, 0.36, 0.03, 48), iron, [0, STAGE + 0.015, 0]), [0, -0.3, 0], 0.1);
    const around: [number, T.Material, T.Material, boolean][] = [[2.2, carbon, iron, false], [0.6, carbon, carbon, true], [-0.35, white, iron, false], [3.4, white, carbon, false]];
    for (const [k, [angle, coat, legs, points]] of around.entries()) {
      const p = person(coat, legs, points);
      const at = new T.Group();
      at.position.set(Math.cos(angle) * 1.22, STAGE, -Math.sin(angle) * 1.22);
      at.rotation.y = Math.atan2(-at.position.x, -at.position.z);
      // The one who points has turned to the tower
      if (points) at.rotation.y = Math.PI + 0.35;
      at.add(p.o);
      p.seed = k * 1.7;
      this.people.push(p);
      this.kit.add(at, [Math.cos(angle) * 1.6, 0, -Math.sin(angle) * 1.6], 0.35 + k * 0.1);
    }
  }

  fit(aspect: number) {
    const narrow = aspect < 1;
    if (narrow === this.narrow) return;
    this.narrow = narrow;
    const z = 2.3;
    this.words ??= new Words([{ text: this.text, size: this.text.length > 12 ? 0.52 : 0.62, y: 0.1, z }], true);
    this.group.add(this.words.group);
    const half = this.words.width / 2 + (narrow ? 0.3 : 0.1);
    this.far.position.x = narrow ? 1 : 3.4;
    // The tower is left out on purpose: it does not fit
    const top = narrow ? 4 : 5.2;
    this.hull = [[-half, -0.1, z], [half, -0.1, z], [-1.9, 0, 0], [1.9, 0, 0], [0, top, 0]].map(([a, b, c]) => new T.Vector3(a, b, c));
  }
  press(ray: T.Ray) {
    if (this.words?.touch(ray, true)) return true;
    return !this.still && this.push(ray, 3.4, 2.2);
  }
  /** Pieces near the pointer come loose, and find their place again. */
  private push(ray: T.Ray, reach: number, much: number) {
    const { spot, mid, loose } = this;
    let any = false;
    for (let i = 0; i < N; i++) {
      if (this.turn[i] > this.built) continue;
      spot.set(mid[i * 3] + this.far.position.x, mid[i * 3 + 1], mid[i * 3 + 2] + BACK);
      const near = 1 - ray.distanceToPoint(spot) / reach;
      if (near <= 0) continue;
      any = true;
      loose[i] = Math.max(loose[i], near * much);
    }
    return any;
  }

  tick(f: Frame) {
    const { words } = this;
    this.kit.pose(f.p);
    this.still = f.reduced;
    if (f.ray && f.moved) {
      words?.touch(f.ray, false);
      if (!f.reduced) this.push(f.ray, 2.2, 1.1);
    }
    words?.tick(f.dt);
    words?.pose(f.p);
    if (f.reduced) this.built = 4.2;
    else {
      // It grows, is looked at, and the upper part goes back to the table for another round
      if (f.p > 0.9) this.clock += f.dt;
      const c = this.clock % 34;
      const goal = c < 22 ? mix(FIRST, LAST, c / 22) : c < 26 ? LAST : FIRST;
      this.built += clamp(goal - this.built, -1.6 * f.dt, 1.2 * f.dt);
      for (let i = 0; i < N; i++) this.loose[i] *= 1 - damp(1.8, f.dt);
    }
    const up = smooth(f.p);
    (this.plan.material as T.LineBasicMaterial).opacity = 0.4 * up;
    this.plan.visible = up > 0.01;
    for (const [k, m] of this.rings.entries()) {
      const s = smooth(this.built - k - 0.4 + (k <= DONE ? 9 : 0)) * up;
      m.visible = s > 0.01;
      m.scale.set(s, s, 1);
    }
    const t = f.reduced ? 0 : f.t;
    for (const p of this.people) {
      const talk = 0.5 + 0.5 * Math.sin(t * 0.55 + p.seed);
      p.head.rotation.set(Math.sin(t * 0.9 + p.seed) * 0.09, Math.sin(t * 0.43 + p.seed * 2) * 0.4, 0);
      p.arm.rotation.x = p.lift + (Math.sin(t * 2.1 + p.seed) * 0.13 - 0.25) * smooth(talk * 2 - 0.8);
      p.o.rotation.y = Math.sin(t * 0.31 + p.seed) * 0.1;
    }
  }

  beads(b: Beads, f: Frame) {
    const { mid, dir, long, turn, loose, built } = this;
    const thick = b.n < 2500 ? 0.2 : 0.17;
    const up = smooth(f.p);
    const aside = this.far.position.x;
    for (let i = 0; i < N; i++) {
      const o = i * 3;
      const [mx, my, mz] = [mid[o], mid[o + 1], mid[o + 2]];
      // On the table, all of it
      const s = MINI * up;
      b.put(N + i, mx * s, TOP + my * s, mz * s, long[i] * s, 0.011, 0.011, turn[i] < built ? 2 : 1);
      b.aim(N + i, dir[o], dir[o + 1], dir[o + 2]);
      const u = clamp01((built + 1 - turn[i]) / WAY + (turn[i] < DONE ? 1 : 0)) * up;
      if (u <= 0) {
        b.put(i, mx * MINI, TOP + my * MINI, mz * MINI, 0, 0, 0, 2);
        continue;
      }
      // From its place in the model, in an arc, to its place in the tower
      const e = smooth(u);
      const out = loose[i] / radius(my);
      const side = (rand(i, 1) - 0.5) * 5 + ((i % 3) - 1) * 4;
      const arc = Math.sin(e * Math.PI);
      const x = mix(mx * MINI, mx * (1 + out) + aside, e) + side * arc * 0.55;
      const y = mix(TOP + my * MINI, my, e) + arc * 1.6;
      const z = mix(mz * MINI, mz * (1 + out) + BACK, e);
      const size = mix(MINI, 1, e ** 1.6);
      b.put(i, x, y, z, long[i] * size, thick * size, thick * size, 2);
      const spin = arc * (rand(i, 2) - 0.5) * 3;
      b.aim(i, dir[o] + spin, dir[o + 1], dir[o + 2] - spin * 0.6);
    }
    b.hide(N * 2, 0, TOP, 0);
  }
}
