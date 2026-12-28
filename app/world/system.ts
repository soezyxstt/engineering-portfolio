import * as T from "three";
import { ArmRig, MM } from "./arm";
import type { Beads } from "./beads";
import { alu, box, carbon, clamp01, copper, damp, iron, mesh, mix, rand, ring, rod, smooth, steel, TAU } from "./kit";
import { white } from "./letters";
import type { Frame, Station } from "./station";
import { person } from "./tower";

// How a project fits together, as a map. Every part of the architecture is a thing that shows
// what it does, and what runs between the parts runs along the lines. The page decides what is
// told with data-mode:
//   story      the parts lie apart, then they are joined, then it runs
//   parts      one part at a time
//   decisions  the parts a decision is about
//   all        everything runs

/** Puts one bead of a part: middle, size, tone, 0 cube or 1 sphere */
type Put = (x: number, y: number, z: number, sx: number, sy: number, sz: number, tone?: number, round?: number) => void;
type Alive = { tick?: (t: number, dt: number) => void; dots?: (t: number, put: Put) => void };
type Make = (g: T.Group) => Alive | void;

const paper = white;
const grey = new T.MeshStandardMaterial({ color: 0xc9c7bf, roughness: 0.7 });

/** A drawn page: blocks of [x, y, width, height, material] in shares of the page, from the top left */
type Block = readonly [number, number, number, number, T.Material?];
function page(g: T.Group, w: number, h: number, at: readonly [number, number, number], blocks: readonly Block[], turn = 0) {
  const p = new T.Group();
  p.position.set(...at);
  p.rotation.y = turn;
  p.add(box(w, h, 0.05, paper));
  for (const [x, y, bw, bh, mat = grey] of blocks) {
    p.add(box(bw * w, bh * h, 0.025, mat, [(x + bw / 2 - 0.5) * w, (0.5 - y - bh / 2) * h, 0.034]));
  }
  g.add(p);
  return p;
}
const stand = (g: T.Group, x: number, z: number, h: number) => g.add(rod(0.025, h, steel, [x, h / 2, z]), rod(0.14, 0.03, iron, [x, 0.015, z]));
const someone = (g: T.Group, coat: T.Material, x: number, z: number, size: number, turn = 0) => {
  const p = person(coat, carbon, false);
  p.o.position.set(x, 0, z);
  p.o.scale.setScalar(size);
  p.o.rotation.y = turn;
  g.add(p.o);
  return p;
};
const discs = (g: T.Group, x: number, z: number, r: number) => {
  for (let k = 0; k < 3; k++) {
    g.add(rod(r, 0.2, alu, [x, 0.12 + k * 0.26, z], undefined, 48), ring(r + 0.004, 0.012, copper, [x, 0.12 + k * 0.26, z]));
  }
};

