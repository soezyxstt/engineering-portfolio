"use client";

import { useEffect, useRef, useState } from "react";
import { Crosshair, Layers } from "lucide-react";
import type { Telemetry } from "./engine";

export default function Model({
  guide,
  expand,
  collapse,
}: {
  guide: string;
  expand: string;
  collapse: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [exploded, setExploded] = useState(false);
  const [ready, setReady] = useState(false);
  const [telemetry, setTelemetry] = useState<Telemetry | null>(null);

  useEffect(() => {
    let dispose: (() => void) | undefined;
    let active = true;
    import("./engine")
      .then(({ mount }) => {
        if (active && host.current) {
          dispose = mount(host.current, (t) => {
            if (active) setTelemetry(t);
          });
          setReady(true);
        }
      })
      .catch(() => setReady(false));
    return () => {
      active = false;
      dispose?.();
    };
  }, []);

  return (
    <div className="stage">
      <div
        ref={host}
        role="img"
        aria-label={guide}
        tabIndex={ready ? 0 : -1}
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
          <button type="button" onClick={() => setExploded(!exploded)}>
            <Layers size={15} />
            {exploded ? collapse : expand}
          </button>
        </div>
      )}
    </div>
  );
}
