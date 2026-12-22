import * as T from "three";
import type { Beads } from "./beads";
import { alu, Assembly, box, carbon, clamp, clamp01, copper, damp, iron, mesh, mix, rand, ring, rod, smooth, steel, TAU } from "./kit";
import type { Frame, Station } from "./station";

// ------------------------------------------------------------------ rocket
// A booster that lands on its engines and takes off again. It really flies: thrust along its
// own axis, gravity, and a controller that brakes along v = sqrt(2 a h) and leans the booster
// to get above the pad. A push with the pointer is a gust of wind it has to correct.
const METER = 7.6; // one unit in the scene is this many metres
const G = 9.81 / METER;
const PAD = 0.08;
const BODY = 0.36;
const COM = 1.95; // centre of mass above the feet
const NOZZLE = 0.4;
const TALL = 5.45;
const LEG = { long: 1.22, y: 0.7 };
const BRAKE = 0.85 * G;
const CEILING = 10.5;

/** The flame right under the engines: white hot, with the shock diamonds of a real jet. */
const flameMaterial = () =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, power: { value: 0 } },
    vertexShader: `uniform float time,power;varying float t;varying vec3 n,e;
void main(){t=-position.y;float d=1.+.16*cos(t*30.-time*3.)*(1.-t);
vec3 p=vec3(position.x,position.y,position.z);p.xz*=mix(.2,.02,pow(t,1.3))*d*(1.+.05*sin(time*61.+t*9.));
vec4 v=modelViewMatrix*vec4(p,1.);n=normalize(normalMatrix*vec3(position.x,0.,position.z));e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float time,power;varying float t;varying vec3 n,e;
void main(){float core=pow(abs(dot(n,e)),1.4);float d=.5+.5*cos(t*30.-time*3.);
vec3 c=mix(vec3(1.,.93,.8),vec3(.94,.33,.07),clamp(t*1.7-d*.35*(1.-t)+(1.-core)*.6,0.,1.));
gl_FragColor=vec4(c,power*core*pow(1.-t,.8));
#include <colorspace_fragment>
}`,
  });

