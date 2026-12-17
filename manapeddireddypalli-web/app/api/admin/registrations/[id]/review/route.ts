import { NextResponse } from "next/server";
import { auth, canManageRegistrations } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyUser } from "@/lib/notify";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canManageRegistrations(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const action = body.action as "approve" | "reject";
  const reason = body.reason as string | undefined;

  if (action !== "approve" && action !== "reject") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const reg = await prisma.registration.findUnique({ where: { id }, include: { event: true } });
  if (!reg) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const before = reg;
  const updated = await prisma.registration.update({
    where: { id },
    data: {
      status: action === "approve" ? "approved" : "rejected",
      reviewedByUserId: session.user.id,
      reviewedAt: new Date(),
      rejectionReason: action === "reject" ? reason ?? "Not approved" : null,
    },
  });

  await prisma.registrationAudit.create({
    data: {
      registrationId: id,
      action: action === "approve" ? "approve" : "reject",
      actorUserId: session.user.id,
      before: JSON.stringify(before),
      after: JSON.stringify(updated),
      note: reason,
    },
  });

  if (reg.submittedByUserId) {
    await notifyUser({
      userId: reg.submittedByUserId,
      eventId: reg.eventId,
      type: action === "approve" ? "registration_approved" : "registration_rejected",
      title: action === "approve" ? "Registration confirmed" : "Registration not approved",
      body:
        action === "approve"
          ? `Your ${reg.event.nameEn} registration is confirmed.`
          : (reason ?? `Your ${reg.event.nameEn} registration was not approved.`),
    });
  }

  return NextResponse.json({ ok: true, status: updated.status });
}