import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { alu as aluminum, capsule as makeCapsuleShape, carbon, clamp01, copper, damp, iron, mix as lerp, smooth, steel } from "./kit";
import type { Beads } from "./beads";
import type { Frame, Station } from "./station";

// The SCARA arm, at the scale of the real robot: 100 mm and 70 mm links
export const MM = 1 / 54;
export const L1 = 100 * MM;
export const L2 = 70 * MM;
const R_MIN = 36 * MM;
const R_MAX = 166.3 * MM;
export const R_PLATE = 170 * MM;
const MM_TO_UNIT = MM;

export type Telemetry = {
  th1Deg: number;
  th2Deg: number;
  xMm: number;
  yMm: number;
  hasInk: boolean;
};

export function solveIK(x: number, y: number) {
  let r = Math.hypot(x, y);
  const clampedR = Math.max(R_MIN, Math.min(R_MAX, r || R_MIN));
  if (r < 1e-5) {
    x = clampedR;
    y = 0;
    r = clampedR;
  } else if (r !== clampedR) {
    const s = clampedR / r;
    x *= s;
    y *= s;
    r = clampedR;
  }
  const cos2 = Math.max(-1, Math.min(1, (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
  const th2 = -Math.acos(cos2);
  const th1 = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(th2), L1 + L2 * Math.cos(th2));
  return { th1, th2, x, y };
}

export function wrapAngleDiff(target: number, current: number) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// "Adi" as single-line plotter strokes, u to the right and v away from the viewer.
const SIGNATURE: readonly (readonly [number, number][])[] = (() => {
  const line = (...pts: [number, number][]) => {
    const out: [number, number][] = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const [ax, ay] = pts[k];
      const [bx, by] = pts[k + 1];
      const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.04));
      for (let j = k ? 1 : 0; j <= n; j++) {
        out.push([lerp(ax, bx, j / n), lerp(ay, by, j / n)]);
      }
    }
    return out;
  };
  const arc = (cx: number, cy: number, r: number, from: number, sweep: number) => {
    const n = Math.max(8, Math.ceil((Math.abs(sweep) * r) / 0.04));
    return Array.from({ length: n + 1 }, (_, j): [number, number] => {
      const a = from + (sweep * j) / n;
      return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    });
  };
  return [
    line([-1.72, -0.66], [-1.05, 0.76], [-0.38, -0.66]),
    line([-1.47, -0.16], [-0.63, -0.16]),
    arc(0.4, -0.24, 0.43, 0, Math.PI * 2),
    line([0.83, 0.8], [0.83, -0.66]),
    line([1.42, 0.17], [1.42, -0.66]),
    arc(1.42, 0.53, 0.035, 0, Math.PI * 2),
  ];
})();

const INK_POINTS = 2600;
const DISK = 10;
const INK_WIDTH = 0.062;

/** Copper ink on the plate. The oldest strokes are overwritten once the buffer is full. */
class Ink {
  readonly mesh: T.Mesh;
  private readonly per = (2 + DISK) * 3;
  private readonly pos = new Float32Array(INK_POINTS * (2 + DISK) * 9);
  private readonly geo = new T.BufferGeometry();
  private head = 0;
  private used = 0;
  private last: [number, number] | null = null;

  constructor() {
    const attr = new T.BufferAttribute(this.pos, 3);
    attr.setUsage(T.DynamicDrawUsage);
    this.geo.setAttribute("position", attr);
    this.geo.setDrawRange(0, 0);
    this.mesh = new T.Mesh(
      this.geo,
      new T.MeshBasicMaterial({ color: 0xbd3f14, side: T.DoubleSide }),
    );
    this.mesh.position.y = 0.014;
    this.mesh.frustumCulled = false;
  }

  get empty() {
    return this.used === 0;
  }

  lift() {
    this.last = null;
  }

  clear() {
    this.head = this.used = 0;
    this.last = null;
    this.geo.setDrawRange(0, 0);
  }

