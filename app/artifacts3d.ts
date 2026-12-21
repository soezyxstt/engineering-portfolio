import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Materials = {
  alu: T.MeshStandardMaterial;
  steel: T.MeshStandardMaterial;
  carbon: T.MeshStandardMaterial;
  copper: T.MeshStandardMaterial;
};

function extrude(shape: T.Shape, depth: number, bevel = 0.025) {
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

// =========================================================================
// MECHANICAL ENGINEERING (9 unique pieces)
// =========================================================================

// 1. Axial Turbine Impeller / Jet Rotor (hub + 7 twisted blades + copper cone)
function makeTurbine(m: Materials) {
  const g = new T.Group();
  const hub = new T.Mesh(new T.CylinderGeometry(0.18, 0.22, 0.36, 24), m.steel);
  hub.rotation.x = Math.PI / 2;
  g.add(hub);

  const nose = new T.Mesh(new T.ConeGeometry(0.18, 0.24, 24), m.copper);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.28;
  g.add(nose);

  const bladeShape = new T.Shape();
  bladeShape.moveTo(0, -0.055);
  bladeShape.quadraticCurveTo(0.24, -0.09, 0.44, -0.04);
  bladeShape.lineTo(0.46, 0.045);
  bladeShape.quadraticCurveTo(0.22, 0.085, 0, 0.055);
  bladeShape.closePath();
  const bladeGeo = new T.ExtrudeGeometry(bladeShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
  });
  bladeGeo.translate(0.14, 0, -0.016);

  for (let i = 0; i < 7; i++) {
    const holder = new T.Group();
    holder.rotation.z = (i / 7) * Math.PI * 2;
    const b = new T.Mesh(bladeGeo, m.alu);
    b.rotation.x = 0.58; // aerodynamic pitch twist
    holder.add(b);
    g.add(holder);
  }
  const shroud = new T.Mesh(new T.TorusGeometry(0.61, 0.025, 10, 40), m.carbon);
  g.add(shroud);
  return g;
}

// 2. Precision 10-Tooth Spur Gear
function makeSpurGear(m: Materials) {
  const teeth = 10;
  const rOut = 0.56;
  const rRoot = 0.42;
  const shape = new T.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const p = (r: number, a: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
    if (i === 0) shape.moveTo(...p(rRoot, a0));
    else shape.lineTo(...p(rRoot, a0));
    shape.lineTo(...p(rRoot, a0 + step * 0.16));
    shape.lineTo(...p(rOut, a0 + step * 0.3));
    shape.lineTo(...p(rOut, a0 + step * 0.6));
    shape.lineTo(...p(rRoot, a0 + step * 0.74));
  }
  shape.closePath();
  const bore = new T.Path();
  bore.absarc(0, 0, 0.16, 0, Math.PI * 2, true);
  shape.holes.push(bore);
  const g = new T.Group();
  g.add(new T.Mesh(extrude(shape, 0.18, 0.02), m.alu));
  const ring = new T.Mesh(new T.TorusGeometry(0.24, 0.022, 10, 28), m.copper);
  ring.position.z = 0.1;
  g.add(ring);
  return g;
}

// 3. Helical Coil Spring (Mechanical Vibrations / Suspension)
function makeCoilSpring(m: Materials) {
  const pts: T.Vector3[] = [];
  const turns = 4.5;
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const a = u * turns * Math.PI * 2;
    pts.push(new T.Vector3(Math.cos(a) * 0.28, (u - 0.5) * 0.92, Math.sin(a) * 0.28));
  }
  const curve = new T.CatmullRomCurve3(pts);
  const g = new T.Group();
  g.add(new T.Mesh(new T.TubeGeometry(curve, 96, 0.052, 10, false), m.steel));
  return g;
}

