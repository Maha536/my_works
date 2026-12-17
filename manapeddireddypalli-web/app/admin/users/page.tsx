import { redirect } from "next/navigation";
import { VillageHero } from "@/components/ui/VillageHero";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { formatDateTimeIST } from "@/lib/datetime";
import { prisma } from "@/lib/db";
import { formatPhoneDisplay } from "@/lib/phone";
import { UserRoleSelect } from "./UserRoleSelect";

export default async function AdminUsersPage() {
  const session = await auth();
  if (!canEditAdminEntries(session?.user?.role)) redirect("/admin");

  const users = await prisma.user.findMany({
    orderBy: [{ role: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      nickname: true,
      email: true,
      phone: true,
      role: true,
      profileCompleteAt: true,
      createdAt: true,
    },
  });

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="ACCESS"
        title="Users & roles"
        subtitle="Assign MANAGER (approve entries) or ADMIN (full organiser access). Role changes apply when that person signs in again."
        metaPills={[{ label: `${users.length} accounts` }]}
        crumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Users & roles" },
        ]}
      />

      <p className="mb-4 text-sm text-village-navy/65">
        Committee admin email: set <code className="text-xs">FIRST_ADMIN_EMAIL</code> to{" "}
        <strong>manapeddireddypalli@gmail.com</strong>, sign in once with Google using that address,
        then run <code className="text-xs">npm run db:seed</code> (or change role here after they have signed in).
      </p>

      <div className="data-table-wrap">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead>
            <tr className="border-b border-village-navy/10 text-xs font-bold uppercase tracking-wide text-village-navy/50">
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Role</th>
              <th className="p-3">Profile</th>
              <th className="p-3">Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-village-navy/5 text-village-navy/80">
                <td className="p-3 font-medium text-village-navy">
                  {u.nickname ?? u.name ?? "—"}
                  {u.id === session?.user?.id ? (
                    <span className="ml-1 text-[10px] font-normal text-village-gold">(you)</span>
                  ) : null}
                </td>
                <td className="p-3">{u.email ?? "—"}</td>
                <td className="p-3">{u.phone ? formatPhoneDisplay(u.phone) : "—"}</td>
                <td className="p-3">
                  <UserRoleSelect userId={u.id} currentRole={u.role} />
                </td>
                <td className="p-3">
                  {u.profileCompleteAt ? formatDateTimeIST(u.profileCompleteAt) : "Incomplete"}
                </td>
                <td className="p-3 text-xs">{formatDateTimeIST(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 ? (
          <p className="p-6 text-center text-village-navy/60">No accounts yet. Sign in first to create your user.</p>
        ) : null}
      </div>
    </>
  );
}