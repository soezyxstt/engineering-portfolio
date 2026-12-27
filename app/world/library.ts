import * as T from "three";
import type { Beads } from "./beads";
import { Assembly, box, carbon, clamp01, iron, mesh, mix, rand, ring, rod, smooth } from "./kit";
import type { Frame, Station } from "./station";

// A library that leans on one server. Every book is a torrent, and the tower in the middle
// feeds them all. When it is taken away, each book is left with the seeders it has of its own.
// The shares are the ones in the article: 6,390 of 25,386 torrents had none (they fall),
// 7,194 had one or two, 9,196 had three to five, and 2,606 had more (they stay copper).
const SHARE = [6390, 13584, 22780].map((v) => v / 25386);
const TIERS = 7;
const DEEP = 0.33;
const STEP = 0.21;
const INNER = 1.08;
const FROM = -0.42; // the rows are open towards the visitor
const TO = Math.PI + 0.42;
const DEPTH = 0.13;
const UNITS = 9;
const TALL = 0.16;
/** Seconds: served by the tower, without it, and one round */
const OFF = 5;
const BACK = 13.5;
const ROUND = 16;

type Book = { a: number; r: number; y: number; high: number; thick: number; kind: number; late: number; shade: number };

export class Library implements Station {
  readonly group: T.Group;
  readonly w = 3.2;
  readonly h = 1.7;
  readonly center = new T.Vector3(0, 0.85, -0.7);
  readonly pitch = 0.46;
  readonly yaw = -0.2;
  readonly hull = ([[-3.35, 0, 0.6], [3.35, 0, 0.6], [-3.1, 1.75, -0.6], [3.1, 1.75, -0.6], [0, 1.85, -3.3], [0, 0, 1.2]] as const).map((p) => new T.Vector3(...p));
  private readonly kit = new Assembly();
  private readonly tower = new T.Group();
  private readonly lamps: T.MeshStandardMaterial[] = [];
  private books: Book[] = [];
  private strong: number[] = [];
  private time = 0;

  constructor() {
    this.group = this.kit.group;
    const stone = new T.MeshStandardMaterial({ color: 0xcfccc2, roughness: 0.9, metalness: 0 });
    for (let k = 0; k < TIERS; k++) {
      const r = INNER + k * DEEP;
      const s = new T.Shape();
      s.absarc(0, 0, r + DEEP, FROM, TO, false);
      s.absarc(0, 0, r, TO, FROM, true);
      const g = new T.ExtrudeGeometry(s, { depth: 0.06 + k * STEP, bevelEnabled: false, curveSegments: 72 }).rotateX(-Math.PI / 2);
      this.kit.add(mesh(g, stone), [0, -0.5 - k * 0.12, 0], k / TIERS);
    }
    this.kit.add(rod(0.62, 0.05, iron, [0, 0.025, 0], undefined, 72), [0, -0.3, 0]);
    this.kit.add(ring(0.62, 0.018, stone, [0, 0.05, 0]), [0, 0.4, 0], 0.2);
    for (let k = 0; k < UNITS; k++) {
      const lamp = new T.MeshStandardMaterial({ color: 0xc4491b, emissive: 0xd8430f, roughness: 0.4 });
      this.lamps.push(lamp);
      const y = 0.14 + k * TALL;
      this.tower.add(box(0.6, TALL - 0.025, 0.6, carbon, [0, y, 0]));
      const strip = mesh(new T.BoxGeometry(0.44, 0.022, 0.612), lamp, [0, y, 0]);
      strip.castShadow = false;
      this.tower.add(strip);
    }
    this.kit.add(this.tower, [0, 1.4, 0], 0.3);
  }

  /** Fill the rows with as many books as there are beads for. */
  private stock(n: number) {
    const long = Array.from({ length: TIERS }, (_, k) => (INNER + (k + 0.72) * DEEP) * (TO - FROM));
    const pitch = Math.max(0.046, long.reduce((a, b) => a + b) / n);
    this.books = [];
    this.strong = [];
    for (let k = 0; k < TIERS; k++) {
      const r = INNER + (k + 0.72) * DEEP;
      const m = Math.floor(long[k] / pitch);
      for (let j = 0; j < m && this.books.length < n; j++) {
        const i = this.books.length;
        const v = rand(i, 5);
        const kind = SHARE.findIndex((s) => v < s);
        if (kind < 0) this.strong.push(i);
        this.books.push({
          a: FROM + 0.02 + ((j + 0.5) / m) * (TO - FROM - 0.04), r, y: 0.06 + k * STEP,
          high: 0.2 + rand(i, 6) * 0.09, thick: pitch * (0.68 + rand(i, 7) * 0.2),
          kind: kind < 0 ? 3 : kind, late: k * 0.13 + rand(i, 8) * 0.9, shade: rand(i, 9),
        });
      }
    }
  }

