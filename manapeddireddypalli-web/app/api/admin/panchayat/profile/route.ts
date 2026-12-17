import { NextResponse } from "next/server";
import { panchayatProfileSchema } from "@/lib/admin-panchayat-profile";
import { auth, canEditAdminEntries } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { defaultPanchayatMap } from "@/lib/panchayat-profile";

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id || !canEditAdminEntries(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = panchayatProfileSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const body = parsed.data;
  const d = defaultPanchayatMap();

  const baseUpdate = {
    infoEn: body.infoEn,
    infoTe: body.infoTe,
    officeAddress: body.officeAddress,
    officeHours: body.officeHours,
    mapLat: body.mapLat === null ? d.lat : body.mapLat,
    mapLng: body.mapLng === null ? d.lng : body.mapLng,
    mapPlaceName: body.mapPlaceName,
  };
  const baseCreate = {
    id: "default" as const,
    infoEn: body.infoEn,
    infoTe: body.infoTe,
    officeAddress: body.officeAddress,
    officeHours: body.officeHours,
    mapLat: body.mapLat ?? d.lat,
    mapLng: body.mapLng ?? d.lng,
    mapPlaceName: body.mapPlaceName ?? d.placeName,
  };

  let profile;
  try {
    profile = await prisma.panchayatProfile.upsert({
      where: { id: "default" },
      update: { ...baseUpdate, mapEmbedUrl: body.mapEmbedUrl },
      create: { ...baseCreate, mapEmbedUrl: body.mapEmbedUrl },
    });
  } catch {
    profile = await prisma.panchayatProfile.upsert({
      where: { id: "default" },
      update: baseUpdate,
      create: baseCreate,
    });
  }

  return NextResponse.json({ id: profile.id });
}