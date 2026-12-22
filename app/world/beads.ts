import * as T from "three";
import { mix, rand, smooth, TAU } from "./kit";

// The medium of the whole site: a few thousand small machined beads. Every scene is a rule
// that gives each bead a place, a size, a shape between cube and sphere, and a tone.
// The rules run here. Moving, turning and lighting the beads is the work of the graphics card.

/** What a scene asks of the beads, in the scene's own units. */
export class Beads {
  /** x, y, z, tone. Tone: -1 graphite, 0 aluminium, 1 copper, 2 white. From 4 cold to 5 hot. */
  readonly p: Float32Array;
  /** width, height, depth, roundness: 0 cube, 1 sphere */
  readonly s: Float32Array;
  readonly q: Float32Array;
  constructor(readonly n: number) {
    this.p = new Float32Array(n * 4);
    this.s = new Float32Array(n * 4);
    this.q = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) this.q[i * 4 + 3] = 1;
  }
  put(i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, tone = 0, round = 0) {
    const a = i * 4;
    const { p, s, q } = this;
    p[a] = x;
    p[a + 1] = y;
    p[a + 2] = z;
    p[a + 3] = tone;
    s[a] = sx;
    s[a + 1] = sy;
    s[a + 2] = sz;
    s[a + 3] = round;
    q[a] = q[a + 1] = q[a + 2] = 0;
    q[a + 3] = 1;
  }
  ball(i: number, x: number, y: number, z: number, d: number, tone = 0) {
    this.put(i, x, y, z, d, d, d, tone, 1);
  }
  /** Turn the long side of a bead towards a direction. */
  aim(i: number, dx: number, dy: number, dz: number) {
    const l = Math.hypot(dx, dy, dz) || 1;
    let y = -dz / l;
    const z = dy / l;
    let w = 1 + dx / l;
    if (w < 1e-4) {
      y = 1;
      w = 0;
    }
    const m = Math.hypot(y, z, w);
    const b = i * 4;
    this.q[b] = 0;
    this.q[b + 1] = y / m;
    this.q[b + 2] = z / m;
    this.q[b + 3] = w / m;
  }
  /** Beads a scene has no use for stay where they are and shrink away. */
  hide(from: number, x = 0, y = 0, z = 0) {
    for (let i = from; i < this.n; i++) this.put(i, x, y, z, 0, 0, 0, 0, 1);
  }
}

// One geometry that is a bevelled cube at round = 0 and a sphere at round = 1
function beadGeometry(seg: number) {
  const g = new T.BoxGeometry(1, 1, 1, seg, seg, seg);
  const pos = g.attributes.position as T.BufferAttribute;
  const nor = g.attributes.normal as T.BufferAttribute;
  const ball = new Float32Array(pos.count * 3);
  const v = new T.Vector3();
  const inner = new T.Vector3();
  const R = 0.1;
  const lim = 0.5 - R;
  const push = (c: number) => (Math.abs(c) > 0.499 ? c : Math.sign(c) * Math.min(lim, Math.abs(c) * 2.4));
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Even angles, so the sphere has no large flat patches
    const s = new T.Vector3(Math.tan(v.x * Math.PI * 0.5), Math.tan(v.y * Math.PI * 0.5), Math.tan(v.z * Math.PI * 0.5));
    s.normalize().multiplyScalar(0.5);
    ball.set([s.x, s.y, s.z], i * 3);
    if (seg < 3) continue;
    v.set(push(v.x), push(v.y), push(v.z));
    inner.copy(v).clampScalar(-lim, lim);
    v.sub(inner);
    if (v.lengthSq() > 1e-8) {
      v.normalize();
      nor.setXYZ(i, v.x, v.y, v.z);
    }
    v.multiplyScalar(R).add(inner);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute("ball", new T.BufferAttribute(ball, 3));
  g.deleteAttribute("uv");
  const out = new T.InstancedBufferGeometry();
  out.index = g.index;
  Object.entries(g.attributes).forEach(([k, a]) => out.setAttribute(k, a));
  return out;
}

