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

  // Page transition controller: intercept internal navigations for a crisp architectural curtain wipe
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

      // Close mobile <details> menu if open
      document.querySelectorAll("header details[open]").forEach((d) => {
        d.removeAttribute("open");
      });

      e.preventDefault();
      pendingPath.current = next;
      setPhase("cover");

      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        router.push(url.pathname + url.search + url.hash);
      }, 240);
    };

    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [router]);

  // Trigger reveal when pathname settles
  useEffect(() => {
    if (pendingPath.current === null && phase === "idle") return;
    pendingPath.current = null;
    const raf = requestAnimationFrame(() => {
      setPhase("reveal");
      const t = window.setTimeout(() => setPhase("idle"), 520);
      timerRef.current = t;
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll choreography: reveals, parallax, kinetic counters, progress bar, and chapter rail
  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Collect chapters on current page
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
      return;
    }

    // IntersectionObserver for crisp section & element reveals
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-shown", "true");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
    );
    reveals.forEach((el) => {
      // Immediately show elements already above the fold
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.setAttribute("data-shown", "true");
      } else {
        io.observe(el);
      }
    });

    // Kinetic count-up for stats (e.g. 0 -> 100)
    const countIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const target = Number(el.dataset.count || "0");
          if (!target) return;
          countIo.unobserve(el);
          const start = performance.now();
          const duration = 1050;
          const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = String(Math.round(eased * target));
            if (t < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.2 },
    );
    counters.forEach((el) => countIo.observe(el));

    // Continuous 60fps scroll-linked parallax, hero handoff, progress bar, and active chapter
    const parallaxEls = Array.from(
      document.querySelectorAll<HTMLElement>("[data-parallax]"),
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

      // Hero gentle recede as the next section rises over it
      if (heroEl) {
        const heroH = Math.max(1, heroEl.offsetHeight);
        const hp = Math.min(1, Math.max(0, y / heroH));
        heroEl.style.setProperty("--hero-p", hp.toFixed(4));
      }

      // Parallax items: normalized progress -1 (below) to +1 (above)
      for (const el of parallaxEls) {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) continue;
        const center = rect.top + rect.height * 0.5;
        const p = Math.max(-1, Math.min(1, (vh * 0.5 - center) / (vh * 0.65)));
        el.style.setProperty("--p", p.toFixed(4));
      }

      // Active chapter tracking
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
      <div
        className="page-curtain"
        data-phase={phase}
        aria-hidden="true"
      />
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
