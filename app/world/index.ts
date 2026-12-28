import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { R_PLATE, Writer } from "./arm";
import { BeadField, Beads } from "./beads";
import { alu, clamp, clamp01, damp, mix, pictures, rand, smooth, TAU } from "./kit";
import { find, type Info, type Place } from "./places";
import { Signs } from "./signs";
import type { Frame, Station } from "./station";

// One 3D world behind every page. The page is a list of stops and scrolling chooses between them.
//
// data-stop="zyx"      this section is a place in the world. Several names separated by spaces
//                      are several steps with one text.
// data-view="a b c"    turn (radians), tilt (radians) and zoom of the camera at that place, or
//                      "screen" to stand in front of the project's screen. Steps split by "|".
// data-side            where the text is: left, right or full
// data-tint            colour of the ground, data-dark when the text on it is white
// data-value, -apart, -layer, -spin   what the controls of the section tell the scene
//
// The beads belong to nobody: they travel with the visitor and become whatever stands there.

export type World = {
  /** Build, compile and draw everything on this page once, before anybody looks */
  load: (report: (done: number) => void) => Promise<void>;
  /** Read the page again. `flight` when it is a new page. */
  scan: (flight?: boolean) => void;
  leave: () => void;
  /** Walk to a step of a section, or fly when it is far away */
  go: (section: HTMLElement, step?: number) => void;
  /** Put up the signs for the links in this element, or take them down */
  board: (links: HTMLElement | null) => void;
  /** Which of the links is under the finger, -1 for none */
  point: (link: number) => void;
  clearInk: () => void;
  dispose: () => void;
};

type Built = { name: string; place: Place; st: Station; hull?: readonly T.Vector3[]; p: number; quat: T.Quaternion; middle: T.Vector3 };
type Section = {
  el: HTMLElement; panel: HTMLElement | null; inner: HTMLElement | null; pins: HTMLElement[];
  first: number; last: number; over: number; room: number; tall: number; wide: number; at: number; on: number; noted: number; ground: T.Color; dark: number;
  /** What was last written to the page, so that nothing is written twice */
  wrote: { opacity: string; move: string; pins: string[] };
};
type Key = { sec: Section; step: number; name: string; view: string; a: number; b: number };
type Pose = {
  eye: T.Vector3; at: T.Vector3; dist: number; wide: number; over: boolean;
  /** Where on the screen the middle of the scene is, from -0.5 to 0.5 */
  lx: number; ly: number;
  ground: T.Color; dark: number;
};

const FOV = 38;
const TAN = Math.tan((FOV * Math.PI) / 360);
const PAPER = "#f7f6f2";
const COPPER = "#bd3f14";
const newPose = (): Pose => ({
  eye: new T.Vector3(0, 4, 12), at: new T.Vector3(), dist: 12, wide: 3, over: false, lx: 0, ly: 0, ground: new T.Color(PAPER), dark: 0,
});
const copyPose = (a: Pose, b: Pose) => {
  a.eye.copy(b.eye);
  a.at.copy(b.at);
  a.ground.copy(b.ground);
  a.dist = b.dist;
  a.wide = b.wide;
  a.over = b.over;
  a.lx = b.lx;
  a.ly = b.ly;
  a.dark = b.dark;
};

