import * as T from "three";
import { ArmRig, MM, R_PLATE } from "./arm";
import type { Beads } from "./beads";
import {
  alu, Assembly, box, carbon, clamp, copper, damp, iron, mesh, mix, rand, ring, rod, Slab, smooth, span, steel, TAU,
} from "./kit";
import type { Frame, Station } from "./station";

// The four featured projects share one bench: the real screen stands at the back, and on
// the floor in front of it a small machine shows what the product does.

const SCREEN_W = 3.5;
const SCREEN_H = SCREEN_W / 1.6;

abstract class Bench implements Station {
  readonly group: T.Group;
  readonly w: number;
  readonly h: number;
  readonly center: T.Vector3;
  readonly pitch = 0.47;
  readonly yaw: number = 0.3;
  protected readonly kit = new Assembly();
  readonly slab?: Slab;
  readonly hull?: readonly T.Vector3[];

  /**
   * Without a screenshot the machine stands alone, larger. `side` and `front` are how far the
   * machine reaches.
   */
  constructor(src?: string, side = 1.85, front = 2.2) {
    const lift = 0.32;
    this.group = this.kit.group;
    if (src) {
      this.slab = new Slab(src);
      this.slab.size(SCREEN_W, SCREEN_H, 0.07);
      const stand = new T.Group();
      this.slab.mesh.position.set(0, SCREEN_H / 2 + 0.1, 0);
      stand.add(this.slab.mesh, box(SCREEN_W * 0.62, 0.1, 0.34, alu, [0, 0.05, 0]), box(SCREEN_W * 0.62, 0.05, 0.12, copper, [0, 0.115, 0.1]));
      stand.add(box(SCREEN_W * 0.5, lift, 0.2, steel, [0, -lift / 2, 0]));
      stand.position.set(0, lift, -1);
      stand.rotation.x = -0.06;
      this.kit.add(stand, [0, 1.3, -1.2]);
      this.w = 2.16;
      this.h = 1.86;
      this.center = new T.Vector3(0, 0.9, 0.25);
      const half = SCREEN_W / 2;
      const top = lift + SCREEN_H + 0.1;
      this.hull = [[-half, top, -1.13], [half, top, -1.13], [-half, lift, -1], [half, lift, -1], [-side, 0, front], [side, 0, front]].map((p) => new T.Vector3(...p));
    } else {
      this.w = 2.1;
      this.h = 1.35;
      this.center = new T.Vector3(0, 0.3, 0.85);
    }
  }
  get doors() {
    return this.slab ? [this.slab.mesh] : [];
  }
  abstract tick(f: Frame): void;
  abstract beads(b: Beads, f: Frame): void;
}

// ------------------------------------------------------------------ Zyx Academy
// An open textbook. Every page that turns brings another function, which grows above the
// book over the z, y and x axes the academy is named after.
const PAGE = { w: 1.46, d: 1.86, z: 1.28, lines: 15 };
/** One page takes this long: the surface goes, the page turns, the next surface comes */
const TURN = 9;
const SHEET = { from: 0.95, long: 2.2 };
/** How high the paper lies above the cover, from the spine at 0 to the edge at 1 */
const paperAt = (s: number) => 0.055 + 0.29 * Math.pow(s, 0.42) * Math.pow(1.0001 - s, 0.62);
type Word = readonly [s: number, z: number, w: number, d: number, tone: number];
/**
 * The words of a page: a heading, paragraphs, and a line with a formula in the middle. They come
 * in short pieces that follow the paper, or their ends would stick out of a page that bends.
 */
const page = (id: number): Word[] => {
  const out: Word[] = [];
  const lay = (x: number, z: number, w: number, d: number, tone: number) => {
    const n = Math.ceil(w / 0.06);
    for (let k = 0; k < n; k++) out.push([x + ((k + 0.5) / n) * w, z, w / n + 0.002, d, tone]);
  };
  const formula = 4 + Math.floor(rand(id, 1) * 6);
  for (let row = 0; row < PAGE.lines; row++) {
    const z = ((row + 0.9) / (PAGE.lines + 0.8) - 0.5) * PAGE.d;
    if (row === 1 || row === formula - 1 || row === formula + 1) continue;
    if (row === 0 || row === formula) {
      const w = row ? 0.34 + rand(id, 3) * 0.2 : 0.26 + rand(id, 2) * 0.3;
      lay(row ? 0.5 - w / 2 : 0.1, z, w, row ? 0.07 : 0.085, 1);
      continue;
    }
    const end = row === PAGE.lines - 1 || row === formula - 2 ? 0.55 : 0.9;
    for (let x = 0.1, k = 0; x < end; k++) {
      const w = Math.min(end - x, 0.045 + rand(id * 31 + row, k) * 0.12);
      if (w > 0.02) lay(x, z, w, 0.038, -0.85);
      x += w + 0.026;
    }
  }
  return out;
};
const SURFACES: readonly ((x: number, z: number, t: number) => number)[] = [
  // A ripple, a saddle, hills, a standing wave, a monkey saddle
  (x, z, t) => Math.cos(8.4 * Math.hypot(x, z) - t * 1.8) * Math.exp(-1.7 * (x * x + z * z)),
  (x, z, t) => {
    const a = t * 0.35;
    const [u, v] = [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
    return (u * u - v * v) * 0.8;
  },
  (x, z, t) => 0.95 * Math.exp(-7 * ((x - 0.4) ** 2 + (z + 0.3) ** 2)) + (0.7 + 0.12 * Math.sin(t)) * Math.exp(-9 * ((x + 0.45) ** 2 + (z - 0.35) ** 2)) - 0.75 * Math.exp(-6 * ((x + 0.2) ** 2 + (z + 0.4) ** 2)),
  (x, z, t) => Math.sin(x * Math.PI * 1.5) * Math.cos(z * Math.PI * 1.5) * Math.cos(t * 1.5) * 0.75,
  (x, z, t) => {
    const a = Math.atan2(z, x) + t * 0.25;
    return Math.min(1.1, Math.hypot(x, z)) ** 3 * Math.cos(3 * a) * 0.85;
  },
];
const paper = new T.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.9, metalness: 0, side: T.DoubleSide });
export class Book extends Bench {
  readonly yaw = 0.36;
  private clock = 0;
  private readonly bend = 44;
  private readonly leaf: T.Mesh;
  private readonly shade: T.Mesh;
  /** The curve of the turning page: x, y and the direction, from the spine out */
  private readonly curve = Array.from({ length: 45 }, () => [0, 0, 0]);
  private readonly words = new Map<number, Word[]>();

