/** Public facts — Census 2011 / LGD; road distances from village directory (not straight-line). */

export type RoadDistance = {
  km: number;
  minutesApprox?: number;
  source: string;
};

export const villagePublic = {
  nameEn: "Peddireddipalle",
  nameTe: "పెద్దిరెడ్డిపల్లె",
  mandal: "Varikuntapadu",
  district: "Sri Potti Sriramulu Nellore (SPSR Nellore)",
  state: "Andhra Pradesh",
  pincode: "524236",
  lgdCode: "591643",
  coordinates: { lat: 15.07, lng: 79.288 },
  areaHa: 1312,
  population2011: 2289,
  households2011: 517,
  literacyPct: 64.0,
  sexRatio: 955,
  workforce2011: 1190,
  male2011: 1171,
  female2011: 1118,
  scPopulation2011: 289,
  stPopulation2011: 104,
  elevationM: 154,
  roadDistances: {
    mandalHq: { km: 19, minutesApprox: 35, source: "Census village directory (road to Varikuntapadu HQ)" },
    kavali: { km: 44, minutesApprox: 78, source: "Census statutory town distance (road to Kavali)" },
    nellore: { km: 119, minutesApprox: 204, source: "Census district HQ distance (road to Nellore)" },
    bhairavakonaTemple: {
      km: 12,
      minutesApprox: 25,
      source: "Approx. driving route via local roads",
    },
    gandipalemPhc: {
      km: 10,
      minutesApprox: 22,
      source: "Approx. driving route to Gandipalem PHC area",
    },
  } satisfies Record<string, RoadDistance>,
  gramPanchayat: "Peddireddipalle",
  /** Short line under the village name on the home hero */
  communityTagline: "Mana PeddiReddyPalli · community & Sankranthi Sambaralu",
  shg: { groups: 1, members: 21, year: "2024-25" },
  summaryEn:
    "Peddireddipalle is a revenue village in Varikuntapadu mandal, SPSR Nellore district. One of the larger villages in the mandal (5th of 27 inhabited villages by population, Census 2011).",
  aboutTe:
    "పెద్దిరెడ్డిపల్లి ఆంధ్ర ప్రదేశ్ రాష్ట్రం, శ్రీ పొట్టి శ్రీరాములు నెల్లూరు జిల్లా, వరికుంటపాడు మండలంలో ఉన్న గ్రామం. మండల కేంద్రానికి రోడ్డు దూరం ~19 కి.మీ., కావలికి రోడ్డు దూరం ~44 కి.మీ.",
  templesNearby: [
    { name: "Bhairavakona", distanceKey: "bhairavakonaTemple" as const },
    { name: "Bhairavakona Cave Temple", distanceKey: "bhairavakonaTemple" as const },
  ],
  emergency: [
    { number: "108", label: "Ambulance (free, 24×7)" },
    { number: "104", label: "Health helpline" },
  ],
  nearestServices: [
    { type: "Post office", name: "Thotlacheruvupalli BPO", distance: "80 m", pin: "524236" },
    {
      type: "Hospital / PHC",
      name: "Hospital, Gandipalem",
      distanceKey: "gandipalemPhc" as const,
    },
    {
      type: "PHC",
      name: "Primary Health Centre, Chandra Sekhara Puram",
      distance: "12 km by road (approx.)",
      phone: "08490 248750",
    },
    { type: "School", name: "AP Model School, Seetharamapuram", distance: "16 km by road (approx.)" },
    { type: "Bus", name: "Chandrasekharapuram Bus Stop", distance: "13 km by road (approx.)" },
    { type: "Airport", name: "Kadapa Airport", distance: "83 km by road (approx.)" },
  ],
  officialLinks: [
    { label: "Meebhoomi (AP land records)", href: "https://meebhoomi.ap.gov.in/" },
    { label: "ECI voter services", href: "https://voters.eci.gov.in/" },
    { label: "AGMARKNET (mandi prices)", href: "https://agmarknet.gov.in/" },
  ],
  dataSourcesNote:
    "Population and geography: Census 2011 and LGD. Road distances follow Census village directory and local route estimates.",
};

/** Shown after sign-in: community tools. */
export const villageMemberExtras = {
  title: "Member area",
  bullets: [
    "Sankranthi registrations and notifications use the phone on your profile.",
    "Voter services are on official ECI portals.",
    "Volunteers and managers review registrations in the admin queue.",
  ],
};