"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Lighter glass over the hero at top, stronger frosted bar when scrolling.
 */
export function FloatingNav({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`glass-nav pointer-events-auto relative mx-auto max-w-6xl overflow-visible transition-[background,box-shadow,border-color,backdrop-filter] duration-300 ${
        scrolled ? "glass-nav-scrolled" : "glass-nav-hero"
      }`}
    >
      {children}
    </div>
  );
}