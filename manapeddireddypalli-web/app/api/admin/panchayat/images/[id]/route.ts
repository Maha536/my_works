import { NextResponse } from "next/server";
import { panchayatImageSchema } from "@/lib/admin-panchayat-profile";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const parsed = panchayatImageSchema.partial().safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const row = await prisma.panchayatOfficeImage.update({
    where: { id },
    data: {
      imageUrl: body.imageUrl,
      caption: body.caption !== undefined ? body.caption || null : undefined,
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
  await prisma.panchayatOfficeImage.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}