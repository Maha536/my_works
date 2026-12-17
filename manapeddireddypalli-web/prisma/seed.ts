import { PrismaClient } from "@prisma/client";
import { stockImageUrlForSlug } from "../lib/event-stock-images";
import { DEFAULT_PANCHAYAT_MAP_EMBED } from "../lib/panchayat-profile";
import { seedNearbyCatalog } from "../lib/seed-nearby";

const prisma = new PrismaClient();

/** Wall-clock IST → stored UTC (IST = UTC+5:30) */
function ist2027(month: number, day: number, hour24: number, minute = 0): Date {
  return new Date(Date.UTC(2027, month - 1, day, hour24 - 5, minute - 30));
}

async function main() {
  const festival = await prisma.festival.upsert({
    where: { slug: "sankranthi-sambaralu" },
    update: {},
    create: {
      slug: "sankranthi-sambaralu",
      nameEn: "Sankranthi Sambaralu",
      nameTe: "సంక్రాంతి సంబరాలు",
    },
  });

  await prisma.edition.updateMany({
    where: { festivalId: festival.id },
    data: { isCurrent: false },
  });

  const edition = await prisma.edition.upsert({
    where: { festivalId_year: { festivalId: festival.id, year: 2027 } },
    update: {
      isCurrent: true,
      status: "published",
      startsOn: ist2027(1, 13, 0),
      endsOn: ist2027(1, 16, 0),
      registrationClosesAt: new Date("2027-01-13T18:29:59.000Z"),
      title: "Sankranthi Sambaralu 2027",
    },
    create: {
      festivalId: festival.id,
      year: 2027,
      title: "Sankranthi Sambaralu 2027",
      status: "published",
      isCurrent: true,
      startsOn: ist2027(1, 13, 0),
      endsOn: ist2027(1, 16, 0),
      registrationOpensAt: new Date("2025-12-01T00:00:00.000Z"),
      registrationClosesAt: new Date("2027-01-13T18:29:59.000Z"),
    },
  });

  const events = [
    {
      slug: "housy",
      nameEn: "Housy",
      nameTe: "హౌజీ",
      description: "Community Housy (tambola) — all welcome.",
      startsAt: ist2027(1, 13, 20, 30),
      registrationMode: "none" as const,
      requiresApproval: false,
      schemaKey: "info_only",
      countUnit: "persons" as const,
      sortOrder: 1,
    },
    {
      slug: "bhogi-manta",
      nameEn: "Bhogi Manta celebrations",
      nameTe: "భోగి మంట కార్యక్రమం",
      description: "Bhogi bonfire celebrations in the village.",
      startsAt: ist2027(1, 13, 22, 0),
      registrationMode: "none" as const,
      requiresApproval: false,
      schemaKey: "info_only",
      countUnit: "persons" as const,
      sortOrder: 2,
    },
    {
      slug: "rangoli",
      nameEn: "Rangoli competition",
      nameTe: "రంగోలి పోటీ",
      description: "Teams of two — register online; manager approval required.",
      startsAt: ist2027(1, 14, 15, 30),
      registrationMode: "self" as const,
      requiresApproval: true,
      schemaKey: "rangoli_pair",
      countUnit: "pairs" as const,
      sortOrder: 3,
    },
    {
      slug: "movie-night",
      nameEn: "Movie night",
      nameTe: "సినిమా రాత్రి",
      description: "Open-air movie screening for the village.",
      startsAt: ist2027(1, 14, 20, 0),
      registrationMode: "none" as const,
      requiresApproval: false,
      schemaKey: "info_only",
      countUnit: "persons" as const,
      sortOrder: 4,
    },
    {
      slug: "kolatam",
      nameEn: "Kolatam",
      nameTe: "కోలాటం",
      description: "Traditional kolatam / stick dance programme.",
      startsAt: ist2027(1, 15, 20, 0),
      registrationMode: "none" as const,
      requiresApproval: false,
      schemaKey: "info_only",
      countUnit: "persons" as const,
      sortOrder: 5,
    },
    {
      slug: "lottery",
      nameEn: "Lottery draw",
      nameTe: "లాటరీ డ్రా",
      description:
        "15 January 2027 — draw time to be announced. Register interest; volunteers confirm by phone before the draw.",
      startsAt: null,
      registrationMode: "interest" as const,
      requiresApproval: true,
      schemaKey: "lottery_interest",
      countUnit: "persons" as const,
      sortOrder: 6,
    },
    {
      slug: "cricket",
      nameEn: "Cricket tournament",
      nameTe: "క్రికెట్ టూర్నమెంట్",
      description: "Register team interest — organisers call to confirm 12-player squads. Schedule TBA.",
      startsAt: null,
      registrationMode: "interest" as const,
      requiresApproval: true,
      schemaKey: "cricket_interest",
      countUnit: "teams" as const,
      sortOrder: 7,
    },
    {
      slug: "more-programmes",
      nameEn: "More programmes (coming soon)",
      nameTe: "మరిన్ని కార్యక్రమాలు",
      description: "Committee is planning additional events — dates will be posted here and on Instagram.",
      startsAt: null,
      registrationMode: "none" as const,
      requiresApproval: false,
      schemaKey: "info_only",
      countUnit: "persons" as const,
      sortOrder: 8,
    },
  ];

  for (const e of events) {
    const imageUrl = stockImageUrlForSlug(e.slug);
    await prisma.event.upsert({
      where: { editionId_slug: { editionId: edition.id, slug: e.slug } },
      update: { ...e, imageUrl },
      create: { editionId: edition.id, ...e, imageUrl },
    });
  }

  // Retire old slug if present from earlier seeds
  await prisma.event.deleteMany({
    where: { editionId: edition.id, slug: "cultural-night" },
  });

  await prisma.panchayatProfile.upsert({
    where: { id: "default" },
    update: {
      mapLat: 15.068243343902504,
      mapLng: 79.28862384504016,
    },
    create: {
      id: "default",
      mapLat: 15.068243343902504,
      mapLng: 79.28862384504016,
      mapPlaceName: "Peddireddipalle Gram Panchayat, Varikuntapadu, 524236",
      officeAddress: "Peddireddipalle Gram Panchayat, Varikuntapadu mandal, PIN 524236",
      infoEn:
        "Gram Panchayat office for Peddireddipalle (LGD 591643). Contact staff below for certificates and local services.",
    },
  });

  try {
    await prisma.panchayatProfile.update({
      where: { id: "default" },
      data: { mapEmbedUrl: DEFAULT_PANCHAYAT_MAP_EMBED },
    });
  } catch {
    console.log("Skipping mapEmbedUrl in seed — run npm run db:generate after stopping dev.");
  }

  await seedNearbyCatalog(prisma);
  console.log("Seeded nearby catalog (devotional, banks, shops, schools, buses, …).");

  const firstAdminEmail = process.env.FIRST_ADMIN_EMAIL?.trim();
  if (firstAdminEmail) {
    const promoted = await prisma.user.updateMany({
      where: { email: firstAdminEmail },
      data: { role: "ADMIN" },
    });
    console.log(
      promoted.count
        ? `Promoted ${firstAdminEmail} to ADMIN.`
        : `FIRST_ADMIN_EMAIL set but no user with that email yet — sign in once, then re-run seed.`,
    );
  }

  console.log("Seeded festival, edition 2027, and events.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());