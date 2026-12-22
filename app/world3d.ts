import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { plate as dial } from "./plate";

// The SCARA arm. Its canvas is laid over the element with data-world="arm" and scrolls
// with the page; the sculptures around it live in swarm.ts.

// Physical dimensions matching Adi's real 2-DOF SCARA thesis robot
const L1_MM = 100;
const L2_MM = 70;
const MM_TO_UNIT = 1 / 54;
const L1 = L1_MM * MM_TO_UNIT;
const L2 = L2_MM * MM_TO_UNIT;
const R_MIN = 36 * MM_TO_UNIT;
const R_MAX = 165 * MM_TO_UNIT;
const R_PLATE = 170 * MM_TO_UNIT;

export type Telemetry = {
  th1Deg: number;
  th2Deg: number;
  xMm: number;
  yMm: number;
  hasInk: boolean;
};

export type WorldController = {
  scan: () => void;
  setExploded: (v: boolean) => void;
  setOccluded: (v: boolean) => void;
  clearInk: () => void;
  dispose: () => void;
};

function solveIK(x: number, y: number) {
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
  const cos2 = Math.max(
    -1,
    Math.min(1, (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2)),
  );
  const th2 = -Math.acos(cos2);
  const k1 = L1 + L2 * Math.cos(th2);
  const k2 = L2 * Math.sin(th2);
  const th1 = Math.atan2(y, x) - Math.atan2(k2, k1);
  return { th1, th2, x, y };
}