const vec = (hex: number) => {
  const c = new T.Color(hex);
  return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
};

// Three sets of beads live on the graphics card: `a` is the scene the visitor stands at, `b`
// the next one, both in the space of their scene, and `c` is a frozen picture in the world
// from which a flight begins. `join` is the flock on its way from one shape to another.
const VERTEX = /* glsl */ `
attribute vec3 ball;
attribute vec4 aP, aS, aQ, bP, bS, bQ, cP, cS, cQ, dice;
uniform mat4 mA, mB;
uniform vec4 tA, tB;
uniform vec3 oA, oB, oC, oD, look;
uniform vec2 walk, fly;
uniform vec4 rayO, rayD;
uniform float big, grow;
struct Bead { vec3 p; vec3 s; vec4 q; float tone; float round; };
float ease(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
vec4 qmul(vec4 a, vec4 b) { return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
vec3 qrot(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
Bead join(Bead A, Bead B, vec2 way, vec3 a0, vec3 b0) {
  float u = ease((way.x - dice.x) / .66);
  float arc = sin(u * 3.14159265);
  // They keep company: halfway they are where the visitor looks, not somewhere in between
  float mid = min(1., sin(way.x * 3.14159265) * 1.35);
  float w = (.35 + dice.z) * way.y * arc;
  vec3 to = (look - mix(a0, b0, u)) * mid;
  to.y = max(0., to.y) * .6;
  Bead o;
  o.p = mix(A.p, B.p, u) + to + vec3(cos(dice.y + u * 3.) * w, arc * way.y * (.5 + dice.w * .9), sin(dice.y + u * 3.) * w);
  // Every bead that takes part in one of the two shapes is a bead on the way
  o.s = max(mix(A.s, B.s, u) * (1. - arc * .5), vec3(arc * big * step(.002, A.s.x + B.s.x)));
  o.q = normalize(mix(dot(A.q, B.q) < 0. ? -A.q : A.q, B.q, u));
  o.tone = mix(A.tone, B.tone, u);
  o.round = max(mix(A.round, B.round, u), arc * .9);
  return o;
}
Bead beadNow() {
  Bead o = Bead((mA * vec4(aP.xyz, 1.)).xyz, aS.xyz * grow, qmul(tA, aQ), aP.w, aS.w);
  if (walk.x > 0.) o = join(o, Bead((mB * vec4(bP.xyz, 1.)).xyz, bS.xyz, qmul(tB, bQ), bP.w, bS.w), walk, oA, oB);
  if (fly.x < 1.) o = join(Bead(cP.xyz, cS.xyz, cQ, cP.w, cS.w), o, fly, oC, oD);
  // Beads make way for the pointer
  if (rayD.w > .001) {
    vec3 r = o.p - rayO.xyz;
    r -= rayD.xyz * dot(r, rayD.xyz);
    float l = length(r) + 1e-4;
    float k = max(0., 1. - l / rayO.w);
    r *= k * k * rayO.w * .5 * rayD.w / l;
    o.p += vec3(r.x, abs(r.y), r.z);
  }
  return o;
}
vec3 beadPoint(Bead o) { return o.p + qrot(o.q, mix(position, ball, o.round) * o.s); }
`;

/** The beads as they are drawn. */
export class BeadField {
  readonly group = new T.Group();
  readonly a: Beads;
  readonly b: Beads;
  readonly c: Beads;
  readonly u = {
    mA: { value: new T.Matrix4() }, mB: { value: new T.Matrix4() },
    tA: { value: new T.Quaternion() }, tB: { value: new T.Quaternion() },
    oA: { value: new T.Vector3() }, oB: { value: new T.Vector3() }, oC: { value: new T.Vector3() }, oD: { value: new T.Vector3() },
    look: { value: new T.Vector3() },
    /** How far along, and how loose the flock is */
    walk: { value: new T.Vector2(0, 1) }, fly: { value: new T.Vector2(1, 1) },
    /** The pointer: origin and reach, direction and strength */
    rayO: { value: new T.Vector4(0, 0, 0, 1) }, rayD: { value: new T.Vector4(0, -1, 0, 0) },
    big: { value: 0.05 }, grow: { value: 1 },
  };
  private readonly dice: Float32Array;
  private readonly at: Record<"a" | "b" | "c", T.InstancedBufferAttribute[]>;
  private readonly trash: { dispose(): void }[];

