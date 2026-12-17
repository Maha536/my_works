import Link from "next/link";
import { EventCard } from "@/components/EventCard";
import { FestivalPageHero } from "@/components/FestivalPageHero";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { getCurrentEdition } from "@/lib/edition";
import { isRegistrationOpen } from "@/lib/registration";

export default async function SankranthiPage() {
  const session = await auth();
  const edition = await getCurrentEdition();
  if (!edition) {
    return <p className="text-village-navy/70">No published edition yet. Run database seed.</p>;
  }

  const open = isRegistrationOpen(edition.registrationClosesAt, edition.registrationOpensAt);
  const closes = edition.registrationClosesAt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  const closesLabel = open
    ? `Register before ${closes} (IST).`
    : `Closed on ${closes} (IST).`;
  const isAdmin = canEditAdminEntries(session?.user?.role);

  const subtitle = open
    ? "Sign in, add your phone number, then register for Rangoli, lottery interest, and cricket interest below."
    : "Registration window has ended. Programme timings and live counts remain below.";

  return (
    <>
      <FestivalPageHero
        edition={edition}
        registrationOpen={open}
        closesLabel={closesLabel}
        subtitle={subtitle}
      />

      {!open ? (
        <div className="content-below-hero card card-pad mb-6 border-village-saffron/30 bg-village-saffron/10 text-sm text-village-navy">
          Registration window has ended. Counts reflect confirmed and pending entries.
        </div>
      ) : null}

      <div className="content-below-hero mb-6">
        <Link
          href="/sankranthi/winners"
          className="card card-pad flex flex-wrap items-center justify-between gap-3 border-village-gold/30 transition hover:border-village-gold/55"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Results</p>
            <p className="font-display text-lg font-semibold text-village-navy">Winners — Rangoli · Lottery · Cricket</p>
          </div>
          <span className="btn-primary text-sm">View →</span>
        </Link>
      </div>

      <div className="content-below-hero grid gap-5">
        {edition.events.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            scheduleFallbackLabel={
              !event.startsAt && event.slug === "lottery"
                ? "15 Jan 2027 · time TBA"
                : undefined
            }
            actions={
              <>
                {event.slug === "rangoli" && open && (
                  <Link href="/sankranthi/rangoli" className="btn-primary">
                    Register team (2)
                  </Link>
                )}
                {event.slug === "lottery" && event.registrationMode === "interest" && open && (
                  <Link href="/sankranthi/lottery" className="btn-primary">
                    Show Interest
                  </Link>
                )}
                {event.slug === "cricket" && event.registrationMode === "interest" && open && (
                  <Link href="/sankranthi/cricket" className="btn-primary">
                    Show Interest
                  </Link>
                )}
                {isAdmin && event.slug === "lottery" && (
                  <Link href="/admin/lottery" className="btn-secondary">
                    Official lottery entry
                  </Link>
                )}
                {isAdmin && event.slug === "cricket" && (
                  <Link href="/admin/cricket" className="btn-secondary">
                    Register team (12)
                  </Link>
                )}
              </>
            }
          />
        ))}
      </div>
    </>
  );
}