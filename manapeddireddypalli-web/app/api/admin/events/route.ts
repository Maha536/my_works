import { NextResponse } from "next/server";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { adminEventBodySchema, defaultsForMode } from "@/lib/admin-events";
import { defaultEventImageForSlug } from "@/lib/events";
import { parseIstDateTime } from "@/lib/datetime";
import { prisma } from "@/lib/db";
import { getCurrentEdition } from "@/lib/edition";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const edition = await getCurrentEdition();
  if (!edition) return NextResponse.json({ error: "No published edition" }, { status: 404 });

  const parsed = adminEventBodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const existing = await prisma.event.findUnique({
    where: { editionId_slug: { editionId: edition.id, slug: body.slug } },
  });
  if (existing) {
    return NextResponse.json({ error: "An event with this slug already exists" }, { status: 409 });
  }

  let startsAt: Date | null = null;
  if (body.dateIst && body.timeIst) {
    startsAt = parseIstDateTime(body.dateIst, body.timeIst);
    if (!startsAt) {
      return NextResponse.json({ error: "Invalid date or time" }, { status: 400 });
    }
  }

  const maxSort = await prisma.event.aggregate({
    where: { editionId: edition.id },
    _max: { sortOrder: true },
  });
  const sortOrder = body.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1;
  const modeDefaults = defaultsForMode(body.registrationMode);

  const event = await prisma.event.create({
    data: {
      editionId: edition.id,
      slug: body.slug,
      nameEn: body.nameEn,
      nameTe: body.nameTe || null,
      description: body.description || null,
      imageUrl: body.imageUrl?.trim() || defaultEventImageForSlug(body.slug),
      startsAt,
      registrationMode: body.registrationMode,
      requiresApproval: modeDefaults.requiresApproval,
      schemaKey: modeDefaults.schemaKey,
      countUnit: modeDefaults.countUnit,
      sortOrder,
      published: body.published ?? true,
    },
  });

  return NextResponse.json({ id: event.id, slug: event.slug });
}