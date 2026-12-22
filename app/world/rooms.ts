import * as T from "three";
import type { Beads } from "./beads";
import { alu, Assembly, box, capsule, carbon, clamp, clamp01, copper, damp, gauss, mesh, mix, rand, ring, rod, Slab, smooth, steel, TAU } from "./kit";
import type { Frame, Station } from "./station";

// ------------------------------------------------------------------ feedback loop
// Beads leave Build in order, scatter in class and fall into line behind Lead. Only the ones
// that still go their own way (copper) are left for Iterate.
export class Loop implements Station {
  readonly group: T.Group;
  readonly w = 3.7;
  readonly h = 2.1;
  readonly center = new T.Vector3(0, 0.78, 0);
  readonly pitch = 0.44;
  readonly yaw = -0.22;
  readonly pins = [new T.Vector3(-1.95, 0.95, -0.95), new T.Vector3(1.95, 0.95, -0.95), new T.Vector3(2.0, 0.95, 0.95), new T.Vector3(-2.0, 0.95, 0.95)];
  private readonly kit = new Assembly();
  constructor(photo?: string) {
    this.group = this.kit.group;
    if (photo) {
      const stand = new T.Group();
      const s = new Slab(photo);
      s.size(1.28, 2.28, 0.06);
      s.mesh.position.y = 1.24;
      stand.add(s.mesh, box(1.0, 0.1, 0.4, alu, [0, 0.05, 0]), box(1.0, 0.05, 0.1, copper, [0, 0.12, 0.1]));
      this.kit.add(stand, [0, 2.2, 0], 0.1);
    }
    this.pins.forEach((p, k) => {
      const gate = new T.Group();
      gate.add(box(0.12, 0.72, 0.1, k === 3 ? copper : alu, [0, 0.36, -0.36]), box(0.12, 0.72, 0.1, k === 3 ? copper : alu, [0, 0.36, 0.36]), box(0.3, 0.12, 0.84, k === 3 ? copper : carbon, [0, 0.72, 0]));
      gate.position.set(p.x, 0, p.z);
      this.kit.add(gate, [0, 1.4, 0], k * 0.2);
    });
  }
  /** Rounded track, u from 0 to 1, starting under the first gate and running clockwise. */
  private track(u: number): [x: number, z: number, dx: number, dz: number] {
    const straight = 4.2;
    const bend = Math.PI * 0.95;
    let d = (((u % 1) + 1) % 1) * (straight * 2 + bend * 2) + (2.1 - 1.55);
    const total = straight * 2 + bend * 2;
    d %= total;
    if (d < straight) return [d - 2.1, -0.95, 1, 0];
    d -= straight;
    if (d < bend) {
      const a = d / 0.95 - Math.PI / 2;
      return [2.1 + Math.cos(a) * 0.95, Math.sin(a) * 0.95, -Math.sin(a), Math.cos(a)];
    }
    d -= bend;
    if (d < straight) return [2.1 - d, 0.95, -1, 0];
    d -= straight;
    const a = d / 0.95 + Math.PI / 2;
    return [-2.1 + Math.cos(a) * 0.95, Math.sin(a) * 0.95, -Math.sin(a), Math.cos(a)];
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
  }
  beads(b: Beads, f: Frame) {
    const m = Math.min(b.n, 2400);
    const lanes = 9;
    const per = Math.floor(m / lanes);
    // Where the gates sit along the track
    const total = 8.4 + TAU * 0.95;
    const teach = 3.1 / total;
    const lead = (3.1 + 1.1 + Math.PI * 0.95) / total;
    const iterate = lead + teach;
    for (let i = 0; i < per * lanes; i++) {
      const lane = i % lanes;
      const u = (Math.floor(i / lanes) / per + (f.reduced ? 0 : f.t * 0.045)) % 1;
      const [x, z, dx, dz] = this.track(u);
      const id = (Math.floor(i / lanes) * 7 + lane * 13) % 997;
      const wrong = rand(id, 1) > 0.72;
      // Error grows after class starts and is taken out between Lead and Iterate
      const messy = smooth((u - teach) / 0.05) * (1 - smooth((u - iterate + 0.03) / 0.05)) * (wrong ? 1 : 1 - smooth((u - lead) / 0.06) * 0.85);
      const side = (lane / (lanes - 1) - 0.5) * 0.5 + gauss(id, 2) * 0.17 * messy;
      const up = 0.07 + Math.abs(gauss(id, 3)) * 0.24 * messy * (0.7 + 0.3 * Math.sin(f.t * 2 + id));
      const seen = smooth((u - lead) / 0.03) * (1 - smooth((u - iterate) / 0.02));
      b.put(i, x - dz * side, up, z + dx * side, 0.1, 0.05, 0.046, wrong ? seen : 0, 0.5 + messy * 0.5);
      b.aim(i, dx, 0, dz);
    }
    b.hide(per * lanes, 0, 0, 0);
  }
}