export class Rocket implements Station {
  readonly own = true;
  readonly rises = true;
  readonly group: T.Group;
  readonly w = 2.6;
  readonly h = 3.2;
  readonly center = new T.Vector3(0.1, 2.9, 0);
  readonly pitch = 0.09;
  readonly yaw = -0.4;
  readonly hull = ([[-2.2, 0, 1], [2.3, 0, 1], [-0.7, 5.75, 0], [0.7, 5.75, 0], [2.7, 0.4, 0]] as const).map((p) => new T.Vector3(...p));
  readonly pins = [new T.Vector3(), new T.Vector3()];
  private readonly kit = new Assembly();
  private readonly ship = new Assembly();
  private readonly bells = new T.Group();
  private readonly flame = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 28, 26, true).translate(0, -0.5, 0), flameMaterial());
  private readonly legs: { arm: T.Group; strut: T.Mesh }[] = [];

  private mode: "down" | "rest" | "up" = "down";
  private time = 0;
  private hop = 0;
  private readonly at = new T.Vector3();
  private readonly v = new T.Vector3();
  /** Lean towards x and z, as a slope, and how fast it changes */
  private readonly lean = new T.Vector2();
  private readonly rate = new T.Vector2();
  private readonly gimbal = new T.Vector2();
  private thrust = 0;
  private open = 0;
  private bounce = 0;
  /** How far the numbers stand from the middle of the booster */
  private aside = 0.95;
  private touched?: T.Vector3;

  // Exhaust: place, speed, age and life of every grain
  private m = 0;
  private g = new Float32Array(0);
  private head = 0;
  private rest = 0;
  private readonly nozzle = new T.Vector3();
  private readonly jet = new T.Vector3(0, -1, 0);

  constructor() {
    this.group = this.kit.group;
    const ground = new T.MeshStandardMaterial({ color: 0xcfccc2, roughness: 0.9, metalness: 0 });
    this.kit.add(rod(2.1, PAD, ground, [0, PAD / 2, 0], undefined, 96), [0, -0.3, 0]);
    this.kit.add(ring(1.72, 0.022, copper, [0, PAD, 0]), [0, 0.5, 0], 0.1);
    this.kit.add(ring(0.8, 0.016, iron, [0, PAD, 0]), [0, 0.7, 0], 0.2);
    for (let k = 0; k < 4; k++) {
      const a = (k * TAU) / 4;
      this.kit.add(box(0.5, 0.02, 0.05, iron, [Math.cos(a) * 1.32, PAD, Math.sin(a) * 1.32], [0, -a, 0]), [0, 0.5, 0], 0.2);
    }
    this.build();
    this.group.add(this.ship.group);
    this.reset(7);
  }

  private build() {
    const { ship } = this;
    const tube = (r0: number, r1: number, y0: number, y1: number, mat: T.Material) => mesh(new T.CylinderGeometry(r1, r0, y1 - y0, 64), mat, [0, (y0 + y1) / 2, 0]);
    // Engines: one in the middle, eight around it
    const pts = Array.from({ length: 12 }, (_, k) => new T.Vector2(0.03 + 0.058 * Math.sqrt(k / 11), 0.2 - (k / 11) * 0.2));
    const bell = new T.InstancedMesh(new T.LatheGeometry(pts, 24), new T.MeshStandardMaterial({ color: 0x9b8f86, roughness: 0.32, metalness: 0.85, side: T.DoubleSide }), 9);
    const m = new T.Matrix4();
    for (let k = 0; k < 9; k++) bell.setMatrixAt(k, m.makeTranslation(k ? Math.cos((k * TAU) / 8) * 0.235 : 0, 0, k ? Math.sin((k * TAU) / 8) * 0.235 : 0));
    bell.castShadow = true;
    this.bells.add(bell);
    this.bells.position.y = NOZZLE;
    this.flame.renderOrder = 4;
    this.flame.frustumCulled = false;
    this.bells.add(this.flame);
    ship.add(this.bells, [0, -0.7, 0], 0.1);
    ship.add(tube(BODY * 0.98, BODY, 0.58, 0.86, carbon), [0, -0.35, 0], 0.15);
    // Tanks, with the seams of the welded rings
    const tank = (y0: number, y1: number, from: number, at: number) => {
      const g = new T.Group();
      g.add(tube(BODY, BODY, y0, y1, steel));
      const n = Math.round((y1 - y0) / 0.32);
      const seam = new T.InstancedMesh(new T.TorusGeometry(BODY + 0.001, 0.0045, 6, 64).rotateX(Math.PI / 2), alu, n);
      for (let k = 0; k < n; k++) seam.setMatrixAt(k, m.makeTranslation(0, mix(y0, y1, (k + 0.5) / n), 0));
      g.add(seam);
      ship.add(g, [0, from, 0], at);
    };
    tank(0.86, 2.7, 0, 0.2);
    ship.add(tube(BODY + 0.006, BODY + 0.006, 2.7, 2.77, copper), [0, 0.4, 0], 0.3);
    tank(2.77, 4.25, 0.7, 0.35);
    ship.add(box(0.07, 3.25, 0.06, alu, [BODY * 0.72, 2.45, BODY * 0.72], [0, -Math.PI / 4, 0]), [0.6, 0, 0.6], 0.5);
    ship.add(tube(BODY + 0.004, BODY + 0.004, 4.25, 5.2, carbon), [0, 1.3, 0], 0.5);
    ship.add(ring(BODY, 0.018, copper, [0, 5.2, 0]), [0, 1.6, 0], 0.6);
    ship.add(tube(BODY * 0.9, BODY * 0.62, 5.2, TALL, iron), [0, 1.6, 0], 0.6);
    // Grid fins
    const fin = new T.Shape().moveTo(0, -0.2).lineTo(0.42, -0.17).lineTo(0.42, 0.17).lineTo(0, 0.2);
    for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) {
      const [a, b] = [0.03 + x * 0.096, -0.15 + y * 0.103];
      fin.holes.push(new T.Path().moveTo(a, b).lineTo(a, b + 0.085).lineTo(a + 0.08, b + 0.085).lineTo(a + 0.08, b));
    }
    const finGeo = new T.ExtrudeGeometry(fin, { depth: 0.05, bevelEnabled: false }).rotateX(Math.PI / 2);
    for (let k = 0; k < 4; k++) {
      const f = new T.Group();
      f.add(mesh(finGeo, iron, [BODY + 0.02, 4.62, 0]));
      f.rotation.y = (k * TAU) / 4;
      ship.add(f, [Math.cos(f.rotation.y) * 0.9, 0.8, -Math.sin(f.rotation.y) * 0.9], 0.7);
    }
    // Legs fold against the tank
    for (let k = 0; k < 4; k++) {
      const side = new T.Group();
      side.rotation.y = Math.PI / 4 + (k * TAU) / 4;
      const arm = new T.Group();
      arm.position.set(BODY * 0.95, LEG.y, 0);
      arm.add(box(LEG.long, 0.06, 0.17, carbon, [LEG.long / 2, 0.02, 0]), rod(0.11, 0.045, copper, [LEG.long, 0.0, 0]));
      const strut = rod(0.028, 1, steel);
      side.add(arm, strut);
      this.legs.push({ arm, strut });
      ship.add(side, [Math.cos(side.rotation.y) * 0.8, -0.3, -Math.sin(side.rotation.y) * 0.8], 0.4);
    }
  }

  fit(aspect: number) {
    this.aside = aspect < 1 ? 1.3 : 0.95;
  }
  private reset(high: number) {
    const e = this.hop++ % 2 ? -1 : 1;
    this.mode = "down";
    this.at.set(e * 1.15, PAD + high, -0.5);
    this.v.set(-e * 0.25, -Math.sqrt(2 * BRAKE * high), 0.1);
    this.lean.set(-e * 0.06, 0);
    this.rate.set(0, 0);
    this.open = 0;
    this.time = 0;
  }

  private step(dt: number) {
    const { at, v, lean, rate, gimbal } = this;
    const h = at.y - PAD;
    this.time += dt;
    let a = 0;
    const want = { x: 0, z: 0 };
    if (this.mode === "down") {
      a = clamp(G + BRAKE + 2.6 * (-Math.sqrt(2 * BRAKE * Math.max(0, h)) - 0.03 - v.y), 0.3 * G, 2.6 * G);
      // Lean towards the pad, and stand up straight for the touchdown
      const calm = smooth(h / 1.1) / Math.max(a, 0.6 * G);
      want.x = clamp(-1.15 * at.x - 1.95 * v.x, -0.32 * G, 0.32 * G) * calm;
      want.z = clamp(-1.15 * at.z - 1.95 * v.z, -0.32 * G, 0.32 * G) * calm;
    } else if (this.mode === "up") {
      a = (0.35 + 1.25 * smooth(this.time / 1.5)) * G;
      const calm = smooth(h / 1.5) / a;
      want.x = clamp(-0.8 * at.x - 1.4 * v.x, -0.2 * G, 0.2 * G) * calm;
      want.z = clamp(-0.8 * at.z - 1.4 * v.z, -0.2 * G, 0.2 * G) * calm;
    }
    const flying = this.mode !== "rest" && (h > 0 || a > G);
    for (const [k, target] of [["x", want.x], ["y", want.z]] as const) {
      const push = clamp(17 * (target - lean[k]) - 6.8 * rate[k], -2.4, 2.4);
      rate[k] += push * dt;
      lean[k] = clamp(lean[k] + rate[k] * dt, -0.5, 0.5);
      gimbal[k] = this.mode === "rest" ? 0 : -0.085 * push;
    }
    if (flying) {
      v.x += a * lean.x * dt;
      v.z += a * lean.y * dt;
      v.y += (a - G) * dt;
      at.addScaledVector(v, dt);
    }
    if (at.y <= PAD && (this.mode === "down" || v.y < 0)) {
      if (this.mode === "down") {
        this.mode = "rest";
        this.time = 0;
        this.bounce = 1;
      }
      at.y = PAD;
      v.set(0, 0, 0);
    }
    if (this.mode === "rest" && this.time > 3.6) {
      this.mode = "up";
      this.time = 0;
    }
    if (this.mode === "up" && h > CEILING) this.reset(CEILING);
    this.thrust += ((this.mode === "rest" ? 0 : a / (1.85 * G)) - this.thrust) * damp(14, dt);
    const out = this.mode === "down" ? h < 3.3 : this.mode === "rest" || h < 1.2;
    this.open += ((out ? 1 : 0) - this.open) * damp(out ? 3.2 : 2, dt);
    this.bounce *= Math.exp(-3.4 * dt);
  }

  tick(f: Frame) {
    this.kit.pose(f.p);
    this.ship.pose(f.p);
    if (f.reduced) {
      this.mode = "rest";
      this.at.set(0, PAD, 0);
      this.v.set(0, 0, 0);
      this.lean.set(0, 0);
      this.open = 1;
      this.thrust = 0;
    } else {
      // It comes down when somebody arrives
      if (f.p < 0.35) this.reset(7);
      if (f.ray && f.moved) this.gust(f.ray);
      else if (!f.ray) this.touched = undefined;
      const n = Math.max(1, Math.ceil(f.dt / 0.017));
      for (let k = 0; k < n; k++) this.step(f.dt / n);
    }
    const { group } = this.ship;
    const { lean, gimbal, at } = this;
    const up = new T.Vector3(lean.x, 1, lean.y).normalize();
    group.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up);
    group.position.set(at.x, at.y + COM - Math.sin(this.bounce * 9) * this.bounce * 0.035, at.z).addScaledVector(up, -COM);
    this.bells.rotation.set(gimbal.y, 0, -gimbal.x);
    this.nozzle.copy(up).multiplyScalar(NOZZLE).add(group.position);
    this.jet.set(-lean.x - gimbal.x, -1, -lean.y - gimbal.y).normalize();
    const low = mix(1.52, -Math.asin((LEG.y - 0.01) / LEG.long), smooth(this.open));
    for (const { arm, strut } of this.legs) {
      arm.rotation.z = low;
      const [x, y] = [BODY * 0.95 + Math.cos(low) * LEG.long * 0.62, LEG.y + Math.sin(low) * LEG.long * 0.62];
      const [dx, dy] = [x - BODY * 0.95, y - 1.75];
      strut.position.set((x + BODY * 0.95) / 2, (y + 1.75) / 2, 0);
      strut.scale.y = Math.max(0.01, Math.hypot(dx, dy));
      strut.rotation.z = Math.atan2(-dx, dy);
    }
    const { uniforms } = this.flame.material as T.ShaderMaterial;
    uniforms.time.value = f.t;
    uniforms.power.value = clamp01(this.thrust * 1.5) * f.p;
    this.flame.visible = this.thrust > 0.02;
    this.flame.scale.set(1.25, Math.min(0.5 + this.thrust * 1.9, Math.max(0.1, (this.nozzle.y - 0.02) * 1.15)), 1.25);
    if (!f.reduced && this.m) {
      this.emit(f.dt);
      this.blow(f.dt);
    }
    this.pins[0].set(at.x + lean.x * 3.9 + this.aside, at.y + 3.32, at.z);
    this.pins[1].set(at.x + lean.x * 3.9 + this.aside, at.y + 3.02, at.z);
  }

  private near(ray: T.Ray) {
    const p = new T.Vector3();
    const d = ray.distanceSqToSegment(this.at, new T.Vector3(this.at.x + this.lean.x * TALL, this.at.y + TALL, this.at.z), p);
    return d < 0.5 ? p : undefined;
  }
  private gust(ray: T.Ray) {
    const p = this.near(ray);
    if (p && this.touched && this.mode !== "rest") {
      this.v.x = clamp(this.v.x + clamp((p.x - this.touched.x) * 0.9, -0.3, 0.3), -1.5, 1.5);
      this.rate.x = clamp(this.rate.x + clamp((p.x - this.touched.x) * 0.8, -0.3, 0.3), -1, 1);
    }
    this.touched = p;
  }
  /** A click sends it up again */
  press(ray: T.Ray) {
    if (!this.near(ray)) return false;
    if (this.mode === "rest") this.time = 99;
    return true;
  }
  note() {
    if (this.at.y > 4) return { labels: ["", ""] };
    return { labels: [`h ${Math.round((this.at.y - PAD) * METER)} m`, `v ${(Math.abs(this.v.y) * METER).toFixed(1)} m/s`] };
  }

  // Eight numbers per grain: x y z, speed, age, and life. Life is negative once it is dust.
  private emit(dt: number) {
    const { g, m, nozzle, jet, v } = this;
    this.rest += (m / 2.5) * Math.min(1, this.thrust * 1.4) * dt;
    for (; this.rest >= 1; this.rest--) {
      const o = (this.head++ % m) * 8;
      const e = Math.random() * dt;
      const speed = 10.5 + Math.random() * 3;
      const a = Math.random() * TAU;
      const r = Math.sqrt(Math.random()) * 0.24;
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      g[o] = nozzle.x + cx * r + jet.x * speed * e;
      g[o + 1] = nozzle.y + jet.y * speed * e;
      g[o + 2] = nozzle.z + cz * r + jet.z * speed * e;
      g[o + 3] = jet.x * speed + cx * 0.55 + v.x;
      g[o + 4] = jet.y * speed + v.y;
      g[o + 5] = jet.z * speed + cz * 0.55 + v.z;
      g[o + 6] = e;
      g[o + 7] = 1.7 + Math.random() * 1.3;
    }
  }
  private blow(dt: number) {
    const { g, m, nozzle } = this;
    const [jet, dust, rise] = [Math.exp(-0.9 * dt), Math.exp(-1.55 * dt), Math.exp(-1.1 * dt)];
    for (let o = 0; o < m * 8; o += 8) {
      const life = Math.abs(g[o + 7]);
      if (g[o + 6] >= life) continue;
      g[o + 6] += dt;
      if (g[o + 7] > 0) {
        g[o + 3] *= jet;
        g[o + 4] *= jet;
        g[o + 5] *= jet;
      } else {
        // Dust slows down, rolls and climbs
        const c = Math.sin(g[o] * 2.1 + g[o + 2] * 1.7 + o) * 0.5 * dt;
        g[o + 3] = g[o + 3] * dust - g[o + 5] * c;
        g[o + 5] = g[o + 5] * dust + g[o + 3] * c;
        g[o + 4] = g[o + 4] * rise + 0.34 * dt;
      }
      g[o] += g[o + 3] * dt;
      g[o + 1] += g[o + 4] * dt;
      g[o + 2] += g[o + 5] * dt;
      const [dx, dz] = [g[o] - nozzle.x, g[o + 2] - nozzle.z];
      const low = Math.hypot(g[o], g[o + 2]) < 2.1 ? PAD + 0.05 : 0.05;
      if (g[o + 1] < low && g[o + 4] < 0) {
        // The jet hits the ground and turns outwards
        const down = -g[o + 4];
        const a = Math.atan2(dz, dx) + (Math.random() - 0.5) * 1.1;
        const out = down * (0.25 + Math.random() * 0.42);
        g[o + 1] = low;
        g[o + 3] = Math.cos(a) * out;
        g[o + 5] = Math.sin(a) * out;
        g[o + 4] = Math.random() * 0.1 + down * 0.02;
        if (g[o + 7] > 0) {
          g[o + 6] = 0;
          g[o + 7] = -(1.1 + Math.random() * 1.7);
        }
      }
    }
  }

  beads(b: Beads, f: Frame) {
    // A few people at a safe distance, to see how large it is
    const crew = 7;
    for (let k = 0; k < crew; k++) {
      const [x, z] = [2.55 + (k % 4) * 0.13 + rand(k, 1) * 0.06, -0.2 + rand(k, 2) * 0.7];
      b.put(k * 2, x, 0.075, z, 0.062, 0.14, 0.05, k % 3 ? -0.9 : 1, 0.7);
      b.ball(k * 2 + 1, x, 0.185, z, 0.052, k % 3 ? -0.5 : 1);
    }
    const first = crew * 2;
    if (!this.m) {
      this.m = b.n - first;
      this.g = new Float32Array(this.m * 8);
    }
    const { g, m } = this;
    for (let k = 0; k < m; k++) {
      const o = k * 8;
      const life = Math.abs(g[o + 7]);
      const age = g[o + 6];
      if (f.reduced || age >= life) {
        b.put(first + k, this.nozzle.x, Math.max(0.05, this.nozzle.y), this.nozzle.z, 0, 0, 0, 0, 1);
        continue;
      }
      const end = smooth((life - age) * 2.2);
      if (g[o + 7] > 0) {
        const hot = 1 - age / 0.34;
        b.ball(first + k, g[o], g[o + 1], g[o + 2], (0.032 + Math.min(1, age * 2) * 0.05) * end, hot > 0 ? 1 + hot * 0.15 : Math.max(0, 1 - (age - 0.34) * 2.2));
      } else {
        b.ball(first + k, g[o], g[o + 1], g[o + 2], (0.045 + Math.min(1, age * 0.9) * (0.02 + rand(k, 3) ** 2 * 0.085)) * end, Math.max(-0.06, 0.55 - age * 2.4));
      }
    }
  }
}
