import * as C from "cannon-es";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Writer } from "./arm";
import type { Beads } from "./beads";
import { alu, box, clamp, clamp01, copper, iron, mix, rand, rod, smooth, steel } from "./kit";
import glyphs from "./glyphs.json";
import type { Frame, Station } from "./station";

// Manrope as solid letters. They are rigid bodies: push one and it falls, and after a while
// every letter goes back to its place.

const GLYPHS = glyphs as unknown as Record<string, [advance: number, path: string]>;
const DEPTH = 0.2;
type Glyph = { geo: T.ExtrudeGeometry; w: number; h: number; cx: number; cy: number };
const cut = new Map<string, Glyph>();
function glyph(ch: string): Glyph {
  const had = cut.get(ch);
  if (had) return had;
  const path = new T.ShapePath();
  const c = GLYPHS[ch][1].split(" ");
  const n = () => Number(c[k++]);
  let k = 0;
  while (k < c.length) {
    const op = c[k++];
    if (op === "M") path.moveTo(n(), n());
    else if (op === "L") path.lineTo(n(), n());
    else if (op === "Q") path.quadraticCurveTo(n(), n(), n(), n());
    else if (op === "C") path.bezierCurveTo(n(), n(), n(), n(), n(), n());
  }
  const geo = new T.ExtrudeGeometry(path.toShapes(false), {
    depth: DEPTH, curveSegments: 7, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2,
  });
  geo.computeBoundingBox();
  const b = geo.boundingBox!;
  // Letters stand on their baseline. What hangs below it does not count for balance.
  const low = Math.max(0, b.min.y);
  const g = { geo, w: b.max.x - b.min.x, h: b.max.y - low, cx: (b.max.x + b.min.x) / 2, cy: (b.max.y + low) / 2 };
  geo.translate(-g.cx, -g.cy, -DEPTH / 2);
  cut.set(ch, g);
  return g;
}

const face = new T.MeshStandardMaterial({ color: 0x23241f, roughness: 0.5, metalness: 0.15 });
export const white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.05 });
export const cream = new T.MeshStandardMaterial({ color: 0xdc8560, roughness: 0.5, metalness: 0.2 });

// Faces and sides have their own colour, but a whole word is one piece and one draw call
const painted = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.06 });
/** A word for a sign. It begins at x = 0 and stands on y = 0. */
export function plaque(text: string, size: number, dark = false) {
  const [front, side] = (dark ? [0x23241f, 0x6d3520] : [0xffffff, 0xdc8560]).map((c) => new T.Color(c));
  let x = 0;
  const parts: T.BufferGeometry[] = [];
  for (const ch of text) {
    if (ch !== " " && GLYPHS[ch]) {
      const g = glyph(ch);
      const geo = g.geo.clone().translate(x + g.cx, g.cy, 0);
      const n = geo.attributes.normal;
      const c = new Float32Array(n.count * 3);
      for (let i = 0; i < n.count; i++) (Math.abs(n.getZ(i)) > 0.7 ? front : side).toArray(c, i * 3);
      geo.setAttribute("color", new T.BufferAttribute(c, 3));
      geo.deleteAttribute("uv");
      parts.push(geo);
    }
    x += ch === " " ? 0.32 : (GLYPHS[ch]?.[0] ?? 0.5) - 0.012;
  }
  const mesh = new T.Mesh(mergeGeometries(parts)!.scale(size, size, size), painted);
  mesh.castShadow = mesh.receiveShadow = true;
  parts.forEach((g) => g.dispose());
  return { mesh, wide: x * size };
}

export type Row = { text: string; size: number; y: number; z: number; /** letters that are copper */ hot?: string };
type Letter = { mesh: T.Mesh; body: C.Body; home: C.Vec3 };

export class Words {
  readonly group = new T.Group();
  readonly width: number;
  private readonly letters: Letter[] = [];
  private readonly world = new C.World({ gravity: new C.Vec3(0, -13, 0), allowSleep: true });
  private readonly ray = new T.Raycaster();
  private readonly last = new T.Vector3();
  private quiet = 1e9;
  private back = 1;
  private readonly from: { p: C.Vec3; q: C.Quaternion }[] = [];