const KINDS = {
  /** Web, desktop and phone */
  devices(g) {
    page(g, 0.92, 0.6, [-0.08, 0.72, -0.2], [[0.05, 0.08, 0.9, 0.08, iron], [0.05, 0.26, 0.5, 0.08], [0.05, 0.42, 0.42, 0.06], [0.05, 0.54, 0.46, 0.06], [0.62, 0.26, 0.32, 0.36, copper], [0.05, 0.74, 0.22, 0.12, copper]]);
    stand(g, -0.08, -0.22, 0.42);
    g.add(box(0.52, 0.03, 0.34, alu, [-0.28, 0.05, 0.3]));
    page(g, 0.5, 0.32, [-0.28, 0.23, 0.13], [[0.08, 0.14, 0.5, 0.12], [0.08, 0.38, 0.7, 0.1], [0.08, 0.6, 0.6, 0.1]]);
    page(g, 0.2, 0.4, [0.36, 0.24, 0.3], [[0.12, 0.08, 0.76, 0.24, copper], [0.12, 0.4, 0.6, 0.06], [0.12, 0.52, 0.7, 0.06], [0.12, 0.76, 0.76, 0.12, iron]], -0.25);
  },
  /** What people see on top, the rules in the middle, the records below. Requests go down and up. */
  app(g) {
    for (const [k, y] of [0.12, 0.46, 0.8].entries()) g.add(box(0.92, 0.05, 0.72, k === 1 ? iron : alu, [0, y, 0]));
    for (const x of [-0.42, 0.42]) for (const z of [-0.32, 0.32]) g.add(rod(0.016, 0.7, steel, [x, 0.46, z]));
    g.add(box(0.4, 0.03, 0.4, copper, [-0.2, 0.84, 0]), box(0.3, 0.03, 0.1, iron, [0.24, 0.84, -0.18]), box(0.3, 0.03, 0.1, paper, [0.24, 0.84, 0]), box(0.3, 0.03, 0.1, paper, [0.24, 0.84, 0.18]));
    for (const x of [-0.24, 0, 0.24]) g.add(box(0.17, 0.13, 0.4, x ? alu : copper, [x, 0.55, 0]));
    for (const x of [-0.24, 0, 0.24]) g.add(rod(0.1, 0.14, steel, [x, 0.215, 0]));
    return {
      dots(t, put) {
        for (let k = 0; k < 6; k++) {
          const u = (t * 0.3 + k / 6) % 1;
          const down = k % 2;
          const d = 0.07 * smooth(Math.min(u, 1 - u) * 8);
          put(-0.36 + (k / 5) * 0.72, mix(0.16, 0.8, down ? 1 - u : u), 0.42, d, d, d, down ? 1 : -1, 0);
        }
      },
    };
  },
  /** Records, and a search that finds the closest pieces of the material */
  knowledge(g) {
    discs(g, -0.3, 0, 0.26);
    const n = 90;
    const at = Array.from({ length: n }, (_, k) => {
      const v = new T.Vector3(rand(k, 1) - 0.5, rand(k, 2) - 0.5, rand(k, 3) - 0.5);
      return v.normalize().multiplyScalar(0.4 * Math.cbrt(rand(k, 5))).add(new T.Vector3(0.32, 0.62, 0));
    });
    const q = new T.Vector3();
    return {
      dots(t, put) {
        q.set(0.32 + Math.sin(t * 0.5) * 0.22, 0.62 + Math.sin(t * 0.37) * 0.2, Math.cos(t * 0.43) * 0.2);
        put(q.x, q.y, q.z, 0.09, 0.09, 0.09, -1, 1);
        for (const v of at) {
          const near = smooth(1.6 - v.distanceTo(q) / 0.13);
          const d = 0.036 + near * 0.034;
          put(v.x, v.y, v.z, d, d, d, near, 1);
        }
      },
    };
  },
  /** Reads what was found, and answers */
  tutor(g) {
    const nodes = Array.from({ length: 11 }, (_, k) => {
      const y = 1 - ((k + 0.5) / 11) * 2;
      const r = Math.sqrt(1 - y * y);
      return new T.Vector3(Math.cos(k * 2.4) * r * 0.27 - 0.24, 0.62 + y * 0.27, Math.sin(k * 2.4) * r * 0.27);
    });
    nodes.forEach((a, i) => nodes.forEach((b, j) => {
      if (j <= i || a.distanceTo(b) > 0.34) return;
      const d = b.clone().sub(a);
      const m = rod(0.008, d.length(), steel, [0, 0, 0], undefined, 8);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      g.add(m);
    }));
    stand(g, -0.24, 0, 0.34);
    page(g, 0.5, 0.32, [0.3, 0.86, 0.08], [[0.1, 0.2, 0.8, 0.14, copper], [0.1, 0.44, 0.66, 0.12], [0.1, 0.66, 0.5, 0.12]], -0.15);
    page(g, 0.42, 0.2, [0.26, 0.4, 0.16], [[0.1, 0.34, 0.7, 0.26, iron]], -0.15);
    stand(g, 0.3, 0, 0.7);
    return {
      dots(t, put) {
        nodes.forEach((v, k) => {
          const on = Math.max(0, Math.sin(t * 2.2 - k * 0.7)) ** 4;
          const d = 0.075 + on * 0.035;
          put(v.x, v.y, v.z, d, d, d, on, 1);
        });
      },
    };
  },
  /** Somebody teaches, others learn */
  class(g) {
    page(g, 0.86, 0.56, [0.06, 0.66, -0.34], [[0.08, 0.14, 0.4, 0.07, iron], [0.08, 0.3, 0.3, 0.05], [0.08, 0.42, 0.34, 0.05], [0.56, 0.62, 0.08, 0.24, copper], [0.68, 0.44, 0.08, 0.42, copper], [0.8, 0.24, 0.08, 0.62, copper]]);
    stand(g, 0.06, -0.38, 0.4);
    const p = someone(g, carbon, -0.42, -0.1, 0.66, 0.5);
    for (const [k, x] of [-0.16, 0.16, 0.44].entries()) someone(g, white, x, 0.34, 0.46, Math.PI + (k - 1) * 0.15);
    return { tick: (t) => void (p.arm.rotation.x = -1.5 + Math.sin(t * 1.3) * 0.4) };
  },
  /** Four kinds of site out of the same parts */
  templates(g) {
    const kinds: Block[][] = [
      [[0.2, 0.12, 0.6, 0.3, copper], [0.3, 0.52, 0.4, 0.06], [0.24, 0.64, 0.52, 0.06], [0.34, 0.8, 0.32, 0.1, iron]],
      [[0.08, 0.1, 0.84, 0.14, iron], [0.08, 0.32, 0.24, 0.24], [0.38, 0.32, 0.24, 0.24, copper], [0.68, 0.32, 0.24, 0.24], [0.08, 0.64, 0.24, 0.24], [0.38, 0.64, 0.24, 0.24], [0.68, 0.64, 0.24, 0.24]],
      [[0.08, 0.1, 0.84, 0.36, copper], [0.08, 0.54, 0.5, 0.07], [0.72, 0.54, 0.2, 0.07, iron], [0.08, 0.68, 0.5, 0.07], [0.72, 0.68, 0.2, 0.07, iron], [0.08, 0.82, 0.5, 0.07], [0.72, 0.82, 0.2, 0.07, iron]],
      [[0.08, 0.1, 0.38, 0.8], [0.54, 0.1, 0.38, 0.22, copper], [0.54, 0.4, 0.38, 0.07], [0.54, 0.54, 0.38, 0.07], [0.54, 0.76, 0.38, 0.12, iron]],
    ];
    kinds.forEach((k, i) => {
      const [x, z] = [i % 2 ? 0.29 : -0.29, i < 2 ? -0.26 : 0.26];
      page(g, 0.48, 0.58, [x, i < 2 ? 0.86 : 0.36, z], k);
      if (i < 2) stand(g, x, z - 0.04, 0.58);
    });
  },
  /** Look around, ask, book */
  path(g) {
    for (let k = 0; k < 3; k++) g.add(box(0.3, 0.14 + k * 0.17, 0.5, k === 2 ? copper : alu, [-0.34 + k * 0.34, 0.07 + k * 0.085, 0]));
    page(g, 0.34, 0.42, [0.34, 0.78, -0.16], [[0.14, 0.14, 0.72, 0.1], [0.14, 0.34, 0.5, 0.1], [0.14, 0.64, 0.72, 0.2, copper]]);
    const p = someone(g, white, 0, 0.06, 0.46, Math.PI / 2);
    return {
      tick(t) {
        const u = (t * 0.28) % 1;
        const k = Math.min(2, Math.floor(u * 3));
        const e = smooth(((u * 3) % 1) * 2 - 1) * (k < 2 ? 1 : 0);
        p.o.position.set(-0.34 + (k + e) * 0.34, 0.14 + (k + e) * 0.17 + Math.sin(e * Math.PI) * 0.09, 0.06);
      },
    };
  },
  /** One desk for every site */
  portal(g) {
    page(g, 1, 0.72, [0, 0.72, -0.12], [[0, 0, 0.2, 1, iron], [0.26, 0.08, 0.68, 0.1], ...[0, 1, 2].map((k): Block => [0.26, 0.28 + k * 0.22, 0.44, 0.14])]);
    for (const x of [-0.36, 0.36]) stand(g, x, -0.14, 0.4);
    const knobs = [0, 1, 2].map((k) => {
      const y = 0.72 + (0.5 - 0.35 - k * 0.22) * 0.72;
      g.add(box(0.17, 0.08, 0.02, iron, [0.32, y, -0.082]));
      const m = mesh(new T.SphereGeometry(0.04, 20, 14), copper, [0.32, y, -0.06]);
      g.add(m);
      return m;
    });
    return { tick: (t) => knobs.forEach((m, k) => (m.position.x = 0.32 + 0.045 * Math.tanh(Math.sin(t * 0.8 + k * 2) * 6))) };
  },
  /** One account opens the door */
  lock(g) {
    g.add(box(0.56, 0.46, 0.24, copper, [-0.08, 0.27, -0.1]));
    g.add(mesh(new T.TorusGeometry(0.18, 0.04, 14, 40, Math.PI), steel, [-0.08, 0.56, -0.1]));
    for (const x of [-0.26, 0.1]) g.add(rod(0.04, 0.1, steel, [x, 0.52, -0.1]));
    g.add(rod(0.05, 0.02, carbon, [-0.08, 0.32, 0.025], [Math.PI / 2, 0, 0]), box(0.04, 0.13, 0.02, carbon, [-0.08, 0.24, 0.025]));
    const key = new T.Group();
    key.add(ring(0.1, 0.025, steel, [0, 0, 0.36], [0, Math.PI / 2, 0]), rod(0.02, 0.28, steel, [0, 0, 0.12], [Math.PI / 2, 0, 0]), box(0.02, 0.08, 0.03, steel, [0, -0.05, 0.02]), box(0.02, 0.06, 0.03, steel, [0, -0.04, 0.08]));
    g.add(key);
    return {
      tick(t) {
        const u = (t * 0.25) % 1;
        const into = smooth(u * 4) - smooth(u * 4 - 3);
        key.position.set(-0.08, 0.32, 0.22 - into * 0.17);
        key.rotation.z = (smooth(u * 4 - 1.1) - smooth(u * 4 - 2.4)) * 1.5;
      },
    };
  },
  /** Agenda, photos and news */
  site(g) {
    page(g, 1.04, 0.72, [0, 0.74, -0.16], [[0.04, 0.06, 0.92, 0.09, iron], [0.04, 0.22, 0.5, 0.42, copper], [0.6, 0.22, 0.36, 0.18], [0.6, 0.46, 0.36, 0.18], [0.04, 0.72, 0.28, 0.2], [0.36, 0.72, 0.28, 0.2], [0.68, 0.72, 0.28, 0.2]]);
    stand(g, 0, -0.2, 0.42);
    page(g, 0.36, 0.34, [0.3, 0.2, 0.3], [[0, 0, 1, 0.22, copper], ...Array.from({ length: 12 }, (_, k): Block => [0.1 + (k % 4) * 0.21, 0.32 + Math.floor(k / 4) * 0.21, 0.14, 0.13, k === 6 ? iron : grey])], -0.12);
  },
  /** Four groups of finalists, and the box for the votes */
  vote(g) {
    for (let k = 0; k < 4; k++) {
      const x = -0.39 + k * 0.26;
      g.add(rod(0.11, 0.22, alu, [x, 0.11, -0.28]));
      const p = someone(g, k % 2 ? carbon : white, x, -0.28, 0.56);
      p.o.position.y = 0.22;
    }
    g.add(box(0.46, 0.34, 0.3, iron, [0, 0.18, 0.26]), box(0.24, 0.012, 0.035, carbon, [0, 0.357, 0.26]));
    const card = box(0.17, 0.2, 0.012, copper);
    g.add(card);
    return {
      tick(t) {
        const u = (t * 0.45) % 1;
        card.position.set(0, mix(0.86, 0.26, smooth(u * 1.3)), 0.26);
        card.visible = u < 0.8;
      },
    };
  },
  /** Fields that fill up */
  form(g) {
    page(g, 0.7, 0.92, [-0.06, 0.52, -0.08], [[0.1, 0.07, 0.6, 0.07, iron], ...[0, 1, 2, 3].map((k): Block => [0.24, 0.24 + k * 0.17, 0.64, 0.09])]);
    const ticks = [0, 1, 2, 3].map((k) => {
      const m = box(0.075, 0.075, 0.04, copper, [-0.31, 0.52 + (0.5 - 0.285 - k * 0.17) * 0.92, -0.04]);
      g.add(m);
      return m;
    });
    const pen = new T.Group();
    pen.add(rod(0.022, 0.32, iron, [0, 0.2, 0]), mesh(new T.ConeGeometry(0.022, 0.06, 16).rotateX(Math.PI), copper, [0, 0.01, 0]));
    pen.rotation.set(0.6, 0, -0.5);
    g.add(pen);
    return {
      tick(t) {
        const at = (t * 0.7) % 5.5;
        ticks.forEach((m, k) => m.scale.setScalar(Math.max(0.001, smooth(at - k))));
        const k = Math.min(3, Math.floor(at));
        pen.position.set(-0.05 + Math.sin(t * 5) * 0.12, 0.52 + (0.5 - 0.285 - k * 0.17) * 0.92, 0.02);
      },
    };
  },
  /** The two links of the robot */
  arm(g) {
    const rig = new ArmRig();
    rig.group.scale.setScalar(0.34);
    rig.group.position.set(-0.05, 0.02, 0.1);
    g.add(rig.group);
    return {
      tick(t, dt) {
        rig.aim((70 + Math.cos(t * 0.9) * 40) * MM, (-60 + Math.sin(t * 0.9) * 40) * MM, 1);
        rig.set(0, dt, true);
      },
    };
  },
  /** The controller, and the trapezoid of the speed it asks for */
  chip(g) {
    g.add(box(0.56, 0.05, 0.92, carbon, [0, 0.08, 0]), box(0.36, 0.06, 0.4, steel, [0, 0.13, -0.18]), box(0.12, 0.05, 0.1, alu, [0, 0.12, 0.42]));
    for (const x of [-0.25, 0.25]) for (let k = 0; k < 9; k++) g.add(box(0.03, 0.1, 0.03, copper, [x, 0.05, -0.38 + k * 0.095]));
    return {
      dots(t, put) {
        for (let k = 0; k < 44; k++) {
          const u = k / 43;
          const v = Math.min(1, u * 4, (1 - u) * 4);
          const on = clamp01(1 - Math.abs(((t * 0.35) % 1.2) - u) * 9);
          const d = 0.028 + on * 0.035;
          put(-0.42 + u * 0.84, 0.52 + v * 0.38, -0.1, d, d, d, on > 0.2 ? 1 : -0.8, 1);
        }
      },
    };
  },
  /** One layout of the packet, read the same on both sides */
  packet(g) {
    for (const x of [-0.42, 0.42]) g.add(box(0.05, 0.56, 0.5, alu, [x, 0.3, 0]), box(0.02, 0.2, 0.3, copper, [x * 0.94, 0.36, 0]));
    return {
      dots(t, put) {
        const wide = [0.07, 0.05, 0.13, 0.13, 0.09, 0.05];
        for (let row = 0; row < 2; row++) {
          let x = ((t * 0.3 + row * 0.5) % 1) * 1.5 - 1;
          wide.forEach((w, k) => {
            const mid = x + w / 2;
            if (Math.abs(mid) < 0.37) put(mid, 0.36, 0, w * 0.86, 0.15, 0.22, k === 0 ? 1 : k === 5 ? -1 : k % 2 ? 0 : 0.35);
            x += w;
          });
        }
      },
    };
  },
  /** Controls on one side, live values on the other */
  hmi(g) {
    page(g, 1.06, 0.74, [0, 0.74, -0.14], [[0, 0, 1, 0.12, iron], [0.05, 0.22, 0.2, 0.14, copper], [0.05, 0.44, 0.2, 0.14], [0.05, 0.66, 0.2, 0.14], [0.32, 0.88, 0.62, 0.02, iron], [0.32, 0.22, 0.01, 0.66, iron]]);
    stand(g, 0, -0.18, 0.42);
    return {
      dots(t, put) {
        for (let k = 0; k < 40; k++) {
          const x = -0.17 + (k / 39) * 0.62;
          const a = k * 0.24 - t * 1.6;
          put(x, 0.7 + Math.sin(a) * 0.15, -0.085, 0.024, 0.024, 0.024, 1, 1);
          put(x, 0.7 + Math.sin(a - 0.35) * 0.13, -0.09, 0.02, 0.02, 0.02, -1, 1);
        }
      },
    };
  },
  /** Rows of a recording become a comparison */
  analysis(g) {
    for (let k = 0; k < 4; k++) page(g, 0.46, 0.56, [-0.28 + k * 0.03, 0.32 + k * 0.02, 0.16 - k * 0.1], Array.from({ length: 5 }, (_, r): Block => [0.1, 0.12 + r * 0.16, 0.8, 0.07, r ? grey : iron]));
    g.add(box(0.46, 0.03, 0.4, iron, [0.32, 0.03, 0]));
    for (const [k, h] of [0.72, 0.44, 0.62, 0.36].entries()) g.add(box(0.08, h, 0.2, k % 2 ? copper : alu, [0.16 + k * 0.105, 0.04 + h / 2, 0]));
  },
  /** A page that is put together by an editor */
  editor(g) {
    page(g, 0.8, 0.9, [0, 0.54, -0.14], [[0.08, 0.06, 0.84, 0.05, iron]]);
    const parts = [box(0.62, 0.2, 0.04, copper), box(0.62, 0.12, 0.04, grey), box(0.62, 0.16, 0.04, iron)];
    g.add(...parts);
    const p = someone(g, carbon, 0.4, 0.3, 0.6, Math.PI + 0.5);
    p.arm.rotation.x = -1.7;
    return {
      tick(t) {
        const slot = [0.78, 0.55, 0.3];
        const u = (t * 0.3) % 3;
        const turn = Math.floor(u);
        const e = smooth((u % 1) * 1.6);
        parts.forEach((m, k) => {
          const [a, b] = [(k + turn) % 3, (k + turn + 1) % 3];
          m.position.set(0, mix(slot[a], slot[b], e), -0.09 + (a > b ? Math.sin(e * Math.PI) * 0.2 : 0));
        });
      },
    };
  },
  /** Tables, and the pictures next to them */
  media(g) {
    discs(g, -0.28, 0, 0.27);
    for (let k = 0; k < 3; k++) page(g, 0.42, 0.32, [0.28, 0.24 + k * 0.3, 0.16 - k * 0.14], [[0.08, 0.1, 0.84, 0.8, k === 1 ? copper : grey], [0.18, 0.5, 0.3, 0.4, iron]]);
  },
  data(g) {
    discs(g, 0, 0, 0.36);
    return {
      dots(t, put) {
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * TAU + t * 0.4;
          const y = 0.12 + (k % 3) * 0.26;
          put(Math.cos(a) * 0.44, y, Math.sin(a) * 0.44, 0.05, 0.05, 0.05, k % 4 ? 0 : 1);
        }
      },
    };
  },
  /** Files, messages, dates */
  services(g) {
    for (const [x, y, z] of [[-0.34, 0.14, 0.1], [-0.06, 0.14, 0.1], [-0.2, 0.4, 0.1]]) g.add(box(0.25, 0.25, 0.25, alu, [x, y, z]), box(0.26, 0.04, 0.26, copper, [x, y, z]));
    const bell = new T.Group();
    const cut = [[0.03, 0.22], [0.08, 0.2], [0.11, 0.1], [0.13, 0.03], [0.18, 0]].map(([x, y]) => new T.Vector2(x, y));
    const cup = new T.Mesh(new T.LatheGeometry(cut, 32).translate(0, -0.22, 0), new T.MeshStandardMaterial({ color: 0xc4491b, roughness: 0.3, metalness: 0.7, side: T.DoubleSide }));
    cup.castShadow = true;
    bell.add(cup, mesh(new T.SphereGeometry(0.04, 16, 12), iron, [0, -0.23, 0]));
    bell.position.set(0.32, 0.92, -0.1);
    g.add(bell);
    page(g, 0.36, 0.38, [0.3, 0.28, 0.12], [[0, 0, 1, 0.24, iron], ...Array.from({ length: 9 }, (_, k): Block => [0.12 + (k % 3) * 0.27, 0.34 + Math.floor(k / 3) * 0.2, 0.2, 0.13, k === 4 ? copper : grey])]);
    return { tick: (t) => void (bell.rotation.z = Math.sin(t * 9) * 0.3 * Math.max(0, Math.sin(t * 0.9)) ** 6) };
  },
  /** The same box in the workshop and in the world */
  containers(g) {
    for (const [k, [x, y, z]] of [[-0.02, 0.17, 0.2], [0.02, 0.17, -0.2], [0, 0.48, 0]].entries()) {
      g.add(box(0.9, 0.29, 0.34, k === 2 ? copper : k ? alu : iron, [x, y, z]));
      for (let j = 0; j < 9; j++) g.add(box(0.025, 0.24, 0.36, k === 2 ? copper : k ? alu : iron, [x - 0.4 + j * 0.1, y, z]));
    }
  },
  /** Who stands for election, and equal bars, because no result is told here */
  candidates(g) {
    for (const [k, x] of [-0.34, 0].entries()) {
      page(g, 0.3, 0.42, [x, 0.7, -0.26], [[0.1, 0.72, 0.8, 0.08, iron], [0.1, 0.84, 0.5, 0.06]]);
      const p = someone(g, k ? carbon : white, x, -0.18, 0.36);
      p.o.position.y = 0.56;
      stand(g, x, -0.3, 0.52);
    }
    for (let k = 0; k < 3; k++) g.add(box(0.08, 0.5, 0.12, k === 1 ? copper : alu, [0.24 + k * 0.11, 0.28, -0.1]));
    page(g, 0.76, 0.3, [-0.04, 0.2, 0.28], [[0.06, 0.18, 0.5, 0.16, iron], [0.06, 0.46, 0.8, 0.12], [0.06, 0.68, 0.7, 0.12]]);
  },
  /** Parts on a belt, and the sensor that sees them */
  belt(g) {
    g.add(box(1.04, 0.07, 0.36, carbon, [0, 0.36, 0]));
    for (const x of [-0.5, 0.5]) g.add(rod(0.05, 0.4, steel, [x, 0.36, 0], [Math.PI / 2, 0, 0]));
    for (const x of [-0.4, 0.4]) for (const z of [-0.14, 0.14]) g.add(rod(0.02, 0.34, alu, [x, 0.17, z]));
    g.add(rod(0.02, 0.7, alu, [0.1, 0.35, -0.3]), box(0.1, 0.1, 0.26, iron, [0.1, 0.7, -0.22]));
    const lamp = mesh(new T.SphereGeometry(0.045, 20, 14), copper, [0.1, 0.8, -0.22]);
    g.add(lamp);
    return {
      tick: (t) => lamp.scale.setScalar(0.6 + 0.9 * smooth(1 - Math.abs((((t * 0.2 + 0.4) * 4) % 1) - 0.5) * 5)),
      dots(t, put) {
        for (let k = 0; k < 4; k++) {
          const u = (t * 0.2 + k / 4) % 1;
          put(-0.5 + u, 0.46, 0, 0.13, 0.13, 0.13, k % 2 ? 2 : 1, k % 2);
        }
      },
    };
  },
  /** Takes every message and hands it to whoever listens */
  broker(g) {
    g.add(rod(0.2, 0.5, alu, [0, 0.27, 0], undefined, 6), ring(0.4, 0.014, copper, [0, 0.62, 0]), mesh(new T.SphereGeometry(0.15, 32, 24), copper, [0, 0.62, 0]));
    return {
      dots(t, put) {
        for (let k = 0; k < 36; k++) {
          const a = ((k % 9) / 9) * TAU;
          const u = (t * 0.4 + Math.floor(k / 9) / 4) % 1;
          const r = k % 2 ? mix(0.15, 0.5, u) : mix(0.5, 0.15, u);
          const d = 0.05 * Math.sin(u * Math.PI);
          put(Math.cos(a) * r, 0.62, Math.sin(a) * r, d, d, d, k % 2 ? 1 : -1, 1);
        }
      },
    };
  },
  /** Pages and news from the editor */
  cms(g) {
    page(g, 0.96, 0.74, [0, 0.74, -0.16], [[0.04, 0.06, 0.92, 0.1, iron], [0.04, 0.24, 0.92, 0.26, copper], [0.04, 0.58, 0.28, 0.2], [0.36, 0.58, 0.28, 0.2], [0.68, 0.58, 0.28, 0.2], [0.04, 0.84, 0.28, 0.05], [0.36, 0.84, 0.28, 0.05], [0.68, 0.84, 0.28, 0.05]]);
    stand(g, 0, -0.2, 0.42);
    page(g, 0.24, 0.44, [0.3, 0.26, 0.28], [[0.1, 0.06, 0.8, 0.08, iron], [0.1, 0.2, 0.8, 0.26, copper], [0.1, 0.54, 0.8, 0.07], [0.1, 0.68, 0.6, 0.07]], -0.15);
  },
  /** Teams with their records, and an organizer who looks after them */
  teams(g) {
    page(g, 0.7, 0.62, [0.14, 0.72, -0.34], [[0, 0, 1, 0.16, iron], ...[0, 1, 2].map((k): Block => [0.08, 0.26 + k * 0.23, 0.14, 0.14, copper]), ...[0, 1, 2].map((k): Block => [0.3, 0.29 + k * 0.23, 0.6, 0.08])]);
    stand(g, 0.14, -0.38, 0.42);
    const p = someone(g, carbon, -0.42, -0.16, 0.62, 0.6);
    for (let k = 0; k < 6; k++) someone(g, k < 3 ? white : steel, -0.3 + (k % 3) * 0.16 + (k < 3 ? 0 : 0.36), k < 3 ? 0.34 : 0.14, 0.34, Math.PI);
    return { tick: (t) => void (p.arm.rotation.x = -1.4 + Math.sin(t * 1.1) * 0.35) };
  },
  /** One text with all of the model in it. A line changes now and then. */
  document(g) {
    g.add(box(0.84, 1.02, 0.05, carbon, [0, 0.6, -0.1], [-0.12, 0, 0]), box(0.9, 0.06, 0.24, alu, [0, 0.04, -0.04]));
    return {
      dots(t, put) {
        for (let k = 0; k < 11; k++) {
          const deep = k === 0 || k === 10 ? 0 : k % 4 === 1 ? 1 : 2;
          const at = Math.floor(t * 0.7) % 11 === k ? 1 : 0;
          const long = deep ? 0.22 + rand(k + (at ? Math.floor(t * 6) : 0), 12) * 0.3 : 0.06;
          const y = 0.98 - k * 0.075;
          put(-0.34 + deep * 0.08 + long / 2, y, -0.066 + (0.6 - y) * 0.12 + at * 0.03, long, 0.034, 0.03, at || deep === 1 ? 1 : 2);
        }
      },
    };
  },
  /** Two sides of a law, weighed until they agree */
  scales(g) {
    g.add(rod(0.26, 0.05, iron, [0, 0.03, 0]), rod(0.03, 0.86, steel, [0, 0.46, 0]), mesh(new T.SphereGeometry(0.055, 24, 16), copper, [0, 0.9, 0]));
    const beam = new T.Group();
    beam.position.y = 0.86;
    beam.add(box(0.96, 0.035, 0.05, alu));
    g.add(beam);
    const pans = [-0.44, 0.44].map((x) => {
      const pan = new T.Group();
      pan.add(rod(0.2, 0.025, alu, [0, -0.42, 0]), rod(0.008, 0.42, steel, [0, -0.21, 0]), x < 0 ? box(0.17, 0.17, 0.17, copper, [0, -0.32, 0]) : mesh(new T.SphereGeometry(0.105, 24, 16), iron, [0, -0.31, 0]));
      g.add(pan);
      return { pan, x };
    });
    return {
      tick(t) {
        const u = t % 7;
        const a = 0.32 * Math.exp(-u * 0.8) * Math.cos(u * 3.4);
        beam.rotation.z = a;
        for (const { pan, x } of pans) pan.position.set(x * Math.cos(a), 0.86 + x * Math.sin(a), 0);
      },
    };
  },
  /** The model runs: a spinning wheel goes around its post */
  gyro(g) {
    g.add(rod(0.26, 0.05, carbon, [0, 0.03, 0]), rod(0.03, 0.74, carbon, [0, 0.4, 0]), mesh(new T.SphereGeometry(0.05, 24, 16), copper, [0, 0.78, 0]));
    const around = new T.Group();
    around.position.y = 0.78;
    const wheel = new T.Group();
    wheel.position.x = 0.3;
    wheel.add(ring(0.32, 0.035, alu, [0, 0, 0], [0, Math.PI / 2, 0]), box(0.09, 0.1, 0.12, copper, [0, 0.32, 0]));
    for (let k = 0; k < 3; k++) wheel.add(rod(0.012, 0.62, steel, [0, 0, 0], [(k / 3) * Math.PI, 0, 0]));
    around.add(wheel, rod(0.018, 0.44, steel, [0.2, 0, 0], [0, 0, Math.PI / 2]));
    g.add(around);
    return {
      tick(t) {
        wheel.rotation.x = t * 5;
        around.rotation.y = -t * 0.5;
      },
    };
  },
  /** The model on the screen, and what students may change beside it */
  studio(g) {
    page(g, 1.02, 0.7, [0.04, 0.72, -0.2], [[0, 0, 1, 0.1, iron], [0.66, 0.1, 0.012, 0.9, iron], [0.72, 0.8, 0.22, 0.12, copper]]);
    stand(g, 0.04, -0.24, 0.4);
    const wheel = ring(0.17, 0.022, copper, [-0.17, 0.72, -0.13], [0, 0, 0]);
    g.add(wheel, rod(0.014, 0.4, iron, [-0.17, 0.55, -0.15]));
    const knobs = [0, 1, 2].map((k) => {
      const y = 0.92 - k * 0.12;
      g.add(box(0.24, 0.016, 0.02, iron, [0.41, y, -0.165]));
      const m = mesh(new T.SphereGeometry(0.032, 20, 14), copper, [0.4, y, -0.14]);
      g.add(m);
      return m;
    });
    someone(g, white, -0.4, 0.26, 0.62, Math.PI - 0.5).arm.rotation.x = -1.4;
    return {
      tick(t) {
        knobs.forEach((m, k) => (m.position.x = 0.41 + 0.09 * Math.sin(t * (0.5 + k * 0.23) + k * 2)));
        wheel.scale.setScalar(1 + 0.25 * Math.sin(t * 0.5));
      },
    };
  },
  /** A question in plain words, and an answer that comes as a few lines */
  chat(g) {
    page(g, 0.66, 0.3, [-0.12, 1, -0.2], [[0.08, 0.22, 0.8, 0.16, iron], [0.08, 0.56, 0.5, 0.16, iron]]);
    g.add(box(0.7, 0.42, 0.05, copper, [0.12, 0.58, -0.08]));
    page(g, 0.36, 0.16, [-0.24, 0.24, 0.06], [[0.12, 0.36, 0.76, 0.28, iron]]);
    stand(g, 0.38, -0.2, 0.9);
    stand(g, -0.38, -0.24, 0.9);
    return {
      dots(t, put) {
        const u = (t * 0.35) % 1.5;
        for (let k = 0; k < 4; k++) {
          const long = (0.52 - k * 0.09) * smooth(u * 4 - k * 0.8);
          put(-0.16 + long / 2, 0.71 - k * 0.088, -0.045, long, 0.04, 0.03, 2);
        }
      },
    };
  },
  /** The class answers first. Then the right one lights up. */
  question(g) {
    page(g, 1, 0.7, [0, 0.8, -0.36], [[0.05, 0.1, 0.36, 0.7, iron], [0.48, 0.1, 0.46, 0.1, iron]]);
    for (const x of [-0.36, 0.36]) stand(g, x, -0.4, 0.5);
    const bars = [0, 1, 2].map((k) => {
      const m = box(0.46, 0.1, 0.04, grey, [0.22, 0.9 - k * 0.15, -0.31]);
      g.add(m);
      return m;
    });
    const all = [0, 1, 2, 3, 4].map((k) => someone(g, k % 2 ? white : steel, -0.42 + k * 0.21, k % 2 ? 0.42 : 0.18, 0.44, Math.PI));
    return {
      tick(t) {
        const u = (t * 0.2) % 1;
        bars[2].material = u > 0.55 ? copper : grey;
        all.forEach((p, k) => (p.arm.rotation.x = -2.7 * smooth(u * 9 - 1 - k * 0.5) * (1 - smooth(u * 9 - 5))));
      },
    };
  },
} satisfies Record<string, Make>;

