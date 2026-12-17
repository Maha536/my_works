"use client";

import Link from "next/link";
import { useState } from "react";

type LinkItem = { href: string; label: string };

export function MobileMenu({ links, signInHref }: { links: LinkItem[]; signInHref?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative z-[60] md:hidden">
      <button
        type="button"
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/40 bg-white/30 text-village-navy"
        aria-expanded={open}
        aria-label="Menu"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sr-only">Menu</span>
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          {open ? (
            <path strokeLinecap="round" d="M6 18 18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>
      {open ? (
        <div className="glass-panel absolute right-0 top-[calc(100%+0.5rem)] z-[70] min-w-[min(100vw-2rem,18rem)] rounded-2xl p-3 shadow-lg">
          <ul className="space-y-1">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="block rounded-xl px-3 py-2.5 text-sm font-medium text-village-navy hover:bg-white/50"
                  onClick={() => setOpen(false)}
                >
                  {l.label}
                </Link>
              </li>
            ))}
            {signInHref ? (
              <li className="border-t border-white/40 pt-2">
                <Link href={signInHref} className="btn-primary block w-full text-center" onClick={() => setOpen(false)}>
                  Sign in
                </Link>
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </div>
  );
}