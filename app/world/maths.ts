import * as T from "three";
import type { Beads } from "./beads";
import { alu, Assembly, box, carbon, clamp01, copper, glass, iron, mesh, mix, rand, ring, rod, smooth, span, steel, TAU } from "./kit";
import type { Frame, Station } from "./station";

// Four pictures from calculus that take turns. The beads of one become the next. The visitor
// can stay with one of them: `value` runs from the first to the last, 0 to 1.

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** One of the pictures. `t` is the time since it began, in seconds. */
abstract class Figure {
  readonly kit = new Assembly();
  /** It starts over after this many seconds */
  abstract readonly long: number;
  /** A moment that shows it best, for visitors who asked for less motion */
  abstract readonly still: number;
  readonly pins: T.Vector3[] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  labels: string[] = [];
  abstract tick(t: number): void;
  abstract beads(b: Beads, t: number): void;
}

// ------------------------------------------------------------------ solid of revolution
// The area under y = f(x) turns around the x axis and leaves a solid behind. Then the solid is
// cut open and measured with discs: V = pi * integral of f(x)^2 dx.
const LONG = 1.85;
const AXIS = 1.2;
const profile = (x: number) => 0.6 + 0.26 * Math.sin(1.75 * x + 0.5) + 0.1 * Math.cos(3.3 * x);
const discs = (n: number) => {
  let v = 0;
  for (let k = 0; k < n; k++) v += Math.PI * profile(-LONG + ((k + 0.5) * 2 * LONG) / n) ** 2 * ((2 * LONG) / n);
  return v;
};
class Revolution extends Figure {
  readonly long = 10.4;
  readonly still = 6.4;
  private readonly plate = new T.Group();
  private readonly stack = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 72).rotateZ(Math.PI / 2), copper, 16);
  private readonly start = 1.85;
  private sweep = 0;
  constructor() {
    super();
    this.kit.add(box(4.5, 0.09, 1.1, alu, [0, 0.045, 0]), [0, -0.5, 0]);
    this.kit.add(rod(0.02, 4.3, steel, [0, AXIS, 0], [0, 0, Math.PI / 2]), [-1.5, 0, 0], 0.2);
    for (const e of [-1, 1]) {
      this.kit.add(box(0.14, AXIS + 0.2, 0.36, iron, [e * 2.1, (AXIS + 0.2) / 2 + 0.06, 0]), [e * 0.8, 0, 0], 0.3);
      this.kit.add(rod(0.15, 0.1, steel, [e * 1.98, AXIS, 0], [0, 0, Math.PI / 2], 48), [e * 0.8, 0, 0], 0.5);
    }
    const s = new T.Shape();
    s.moveTo(-LONG, 0);
    for (let k = 0; k <= 80; k++) s.lineTo(-LONG + (k / 80) * 2 * LONG, profile(-LONG + (k / 80) * 2 * LONG));
    s.lineTo(LONG, 0);
    this.plate.add(mesh(new T.ExtrudeGeometry(s, { depth: 0.024, bevelEnabled: false }).translate(0, 0, -0.012), copper));
    this.plate.position.y = AXIS;
    this.stack.castShadow = this.stack.receiveShadow = true;
    this.stack.frustumCulled = false;
    this.stack.position.y = AXIS;
    this.kit.add(this.plate, [0, 1, 0], 0.4);
    this.kit.group.add(this.stack);
    this.pins[0].set(-1.25, 0, 1.12);
    this.pins[1].set(0.35, 0, 1.12);
  }
  tick(t: number) {
    const end = 1 - span(t, this.long - 0.9, this.long - 0.1);
    // All the way around, then a wedge opens towards the visitor
    this.sweep = TAU * clamp01((t - 0.5) / 2.7) ** 0.9 * end - 2.05 * span(t, 3.7, 4.7) * end;
    this.plate.rotation.x = this.start + this.sweep;
    const steps = [4.2, 5.9, 7.5];
    const at = steps.reduce((n, s, k) => (t > s ? k : n), -1);
    const n = at < 0 ? 0 : 4 << at;
    const m = new T.Matrix4();
    const wide = (2 * LONG) / Math.max(1, n);
    for (let k = 0; k < 16; k++) {
      const x = -LONG + (k + 0.5) * wide;
      // Every disc splits into two that fit the curve better
      const from = at > 0 ? profile(-LONG + ((k >> 1) + 0.5) * wide * 2) : 0.02;
      const r = mix(from, profile(x), smooth((t - (steps[at] ?? 0) - (k / Math.max(1, n)) * 0.6) / 0.55)) * end;
      const on = k < n && r > 0.03 ? 1 : 0;
      this.stack.setMatrixAt(k, m.makeScale(on * wide * 0.93, on * r * 0.975, on * r * 0.975).setPosition(on * x, 0, 0));
    }
    this.stack.instanceMatrix.needsUpdate = true;
    this.labels = n && end > 0.9 ? ["n = " + n, "V ≈ " + discs(n).toFixed(3)] : [];
  }
  beads(b: Beads) {
    const nx = Math.floor(Math.sqrt(b.n * 0.86));
    const na = Math.floor(b.n / nx);
    const dx = (2 * LONG) / nx;
    const da = TAU / na;
    let i = 0;
    for (let a = 0; a < na; a++) {
      const turned = (a + 0.5) * da;
      const on = smooth((this.sweep - turned) * 5 + 0.5);
      const c = this.start + turned;
      const [cos, sin, qx, qw] = [Math.cos(c), Math.sin(c), Math.sin(c / 2), Math.cos(c / 2)];
      // The freshest part still has the colour of the area that made it
      const fresh = Math.exp(-Math.max(0, this.sweep - turned) * 3.2);
      for (let k = 0; k < nx; k++, i++) {
        const x = -LONG + (k + 0.5) * dx;
        const r = profile(x);
        b.put(i, x, AXIS + cos * r, sin * r, dx * 0.93 * on, 0.03 * on, r * da * 0.94 * on, fresh, 0);
        b.q[i * 4] = qx;
        b.q[i * 4 + 3] = qw;
      }
    }
    b.hide(i, 0, AXIS, 0);
  }
}

