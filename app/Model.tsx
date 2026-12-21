"use client";
import { useEffect, useRef, useState } from "react";
import { Layers, Rotate3D } from "lucide-react";
export default function Model({
  rotate,
  expand,
  collapse,
}: {
  rotate: string;
  expand: string;
  collapse: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [closed, setClosed] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let dispose: (() => void) | undefined,
      active = true;
    import("./engine")
      .then(({ mount }) => {
        if (active && host.current) {
          dispose = mount(host.current);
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
        aria-label={rotate}
        tabIndex={ready ? 0 : -1}
        className="model"
        data-closed={closed}
      />
      {ready && (
        <div className="controls">
          <Rotate3D size={16} />
          {rotate}
          <button onClick={() => setClosed(!closed)}>
            <Layers size={15} />
            {closed ? expand : collapse}
          </button>
        </div>
      )}
    </div>
  );
}
