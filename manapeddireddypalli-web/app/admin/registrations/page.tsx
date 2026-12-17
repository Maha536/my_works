import Link from "next/link";
import { redirect } from "next/navigation";
import { RegistrationPayloadView } from "@/components/RegistrationPayloadView";
import { RegistrationSubmitterMeta } from "@/components/RegistrationSubmitterMeta";
import { VillageHero } from "@/components/ui/VillageHero";
import { auth, canManageRegistrations } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentEdition } from "@/lib/edition";
import { AdminRegistrationSearchBar } from "@/components/admin/AdminRegistrationSearchBar";
import { registrationMatchesQuery } from "@/lib/registration-search";
import type { RegistrationStatus } from "@prisma/client";

const STATUS_OPTIONS: { value: RegistrationStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "withdrawn", label: "Withdrawn" },
];

export default async function AdminRegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; event?: string; q?: string }>;
}) {
  const session = await auth();
  if (!canManageRegistrations(session?.user?.role)) redirect("/");

  const edition = await getCurrentEdition();
  if (!edition) return <p>No edition</p>;

  const sp = await searchParams;
  const statusFilter =
    sp.status && STATUS_OPTIONS.some((o) => o.value === sp.status)
      ? (sp.status as RegistrationStatus | "all")
      : "all";
  const eventSlug = sp.event?.trim() || "";
  const searchQ = sp.q?.trim() || "";

  const registrationsRaw = await prisma.registration.findMany({
    where: {
      event: {
        editionId: edition.id,
        ...(eventSlug ? { slug: eventSlug } : {}),
      },
      ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    },
    include: {
      event: true,
      submittedBy: true,
      reviewedBy: true,
    },
    orderBy: { createdAt: "desc" },
  });

  const registrations = searchQ
    ? registrationsRaw.filter((r) => registrationMatchesQuery(r, searchQ))
    : registrationsRaw;

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="REGISTRATIONS"
        title="All entries"
        subtitle="Every submission with account, timestamps, and form details."
        metaPills={[{ label: `${registrations.length} rows` }]}
        crumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Registrations" },
        ]}
      />

      <AdminRegistrationSearchBar
        action="/admin/registrations"
        defaultQ={searchQ}
        hidden={{
          ...(statusFilter !== "all" ? { status: statusFilter } : {}),
          ...(eventSlug ? { event: eventSlug } : {}),
        }}
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {STATUS_OPTIONS.map((o) => (
          <FilterLink
            key={o.value}
            href={buildHref(o.value, eventSlug, searchQ)}
            active={statusFilter === o.value}
            label={o.label}
          />
        ))}
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        <FilterLink href={buildHref(statusFilter, "", searchQ)} active={!eventSlug} label="All events" />
        {edition.events
          .filter((e) => e.registrationMode !== "none")
          .map((e) => (
            <FilterLink
              key={e.slug}
              href={buildHref(statusFilter, e.slug, searchQ)}
              active={eventSlug === e.slug}
              label={e.nameEn}
            />
          ))}
      </div>

      {registrations.length === 0 ? (
        <p className="text-village-navy/60">No registrations match this filter.</p>
      ) : (
        <ul className="space-y-4">
          {registrations.map((reg) => (
            <li key={reg.id} className="card card-pad">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-display text-lg font-semibold text-village-navy">{reg.event.nameEn}</p>
                <span className="rounded-full border border-village-navy/15 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-village-navy/60">
                  {reg.status}
                </span>
              </div>
              <RegistrationSubmitterMeta
                submittedBy={reg.submittedBy}
                createdAt={reg.createdAt}
                status={reg.status}
                reviewedBy={reg.reviewedBy}
                reviewedAt={reg.reviewedAt}
                rejectionReason={reg.rejectionReason}
              />
              <RegistrationPayloadView
                schemaKey={reg.payloadSchemaKey || reg.event.schemaKey}
                payloadJson={reg.payload}
              />
              {reg.status === "pending" ? (
                <Link href="/admin/pending" className="mt-3 inline-block text-sm font-semibold text-village-gold">
                  Open approval queue →
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function buildHref(status: string, event: string, q: string): string {
  const p = new URLSearchParams();
  if (status !== "all") p.set("status", status);
  if (event) p.set("event", event);
  if (q) p.set("q", q);
  const qs = p.toString();
  return `/admin/registrations${qs ? `?${qs}` : ""}`;
}

function FilterLink({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
        active
          ? "bg-village-gold/25 text-village-navy"
          : "border border-village-navy/15 text-village-navy/70 hover:border-village-gold/40"
      }`}
    >
      {label}
    </Link>
  );
}