// 4. Engine Piston Crown with Compression Rings & Wrist Pin
function makePiston(m: Materials) {
  const g = new T.Group();
  g.add(new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.58, 32), m.alu));
  for (const y of [0.18, 0.09]) {
    const r = new T.Mesh(new T.TorusGeometry(0.365, 0.018, 10, 32), m.copper);
    r.rotation.x = Math.PI / 2;
    r.position.y = y;
    g.add(r);
  }
  const pin = new T.Mesh(new T.CylinderGeometry(0.095, 0.095, 0.78, 20), m.carbon);
  pin.rotation.z = Math.PI / 2;
  pin.position.y = -0.1;
  g.add(pin);
  return g;
}

// 5. Hex Flange Bolt & Copper Washer
function makeHexBolt(m: Materials) {
  const g = new T.Group();
  const head = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.22, 6), m.steel);
  head.position.y = 0.26;
  g.add(head);
  const washer = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.045, 28), m.copper);
  washer.position.y = 0.13;
  g.add(washer);
  const shank = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.65, 20), m.alu);
  shank.position.y = -0.18;
  g.add(shank);
  return g;
}

// 6. Ball Bearing Assembly (Inner Race + Outer Race + 8 Steel Balls)
function makeBallBearing(m: Materials) {
  const g = new T.Group();
  const outerShape = new T.Shape();
  outerShape.absarc(0, 0, 0.52, 0, Math.PI * 2, false);
  const outerHole = new T.Path();
  outerHole.absarc(0, 0, 0.41, 0, Math.PI * 2, true);
  outerShape.holes.push(outerHole);
  g.add(new T.Mesh(extrude(outerShape, 0.2, 0.018), m.steel));

  const innerShape = new T.Shape();
  innerShape.absarc(0, 0, 0.27, 0, Math.PI * 2, false);
  const innerHole = new T.Path();
  innerHole.absarc(0, 0, 0.16, 0, Math.PI * 2, true);
  innerShape.holes.push(innerHole);
  g.add(new T.Mesh(extrude(innerShape, 0.2, 0.018), m.alu));

  const ballGeo = new T.SphereGeometry(0.072, 14, 14);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ball = new T.Mesh(ballGeo, i % 2 === 0 ? m.copper : m.carbon);
    ball.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0);
    g.add(ball);
  }
  return g;
}

// 7. Structural Steel I-Beam Section (Mechanics of Materials / FEA)
function makeIBeam(m: Materials) {
  const s = new T.Shape();
  s.moveTo(-0.36, -0.42);
  s.lineTo(0.36, -0.42);
  s.lineTo(0.36, -0.28);
  s.lineTo(0.08, -0.28);
  s.lineTo(0.08, 0.28);
  s.lineTo(0.36, 0.28);
  s.lineTo(0.36, 0.42);
  s.lineTo(-0.36, 0.42);
  s.lineTo(-0.36, 0.28);
  s.lineTo(-0.08, 0.28);
  s.lineTo(-0.08, -0.28);
  s.lineTo(-0.36, -0.28);
  s.closePath();
  const g = new T.Group();
  g.add(new T.Mesh(extrude(s, 0.65, 0.015), m.alu));
  return g;
}

// 8. Open-End Mechanical Spanner / Wrench
function makeWrench(m: Materials) {
  const s = new T.Shape();
  s.moveTo(-0.46, -0.08);
  s.lineTo(0.18, -0.08);
  s.lineTo(0.34, -0.24);
  s.lineTo(0.54, -0.14);
  s.lineTo(0.36, -0.09);
  s.lineTo(0.36, 0.09);
  s.lineTo(0.54, 0.14);
  s.lineTo(0.34, 0.24);
  s.lineTo(0.18, 0.08);
  s.lineTo(-0.46, 0.08);
  s.absarc(-0.46, 0, 0.14, Math.PI / 2, (3 * Math.PI) / 2, false);
  s.closePath();
  const g = new T.Group();
  g.add(new T.Mesh(extrude(s, 0.1, 0.015), m.steel));
  return g;
}

