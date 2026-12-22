import * as T from "three";
import type { Beads } from "./beads";
import {
  alu, Assembly, box, capsule, carbon, clamp, clamp01, copper, damp, gauss, glass, iron, line, mesh, mix, rand, ring, rod, smooth, steel, TAU,
} from "./kit";
import type { Mode } from "./plate";
import type { Frame, Station } from "./station";

// One phenomenon for each of the seven courses. Each is computed from its own equation;
// the slider of the course is `value`, and without it the scene moves by itself.

abstract class Lab implements Station {
  readonly group: T.Group;
  readonly w: number = 2.45;
  readonly h: number = 1.75;
  readonly center = new T.Vector3(0, 0.35, 0);
  readonly pitch: number = 0.56;
  readonly yaw: number = -0.42;
  readonly snug = true;
  protected readonly kit = new Assembly();
  constructor() {
    this.group = this.kit.group;
  }
  abstract tick(f: Frame): void;
  abstract beads(b: Beads, f: Frame): void;
}

/** Rows and columns of a sheet that uses all n beads. */
const sheet = (n: number, ratio: number) => {
  const cols = Math.floor(Math.sqrt(n * ratio));
  return { cols, rows: Math.floor(n / cols) };
};

// ------------------------------------------------------------------ MS3103 heat transfer
// Shell-and-tube heat exchanger, cut open. Hot water runs through the tubes from left to
// right, the coolant runs the other way around them, up and down past the baffles. Every
// bead has the temperature of the place it is at, from the counterflow equations:
//   dTh/dx = -NTUh (Th - Tc),  dTc/dx = -NTUc (Th - Tc)
const SHELL = { half: 1.75, r: 0.72, y: 1.26 };
const TUBE = 0.115;
const PITCH = 0.4;
const TUBES: readonly (readonly [y: number, z: number])[] = [
  [0, 0], ...Array.from({ length: 6 }, (_, k) => [Math.sin((k * Math.PI) / 3) * PITCH, Math.cos((k * Math.PI) / 3) * PITCH] as const),
];
const ROOMS = 5; // compartments between the baffles
const WINDOW = 0.2; // a baffle ends this far past the middle
const HOT = 90;
const COLD = 25;
export class Exchanger extends Lab {
  readonly center = new T.Vector3(0, 1.2, 0);
  readonly h = 1.7;
  readonly pitch = 0.42;
  readonly yaw = -0.34;
  readonly pins = [
    new T.Vector3(-1.6, 0.1, 0.6), new T.Vector3(2.02, SHELL.y + 1.22, 0), new T.Vector3(1.82, 0.1, 0.6), new T.Vector3(-1.4, SHELL.y + 1.32, 0),
  ];
  private flow = 1;
  private hot = 0;
  private cold = 0;
  private th = { in: HOT, k: 0, a: 1, d: 1 };
  private tc = { out: COLD, k: 0 };