  constructor(src?: string) {
    super(src, 1.85, 2.4);
    const { w, d, z } = PAGE;
    this.kit.add(box(w * 2 + 0.12, 0.035, d + 0.1, copper, [0, 0.018, z]), [0, -0.4, 0.5], 0);
    for (const e of [-1, 1]) {
      const q = new T.Shape().moveTo(0, 0.034);
      for (let k = 0; k <= 30; k++) q.lineTo((e * k * w) / 30, paperAt(k / 30));
      q.lineTo(e * w, 0.034);
      const body = mesh(new T.ExtrudeGeometry(q, { depth: d, bevelEnabled: false }).translate(0, 0, z - d / 2), paper);
      this.kit.add(body, [e * 0.9, 0.5, 0], 0.15);
    }
    const g = new T.PlaneGeometry(1, d, this.bend, 1);
    this.leaf = new T.Mesh(g, paper);
    this.leaf.frustumCulled = false;
    // A sheet this thin would throw flickering shadows on itself. A copy just below it, which
    // nobody sees, throws the shadow on the book instead.
    this.shade = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }));
    this.shade.frustumCulled = false;
    this.shade.castShadow = true;
    this.shade.position.y = -0.045;
    this.group.add(this.leaf, this.shade);
    const [ox, oz] = [-1.82, 2.46];
    const tip = (at: [number, number, number], turn: [number, number, number]) => {
      const c = new T.Mesh(new T.ConeGeometry(0.04, 0.13, 20), copper);
      c.position.set(...at);
      c.rotation.set(...turn);
      c.castShadow = true;
      this.kit.add(c, [0, 0.6, 0], 0.7);
    };
    this.kit.add(rod(0.014, 3.6, iron, [0, 0.02, oz], [0, 0, Math.PI / 2]), [-1, 0, 0], 0.2);
    this.kit.add(rod(0.014, 2.4, iron, [ox, 0.02, oz - 1.2], [Math.PI / 2, 0, 0]), [0, 0, 1], 0.3);
    this.kit.add(rod(0.014, 1.1, iron, [ox, 0.55, oz]), [0, 1, 0], 0.4);
    tip([1.85, 0.02, oz], [0, 0, -Math.PI / 2]);
    tip([ox, 0.02, oz - 2.45], [-Math.PI / 2, 0, 0]);
    tip([ox, 1.15, oz], [0, 0, 0]);
  }
  private get turn() {
    return clamp(((this.clock % TURN) - SHEET.from) / SHEET.long, 0, 1);
  }
  get quick() {
    return this.leaf.visible;
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    const still = f.p > 0.97;
    if (!f.reduced && still) this.clock += f.dt;
    // Whoever walks on does not see a page hang in the air
    if (!still && this.turn > 0 && this.turn < 1) this.clock = Math.floor(this.clock / TURN) * TURN + SHEET.from + SHEET.long;
    const k = this.turn;
    this.leaf.visible = this.shade.visible = still && k > 0 && k < 1 && !f.reduced;
    if (!this.leaf.visible) return;
    // The outer edge goes first and the rest of the sheet follows
    const { w, d, z } = PAGE;
    const at = this.leaf.geometry.attributes.position as T.BufferAttribute;
    let [x, y] = [0, 0];
    for (let i = 0; i <= this.bend; i++) {
      const s = i / this.bend;
      const q = clamp(k * 1.28 - (1 - s) * 0.28, 0, 1);
      const a = Math.PI * q * q * (3 - 2 * q);
      const flat = Math.abs(Math.cos(a));
      if (i) {
        x += (Math.cos(a) * w) / this.bend;
        y += (Math.sin(a) * w) / this.bend;
      }
      const c = this.curve[i];
      c[0] = x;
      // Always clear of the pages below, or their lines would show through
      c[1] = Math.max(y + mix(0.055, paperAt(s), flat), paperAt(Math.min(1, Math.abs(x) / w))) + 0.011;
      at.setXYZ(i, c[0], c[1], z - d / 2);
      at.setXYZ(i + this.bend + 1, c[0], c[1], z + d / 2);
    }
    for (let i = 0; i <= this.bend; i++) {
      const a = this.curve[Math.max(0, i - 1)];
      const b = this.curve[Math.min(this.bend, i + 1)];
      const dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
      // Half a turn is the same as half a turn back. Without this, words on a page that comes down twist.
      const last = i ? this.curve[i - 1][2] : 0;
      this.curve[i][2] = dir + Math.round((last - dir) / TAU) * TAU;
    }
    at.needsUpdate = true;
    this.leaf.geometry.computeVertexNormals();
  }
  private text(id: number) {
    let t = this.words.get(id);
    if (!t) this.words.set(id, (t = page(id)));
    return t;
  }

  beads(b: Beads, f: Frame) {
    const { w, z } = PAGE;
    const k = f.reduced ? 1 : this.turn;
    const on = this.leaf.visible;
    const round = Math.floor(this.clock / TURN);
    // Page numbers repeat after a while, so the list stays short
    const no = (v: number) => (((v % 20) + 20) % 20) + 1;
    const first = round * 2 + (on || k <= 0 ? 0 : 2);
    const lay = (n: number, x: number, y: number, a: number, q: Word) => {
      b.put(n, x, y, z + q[1], q[2] * w, 0.004, q[3], q[4], 0);
      b.q[n * 4 + 2] = Math.sin(a / 2);
      b.q[n * 4 + 3] = Math.cos(a / 2);
    };
    const start = Math.min(520, Math.floor(b.n * 0.27));
    let i = 0;
    for (const e of [-1, 1]) {
      for (const q of this.text(no(e < 0 ? first : first + (on ? 3 : 1)))) {
        if (i >= start) break;
        const s = e < 0 ? 1 - q[0] : q[0];
        const slope = (paperAt(Math.min(1, s + 0.02)) - paperAt(Math.max(0, s - 0.02))) / (0.04 * w);
        lay(i++, e * s * w, paperAt(s) + 0.002, Math.atan(slope) * e, q);
      }
    }
    // The rest is the surface. It comes and goes where it stands, because dots that travel across
    // the lines of a page make them flicker.
    b.hide(i, 0, 0.1, z);
    const cols = Math.floor(Math.sqrt((b.n - start) * 1.3));
    const rows = Math.floor((b.n - start) / cols);
    const u = this.clock % TURN;
    const surface = u < 2 && !f.reduced ? SURFACES[(round + 4) % 5] : SURFACES[round % 5];
    const size = (1.86 / cols) * 0.86;
    for (let j = 0; j < cols * rows; j++) {
      const x = ((j % cols) / (cols - 1)) * 2 - 1;
      const y = (Math.floor(j / cols) / (rows - 1)) * 2 - 1;
      const far = Math.hypot(x, y) * 0.35;
      const up = f.reduced ? 1 : u < 2 ? 1 - span(u, 0.5 - far, 0.95 - far) : span(u, 3 + far, 3.8 + far);
      const v = surface(x, y, f.t);
      const d = size * up;
      b.put(start + j, x * 0.98, 0.86 + v * 0.36, 0.86 + y * 0.74, d, d, d, clamp(v * 1.5, -0.8, 1), 0.7);
    }
    // While a page turns the surface is away, and its beads carry the words on the page
    if (on) {
      let n = start + cols * rows;
      for (const side of [1, -1]) {
        for (const q of this.text(no(first + (side > 0 ? 1 : 2)))) {
          const s = (side > 0 ? q[0] : 1 - q[0]) * this.bend;
          const c = this.curve[Math.floor(s)];
          const c2 = this.curve[Math.min(this.bend, Math.floor(s) + 1)];
          const e = s % 1;
          const a = mix(c[2], c2[2], e);
          // Words that face the book could only show by sticking through the paper
          if (Math.cos(a) * side < -0.8) continue;
          if (n > b.n * 0.5) lay(--n, mix(c[0], c2[0], e) - Math.sin(a) * 0.005 * side, mix(c[1], c2[1], e) + Math.cos(a) * 0.005 * side, a, q);
        }
      }
    }
    b.hide(start + cols * rows, 0, 0.1, z);
  }
}