// ------------------------------------------------------------------ divergence
// The field of a source and a sink of equal strength. Outside of the two points nothing is
// made and nothing is lost, so div F is zero there. The lines are integrated step by step.
const PORE = 1.05;
const HIGH = 1.24;
class Divergence extends Figure {
  readonly long = 1e9;
  readonly still = 5;
  private lines?: { p: Float32Array; n: number }[];
  private spots?: Float32Array;
  private readonly bubbles: T.Mesh[] = [];
  private static readonly STEP = 0.045;
  constructor() {
    super();
    for (const [e, mat] of [[-1, copper], [1, carbon]] as const) {
      const x = e * PORE;
      this.kit.add(rod(0.34, 0.07, alu, [x, 0.035, 0], undefined, 64), [0, -0.4, 0]);
      this.kit.add(rod(0.018, HIGH - 0.1, steel, [x, HIGH / 2, 0]), [0, -1, 0], 0.2);
      this.kit.add(mesh(new T.IcosahedronGeometry(0.15, 5), mat, [x, HIGH, 0]), [0, 1, 0], 0.4);
      const bubble = mesh(new T.IcosahedronGeometry(0.46, 5), glass, [x, HIGH, 0]);
      bubble.castShadow = false;
      bubble.renderOrder = 3;
      this.bubbles.push(bubble);
      this.kit.add(bubble, [0, 1.4, 0], 0.6);
      this.kit.add(ring(0.46, 0.009, e < 0 ? copper : iron, [x, HIGH, 0]), [0, 1.4, 0], 0.6);
    }
    this.pins[0].set(-PORE - 0.15, 0, 1.15);
    this.pins[1].set(PORE + 0.15, 0, 1.15);
    this.pins[2].set(0, 0, 1.15);
    this.labels = ["div F > 0", "div F < 0", "div F = 0"];
  }
  /** Follow the field from the source until it ends in the sink or leaves the picture. */
  private trace(d: T.Vector3) {
    const out: number[] = [];
    const [a, c] = [new T.Vector3(-PORE, 0, 0), new T.Vector3(PORE, 0, 0)];
    const field = (p: T.Vector3, f: T.Vector3) => {
      const [u, w] = [p.clone().sub(a), p.clone().sub(c)];
      return f.copy(u).multiplyScalar(1 / u.length() ** 3).addScaledVector(w, -1 / w.length() ** 3).normalize();
    };
    const p = a.clone().addScaledVector(d, 0.15);
    const [f, g] = [new T.Vector3(), new T.Vector3()];
    for (let k = 0; k < 130 && p.distanceTo(c) > 0.15; k++) {
      out.push(p.x, p.y, p.z);
      field(p, f);
      field(g.copy(p).addScaledVector(f, Divergence.STEP / 2), f);
      p.addScaledVector(f, Divergence.STEP);
    }
    return { p: Float32Array.from(out), n: out.length / 3 };
  }
  tick(t: number) {
    this.bubbles.forEach((m, k) => m.scale.multiplyScalar(1 + 0.03 * Math.sin(t * 3 + k * Math.PI)));
  }
  beads(b: Beads, t: number) {
    if (!this.lines) {
      const m = Math.round(b.n / 34);
      const d = new T.Vector3();
      this.lines = Array.from({ length: m }, (_, k) => {
        const y = 1 - ((k + 0.5) / m) * 2;
        const r = Math.sqrt(1 - y * y);
        return this.trace(d.set(y, Math.cos(k * GOLDEN) * r, Math.sin(k * GOLDEN) * r));
      });
      // Evenly spaced along all lines together
      const total = this.lines.reduce((s, l) => s + l.n - 1, 0);
      this.spots = new Float32Array(b.n * 2);
      let [line, before] = [0, 0];
      for (let i = 0; i < b.n; i++) {
        const s = ((i + 0.5) / b.n) * total;
        while (s > before + this.lines[line].n - 1) before += this.lines[line++].n - 1;
        this.spots.set([line, s - before], i * 2);
      }
    }
    const { lines } = this;
    const spots = this.spots!;
    const thick = b.n < 2500 ? 0.052 : 0.043;
    for (let i = 0; i < b.n; i++) {
      const { p, n } = lines[spots[i * 2]];
      const s = (spots[i * 2 + 1] + t * 15) % (n - 1);
      const k = Math.floor(s) * 3;
      const w = s - Math.floor(s);
      const [dx, dy, dz] = [p[k + 3] - p[k], p[k + 4] - p[k + 1], p[k + 5] - p[k + 2]];
      const [x, y, z] = [p[k] + dx * w, p[k + 1] + dy * w, p[k + 2] + dz * w];
      const inside = smooth((1.24 - Math.hypot(y, z)) * 5) * smooth((2.25 - Math.abs(x)) * 5) * smooth(s / 5) * smooth((n - 1 - s) / 5);
      b.put(i, x, HIGH + y, z, thick * 2.5 * inside, thick * inside, thick * inside, mix(1, -1, smooth((x + PORE) / (2 * PORE))), 1);
      b.aim(i, dx, dy, dz);
    }
  }
}