  constructor() {
    super();
    const { half, r, y } = SHELL;
    const wall = new T.MeshStandardMaterial({ color: 0xc3c8c7, roughness: 0.34, metalness: 0.7, side: T.DoubleSide });
    // The opening looks up and to the front
    const from = (125 * Math.PI) / 180;
    const arc = (200 * Math.PI) / 180;
    const pipe = (rad: number, len: number, mat: T.Material, start = 0, length = TAU) => {
      const g = new T.CylinderGeometry(rad, rad, len, 72, 1, true, start, length);
      return mesh(g.rotateZ(Math.PI / 2), mat);
    };
    this.kit.add(box(4.3, 0.06, 1.35, alu, [0, 0.03, 0]), [0, -0.5, 0]);
    for (const x of [-1.05, 1.05]) {
      const saddle = new T.Shape();
      saddle.moveTo(-0.62, 0).lineTo(0.62, 0).lineTo(0.62, 0.62);
      saddle.absarc(0, y - 0.08, r + 0.02, -0.55, Math.PI + 0.55, true);
      saddle.lineTo(-0.62, 0.62);
      const m = mesh(new T.ExtrudeGeometry(saddle, { depth: 0.12, bevelEnabled: false }).rotateY(Math.PI / 2), iron, [x - 0.06, 0.08, 0]);
      this.kit.add(m, [0, -0.6, 0], 0.1);
    }
    const back = pipe(r, half * 2, wall, from, arc);
    back.position.y = y;
    this.kit.add(back, [0, 0, -1.4], 0.25);
    const front = pipe(r, half * 2, glass, from + arc, TAU - arc);
    front.position.y = y;
    front.castShadow = false;
    front.renderOrder = 3;
    this.kit.add(front, [0, 1.6, 1.2], 0.9);
    // The two edges of the cut
    for (const a of [from, from + arc]) this.kit.add(box(half * 2, 0.045, 0.03, copper, [0, y + Math.sin(a) * r, Math.cos(a) * r], [-a, 0, 0]), [0, 0, -1.4], 0.3);
    // Tube sheets and baffles, drilled where the tubes go through
    const plate = (cut: number | null, depth: number, mat: T.Material) => {
      const q = new T.Shape();
      const rad = r - 0.015;
      if (cut === null) q.absarc(0, 0, rad, 0, TAU, false);
      else {
        const b = Math.asin(cut / rad);
        q.absarc(0, 0, rad, Math.PI - b, TAU + b, false);
        q.closePath();
      }
      for (const [ty, tz] of TUBES) if (cut === null || ty < cut) q.holes.push(new T.Path().absarc(-tz, ty, TUBE, 0, TAU, true));
      return mesh(new T.ExtrudeGeometry(q, { depth, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, -depth / 2).rotateY(Math.PI / 2), mat);
    };
    for (const e of [-1, 1]) {
      const sheet_ = plate(null, 0.06, steel);
      sheet_.position.set(e * (half - 0.03), y, 0);
      this.kit.add(sheet_, [e * 1.1, 0, 0], 0.35);
      // Flanges with a gasket between them
      const rim = new T.Shape().absarc(0, 0, r + 0.15, 0, TAU, false);
      rim.holes.push(new T.Path().absarc(0, 0, r, 0, TAU, true));
      const flange = new T.Group();
      for (const [off, mat, d] of [[-0.05, alu, 0.07], [0.0, copper, 0.02], [0.05, alu, 0.07]] as const) {
        flange.add(mesh(new T.ExtrudeGeometry(rim, { depth: d, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -d / 2).rotateY(Math.PI / 2), mat, [off, 0, 0]));
      }
      const bolts = new T.InstancedMesh(new T.CylinderGeometry(0.026, 0.026, 0.24, 6).rotateZ(Math.PI / 2), iron, 14);
      const at = new T.Matrix4();
      for (let k = 0; k < 14; k++) bolts.setMatrixAt(k, at.makeTranslation(0, Math.sin((k / 14) * TAU) * (r + 0.085), Math.cos((k / 14) * TAU) * (r + 0.085)));
      bolts.castShadow = true;
      flange.add(bolts);
      flange.position.set(e * (half + 0.05), y, 0);
      this.kit.add(flange, [e * 1.3, 0, 0], 0.45);
      // Heads: open to the same side as the shell
      const start = e > 0 ? 125 : 215;
      const dome = (mat: T.Material, a: number, l: number) => {
        const g = new T.SphereGeometry(r, 56, 20, (a * Math.PI) / 180, (l * Math.PI) / 180, 0, Math.PI / 2);
        const m = mesh(g.scale(1, 0.72, 1).rotateZ((-e * Math.PI) / 2), mat);
        m.position.set(e * (half + 0.12), y, 0);
        return m;
      };
      this.kit.add(dome(wall, start, 200), [e * 1.6, 0, 0], 0.55);
      const lid = dome(glass, start + 200, 160);
      lid.castShadow = false;
      lid.renderOrder = 3;
      this.kit.add(lid, [e * 1.6, 0.6, 0.6], 0.9);
    }
    for (let k = 1; k < ROOMS; k++) {
      const b = plate(WINDOW, 0.03, alu);
      b.position.set(half - (k * half * 2) / ROOMS, y, 0);
      // Water passes above the first, below the second and so on
      if (k % 2 === 0) b.rotation.x = Math.PI;
      this.kit.add(b, [0, 1.7, 0], 0.4 + k * 0.06);
    }
    const tubes = new T.InstancedMesh(new T.CylinderGeometry(TUBE, TUBE, half * 2 + 0.06, 28, 1, true).rotateZ(Math.PI / 2), glass.clone(), TUBES.length);
    (tubes.material as T.MeshStandardMaterial).opacity = 0.26;
    const at = new T.Matrix4();
    TUBES.forEach(([ty, tz], k) => tubes.setMatrixAt(k, at.makeTranslation(0, y + ty, tz)));
    tubes.renderOrder = 2;
    this.kit.add(tubes, [-3.2, 0, 0], 0.7);
    // Four connections
    for (const [x, up] of [[-2.02, -1], [2.02, 1], [1.4, -1], [-1.4, 1]] as const) {
      const n = new T.Group();
      const long = up > 0 ? 0.42 : 0.5;
      n.add(rod(0.15, long, wall, [0, 0, 0], undefined, 40), rod(0.22, 0.05, alu, [0, (up * long) / 2, 0], undefined, 40));
      n.position.set(x, y + up * (Math.abs(x) > half ? r * 0.84 : r + 0.02) + (up * long) / 2, 0);
      this.kit.add(n, [0, up * 0.8, 0], 0.65);
    }
  }

  private solve() {
    // Capacity of the coolant stream, with the hot stream as 1. The film on the shell side gets
    // thinner with flow to the power 0.55, as in Kern's method.
    const ua = 1.7 / (0.45 + 0.55 * Math.pow(this.flow, -0.55));
    const nh = ua;
    const nc = ua / this.flow;
    const a = nh - nc;
    const e1 = Math.abs(a) < 1e-4 ? 1 : (1 - Math.exp(-a)) / a;
    const d = (HOT - COLD) / (1 + nc * e1);
    this.th = { in: HOT, k: nh, a, d };
    this.tc = { out: HOT - d, k: nc };
  }
  /** Temperatures at x, from 0 where the hot water comes in to 1 */
  private temperature(x: number): [hot: number, cold: number] {
    const { a, d, k } = this.th;
    const e = Math.abs(a) < 1e-4 ? x : (1 - Math.exp(-a * x)) / a;
    return [HOT - k * d * e, this.tc.out - this.tc.k * d * e];
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    const want = f.value === null ? 1.15 + Math.sin(f.t * 0.4) * 0.75 : mix(0.3, 2.3, f.value);
    this.flow += (want - this.flow) * (f.reduced ? 1 : damp(4, f.dt));
    this.solve();
    if (f.reduced) return;
    this.hot += f.dt * 0.13;
    this.cold += f.dt * (0.025 + 0.055 * this.flow);
  }
  note() {
    const [ho] = this.temperature(1).map(Math.round);
    return { labels: [HOT, ho, COLD, Math.round(this.tc.out)].map((v) => v + " °C") };
  }
  beads(b: Beads) {
    const { half, r, y } = SHELL;
    const tone = (t: number) => 4 + clamp01((t - COLD) / (HOT - COLD));
    const nh = Math.floor(b.n * 0.36);
    const nc = b.n - nh;
    // Through the tubes
    const way = [0, 0.05, 0.12, 0.88, 0.95, 1];
    for (let i = 0; i < nh; i++) {
      const u = (i / nh + rand(i, 1) * 0.02 + this.hot) % 1;
      const [ty, tz] = TUBES[i % 7];
      let k = 0;
      while (u > way[k + 1]) k++;
      const e = (u - way[k]) / (way[k + 1] - way[k]);
      const wide = [0.1, 0.24, 0.075, 0.075, 0.24, 0.1];
      const q = mix(wide[k], wide[k + 1], e);
      const a = rand(i, 2) * TAU + u * 26;
      const rad = Math.sqrt(rand(i, 3)) * q;
      const px = [-2.02, -2.02, -half, half, 2.02, 2.02];
      const py = [-r - 0.4, ty * 0.6 - 0.12, ty, ty, ty * 0.6 + 0.12, r + 0.42];
      const pz = [0, tz * 0.6, tz, tz, tz * 0.6, 0];
      const x = mix(px[k], px[k + 1], e);
      const fade = smooth(u * 30) * smooth((1 - u) * 30);
      b.ball(i, x, y + mix(py[k], py[k + 1], e) + Math.sin(a) * rad, mix(pz[k], pz[k + 1], e) + Math.cos(a) * rad, 0.052 * fade, tone(this.temperature(clamp01((x + half) / (2 * half)))[0]));
    }
    // Around them
    const long = (half * 2) / ROOMS;
    for (let j = 0; j < nc; j++) {
      const i = nh + j;
      const u = (j / nc + rand(j, 1) * 0.03 + this.cold) % 1;
      const lane = rand(j, 2) - 0.5;
      const zr = (rand(j, 3) - 0.5) * 1.9;
      const jy = (rand(j, 4) - 0.5) * 0.34;
      let x: number;
      let dy: number;
      let z: number;
      if (u < 0.05 || u > 0.95) {
        // In at the bottom right, out at the top left
        const e = u < 0.05 ? u / 0.05 : (1 - u) / 0.05;
        const s = u < 0.05 ? -1 : 1;
        const open = smooth(e);
        x = -s * 1.4 + lane * mix(0.18, 0.62, open);
        dy = s * mix(r + 0.4, 0.55, e);
        z = zr * mix(0.1, 0.45, open);
      } else {
        const q = ((u - 0.05) / 0.9) * ROOMS;
        const k = Math.min(ROOMS - 1, Math.floor(q));
        const e = q - k;
        const first = k === 0 ? 0.5 : 0;
        const lastly = k === ROOMS - 1 ? 0.5 : 1;
        const across = mix(first, lastly, smooth(e)) + lane * Math.sin(e * Math.PI) * 0.78 + lane * (k === 0 ? (1 - e) * 0.8 : k === ROOMS - 1 ? e * 0.8 : 0);
        x = half - long * (k + clamp(across, 0.05, 0.95));
        if (e < 0.06 || e > 0.94) x = half - long * (k + clamp(across, 0, 1));
        dy = (k % 2 ? 1 : -1) * Math.cos(e * Math.PI) * 0.5 + jy;
        const room = Math.sqrt(Math.max(0.01, (r - 0.05) ** 2 - dy * dy));
        z = clamp(zr, -0.96, 0.96) * room;
        // It cannot run through a tube, so it goes around
        for (const [ty, tz] of TUBES) {
          const ay = dy - ty;
          const az = z - tz;
          const d = Math.hypot(ay, az);
          if (d < TUBE + 0.035) {
            const g = (TUBE + 0.035) / (d || 1);
            dy = ty + ay * g;
            z = tz + az * g;
          }
        }
      }
      const fade = smooth(u * 34) * smooth((1 - u) * 34);
      b.ball(i, x, y + dy, z, (0.034 + rand(j, 5) * 0.014) * fade, tone(this.temperature(clamp01((x + half) / (2 * half)))[1]));
    }
  }
}

// ------------------------------------------------------------------ MS2103 thermodynamics
// Isentropic compression of an ideal gas: p V^k and T V^(k-1) stay constant, k = 1.4
const KAPPA = 1.4;
const BORE = 0.78;
const STROKE = 1.9;
export class Piston extends Lab {
  readonly center = new T.Vector3(0.1, 1.02, 0);
  readonly h = 1.72;
  readonly pitch = 0.3;
  readonly yaw = -0.36;
  private readonly head = new T.Group();
  private readonly mark = new T.Mesh(new T.IcosahedronGeometry(0.075, 3), copper);
  readonly pins = [new T.Vector3(2.28, 0.2, 0.5), new T.Vector3(0.3, 2.42, 0.5), new T.Vector3(-1.05, 3.3, 0), new T.Vector3(0, 0, 0.5)];
  private v = 1;
  private gas?: Float32Array;
  constructor() {
    super();
    const x = -1.05;
    this.kit.add(rod(BORE + 0.2, 0.14, alu, [x, 0.07, 0], undefined, 72), [0, -0.6, 0]);
    const wall = mesh(new T.CylinderGeometry(BORE + 0.03, BORE + 0.03, STROKE + 0.12, 72, 1, true), glass, [x, 0.2 + STROKE / 2, 0]);
    wall.castShadow = false;
    wall.renderOrder = 2;
    this.kit.add(wall, [0, 2, 0], 0.3);
    this.kit.add(ring(BORE + 0.04, 0.03, steel, [x, 0.17, 0]), [0, 1, 0], 0.2);
    this.kit.add(ring(BORE + 0.04, 0.03, steel, [x, 0.27 + STROKE, 0]), [0, 2.4, 0], 0.4);
    for (let k = 0; k < 4; k++) {
      const a = k * (Math.PI / 2) + Math.PI / 4;
      this.kit.add(rod(0.025, STROKE + 0.2, steel, [x + Math.cos(a) * (BORE + 0.14), 0.2 + STROKE / 2, Math.sin(a) * (BORE + 0.14)]), [0, 2, 0], 0.5);
    }
    this.head.add(
      rod(BORE - 0.01, 0.16, alu, [0, 0.08, 0], undefined, 72), ring(BORE - 0.015, 0.018, copper, [0, 0.05, 0]), ring(BORE - 0.015, 0.018, carbon, [0, 0.11, 0]),
      rod(0.09, 0.9, steel, [0, 0.6, 0]), rod(0.2, 0.07, iron, [0, 1.06, 0]),
    );
    this.head.position.x = x;
    this.kit.add(this.head, [0, 1.6, 0], 0.6);
    // Pressure against volume
    this.kit.add(rod(0.016, 1.9, iron, [1.25, 0.12, 0.5], [0, 0, Math.PI / 2]), [1, 0, 0], 0.5);
    this.kit.add(rod(0.016, 2.1, iron, [0.3, 1.17, 0.5]), [0, 1, 0], 0.6);
    this.mark.castShadow = true;
    this.kit.add(this.mark, [0, 1, 0], 0.9);
  }
  private curve(v: number): [number, number] {
    return [0.3 + (v - 0.2) * 2.05, 0.12 + (Math.pow(v, -KAPPA) / Math.pow(0.36, -KAPPA)) * 1.9];
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    const want = f.value === null ? 0.68 + Math.cos(f.t * 1.1) * 0.32 : mix(0.36, 1, f.value);
    this.v += (want - this.v) * (f.reduced ? 1 : damp(6, f.dt));
    this.head.position.y = 0.2 + STROKE * this.v + (1 - f.p) * 1.6;
    const [x, y] = this.curve(this.v);
    this.mark.position.set(x, y, 0.5);
    this.pins[2].y = 1.72 + STROKE * this.v;
    this.pins[3].set(x + 0.52, y + 0.16, 0.5);
    if (!this.gas || f.reduced) return;
    // Speed of the particles goes with the square root of temperature
    const s = Math.sqrt(Math.pow(this.v, 1 - KAPPA)) * f.dt;
    const g = this.gas;
    const lim = BORE - 0.05;
    for (let i = 0; i < g.length; i += 6) {
      g[i] += g[i + 3] * s;
      g[i + 1] += (g[i + 4] * s) / (STROKE * this.v);
      g[i + 2] += g[i + 5] * s;
      if (g[i + 1] < 0 || g[i + 1] > 1) {
        g[i + 1] = clamp01(g[i + 1]);
        g[i + 4] *= -1;
      }
      const r = Math.hypot(g[i], g[i + 2]);
      if (r > lim) {
        const nx = g[i] / r;
        const nz = g[i + 2] / r;
        const d = g[i + 3] * nx + g[i + 5] * nz;
        g[i + 3] -= 2 * d * nx;
        g[i + 5] -= 2 * d * nz;
        g[i] = nx * lim;
        g[i + 2] = nz * lim;
      }
    }
  }
  note() {
    return { labels: ["V", "p", "T × " + Math.pow(this.v, 1 - KAPPA).toFixed(2), "p × " + Math.pow(this.v, -KAPPA).toFixed(1)] };
  }
  beads(b: Beads) {
    const m = Math.min(900, Math.floor(b.n * 0.42));
    if (!this.gas) {
      this.gas = new Float32Array(m * 6);
      for (let i = 0; i < m; i++) {
        const a = rand(i, 1) * TAU;
        const r = Math.sqrt(rand(i, 2)) * (BORE - 0.06);
        this.gas.set([Math.cos(a) * r, rand(i, 3), Math.sin(a) * r, gauss(i, 4) * 0.8, gauss(i, 5) * 0.8, gauss(i, 6) * 0.8], i * 6);
      }
    }
    const hot = (Math.pow(this.v, 1 - KAPPA) - 1) / 0.5;
    for (let i = 0; i < m; i++) {
      const o = i * 6;
      const fast = Math.hypot(this.gas[o + 3], this.gas[o + 4], this.gas[o + 5]) / 1.6 - 0.75;
      b.ball(i, -1.05 + this.gas[o], 0.17 + this.gas[o + 1] * (STROKE * this.v - 0.02), this.gas[o + 2], 0.052, clamp(hot * 0.95 + fast * 0.7 - 0.25, -0.7, 1));
    }
    // The isentrope, a few rows deep so it reads as a surface
    let i = m;
    const cols = 90;
    const rows = Math.min(12, Math.floor((b.n - m) / cols));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++, i++) {
        const v = mix(0.34, 1.08, c / (cols - 1));
        const [x, y] = this.curve(v);
        const past = Math.abs(v - this.v) < 0.018;
        b.put(i, x, y, 0.5 - r * 0.055, 0.024, 0.024, 0.044, past ? 1 : -0.6 + (r / rows) * 0.6, 0.3);
      }
    }
    b.hide(i, -1, 0.5, 0);
  }
}