// 9. Eccentric Cam Lobe Profile (Kinematics & Dynamics)
function makeCamLobe(m: Materials) {
  const s = new T.Shape();
  s.absarc(0, -0.12, 0.34, Math.PI, Math.PI * 2, false);
  s.quadraticCurveTo(0.34, 0.22, 0.16, 0.48);
  s.absarc(0, 0.42, 0.16, 0, Math.PI, false);
  s.quadraticCurveTo(-0.34, 0.22, -0.34, -0.12);
  s.closePath();
  const bore = new T.Path();
  bore.absarc(0, -0.12, 0.12, 0, Math.PI * 2, true);
  s.holes.push(bore);
  const g = new T.Group();
  g.add(new T.Mesh(extrude(s, 0.22, 0.025), m.alu));
  const pin = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.32, 16), m.copper);
  pin.rotation.x = Math.PI / 2;
  pin.position.y = -0.12;
  g.add(pin);
  return g;
}

// =========================================================================
// SOFTWARE ENGINEERING (9 unique pieces)
// =========================================================================

// Sculpted OEM-profile mechanical keycap base helper
function buildKeycapBase(width: number, depth: number, height: number, mat: T.MeshStandardMaterial) {
  // Tapered frustum-like sculpted keycap using 4-sided cylinder rotated 45 deg
  const topW = width * 0.76;
  const topD = depth * 0.76;
  const geo = new T.BoxGeometry(width, height, depth, 1, 1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * (topW / width));
      pos.setZ(i, pos.getZ(i) * (topD / depth));
    }
  }
  geo.computeVertexNormals();
  return new T.Mesh(geo, mat);
}

// 10. SHIFT Mechanical Keyboard Keycap (wide sculpted cap + raised copper ⇧ arrow)
function makeShiftKey(m: Materials) {
  const g = new T.Group();
  g.add(buildKeycapBase(1.18, 0.62, 0.34, m.alu));
  // Raised copper Shift arrow icon ⇧ on top surface
  const arrow = new T.Shape();
  arrow.moveTo(0, 0.16);
  arrow.lineTo(0.16, 0.0);
  arrow.lineTo(0.075, 0.0);
  arrow.lineTo(0.075, -0.14);
  arrow.lineTo(-0.075, -0.14);
  arrow.lineTo(-0.075, 0.0);
  arrow.lineTo(-0.16, 0.0);
  arrow.closePath();
  const icon = new T.Mesh(extrude(arrow, 0.03, 0.006), m.copper);
  icon.rotation.x = -Math.PI / 2;
  icon.position.set(-0.22, 0.185, 0);
  g.add(icon);
  // Subtle key legend bar
  const bar = new T.Mesh(new RoundedBoxGeometry(0.28, 0.03, 0.06, 1, 0.01), m.carbon);
  bar.position.set(0.14, 0.185, 0);
  g.add(bar);
  return g;
}

// 11. TAB Mechanical Keyboard Keycap (sculpted cap + raised copper ⇥ icon)
function makeTabKey(m: Materials) {
  const g = new T.Group();
  g.add(buildKeycapBase(0.96, 0.62, 0.34, m.carbon));
  const shaft = new T.Mesh(new T.BoxGeometry(0.26, 0.03, 0.05), m.copper);
  shaft.position.set(-0.04, 0.185, 0);
  g.add(shaft);
  const tip = new T.Mesh(new T.ConeGeometry(0.07, 0.12, 3), m.copper);
  tip.rotation.z = -Math.PI / 2;
  tip.position.set(0.11, 0.185, 0);
  g.add(tip);
  const stop = new T.Mesh(new T.BoxGeometry(0.045, 0.03, 0.2), m.steel);
  stop.position.set(0.22, 0.185, 0);
  g.add(stop);
  return g;
}

// 12. ESC Copper Artisan Mechanical Keycap with MX Cross Stem underneath
function makeEscKey(m: Materials) {
  const g = new T.Group();
  g.add(buildKeycapBase(0.66, 0.66, 0.36, m.copper));
  const dot = new T.Mesh(new RoundedBoxGeometry(0.22, 0.03, 0.07, 1, 0.01), m.steel);
  dot.position.set(0, 0.195, 0);
  g.add(dot);
  // MX cross stem visible when tumbling in 3D!
  const stem1 = new T.Mesh(new T.BoxGeometry(0.18, 0.16, 0.045), m.carbon);
  const stem2 = new T.Mesh(new T.BoxGeometry(0.045, 0.16, 0.18), m.carbon);
  stem1.position.y = -0.2;
  stem2.position.y = -0.2;
  g.add(stem1, stem2);
  return g;
}