  to(x: number, z: number) {
    const from = this.last;
    if (from && Math.hypot(x - from[0], z - from[1]) < 0.022) return;
    const start = this.head * this.per * 3;
    let o = start;
    const put = (px: number, pz: number) => {
      this.pos[o++] = px;
      this.pos[o++] = 0;
      this.pos[o++] = pz;
    };
    const [fx, fz] = from ?? [x, z];
    const len = Math.hypot(x - fx, z - fz) || 1;
    const nx = (-(z - fz) / len) * INK_WIDTH;
    const nz = ((x - fx) / len) * INK_WIDTH;
    put(fx + nx, fz + nz);
    put(fx - nx, fz - nz);
    put(x + nx, z + nz);
    put(x + nx, z + nz);
    put(fx - nx, fz - nz);
    put(x - nx, z - nz);
    for (let k = 0; k < DISK; k++) {
      const a = (k / DISK) * Math.PI * 2;
      const b = ((k + 1) / DISK) * Math.PI * 2;
      put(x, z);
      put(x + Math.cos(a) * INK_WIDTH, z + Math.sin(a) * INK_WIDTH);
      put(x + Math.cos(b) * INK_WIDTH, z + Math.sin(b) * INK_WIDTH);
    }
    this.last = [x, z];
    this.head = (this.head + 1) % INK_POINTS;
    this.used = Math.min(INK_POINTS, this.used + 1);
    this.geo.setDrawRange(0, this.used * this.per);
    // Upload only the new piece; three.js clears the ranges after each upload
    const attr = this.geo.attributes.position as T.BufferAttribute;
    attr.addUpdateRange(start, this.per * 3);
    attr.needsUpdate = true;
  }
}


/** The robot itself: geometry, joint angles, pen height and how far it is taken apart. */
export class ArmRig {
  readonly group = new T.Group();
  readonly ink = new Ink();
  th1 = 2.6;
  th2 = -1.2;
  penUp = 1;
  private readonly pose: (explode: number) => void;

