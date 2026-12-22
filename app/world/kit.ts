import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const TAU = Math.PI * 2;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const clamp01 = (v: number) => clamp(v, 0, 1);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** Ease from 0 to 1 between two moments. */
export const span = (v: number, a: number, b: number) => smooth((v - a) / (b - a));
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
/** Repeatable noise: the same i and k always give the same number from 0 to 1. */
export const rand = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Repeatable normal noise. */
export const gauss = (i: number, k: number) =>
  Math.sqrt(-2 * Math.log(rand(i, k) * 0.9998 + 0.0001)) * Math.cos(TAU * rand(i, k + 0.5));

// ------------------------------------------------------------------ materials
// Shared by every scene: aluminium, steel, black anodised parts and copper
const metal = (color: number, roughness: number, metalness: number) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
export const alu = metal(0xcbd0cf, 0.25, 0.86);
export const steel = metal(0xecefed, 0.16, 0.92);
export const iron = metal(0x454846, 0.36, 0.72);
export const carbon = metal(0x222423, 0.54, 0.24);
export const copper = metal(0xc4491b, 0.25, 0.8);
export const glass = new T.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.05,
  metalness: 0.1,
  transparent: true,
  opacity: 0.14,
  depthWrite: false,
});
export const wire = new T.LineBasicMaterial({ color: 0x6f6c63, transparent: true, opacity: 0.7 });

// ------------------------------------------------------------------ shapes
type XYZ = readonly [number, number, number];
export function mesh(geo: T.BufferGeometry, mat: T.Material, at: XYZ = [0, 0, 0], turn?: XYZ) {
  const m = new T.Mesh(geo, mat);
  m.position.set(...at);
  if (turn) m.rotation.set(...turn);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const box = (w: number, h: number, d: number, mat: T.Material, at?: XYZ, turn?: XYZ) =>
  mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.12), mat, at, turn);
export const rod = (r: number, h: number, mat: T.Material, at?: XYZ, turn?: XYZ, sides = 28) =>
  mesh(new T.CylinderGeometry(r, r, h, sides), mat, at, turn);
export const ring = (r: number, tube: number, mat: T.Material, at?: XYZ, turn: XYZ = [Math.PI / 2, 0, 0]) =>
  mesh(new T.TorusGeometry(r, tube, 12, 64), mat, at, turn);
export const line = (pts: readonly XYZ[], mat: T.LineBasicMaterial = wire) =>
  new T.Line(new T.BufferGeometry().setFromPoints(pts.map((p) => new T.Vector3(...p))), mat);
/** Two circles joined by tangents, the outline of a link. */
export function capsule(length: number, r0: number, r1: number) {
  const a = Math.asin(clamp((r0 - r1) / length, -0.99, 0.99));
  const s = new T.Shape();
  s.absarc(0, 0, r0, Math.PI / 2 - a, (3 * Math.PI) / 2 + a, false);
  s.absarc(length, 0, r1, -Math.PI / 2 + a, Math.PI / 2 - a, false);
  s.closePath();
  return s;
}

// ------------------------------------------------------------------ assembly
// Models arrive the way an exploded drawing closes: every part comes home along its axis
type Part = { o: T.Object3D; home: T.Vector3; from: T.Vector3; at: number };
export class Assembly {
  readonly group = new T.Group();
  private parts: Part[] = [];
  /** `from` is where the part waits, relative to its place. `at` is its turn, 0 to 1. */
  add<O extends T.Object3D>(o: O, from: XYZ = [0, 0.8, 0], at = 0): O {
    this.group.add(o);
    this.parts.push({ o, home: o.position.clone(), from: new T.Vector3(...from), at });
    return o;
  }
  pose(p: number) {
    for (const q of this.parts) {
      const k = smooth(p * 1.6 - q.at * 0.6);
      q.o.visible = k > 0.002;
      q.o.position.copy(q.home).addScaledVector(q.from, 1 - k);
      q.o.scale.setScalar(Math.max(0.0001, Math.min(1, k * 1.35)));
    }
  }
}

// ------------------------------------------------------------------ screens
// A project screenshot as a thin slab. The face is unlit, so it looks exactly like the image.
const textures = new Map<string, { map: T.Texture; ready: boolean; then: (() => void)[]; done: Promise<T.Texture | null> }>();
export function picture(src: string) {
  let t = textures.get(src);
  if (!t) {
    const map = new T.Texture();
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    // Decoded away from the main thread. The rows stay in the order of the file, see Slab.size.
    map.flipY = false;
    map.generateMipmaps = true;
    const done = fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(src + ": " + r.status))))
      .then((b) => createImageBitmap(b))
      .then((img) => {
        map.image = img;
        map.needsUpdate = true;
        t!.ready = true;
        t!.then.splice(0).forEach((f) => f());
        return map;
      })
      .catch(() => null);
    textures.set(src, (t = { map, ready: false, then: [], done }));
  }
  return t;
}
/** Every picture asked for so far. */
export const pictures = () => [...textures.values()].map((t) => t.done);
const slabGeo = new T.BoxGeometry(1, 1, 1);
export class Slab {
  readonly mesh: T.Mesh;
  private readonly face: T.MeshBasicMaterial;
  constructor(readonly src: string) {
    this.face = new T.MeshBasicMaterial({ map: picture(src).map, toneMapped: false });
    this.mesh = new T.Mesh(slabGeo, [alu, alu, alu, alu, this.face, iron]);
    this.mesh.castShadow = true;
  }
  get ready() {
    return picture(this.src).ready;
  }
  /** Size of the slab. The picture fills it from the top left, like object-fit: cover. */
  size(w: number, h: number, d: number) {
    this.mesh.scale.set(w, h, d);
    const src = picture(this.src);
    if (!src.ready) {
      src.then.push(() => this.size(w, h, d));
      return;
    }
    const img = this.face.map!.image as { width: number; height: number };
    const want = w / h;
    const has = img.width / img.height;
    const y = Math.min(1, has / want);
    this.face.map!.repeat.set(Math.min(1, want / has), -y);
    this.face.map!.offset.set(0, y);
  }
  dispose() {
    this.face.dispose();
  }
}