  constructor(rows: readonly Row[], light = false) {
    this.world.defaultContactMaterial.friction = 0.5;
    this.world.defaultContactMaterial.restitution = 0.12;
    const ground = new C.Body({ type: C.Body.STATIC, shape: new C.Plane() });
    ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(ground);
    let widest = 0;
    for (const { text, size, y, z, hot = "" } of rows) {
      const gap = -0.012;
      const long = [...text].reduce((s, ch) => s + (ch === " " ? 0.32 : GLYPHS[ch][0] + gap), 0) * size;
      widest = Math.max(widest, long);
      let x = -long / 2;
      for (const ch of text) {
        if (ch === " ") {
          x += 0.32 * size;
          continue;
        }
        const g = glyph(ch);
        const mat = hot.includes(ch) ? copper : light ? white : face;
        const mesh = new T.Mesh(g.geo, [mat, hot.includes(ch) ? copper : light ? cream : alu]);
        mesh.scale.setScalar(size);
        mesh.castShadow = mesh.receiveShadow = true;
        const home = new C.Vec3(x + g.cx * size, y + g.cy * size, z);
        const body = new C.Body({
          mass: 1,
          position: home.clone(),
          shape: new C.Box(new C.Vec3((g.w * size) / 2, (g.h * size) / 2, (DEPTH * size) / 2)),
          allowSleep: true,
          sleepSpeedLimit: 0.12,
          sleepTimeLimit: 0.6,
          linearDamping: 0.06,
          angularDamping: 0.12,
        });
        body.sleep();
        this.world.addBody(body);
        this.group.add(mesh);
        this.letters.push({ mesh, body, home });
        this.from.push({ p: home.clone(), q: new C.Quaternion() });
        x += (GLYPHS[ch][0] + gap) * size;
      }
      if (y > 0) {
        // The beam the line stands on. It is thinner than the letters, so tails hang in front of it.
        const t = 0.05 * size;
        const d = DEPTH * size * 0.5;
        this.group.add(box(long + 0.3, t, d, light ? cream : steel, [0, y - t / 2, z]));
        const beam = new C.Body({ type: C.Body.STATIC, position: new C.Vec3(0, y - t / 2, z) });
        beam.addShape(new C.Box(new C.Vec3(long / 2 + 0.15, t / 2, d / 2)));
        this.world.addBody(beam);
        const low = Math.min(...rows.map((r) => r.y));
        if (y === low) {
          const top = Math.max(...rows.map((r) => r.y));
          for (const s of [-1, 1]) this.group.add(rod(0.035, top, light ? cream : iron, [(s * widest) / 2 + s * 0.05, top / 2, z - d * 0.4]));
        }
      }
    }
    this.width = widest;
    this.draw();
  }

  /** Push the letter the pointer passes over. */
  touch(ray: T.Ray, press: boolean) {
    this.ray.ray.copy(ray);
    const hit = this.ray.intersectObjects(this.letters.map((l) => l.mesh), false)[0];
    if (!hit) {
      this.last.set(0, 0, 0);
      return false;
    }
    const l = this.letters.find((v) => v.mesh === hit.object)!;
    const side = this.last.lengthSq() ? clamp((hit.point.x - this.last.x) * 9, -1.4, 1.4) : 0;
    this.last.copy(hit.point);
    const k = press ? 5 : 1.5;
    l.body.wakeUp();
    l.body.applyImpulse(
      new C.Vec3(side * (press ? 1.6 : 1), press ? 1.2 : 0.25, ray.direction.z < 0 ? -k : k),
      new C.Vec3(hit.point.x - l.body.position.x, hit.point.y - l.body.position.y, hit.point.z - l.body.position.z),
    );
    this.quiet = 0;
    this.back = 0;
    return true;
  }

  tick(dt: number) {
    if (this.back >= 1) return;
    this.quiet += dt;
    if (this.quiet < 4.6) {
      this.world.step(1 / 60, dt, 3);
      this.letters.forEach((l, k) => {
        this.from[k].p.copy(l.body.position);
        this.from[k].q.copy(l.body.quaternion);
      });
    } else {
      this.back = Math.min(1, this.back + dt / 1.3);
      const u = smooth(this.back);
      const arc = Math.sin(u * Math.PI) * 0.5;
      this.letters.forEach((l, k) => {
        this.from[k].p.lerp(l.home, u, l.body.position);
        l.body.position.y += arc * clamp01(this.from[k].p.distanceTo(l.home));
        this.from[k].q.slerp(new C.Quaternion(), u, l.body.quaternion);
        l.body.velocity.setZero();
        l.body.angularVelocity.setZero();
        if (this.back === 1) l.body.sleep();
      });
    }
    this.draw();
  }
  private draw() {
    for (const { mesh, body } of this.letters) {
      mesh.position.set(body.position.x, body.position.y, body.position.z);
      mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
    }
  }
  /** Letters rise one after another. */
  pose(p: number) {
    if (this.back < 1) return;
    this.letters.forEach(({ mesh, home }, k) => {
      const u = smooth(p * 1.7 - (k / this.letters.length) * 0.7);
      mesh.visible = u > 0.002;
      mesh.position.y = home.y - (1 - u) * 1.6;
      mesh.scale.y = mesh.scale.x * Math.max(0.001, u);
    });
  }
}