// ------------------------------------------------------------------ Tampiloka
// One set of blocks, four page templates. The blocks travel, the set never changes.
type Block = readonly [x: number, y: number, w: number, h: number, lift: number, tone: number];
// Page is 100 wide and 62 high, measured from the top left
const PAGES: readonly (readonly Block[])[] = [
  // Invitation: everything on a centred axis
  [[37, 3, 26, 2, 1, 0], [36, 9, 28, 21, 4, 1], [28, 34, 44, 6, 3, -1], [36, 43, 28, 2, 1, 0], [30, 48, 12, 6, 2, 0], [44, 48, 12, 6, 2, 0], [58, 48, 12, 6, 2, 0], [42, 57, 16, 4, 4, 1], [6, 10, 2, 44, 1, 0], [92, 10, 2, 44, 1, 0]],
  // Booking: a picture, then days to choose from
  [[3, 3, 94, 3, 1, 0], [3, 10, 38, 36, 4, 1], [46, 10, 34, 5, 3, -1], [46, 18, 50, 2, 1, 0], [46, 24, 15, 13, 2, 0], [63, 24, 15, 13, 2, 0], [80, 24, 16, 13, 2, 0], [80, 53, 16, 5, 4, 1], [46, 41, 50, 8, 2, 0], [3, 50, 38, 2, 1, 0]],
  // Cafe: a wide picture above the menu
  [[3, 3, 94, 3, 1, 0], [3, 9, 94, 22, 4, 1], [3, 35, 40, 5, 3, -1], [3, 43, 26, 2, 1, 0], [34, 43, 19, 16, 2, 0], [56, 43, 19, 16, 2, 0], [78, 43, 19, 16, 2, 0], [3, 54, 16, 5, 4, 1], [46, 35, 51, 2, 1, 0], [3, 48, 22, 2, 1, 0]],
  // School: message on the left, four entrances below
  [[3, 3, 94, 3, 1, 0], [56, 10, 41, 25, 4, 1], [3, 11, 46, 8, 3, -1], [3, 22, 40, 2, 1, 0], [3, 42, 21, 17, 2, 0], [27, 42, 21, 17, 2, 0], [51, 42, 21, 17, 2, 0], [3, 29, 16, 5, 4, 1], [75, 42, 22, 17, 2, 0], [3, 25, 32, 2, 1, 0]],
];
// What each template is for stands on its picture: rings, a calendar, a cup, a graduation cap.
// Places in the same units as the page, y up from it.
type Dot = [x: number, y: number, z: number, size: number, tone: number];
const GOLD = Math.PI * (3 - Math.sqrt(5));
const THINGS: readonly ((j: number, m: number) => Dot)[] = [
  (j, m) => {
    const e = j % 2 ? 1 : -1;
    const n = m / 2;
    const a = (Math.floor(j / 2) / n) * TAU;
    const c = j * 0.5 * GOLD;
    const rad = 8.4 + Math.cos(c) * 1.35;
    const [x, z] = [Math.cos(a) * rad, Math.sin(c) * 1.35];
    const t = e * 0.62;
    return [e * 5 + x * Math.cos(t) - z * Math.sin(t), 10.6 + Math.sin(a) * rad, x * Math.sin(t) + z * Math.cos(t), 1.25, e > 0 ? 1 : -0.85];
  },
  (j, m) => {
    const days = Math.floor((m * 0.74) / 35) * 35;
    const back = (x: number, y: number, z: number, size: number, tone: number): Dot => [x, 1.4 + y * 0.95, z - y * 0.3, size, tone];
    if (j < days) {
      const per = days / 35;
      const day = Math.floor(j / per);
      const wide = Math.ceil(Math.sqrt(per * 1.15));
      const k = j % per;
      const s = 3.1 / wide;
      const hot = day === 17;
      return back(((day % 7) - 3) * 3.75 + ((k % wide) - (wide - 1) / 2) * s, (4 - Math.floor(day / 7)) * 3.35 + Math.floor(k / wide) * s, hot ? 1.8 : 0, s, hot ? 1 : -0.8);
    }
    const k = j - days;
    const wide = Math.ceil(Math.sqrt((m - days) * 6.4));
    const s = 25.6 / wide;
    return back(((k % wide) - (wide - 1) / 2) * s, 17.4 + Math.floor(k / wide) * s, 0.3, s, 1);
  },
  (j, m) => {
    const u = j / m;
    if (u < 0.6) {
      const h = u / 0.6;
      const rad = 4.6 + 3.6 * Math.pow(h, 0.55);
      return [Math.cos(j * GOLD) * rad, 2 + h * 12, Math.sin(j * GOLD) * rad, 1.35, 1];
    }
    if (u < 0.7) {
      const a = ((u - 0.6) / 0.1 - 0.5) * 2.9;
      const rad = 3.6 + Math.cos(j * GOLD) * 0.8;
      return [7.2 + Math.cos(a) * rad, 8.4 + Math.sin(a) * rad, Math.sin(j * GOLD) * 0.8, 1.05, 1];
    }
    if (u < 0.8) {
      const rad = Math.sqrt((u - 0.7) / 0.1) * 7.4;
      return [Math.cos(j * GOLD) * rad, 12.4, Math.sin(j * GOLD) * rad, 1.3, -1];
    }
    if (u < 0.92) {
      const rad = 6 + Math.sqrt((u - 0.8) / 0.12) * 6.4;
      return [Math.cos(j * GOLD) * rad, 0.8 + (rad - 6) * 0.13, Math.sin(j * GOLD) * rad, 1.2, -0.8];
    }
    const k = (u - 0.92) / 0.08;
    return [((j % 3) - 1) * 3.4, 15.5 + k * 10, 0, 1.15 * (1 - k * 0.75), 2];
  },
  (j, m) => {
    const u = j / m;
    if (u < 0.64) {
      const side = Math.ceil(Math.sqrt(m * 0.64));
      const s = 19 / side;
      const [x, z] = [((j % side) - (side - 1) / 2) * s, (Math.floor(j / side) - (side - 1) / 2) * s];
      return [(x - z) * 0.7071, 12.6, (x + z) * 0.7071, s * 0.98, -1];
    }
    if (u < 0.88) return [Math.cos(j * GOLD) * 6.2, 3 + ((u - 0.64) / 0.24) * 9, Math.sin(j * GOLD) * 6.2, 1.45, -0.7];
    const k = (u - 0.88) / 0.12;
    // The cord runs over the edge and hangs down
    if (k < 0.45) return [(k / 0.45) * 12.6, 13.7, (k / 0.45) * 2.4, 0.8, 1];
    const d = (k - 0.45) / 0.55;
    const thick = d > 0.5 ? 0.8 : 0.1;
    return [12.8 + Math.cos(j * GOLD) * thick, 13.4 - d * 8.5, 2.4 + Math.sin(j * GOLD) * thick, 0.85, 1];
  },
];
export class Templates extends Bench {
  readonly yaw = 0.3;
  readonly pins = [new T.Vector3(0, 0, 2.8)];
  private clock = 0;
  private readonly tilt = new T.Matrix4();
  private readonly at = new T.Vector3();
  private readonly turn = new T.Quaternion();
  private readonly board: { w: number; h: number };

