import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// Physical dimensions matching Adi's real 2-DOF SCARA thesis robot
const L1_MM = 100;
const L2_MM = 70;
const MM_TO_UNIT = 1 / 54;
const L1 = L1_MM * MM_TO_UNIT;
const L2 = L2_MM * MM_TO_UNIT;
const R_MIN = 36 * MM_TO_UNIT;
const R_MAX = 165 * MM_TO_UNIT;

export type Telemetry = {
  th1Deg: number;
  th2Deg: number;
  xMm: number;
  yMm: number;
  interactive: boolean;
  chapter: number;
};

export type WorldController = {
  setRoute: (pathname: string) => void;
  setExploded: (v: boolean) => void;
  setOccluded: (v: boolean) => void;
  pulseWarp: () => void;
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

function makeGearGeometry() {
  const teeth = 8;
  const rOuter = 0.56;
  const rRoot = 0.41;
  const rBore = 0.17;
  const shape = new T.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.32;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.76;
    const p = (r: number, a: number): [number, number] => [
      Math.cos(a) * r,
      Math.sin(a) * r,
    ];
    if (i === 0) shape.moveTo(...p(rRoot, a0));
    else shape.lineTo(...p(rRoot, a0));
    shape.lineTo(...p(rRoot, a1));
    shape.lineTo(...p(rOuter, a2));
    shape.lineTo(...p(rOuter, a3));
    shape.lineTo(...p(rRoot, a4));
  }
  shape.closePath();
  const bore = new T.Path();
  bore.absarc(0, 0, rBore, 0, Math.PI * 2, true);
  shape.holes.push(bore);
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  return geo;
}

