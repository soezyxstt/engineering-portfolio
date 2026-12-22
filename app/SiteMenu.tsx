"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

/** How long the menu needs to leave, in the world and without it */
const LEAVE = 460;

/**
 * The menu on a phone. In the world its links are solid signs (app/world/signs.ts), and the
 * links themselves lie on top of them. Without WebGL it is a sheet that opens from the button.
 */
export default function SiteMenu({ open, close, children }: { open: string; close: string; children: ReactNode }) {
  const board = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"shut" | "open" | "leaving">("shut");
  const timer = useRef(0);
  const live = useRef(false);

  const set = (on: boolean) => {
    if (on === live.current) return;
    live.current = on;
    window.clearTimeout(timer.current);
    document.documentElement.toggleAttribute("data-menu", on);
    document.querySelectorAll("main, footer").forEach((el) => el.toggleAttribute("inert", on));
    window.__world?.board(on ? board.current : null);
    setState(on ? "open" : "leaving");
    if (!on) timer.current = window.setTimeout(() => setState("shut"), LEAVE);
  };
  const latest = useRef(set);
  useEffect(() => {
    latest.current = set;
  });
  useEffect(() => {
    const shut = () => latest.current(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && shut();
    const wide = window.matchMedia("(min-width: 801px)");
    window.addEventListener("menu:shut", shut);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", shut);
    return () => {
      shut();
      window.clearTimeout(timer.current);
      window.removeEventListener("menu:shut", shut);
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", shut);
    };
  }, []);

  const which = (e: { target: EventTarget }) => {
    const a = (e.target as HTMLElement).closest("a");
    return a ? Array.from(board.current?.querySelectorAll("a") ?? []).indexOf(a) : -1;
  };
  const point = (e: { target: EventTarget }) => window.__world?.point(which(e));
  const onClick = (e: MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    // A document opens in its own tab, and so does a link with a key held down
    if (a?.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) set(false);
    else if (!a) set(false);
  };

  return (
    <details className="menu" open={state !== "shut"} data-state={state}>
      <summary
        aria-label={state === "open" ? close : open}
        aria-expanded={state === "open"}
        onClick={(e) => {
          e.preventDefault();
          set(!live.current);
        }}
      >
        <span className="burger" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </summary>
      <div className="board" ref={board} onClick={onClick} onPointerOver={point} onPointerDown={point} onFocus={point} onPointerLeave={() => window.__world?.point(-1)}>
        {children}
      </div>
    </details>
  );
}
