"use client";

import { useRef, useState } from "react";

const L1 = 100;
const L2 = 70;
const RAD = 180 / Math.PI;

const words = {
  en: {
    label: "Two-link arm. Drag the target, or use the sliders below.",
    flip: "Flip the elbow",
    far: "Too far. The arm stretches out and stops short.",
    near: "Too close. The arm cannot fold any tighter.",
    ok: "Drag the target",
  },
  id: {
    label: "Lengan dua ruas. Geser target, atau pakai penggeser di bawah.",
    flip: "Balik siku",
    far: "Terlalu jauh. Lengan terentang penuh dan tidak sampai.",
    near: "Terlalu dekat. Lengan tidak bisa melipat lebih rapat.",
    ok: "Geser targetnya",
  },
};

export default function ArmIK({ lang = "en" }: { lang?: "en" | "id" }) {
  const w = words[lang];
  const svg = useRef<SVGSVGElement>(null);
  const [x, setX] = useState(120);
  const [y, setY] = useState(60);
  const [elbow, setElbow] = useState(-1);

  const r = Math.hypot(x, y);
  const cos2 = (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const th2 = elbow * Math.acos(Math.max(-1, Math.min(1, cos2)));
  const th1 =
    Math.atan2(y, x) - Math.atan2(L2 * Math.sin(th2), L1 + L2 * Math.cos(th2));
  const ex = L1 * Math.cos(th1);
  const ey = L1 * Math.sin(th1);
  const tx = ex + L2 * Math.cos(th1 + th2);
  const ty = ey + L2 * Math.sin(th1 + th2);
  const deg = (a: number) =>
    (Math.atan2(Math.sin(a), Math.cos(a)) * RAD).toLocaleString(lang, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });

  const drag = (e: React.PointerEvent) => {
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const m = svg.current?.getScreenCTM();
    if (!m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    setX(Math.round(Math.max(-190, Math.min(190, p.x))));
    setY(Math.round(Math.max(-60, Math.min(190, -p.y))));
  };

  return (
    <figure className="wide armik">
      <svg
        ref={svg}
        viewBox="-200 -200 400 275"
        role="img"
        aria-label={w.label}
        onPointerDown={drag}
        onPointerMove={drag}
      >
        <circle r={L1 + L2} className="reach" />
        <circle r={L1 - L2} className="hole" />
        <line x1={-200} x2={200} className="axis" />
        <line y1={-200} y2={80} className="axis" />
        <line x2={x} y2={-y} className="sight" />
        <g strokeLinecap="round">
          <line x2={ex} y2={-ey} className="link one" />
          <line x1={ex} y1={-ey} x2={tx} y2={-ty} className="link two" />
        </g>
        <circle r={7} className="joint" />
        <circle cx={ex} cy={-ey} r={5.5} className="joint" />
        <circle cx={x} cy={-y} r={17} className="grab" />
        <circle cx={x} cy={-y} r={5} className="target" />
      </svg>
      <div className="armik-panel">
        <output>
          <span>θ₁ = {deg(th1)}°</span>
          <span>θ₂ = {deg(th2)}°</span>
        </output>
        <label>
          x
          <input type="range" min={-190} max={190} value={x} onChange={(e) => setX(+e.target.value)} />
          <span>{x} mm</span>
        </label>
        <label>
          y
          <input type="range" min={-60} max={190} value={y} onChange={(e) => setY(+e.target.value)} />
          <span>{y} mm</span>
        </label>
        <button type="button" onClick={() => setElbow((s) => -s)}>
          {w.flip}
        </button>
        <p aria-live="polite">{cos2 > 1 ? w.far : cos2 < -1 ? w.near : w.ok}</p>
      </div>
    </figure>
  );
}
