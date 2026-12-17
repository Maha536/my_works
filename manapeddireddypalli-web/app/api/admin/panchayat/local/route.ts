import { NextResponse } from "next/server";
import { localOfficialSchema } from "@/lib/admin-panchayat";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = localOfficialSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  if (body.role === "SARPANCH") {
    const existing = await prisma.localOfficial.findFirst({
      where: { role: "SARPANCH", published: true },
    });
    if (existing) {
      return NextResponse.json({ error: "A Sarpanch is already listed. Edit or remove first." }, { status: 409 });
    }
  }
  if (body.role === "WARD_MEMBER") {
    if (!body.wardNumber) {
      return NextResponse.json({ error: "Ward number (1–10) is required" }, { status: 400 });
    }
    const dup = await prisma.localOfficial.findFirst({
      where: { role: "WARD_MEMBER", wardNumber: body.wardNumber },
    });
    if (dup) {
      return NextResponse.json({ error: `Ward ${body.wardNumber} already has a member` }, { status: 409 });
    }
  }

  const row = await prisma.localOfficial.create({
    data: {
      role: body.role,
      wardNumber: body.role === "WARD_MEMBER" ? body.wardNumber! : null,
      nameEn: body.nameEn,
      nameTe: body.nameTe || null,
      phone: body.phone || null,
      email: body.email || null,
      photoUrl: body.photoUrl || null,
      published: body.published ?? true,
    },
  });

  return NextResponse.json({ id: row.id });
}