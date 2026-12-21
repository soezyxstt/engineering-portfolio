import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export function mount(host: HTMLDivElement) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3, 3, 3, -3, 0.1, 60);
  camera.position.set(0, 0, 12);
  camera.lookAt(0, 0, 0);
  const pm = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment(),
    env = pm.fromScene(room);
  scene.environment = env.texture;
  scene.environmentIntensity = 1.05;
  room.dispose();
  pm.dispose();
  const machine = new T.Group();
  scene.add(machine);
  const metal = (color: number, roughness = 0.28, metalness = 0.88) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  function add(
    parent: T.Object3D,
    g: T.BufferGeometry,
    m: T.Material,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const part = new T.Mesh(g, m);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  function plate(
    parent: T.Object3D,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    y: number,
    r = 0.045,
  ) {
    return add(parent, new RoundedBoxGeometry(w, h, d, 1, r), m, 0, y);
  }
  function disc(
    parent: T.Object3D,
    r: number,
    h: number,
    y: number,
    m: T.Material,
    x = 0,
    z = 0,
    sides = 80,
  ) {
    return add(parent, new T.CylinderGeometry(r, r, h, sides), m, x, y, z);
  }
  const layers = Array.from({ length: 5 }, () => {
    const a = new T.Group();
    machine.add(a);
    return a;
  });
  const steel = metal(0xbcbdbb, 0.24),
    bright = metal(0xffffff, 0.17),
    iron = metal(0x474947, 0.34),
    carbon = metal(0x181b1c, 0.39, 0.52),
    copper = metal(0xcc5927, 0.28, 0.7);
  function ring(
    group: T.Group,
    r: number,
    inner: number,
    y: number,
    width: number,
    material: T.Material,
  ) {
    const b = Math.min(width / 4, (r - inner) / 4, 0.025),
      low = y - width / 2,
      high = y + width / 2;
    const profile = [
      [inner, low + b],
      [inner + b, low],
      [r - b, low],
      [r, low + b],
      [r, high - b],
      [r - b, high],
      [inner + b, high],
      [inner, high - b],
      [inner, low + b],
    ];
    add(
      group,
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        96,
      ),
      material,
    );
  }
  const [housing, stator, rotor, fan, cover] = layers;
  ring(housing, 1.69, 0.35, 0, 0.48, iron);
  ring(housing, 1.72, 1.54, 0.21, 0.085, bright);
  ring(housing, 1.51, 0.34, 0.24, 0.04, carbon);
  ring(housing, 0.48, 0.17, 0.31, 0.14, steel);
  disc(housing, 0.155, 2.8, 1.25, bright);
  ring(stator, 1.53, 1.09, 0, 0.56, iron);
  for (let i = -4; i <= 4; i++) ring(stator, 1.56, 1.5, i * 0.062, 0.03, steel);
  ring(rotor, 1.05, 0.18, 0, 0.48, iron);
  ring(rotor, 0.82, 0.32, 0.24, 0.075, steel);
  ring(rotor, 0.77, 0.37, 0.28, 0.02, carbon);
  ring(rotor, 0.36, 0.17, 0.29, 0.15, bright);
  ring(fan, 0.49, 0.17, 0, 0.4, steel);
  ring(fan, 0.4, 0.17, 0.2, 0.05, iron);
  ring(cover, 1.73, 1.42, 0, 0.27, steel);
  ring(cover, 1.69, 1.48, 0.137, 0.026, iron);
  ring(cover, 1.48, 1.42, 0.14, 0.052, bright);
  ring(cover, 1.731, 1.7, 0, 0.054, carbon);
  function repeat(
    parent: T.Group,
    count: number,
    build: (group: T.Group) => void,
  ) {
    for (let i = 0; i < count; i++) {
      const g = new T.Group();
      g.rotation.y = (2 * Math.PI * i) / count;
      parent.add(g);
      build(g);
    }
  }
  repeat(housing, 64, (g) => {
    plate(g, 0.057, 0.48, 0.14, steel, 0).position.z = 1.7;
  });
  repeat(stator, 24, (g) => {
    for (let j = -3; j <= 3; j++)
      plate(g, 0.043, 0.69, 0.49, copper, 0, 0.016).position.set(
        j * 0.043,
        0,
        1.28,
      );
  });
  repeat(rotor, 32, (g) => {
    plate(g, 0.12, 0.52, 0.08, steel, 0).position.z = 1.02;
  });
  repeat(fan, 23, (g) => {
    const blade = new T.PlaneGeometry(1, 1, 8, 12),
      pos = blade.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i),
        v = pos.getY(i) + 0.5;
      pos.setXYZ(
        i,
        0.43 * v * v + u * (0.19 + v * 0.24),
        u * (0.42 - v * 0.2) + 0.07 * v * v - u * u * 0.12,
        0.45 + v * 0.83,
      );
    }
    blade.computeVertexNormals();
    steel.side = T.DoubleSide;
    add(g, blade, steel);
  });
  repeat(cover, 12, (g) => {
    disc(g, 0.089, 0.032, 0.16, carbon, 0, 1.585);
    disc(g, 0.07, 0.055, 0.18, bright, 0, 1.585);
    disc(g, 0.037, 0.012, 0.207, carbon, 0, 1.585, 6);
  });
  const rim = new T.DirectionalLight(0xfff5ec, 3);
  rim.position.set(-4, 2, -4);
  scene.add(rim);
  const key = new T.DirectionalLight(0xffffff, 2);
  key.position.set(4, 6, 4);
  scene.add(key);
  // Batch the rigid parts of each moving layer by material.
  for (const layer of layers) {
    layer.updateMatrixWorld();
    const batches = new Map<T.Material, T.BufferGeometry[]>();
    layer.traverse((part) => {
      if (!(part instanceof T.Mesh)) return;
      const geometry = part.geometry.index
        ? part.geometry.toNonIndexed()
        : part.geometry.clone();
      geometry.applyMatrix4(part.matrixWorld);
      const group = batches.get(part.material) ?? [];
      group.push(geometry);
      batches.set(part.material, group);
      part.geometry.dispose();
    });
    layer.clear();
    for (const [material, parts] of batches) {
      add(layer, mergeGeometries(parts), material);
      parts.forEach((g) => g.dispose());
    }
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stage = host.parentElement!;
  const positions = [-1.19, -0.53, 0.06, 0.61, 1.02];
  const travel = [-1.06, -0.56, -0.01, 0.7, 1.22];
  const phases = [0.06, 0.12, 0.18, 0.08, 0];
  const { clamp, smoothstep, damp } = T.MathUtils;
  let spin = 0,
    velocity = 0,
    pointer: number | null = null;
  let lastX = 0,
    lastMove = 0,
    lastFrame = 0,
    elapsed = 0;
  let frame = 0,
    visible = false,
    covered = false;
  let scrollRange = 1,
    scrollStart = 0,
    progress = 0;
  // Begin assembled only on a fresh visit. Navigation back should restore the pose.
  const entering =
    scrollY === 0 && !location.hash && !document.referrer && !reduced.matches;
  let spread = entering ? 0 : 1;
  let slowFrames = 0,
    constrained = false;
  function draw(time: number) {
    frame = 0;
    if (!visible || covered || document.hidden) {
      lastFrame = 0;
      return;
    }
    const motion = !reduced.matches;
    const dt = lastFrame ? clamp((time - lastFrame) / 1000, 0, 0.35) : 1 / 60;
    // When sustained frame time is poor, prioritize input over idle rotation.
    if (!constrained && dt > 0) {
      slowFrames = dt > 0.05 ? slowFrames + 1 : 0;
      if (slowFrames >= 5) {
        constrained = true;
        renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 0.85));
      }
    }
    lastFrame = time;
    elapsed += dt;
    const scroll = motion
      ? smoothstep(scrollY, scrollStart, scrollStart + scrollRange)
      : 0;
    progress = motion ? damp(progress, scroll, 15, dt) : 0;
    const target = host.dataset.closed === "true" ? 0 : 1;
    // A single reversible drive advances the parts in sequence along the shaft.
    spread = motion
      ? damp(spread, target, entering && elapsed < 1 ? 3.8 : 7.5, dt)
      : target;
    const drive = spread * (1 - progress);
    layers.forEach((layer, i) => {
      const fraction = smoothstep(drive, phases[i], 1);
      layer.position.y = positions[i] + travel[i] * fraction;
    });
    if (!motion) velocity = 0;
    if (pointer === null) {
      spin += (velocity * (1 - Math.exp(-5.5 * dt))) / 5.5;
      velocity *= Math.exp(-5.5 * dt);
    }
    const opening = entering && motion ? Math.exp(-elapsed * 4) : 0;
    const drift = motion ? Math.sin(elapsed * 0.35) * 0.09 : 0;
    machine.rotation.set(
      0.73 + progress * 0.32,
      spin + drift + progress * 0.76 - opening * 0.6,
      1.96 - progress * 0.32,
      "YZX",
    );
    machine.position.y = -0.44 * progress;
    machine.scale.setScalar(1 - progress * 0.12);
    const angle = motion
      ? elapsed * 0.21 + (1 - drive) * 1.1 + progress * 1.8
      : 0;
    fan.rotation.y = rotor.rotation.y = angle;
    renderer.render(scene, camera);
    const moving =
      Math.abs(progress - scroll) > 0.001 ||
      Math.abs(spread - target) > 0.001 ||
      Math.abs(velocity) > 0.01 ||
      opening > 0.001;
    if (motion && (!constrained || moving)) request();
    else lastFrame = 0;
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  // The stage is occluded during desktop previews. Resume before it fades back in.
  function updateCover() {
    covered = getComputedStyle(stage).opacity === "0";
    request();
  }
  function resume() {
    covered = false;
    request();
  }
  function onScroll() {
    if (constrained && visible && !covered && !reduced.matches) request();
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  stage.addEventListener("transitionrun", resume);
  stage.addEventListener("transitionend", updateCover);
  document.addEventListener("visibilitychange", request);
  const resize = new ResizeObserver(() => {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    scrollStart = Math.max(
      0,
      host.getBoundingClientRect().top + scrollY - innerHeight * 0.22,
    );
    scrollRange = h * 0.78;
    const size = Math.max(2.65, (3.38 * h) / w);
    camera.top = size;
    camera.bottom = -size;
    camera.right = (size * w) / h;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        constrained ? 0.85 : 1.8,
        Math.sqrt(1200000 / (w * h)),
      ),
    );
    renderer.setSize(w, h);
    request();
  });
  const observer = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible) lastFrame = 0;
    request();
  });
  const changes = new MutationObserver(request);
  changes.observe(host, { attributes: true });
  resize.observe(host);
  observer.observe(host);
  reduced.addEventListener("change", resume);
  host.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    pointer = e.pointerId;
    lastX = e.clientX;
    lastMove = e.timeStamp;
    velocity = 0;
    host.setPointerCapture(pointer);
  };
  host.onpointermove = (e) => {
    if (e.pointerId !== pointer) return;
    const delta = (e.clientX - lastX) * 0.012;
    spin += delta;
    velocity = clamp(
      (delta * 1000) / Math.max(8, e.timeStamp - lastMove),
      -5,
      5,
    );
    lastX = e.clientX;
    lastMove = e.timeStamp;
    request();
  };
  host.onlostpointercapture = (e) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    if (e.timeStamp - lastMove > 70) velocity = 0;
  };
  host.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      spin += e.key === "ArrowLeft" ? -0.3 : 0.3;
      request();
    }
  };
  host.append(renderer.domElement);
  return () => {
    window.removeEventListener("scroll", onScroll);
    stage.removeEventListener("transitionrun", resume);
    stage.removeEventListener("transitionend", updateCover);
    document.removeEventListener("visibilitychange", request);
    cancelAnimationFrame(frame);
    resize.disconnect();
    observer.disconnect();
    changes.disconnect();
    reduced.removeEventListener("change", resume);
    host.onpointerdown =
      host.onpointermove =
      host.onlostpointercapture =
      host.onkeydown =
        null;
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    env.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