  constructor(src?: string) {
    super(src, 1.65, 2.6);
    const w = 3.1;
    const h = w * 0.62;
    this.board = { w, h };
    const desk = new T.Group();
    desk.add(box(w + 0.16, 0.07, h + 0.16, alu, [0, -0.05, 0]));
    desk.rotation.x = 0.5;
    desk.position.set(0, 0.56, 1.3);
    this.kit.add(desk, [0, 0.9, 1.2], 0.2);
    for (const x of [-1.2, 1.2]) this.kit.add(box(0.1, 0.82, 0.1, iron, [x, 0.42, 0.75]), [0, -0.8, 0], 0.5);
    this.tilt.compose(desk.position, this.turn.setFromEuler(desk.rotation), new T.Vector3(1, 1, 1));
  }
  private build(n: number) {
    // Share the beads between blocks by the average area a block needs
    const all = n;
    n -= this.solid = Math.floor(n * 0.34);
    this.things = THINGS.map((make) => Float32Array.from({ length: this.solid * 5 }, (_, i) => (i % 5 ? 0 : 0)).map((_, i, self) => {
      if (i % 5 === 0) make(i / 5, this.solid).forEach((v, k) => (self[i + k] = v));
      return self[i];
    }));
    const area = PAGES[0].map((_, k) => PAGES.reduce((s, p) => s + p[k][2] * p[k][3] * (k === 1 ? 0.45 : 1), 0) / 4 + 24);
    const total = area.reduce((a, v) => a + v, 0);
    this.grids = [];
    let i = 0;
    area.forEach((a, id) => {
      const m = id === area.length - 1 ? n - i : Math.round((a / total) * n);
      this.grids.push([i, m]);
      i += m;
    });
    this.solid = all - i;
  }
  private solid = 0;
  private things?: Float32Array[];
  private grids: [number, number][] = [];

