import type { NearbyCategory } from "@prisma/client";
import { formatRoadDistanceLine } from "@/lib/village-display";
import { googleMapsSearchUrl } from "@/lib/nearby-maps";
import { villagePublic } from "@/lib/village-data";

export type NearbyCatalogEntry = {
  externalKey: string;
  category: NearbyCategory;
  nameEn: string;
  nameTe?: string;
  distanceLabel?: string;
  address?: string;
  description?: string;
  phone?: string;
  sortOrder: number;
};

const bhairavakonaDist = formatRoadDistanceLine(villagePublic.roadDistances.bhairavakonaTemple);

/** Starter list from village map / directory — admins can edit in /admin/nearby. */
export const nearbyCatalog: NearbyCatalogEntry[] = [
  // Devotional
  {
    externalKey: "dev-bhairavakona",
    category: "DEVOTIONAL",
    nameEn: "Bhairavakona Temple",
    nameTe: "భైరవకోన ఆలయం",
    distanceLabel: bhairavakonaDist,
    description: "Famous hill temple near the village.",
    sortOrder: 1,
  },
  {
    externalKey: "dev-bhairavakona-cave",
    category: "DEVOTIONAL",
    nameEn: "Bhairavakona Cave Temple",
    nameTe: "భైరవకోన గుహా ఆలయం",
    distanceLabel: bhairavakonaDist,
    sortOrder: 2,
  },
  {
    externalKey: "dev-village-temples",
    category: "DEVOTIONAL",
    nameEn: "Village temples (Peddireddipalle)",
    nameTe: "గ్రామ ఆలయాలు",
    description: "Local temples and shrines in and around the village — see map for all pins.",
    distanceLabel: "In village & surrounds",
    sortOrder: 3,
  },
  {
    externalKey: "dev-nearby-dargas-churches",
    category: "DEVOTIONAL",
    nameEn: "Churches & dargahs (nearby)",
    nameTe: "సమీప పల్లకు / ధార్గా",
    description: "Other places of worship on Google Maps near Peddireddipalle.",
    distanceLabel: "See map",
    sortOrder: 4,
  },
  // Banks
  {
    externalKey: "bank-varikuntapadu",
    category: "BANK",
    nameEn: "Banks at Varikuntapadu (mandal HQ)",
    distanceLabel: formatRoadDistanceLine(villagePublic.roadDistances.mandalHq),
    description: "Nearest mandal-town branches — use map for SBI, APGVB, and other banks.",
    sortOrder: 1,
  },
  {
    externalKey: "bank-kavali",
    category: "BANK",
    nameEn: "Banks at Kavali",
    distanceLabel: formatRoadDistanceLine(villagePublic.roadDistances.kavali),
    description: "Full-service branches and ATMs.",
    sortOrder: 2,
  },
  {
    externalKey: "bank-cspuram",
    category: "BANK",
    nameEn: "Banking & ATMs — Chandrasekharapuram area",
    distanceLabel: "~13 km by road (approx.)",
    sortOrder: 3,
  },
  // Shops
  {
    externalKey: "shop-village",
    category: "SHOP",
    nameEn: "Grocery & general stores (Peddireddipalle)",
    nameTe: "కిరాణా దుకాణాలు",
    description: "Daily needs shops in the village — open map for current listings.",
    distanceLabel: "In village",
    sortOrder: 1,
  },
  {
    externalKey: "shop-mandal",
    category: "SHOP",
    nameEn: "Shops at Varikuntapadu",
    distanceLabel: formatRoadDistanceLine(villagePublic.roadDistances.mandalHq),
    sortOrder: 2,
  },
  {
    externalKey: "shop-medical",
    category: "SHOP",
    nameEn: "Medical / pharmacy (nearby)",
    description: "Chemists toward Gandipalem PHC and mandal towns.",
    distanceLabel: "See map",
    sortOrder: 3,
  },
  // Wine / toddy (AP excise)
  {
    externalKey: "wine-village",
    category: "WINE_SHOP",
    nameEn: "Licensed wine / toddy outlets (near village)",
    description: "Government-licensed outlets — locations on Google Maps; please drink responsibly.",
    distanceLabel: "See map",
    sortOrder: 1,
  },
  // Schools
  {
    externalKey: "school-village",
    category: "SCHOOL",
    nameEn: "Schools in Peddireddipalle",
    nameTe: "గ్రామ పాఠశాలలు",
    description: "Government and private schools serving the village.",
    distanceLabel: "In village",
    sortOrder: 1,
  },
  {
    externalKey: "school-model-seetharamapuram",
    category: "SCHOOL",
    nameEn: "AP Model School, Seetharamapuram",
    distanceLabel: "16 km by road (approx.)",
    sortOrder: 2,
  },
  {
    externalKey: "school-zp-nearby",
    category: "SCHOOL",
    nameEn: "ZP / MPUPS schools (mandal)",
    description: "Zilla Parishad and MPUPS schools in Varikuntapadu mandal.",
    distanceLabel: formatRoadDistanceLine(villagePublic.roadDistances.mandalHq),
    sortOrder: 3,
  },
  // Bus
  {
    externalKey: "bus-cspuram",
    category: "BUS_STAND",
    nameEn: "Chandrasekharapuram Bus Stop",
    distanceLabel: "13 km by road (approx.)",
    sortOrder: 1,
  },
  {
    externalKey: "bus-varikuntapadu",
    category: "BUS_STAND",
    nameEn: "Varikuntapadu Bus Station",
    distanceLabel: formatRoadDistanceLine(villagePublic.roadDistances.mandalHq),
    sortOrder: 2,
  },
  {
    externalKey: "bus-route-village",
    category: "BUS_ROUTE",
    nameEn: "APSRTC buses via mandal / Kavali road",
    description: "Routes change seasonally — check APSRTC or Google Transit from Peddireddipalle.",
    distanceLabel: "Village & NH access via local roads",
    sortOrder: 1,
  },
  // Theater / other
  {
    externalKey: "cinema-kavali",
    category: "MOVIE_THEATER",
    nameEn: "Movie theaters — Kavali",
    distanceLabel: formatRoadDistanceLine(villagePublic.roadDistances.kavali),
    sortOrder: 1,
  },
  {
    externalKey: "other-post",
    category: "OTHER",
    nameEn: "Thotlacheruvupalli BPO",
    address: "PIN 524236",
    distanceLabel: "80 m (as per village directory)",
    sortOrder: 1,
  },
  {
    externalKey: "other-phc-gandipalem",
    category: "OTHER",
    nameEn: "Hospital / PHC, Gandipalem",
    distanceLabel: formatRoadDistanceLine(villagePublic.roadDistances.gandipalemPhc),
    sortOrder: 2,
  },
];

export function catalogToWebsiteUrl(entry: NearbyCatalogEntry): string {
  return googleMapsSearchUrl(entry.nameEn);
}