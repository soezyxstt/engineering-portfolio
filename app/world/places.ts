import * as T from "three";
import { Writer } from "./arm";
import { Count, Hero } from "./letters";
import { Library } from "./library";
import { Beam, Chladni, Exchanger, SliderCrank } from "./lab";
import { Maths } from "./maths";
import { Results, System } from "./system";
import { Tower } from "./tower";
import { Gallery, Loop, Street, Torus, Turntable, Wind } from "./rooms";
import { Book, Conveyor, Templates, TiltTest, Voting } from "./projects";
import { Blocks } from "./blocks";
import { Rocket } from "./sky";
import type { Station } from "./station";

// The map. Every scene has one address, so walking back always leads to the same place.
// x points right, z towards the entrance, y up. `turn` is the direction the visitor walks in,
// in degrees: 0 away from the entrance, 90 to the right, 180 back.

/** What the page knows and the map needs: screenshots, galleries. */
export type Info = {
  images: Record<string, string>;
  galleries: Record<string, readonly string[]>;
  table: readonly string[];
};
export type Place = { at: T.Vector3; turn: number; make: () => Station; /** height of its own floor */ stage?: boolean };

type Spot = readonly [x: number, y: number, z: number, turn: number];
const PROJECTS: Record<string, Spot> = {
  zyx: [3.4, 0, -19, 0],
  stemblocks: [-5, 0, -33, 0],
  tampiloka: [4.6, 0, -47, 0],
  pamoka: [-4.6, 0, -61, 0],
  scara: [4.4, 0, -75, 0],
  // A gallery, seen while walking sideways
  "hmm-itb-platform": [2, 0, -90, 0],
  "iam-itb": [9, 0, -90, 0],
  "pemira-platform": [16, 0, -90, 0],
  "mechanical-festival": [23, 0, -90, 0],
  "iiot-conveyor": [30.5, 0, -89.4, 0],
};
const LAB: readonly (readonly [string, () => Station])[] = [
  ["maths", () => new Maths()],
  ["exchanger", () => new Exchanger()],
  ["vibration", () => new Chladni()],
  ["crank", () => new SliderCrank()],
  ["beam", () => new Beam()],
];

/** Next to something, in its own directions. */
const beside = ([x, y, z, turn]: Spot, right: number, ahead: number): T.Vector3 => {
  const a = (turn * Math.PI) / 180;
  return new T.Vector3(x + Math.cos(a) * right + Math.sin(a) * ahead, y, z + Math.sin(a) * right - Math.cos(a) * ahead);
};

export function find(name: string, info: Info): Place | null {
  const [kind, slug] = name.split(":");
  const spot = (s: Spot, make: () => Station, stage?: boolean): Place => ({ at: new T.Vector3(s[0], s[1], s[2]), turn: s[3], make, stage });
  const image = info.images[slug ?? kind];
  const home = PROJECTS[slug ?? kind];
  // Rooms of one project: next to a featured project, further to the left for the others
  const wall = !!home && home[2] < -84;
  if (kind === "system" && home) return { at: wall ? beside(home, -14, 9) : beside(home, 11, 1), turn: home[3] + (wall ? -14 : 24), make: () => new System(slug) };
  if (kind === "results" && home) return { at: beside(home, 22, -4), turn: home[3] + 24, make: () => new Results() };
  if (kind === "gallery" && home) return { at: wall ? beside(home, -34, 4) : beside(home, -24, 8), turn: home[3], make: () => new Gallery(info.galleries[slug] ?? []) };
  if (kind === "arm") return { at: beside(PROJECTS.scara, -11, 3), turn: -28, make: () => Object.assign(new Writer(), { w: 3.1, h: 2.5 }) };
  const lab = LAB.findIndex(([n]) => n === slug);
  if (kind === "lab" && lab >= 0) return spot([48 + (lab % 2 ? -2.6 : 2.6), 0, -58 + lab * 10.5, 180], LAB[lab][1]);
  switch (kind) {
    case "hero": return spot([0, 0, 0, 0], () => new Hero());
    case "zyx": return spot(home, () => new Book(image));
    case "stemblocks": return spot(home, () => new Blocks(image));
    case "tampiloka": return spot(home, () => new Templates(image));
    case "pamoka": return spot(home, () => new Voting(image));
    case "scara": return spot(home, () => new TiltTest(image));
    case "iiot-conveyor": return spot(home, () => new Conveyor(image));
    case "about": return spot([42, 6.5, -94, 40], () => new Loop("/me_photo.jpeg"), true);
    case "count": return spot([50, 0, -71, 150], () => new Count());
    case "street": return spot([48, 0, 27, 0], () => new Street());
    case "blog": return spot([31, 0, 33, 250], () => new Rocket());
    // The configuration space of a two-link arm, for the article about it
    case "space": return spot([44, 0, 46, 250], () => new Torus());
    // A library whose books are fed by one server, for the article about Anna's Archive
    case "library": return spot([20, 0, 62, 250], () => new Library());
    case "contact": return spot([8, 0, 34, 270], () => new Tower(slug === "id" ? "Mari berdiskusi" : "Let's talk"));
    case "table": return spot([-24, 0, -14, 300], () => new Turntable(info.table));
  }
  return home && image ? spot(home, () => new Wind(image)) : null;
}