// 13. ESP32 / QFP Microcontroller IC Package with 16 Metallic Pins
function makeMicrochip(m: Materials) {
  const g = new T.Group();
  g.add(new T.Mesh(new RoundedBoxGeometry(0.66, 0.14, 0.66, 2, 0.02), m.carbon));
  const pinDot = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.03, 16), m.copper);
  pinDot.position.set(-0.2, 0.075, -0.2);
  g.add(pinDot);
  const pinGeo = new T.BoxGeometry(0.045, 0.03, 0.16);
  for (let side = 0; side < 4; side++) {
    const row = new T.Group();
    row.rotation.y = (side * Math.PI) / 2;
    for (let k = -1.5; k <= 1.5; k += 1) {
      const pin = new T.Mesh(pinGeo, m.steel);
      pin.position.set(k * 0.14, -0.02, 0.39);
      row.add(pin);
    }
    g.add(row);
  }
  return g;
}

// 14. Code Tag < / > Sculpture
function makeCodeTag(m: Materials) {
  const g = new T.Group();
  const chev = new T.Shape();
  chev.moveTo(-0.12, 0.3);
  chev.lineTo(0.18, 0.04);
  chev.lineTo(0.18, -0.04);
  chev.lineTo(-0.12, -0.3);
  chev.lineTo(-0.2, -0.2);
  chev.lineTo(0.03, 0);
  chev.lineTo(-0.2, 0.2);
  chev.closePath();
  const cGeo = extrude(chev, 0.14, 0.015);

  const right = new T.Mesh(cGeo, m.copper);
  right.position.x = 0.34;
  const left = new T.Mesh(cGeo, m.copper);
  left.rotation.z = Math.PI;
  left.position.x = -0.34;
  const slash = new T.Mesh(new RoundedBoxGeometry(0.09, 0.62, 0.14, 1, 0.015), m.alu);
  slash.rotation.z = -0.28;
  g.add(left, slash, right);
  return g;
}

// 15. Curly Braces { }
function makeCurlyBraces(m: Materials) {
  const g = new T.Group();
  const pts = [
    new T.Vector3(0.14, 0.44, 0),
    new T.Vector3(0.0, 0.36, 0),
    new T.Vector3(0.0, 0.1, 0),
    new T.Vector3(-0.12, 0.0, 0),
    new T.Vector3(0.0, -0.1, 0),
    new T.Vector3(0.0, -0.36, 0),
    new T.Vector3(0.14, -0.44, 0),
  ];
  const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.055, 10, false);
  const left = new T.Mesh(geo, m.steel);
  left.position.x = -0.22;
  const right = new T.Mesh(geo, m.copper);
  right.rotation.z = Math.PI;
  right.position.x = 0.22;
  g.add(left, right);
  return g;
}

// 16. Git Branch / Merge Graph Node
function makeGitBranch(m: Materials) {
  const g = new T.Group();
  const trunk = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.85, 12), m.alu);
  trunk.position.x = -0.18;
  g.add(trunk);

  const curve = new T.CatmullRomCurve3([
    new T.Vector3(-0.18, -0.32, 0),
    new T.Vector3(0.06, -0.14, 0),
    new T.Vector3(0.24, 0.05, 0),
    new T.Vector3(0.24, 0.32, 0),
  ]);
  g.add(new T.Mesh(new T.TubeGeometry(curve, 24, 0.036, 10, false), m.copper));

  const nodeGeo = new T.SphereGeometry(0.11, 16, 16);
  for (const [x, y, mat] of [
    [-0.18, -0.36, m.steel],
    [-0.18, 0.38, m.steel],
    [0.24, 0.32, m.copper],
  ] as const) {
    const n = new T.Mesh(nodeGeo, mat);
    n.position.set(x, y, 0);
    g.add(n);
  }
  return g;
}