  tick(f: Frame) {
    this.kit.pose(f.p);
    this.clock += f.reduced ? 0 : f.dt;
  }
  note() {
    return { page: Math.floor(this.clock / 4.2 + 0.12) % 4 };
  }
  beads(b: Beads, f: Frame) {
    if (!this.things) this.build(b.n);
    const c = this.clock / 4.2;
    const page = Math.floor(c) % 4;
    const A = PAGES[page];
    const B = PAGES[(page + 1) % 4];
    const { w, h } = this.board;
    const g = w / 100;
    this.grids.forEach(([start, m], id) => {
      const k = span(c % 1, 0.72 + id * 0.012, 0.9 + id * 0.012);
      const r = [0, 1, 2, 3, 4, 5].map((j) => mix(A[id][j], B[id][j], k));
      const hop = Math.sin(k * Math.PI) * (6 + (id % 3) * 4);
      // Tile the block with nearly square cells, whatever its shape is right now
      const cols = Math.max(1, Math.round(Math.sqrt((m * r[2]) / r[3])));
      const rows = Math.ceil(m / cols);
      const cw = r[2] / cols;
      const ch = r[3] / rows;
      for (let j = 0; j < m; j++) {
        const i = start + j;
        const x = r[0] + ((j % cols) + 0.5) * cw - 50;
        const y = r[1] + (Math.floor(j / cols) + 0.5) * ch - 31;
        const high = id === 1 ? 1.4 : r[4] * 0.95;
        this.at.set(x * g, (high / 2 + hop) * g, (y * g * h) / (62 * g)).applyMatrix4(this.tilt);
        b.put(i, this.at.x, this.at.y, this.at.z, cw * g * 0.88, high * g, ch * g * 0.88, id === 1 ? 0 : r[5], 0);
        const q = i * 4;
        b.q[q] = this.turn.x;
        b.q[q + 1] = this.turn.y;
        b.q[q + 2] = this.turn.z;
        b.q[q + 3] = this.turn.w;
      }
    });
    // The thing on the picture turns a little, and becomes the next one with the page
    const first = b.n - this.solid;
    const [one, two] = [this.things![page], this.things![(page + 1) % 4]];
    const mid = (q: Block) => [q[0] + q[2] / 2 - 50, q[1] + q[3] / 2 - 31];
    const [m1, m2] = [mid(A[1]), mid(B[1])];
    const yaw = -0.35 + (f.reduced ? 0 : Math.sin(f.t * 0.55) * 0.5);
    const [co, si] = [Math.cos(yaw), Math.sin(yaw)];
    const size = 1.36;
    for (let j = 0; j < this.solid; j++) {
      const a = j * 5;
      const late = rand(j, 1) * 0.07;
      const k = span(c % 1, 0.7 + late, 0.9 + late);
      const x = mix(one[a], two[a], k);
      let y = mix(one[a + 1], two[a + 1], k) + Math.sin(k * Math.PI) * (4 + rand(j, 2) * 8);
      const z = mix(one[a + 2], two[a + 2], k);
      const tone = mix(one[a + 3 + 1], two[a + 4], k);
      let drift = 0;
      if (tone > 1.5) {
        // Steam
        drift = Math.sin(y * 0.6 - f.t * 2.2 + j) * 1.2;
        y += f.reduced ? 0 : ((f.t * 1.4) % 1) * 0.6;
      }
      const s = mix(one[a + 3], two[a + 3], k) * g * size;
      this.at
        .set((mix(m1[0], m2[0], k) + (x * co + z * si) * size + drift) * g, (1.4 + y * size) * g, ((mix(m1[1], m2[1], k) * h) / 62) + (z * co - x * si) * size * g)
        .applyMatrix4(this.tilt);
      b.put(first + j, this.at.x, this.at.y, this.at.z, s, s, s, tone, 0.75);
      b.q.set([this.turn.x, this.turn.y, this.turn.z, this.turn.w], (first + j) * 4);
    }
  }
}

// ------------------------------------------------------------------ Pamoka Garut
// Ballots leave the audience and land on four stacks. All four always grow equally, so the
// scene never suggests a result.
const STACK = 30;
const RODS = [-1.32, -0.44, 0.44, 1.32];
export class Voting extends Bench {
  readonly yaw = -0.28;
  private clock = 0;
  constructor(src?: string) {
    super(src);
    this.kit.add(box(3.5, 0.09, 0.62, alu, [0, 0.045, 0.3]), [0, 0, 1], 0.1);
    RODS.forEach((x, k) => {
      this.kit.add(rod(0.03, 0.98, steel, [x, 0.55, 0.3]), [0, 1.2, 0], 0.3 + k * 0.1);
      this.kit.add(rod(0.05, 0.05, copper, [x, 1.05, 0.3]), [0, 1.6, 0], 0.4 + k * 0.1);
    });
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    this.clock += f.reduced ? 0 : f.dt;
  }
  beads(b: Beads, f: Frame) {
    const total = STACK * 4;
    const every = 0.13; // seconds between two votes
    const loop = total * every + 4;
    const u = f.reduced ? total * every * 0.7 : this.clock % loop;
    const clear = span(u, loop - 1.4, loop - 0.4);
    const seats = Math.min(b.n - total, 1500);
    for (let i = 0; i < total; i++) {
      const rodId = i % 4;
      const layer = Math.floor(i / 4);
      const from = this.seat(Math.floor(rand(i, 1) * seats));
      const go = span(u, i * every, i * every + 0.95) * (1 - clear);
      const lift = Math.sin(go * Math.PI) * 0.8;
      const y = 0.105 + layer * 0.029;
      b.put(
        i,
        mix(from[0], RODS[rodId], go), mix(from[1], y, go) + lift, mix(from[2], 0.3, go),
        0.34 * smooth(go * 3), 0.022, 0.24 * smooth(go * 3), layer % 5 === 4 ? 1 : 0.02, 0,
      );
      const spin = (rand(i, 3) - 0.5) * 0.3 + (1 - go) * 4;
      b.q[i * 4 + 1] = Math.sin(spin / 2);
      b.q[i * 4 + 3] = Math.cos(spin / 2);
    }
    for (let j = 0; j < seats; j++) {
      const [x, y, z] = this.seat(j);
      const wave = f.reduced ? 0 : Math.max(0, Math.sin(f.t * 1.6 - x * 1.4 + rand(j, 2) * 1.2)) ** 6 * 0.05;
      b.put(total + j, x, y + wave, z, 0.05, 0.075, 0.05, rand(j, 5) > 0.86 ? 1 : rand(j, 6) > 0.7 ? -0.8 : 0, 0.85);
    }
    b.hide(total + seats, 0, 0.1, 1.6);
  }
  /** Curved rows facing the stage. */
  private seat(j: number): [number, number, number] {
    const row = Math.floor(j / 75);
    const a = ((j % 75) / 74 - 0.5) * 1.5;
    const r = 2.6 + row * 0.082;
    return [Math.sin(a) * r * 0.98, 0.05, Math.cos(a) * r - 1.75];
  }
}

