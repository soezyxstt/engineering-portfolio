import * as T from "three";
import type { Beads } from "./beads";
import { Assembly, clamp, clamp01, damp, iron, mesh, mix, ring, rod, smooth, TAU } from "./kit";
import { cream, white, Words } from "./letters";
import type { Frame, Station } from "./station";

// A whispering gallery, cut open. The hall is an ellipsoid and the two people stand in its focal
// points. What one of them says leaves in every direction, and every way over the wall to the
// other one is equally long. So all of it arrives, at the same moment.
const A = 4.2; // half of the length of the hall
const B = 3.4; // half of its width, and its height above the heads
const C = Math.sqrt(A * A - B * B); // the focal points are this far from the middle
const EAR = 0.63; // height of the focal points
const CUT = 0.9; // the hall is open in front of this z
const SPEED = 2.7;
/** A word is a few waves, this far apart */
const WAVES = 4;
const GAP = 0.36;
const LONG = 2 * A + (WAVES - 1) * GAP;

/** Where a sound from the left person meets the wall. */
const wallFrom = (d: T.Vector3, out: T.Vector3) => out.copy(d).multiplyScalar((B * B) / (A - C * d.x)).add(LEFT);
const LEFT = new T.Vector3(-C, EAR, 0);
const RIGHT = new T.Vector3(C, EAR, 0);

