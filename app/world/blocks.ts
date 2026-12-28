import * as T from "three";
import type { Beads } from "./beads";
import { alu, box, carbon, copper, iron, mesh, mix, rand, ring, rod, span, TAU } from "./kit";
import { Bench } from "./projects";
import type { Frame } from "./station";

// ------------------------------------------------------------------ StemBlocks
// A block is a document. Its lines change, and the same beads become the next model. All three
// models move after their own equations.

type Out = { x: number; y: number; z: number; sx: number; sy: number; sz: number; tone: number; round: number; turn: number };
type Model = (o: Out, i: number, n: number, t: number) => void;
const ball = (o: Out, x: number, y: number, z: number, d: number, tone: number) => {
  o.x = x;
  o.y = y;
  o.z = z;
  o.sx = o.sy = o.sz = d;
  o.tone = tone;
  o.round = 1;
  o.turn = 0;
};
const brick = (o: Out, x: number, y: number, z: number, sx: number, sy: number, sz: number, tone: number, turn = 0) => {
  ball(o, x, y, z, 1, tone);
  o.sx = sx;
  o.sy = sy;
  o.sz = sz;
  o.round = 0;
  o.turn = turn;
};

/** A spinning wheel that hangs on one end of its axle and moves around a post */
const gyroscope: Model = (o, i, n, t) => {
  const u = i / n;
  const R = 0.52;
  const high = 0.95;
  // The faster the spin, the slower it goes around: turn = g·r / (k²·spin)
  const spin = 5;
  const turn = (9.81 * 0.05) / (0.3 * spin);
  const a = turn * t;
  const [ax, az] = [Math.cos(a), Math.sin(a)];
  const wheel = (r: number, th: number, off: number, d: number, tone: number) => {
    const s = Math.cos(th) * r;
    ball(o, ax * (0.42 + off) - az * s, high + Math.sin(th) * r, az * (0.42 + off) + ax * s, d, tone);
  };
  if (u < 0.62) {
    const k = i / (n * 0.62);
    const th = k * TAU * 5;
    const m = Math.floor(k * 5) * (TAU / 5);
    // The copper mark shows how fast it spins
    wheel(R + Math.cos(m) * 0.05, th + spin * t, Math.sin(m) * 0.05, 0.062, th % TAU < 0.5 ? 1 : 0);
  } else if (u < 0.78) {
    const k = (i - n * 0.62) / (n * 0.16);
    const arm = Math.floor(k * 5);
    wheel(((k * 5) % 1) * R, (arm / 5) * TAU + spin * t, 0, 0.045, 0);
  } else if (u < 0.88) {
    const k = (i - n * 0.78) / (n * 0.1);
    ball(o, ax * k * 0.6, high, az * k * 0.6, 0.06, -1);
  } else {
    const k = (i - n * 0.88) / (n * 0.12);
    ball(o, 0, k * high, 0, k > 0.96 ? 0.13 : 0.075, k > 0.96 ? 1 : -1);
  }
};

/** Two carts on springs. The swing goes from one to the other and back. */
const carts: Model = (o, i, n, t) => {
  const u = i / n;
  const slow = 0.45 * t;
  const fast = 4.6 * t;
  const swing = 0.17;
  const x = [-0.34 + swing * Math.cos(slow) * Math.cos(fast), 0.34 + swing * Math.sin(slow) * Math.sin(fast)];
  const y = 0.36;
  if (u < 0.44) {
    const m = Math.floor(n * 0.22);
    const c = i < m ? 0 : 1;
    const j = i % m;
    const across = 6;
    const layers = Math.max(1, Math.ceil(m / (across * across)));
    const s = 0.3 / across;
    brick(o, x[c] + ((j % across) - 2.5) * s, y - 0.13 + ((Math.floor(j / (across * across)) + 0.5) / layers) * 0.26, ((Math.floor(j / across) % across) - 2.5) * s, s * 0.9, (0.26 / layers) * 0.9, s * 0.9, c ? 0 : 1);
  } else if (u < 0.88) {
    const k = ((i - n * 0.44) / (n * 0.44)) * 3;
    const part = Math.min(2, Math.floor(k));
    const ends = [[-0.92, x[0] - 0.15], [x[0] + 0.15, x[1] - 0.15], [x[1] + 0.15, 0.92]][part];
    const v = k - part;
    const a = v * TAU * 7;
    ball(o, mix(ends[0], ends[1], v), y + Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.036, part === 1 ? 1 : -0.6);
  } else {
    const k = (i - n * 0.88) / (n * 0.12);
    const side = i % 2 ? 1 : -1;
    if (k < 0.6) ball(o, mix(-0.92, 0.92, k / 0.6), y - 0.18, side * 0.1, 0.04, -1);
    else brick(o, side * 0.94, 0.1 + ((k - 0.6) / 0.4) * 0.42, (rand(i, 3) - 0.5) * 0.24, 0.06, 0.08, 0.08, -1);
  }
};

