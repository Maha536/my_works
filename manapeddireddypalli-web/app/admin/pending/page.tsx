import { redirect } from "next/navigation";
import { RegistrationPayloadView } from "@/components/RegistrationPayloadView";
import { RegistrationSubmitterMeta } from "@/components/RegistrationSubmitterMeta";
import { VillageHero } from "@/components/ui/VillageHero";
import { auth, canManageRegistrations } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentEdition } from "@/lib/edition";
import { registrationNotifyContact } from "@/lib/registration-contact";
import { siteBaseUrl } from "@/lib/whatsapp";
import { AdminRegistrationSearchBar } from "@/components/admin/AdminRegistrationSearchBar";
import { registrationMatchesQuery } from "@/lib/registration-search";
import { ApproveButtons } from "./ApproveButtons";

export default async function PendingPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await auth();
  if (!canManageRegistrations(session?.user?.role)) redirect("/");

  const edition = await getCurrentEdition();
  if (!edition) return <p>No edition</p>;

  const siteUrl = siteBaseUrl();
  const sp = await searchParams;
  const searchQ = sp.q?.trim() || "";

  const pendingRaw = await prisma.registration.findMany({
    where: {
      status: "pending",
      event: { editionId: edition.id },
    },
    include: { event: true, submittedBy: true },
    orderBy: { createdAt: "asc" },
  });

  const pending = searchQ
    ? pendingRaw.filter((r) => registrationMatchesQuery(r, searchQ))
    : pendingRaw;

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="QUEUE"
        title="Pending approvals"
        metaPills={[{ label: `${pending.length} waiting` }]}
        crumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Pending" },
        ]}
      />
      <AdminRegistrationSearchBar action="/admin/pending" defaultQ={searchQ} />
      {pending.length === 0 ? (
        <p className="text-village-navy/60">No pending registrations.</p>
      ) : (
        <ul className="space-y-4">
          {pending.map((reg) => {
            const contact = registrationNotifyContact(
              reg.payloadSchemaKey || reg.event.schemaKey,
              reg.payload,
              reg.submittedBy,
            );
            return (
              <li key={reg.id} className="card card-pad">
                <p className="font-display text-lg font-semibold text-village-navy">{reg.event.nameEn}</p>
                <RegistrationSubmitterMeta
                  submittedBy={reg.submittedBy}
                  createdAt={reg.createdAt}
                  status={reg.status}
                />
                <RegistrationPayloadView
                  schemaKey={reg.payloadSchemaKey || reg.event.schemaKey}
                  payloadJson={reg.payload}
                />
                <ApproveButtons
                  registrationId={reg.id}
                  eventName={reg.event.nameEn}
                  memberName={contact.name}
                  notifyPhone={contact.phone}
                  siteUrl={siteUrl}
                />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}