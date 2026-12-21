"use client";

import { useEffect, useState } from "react";
import { Crosshair, Layers } from "lucide-react";
import type { Telemetry } from "./world3d";

export default function Model({
  guide,
  expand,
  collapse,
}: {
  guide: string;
  expand: string;
  collapse: string;
}) {
  const [exploded, setExploded] = useState(false);
  const [ready, setReady] = useState(false);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);

  useEffect(() => {
    const onReady = () => setReady(true);
    const onTelemetry = (e: Event) => {
      const detail = (e as CustomEvent<Telemetry>).detail;
      setReady(true);
      setTelemetry(detail);
    };
    window.addEventListener("scara:ready", onReady);
    window.addEventListener("scara:telemetry", onTelemetry);
    // Sync if Stage3D mounted before Model hydrated
    const check = requestAnimationFrame(() => {
      if (window.__scaraSetExploded) setReady(true);
    });
    return () => {
      cancelAnimationFrame(check);
      window.removeEventListener("scara:ready", onReady);
      window.removeEventListener("scara:telemetry", onTelemetry);
    };
  }, []);

  const toggleExplode = () => {
    const next = !exploded;
    setExploded(next);
    window.__scaraSetExploded?.(next);
  };

  return (
    <div className="stage" data-ready={ready}>
      <div
        role="img"
        aria-label={guide}
        className="model scara-stage"
        data-closed={exploded}
      />
      {ready && (
        <div className="controls">
          {telemetry && (
            <span className="telemetry" aria-hidden="true">
              <em>SCARA 2-DOF</em>
              <span>
                θ₁ {telemetry.th1Deg.toFixed(1)}° · θ₂{" "}
                {telemetry.th2Deg.toFixed(1)}°
              </span>
              <span>
                XY {Math.round(telemetry.xMm)}, {Math.round(telemetry.yMm)} mm
              </span>
            </span>
          )}
          <span className="hint">
            <Crosshair size={14} />
            {guide}
          </span>
          <button type="button" onClick={toggleExplode}>
            <Layers size={15} />
            {exploded ? collapse : expand}
          </button>
        </div>
      )}
    </div>
  );
}