// ------------------------------------------------------------------ MS3104 vibrations
// Vibration modes of a square plate with free edges. They are solved in plate.ts when the
// visitor comes near, so the shapes and the frequencies are those of a real plate.
const MODES = 9;
export class Chladni extends Lab {
  readonly center = new T.Vector3(0, 0.42, 0);
  readonly h = 1.95;
  readonly pitch = 0.68;
  readonly yaw = -0.6;
  private weights: number[] = Array.from({ length: MODES }, (_, k) => (k === 0 ? 1 : 0));
  readonly pins = [new T.Vector3(1.5, 0.92, 1.52)];
  private at = 0;
  private table?: readonly Mode[];
  private size = 0;
  constructor() {
    super();
    this.kit.add(rod(0.42, 0.16, alu, [0, 0.08, 0], undefined, 64), [0, -0.5, 0]);
    this.kit.add(rod(0.3, 0.2, carbon, [0, 0.24, 0], undefined, 64), [0, 0.6, 0], 0.2);
    this.kit.add(ring(0.3, 0.02, copper, [0, 0.32, 0]), [0, 1, 0], 0.4);
    this.kit.add(rod(0.05, 0.3, steel, [0, 0.46, 0]), [0, 1.4, 0], 0.5);
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    this.at = f.value === null ? Math.floor(f.t / 4.5) % MODES : Math.round(f.value * (MODES - 1));
    const k = f.reduced ? 1 : damp(5, f.dt);
    this.weights = this.weights.map((w, j) => w + ((j === this.at ? 1 : 0) - w) * k);
  }
  note() {
    return this.table ? { labels: [(this.table[this.at].omega / this.table[0].omega).toFixed(2) + " f₁"] } : {};
  }
  private solving?: Promise<unknown>;
  ready() {
    return (this.solving ??= import("./plate").then(({ plateModes }) => (this.table = plateModes(this.size, MODES))));
  }
  beads(b: Beads, f: Frame) {
    if (!this.size) {
      this.size = Math.floor(Math.sqrt(b.n));
      this.ready();
    }
    const n = this.size;
    const live = this.weights.map((w, k) => [w, this.table?.[k].shape] as const).filter(([w]) => w > 0.004);
    const beat = f.reduced ? 1 : Math.sin(f.t * 9);
    const gap = 2.7 / (n - 1);
    for (let j = 0, i = 0; j < n; j++) {
      for (let c = 0; c < n; c++, i++) {
        let u = this.table ? 0 : 1;
        for (const [w, t] of live) if (t) u += w * t[i];
        const still = this.table ? Math.exp(-u * u * 170) : 0;
        const h = 0.035 + still * 0.05;
        b.put(i, c * gap - 1.35, 0.64 + (this.table ? u : 0) * beat * 0.2 + h / 2, j * gap - 1.35, gap * 0.86, h, gap * 0.86, still, 0);
      }
    }
    b.hide(n * n, 0, 0.6, 0);
  }
}

