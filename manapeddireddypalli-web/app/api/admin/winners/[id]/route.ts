import { NextResponse } from "next/server";
import { winnerBodySchema } from "@/lib/admin-winners";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const parsed = winnerBodySchema.partial().safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await prisma.editionWinner.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = parsed.data;
  const published = body.published ?? existing.published;
  const wasPublished = existing.published;

  const row = await prisma.editionWinner.update({
    where: { id },
    data: {
      category: body.category,
      rank: body.rank,
      nameEn: body.nameEn ?? existing.nameEn,
      nameTe: body.nameTe !== undefined ? body.nameTe || null : undefined,
      prize: body.prize !== undefined ? body.prize || null : undefined,
      photoUrl: body.photoUrl !== undefined ? body.photoUrl || null : undefined,
      note: body.note !== undefined ? body.note || null : undefined,
      sortOrder: body.sortOrder,
      published,
      announcedAt:
        published && !wasPublished ? new Date() : published ? existing.announcedAt : null,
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
  await prisma.editionWinner.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}