export function mountWorld(host: HTMLDivElement, info: Info): World {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const root = document.documentElement;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  const scene = new T.Scene();
  const ground = new T.Color(PAPER);
  scene.background = ground;
  const fog = (scene.fog = new T.Fog(PAPER, 10, 26));
  const camera = new T.PerspectiveCamera(FOV, 1, 0.12, 130);

  const pm = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pm.fromScene(room);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.95;
  room.dispose();
  pm.dispose();
  const key = new T.DirectionalLight(0xfff6ea, 2.1);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 60;
  const rim = new T.DirectionalLight(0xd9e4f2, 0.8);
  scene.add(key, key.target, rim, rim.target);

  const N = small ? 1900 : 3600;
  const field = new BeadField(N, small ? 2 : 3);
  scene.add(field.group);

  // ---------------------------------------------------------------- ground
  // An optical table without end: a grid of small holes, and the shadow of what stands on it
  const floorIn = { eye: { value: new T.Vector3() }, ink: { value: new T.Color(0x20211e) }, reach: { value: 14 }, power: { value: 0.42 } };
  const table = new T.ShadowMaterial({ color: 0x3a3128, opacity: 0.27, fog: false });
  table.onBeforeCompile = (o) => {
    Object.assign(o.uniforms, floorIn);
    o.vertexShader = o.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vFloor;")
      .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvFloor = (modelMatrix * vec4(position, 1.)).xz;");
    o.fragmentShader = o.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 eye, ink;\nuniform float reach, power;\nvarying vec2 vFloor;")
      .replace("gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );", `
  float far = length(vFloor - eye.xz) / reach;
  if (far > 2.2) discard;
  vec2 g = abs(fract(vFloor / .6 + .5) - .5) * .6;
  vec2 f = fwidth(vFloor);
  float px = max(f.x, f.y);
  float hole = 1. - smoothstep(.016 - px * .6, .016 + px * .9, length(g));
  hole *= min(1., .0384 / px) * exp(-far * far * far) * power;
  float dim = opacity * (1. - getShadowMask());
  float a = dim + hole * (1. - dim);
  gl_FragColor = vec4((color * dim + ink * hole * (1. - dim)) / max(a, 1e-4), a);`);
  };
  const floorMesh = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), table);
  floorMesh.receiveShadow = true;
  floorMesh.scale.set(90, 1, 90);
  floorMesh.renderOrder = -2;
  // The ground closes behind the words, so nothing in the world runs through them
  const veilIn = { tint: { value: ground }, on: { value: 0 }, side: { value: 0 }, edge: { value: new T.Vector2(0.4, 0.55) }, sky: { value: new T.Vector3(1, 2, 0) } };
  const veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: veilIn,
      vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader:
        "uniform vec3 tint,sky;uniform float on,side;uniform vec2 edge;varying vec2 q;" +
        "void main(){float x=side<.5?q.x:side<1.5?1.-q.x:q.y;" +
        "gl_FragColor=vec4(tint,max(on*(1.-clamp((x-edge.x)/(edge.y-edge.x),0.,1.)),sky.z*smoothstep(sky.x,sky.y,q.y)));\n#include <colorspace_fragment>\n}",
    }),
  );
  veil.frustumCulled = false;
  veil.renderOrder = 1000;
  // A colour that spreads from one point, behind everything
  const floodIn = { was: { value: new T.Color() }, tint: { value: new T.Color() }, at: { value: new T.Vector2() }, r: { value: 0 }, aspect: { value: 1 } };
  const flood = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: floodIn,
      vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader:
        "uniform vec3 was,tint;uniform vec2 at;uniform float r,aspect;varying vec2 q;" +
        "void main(){vec2 d=(q-at)*vec2(aspect,1.);float a=atan(d.y,d.x);" +
        "float l=length(d)*(1.+.035*sin(a*3.+r*5.)+.02*sin(a*7.-r*9.));" +
        "gl_FragColor=vec4(mix(tint,was,smoothstep(r-.004,r+.004,l)),1.);\n#include <colorspace_fragment>\n}",
    }),
  );
  flood.frustumCulled = false;
  flood.renderOrder = -10;
  flood.visible = false;
  scene.add(floorMesh, veil, flood);

  // ---------------------------------------------------------------- size
  let W = 1;
  let H = 1;
  let aspect = 1;
  let narrow = false;
  let quality = 1;
  const fit = () => {
    W = root.clientWidth || 1;
    H = window.innerHeight || 1;
    aspect = W / H;
    narrow = W <= 800;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5) * quality);
    renderer.setSize(W, H, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    built.forEach((b) => b.st.fit?.(narrow ? 0.6 : 1.6));
  };

  // ---------------------------------------------------------------- places
  const built = new Map<string, Built>();
  /** The outermost points of a finished model while it goes through its motions. */
  const probe = new Beads(N);
  const measure = (st: Station) => {
    const far = new Map<number, { d: number; p: T.Vector3 }>();
    const dirs = Array.from({ length: 48 }, (_, k) => {
      const y = 1 - ((k + 0.5) / 48) * 2;
      const r = Math.sqrt(1 - y * y);
      return new T.Vector3(Math.cos(k * 2.4) * r, y, Math.sin(k * 2.4) * r);
    });
    const p = new T.Vector3();
    const take = () => dirs.forEach((d, k) => {
      const l = p.dot(d);
      if (l > (far.get(k)?.d ?? -1e9)) far.set(k, { d: l, p: p.clone() });
    });
    const back = st.group.matrixWorld.clone().invert();
    const m = new T.Matrix4();
    const f: Frame = { t: 0, dt: 0.034, p: 1, gone: 0, at: 0, through: 0, px: 0, pz: 0, hover: false, moved: false, down: false, ray: null, value: null, reduced, data: {} };
    for (let n = 0; n < 14; n++) {
      f.t = n * 0.45;
      f.value = (n % 7) / 6;
      st.tick(f);
      st.beads(probe, f);
      st.group.updateMatrixWorld(true);
      st.group.traverse((o) => {
        const g = (o as T.Mesh).geometry as T.BufferGeometry | undefined;
        if (!g) return;
        if (!g.boundingBox) g.computeBoundingBox();
        const { min, max } = g.boundingBox!;
        m.multiplyMatrices(back, o.matrixWorld);
        for (let c = 0; c < 8; c++) {
          p.set(c & 1 ? max.x : min.x, c & 2 ? max.y : min.y, c & 4 ? max.z : min.z).applyMatrix4(m);
          take();
        }
      });
      for (let i = 0; i < N; i += 9) {
        if (probe.s[i * 4] < 0.01) continue;
        p.fromArray(probe.p, i * 4);
        take();
      }
    }
    return [...far.values()].map((v) => v.p);
  };
  const get = (name: string): Built | null => {
    const had = built.get(name);
    if (had) return had;
    const place = find(name, info);
    if (!place) return null;
    const st = place.make();
    st.fit?.(narrow ? 0.6 : 1.6);
    const turn = (-place.turn * Math.PI) / 180;
    st.group.position.copy(place.at);
    st.group.rotation.set(0, turn, 0);
    if (place.stage) {
      // A stage of its own, high above the floor
      const disc = new T.Mesh(new T.CylinderGeometry(3.5, 3.5, 0.14, 120), new T.MeshStandardMaterial({ color: 0xa3a19a, roughness: 0.95 }));
      disc.position.y = -0.08;
      disc.receiveShadow = true;
      const edge = new T.Mesh(new T.TorusGeometry(3.5, 0.03, 10, 160), alu);
      edge.rotation.x = Math.PI / 2;
      edge.position.y = -0.02;
      const stem = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, place.at.y, 48), alu);
      stem.position.y = -place.at.y / 2 - 0.15;
      const stage = new T.Group();
      stage.add(disc, edge, stem);
      st.group.add(stage);
    }
    st.group.visible = false;
    st.group.updateMatrixWorld(true);
    scene.add(st.group);
    const b: Built = { name, place, st, hull: st.snug ? measure(st) : undefined, p: 0, quat: st.group.quaternion.clone(), middle: st.center.clone().applyMatrix4(st.group.matrixWorld) };
    built.set(name, b);
    return b;
  };

  // ---------------------------------------------------------------- the page as a route
  let secs: Section[] = [];
  let keys: Key[] = [];
  let before = new Set<string>();
  let current = new Set<string>();
  let sheet: HTMLElement | null = null;
  let s = 0; // where the visitor is, in pixels of page
  const css = new T.Color();

  const read = () => {
    const old = new Map(secs.map((v) => [v.el, v]));
    secs = Array.from(document.querySelectorAll<HTMLElement>("[data-stop]"), (el) => {
      const panel = el.querySelector<HTMLElement>(".panel");
      const had = old.get(el);
      const pins = Array.from(el.querySelectorAll<HTMLElement>("[data-pin]"));
      return {
        el, panel, inner: panel?.querySelector<HTMLElement>(".inner") ?? null, pins,
        first: 0, last: 0, over: 0, room: 1, tall: 0, wide: panel?.clientWidth ?? 0, at: had?.at ?? -1, on: had?.on ?? -1, noted: 0,
        ground: new T.Color(el.dataset.tint || PAPER), dark: el.dataset.dark !== undefined ? 1 : 0,
        // A label that is showing has to be known, or nobody takes it down
        wrote: { opacity: "", move: "", pins: pins.map((pin) => pin.style.opacity) },
      };
    });
    sheet = document.querySelector<HTMLElement>(".sheet");
    // Text that is taller than its panel gets more road, and moves while the visitor stands still
    for (const v of secs) {
      if (!v.panel || !v.inner) continue;
      v.room = v.panel.clientHeight;
      v.tall = v.inner.offsetHeight;
      v.over = Math.max(0, v.tall - v.room);
      v.el.style.setProperty("--over", String(Math.round(v.over * 1.25)));
      v.panel.toggleAttribute("data-over", v.over > 0);
    }
    const y0 = window.scrollY;
    keys = [];
    secs.forEach((v, n) => {
      const r = v.el.getBoundingClientRect();
      const top = r.top + y0;
      const names = v.el.dataset.stop!.split(" ").filter(Boolean);
      const views = (v.el.dataset.view ?? "").split("|");
      const next = secs[n + 1]?.el.dataset.stop?.split(" ")[0];
      const near = next === names.at(-1);
      const away = n === secs.length - 1 ? 0 : Math.min(H * (near ? 0.22 : 0.27), r.height * 0.4);
      const end = Math.max(top + 1, Math.min(top + r.height - away, document.documentElement.scrollHeight - H));
      const len = (end - top) / names.length;
      v.first = keys.length;
      names.forEach((name, k) => {
        // Between two steps of one section half of the road is for walking
        const road = (j: number) => len * (names[j] === names[j + 1] ? 0.2 : 0.3);
        keys.push({
          sec: v, step: k, name, view: (views[k] ?? views.at(-1) ?? "").trim(),
          a: top + k * len + (k ? road(k - 1) : 0), b: top + (k + 1) * len - (k < names.length - 1 ? road(k) : 0),
        });
      });
      v.last = keys.length - 1;
    });
    current = new Set(keys.map((k) => k.name));
  };

  /** Where position s lies: standing at key i, or on the way from i to i + 1. */
  const locate = (at: number): { i: number; u: number; h: number } => {
    let i = 0;
    while (i < keys.length - 1 && at >= keys[i + 1].a) i++;
    const k = keys[i];
    if (at <= k.b || i === keys.length - 1) return { i, u: 0, h: clamp01((at - k.a) / Math.max(1, k.b - k.a)) };
    const u = clamp01((at - k.b) / Math.max(1, keys[i + 1].a - k.b));
    return reduced ? { i: u > 0.5 ? i + 1 : i, u: 0, h: 0 } : { i, u, h: 1 };
  };

  // ---------------------------------------------------------------- walking
  // Scrolling chooses a stop, and the walk there finishes on its own. The page may come to rest
  // anywhere, the visitor only ever comes to rest in front of a scene.
  let stood = 0; // the stop that is chosen
  let pace = 0; // roads per second
  let rested = 1; // seconds since the last road
  let lastY = 0; // where the page was in the last frame
  let pushed = 0; // when it last moved
  let way = 1; // the direction it moves in
  let turnedAt = 0; // the furthest it came in that direction
  const COMMIT = 0.2; // share of a road that has to be scrolled before the walk begins
  const LEAN = 0.06; // how far the visitor leans into it until then

  /** Read the page: where it is, and which way it goes. A small slip back is not a change of mind. */
  const follow = (y: number, now: number) => {
    if (y !== lastY) pushed = now;
    lastY = y;
    if ((y - turnedAt) * way >= 0) turnedAt = y;
    else if (Math.abs(y - turnedAt) > 40) {
      way = -way;
      turnedAt = y;
    }
  };

  /** Where to be when the page is at y. */
  const choose = (y: number, lean: boolean) => {
    const { i, u } = locate(y);
    if (reduced || !u) {
      stood = i;
      return y;
    }
    stood = clamp(stood, i, i + 1);
    const done = way > 0 ? u : 1 - u;
    const [here, there] = way > 0 ? [i, i + 1] : [i + 1, i];
    if (done > COMMIT) stood = there;
    const [b, a] = [keys[i].b, keys[i + 1].a];
    const give = lean && stood === here ? (done / COMMIT) * LEAN * (a - b) : 0;
    return stood === i ? b + give : a - give;
  };

  /** Seconds from key i to the next */
  const roadTime = (i: number) => {
    const [a, b] = [get(keys[i].name), get(keys[i + 1].name)];
    return !a || !b || a === b ? 0.5 : clamp(0.55 + a.middle.distanceTo(b.middle) * 0.02, 0.65, 0.95);
  };

  const walk = (goal: number, dt: number) => {
    const dir = Math.sign(goal - s);
    let { i } = locate(s);
    if (dir < 0 && i > 0 && s <= keys[i].a) i--;
    const [b, a] = [keys[i].b, keys[i + 1]?.a ?? Infinity];
    if (dir && i < keys.length - 1 && (dir > 0 ? s >= b : s > b)) {
      rested = 0;
      if (goal > b && goal < a) {
        // Leaning, or leaning back
        pace = 0;
        s += (goal - s) * damp(9, dt);
        if (Math.abs(goal - s) < 0.4) s = goal;
        return;
      }
      // Stops that are only passed are passed faster
      const more = Math.max(0, dir > 0 ? stood - i - 1 : i - stood);
      pace += ((dir * (1 + more * 0.9)) / roadTime(i) - pace) * damp(14, dt);
      s = clamp(s + pace * (a - b) * dt, b, a);
      return;
    }
    pace = 0;
    rested += dt;
    const next = s + (goal - s) * damp(stood === i ? 3 + 13 * smooth(rested / 0.7) : 16, dt);
    s = Math.abs(goal - next) < 0.4 ? goal : clamp(next, keys[i].a, Math.max(b, keys[i].a));
  };

  // ---------------------------------------------------------------- camera
  const v = new T.Vector3();
  const v2 = new T.Vector3();
  const turn = { a: 0, tip: 0, spin: 0 };
  const lean = { x: 0, y: 0 };
  const aim = (yaw: number, pitch: number, out: T.Vector3) =>
    out.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

  /** Where to stand at key i, after a share h of the time there. */
  const stand = (i: number, h: number, out: Pose) => {
    const k = keys[i];
    const b = get(k.name);
    const side = k.sec.el.dataset.side ?? "left";
    out.ground.copy(k.sec.ground);
    out.dark = k.sec.dark;
    // The part of the screen that belongs to the scene
    let rw = 0.55;
    let rh = 0.76;
    out.lx = side === "right" ? -0.2 : 0.2;
    out.ly = 0.02;
    if (side === "full") [rw, rh, out.lx, out.ly] = [0.92, 0.7, 0, -0.03];
    if (narrow) [rw, rh, out.lx, out.ly] = side === "full" ? [0.95, 0.6, 0, -0.12] : [0.95, 0.43, 0, -0.2];
    // Room for the name above the scene
    if (k.name.startsWith("lab:")) [rh, out.ly] = narrow ? [0.35, -0.165] : [0.7, 0.05];
    if (!b) return;
    const { st } = b;
    let [w, half, yaw, pitch] = [st.w, st.h, st.yaw, st.pitch];
    let near = 1;
    v.copy(st.focus?.(k.step, k.sec.el.dataset) ?? st.center);
    if (k.view === "screen" && st.slab) {
      st.group.updateMatrixWorld(true);
      const m = st.slab.mesh;
      m.getWorldPosition(v);
      st.group.worldToLocal(v);
      [w, half, yaw, pitch] = [m.scale.x / 2 + 0.14, m.scale.y / 2 + 0.14, 0.12, 0.2];
    } else if (k.view) {
      const [a = 0, t = 0, z = 1] = k.view.split(/\s+/).map(Number);
      yaw += a;
      pitch = clamp(pitch + t, 0.04, 1.35);
      near = z;
      w /= z;
      half /= z;
    }
    if (side !== "full") yaw *= side === "right" ? -1 : 1;
    out.at.copy(v).applyMatrix4(st.group.matrixWorld);
    out.wide = st.w;
    out.over = k.name === "hero";
    out.dist = Math.max(w / (rw * TAN * aspect), half / (rh * TAN));
    // Scrolling is felt while standing as well, but it must not look like walking
    yaw += (h - 0.5) * 0.06;
    aim(yaw, pitch, out.eye).applyQuaternion(b.quat);
    const hull = st.hull ?? b.hull;
    if (hull?.length && k.view !== "screen") snug(hull, st.group.matrixWorld, out, rw * near, rh * near);
    out.eye.multiplyScalar(out.dist * (1.01 - h * 0.02)).add(out.at);
  };
  const across = new T.Vector3();
  const above = new T.Vector3();
  /** Come as close as the region of the screen allows, with every point of the hull inside it. */
  const snug = (hull: readonly T.Vector3[], m: T.Matrix4, out: Pose, rw: number, rh: number) => {
    across.set(out.eye.z, 0, -out.eye.x).normalize();
    above.crossVectors(out.eye, across);
    let [near, far] = [1, 80];
    let [x0, x1, y0, y1] = [0, 0, 0, 0];
    for (let n = 0; n < 16; n++) {
      const d = n < 15 ? (near + far) / 2 : far;
      [x0, x1, y0, y1] = [9, -9, 9, -9];
      for (const p of hull) {
        v2.copy(p).applyMatrix4(m).sub(out.at);
        const z = Math.max(0.05, d - v2.dot(out.eye)) * TAN * 2;
        const x = v2.dot(across) / (z * aspect);
        const y = v2.dot(above) / z;
        [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      }
      if (x1 - x0 > rw || y1 - y0 > rh) near = d;
      else far = d;
    }
    out.dist = far;
    out.lx -= (x0 + x1) / 2;
    out.ly += (y0 + y1) / 2;
  };

  const c0 = new T.Vector3();
  const c1 = new T.Vector3();
  const right = new T.Vector3();
  const heading = (from: T.Vector3, to: T.Vector3): [number, number] => {
    v2.subVectors(to, from);
    return [Math.atan2(v2.x, -v2.z), Math.atan2(v2.y, Math.hypot(v2.x, v2.z))];
  };
  const wrap = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));

  /** The way from a to b: around one scene, sideways along a wall, past a scene, or through the air. */
  const travel = (a: Pose, b: Pose, u: number, out: Pose, flying: boolean) => {
    const e = smooth(u);
    out.lx = mix(a.lx, b.lx, e);
    out.ly = mix(a.ly, b.ly, e);
    out.dist = mix(a.dist, b.dist, e);
    out.wide = b.wide;
    out.over = b.over;
    out.dark = mix(a.dark, b.dark, e);
    out.ground.copy(a.ground).lerp(b.ground, e);
    const [ya, pa] = heading(a.eye, a.at);
    const [yb, pb] = heading(b.eye, b.at);
    if (a.at.distanceTo(b.at) < 3 || turning) {
      const yaw = ya + wrap(yb - ya) * e;
      const pitch = mix(pa, pb, e);
      const d = mix(a.eye.distanceTo(a.at), b.eye.distanceTo(b.at), e);
      out.at.lerpVectors(a.at, b.at, e);
      out.eye.set(out.at.x - Math.sin(yaw) * Math.cos(pitch) * d, out.at.y - Math.sin(pitch) * d, out.at.z + Math.cos(yaw) * Math.cos(pitch) * d);
      return;
    }
    const far = a.eye.distanceTo(b.eye);
    const dx = Math.sin(ya);
    const dz = -Math.cos(ya);
    v.subVectors(b.at, a.at).setY(0).normalize();
    const ahead = v.x * dx + v.z * dz;
    right.set(-dz, 0, dx);
    v.subVectors(b.eye, a.eye);
    const lateral = v.dot(right);
    if (flying && far > 9) {
      const up = Math.min(far * 0.3, 11);
      c0.copy(a.eye).lerp(b.eye, 0.18).setY(a.eye.y + up);
      c1.copy(b.eye).addScaledVector(v.subVectors(b.at, b.eye).normalize(), -Math.min(far * 0.3, 7)).setY(b.eye.y + up * 0.7);
    } else if (a.over) {
      c0.set(a.eye.x + dx * a.dist * 0.8, 6.4, a.eye.z + dz * a.dist * 0.8);
      c1.copy(b.eye).addScaledVector(v.subVectors(b.at, b.eye).normalize(), -4.5);
      c1.y = Math.max(2.4, c1.y);
    } else if (ahead < 0.5 || flying) {
      // Sideways: step back a little and keep looking at the wall
      c0.copy(a.eye).lerp(b.eye, 0.3).addScaledVector(v.set(dx, 0, dz), -1.1);
      c1.copy(a.eye).lerp(b.eye, 0.72).addScaledVector(v.set(dx, 0, dz), -0.9);
    } else {
      const way = Math.abs(lateral) < 1.2 ? (a.lx > 0 ? -1 : 1) : Math.sign(lateral);
      c0.copy(a.eye).addScaledVector(v.set(dx, 0, dz), a.dist * 0.72).addScaledVector(right, way * (a.wide + 2.6) * 1.25);
      c0.y = Math.max(1.5, a.at.y + 0.9);
      c1.copy(b.eye).addScaledVector(v.subVectors(b.at, b.eye).setY(0).normalize(), -Math.min(far * 0.3, 5));
      c1.y = mix(b.at.y + 1, b.eye.y, 0.45);
    }
    const n = 1 - e;
    out.eye.set(0, 0, 0)
      .addScaledVector(a.eye, n * n * n).addScaledVector(c0, 3 * n * n * e)
      .addScaledVector(c1, 3 * n * e * e).addScaledVector(b.eye, e * e * e);
    // The eyes arrive before the body does
    const g = smooth(u / 0.86);
    const [y1, p1] = heading(out.eye, b.at);
    const close = smooth((u - 0.3) / 0.5);
    const yaw = ya + wrap(mix(yb, yb + wrap(y1 - yb), close) - ya) * g;
    // On the way the visitor looks ahead, not at the floor
    const pitch = mix(pa, mix(pb, p1, close), g) + Math.sin(e * Math.PI) ** 2 * (flying ? 0.08 : 0.2);
    out.at.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(out.dist).add(out.eye);
  };

  // ---------------------------------------------------------------- the line on the floor
  // The ink of the arm runs on as the way through the home page
  let line: T.Mesh | null = null;
  let lineAt: Float32Array | null = null;
  const drawLine = () => {
    const pts = [new T.Vector3(-2.5, 0, 0.9), new T.Vector3(-4.6, 0, 1.3), new T.Vector3(-7.4, 0, -0.6), new T.Vector3(-7.6, 0, -6)];
    const stops: [number, number][] = [[-0.2, -13.6], [0.4, -22], [-1.4, -27.2], [-1.2, -36], [1.2, -41.6], [0.8, -50], [-1, -55.6], [-0.6, -64], [1.2, -69.6], [0.8, -78], [2, -86.6], [9, -86.6], [16, -86.6], [23, -86.6], [30, -85.4], [36, -86.6]];
    for (const [x, z] of stops) pts.push(new T.Vector3(x, 0, z));
    const curve = new T.CatmullRomCurve3(pts, false, "centripetal");
    const n = 900;
    const pos = new Float32Array((n + 1) * 6);
    const at = new Float32Array((n + 1) * 2);
    const idx: number[] = [];
    const p = new T.Vector3();
    const d = new T.Vector3();
    for (let k = 0; k <= n; k++) {
      curve.getPoint(k / n, p);
      curve.getTangent(k / n, d);
      const w = 0.045;
      pos.set([p.x + d.z * w, 0.005, p.z - d.x * w, p.x - d.z * w, 0.005, p.z + d.x * w], k * 6);
      at.set([p.x, p.z], k * 2);
      if (k < n) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    geo.setIndex(idx);
    line = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xbd3f14, side: T.DoubleSide, transparent: true }));
    line.frustumCulled = false;
    line.visible = false;
    lineAt = at;
    scene.add(line);
  };
  drawLine();
  let drawn = 0;

  // ---------------------------------------------------------------- pointer
  const mouse = { x: 0, y: 0, on: false, moved: -1e9, down: false, drag: 0, mode: "" as "" | "draw" | "turn", busy: false, over: null as Element | null };
  const quiet = (el: Element | null) => !el?.closest?.("a,button,input,select,summary,label,.inner,.masthead,.sheet,.chapter-rail");
  const onMove = (e: PointerEvent) => {
    if (mouse.mode === "turn") {
      const dx = e.clientX - mouse.x;
      const dy = e.clientY - mouse.y;
      turn.a += dx * 0.006;
      turn.spin = dx * 0.006 * 60;
      if (e.pointerType !== "touch") turn.tip = clamp(turn.tip + dy * 0.004, -0.4, 0.5);
    }
    if (mouse.down) mouse.drag += Math.abs(e.clientX - mouse.x) + Math.abs(e.clientY - mouse.y);
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.over = e.target as Element;
    mouse.on = (e.pointerType !== "touch" || mouse.down) && quiet(mouse.over);
    mouse.moved = performance.now();
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || !quiet(e.target as Element)) return;
    Object.assign(mouse, { x: e.clientX, y: e.clientY, on: true, down: true, drag: 0, moved: performance.now(), over: e.target });
    castRay();
    const st = now_ && get(now_)?.st;
    mouse.mode = st instanceof Writer && Math.hypot(floor.x, floor.z) < R_PLATE * 1.06 ? "draw" : "turn";
    root.dataset.grab = "true";
  };
  const onUp = (e: PointerEvent) => {
    if (mouse.down && mouse.drag < 7 && e.type === "pointerup") press();
    mouse.down = false;
    mouse.mode = "";
    delete root.dataset.grab;
    if (e.pointerType === "touch") mouse.on = false;
  };
  const onLeave = () => (mouse.on = false);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
  document.addEventListener("pointerleave", onLeave);

  const ray = new T.Raycaster();
  const local = new T.Ray();
  const inv = new T.Matrix4();
  const ndc = new T.Vector2();
  const floor = new T.Vector3();
  let now_ = ""; // the place the visitor stands at
  const castRay = () => {
    ndc.set((mouse.x / W) * 2 - 1, 1 - (mouse.y / H) * 2);
    ray.setFromCamera(ndc, camera);
    const b = now_ && get(now_);
    if (!b) return;
    local.copy(ray.ray).applyMatrix4(inv.copy(b.st.group.matrixWorld).invert());
    const d = -local.origin.y / local.direction.y;
    floor.copy(local.origin).addScaledVector(local.direction, d > 0 ? d : 1e4);
  };
  const door = () => {
    const b = now_ && get(now_);
    if (!b || !b.st.doors?.length) return -1;
    const hit = ray.intersectObjects(b.st.doors as T.Object3D[], false)[0];
    return hit ? b.st.doors.indexOf(hit.object) : -1;
  };
  const press = () => {
    castRay();
    const d = door();
    const sec = keys[place.i]?.sec;
    if (d >= 0 && sec) {
      const links = sec.el.querySelectorAll<HTMLElement>("[data-open]");
      const link = links[links.length > 1 ? Math.max(d, sec.last > sec.first && d === 0 ? sec.at : d) : 0];
      if (link) return link.click();
    }
    get(now_)?.st.press?.(local);
  };

  // ---------------------------------------------------------------- beads
  const bead = field.u;
  /** Tell the beads of one set what to be, in the space of their scene. */
  const lay = (set: "a" | "b", b: Built, f: Frame) => {
    b.st.beads(field[set], f);
    (set === "a" ? bead.mA : bead.mB).value.copy(b.st.group.matrixWorld);
    (set === "a" ? bead.tA : bead.tB).value.copy(b.quat);
    field.upload(set);
  };

  /** The name of a scene stands over the highest point of it on the screen. */
  const above3d = (pin: HTMLElement, o: Section, n: number, on: number, b: Built | null) => {
    const hull = b?.st.hull ?? b?.hull;
    const seen = on > 0.02 && !!b && !!hull;
    const op = seen ? (on * smooth(b.p * 3 - 2)).toFixed(2) : "0";
    if (o.wrote.pins[n] !== op) pin.style.opacity = o.wrote.pins[n] = op;
    if (!seen) return;
    let [x0, x1, y1] = [9, -9, -9];
    for (const q of hull) {
      v.copy(q).applyMatrix4(b.st.group.matrixWorld).project(camera);
      x0 = Math.min(x0, v.x);
      x1 = Math.max(x1, v.x);
      y1 = Math.max(y1, v.y);
    }
    // and over the short words on its parts
    if (n + 1 < o.pins.length) b.st.pins?.forEach((q) => {
      v.copy(q).applyMatrix4(b.st.group.matrixWorld).project(camera);
      y1 = Math.max(y1, v.y + (narrow ? 36 : 12) / H);
    });
    const y = Math.max(narrow ? 104 : 130, ((1 - y1) / 2) * H - (narrow ? 10 : 26));
    pin.style.transform = `translate3d(${(((x0 + x1) / 4 + 0.5) * W).toFixed(1)}px,${y.toFixed(1)}px,0)`;
  };

  // ---------------------------------------------------------------- frame
  const from = newPose();
  const to = newPose();
  const road = newPose();
  const cut = newPose();
  const cam = newPose();
  let flight = 1;
  let flightTime = 1.5;
  let first = true;
  let place = { i: 0, u: 0, h: 0 };
  let leaving = false;

  // ---------------------------------------------------------------- the signs
  let signs: (Built & { st: Signs }) | null = null;
  let links: HTMLElement[] = [];
  let up = false;
  /** This flight goes around the signpost: up to the signs or back to the page */
  let turning = false;
  const signsFor = (el: HTMLElement) => {
    const all = Array.from(el.querySelectorAll<HTMLElement>("a"));
    const words = all.map((a) => a.textContent!.trim());
    const now = all.findIndex((a) => a.getAttribute("aria-current") === "page");
    const name = "signs:" + now + words.join();
    const had = built.get(name);
    if (had) return had as Built & { st: Signs };
    const st = new Signs(words, now);
    st.group.visible = false;
    scene.add(st.group);
    const b = { name, place: { at: new T.Vector3(), turn: 0, make: () => st }, st, p: 0, quat: new T.Quaternion(), middle: new T.Vector3() };
    built.set(name, b);
    return b;
  };
  /** Where to stand in front of the signs */
  const face = (t: number, out: Pose) => {
    const { st, quat } = signs!;
    out.ground.set(COPPER);
    out.dark = 1;
    out.wide = st.w;
    out.over = false;
    out.lx = 0;
    out.ly = 0.02;
    out.at.copy(st.center).applyMatrix4(st.group.matrixWorld);
    aim(st.yaw + (reduced ? 0 : Math.sin(t * 0.5) * 0.05), st.pitch, out.eye).applyQuaternion(quat);
    snug(st.hull, st.group.matrixWorld, out, narrow ? 0.86 : 0.6, 0.8);
    out.eye.multiplyScalar(out.dist).add(out.at);
  };
  /** The links lie where the signs are on the screen. */
  const layLinks = () => {
    const { st } = signs!;
    links.forEach((a, k) => {
      const g = st.signs[k];
      let [x0, x1, y0, y1] = [W, 0, H, 0];
      for (let c = 0; c < 4; c++) {
        v.set(c & 1 ? 0.3 + g.wide : 0.1, c & 2 ? 0.62 : -0.1, 0).applyMatrix4(g.arm.matrixWorld).project(camera);
        const [x, y] = [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
        [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      }
      a.style.transform = `translate(${(x0 - 8).toFixed(1)}px,${(y0 - 8).toFixed(1)}px)`;
      a.style.width = (x1 - x0 + 16).toFixed(1) + "px";
      a.style.height = (y1 - y0 + 16).toFixed(1) + "px";
    });
  };
  const board: World["board"] = (el) => {
    if (!!el === up || !keys.length || !ready) return;
    if (el) {
      signs = signsFor(el);
      links = Array.from(el.querySelectorAll<HTMLElement>("a"));
      // Where the visitor looks, turned to the side so that the camera has to walk around it
      const [yaw] = heading(cam.eye, cam.at);
      const { group } = signs.st;
      group.position.set(cam.at.x, 0, cam.at.z);
      group.rotation.set(0, -(yaw + 1.25), 0);
      group.updateMatrixWorld(true);
      signs.quat.copy(group.quaternion);
    }
    up = !!el;
    signs!.st.open(up);
    takeOff(up ? 1.15 : 0.95);
    turning = true;
    floodIn.was.value.copy(cut.ground);
  };

  /** Freeze what is on screen and travel from there to wherever the page is now. */
  const takeOff = (seconds?: number, frozen = false) => {
    copyPose(cut, cam);
    turning = false;
    if (!frozen) field.freeze();
    flight = 0;
    const l = locate(s);
    if (!keys.length) return;
    stand(l.i, l.h, to);
    flightTime = seconds ?? clamp(1 + cut.eye.distanceTo(to.eye) * 0.018, 1.15, 2);
  };

  const step = (now: number, dt: number) => {
    if (!keys.length) return;
    const t = reduced ? 3 : now / 1000;
    const y = window.scrollY;
    const jump = Math.abs(y - lastY) > H * 1.2;
    follow(y, now);
    const goal = choose(y, now - pushed < 120);
    if (reduced || up) s = goal;
    else if (jump) {
      s = goal;
      takeOff();
    } else walk(goal, dt);
    place = locate(s);
    const { i, u, h } = place;
    flight = reduced ? 1 : Math.min(1, flight + dt / flightTime);

    // Camera
    if (up) face(t, road);
    else stand(i, h, road);
    if (u > 0 && !up) {
      copyPose(from, road);
      stand(i + 1, 0, to);
      travel(from, to, u, road, false);
    }
    if (flight < 1) travel(cut, road, flight, cam, true);
    else copyPose(cam, road);
    const main = u > 0.5 ? i + 1 : i;
    const id = keys[main].sec.el.id;
    if (id !== root.dataset.stand) {
      root.dataset.stand = id;
      window.dispatchEvent(new Event("world:stand"));
    }
    const here = up ? signs!.name : keys[main].name;
    if (here !== now_) turn.a = turn.tip = turn.spin = 0;
    now_ = here;
    if (mouse.mode !== "turn") {
      turn.a += turn.spin * dt;
      turn.spin *= Math.exp(-3 * dt);
      if (Math.abs(turn.spin) < 0.2) turn.a *= Math.exp(-0.7 * dt);
      turn.tip *= Math.exp(-1 * dt);
    }
    const free = mouse.on && !narrow && !reduced;
    lean.x += ((free ? mouse.x / W - 0.5 : 0) - lean.x) * damp(3, dt);
    lean.y += ((free ? mouse.y / H - 0.5 : 0) - lean.y) * damp(3, dt);
    const swing = turn.a + lean.x * 0.13;
    const nod = turn.tip + lean.y * 0.07;
    if (Math.abs(swing) + Math.abs(nod) > 1e-4) {
      const [yaw, pitch] = heading(cam.eye, cam.at);
      const d = cam.eye.distanceTo(cam.at);
      const a = yaw + swing;
      const p = clamp(pitch - nod, -1.45, Math.max(0.02, pitch));
      cam.eye.set(cam.at.x - Math.sin(a) * Math.cos(p) * d, cam.at.y - Math.sin(p) * d, cam.at.z + Math.cos(a) * Math.cos(p) * d);
    }
    cam.eye.y = Math.max(0.35, cam.eye.y);
    camera.position.copy(cam.eye);
    camera.lookAt(cam.at);
    camera.setViewOffset(W, H, -cam.lx * W, -cam.ly * H, W, H);
    camera.updateMatrixWorld();

    // The colour of the menu comes out of the foot of the signpost, and goes from there
    flood.visible = turning && flight < 1;
    if (flood.visible) {
      v.copy(signs!.st.group.position).project(camera);
      floodIn.at.value.set((v.x + 1) / 2, (v.y + 1) / 2);
      floodIn.aspect.value = aspect;
      floodIn.tint.value.copy(road.ground);
      floodIn.r.value = smooth(flight * 1.25) * Math.hypot(aspect, 1) * 1.25;
    }

    // Air
    ground.copy(cam.ground);
    fog.color.copy(cam.ground);
    fog.near = cam.dist * 1.25 + 1.5;
    fog.far = fog.near + Math.max(12, cam.dist * 1.3);
    // The words on top change when the colour behind them does
    root.toggleAttribute("data-dark", flood.visible && road.dark !== cut.dark ? flight > 0.34 === road.dark > 0.5 : cam.dark > 0.5);
    floorIn.eye.value.copy(cam.at);
    floorIn.reach.value = Math.max(9, cam.dist * 1.35);
    floorIn.ink.value.set(0x20211e).lerp(css.set(0xffffff), cam.dark);
    floorIn.power.value = mix(0.42, 0.5, cam.dark);
    floorMesh.position.set(cam.at.x, 0, cam.at.z);

    // Light moves along, in steps of the shadow map so edges stay calm
    const box = clamp(cam.dist * 0.95, 6, 20);
    const q = (box * 2) / key.shadow.mapSize.x;
    key.target.position.set(Math.round(cam.at.x / q) * q, Math.max(0, Math.round((cam.at.y - 0.6) / q) * q), Math.round(cam.at.z / q) * q);
    const [cy] = heading(cam.eye, cam.at);
    const la = Math.round((cy - 0.42) / 0.05) * 0.05;
    key.position.set(key.target.position.x - Math.sin(la + 0.0) * 9 - Math.cos(la) * 9, key.target.position.y + 20, key.target.position.z + Math.cos(la) * 9 - Math.sin(la) * 9);
    const sc = key.shadow.camera;
    if (Math.abs(sc.right - box) > 0.6) {
      Object.assign(sc, { left: -box, right: box, top: box, bottom: -box });
      sc.updateProjectionMatrix();
    }
    rim.target.position.copy(cam.at);
    rim.position.set(cam.at.x + Math.cos(cy) * 9, cam.at.y + 3, cam.at.z + Math.sin(cy) * 9);

    // Scenes. They close up like an exploded drawing as the visitor comes near.
    castRay();
    const sec = keys[main].sec;
    const pointing = mouse.on && flight > 0.6;
    // Between two steps of one section the text stays, so nothing may pass on its side of the screen
    const text = u > 0 && flight === 1 && keys[i].sec === keys[i + 1].sec ? -Math.sign(cam.lx) : 0;
    for (const b of built.values()) {
      if (b === signs) {
        b.p = up || (flight < 1 && b.p > 0) ? 1 : 0;
        b.st.group.visible = b.p > 0;
        if (!b.p) continue;
        const f = blank(t, dt, 1, sec);
        frames.set(b.name, f);
        b.st.tick(f);
        b.st.group.updateMatrixWorld(true);
        if (up) layLinks();
        continue;
      }
      const live = !up && (current.has(b.name) || (flight < 1 && before.has(b.name)));
      let near = live ? 1 - smooth((cam.eye.distanceTo(b.middle) - cam.dist * 1.15) / (now_ === "street" ? 45 : 11)) : 0;
      if (text && near) {
        v.copy(b.middle).project(camera);
        near *= v.z > 1 ? 0 : 1 - smooth((v.x * text + 0.05) / 0.4);
      }
      b.p = reduced ? (near > 0.5 ? 1 : 0) : b.p + (near - b.p) * damp(near > b.p ? 3.4 : 7, dt);
      if (near === 1 && b.p > 0.995) b.p = 1;
      const st = b.st;
      st.group.visible = b.p > 0.004;
      if (!st.group.visible) continue;
      const mine = b.name === now_;
      const k = keys.find((v) => v.name === b.name && (!mine || v.sec === sec));
      const own = k?.sec ?? sec;
      const step_ = mine ? keys[main].step : (k?.step ?? 0);
      const val = own.el.dataset.value;
      const hover = mine && pointing;
      const f: Frame = {
        t, dt, p: b.p, reduced, data: own.el.dataset, at: step_,
        gone: b.name === keys[i].name ? smooth(u * 1.6) : 0,
        through: clamp01((s - keys[own.first].a) / Math.max(1, keys[own.last].b - keys[own.first].a)),
        px: floor.x, pz: floor.z, hover, ray: hover ? local : null,
        moved: hover && now - mouse.moved < 40,
        down: hover && mouse.down && mouse.mode === "draw",
        value: mine && val ? Number(val) : null,
      };
      frames.set(b.name, f);
      st.tick(f);
      if (mine && st.note && now - own.noted > 90) {
        own.noted = now;
        own.el.dispatchEvent(new CustomEvent("station:note", { detail: st.note() }));
      }
    }
    const openable = pointing && !mouse.down && door() >= 0;
    if (openable !== (root.dataset.point === "true")) root.dataset.point = String(openable);

    // Text
    let words = 0;
    for (const o of secs) {
      const inside = i >= o.first && i <= o.last;
      let on = 0;
      let z = 0;
      if (inside && (u === 0 || i < o.last)) on = 1;
      else if (inside) {
        on = 1 - smooth(u / 0.3);
        z = (1 - on) * 120;
      } else if (i + 1 === o.first && u > 0) {
        on = smooth((u - 0.66) / 0.34);
        z = (on - 1) * 160;
      }
      if (flight < 1) on *= smooth((flight - 0.5) / 0.4);
      if (leaving || up) on = 0;
      const at = clamp((u > 0.5 ? i + 1 : i) - o.first, 0, o.last - o.first);
      if (at !== o.at) {
        o.at = at;
        o.el.dataset.at = String(at);
        o.el.dispatchEvent(new CustomEvent("stop:at", { detail: at }));
      }
      if (o.panel && o.inner && (on > 0 || o.on !== 0)) {
        const q = clamp01(((s - keys[o.first].a) / Math.max(1, keys[o.last].b - keys[o.first].a) - 0.1) / 0.8);
        const yy = o.over > 0 ? -o.over * q : 0;
        const { wrote } = o;
        const opacity = on < 0.002 ? "0" : on > 0.998 ? "1" : on.toFixed(3);
        if (opacity !== wrote.opacity) {
          o.panel.style.opacity = wrote.opacity = opacity;
          o.panel.style.willChange = opacity === "0" ? "" : "opacity";
          const read_ = String(on > 0.5);
          if (o.panel.dataset.on !== read_) o.panel.dataset.on = read_;
        }
        const move = reduced || (Math.abs(z) < 0.5 && !yy) ? (yy ? `translateY(${Math.round(yy)}px)` : "") : `translate3d(0,${yy.toFixed(1)}px,${z.toFixed(1)}px)`;
        if (move !== wrote.move) o.inner.style.transform = wrote.move = move;
      }
      const door = keys[o.first].name === "hero";
      if (on > words && (door || o.el.dataset.side !== "full") && o.panel) {
        words = on;
        const right_ = o.el.dataset.side === "right";
        veilIn.side.value = narrow || door ? 2 : right_ ? 1 : 0;
        if (narrow) veilIn.edge.value.set(door ? 0.26 : 0.49, (door ? 0.26 : 0.49) + 34 / H);
        else if (door) veilIn.edge.value.set(0.165, 0.215);
        else veilIn.edge.value.set((o.wide * 0.84) / W, (o.wide * 1.04) / W);
      }
      o.on = on;
      if (on > 0 || o.wrote.pins.length) o.pins.forEach((pin, n) => {
        const b = get(keys[o.first + o.at].name);
        if (pin.dataset.pin === "top") return above3d(pin, o, n, on, b);
        const pt = b?.st.pins?.[Number(pin.dataset.pin)];
        const seen = on > 0.02 && !!pt && !!b;
        const op = seen ? (on * smooth(b.p * 2 - 1)).toFixed(2) : "0";
        if (o.wrote.pins[n] !== op) pin.style.opacity = o.wrote.pins[n] = op;
        if (!seen) return;
        v.copy(pt).applyMatrix4(b.st.group.matrixWorld).project(camera);
        pin.style.transform = `translate3d(${(((v.x + 1) / 2) * W).toFixed(1)}px,${(((1 - v.y) / 2) * H).toFixed(1)}px,0)`;
      });
      if (!on) o.wrote.pins.length = 0;
    }
    veilIn.on.value = words * (narrow ? 1 : 0.97);
    // The same behind the menu, where something tall stands
    const { sky } = veilIn;
    sky.value.z = flood.visible ? 0 : sky.value.z + ((built.get(now_)?.st.rises ? 0.96 : 0) - sky.value.z) * damp(6, dt);
    sky.value.x = 1 - (narrow ? 92 : 112) / H;
    sky.value.y = 1 - (narrow ? 50 : 62) / H;
    veil.visible = words > 0.002 || sky.value.z > 0.002;

    // The line is drawn a little ahead of the visitor
    if (line && lineAt) {
      const home = current.has("hero") && current.has("tampiloka");
      // It shows the way, so it is there while walking and gone while reading
      const way = keys[i].name === "hero" ? 1 - smooth((u - 0.86) / 0.12) : smooth(u / 0.16) * (1 - smooth((u - 0.8) / 0.16));
      const ink = home && flight === 1 ? way : 0;
      const paint = line.material as T.MeshBasicMaterial;
      paint.opacity += (ink - paint.opacity) * damp(6, dt);
      line.visible = paint.opacity > 0.01;
      if (line.visible) {
        let best = 0;
        let min = 1e9;
        for (let k = 0; k < lineAt.length; k += 2) {
          const d = (lineAt[k] - cam.eye.x) ** 2 + (lineAt[k + 1] - cam.eye.z) ** 2;
          if (d < min) [min, best] = [d, k / 2];
        }
        const goal = cam.eye.z > 4 ? 40 + smooth(u * 1.5) * 200 : best + 130;
        drawn += (Math.max(drawn > goal + 250 ? goal : drawn, goal) - drawn) * damp(reduced ? 99 : 3, dt);
        line.geometry.setDrawRange(0, Math.floor(drawn) * 6);
      }
    }

    // Beads
    const A = up ? signs : get(keys[i].name);
    const B = u > 0 && !up ? get(keys[i + 1].name) : null;
    if (A) {
      lay("a", A, frames.get(A.name) ?? blank(t, dt, A.p, sec));
      bead.grow.value = Math.min(1, A.p * 1.5);
    }
    bead.look.value.copy(cam.at);
    bead.big.value = Math.max(0.045, cam.dist * 0.0052);
    if (B && B !== A) {
      lay("b", B, frames.get(B.name) ?? blank(t, dt, B.p, keys[i + 1].sec));
      bead.walk.value.set(u, clamp(from.at.distanceTo(to.at) * 0.075, 0.25, 1.7));
      bead.oA.value.copy(from.at);
      bead.oB.value.copy(to.at);
    } else bead.walk.value.x = 0;
    bead.fly.value.set(flight, clamp(cut.at.distanceTo(road.at) * 0.05, 0.3, 2.4));
    bead.oC.value.copy(cut.at);
    bead.oD.value.copy(road.at);
    // They make way for the pointer, a little behind it
    const push = !small && !reduced && pointing && !mouse.down && !A?.st.own ? 1 : 0;
    const { rayO, rayD } = bead;
    const e = damp(rayD.value.w < 0.02 ? 99 : 14, dt);
    const { origin, direction } = ray.ray;
    rayO.value.set(origin.x, origin.y, origin.z, cam.dist * 0.05);
    v.set(rayD.value.x, rayD.value.y, rayD.value.z).lerp(direction, e).normalize();
    rayD.value.set(v.x, v.y, v.z, rayD.value.w + (push - rayD.value.w) * damp(9, dt));

    // The shadows of every second frame are enough
    beat = !beat;
    renderer.shadowMap.needsUpdate = key.shadow.intensity > 0 && (beat || !!A?.st.quick);
    renderer.render(scene, camera);
  };
  let beat = false;
  const frames = new Map<string, Frame>();
  const blank = (t: number, dt: number, p: number, sec: Section): Frame => ({
    t, dt, p, gone: 0, at: 0, through: 0, px: 0, pz: 0, hover: false, moved: false, down: false, ray: null, value: null, reduced, data: sec.el.dataset,
  });
  // ---------------------------------------------------------------- loop
  host.appendChild(renderer.domElement);
  fit();
  let raf = 0;
  let last = performance.now();
  let slow = 0;
  let count = 0;
  let ready = false;
  let refit = false;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (document.hidden || !ready) return;
    // An article on its sheet of paper covers the world: nothing to draw
    const r = sheet?.getBoundingClientRect();
    root.toggleAttribute("data-sheet", !up && !!r && r.top < 70 && r.bottom > 70);
    if (r && r.top <= 0 && r.bottom >= H && !up && !(turning && flight < 1)) {
      last = now;
      return;
    }
    const gap = now - last;
    last = now;
    // A new size empties the picture, so it has to come right before drawing. After it, one
    // frame would be blank.
    if (refit) fit();
    refit = false;
    step(now, clamp(gap / 1000, 0.001, 0.034));
    // A screen that cannot keep up gets fewer pixels, then no shadows. They fade to nothing: a
    // light that stops casting them would have every shader built again while somebody scrolls.
    count++;
    slow += gap > 21 && gap < 250 ? 1 : 0;
    if (count === 60) {
      if (slow > 20 && quality > 0.6) {
        quality *= 0.86;
        if (quality < 0.66) key.shadow.intensity = 0;
        refit = true;
      }
      count = slow = 0;
    }
  };

  const load: World["load"] = async (report) => {
    read();
    const names = [...current];
    const total = names.length * 3 + 2;
    let done = 0;
    const tick = () => report(Math.min(1, ++done / total));
    // Wait for a frame, or a moment in a tab nobody looks at
    const pause = () => new Promise<void>((go_) => {
      const t = window.setTimeout(go_, 120);
      requestAnimationFrame(() => {
        window.clearTimeout(t);
        go_();
      });
    });
    for (const n of names) {
      if (dead) return;
      get(n)?.st.ready?.();
      tick();
      await pause();
    }
    // Pictures. One that does not come must not keep the door closed.
    const all = pictures();
    let got = 0;
    await Promise.race([
      Promise.all(all.map((p) => p.then((map) => {
        if (map && !dead) renderer.initTexture(map);
        got += names.length / Math.max(1, all.length);
        while (got >= 1) {
          got--;
          tick();
        }
      }))),
      new Promise((go_) => window.setTimeout(go_, 9000)),
    ]);
    await Promise.race([
      Promise.all([...built.values()].map((b) => b.st.ready?.() ?? null)),
      new Promise((go_) => window.setTimeout(go_, 4000)),
    ]);
    if (dead) return;
    await renderer.compileAsync(scene, camera).catch(() => {});
    tick();
    // Look at every scene once, so the graphics card has seen it all
    const f = blank(0, 0.016, 1, secs[0]);
    veil.visible = false;
    for (let k = 0; k < keys.length; k++) {
      if (dead) return;
      const b = keys[k].name === keys[k - 1]?.name ? null : get(keys[k].name);
      if (!b) continue;
      stand(k, 0, cam);
      camera.position.copy(cam.eye);
      camera.lookAt(cam.at);
      key.target.position.copy(cam.at);
      key.position.copy(cam.at).add(v.set(-9, 20, 9));
      b.st.group.visible = true;
      b.st.tick(f);
      lay("a", b, f);
      bead.fly.value.x = 1;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      if (k < keys.length - 1) b.st.group.visible = false;
      tick();
      await pause();
    }
    // How long does one picture take here? Start with as many pixels as fit in a frame.
    const gl = renderer.getContext();
    const px = new Uint8Array(4);
    const took: number[] = [];
    for (let k = 0; k < 7; k++) {
      const t = performance.now();
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      took.push(performance.now() - t);
    }
    const ms = took.sort((a, b) => a - b)[2];
    if (ms > 10) {
      quality = clamp(Math.sqrt(10 / ms), 0.62, 1);
      if (ms > 40) key.shadow.intensity = 0;
      fit();
    }
    built.forEach((b) => (b.st.group.visible = false));
    report(1);
  };

  const scan = (fly = false) => {
    if (fly) {
      before = current;
      leaving = false;
      if (up) signs!.st.open(false);
      up = false;
      for (const o of secs) o.on = -1;
    }
    read();
    if (!keys.length) return;
    lastY = turnedAt = window.scrollY;
    s = choose(lastY, false);
    if (fly) {
      if (first) {
        // Arrive from a little above
        first = false;
        const l = locate(s);
        stand(l.i, l.h, cam);
        v.subVectors(cam.eye, cam.at).multiplyScalar(1.5);
        cam.eye.copy(cam.at).add(v).setY(cam.eye.y + 4);
        for (let i = 0; i < N; i++) {
          const a = rand(i, 1) * TAU;
          const r = 3 + rand(i, 2) * 9;
          field.c.ball(i, cam.at.x + Math.cos(a) * r, 0.02, cam.at.z + Math.sin(a) * r, 0.03, 0);
        }
        field.upload("c");
        ready = true;
        last = performance.now();
        takeOff(1.9, true);
      } else takeOff();
    }
    // Build the rest of the page's places while nothing else is going on
    const todo = [...current].filter((n) => !built.has(n));
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 60));
    const next = () => {
      const n = todo.shift();
      if (!n || dead) return;
      const b = get(n);
      // Pictures and shaders are ready before the visitor gets there
      if (b) {
        renderer.compileAsync(b.st.group, camera, scene).catch(() => {});
        pictures().forEach((p) => p.then((map) => map && !dead && renderer.initTexture(map)));
      }
      idle(next);
    };
    idle(next);
    // The signs too, where there is a button for them
    idle(() => {
      const menu = document.querySelector<HTMLElement>(".menu");
      const el = menu?.querySelector<HTMLElement>(".board");
      if (!dead && el && menu!.offsetParent) renderer.compileAsync(signsFor(el).st.group, camera, scene).catch(() => {});
    });
  };
  let dead = false;
  raf = requestAnimationFrame(loop);

  let timer = 0;
  const again = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => scan(), 80);
  };
  const ro = new ResizeObserver(again);
  const mo = new MutationObserver((list) => {
    if (list.some((m) => m.type === "attributes" || [...m.addedNodes].some((n) => n instanceof HTMLElement && (n.matches(".inner,[data-stop],main") || n.querySelector(".inner"))))) again();
    ro.disconnect();
    document.querySelectorAll(".panel > .inner, .sheet").forEach((el) => ro.observe(el));
  });
  mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-stop"] });
  document.querySelectorAll(".panel > .inner, .sheet").forEach((el) => ro.observe(el));
  let wide = 0;
  let high = 0;
  const onResize = () => {
    // The address bar of a phone changes the height a little all the time
    if (window.innerWidth === wide && Math.abs(window.innerHeight - high) < 130 && small) return;
    wide = window.innerWidth;
    high = window.innerHeight;
    fit();
    again();
  };
  window.addEventListener("resize", onResize);

  const go: World["go"] = (el, step = -1) => {
    const o = secs.find((x) => x.el === el);
    if (!o) return;
    const k = keys[step < 0 ? o.first : clamp(o.first + step, o.first, o.last)];
    const top = step < 0 ? k.a + 1 : (k.a + k.b) / 2;
    window.scrollTo({ top, behavior: Math.abs(top - window.scrollY) > H * 1.5 || reduced ? "instant" : "smooth" });
  };
  // Tab order leads through the world as well
  const onFocus = (e: FocusEvent) => {
    const el = e.target as HTMLElement;
    const o = secs.find((x) => x.el.contains(el));
    if (!o || !el.matches(":focus-visible")) return;
    const item = el.closest<HTMLElement>("[data-step]");
    if (item) return go(o.el, Number(item.dataset.step));
    if (o.on < 0.9) go(o.el);
    if (o.over > 0 && o.inner) {
      const y = el.getBoundingClientRect().top - o.inner.getBoundingClientRect().top;
      const q = clamp01((y - o.room * 0.4) / o.over);
      window.scrollTo({ top: mix(keys[o.first].a, keys[o.last].b, 0.1 + q * 0.8), behavior: "instant" });
    }
  };
  document.addEventListener("focusin", onFocus);
  const onLost = (e: Event) => {
    e.preventDefault();
    window.dispatchEvent(new CustomEvent("world:failed"));
  };
  renderer.domElement.addEventListener("webglcontextlost", onLost);

  return {
    load,
    scan,
    go,
    leave() {
      leaving = true;
      if (up) signs!.st.chosen = signs!.st.hot;
    },
    board,
    point(k) {
      if (up && signs!.st.chosen < 0) signs!.st.hot = k;
    },
    clearInk() {
      const st = built.get(now_)?.st;
      if (st instanceof Writer) st.clear();
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      mo.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("focusin", onFocus);
      built.forEach((b) => b.st.group.traverse((o) => {
        const m = o as T.Mesh;
        m.geometry?.dispose();
        // The graphics card builds a shared material again when another world needs it
        for (const mat of [m.material ?? []].flat()) mat.dispose();
      }));
      field.dispose();
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
