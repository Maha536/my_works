import { NextResponse } from "next/server";
import { officeMemberSchema, sortOrderForOfficeBody } from "@/lib/admin-panchayat";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const parsed = officeMemberSchema.partial().safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const existing = await prisma.panchayatOfficeMember.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const role = body.role ?? existing.role;
  const row = await prisma.panchayatOfficeMember.update({
    where: { id },
    data: {
      nameEn: body.nameEn ?? existing.nameEn,
      nameTe: body.nameTe !== undefined ? body.nameTe || null : undefined,
      role: body.role,
      phone: body.phone !== undefined ? body.phone || null : undefined,
      email: body.email !== undefined ? body.email || null : undefined,
      photoUrl: body.photoUrl !== undefined ? body.photoUrl || null : undefined,
      sortOrder:
        body.sortOrder !== undefined || body.role !== undefined
          ? sortOrderForOfficeBody(role, body.sortOrder ?? existing.sortOrder)
          : undefined,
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
  await prisma.panchayatOfficeMember.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}