// ------------------------------------------------------------------ configuration space
// Two joint angles that both wrap around make a torus. The copper bead on it and the small
// arm in the middle always show the same pair of angles.
export class Torus implements Station {
  readonly group: T.Group;
  readonly w = 2.55;
  readonly h = 1.62;
  readonly center = new T.Vector3(0, 0.6, 0);
  readonly pitch = 0.72;
  readonly yaw = -0.3;
  private readonly kit = new Assembly();
  private readonly one = new T.Group();
  private readonly two = new T.Group();
  private readonly mark = new T.Mesh(new T.IcosahedronGeometry(0.1, 4), copper);
  private a = 0.4;
  private c = 1.2;
  constructor() {
    this.group = this.kit.group;
    const link = (l: number, r0: number, r1: number, mat: T.Material) => {
      const g = new T.ExtrudeGeometry(capsule(l, r0, r1), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
      g.rotateX(-Math.PI / 2);
      return mesh(g, mat);
    };
    this.one.add(link(0.42, 0.13, 0.1, carbon), rod(0.06, 0.12, copper, [0, 0.07, 0]));
    this.two.add(link(0.294, 0.09, 0.06, alu), rod(0.04, 0.1, copper, [0.294, 0.05, 0]));
    this.two.position.set(0.42, 0.09, 0);
    this.one.add(this.two);
    this.one.position.y = 0.62;
    this.kit.add(rod(0.1, 0.6, steel, [0, 0.3, 0]), [0, -0.8, 0]);
    this.kit.add(rod(0.3, 0.06, alu, [0, 0.03, 0], undefined, 64), [0, -0.5, 0]);
    this.kit.add(this.one, [0, 1.2, 0], 0.4);
    this.mark.castShadow = true;
    this.kit.add(this.mark, [0, 1.2, 0], 0.7);
  }
  private at(a: number, c: number, r = 0.58): [number, number, number] {
    const R = 1.62 + r * Math.cos(c);
    return [Math.cos(a) * R, 0.66 + r * Math.sin(c), -Math.sin(a) * R];
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    if (!f.reduced) {
      this.a += f.dt * 0.62;
      this.c += f.dt * 1.05;
    }
    this.one.rotation.y = this.a;
    this.two.rotation.y = this.c;
    const [x, y, z] = this.at(this.a, this.c, 0.64);
    this.mark.position.set(x, y + (1 - f.p) * 1.2, z);
  }
  beads(b: Beads) {
    const cols = Math.floor(Math.sqrt(b.n * 2.9));
    const rows = Math.floor(b.n / cols);
    for (let r = 0, i = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++, i++) {
        const u = (c / cols) * TAU;
        const v = (r / rows) * TAU + (c % 2) * (Math.PI / rows);
        const [x, y, z] = this.at(u, v);
        // How long ago the arm passed this pose
        const back = (((this.a - u) % TAU) + TAU) % TAU;
        const dv = Math.atan2(Math.sin(this.c - (back / 0.62) * 1.05 - v), Math.cos(this.c - (back / 0.62) * 1.05 - v));
        const trail = Math.exp(-dv * dv * 60) * (1 - back / TAU);
        b.ball(i, x, y, z, 0.05 + trail * 0.035, trail > 0.08 ? trail : c % 12 === 0 || r % 6 === 0 ? -0.55 : 0);
      }
    }
    b.hide(cols * rows, 0, 0.6, 0);
  }
}

