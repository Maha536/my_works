import type { Event } from "@prisma/client";

type Schedulable = Pick<Event, "startsAt" | "sortOrder" | "nameEn">;

/** Primary order: soonest start time; events without a schedule last. */
export function sortEventsBySchedule<T extends Schedulable>(events: T[]): T[] {
  return [...events].sort((a, b) => {
    const ta = a.startsAt?.getTime() ?? null;
    const tb = b.startsAt?.getTime() ?? null;
    if (ta !== null && tb !== null) return ta - tb;
    if (ta !== null && tb === null) return -1;
    if (ta === null && tb !== null) return 1;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.nameEn.localeCompare(b.nameEn);
  });
}

import { stockImageUrlForSlug } from "@/lib/event-stock-images";

/** Default photo URL for a slug (seed, admin create, fallbacks). */
export function defaultEventImageForSlug(slug: string): string {
  return stockImageUrlForSlug(slug);
}

export function resolveEventImageUrl(event: Pick<Event, "slug" | "imageUrl">): string {
  const custom = event.imageUrl?.trim();
  if (custom) return custom.startsWith("/") || custom.startsWith("http") ? custom : `/${custom}`;
  return defaultEventImageForSlug(event.slug);
}

export function isExternalImageUrl(url: string): boolean {
  return url.startsWith("http://") || url.startsWith("https://");
}