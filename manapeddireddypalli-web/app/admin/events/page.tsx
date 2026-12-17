import { redirect } from "next/navigation";
import { VillageHero } from "@/components/ui/VillageHero";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentEdition } from "@/lib/edition";
import { sortEventsBySchedule } from "@/lib/events";
import { AdminEventsClient } from "./AdminEventsClient";

export default async function AdminEventsPage() {
  const session = await auth();
  if (!canEditAdminEntries(session?.user?.role)) redirect("/");

  const edition = await getCurrentEdition();
  if (!edition) return <p>No published edition. Run db seed.</p>;

  const events = sortEventsBySchedule(
    await prisma.event.findMany({
      where: { editionId: edition.id },
    }),
  );

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="SANKRANTHI 2027"
        title="Festival events"
        subtitle="Add or edit programmes without redeploying. Changes appear on /sankranthi after refresh."
        crumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Events" },
        ]}
      />
      <AdminEventsClient events={events} />
    </>
  );
}