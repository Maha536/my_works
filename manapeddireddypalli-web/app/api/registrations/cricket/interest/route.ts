import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getEventBySlug } from "@/lib/edition";
import { notifyManagers, notifyUser } from "@/lib/notify";
import { isRegistrationOpen } from "@/lib/registration";
import { cricketInterestSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.user.profileComplete) {
    return NextResponse.json({ error: "Complete your profile first" }, { status: 403 });
  }

  const { edition, event } = (await getEventBySlug("cricket")) ?? {};
  if (!edition || !event || event.registrationMode !== "interest") {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  if (!isRegistrationOpen(edition.registrationClosesAt, edition.registrationOpensAt)) {
    return NextResponse.json({ error: "Registrations are closed" }, { status: 403 });
  }

  const existing = await prisma.registration.findFirst({
    where: {
      eventId: event.id,
      submittedByUserId: session.user.id,
      status: { in: ["pending", "approved"] },
    },
  });
  if (existing) {
    return NextResponse.json({ error: "You already registered interest" }, { status: 409 });
  }

  const parsed = cricketInterestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const registration = await prisma.registration.create({
    data: {
      eventId: event.id,
      payloadSchemaKey: "cricket_interest",
      status: "pending",
      payload: JSON.stringify(parsed.data),
      submittedByUserId: session.user.id,
    },
  });

  await notifyManagers({
    editionId: edition.id,
    eventId: event.id,
    type: "cricket_interest_pending",
    title: "Cricket team interest",
    body: `${parsed.data.contactName} (${parsed.data.phone}) — contact to form team.`,
  });

  await notifyUser({
    userId: session.user.id,
    editionId: edition.id,
    eventId: event.id,
    type: "cricket_interest_submitted",
    title: "Cricket interest received",
    body: "Organisers will call you to discuss your team.",
  });

  return NextResponse.json({ id: registration.id, status: registration.status });
}