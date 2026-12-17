import Link from "next/link";
import type { ReactNode } from "react";
import { auth } from "@/lib/auth";
import { FloatingNav } from "@/components/FloatingNav";
import { MobileMenu } from "@/components/MobileMenu";
import { VillageLogo } from "@/components/VillageLogo";

export async function SiteHeader() {
  const session = await auth();
  const user = session?.user;

  const mobileLinks = [
    { href: "/village", label: "Village" },
    { href: "/panchayat", label: "Panchayat" },
    { href: "/sankranthi", label: "Sankranthi" },
    { href: "/contact", label: "Contact" },
    { href: "/nearby", label: "Nearby" },
    ...(user
      ? [
          { href: "/my/registrations", label: "My entries" },
          { href: "/notifications", label: "Notifications" },
          ...(user.role === "MANAGER" || user.role === "ADMIN"
            ? [{ href: "/admin", label: "Admin" }]
            : []),
        ]
      : []),
  ];

  return (
    <header className="pointer-events-none fixed left-0 right-0 top-0 z-50 px-3 pt-3 sm:px-4">
      <FloatingNav>
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-2.5">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <VillageLogo size={40} />
            <span className="flex min-w-0 flex-col">
              <span className="font-display truncate text-base font-semibold leading-tight text-village-navy sm:text-lg">
                Mana PeddiReddyPalli
              </span>
              <span className="font-te truncate text-[10px] text-village-navy/55 sm:text-[11px]">
                పెద్దిరెడ్డిపల్లె
              </span>
            </span>
          </Link>

          <nav className="hidden flex-wrap items-center gap-0.5 text-sm md:flex">
            <NavLink href="/village">Village</NavLink>
            <NavLink href="/panchayat">Panchayat</NavLink>
            <NavLink href="/sankranthi">Sankranthi</NavLink>
            <NavLink href="/contact">Contact</NavLink>
            <NavLink href="/nearby">Nearby</NavLink>
            {user ? (
              <>
                <NavLink href="/my/registrations">My entries</NavLink>
                <NavLink href="/notifications">Notifications</NavLink>
                {(user.role === "MANAGER" || user.role === "ADMIN") && (
                  <NavLink href="/admin" highlight>
                    Admin
                  </NavLink>
                )}
                <span className="glass-pill ml-1 max-w-[9rem] truncate">
                  {user.nickname ?? user.name}
                </span>
                <Link href="/api/auth/signout" className="btn-ghost ml-0.5 py-2 text-xs">
                  Sign out
                </Link>
              </>
            ) : (
              <Link href="/login" className="btn-primary ml-2 py-2">
                Sign in
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            {user ? (
              <span className="glass-pill max-w-[5.5rem] truncate text-[10px]">
                {user.nickname ?? "Member"}
              </span>
            ) : null}
            <MobileMenu links={mobileLinks} signInHref={user ? undefined : "/login"} />
          </div>
        </div>
      </FloatingNav>
    </header>
  );
}

function NavLink({
  href,
  children,
  highlight,
}: {
  href: string;
  children: ReactNode;
  highlight?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
        highlight
          ? "bg-village-gold/25 text-village-navy shadow-sm"
          : "text-village-navy/80 hover:bg-white/55 hover:text-village-navy"
      }`}
    >
      {children}
    </Link>
  );
}