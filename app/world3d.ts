import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createEngineeringArtifacts } from "./artifacts3d";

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

type Pose = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  s: number;
};

// Golden-angle Fibonacci sphere distribution for 28 unique 3D sculptures
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function computeArtifactPose(
  index: number,
  count: number,
  state: number, // continuous 0..4 across chapters
  t: number,
  out: Pose,
) {
  // 0: SCARA outer orbital ring (subtle miniature emblems around R_max = 170mm)
  const a0 = (index / count) * Math.PI * 2 + t * 0.06;
  const r0 = 186 * MM_TO_UNIT;
  const p0x = Math.cos(a0) * r0;
  const p0y = 0.14 + Math.sin(t * 1.4 + index) * 0.04;
  const p0z = Math.sin(a0) * r0;
  const p0s = 0.24;

  // 1: About — 3D Fibonacci Engineering Constellation Sphere (every piece clearly visible!)
  const fy = 1 - ((index + 0.5) / count) * 2; // +1..-1
  const fr = Math.sqrt(Math.max(0, 1 - fy * fy));
  const fTheta = GOLDEN_ANGLE * index;
  const rad1 = 2.15 + Math.sin(t * 0.9 + index * 0.6) * 0.14;
  const p1x = Math.cos(fTheta) * fr * rad1;
  const p1y = fy * rad1 * 0.88 + 0.4;
  const p1z = Math.sin(fTheta) * fr * rad1;
  const p1s = 0.68;

  // 2: Projects / Work — Tilted 7x4 3D Architectural Floating Gallery Grid
  const col = index % 7;
  const row = Math.floor(index / 7);
  const wave2 = Math.sin(t * 1.2 + col * 0.65 + row * 0.75) * 0.26;
  const p2x = (col - 3) * 0.92;
  const p2y = (row - 1.5) * 0.92 + wave2 + 0.35;
  const p2z = Math.cos(t * 0.8 + col * 0.5 - row * 0.6) * 0.55;
  const p2s = 0.62;

  // 3: Teaching — Coupled 3D Harmonic Eigenmode Wave Surface (7x4 oscillating wave)
  const nx = (col - 3) / 3; // -1..1
  const nz = (row - 1.5) / 1.5; // -1..1
  const modeA =
    Math.sin(nx * Math.PI * 1.1 + t * 1.45) *
    Math.cos(nz * Math.PI * 0.85 - t * 0.95);
  const modeB = Math.cos(Math.hypot(nx, nz) * 3.4 - t * 2.0) * 0.42;
  const amp = (modeA * 0.68 + modeB * 0.52) * 1.05;
  const p3x = nx * 2.85;
  const p3y = amp + 0.35;
  const p3z = nz * 2.15;
  const p3s = 0.66 + Math.abs(amp) * 0.12;

  // 4: Contact — Triangular Apex 3D Convergence + Inner Ring
  let p4x: number, p4y: number, p4z: number;
  if (index < 21) {
    const edge = Math.floor(index / 7);
    const u = (index % 7) / 7;
    const triR = 2.35;
    const vA = (edge * 2 * Math.PI) / 3 - Math.PI / 2;
    const vB = (((edge + 1) % 3) * 2 * Math.PI) / 3 - Math.PI / 2;
    p4x = lerp(Math.cos(vA) * triR, Math.cos(vB) * triR, u);
    p4y = 0.4 + Math.sin(u * Math.PI + t * 1.2 + edge) * 0.18;
    p4z = lerp(Math.sin(vA) * triR, Math.sin(vB) * triR, u);
  } else {
    const u = ((index - 21) / 7) * Math.PI * 2 + t * 0.4;
    p4x = Math.cos(u) * 0.95;
    p4y = 0.4 + Math.cos(u * 2) * 0.14;
    p4z = Math.sin(u) * 0.95;
  }
  const p4s = 0.54;

  const s = Math.max(0, Math.min(4, state));
  const seg = Math.min(3, Math.floor(s));
  const f = smoothstep(0, 1, s - seg);

  const states: readonly [number, number, number, number][] = [
    [p0x, p0y, p0z, p0s],
    [p1x, p1y, p1z, p1s],
    [p2x, p2y, p2z, p2s],
    [p3x, p3y, p3z, p3s],
    [p4x, p4y, p4z, p4s],
  ];

  const A = states[seg];
  const B = states[seg + 1];

  out.x = lerp(A[0], B[0], f);
  out.y = lerp(A[1], B[1], f);
  out.z = lerp(A[2], B[2], f);
  out.s = lerp(A[3], B[3], f);

  // Gentle sculptural self-rotation so every artifact shows off its 3D depth
  const spin = smoothstep(0.15, 0.75, state);
  const dir = index % 2 === 0 ? 1 : -1;
  out.rx = Math.sin(t * 0.52 + index * 1.1) * 0.48 * spin + 0.18 * (1 - spin);
  out.ry = t * 0.42 * dir + index * 0.75;
  out.rz = Math.cos(t * 0.44 + index * 0.9) * 0.34 * spin;
}