/** In the order of `architecture` in projects.ts: what it is, and where it stands */
type Node = readonly [kind: keyof typeof KINDS, x: number, z: number];
type Plan = { nodes: readonly Node[]; links: readonly (readonly [from: number, to: number])[]; decisions: readonly (readonly number[])[] };
const PLANS: Record<string, Plan> = {
  zyx: {
    nodes: [["devices", -2.1, 0.8], ["app", 0, 1.1], ["knowledge", 2.1, 0.8], ["tutor", 1.15, -1.2], ["class", -1.15, -1.2]],
    links: [[0, 1], [1, 2], [2, 3], [3, 1], [4, 1], [1, 4]],
    decisions: [[4, 1], [2, 3]],
  },
  stemblocks: {
    nodes: [["document", -0.6, 0.35], ["chat", -2.3, -0.75], ["studio", -2.2, 1.2], ["scales", 0.5, -1.35], ["gyro", 1.35, 0.95], ["question", 2.6, -0.45]],
    links: [[1, 0], [2, 0], [0, 3], [3, 4], [4, 5]],
    decisions: [[0, 3], [1, 0], [1, 0, 3], [4]],
  },
  tampiloka: {
    nodes: [["templates", -1.75, 0.8], ["path", 0.5, 1.15], ["portal", 1.75, -0.7], ["lock", -0.5, -1.15]],
    links: [[0, 1], [2, 0], [3, 2], [3, 0]],
    decisions: [[0], [0, 1]],
  },
  pamoka: {
    nodes: [["site", -1.8, 0.3], ["vote", 0, 1.15], ["form", 1.8, -0.2]],
    links: [[2, 0], [1, 0]],
    decisions: [[0, 1, 2], [0]],
  },
  scara: {
    nodes: [["arm", -2.2, 0.7], ["chip", -1.1, -1.1], ["packet", 0.2, 0.9], ["hmi", 1.1, -1.1], ["analysis", 2.2, 0.8]],
    links: [[1, 0], [0, 1], [1, 2], [2, 3], [3, 1], [3, 4]],
    decisions: [[1], [1, 2, 3], [3, 4]],
  },
  "hmm-itb-platform": {
    nodes: [["devices", -2, 0.8], ["app", 0, 0.7], ["lock", -1, -1.2], ["data", 2, 0.8], ["services", 1.1, -1.2]],
    links: [[0, 1], [2, 1], [1, 3], [1, 4], [2, 3]],
    decisions: [[0, 1], [0, 1, 2, 3]],
  },
  "iam-itb": {
    nodes: [["editor", -1.75, 0.6], ["cms", 0.1, -0.7], ["media", 1.8, 0.6]],
    links: [[0, 1], [0, 2], [2, 1]],
    decisions: [[0]],
  },
  "pemira-platform": {
    nodes: [["candidates", -1.7, 1], ["app", 0, 0], ["containers", 1.7, -1]],
    links: [[2, 1], [1, 0]],
    decisions: [[0, 1, 2]],
  },
  "mechanical-festival": {
    nodes: [["site", -1.75, -0.6], ["lock", 0, 0.9], ["teams", 1.75, -0.5]],
    links: [[0, 1], [1, 2]],
    decisions: [[0, 1, 2]],
  },
  "iiot-conveyor": {
    nodes: [["belt", -1.95, 0.1], ["broker", 0, 0.1], ["hmi", 1.95, 0.1]],
    links: [[0, 1], [1, 2], [2, 1], [1, 0]],
    decisions: [[2]],
  },
};