function wrapAngleDiff(target: number, current: number) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function makeCapsuleShape(length: number, rStart: number, rEnd: number) {
  const shape = new T.Shape();
  const angle = Math.asin(
    Math.max(-0.99, Math.min(0.99, (rStart - rEnd) / length)),
  );
  shape.absarc(
    0,
    0,
    rStart,
    Math.PI / 2 - angle,
    (3 * Math.PI) / 2 + angle,
    false,
  );
  shape.absarc(
    length,
    0,
    rEnd,
    -Math.PI / 2 + angle,
    Math.PI / 2 - angle,
    false,
  );
  shape.closePath();
  return shape;
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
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

const VIEW = {
  dir: new T.Vector3(0.27, 0.92, 0.95).normalize(),
  target: new T.Vector3(0, 0.25, 0.12),
  w: 3.95,
  h: 2.95,
};

// Writing direction on the plate, so the signature reads level from the camera
const FLAT = new T.Vector2(VIEW.dir.x, VIEW.dir.z).normalize();
const onPlate = (u: number, v: number): [number, number] => {
  const near = 1.78 - v * 0.93;
  return [FLAT.x * near + FLAT.y * u * 0.95, FLAT.y * near - FLAT.x * u * 0.95];
};
const PARK: [number, number] = [-2.05, -1.35];

export function mountWorld(
  host: HTMLDivElement,
  onTelemetry?: (t: Telemetry) => void,
): WorldController {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 0.1, 100);

  const pm = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pm.fromScene(room);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.95;
  room.dispose();
  pm.dispose();

  const keyLight = new T.DirectionalLight(0xfff6ea, 2.1);
  keyLight.position.set(-4.5, 9, -1.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1536, 1536);
  keyLight.shadow.radius = 5;
  keyLight.shadow.bias = -0.0006;
  keyLight.shadow.normalBias = 0.02;
  Object.assign(keyLight.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  scene.add(keyLight);

  const rimLight = new T.DirectionalLight(0xd9e4f2, 0.8);
  rimLight.position.set(8, 5, 6);
  scene.add(rimLight);

  // Materials — studio brushed aluminum, stainless steel, matte carbon, signature copper
  const aluminum = new T.MeshStandardMaterial({
    color: 0xcbd0cf,
    roughness: 0.25,
    metalness: 0.86,
  });
  const steel = new T.MeshStandardMaterial({
    color: 0xecefed,
    roughness: 0.16,
    metalness: 0.92,
  });
  const iron = new T.MeshStandardMaterial({
    color: 0x454846,
    roughness: 0.36,
    metalness: 0.72,
  });
  const carbon = new T.MeshStandardMaterial({
    color: 0x222423,
    roughness: 0.54,
    metalness: 0.24,
  });
  const copper = new T.MeshStandardMaterial({
    color: 0xc4491b,
    roughness: 0.25,
    metalness: 0.8,
  });

  // =========================================================================
  // The arm: an interactive 2-DOF planar SCARA that plots on its own work plate
  // =========================================================================
  const scaraGroup = new T.Group();
  scene.add(scaraGroup);

  const ground = new T.Mesh(
    new T.PlaneGeometry(14, 14),
    new T.ShadowMaterial({ color: 0x3a3128, opacity: 0.3 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scaraGroup.add(ground);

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
    if (o instanceof T.Mesh && o !== ground) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const ink = new Ink();
  scaraGroup.add(ink.mesh);

  // =========================================================================
  // State
  // =========================================================================
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let slots: HTMLElement[] = [];
  let slot: HTMLElement | null = null;
  let exploded = false;
  let explodeAmt = 0;

  let th1 = 2.6;
  let th2 = -1.2;
  let penUp = 1;

  // Autopilot walks the signature, then hands over to the visitor
  type Leg = { pts: readonly [number, number][]; len: number; down: boolean };
  let plan: Leg[] = [];
  let leg = 0;
  let along = 0;
  let signed = false;

  const pointer = new T.Vector2(9, 9);
  const plateAt = new T.Vector2();
  let hovering = false;
  let pressing = false;
  let lastMove = -1e9;

  const ray = new T.Raycaster();
  const plate = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const hit = new T.Vector3();
  const look = new T.Vector3();

  const measure = (pts: readonly [number, number][]) =>
    pts.reduce(
      (sum, p, k) => (k ? sum + Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]) : 0),
      0,
    );
  const tip = (): [number, number] => [
    L1 * Math.cos(th1) + L2 * Math.cos(th1 + th2),
    L1 * Math.sin(th1) + L2 * Math.sin(th1 + th2),
  ];

  // Pen-up moves swing around the base in polar space, so the tip never crosses it
  const travel = (from: [number, number], to: [number, number]): Leg => {
    const r0 = Math.hypot(...from);
    const r1 = Math.hypot(...to);
    const a0 = Math.atan2(from[1], from[0]);
    const da = wrapAngleDiff(Math.atan2(to[1], to[0]), a0);
    const pts = Array.from({ length: 41 }, (_, k): [number, number] => {
      const f = k / 40;
      const r = lerp(r0, r1, f);
      const a = a0 + da * f;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
    return { pts, len: measure(pts), down: false };
  };

  const strokes = SIGNATURE.map((s) => s.map(([u, v]) => onPlate(u, v)));

  const startSignature = () => {
    signed = true;
    if (reduced) {
      for (const s of strokes) {
        ink.lift();
        for (const [x, z] of s) ink.to(x, z);
      }
      const ik = solveIK(...PARK);
      th1 = ik.th1;
      th2 = ik.th2;
      return;
    }
    plan = [];
    let at = tip();
    for (const pts of strokes) {
      plan.push(travel(at, pts[0]), { pts, len: measure(pts), down: true });
      at = pts[pts.length - 1];
    }
    plan.push(travel(at, PARK));
    leg = 0;
    along = 0;
  };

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

  const locate = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / (r.width || 1)) * 2 - 1,
      -((e.clientY - r.top) / (r.height || 1)) * 2 + 1,
    );
    hovering = false;
    if (!slot || Math.abs(pointer.x) > 1 || Math.abs(pointer.y) > 1) return;
    ray.setFromCamera(pointer, camera);
    if (!ray.ray.intersectPlane(plate, hit)) return;
    if (Math.hypot(hit.x, hit.z) > R_PLATE * 1.35) return;
    plateAt.set(hit.x, hit.z);
    hovering = true;
    lastMove = performance.now();
  };
  const onDown = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (e.button !== 0 || !target?.closest('[data-world="arm"]')) return;
    locate(e);
    if (!hovering) return;
    plan = [];
    ink.lift();
    pressing = true;
  };
  const onUp = () => {
    pressing = false;
    ink.lift();
  };
  const onLeave = () => {
    hovering = false;
    pointer.set(9, 9);
  };
  window.addEventListener("pointermove", locate, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  document.addEventListener("pointerleave", onLeave);

  // =========================================================================
  // Slots
  // =========================================================================
  let distance = 10;
  const aim = () => {
    // Step back and look higher while the arm is taken apart
    const v = VIEW;
    const lift = explodeAmt;
    look.copy(v.target);
    look.y += 0.62 * lift;
    camera.position.copy(look).addScaledVector(v.dir, distance * (1 + 0.3 * lift));
    camera.lookAt(look);
    camera.updateMatrixWorld();
  };
  const frame = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    const v = VIEW;
    camera.aspect = w / h;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    distance = Math.max(v.h / half, v.w / (half * camera.aspect)) + 1.2;
    aim();
    camera.updateProjectionMatrix();
    if (explodeAmt < 0.01) {
      let [x0, x1, y0, y1] = [1, 0, 1, 0];
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        look.set(Math.cos(a) * R_PLATE * 1.12, 0, Math.sin(a) * R_PLATE * 1.12).project(camera);
        x0 = Math.min(x0, (look.x + 1) / 2);
        x1 = Math.max(x1, (look.x + 1) / 2);
        y0 = Math.min(y0, (1 - look.y) / 2);
        y1 = Math.max(y1, (1 - look.y) / 2);
      }
      Object.assign(dial, { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2 });
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  };

  // Offsets rather than client rects: page transitions transform <main>
  const settle = () => {
    if (!slot) return;
    let x = 0;
    let y = 0;
    for (let el: HTMLElement | null = slot; el; el = el.offsetParent as HTMLElement | null) {
      x += el.offsetLeft;
      y += el.offsetTop;
    }
    const w = slot.offsetWidth;
    const h = slot.offsetHeight;
    const next = `${x},${y},${w},${h}`;
    if (host.dataset.at === next) return;
    host.dataset.at = next;
    host.style.transform = `translate(${x}px, ${y}px)`;
    host.style.width = `${w}px`;
    host.style.height = `${h}px`;
    frame();
  };

  const shown = new Map<Element, number>();
  const choose = () => {
    const best = slots.reduce<HTMLElement | null>(
      (a, b) => ((shown.get(b) ?? 0) > (a ? (shown.get(a) ?? 0) : 0) ? b : a),
      null,
    );
    if (best === slot) return;
    slot = best;
    host.dataset.on = String(!!slot);
    if (!slot) return;
    settle();
    if (!signed) startSignature();
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        shown.set(e.target, e.isIntersecting ? e.intersectionRect.height + 1 : 0);
      }
      choose();
    },
    { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] },
  );
  const ro = new ResizeObserver(settle);
  ro.observe(document.body);

  host.appendChild(renderer.domElement);

  // =========================================================================
  // Frame
  // =========================================================================
  const drawArm = (now: number, dt: number) => {
    // Scrolling away takes the arm apart, which is where the sculptures set off
    const gone = reduced || !slot ? 0 : smoothstep(0.1, 0.62, -slot.getBoundingClientRect().top / slot.offsetHeight + 0.38 * Math.min(1, window.scrollY / slot.offsetHeight));
    explodeAmt += (Math.max(exploded ? 1 : 0, gone) - explodeAmt) * (reduced ? 1 : 1 - Math.exp(-dt * 8));
    link1Metal.position.y = 0.55 * explodeAmt;
    shroudGroup.position.y = 1.25 * explodeAmt;
    link2Body.position.y = 0.2 * explodeAmt;

    aim();

    let down = false;
    const current = plan[leg];
    if (current) {
      // Ease in and out of each leg like a trapezoidal velocity profile
      const edge = Math.min(along, current.len - along);
      const top = current.down ? 3.4 : 7;
      along += Math.max(0.35, Math.min(top, 0.4 + edge * 12)) * dt;
      const done = along >= current.len;
      const [x, z] = sample(current.pts, along);
      const ik = solveIK(x, z);
      th1 = ik.th1;
      th2 = ik.th2;
      down = current.down;
      if (down) ink.to(x, z);
      if (done) {
        ink.lift();
        leg++;
        along = 0;
        if (leg >= plan.length) plan = [];
      }
    } else {
      const follow = hovering && (pressing || now - lastMove < 2600);
      const ik = follow ? solveIK(plateAt.x, plateAt.y) : solveIK(...PARK);
      const k = 1 - Math.exp(-dt * (pressing ? 26 : follow ? 11 : 3));
      th1 += wrapAngleDiff(ik.th1, th1) * k;
      th2 += wrapAngleDiff(ik.th2, th2) * k;
      if (pressing) {
        down = true;
        ink.to(...tip());
      }
    }
    penUp += ((down ? 0 : 1) - penUp) * (1 - Math.exp(-dt * 20));
    pen.position.y = 0.02 + penUp * 0.2;

    j1Pivot.rotation.y = -th1;
    j2Pivot.rotation.y = -th2;
  };

  let raf = 0;
  let last = performance.now();
  let lastEmit = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!slot || document.hidden) return;
    drawArm(now, dt);
    if (onTelemetry && now - lastEmit > 90) {
      lastEmit = now;
      const [x, z] = tip();
      onTelemetry({
        th1Deg: (Math.atan2(Math.sin(th1), Math.cos(th1)) * 180) / Math.PI,
        th2Deg: (th2 * 180) / Math.PI,
        xMm: x / MM_TO_UNIT,
        yMm: z / MM_TO_UNIT,
        hasInk: !ink.empty,
      });
    }
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);

  return {
    scan() {
      io.disconnect();
      shown.clear();
      slot = null;
      host.dataset.on = "false";
      slots = Array.from(document.querySelectorAll<HTMLElement>('[data-world="arm"]'));
      slots.forEach((s) => io.observe(s));
    },
    setExploded(v) {
      exploded = v;
    },
    setOccluded(v) {
      host.dataset.occluded = String(v);
    },
    clearInk() {
      plan = [];
      ink.clear();
    },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", locate);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("pointerleave", onLeave);
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