function makeHexNutGeometry() {
  const shape = new T.Shape();
  const r = 0.52;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const hole = new T.Path();
  hole.absarc(0, 0, 0.24, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

function makeCodeChevronGeometry() {
  // Crisp sculptural 3D angle bracket ">" / "<" representing software engineering
  const shape = new T.Shape();
  shape.moveTo(-0.34, 0.48);
  shape.lineTo(0.36, 0.08);
  shape.lineTo(0.36, -0.08);
  shape.lineTo(-0.34, -0.48);
  shape.lineTo(-0.46, -0.3);
  shape.lineTo(0.08, 0);
  shape.lineTo(-0.46, 0.3);
  shape.closePath();
  const geo = new T.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function makeStemPolyGeometry() {
  // Faceted geometric octahedron representing FEA meshes, math, and physics
  const geo = new T.OctahedronGeometry(0.5, 0);
  return geo;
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

// 64 morphing 3D elements forming 5 distinct engineering sculptures across sections
const COUNT = 64;

type Pose = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
};

function computeMorphTarget(
  index: number,
  state: number, // continuous 0..4 (0=SCARA ring, 1=FEA Lattice, 2=Modular Stack, 3=Harmonic Wave, 4=Apex Emblem)
  t: number,
  out: Pose,
) {
  const gx = index % 8;
  const gz = Math.floor(index / 8);
  const nx = (gx - 3.5) / 3.5; // -1..1
  const nz = (gz - 3.5) / 3.5;

  // 0: SCARA outer calibration markers (miniature gears, nuts, chevrons & octahedrons around R_max = 170mm)
  const a0 = (index / COUNT) * Math.PI * 2;
  const r0 = 178 * MM_TO_UNIT;
  const p0x = Math.cos(a0) * r0;
  const p0y = 0.04 + (index % 4 === 0 ? 0.03 : 0);
  const p0z = Math.sin(a0) * r0;
  const p0s = index % 4 === 0 ? 0.14 : 0.1;

  // 1: 4x4x4 Interdisciplinary Structural FEA Lattice (About — mechanical + software + STEM woven together)
  const lx = index % 4;
  const ly = Math.floor(index / 4) % 4;
  const lz = Math.floor(index / 16);
  const spread1 = 0.78;
  const breath1 = 1 + Math.sin(t * 1.1 + (lx + ly + lz) * 0.5) * 0.08;
  const p1x = (lx - 1.5) * spread1 * breath1;
  const p1y = (ly - 1.5) * spread1 * breath1 + 0.45;
  const p1z = (lz - 1.5) * spread1 * breath1;
  const p1s = 0.34;

  // 2: Modular Layered Software & Mechanical Stack (More Work — 4 floating decks of 4x4 artifacts)
  const deck = Math.floor(index / 16);
  const mx = index % 4;
  const mz = Math.floor(index / 4) % 4;
  const wave2 = Math.sin(t * 1.35 + mx * 0.6 + mz * 0.5 + deck * 0.8) * 0.15;
  const p2x = (mx - 1.5) * 0.96;
  const p2y = (deck - 1.5) * 0.68 + wave2 + 0.35;
  const p2z = (mz - 1.5) * 0.96;
  const p2s = 0.38;

  // 3: 8x8 Coupled 3D Harmonic Eigenmode Wave (Teaching — live mechanical vibration/STEM simulation)
  const p3x = nx * 2.75;
  const p3z = nz * 2.75;
  const modeA = Math.sin(nx * Math.PI * 1.15 + t * 1.5) * Math.cos(nz * Math.PI * 1.15 - t * 0.9);
  const modeB = Math.cos(Math.hypot(nx, nz) * 3.8 - t * 2.1) * 0.45;
  const amp = (modeA * 0.65 + modeB * 0.55) * 0.95;
  const p3y = amp + 0.3;
  const p3s = 0.33 + Math.abs(amp) * 0.14;

  // 4: Apex 3D Triangular Orbit / Convergence (Contact — echoes Adi's Apex logo!)
  const ring = index < 48 ? 0 : 1;
  let p4x: number, p4y: number, p4z: number;
  if (ring === 0) {
    const edge = Math.floor(index / 16);
    const u = (index % 16) / 16;
    const triR = 2.15;
    const vA = (edge * 2 * Math.PI) / 3 - Math.PI / 2;
    const vB = (((edge + 1) % 3) * 2 * Math.PI) / 3 - Math.PI / 2;
    p4x = lerp(Math.cos(vA) * triR, Math.cos(vB) * triR, u);
    p4y = 0.45 + Math.sin(u * Math.PI + t * 1.2 + edge) * 0.16;
    p4z = lerp(Math.sin(vA) * triR, Math.sin(vB) * triR, u);
  } else {
    const u = ((index - 48) / 16) * Math.PI * 2 + t * 0.45;
    p4x = Math.cos(u) * 0.84;
    p4y = 0.45 + Math.cos(u * 2) * 0.12;
    p4z = Math.sin(u) * 0.84;
  }
  const p4s = 0.28;

  // Blend smoothly between adjacent states
  const s = Math.max(0, Math.min(4, state));
  const seg = Math.min(3, Math.floor(s));
  const f = smoothstep(0, 1, s - seg);

  const states: readonly [number, number, number, number, number][] = [
    [p0x, p0y, p0z, p0s, -a0],
    [p1x, p1y, p1z, p1s, t * 0.42 + index * 0.25],
    [p2x, p2y, p2z, p2s, t * 0.32 + deck * 0.6],
    [p3x, p3y, p3z, p3s, t * 0.45 + (gx + gz) * 0.3],
    [p4x, p4y, p4z, p4s, t * 0.55 + index * 0.15],
  ];

  const A = states[seg];
  const B = states[seg + 1];

  out.x = lerp(A[0], B[0], f);
  out.y = lerp(A[1], B[1], f);
  out.z = lerp(A[2], B[2], f);
  const sc = lerp(A[3], B[3], f);
  out.sx = sc;
  out.sy = sc;
  out.sz = sc;
  // Gears & nuts spin cleanly around their mechanical axis; chevrons & octahedrons tilt gracefully in 3D
  const kind = index % 4;
  out.rx =
    kind === 0 || kind === 1
      ? Math.PI / 2 + Math.sin(t * 0.6 + index) * 0.35 * smoothstep(0.15, 0.8, state)
      : Math.sin(t * 0.55 + index) * 0.45 * smoothstep(0.15, 0.8, state);
  out.ry = lerp(A[4], B[4], f);
  out.rz =
    kind === 0
      ? t * (index % 8 === 0 ? 0.9 : -0.9)
      : seg === 3
        ? modeA * 0.35 * (1 - f)
        : Math.cos(t * 0.4 + index) * 0.22 * smoothstep(0.15, 0.8, state);
}

export function mountWorld(
  host: HTMLDivElement,
  onTelemetry?: (t: Telemetry) => void,
): WorldController {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();

  // Perspective camera gives genuine 3D spatial depth & dramatic camera flights!
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(6.2, 6.8, 7.6);
  camera.lookAt(0, 0.2, 0);

  const pm = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pm.fromScene(room);
  scene.environment = env.texture;
  scene.environmentIntensity = 1.05;
  room.dispose();
  pm.dispose();

  const keyLight = new T.DirectionalLight(0xfff9f0, 1.45);
  keyLight.position.set(7, 12, 8);
  scene.add(keyLight);

  const rimLight = new T.DirectionalLight(0xd9e4f2, 0.65);
  rimLight.position.set(-8, 6, -6);
  scene.add(rimLight);

  const world = new T.Group();
  scene.add(world);

  // Materials — machined studio aluminum, stainless steel, matte carbon, signature copper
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
  // ASSEMBLY A: Interactive 2-DOF Planar SCARA Kinematics Rig (Hero & /work/scara/)
  // =========================================================================
  const scaraGroup = new T.Group();
  world.add(scaraGroup);

  const ringLine = (radius: number, color: number, opacity: number, segs = 96) => {
    const pts: T.Vector3[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new T.Vector3(Math.cos(a) * radius, 0.005, Math.sin(a) * radius));
    }
    return new T.Line(
      new T.BufferGeometry().setFromPoints(pts),
      new T.LineBasicMaterial({ color, transparent: true, opacity }),
    );
  };

  const plateGroup = new T.Group();
  scaraGroup.add(plateGroup);
  const rOuter = 170 * MM_TO_UNIT;
  plateGroup.add(ringLine(rOuter, 0x8a877d, 0.55));
  plateGroup.add(ringLine(100 * MM_TO_UNIT, 0xb8b4a8, 0.42));
  plateGroup.add(ringLine(30 * MM_TO_UNIT, 0xc4491b, 0.45));

  const tickPts: T.Vector3[] = [];
  for (let deg = 0; deg < 360; deg += 30) {
    const a = (deg * Math.PI) / 180;
    const inner = deg % 90 === 0 ? rOuter - 0.16 : rOuter - 0.08;
    tickPts.push(
      new T.Vector3(Math.cos(a) * inner, 0.005, Math.sin(a) * inner),
      new T.Vector3(Math.cos(a) * rOuter, 0.005, Math.sin(a) * rOuter),
    );
  }
  plateGroup.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(tickPts),
      new T.LineBasicMaterial({ color: 0x8a877d, transparent: true, opacity: 0.42 }),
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

  const eefBarrel = new T.Mesh(
    new T.CylinderGeometry(0.105, 0.105, 0.5, 28),
    steel,
  );
  eefBarrel.position.set(L2, 0.54, 0);
  link2Body.add(eefBarrel);

  const eefTip = new T.Mesh(new T.ConeGeometry(0.062, 0.23, 24), copper);
  eefTip.rotation.x = Math.PI;
  eefTip.position.set(L2, 0.17, 0);
  link2Body.add(eefTip);

  // Target reticle & trajectory trail
  const reticle = new T.Group();
  reticle.position.y = 0.012;
  scaraGroup.add(reticle);
  const retRing = new T.Mesh(
    new T.RingGeometry(0.075, 0.11, 28),
    new T.MeshBasicMaterial({
      color: 0xc4491b,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  );
  retRing.rotation.x = -Math.PI / 2;
  reticle.add(retRing);

  const TRAIL_N = 90;
  const trailPositions = new Float32Array(TRAIL_N * 3);
  const trailGeo = new T.BufferGeometry();
  trailGeo.setAttribute("position", new T.BufferAttribute(trailPositions, 3));
  const trailLine = new T.Line(
    trailGeo,
    new T.LineBasicMaterial({ color: 0xc4491b, transparent: true, opacity: 0.72 }),
  );
  scaraGroup.add(trailLine);

  // =========================================================================
  // ASSEMBLY B: 64 Meaningful 3D Engineering & STEM Artifacts (4 families x 16)
  //   0: Mechanical Spur Gears     1: Mechanical Hex Nuts
  //   2: Software Code Chevrons <> 3: STEM Geometric Octahedrons
  // =========================================================================
  const morphGroup = new T.Group();
  world.add(morphGroup);

  const PER_FAMILY = COUNT / 4; // 16 each
  const familyGeos = [
    makeGearGeometry(),
    makeHexNutGeometry(),
    makeCodeChevronGeometry(),
    makeStemPolyGeometry(),
  ];
  const familyMats = [
    new T.MeshStandardMaterial({ color: 0xd6d4cd, roughness: 0.26, metalness: 0.72 }), // Brushed aluminum gears
    new T.MeshStandardMaterial({ color: 0xb7b4aa, roughness: 0.3, metalness: 0.68 }), // Machined steel hex nuts
    new T.MeshStandardMaterial({ color: 0xc95a30, roughness: 0.28, metalness: 0.74 }), // Brushed copper code chevrons <>
    new T.MeshStandardMaterial({ color: 0xe2e0d9, roughness: 0.24, metalness: 0.52 }), // Pearl architectural STEM octahedrons
  ];
  const meshes = familyGeos.map((geo, k) => {
    const m = new T.InstancedMesh(geo, familyMats[k], PER_FAMILY);
    morphGroup.add(m);
    return m;
  });

  // Dynamic 3D wireframe lattice connecting neighboring morph elements
  const MAX_LINKS = 96;
  const linkPos = new Float32Array(MAX_LINKS * 6);
  const linkGeo = new T.BufferGeometry();
  linkGeo.setAttribute("position", new T.BufferAttribute(linkPos, 3));
  const linkMat = new T.LineBasicMaterial({
    color: 0x8b887e,
    transparent: true,
    opacity: 0,
  });
  const linkLines = new T.LineSegments(linkGeo, linkMat);
  morphGroup.add(linkLines);

  // Orbital 3D drafting rings around the morphing sculpture
  const gyroGroup = new T.Group();
  gyroGroup.position.y = 0.45;
  morphGroup.add(gyroGroup);

  const gyroMat1 = new T.MeshStandardMaterial({
    color: 0xb9b6ac,
    roughness: 0.3,
    metalness: 0.75,
    transparent: true,
    opacity: 0,
  });
  const gyroMat2 = new T.MeshStandardMaterial({
    color: 0xc4491b,
    roughness: 0.28,
    metalness: 0.78,
    transparent: true,
    opacity: 0,
  });
  const gyroRing1 = new T.Mesh(new T.TorusGeometry(2.65, 0.016, 12, 96), gyroMat1);
  const gyroRing2 = new T.Mesh(new T.TorusGeometry(2.15, 0.014, 12, 96), gyroMat2);
  gyroRing2.rotation.x = Math.PI / 2.6;
  gyroGroup.add(gyroRing1, gyroRing2);

  // =========================================================================
  // STATE: Route, Scroll-driven Morphing, Camera Choreography, Cursor IK
  // =========================================================================
  let routeMode: "home" | "about" | "work" | "teaching" | "scara" = "home";
  let exploded = false;
  let occluded = false;
  let warpEnergy = 0;

  let curTh1 = 0.55;
  let curTh2 = -1.15;
  let explodeAmt = 0;
  let trailInit = false;

  // Smoothly damped continuous state variables
  let initializedRoute = false;
  let morphState = 0;
  let targetMorphState = 0;
  let scaraPresence = 1;
  let curWorldX = 1.9;
  let curWorldY = 0.05;
  let curCamX = 6.3;
  let curCamY = 7.2;
  let curCamZ = 8.7;

  // Pointer tracking for both SCARA IK and global 3D parallax
  let pointerInHero = false;
  let mouseNdcX = 0;
  let mouseNdcY = 0;
  const pointerTarget = new T.Vector2(1.6, 0.7);
  const raycaster = new T.Raycaster();
  const groundPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const hitPt = new T.Vector3();
  const ndc = new T.Vector2();

  const onPointerMove = (e: PointerEvent) => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    mouseNdcX = (e.clientX / w) * 2 - 1;
    mouseNdcY = -(e.clientY / h) * 2 + 1;

    // When SCARA is prominent (Hero or /work/scara/), raycast onto workspace plane for live IK
    if (scaraPresence > 0.45 && window.scrollY < h * 0.75) {
      ndc.set(mouseNdcX, mouseNdcY);
      raycaster.setFromCamera(ndc, camera);
      groundPlane.constant = -world.position.y;
      if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
        // Transform hit point into scaraGroup local space
        const inv = new T.Matrix4().copy(scaraGroup.matrixWorld).invert();
        hitPt.applyMatrix4(inv);
        if (Math.hypot(hitPt.x, hitPt.z) < rOuter * 1.45) {
          pointerTarget.set(hitPt.x, hitPt.z);
          pointerInHero = true;
          return;
        }
      }
    }
    pointerInHero = false;
  };

  const onPointerLeave = () => {
    pointerInHero = false;
  };

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);

  // Resize handler
  const fit = () => {
    const w = host.clientWidth || window.innerWidth || 1;
    const h = host.clientHeight || window.innerHeight || 1;
    camera.aspect = w / h;
    camera.fov = w < 800 ? 44 : 34;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  };
  fit();
  host.appendChild(renderer.domElement);
  const ro = new ResizeObserver(fit);
  ro.observe(host);

  const parseRoute = (p: string) => {
    const clean = p.replace(/^\/id(?=\/|$)/, "") || "/";
    if (clean.startsWith("/work/scara")) return "scara";
    if (clean.startsWith("/about")) return "about";
    if (clean.startsWith("/teaching")) return "teaching";
    if (clean.startsWith("/work")) return "work";
    return "home";
  };

  const computeScrollTarget = () => {
    const vh = window.innerHeight || 1;
    const maxS = Math.max(1, document.documentElement.scrollHeight - vh);
    const sp = clamp01(window.scrollY / maxS);

    if (routeMode === "about") return 1 + sp * 0.4;
    if (routeMode === "work") return 2 + sp * 0.35;
    if (routeMode === "teaching") return 3 + sp * 0.35;
    if (routeMode === "scara") return sp > 0.35 ? 1.8 : 0;

    // Home page: measure real section positions so 3D morphs EXACTLY as each chapter enters!
    const ids = ["hero", "about", "more-work", "teaching", "contact"];
    const tops = ids.map((id) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top : null;
    });
    if (tops[0] === null) return sp * 4;

    const probe = vh * 0.42;
    let val = 0;
    for (let k = 0; k < tops.length - 1; k++) {
      const a = tops[k];
      const b = tops[k + 1];
      if (a === null || b === null) continue;
      if (probe <= a) break;
      if (probe >= b) {
        val = k + 1;
      } else {
        val = k + clamp01((probe - a) / Math.max(1, b - a));
        break;
      }
    }
    return val;
  };

  const dummy = new T.Object3D();
  const pose: Pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1 };
  const ptsCache: T.Vector3[] = Array.from({ length: COUNT }, () => new T.Vector3());

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0;
  let lastEmit = 0;
  const startTime = performance.now();

  const renderFrame = (now: number) => {
    const t = (now - startTime) * 0.001;
    const isMobile = (window.innerWidth || 1200) <= 800;

    // 1. Target morph state from route + real section positions
    targetMorphState = computeScrollTarget();
    morphState += (targetMorphState - morphState) * 0.075;
    warpEnergy *= 0.9;

    // SCARA presence: 1.0 in Hero (state ~ 0), smoothly dissolves & folds away by state 0.72
    const targetScara =
      occluded
        ? 0
        : routeMode === "home" || routeMode === "scara"
          ? 1 - smoothstep(0.18, 0.75, morphState)
          : 0;
    scaraPresence += (targetScara - scaraPresence) * 0.1;

    // 2. Dynamic 3D Camera & World Spatial Positioning per Chapter
    // Hero: right-offset studio 3/4 view; About: orbital right-side lattice;
    // More Work: wide spatial depth; Teaching: low dramatic wave horizon; Contact: serene top-down apex
    const s = morphState;
    const seg = Math.min(3, Math.floor(s));
    const f = smoothstep(0, 1, s - seg);

    const camPresets: readonly [number, number, number, number, number][] = isMobile
      ? [
          // [camX, camY, camZ, worldX, worldY]
          [5.6, 6.6, 7.8, 0.0, 0.45],
          [8.0, 5.2, 7.6, 0.0, 0.1],
          [-6.4, 6.0, 8.8, 0.0, 0.0],
          [6.8, 4.2, 8.6, 0.0, -0.2],
          [0.0, 9.2, 5.0, 0.0, 0.0],
        ]
      : [
          [6.3, 7.2, 8.7, 1.9, 0.05], // 0: Hero SCARA (crisp right half, clears project titles & HUD)
          [8.8, 5.4, 7.4, 3.1, -0.15], // 1: About FEA Lattice (framed cleanly in open right space)
          [-7.6, 5.8, 9.2, -2.9, 0.0], // 2: More Work Modular Stack (glides left in 3D space!)
          [7.4, 4.2, 9.2, 2.75, -0.25], // 3: Teaching Harmonic Wave (wide low wave horizon)
          [0.5, 9.8, 5.2, 2.4, -0.1], // 4: Contact Apex Convergence (serene orbital top-down)
        ];

    const cA = camPresets[seg];
    const cB = camPresets[seg + 1];
    const goalCamX = lerp(cA[0], cB[0], f) + mouseNdcX * 0.65;
    const goalCamY = lerp(cA[1], cB[1], f) + mouseNdcY * 0.45;
    const goalCamZ = lerp(cA[2], cB[2], f) + warpEnergy * 2.4;
    const goalWX = lerp(cA[3], cB[3], f);
    const goalWY = lerp(cA[4], cB[4], f);

    curCamX += (goalCamX - curCamX) * 0.065;
    curCamY += (goalCamY - curCamY) * 0.065;
    curCamZ += (goalCamZ - curCamZ) * 0.065;
    curWorldX += (goalWX - curWorldX) * 0.065;
    curWorldY += (goalWY - curWorldY) * 0.065;

    camera.position.set(curCamX, curCamY, curCamZ);
    camera.lookAt(0, 0.2, 0);
    world.position.set(curWorldX, curWorldY, 0);

    // 3. Update Interactive 2-DOF SCARA Kinematics Rig
    scaraGroup.visible = scaraPresence > 0.015;
    if (scaraGroup.visible) {
      const sc = 0.25 + 0.75 * scaraPresence;
      scaraGroup.scale.setScalar(sc);
      scaraGroup.position.y = (1 - scaraPresence) * -1.4;
      scaraGroup.rotation.y = -0.25 + (1 - scaraPresence) * 1.15;

      const targetExplode = exploded ? 1 : 0;
      explodeAmt += (targetExplode - explodeAmt) * 0.12;
      baseGroup.position.y = -0.15 * explodeAmt;
      link1Metal.position.y = 0.55 * explodeAmt;
      shroudGroup.position.y = 1.25 * explodeAmt;
      link2Body.position.y = 0.18 * explodeAmt;

      let tx: number;
      let ty: number;
      if (pointerInHero) {
        tx = pointerTarget.x;
        ty = pointerTarget.y;
      } else {
        const phase = t * 0.58;
        tx = 1.55 + Math.cos(phase) * 1.1;
        ty = Math.sin(phase * 2) * 1.2;
      }
      const ik = solveIK(tx, ty);
      const rate = pointerInHero ? 0.14 : 0.085;
      curTh1 += wrapAngleDiff(ik.th1, curTh1) * rate;
      curTh2 += wrapAngleDiff(ik.th2, curTh2) * rate;

      j1Pivot.rotation.y = -curTh1;
      j2Pivot.rotation.y = -curTh2;
      reticle.position.x = ik.x;
      reticle.position.z = ik.y;

      const tipX = L1 * Math.cos(curTh1) + L2 * Math.cos(curTh1 + curTh2);
      const tipZ = L1 * Math.sin(curTh1) + L2 * Math.sin(curTh1 + curTh2);

      if (!trailInit) {
        for (let i = 0; i < TRAIL_N; i++) {
          trailPositions[i * 3] = tipX;
          trailPositions[i * 3 + 1] = 0.015;
          trailPositions[i * 3 + 2] = tipZ;
        }
        trailInit = true;
      } else {
        trailPositions.copyWithin(0, 3);
        const last = (TRAIL_N - 1) * 3;
        trailPositions[last] = tipX;
        trailPositions[last + 1] = 0.015;
        trailPositions[last + 2] = tipZ;
      }
      trailGeo.attributes.position.needsUpdate = true;

      if (onTelemetry && now - lastEmit > 60) {
        lastEmit = now;
        onTelemetry({
          th1Deg: (curTh1 * 180) / Math.PI,
          th2Deg: (curTh2 * 180) / Math.PI,
          xMm: tipX / MM_TO_UNIT,
          yMm: tipZ / MM_TO_UNIT,
          interactive: pointerInHero,
          chapter: Math.round(morphState),
        });
      }
    }

    // 4. Update 64-Element InstancedMesh 3D Morphing Sculpture
    // Smooth orbital rotation of the sculpture after Hero
    const spinWeight = smoothstep(0.15, 0.75, morphState);
    morphGroup.rotation.y =
      -0.25 * (1 - spinWeight) + (t * 0.22 + morphState * 0.85 + warpEnergy * 0.9) * spinWeight;
    morphGroup.rotation.x = Math.sin(t * 0.35) * 0.08 * spinWeight + mouseNdcY * 0.12 * spinWeight;

    const scaleBoost = 1 + warpEnergy * 0.22;
    for (let i = 0; i < COUNT; i++) {
      computeMorphTarget(i, morphState, t, pose);
      dummy.position.set(pose.x, pose.y, pose.z);
      dummy.rotation.set(pose.rx, pose.ry, pose.rz);
      dummy.scale.set(
        pose.sx * scaleBoost,
        pose.sy * scaleBoost,
        pose.sz * scaleBoost,
      );
      dummy.updateMatrix();
      meshes[i % 4].setMatrixAt(Math.floor(i / 4), dummy.matrix);
      ptsCache[i].set(pose.x, pose.y, pose.z);
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;

    // Connect dynamic 3D structural wireframe lines between adjacent nodes (strongest in FEA & Wave)
    const wireAlpha = smoothstep(0.35, 0.9, morphState) * (1 - smoothstep(3.4, 4.0, morphState) * 0.45);
    linkMat.opacity = wireAlpha * 0.32;
    if (wireAlpha > 0.02) {
      let ptr = 0;
      const pushEdge = (a: number, b: number) => {
        if (ptr >= MAX_LINKS * 6) return;
        const pA = ptsCache[a];
        const pB = ptsCache[b];
        linkPos[ptr++] = pA.x;
        linkPos[ptr++] = pA.y;
        linkPos[ptr++] = pA.z;
        linkPos[ptr++] = pB.x;
        linkPos[ptr++] = pB.y;
        linkPos[ptr++] = pB.z;
      };
      for (let i = 0; i < COUNT && ptr < MAX_LINKS * 6; i++) {
        if (i % 8 < 7 && i % 2 === 0) pushEdge(i, i + 1);
        if (i < COUNT - 8 && i % 2 === 1) pushEdge(i, i + 8);
      }
      linkGeo.setDrawRange(0, ptr / 3);
      linkGeo.attributes.position.needsUpdate = true;
    }

    // Gyroscope drafting rings appear gracefully once leaving the hero
    const gyroAlpha = smoothstep(0.4, 1.0, morphState);
    gyroMat1.opacity = gyroAlpha * 0.38;
    gyroMat2.opacity = gyroAlpha * 0.55;
    gyroGroup.visible = gyroAlpha > 0.02;
    gyroRing1.rotation.z = t * 0.25;
    gyroRing1.rotation.x = Math.PI / 3 + Math.sin(t * 0.4) * 0.18;
    gyroRing2.rotation.y = -t * 0.32;

    // Soften backdrop canvas opacity gracefully once past the Hero so typography always stays crisp
    const backdropBlend = smoothstep(0.2, 0.85, morphState);
    const targetOpacity = occluded ? 0 : lerp(1, 0.44, backdropBlend);
    host.style.opacity = targetOpacity.toFixed(3);

    renderer.render(scene, camera);
  };

  if (reduced) {
    renderFrame(startTime);
  } else {
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden) return;
      renderFrame(now);
    };
    raf = requestAnimationFrame(loop);
  }

  return {
    setRoute(pathname: string) {
      routeMode = parseRoute(pathname);
      if (!initializedRoute) {
        initializedRoute = true;
        morphState = computeScrollTarget();
        targetMorphState = morphState;
        scaraPresence = routeMode === "home" || routeMode === "scara" ? 1 : 0;
        const idx = Math.min(4, Math.round(morphState));
        const isMobile = (window.innerWidth || 1200) <= 800;
        const initCams: readonly [number, number, number, number, number][] = isMobile
          ? [
              [5.6, 6.6, 7.8, 0.0, 0.45],
              [8.0, 5.2, 7.6, 0.0, 0.1],
              [-6.4, 6.0, 8.8, 0.0, 0.0],
              [6.8, 4.2, 8.6, 0.0, -0.2],
              [0.0, 9.2, 5.0, 0.0, 0.0],
            ]
          : [
              [6.3, 7.2, 8.7, 1.9, 0.05],
              [8.8, 5.4, 7.4, 3.1, -0.15],
              [-7.6, 5.8, 9.2, -2.9, 0.0],
              [7.4, 4.2, 9.2, 2.75, -0.25],
              [0.5, 9.8, 5.2, 2.4, -0.1],
            ];
        [curCamX, curCamY, curCamZ, curWorldX, curWorldY] = initCams[idx];
      } else {
        warpEnergy = 1;
      }
    },
    setExploded(v: boolean) {
      exploded = v;
    },
    setOccluded(v: boolean) {
      occluded = v;
    },
    pulseWarp() {
      warpEnergy = 1;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