  constructor() {
    const scaraGroup = this.group;
  const ringLine = (radius: number, color: number, opacity: number) => {
    const pts = Array.from({ length: 161 }, (_, k) => {
      const a = (k / 160) * Math.PI * 2;
      return new T.Vector3(Math.cos(a) * radius, 0.006, Math.sin(a) * radius);
    });
    return new T.Line(
      new T.BufferGeometry().setFromPoints(pts),
      new T.LineBasicMaterial({ color, transparent: true, opacity }),
    );
  };
  scaraGroup.add(ringLine(R_PLATE, 0x6f6c63, 0.75));
  scaraGroup.add(ringLine(30 * MM_TO_UNIT, 0xbd3f14, 0.55));

  const tickPts: T.Vector3[] = [];
  for (let deg = 0; deg < 360; deg += 3) {
    const a = (deg * Math.PI) / 180;
    const inner = R_PLATE - (deg % 45 === 0 ? 0.2 : deg % 15 === 0 ? 0.13 : 0.06);
    tickPts.push(
      new T.Vector3(Math.cos(a) * inner, 0.006, Math.sin(a) * inner),
      new T.Vector3(Math.cos(a) * R_PLATE, 0.006, Math.sin(a) * R_PLATE),
    );
  }
  scaraGroup.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(tickPts),
      new T.LineBasicMaterial({ color: 0x6f6c63, transparent: true, opacity: 0.6 }),
    ),
  );

  // Base pedestal + drive motor
  const baseGroup = new T.Group();
  scaraGroup.add(baseGroup);
  const baseBlock = new T.Mesh(
    new RoundedBoxGeometry(0.9, 0.54, 0.9, 2, 0.04),
    aluminum,
  );
  baseBlock.position.y = 0.27;
  baseGroup.add(baseBlock);

  const baseCollar = new T.Mesh(
    new T.CylinderGeometry(0.37, 0.41, 0.18, 44),
    steel,
  );
  baseCollar.position.y = 0.63;
  baseGroup.add(baseCollar);

  const j1Shaft = new T.Mesh(
    new T.CylinderGeometry(0.14, 0.14, 1.32, 28),
    steel,
  );
  j1Shaft.position.y = 0.66;
  baseGroup.add(j1Shaft);

  const motorBody = new T.Mesh(
    new T.CylinderGeometry(0.23, 0.23, 0.6, 32),
    iron,
  );
  motorBody.position.set(-0.76, 0.3, -0.3);
  baseGroup.add(motorBody);

  const motorPulley = new T.Mesh(
    new T.CylinderGeometry(0.17, 0.17, 0.15, 28),
    steel,
  );
  motorPulley.position.set(-0.76, 0.7, -0.3);
  baseGroup.add(motorPulley);

  const motorRing = new T.Mesh(
    new T.TorusGeometry(0.17, 0.018, 12, 28),
    copper,
  );
  motorRing.rotation.x = Math.PI / 2;
  motorRing.position.set(-0.76, 0.78, -0.3);
  baseGroup.add(motorRing);

  // Link 1 (L1 = 100mm) + Carbon Shroud
  const j1Pivot = new T.Group();
  scaraGroup.add(j1Pivot);

  const link1Metal = new T.Group();
  j1Pivot.add(link1Metal);
  const l1Geo = new T.ExtrudeGeometry(makeCapsuleShape(L1, 0.39, 0.31), {
    depth: 0.23,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.024,
    bevelSegments: 2,
    curveSegments: 28,
  });
  l1Geo.rotateX(Math.PI / 2);
  const l1Mesh = new T.Mesh(l1Geo, aluminum);
  l1Mesh.position.y = 0.96;
  link1Metal.add(l1Mesh);

  const j1Copper = new T.Mesh(
    new T.TorusGeometry(0.26, 0.023, 12, 40),
    copper,
  );
  j1Copper.rotation.x = Math.PI / 2;
  j1Copper.position.y = 0.99;
  link1Metal.add(j1Copper);

  const j2Boss = new T.Mesh(
    new T.CylinderGeometry(0.25, 0.27, 0.35, 36),
    steel,
  );
  j2Boss.position.set(L1, 0.86, 0);
  link1Metal.add(j2Boss);

  const shroudGroup = new T.Group();
  j1Pivot.add(shroudGroup);
  const shroudGeo = new T.ExtrudeGeometry(makeCapsuleShape(L1, 0.44, 0.33), {
    depth: 0.33,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.028,
    bevelSegments: 2,
    curveSegments: 28,
  });
  shroudGeo.rotateX(Math.PI / 2);
  const shroudMesh = new T.Mesh(shroudGeo, carbon);
  shroudMesh.position.y = 1.37;
  shroudGroup.add(shroudMesh);

  const j1Cap = new T.Mesh(
    new T.CylinderGeometry(0.155, 0.175, 0.05, 28),
    copper,
  );
  j1Cap.position.y = 1.41;
  shroudGroup.add(j1Cap);

  // Link 2 (L2 = 70mm, CNC-lightened aluminum forearm)
  const j2Pivot = new T.Group();
  j2Pivot.position.set(L1, 0, 0);
  j1Pivot.add(j2Pivot);

  const link2Body = new T.Group();
  j2Pivot.add(link2Body);
  const l2Shape = makeCapsuleShape(L2, 0.24, 0.165);
  for (const [hx, hr] of [
    [L2 * 0.32, 0.09],
    [L2 * 0.56, 0.075],
    [L2 * 0.77, 0.058],
  ] as const) {
    const hole = new T.Path();
    hole.absarc(hx, 0, hr, 0, Math.PI * 2, true);
    l2Shape.holes.push(hole);
  }
  const l2Geo = new T.ExtrudeGeometry(l2Shape, {
    depth: 0.165,
    bevelEnabled: true,
    bevelThickness: 0.017,
    bevelSize: 0.017,
    bevelSegments: 2,
    curveSegments: 24,
  });
  l2Geo.rotateX(Math.PI / 2);
  const l2Mesh = new T.Mesh(l2Geo, aluminum);
  l2Mesh.position.y = 0.62;
  link2Body.add(l2Mesh);

  const j2Copper = new T.Mesh(
    new T.TorusGeometry(0.2, 0.02, 12, 36),
    copper,
  );
  j2Copper.rotation.x = Math.PI / 2;
  j2Copper.position.y = 0.64;
  link2Body.add(j2Copper);

  // Pen: the vertical axis, lifted between strokes
  const pen = new T.Group();
  link2Body.add(pen);
  const eefBarrel = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.62, 28), steel);
  eefBarrel.position.set(L2, 0.58, 0);
  pen.add(eefBarrel);
  const eefCollar = new T.Mesh(new T.CylinderGeometry(0.135, 0.135, 0.1, 28), carbon);
  eefCollar.position.set(L2, 0.86, 0);
  pen.add(eefCollar);
  const eefTip = new T.Mesh(new T.ConeGeometry(0.085, 0.27, 24), copper);
  eefTip.rotation.x = Math.PI;
  eefTip.position.set(L2, 0.15, 0);
  pen.add(eefTip);

  // Base plate, fasteners, drive belt and maker's mark
  const footPlate = new T.Mesh(new RoundedBoxGeometry(1.5, 0.08, 1.32, 2, 0.03), iron);
  footPlate.position.set(-0.22, 0.04, -0.06);
  baseGroup.add(footPlate);
  const boltGeo = new T.CylinderGeometry(0.052, 0.052, 0.05, 6);
  for (const [bx, bz] of [[-0.88, 0.48], [0.44, 0.48], [0.44, -0.6], [-0.88, -0.6]]) {
    const bolt = new T.Mesh(boltGeo, steel);
    bolt.position.set(bx, 0.1, bz);
    baseGroup.add(bolt);
  }
  for (const [bx, bz] of [[-0.24, 0.24], [-0.24, -0.24], [L1 + 0.17, 0.17], [L1 + 0.17, -0.17]]) {
    const screw = new T.Mesh(new T.CylinderGeometry(0.036, 0.036, 0.03, 6), steel);
    screw.position.set(bx, 1.405, bz);
    shroudGroup.add(screw);
  }
  const beltSpan = Math.hypot(0.76, 0.3);
  const beltGeo = new T.ExtrudeGeometry(
    (() => {
      const outer = makeCapsuleShape(beltSpan, 0.3, 0.2);
      const inner = new T.Path(makeCapsuleShape(beltSpan, 0.27, 0.17).getPoints(24).reverse());
      outer.holes.push(inner);
      return outer;
    })(),
    { depth: 0.08, bevelEnabled: false, curveSegments: 24 },
  );
  beltGeo.rotateX(Math.PI / 2);
  const belt = new T.Mesh(beltGeo, carbon);
  belt.position.y = 0.78;
  belt.rotation.y = Math.atan2(0.3, -0.76);
  baseGroup.add(belt);

  const markGeo = new T.ExtrudeGeometry(
    [
      [[0, 32], [15, 2], [25, 2], [10, 32]],
      [[14, 32], [19, 22], [24, 22], [21, 16], [26, 6], [39, 32]],
    ].map((pts) => new T.Shape(pts.map(([x, y]) => new T.Vector2((x - 19.5) / 90, (17 - y) / 90)))),
    { depth: 0.012, bevelEnabled: false },
  );
  markGeo.rotateX(-Math.PI / 2);
  const mark = new T.Mesh(markGeo, copper);
  mark.position.set(L1 * 0.56, 1.398, 0);
  mark.rotation.y = -Math.PI / 2;
  shroudGroup.add(mark);


  scaraGroup.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true;
  });
  scaraGroup.add(this.ink.mesh);

    this.pose = (explode) => {
      link1Metal.position.y = 0.55 * explode;
      shroudGroup.position.y = 1.25 * explode;
      link2Body.position.y = 0.2 * explode;
      pen.position.y = 0.02 + this.penUp * 0.2;
      j1Pivot.rotation.y = -this.th1;
      j2Pivot.rotation.y = -this.th2;
    };
  }

  aim(x: number, z: number, k = 1) {
    const ik = solveIK(x, z);
    this.th1 += wrapAngleDiff(ik.th1, this.th1) * k;
    this.th2 += wrapAngleDiff(ik.th2, this.th2) * k;
  }
  tip(): [number, number] {
    return [
      L1 * Math.cos(this.th1) + L2 * Math.cos(this.th1 + this.th2),
      L1 * Math.sin(this.th1) + L2 * Math.sin(this.th1 + this.th2),
    ];
  }
  set(explode: number, dt: number, down: boolean) {
    this.penUp += ((down ? 0 : 1) - this.penUp) * damp(20, dt);
    this.pose(explode);
  }
}