type Part = { g: T.Group; home: T.Vector3; away: T.Vector3; twist: number; base: T.Mesh; tone: T.MeshStandardMaterial; alive: Alive; on: number };
type Link = { a: number; b: number; m: T.Mesh; pts: T.Vector3[]; count: number; tone: T.MeshStandardMaterial; on: number };
const PLAIN = new T.Color(0xc9c7be);
const HOT = new T.Color(0xc4491b);
const FLOW = 14;

export class System implements Station {
  readonly own = true;
  readonly group = new T.Group();
  readonly w: number;
  readonly h = 1.75;
  readonly center = new T.Vector3(0, 0.55, 0);
  readonly pitch = 0.5;
  readonly yaw = -0.32;
  readonly pins: T.Vector3[];
  private readonly plan: Plan;
  private readonly every: readonly number[];
  private readonly spot = new T.Vector3();
  private readonly parts: Part[];
  private readonly links: Link[];
  private narrow = false;
  private apart = 0;
  private joined = 0;
  private runs = 0;
  private lit: readonly number[] = [];
  private whole = true;

  constructor(slug: string) {
    this.plan = PLANS[slug];
    const { nodes, links } = this.plan;
    this.every = nodes.map((_, k) => k);
    this.w = Math.max(...nodes.map((n) => Math.abs(n[1]))) + 0.75;
    this.parts = nodes.map(([kind, x, z], k) => {
      const g = new T.Group();
      const tone = new T.MeshStandardMaterial({ color: PLAIN, roughness: 0.6 });
      const base = mesh(new T.CylinderGeometry(0.76, 0.76, 0.08, 64), tone, [0, -0.04, 0]);
      g.add(base);
      const alive = (KINDS[kind] as Make)(g) ?? {};
      this.group.add(g);
      const home = new T.Vector3(x, 0.08, z);
      const away = new T.Vector3(x * 1.06 + (rand(k, 7) - 0.5) * 0.3, 0.08, z * 1.55 + (rand(k, 8) - 0.5) * 0.5);
      return { g, home, away, twist: (rand(k, 9) - 0.5) * 2.4, base, tone, alive, on: 0 };
    });
    this.pins = nodes.map(() => new T.Vector3());
    this.links = links.map(([a, b]) => {
      const [p, q] = [this.parts[a].home, this.parts[b].home];
      const d = q.clone().sub(p);
      const l = d.length();
      d.divideScalar(l);
      // Always bent to its own right, so two ways between the same parts lie next to each other
      const mid = p.clone().add(q).multiplyScalar(0.5).add(new T.Vector3(-d.z, 0, d.x).multiplyScalar(0.24));
      const from = p.clone().addScaledVector(d, 0.72);
      const to = q.clone().addScaledVector(d, -0.72);
      const curve = new T.QuadraticBezierCurve3(from.setY(0.03), mid.setY(0.03), to.setY(0.03));
      const tone = new T.MeshStandardMaterial({ color: PLAIN, roughness: 0.5 });
      const m = new T.Mesh(new T.TubeGeometry(curve, 48, 0.022, 8), tone);
      m.receiveShadow = true;
      this.group.add(m);
      return { a, b, m, pts: curve.getPoints(60), count: m.geometry.index!.count, tone, on: 0 };
    });
  }
  fit(aspect: number) {
    this.narrow = aspect < 1;
  }
  focus(at: number, data?: DOMStringMap) {
    const lit = this.which(at, data?.mode);
    const v = new T.Vector3(0, this.center.y, 0);
    if (lit.length === this.parts.length) return v;
    for (const k of lit) v.addScaledVector(this.parts[k].home, 0.6 / lit.length);
    // The words are on the left of a wide screen: do not walk so far that the first parts end up behind them
    if (!this.narrow && v.x > 0) v.x *= 0.5;
    return v.setY(0.62);
  }
  private which(at: number, mode?: string): readonly number[] {
    const { nodes, decisions } = this.plan;
    if (mode === "parts") return [Math.min(at, nodes.length - 1)];
    if (mode === "decisions" && decisions[at]) return decisions[at];
    return this.every;
  }

