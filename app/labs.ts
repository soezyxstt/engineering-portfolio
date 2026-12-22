import type { L } from "./projects";

/** A course and the scene next to it. The visitor changes one value, or picks one of its topics. */
type Lab = {
  place: string;
  course: L;
  title: L;
  dial?: L;
  start?: number;
  steps?: number;
  topics?: readonly { name: L; title: L }[];
};

// The scene explains itself: only its name stands above it, and short words on its parts.
export const labs: readonly Lab[] = [
  {
    place: "lab:maths",
    course: ["Math", "Matematika"],
    title: ["Volume of a solid of revolution", "Volume benda putar"],
    topics: [
      { name: ["Solid of revolution", "Benda putar"], title: ["Volume of a solid of revolution", "Volume benda putar"] },
      { name: ["Divergence", "Divergensi"], title: ["Divergence of a vector field", "Divergensi medan vektor"] },
      { name: ["Curl", "Curl"], title: ["Curl of a vector field", "Curl medan vektor"] },
      { name: ["Double integral", "Integral lipat dua"], title: ["Volume under a surface", "Volume di bawah permukaan"] },
    ],
  },
  {
    place: "lab:exchanger",
    course: ["Heat & Mass Transfer", "Perpindahan Panas dan Massa"],
    title: ["Shell-and-tube heat exchanger", "Penukar panas shell and tube"],
    dial: ["Coolant flow", "Aliran pendingin"],
    start: 0.4,
  },
  {
    place: "lab:vibration",
    course: ["Mechanical Vibrations", "Getaran Mekanik"],
    title: ["Vibration patterns of a plate", "Pola getar pelat"],
    dial: ["Mode shape", "Modus getar"],
    start: 0,
    steps: 8,
  },
  {
    place: "lab:crank",
    course: ["Kinematics & Dynamics", "Kinematika dan Dinamika"],
    title: ["Slider-crank mechanism", "Mekanisme engkol-peluncur"],
    dial: ["Connecting rod length", "Panjang batang penghubung"],
    start: 0.45,
  },
  {
    place: "lab:beam",
    course: ["Mechanics of Materials", "Mekanika Material"],
    title: ["Beam bending", "Lenturan balok"],
    dial: ["Load position", "Posisi beban"],
    start: 0.5,
  },
];

/** The words a scene can put on its parts. Values stay as they are. */
export const labWords: Record<string, L> = {
  tension: ["tension", "tarik"],
  compression: ["compression", "tekan"],
};
