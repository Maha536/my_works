import { NearbyPlaceList } from "@/components/NearbyPlaceList";
import { VillageHero } from "@/components/ui/VillageHero";
import { SectionCard } from "@/components/ui/SectionCard";
import { prisma } from "@/lib/db";
import { groupNearbyByCategory, nearbySections } from "@/lib/nearby-places";

export default async function NearbyPage() {
  const places = await prisma.nearbyPlace.findMany({ where: { published: true } });
  const grouped = groupNearbyByCategory(places);

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="PLACES"
        title="Nearby"
        titleTe="సమీప ప్రదేశాలు"
        subtitle="Temples, banks, shops, schools, buses, and more — tap Google Maps on each row to navigate."
        crumbs={[{ label: "Home", href: "/" }, { label: "Nearby" }]}
      />
      <div className="content-below-hero space-y-6">
        {nearbySections.map((section) => {
          const items = grouped.get(section.category) ?? [];
          return (
            <SectionCard key={section.category} title={section.title} titleTe={section.titleTe}>
              <NearbyPlaceList items={items} />
            </SectionCard>
          );
        })}
      </div>
    </>
  );
}