  /** A click takes the tower away, or brings it back. */
  press() {
    this.time = this.time > OFF && this.time < BACK ? BACK : OFF;
    return true;
  }

  tick(f: Frame) {
    this.kit.pose(f.p);
    // Without motion the scene shows what is left afterwards
    if (f.reduced) this.time = BACK - 1;
    else if (f.p > 0.98) this.time = (this.time + f.dt) % ROUND;
    const gone = this.time > BACK ? 1 - smooth((this.time - BACK) / 1.6) : smooth((this.time - OFF - 0.7) / 1.5);
    this.tower.position.y -= gone * (UNITS * TALL + 0.2);
    this.tower.visible = this.tower.visible && gone < 0.999;
    this.lamps.forEach((l, k) => {
      const on = this.time > BACK ? smooth((this.time - BACK - 0.8 - k * 0.07) * 4) : 1 - smooth((this.time - OFF - (UNITS - k) * 0.06) * 6);
      l.emissiveIntensity = on * (0.75 + 0.25 * Math.sin(this.time * 5 + k * 1.9));
      l.color.setHex(0x3a3b39).lerp(LIT, on);
    });
  }

  beads(b: Beads) {
    const want = Math.floor(b.n * 0.8);
    if (!this.books.length) this.stock(want);
    const { time: t, books, strong } = this;
    const after = t - OFF - 0.9;
    const back = smooth((t - BACK) / 1.5);
    books.forEach((o, i) => {
      const u = Math.max(0, after - o.late);
      let turn = 0;
      if (o.kind === 0) {
        // It tips slowly, falls, and settles
        const k = u / 0.62;
        turn = (k < 1 ? k * k * k : 1 - 0.07 * Math.sin(Math.PI * clamp01((k - 1) * 2.4))) * (1 - back) * (Math.PI / 2);
      }
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      const r = o.r - DEPTH / 2 + (DEPTH / 2) * c - (o.high / 2) * s;
      const y = o.y + (DEPTH / 2) * s + (o.high / 2) * c;
      // While the tower serves, its signal runs outwards over the rows
      const wave = Math.max(0, Math.sin(o.r * 3.4 - t * 3.1)) ** 6;
      const left = smooth(u / 0.7) * (1 - back);
      const plain = -0.34 * o.shade;
      const tone = mix(mix(plain, 1, wave), [-0.9, -0.45, plain, 1][o.kind], left);
      b.put(i, Math.cos(o.a) * r, y, -Math.sin(o.a) * r, DEPTH, o.high, o.thick, tone, 0);
      const q = i * 4;
      const [sy, cy, sz, cz] = [Math.sin(o.a / 2), Math.cos(o.a / 2), Math.sin(turn / 2), Math.cos(turn / 2)];
      b.q[q] = sy * sz;
      b.q[q + 1] = sy * cz;
      b.q[q + 2] = cy * sz;
      b.q[q + 3] = cy * cz;
    });
    // Pieces on their way: from the tower to any book, later only between books that still have seeders
    const top = 0.14 + UNITS * TALL;
    const served = t > BACK ? smooth((t - BACK - 1.2) * 2) : 1 - smooth((t - OFF - 0.2) * 3);
    const own = smooth((after - 2) / 1.2) * (1 - smooth((t - BACK) * 3));
    let i = books.length;
    for (let k = 0; i < b.n; k++, i++) {
      const lane = Math.floor(k / 7);
      const way = t * 0.42 + rand(lane, 11) - (k % 7) * 0.022;
      const lap = Math.floor(way);
      const u = way - lap;
      const peer = lane % 3 === 0;
      const to = books[strong.length ? strong[Math.floor(rand(lane, 13 + lap) * strong.length)] : 0];
      const goal = served > 0.01 ? books[Math.floor(rand(lane, 17 + lap) * books.length)] : to;
      const src = books[strong.length ? strong[Math.floor(rand(lane, 19 + lap) * strong.length)] : 0];
      const from = served > 0.01 ? { r: 0, a: 0, y: top - 0.1 } : { r: src.r, a: src.a, y: src.y + src.high };
      const size = 0.036 * Math.sin(Math.PI * u) ** 0.5 * (served > 0.01 ? served : peer ? own : 0);
      const lift = Math.sin(Math.PI * u) * (served > 0.01 ? 0.55 : 0.8);
      b.ball(
        i,
        mix(Math.cos(from.a) * from.r, Math.cos(goal.a) * goal.r, u),
        mix(from.y, goal.y + goal.high, u) + lift,
        -mix(Math.sin(from.a) * from.r, Math.sin(goal.a) * goal.r, u),
        size,
        1,
      );
    }
  }
}

const LIT = new T.Color(0xc4491b);
