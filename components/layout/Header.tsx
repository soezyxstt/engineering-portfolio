"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { BrandMark } from "@/components/ui/BrandMark";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

const navItems = [
  { label: "Work", href: "/work" },
  { label: "Robotics", href: "/robotics" },
  { label: "Software", href: "/software" },
  { label: "Leadership", href: "/leadership" },
  { label: "About", href: "/about" },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`site-header${scrolled || open ? " is-scrolled" : ""}`}>
      <div className="header-inner">
        <Link href="/" className="brand" aria-label="Adi Haditya Nursyam, home" onClick={() => setOpen(false)}>
          <BrandMark />
        </Link>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname.startsWith(item.href) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
          <Link href="/resume" className="nav-resume" aria-current={pathname === "/resume" ? "page" : undefined}>
            Résumé
          </Link>
          <ThemeSwitcher compact />
        </nav>

        <button
          type="button"
          className="menu-button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <motion.nav
        id="mobile-navigation"
        className={`mobile-nav ${open ? "is-open" : ""}`}
        aria-label="Mobile navigation"
        aria-hidden={!open}
        inert={!open}
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
      >
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
            {item.label}
          </Link>
        ))}
        <Link href="/archive" onClick={() => setOpen(false)}>
          Archive
        </Link>
        <Link href="/resume" onClick={() => setOpen(false)}>
          Résumé
        </Link>
        <div className="mobile-theme-row">
          <span>Appearance</span>
          <ThemeSwitcher />
        </div>
      </motion.nav>
    </header>
  );
}
