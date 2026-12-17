import { NextResponse } from "next/server";
import { nearbyPlaceSchema } from "@/lib/admin-nearby";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = nearbyPlaceSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const row = await prisma.nearbyPlace.create({
    data: {
      category: body.category,
      nameEn: body.nameEn,
      nameTe: body.nameTe || null,
      phone: body.phone || null,
      address: body.address || null,
      description: body.description || null,
      distanceLabel: body.distanceLabel || null,
      websiteUrl: body.websiteUrl || null,
      photoUrl: body.photoUrl || null,
      sortOrder: body.sortOrder ?? 0,
      published: body.published ?? true,
    },
  });

  return NextResponse.json({ id: row.id });
}