/** Sun, planets and a ring that stands still */
const SUN = 14;
const PLANET = 11;
const RING = SUN + 2 * PLANET;
const gears: Model = (o, i, n, t) => {
  const g = 0.88 / RING;
  const sun = 0.9 * t;
  const carrier = (sun * SUN) / (SUN + RING);
  const planet = carrier - ((sun - carrier) * SUN) / PLANET;
  const u = i / n;
  const lift = 0.4;
  /** A wheel out of a rim with teeth and rings of beads inside */
  const wheel = (k: number, m: number, teeth: number, cx: number, cz: number, a: number, tone: number) => {
    const r = teeth * g;
    if (k < teeth * 3) {
      const th = ((Math.floor(k / 3) + 0.5) / teeth) * TAU + a;
      const q = k % 3;
      const wide = (TAU * r) / teeth;
      brick(o, cx + Math.cos(th) * (r - g * 1.2 + q * g), lift, cz + Math.sin(th) * (r - g * 1.2 + q * g), g * 1.05, 0.12, wide * (q === 2 ? 0.42 : q ? 0.62 : 0.98), tone, -th);
    } else {
      const f = (k - teeth * 3 + 0.5) / Math.max(1, m - teeth * 3);
      const th = k * 2.399963 + a;
      const rr = Math.sqrt(mix(0.05, 1, f)) * (r - g * 2.2);
      ball(o, cx + Math.cos(th) * rr, lift, cz + Math.sin(th) * rr, 0.062, k % 19 === 0 ? -1 : tone);
    }
  };
  if (u < 0.2) wheel(i, n * 0.2, SUN, 0, 0, sun, 1);
  else if (u < 0.65) {
    const m = Math.floor(n * 0.15);
    const j = i - Math.floor(n * 0.2);
    const p = Math.min(2, Math.floor(j / m));
    const th = carrier + (p / 3) * TAU;
    const r = (SUN + PLANET) * g;
    wheel(j - p * m, m, PLANET, Math.cos(th) * r, Math.sin(th) * r, planet, 0);
  } else {
    const k = i - Math.floor(n * 0.65);
    const teeth = RING;
    const rows = Math.max(3, Math.ceil((n * 0.35) / teeth));
    const th = (((k % teeth) + 0.5) / teeth) * TAU;
    const q = Math.floor(k / teeth);
    const r = RING * g;
    const step = Math.min(g * 1.1, 0.16 / rows);
    const wide = (TAU * r) / teeth;
    brick(o, Math.cos(th) * (r + g * 0.2 + q * step), lift - (q ? 0 : 0.01), Math.sin(th) * (r + g * 0.2 + q * step), step, 0.14, wide * (q ? 0.98 : 0.45), -0.85, -th);
  }
};
const MODELS = [gyroscope, carts, gears];
const LONG = 8;

/** Lines of a document: how far in they start, and the words on them */
const DOCS = MODELS.map((_, d) =>
  Array.from({ length: 15 }, (_, k) => {
    const deep = k === 0 || k === 14 ? 0 : k % 5 === 1 || k % 5 === 0 ? 1 : 2;
    const words = k === 0 || k === 14 ? 1 : 1 + Math.floor(rand(k, d + 40) * 3);
    return { deep, words: [0, 1, 2].map((w) => (w < words ? (k === 0 || k === 14 ? 0.05 : 0.12 + rand(k * 3 + w, d + 50) * 0.2) : 0)) };
  }),
);

export class Blocks extends Bench {
  readonly yaw = -0.26;
  readonly pins = [new T.Vector3(0.78, 0, 2.85)];
  private clock = 0;
  private readonly a: Out = { x: 0, y: 0, z: 0, sx: 0, sy: 0, sz: 0, tone: 0, round: 0, turn: 0 };
  private readonly b: Out = { ...this.a };
  private readonly at = new T.Vector3();
  private readonly tilt = new T.Matrix4();
  private readonly face = new T.Quaternion();