// ------------------------------------------------------------------ SCARA
// The tilt test from the thesis: base at 15 degrees, moving uphill. Distances where the
// arm stops are the measured means; the path between them is drawn schematically.
const TILT = (15 * Math.PI) / 180;
const START = [140, 45] as const;
const GOAL = [60, 155] as const;
const SHORT = { off: 97.77, on: 8.45 };
export class TiltTest extends Bench {
  readonly yaw = 0.42;
  private readonly rig = new ArmRig();
  private readonly plate = new T.Group();
  private readonly k = 0.42;
  private clock = 0;
  private on = false;
  private trail: [number, number][] = [];
  private hold = 0;
  constructor(src?: string) {
    super(src);
    const { k, plate, rig } = this;
    const side = R_PLATE * 2 * k * 0.98;
    // The wedge under the base
    const wedge = new T.Shape();
    wedge.moveTo(0, 0);
    wedge.lineTo(side, 0);
    wedge.lineTo(side, Math.tan(TILT) * side);
    wedge.closePath();
    for (const x of [-side / 2 + 0.02, side / 2 - 0.12]) {
      const g = new T.Mesh(new T.ExtrudeGeometry(wedge, { depth: 0.1, bevelEnabled: false }), carbon);
      g.rotation.y = Math.PI / 2;
      g.position.set(x, 0.02, side / 2 + 0.72);
      g.castShadow = g.receiveShadow = true;
      this.kit.add(g, [0, -0.8, 0.4], 0.1);
    }
    plate.add(box(side + 0.1, 0.05, side + 0.1, alu, [0, -0.035, 0]));
    rig.group.scale.setScalar(k);
    // The robot faces uphill
    rig.group.position.z = 0;
    plate.add(rig.group);
    plate.rotation.x = TILT;
    plate.position.set(0, 0.04 + (Math.sin(TILT) * side) / 2, 0.72);
    const goal = ring(0.085, 0.012, copper, [GOAL[0] * MM * k, 0.012, -GOAL[1] * MM * k]);
    plate.add(goal);
    this.kit.add(plate, [0, 1, 0.6], 0.3);
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    const T0 = 5.2;
    this.clock += f.reduced ? 0 : f.dt;
    if (f.value !== null) {
      const want = f.value > 0.5;
      if (want !== this.on) {
        this.on = want;
        this.clock = 0;
        this.trail = [];
      }
    }
    if (this.clock > T0) {
      this.clock = 0;
      this.trail = [];
      if (f.value === null) this.on = !this.on;
    }
    const len = Math.hypot(GOAL[0] - START[0], GOAL[1] - START[1]);
    const reach = 1 - SHORT[this.on ? "on" : "off"] / len;
    // Without compensation the arm slows down long before the target
    const run = f.reduced ? 1 : span(this.clock, 0.7, this.on ? 3.4 : 2.6);
    const at = run * reach;
    const x = mix(START[0], GOAL[0], at) * MM;
    const z = -mix(START[1], GOAL[1], at) * MM;
    this.hold = f.reduced ? 1 : span(this.clock, this.on ? 3.4 : 2.6, 3.9);
    this.rig.aim(x, z, f.reduced ? 1 : damp(this.clock < 0.7 ? 8 : 40, f.dt));
    this.rig.set(1 - f.p, f.dt, run > 0);
    this.plate.updateMatrix();
    this.pins[0].set(GOAL[0] * MM * this.k + 0.3, 0.34, -GOAL[1] * MM * this.k).applyMatrix4(this.plate.matrix);
  }
  /** Stands where the arm should have been */
  readonly pins = [new T.Vector3()];
  note() {
    return { on: this.on, labels: [this.hold > 0.5 ? SHORT[this.on ? "on" : "off"] + " mm" : ""] };
  }
  beads(b: Beads) {
    const m = this.plate.matrix;
    this.plate.updateMatrix();
    const q = this.plate.quaternion;
    const k = this.k * MM;
    const v = new T.Vector3();
    const dx = GOAL[0] - START[0];
    const dy = GOAL[1] - START[1];
    const len = Math.hypot(dx, dy);
    const done = (this.on ? 1 - SHORT.on / len : 1 - SHORT.off / len) * (this.clock < 0.7 ? 0 : 1);
    const cols = Math.floor(Math.sqrt(Math.min(b.n, 2800)));
    const step = (R_PLATE * 2 * 0.94) / cols / MM; // millimetres
    let i = 0;
    for (let a = 0; a < cols; a++) {
      for (let c = 0; c < cols; c++) {
        const x = (a - (cols - 1) / 2) * step;
        const y = (c - (cols - 1) / 2) * step;
        // Distance to the test line, and how far along it this bead lies
        const along = ((x - START[0]) * dx + (y - START[1]) * dy) / (len * len);
        const off = Math.abs((x - START[0]) * dy - (y - START[1]) * dx) / len;
        const onLine = off < step * 0.62 && along > -0.01 && along < 1;
        const passed = onLine && along < Math.min(done, this.progress());
        const gap = onLine && along >= done && this.hold > 0;
        const r = Math.hypot(x, y);
        const h = passed ? 0.05 : gap ? 0.02 + this.hold * 0.16 : 0.012;
        const size = r < 26 || r > 170 ? 0 : step * k * (onLine ? 0.86 : 0.42);
        v.set(x * k, h / 2, -y * k).applyMatrix4(m);
        b.put(i, v.x, v.y, v.z, size, size ? h : 0, size, passed ? -1 : gap ? this.hold : onLine ? 0.25 : 0, 0);
        b.q.set([q.x, q.y, q.z, q.w], i * 4);
        i++;
      }
    }
    b.hide(i, 0, 0.3, 0.7);
  }
  private progress() {
    const len = Math.hypot(GOAL[0] - START[0], GOAL[1] - START[1]);
    const [x, z] = this.rig.tip();
    return 1 - Math.hypot(x / MM - GOAL[0], -z / MM - GOAL[1]) / len;
  }
}

