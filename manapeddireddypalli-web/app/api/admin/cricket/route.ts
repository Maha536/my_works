import { NextResponse } from "next/server";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getEventBySlug } from "@/lib/edition";
import { cricketPayloadSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { event } = (await getEventBySlug("cricket")) ?? {};
  if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });

  const parsed = cricketPayloadSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const registration = await prisma.registration.create({
    data: {
      eventId: event.id,
      payloadSchemaKey: "cricket_team12",
      status: "approved",
      payload: JSON.stringify(parsed.data),
      reviewedByUserId: session.user.id,
      reviewedAt: new Date(),
    },
  });

  await prisma.registrationAudit.create({
    data: {
      registrationId: registration.id,
      action: "create",
      actorUserId: session.user.id,
      after: JSON.stringify(registration),
    },
  });

  return NextResponse.json({ id: registration.id });
}