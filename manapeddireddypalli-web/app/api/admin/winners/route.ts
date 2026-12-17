import { NextResponse } from "next/server";
import { winnerBodySchema } from "@/lib/admin-winners";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCurrentEdition } from "@/lib/edition";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const edition = await getCurrentEdition();
  if (!edition) return NextResponse.json({ error: "No published edition" }, { status: 404 });

  const parsed = winnerBodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const published = body.published ?? false;

  const row = await prisma.editionWinner.create({
    data: {
      editionId: edition.id,
      category: body.category,
      rank: body.rank,
      nameEn: body.nameEn,
      nameTe: body.nameTe || null,
      prize: body.prize || null,
      photoUrl: body.photoUrl || null,
      note: body.note || null,
      sortOrder: body.sortOrder ?? body.rank,
      published,
      announcedAt: published ? new Date() : null,
    },
  });

  return NextResponse.json({ id: row.id });
}