// ------------------------------------------------------------------ project turntable
// Every documented project on one slewing bearing. The beads are its bearing balls.
export class Turntable implements Station {
  readonly group: T.Group;
  readonly w = 2.35;
  readonly h = 1.6;
  readonly center = new T.Vector3(0, 0.78, 0.5);
  readonly pitch = 0.3;
  readonly yaw = 0;
  private readonly kit = new Assembly();
  private readonly table = new T.Group();
  private a = 0.6;
  readonly doors: T.Object3D[] = [];
  private readonly front: number[] = [];
  constructor(private readonly srcs: readonly string[]) {
    this.group = this.kit.group;
    this.kit.add(rod(2.06, 0.1, alu, [0, 0.05, 0], undefined, 96), [0, -0.6, 0]);
    this.table.add(rod(1.72, 0.08, carbon, [0, 0.26, 0], undefined, 96), ring(1.72, 0.026, copper, [0, 0.3, 0]), rod(0.24, 0.2, steel, [0, 0.36, 0], undefined, 48));
    srcs.forEach((src, k) => {
      const s = new Slab(src);
      s.size(1, 1 / 1.6, 0.035);
      s.mesh.rotation.y = (k / srcs.length) * TAU;
      this.table.add(s.mesh);
      this.doors.push(s.mesh);
      this.front.push(0);
    });
    this.place();
    this.kit.add(this.table, [0, 1.2, 0], 0.3);
  }
  /** Screens stand side by side around the rim. The one in question comes forward and grows. */
  private place() {
    const n = this.doors.length;
    const w = Math.min(1.5, 2 * 1.52 * Math.tan(Math.PI / Math.max(3, n)) * 0.95);
    this.doors.forEach((o, k) => {
      const a = (k / n) * TAU;
      const u = smooth(this.front[k]);
      const size = mix(w, 2.15, u);
      const r = mix(1.52, 2.0, u);
      o.scale.set(size, size / 1.6, 0.035);
      o.position.set(Math.sin(a) * r, 0.34 + size / 3.2 + u * 0.12, Math.cos(a) * r);
    });
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
    const step = f.reduced ? 1 : f.dt * 1.9;
    this.front.forEach((v, k) => {
      const goal = !f.data.spin && k === f.at % this.front.length ? 1 : 0;
      this.front[k] = v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step);
    });
    this.place();
    // The project named beside it comes to the front. Afterwards it keeps turning slowly.
    const n = this.srcs.length;
    if (f.data.spin) this.a -= f.reduced ? 0 : f.dt * 0.2;
    else {
      const d = (-(f.at % n) / n) * TAU - this.a;
      this.a += Math.atan2(Math.sin(d), Math.cos(d)) * (f.reduced ? 1 : damp(4.5, f.dt));
    }
    this.table.rotation.y = this.a;
  }
  beads(b: Beads) {
    let i = 0;
    for (let r = 0; r < 4; r++) {
      const R = 1.78 + r * 0.075;
      const m = Math.round((TAU * R) / 0.074);
      for (let k = 0; k < m && i < b.n; k++, i++) {
        // Balls roll at half the speed of the ring they carry
        const a = (k / m) * TAU - this.a / 2;
        b.ball(i, Math.cos(a) * R, 0.135, Math.sin(a) * R, 0.066, k % 12 === 0 ? 1 : 0);
      }
    }
    b.hide(i, 0, 0.2, 0);
  }
}

// ------------------------------------------------------------------ flow around a screen
// Potential flow in the plane of the screen. The stream function is solved once on a grid
// where the screen is a solid body, and the beads are carried along by it. Where the gap is
// narrow the flow is fast, and fast is copper.
const WIDE = 8.4;
const TALL = 3.5;
const CELL = 0.075;
const NX = Math.round(WIDE / CELL) + 1;
const NY = Math.round(TALL / CELL) + 1;
const PANE = { w: 3.6, h: 2.25, y: 1.78 };
let stream: { psi: Float32Array; solid: Uint8Array } | null = null;
function solve() {
  const psi = new Float32Array(NX * NY);
  const solid = new Uint8Array(NX * NY);
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const x = i * CELL - WIDE / 2;
      const y = j * CELL;
      const o = j * NX + i;
      solid[o] = Math.abs(x) < PANE.w / 2 + 0.05 && Math.abs(y - PANE.y) < PANE.h / 2 + 0.05 ? 1 : 0;
      psi[o] = solid[o] ? PANE.y / TALL : j / (NY - 1);
    }
  }
  // Successive over-relaxation of Laplace's equation
  for (let k = 0; k < 420; k++) {
    for (let j = 1; j < NY - 1; j++) {
      for (let i = 1; i < NX - 1; i++) {
        const o = j * NX + i;
        if (!solid[o]) psi[o] += 1.88 * ((psi[o - 1] + psi[o + 1] + psi[o - NX] + psi[o + NX]) / 4 - psi[o]);
      }
    }
  }
  return { psi, solid };
}
const psiAt = (x: number, y: number) => {
  const u = clamp((x + WIDE / 2) / CELL, 0, NX - 1.001);
  const v = clamp(y / CELL, 0, NY - 1.001);
  const i = Math.floor(u);
  const j = Math.floor(v);
  const o = j * NX + i;
  const p = stream!.psi;
  return mix(mix(p[o], p[o + 1], u - i), mix(p[o + NX], p[o + NX + 1], u - i), v - j);
};
const blocked = (x: number, y: number) => Math.abs(x) < PANE.w / 2 + 0.03 && Math.abs(y - PANE.y) < PANE.h / 2 + 0.03;

