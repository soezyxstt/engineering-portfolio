import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createEngineeringArtifacts } from "./artifacts3d";
import { plate } from "./plate";

// 28 sculptures that live on every page. Elements with data-world are the places they
// gather; between two places they fly from one formation into the next as you scroll,
// and over long stretches they drift through the empty parts of the page.
//
// The canvas is fixed and sits behind the page, one world unit per CSS pixel, so pictures
// and controls cover whatever passes them. A sculpture is also never larger than its
// distance to the nearest text. Panels and bands have their own background, and panels
// slide over one another, so each paints its part of the canvas between its background and content.
// Only the iris comes to the front.

export type SwarmController = {
  scan: () => void;
  gather: (el: HTMLElement | null) => void;
  /** Close the iris over the page. Resolves once nothing of the page is visible. */
  close: (x: number, y: number, color: string) => Promise<void>;
  open: () => void;
  dispose: () => void;
};

type Rect = { x: number; y: number; w: number; h: number };
type Spot = { x: number; y: number; z: number; size: number };
type Formation = "arm" | "ring" | "grid" | "wave" | "helix" | "orbit";
type Anchor = { el: HTMLElement; kind: Formation; index: number };

const FOV = 30;
// Radius of a sculpture at scale 1, in its own units
const UNIT = 0.62;
const TEXT =
  "h1,h2,h3,p,dt,dd,li>span,cite,blockquote,small,strong,button,label,output,figcaption,time,pre,table," +
  ".primary,.crumb,.strip a,.strip span,.masthead a,.project>span,.tile>span,.what>span,.rows a>span," +
  ".builds a>span,.courses a>span,.posts a>span,.meta>*,.mail,.resumes,.tags>span,.toc a,.next-project span," +
  ".telemetry,.hint,.armik,.fig,.katex-display,.prose li,.role,.org";
const PANEL = ".feature,.band";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => {
  const t = clamp01(v);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function formation(a: Anchor, r: Rect, i: number, n: number, t: number, out: Spot) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const col = i % 7;
  const row = Math.floor(i / 7);

  if (a.kind === "arm") {
    // Evenly spaced around the arm's work plate, like marks on a dial
    const g = (i / n) * Math.PI * 2 + t * 0.07;
    out.x = r.x + plate.cx * r.w + Math.cos(g) * plate.rx * r.w;
    out.y = r.y + plate.cy * r.h + Math.sin(g) * plate.ry * r.h;
    out.z = Math.sin(g) * 60;
    out.size = Math.min(r.w, r.h) * 0.034;
    return;
  }
  if (a.kind === "ring") {
    // An orbit around a picture, tilted differently at every stop
    const dir = a.index % 2 ? -1 : 1;
    const g = (i / n) * Math.PI * 2 + t * 0.2 * dir;
    const roll = [-0.2, 0.17, -0.09, 0.24][a.index % 4];
    const px = Math.cos(g) * (r.w / 2 + 46);
    const py = Math.sin(g) * (r.h / 2 + 12) + Math.sin(g * 3 + t) * 8;
    out.x = cx + px * Math.cos(roll) - py * Math.sin(roll) * 0.5;
    out.y = cy + py + px * Math.sin(roll);
    out.z = Math.sin(g) * 210;
    out.size = Math.max(17, Math.min(40, r.w * 0.05));
    return;
  }
  if (a.kind === "grid") {
    const cell = Math.min(r.w / 7.4, r.h / 4.4);
    out.x = cx + (col - 3) * cell * 1.05;
    out.y = cy + (row - 1.5) * cell + Math.sin(t * 0.9 + col * 0.6 + row) * cell * 0.09;
    out.z = Math.sin(t * 0.7 + col * 0.8 - row * 0.5) * cell * 0.7;
    out.size = cell * 0.36;
    return;
  }
  if (a.kind === "wave") {
    const u = (col - 3) / 3;
    const v = (row - 1.5) / 1.5;
    const swell = Math.sin(u * 3.6 + t * 1.1) * Math.cos(v * 0.9 - t * 0.35);
    out.x = cx + u * r.w * 0.44 * (1 + v * 0.07);
    out.y = cy + v * r.h * 0.24 + swell * r.h * 0.17;
    out.z = v * 130;
    out.size = Math.min(r.w / 7.4, r.h / 3.4) * 0.36;
    return;
  }
  if (a.kind === "helix") {
    const u = Math.floor(i / 2) / (n / 2 - 1);
    const g = u * Math.PI * 3.1 + t * 0.45 + (i % 2) * Math.PI;
    out.x = cx + (u - 0.5) * r.w * 0.9;
    out.y = cy + Math.sin(g) * r.h * 0.3 + (0.5 - u) * r.h * 0.12;
    out.z = Math.cos(g) * r.h * 0.3;
    out.size = Math.min(r.w / 15, r.h / 6) * 0.72;
    return;
  }
  const y = 1 - ((i + 0.5) / n) * 2;
  const c = Math.sqrt(Math.max(0, 1 - y * y));
  const g = Math.PI * (3 - Math.sqrt(5)) * i + t * 0.14;
  const R = Math.min(r.w, r.h) * 0.41 * (i % 4 === 1 ? 0.45 : 1);
  out.x = cx + Math.cos(g) * c * R;
  out.y = cy + y * R;
  out.z = Math.sin(g) * c * R;
  out.size = Math.min(r.w, r.h) * 0.075;
}