// ------------------------------------------------------------------ the entrance
// The arm writes his first name on the plate; the full name stands behind it.
export class Hero extends Writer {
  hull: T.Vector3[] = [];
  private words?: Words;
  private narrow?: boolean;
  fit(aspect: number) {
    const narrow = aspect < 1;
    if (narrow === this.narrow) return;
    this.narrow = narrow;
    if (this.words) this.group.remove(this.words.group);
    this.words = new Words(
      narrow
        ? [
            { text: "Adi", size: 1.42, y: 3.5, z: -3.7 },
            { text: "Haditya", size: 1.42, y: 2.02, z: -3.7 },
            { text: "Nursyam", size: 1.42, y: 0.54, z: -3.7 },
          ]
        : [{ text: "Adi Haditya Nursyam", size: 1.34, y: 0.6, z: -3.4 }],
    );
    this.group.add(this.words.group);
    this.w = narrow ? 3.55 : 6.5;
    this.h = narrow ? 4.4 : 3.7;
    this.center.set(0, narrow ? 1.1 : 0.42, narrow ? -0.5 : -0.35);
    this.pitch = narrow ? 0.56 : 0.5;
    this.yaw = narrow ? -0.24 : -0.05;
    // The whole name, and the plate the arm writes on
    const half = this.words.width / 2 + 0.1;
    const z = narrow ? -3.7 : -3.4;
    this.hull = [];
    for (const x of [-half, half]) for (const y of [0, narrow ? 4.6 : 1.65]) this.hull.push(new T.Vector3(x, y, z));
    const r = narrow ? 2.85 : 2.6;
    for (let k = 0; k < 12; k++) this.hull.push(new T.Vector3(Math.cos((k / 6) * Math.PI) * r, 0, Math.sin((k / 6) * Math.PI) * r));
  }
  tick(f: Frame) {
    super.tick(f);
    if (f.ray && f.moved && !f.down) this.words?.touch(f.ray, false);
    this.words?.tick(f.dt);
    this.words?.pose(f.p);
  }
  press(ray: T.Ray) {
    return this.words?.touch(ray, true) ?? false;
  }
}

