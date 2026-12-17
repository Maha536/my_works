import { NextResponse } from "next/server";
import { panchayatImageSchema } from "@/lib/admin-panchayat-profile";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = panchayatImageSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const maxSort = await prisma.panchayatOfficeImage.aggregate({ _max: { sortOrder: true } });
  const row = await prisma.panchayatOfficeImage.create({
    data: {
      imageUrl: body.imageUrl,
      caption: body.caption || null,
      sortOrder: body.sortOrder ?? (maxSort._max.sortOrder ?? 0) + 1,
      published: body.published ?? true,
    },
  });

  return NextResponse.json({ id: row.id });
}