const wallMaterial = () =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { from: { value: LEFT.clone() }, way: { value: 0 }, ink: { value: 0 }, grow: { value: 0 } },
    vertexShader: "varying vec3 w,e;void main(){w=position;vec4 v=modelViewMatrix*vec4(position,1.);e=normalize(-v.xyz);gl_Position=projectionMatrix*v;}",
    fragmentShader: `uniform vec3 from;uniform float way,ink,grow;varying vec3 w,e;
float line(float a,float s){float q=abs(fract(a/s-.5)-.5)*s;return 1.-smoothstep(0.,fwidth(a)*1.3,q);}
void main(){
if(w.y<0.||w.z>${CUT.toFixed(2)}||w.y>grow)discard;
vec3 q=vec3(w.x/${(A * A).toFixed(4)},(w.y-${EAR})/${(B * B).toFixed(4)},w.z/${(B * B).toFixed(4)});
vec3 n=-normalize(q);
float lit=clamp(dot(n,normalize(vec3(.35,.25,.9)))*.5+.5,0.,1.);
vec3 c=mix(vec3(.17,.017,.005),vec3(.66,.115,.03),lit*lit);
c*=mix(.62,1.,smoothstep(0.,1.1,w.y));
float u=degrees(acos(clamp(w.x/${A.toFixed(2)},-1.,1.)));
float v=degrees(atan(w.z,w.y-${EAR}));
float g=max(line(u,15.),abs(w.x)<${(A * 0.965).toFixed(3)}?line(v,15.):0.);
c=mix(c,vec3(1.,.52,.33),g*.22);
float d=distance(w,from);float wave=0.;
for(int k=0;k<${WAVES};k++){float x=(d-way+float(k)*${GAP})/.1;wave+=exp(-x*x);}
c=mix(c,mix(vec3(1.,.84,.72),vec3(.035,.012,.008),ink),min(1.,wave)*.72);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  });

/** One way over the wall: out, back, where it turns, and the grain that runs along it */
type Way = { a: T.Mesh; b: T.Mesh; dot: T.Mesh; run: T.Mesh; at: T.Vector3 };

export class Whisper implements Station {
  readonly own = true;
  readonly group: T.Group;
  w = A;
  h = 3;
  readonly center = new T.Vector3(0, 1.7, 0.4);
  readonly pitch = 0.3;
  readonly yaw = 0.16;
  hull: T.Vector3[] = [];
  private readonly kit = new Assembly();
  private readonly wall = wallMaterial();
  private readonly people: T.Group[] = [];
  private readonly ways: Way[] = [];
  private words?: Words;
  private narrow?: boolean;
  /** Who is speaking, 0 left or 1 right, and how far the first wave has come */
  private who = 0;
  private way = 0;
  private time = 0;
  /** Unit directions that meet the wall where there is one, turned into places on it */
  private spots?: Float32Array;
  private readonly aim = new T.Vector3();

  constructor(private readonly text: string) {
    this.group = this.kit.group;
    const shell = new T.Mesh(new T.SphereGeometry(1, 128, 96).scale(A, B, B).translate(0, EAR, 0), this.wall);
    this.group.add(shell);
    // The two edges of the cut: over the opening, and where the wall stands on the floor
    const f = Math.sqrt(1 - (CUT * CUT) / (B * B));
    const low = Math.asin(-EAR / (B * f));
    const arch = Array.from({ length: 81 }, (_, k) => {
      const t = mix(low, Math.PI - low, k / 80);
      return new T.Vector3(Math.cos(t) * A * f, EAR + Math.sin(t) * B * f, CUT);
    });
    const g = Math.sqrt(1 - (EAR * EAR) / (B * B));
    const side = Math.asin(CUT / (B * g));
    const foot = Array.from({ length: 81 }, (_, k) => {
      const t = mix(side, -Math.PI - side, k / 80);
      return new T.Vector3(Math.cos(t) * A * g, 0.03, Math.sin(t) * B * g);
    });
    const tube = (p: T.Vector3[], r: number) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 160, r, 12), cream);
    this.kit.add(tube(arch, 0.055), [0, 1.2, 0.6], 0.3);
    this.kit.add(tube(foot, 0.04), [0, -0.3, 0], 0);
    // Two people. The left one is white and the right one dark, and so are their words.
    const body = new T.LatheGeometry([[0, 0], [0.085, 0], [0.095, 0.02], [0.115, 0.24], [0.142, 0.37], [0.128, 0.44], [0.06, 0.485], [0, 0.49]].map(([x, y]) => new T.Vector2(x, y)), 40);
    for (const [k, mat] of [white, iron].entries()) {
      const p = new T.Group();
      p.add(mesh(body, mat), mesh(new T.SphereGeometry(0.1, 32, 24), mat, [0, 0.61, 0]));
      const at = new T.Group();
      at.position.x = k ? C : -C;
      at.add(p, ring(0.34, 0.014, cream, [0, 0.012, 0]));
      this.people.push(p);
      this.kit.add(at, [k ? 1.4 : -1.4, 0, 0], 0.4);
    }
    for (let k = 0; k < 2; k++) {
      const way = { a: rod(0.013, 1, cream), b: rod(0.013, 1, cream), dot: mesh(new T.IcosahedronGeometry(0.045, 3), cream), run: mesh(new T.IcosahedronGeometry(0.115, 4), white), at: new T.Vector3(k ? 1.6 : -1.5, 2.6, -2.2) };
      for (const m of [way.a, way.b, way.dot, way.run]) m.castShadow = false;
      this.group.add(way.a, way.b, way.dot, way.run);
      this.ways.push(way);
    }
  }
  fit(aspect: number) {
    const narrow = aspect < 1;
    if (narrow === this.narrow) return;
    this.narrow = narrow;
    if (this.words) this.group.remove(this.words.group);
    const z = 3;
    this.words = new Words([{ text: this.text, size: this.text.length > 12 ? 0.76 : 0.86, y: 0.3, z }], true);
    this.group.add(this.words.group);
    const half = this.words.width / 2 + 0.1;
    const top = EAR + B + 0.05;
    this.hull = [
      [-A, EAR, CUT], [A, EAR, CUT], [-A * 0.72, top * 0.76, 0], [A * 0.72, top * 0.76, 0], [0, top, 0], [-half, -0.25, z], [half, -0.25, z],
    ].map(([x, y, w]) => new T.Vector3(x, y, w));
  }

  /** The place on the wall behind the pointer. */
  private touch(ray: T.Ray, out: T.Vector3) {
    const k = new T.Vector3(1 / A, 1 / B, 1 / B);
    const o = ray.origin.clone().sub(new T.Vector3(0, EAR, 0)).multiply(k);
    const d = ray.direction.clone().multiply(k);
    const [a, b, c] = [d.dot(d), o.dot(d), o.dot(o) - 1];
    const root = b * b - a * c;
    if (root < 0) return false;
    out.copy(ray.direction).multiplyScalar((-b + Math.sqrt(root)) / a).add(ray.origin);
    return out.y > 0.15 && out.z < CUT;
  }
  /** A click lets the person on that side speak */
  press(ray: T.Ray) {
    if (this.words?.touch(ray, true)) return true;
    const p = new T.Vector3();
    if (!this.touch(ray, p)) return false;
    this.who = p.x < 0 ? 0 : 1;
    this.way = 0;
    return true;
  }

  tick(f: Frame) {
    const { words, wall } = this;
    this.kit.pose(f.p);
    if (f.ray && f.moved) words?.touch(f.ray, false);
    words?.tick(f.dt);
    words?.pose(f.p);
    if (f.reduced) {
      this.way = 4.6;
      this.who = 0;
    } else {
      this.time += f.dt;
      if (f.p < 0.9) {
        this.way = 0;
        this.who = 0;
      } else this.way += SPEED * f.dt;
      // The other one answers
      if (this.way > LONG + 1.5) {
        this.way = 0;
        this.who = 1 - this.who;
      }
    }
    const u = wall.uniforms;
    u.from.value.copy(this.who ? RIGHT : LEFT);
    u.way.value = this.way > 0.02 ? this.way : -9;
    u.ink.value = this.who;
    u.grow.value = smooth(f.p) * (EAR + B + 0.1);

    // Whoever speaks leans in, and whoever hears it nods
    for (const [k, p] of this.people.entries()) {
      const side = k ? -1 : 1;
      const talk = k === this.who ? Math.sin(clamp01(this.way / 1.6) * Math.PI) : 0;
      const hear = k !== this.who ? Math.sin(clamp01((this.way - 2 * A + 0.1) / 2) * TAU) * 0.5 : 0;
      p.rotation.z = f.reduced ? 0 : -side * (talk * 0.16 + hear * 0.12);
      p.position.y = f.reduced ? 0 : Math.max(0, hear) * 0.06;
    }

    // Two ways over the wall. The pointer picks one, and the other keeps its distance.
    const [one, two] = this.ways;
    const led = !!f.ray && this.touch(f.ray, this.aim);
    if (!led) this.onWall(-1.5 + Math.sin(this.time * 0.31) * 0.9, 0.46 + Math.sin(this.time * 0.23) * 0.12, this.aim);
    one.at.lerp(this.aim, damp(led ? 14 : 2, f.dt || 1));
    const right = one.at.x < 0.1 ? 1 : -1;
    this.onWall(clamp(one.at.x + right * 3.1, -3.3, 3.3), 0.4 + Math.sin(this.time * 0.19 + 2) * 0.16, this.aim);
    two.at.lerp(this.aim, damp(2.4, f.dt || 1));
    const shown = smooth(f.p * 2 - 1);
    for (const way of this.ways) {
      // Between two places it cuts the corner, so it is pushed back onto the wall
      const r = Math.hypot(way.at.x / A, (way.at.y - EAR) / B, way.at.z / B) || 1;
      way.at.set(way.at.x / r, EAR + (way.at.y - EAR) / r, way.at.z / r);
      this.span(way.a, LEFT, way.at, shown);
      this.span(way.b, way.at, RIGHT, shown);
      way.dot.position.copy(way.at);
      way.dot.scale.setScalar(Math.max(0.001, shown));
      // One grain of every word runs along it. Both arrive together, whatever way they took.
      const first = this.who ? RIGHT : LEFT;
      const last = this.who ? LEFT : RIGHT;
      const out = way.at.distanceTo(first);
      const on = this.way > 0.1 && this.way < 2 * A;
      if (on && this.way < out) way.run.position.lerpVectors(first, way.at, this.way / out);
      else if (on) way.run.position.lerpVectors(way.at, last, (this.way - out) / (2 * A - out));
      way.run.visible = on && shown > 0.9;
      way.run.material = this.who ? iron : white;
    }
  }
  /** A place on the back wall: x along the hall, and how steep it is seen from the middle, 0 to 1. */
  private onWall(x: number, steep: number, out: T.Vector3) {
    const r = B * Math.sqrt(1 - (x * x) / (A * A));
    const a = (steep * Math.PI) / 2;
    out.set(x, EAR + Math.sin(a) * r, -Math.cos(a) * r);
  }
  private span(m: T.Mesh, a: T.Vector3, b: T.Vector3, shown: number) {
    const d = b.clone().sub(a);
    const l = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(1, Math.max(0.001, l * shown), 1);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(l));
  }
  private spread(max: number) {
    // Even directions around the speaker, without the ones that leave through the opening
    const out: number[] = [];
    const d = new T.Vector3();
    const p = new T.Vector3();
    for (let total = Math.round(max * 1.5); total < max * 6; total = Math.round(total * 1.06)) {
      const next: number[] = [];
      for (let i = 0; i < total; i++) {
        const y = 1 - ((i + 0.5) / total) * 2;
        const a = i * Math.PI * (3 - Math.sqrt(5));
        const r = Math.sqrt(1 - y * y);
        wallFrom(d.set(y, Math.cos(a) * r, Math.sin(a) * r), p);
        if (p.y > 0.03 && p.z < CUT) next.push(p.x, p.y, p.z, p.distanceTo(LEFT));
      }
      if (next.length > max * 4) break;
      out.splice(0, out.length, ...next);
    }
    return Float32Array.from(out);
  }
  beads(b: Beads, f: Frame) {
    this.spots ??= this.spread(Math.floor(b.n / WAVES));
    const { spots, who, way } = this;
    const n = spots.length / 4;
    const e = who ? -1 : 1;
    const size = b.n < 2500 ? 0.092 : 0.074;
    let i = 0;
    for (let k = 0; k < WAVES; k++) {
      const s = way - k * GAP;
      const loud = 1 - k * 0.16;
      for (let j = 0; j < n; j++, i++) {
        const o = j * 4;
        const d = spots[o + 3];
        if (s <= 0 || s >= 2 * A || f.p < 0.5) {
          b.put(i, (s <= 0 ? -C : C) * e, EAR, 0, 0, 0, 0, who ? -1 : 2, 1);
          continue;
        }
        // Out to the wall, and from there to the other focal point
        const back = s > d;
        const u = back ? (s - d) / (2 * A - d) : s / d;
        const x = back ? mix(spots[o], C, u) : mix(-C, spots[o], u);
        const y = back ? mix(spots[o + 1], EAR, u) : mix(EAR, spots[o + 1], u);
        const z = back ? mix(spots[o + 2], 0, u) : mix(0, spots[o + 2], u);
        const near = Math.min(s, 2 * A - s);
        b.ball(i, x * e, y, z, size * loud * (0.22 + 0.78 * smooth(near / 2.2)), who ? -1 : 2);
      }
    }
    b.hide(i, 0, EAR, 0);
  }
}
