"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { World } from "./world";
import type { Info } from "./world/places";

declare global {
  interface Window {
    __world?: World;
  }
}

// The root layout depends on the path, so React rebuilds it on every navigation. The world
// lives outside React and is handed to whichever layout is current, which is what lets the
// camera fly from one page into the next.
type Engine = {
  host: HTMLDivElement;
  failed: boolean;
  live: boolean;
  /** How much of the world is there, 0 to 1 */
  done: number;
  /** The door is open: the visitor has seen the loader reach the end */
  open: () => void;
};
let engine: Engine | null = null;

function start(info: Info): Engine {
  const host = document.createElement("div");
  host.className = "world";
  host.setAttribute("aria-hidden", "true");
  const e: Engine = { host, failed: !document.documentElement.dataset.gl, live: false, done: 0, open: () => {} };
  const fail = () => {
    e.failed = true;
    window.__world?.dispose();
    window.__world = undefined;
    delete document.documentElement.dataset.gl;
  };
  if (e.failed) return e;
  window.addEventListener("world:failed", fail);
  const seen = new Promise<void>((go) => (e.open = go));
  e.done = 0.08;
  import("./world")
    .then(async ({ mountWorld }) => {
      // The page stopped waiting and is being read as a document
      if (document.documentElement.dataset.gl !== "boot") return void (e.failed = true);
      e.done = 0.26;
      const world = mountWorld(host, info);
      window.__world = world;
      await world.load((p) => (e.done = 0.26 + p * 0.74));
      e.done = 1;
      await seen;
      if (e.failed) return;
      e.live = true;
      document.documentElement.dataset.gl = "on";
      world.scan(true);
    })
    .catch((err) => {
      console.error(err);
      fail();
    });
  return e;
}

export default function Stage3D({ info, loading }: { info: Info; loading: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Before paint, so a navigation never shows a frame without it
  useLayoutEffect(() => {
    engine ??= start(info);
    ref.current?.append(engine.host);
    if (!engine.failed) document.documentElement.dataset.gl = engine.live ? "on" : "boot";
  }, [info]);

  useEffect(() => {
    if (engine?.live) window.__world?.scan(true);
  }, [pathname]);

  return (
    <>
      <div ref={ref} />
      <Loader label={loading} />
    </>
  );
}

// The first thing to move on the page is a small arm. Its tip draws a circle, and the circle
// is closed when the world is ready. The joint angles are solved for every point.
const L1 = 58;
const L2 = 41;
const R = 88;
const joints = (p: number) => {
  const a = (p - 0.25) * Math.PI * 2;
  const c2 = (R * R - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const t2 = Math.acos(c2);
  const t1 = a - Math.atan2(L2 * Math.sin(t2), L1 + L2 * c2);
  const elbow = [Math.cos(t1) * L1, Math.sin(t1) * L1].map((v) => v.toFixed(2));
  const tip = [Math.cos(a) * R, Math.sin(a) * R].map((v) => v.toFixed(2));
  return { elbow, tip };
};
const START = joints(0);
const TICKS = Array.from({ length: 72 }, (_, k) => {
  const a = (k / 72) * Math.PI * 2;
  const r = k % 6 ? 95 : 98;
  return `M${(Math.cos(a) * 92).toFixed(1)} ${(Math.sin(a) * 92).toFixed(1)}L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
}).join("");

function Loader({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || document.documentElement.dataset.gl !== "boot") return;
    const [arc, upper, fore] = ["arc", "upper", "fore"].map((c) => el.querySelector<SVGElement>("." + c)!);
    const [elbow, tip] = ["elbow", "tip"].map((c) => el.querySelector<SVGElement>("." + c)!);
    const text = el.querySelector("output")!;
    let shown = 0;
    let last = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const goal = engine?.done ?? 0;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      shown = Math.min(goal, shown + (goal - shown) * (1 - Math.exp(-9 * dt)) + 0.12 * dt);
      const j = joints(shown);
      arc.setAttribute("stroke-dashoffset", String(100 - shown * 100));
      upper.setAttribute("d", `M0 0L${j.elbow.join(" ")}`);
      fore.setAttribute("d", `M${j.elbow.join(" ")}L${j.tip.join(" ")}`);
      elbow.setAttribute("transform", `translate(${j.elbow.join(" ")})`);
      tip.setAttribute("transform", `translate(${j.tip.join(" ")})`);
      const percent = Math.round(shown * 100);
      text.textContent = percent + "%";
      el.setAttribute("aria-valuenow", String(percent));
      if (shown > 0.999) return engine?.open();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="loader" ref={ref} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
      <svg viewBox="-104 -104 208 208" aria-hidden="true">
        <path className="ticks" d={TICKS} />
        <circle className="arc" r={R} pathLength={100} strokeDasharray="100" strokeDashoffset="100" transform="rotate(-90)" />
        <path className="upper" d={`M0 0L${START.elbow.join(" ")}`} />
        <path className="fore" d={`M${START.elbow.join(" ")}L${START.tip.join(" ")}`} />
        <circle className="base" r="13" />
        <circle className="elbow" r="8" transform={`translate(${START.elbow.join(" ")})`} />
        <circle className="tip" r="4.5" transform={`translate(${START.tip.join(" ")})`} />
      </svg>
      <output>0%</output>
    </div>
  );
}