// 17. Database Storage Cylinder Stack
function makeDatabase(m: Materials) {
  const g = new T.Group();
  for (const y of [-0.26, 0, 0.26]) {
    const disc = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 0.16, 28), m.alu);
    disc.position.y = y;
    g.add(disc);
  }
  for (const y of [-0.13, 0.13]) {
    const ring = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.06, 28), m.copper);
    ring.position.y = y;
    g.add(ring);
  }
  return g;
}

// 18. Terminal Prompt >_ Window
function makeTerminal(m: Materials) {
  const g = new T.Group();
  g.add(new T.Mesh(new RoundedBoxGeometry(0.84, 0.58, 0.12, 2, 0.03), m.carbon));
  const chev = new T.Shape();
  chev.moveTo(-0.1, 0.14);
  chev.lineTo(0.1, 0.02);
  chev.lineTo(0.1, -0.02);
  chev.lineTo(-0.1, -0.14);
  chev.lineTo(-0.15, -0.09);
  chev.lineTo(0.01, 0);
  chev.lineTo(-0.15, 0.09);
  chev.closePath();
  const prompt = new T.Mesh(extrude(chev, 0.05, 0.008), m.copper);
  prompt.position.set(-0.16, 0, 0.075);
  const cursor = new T.Mesh(new T.BoxGeometry(0.2, 0.045, 0.05), m.steel);
  cursor.position.set(0.14, -0.1, 0.075);
  g.add(prompt, cursor);
  return g;
}

// =========================================================================
// STEM — MATH, PHYSICS & CHEMISTRY (10 unique pieces)
// =========================================================================

// 19. Pi (π) Mathematical Constant
function makePi(m: Materials) {
  const g = new T.Group();
  const topCurve = new T.CatmullRomCurve3([
    new T.Vector3(-0.46, 0.26, 0),
    new T.Vector3(-0.22, 0.36, 0),
    new T.Vector3(0.15, 0.34, 0),
    new T.Vector3(0.46, 0.38, 0),
  ]);
  g.add(new T.Mesh(new T.TubeGeometry(topCurve, 24, 0.065, 10, false), m.copper));

  const leftLeg = new T.CatmullRomCurve3([
    new T.Vector3(-0.16, 0.32, 0),
    new T.Vector3(-0.18, -0.05, 0),
    new T.Vector3(-0.26, -0.38, 0),
  ]);
  g.add(new T.Mesh(new T.TubeGeometry(leftLeg, 20, 0.062, 10, false), m.copper));

  const rightLeg = new T.CatmullRomCurve3([
    new T.Vector3(0.16, 0.32, 0),
    new T.Vector3(0.16, -0.18, 0),
    new T.Vector3(0.24, -0.36, 0),
    new T.Vector3(0.36, -0.3, 0),
  ]);
  g.add(new T.Mesh(new T.TubeGeometry(rightLeg, 24, 0.062, 10, false), m.copper));
  return g;
}

// 20. Sigma (Σ) Summation Symbol
function makeSigma(m: Materials) {
  const s = new T.Shape();
  s.moveTo(0.38, 0.44);
  s.lineTo(-0.36, 0.44);
  s.lineTo(0.06, 0);
  s.lineTo(-0.36, -0.44);
  s.lineTo(0.38, -0.44);
  s.lineTo(0.38, -0.28);
  s.lineTo(-0.08, -0.28);
  s.lineTo(0.22, 0);
  s.lineTo(-0.08, 0.28);
  s.lineTo(0.38, 0.28);
  s.closePath();
  const g = new T.Group();
  g.add(new T.Mesh(extrude(s, 0.18, 0.02), m.alu));
  return g;
}