export function mountSwarm(host: HTMLDivElement): SwarmController {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(FOV, 1, 10, 8000);

  const pm = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pm.fromScene(room);
  scene.environment = env.texture;
  room.dispose();
  pm.dispose();
  const key = new T.DirectionalLight(0xfff6ea, 1.7);
  key.position.set(-3, 6, 6);
  const rim = new T.DirectionalLight(0xd9e4f2, 0.8);
  rim.position.set(6, -1, 3);
  scene.add(key, rim);

  const metal = (color: number, roughness: number, metalness: number) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const pieces = createEngineeringArtifacts({
    alu: metal(0xd6d4cd, 0.26, 0.7),
    steel: metal(0xe6e4de, 0.2, 0.78),
    carbon: metal(0x565752, 0.46, 0.35),
    copper: metal(0xc95a30, 0.26, 0.74),
  });
  const N = pieces.length;
  pieces.forEach((p) => scene.add(p));

  // The iris: a flat field with a round opening, drawn under the sculptures
  const iris = new T.Scene();
  const irisMat = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      center: { value: new T.Vector2() },
      radius: { value: 0 },
      color: { value: new T.Vector3() },
    },
    vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:
      "uniform vec2 center;uniform float radius;uniform vec3 color;" +
      "void main(){float a=smoothstep(radius-1.,radius+1.,distance(gl_FragCoord.xy,center));gl_FragColor=vec4(color,a);}",
  });
  const irisQuad = new T.Mesh(new T.PlaneGeometry(2, 2), irisMat);
  irisQuad.frustumCulled = false;
  iris.add(irisQuad);

  // ---------------------------------------------------------------- state
  const body = pieces.map(() => ({
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, spin: 0, seen: false,
  }));
  let anchors: Anchor[] = [];
  let special: Anchor | null = null;
  let texts: { el: Element; range: Range | null }[] = [];
  let panels: { el: HTMLElement; view: HTMLCanvasElement; ctx: CanvasRenderingContext2D; drawn: boolean }[] = [];
  const near = new Set<Element>();
  let W = 1;
  let H = 1;
  let D = 1;
  let dpr = 1;

  const pointer = { x: -1e4, y: -1e4, vx: 0, vy: 0 };
  const shock = { x: 0, y: 0, at: -1e9 };

  type Phase = "open" | "closing" | "closed" | "opening";
  let phase: Phase = "open";
  let phaseAt = 0;
  let cx = 0;
  let cy = 0;
  let closed: (() => void) | null = null;

  const fit = () => {
    W = host.clientWidth || 1;
    H = host.clientHeight || 1;
    D = H / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.aspect = W / H;
    camera.position.z = D;
    camera.near = D * 0.2;
    camera.far = D * 3;
    camera.updateProjectionMatrix();
    dpr = Math.min(window.devicePixelRatio || 1, W < 800 ? 2 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
  };
  host.appendChild(renderer.domElement);
  const ro = new ResizeObserver(fit);
  ro.observe(host);
  fit();

  const io = new IntersectionObserver(
    (list) => {
      for (const e of list) {
        if (e.isIntersecting) near.add(e.target);
        else near.delete(e.target);
      }
    },
    { rootMargin: "120px" },
  );

  // ---------------------------------------------------------------- reading the page
  // A panel that the next one has slid over only counts down to that edge
  const floorOf = (el: Element) => {
    const next = el.closest(".feature")?.nextElementSibling;
    return next ? next.getBoundingClientRect().top : Infinity;
  };
  const read = (el: Element, range?: Range | null): Rect => {
    const r = (range ?? el).getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: Math.min(r.bottom, floorOf(el)) - r.top };
  };
  // Where an anchor sits in the document, ignoring that panels stick while they are read
  const restingCenter = (el: HTMLElement) => {
    const panel = el.closest<HTMLElement>(".feature");
    if (!panel?.parentElement) {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2 + window.scrollY;
    }
    let y = panel.parentElement.getBoundingClientRect().top + window.scrollY;
    for (let p = panel.previousElementSibling; p; p = p.previousElementSibling) {
      y += (p as HTMLElement).offsetHeight;
    }
    return y + panel.offsetHeight / 2;
  };

  // ---------------------------------------------------------------- frame
  const from: Spot = { x: 0, y: 0, z: 0, size: 0 };
  const to: Spot = { x: 0, y: 0, z: 0, size: 0 };
  const loose: Spot = { x: 0, y: 0, z: 0, size: 0 };
  const color = new T.Color();

  const drift = (i: number, t: number, calm: number) => {
    const span = H + 240;
    const speed = 0.25 + rand(i, 3) * 0.45;
    const y = rand(i, 2) * span - window.scrollY * speed - t * (5 + rand(i, 5) * 9);
    loose.x = (rand(i, 1) * 1.04 - 0.02) * W + Math.sin(t * 0.25 + i) * 26;
    loose.y = ((y % span) + span) % span - 120;
    loose.z = -70 - rand(i, 4) * 260;
    loose.size = (13 + rand(i, 6) * 17) * calm * (W < 800 ? 0.7 : 1);
  };

  const step = (now: number, dt: number) => {
    const t = reduced ? 0 : now / 1000;
    const probe = window.scrollY + H / 2;
    const docH = document.documentElement.scrollHeight;

    // 1. Read everything first so the browser lays the page out once per frame
    const rects = anchors.map((a) => read(a.el));
    const centers = anchors.map((a) =>
      Math.max(H / 2, Math.min(docH - H / 2, restingCenter(a.el))),
    );
    const specialRect = special && read(special.el);
    const words = texts
      .filter((w) => near.has(w.el))
      .map((w) => read(w.el, w.range))
      .filter((r) => r.w > 0 && r.h > 0);
    const frames = panels.map((p) => ({
      r: p.el.getBoundingClientRect(),
      w: p.el.offsetWidth,
      h: p.el.offsetHeight,
    }));
    const calm = document.querySelector(".post") ? 0.6 : 1;

    // 2. Which two places are we between?
    let a = 0;
    while (a < anchors.length - 1 && probe > centers[a + 1]) a++;
    const A = anchors[a];
    const B = probe > (centers[a] ?? 0) ? anchors[a + 1] : undefined;
    let away = 0; // 0 at A, 1 fully adrift
    let arrive = 0; // 0 adrift (or at A), 1 at B
    let direct = false;
    if (A && B) {
      const gap = centers[a + 1] - centers[a];
      const hold = Math.min(gap * 0.2, H * 0.26);
      const travelled = probe - centers[a] - hold;
      const left = centers[a + 1] - hold - probe;
      direct = gap < H * 1.75;
      if (direct) arrive = clamp01(travelled / Math.max(1, gap - 2 * hold));
      else {
        away = clamp01(travelled / (H * 0.6));
        arrive = clamp01(1 - left / (H * 0.6));
      }
    } else if (A) {
      away = clamp01((Math.abs(probe - centers[a]) - H * 0.4) / (H * 0.6));
    } else away = 1;
    if (reduced) {
      arrive = Math.round(arrive);
      away = Math.round(away);
    }

    // 3. Iris
    const reach =
      Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 90;
    const p = (now - phaseAt) / 1000;
    let R = Infinity;
    let hold = 0; // how firmly the rim holds the sculptures
    if (phase === "closing") {
      const k = smooth(p / 0.54);
      R = reach * (1 - k);
      hold = clamp01(p / 0.22);
      if (p >= 0.54) {
        phase = "closed";
        phaseAt = now;
        closed?.();
        closed = null;
      }
    }
    if (phase === "closed") {
      R = 0;
      hold = 1;
    }
    if (phase === "opening") {
      // The rim carries the sculptures off the screen, and they return behind the new page
      R = reach * smooth(p / 0.85);
      hold = 1;
      if (p >= 0.85) {
        phase = "open";
        host.dataset.iris = "false";
      }
    }
    const covering = phase !== "open";

    // 4. Move
    const impulse = now - shock.at < 700 ? (now - shock.at) / 700 : -1;
    for (let i = 0; i < N; i++) {
      const b = body[i];
      drift(i, t, calm);
      const lag = rand(i, 7) * 0.34;
      const run = (v: number) => smooth((v - lag) / 0.66);
      let x: number, y: number, z: number, size: number;

      if (special && specialRect) {
        formation(special, specialRect, i, N, t, to);
        ({ x, y, z, size } = to);
      } else if (A) {
        formation(A, rects[a], i, N, t, from);
        const out = run(away);
        x = mix(from.x, loose.x, out);
        y = mix(from.y, loose.y, out);
        z = mix(from.z, loose.z, out);
        size = mix(from.size, loose.size, out);
        if (B && arrive > 0) {
          formation(B, rects[a + 1], i, N, t, to);
          const f = run(arrive);
          // Fly the swap as an arc, each piece on its own side
          const lift = direct ? Math.sin(f * Math.PI) : 0;
          const side = rand(i, 8) - 0.5;
          x = mix(x, to.x, f) + lift * side * W * 0.24;
          y = mix(y, to.y, f) + lift * (rand(i, 9) - 0.5) * H * 0.2;
          z = mix(z, to.z, f) + lift * 170;
          size = mix(size, to.size, f) * (1 + lift * 0.25);
        }
      } else ({ x, y, z, size } = loose);

      if (!b.seen || reduced) {
        b.x = x;
        b.y = y;
        b.z = z;
        b.seen = true;
      }
      // A drifter that wrapped around the screen starts over instead of crossing it
      if (Math.abs(y - b.y) > H * 0.85 && !covering && away > 0.9) {
        b.y = y;
        b.size = 0;
      }

      // Forces: the pointer pushes, a click sends a wave through
      let fx = (x - b.x) * 62;
      let fy = (y - b.y) * 62;
      const fz = (z - b.z) * 62;
      if (!covering) {
        const px = b.x - pointer.x;
        const py = b.y - pointer.y;
        const pd = Math.hypot(px, py) || 1;
        if (pd < 170) {
          const f = (1 - pd / 170) ** 2 * 9500;
          fx += (px / pd) * f + pointer.vx * 7;
          fy += (py / pd) * f + pointer.vy * 7;
        }
        if (impulse >= 0) {
          const sx = b.x - shock.x;
          const sy = b.y - shock.y;
          const sd = Math.hypot(sx, sy) || 1;
          const band = Math.exp(-(((sd - impulse * 620) / 90) ** 2)) * (1 - impulse);
          fx += (sx / sd) * band * 26000;
          fy += (sy / sd) * band * 26000;
        }
      }
      if (!reduced) {
        const drag = Math.exp(-dt * 11.5);
        b.vx = (b.vx + fx * dt) * drag;
        b.vy = (b.vy + fy * dt) * drag;
        b.vz = (b.vz + fz * dt) * drag;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
      }

      // 5. Room: never larger than the distance to the nearest words
      let room = size;
      if (!covering) {
        let gx = 0;
        let gy = 0;
        for (const r of words) {
          const dx = b.x < r.x ? r.x - b.x : b.x > r.x + r.w ? b.x - r.x - r.w : 0;
          const dy = b.y < r.y ? r.y - b.y : b.y > r.y + r.h ? b.y - r.y - r.h : 0;
          const d = Math.hypot(dx, dy) - 7;
          if (d < room) {
            room = Math.max(0, d);
            gx = Math.sign(b.x - r.x - r.w / 2) * (dx > 0 ? 1 : 0);
            gy = Math.sign(b.y - r.y - r.h / 2) * (dy > 0 || dx === 0 ? 1 : 0);
          }
        }
        if (room < size && !reduced) {
          const f = (1 - room / size) * 2600 * dt;
          b.vx += gx * f;
          b.vy += gy * f;
        }
      }
      // Too small to read as an object: leave it out
      if (room < 6) room = 0;
      b.size = reduced ? room : room < b.size ? room : mix(b.size, room, 1 - Math.exp(-dt * 9));

      if (hold > 0) {
        const g = (i / N) * Math.PI * 2 + now * 0.0016;
        const rr = Math.max(R, 74 + (i % 3) * 34);
        const k = 1 - Math.exp(-dt * 26 * hold);
        b.x = mix(b.x, cx + Math.cos(g) * rr, k);
        b.y = mix(b.y, cy + Math.sin(g) * rr, k);
        b.z = mix(b.z, 60, k);
        b.vx = mix(b.vx, 0, k);
        b.vy = mix(b.vy, 0, k);
        b.size = mix(b.size, Math.min(46, W * 0.075) * (R < 160 ? 0.72 : 1), k);
      }

      const speed = Math.hypot(b.vx, b.vy);
      if (!reduced) b.spin += dt * ((i % 2 ? -0.32 : 0.32) + Math.min(5, speed * 0.004) * (i % 2 ? -1 : 1));
      const o = pieces[i];
      o.visible = b.size > 0.5;
      const persp = (D - b.z) / D;
      o.position.set((b.x - W / 2) * persp, (H / 2 - b.y) * persp, b.z);
      o.scale.setScalar((b.size / UNIT) * persp);
      o.rotation.set(
        Math.sin(t * 0.5 + i * 1.1) * 0.38 + 0.2 + Math.max(-0.9, Math.min(0.9, b.vy * 0.0011)),
        Math.sin(b.spin + i * 0.75) * 0.85 + Math.max(-0.9, Math.min(0.9, b.vx * 0.0011)),
        Math.cos(t * 0.4 + i * 0.9) * 0.22,
      );
    }
    pointer.vx *= 0.86;
    pointer.vy *= 0.86;

    // 6. Draw
    renderer.clear();
    if (covering) {
      irisMat.uniforms.center.value.set(cx * dpr, (H - cy) * dpr);
      irisMat.uniforms.radius.value = R <= 0 ? -4 : R * dpr;
      renderer.render(iris, camera);
    }
    renderer.render(scene, camera);

    // 7. Hand each panel on screen the part of the canvas it covers
    panels.forEach((p, k) => {
      const { r, w, h } = frames[k];
      const top = Math.max(0, r.top);
      const bottom = Math.min(H, r.bottom);
      const left = Math.max(0, r.left);
      const right = Math.min(W, r.right);
      const show = !covering && bottom > top && right > left;
      if (!show && !p.drawn) return;
      // Only as tall as the screen; it moves along inside a longer section
      const slice = Math.min(h, Math.ceil(H * 1.2));
      const pw = Math.round(w * dpr);
      const ph = Math.round(slice * dpr);
      if (p.view.width !== pw || p.view.height !== ph) {
        p.view.width = pw;
        p.view.height = ph;
        p.view.style.height = slice + "px";
      } else p.ctx.clearRect(0, 0, pw, ph);
      p.drawn = show;
      if (!show) return;
      // A covered panel is scaled back, its canvas with it
      const sx = (w / r.width) * dpr;
      const sy = (h / r.height) * dpr;
      const start = Math.min(h - slice, ((top - r.top) * h) / r.height);
      p.view.style.transform = `translateY(${start}px)`;
      p.ctx.drawImage(
        renderer.domElement,
        left * dpr, top * dpr, (right - left) * dpr, (bottom - top) * dpr,
        (left - r.left) * sx, (top - r.top) * sy - start * dpr, (right - left) * sx, (bottom - top) * sy,
      );
    });
  };

  let raf = 0;
  let last = performance.now();
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
    last = now;
    step(now, dt);
  };
  raf = requestAnimationFrame(loop);

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    if (pointer.x > -1e3) {
      pointer.vx = Math.max(-60, Math.min(60, pointer.vx + (e.clientX - pointer.x) * 0.5));
      pointer.vy = Math.max(-60, Math.min(60, pointer.vy + (e.clientY - pointer.y) * 0.5));
    }
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  };
  const onDown = (e: PointerEvent) => {
    // Drawing with the arm should not shake everything around it
    if (reduced || (e.target as Element | null)?.closest?.(".model")) return;
    shock.x = e.clientX;
    shock.y = e.clientY;
    shock.at = performance.now();
  };
  const onLeave = () => {
    pointer.x = pointer.y = -1e4;
  };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown, { passive: true });
  document.addEventListener("pointerleave", onLeave);

  const scan = () => {
      near.clear();
      io.disconnect();
      const rings = { n: 0 };
      anchors = Array.from(document.querySelectorAll<HTMLElement>("[data-world]"), (el) => {
        const kind = el.dataset.world as Formation;
        return { el, kind, index: kind === "ring" ? rings.n++ : 0 };
      });
      texts = Array.from(document.querySelectorAll(TEXT), (el) => {
        // The words themselves, not the full width of their block
        const range = document.createRange();
        range.selectNodeContents(el);
        return { el, range };
      });
      panels = Array.from(document.querySelectorAll<HTMLElement>(PANEL), (el) => {
        const old = panels.find((p) => p.el === el);
        if (old) return old;
        const view = document.createElement("canvas");
        view.className = "swarm-view";
        view.setAttribute("aria-hidden", "true");
        view.width = view.height = 0;
        el.append(view);
        return { el, view, ctx: view.getContext("2d")!, drawn: false };
      });
      texts.forEach((w) => io.observe(w.el));
  };
  // Controls and filtered lists appear after the page does
  let again = 0;
  const mo = new MutationObserver((list) => {
    const added = list.some((m) => Array.from(m.addedNodes).some((n) => n instanceof HTMLElement && !host.contains(n) && n.className !== "swarm-view"));
    if (!added) return;
    window.clearTimeout(again);
    again = window.setTimeout(scan, 60);
  });
  mo.observe(document.body, { childList: true, subtree: true });

  return {
    scan() {
      special = null;
      scan();
    },
    gather(el) {
      special = el ? { el, kind: "ring", index: 1 } : null;
    },
    close(x, y, css) {
      cx = x;
      cy = y;
      color.setStyle(css, T.LinearSRGBColorSpace);
      irisMat.uniforms.color.value.set(color.r, color.g, color.b);
      host.dataset.iris = "true";
      phase = "closing";
      phaseAt = performance.now();
      return new Promise((done) => {
        closed = done;
      });
    },
    open() {
      if (phase === "open") return;
      phase = "opening";
      phaseAt = performance.now();
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.clearTimeout(again);
      mo.disconnect();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
      env.dispose();
      panels.forEach((p) => p.view.remove());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
