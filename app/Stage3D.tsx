"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import type { Telemetry, WorldController } from "./world3d";

declare global {
  interface Window {
    __scaraSetExploded?: (v: boolean) => void;
    __scaraWarp?: () => void;
  }
}

export default function Stage3D() {
  const hostRef = useRef<HTMLDivElement>(null);
  const ctrlRef = useRef<WorldController | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    let active = true;
    let ctrl: WorldController | null = null;

    import("./world3d")
      .then(({ mountWorld }) => {
        if (!active || !hostRef.current) return;
        ctrl = mountWorld(hostRef.current, (t: Telemetry) => {
          window.dispatchEvent(new CustomEvent("scara:telemetry", { detail: t }));
        });
        ctrlRef.current = ctrl;
        ctrl.setRoute(window.location.pathname);
        window.__scaraSetExploded = (v) => ctrl?.setExploded(v);
        window.__scaraWarp = () => ctrl?.pulseWarp();
        window.dispatchEvent(new CustomEvent("scara:ready"));
      })
      .catch(() => {
        /* WebGL unavailable; fallback image handles hero */
      });

    // Occlude SCARA cleanly when hovering a featured project preview on desktop
    const onOver = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("#work .project")) {
        ctrlRef.current?.setOccluded(true);
      }
    };
    const onOut = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("#work .project")) {
        ctrlRef.current?.setOccluded(false);
      }
    };
    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("focusin", onOver);
    document.addEventListener("focusout", onOut);

    return () => {
      active = false;
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("focusin", onOver);
      document.removeEventListener("focusout", onOut);
      delete window.__scaraSetExploded;
      delete window.__scaraWarp;
      ctrl?.dispose();
      ctrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    ctrlRef.current?.setRoute(pathname);
  }, [pathname]);

  return (
    <div
      ref={hostRef}
      className="world-3d"
      aria-hidden="true"
    />
  );
}