// ------------------------------------------------------------------ curl
// A whirlpool (Lamb-Oseen vortex). In the core the water itself turns, and a paddle wheel spins
// at half of curl F. Outside it only goes around: the second wheel keeps facing the same way.
const POOL = 1.8;
const CORE = 0.46;
const WHIRL = 4.2;
const SEA = 1.2;
/** Angular speed at distance r */
const omega = (r: number) => (r < 1e-3 ? WHIRL : (WHIRL * CORE * CORE * (1 - Math.exp(-(r * r) / (CORE * CORE)))) / (r * r));
class Curl extends Figure {
  readonly long = 1e9;
  readonly still = 5;
  private readonly wheels: T.Group[] = [];
  /** Height of the free surface: dh/dr = v^2 / (g r) */
  private readonly dip = new Float32Array(129);
  constructor() {
    super();
    for (let k = 127; k >= 0; k--) {
      const r = ((k + 0.5) / 128) * POOL;
      this.dip[k] = this.dip[k + 1] + (omega(r) ** 2 * r * (POOL / 128));
    }
    const deep = this.dip[0];
    this.dip.forEach((v, k) => (this.dip[k] = (v / deep) * 0.98));
    // The rim of the pool stands on thin legs, so the funnel shows from the side
    this.kit.add(ring(POOL + 0.05, 0.03, iron, [0, SEA + 0.1, 0]), [0, 1.2, 0], 0.3);
    this.kit.add(ring(POOL + 0.05, 0.022, iron, [0, 0.03, 0]), [0, -0.4, 0]);
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + 0.25;
      this.kit.add(rod(0.016, SEA + 0.08, iron, [Math.cos(a) * (POOL + 0.05), (SEA + 0.1) / 2, Math.sin(a) * (POOL + 0.05)]), [0, -0.9, 0], 0.15);
    }
    for (let k = 0; k < 2; k++) {
      const g = new T.Group();
      g.add(rod(0.02, 0.72, steel, [0, 0.3, 0]), mesh(new T.IcosahedronGeometry(0.05, 3), steel, [0, 0.66, 0]));
      // One blade is copper, so the eye can follow it
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 2;
        g.add(box(0.25, 0.2, 0.022, j ? alu : copper, [Math.cos(a) * 0.15, 0.06, -Math.sin(a) * 0.15], [0, a, 0]));
      }
      this.wheels.push(g);
    }
    // curl F as an arrow
    const arrow = new T.Group();
    arrow.add(rod(0.035, 0.62, copper, [0, 0.98, 0]), mesh(new T.ConeGeometry(0.1, 0.24, 40), copper, [0, 1.4, 0]));
    this.wheels[0].add(arrow);
    this.wheels[0].position.y = this.sea(0);
    this.wheels[1].position.set(1.2, this.sea(1.2), 0);
    this.kit.add(this.wheels[0], [0, 1.6, 0], 0.7);
    // The outer wheel moves, so it stands in a holder that arrives with the others
    const holder = new T.Group();
    holder.add(this.wheels[1]);
    this.kit.add(holder, [0, 1.6, 0], 0.8);
    this.labels = ["curl F ≠ 0", "curl F = 0"];
    this.pins[0].set(0, this.sea(0) + 1.8, 0);
  }
  private sea(r: number) {
    const k = clamp01(r / POOL) * 128;
    const j = Math.min(127, Math.floor(k));
    return 0.1 + SEA - mix(this.dip[j], this.dip[j + 1], k - j);
  }
  tick(t: number) {
    this.wheels[0].rotation.y = WHIRL * t;
    const a = 0.5 + omega(1.2) * t;
    this.wheels[1].position.x = Math.cos(a) * 1.2;
    this.wheels[1].position.z = -Math.sin(a) * 1.2;
    this.pins[1].copy(this.wheels[1].position).setY(this.sea(1.2) + 0.9);
  }
  beads(b: Beads, t: number) {
    const d = (POOL / Math.sqrt(b.n)) * 1.5;
    const top = CORE * 1.1 * omega(CORE * 1.1);
    for (let i = 0; i < b.n; i++) {
      const r = POOL * Math.sqrt((i + 0.5) / b.n);
      // Counted from above against the clock, so curl F points up
      const a = i * GOLDEN + omega(r) * t;
      const v = (r * omega(r)) / top;
      const core = Math.exp(-(r * r) / (CORE * CORE));
      b.put(i, Math.cos(a) * r, this.sea(r), -Math.sin(a) * r, d * (0.8 + v * 1.1), d * 0.62, d * 0.72, rand(i, 1) > 0.92 ? -0.95 : Math.min(1, core * 1.5), 1);
      b.aim(i, -Math.sin(a), 0, -Math.cos(a));
    }
  }
}