export class Wind implements Station {
  readonly own = true;
  readonly group: T.Group;
  readonly w = 2.35;
  readonly h = 1.8;
  readonly center = new T.Vector3(0, 1.62, 0);
  readonly pitch = 0.12;
  readonly yaw = 0.3;
  readonly slab: Slab;
  readonly doors: T.Object3D[];
  private readonly kit = new Assembly();
  private p?: Float32Array;
  constructor(src: string) {
    this.group = this.kit.group;
    this.slab = new Slab(src);
    this.slab.size(PANE.w, PANE.h, 0.08);
    this.slab.mesh.position.y = PANE.y;
    this.doors = [this.slab.mesh];
    this.kit.add(new T.Group().add(this.slab.mesh), [0, 1.6, -0.6], 0.2);
    this.kit.add(box(1.5, 0.08, 0.7, alu, [0, 0.04, 0]), [0, -0.4, 0]);
    for (const x of [-0.5, 0.5]) this.kit.add(rod(0.03, 0.62, steel, [x, 0.36, 0]), [0, -0.8, 0], 0.1);
  }
  tick(f: Frame) {
    this.kit.pose(f.p);
  }
  beads(b: Beads, f: Frame) {
    stream ??= solve();
    const n = Math.min(b.n, 2300);
    const fresh = !this.p;
    const p = (this.p ??= new Float32Array(n * 4));
    // The pointer is a round body in the stream
    let hx = 1e3;
    let hy = 0;
    if (f.ray && Math.abs(f.ray.direction.z) > 0.05) {
      const k = -f.ray.origin.z / f.ray.direction.z;
      hx = f.ray.origin.x + f.ray.direction.x * k;
      hy = f.ray.origin.y + f.ray.direction.y * k;
    }
    const e = 0.04;
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      if (fresh || p[o + 2] <= 0 || p[o] > WIDE / 2) {
        for (let k = 0; k < 8; k++) {
          p[o] = (Math.random() - 0.5) * WIDE;
          p[o + 1] = 0.08 + Math.random() * (TALL - 0.16);
          if (!blocked(p[o], p[o + 1])) break;
        }
        p[o + 2] = 2 + Math.random() * 5;
        p[o + 3] = 0;
      }
      const x = p[o];
      const y = p[o + 1];
      let u = ((psiAt(x, y + e) - psiAt(x, y - e)) / (2 * e)) * TALL;
      let v = (-(psiAt(x + e, y) - psiAt(x - e, y)) / (2 * e)) * TALL;
      const dx = x - hx;
      const dy = y - hy;
      const d2 = dx * dx + dy * dy;
      const R2 = 0.16;
      if (d2 < R2 * 14) {
        const g = R2 / Math.max(R2, d2);
        const s = Math.hypot(u, v);
        u -= (s * g * (dx * dx - dy * dy)) / Math.max(d2, 0.01);
        v -= (s * g * 2 * dx * dy) / Math.max(d2, 0.01);
        if (d2 < R2) {
          u += (dx / Math.sqrt(d2 + 0.01)) * 2;
          v += (dy / Math.sqrt(d2 + 0.01)) * 2;
        }
      }
      const q = clamp(Math.hypot(u, v), 0, 3.4);
      if (!f.reduced) {
        p[o] += clamp(u, -3.4, 3.4) * 0.72 * f.dt;
        p[o + 1] += clamp(v, -3.4, 3.4) * 0.72 * f.dt;
        p[o + 2] -= f.dt;
      }
      const ok = blocked(p[o], p[o + 1]) ? 0 : clamp01(p[o + 2]) * smooth((WIDE / 2 - Math.abs(x)) * 1.1);
      p[o + 3] += (ok - p[o + 3]) * (f.reduced ? 1 : damp(ok ? 5 : 16, f.dt));
      const s = p[o + 3];
      b.put(i, p[o], p[o + 1], 0.03 - rand(i, 3) * 0.62, (0.05 + q * 0.075) * s, 0.026 * s, 0.026 * s, clamp01((q - 1.15) * 1.3), 0.8);
      b.aim(i, u, v, 0);
    }
    b.hide(n, 0, PANE.y, 0);
  }
}