// ------------------------------------------------------------------ the arm that writes
const DIR = new T.Vector3(0.27, 0.92, 0.95).normalize();
// Writing direction on the plate, so the signature reads level from the camera
const FLAT = new T.Vector2(DIR.x, DIR.z).normalize();
const onPlate = (u: number, v: number): [number, number] => {
  const near = 1.78 - v * 0.93;
  return [FLAT.x * near + FLAT.y * u * 0.95, FLAT.y * near - FLAT.x * u * 0.95];
};
// To the right, where the arm hides neither its own writing nor the name behind it
const PARK: [number, number] = [2.2, -0.6];

type Leg = { pts: readonly [number, number][]; len: number; down: boolean };
const measure = (pts: readonly [number, number][]) =>
  pts.reduce((sum, p, k) => (k ? sum + Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]) : 0), 0);
const sample = (pts: readonly [number, number][], d: number): [number, number] => {
  for (let k = 1; k < pts.length; k++) {
    const s = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    if (d <= s) {
      const f = s ? d / s : 1;
      return [lerp(pts[k - 1][0], pts[k][0], f), lerp(pts[k - 1][1], pts[k][1], f)];
    }
    d -= s;
  }
  return pts[pts.length - 1];
};
const STROKES = SIGNATURE.map((s) => s.map(([u, v]) => onPlate(u, v)));

