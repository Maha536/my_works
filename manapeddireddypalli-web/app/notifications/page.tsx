import { redirect } from "next/navigation";
import { PushSubscribe } from "@/components/PushSubscribe";
import { prisma } from "@/lib/db";
import { auth } from "@/lib/auth";
import { VillageHero } from "@/components/ui/VillageHero";

export default async function NotificationsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const items = await prisma.notification.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <>
      <VillageHero
        variant="village"
        eyebrow="ALERTS"
        title="Notifications"
        titleTe="నోటిఫికేషన్లు"
        crumbs={[{ label: "Home", href: "/" }, { label: "Notifications" }]}
      />
      <PushSubscribe />
      <ul className="mt-6 space-y-2">
        {items.length === 0 ? (
          <p className="text-village-navy/60">No notifications yet.</p>
        ) : (
          items.map((n) => (
            <li
              key={n.id}
              className={`card list-none card-pad ${
                n.readAt ? "" : "border-village-gold/40 ring-1 ring-village-gold/20"
              }`}
            >
              <p className="font-semibold text-village-navy">{n.title}</p>
              <p className="text-sm text-village-navy/70">{n.body}</p>
              <p className="mt-2 text-xs text-village-navy/45">
                {n.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
              </p>
            </li>
          ))
        )}
      </ul>
    </>
  );
}