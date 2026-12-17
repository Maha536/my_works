"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBell, IconFestival, IconHome, IconMap } from "@/components/ui/Icons";

const items = [
  { href: "/", label: "Home", Icon: IconHome },
  { href: "/village", label: "Village", Icon: IconMap },
  { href: "/sankranthi", label: "Festival", Icon: IconFestival },
  { href: "/notifications", label: "Alerts", Icon: IconBell },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="glass-nav glass-nav-scrolled fixed bottom-3 left-3 right-3 z-50 px-2 py-2 sm:hidden"
      aria-label="Mobile"
    >
      <ul className="flex justify-around">
        {items.map(({ href, label, Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return (
            <li key={href}>
              <Link
                href={href}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition ${
                  active ? "bg-white/50 text-village-navy" : "text-village-navy/55"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "text-village-gold" : ""}`} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}