// 21. Calculus Integral (∫)
function makeIntegral(m: Materials) {
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0.24, 0.44, 0),
    new T.Vector3(0.14, 0.52, 0),
    new T.Vector3(0.04, 0.34, 0),
    new T.Vector3(0, 0, 0),
    new T.Vector3(-0.04, -0.34, 0),
    new T.Vector3(-0.14, -0.52, 0),
    new T.Vector3(-0.24, -0.44, 0),
  ]);
  const g = new T.Group();
  g.add(new T.Mesh(new T.TubeGeometry(curve, 44, 0.06, 10, false), m.copper));
  return g;
}

// 22. Omega (Ω) Physics / Angular Velocity / Ohm Symbol
function makeOmega(m: Materials) {
  const g = new T.Group();
  const arcPts: T.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const a = -0.32 * Math.PI + (i / 36) * (1.64 * Math.PI);
    arcPts.push(new T.Vector3(Math.cos(a) * 0.36, Math.sin(a) * 0.36 + 0.08, 0));
  }
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(arcPts), 40, 0.068, 10, false), m.steel));
  const footL = new T.Mesh(new RoundedBoxGeometry(0.26, 0.12, 0.14, 1, 0.02), m.steel);
  footL.position.set(-0.28, -0.28, 0);
  const footR = new T.Mesh(new RoundedBoxGeometry(0.26, 0.12, 0.14, 1, 0.02), m.steel);
  footR.position.set(0.28, -0.28, 0);
  g.add(footL, footR);
  return g;
}

// 23. Delta (Δ) Differential / Laplacian Hollow Triangle
function makeDelta(m: Materials) {
  const s = new T.Shape();
  s.moveTo(0, 0.48);
  s.lineTo(0.46, -0.36);
  s.lineTo(-0.46, -0.36);
  s.closePath();
  const inner = new T.Path();
  inner.moveTo(0, 0.22);
  inner.lineTo(-0.24, -0.22);
  inner.lineTo(0.24, -0.22);
  inner.closePath();
  s.holes.push(inner);
  const g = new T.Group();
  g.add(new T.Mesh(extrude(s, 0.18, 0.02), m.copper));
  return g;
}

// 24. Benzene Chemical Molecule Ring (C6H6) with Aromatic Copper Ring
function makeBenzene(m: Materials) {
  const g = new T.Group();
  const r = 0.44;
  const atomGeo = new T.SphereGeometry(0.085, 14, 14);
  const bondGeo = new T.CylinderGeometry(0.028, 0.028, r, 10);
  for (let i = 0; i < 6; i++) {
    const a1 = (i / 6) * Math.PI * 2;
    const a2 = ((i + 1) / 6) * Math.PI * 2;
    const x1 = Math.cos(a1) * r;
    const y1 = Math.sin(a1) * r;
    const atom = new T.Mesh(atomGeo, m.carbon);
    atom.position.set(x1, y1, 0);
    g.add(atom);

    const bond = new T.Mesh(bondGeo, m.alu);
    bond.position.set((x1 + Math.cos(a2) * r) / 2, (y1 + Math.sin(a2) * r) / 2, 0);
    bond.rotation.z = (a1 + a2) / 2;
    g.add(bond);
  }
  g.add(new T.Mesh(new T.TorusGeometry(0.24, 0.025, 10, 32), m.copper));
  return g;
}

// 25. H2O Water Molecule (104.5° tetrahedral bond angle)
function makeMoleculeH2O(m: Materials) {
  const g = new T.Group();
  const oxy = new T.Mesh(new T.SphereGeometry(0.22, 20, 20), m.copper);
  oxy.position.y = 0.12;
  g.add(oxy);

  const halfAngle = ((104.5 / 2) * Math.PI) / 180;
  const bondLen = 0.44;
  for (const sign of [-1, 1]) {
    const hx = sign * Math.sin(halfAngle) * bondLen;
    const hy = 0.12 - Math.cos(halfAngle) * bondLen;
    const hydro = new T.Mesh(new T.SphereGeometry(0.13, 16, 16), m.steel);
    hydro.position.set(hx, hy, 0);
    g.add(hydro);

    const bond = new T.Mesh(new T.CylinderGeometry(0.042, 0.042, bondLen, 10), m.alu);
    bond.position.set(hx / 2, (0.12 + hy) / 2, 0);
    bond.rotation.z = sign * halfAngle;
    g.add(bond);
  }
  return g;
}