  constructor(src?: string) {
    super(src, 1.95, 2.3);
    // The document
    const leaf = new T.Group();
    leaf.add(box(1.24, 1.5, 0.05, carbon), box(1.24, 0.05, 0.07, copper, [0, -0.77, 0]));
    leaf.rotation.x = -0.72;
    leaf.position.set(-1.08, 0.72, 1.2);
    this.kit.add(leaf, [-1, 0.7, 0.8], 0.2);
    this.kit.add(rod(0.05, 0.6, alu, [-1.08, 0.3, 1.02]), [-1, -0.6, 0], 0.4);
    this.kit.add(rod(0.36, 0.04, iron, [-1.08, 0.02, 1.02]), [-1, 0, 0], 0.5);
    leaf.updateMatrix();
    this.tilt.copy(leaf.matrix);
    this.face.copy(leaf.quaternion);
    // The place where the model runs
    this.kit.add(mesh(new T.CylinderGeometry(1.06, 1.1, 0.12, 96), alu, [0.78, 0.06, 1.15]), [1, 0, 0.8], 0.1);
    this.kit.add(ring(1.07, 0.018, copper, [0.78, 0.115, 1.15]), [1, 0.8, 0.8], 0.3);
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    this.clock += f.reduced ? 0 : f.dt;
  }
  note() {
    return { labels: [["gyroscope", "carts", "gears"][Math.floor(this.clock / LONG + 0.09) % 3]] };
  }
  beads(b: Beads, f: Frame) {
    const c = this.clock / LONG;
    const now = Math.floor(c) % 3;
    const next = (now + 1) % 3;
    const u = c % 1;
    const t = f.reduced ? 1.2 : this.clock;
    // The lines change from the top down
    let i = 0;
    for (let k = 0; k < 15; k++) {
      const e = span(u, 0.72 + k * 0.009, 0.77 + k * 0.009);
      const busy = Math.sin(e * Math.PI);
      const [one, two] = [DOCS[now][k], DOCS[next][k]];
      let x = -0.5 + mix(one.deep, two.deep, e) * 0.1;
      for (let w = 0; w < 3; w++, i++) {
        const long = mix(one.words[w], two.words[w], e);
        this.at.set(x + long / 2, 0.62 - k * 0.088, 0.045 + busy * 0.05).applyMatrix4(this.tilt);
        b.put(i, this.at.x, this.at.y, this.at.z, long, 0.036, 0.03, busy > 0.1 || (w === 0 && one.deep === 1) ? 1 : 2, 0);
        b.q.set([this.face.x, this.face.y, this.face.z, this.face.w], i * 4);
        x += long + (long > 0.01 ? 0.045 : 0);
      }
    }
    const n = Math.min(1500, b.n - i);
    const first = i;
    const { a: p, b: q } = this;
    for (let j = 0; j < n; j++) {
      const late = rand(j, 9) * 0.08;
      const e = span(u, 0.8 + late, 0.91 + late);
      MODELS[now](p, j, n, t);
      if (e > 0) {
        MODELS[next](q, j, n, t);
        const hop = Math.sin(e * Math.PI) * (0.25 + rand(j, 6) * 0.5);
        p.x = mix(p.x, q.x, e);
        p.y = mix(p.y, q.y, e) + hop;
        p.z = mix(p.z, q.z, e);
        p.sx = mix(p.sx, q.sx, e);
        p.sy = mix(p.sy, q.sy, e);
        p.sz = mix(p.sz, q.sz, e);
        p.tone = mix(p.tone, q.tone, e);
        p.round = mix(p.round, q.round, e);
        p.turn = mix(p.turn % TAU, q.turn % TAU, e);
      }
      i = first + j;
      b.put(i, 0.78 + p.x, 0.12 + p.y, 1.15 + p.z, p.sx, p.sy, p.sz, p.tone, p.round);
      if (p.turn) {
        b.q[i * 4 + 1] = Math.sin(p.turn / 2);
        b.q[i * 4 + 3] = Math.cos(p.turn / 2);
      }
    }
    b.hide(first + n, 0.78, 0.2, 1.15);
  }
}
