import type { PrismaClient } from "@prisma/client";
import { catalogToWebsiteUrl, nearbyCatalog } from "@/lib/nearby-catalog";

export async function seedNearbyCatalog(prisma: PrismaClient) {
  for (const entry of nearbyCatalog) {
    await prisma.nearbyPlace.upsert({
      where: { externalKey: entry.externalKey },
      update: {
        category: entry.category,
        nameEn: entry.nameEn,
        nameTe: entry.nameTe ?? null,
        distanceLabel: entry.distanceLabel ?? null,
        address: entry.address ?? null,
        description: entry.description ?? null,
        phone: entry.phone ?? null,
        sortOrder: entry.sortOrder,
        websiteUrl: catalogToWebsiteUrl(entry),
        published: true,
      },
      create: {
        externalKey: entry.externalKey,
        category: entry.category,
        nameEn: entry.nameEn,
        nameTe: entry.nameTe ?? null,
        distanceLabel: entry.distanceLabel ?? null,
        address: entry.address ?? null,
        description: entry.description ?? null,
        phone: entry.phone ?? null,
        sortOrder: entry.sortOrder,
        websiteUrl: catalogToWebsiteUrl(entry),
        published: true,
      },
    });
  }
}