// ------------------------------------------------------------------ IIoT conveyor
// Two rings turning against each other at the speeds shown in the interface, 10 and 15 rpm.
// Two linear actuators pass metal parts between them, triggered by proximity sensors.
const OUT = 1.62;
const INN = 1.0;
type Puck = { ring: 0 | 1; slot: number; metal: boolean; move: number; o: T.Mesh };
export class Conveyor implements Station {
  readonly group: T.Group;
  readonly w = 2.5;
  readonly h = 2.05;
  readonly center = new T.Vector3(0, 0.72, -0.5);
  readonly pitch = 0.5;
  readonly yaw = 0.2;
  readonly slab?: Slab;
  private readonly kit = new Assembly();
  private pucks: Puck[] = [];
  private a = [0, 0];
  private pushers: T.Group[] = [];
  private push = [0, 0];
  private lamps: T.Mesh[] = [];
  private pulse = 0;
  constructor(src?: string) {
    this.group = this.kit.group;
    if (src) {
      this.slab = new Slab(src);
      this.slab.size(SCREEN_W, SCREEN_H, 0.07);
      const stand = new T.Group();
      this.slab.mesh.position.y = SCREEN_H / 2 + 0.34;
      stand.add(this.slab.mesh, box(SCREEN_W * 0.62, 0.1, 0.34, alu, [0, 0.05, 0]), box(0.5, 0.3, 0.08, iron, [0, 0.2, -0.02]));
      stand.position.z = -2.45;
      stand.rotation.x = -0.05;
      this.kit.add(stand, [0, 1.3, -1.2]);
    }
    this.kit.add(rod(2.0, 0.1, alu, [0, 0.05, 0], undefined, 96), [0, -0.5, 0]);
    this.kit.add(rod(0.52, 0.3, iron, [0, 0.2, 0], undefined, 64), [0, 1, 0], 0.2);
    this.kit.add(rod(0.2, 0.08, copper, [0, 0.39, 0], undefined, 48), [0, 1.5, 0], 0.4);
    for (const r of [OUT + 0.27, (OUT + INN) / 2, INN - 0.27]) this.kit.add(ring(r, 0.022, steel, [0, 0.2, 0]), [0, 0.7, 0], 0.3);
    // Actuators: LA1 on the left pushes inwards, LA2 on the right pushes back out
    [Math.PI, 0].forEach((a, k) => {
      const base = new T.Group();
      const arm = new T.Group();
      arm.add(rod(0.035, 0.6, steel, [0, 0, 0], [0, 0, Math.PI / 2]), box(0.05, 0.16, 0.2, copper, [k ? 0.3 : 0.3, 0, 0]));
      base.add(box(0.5, 0.2, 0.26, carbon, [k ? -0.28 : -0.42, 0, 0]), arm);
      base.position.set(Math.cos(a) * (k ? 0.52 : 2.2), 0.3, 0);
      this.pushers.push(arm);
      this.kit.add(base, [k ? 0 : -1, k ? 1 : 0, 0], 0.6);
      const eye = new T.Group();
      eye.add(rod(0.05, 0.42, iron, [0, 0.2, 0]), rod(0.045, 0.05, copper, [0, 0.43, 0]));
      const s = a + (k ? 0.5 : -0.42);
      eye.position.set(Math.cos(s) * (k ? INN - 0.3 : OUT + 0.34), 0.1, Math.sin(s) * (k ? INN - 0.3 : OUT + 0.34));
      this.lamps.push(eye.children[1] as T.Mesh);
      this.kit.add(eye, [0, 1.2, 0], 0.7);
    });
    const spec: [0 | 1, number, boolean][] = [[0, 0, true], [0, 1, false], [0, 2, true], [0, 4, false], [1, 1, true], [1, 3, true]];
    for (const [r, slot, metal] of spec) {
      const o = rod(0.15, 0.2, metal ? copper : carbon, [0, 0.33, 0], undefined, 36);
      this.group.add(o);
      this.pucks.push({ ring: r, slot, metal, move: 1, o });
    }
  }
  get doors() {
    return this.slab ? [this.slab.mesh] : [];
  }
  private angle(r: number, slot: number) {
    return this.a[r] + (slot / 5) * TAU;
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    if (!f.reduced) {
      this.a[0] = (this.a[0] + f.dt * (10 / 60) * TAU) % TAU;
      this.a[1] = (this.a[1] - f.dt * (15 / 60) * TAU) % TAU;
    }
    this.push = this.push.map((v) => Math.max(0, v - f.dt * 2.2));
    this.pulse = Math.max(0, this.pulse - f.dt * 0.55);
    const wrap = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));
    for (const p of this.pucks) {
      p.move = Math.min(1, p.move + f.dt * 2.6);
      const here = this.angle(p.ring, p.slot);
      const gate = p.ring === 0 ? Math.PI : 0;
      if (p.metal && p.move === 1 && Math.abs(wrap(here - gate)) < 0.05) {
        // Is a pocket on the other ring passing the gate right now?
        const to = p.ring ? 0 : 1;
        for (let s = 0; s < 5; s++) {
          const free = !this.pucks.some((q) => q.ring === to && q.slot === s);
          if (free && Math.abs(wrap(this.angle(to, s) - gate)) < 0.34) {
            this.push[p.ring] = 1;
            this.pulse = 1;
            p.ring = to as 0 | 1;
            p.slot = s;
            p.move = 0;
            break;
          }
        }
      }
      const a = this.angle(p.ring, p.slot);
      const r = p.ring ? INN : OUT;
      const r0 = p.ring ? OUT : INN;
      const k = smooth(p.move);
      const gateNow = p.ring ? Math.PI : 0;
      p.o.position.set(
        mix(Math.cos(gateNow) * r0, Math.cos(a) * r, k), 0.33 + (1 - f.p) * 1.6, mix(Math.sin(gateNow) * r0, Math.sin(a) * r, k),
      );
      p.o.scale.setScalar(Math.max(0.001, smooth(f.p * 2 - 1)));
    }
    this.pushers.forEach((o, k) => (o.position.x = Math.sin(this.push[k] * Math.PI) * 0.42));
    this.lamps.forEach((o, k) => o.scale.setScalar(1 + this.push[k] * 0.9));
  }
  // The belts, and the telemetry that leaves the sensors when a part is detected
  beads(b: Beads, f: Frame) {
    let i = 0;
    for (const [r, k, rows] of [[OUT, 0, 7], [INN, 1, 7]] as const) {
      const m = Math.round((TAU * r) / 0.072);
      for (let row = 0; row < rows; row++) {
        const rr = r + (row - (rows - 1) / 2) * 0.062;
        for (let j = 0; j < m && i < b.n; j++, i++) {
          const a = (j / m) * TAU + this.a[k];
          const pocket = Math.abs(((a - this.a[k]) / TAU) * 5 - Math.round(((a - this.a[k]) / TAU) * 5)) < 0.09;
          b.put(i, Math.cos(a) * rr, 0.17, Math.sin(a) * rr, 0.05, pocket ? 0.03 : 0.07, 0.056, pocket ? 0.55 : k ? 0 : -0.75, 0);
          const h = -a / 2;
          b.q[i * 4 + 1] = Math.sin(h + Math.PI / 4);
          b.q[i * 4 + 3] = Math.cos(h + Math.PI / 4);
        }
      }
    }
    const from = i;
    for (; i < Math.min(b.n, from + 260); i++) {
      const j = i - from;
      const u = (f.t * 0.35 + rand(j, 1)) % 1;
      const side = j % 2 ? 1 : -1;
      const a = side * 0.9 + rand(j, 2) * 0.5;
      const r = mix(side > 0 ? 1.1 : 1.9, 0.1, u);
      const s = (0.018 + this.pulse * 0.03) * Math.sin(u * Math.PI);
      b.ball(i, Math.cos(a + (side > 0 ? 0 : Math.PI)) * r, 0.5 + u * 1.5 + rand(j, 3) * 0.05, Math.sin(a) * r, s, 1);
    }
    b.hide(i, 0, 0.3, 0);
  }
}

