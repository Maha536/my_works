import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getEventBySlug } from "@/lib/edition";
import { isRegistrationOpen } from "@/lib/registration";
import { notifyManagers, notifyUser } from "@/lib/notify";
import { rangoliPayloadSchema } from "@/lib/validations";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.user.profileComplete) {
    return NextResponse.json({ error: "Complete your profile first" }, { status: 403 });
  }

  const { edition, event } = (await getEventBySlug("rangoli")) ?? {};
  if (!edition || !event) {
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
    return NextResponse.json({ error: "You already have an active registration" }, { status: 409 });
  }

  const body = await request.json();
  const parsed = rangoliPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const registration = await prisma.registration.create({
    data: {
      eventId: event.id,
      payloadSchemaKey: "rangoli_pair",
      status: "pending",
      payload: JSON.stringify(parsed.data),
      submittedByUserId: session.user.id,
    },
  });

  await notifyManagers({
    editionId: edition.id,
    eventId: event.id,
    type: "rangoli_pending",
    title: "New rangoli registration",
    body: `${session.user.nickname ?? "A member"} submitted a rangoli team for review.`,
  });

  await notifyUser({
    userId: session.user.id,
    editionId: edition.id,
    eventId: event.id,
    type: "rangoli_submitted",
    title: "Rangoli registration received",
    body: "Your team is registered and under verification.",
  });

  return NextResponse.json({ id: registration.id, status: registration.status });
}