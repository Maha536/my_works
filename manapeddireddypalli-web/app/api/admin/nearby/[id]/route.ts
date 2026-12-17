import { NextResponse } from "next/server";
import { nearbyPlaceSchema } from "@/lib/admin-nearby";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const parsed = nearbyPlaceSchema.partial().safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const existing = await prisma.nearbyPlace.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const row = await prisma.nearbyPlace.update({
    where: { id },
    data: {
      category: body.category,
      nameEn: body.nameEn ?? existing.nameEn,
      nameTe: body.nameTe !== undefined ? body.nameTe || null : undefined,
      phone: body.phone !== undefined ? body.phone || null : undefined,
      address: body.address !== undefined ? body.address || null : undefined,
      description: body.description !== undefined ? body.description || null : undefined,
      distanceLabel: body.distanceLabel !== undefined ? body.distanceLabel || null : undefined,
      websiteUrl: body.websiteUrl !== undefined ? body.websiteUrl || null : undefined,
      photoUrl: body.photoUrl !== undefined ? body.photoUrl || null : undefined,
      sortOrder: body.sortOrder,
      published: body.published,
    },
  });

  return NextResponse.json({ id: row.id });
}

export async function DELETE(_request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  await prisma.nearbyPlace.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}