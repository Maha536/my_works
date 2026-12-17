import type { NearbyCategory, NearbyPlace } from "@prisma/client";

export type NearbySection = {
  category: NearbyCategory;
  title: string;
  titleTe: string;
};

/** Order shown on /nearby */
export const nearbySections: NearbySection[] = [
  { category: "DEVOTIONAL", title: "Devotional places", titleTe: "భక్తి క్షేత్రాలు" },
  { category: "BANK", title: "Banks", titleTe: "బ్యాంకులు" },
  { category: "SHOP", title: "Shops", titleTe: "దుకాణాలు" },
  { category: "WINE_SHOP", title: "Wine shops", titleTe: "వైన్ షాపులు" },
  { category: "SCHOOL", title: "Schools", titleTe: "పాఠశాలలు" },
  { category: "BUS_STAND", title: "Bus stands", titleTe: "బస్ స్టాండ్లు" },
  { category: "BUS_ROUTE", title: "Buses through the area", titleTe: "బస్సు మార్గాలు" },
  { category: "MOVIE_THEATER", title: "Movie theaters", titleTe: "సినిమా హాళ్లు" },
  { category: "OTHER", title: "Other services", titleTe: "ఇతర సేవలు" },
];

export function groupNearbyByCategory(
  places: NearbyPlace[],
): Map<NearbyCategory, NearbyPlace[]> {
  const map = new Map<NearbyCategory, NearbyPlace[]>();
  for (const s of nearbySections) {
    map.set(s.category, []);
  }
  for (const p of places) {
    const list = map.get(p.category);
    if (list) list.push(p);
    else map.set(p.category, [p]);
  }
  for (const [, list] of map) {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.nameEn.localeCompare(b.nameEn));
  }
  return map;
}