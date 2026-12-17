import { NextResponse } from "next/server";
import { localOfficialSchema } from "@/lib/admin-panchayat";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const parsed = localOfficialSchema.partial().safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const existing = await prisma.localOfficial.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const role = body.role ?? existing.role;
  const wardNumber =
    role === "WARD_MEMBER"
      ? (body.wardNumber ?? existing.wardNumber)
      : null;

  if (role === "WARD_MEMBER" && !wardNumber) {
    return NextResponse.json({ error: "Ward number (1–10) is required" }, { status: 400 });
  }

  if (role === "WARD_MEMBER" && wardNumber) {
    const dup = await prisma.localOfficial.findFirst({
      where: { role: "WARD_MEMBER", wardNumber, id: { not: id } },
    });
    if (dup) {
      return NextResponse.json({ error: `Ward ${wardNumber} already has a member` }, { status: 409 });
    }
  }

  if (role === "SARPANCH" && existing.role !== "SARPANCH") {
    const other = await prisma.localOfficial.findFirst({
      where: { role: "SARPANCH", id: { not: id } },
    });
    if (other) {
      return NextResponse.json({ error: "A Sarpanch is already listed" }, { status: 409 });
    }
  }

  const row = await prisma.localOfficial.update({
    where: { id },
    data: {
      role,
      wardNumber,
      nameEn: body.nameEn ?? existing.nameEn,
      nameTe: body.nameTe !== undefined ? body.nameTe || null : undefined,
      phone: body.phone !== undefined ? body.phone || null : undefined,
      email: body.email !== undefined ? body.email || null : undefined,
      photoUrl: body.photoUrl !== undefined ? body.photoUrl || null : undefined,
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
  await prisma.localOfficial.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}