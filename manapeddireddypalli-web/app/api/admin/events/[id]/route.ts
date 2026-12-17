import { NextResponse } from "next/server";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { adminEventBodySchema, defaultsForMode } from "@/lib/admin-events";
import { parseIstDateTime } from "@/lib/datetime";
import { prisma } from "@/lib/db";
import { getCurrentEdition } from "@/lib/edition";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const edition = await getCurrentEdition();
  if (!edition) return NextResponse.json({ error: "No published edition" }, { status: 404 });

  const { id } = await params;
  const event = await prisma.event.findFirst({
    where: { id, editionId: edition.id },
  });
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const parsed = adminEventBodySchema.partial().safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;

  if (body.slug && body.slug !== event.slug) {
    const clash = await prisma.event.findUnique({
      where: { editionId_slug: { editionId: edition.id, slug: body.slug } },
    });
    if (clash) return NextResponse.json({ error: "Slug already in use" }, { status: 409 });
  }

  let startsAt: Date | null | undefined = undefined;
  if (body.dateIst !== undefined || body.timeIst !== undefined) {
    const dateIst = body.dateIst ?? "";
    const timeIst = body.timeIst ?? "";
    if (!dateIst && !timeIst) {
      startsAt = null;
    } else if (dateIst && timeIst) {
      startsAt = parseIstDateTime(dateIst, timeIst);
      if (!startsAt) {
        return NextResponse.json({ error: "Invalid date or time" }, { status: 400 });
      }
    } else {
      return NextResponse.json({ error: "Provide both date and time, or clear both" }, { status: 400 });
    }
  }

  const mode = body.registrationMode ?? event.registrationMode;
  const modeDefaults = defaultsForMode(mode);

  const updated = await prisma.event.update({
    where: { id: event.id },
    data: {
      ...(body.nameEn !== undefined ? { nameEn: body.nameEn } : {}),
      ...(body.nameTe !== undefined ? { nameTe: body.nameTe || null } : {}),
      ...(body.slug !== undefined ? { slug: body.slug } : {}),
      ...(body.description !== undefined ? { description: body.description || null } : {}),
      ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl.trim() || null } : {}),
      ...(startsAt !== undefined ? { startsAt } : {}),
      ...(body.registrationMode !== undefined
        ? {
            registrationMode: body.registrationMode,
            schemaKey: modeDefaults.schemaKey,
            countUnit: modeDefaults.countUnit,
            requiresApproval: modeDefaults.requiresApproval,
          }
        : {}),
      ...(body.sortOrder !== undefined ? { sortOrder: body.sortOrder } : {}),
      ...(body.published !== undefined ? { published: body.published } : {}),
    },
  });

  return NextResponse.json({ id: updated.id });
}

export async function DELETE(_request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const edition = await getCurrentEdition();
  if (!edition) return NextResponse.json({ error: "No published edition" }, { status: 404 });

  const { id } = await params;
  const event = await prisma.event.findFirst({
    where: { id, editionId: edition.id },
    include: { _count: { select: { registrations: true } } },
  });
  if (!event) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (event._count.registrations > 0) {
    await prisma.event.update({
      where: { id: event.id },
      data: { published: false },
    });
    return NextResponse.json({ hidden: true, message: "Unpublished (has registrations)" });
  }

  await prisma.event.delete({ where: { id: event.id } });
  return NextResponse.json({ deleted: true });
}