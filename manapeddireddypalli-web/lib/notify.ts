import { prisma } from "@/lib/db";
import { sendPushToUser } from "@/lib/push";

type NotifyInput = {
  userId: string;
  editionId?: string;
  eventId?: string;
  type: string;
  title: string;
  body: string;
};

export async function notifyUser(input: NotifyInput) {
  await prisma.notification.create({
    data: {
      userId: input.userId,
      editionId: input.editionId,
      eventId: input.eventId,
      type: input.type,
      title: input.title,
      body: input.body,
    },
  });
  await sendPushToUser(input.userId, {
    title: input.title,
    body: input.body,
  });
}

export async function notifyManagers(input: Omit<NotifyInput, "userId">) {
  const managers = await prisma.user.findMany({
    where: { role: { in: ["MANAGER", "ADMIN"] } },
  });
  await Promise.all(
    managers.map((m) =>
      notifyUser({
        ...input,
        userId: m.id,
      }),
    ),
  );
}