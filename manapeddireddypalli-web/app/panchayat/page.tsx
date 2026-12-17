import { CommunityPersonCard } from "@/components/CommunityPersonCard";
import { PanchayatOfficeBlock } from "@/components/PanchayatOfficeBlock";
import { VillageHero } from "@/components/ui/VillageHero";
import {
  localOfficialTitle,
  officeRoleLabels,
  sortLocalOfficials,
  sortOfficeMembers,
} from "@/lib/panchayat";
import { getPanchayatProfile } from "@/lib/panchayat-profile";
import { prisma } from "@/lib/db";
import { comingSoonLabel } from "@/lib/copy";
import { villagePublic } from "@/lib/village-data";

export default async function PanchayatPage() {
  const [profile, images, office, local] = await Promise.all([
    getPanchayatProfile(),
    prisma.panchayatOfficeImage.findMany({
      where: { published: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.panchayatOfficeMember.findMany({ where: { published: true } }),
    prisma.localOfficial.findMany({ where: { published: true } }),
  ]);

  const officeSorted = sortOfficeMembers(office);
  const localSorted = sortLocalOfficials(local);

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="GRAM PANCHAYAT"
        title="Panchayat details"
        titleTe="పంచాయతీ వివరాలు"
        subtitle={`${villagePublic.gramPanchayat} · Varikuntapadu mandal`}
        crumbs={[{ label: "Home", href: "/" }, { label: "Panchayat" }]}
      />

      <div className="content-below-hero space-y-10">
        <PanchayatOfficeBlock profile={profile} images={images} />

        <section>
          <h2 className="font-display text-xl font-semibold text-village-navy">Panchayat staff</h2>
          <p className="font-te mt-1 text-sm text-village-navy/55">పంచాయతీ సిబ్బంది</p>
          {officeSorted.length === 0 ? (
            <p className="card card-pad mt-4 text-sm text-village-navy/60">{comingSoonLabel}</p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {officeSorted.map((p) => (
                <CommunityPersonCard
                  key={p.id}
                  title={officeRoleLabels[p.role]}
                  nameEn={p.nameEn}
                  nameTe={p.nameTe}
                  phone={p.phone}
                  email={p.email}
                  photoUrl={p.photoUrl}
                />
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="font-display text-xl font-semibold text-village-navy">
            Grama Sarpanch and ward members
          </h2>
          {localSorted.length === 0 ? (
            <p className="card card-pad mt-4 text-sm text-village-navy/60">{comingSoonLabel}</p>
          ) : (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {localSorted.map((p) => (
                <CommunityPersonCard
                  key={p.id}
                  title={localOfficialTitle(p.role, p.wardNumber)}
                  nameEn={p.nameEn}
                  nameTe={p.nameTe}
                  phone={p.phone}
                  email={p.email}
                  photoUrl={p.photoUrl}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}