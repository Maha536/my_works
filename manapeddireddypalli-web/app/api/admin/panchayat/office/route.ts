import { NextResponse } from "next/server";
import { officeMemberSchema, sortOrderForOfficeBody } from "@/lib/admin-panchayat";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = officeMemberSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const row = await prisma.panchayatOfficeMember.create({
    data: {
      nameEn: body.nameEn,
      nameTe: body.nameTe || null,
      role: body.role,
      phone: body.phone || null,
      email: body.email || null,
      photoUrl: body.photoUrl || null,
      sortOrder: sortOrderForOfficeBody(body.role, body.sortOrder),
      published: body.published ?? true,
    },
  });

  return NextResponse.json({ id: row.id });
}