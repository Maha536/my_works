import { looseKey } from "./phonetics";
import type { RollMeta } from "./types";

/** Curated English ↔ Telugu spellings (offline; extend from roll + staff usage). */
export type GlossaryEntry = {
  aliasesEn: string[];
  telugu: string;
  /** Telugu substring often stored in the roll after PDF extract. */
  matchTe?: string;
  /** Header labels (panchayat / mandal / district / constituency). */
  place?: boolean;
};

export const LOCAL_GLOSSARY: GlossaryEntry[] = [
  // —— Places (PEDDIREDDY.pdf header) ——
  {
    aliasesEn: ["peddi reddy palli", "peddy reddy palli", "peddireddypalli", "peddireddi palli", "peddireddipalli"],
    telugu: "పెద్ది రెడ్డి పల్లి",
    matchTe: "పెద్దిరెడ్డ",
    place: true,
  },
  {
    aliasesEn: ["varikuntapadu", "warikuntapadu", "varikuntapadu mandal"],
    telugu: "వరికుంటపాడు",
    matchTe: "వరికుంట",
    place: true,
  },
  {
    aliasesEn: ["udayagiri", "uday giri"],
    telugu: "ఉదయగిరి",
    matchTe: "ఉదయగిర",
    place: true,
  },
  {
    aliasesEn: ["nellore", "sri potti sriramulu nellore", "shri potti shriramulu nelluru"],
    telugu: "శ్రీ పొట్టి శ్రీరాములు నెల్లూరు",
    matchTe: "నెల్లూర",
    place: true,
  },

  // —— Frequent surnames in this roll (1817 voters) ——
  { aliasesEn: ["adusumalli", "adusumili"], telugu: "అడుసుమల్లి", matchTe: "అడుసుమల" },
  { aliasesEn: ["bathula", "battula", "batthula", "battul"], telugu: "బత్తుల", matchTe: "బత్తుల" },
  { aliasesEn: ["bathala"], telugu: "బత్తల", matchTe: "బత్తల" },
  { aliasesEn: ["nadimpalli"], telugu: "నడింపల్లి", matchTe: "నడింప" },
  { aliasesEn: ["indla"], telugu: "ఇండ్ల", matchTe: "ఇండ్ల" },
  { aliasesEn: ["tellagorla", "thellagorla"], telugu: "తెల్లగొర్ల", matchTe: "తెల్లగొ" },
  { aliasesEn: ["borigorla"], telugu: "బొరిగొర్ల", matchTe: "బొరిగొ" },
  { aliasesEn: ["komatiguntla"], telugu: "కోమటిగుంట్ల", matchTe: "కోమటిగ" },
  { aliasesEn: ["jampala"], telugu: "జంపాల", matchTe: "జంపాల" },
  { aliasesEn: ["nadendla", "nadendla", "nadella", "nadendla"], telugu: "నాదెండ్ల", matchTe: "నాదెండ" },
  { aliasesEn: ["vemula", "vemulu"], telugu: "వేముల", matchTe: "వేముల" },
  { aliasesEn: ["mungara", "munagara"], telugu: "ముంగర", matchTe: "ముంగర" },
  { aliasesEn: ["daggupati", "dagupati"], telugu: "దగ్గుపాటి", matchTe: "దగ్గుపాట" },
  { aliasesEn: ["derangula", "derangula"], telugu: "డేరంగుల", matchTe: "డేరంగ" },
  { aliasesEn: ["bandaru"], telugu: "బండారు", matchTe: "బండార" },
  { aliasesEn: ["gangipogu", "gangipogu"], telugu: "గంగిపోగు", matchTe: "గంగిపోగ" },
  { aliasesEn: ["ravilla", "ravila"], telugu: "రావిళ్ల", matchTe: "రావిళ" },
  { aliasesEn: ["tupakula", "thupakula"], telugu: "తుపాకుల", matchTe: "తుపాక" },
  { aliasesEn: ["konda"], telugu: "కొండ", matchTe: "కొండ" },
  { aliasesEn: ["parimi"], telugu: "పరిమి", matchTe: "పరిమ" },
  { aliasesEn: ["bolla"], telugu: "బొల్లా", matchTe: "బొల్ల" },
  { aliasesEn: ["arava"], telugu: "అరవ", matchTe: "అరవ" },
  { aliasesEn: ["gurram", "gurramu", "gurranram"], telugu: "గుర్రం", matchTe: "గుర్ర" },
  { aliasesEn: ["anamaneni", "anamneni", "anamaneni"], telugu: "అనమనేని", matchTe: "అనమనేన" },
  { aliasesEn: ["shek", "shaik", "sheikh"], telugu: "షేక్", matchTe: "షేక" },
  { aliasesEn: ["sayyad", "saiyad", "syed"], telugu: "సయ్యద్", matchTe: "సయ్యద" },
  { aliasesEn: ["yadava", "yadaval", "yadavaalli"], telugu: "యడవ", matchTe: "యడవ" },
];

/** Compact extra query hints (avoid scanning the roll many times). */
export type GlossaryContext = {
  teNeedles: string[];
  enKeys: string[];
};

let glossaryByPrefix: Map<string, GlossaryEntry[]> | null = null;