// ------------------------------------------------------------------ system architecture
// A platform drawn like an exploded assembly: one plate per layer of the system, in the
// order of the list beside it. Data travels between them, and the chosen layer slides out.
export class Layers implements Station {
  readonly group: T.Group;
  readonly w = 2.35;
  readonly h: number;
  readonly center: T.Vector3;
  readonly pitch = 0.52;
  readonly yaw = -0.62;
  private readonly kit = new Assembly();
  private plates: T.Group[] = [];
  private out: number[];
  private gap: number;
  constructor(readonly count: number) {
    this.group = this.kit.group;
    this.gap = count > 3 ? 0.68 : 0.86;
    this.out = Array(count).fill(0);
    const top = (count - 1) * this.gap;
    for (let k = 0; k < count; k++) {
      const g = new T.Group();
      g.add(box(2.9, 0.07, 1.9, k === count - 1 ? iron : alu));
      g.position.y = 0.06 + top - k * this.gap;
      this.plates.push(g);
      const holder = new T.Group();
      holder.add(g);
      this.kit.add(holder, [0, 0.9 * (count - k), 0], k / count);
    }
    for (const [x, z] of [[-1.36, -0.86], [1.36, -0.86], [-1.36, 0.86], [1.36, 0.86]]) {
      this.kit.add(rod(0.022, top + 0.3, steel, [x, top / 2 + 0.1, z]), [0, -1.4, 0], 0.9);
    }
    this.h = 1.05 + top * 0.5;
    this.center = new T.Vector3(0, top / 2 + 0.05, 0);
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    const on = f.data.layer ? Number(f.data.layer) : f.at;
    this.plates.forEach((g, k) => {
      this.out[k] += ((k === on ? 1 : 0) - this.out[k]) * (f.reduced ? 1 : damp(7, f.dt));
      g.position.z = this.out[k] * 0.72;
    });
  }
  beads(b: Beads, f: Frame) {
    const flow = Math.min(280, Math.floor(b.n * 0.12));
    const per = Math.floor((b.n - flow) / this.count);
    let i = 0;
    for (let k = 0; k < this.count; k++) {
      const y = this.plates[k].position.y + 0.035;
      const z0 = this.plates[k].position.z;
      const cols = Math.floor(Math.sqrt(per * 1.55));
      const rows = Math.floor(per / cols);
      const cx = 2.6 / cols;
      const cz = 1.62 / rows;
      for (let j = 0; j < per; j++, i++) {
        const c = j % cols;
        const r = Math.floor(j / cols);
        if (r >= rows) {
          b.put(i, 0, y, z0, 0, 0, 0);
          continue;
        }
        const u = c / (cols - 1);
        const v = r / (rows - 1);
        const [h, hot] = relief(k, this.count, u, v, f.reduced ? 0 : f.t);
        const lit = this.out[k];
        b.put(
          i, -1.3 + (c + 0.5) * cx, y + h / 2, z0 - 0.81 + (r + 0.5) * cz,
          h ? cx * 0.86 : 0, h, h ? cz * 0.86 : 0, mix(hot, Math.max(hot, 0.35 + h * 2.4), lit), 0,
        );
      }
    }
    // Requests go down the stack, answers come back up
    const top = (this.count - 1) * this.gap;
    for (let j = 0; j < flow && i < b.n; j++, i++) {
      const lane = j % 6;
      const down = lane % 2 === 0;
      const u = (f.t * 0.22 + rand(j, 1)) % 1;
      const y = 0.1 + (down ? 1 - u : u) * top;
      const near = Math.abs(y / this.gap - Math.round(y / this.gap)) * this.gap;
      b.ball(i, -1.05 + (lane % 3) * 1.05, y, lane < 3 ? -0.45 : 0.45, near < 0.07 ? 0 : 0.046, down ? 1 : -0.9);
    }
    b.hide(i, 0, top / 2, 0);
  }
}
/** A different landscape on every layer: interface, modules, records, network, services. */
function relief(k: number, n: number, u: number, v: number, t: number): [height: number, tone: number] {
  const kind = k === n - 1 ? 2 : k;
  if (kind === 0) {
    // Interface: a bar, a main column, cards
    if (v < 0.14) return [0.05, -0.8];
    if (v < 0.22 || (u > 0.62 && u < 0.67)) return [0, 0];
    if (u < 0.62) return v < 0.62 ? [0.12, 0] : v < 0.7 ? [0, 0] : [0.05, 0];
    const card = ((v - 0.22) / 0.78) * 3;
    return card % 1 > 0.86 ? [0, 0] : [0.07, card < 1 ? 1 : 0];
  }
  if (kind === 1) {
    // Application: separate modules at work
    const a = u * 6;
    const b = v * 4;
    if (a % 1 > 0.84 || b % 1 > 0.82) return [0, 0];
    const id = Math.floor(a) + Math.floor(b) * 6;
    const busy = Math.max(0, Math.sin(t * 1.3 + id * 1.9)) ** 2;
    return [0.05 + rand(id, 1) * 0.1 + busy * 0.07, busy > 0.6 ? 0.9 : id % 5 === 0 ? -0.8 : 0];
  }
  if (kind === 2) {
    // Records: long rows
    const b = v * 9;
    if (b % 1 > 0.62) return [0, 0];
    const row = Math.floor(b);
    const fill = 0.55 + rand(row, 3) * 0.45;
    const head = (t * 0.25 + rand(row, 4)) % 1.4;
    return u > fill ? [0, 0] : [0.06, Math.abs(u - head) < 0.05 ? 1 : row % 3 === 0 ? -0.75 : 0];
  }
  if (kind === 3) {
    // Knowledge and AI: activity spreading between nodes
    let h = 0;
    for (let s = 0; s < 5; s++) {
      const d = Math.hypot((u - 0.12 - rand(s, 5) * 0.76) * 1.6, v - 0.15 - rand(s, 6) * 0.7);
      h = Math.max(h, Math.exp(-d * d * 46) * (0.8 + 0.4 * Math.sin(t * 1.5 + s * 2)));
    }
    return h < 0.05 ? [0.016, 0] : [0.02 + h * 0.24, h];
  }
  // Services: columns of different load
  const a = u * 11;
  if (a % 1 > 0.7 || v < 0.12 || v > 0.88) return [0, 0];
  const s = 0.5 + 0.5 * Math.sin(t * 0.9 + Math.floor(a) * 1.3);
  return [0.04 + s * 0.16, s > 0.82 ? 1 : -0.4];
}

