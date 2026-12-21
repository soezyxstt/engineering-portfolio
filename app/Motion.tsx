"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type Chapter = { id: string; num: string; label: string };

export default function Motion() {
  const pathname = usePathname();
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "cover" | "reveal">("idle");
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [activeChapter, setActiveChapter] = useState<string>("");
  const barRef = useRef<HTMLDivElement>(null);
  const pendingPath = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);

  // 3D spatial page transition controller: recedes outgoing <main> in 3D + warps persistent 3D world
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        reduced.matches
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.getAttribute("type") === "application/pdf"
      ) {
        return;
      }
      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:")) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname.endsWith(".pdf")) return;

      const normalize = (p: string) => (p.endsWith("/") ? p : p + "/");
      const current = normalize(window.location.pathname);
      const next = normalize(url.pathname);
      if (current === next && !url.hash) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      if (current === next && url.hash) return;

      document.querySelectorAll("header details[open]").forEach((d) => {
        d.removeAttribute("open");
      });

      e.preventDefault();
      pendingPath.current = next;
      document.documentElement.dataset.nav = "leaving";
      window.__scaraWarp?.();
      setPhase("cover");

      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        router.push(url.pathname + url.search + url.hash);
      }, 280);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [router]);

  // Trigger 3D spatial entrance when pathname settles
  useEffect(() => {
    if (pendingPath.current === null && phase === "idle") return;
    pendingPath.current = null;
    document.documentElement.dataset.nav = "entering";
    const raf = requestAnimationFrame(() => {
      setPhase("reveal");
      const t1 = window.setTimeout(() => {
        delete document.documentElement.dataset.nav;
      }, 480);
      const t2 = window.setTimeout(() => setPhase("idle"), 560);
      timerRef.current = t2;
      return () => window.clearTimeout(t1);
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Universal 3D scroll choreography: reveals, section depth, parallax, 3D card tilt, kinetic counters
  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const chapterEls = Array.from(
      document.querySelectorAll<HTMLElement>("[data-chapter]"),
    );
    const list: Chapter[] = chapterEls.map((el, idx) => ({
      id: el.id || `sec-${idx}`,
      num: String(idx + 1).padStart(2, "0"),
      label: el.dataset.chapter || "",
    }));
    const initRaf = requestAnimationFrame(() => {
      setChapters(list);
      if (list[0]) setActiveChapter(list[0].id);
    });

    const reveals = Array.from(
      document.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    const counters = Array.from(
      document.querySelectorAll<HTMLElement>("[data-count]"),
    );

    if (reduced) {
      reveals.forEach((el) => el.setAttribute("data-shown", "true"));
      counters.forEach((el) => {
        el.textContent = el.dataset.count || el.textContent;
      });
      return () => cancelAnimationFrame(initRaf);
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-shown", "true");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 },
    );
    reveals.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        el.setAttribute("data-shown", "true");
      } else {
        io.observe(el);
      }
    });

    const countIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const target = Number(el.dataset.count || "0");
          if (!target) return;
          countIo.unobserve(el);
          const start = performance.now();
          const duration = 1100;
          const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = String(Math.round(eased * target));
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.2 },
    );
    counters.forEach((el) => countIo.observe(el));

    // Tactile 3D pointer tilt on cards & portrait (desktop hover devices)
    const tiltEls = Array.from(
      document.querySelectorAll<HTMLElement>(".tile, .portrait, .cards blockquote"),
    );
    const tiltHandlers: Array<() => void> = [];
    if (window.matchMedia("(hover: hover)").matches) {
      tiltEls.forEach((el) => {
        const onMove = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) return;
          const nx = (e.clientX - r.left) / r.width - 0.5; // -0.5..0.5
          const ny = (e.clientY - r.top) / r.height - 0.5;
          el.style.setProperty("--rx", `${(-ny * 8).toFixed(2)}deg`);
          el.style.setProperty("--ry", `${(nx * 10).toFixed(2)}deg`);
        };
        const onLeave = () => {
          el.style.setProperty("--rx", "0deg");
          el.style.setProperty("--ry", "0deg");
        };
        el.addEventListener("pointermove", onMove, { passive: true });
        el.addEventListener("pointerleave", onLeave);
        tiltHandlers.push(() => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerleave", onLeave);
        });
      });
    }

    // Continuous 60fps scroll-linked 3D section depth, parallax, hero recede, progress bar
    const parallaxEls = Array.from(
      document.querySelectorAll<HTMLElement>("[data-parallax]"),
    );
    const depthSections = Array.from(
      document.querySelectorAll<HTMLElement>(".block"),
    );
    const heroEl = document.querySelector<HTMLElement>(".showcase");

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const vh = window.innerHeight || 1;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - vh,
      );
      const y = window.scrollY;
      const progress = Math.min(1, Math.max(0, y / maxScroll));

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress})`;
      }

      if (heroEl) {
        const heroH = Math.max(1, heroEl.offsetHeight);
        const hp = Math.min(1, Math.max(0, y / heroH));
        heroEl.style.setProperty("--hero-p", hp.toFixed(4));
      }

      // 3D section entrance depth: smoothly flattens from 1 (below viewport) to 0 (in view)
      for (const sec of depthSections) {
        const rect = sec.getBoundingClientRect();
        const enter = Math.max(0, Math.min(1, (rect.top - vh * 0.12) / (vh * 0.9)));
        sec.style.setProperty("--enter", enter.toFixed(4));
      }

      for (const el of parallaxEls) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;
        const center = rect.top + rect.height * 0.5;
        const p = Math.max(-1, Math.min(1, (vh * 0.5 - center) / (vh * 0.65)));
        el.style.setProperty("--p", p.toFixed(4));
      }

      if (chapterEls.length > 0) {
        let current = chapterEls[0].id;
        const probe = vh * 0.38;
        for (const el of chapterEls) {
          if (el.getBoundingClientRect().top <= probe) {
            current = el.id;
          }
        }
        setActiveChapter(current);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(initRaf);
      io.disconnect();
      countIo.disconnect();
      tiltHandlers.forEach((fn) => fn());
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [pathname]);

  return (
    <>
      <div className="scroll-progress" aria-hidden="true">
        <div ref={barRef} />
      </div>
      <div className="page-curtain" data-phase={phase} aria-hidden="true">
        <span className="shutter-top" />
        <span className="shutter-bottom" />
      </div>
      {chapters.length > 1 && (
        <aside className="chapter-rail" aria-label="Page sections">
          {chapters.map((ch) => (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              data-active={activeChapter === ch.id}
              title={ch.label}
            >
              <span className="num">{ch.num}</span>
              <span className="tick" />
              <span className="lbl">{ch.label}</span>
            </a>
          ))}
        </aside>
      )}
    </>
  );
}