function buildGlossaryIndex() {
  glossaryByPrefix = new Map();
  for (const entry of LOCAL_GLOSSARY) {
    if (entry.place) continue;
    for (const alias of entry.aliasesEn) {
      const p = alias.slice(0, Math.min(3, alias.length));
      if (!p) continue;
      const list = glossaryByPrefix.get(p) ?? [];
      list.push(entry);
      glossaryByPrefix.set(p, list);
    }
    const te = entry.matchTe ?? entry.telugu.replace(/\s+/g, "");
    const p = te.slice(0, 1);
    const list = glossaryByPrefix.get(p) ?? [];
    if (!list.includes(entry)) list.push(entry);
    glossaryByPrefix.set(p, list);
  }
}

export function getGlossaryContext(raw: string): GlossaryContext {
  if (!glossaryByPrefix) buildGlossaryIndex();
  const trimmed = raw.trim();
  const lower = trimmed.toLowerCase();
  const qKey = normalizeAlias(trimmed);
  const hits = new Set<GlossaryEntry>();
  const prefix = lower.slice(0, 3);
  if (prefix.length >= 2) {
    for (const entry of glossaryByPrefix!.get(prefix) ?? []) hits.add(entry);
  }
  for (const entry of LOCAL_GLOSSARY) {
    if (entry.place) continue;
    if (entry.aliasesEn.some((a) => lower === a || qKey === normalizeAlias(a) || (lower.length >= 3 && a.startsWith(lower)))) {
      hits.add(entry);
    }
    const te = entry.telugu.replace(/\s+/g, "");
    if (trimmed.replace(/\s+/g, "").includes(te.slice(0, Math.min(4, te.length)))) hits.add(entry);
  }
  const teNeedles: string[] = [];
  const enKeys: string[] = [];
  for (const entry of hits) {
    if (entry.matchTe) teNeedles.push(entry.matchTe.replace(/\s+/g, ""));
    teNeedles.push(entry.telugu.replace(/\s+/g, ""));
    enKeys.push(normalizeAlias(entry.aliasesEn[0] ?? ""));
  }
  return { teNeedles: [...new Set(teNeedles)], enKeys: [...new Set(enKeys.filter(Boolean))] };
}

export function glossaryScoreBoost(
  voter: { nameTe: string; nameKey: string; relationNameTe: string; relationKey: string },
  glossary: GlossaryContext
): number {
  if (!glossary.teNeedles.length && !glossary.enKeys.length) return 0;
  const nameTe = voter.nameTe.replace(/\s+/g, "");
  const relationTe = voter.relationNameTe.replace(/\s+/g, "");
  let boost = 0;
  for (const needle of glossary.teNeedles) {
    if (needle && nameTe.includes(needle)) boost = Math.max(boost, 720);
    if (needle && relationTe.includes(needle)) boost = Math.max(boost, 695);
    if (needle === "అనమనేన" && (nameTe.includes("అనామనేన") || relationTe.includes("అనామనేన"))) {
      boost = Math.max(boost, 720);
    }
  }
  for (const key of glossary.enKeys) {
    if (key && voter.nameKey.includes(key)) boost = Math.max(boost, 710);
    if (key && voter.relationKey.includes(key)) boost = Math.max(boost, 685);
  }
  return boost;
}

function normalizeAlias(text: string): string {
  return looseKey(text);
}

/** Prefer readable Telugu / English labels in the header. */
export function formatRollMeta(meta: RollMeta): RollMeta {
  const panchayatTe = /పెద్ద|peddireddi|peddy/i.test(meta.panchayatTe + meta.panchayatEn)
    ? "పెద్ది రెడ్డి పల్లి"
    : meta.panchayatTe;
  const panchayatEn = /పెద్ద|peddireddi|peddy/i.test(meta.panchayatTe + meta.panchayatEn)
    ? "Peddy Reddy Palli"
    : meta.panchayatEn;

  const mandalTe = /వరికుంట|varikunta/i.test(meta.mandalTe + meta.mandalEn) ? "వరికుంటపాడు" : meta.mandalTe;
  const mandalEn = /వరికుంట|varikunta/i.test(meta.mandalTe + meta.mandalEn) ? "Varikuntapadu" : meta.mandalEn;

  const constituencyTe = /ఉదయ|udayagiri/i.test(meta.constituencyTe + meta.constituencyEn)
    ? "ఉదయగిరి"
    : meta.constituencyTe;
  const constituencyEn = /ఉదయ|udayagiri/i.test(meta.constituencyTe + meta.constituencyEn) ? "Udayagiri" : meta.constituencyEn;

  const districtTe = /నెల్లూర|nellore/i.test(meta.districtTe + meta.districtEn)
    ? "శ్రీ పొట్టి శ్రీరాములు నెల్లూరు"
    : meta.districtTe;
  const districtEn = /నెల్లూర|nellore|nelluru/i.test(meta.districtTe + meta.districtEn)
    ? "Sri Potti Sriramulu Nellore"
    : meta.districtEn.replace(/nelluru/gi, "Nellore").replace(/Shri/g, "Sri");

  return {
    ...meta,
    panchayatTe,
    panchayatEn,
    mandalTe,
    mandalEn,
    constituencyTe,
    constituencyEn,
    districtTe,
    districtEn,
  };
}