// ------------------------------------------------------------------ 100+
// A lecture hall. What the teacher sends out travels to every seat, row by row, and lights up
// where it lands. Now and then somebody raises a hand.
const SEATS = [9, 11, 12, 14, 15, 17, 18, 20];
const TIER = { first: 2.15, deep: 0.44, high: 0.095, spread: 1.62 };
const stone = new T.MeshStandardMaterial({ color: 0xd9d6cc, roughness: 0.85, metalness: 0 });
export class Count implements Station {
  readonly group = new T.Group();
  readonly w = 3.7;
  readonly h = 2.2;
  readonly center = new T.Vector3(0, 0.95, 0.9);
  readonly pitch = 0.5;
  readonly yaw = -0.36;
  readonly pins = [new T.Vector3(0, 2.72, -1.3)];
  readonly hull: readonly T.Vector3[] = [
    [-2.95, 2.55, -1.3], [2.95, 2.55, -1.3], [-3.1, 0, -1.3], [3.1, 0, -1.3], [-3.95, 0.8, 2.9], [3.95, 0.8, 2.9], [-2.4, 0.9, 4.1], [2.4, 0.9, 4.1], [0, 0.9, 4.6],
  ].map((p) => new T.Vector3(...p));
  private readonly words = new Words([{ text: "100+", size: 2.35, y: 0.5, z: -1.3, hot: "+" }]);
  private readonly tiers: T.Mesh[] = [];
  private readonly seats: { x: number; y: number; z: number; a: number; row: number }[] = [];
  constructor() {
    this.group.add(this.words.group);
    SEATS.forEach((n, row) => {
      const r = TIER.first + row * TIER.deep;
      const high = 0.05 + row * TIER.high;
      const half = TIER.spread / 2 + 0.06;
      const q = new T.Shape();
      q.absarc(0, 0, r + TIER.deep * 0.62, Math.PI / 2 - half, Math.PI / 2 + half, false);
      q.absarc(0, 0, r - TIER.deep * 0.38, Math.PI / 2 + half, Math.PI / 2 - half, true);
      q.closePath();
      const g = new T.ExtrudeGeometry(q, { depth: high, bevelEnabled: false, curveSegments: 40 }).rotateX(Math.PI / 2).translate(0, high, 0);
      const m = new T.Mesh(g, stone);
      m.castShadow = m.receiveShadow = true;
      this.tiers.push(m);
      this.group.add(m);
      for (let k = 0; k < n; k++) {
        const a = (k / (n - 1) - 0.5) * (TIER.spread - 0.08);
        this.seats.push({ x: Math.sin(a) * r, y: high, z: Math.cos(a) * r, a, row });
      }
    });
  }
  tick(f: Frame) {
    if (f.ray && f.moved) this.words.touch(f.ray, f.down);
    this.words.tick(f.dt);
    this.words.pose(f.p);
    this.tiers.forEach((m, k) => {
      const u = smooth(f.p * 1.7 - (k / SEATS.length) * 0.7);
      m.visible = u > 0.002;
      m.scale.y = Math.max(0.001, u);
    });
  }
  press(ray: T.Ray) {
    return this.words.touch(ray, true);
  }
  beads(b: Beads, f: Frame) {
    const { seats } = this;
    const every = 6.5;
    const clock = f.reduced ? every * 0.42 : f.t;
    const round = Math.floor(clock / every);
    const age = clock - round * every;
    let i = 0;
    const turned = (dx: number, dy: number, dz: number, w: number, h: number, d: number, tone: number, soft: number, at: (typeof seats)[number]) => {
      const [c, s] = [Math.cos(at.a), Math.sin(at.a)];
      b.put(i, at.x + dx * c + dz * s, at.y + dy, at.z - dx * s + dz * c, w, h, d, tone, soft);
      b.q[i * 4 + 1] = Math.sin(at.a / 2);
      b.q[i * 4 + 3] = Math.cos(at.a / 2);
      i++;
    };
    const lands = (k: number) => 0.9 + seats[k].row * 0.24 + rand(k, 5) * 0.35;
    seats.forEach((at, k) => {
      const since = age - lands(k);
      const lit = since > 0 ? Math.exp(-since * 0.75) : 0;
      const nod = since > 0 && since < 0.6 ? Math.sin((since / 0.6) * Math.PI) * 0.045 : 0;
      const coat = rand(k, 1);
      turned(0, 0.17 + nod * 0.4, 0, 0.17, 0.24, 0.11, coat > 0.66 ? -0.9 : coat > 0.33 ? -0.45 : 0.05, 0.75, at);
      turned(0, 0.36 + nod, -0.01, 0.115, 0.125, 0.115, lit > 0.05 ? lit : 0, 1, at);
      // Desk and notebook
      turned(0, 0.17, -0.17, 0.25, 0.018, 0.12, 0, 0, at);
      turned(0.02, 0.186, -0.17, 0.11, 0.012, 0.08, 2, 0, at);
      // A question
      const hand = rand(k, 11 + (round % 7)) > 0.9 ? smooth((age - 3.4 - rand(k, 6)) * 2) * (1 - smooth((age - 5.6) * 2)) : 0;
      turned(0.1, 0.26 + hand * 0.17, 0, 0.035 * smooth(hand * 4), 0.24 * hand, 0.035 * smooth(hand * 4), 1, 0.6, at);
    });
    // The teacher
    const me = { x: 0, y: 0, z: 0.35, a: 0, row: 0 };
    turned(0, 0.32, 0, 0.21, 0.4, 0.13, 1, 0.75, me);
    turned(0, 0.62, 0, 0.15, 0.16, 0.15, 1, 1, me);
    turned(-0.135, 0.5, 0.03, 0.055, 0.3, 0.055, 1, 0.7, me);
    // What is on its way to every seat
    const per = Math.floor((b.n - i) / seats.length);
    seats.forEach((at, k) => {
      const end = lands(k);
      const top = 0.75 + at.row * 0.09;
      for (let j = 0; j < per; j++, i++) {
        const u = (age - 0.15 - (j / per) * 0.5) / (end - 0.15);
        if (u <= 0 || u >= 1) {
          b.put(i, at.x, at.y + 0.38, at.z, 0, 0, 0, 1, 1);
          continue;
        }
        const s = (1 - j / per) * 0.05 * Math.min(1, u * 8, (1 - u) * 8);
        b.ball(i, mix(-0.17, at.x, u), mix(0.72, at.y + 0.4, u) + Math.sin(u * Math.PI) * top, mix(0.41, at.z, u), s, j < 3 ? 1 : clamp(0.85 - j / per, -0.2, 1));
      }
    });
    b.hide(i, 0, 0.6, 0.35);
  }
}
