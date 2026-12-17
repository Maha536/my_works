import { redirect } from "next/navigation";
import { VillageHero } from "@/components/ui/VillageHero";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentEdition } from "@/lib/edition";
import { winnerCategories } from "@/lib/winners";
import { AdminWinnersClient } from "./AdminWinnersClient";

export default async function AdminWinnersPage() {
  const session = await auth();
  if (!canEditAdminEntries(session?.user?.role)) redirect("/admin");

  const edition = await getCurrentEdition();
  if (!edition) return <p>No published edition.</p>;

  const winners = await prisma.editionWinner.findMany({
    where: { editionId: edition.id },
    orderBy: [{ category: "asc" }, { rank: "asc" }],
  });

  const publishedCount = winners.filter((w) => w.published).length;

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="RESULTS"
        title="Announce winners"
        subtitle={`${edition.title} — Rangoli, lottery, and cricket each have their own list.`}
        metaPills={[
          { label: `${publishedCount} published` },
          { label: `${winners.length} total` },
        ]}
        crumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Winners" },
        ]}
      />
      <AdminWinnersClient winners={winners} />
      <p className="mt-6 text-xs text-village-navy/45">
        Categories: {winnerCategories.map((c) => c.title).join(" · ")}
      </p>
    </>
  );
}