  tick(f: Frame) {
    const { mode } = f.data;
    const story = mode === "story";
    this.lit = this.which(f.at, mode);
    // A decision about all parts still lights them, so it does not look like the end
    this.whole = mode !== "decisions" && this.lit.length === this.parts.length;
    const go = f.reduced ? 1 : damp(3.2, f.dt);
    this.apart += ((story && f.at === 0 ? 1 : 0) - this.apart) * go;
    this.joined += ((story && f.at === 0 ? 0 : 1) - this.joined) * go;
    this.runs += ((story && f.at < 2 ? 0 : 1) - this.runs) * go;
    const t = f.reduced ? 1.7 : f.t;
    this.parts.forEach((p, k) => {
      const on = !this.whole && this.lit.includes(k) ? 1 : 0;
      p.on += (on - p.on) * (f.reduced ? 1 : damp(6, f.dt));
      const up = smooth(f.p * 1.6 - (k / this.parts.length) * 0.6);
      p.g.visible = up > 0.002;
      p.g.position.lerpVectors(p.home, p.away, this.apart);
      p.g.position.y += p.on * 0.16 + (1 - up) * 1.1;
      p.g.rotation.y = p.twist * this.apart;
      p.g.scale.setScalar(Math.max(0.001, up * (1 + p.on * 0.1)));
      p.g.updateMatrix();
      p.tone.color.copy(PLAIN).lerp(HOT, p.on);
      p.alive.tick?.(t, f.dt);
      // Names of the front row lie before the part, so they never cover what stands behind it
      const front = p.home.z > 0;
      this.pins[k].copy(p.g.position);
      this.pins[k].y += front ? (this.narrow ? -0.6 : -0.3) : 1.45 + p.on * 0.12;
      if (front) this.pins[k].z += 1.02 + p.on * 0.12;
    });
    for (const l of this.links) {
      const on = !this.whole && (this.lit.length > 1 ? this.lit.includes(l.a) && this.lit.includes(l.b) : this.lit.includes(l.a) || this.lit.includes(l.b)) ? 1 : 0;
      l.on += (on - l.on) * (f.reduced ? 1 : damp(6, f.dt));
      const drawn = smooth(this.joined * 1.25 - 0.2) * smooth(f.p * 2 - 1);
      l.m.visible = drawn > 0.01;
      l.m.geometry.setDrawRange(0, Math.floor((l.count * drawn) / 48) * 48);
      l.tone.color.copy(PLAIN).lerp(HOT, Math.max(l.on, this.whole ? this.runs : 0));
    }
  }
  /** Which names to show: those of the parts it is about, or all where there is room */
  note() {
    return { labels: this.parts.map((_, k) => (this.whole ? !this.narrow : this.lit.includes(k)) ? String(k) : "") };
  }