export function mountWorld(
  host: HTMLDivElement,
  onTelemetry?: (t: Telemetry) => void,
): WorldController {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();

  const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(6.3, 7.2, 8.7);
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

  // Refined lighter studio materials for the 28 floating artifacts so text stays sharp & legible
  const artMats = {
    alu: new T.MeshStandardMaterial({
      color: 0xd6d4cd,
      roughness: 0.26,
      metalness: 0.7,
    }),
    steel: new T.MeshStandardMaterial({
      color: 0xe6e4de,
      roughness: 0.2,
      metalness: 0.78,
    }),
    carbon: new T.MeshStandardMaterial({
      color: 0x565752,
      roughness: 0.46,
      metalness: 0.35,
    }),
    copper: new T.MeshStandardMaterial({
      color: 0xc95a30,
      roughness: 0.26,
      metalness: 0.74,
    }),
  };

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
  // ASSEMBLY B: 28 Completely Unique 3D Mechanical, Software & STEM Sculptures
  // =========================================================================
  const morphGroup = new T.Group();
  world.add(morphGroup);

  const artifacts = createEngineeringArtifacts(artMats);
  const COUNT = artifacts.length;
  for (const a of artifacts) morphGroup.add(a);

  // Constellation wireframe connecting nearby artifacts in 3D space
  const MAX_LINKS = 56;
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

  // Orbital 3D drafting rings
  const gyroGroup = new T.Group();
  gyroGroup.position.y = 0.4;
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
  const gyroRing1 = new T.Mesh(new T.TorusGeometry(2.85, 0.015, 12, 96), gyroMat1);
  const gyroRing2 = new T.Mesh(new T.TorusGeometry(2.3, 0.013, 12, 96), gyroMat2);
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

  let initializedRoute = false;
  let morphState = 0;
  let targetMorphState = 0;
  let scaraPresence = 1;
  let curWorldX = 1.9;
  let curWorldY = 0.05;
  let curCamX = 6.3;
  let curCamY = 7.2;
  let curCamZ = 8.7;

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

    if (scaraPresence > 0.45 && window.scrollY < h * 0.75) {
      ndc.set(mouseNdcX, mouseNdcY);
      raycaster.setFromCamera(ndc, camera);
      groundPlane.constant = -world.position.y;
      if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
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

  const pose: Pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1 };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0;
  let lastEmit = 0;
  const startTime = performance.now();

  const renderFrame = (now: number) => {
    const t = (now - startTime) * 0.001;
    const isMobile = (window.innerWidth || 1200) <= 800;

    targetMorphState = computeScrollTarget();
    morphState += (targetMorphState - morphState) * 0.075;
    warpEnergy *= 0.9;

    const targetScara = occluded
      ? 0
      : routeMode === "home" || routeMode === "scara"
        ? 1 - smoothstep(0.18, 0.75, morphState)
        : 0;
    scaraPresence += (targetScara - scaraPresence) * 0.1;

    const s = morphState;
    const seg = Math.min(3, Math.floor(s));
    const f = smoothstep(0, 1, s - seg);

    const camPresets: readonly [number, number, number, number, number][] = isMobile
      ? [
          [5.6, 6.6, 7.8, 0.0, 0.45],
          [8.0, 5.2, 7.6, 0.0, 0.1],
          [-6.4, 6.0, 8.8, 0.0, 0.0],
          [6.8, 4.2, 8.6, 0.0, -0.2],
          [0.0, 9.2, 5.0, 0.0, 0.0],
        ]
      : [
          [6.3, 7.2, 8.7, 1.9, 0.05],
          [8.6, 5.2, 7.6, 2.95, -0.1],
          [-7.4, 5.6, 9.0, -2.75, 0.0],
          [7.2, 4.0, 8.8, 2.55, -0.2],
          [0.5, 9.6, 5.2, 2.35, -0.1],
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

    // Update SCARA IK rig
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

    // Update all 28 unique 3D engineering, software & STEM sculptures
    const spinWeight = smoothstep(0.15, 0.75, morphState);
    morphGroup.rotation.y =
      -0.25 * (1 - spinWeight) +
      (t * 0.18 + morphState * 0.8 + warpEnergy * 0.85) * spinWeight;
    morphGroup.rotation.x =
      Math.sin(t * 0.32) * 0.08 * spinWeight + mouseNdcY * 0.12 * spinWeight;

    const scaleBoost = 1 + warpEnergy * 0.22;
    for (let i = 0; i < COUNT; i++) {
      computeArtifactPose(i, COUNT, morphState, t, pose);
      const a = artifacts[i];
      a.position.set(pose.x, pose.y, pose.z);
      a.rotation.set(pose.rx, pose.ry, pose.rz);
      a.scale.setScalar(pose.s * scaleBoost);
    }

    // Connect subtle constellation wireframe links between neighboring sculptures
    const wireAlpha =
      smoothstep(0.35, 0.9, morphState) *
      (1 - smoothstep(3.4, 4.0, morphState) * 0.45);
    linkMat.opacity = wireAlpha * 0.28;
    if (wireAlpha > 0.02) {
      let ptr = 0;
      const pushEdge = (i: number, j: number) => {
        if (ptr >= MAX_LINKS * 6) return;
        const pA = artifacts[i].position;
        const pB = artifacts[j].position;
        linkPos[ptr++] = pA.x;
        linkPos[ptr++] = pA.y;
        linkPos[ptr++] = pA.z;
        linkPos[ptr++] = pB.x;
        linkPos[ptr++] = pB.y;
        linkPos[ptr++] = pB.z;
      };
      for (let i = 0; i < COUNT && ptr < MAX_LINKS * 6; i++) {
        pushEdge(i, (i + 1) % COUNT);
        if (i + 7 < COUNT) pushEdge(i, i + 7);
      }
      linkGeo.setDrawRange(0, ptr / 3);
      linkGeo.attributes.position.needsUpdate = true;
    }

    const gyroAlpha = smoothstep(0.4, 1.0, morphState);
    gyroMat1.opacity = gyroAlpha * 0.34;
    gyroMat2.opacity = gyroAlpha * 0.48;
    gyroGroup.visible = gyroAlpha > 0.02;
    gyroRing1.rotation.z = t * 0.22;
    gyroRing1.rotation.x = Math.PI / 3 + Math.sin(t * 0.38) * 0.16;
    gyroRing2.rotation.y = -t * 0.28;

    const backdropBlend = smoothstep(0.2, 0.85, morphState);
    const targetOpacity = occluded ? 0 : lerp(1, 0.52, backdropBlend);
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
              [8.6, 5.2, 7.6, 2.95, -0.1],
              [-7.4, 5.6, 9.0, -2.75, 0.0],
              [7.2, 4.0, 8.8, 2.55, -0.2],
              [0.5, 9.6, 5.2, 2.35, -0.1],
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