// ------------------------------------------------------------------ MS3105 instrumentation
// A step signal with sensor noise, and the same samples after a first-order low-pass filter
const RATE = 46; // samples per second
const LEN = 150;
export class Signal extends Lab {
  readonly center = new T.Vector3(0, 0.66, 0.1);
  readonly pitch = 0.42;
  readonly yaw = -0.46;
  readonly h = 1.62;
  readonly pins = [new T.Vector3(2.1, 1.78, -0.62), new T.Vector3(2.1, 1.78, 0.72)];
  private raw = new Float32Array(LEN);
  private clean = new Float32Array(LEN);
  private out = new Float32Array(LEN);
  private n = 0;
  private bank = 0;
  private y = 0.5;
  constructor() {
    super();
    this.kit.add(box(4.3, 0.08, 2.0, alu, [0, 0.04, 0.05]), [0, -0.5, 0]);
    for (const z of [-0.62, 0.72]) this.kit.add(rod(0.014, 4.2, iron, [0, 0.12, z], [0, 0, Math.PI / 2]), [-1, 0, 0], 0.4);
    this.kit.add(box(0.12, 1.5, 0.12, carbon, [2.1, 0.82, -0.62]), [0, 1, 0], 0.5);
    this.kit.add(box(0.12, 1.5, 0.12, carbon, [2.1, 0.82, 0.72]), [0, 1, 0], 0.6);
  }
  private truth(k: number) {
    const s = Math.floor(k / 52);
    const e = smooth(((k % 52) / 52) * 9);
    return mix(0.22 + rand(s, 1) * 0.6, 0.22 + rand(s + 1, 1) * 0.6, e);
  }
  private sample(tau: number) {
    const k = this.n++;
    const c = this.truth(k);
    const r = c + gauss(k, 2) * 0.085;
    // y += (x - y) dt / (tau + dt)
    const dt = 1 / RATE;
    this.y += (r - this.y) * (dt / (tau + dt));
    const o = k % LEN;
    this.clean[o] = c;
    this.raw[o] = r;
    this.out[o] = this.y;
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    const tau = mix(0.01, 0.55, (f.value ?? 0.34) ** 1.5);
    if (!this.n) for (let k = 0; k < LEN; k++) this.sample(tau);
    this.bank += f.reduced ? 0 : f.dt * RATE;
    while (this.bank >= 1) {
      this.bank--;
      this.sample(tau);
    }
  }
  note() {
    return { labels: ["raw", "filtered"] };
  }
  beads(b: Beads) {
    const cols = LEN - 2;
    let i = 0;
    const deep = Math.max(4, Math.floor((b.n * 0.36) / cols));
    const wide = Math.max(4, Math.floor((b.n * 0.52) / cols));
    const x = (c: number) => ((c - this.bank) / cols - 0.5) * 4.05;
    const at = (c: number) => (this.n - cols + c + LEN * 4) % LEN;
    for (let c = 0; c < cols; c++) {
      const o = at(c);
      // Readings: scattered around the true value
      for (let r = 0; r < deep && i < b.n; r++, i++) {
        const k = this.n - cols + c;
        const y = r === 0 ? this.raw[o] : this.clean[o] + gauss(k, 20 + r) * 0.085;
        b.ball(i, x(c), 0.12 + y * 1.3, -0.62 + (r / deep - 0.5) * 0.5, 0.03, -0.6);
      }
      for (let r = 0; r < wide && i < b.n; r++, i++) {
        b.put(i, x(c), 0.12 + this.out[o] * 1.3, 0.72 + (r / (wide - 1) - 0.5) * 0.5, 0.024, 0.03, 0.05, 1, 0.2);
      }
      // What the sensor should have read
      for (let r = 0; r < 2 && i < b.n; r++, i++) {
        b.put(i, x(c), 0.12 + this.clean[o] * 1.3, 0.72 + (r ? 0.31 : -0.31), 0.026, 0.02, 0.02, -1, 0.4);
      }
    }
    b.hide(i, 0, 0.6, 0);
  }
}

