import { redirect } from "next/navigation";
import { VillageHero } from "@/components/ui/VillageHero";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminNearbyClient } from "./AdminNearbyClient";

export default async function AdminNearbyPage() {
  const session = await auth();
  if (!canEditAdminEntries(session?.user?.role)) redirect("/admin");

  const places = await prisma.nearbyPlace.findMany({
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { nameEn: "asc" }],
  });

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="CONTENT"
        title="Nearby listings"
        subtitle="Devotional places, banks, shops, wine shops, schools, buses, theaters — each row links to Google Maps."
        crumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Nearby" },
        ]}
      />
      <AdminNearbyClient places={places} />
    </>
  );
}