  beads(b: Beads, f: Frame) {
    let i = 0;
    const t = f.reduced ? 1.7 : f.t;
    const v = this.spot;
    for (const p of this.parts) {
      const s = p.g.scale.x;
      p.alive.dots?.(t, (x, y, z, sx, sy, sz, tone = 0, round = 0) => {
        if (i >= b.n) return;
        v.set(x, y, z).applyMatrix4(p.g.matrix);
        b.put(i, v.x, v.y, v.z, sx * s, sy * s, sz * s, tone, round);
        const o = i++ * 4;
        b.q[o + 1] = Math.sin(p.g.rotation.y / 2);
        b.q[o + 3] = Math.cos(p.g.rotation.y / 2);
      });
    }
    const size = this.runs * smooth(f.p * 2 - 1);
    this.links.forEach((l, n) => {
      const quiet = this.whole ? 1 : mix(0.55, 1.15, l.on);
      for (let k = 0; k < FLOW && i < b.n; k++, i++) {
        const u = (t * 0.16 + k / FLOW + n * 0.13) % 1;
        const at = u * 60;
        const a = l.pts[Math.floor(at)];
        const c = l.pts[Math.min(60, Math.floor(at) + 1)];
        const d = 0.085 * size * quiet * smooth(Math.min(u, 1 - u) * 9);
        b.put(i, mix(a.x, c.x, at % 1), 0.09, mix(a.z, c.z, at % 1), d, d, d, l.on > 0.5 || this.whole ? (k % 3 ? 1 : -1) : -0.4, 0);
      }
    });
    b.hide(i, 0, 0.1, 0);
  }
}

