import type { L } from "./projects";
import { teaching } from "./about";

type Lab = { place: string; title: L; dial: L; start: number; steps?: number };

// One phenomenon per course, in the order of teaching.courses. The scene explains itself:
// only its name stands above it, and short words on its parts.
const scenes: readonly Lab[] = [
  {
    place: "lab:exchanger",
    title: ["Shell-and-tube heat exchanger", "Penukar panas shell and tube"],
    dial: ["Coolant flow", "Aliran pendingin"],
    start: 0.4,
  },
  {
    place: "lab:piston",
    title: ["Gas compression", "Pemampatan gas"],
    dial: ["Volume", "Volume"],
    start: 0.5,
  },
  {
    place: "lab:vibration",
    title: ["Vibration patterns of a plate", "Pola getar pelat"],
    dial: ["Mode shape", "Modus getar"],
    start: 0,
    steps: 8,
  },
  {
    place: "lab:signal",
    title: ["The signal behind the noise", "Sinyal di balik derau"],
    dial: ["Time constant", "Konstanta waktu"],
    start: 0.34,
  },
  {
    place: "lab:crank",
    title: ["Slider-crank mechanism", "Mekanisme engkol-peluncur"],
    dial: ["Connecting rod length", "Panjang batang penghubung"],
    start: 0.45,
  },
  {
    place: "lab:beam",
    title: ["Beam bending", "Lenturan balok"],
    dial: ["Load position", "Posisi beban"],
    start: 0.5,
  },
  {
    place: "lab:phase",
    title: ["Solutions of a differential system", "Solusi sistem persamaan diferensial"],
    dial: ["Damping", "Redaman"],
    start: 0.5,
  },
];

/** The words a scene can put on its parts. Values stay as they are. */
export const labWords: Record<string, L> = {
  raw: ["sensor", "sensor"],
  filtered: ["filtered", "tersaring"],
  tension: ["tension", "tarik"],
  compression: ["compression", "tekan"],
};

export const labs = scenes.map((s, k) => {
  const { code, name, url, detail } = teaching.courses[k];
  return { ...s, code, url, detail, course: name };
});
