import Link from "next/link";
import { WinnerCard } from "@/components/WinnerCard";
import { VillageHero } from "@/components/ui/VillageHero";
import { SectionCard } from "@/components/ui/SectionCard";
import { comingSoonLabel } from "@/lib/copy";
import { prisma } from "@/lib/db";
import { getCurrentEdition } from "@/lib/edition";
import { groupWinnersByCategory, winnerCategories } from "@/lib/winners";

export default async function SankranthiWinnersPage() {
  const edition = await getCurrentEdition();
  if (!edition) {
    return <p className="text-village-navy/70">No published edition yet.</p>;
  }

  const winners = await prisma.editionWinner.findMany({
    where: { editionId: edition.id, published: true },
  });
  const grouped = groupWinnersByCategory(winners);
  const anyPublished = winners.length > 0;

  return (
    <>
      <VillageHero
        variant="festival"
        eyebrow="SAMBARALU 2027"
        title="Winners"
        titleTe="విజేతలు"
        subtitle={edition.title}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Sankranthi", href: "/sankranthi" },
          { label: "Winners" },
        ]}
      />
      <div className="content-below-hero space-y-6">
        {!anyPublished ? (
          <p className="card card-pad text-center text-sm text-village-navy/60">{comingSoonLabel}</p>
        ) : null}
        {winnerCategories.map((cat) => {
          const items = grouped.get(cat.category) ?? [];
          return (
            <SectionCard key={cat.category} title={cat.title} titleTe={cat.titleTe}>
              {items.length === 0 ? (
                <p className="text-sm text-village-navy/60">{comingSoonLabel}</p>
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2">
                  {items.map((w) => (
                    <li key={w.id}>
                      <WinnerCard winner={w} />
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          );
        })}
        <Link href="/sankranthi" className="btn-secondary inline-flex">
          ← Back to Sankranthi
        </Link>
      </div>
    </>
  );
}