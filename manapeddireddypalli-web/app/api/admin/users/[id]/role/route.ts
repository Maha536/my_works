import type { Role } from "@prisma/client";
import { NextResponse } from "next/server";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

const ALLOWED: Role[] = ["USER", "MANAGER", "ADMIN"];

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const role = body.role as Role;

  if (!ALLOWED.includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (target.role === "ADMIN" && role !== "ADMIN") {
    const otherAdmins = await prisma.user.count({
      where: { role: "ADMIN", id: { not: id } },
    });
    if (otherAdmins === 0) {
      return NextResponse.json(
        { error: "Cannot remove the last admin. Promote another admin first." },
        { status: 400 },
      );
    }
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { role },
    select: { id: true, email: true, role: true },
  });

  return NextResponse.json({ user: updated });
}