const ECHO = 256;
const WAVE = 2.6; // units per second across the bed of beads

export class Writer implements Station {
  readonly own = true;
  readonly group = new T.Group();
  w = 3.95;
  h = 2.95;
  readonly center = new T.Vector3(0, 0.25, 0.12);
  pitch = Math.asin(DIR.y);
  yaw = -Math.atan2(DIR.x, DIR.z);
  private readonly rig = new ArmRig();
  private plan: Leg[] = [];
  private leg = 0;
  private along = 0;
  private signed = false;
  private explode = 0;
  private lastMove = -1e9;
  private wasDown = false;
  // Where the pen was and how hard it pressed, so waves can leave it at a finite speed
  private echo = new Float32Array(ECHO * 3);
  private head = 0;
  private bank = 0;

  constructor() {
    this.group.add(this.rig.group);
  }

  private travel(from: [number, number], to: [number, number]): Leg {
    // Pen-up moves swing around the base in polar space, so the tip never crosses it
    const r0 = Math.hypot(...from);
    const r1 = Math.hypot(...to);
    const a0 = Math.atan2(from[1], from[0]);
    const da = wrapAngleDiff(Math.atan2(to[1], to[0]), a0);
    const pts = Array.from({ length: 41 }, (_, k): [number, number] => {
      const f = k / 40;
      const r = lerp(r0, r1, f);
      return [Math.cos(a0 + da * f) * r, Math.sin(a0 + da * f) * r];
    });
    return { pts, len: measure(pts), down: false };
  }

  private sign(reduced: boolean) {
    this.signed = true;
    const { ink } = this.rig;
    if (reduced) {
      for (const s of STROKES) {
        ink.lift();
        for (const [x, z] of s) ink.to(x, z);
      }
      this.rig.aim(...PARK);
      return;
    }
    let at = this.rig.tip();
    this.plan = [];
    for (const pts of STROKES) {
      this.plan.push(this.travel(at, pts[0]), { pts, len: measure(pts), down: true });
      at = pts[pts.length - 1];
    }
    this.plan.push(this.travel(at, PARK));
    this.leg = this.along = 0;
  }

  clear() {
    this.plan = [];
    this.rig.ink.clear();
  }

