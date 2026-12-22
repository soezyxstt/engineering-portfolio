"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

// Figures for the two-link arm article. Lengths in mm, angles in radians, y up.
// Test numbers come from the final-year report; the sensor figure is a simulation.

type Lang = "en" | "id";
type L = { lang?: Lang; children?: ReactNode };

const L1 = 100;
const L2 = 70;
const RAD = 180 / Math.PI;
const A: [number, number] = [140, 45];
const B: [number, number] = [60, 155];

const solve = (x: number, y: number, elbow = -1) => {
  const c2 = (x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const th2 = elbow * Math.acos(Math.max(-1, Math.min(1, c2)));
  const th1 = Math.atan2(y, x) - Math.atan2(L2 * Math.sin(th2), L1 + L2 * Math.cos(th2));
  return [th1, th2] as const;
};
const elbowAt = (th1: number) => [L1 * Math.cos(th1), L1 * Math.sin(th1)] as const;
const tipAt = (th1: number, th2: number) =>
  [L1 * Math.cos(th1) + L2 * Math.cos(th1 + th2), L1 * Math.sin(th1) + L2 * Math.sin(th1 + th2)] as const;

const f = (v: number) => +v.toFixed(2);
const line = (pts: (readonly [number, number])[]) =>
  "M" + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join("L");
const num = (v: number, lang: Lang, d = 1) =>
  v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
/** Arc around (x, y) in y-up angles */
const arc = (x: number, y: number, r: number, a: number, b: number) => {
  const p = (t: number) => `${f(x + r * Math.cos(t))} ${f(-y - r * Math.sin(t))}`;
  return `M${p(a)}A${r} ${r} 0 ${Math.abs(b - a) > Math.PI ? 1 : 0} ${b > a ? 0 : 1} ${p(b)}`;
};

function Arm({ th1, th2, ghost }: { th1: number; th2: number; ghost?: boolean }) {
  const [ex, ey] = elbowAt(th1);
  const [tx, ty] = tipAt(th1, th2);
  return (
    <g className={ghost ? "f-arm ghost" : "f-arm"}>
      <line x2={f(ex)} y2={f(-ey)} className="one" />
      <line x1={f(ex)} y1={f(-ey)} x2={f(tx)} y2={f(-ty)} className="two" />
      <circle r={5} />
      <circle cx={f(ex)} cy={f(-ey)} r={4} />
    </g>
  );
}

const Caption = ({ children }: { children?: ReactNode }) =>
  children ? <figcaption>{children}</figcaption> : null;

// ------------------------------------------------------------------ geometry

export function ArmGeometry({ lang = "en", children }: L) {
  const [th1, th2] = solve(120, 60);
  // Rounded, so the server and the browser write the same attributes
  const [ex, ey] = elbowAt(th1).map(f);
  const [tx, ty] = [120, 60];
  const g = Math.atan2(ty, tx);
  const w =
    lang === "id"
      ? { a: "Arah maju", b: "Arah balik", l: "Diagram geometri lengan dua ruas untuk kinematika langsung dan balik" }
      : { a: "Forward", b: "Inverse", l: "Geometry of a two-link arm for forward and inverse kinematics" };
  return (
    <figure className="wide">
      <div className="fig pair" role="img" aria-label={w.l}>
        <div>
          <p>{w.a}</p>
          <svg viewBox="-26 -112 184 150">
            <line x1={-14} x2={150} className="f-axis" />
            <line y1={14} y2={-106} className="f-axis" />
            <line x1={ex} x2={ex} y1={-ey} y2={10} className="f-dash" />
            <line x1={tx} x2={tx} y1={-ty} y2={10} className="f-dash" />
            <path d={`M1 10H${f(ex - 1)}M${f(ex + 1)} 10H${tx - 1}`} className="f-span" />
            <text x={f(ex / 2)} y={22} textAnchor="middle" className="s">L₁ cos θ₁</text>
            <text x={f((ex + tx) / 2 + 4)} y={22} textAnchor="middle" className="s">L₂ cos(θ₁+θ₂)</text>
            <path d={arc(0, 0, 24, 0, th1)} className="f-arc" />
            <line x1={ex} y1={-ey} x2={f(ex * 1.34)} y2={f(-ey * 1.34)} className="f-dash" />
            <path d={arc(ex, ey, 20, th1, th1 + th2)} className="f-arc" />
            <Arm th1={th1} th2={th2} />
            <circle cx={tx} cy={-ty} r={4.5} className="f-hot" />
            <text x={27} y={-13}>θ₁</text>
            <text x={f(ex + 21)} y={f(-ey - 11)}>θ₂</text>
            <text x={14} y={-52} textAnchor="end">L₁</text>
            <text x={100} y={-80} textAnchor="middle">L₂</text>
            <text x={126} y={-63}>(x, y)</text>
          </svg>
        </div>
        <div>
          <p>{w.b}</p>
          <svg viewBox="-26 -112 184 150">
            <line x1={-14} x2={150} className="f-axis" />
            <path d={`M0 0L${f(ex)} ${f(-ey)}L${tx} ${-ty}Z`} className="f-fill" />
            <line x2={tx} y2={-ty} className="f-sight" />
            <path d={arc(0, 0, 50, 0, g)} className="f-arc" />
            <path d={arc(0, 0, 30, g, th1)} className="f-arc hot" />
            <Arm th1={th1} th2={th2} />
            <circle cx={tx} cy={-ty} r={4.5} className="f-hot" />
            <text x={54} y={-9}>γ</text>
            <text x={25} y={-24}>α</text>
            <text x={14} y={-52} textAnchor="end">L₁</text>
            <text x={94} y={-83} textAnchor="middle">L₂</text>
            <text x={80} y={-26}>r</text>
            <text x={62} y={22} textAnchor="middle" className="s">θ₁ = γ + α</text>
          </svg>
        </div>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

// ------------------------------------------------------------------ singularity

const need = (r: number) => {
  const c = (r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const s = Math.sqrt(Math.max(1e-9, 1 - c * c));
  return ((r * 40) / (L1 * L2 * s)) * RAD;
};

export function ArmSpeed({ lang = "en", children }: L) {
  const [r, setR] = useState(120);
  const w =
    lang === "id"
      ? { r: "Jarak", s: "Putaran siku", y: "°/s yang dibutuhkan siku", x: "Jarak ujung dari pangkal (mm)", l: "Lengan memanjang dengan laju ujung 40 mm/s", over: "lebih dari 360" }
      : { r: "Distance", s: "Elbow speed", y: "°/s the elbow needs", x: "Distance from base to tip (mm)", l: "Arm reaching outward with the tip at 40 mm/s", over: "over 360" };
  const X = (v: number) => f(34 + ((v - 30) / 140) * 316);
  const Y = (v: number) => f(176 - (Math.min(v, 372) / 360) * 160);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let v = 30.02; v < 169.98; v += v < 32 || v > 160 ? 0.08 : 1) if (need(v) <= 372) pts.push([X(v), Y(need(v))]);
    return line(pts);
  }, []);
  const v = need(r);
  const [th1, th2] = solve(r, 0);
  return (
    <figure className="wide">
      <div className="fig duo">
        <div>
          <svg viewBox="-24 -84 214 124" role="img" aria-label={w.l}>
            <line x1={-20} x2={186} className="f-axis" />
            <line x2={r} className="f-sight" />
            <Arm th1={th1} th2={th2} />
            <path d={`M${r + 6} 14h${f(Math.min(16, 180 - r))}m-5 -4l5 4l-5 4`} className="f-arrow" />
            <circle cx={r} r={4.5} className="f-hot" />
          </svg>
          <div className="readout">
            <span>{w.r} <b>{r} mm</b></span>
            <span>{w.s} <b>{v > 360 ? w.over : num(v, lang, 0)}°/s</b></span>
          </div>
        </div>
        <div>
          <svg viewBox="0 0 360 210" role="img" aria-label={w.y}>
            {[0, 120, 240, 360].map((t) => (
              <g key={t}>
                <line x1={34} x2={350} y1={Y(t)} y2={Y(t)} className="f-grid" />
                <text x={28} y={Y(t) + 4} textAnchor="end" className="m">{t}</text>
              </g>
            ))}
            {[30, 70, 120, 170].map((t) => (
              <text key={t} x={X(t)} y={192} textAnchor="middle" className="m">{t}</text>
            ))}
            <text x={192} y={207} textAnchor="middle" className="m">{w.x}</text>
            <text x={40} y={10} className="m">{w.y}</text>
            <path d={curve} className="f-line hot" />
            <line x1={X(r)} x2={X(r)} y1={16} y2={176} className="f-cross" />
            <circle cx={X(r)} cy={Y(v)} r={5} className="f-dot hot" />
          </svg>
          <label className="slide">
            <span>{w.r}</span>
            <input type="range" min={31} max={169} value={r} onChange={(e) => setR(+e.target.value)} />
          </label>
        </div>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

// ------------------------------------------------------------------ workspace

export function ArmWorkspace({ lang = "en", children }: L) {
  const w =
    lang === "id"
      ? { l: "Ruang kerja robot: cincin antara 70,7 mm dan 170 mm, dari −30° sampai 210°", hole: "70,7 mm", geo: "30 mm", out: "170 mm", direct: "Garis langsung, melewati lubang", via: "Lewat titik antara", geoL: "Batas geometris" }
      : { l: "Robot workspace: a ring between 70.7 mm and 170 mm, from −30° to 210°", hole: "70.7 mm", geo: "30 mm", out: "170 mm", direct: "Direct line, through the hole", via: "By way of a midpoint", geoL: "Geometric limit" };
  const a0 = -30 / RAD;
  const a1 = 210 / RAD;
  const p = (r: number, a: number) => `${f(r * Math.cos(a))} ${f(-r * Math.sin(a))}`;
  const ring = `M${p(170, a0)}A170 170 0 1 0 ${p(170, a1)}L${p(70.7, a1)}A70.7 70.7 0 1 1 ${p(70.7, a0)}Z`;
  return (
    <figure className="wide">
      <div className="fig">
        <svg viewBox="-190 -186 380 284" role="img" aria-label={w.l} className="cap">
          <path d={ring} className="f-ring" />
          <circle r={30} className="f-ref" />
          <path d="M-120 -40H120" className="f-line mute dash" />
          <path d="M-120 -40L0 -120L120 -40" className="f-line hot" />
          <circle cx={-120} cy={-40} r={5} className="f-dot ink" />
          <circle cx={0} cy={-120} r={5} className="f-dot hot" />
          <circle cx={120} cy={-40} r={5} className="f-dot ink" />
          <circle r={3.5} className="f-pin" />
          <text x={0} y={-151} textAnchor="middle">{w.out}</text>
          <text x={0} y={-52} textAnchor="middle">{w.hole}</text>
          <text x={0} y={20} textAnchor="middle" className="s">{w.geo}</text>
        </svg>
        <ul className="keys">
          <li><i className="hot" />{w.via}</li>
          <li><i className="mute dash" />{w.direct}</li>
          <li><i className="ref" />{w.geoL}</li>
        </ul>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

// ------------------------------------------------------------------ straight line

const DIST = Math.hypot(B[0] - A[0], B[1] - A[1]);
const V = 40;
const ACC = 80;
const T = DIST / V + V / ACC;
const speedAt = (t: number) => Math.max(0, Math.min(V, ACC * t, ACC * (T - t)));
const wayAt = (t: number) => {
  const ta = V / ACC;
  if (t < ta) return (ACC * t * t) / 2;
  if (t > T - ta) return DIST - (ACC * (T - t) ** 2) / 2;
  return V * t - (V * V) / (2 * ACC);
};
const ja = solve(...A);
const jb = solve(...B);
const onLine = (s: number) => [A[0] + (B[0] - A[0]) * s, A[1] + (B[1] - A[1]) * s] as const;
const onJoints = (s: number) => tipAt(ja[0] + (jb[0] - ja[0]) * s, ja[1] + (jb[1] - ja[1]) * s);
const bow = line(Array.from({ length: 41 }, (_, i) => onJoints(i / 40)).map(([x, y]) => [x, -y] as const));

export function ArmPath({ lang = "en", children }: L) {
  const [t, setT] = useState(1.6);
  const [playing, setPlaying] = useState(false);
  const raf = useRef(0);
  const w =
    lang === "id"
      ? { play: "Jalankan", stop: "Jeda", straight: "Target digeser di garis", joints: "Sendi diputar dengan laju tetap", time: "Waktu", v: "Laju ujung (mm/s)", l: "Lengan bergerak dari (140, 45) ke (60, 155)", off: "Selisih kedua lintasan", sec: "Waktu (s)" }
      : { play: "Play", stop: "Pause", straight: "Target moved along the line", joints: "Joints turned at a steady rate", time: "Time", v: "Tip speed (mm/s)", l: "Arm moving from (140, 45) to (60, 155)", off: "Gap between the paths", sec: "Time (s)" };

  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const tick = (n: number) => {
      const dt = Math.min(0.05, (n - last) / 1000);
      last = n;
      setT((v) => Math.min(T, v + dt));
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing]);
  const running = playing && t < T;

  const s = wayAt(t) / DIST;
  const [x, y] = onLine(s);
  const [jx, jy] = onJoints(s);
  const [th1, th2] = solve(x, y);
  const X = (v: number) => f(30 + (v / 4) * 320);
  const Y = (v: number) => f(92 - (v / V) * 70);
  return (
    <figure className="wide">
      <div className="fig duo">
        <div>
          <svg viewBox="-20 -178 200 196" role="img" aria-label={w.l}>
            <line x1={-14} x2={176} className="f-axis" />
            <line y1={12} y2={-174} className="f-axis" />
            <Arm th1={th1} th2={th2} />
            <path d={bow} className="f-line mute" />
            <path d={`M${A[0]} ${-A[1]}L${B[0]} ${-B[1]}`} className="f-line hot" />
            <circle cx={f(jx)} cy={f(-jy)} r={4} className="f-dot mute" />
            <circle cx={f(x)} cy={f(-y)} r={4.5} className="f-dot hot" />
          </svg>
        </div>
        <div>
          <ul className="keys">
            <li><i className="hot" />{w.straight}</li>
            <li><i className="mute" />{w.joints}</li>
          </ul>
          <svg viewBox="0 0 360 126" role="img" aria-label={w.v}>
            <text x={30} y={10} className="m">{w.v}</text>
            {[0, 20, 40].map((v) => (
              <g key={v}>
                <line x1={30} x2={350} y1={Y(v)} y2={Y(v)} className="f-grid" />
                <text x={24} y={Y(v) + 4} textAnchor="end" className="m">{v}</text>
              </g>
            ))}
            {[0, 1, 2, 3, 4].map((v) => (
              <text key={v} x={X(v)} y={107} textAnchor="middle" className="m">{v}</text>
            ))}
            <text x={190} y={122} textAnchor="middle" className="m">{w.sec}</text>
            <path d={`M${X(0)} ${Y(0)}L${X(0.5)} ${Y(V)}H${f(X(T - 0.5))}L${f(X(T))} ${Y(0)}`} className="f-line hot" />
            <line x1={X(t)} x2={X(t)} y1={18} y2={92} className="f-cross" />
            <circle cx={f(X(t))} cy={f(Y(speedAt(t)))} r={5} className="f-dot hot" />
          </svg>
          <div className="readout">
            <span>θ₁ <b>{num(th1 * RAD, lang)}°</b></span>
            <span>θ₂ <b>{num(th2 * RAD, lang)}°</b></span>
            <span>{w.off} <b>{num(Math.hypot(jx - x, jy - y), lang)} mm</b></span>
          </div>
          <label className="slide">
            <span>{w.time}</span>
            <input type="range" min={0} max={f(T)} step={0.01} value={f(t)} onChange={(e) => { setPlaying(false); setT(Math.min(T, +e.target.value)); }} />
          </label>
          <button
            type="button"
            onClick={() => {
              if (!running && t >= T - 0.01) setT(0);
              setPlaying(!running);
            }}
          >
            {running ? w.stop : w.play}
          </button>
        </div>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

// ------------------------------------------------------------------ sensor noise

const H = 0.002;
const STEPS = Math.round(T / H);

/** Shoulder angle during the test move, read through a noisy potentiometer. Simulated. */
function reading() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  const real: number[] = [];
  const raw: number[] = [];
  let hit = 0;
  for (let i = 0; i <= STEPS; i++) {
    const [x, y] = onLine(wayAt(i * H) / DIST);
    const th = solve(x, y)[0];
    if (rnd() > 0.4975) hit = rnd() * 0.05;
    hit *= 0.8;
    real.push(th);
    raw.push(th + rnd() * 0.0022 + hit);
  }
  return { real, raw };
}

/** Tracking differentiator (Han, 2009) */
function track(raw: number[], r: number) {
  let x1 = raw[0];
  let x2 = 0;
  const d = r * H;
  return raw.map((x0) => {
    const y = x1 - x0 + H * x2;
    const a0 = Math.sqrt(d * d + 8 * r * Math.abs(y));
    const a = Math.abs(y) > d * H ? x2 + ((a0 - d) / 2) * Math.sign(y) : x2 + y / H;
    const u = Math.abs(a) > d ? -r * Math.sign(a) : (-r * a) / d;
    x1 += H * x2;
    x2 += H * u;
    return x2;
  });
}

export function ArmNoise({ lang = "en", children }: L) {
  const [k, setK] = useState(25);
  const w =
    lang === "id"
      ? { raw: "Beda hingga", td: "Tracking differentiator", real: "Kecepatan sebenarnya", y: "Kecepatan bahu (°/s), simulasi", x: "Waktu (s)", r: "Faktor r", l: "Simulasi estimasi kecepatan dari sensor berderau" }
      : { raw: "Finite difference", td: "Tracking differentiator", real: "True speed", y: "Shoulder speed (°/s), simulated", x: "Time (s)", r: "Factor r", l: "Simulated speed estimates from a noisy sensor" };
  const X = (i: number) => f(36 + ((i * H) / 4) * 554);
  const Y = (v: number) => f(110 - (Math.max(-62, Math.min(62, v)) / 60) * 88);
  const data = useMemo(() => reading(), []);
  const base = useMemo(() => {
    const diff = data.raw.map((v, i) => (i ? ((v - data.raw[i - 1]) / H) * RAD : 0));
    const real = data.real.map((v, i) => (i ? ((v - data.real[i - 1]) / H) * RAD : 0));
    const cut = (a: number[], n: number) => line(a.flatMap((v, i) => (i % n ? [] : [[X(i), Y(v)] as const])));
    return { diff: cut(diff, 4), real: cut(real, 20) };
  }, [data]);
  const td = useMemo(
    () => line(track(data.raw, k).flatMap((v, i) => (i % 4 ? [] : [[X(i), Y(v * RAD)] as const]))),
    [data, k],
  );
  return (
    <figure className="wide">
      <div className="fig">
        <ul className="keys">
          <li><i className="pale" />{w.raw}</li>
          <li><i className="hot" />{w.td}</li>
          <li><i className="ref" />{w.real}</li>
        </ul>
        <div className="scroll-x" tabIndex={0} role="region" aria-label={w.l}>
          <svg viewBox="0 0 600 236" role="img" aria-label={w.l} className="broad">
            {[-60, -30, 0, 30, 60].map((v) => (
              <g key={v}>
                <line x1={36} x2={590} y1={Y(v)} y2={Y(v)} className="f-grid" />
                <text x={30} y={Y(v) + 4} textAnchor="end" className="m">{v}</text>
              </g>
            ))}
            {[0, 1, 2, 3, 4].map((v) => (
              <text key={v} x={X(v / H)} y={216} textAnchor="middle" className="m">{v}</text>
            ))}
            <text x={36} y={12} className="m">{w.y}</text>
            <text x={313} y={233} textAnchor="middle" className="m">{w.x}</text>
            <path d={base.diff} className="f-line pale" />
            <path d={td} className="f-line hot" />
            <path d={base.real} className="f-ref" />
          </svg>
        </div>
        <label className="slide">
          <span>{w.r}</span>
          <input type="range" min={1} max={100} value={k} onChange={(e) => setK(+e.target.value)} />
          <b>{k}</b>
        </label>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

// ------------------------------------------------------------------ measured results

// mean and standard deviation, off then on (tables 4.4 and 4.5 of the report)
const RESULTS = {
  line: [[1.59, 0.41, 0.66, 0.11], [3.99, 2.31, 1.43, 0.15], [0.68, 0.12, 1.34, 0.11], [1.34, 0.11, 1.39, 0.19]],
  tip: [[9.45, 2.49, 5.93, 0.53], [15.01, 1.78, 7.45, 1.79], [5.89, 0.42, 7.17, 1.67], [7.17, 1.67, 7.37, 1.79]],
};

export function ArmResults({ lang = "en", children }: L) {
  const [m, setM] = useState<"line" | "tip">("line");
  const w =
    lang === "id"
      ? { rows: ["Tracking differentiator", "Profil trapesium", "Kompensasi inersia", "Kompensasi Coriolis"], line: "Penyimpangan dari garis", tip: "Galat posisi ujung", off: "Mati", on: "Nyala", table: "Lihat angkanya", f: "Fitur" }
      : { rows: ["Tracking differentiator", "Trapezoidal profile", "Inertia compensation", "Coriolis compensation"], line: "Deviation from the line", tip: "Tip position error", off: "Off", on: "On", table: "See the numbers", f: "Feature" };
  const max = m === "line" ? 7.6 : 20;
  const ticks = m === "line" ? [0, 2, 4, 6] : [0, 5, 10, 15];
  const at = (v: number) => `${f((v / max) * 100)}%`;
  return (
    <figure className="wide">
      <div className="fig">
        <div className="switch" role="group" aria-label={w.f}>
          {(["line", "tip"] as const).map((k) => (
            <button type="button" key={k} aria-pressed={m === k} onClick={() => setM(k)}>{w[k]}</button>
          ))}
        </div>
        <ul className="keys">
          <li><i className="dot mute" />{w.off}</li>
          <li><i className="dot hot" />{w.on}</li>
        </ul>
        <div className="dots">
          {w.rows.map((name, i) => {
            const [a, sa, b, sb] = RESULTS[m][i];
            return (
              <div className="row" key={name}>
                <span>{name}</span>
                <div className="track">
                  {ticks.map((t) => <i className="tick" key={t} style={{ left: at(t) }} />)}
                  {[[a, sa, "mute"], [b, sb, "hot"]].map(([v, s, c]) => (
                    <div className={"mark " + c} key={c} title={`${c === "hot" ? w.on : w.off}: ${num(+v, lang, 2)} ± ${num(+s, lang, 2)} mm`}>
                      <i className="sd" style={{ left: at(+v - +s), width: at(+s * 2) }} />
                      <i className="pt" style={{ left: at(+v) }} />
                      <small style={{ left: at(+v + +s) }}>{num(+v, lang, 2)}</small>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <div className="row scale" aria-hidden="true">
            <span />
            <div className="track">
              {ticks.map((t) => <small key={t} style={{ left: at(t) }}>{t}{t ? "" : " mm"}</small>)}
            </div>
          </div>
        </div>
        <details>
          <summary>{w.table}</summary>
          <div className="scroll-x" tabIndex={0} role="region" aria-label={w[m]}>
            <table>
              <thead><tr><th>{w.f}</th><th>{w.off} (mm)</th><th>{w.on} (mm)</th></tr></thead>
              <tbody>
                {w.rows.map((name, i) => {
                  const [a, sa, b, sb] = RESULTS[m][i];
                  return (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>{num(a, lang, 2)} ± {num(sa, lang, 2)}</td>
                      <td>{num(b, lang, 2)} ± {num(sb, lang, 2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </details>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

const UPHILL = [[0, 0.95, 0.95], [5, 2.16, 2.95], [10, 8.66, 4], [15, 97.77, 8.45]];

export function ArmGravity({ lang = "en", children }: L) {
  const [i, setI] = useState(3);
  const [deg, off, on] = UPHILL[i];
  const w =
    lang === "id"
      ? { off: "Tanpa kompensasi", on: "Dengan kompensasi", tilt: "Kemiringan alas", err: "Jarak berhenti dari target", l: "Alas robot dimiringkan" }
      : { off: "Without compensation", on: "With compensation", tilt: "Base tilt", err: "Distance from the target at rest", l: "Robot base tilted" };
  return (
    <figure className="wide">
      <div className="fig duo">
        <div>
          <svg viewBox="-14 -96 210 116" role="img" aria-label={`${w.l} ${deg}°`}>
            <line x1={-8} x2={190} className="f-axis" />
            <g transform={`rotate(${-deg})`} className="f-tilt">
              <rect x={0} y={-7} width={176} height={7} className="plate" />
              <rect x={128} y={-31} width={26} height={24} className="base" />
              <rect x={52} y={-41} width={102} height={11} rx={5.5} className="one" />
              <rect x={20} y={-29} width={44} height={8} rx={4} className="two" />
            </g>
            {deg > 0 && <path d={arc(0, 0, 100, 0, deg / RAD)} className="f-arc hot" />}
            {deg > 0 && <text x={106} y={-6}>{deg}°</text>}
          </svg>
          <div className="switch" role="group" aria-label={w.tilt}>
            {UPHILL.map(([d], k) => (
              <button type="button" key={d} aria-pressed={k === i} onClick={() => setI(k)}>{d}°</button>
            ))}
          </div>
        </div>
        <div className="bars" aria-live="polite">
          <p>{w.err}</p>
          {[[w.off, off, "mute"], [w.on, on, "hot"]].map(([name, v, c]) => (
            <div key={c}>
              <span>{name}</span>
              <div><i className={"" + c} style={{ width: `${f(+v * 0.7)}%` }} /><b>{num(+v, lang, 2)} mm</b></div>
            </div>
          ))}
        </div>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}

// ------------------------------------------------------------------ control loop

export function ArmLoop({ lang = "en", children }: L) {
  const steps =
    lang === "id"
      ? [["Baca sensor", "Sudut kedua sendi dari potensiometer"], ["Saring", "Taksir kecepatan sendi"], ["Geser target", "Titik berikutnya di garis"], ["Kinematika balik", "Titik menjadi dua sudut"], ["Hitung model", "Inersia, Coriolis, gravitasi"], ["PID", "Koreksi sisa galat sudut"], ["Gerakkan motor", "PWM di bahu, langkah di siku"]]
      : [["Read sensors", "Both joint angles from potentiometers"], ["Filter", "Estimate joint speed"], ["Move the target", "Next point on the line"], ["Inverse kinematics", "Point into two angles"], ["Evaluate the model", "Inertia, Coriolis, gravity"], ["PID", "Correct the remaining error"], ["Drive the motors", "PWM at the shoulder, steps at the elbow"]];
  const again = lang === "id" ? "Ulangi setiap 2 milidetik" : "Repeat every 2 milliseconds";
  return (
    <figure className="wide">
      <div className="fig">
        <ol className="loop">
          {steps.map(([a, b], i) => (
            <li key={a} className={i === 3 ? "hot" : undefined}>
              <b>{a}</b>
              <span>{b}</span>
            </li>
          ))}
          <li className="again"><b>{again}</b></li>
        </ol>
      </div>
      <Caption>{children}</Caption>
    </figure>
  );
}
