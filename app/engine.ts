import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// Physical dimensions matching Adi's real 2-DOF SCARA thesis robot (hmi/lib/scara-geometry.ts)
const L1_MM = 100;
const L2_MM = 70;
const MM_TO_UNIT = 1 / 52; // 170 mm reach ≈ 3.27 scene units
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
  // Elbow-down configuration keeps the forearm open toward the viewer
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
  const angle = Math.asin(Math.max(-0.99, Math.min(0.99, (rStart - rEnd) / length)));
  shape.absarc(0, 0, rStart, Math.PI / 2 - angle, (3 * Math.PI) / 2 + angle, false);
  shape.absarc(length, 0, rEnd, -Math.PI / 2 + angle, Math.PI / 2 - angle, false);
  shape.closePath();
  return shape;
}

export function mount(
  host: HTMLDivElement,
  onTelemetry?: (t: Telemetry) => void,
) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 60);
  // Isometric-inspired studio 3/4 view looking down onto the planar workspace
  camera.position.set(5.4, 6.2, 6.8);
  camera.lookAt(0.25, 0.35, 0.1);

  const pm = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pm.fromScene(room);
  scene.environment = env.texture;
  scene.environmentIntensity = 1.05;
  room.dispose();
  pm.dispose();

  const keyLight = new T.DirectionalLight(0xfff9f0, 1.35);
  keyLight.position.set(6, 11, 7);
  scene.add(keyLight);

  const fillLight = new T.DirectionalLight(0xeef2f7, 0.55);
  fillLight.position.set(-7, 5, -4);
  scene.add(fillLight);

  const rig = new T.Group();
  rig.position.set(-0.15, -0.35, 0.15);
  scene.add(rig);

  // Materials — studio aluminum, stainless steel, matte 3D-printed carbon, brushed copper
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
    roughness: 0.26,
    metalness: 0.78,
  });

  // 1. Workspace calibration plane (etched concentric reach rings: 30mm, 100mm, 170mm)
  const plateGroup = new T.Group();
  rig.add(plateGroup);

  const ringLine = (radius: number, color: number, opacity: number, segs = 96) => {
    const pts: T.Vector3[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new T.Vector3(Math.cos(a) * radius, 0.005, Math.sin(a) * radius));
    }
    const geo = new T.BufferGeometry().setFromPoints(pts);
    const mat = new T.LineBasicMaterial({ color, transparent: true, opacity });
    return new T.Line(geo, mat);
  };

  plateGroup.add(ringLine(170 * MM_TO_UNIT, 0x8a877d, 0.55));
  plateGroup.add(ringLine(100 * MM_TO_UNIT, 0xb8b4a8, 0.45));
  plateGroup.add(ringLine(30 * MM_TO_UNIT, 0xc4491b, 0.45));

  // Subtle radial 30-degree drafting ticks along outer reach envelope
  const tickPts: T.Vector3[] = [];
  const rOuter = 170 * MM_TO_UNIT;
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
      new T.LineBasicMaterial({ color: 0x8a877d, transparent: true, opacity: 0.45 }),
    ),
  );

  // Subtle X & Y drafting axes
  const axisPts = [
    new T.Vector3(-rOuter - 0.15, 0.004, 0),
    new T.Vector3(rOuter + 0.15, 0.004, 0),
    new T.Vector3(0, 0.004, -rOuter - 0.15),
    new T.Vector3(0, 0.004, rOuter + 0.15),
  ];
  plateGroup.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(axisPts),
      new T.LineBasicMaterial({ color: 0xc2beb3, transparent: true, opacity: 0.4 }),
    ),
  );

  // 2. Base pedestal & belt-drive motor assembly (inspired by Adi's real hardware)
  const baseGroup = new T.Group();
  rig.add(baseGroup);

  const baseBlock = new T.Mesh(
    new RoundedBoxGeometry(0.92, 0.56, 0.92, 2, 0.04),
    aluminum,
  );
  baseBlock.position.y = 0.28;
  baseGroup.add(baseBlock);

  const baseCollar = new T.Mesh(
    new T.CylinderGeometry(0.38, 0.42, 0.18, 48),
    steel,
  );
  baseCollar.position.y = 0.65;
  baseGroup.add(baseCollar);

  const j1Shaft = new T.Mesh(
    new T.CylinderGeometry(0.14, 0.14, 1.35, 32),
    steel,
  );
  j1Shaft.position.y = 0.68;
  baseGroup.add(j1Shaft);

  // Offset drive motor & timing pulley
  const motorBody = new T.Mesh(
    new T.CylinderGeometry(0.24, 0.24, 0.62, 36),
    iron,
  );
  motorBody.position.set(-0.78, 0.31, -0.32);
  baseGroup.add(motorBody);

  const motorPulley = new T.Mesh(
    new T.CylinderGeometry(0.18, 0.18, 0.16, 32),
    steel,
  );
  motorPulley.position.set(-0.78, 0.72, -0.32);
  baseGroup.add(motorPulley);

  const motorRing = new T.Mesh(
    new T.TorusGeometry(0.18, 0.018, 12, 32),
    copper,
  );
  motorRing.rotation.x = Math.PI / 2;
  motorRing.position.set(-0.78, 0.8, -0.32);
  baseGroup.add(motorRing);

  // 3. Link 1 Assembly (L1 = 100 mm, pivots around J1 at origin)
  const j1Pivot = new T.Group();
  rig.add(j1Pivot);

  const link1Metal = new T.Group();
  j1Pivot.add(link1Metal);

  const l1Shape = makeCapsuleShape(L1, 0.4, 0.32);
  const l1Geo = new T.ExtrudeGeometry(l1Shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 32,
  });
  l1Geo.rotateX(Math.PI / 2);
  const l1Mesh = new T.Mesh(l1Geo, aluminum);
  l1Mesh.position.y = 0.98;
  link1Metal.add(l1Mesh);

  // J1 copper encoder ring
  const j1Copper = new T.Mesh(
    new T.TorusGeometry(0.27, 0.024, 14, 48),
    copper,
  );
  j1Copper.rotation.x = Math.PI / 2;
  j1Copper.position.y = 1.01;
  link1Metal.add(j1Copper);

  // J2 bearing boss on the outer end of Link 1
  const j2Boss = new T.Mesh(
    new T.CylinderGeometry(0.26, 0.28, 0.36, 40),
    steel,
  );
  j2Boss.position.set(L1, 0.88, 0);
  link1Metal.add(j2Boss);

  // Matte-carbon contoured belt shroud sitting above Link 1 (signature silhouette of Adi's SCARA)
  const shroudGroup = new T.Group();
  j1Pivot.add(shroudGroup);

  const shroudShape = makeCapsuleShape(L1, 0.45, 0.34);
  const shroudGeo = new T.ExtrudeGeometry(shroudShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 32,
  });
  shroudGeo.rotateX(Math.PI / 2);
  const shroudMesh = new T.Mesh(shroudGeo, carbon);
  shroudMesh.position.y = 1.4;
  shroudGroup.add(shroudMesh);

  // Copper encoder cap on top of J1 shroud
  const j1Cap = new T.Mesh(
    new T.CylinderGeometry(0.16, 0.18, 0.05, 32),
    copper,
  );
  j1Cap.position.y = 1.44;
  shroudGroup.add(j1Cap);

  // 4. Link 2 Assembly (L2 = 70 mm, pivots around J2 at (L1, 0, 0))
  const j2Pivot = new T.Group();
  j2Pivot.position.set(L1, 0, 0);
  j1Pivot.add(j2Pivot);

  const link2Body = new T.Group();
  j2Pivot.add(link2Body);

  const l2Shape = makeCapsuleShape(L2, 0.25, 0.17);
  // 3 CNC weight-reduction pockets along the forearm (matching Adi's real hardware!)
  for (const [hx, hr] of [
    [L2 * 0.32, 0.095],
    [L2 * 0.56, 0.08],
    [L2 * 0.77, 0.062],
  ] as const) {
    const hole = new T.Path();
    hole.absarc(hx, 0, hr, 0, Math.PI * 2, true);
    l2Shape.holes.push(hole);
  }
  const l2Geo = new T.ExtrudeGeometry(l2Shape, {
    depth: 0.17,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
    curveSegments: 28,
  });
  l2Geo.rotateX(Math.PI / 2);
  const l2Mesh = new T.Mesh(l2Geo, aluminum);
  l2Mesh.position.y = 0.64;
  link2Body.add(l2Mesh);

  // J2 copper ring
  const j2Copper = new T.Mesh(
    new T.TorusGeometry(0.21, 0.02, 12, 40),
    copper,
  );
  j2Copper.rotation.x = Math.PI / 2;
  j2Copper.position.y = 0.66;
  link2Body.add(j2Copper);

  // End-effector barrel + brushed copper stylus tip
  const eefBarrel = new T.Mesh(
    new T.CylinderGeometry(0.11, 0.11, 0.52, 32),
    steel,
  );
  eefBarrel.position.set(L2, 0.56, 0);
  link2Body.add(eefBarrel);

  const eefTip = new T.Mesh(
    new T.ConeGeometry(0.065, 0.24, 24),
    copper,
  );
  eefTip.rotation.x = Math.PI;
  eefTip.position.set(L2, 0.18, 0);
  link2Body.add(eefTip);

  // 5. Target Reticle & Live Copper Trajectory Trail on workspace plane
  const reticle = new T.Group();
  reticle.position.y = 0.012;
  rig.add(reticle);

  const retRing = new T.Mesh(
    new T.RingGeometry(0.08, 0.115, 32),
    new T.MeshBasicMaterial({
      color: 0xc4491b,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.85,
    }),
  );
  retRing.rotation.x = -Math.PI / 2;
  reticle.add(retRing);

  const retCrossPts = [
    new T.Vector3(-0.18, 0, 0),
    new T.Vector3(-0.05, 0, 0),
    new T.Vector3(0.05, 0, 0),
    new T.Vector3(0.18, 0, 0),
    new T.Vector3(0, 0, -0.18),
    new T.Vector3(0, 0, -0.05),
    new T.Vector3(0, 0, 0.05),
    new T.Vector3(0, 0, 0.18),
  ];
  reticle.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(retCrossPts),
      new T.LineBasicMaterial({ color: 0xc4491b, transparent: true, opacity: 0.7 }),
    ),
  );

  // Trajectory ribbon buffer
  const TRAIL_N = 96;
  const trailPositions = new Float32Array(TRAIL_N * 3);
  const trailGeo = new T.BufferGeometry();
  trailGeo.setAttribute("position", new T.BufferAttribute(trailPositions, 3));
  const trailMat = new T.LineBasicMaterial({
    color: 0xc4491b,
    transparent: true,
    opacity: 0.72,
  });
  const trailLine = new T.Line(trailGeo, trailMat);
  rig.add(trailLine);

  // Kinematics state
  let curTh1 = 0.55;
  let curTh2 = -1.15;
  let targetTh1 = curTh1;
  let targetTh2 = curTh2;
  let pointerActive = false;
  const pointerTarget = new T.Vector2(1.8, 0.8);
  let explodeAmt = 0;
  let trailInit = false;

  const raycaster = new T.Raycaster();
  const groundPlane = new T.Plane(new T.Vector3(0, 1, 0), -rig.position.y);
  const hitPt = new T.Vector3();
  const ndc = new T.Vector2();

  const updatePointerTarget = (clientX: number, clientY: number) => {
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
      const lx = hitPt.x - rig.position.x;
      const lz = hitPt.z - rig.position.z;
      pointerTarget.set(lx, lz);
      pointerActive = true;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    updatePointerTarget(e.clientX, e.clientY);
  };
  const onPointerDown = (e: PointerEvent) => {
    updatePointerTarget(e.clientX, e.clientY);
  };
  const onPointerLeave = () => {
    pointerActive = false;
  };

  host.addEventListener("pointermove", onPointerMove);
  host.addEventListener("pointerdown", onPointerDown);
  host.addEventListener("pointerleave", onPointerLeave);

  // Resize handler
  const fit = () => {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    const aspect = w / h;
    const frustum = w < 520 ? 3.9 : 3.55;
    camera.left = -frustum * aspect;
    camera.right = frustum * aspect;
    camera.top = frustum;
    camera.bottom = -frustum;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  };
  fit();
  host.appendChild(renderer.domElement);

  const ro = new ResizeObserver(fit);
  ro.observe(host);

  // Pause rendering when offscreen, occluded by hover preview, or reduced motion
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true;
  const io = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
    },
    { threshold: 0.02 },
  );
  io.observe(host);

  let raf = 0;
  let lastEmit = 0;
  const startTime = performance.now();

  const renderFrame = (now: number) => {
    const t = (now - startTime) * 0.001;
    const exploded = host.dataset.closed === "true";

    // Smooth explode / assemble stack separation along Y
    const targetExplode = exploded ? 1 : 0;
    explodeAmt += (targetExplode - explodeAmt) * 0.12;
    baseGroup.position.y = -0.15 * explodeAmt;
    link1Metal.position.y = 0.55 * explodeAmt;
    shroudGroup.position.y = 1.25 * explodeAmt;
    link2Body.position.y = 0.18 * explodeAmt;

    // Choose target: user cursor IK vs smooth engineering figure-8 path
    let tx: number;
    let ty: number;
    if (pointerActive) {
      tx = pointerTarget.x;
      ty = pointerTarget.y;
    } else {
      // Smooth Lissajous / figure-8 inside valid reach envelope
      const phase = t * 0.58;
      tx = 1.65 + Math.cos(phase) * 1.15;
      ty = Math.sin(phase * 2) * 1.25;
    }

    const ik = solveIK(tx, ty);
    targetTh1 = ik.th1;
    targetTh2 = ik.th2;

    // Smooth joint tracking (critically damped feel)
    const rate = pointerActive ? 0.14 : 0.085;
    curTh1 += wrapAngleDiff(targetTh1, curTh1) * rate;
    curTh2 += wrapAngleDiff(targetTh2, curTh2) * rate;

    // In Three.js right-handed Y-up, rotating around +Y by -theta maps +X toward +Z
    j1Pivot.rotation.y = -curTh1;
    j2Pivot.rotation.y = -curTh2;

    // Subtle scroll-linked orbital yaw
    const scrollP = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
    rig.rotation.y = -0.25 + scrollP * 0.45;

    // Reticle at clamped target
    reticle.position.x = ik.x;
    reticle.position.z = ik.y;

    // Forward kinematics for actual tip position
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
      // Shift buffer by 1 vertex
      trailPositions.copyWithin(0, 3);
      const last = (TRAIL_N - 1) * 3;
      trailPositions[last] = tipX;
      trailPositions[last + 1] = 0.015;
      trailPositions[last + 2] = tipZ;
    }
    trailGeo.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);

    if (onTelemetry && now - lastEmit > 60) {
      lastEmit = now;
      onTelemetry({
        th1Deg: (curTh1 * 180) / Math.PI,
        th2Deg: (curTh2 * 180) / Math.PI,
        xMm: tipX / MM_TO_UNIT,
        yMm: tipZ / MM_TO_UNIT,
        interactive: pointerActive,
      });
    }
  };

  if (reduced) {
    renderFrame(startTime);
  } else {
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      renderFrame(now);
    };
    raf = requestAnimationFrame(loop);
  }

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    host.removeEventListener("pointermove", onPointerMove);
    host.removeEventListener("pointerdown", onPointerDown);
    host.removeEventListener("pointerleave", onPointerLeave);
    env.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