// ------------------------------------------------------------------ MS2105 kinematics
// Slider-crank. The surface is the path of every point of the connecting rod: a circle at
// the crank pin, a straight line at the piston, and every coupler curve in between.
const CRANK = 0.5;
export class SliderCrank extends Lab {
  readonly center = new T.Vector3(0.45, 0.86, -0.1);
  readonly w = 2.5;
  readonly pitch = 0.36;
  readonly yaw = 0.56;
  private readonly wheel = new T.Group();
  private readonly rod = new T.Group();
  private readonly bar: T.Mesh;
  private readonly slider = new T.Group();
  private a = 0.6;
  private L = 1.7;
  constructor() {
    super();
    this.kit.add(box(4.3, 0.1, 0.9, alu, [0.55, 0.05, 0.35]), [0, -0.5, 0]);
    this.kit.add(box(0.22, 0.86, 0.3, iron, [-0.85, 0.48, 0.16]), [0, -0.9, 0], 0.2);
    for (const y of [0.67, 1.13]) this.kit.add(box(1.9, 0.05, 0.3, steel, [1.55, y, 0.55]), [1.2, 0, 0], 0.4);
    for (const x of [0.68, 2.42]) this.kit.add(box(0.08, 1.1, 0.08, iron, [x, 0.6, 0.36]), [0, -1, 0], 0.3);
    this.wheel.add(
      rod(0.7, 0.1, carbon, [0, 0, 0], [Math.PI / 2, 0, 0], 72), ring(0.7, 0.03, steel, [0, 0, 0], [0, 0, 0]),
      rod(0.12, 0.2, steel, [0, 0, 0.04], [Math.PI / 2, 0, 0]), rod(0.075, 0.3, copper, [CRANK, 0, 0.18], [Math.PI / 2, 0, 0]),
    );
    this.wheel.position.set(-0.85, 0.9, 0.36);
    this.kit.add(this.wheel, [0, 0, 1.4], 0.4);
    const geo = new T.ExtrudeGeometry(capsule(1, 0.13, 0.1), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
    this.bar = mesh(geo, alu);
    this.rod.add(this.bar, rod(0.05, 0.16, copper, [0, 0, 0.05], [Math.PI / 2, 0, 0]));
    this.kit.add(this.rod, [0, 0, 1.6], 0.6);
    this.slider.add(box(0.42, 0.38, 0.32, alu), rod(0.06, 0.4, copper, [0, 0, 0], [Math.PI / 2, 0, 0]));
    this.kit.add(this.slider, [1.4, 0, 0], 0.7);
  }
  private point(a: number, s: number): [number, number] {
    const px = Math.cos(a) * CRANK;
    const py = Math.sin(a) * CRANK;
    const q = px + Math.sqrt(this.L * this.L - py * py);
    return [mix(px, q, s) - 0.85, mix(py, 0, s) + 0.9];
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    this.a += f.reduced ? 0 : f.dt * 1.9;
    const want = mix(1.15, 2.4, f.value ?? 0.45);
    this.L += (want - this.L) * (f.reduced ? 1 : damp(6, f.dt));
    const [x0, y0] = this.point(this.a, 0);
    const [x1, y1] = this.point(this.a, 1);
    const off = (1 - f.p) * 1.2;
    this.wheel.rotation.z = this.a;
    this.rod.position.set(x0, y0, 0.46 + off);
    this.rod.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    // Stretch the bar, not its ends
    const g = this.bar.geometry.attributes.position as T.BufferAttribute;
    if (Math.abs(this.drawn - this.L) > 0.002) {
      for (let i = 0; i < g.count; i++) if (this.ends[i]) g.setX(i, this.ends[i]! + this.L - 1);
      g.needsUpdate = true;
      this.bar.geometry.computeBoundingSphere();
      this.drawn = this.L;
    }
    this.slider.position.set(x1 + off, y1, 0.55);
  }
  private drawn = 1;
  private get ends() {
    if (!this.far) {
      const g = this.bar.geometry.attributes.position as T.BufferAttribute;
      this.far = Array.from({ length: g.count }, (_, i) => (g.getX(i) > 0.5 ? g.getX(i) : null));
    }
    return this.far;
  }
  private far?: (number | null)[];
  beads(b: Beads) {
    const { cols, rows } = sheet(b.n, 3.2);
    const now = ((this.a % TAU) + TAU) % TAU;
    for (let r = 0, i = 0; r < rows; r++) {
      const s = r / (rows - 1);
      for (let c = 0; c < cols; c++, i++) {
        const a = (c / cols) * TAU;
        const [x, y] = this.point(a, s);
        let d = Math.abs(a - now);
        d = Math.min(d, TAU - d);
        const on = Math.exp(-d * d * 90);
        b.ball(i, x, y, 0.12 - s * 1.7, 0.03 + on * 0.03, on > 0.12 ? on : r % 6 === 0 ? -0.8 : 0);
      }
    }
    b.hide(cols * rows, -0.4, 0.9, 0);
  }
}

// ------------------------------------------------------------------ WF2101 mechanics of materials
// Euler-Bernoulli beam on two supports with a point load. Colour is bending stress.
const SPAN = 3.7;
export class Beam extends Lab {
  readonly center = new T.Vector3(0, 0.72, 0);
  readonly h = 1.45;
  readonly pitch = 0.36;
  readonly yaw = -0.5;
  readonly pins = [new T.Vector3(-0.95, 1.12, 0.26), new T.Vector3(0, 0.16, 0.6)];
  private readonly load = new T.Group();
  private a = SPAN / 2;
  constructor() {
    super();
    this.kit.add(box(4.5, 0.09, 1.1, alu, [0, 0.045, 0]), [0, -0.5, 0]);
    const wedge = new T.Shape([new T.Vector2(-0.2, 0), new T.Vector2(0.2, 0), new T.Vector2(0, 0.42)]);
    const pin = mesh(new T.ExtrudeGeometry(wedge, { depth: 0.8, bevelEnabled: false }), iron, [-SPAN / 2, 0.09, -0.4]);
    this.kit.add(pin, [-0.8, -0.4, 0], 0.3);
    this.kit.add(rod(0.2, 0.8, iron, [SPAN / 2, 0.31, 0], [Math.PI / 2, 0, 0], 48), [0.8, -0.4, 0], 0.3);
    this.load.add(
      rod(0.2, 0.34, copper, [0, 0.62, 0], undefined, 48), rod(0.045, 0.34, steel, [0, 0.3, 0]),
      mesh(new T.ConeGeometry(0.1, 0.18, 32), steel, [0, 0.09, 0], [Math.PI, 0, 0]),
    );
    this.kit.add(this.load, [0, 1.6, 0], 0.7);
  }
  /** Deflection and slope at x for a load at a, scaled so the largest possible sag is 1. */
  private bend(x: number): [number, number, number] {
    const a = this.a;
    const L = SPAN;
    const k = 48 / (L * L * L);
    const one = (x1: number, b1: number): [number, number] => [
      (k * b1 * x1 * (L * L - b1 * b1 - x1 * x1)) / (6 * L), (k * b1 * (L * L - b1 * b1 - 3 * x1 * x1)) / (6 * L),
    ];
    const moment = (x < a ? x * (L - a) : a * (L - x)) / L / (L / 4);
    if (x <= a) return [...one(x, L - a), moment];
    const [w, s] = one(L - x, a);
    return [w, -s, moment];
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    const want = f.value === null ? SPAN * (0.5 + Math.sin(f.t * 0.55) * 0.34) : SPAN * mix(0.1, 0.9, f.value);
    this.a += (want - this.a) * (f.reduced ? 1 : damp(7, f.dt));
    const [w] = this.bend(this.a);
    this.load.position.set(this.a - SPAN / 2, 0.51 + 0.46 - w * 0.34 + (1 - f.p) * 1.6, 0);
  }
  note() {
    return { labels: ["compression", "tension"] };
  }
  beads(b: Beads) {
    const nz = b.n > 2600 ? 6 : 5;
    const ny = b.n > 2600 ? 8 : 6;
    const nx = Math.floor(b.n / (ny * nz));
    const H = 0.46;
    const D = 0.52;
    const dx = (SPAN + 0.2) / nx;
    let i = 0;
    for (let c = 0; c < nx; c++) {
      const x = clamp((c + 0.5) * dx - 0.1, 0, SPAN);
      const over = (c + 0.5) * dx - 0.1 - x;
      const [w, s, m] = this.bend(x);
      const sag = -w * 0.34 - over * s * 0.34;
      const slope = -s * 0.34;
      for (let r = 0; r < ny; r++) {
        const y = ((r + 0.5) / ny - 0.5) * H;
        for (let q = 0; q < nz; q++, i++) {
          // Plane sections stay plane: they turn with the slope
          const stress = -m * (y / (H / 2)) * 1.15;
          b.put(
            i, x + over - SPAN / 2 - y * slope, 0.51 + H / 2 + y + sag, ((q + 0.5) / nz - 0.5) * D,
            dx * 0.9, (H / ny) * 0.9, (D / nz) * 0.9, clamp(stress, -1, 1), 0,
          );
          const h = Math.atan(slope) / 2;
          b.q[i * 4 + 2] = Math.sin(h);
          b.q[i * 4 + 3] = Math.cos(h);
        }
      }
    }
    b.hide(i, 0, 0.7, 0);
  }
}

// ------------------------------------------------------------------ WF2102 differential equations
// x' = -s x - w y, y' = w x - s y, drawn on its energy surface. Every streak is the exact
// solution r = r0 exp(-s t) from its own starting point.
const OMEGA = 1.7;
export class Phase extends Lab {
  readonly center = new T.Vector3(0, 0.62, 0);
  readonly h = 1.7;
  readonly pitch = 0.6;
  private s = 0.35;
  private warp = 0;
  constructor() {
    super();
    this.kit.add(rod(0.3, 0.1, alu, [0, 0.05, 0], undefined, 64), [0, -0.5, 0]);
    for (const r of [0.6, 1.15, 1.7]) this.kit.add(ring(r, 0.011, iron, [0, 0.1 + r * r * 0.36, 0]), [0, 1, 0], r / 3);
    const pts = (x: number, z: number) => Array.from({ length: 41 }, (_, k) => {
      const u = (k / 20 - 1) * 1.7;
      return [u * x, 0.1 + u * u * 0.36, u * z] as const;
    });
    for (const [x, z] of [[1, 0], [0, 1], [0.707, 0.707], [0.707, -0.707]]) this.group.add(line(pts(x, z)));
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    const want = f.value === null ? 0.12 + Math.sin(f.t * 0.45) * 0.42 : mix(-0.5, 0.75, f.value);
    this.s += (want - this.s) * (f.reduced ? 1 : damp(4, f.dt));
    this.warp += f.reduced ? 0 : f.dt;
  }
  note() {
    return { s: this.s };
  }
  beads(b: Beads) {
    const tail = 15;
    const m = Math.floor(b.n / tail);
    const life = 4.2;
    for (let j = 0, i = 0; j < m; j++) {
      const u = (this.warp / life + rand(j, 1)) % 1;
      const turn = Math.floor(this.warp / life + rand(j, 1));
      const r0 = 0.32 + 1.0 * Math.sqrt(rand(j, 2 + (turn % 5)));
      const a0 = rand(j, 9 + (turn % 5)) * TAU;
      for (let k = 0; k < tail; k++, i++) {
        const t = (u - 0.5) * life - k * 0.045;
        const r = r0 * Math.exp(-this.s * t);
        const a = a0 + OMEGA * t;
        const fade = Math.sin(u * Math.PI) * (1 - k / tail) * smooth((1.86 - r) * 5);
        b.ball(i, Math.cos(a) * r, 0.13 + r * r * 0.36, Math.sin(a) * r, 0.062 * fade, k === 0 ? 1 : clamp01(0.75 - k / 9) || -0.35);
      }
    }
    b.hide(m * tail, 0, 0.2, 0);
  }
}
