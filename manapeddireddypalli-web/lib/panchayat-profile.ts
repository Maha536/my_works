import { prisma } from "@/lib/db";
import { villagePublic } from "@/lib/village-data";
import type { PanchayatProfile } from "@prisma/client";

/** Google Maps embed for Panchayat office (from Google Maps → Share → Embed). */
export const DEFAULT_PANCHAYAT_MAP_EMBED =
  "https://www.google.com/maps/embed?pb=!1m14!1m12!1m3!1d184.35464639631923!2d79.28862384504016!3d15.068243343902504!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!5e1!3m2!1sen!2sin!4v1796717643082!5m2!1sen!2sin";

const OFFICE_LAT = 15.068243343902504;
const OFFICE_LNG = 79.28862384504016;

export function defaultPanchayatMap() {
  return {
    lat: OFFICE_LAT,
    lng: OFFICE_LNG,
    placeName: `${villagePublic.gramPanchayat} Gram Panchayat Office, ${villagePublic.mandal}, ${villagePublic.pincode}`,
  };
}

export async function getPanchayatProfile(): Promise<PanchayatProfile> {
  const defaults = defaultPanchayatMap();
  const createData = {
    id: "default" as const,
    mapLat: defaults.lat,
    mapLng: defaults.lng,
    mapPlaceName: defaults.placeName,
    officeAddress: `${villagePublic.gramPanchayat}, Varikuntapadu mandal, PIN ${villagePublic.pincode}`,
    infoEn: `${villagePublic.gramPanchayat} Gram Panchayat office serves revenue village Peddireddipalle (LGD ${villagePublic.lgdCode}).`,
  };

  const existing = await prisma.panchayatProfile.findUnique({ where: { id: "default" } });
  if (existing) return existing;

  return prisma.panchayatProfile.create({ data: createData });
}

export function resolveMapCoords(profile: PanchayatProfile) {
  const d = defaultPanchayatMap();
  return {
    lat: profile.mapLat ?? d.lat,
    lng: profile.mapLng ?? d.lng,
    label: profile.mapPlaceName ?? d.placeName,
  };
}

export function resolveMapEmbedUrl(profile: PanchayatProfile): string {
  const url = profile.mapEmbedUrl?.trim();
  if (url?.startsWith("https://www.google.com/maps/embed")) {
    return url;
  }
  return DEFAULT_PANCHAYAT_MAP_EMBED;
}

export function googleMapsEmbedUrl(lat: number, lng: number, label?: string) {
  const q = label ? encodeURIComponent(label) : `${lat},${lng}`;
  return `https://www.google.com/maps?q=${q}&hl=en&z=16&output=embed`;
}

export function googleMapsDirectionsUrl(lat: number, lng: number, label?: string) {
  const destination = label ? encodeURIComponent(label) : `${lat},${lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}