// ------------------------------------------------------------------ double integral
// The volume under z = f(x, y), measured with n x n columns. Every bead is a thin column; those
// in one cell share one height, so they are one thick column until n grows.
const SIDE = 1.5;
const hills = (x: number, z: number) =>
  0.62 + 0.4 * Math.sin(1.7 * x + 0.5) * Math.cos(1.5 * z - 0.3) + 0.72 * Math.exp(-((x - 0.45) ** 2 + (z + 0.5) ** 2) / 0.42);
const columns = (n: number) => {
  let v = 0;
  const w = (2 * SIDE) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) v += hills(-SIDE + (i + 0.5) * w, -SIDE + (j + 0.5) * w) * w * w;
  return v;
};
class DoubleIntegral extends Figure {
  readonly long = 9.6;
  readonly still = 5;
  private static readonly AT = [0, 2.2, 4.4, 6.4];
  private static readonly N = [4, 8, 16, 0];
  constructor() {
    super();
    this.kit.add(box(2 * SIDE + 0.24, 0.09, 2 * SIDE + 0.24, alu, [0, 0.045, 0]), [0, -0.5, 0]);
    this.pins[0].set(-1.15, 2.05, 0);
    this.pins[1].set(1.3, 2.05, 0);
  }
  private at(t: number) {
    return DoubleIntegral.AT.reduce((n, s, k) => (t >= s ? k : n), 0);
  }
  tick(t: number) {
    const k = this.at(t);
    const n = DoubleIntegral.N[k];
    this.labels = n ? ["n = " + n + " × " + n, "V ≈ " + columns(n).toFixed(3)] : ["n → ∞", "V = " + columns(400).toFixed(3)];
  }
  beads(b: Beads, t: number) {
    const m = Math.floor(Math.sqrt(b.n));
    const w = (2 * SIDE) / m;
    const k = this.at(t);
    const { AT, N } = DoubleIntegral;
    const high = (n: number, c: number, r: number) => {
      const q = n || m;
      return hills(-SIDE + ((Math.floor((c / m) * q) + 0.5) * 2 * SIDE) / q, -SIDE + ((Math.floor((r / m) * q) + 0.5) * 2 * SIDE) / q);
    };
    const n = N[k];
    for (let r = 0, i = 0; r < m; r++) {
      for (let c = 0; c < m; c++, i++) {
        // The new columns come in from one corner
        const since = t - AT[k] - ((r + c) / (2 * m)) * 1.0;
        const u = smooth(since / 0.5);
        const h = mix(high(N[(k + 3) % 4], c, r), high(n, c, r), u);
        const odd = n ? (Math.floor((c / m) * n) + Math.floor((r / m) * n)) & 1 : 0;
        const wave = Math.exp(-(((since - 0.25) / 0.16) ** 2));
        b.put(i, -SIDE + (c + 0.5) * w, 0.09 + h / 2, -SIDE + (r + 0.5) * w, w * 0.97, h, w * 0.97, Math.max(wave, clamp01((h - 0.75) / 0.85) * 0.95 - (odd ? 0.3 : 0)), 0);
      }
    }
    b.hide(m * m, 0, 0.5, 0);
  }
}