// ------------------------------------------------------------------ screens in a row
// The camera walks along them, and the beads hold the frame around the one it looks at.
export class Gallery implements Station {
  readonly group = new T.Group();
  readonly w = 2.5;
  readonly h = 1.7;
  readonly center = new T.Vector3(0, 1.62, 0);
  readonly pitch = 0.08;
  readonly yaw = 0.16;
  private at = 0;
  private x = 0;
  private readonly kits: Assembly[];
  constructor(srcs: readonly string[]) {
    this.kits = srcs.map((src, k) => {
      const kit = new Assembly();
      const s = new Slab(src);
      s.size(PANE.w, PANE.h, 0.08);
      s.mesh.position.set(k * 5.4, PANE.y, 0);
      kit.add(new T.Group().add(s.mesh), [0, 1.6, -0.6], 0.2);
      kit.add(box(1.5, 0.08, 0.7, alu, [k * 5.4, 0.04, 0]), [0, -0.4, 0]);
      for (const x of [-0.5, 0.5]) kit.add(rod(0.03, 0.62, steel, [k * 5.4 + x, 0.36, 0]), [0, -0.8, 0], 0.1);
      this.group.add(kit.group);
      return kit;
    });
  }
  focus(at: number) {
    return new T.Vector3(at * 5.4, this.center.y, 0);
  }
  tick(f: Frame) {
    this.at = f.at;
    this.x += (this.at * 5.4 - this.x) * (f.reduced ? 1 : damp(4, f.dt));
    this.kits.forEach((k) => k.pose(f.p));
  }
  beads(b: Beads, f: Frame) {
    const w = PANE.w / 2 + 0.16;
    const h = PANE.h / 2 + 0.16;
    const total = (w + h) * 4;
    const lanes = 4;
    const n = Math.min(b.n, 1400);
    for (let i = 0; i < n; i++) {
      const lane = i % lanes;
      let d = ((i / n + (f.reduced ? 0 : f.t * 0.012 * (lane % 2 ? 1 : -1)) + 1) % 1) * total;
      const o = lane * 0.055;
      let x: number;
      let y: number;
      if (d < w * 2) [x, y] = [d - w, h];
      else if ((d -= w * 2) < h * 2) [x, y] = [w, h - d];
      else if ((d -= h * 2) < w * 2) [x, y] = [w - d, -h];
      else [x, y] = [-w, d - w * 2 - h];
      x += Math.sign(x) * o * (Math.abs(x) >= w - 0.001 ? 1 : 0);
      y += Math.sign(y) * o * (Math.abs(y) >= h - 0.001 ? 1 : 0);
      b.ball(i, this.x + x, PANE.y + y, lane * 0.03 - 0.05, 0.034, i % 40 < 6 ? 1 : lane === 3 ? -0.6 : 0);
    }
    b.hide(n, this.x, PANE.y, 0);
  }
}

// ------------------------------------------------------------------ the street from above
// Nothing stands here. From this place the visitor looks back over all seven courses.
export class Street implements Station {
  readonly group = new T.Group();
  readonly w = 8.5;
  readonly h = 9;
  readonly center = new T.Vector3(0, 0, -30);
  readonly pitch = 0.5;
  readonly yaw = 0.42;
  tick() {}
  beads(b: Beads, f: Frame) {
    // Students on their way along the street, stopping at every course
    const lanes = 8;
    const per = Math.floor(b.n / lanes);
    for (let i = 0; i < per * lanes; i++) {
      const lane = i % lanes;
      const u = (Math.floor(i / lanes) / per + rand(i, 1) * 0.004 + (f.reduced ? 0 : f.t * 0.008)) % 1;
      const s = u * 7;
      const z = -(Math.floor(s) + smooth((s % 1) * 1.25)) * 10.5 + 5;
      const x = (lane - (lanes - 1) / 2) * 0.17 + Math.sin(z * 0.6) * 0.3 + (rand(i, 2) - 0.5) * 0.1;
      const hop = Math.abs(Math.sin(f.t * 5 + i)) * 0.05;
      b.put(i, x, 0.09 + hop, z, 0.09, 0.16, 0.09, rand(i, 5) > 0.88 ? 1 : rand(i, 6) > 0.6 ? -0.8 : 0, 0.8);
    }
    b.hide(per * lanes, 0, 0, 0);
  }
}
