import { villagePublic } from "@/lib/village-data";

const VILLAGE_HINT = `${villagePublic.nameEn}, ${villagePublic.mandal}, AP ${villagePublic.pincode}`;

export function googleMapsSearchUrl(placeName: string): string {
  const query = `${placeName}, ${VILLAGE_HINT}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function googleMapsOpenUrl(websiteUrl: string | null | undefined, placeName: string): string {
  if (websiteUrl?.startsWith("http")) return websiteUrl;
  return googleMapsSearchUrl(placeName);
}