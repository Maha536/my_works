import { redirect } from "next/navigation";
import { VillageHero } from "@/components/ui/VillageHero";
import { auth, canManageRegistrations } from "@/lib/auth";
import { formatDateTimeIST } from "@/lib/datetime";
import { prisma } from "@/lib/db";
import { getCurrentEdition } from "@/lib/edition";
import { formatPhoneDisplay } from "@/lib/phone";
import { siteBaseUrl } from "@/lib/whatsapp";
import { MemberWhatsAppLink } from "./MemberWhatsAppLink";

export default async function AdminMembersPage() {
  const session = await auth();
  if (!canManageRegistrations(session?.user?.role)) redirect("/");

  const edition = await getCurrentEdition();
  if (!edition) return <p>No edition</p>;

  const siteUrl = siteBaseUrl();

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { profileCompleteAt: { not: null } },
        { registrations: { some: { event: { editionId: edition.id } } } },
      ],
    },
    include: {
      _count: {
        select: {
          registrations: {
            where: { event: { editionId: edition.id } },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="MEMBERS"
        title="Registered accounts"
        subtitle="People with a completed profile or at least one Sankranthi entry this year."
        metaPills={[{ label: `${users.length} accounts` }]}
        crumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Members" },
        ]}
      />

      <div className="data-table-wrap">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead>
            <tr className="border-b border-village-navy/10 text-xs font-bold uppercase tracking-wide text-village-navy/50">
              <th className="p-3">Member</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Entries ’27</th>
              <th className="p-3">Profile</th>
              <th className="p-3">Joined</th>
              <th className="p-3">Message</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-village-navy/5 text-village-navy/80">
                <td className="p-3 font-medium text-village-navy">{u.nickname ?? u.name ?? "—"}</td>
                <td className="p-3">{u.phone ? formatPhoneDisplay(u.phone) : "—"}</td>
                <td className="p-3">{u.email ?? "—"}</td>
                <td className="p-3">{u.role}</td>
                <td className="p-3">{u._count.registrations}</td>
                <td className="p-3">
                  {u.profileCompleteAt ? formatDateTimeIST(u.profileCompleteAt) : "Incomplete"}
                </td>
                <td className="p-3 text-xs">{formatDateTimeIST(u.createdAt)}</td>
                <td className="p-3">
                  <MemberWhatsAppLink
                    phone={u.phone}
                    name={u.nickname ?? u.name ?? "member"}
                    siteUrl={siteUrl}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 ? (
          <p className="p-6 text-center text-village-navy/60">No member accounts yet.</p>
        ) : null}
      </div>
    </>
  );
}