"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

type Chapter = { id: string; label: string };

const COPPER = "#bd3f14";
// The iris takes the colour of the project it opens onto
const TINTS: Record<string, string> = {
  zyx: "#d9e2f4",
  tampiloka: "#cfe6d3",
  pamoka: "#ecd9b8",
  scara: "#f0c9b4",
};
// Outside the component: the layout around it is rebuilt during a navigation
let travelling: "iris" | "shutter" | null = null;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export default function Motion() {
  const pathname = usePathname();
  const router = useRouter();
  const [phase, setPhase] = useState<"idle" | "cover" | "reveal">(
    () => (travelling === "shutter" ? "cover" : "idle"),
  );
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [activeChapter, setActiveChapter] = useState<string>("");
  const barRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  // Page transition: the sculptures close an iris on the click, the page changes behind
  // it, and it opens again. Without WebGL two shutters do the same job.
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
      const to = url.pathname + url.search + url.hash;

      if (timerRef.current) window.clearTimeout(timerRef.current);
      const swarm = window.__swarm;
      if (!swarm) {
        travelling = "shutter";
        setPhase("cover");
        timerRef.current = window.setTimeout(() => router.push(to), 280);
        return;
      }
      travelling = "iris";
      let gone = false;
      const go = () => {
        if (gone) return;
        gone = true;
        if (timerRef.current) window.clearTimeout(timerRef.current);
        router.push(to);
      };
      // Keyboard activation has no pointer position
      const box = anchor.getBoundingClientRect();
      const x = e.detail ? e.clientX : box.left + box.width / 2;
      const y = e.detail ? e.clientY : box.top + box.height / 2;
      const slug = /\/work\/([^/]+)/.exec(url.pathname)?.[1] ?? "";
      swarm.close(x, y, TINTS[slug] ?? COPPER).then(go);
      timerRef.current = window.setTimeout(go, 1000);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [router]);

  // Open again once the new page is in place
  useEffect(() => {
    const how = travelling;
    travelling = null;
    if (!how) return;
    if (how === "iris") {
      const timer = window.setTimeout(() => window.__swarm?.open(), 90);
      return () => window.clearTimeout(timer);
    }
    const raf = requestAnimationFrame(() => {
      setPhase("reveal");
      timerRef.current = window.setTimeout(() => setPhase("idle"), 560);
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname]);

  // Scroll choreography: section depth, reveals, counters, progress bar, section rail
  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const chapterEls = Array.from(
      document.querySelectorAll<HTMLElement>("[data-chapter]"),
    );
    const list: Chapter[] = chapterEls.map((el, idx) => ({
      id: el.id || `sec-${idx}`,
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

    const parallaxEls = Array.from(
      document.querySelectorAll<HTMLElement>("[data-parallax]"),
    );
    const hero = document.querySelector<HTMLElement>(".showcase");
    const panels = Array.from(document.querySelectorAll<HTMLElement>(".feature"));
    const entering = Array.from(document.querySelectorAll<HTMLElement>(".block, footer"));
    // Attribute only while moving, so settled text is not left on a transformed layer
    const drive = (el: HTMLElement, name: string, v: number) => {
      el.toggleAttribute("data-moving", v > 0.001);
      el.style.setProperty(name, v.toFixed(4));
    };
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

      if (hero) drive(hero, "--leave", clamp01(y / (hero.offsetHeight || 1)));
      const covers = panels.map((el, k) =>
        panels[k + 1] && getComputedStyle(el).position === "sticky"
          ? clamp01(1 - panels[k + 1].getBoundingClientRect().top / vh)
          : 0,
      );
      const away = entering.map((el) => clamp01(el.getBoundingClientRect().top / (vh * 0.72) - 0.25));
      panels.forEach((el, k) => drive(el, "--cover", covers[k]));
      entering.forEach((el, k) => drive(el, "--away", away[k]));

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

    // Pictures lean towards the pointer
    let leaning: HTMLElement | null = null;
    const onLean = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const host = (e.target as Element | null)?.closest?.(".tile, .feature-shot, .next-project, .portrait");
      const el = host?.matches(".portrait") ? (host as HTMLElement) : host?.querySelector<HTMLElement>(".shot");
      if (leaning && leaning !== el) {
        leaning.style.removeProperty("--rx");
        leaning.style.removeProperty("--ry");
      }
      leaning = el ?? null;
      if (!el || !host) return;
      const box = host.getBoundingClientRect();
      el.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * 11}deg`);
      el.style.setProperty("--rx", `${((e.clientY - box.top) / box.height - 0.5) * -9}deg`);
    };

    update();
    document.addEventListener("pointermove", onLean, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(initRaf);
      io.disconnect();
      countIo.disconnect();
      document.removeEventListener("pointermove", onLean);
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
            >
              <span className="tick" />
              <span className="lbl">{ch.label}</span>
            </a>
          ))}
        </aside>
      )}
    </>
  );
}
