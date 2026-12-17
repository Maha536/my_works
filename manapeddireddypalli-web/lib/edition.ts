import { prisma } from "@/lib/db";
import { sortEventsBySchedule } from "@/lib/events";

export async function getCurrentEdition() {
  const edition = await prisma.edition.findFirst({
    where: { isCurrent: true, status: "published" },
    include: {
      festival: true,
      events: { where: { published: true } },
    },
  });
  if (!edition) return null;
  return {
    ...edition,
    events: sortEventsBySchedule(edition.events),
  };
}

export async function getEventBySlug(slug: string) {
  const edition = await getCurrentEdition();
  if (!edition) return null;
  const event = edition.events.find((e) => e.slug === slug);
  if (!event) return null;
  return { edition, event };
}