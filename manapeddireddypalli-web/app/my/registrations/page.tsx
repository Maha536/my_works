import { redirect } from "next/navigation";
import { VillageHero } from "@/components/ui/VillageHero";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { statusLabel } from "@/lib/registration";

export default async function MyRegistrationsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const regs = await prisma.registration.findMany({
    where: { submittedByUserId: session.user.id },
    include: { event: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="YOUR ENTRIES"
        title="My registrations"
        crumbs={[{ label: "Home", href: "/" }, { label: "My registrations" }]}
      />
      {regs.length === 0 ? (
        <p className="text-village-navy/60">No registrations yet.</p>
      ) : (
        <ul className="space-y-3">
          {regs.map((r) => (
            <li key={r.id} className="card card-pad">
              <p className="font-display text-lg font-semibold text-village-navy">{r.event.nameEn}</p>
              <p className="text-sm text-village-navy/60">{statusLabel(r.status)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}