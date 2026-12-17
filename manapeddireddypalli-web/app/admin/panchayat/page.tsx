import { redirect } from "next/navigation";
import { VillageHero } from "@/components/ui/VillageHero";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { sortLocalOfficials, sortOfficeMembers } from "@/lib/panchayat";
import { prisma } from "@/lib/db";
import { getPanchayatProfile } from "@/lib/panchayat-profile";
import { AdminPanchayatClient } from "./AdminPanchayatClient";
import { AdminPanchayatOfficePanel } from "./AdminPanchayatOfficePanel";

export default async function AdminPanchayatPage() {
  const session = await auth();
  if (!canEditAdminEntries(session?.user?.role)) redirect("/admin");

  const [profile, images, officeRaw, localRaw] = await Promise.all([
    getPanchayatProfile(),
    prisma.panchayatOfficeImage.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.panchayatOfficeMember.findMany(),
    prisma.localOfficial.findMany(),
  ]);

  const office = sortOfficeMembers(officeRaw);
  const local = sortLocalOfficials(localRaw);

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="CONTENT"
        title="Panchayat & local officials"
        subtitle="Office order: Secretary, VRO, VRA, then welfare / RBK / other. Wards 1–10 on the public page."
        crumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Panchayat" },
        ]}
      />
      <div className="space-y-10">
        <AdminPanchayatOfficePanel profile={profile} images={images} />
        <AdminPanchayatClient office={office} local={local} />
      </div>
    </>
  );
}