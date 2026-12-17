import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, canEditAdminEntries, canManageRegistrations } from "@/lib/auth";
import { VillageHero } from "@/components/ui/VillageHero";

export default async function AdminHomePage() {
  const session = await auth();
  if (!canManageRegistrations(session?.user?.role)) redirect("/");

  const isAdmin = canEditAdminEntries(session?.user?.role);

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="ORGANISERS"
        title="Admin"
        subtitle="Approve registrations and manage official lottery and cricket lists."
        crumbs={[{ label: "Home", href: "/" }, { label: "Admin" }]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <AdminCard href="/admin/pending" title="Pending approvals" body="Rangoli, lottery & cricket interests" />
        <AdminCard
          href="/admin/registrations"
          title="All registrations"
          body="Submitted by, time, status, and full form data"
        />
        <AdminCard href="/admin/members" title="Member accounts" body="Profiles, phones, and entry counts" />
        {isAdmin ? (
          <>
            <AdminCard
              href="/admin/users"
              title="Users & roles"
              body="Promote managers and admins (e.g. committee Gmail)"
            />
            <AdminCard href="/admin/panchayat" title="Panchayat & wards" body="Sarpanch, ward members, office staff" />
            <AdminCard href="/admin/nearby" title="Nearby places" body="Temples, banks, shops, schools, buses, maps links" />
            <AdminCard
              href="/admin/winners"
              title="Announce winners"
              body="Rangoli, lottery & cricket — rank, prize & photo"
            />
            <AdminCard href="/admin/events" title="Festival events" body="Add programmes, dates & descriptions" />
            <AdminCard href="/admin/lottery" title="Lottery — official entry" body="Add name on published list" />
            <AdminCard href="/admin/cricket" title="Cricket — register team" body="12 players with phone numbers" />
          </>
        ) : null}
      </div>
    </>
  );
}

function AdminCard({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link
      href={href}
      className="card card-pad block transition hover:-translate-y-0.5 hover:border-village-gold/50 hover:shadow-lg"
    >
      <p className="font-display text-lg font-semibold text-village-navy">{title}</p>
      <p className="mt-2 text-sm text-village-navy/65">{body}</p>
      <span className="mt-3 inline-block text-sm font-semibold text-village-gold">Open →</span>
    </Link>
  );
}