import Link from "next/link";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mx-4 mb-20 rounded-2xl border border-white/50 bg-white/40 px-4 py-8 shadow-card backdrop-blur-xl sm:mx-auto sm:mb-4 sm:max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-village-navy/70">
          <span className="font-display font-semibold text-village-navy">Mana PeddiReddyPalli</span>
          <span className="mx-2 text-village-cream-dark">·</span>
          పెద్దిరెడ్డిపల్లె · PIN 524236
        </p>
        <div className="flex flex-wrap gap-4 text-sm">
          <Link href="/village" className="text-village-navy/70 hover:text-village-gold">
            Village
          </Link>
          <Link href="/sankranthi" className="text-village-navy/70 hover:text-village-gold">
            Sankranthi
          </Link>
          <Link href="/contact" className="text-village-navy/70 hover:text-village-gold">
            Contact
          </Link>
          <a
            href="https://www.instagram.com/peddireddy_palli/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-village-navy/70 hover:text-village-gold"
          >
            Instagram
          </a>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-village-navy/45">© {year} Mana PeddiReddyPalli</p>
    </footer>
  );
}