// ------------------------------------------------------------------ all of them
const TURN = [10.4, 8.5, 8.5, 9.6];
const SWAP = 1.25;
export class Maths implements Station {
  readonly group = new T.Group();
  readonly w = 2.4;
  readonly h = 1.7;
  readonly center = new T.Vector3(0, 1.05, 0);
  readonly pitch = 0.46;
  readonly yaw = -0.4;
  readonly hull: readonly T.Vector3[] = [
    [-2.2, 0, 0.55], [2.2, 0, 0.55], [-2.2, 0, -0.55], [2.2, 0, -0.55], [-1.62, 0, 1.62], [1.62, 0, 1.62], [-1.62, 0, -1.62], [1.62, 0, -1.62],
    [-1.9, 1.35, 0], [1.9, 1.35, 0], [-1.2, 2.35, 0], [1.2, 2.35, 0],
  ].map((p) => new T.Vector3(...p));
  readonly pins = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  private readonly all: readonly Figure[] = [new Revolution(), new Divergence(), new Curl(), new DoubleIntegral()];
  private at = 0;
  private age = 0;
  private readonly shown = [1, 0, 0, 0];
  private seen?: Beads;
  private old?: { p: Float32Array; s: Float32Array; q: Float32Array };
  constructor() {
    this.all.forEach((f) => this.group.add(f.kit.group));
  }
  private turnTo(k: number) {
    // Keep the picture the beads are leaving
    const b = this.seen;
    if (b) this.old = { p: b.p.slice(), s: b.s.slice(), q: b.q.slice() };
    this.at = k;
    this.age = 0;
  }
  private get time() {
    const f = this.all[this.at];
    return Math.max(0, this.age - SWAP * 0.6) % f.long;
  }
  tick(f: Frame) {
    if (f.p < 0.2 && f.value === null) {
      this.at = 0;
      this.age = SWAP * 0.6;
      this.old = undefined;
    }
    this.age += f.dt;
    const last = this.all.length - 1;
    const want = f.value !== null ? Math.round(clamp01(f.value) * last) : this.age > TURN[this.at] + SWAP * 0.6 ? (this.at + 1) % this.all.length : this.at;
    if (want !== this.at) this.turnTo(want);
    if (f.reduced) {
      this.age = this.all[this.at].still + SWAP * 0.6;
      this.old = undefined;
    }
    this.all.forEach((g, k) => {
      const on = k === this.at ? 1 : 0;
      this.shown[k] = f.reduced ? on : clamp01(this.shown[k] + (on ? 1.15 : -2.2) * f.dt);
      g.kit.group.visible = this.shown[k] > 0.001;
      if (!g.kit.group.visible) return;
      g.kit.pose(Math.min(f.p, this.shown[k]));
      if (on) g.tick(this.time);
    });
    this.all[this.at].pins.forEach((p, k) => this.pins[k].copy(p));
  }
  note() {
    return { topic: this.at, labels: this.age > SWAP ? this.all[this.at].labels : [] };
  }
  beads(b: Beads) {
    this.all[this.at].beads(b, this.time);
    const { old } = this;
    if (old && old.p.length === b.p.length && this.age < SWAP + 0.4) {
      for (let i = 0; i < b.n; i++) {
        const u = smooth((this.age - rand(i, 41) * 0.5) / (SWAP - 0.2));
        if (u >= 1) continue;
        const k = i * 4;
        const arc = Math.sin(u * Math.PI);
        const a = rand(i, 42) * TAU + u * 2.4;
        const wide = arc * (0.2 + rand(i, 43) * 0.5);
        const same = old.q[k] * b.q[k] + old.q[k + 1] * b.q[k + 1] + old.q[k + 2] * b.q[k + 2] + old.q[k + 3] * b.q[k + 3] < 0 ? -1 : 1;
        for (let j = 0; j < 4; j++) {
          b.p[k + j] = mix(old.p[k + j], b.p[k + j], u);
          b.s[k + j] = mix(old.s[k + j], b.s[k + j], u);
          b.q[k + j] = mix(old.q[k + j] * same, b.q[k + j], u);
        }
        const l = Math.hypot(b.q[k], b.q[k + 1], b.q[k + 2], b.q[k + 3]) || 1;
        for (let j = 0; j < 4; j++) b.q[k + j] /= l;
        b.p[k] += Math.cos(a) * wide;
        b.p[k + 1] += arc * (0.25 + rand(i, 44) * 0.6);
        b.p[k + 2] += Math.sin(a) * wide;
        const fly = arc * 0.05;
        for (let j = 0; j < 3; j++) b.s[k + j] = Math.max(mix(b.s[k + j], Math.min(b.s[k + j], 0.06), arc), fly);
        b.s[k + 3] = Math.max(b.s[k + 3], arc * 0.9);
      }
    }
    this.seen = b;
  }
}
