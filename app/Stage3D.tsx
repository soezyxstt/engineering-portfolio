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
// is closed when the world is ready. The elbow keeps its angle, solved once for the radius of the
// circle, so the arm turns as one piece.
//
// Building the world keeps the main thread busy for up to half a second at a time. So the loader
// is made of CSS animations of transform and opacity, which the browser runs elsewhere, and this
// component only sets how fast they go. They start with the first paint, before any script.
const L1 = 58;
const L2 = 41;
const R = 88;
const [ELBOW, TIP] = (() => {
  const c2 = (R * R - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  const t2 = Math.acos(c2);
  const t1 = -Math.PI / 2 - Math.atan2(L2 * Math.sin(t2), L1 + L2 * c2);
  return [`${(Math.cos(t1) * L1).toFixed(2)} ${(Math.sin(t1) * L1).toFixed(2)}`, `0 ${-R}`];
})();
const TICKS = Array.from({ length: 72 }, (_, k) => {
  const a = (k / 72) * Math.PI * 2;
  const r = k % 6 ? 95 : 98;
  return `M${(Math.cos(a) * 92).toFixed(1)} ${(Math.sin(a) * 92).toFixed(1)}L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
}).join("");
const BOX = "-104 -104 208 208";
const PERCENT = Array.from({ length: 101 }, (_, k) => k + "%").join("\n");

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Half of the circle. Turned behind a window, it draws one side of it. */
const Half = ({ turns }: { turns?: boolean }) => (
  <svg className={turns ? "turn" : undefined} viewBox={BOX}>
    <path className="arc" d={turns ? `M0 ${R}A${R} ${R} 0 0 1 0 ${-R}` : `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}`} />
  </svg>
);

function Loader({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || document.documentElement.dataset.gl !== "boot") return;
    const parts = el.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation);
    const whole = Number(parts[0]?.effect?.getComputedTiming().duration) || 1;
    let rate = 1;
    let told = 1;
    let raf = 0;
    const steer = () => {
      // The page went on without the world
      if (document.documentElement.dataset.gl !== "boot") return;
      const goal = engine?.done ?? 0;
      const at = parts.length ? Number(parts[0].currentTime ?? whole) / whole : 1;
      if (goal >= 1 && at >= 1) {
        el.setAttribute("aria-valuenow", "100");
        return engine?.open();
      }
      // Shares of the circle per second. It slows down before the end, and never closes too early.
      const speed = goal >= 1 ? Math.max(0.55, (1 - at) / 0.6) : clamp((Math.min(goal + 0.08, 0.97) - at) / 1.1, at > 0.96 ? 0.0004 : 0.015, 0.34);
      rate += ((speed * whole) / 1000 - rate) * 0.07;
      if (Math.abs(rate / told - 1) > 0.1) {
        told = rate;
        parts.forEach((a) => a.updatePlaybackRate(rate));
      }
      el.setAttribute("aria-valuenow", String(Math.round(Math.min(1, at) * 100)));
      raf = requestAnimationFrame(steer);
    };
    raf = requestAnimationFrame(steer);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="loader" ref={ref} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
      <div className="dial" aria-hidden="true">
        <svg viewBox={BOX}>
          <path className="ticks" d={TICKS} />
        </svg>
        <div className="side right">
          <Half turns />
        </div>
        <div className="side right late">
          <Half />
        </div>
        <div className="side left late">
          <Half turns />
        </div>
        <svg className="turn" viewBox={BOX}>
          <path className="upper" d={`M0 0L${ELBOW}`} />
          <path className="fore" d={`M${ELBOW}L${TIP}`} />
          <circle className="base" r="13" />
          <circle className="elbow" r="8" transform={`translate(${ELBOW})`} />
          <circle className="tip" r="4.5" transform={`translate(${TIP})`} />
        </svg>
      </div>
      <div className="percent" aria-hidden="true">
        <div>{PERCENT}</div>
      </div>
    </div>
  );
}