// ------------------------------------------------------------------ results
// What the tests of the robot measured: before and after, each pair on its own scale. The
// numbers are the ones in projects.ts.
export const RESULTS = [
  { key: "td", after: 1 - 0.387 },
  { key: "trapezoid", after: 1 - 0.504 },
  { key: "gravity", after: 8.45 / 97.77 },
  { key: "inertia", after: 1.957 },
] as const;
const TALL = 0.95;
export class Results implements Station {
  readonly own = true;
  readonly group = new T.Group();
  readonly w = 3.1;
  readonly h = 1.6;
  readonly center = new T.Vector3(0, 1, 0);
  readonly pitch = 0.2;
  readonly yaw = -0.2;
  readonly pins = RESULTS.map((r, k) => new T.Vector3((k - 1.5) * 1.5, Math.max(1, r.after) * TALL + 0.3, 0));
  private readonly bars: { m: T.Mesh; h: number; k: number }[] = [];
  private grown = 0;
  /** On a phone the names are wider than the pairs, so every second one stands higher */
  fit(aspect: number) {
    this.pins[1].y = TALL + (aspect < 1 ? 1.1 : 0.3);
  }
  constructor() {
    const unit = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    RESULTS.forEach((r, k) => {
      const x = (k - 1.5) * 1.5;
      this.group.add(box(1.2, 0.08, 0.8, white, [x, 0.04, 0]));
      for (const [j, h] of [1, r.after].entries()) {
        const m = mesh(unit, j ? (r.after > 1 ? carbon : copper) : alu, [x - 0.24 + j * 0.48, 0.08, 0]);
        this.group.add(m);
        this.bars.push({ m, h: h * TALL, k: k + j * 0.6 });
      }
    });
  }
  tick(f: Frame) {
    this.group.scale.setScalar(Math.max(0.001, smooth(f.p * 1.5)));
    this.grown = f.reduced ? 9 : f.p > 0.8 ? this.grown + f.dt * 2.6 : 0;
    for (const { m, h, k } of this.bars) m.scale.set(0.38, Math.max(0.001, h * smooth((this.grown - k) / 1.6)), 0.38);
  }
  note() {
    return { labels: RESULTS.map((r, k) => (this.grown > k + 1.4 ? r.key : "")) };
  }
  beads(b: Beads, f: Frame) {
    // The height before, carried over to the bar after
    let i = 0;
    for (let k = 0; k < RESULTS.length; k++) {
      for (let j = 0; j < 14; j++, i++) {
        const d = 0.032 * smooth(this.grown - k - 0.4) * f.p;
        b.put(i, (k - 1.5) * 1.5 - 0.42 + (j / 13) * 0.86, 0.08 + TALL, 0.21, d * 1.4, d * 0.6, d, -1, 0);
      }
    }
    b.hide(i, 0, 0.1, 0);
  }
}