  constructor(readonly n: number, seg = 3) {
    this.a = new Beads(n);
    this.b = new Beads(n);
    this.c = new Beads(n);
    this.dice = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) this.dice.set([(i / n) * 0.2 + rand(i, 1) * 0.14, rand(i, 2) * TAU, rand(i, 3), rand(i, 4)], i * 4);
    const own = (v: Float32Array) => new T.InstancedBufferAttribute(v, 4).setUsage(T.DynamicDrawUsage) as T.InstancedBufferAttribute;
    const set = (b: Beads) => [own(b.p), own(b.s), own(b.q)];
    this.at = { a: set(this.a), b: set(this.b), c: set(this.c) };
    const dice = new T.InstancedBufferAttribute(this.dice, 4);
    const shape = (k: number) => {
      const g = beadGeometry(k);
      for (const name of ["a", "b", "c"] as const) this.at[name].forEach((v, j) => g.setAttribute(name + "PSQ"[j], v));
      g.setAttribute("dice", dice);
      g.instanceCount = n;
      return g;
    };
    const build = (m: T.Material, change: (s: T.WebGLProgramParametersWithUniforms) => void) => {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, this.u);
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + VERTEX);
        change(s);
      };
      return m;
    };
    // Satin metal under a studio light, worked out by hand: a real environment map costs four
    // times as much and looks the same at this size
    const paint = build(new T.MeshLambertMaterial(), (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vTone;")
        .replace("#include <beginnormal_vertex>", `Bead bead = beadNow();
vec3 objectNormal = qrot(bead.q, normalize(normalize(mix(normal, ball * 2., bead.round)) / max(bead.s, vec3(1e-3))));
vTone = bead.tone < 0. ? mix(${vec(0xc6c5bd)}, ${vec(0x2b2c29)}, -bead.tone) : bead.tone < 1. ? mix(${vec(0xc6c5bd)}, ${vec(0xd04a1a)}, bead.tone) : mix(${vec(0xd04a1a)}, vec3(1.), min(1., bead.tone - 1.));
if (bead.tone > 2.) {
  float hot = clamp(bead.tone - 4., 0., 1.);
  vec3 heat = hot < .5 ? mix(${vec(0x3d78a8)}, ${vec(0xe2ddd2)}, hot * 2.) : mix(${vec(0xe2ddd2)}, ${vec(0xd8430f)}, hot * 2. - 1.);
  vTone = mix(vec3(1.), heat, clamp(bead.tone - 3., 0., 1.));
}`)
        .replace("#include <begin_vertex>", "vec3 transformed = beadPoint(bead);");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vTone;")
        .replace("#include <color_fragment>", "diffuseColor.rgb *= vTone;")
        .replace("#include <emissivemap_fragment>", `vec3 nW = inverseTransformDirection(normal, viewMatrix);
vec3 rW = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
float box = smoothstep(.35, .95, rW.y) * .55 + smoothstep(.1, .5, rW.x) * smoothstep(-.1, .3, rW.y) * .25;
totalEmissiveRadiance += diffuseColor.rgb * mix(.3, .62, nW.y * .5 + .5) + (diffuseColor.rgb * .75 + .12) * box * .55;`);
    });
    const main = new T.Mesh(shape(seg), paint);
    main.receiveShadow = true;
    // Shadows need less: plain cubes, drawn only from where the light stands
    const cast = build(new T.MeshDepthMaterial(), (s) => {
      s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "Bead bead = beadNow();\nvec3 transformed = beadPoint(bead);");
    });
    const none = new T.ShaderMaterial({
      vertexShader: "void main(){gl_Position=vec4(2.,2.,2.,1.);}", fragmentShader: "void main(){discard;}", colorWrite: false, depthWrite: false,
    });
    const dark = new T.Mesh(shape(1), none);
    dark.customDepthMaterial = cast;
    dark.castShadow = true;
    for (const m of [main, dark]) {
      m.frustumCulled = false;
      this.group.add(m);
    }
    this.trash = [main.geometry, dark.geometry, paint, cast, none];
  }

  /** Send a set to the graphics card. */
  upload(name: "a" | "b" | "c") {
    for (const v of this.at[name]) v.needsUpdate = true;
  }

  /** Keep the picture of this moment in `c`, computed the way the shader does it. */
  freeze() {
    const { n, a, b, c, u, dice } = this;
    const m = new T.Matrix4();
    const one = { p: new T.Vector3(), s: new T.Vector3(), q: new T.Quaternion(), tone: 0, round: 0 };
    const two = { p: new T.Vector3(), s: new T.Vector3(), q: new T.Quaternion(), tone: 0, round: 0 };
    const read = (src: Beads, i: number, at: T.Matrix4 | null, turn: T.Quaternion | null, k: number, o: typeof one) => {
      o.p.fromArray(src.p, i * 4);
      o.s.fromArray(src.s, i * 4).multiplyScalar(k);
      o.q.fromArray(src.q, i * 4);
      if (at) o.p.applyMatrix4(at);
      if (turn) o.q.premultiply(turn);
      o.tone = src.p[i * 4 + 3];
      o.round = src.s[i * 4 + 3];
    };
    const join = (i: number, A: typeof one, B: typeof one, way: T.Vector2, a0: T.Vector3, b0: T.Vector3) => {
      const d = i * 4;
      const t = smooth((way.x - dice[d]) / 0.66);
      const arc = Math.sin(t * Math.PI);
      const mid = Math.min(1, Math.sin(way.x * Math.PI) * 1.35);
      const w = (0.35 + dice[d + 2]) * way.y * arc;
      const { look } = u;
      A.p.lerp(B.p, t);
      A.p.x += (look.value.x - mix(a0.x, b0.x, t)) * mid + Math.cos(dice[d + 1] + t * 3) * w;
      A.p.y += Math.max(0, look.value.y - mix(a0.y, b0.y, t)) * mid * 0.6 + arc * way.y * (0.5 + dice[d + 3] * 0.9);
      A.p.z += (look.value.z - mix(a0.z, b0.z, t)) * mid + Math.sin(dice[d + 1] + t * 3) * w;
      const fly = A.s.x + B.s.x > 0.002 ? arc * u.big.value : 0;
      A.s.lerp(B.s, t).multiplyScalar(1 - arc * 0.5);
      A.s.set(Math.max(A.s.x, fly), Math.max(A.s.y, fly), Math.max(A.s.z, fly));
      const f = A.q.dot(B.q) < 0 ? -1 : 1;
      A.q.set(mix(A.q.x * f, B.q.x, t), mix(A.q.y * f, B.q.y, t), mix(A.q.z * f, B.q.z, t), mix(A.q.w * f, B.q.w, t)).normalize();
      A.tone = mix(A.tone, B.tone, t);
      A.round = Math.max(mix(A.round, B.round, t), arc * 0.9);
    };
    for (let i = 0; i < n; i++) {
      read(a, i, m.copy(u.mA.value), u.tA.value, u.grow.value, one);
      if (u.walk.value.x > 0) {
        read(b, i, m.copy(u.mB.value), u.tB.value, 1, two);
        join(i, one, two, u.walk.value, u.oA.value, u.oB.value);
      }
      let o = one;
      if (u.fly.value.x < 1) {
        read(c, i, null, null, 1, two);
        join(i, two, one, u.fly.value, u.oC.value, u.oD.value);
        o = two;
      }
      o.p.toArray(c.p, i * 4);
      o.s.toArray(c.s, i * 4);
      o.q.toArray(c.q, i * 4);
      c.p[i * 4 + 3] = o.tone;
      c.s[i * 4 + 3] = o.round;
    }
    this.upload("c");
  }

  dispose() {
    this.trash.forEach((v) => v.dispose());
  }
}