// 26. Rutherford Atom Model (Copper Nucleus + 3 Intersecting Orbitals + Electrons)
function makeAtom(m: Materials) {
  const g = new T.Group();
  g.add(new T.Mesh(new T.SphereGeometry(0.13, 18, 18), m.copper));
  const ringGeo = new T.TorusGeometry(0.46, 0.018, 10, 48);
  const eGeo = new T.SphereGeometry(0.055, 12, 12);
  for (let i = 0; i < 3; i++) {
    const orbit = new T.Group();
    orbit.rotation.set(Math.PI / 3, (i * Math.PI) / 3, (i * Math.PI) / 4);
    const ring = new T.Mesh(ringGeo, m.alu);
    ring.scale.set(1, 0.52, 1);
    orbit.add(ring);
    const e = new T.Mesh(eGeo, m.carbon);
    e.position.set(0.46, 0, 0);
    orbit.add(e);
    g.add(orbit);
  }
  return g;
}

// 27. DNA Double Helix Segment
function makeHelix(m: Materials) {
  const g = new T.Group();
  const ptsA: T.Vector3[] = [];
  const ptsB: T.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 32;
    const a = u * Math.PI * 2.2;
    const y = (u - 0.5) * 0.96;
    ptsA.push(new T.Vector3(Math.cos(a) * 0.24, y, Math.sin(a) * 0.24));
    ptsB.push(new T.Vector3(Math.cos(a + Math.PI) * 0.24, y, Math.sin(a + Math.PI) * 0.24));
  }
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ptsA), 36, 0.032, 8, false), m.alu));
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ptsB), 36, 0.032, 8, false), m.copper));
  for (let k = 0; k < 5; k++) {
    const u = (k + 0.5) / 5;
    const a = u * Math.PI * 2.2;
    const y = (u - 0.5) * 0.96;
    const rung = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.48, 8), m.steel);
    rung.position.y = y;
    rung.rotation.set(0, -a, Math.PI / 2);
    g.add(rung);
  }
  return g;
}

// 28. Sine Wave Physics Signal with Copper Peak Nodes
function makeSineWave(m: Materials) {
  const g = new T.Group();
  const pts: T.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const u = i / 36;
    const x = (u - 0.5) * 1.05;
    const y = Math.sin(u * Math.PI * 2) * 0.32;
    pts.push(new T.Vector3(x, y, 0));
  }
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.04, 10, false), m.alu));
  const axis = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 1.12, 8), m.carbon);
  axis.rotation.z = Math.PI / 2;
  g.add(axis);
  const peakGeo = new T.SphereGeometry(0.065, 14, 14);
  const p1 = new T.Mesh(peakGeo, m.copper);
  p1.position.set(-0.26, 0.32, 0);
  const p2 = new T.Mesh(peakGeo, m.copper);
  p2.position.set(0.26, -0.32, 0);
  g.add(p1, p2);
  return g;
}

export function createEngineeringArtifacts(m: Materials): T.Group[] {
  // Interleave mechanical, software, and STEM so every spatial cluster has rich diversity
  const builders = [
    makeTurbine,
    makeShiftKey,
    makePi,
    makeSpurGear,
    makeMicrochip,
    makeBenzene,
    makeCoilSpring,
    makeTabKey,
    makeAtom,
    makePiston,
    makeCodeTag,
    makeSigma,
    makeBallBearing,
    makeCurlyBraces,
    makeIntegral,
    makeHexBolt,
    makeGitBranch,
    makeMoleculeH2O,
    makeIBeam,
    makeEscKey,
    makeOmega,
    makeWrench,
    makeDatabase,
    makeHelix,
    makeCamLobe,
    makeTerminal,
    makeDelta,
    makeSineWave,
  ];
  return builders.map((build) => build(m));
}