  tick(f: Frame) {
    const { rig } = this;
    if (!this.signed && f.p > 0.6) this.sign(f.reduced);
    // Taken apart by the button, by scrolling away, and while it arrives
    const apart = Math.max(f.data.apart === "true" ? 1 : 0, f.reduced ? 0 : f.gone, 1 - f.p);
    this.explode += (apart - this.explode) * (f.reduced ? 1 : damp(8, f.dt));

    if (f.moved) this.lastMove = f.t;
    if (f.down && !this.wasDown) {
      this.plan = [];
      rig.ink.lift();
    }
    if (!f.down && this.wasDown) rig.ink.lift();
    this.wasDown = f.down;

    let down = false;
    const leg = this.plan[this.leg];
    if (leg) {
      // Ease in and out of each leg like a trapezoidal velocity profile
      const edge = Math.min(this.along, leg.len - this.along);
      this.along += Math.max(0.35, Math.min(leg.down ? 3.4 : 7, 0.4 + edge * 12)) * f.dt;
      const [x, z] = sample(leg.pts, this.along);
      rig.aim(x, z);
      down = leg.down;
      if (down) rig.ink.to(x, z);
      if (this.along >= leg.len) {
        rig.ink.lift();
        this.along = 0;
        if (++this.leg >= this.plan.length) this.plan = [];
      }
    } else {
      const near = f.hover && Math.hypot(f.px, f.pz) < R_PLATE * 1.35;
      const follow = near && (f.down || f.t - this.lastMove < 2.6);
      const [x, z] = follow ? [f.px, f.pz] : PARK;
      rig.aim(x, z, damp(f.down ? 26 : follow ? 11 : 3, f.dt));
      if (f.down && near) {
        down = true;
        rig.ink.to(...rig.tip());
      }
    }
    rig.set(this.explode, f.dt, down);

    this.bank += f.dt * 60;
    const [x, z] = rig.tip();
    while (this.bank >= 1) {
      this.bank--;
      this.head = (this.head + 1) % ECHO;
      this.echo.set([x, z, down ? 1 : 0], this.head * 3);
    }
  }

  note(): Telemetry {
    const [x, z] = this.rig.tip();
    return {
      th1Deg: (Math.atan2(Math.sin(this.rig.th1), Math.cos(this.rig.th1)) * 180) / Math.PI,
      th2Deg: (this.rig.th2 * 180) / Math.PI,
      xMm: x / MM,
      yMm: z / MM,
      hasInk: !this.rig.ink.empty,
    };
  }

  // A bed of beads around the work plate. The pen drives it like a source on a membrane:
  // each bead moves with what the pen did d / WAVE seconds ago.
  beads(b: Beads, f: Frame) {
    const r0 = R_PLATE + 0.24;
    const gap = 0.148;
    let i = 0;
    for (let row = 0; i < b.n && row < 11; row++) {
      const r = r0 + row * gap;
      const m = Math.floor((Math.PI * 2 * r) / gap);
      const fade = 1 - row / 11;
      for (let k = 0; k < m && i < b.n; k++, i++) {
        const a = ((k + (row % 2) / 2) / m) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        const back = Math.min(ECHO - 1, Math.round((Math.hypot(x - this.x0, z - this.z0) / WAVE) * 60));
        const e = ((this.head - back + ECHO) % ECHO) * 3;
        const d = Math.hypot(x - this.echo[e], z - this.echo[e + 1]);
        const amp = this.echo[e + 2] * Math.exp(-d * 0.34);
        const y = amp * Math.sin(d * 5 - f.t * 5 * WAVE) * 0.2;
        // The nearest beads would lie under the text at the bottom of the screen
        const s = (0.052 + Math.abs(y) * 0.32) * (0.35 + fade * 0.65) * smooth((3.05 - z) * 2.2);
        b.put(i, x, 0.03 + Math.max(-0.02, y), z, s, s, s, clamp01(y * 9 - 0.25), 1);
      }
    }
    b.hide(i, 0, 0, R_PLATE);
  }
  private get x0() {
    return this.echo[this.head * 3];
  }
  private get z0() {
    return this.echo[this.head * 3 + 1];
  }
}
