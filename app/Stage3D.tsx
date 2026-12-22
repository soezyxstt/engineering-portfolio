"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { SwarmController } from "./swarm";
import type { Telemetry, WorldController } from "./world3d";

declare global {
  interface Window {
    __scara?: Pick<WorldController, "setExploded" | "clearInk">;
    __swarm?: SwarmController;
  }
}

// Pointing at one of these gathers the sculptures around its picture
const POINTABLE = "#work .project, .tile, .rows a";

// The root layout depends on the path, so React rebuilds it on every navigation. The two
// canvases live outside React and are handed to whichever layout is current, which is what
// lets the sculptures fly from one page into the next.
type Engine = { armHost: HTMLDivElement; swarmHost: HTMLDivElement; arm?: WorldController };
let engine: Engine | null = null;

function start(): Engine {
  const layer = (className: string) => {
    const el = document.createElement("div");
    el.className = className;
    el.setAttribute("aria-hidden", "true");
    return el;
  };
  const e: Engine = { armHost: layer("world-3d"), swarmHost: layer("swarm") };
  Promise.all([import("./world3d"), import("./swarm")])
    .then(([{ mountWorld }, { mountSwarm }]) => {
      e.arm = window.__scara = mountWorld(e.armHost, (t: Telemetry) => {
        window.dispatchEvent(new CustomEvent("scara:telemetry", { detail: t }));
      });
      e.arm.scan();
      window.dispatchEvent(new CustomEvent("scara:ready"));
      window.__swarm = mountSwarm(e.swarmHost);
      window.__swarm.scan();
    })
    .catch(() => {
      // No WebGL: the hero falls back to a still image
      if (!e.arm) window.dispatchEvent(new CustomEvent("scara:failed"));
    });
  return e;
}

export default function Stage3D() {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Before paint, so a navigation never shows a frame without them
  useLayoutEffect(() => {
    engine ??= start();
    ref.current?.append(engine.armHost, engine.swarmHost);
  }, []);

  useEffect(() => {
    const onPoint = (e: Event) => {
      const item = (e.target as HTMLElement | null)?.closest?.(POINTABLE);
      if (!item || window.innerWidth <= 800) return;
      const entering = e.type === "pointerover" || e.type === "focusin";
      if (item.matches(".project")) engine?.arm?.setOccluded(entering);
      window.__swarm?.gather(entering ? item.querySelector<HTMLElement>(".shot") : null);
    };
    const events = ["pointerover", "pointerout", "focusin", "focusout"];
    events.forEach((n) => document.addEventListener(n, onPoint));
    return () => events.forEach((n) => document.removeEventListener(n, onPoint));
  }, []);

  useEffect(() => {
    engine?.arm?.setOccluded(false);
    engine?.arm?.scan();
    window.__swarm?.scan();
  }, [pathname]);

  return <div ref={ref} />;
}
