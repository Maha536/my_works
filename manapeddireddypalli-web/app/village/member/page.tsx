import Link from "next/link";
import { redirect } from "next/navigation";
import { VillageHero } from "@/components/ui/VillageHero";
import { SectionCard } from "@/components/ui/SectionCard";
import { auth } from "@/lib/auth";
import { villageMemberExtras, villagePublic } from "@/lib/village-data";

export default async function VillageMemberPage() {
  const session = await auth();
  if (!session?.user) redirect("/login?callbackUrl=/village/member");

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="MEMBERS"
        title={villageMemberExtras.title}
        subtitle={`${villagePublic.nameEn} — welcome, ${session.user.nickname ?? session.user.name}`}
        crumbs={[
          { label: "Village", href: "/village" },
          { label: "Member area" },
        ]}
      />
      <SectionCard title="For signed-in residents" titleTe="సభ్యులకు">
        <ul className="list-inside list-disc space-y-2 text-sm text-village-navy/80">
          {villageMemberExtras.bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/sankranthi" className="btn-primary">
            Sankranthi Sambaralu
          </Link>
          <Link href="/my/registrations" className="btn-secondary">
            My registrations
          </Link>
          <Link href="/notifications" className="btn-secondary">
            Notifications
          </Link>
        </div>
      </SectionCard>
    </>
  );
}