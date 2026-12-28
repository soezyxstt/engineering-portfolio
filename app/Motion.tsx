"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type Chapter = { id: string; label: string };

// Outside the component: the layout around it is rebuilt during a navigation
let travelling = false;

export default function Motion() {
  const pathname = usePathname();
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "cover" | "reveal">(() => (travelling ? "cover" : "idle"));
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [active, setActive] = useState("");
  const bar = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const timer = useRef(0);

  // Links inside the site. In the world the text fades and the camera flies to the next page;
  // without WebGL two shutters close and open again.
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as HTMLElement | null)?.closest("a");
      const raw = link?.getAttribute("href");
      if (!link || !raw || link.target === "_blank" || link.hasAttribute("download") || link.type === "application/pdf") return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || /\.(pdf|xml)$/.test(url.pathname)) return;
      const world = window.__world;
      const signs = document.documentElement.hasAttribute("data-menu");

      const tidy = (p: string) => (p.endsWith("/") ? p : p + "/");
      if (tidy(url.pathname) === tidy(window.location.pathname)) {
        window.dispatchEvent(new Event("menu:shut"));
        const stop = url.hash.length > 1 ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
        if (world && (!url.hash || url.hash === "#top" || stop?.matches("[data-stop]"))) {
          e.preventDefault();
          if (stop?.matches("[data-stop]")) world.go(stop);
          else window.scrollTo({ top: 0, behavior: window.scrollY > window.innerHeight * 1.5 ? "instant" : "smooth" });
        } else if (!url.hash) {
          e.preventDefault();
          window.scrollTo({ top: 0 });
        }
        return;
      }

      e.preventDefault();
      const to = url.pathname + url.search + url.hash;
      window.clearTimeout(timer.current);
      if (reduced.matches) return router.push(to);
      if (world) {
        world.leave();
        document.documentElement.dataset.leaving = "true";
        // The chosen sign comes forward before the camera leaves
        timer.current = window.setTimeout(() => router.push(to), signs ? 380 : 190);
      } else {
        travelling = true;
        setPhase("cover");
        timer.current = window.setTimeout(() => router.push(to), 280);
      }
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      window.clearTimeout(timer.current);
    };
  }, [router]);

  useEffect(() => {
    delete document.documentElement.dataset.leaving;
    window.dispatchEvent(new Event("menu:shut"));
    if (!travelling) return;
    travelling = false;
    const raf = requestAnimationFrame(() => {
      setPhase("reveal");
      timer.current = window.setTimeout(() => setPhase("idle"), 560);
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname]);

  // Progress bar and section rail
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-chapter]"));
    // Measured when the page changes size, not while it scrolls
    let tops: number[] = [];
    let max = 1;
    const measure = () => {
      const y = window.scrollY;
      tops = els.map((el) => el.getBoundingClientRect().top + y);
      max = Math.max(1, document.documentElement.scrollHeight - (window.innerHeight || 1));
    };
    let shown = "";
    const first = requestAnimationFrame(() => {
      setChapters(els.map((el) => ({ id: el.id, label: el.dataset.chapter ?? "" })));
      measure();
      update();
    });
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      if (bar.current) bar.current.style.transform = `scaleX(${Math.min(1, y / max)})`;
      let current = els[0]?.id ?? "";
      tops.forEach((top, k) => {
        if (top <= y + window.innerHeight * 0.34) current = els[k].id;
      });
      if (y >= max - 2) current = els.at(-1)?.id ?? current;
      // In the world a chapter begins when the visitor walks there, not when the page passes it
      const { gl, stand } = document.documentElement.dataset;
      if (gl === "on" && stand && els.some((el) => el.id === stand) && document.getElementById(current)?.matches("[data-stop]")) current = stand;
      if (current !== shown) setActive((shown = current));
      // How much of the chapter is left before the next one
      const k = Math.max(0, els.findIndex((el) => el.id === current));
      const end = tops[k + 1] ?? max;
      const done = Math.min(1, Math.max(0, (y - tops[k]) / Math.max(1, end - tops[k])));
      rail.current?.style.setProperty("--done", done.toFixed(3));
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(update);
    };
    const ro = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    ro.observe(document.body);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("world:stand", onScroll);
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("world:stand", onScroll);
      ro.disconnect();
    };
  }, [pathname]);

  return (
    <>
      <div className="scroll-progress" aria-hidden="true">
        <div ref={bar} />
      </div>
      <div className="page-curtain" data-phase={phase} aria-hidden="true">
        <span className="shutter-top" />
        <span className="shutter-bottom" />
      </div>
      {chapters.length > 1 && (
        <aside className="chapter-rail" ref={rail} aria-label="Page sections">
          {chapters.map((ch) => (
            <a key={ch.id} href={`#${ch.id}`} data-active={active === ch.id}>
              <span className="tick" />
              <span className="lbl">{ch.label}</span>
            </a>
          ))}
        </aside>
      )}
    </>
  );
}
