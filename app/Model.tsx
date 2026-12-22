"use client";

import { useEffect, useState } from "react";
import { Eraser, Layers } from "lucide-react";
import type { Telemetry } from "./world3d";

export default function Model({
  label,
  guide,
  expand,
  collapse,
  erase,
}: {
  label: string;
  guide: string;
  expand: string;
  collapse: string;
  erase: string;
}) {
  const [exploded, setExploded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);

  useEffect(() => {
    const onReady = () => setReady(true);
    const onFailed = () => setFailed(true);
    const onTelemetry = (e: Event) => {
      setReady(true);
      setTelemetry((e as CustomEvent<Telemetry>).detail);
    };
    window.addEventListener("scara:ready", onReady);
    window.addEventListener("scara:failed", onFailed);
    window.addEventListener("scara:telemetry", onTelemetry);
    // Stage3D may have mounted before this hydrated
    const check = requestAnimationFrame(() => {
      if (window.__scara) setReady(true);
    });
    return () => {
      cancelAnimationFrame(check);
      window.removeEventListener("scara:ready", onReady);
      window.removeEventListener("scara:failed", onFailed);
      window.removeEventListener("scara:telemetry", onTelemetry);
      window.__scara?.setExploded(false);
    };
  }, []);

  const toggleExplode = () => {
    const next = !exploded;
    setExploded(next);
    window.__scara?.setExploded(next);
  };

  return (
    <div className="stage" data-failed={failed}>
      <div role="img" aria-label={label} className="model" data-world="arm" />
      {ready && (
        <div className="controls">
          {telemetry && (
            <span className="telemetry" aria-hidden="true">
              <span>θ1 {telemetry.th1Deg.toFixed(1)}°</span>
              <span>θ2 {telemetry.th2Deg.toFixed(1)}°</span>
              <span>x {Math.round(telemetry.xMm)} mm</span>
              <span>y {Math.round(telemetry.yMm)} mm</span>
            </span>
          )}
          <span className="hint">{guide}</span>
          <button
            type="button"
            onClick={() => window.__scara?.clearInk()}
            disabled={!telemetry?.hasInk}
          >
            <Eraser size={15} aria-hidden />
            {erase}
          </button>
          <button type="button" onClick={toggleExplode} aria-pressed={exploded}>
            <Layers size={15} aria-hidden />
            {exploded ? collapse : expand}
          </button>
        </div>
      )}
    </div>
  );
}
